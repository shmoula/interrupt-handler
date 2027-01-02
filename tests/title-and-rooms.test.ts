import { expect, test } from "vitest";
import { decide, type Action, type Context, type RawInput } from "../src/controls";
import { computeLayout } from "../src/layout";
import { PARTS } from "../src/parts";
import { isUnlocked } from "../src/progress";
import { cardText } from "../src/rooms-screen";
import { clearRoom } from "../src/session";
import { clearedDestination, destinationFor, type Screen } from "../src/screen";
import { freshSave, loadSave, saveSave, SAVE_KEY, type SaveData } from "../src/save";

const layout = computeLayout({ width: 390, height: 844 }, { touch: true, bottomInset: 0, lineCount: 1 });
const context = (screen: Screen): Context => ({ screen, layout, world: null });
const button = (screen: Screen, id: string): Action | null =>
  decide({ kind: "button", id }, context(screen), PARTS).action;
const key = (name: string): RawInput => ({ kind: "key", key: name, repeat: false });

const withBest = (best: Record<number, number>, skipped: number[] = []): SaveData => ({ ...freshSave(), best, skipped });

test("the title's buttons mean PLAY and ROOMS, and only on the title", () => {
  expect(button("title", "play")).toEqual({ type: "play" });
  expect(button("title", "rooms")).toEqual({ type: "show-rooms" });
  expect(button("rooms", "play")).toBeNull();
  expect(button("room", "rooms")).toBeNull();
});

test("on the rooms screen BACK goes back and a card opens its room", () => {
  expect(button("rooms", "back")).toEqual({ type: "back" });
  expect(button("rooms", "card-2")).toEqual({ type: "open-room", room: 2 });
  expect(button("title", "card-2")).toBeNull();
  expect(button("rooms", "card-x")).toBeNull();
});

test("Enter and Right arrow don't walk on the title or rooms screens, and the page keeps them", () => {
  for (const screen of ["title", "rooms"] as const) {
    for (const name of ["Enter", "ArrowRight", " "]) {
      const decision = decide(key(name), context(screen), PARTS);
      expect(decision.action).toBeNull();
      expect(decision.preventDefault).toBe(false);
    }
  }
});

test("PLAY goes where the progress rules say", () => {
  expect(destinationFor({ type: "play" }, freshSave(), 6)).toEqual({ screen: "room", room: 1 });
  expect(destinationFor({ type: "play" }, withBest({ 1: 90 }), 6)).toEqual({ screen: "room", room: 2 });
  expect(destinationFor({ type: "play" }, withBest({ 2: 90 }, [1]), 6)).toEqual({ screen: "room", room: 3 });
  expect(destinationFor({ type: "play" }, withBest({ 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 }), 6)).toEqual({ screen: "rooms" });
});

test("ROOMS opens the rooms screen and BACK the title", () => {
  expect(destinationFor({ type: "show-rooms" }, freshSave(), 6)).toEqual({ screen: "rooms" });
  expect(destinationFor({ type: "back" }, freshSave(), 6)).toEqual({ screen: "title" });
});

test("a card opens its room only when it is unlocked", () => {
  expect(destinationFor({ type: "open-room", room: 1 }, freshSave(), 6)).toEqual({ screen: "room", room: 1 });
  expect(destinationFor({ type: "open-room", room: 2 }, freshSave(), 6)).toBeNull();
  expect(destinationFor({ type: "open-room", room: 2 }, withBest({ 1: 100 }), 6)).toEqual({ screen: "room", room: 2 });
  expect(destinationFor({ type: "open-room", room: 7 }, withBest({ 6: 100 }), 6)).toBeNull();
  expect(destinationFor({ type: "walk" }, freshSave(), 6)).toBeNull();
});

test("clearing a room opens its results screen", () => {
  expect(clearedDestination(1, 90)).toEqual({ screen: "results", room: 1, stack: 90 });
});

test("cards say NEW, LOCKED, SKIPPED, or the medal and BEST", () => {
  const save = withBest({ 1: 210 }, [3]);
  expect(cardText(save, 1, 100, 200)).toEqual({ medal: "bronze", status: "BEST 210" });
  expect(cardText(save, 2, 140, 240)).toEqual({ medal: null, status: "NEW" });
  expect(cardText(save, 3, 220, 320)).toEqual({ medal: null, status: "SKIPPED" });
  // Skipping room 3 unlocks room 4, but not room 5.
  expect(cardText(save, 4, 310, 410)).toEqual({ medal: null, status: "NEW" });
  expect(cardText(save, 5, 340, 440)).toEqual({ medal: null, status: "LOCKED" });
  expect(cardText(withBest({ 1: 90 }), 1, 100, 200)).toEqual({ medal: "gold", status: "BEST 90" });
  expect(cardText(withBest({ 1: 150 }), 1, 100, 200)).toEqual({ medal: "silver", status: "BEST 150" });
});

test("clearing saves the lowest stack and unlocks the next room", () => {
  let save = clearRoom(freshSave(), 1, 210);
  expect(save.best[1]).toBe(210);
  expect(isUnlocked(save, 2)).toBe(true);
  expect(isUnlocked(save, 3)).toBe(false);
  save = clearRoom(save, 1, 300);
  expect(save.best[1]).toBe(210);
  save = clearRoom(save, 1, 120);
  expect(save.best[1]).toBe(120);
});

test("clearing keeps the sound choice and the moved-modem flag", () => {
  const before: SaveData = { ...freshSave(), sound: false, modemMoved: true, skipped: [1] };
  const after = clearRoom(before, 1, 100);
  expect(after).toMatchObject({ sound: false, modemMoved: true, skipped: [] });
});

function memoryStorage() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}

test("what was cleared is still there after a reload", () => {
  const storage = memoryStorage();
  saveSave(storage, clearRoom(freshSave(), 1, 210));
  const reloaded = loadSave(storage);
  expect(reloaded.best).toEqual({ 1: 210 });
  expect(isUnlocked(reloaded, 2)).toBe(true);
});

test("with storage blocked or broken the game starts fresh", () => {
  const blocked = {
    getItem: (): string | null => { throw new Error("blocked"); },
    setItem: (): void => { throw new Error("blocked"); },
  };
  expect(loadSave(blocked)).toEqual(freshSave());
  expect(() => saveSave(blocked, clearRoom(freshSave(), 1, 5))).not.toThrow();
  const broken = memoryStorage();
  broken.setItem(SAVE_KEY, "{nope");
  expect(loadSave(broken)).toEqual(freshSave());
  expect(loadSave(null)).toEqual(freshSave());
});
