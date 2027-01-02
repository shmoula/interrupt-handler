import { expect, test } from "vitest";
import { computeLayout } from "../src/layout";
import { frameSpan, rowLabel, rowStates } from "../src/line-list";
import { ROOMS } from "../src/rooms";
import { createWorld, type World } from "../src/world";
import type { Stage } from "../src/call";

const room = (n: number) => {
  const r = ROOMS[n - 1];
  if (!r) throw new Error("no such room");
  return r;
};
const calling = (n: number, modemLine: number, stage: Stage): World => ({
  ...createWorld(room(n)),
  modemLine,
  call: { stage, elapsed: 5 },
});

test("room 4 lists LINE 3 with a camera, LINE 4 EMPTY and LINE 5 with a camera, the plug on LINE 3", () => {
  const rows = rowStates(createWorld(room(4)));
  expect(rows.map((r) => [r.number, r.device, r.plugged])).toEqual([
    [3, "camera", true],
    [4, null, false],
    [5, "camera", false],
  ]);
});

test("every row has a spoken label", () => {
  const rows = rowStates(calling(4, 4, "carrier"));
  expect(rows.map((r) => r.label)).toEqual([
    "Line 3, camera",
    "Line 4, empty, modem plugged in, frozen",
    "Line 5, camera",
  ]);
  expect(rowLabel({ number: 7, device: "turret", plugged: false, frozen: false })).toBe("Line 7, turret");
});

test("frozen rows follow the stage: none at DIAL, the modem's line, then neighbours, then all", () => {
  const frozen = (stage: Stage) => rowStates(calling(4, 4, stage)).map((r) => r.frozen);
  expect(frozen("dial")).toEqual([false, false, false]);
  expect(frozen("carrier")).toEqual([false, true, false]);
  expect(frozen("negotiate")).toEqual([true, true, true]);
  expect(frozen("connect")).toEqual([true, true, true]);
  expect(rowStates(createWorld(room(4))).some((r) => r.frozen)).toBe(false);
});

test("the bright frame: the modem's line, then its neighbours, then the whole list", () => {
  expect(frameSpan(createWorld(room(6)))).toBeNull();
  expect(frameSpan(calling(6, 5, "dial"))).toEqual([2, 2]);
  expect(frameSpan(calling(6, 5, "carrier"))).toEqual([2, 2]);
  expect(frameSpan(calling(6, 5, "negotiate"))).toEqual([1, 3]);
  expect(frameSpan(calling(6, 3, "negotiate"))).toEqual([0, 1]);
  expect(frameSpan(calling(6, 5, "connect"))).toEqual([0, 4]);
  expect(frameSpan(calling(1, 3, "negotiate"))).toEqual([0, 0]);
});

test("rows can be used only while no call runs", () => {
  expect(rowStates(createWorld(room(4))).every((r) => r.enabled)).toBe(true);
  expect(rowStates(calling(4, 3, "dial")).some((r) => r.enabled)).toBe(false);
});

test("rows are at least 48 px high, and at most 64 px on a phone and 96 px on a computer when there are few", () => {
  for (const [width, height] of [[360, 640], [390, 797], [390, 844]] as const) {
    for (const lineCount of [1, 3, 5]) {
      const { rows } = computeLayout({ width, height }, { touch: true, bottomInset: 0, lineCount });
      expect(rows).toHaveLength(lineCount);
      for (const row of rows) {
        expect(row.height).toBeGreaterThanOrEqual(48);
        expect(row.height).toBeLessThanOrEqual(64);
      }
    }
  }
  const computer = computeLayout({ width: 1280, height: 800 }, { touch: false, bottomInset: 0, lineCount: 3 });
  expect(computer.rows[0]?.height).toBe(96);
});
