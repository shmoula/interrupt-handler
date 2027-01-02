import { expect, test } from "vitest";
import { decide, type Context, type RawInput } from "../src/controls";
import { computeLayout } from "../src/layout";
import { lineButtonId, lineOfButton, modemPart, plugInto } from "../src/modem";
import { ROOMS } from "../src/rooms";
import { createWorld, stepWorld, type World } from "../src/world";

const layout = computeLayout({ width: 390, height: 844 }, { touch: true, bottomInset: 0, lineCount: 3 });
const room = (n: number) => {
  const r = ROOMS[n - 1];
  if (!r) throw new Error("no such room");
  return r;
};
const press = (input: RawInput, world: World) => {
  const context: Context = { screen: "room", layout, world };
  return decide(input, context, [modemPart]).action;
};
const key = (name: string, repeat = false): RawInput => ({ kind: "key", key: name, repeat });
const button = (line: number): RawInput => ({ kind: "button", id: lineButtonId(line) });

const room4 = createWorld(room(4)); // lines 3, 4, 5; modem on 3
const on = (world: World, modemLine: number): World => ({ ...world, modemLine });

test("tapping a line plugs the modem into it", () => {
  expect(press(button(4), room4)).toEqual({ type: "plug", line: 4 });
  expect(press(button(5), room4)).toEqual({ type: "plug", line: 5 });
});

test("the number keys 3 to 7 plug into that line, if it exists", () => {
  expect(press(key("4"), room4)).toEqual({ type: "plug", line: 4 });
  expect(press(key("5"), room4)).toEqual({ type: "plug", line: 5 });
  expect(press(key("6"), room4)).toBeNull();
  expect(press(key("7"), room4)).toBeNull();
  expect(press(key("2"), room4)).toBeNull();
  expect(press(key("8"), room4)).toBeNull();
  expect(press(key("7"), createWorld(room(6)))).toEqual({ type: "plug", line: 7 });
});

test("Up and Down move one line and stop at the ends of the list", () => {
  expect(press(key("ArrowDown"), on(room4, 3))).toEqual({ type: "plug", line: 4 });
  expect(press(key("ArrowDown"), on(room4, 4))).toEqual({ type: "plug", line: 5 });
  expect(press(key("ArrowDown"), on(room4, 5))).toBeNull();
  expect(press(key("ArrowUp"), on(room4, 5))).toEqual({ type: "plug", line: 4 });
  expect(press(key("ArrowUp"), on(room4, 3))).toBeNull();
});

test("a list with one line has nowhere to go", () => {
  const one = createWorld(room(1));
  expect(press(key("ArrowUp"), one)).toBeNull();
  expect(press(key("ArrowDown"), one)).toBeNull();
  expect(press(key("3"), one)).toEqual({ type: "plug", line: 3 });
});

test("nothing moves the modem during a call", () => {
  const calling: World = { ...room4, call: { stage: "carrier", elapsed: 3 } };
  expect(press(button(4), calling)).toBeNull();
  expect(press(key("4"), calling)).toBeNull();
  expect(press(key("ArrowDown"), calling)).toBeNull();
});

test("a held key is one press", () => {
  expect(decide(key("ArrowDown", true), { screen: "room", layout, world: room4 }, [modemPart]).action).toBeNull();
});

test("a button that is not a line does nothing", () => {
  expect(press({ kind: "button", id: "dial" }, room4)).toBeNull();
  expect(press({ kind: "button", id: "line-x" }, room4)).toBeNull();
  expect(press({ kind: "tap", x: 10, y: 10, onButton: false }, room4)).toBeNull();
});

test("the rules move the modem at once, free of cost, and only when no call runs", () => {
  const moved = stepWorld(room4, { walk: false, plug: 4 });
  expect(moved.world.modemLine).toBe(4);
  expect(moved.world.stack).toBe(0);
  expect(moved.events).toEqual([]);
  expect(stepWorld(room4, { walk: false, plug: 9 }).world.modemLine).toBe(3);
  const calling = stepWorld(room4, { walk: false, dial: true }).world;
  expect(stepWorld(calling, { walk: false, plug: 5 }).world.modemLine).toBe(3);
});

test("plugInto and the button ids", () => {
  expect(plugInto(room(4), 3, false, 5)).toBe(5);
  expect(plugInto(room(4), 3, true, 5)).toBe(3);
  expect(plugInto(room(4), 3, false, 6)).toBe(3);
  expect(lineOfButton(lineButtonId(5))).toBe(5);
  expect(lineOfButton("walk")).toBeNull();
});
