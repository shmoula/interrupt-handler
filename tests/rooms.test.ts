import { expect, test } from "vitest";
import { ROOMS, roomFromSearch } from "../src/rooms";
import { SETTINGS } from "../src/settings";

test("there are six rooms with the spec's names, corridors, gold and modem lines", () => {
  expect(ROOMS.map((r) => [r.number, r.name, r.corridors, r.gold, r.modemLine])).toEqual([
    [1, "DIAL", 2, 100, 3],
    [2, "SWING", 2, 140, 3],
    [3, "DOOR", 2, 220, 4],
    [4, "BETWEEN", 2, 310, 3],
    [5, "SLAM", 2, 340, 3],
    [6, "CORE", 4, 420, 3],
  ]);
});

test("silver comes from the settings", () => {
  for (const r of ROOMS) expect(r.silver).toBe(SETTINGS.silver[r.number]);
});

test("lines are numbered from 3 upwards without gaps", () => {
  for (const r of ROOMS) expect(r.lines.map((l) => l.number)).toEqual(r.lines.map((_, i) => 3 + i));
  expect(ROOMS.map((r) => r.lines.length)).toEqual([1, 1, 3, 3, 3, 5]);
});

test("room 5 holds a door on line 4 and room 6 a turret on line 7", () => {
  expect(ROOMS[4]?.lines[1]).toEqual({
    number: 4,
    device: { kind: "door", at: 14, openSeconds: 1.5, shutSeconds: 2.5 },
    icon: { col: 4, row: 7 },
  });
  expect(ROOMS[5]?.lines[4]).toEqual({
    number: 7,
    device: { kind: "turret", areas: [[2, 6], [11, 16]] },
    icon: { col: 5, row: 2 },
  });
  expect(ROOMS[2]?.lines[1]).toEqual({ number: 4, device: null, icon: null });
});

test("every room has text and a hint", () => {
  expect(ROOMS[0]?.text).toBe("A FROZEN CAMERA IS BLIND. DIAL, THEN WALK.");
  expect(ROOMS[5]?.hint).toBe("USE ONE CALL FOR EACH CORRIDOR. THE LAST ONE IS LIKE ROOM 5.");
});

test("?room=N picks a room from 1 to 6 and ignores everything else", () => {
  expect(roomFromSearch("?room=1", 6)).toBe(0);
  expect(roomFromSearch("?room=6", 6)).toBe(5);
  expect(roomFromSearch("?room=7", 6)).toBeNull();
  expect(roomFromSearch("?room=0", 6)).toBeNull();
  expect(roomFromSearch("?room=2.5", 6)).toBeNull();
  expect(roomFromSearch("?room=abc", 6)).toBeNull();
  expect(roomFromSearch("?room=", 6)).toBeNull();
  expect(roomFromSearch("", 6)).toBeNull();
});
