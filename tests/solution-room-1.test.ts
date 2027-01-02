import { expect, test } from "vitest";
import { ROOMS } from "../src/rooms";
import { stackKb } from "../src/stack";
import { play } from "./play";

const room = ROOMS[0];
if (!room) throw new Error("no room 1");

test("room 1: the known solution clears it with at most the gold stack", () => {
  const { world, events } = play(room, [
    { at: 0, do: "dial" },
    { at: 1.2, do: "walk" },
    { at: 4.5, do: "hangup" },
    { at: 5.3, do: "walk" },
  ]);
  expect(world.failure).toBeNull();
  expect(world.cleared).toBe(true);
  expect(events.some((e) => e.event.kind === "cleared")).toBe(true);
  expect(stackKb(world.stack)).toBeLessThanOrEqual(room.gold);
});

test("room 1: walking at once without dialing ends in being seen", () => {
  const { world } = play(room, [{ at: 0, do: "walk" }]);
  expect(world.failure).toEqual({ kind: "seen", device: "camera", line: 3 });
  expect(world.cleared).toBe(false);
});

test("room 1: dialing at 0 and never hanging up ends in a stack overflow", () => {
  const { world } = play(room, [{ at: 0, do: "dial" }]);
  expect(world.failure).toEqual({ kind: "overflow" });
});
