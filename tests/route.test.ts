import { expect, test } from "vitest";
import { exitPosition, stopsOf, tileAt } from "../src/route";

test("a room with two corridors starts in row 4 and climbs to the exit", () => {
  expect(tileAt(0, 2)).toEqual({ col: 1, row: 4 });
  expect(tileAt(7, 2)).toEqual({ col: 8, row: 4 });
  expect(tileAt(8, 2)).toEqual({ col: 8, row: 5 });
  expect(tileAt(9, 2)).toEqual({ col: 8, row: 6 });
  expect(tileAt(10, 2)).toEqual({ col: 8, row: 7 });
  expect(tileAt(17, 2)).toEqual({ col: 1, row: 7 });
});

test("a room with three corridors starts in row 2 and turns at the left edge", () => {
  expect(tileAt(0, 3)).toEqual({ col: 1, row: 2 });
  expect(tileAt(17, 3)).toEqual({ col: 1, row: 5 });
  expect(tileAt(18, 3)).toEqual({ col: 1, row: 6 });
  expect(tileAt(19, 3)).toEqual({ col: 1, row: 7 });
  expect(tileAt(20, 3)).toEqual({ col: 1, row: 8 });
  expect(tileAt(27, 3)).toEqual({ col: 8, row: 8 });
});

test("a room with four corridors starts in row 1 and ends in row 10", () => {
  expect(tileAt(0, 4)).toEqual({ col: 1, row: 1 });
  expect(tileAt(28, 4)).toEqual({ col: 8, row: 8 });
  expect(tileAt(30, 4)).toEqual({ col: 8, row: 10 });
  expect(tileAt(37, 4)).toEqual({ col: 1, row: 10 });
});

test("the exit is the last tile of the last corridor", () => {
  expect(exitPosition(2)).toBe(17);
  expect(exitPosition(3)).toBe(27);
  expect(exitPosition(4)).toBe(37);
});

test("the technician stops at the start, at each passage's first tile, and at the exit", () => {
  expect(stopsOf(2)).toEqual([0, 8, 17]);
  expect(stopsOf(3)).toEqual([0, 8, 18, 27]);
  expect(stopsOf(4)).toEqual([0, 8, 18, 28, 37]);
});

test("every route position has its own tile, inside the 10 by 12 map", () => {
  for (const corridors of [2, 3, 4]) {
    const seen = new Set<string>();
    for (let p = 0; p <= exitPosition(corridors); p++) {
      const { col, row } = tileAt(p, corridors);
      expect(col).toBeGreaterThanOrEqual(0);
      expect(col).toBeLessThan(10);
      expect(row).toBeGreaterThanOrEqual(0);
      expect(row).toBeLessThan(12);
      seen.add(`${col},${row}`);
    }
    expect(seen.size).toBe(exitPosition(corridors) + 1);
  }
});
