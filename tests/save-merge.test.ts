import { expect, test } from "vitest";
import { freshSave, loadSave, SAVE_KEY, updateSave, type SaveStorage } from "../src/save";
import { clearRoom } from "../src/session";
import { isRepeatedEnter, toggleSound } from "../src/sound-button";

function memory(): SaveStorage {
  const data = new Map<string, string>();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

test("an older tab's sound toggle keeps the rooms another tab cleared", () => {
  const storage = memory();
  updateSave(storage, freshSave(), (s) => clearRoom(s, 1, 100));
  const after = updateSave(storage, freshSave(), toggleSound);
  expect(after.best).toEqual({ 1: 100 });
  expect(loadSave(storage).best).toEqual({ 1: 100 });
  expect(loadSave(storage).sound).toBe(false);
});

test("the lowest best wins and a cleared room is not kept as skipped", () => {
  const storage = memory();
  updateSave(storage, freshSave(), (s) => clearRoom(s, 1, 90));
  const stale = { ...freshSave(), best: { 1: 200 }, skipped: [2] };
  const saved = updateSave(storage, stale, (s) => clearRoom(s, 2, 50));
  expect(saved.best).toEqual({ 1: 90, 2: 50 });
  expect(saved.skipped).toEqual([]);
});

test("with storage blocked the in-memory progress stays", () => {
  const blocked: SaveStorage = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
  };
  const mine = { ...freshSave(), best: { 1: 100 } };
  expect(updateSave(blocked, mine, toggleSound)).toEqual({ ...mine, sound: false });
  expect(updateSave(null, mine, toggleSound).best).toEqual({ 1: 100 });
});

test("holding Enter on the sound button counts only the first press", () => {
  expect(isRepeatedEnter("Enter", true)).toBe(true);
  expect(isRepeatedEnter("Enter", false)).toBe(false);
  expect(isRepeatedEnter(" ", true)).toBe(false);
});

test("when writing fails this tab's sound choice survives the next merge", () => {
  const data = new Map<string, string>();
  const full: SaveStorage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: () => {
      throw new Error("quota");
    },
  };
  data.set(SAVE_KEY, JSON.stringify(freshSave()));
  const off = updateSave(full, loadSave(full), toggleSound);
  expect(off.sound).toBe(false);
  const on = updateSave(full, off, toggleSound);
  expect(on.sound).toBe(true);
  expect(updateSave(full, on, (s) => clearRoom(s, 1, 10)).sound).toBe(true);
});
