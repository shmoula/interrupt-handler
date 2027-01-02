import { expect, test } from "vitest";
import { cameraModule } from "../src/camera";
import { moduleOf } from "../src/devices";
import { ROOMS } from "../src/rooms";
import { watchedPositions } from "../src/seen";

const lineOf = (roomNumber: number, lineNumber: number) => {
  const found = ROOMS[roomNumber - 1]?.lines.find((l) => l.number === lineNumber);
  if (!found?.device) throw new Error("no such device");
  return found.device;
};

test("a camera watches its spans at any clock", () => {
  const device = lineOf(4, 3);
  expect(cameraModule.watching(device, 0, false)).toEqual([[2, 6], [11, 13]]);
  expect(cameraModule.watching(device, 9999, false)).toEqual([[2, 6], [11, 13]]);
});

test("a frozen camera watches nothing, and watches again at once when it thaws", () => {
  const device = lineOf(1, 3);
  expect(cameraModule.watching(device, 0, true)).toEqual([]);
  expect(cameraModule.watching(device, 0, false)).toEqual([[2, 6]]);
});

test("the camera module is found for cameras, and not yet for turrets and doors", () => {
  expect(moduleOf(lineOf(1, 3))).toBe(cameraModule);
  expect(moduleOf(lineOf(2, 3))).toBeUndefined();
  expect(moduleOf(lineOf(3, 5))).toBeUndefined();
});

test("devices without a module watch nothing", () => {
  const room2 = ROOMS[1];
  const room3 = ROOMS[2];
  if (!room2 || !room3) throw new Error("no rooms");
  expect(watchedPositions(room2, [0], [])).toEqual(new Set());
  expect([...watchedPositions(room3, [0, 0, 0], [])].sort((a, b) => a - b)).toEqual([2, 3, 4, 5, 6, 11, 12, 13, 14, 15, 16]);
});

test("a tile watched by two cameras stays watched until both are frozen", () => {
  const room = ROOMS[3];
  if (!room) throw new Error("no room 4");
  const clocks = [0, 0, 0];
  expect(watchedPositions(room, clocks, []).has(13)).toBe(true);
  expect(watchedPositions(room, clocks, [3]).has(13)).toBe(true);
  expect(watchedPositions(room, clocks, [5]).has(13)).toBe(true);
  expect(watchedPositions(room, clocks, [3, 5]).has(13)).toBe(false);
});
