import { expect, test } from "vitest";
import { ROOMS } from "../src/rooms";
import { stackKb } from "../src/stack";
import { play } from "./play";

const room = ROOMS[3];
if (!room) throw new Error("no room 4");

test("room 4: the known solution clears it with at most the gold stack", () => {
  const { world } = play(room, [
    { at: 0, do: "dial" },
    { at: 1.2, do: "walk" },
    { at: 4.5, do: "hangup" },
    { at: 4.7, do: "plug", line: 4 },
    { at: 4.7, do: "dial" },
    { at: 8.4, do: "walk" },
    { at: 12.3, do: "hangup" },
  ]);
  expect(world.failure).toBeNull();
  expect(world.cleared).toBe(true);
  expect(stackKb(world.stack)).toBeLessThanOrEqual(room.gold);
});

test("room 4: walking at once without dialing ends in being seen", () => {
  const { world } = play(room, [{ at: 0, do: "walk" }]);
  expect(world.failure).toEqual({ kind: "seen", device: "camera", line: 3 });
});

test("room 4: dialing on the empty line freezes both cameras at NEGOTIATE", () => {
  const { world } = play(room, [
    { at: 0, do: "plug", line: 4 },
    { at: 0, do: "dial" },
    { at: 4.5, do: "walk" },
    { at: 8.6, do: "hangup" },
  ]);
  expect(world.failure).toBeNull();
  expect(world.walker.units).toBe(8 * 60);
});
