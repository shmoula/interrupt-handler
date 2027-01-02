import { expect, test } from "vitest";
import type { Stage } from "../src/call";
import { ROOMS } from "../src/rooms";
import { statusText } from "../src/status-line";
import { createWorld, type World } from "../src/world";
import { play } from "./play";

const room = (n: number) => {
  const r = ROOMS[n - 1];
  if (!r) throw new Error("no such room");
  return r;
};

const calling = (n: number, modemLine: number, stage: Stage): World => ({
  ...createWorld(room(n)),
  modemLine,
  call: { stage, elapsed: 5 },
});

test("with no call it names the modem's line", () => {
  expect(statusText(createWorld(room(1)))).toBe("MODEM ON LINE 3");
  expect(statusText(createWorld(room(3)))).toBe("MODEM ON LINE 4");
});

test("each stage has exactly the spec's text", () => {
  expect(statusText(calling(4, 4, "dial"))).toBe("ATDT 555-0199");
  expect(statusText(calling(4, 4, "carrier"))).toBe("CARRIER: LINE 4 FROZEN");
  expect(statusText(calling(4, 4, "negotiate"))).toBe("NEGOTIATE: LINES 3-5 FROZEN");
  expect(statusText(calling(4, 4, "connect"))).toBe("CONNECT: ALL LINES FROZEN");
});

test("NEGOTIATE names only lines that exist", () => {
  expect(statusText(calling(4, 3, "negotiate"))).toBe("NEGOTIATE: LINES 3-4 FROZEN");
  expect(statusText(calling(4, 5, "negotiate"))).toBe("NEGOTIATE: LINES 4-5 FROZEN");
  expect(statusText(calling(6, 7, "negotiate"))).toBe("NEGOTIATE: LINES 6-7 FROZEN");
});

test("with a single line NEGOTIATE names that line", () => {
  expect(statusText(calling(1, 3, "negotiate"))).toBe("NEGOTIATE: LINE 3 FROZEN");
});

test("the first second after hanging up reads ATH0, then the modem's line again", () => {
  // Hang up in step 60. The hang-up step and the 59 after it read ATH0: one second.
  const at = (seconds: number) => statusText(play(room(1), [{ at: 0, do: "dial" }, { at: 1, do: "hangup" }], seconds).world);
  expect(at(1)).toBe("ATDT 555-0199");
  expect(at(1 + 1 / 60)).toBe("ATH0");
  expect(at(2)).toBe("ATH0");
  expect(at(2 + 1 / 60)).toBe("MODEM ON LINE 3");
});

test("a new call ends ATH0 at once", () => {
  const world = play(room(1), [{ at: 0, do: "dial" }, { at: 1, do: "hangup" }, { at: 1.2, do: "dial" }], 1.5).world;
  expect(statusText(world)).toBe("ATDT 555-0199");
});
