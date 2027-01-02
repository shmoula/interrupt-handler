import { SETTINGS } from "./settings";

/** A run of route positions, both ends included. */
export type Span = readonly [from: number, to: number];

/** Devices are data only for now: nothing draws or runs them yet. */
export type Device =
  | { kind: "camera"; watches: readonly Span[] }
  | { kind: "turret"; areas: readonly Span[] }
  | { kind: "door"; at: number; openSeconds: number; shutSeconds: number };

export interface Line {
  /** LINE 3 upwards. */
  number: number;
  device: Device | null;
  /** Where the device is drawn, as column and row (rows count from the bottom). */
  icon: { col: number; row: number } | null;
}

export interface Room {
  number: number;
  name: string;
  corridors: 2 | 3 | 4;
  modemLine: number;
  gold: number;
  silver: number;
  text: string;
  hint: string;
  lines: readonly Line[];
}

const camera = (...watches: Span[]): Device => ({ kind: "camera", watches });
const turret = (...areas: Span[]): Device => ({ kind: "turret", areas });
const door = (at: number, openSeconds: number, shutSeconds: number): Device => ({ kind: "door", at, openSeconds, shutSeconds });
const line = (number: number, device: Device | null, col = 0, row = 0): Line => ({
  number,
  device,
  icon: device ? { col, row } : null,
});

function room(fields: Omit<Room, "silver">): Room {
  return { ...fields, silver: SETTINGS.silver[fields.number] ?? 0 };
}

export const ROOMS: readonly Room[] = [
  room({
    number: 1, name: "DIAL", corridors: 2, modemLine: 3, gold: 100,
    text: "A FROZEN CAMERA IS BLIND. DIAL, THEN WALK.",
    hint: "WAIT FOR THE STRIPES TO VANISH. THEN WALK.",
    lines: [line(3, camera([2, 6]), 5, 5)],
  }),
  room({
    number: 2, name: "SWING", corridors: 2, modemLine: 3, gold: 140,
    text: "A FROZEN TURRET STAYS WHERE IT POINTS.",
    hint: "DIAL JUST BEFORE THE TURRET TURNS AWAY FROM YOUR PATH.",
    lines: [line(3, turret([2, 6], [11, 16]), 5, 5)],
  }),
  room({
    number: 3, name: "DOOR", corridors: 2, modemLine: 4, gold: 220,
    text: "A SHUT DOOR MAKES YOU WAIT IN THE OPEN.",
    hint: "DIAL JUST BEFORE THE DOOR OPENS.",
    lines: [line(3, camera([2, 6], [11, 16]), 5, 5), line(4, null), line(5, door(14, 1.5, 3), 4, 7)],
  }),
  room({
    number: 4, name: "BETWEEN", corridors: 2, modemLine: 3, gold: 310,
    text: "HOLD LONGER. THE LINES NEXT TO YOURS FREEZE TOO.",
    hint: "PLUG INTO THE EMPTY LINE. HOLD UNTIL BOTH CAMERAS FREEZE.",
    lines: [line(3, camera([2, 6], [11, 13]), 6, 5), line(4, null), line(5, camera([13, 15]), 4, 8)],
  }),
  room({
    number: 5, name: "SLAM", corridors: 2, modemLine: 3, gold: 340,
    text: "A FROZEN DOOR STAYS AS IT IS.",
    hint: "PLUG INTO THE DOOR. FREEZE IT OPEN. KEEP HOLDING.",
    lines: [line(3, camera([2, 6], [11, 13]), 6, 5), line(4, door(14, 1.5, 2.5), 4, 7), line(5, camera([12, 15]), 5, 8)],
  }),
  room({
    number: 6, name: "CORE", corridors: 4, modemLine: 3, gold: 420,
    text: "EVERYTHING YOU KNOW. ONE STACK.",
    hint: "USE ONE CALL FOR EACH CORRIDOR. THE LAST ONE IS LIKE ROOM 5.",
    lines: [
      line(3, camera([22, 25], [32, 34]), 5, 8),
      line(4, door(34, 2, 2), 4, 10),
      line(5, camera([33, 35]), 4, 11),
      line(6, null),
      line(7, turret([2, 6], [11, 16]), 5, 2),
    ],
  }),
];

/** `?room=N` with N from 1 to the number of rooms gives that room's index. Anything else is ignored. */
export function roomFromSearch(search: string, roomCount: number): number | null {
  const value = new URLSearchParams(search).get("room");
  if (value === null || !/^[1-9]\d*$/.test(value)) return null;
  const number = Number(value);
  return number <= roomCount ? number - 1 : null;
}
