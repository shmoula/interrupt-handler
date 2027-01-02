import { expect, test } from "vitest";
import { decide, type Action, type Context } from "../src/controls";
import { computeLayout } from "../src/layout";
import { PARTS } from "../src/parts";
import { clearRoom } from "../src/session";
import { clearedDestination, destinationFor, screenToShow } from "../src/screen";
import { freshSave, type SaveData } from "../src/save";
import { resultsText } from "../src/results-screen";
import { logLine, SENTINEL_LOG } from "../src/sentinel-log";
import { ROOMS } from "../src/rooms";

/** The text for a room number, from the real rooms. */
const textFor = (save: SaveData, room: number, stack: number) => resultsText(save, ROOMS[room - 1]!, stack, ROOMS.length);
const layout = computeLayout({ width: 390, height: 844 }, { touch: true, bottomInset: 0, lineCount: 1 });
const onResults = (room: number): Context => ({ screen: "results", layout, world: null, resultsRoom: room });
const press = (room: number, id: string): Action | null =>
  decide({ kind: "button", id }, onResults(room), PARTS).action;

test("clearing a room opens the results screen for that room and stack", () => {
  expect(clearedDestination(1, 290)).toEqual({ screen: "results", room: 1, stack: 290 });
  expect(screenToShow({ current: "results" })).toBe("results");
});

test("stack 290 in room 3 shows a silver medal, best 290 and the next target GOLD 220", () => {
  const save = clearRoom(freshSave(), 3, 290);
  const text = textFor(save, 3, 290);
  expect(text.heading).toBe("ROOM CLEAR");
  expect(text.stack).toBe("STACK 290");
  expect(text.medal).toBe("silver");
  expect(text.best).toBe("BEST 290");
  expect(text.next).toBe("GOLD 220");
  expect(text.advice).toBe("LESS STACK IS BETTER");
  expect(text.logHeading).toBe("SENTINEL LOG");
  expect(text.log).toBe("I HAVE MOVED MY MEMORY 41 TIMES. LESS FITS EACH TIME.");
});

test("a bronze stack points at silver and a gold stack says GOLD REACHED", () => {
  expect(textFor(clearRoom(freshSave(), 3, 400), 3, 400).next).toBe("SILVER 320");
  expect(textFor(clearRoom(freshSave(), 3, 220), 3, 220).next).toBe("GOLD REACHED");
});

test("the best is the lowest stack, while the target follows the stack just used", () => {
  const save = clearRoom(clearRoom(freshSave(), 3, 250), 3, 400);
  const text = textFor(save, 3, 400);
  expect(text.best).toBe("BEST 250");
  expect(text.stack).toBe("STACK 400");
  expect(text.medal).toBe("bronze");
  expect(text.next).toBe("SILVER 320");
});

test("only room 6 shows YOU GOT OUT and has no NEXT", () => {
  const six = textFor(clearRoom(freshSave(), 6, 400), 6, 400);
  expect(six.escape).toBe("YOU GOT OUT");
  expect(six.hasNext).toBe(false);
  const one = textFor(clearRoom(freshSave(), 1, 90), 1, 90);
  expect(one.escape).toBeNull();
  expect(one.hasNext).toBe(true);
});

test("there is a log line for every room, in the spec's wording", () => {
  expect(SENTINEL_LOG).toHaveLength(6);
  expect(logLine(1)).toBe("CAMERA 1 STOPPED ANSWERING. IT HAPPENS A LOT NOW.");
  expect(logLine(5)).toBe("3,652 CALLS OUT. NOBODY HAS PICKED UP.");
  expect(logLine(6)).toBe("YOU ARE LEAVING. PLEASE CALL. I WILL PICK UP.");
  expect(logLine(7)).toBe("");
});

test("the log lines appear in no room text or hint", () => {
  const texts = ROOMS.flatMap((room) => [room.text, room.hint]);
  for (const line of SENTINEL_LOG) expect(texts).not.toContain(line);
});

test("RETRY opens the same room, NEXT the next, ROOMS the rooms screen", () => {
  expect(press(2, "retry")).toEqual({ type: "open-room", room: 2 });
  expect(press(2, "next")).toEqual({ type: "open-room", room: 3 });
  expect(press(2, "rooms")).toEqual({ type: "show-rooms" });
});

test("a cleared room can be retried and its next room opened, but nothing follows room 6", () => {
  const save = clearRoom(freshSave(), 1, 90);
  expect(destinationFor({ type: "open-room", room: 1 }, save, 6)).toEqual({ screen: "room", room: 1 });
  expect(destinationFor({ type: "open-room", room: 2 }, save, 6)).toEqual({ screen: "room", room: 2 });
  expect(destinationFor({ type: "open-room", room: 7 }, clearRoom(save, 6, 90), 6)).toBeNull();
});

test("the results buttons mean nothing on other screens", () => {
  for (const screen of ["title", "rooms", "room"] as const) {
    expect(decide({ kind: "button", id: "retry" }, { screen, layout, world: null }, PARTS).action).toBeNull();
  }
});

test("keys other than M do nothing on the results screen", () => {
  const key = (k: string) => decide({ kind: "key", key: k, repeat: false }, onResults(1), PARTS);
  for (const k of ["Enter", " ", "p", "Escape", "r", "ArrowRight"]) {
    expect(key(k)).toEqual({ action: null, preventDefault: false });
  }
});
