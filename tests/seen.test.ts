import { expect, test } from "vitest";
import { ROOMS } from "../src/rooms";
import { seenAt } from "../src/seen";
import { UNITS_PER_TILE } from "../src/walking";
import { createWorld, stepWorld } from "../src/world";

const room = (n: number) => {
  const r = ROOMS[n - 1];
  if (!r) throw new Error("no such room");
  return r;
};
const at = (position: number) => position * UNITS_PER_TILE;

test("the first and last watched tile see them, and the tiles either side do not", () => {
  const r = room(1);
  const seenOn = (p: number) => seenAt(r, [0], [], at(p));
  expect(seenOn(1)).toBeNull();
  expect(seenOn(2)).toEqual({ kind: "seen", device: "camera", line: 3 });
  expect(seenOn(6)).toEqual({ kind: "seen", device: "camera", line: 3 });
  expect(seenOn(7)).toBeNull();
});

test("the tile nearest their position counts: 1.5 has entered tile 2, 6.49 is still on tile 6", () => {
  const r = room(1);
  expect(seenAt(r, [0], [], 90)).not.toBeNull();
  expect(seenAt(r, [0], [], 89)).toBeNull();
  expect(seenAt(r, [0], [], at(6) + 29)).not.toBeNull();
  expect(seenAt(r, [0], [], at(6) + 30)).toBeNull();
});

test("a frozen camera sees nothing", () => {
  expect(seenAt(room(1), [0], [3], at(4))).toBeNull();
});

test("safe spots are never seen", () => {
  const r = room(4);
  for (const stop of [0, 8, 18]) expect(seenAt(r, [0, 0, 0], [], at(stop))).toBeNull();
});

test("two devices seeing them in the same step: the lower line number is named", () => {
  expect(seenAt(room(4), [0, 0, 0], [], at(13))).toEqual({ kind: "seen", device: "camera", line: 3 });
  expect(seenAt(room(4), [0, 0, 0], [3], at(13))).toEqual({ kind: "seen", device: "camera", line: 5 });
});

test("walking into the stripes fails the room at once and the step reports it", () => {
  let world = createWorld(room(1));
  let result = stepWorld(world, { walk: true });
  world = result.world;
  expect(result.events).toEqual([]);
  // Tile 2 is entered at position 1.5, after 45 steps in all.
  // The loop is bounded, so a detection regression fails the assertions and can't hang.
  for (let i = 1; i < 45; i++) {
    result = stepWorld(world, { walk: false });
    world = result.world;
  }
  expect(world.step).toBe(45);
  expect(world.failure).toEqual({ kind: "seen", device: "camera", line: 3 });
  expect(result.events).toEqual([{ kind: "seen", device: "camera", line: 3 }]);
  expect(world.cleared).toBe(false);
  // A failed room stands still.
  expect(stepWorld(world, { walk: false })).toEqual({ world, events: [] });
});

test("hanging up while standing in the stripes thaws the camera, and it sees them in that very step", () => {
  let world = createWorld(room(1));
  world = stepWorld(world, { walk: false, dial: true }).world;
  for (let i = 0; i < 100; i++) world = stepWorld(world, { walk: false }).world;
  expect(world.call?.stage).toBe("carrier");
  // Standing in the stripes is safe while the camera is frozen.
  world = { ...world, walker: { ...world.walker, units: at(4) } };
  world = stepWorld(world, { walk: false }).world;
  expect(world.failure).toBeNull();
  const result = stepWorld(world, { walk: false, dial: true });
  expect(result.world.failure).toEqual({ kind: "seen", device: "camera", line: 3 });
  expect(result.events.map((e) => e.kind)).toEqual(["hangup", "seen"]);
});
