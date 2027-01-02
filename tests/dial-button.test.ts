import { expect, test } from "vitest";
import { decide, gameTakesKey, toStepInput, type Context, type RawInput } from "../src/controls";
import { DIAL_BUTTON_ID, dialEnabled, dialLabel, dialPart } from "../src/dial-button";
import { computeLayout } from "../src/layout";
import { ROOMS } from "../src/rooms";
import { walkPart } from "../src/walk-button";
import { createWorld, stepWorld, type World } from "../src/world";

const layout = computeLayout({ width: 390, height: 844 }, { touch: true, bottomInset: 0, lineCount: 1 });
const room = ROOMS[0];
if (!room) throw new Error("no room 1");
const idle = createWorld(room);
const calling: World = { ...idle, call: { stage: "carrier", elapsed: 3 } };

const press = (input: RawInput, world = idle) => {
  const context: Context = { screen: "room", layout, world };
  return decide(input, context, [walkPart, dialPart]);
};
const key = (name: string, repeat = false): RawInput => ({ kind: "key", key: name, repeat });

test("the button and Space dial", () => {
  expect(press({ kind: "button", id: DIAL_BUTTON_ID }).action).toEqual({ type: "dial" });
  expect(press(key(" ")).action).toEqual({ type: "dial" });
});

test("the same press hangs up during a call, and the button reads HANG UP", () => {
  expect(press(key(" "), calling).action).toEqual({ type: "dial" });
  expect(dialLabel(idle)).toBe("DIAL");
  expect(dialLabel(calling)).toBe("HANG UP");
});

test("holding Space is one press", () => {
  expect(press(key(" ", true)).action).toBeNull();
});

test("Space never also presses a focused button, on key down or key up", () => {
  expect(press(key(" ")).preventDefault).toBe(true);
  expect(press(key(" ", true)).preventDefault).toBe(true);
  expect(gameTakesKey("room", " ")).toBe(true);
  expect(gameTakesKey("room", "Enter")).toBe(true);
  expect(gameTakesKey("room", "a")).toBe(false);
});

test("WALK still works during a call", () => {
  expect(press(key("Enter"), calling).action).toEqual({ type: "walk" });
  expect(press({ kind: "button", id: "walk" }, calling).action).toEqual({ type: "walk" });
});

test("other keys and buttons don't dial", () => {
  expect(press(key("d")).action).toBeNull();
  expect(press({ kind: "button", id: "walk" }).action).not.toEqual({ type: "dial" });
  expect(press({ kind: "tap", x: 1, y: 1, onButton: false }).action).toBeNull();
});

test("DIAL is dimmed once the room is cleared or failed", () => {
  expect(dialEnabled(idle)).toBe(true);
  expect(dialEnabled(calling)).toBe(true);
  expect(dialEnabled({ ...idle, cleared: true })).toBe(false);
  expect(dialEnabled({ ...idle, failure: { kind: "overflow" } })).toBe(false);
});

test("an action becomes the rules' input, and dialing starts a call that the same press ends", () => {
  expect(toStepInput(null)).toEqual({ walk: false });
  expect(toStepInput({ type: "walk" })).toEqual({ walk: true });
  const started = stepWorld(idle, toStepInput({ type: "dial" }));
  expect(started.world.call).toEqual({ stage: "dial", elapsed: 1 });
  const ended = stepWorld(started.world, toStepInput({ type: "dial" }));
  expect(ended.world.call).toBeNull();
  expect(ended.events).toEqual([{ kind: "hangup" }]);
});
