import { expect, test } from "vitest";
import { decide, type Context, type RawInput } from "../src/controls";
import { computeLayout } from "../src/layout";
import { PARTS } from "../src/parts";
import type { Screen } from "../src/screen";
import { freshSave } from "../src/save";
import { soundLabel, toggleSound } from "../src/sound-button";

const layout = computeLayout({ width: 390, height: 844 }, { touch: true, bottomInset: 0, lineCount: 1 });
const context = (screen: Screen): Context => ({ screen, layout, world: null });
const key = (name: string, repeat = false): RawInput => ({ kind: "key", key: name, repeat });

test("M switches sound on every screen, including the room", () => {
  for (const screen of ["title", "rooms", "room"] as const) {
    expect(decide(key("m"), context(screen), PARTS).action).toEqual({ type: "toggle-sound" });
    expect(decide(key("M"), context(screen), PARTS).action).toEqual({ type: "toggle-sound" });
  }
});

test("holding M is one press", () => {
  expect(decide(key("m", true), context("title"), PARTS).action).toBeNull();
});

test("the sound button switches sound on the title and rooms screens", () => {
  for (const screen of ["title", "rooms"] as const) {
    expect(decide({ kind: "button", id: "sound" }, context(screen), PARTS).action).toEqual({ type: "toggle-sound" });
  }
});

test("toggling flips sound and keeps the rest of the save", () => {
  const save = { ...freshSave(), best: { 1: 100 }, modemMoved: true };
  const off = toggleSound(save);
  expect(off).toEqual({ ...save, sound: false });
  expect(toggleSound(off).sound).toBe(true);
});

test("the button says its state in words, not only by colour", () => {
  expect(soundLabel(true)).toBe("Sound on");
  expect(soundLabel(false)).toBe("Sound off");
});
