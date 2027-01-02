import { expect, test } from "vitest";
import { STACK_LIMIT, addToStack, stackIsAmber, stackKb, stackText } from "../src/stack";
import { ROOMS } from "../src/rooms";
import { createWorld, stepWorld } from "../src/world";
import { play, stepOf } from "./play";

const room = (n: number) => {
  const r = ROOMS[n - 1];
  if (!r) throw new Error("no such room");
  return r;
};

test("the stack is 0 when a room starts, in whole units", () => {
  const world = createWorld(room(1));
  expect(world.stack).toBe(0);
  expect(Number.isInteger(world.stack)).toBe(true);
});

test("a call to the end of CARRIER costs 90 KB, and to the end of NEGOTIATE 210 KB", () => {
  const carrier = play(room(1), [{ at: 0, do: "dial" }, { at: 4.5, do: "hangup" }], 5);
  expect(stackKb(carrier.world.stack)).toBe(90);
  expect(carrier.world.stack).toBe(90 * 60);
  const negotiate = play(room(1), [{ at: 0, do: "dial" }, { at: 7.5, do: "hangup" }], 8);
  expect(stackKb(negotiate.world.stack)).toBe(210);
});

test("the stack is shown rounded up", () => {
  expect(stackKb(0)).toBe(0);
  expect(stackKb(1)).toBe(1);
  expect(stackKb(60)).toBe(1);
  expect(stackKb(61)).toBe(2);
  expect(stackText(120 * 60)).toBe("STACK 120/640");
  expect(stackText(1)).toBe("STACK 1/640");
});

test("the stack never goes down, not even after hanging up", () => {
  let world = createWorld(room(1));
  let last = 0;
  for (let step = 0; step < stepOf(10); step++) {
    const input = step === 0 || step === stepOf(5) || step === stepOf(6) ? { walk: false, dial: true } : { walk: false };
    world = stepWorld(world, input).world;
    expect(world.stack).toBeGreaterThanOrEqual(last);
    last = world.stack;
  }
  expect(last).toBeGreaterThan(0);
  expect(addToStack(500, -20)).toBe(500);
});

test("the stack stands still when no call runs", () => {
  const { world } = play(room(1), [{ at: 0, do: "dial" }, { at: 1, do: "hangup" }], 6);
  expect(world.stack).toBe(60 * 20);
  expect(world.call).toBeNull();
});

test("the bar is amber from 480 KB", () => {
  expect(stackIsAmber(479 * 60)).toBe(false);
  expect(stackIsAmber(480 * 60)).toBe(true);
  expect(stackIsAmber(STACK_LIMIT)).toBe(true);
});

test("room 1 with a dial at 0 and no hang-up ends in a stack overflow after about 12.9 s", () => {
  const { world, events } = play(room(1), [{ at: 0, do: "dial" }], 30);
  expect(world.failure).toEqual({ kind: "overflow" });
  expect(world.stack).toBe(STACK_LIMIT);
  expect(stackText(world.stack)).toBe("STACK 640/640");
  expect(world.cleared).toBe(false);
  const overflow = events.filter((e) => e.event.kind === "overflow");
  expect(overflow).toEqual([{ step: 772, event: { kind: "overflow" } }]);
  expect(world.step / 60).toBeCloseTo(12.9, 1);
});

test("a failed room stands still", () => {
  const failed = play(room(1), [{ at: 0, do: "dial" }], 30).world;
  const after = stepWorld(failed, { walk: true, dial: true });
  expect(after.world).toBe(failed);
  expect(after.events).toEqual([]);
});

test("a room starts again with the stack at 0, exactly the same", () => {
  const failed = play(room(1), [{ at: 0, do: "dial" }], 30).world;
  expect(failed.stack).toBeGreaterThan(0);
  expect(createWorld(failed.room)).toEqual(createWorld(room(1)));
  expect(createWorld(failed.room).stack).toBe(0);
});
