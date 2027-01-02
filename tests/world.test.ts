import { expect, test } from "vitest";
import { ROOMS } from "../src/rooms";
import { NO_INPUT, advance, createWorld, stepWorld } from "../src/world";

const room = (n: number) => {
  const r = ROOMS[n - 1];
  if (!r) throw new Error("no such room");
  // These tests are about walking and stepping, so no device watches the route.
  return { ...r, lines: [] };
};

test("a new world is at step 0, standing at the start, not cleared", () => {
  const w = createWorld(room(1));
  expect(w.step).toBe(0);
  expect(w.walker.units).toBe(0);
  expect(w.cleared).toBe(false);
});

test("a step with WALK starts walking in that same step", () => {
  const { world } = stepWorld(createWorld(room(1)), { walk: true });
  expect(world.step).toBe(1);
  expect(world.walker.units).toBe(2);
});

test("a step without input leaves them standing", () => {
  const { world, events } = stepWorld(createWorld(room(1)), NO_INPUT);
  expect(world.walker.units).toBe(0);
  expect(events).toEqual([]);
});

test("the room is cleared in the step where they reach the exit, and then it stops", () => {
  let w = createWorld(room(1));
  w = stepWorld(w, { walk: true }).world;
  w = advance(w, 4000, NO_INPUT).world; // to the safe spot
  expect(w.walker.units).toBe(480);
  const toExit = advance(w, 1000 * (270 / 60) + 1000, { walk: true });
  expect(toExit.world.cleared).toBe(true);
  expect(toExit.events).toEqual([{ kind: "cleared" }]);
  expect(toExit.world.walker.units).toBe(17 * 60);
  const after = advance(toExit.world, 5000, { walk: true });
  expect(after.steps).toBe(0);
  expect(after.world.step).toBe(toExit.world.step);
  expect(after.events).toEqual([]);
});

test("room 6 has four corridors, so its exit is at position 37", () => {
  let w = createWorld(room(6));
  for (let leg = 0; leg < 4; leg++) w = advance(w, 10000, { walk: true }).world;
  expect(w.cleared).toBe(true);
  expect(w.walker.units).toBe(37 * 60);
});

test("the same total time in different frame sizes gives the same result", () => {
  const run = (frames: number[]) => {
    let w = createWorld(room(1));
    let pending = { walk: true };
    for (const ms of frames) {
      const result = advance(w, ms, pending);
      w = result.world;
      // Like the game loop: an input waits until a step has used it.
      if (result.steps > 0) pending = NO_INPUT as typeof pending;
    }
    return w;
  };
  const whole = run([3000]);
  expect(run(Array(300).fill(10))).toEqual(whole);
  expect(run(Array(120).fill(25))).toEqual(whole);
  expect(run([1000, 1000, 1000])).toEqual(whole);
  expect(run([7, 993, 1500, 500])).toEqual(whole);
  expect(whole.step).toBe(180);
});

test("a frame shorter than a step keeps its time and the input waits for the next step", () => {
  const first = advance(createWorld(room(1)), 10, { walk: true });
  expect(first.steps).toBe(0);
  expect(first.world.walker.units).toBe(0);
  const second = advance(first.world, 10, { walk: true });
  expect(second.steps).toBe(1);
  expect(second.world.walker.units).toBe(2);
});

test("the input counts in the first step only", () => {
  // 5 s is past the first safe spot: repeated input would walk on to 600 units.
  const { world } = advance(createWorld(room(1)), 5000, { walk: true });
  expect(world.step).toBe(300);
  expect(world.walker.units).toBe(480);
  expect(world.walker.walking).toBe(false);
});
