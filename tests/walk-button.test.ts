import { expect, test } from "vitest";
import { decide, type Context, type RawInput } from "../src/controls";
import { computeLayout, tileRect } from "../src/layout";
import { ROOMS } from "../src/rooms";
import { WALK_BUTTON_ID, walkEnabled, walkPart } from "../src/walk-button";
import { NO_INPUT, advance, createWorld } from "../src/world";

const layout = computeLayout({ width: 390, height: 844 }, { touch: true, bottomInset: 0, lineCount: 1 });
const room1 = ROOMS[0];
if (!room1) throw new Error("no room 1");
// These tests are about the button, so no device watches the route.
const room = { ...room1, lines: [] };

const context = (world = createWorld(room)): Context => ({ screen: "room", layout, world });
const press = (input: RawInput, ctx = context()) => decide(input, ctx, [walkPart]);
const key = (name: string, repeat = false): RawInput => ({ kind: "key", key: name, repeat });
const tap = (x: number, y: number): RawInput => ({ kind: "tap", x, y, onButton: false });

test("the WALK button, Right arrow and Enter all walk", () => {
  expect(press({ kind: "button", id: WALK_BUTTON_ID }).action).toEqual({ type: "walk" });
  expect(press(key("ArrowRight")).action).toEqual({ type: "walk" });
  expect(press(key("Enter")).action).toEqual({ type: "walk" });
});

test("other keys and other buttons don't walk", () => {
  expect(press(key("a")).action).toBeNull();
  expect(press(key("ArrowLeft")).action).toBeNull();
  expect(press({ kind: "button", id: "dial" }).action).toBeNull();
});

test("holding a key is one press", () => {
  expect(press(key("ArrowRight", true)).action).toBeNull();
  expect(press(key("Enter", true)).action).toBeNull();
});

test("in a room, Enter never also presses a focused button, even when held", () => {
  expect(press(key("Enter")).preventDefault).toBe(true);
  expect(press(key("Enter", true)).preventDefault).toBe(true);
  expect(press(key(" ")).preventDefault).toBe(true);
  expect(press(key("a")).preventDefault).toBe(false);
  expect(press({ kind: "button", id: WALK_BUTTON_ID }).preventDefault).toBe(false);
});

test("a tap on the next safe spot walks, and a tap elsewhere doesn't", () => {
  // Room 1 has two corridors: the first safe spot is position 8, column 8, row 5.
  const spot = tileRect(layout, 8, 5);
  const centre = { x: spot.x + spot.width / 2, y: spot.y + spot.height / 2 };
  expect(press({ kind: "tap", ...centre, onButton: false }).action).toEqual({ type: "walk" });
  expect(press({ kind: "tap", ...centre, onButton: true }).action).toBeNull();
  const start = tileRect(layout, 1, 4);
  expect(press(tap(start.x + 10, start.y + 10)).action).toBeNull();
});

test("the tap area around a 24 px tile reaches 12 px past each edge", () => {
  const spot = tileRect(layout, 8, 5);
  const cy = spot.y + spot.height / 2;
  expect(press(tap(spot.x - 11, cy)).action).toEqual({ type: "walk" });
  expect(press(tap(spot.x - 13, cy)).action).toBeNull();
  expect(press(tap(spot.x + spot.width + 11, cy)).action).toEqual({ type: "walk" });
});

test("after the first safe spot, the tap target is the exit", () => {
  let world = advance(createWorld(room), 4000, { walk: true }).world;
  expect(world.walker.units).toBe(480);
  const oldSpot = tileRect(layout, 8, 5);
  expect(press(tap(oldSpot.x + 12, oldSpot.y + 12), context(world)).action).toBeNull();
  const exit = tileRect(layout, 1, 7);
  expect(press(tap(exit.x + 12, exit.y + 12), context(world)).action).toEqual({ type: "walk" });
  world = advance(world, 5000, { walk: true }).world;
  expect(world.cleared).toBe(true);
  expect(press(tap(exit.x + 12, exit.y + 12), context(world)).action).toBeNull();
});

test("WALK is dimmed on the way and after the exit, and lit while standing at a stop", () => {
  const start = createWorld(room);
  expect(walkEnabled(start)).toBe(true);
  const onTheWay = advance(start, 500, { walk: true }).world;
  expect(walkEnabled(onTheWay)).toBe(false);
  const atSpot = advance(onTheWay, 4000, NO_INPUT).world;
  expect(walkEnabled(atSpot)).toBe(true);
  const cleared = advance(atSpot, 6000, { walk: true }).world;
  expect(walkEnabled(cleared)).toBe(false);
});
