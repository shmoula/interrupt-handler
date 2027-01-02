import { expect, test } from "vitest";
import { enterStage, frozenLines, stageLength } from "../src/call";
import { ROOMS } from "../src/rooms";
import { createWorld, stepWorld } from "../src/world";
import { play } from "./play";

const room = (n: number) => {
  const r = ROOMS[n - 1];
  if (!r) throw new Error("no such room");
  return r;
};

test("the stages last 90, 180 and 180 steps, and CONNECT until hang-up", () => {
  expect(stageLength("dial")).toBe(90);
  expect(stageLength("carrier")).toBe(180);
  expect(stageLength("negotiate")).toBe(180);
  expect(stageLength("connect")).toBeNull();
});

test("a stage ends when its steps are spent, and the next starts from 0", () => {
  expect(enterStage({ stage: "dial", elapsed: 89 })).toEqual({ call: { stage: "dial", elapsed: 89 }, started: null });
  expect(enterStage({ stage: "dial", elapsed: 90 })).toEqual({ call: { stage: "carrier", elapsed: 0 }, started: "carrier" });
  expect(enterStage({ stage: "connect", elapsed: 5000 }).started).toBeNull();
});

test("frozen lines for a list of five, with the modem in the middle, first and last", () => {
  const lines = [3, 4, 5, 6, 7];
  expect(frozenLines(null, 5, lines)).toEqual([]);
  expect(frozenLines("dial", 5, lines)).toEqual([]);
  expect(frozenLines("carrier", 5, lines)).toEqual([5]);
  expect(frozenLines("negotiate", 5, lines)).toEqual([4, 5, 6]);
  expect(frozenLines("negotiate", 3, lines)).toEqual([3, 4]);
  expect(frozenLines("negotiate", 7, lines)).toEqual([6, 7]);
  expect(frozenLines("connect", 5, lines)).toEqual(lines);
});

test("a list with one line freezes only that line, and an EMPTY line freezes like any other", () => {
  expect(frozenLines("negotiate", 3, [3])).toEqual([3]);
  expect(frozenLines("carrier", 3, [3])).toEqual([3]);
  // Room 4: LINE 4 is EMPTY, and its neighbours are the two cameras.
  expect(frozenLines("carrier", 4, [3, 4, 5])).toEqual([4]);
  expect(frozenLines("negotiate", 4, [3, 4, 5])).toEqual([3, 4, 5]);
});

test("the step that starts a call is the first of DIAL's 90, and CARRIER freezes from the 91st", () => {
  let world = stepWorld(createWorld(room(1)), { walk: false, dial: true }).world;
  expect(world.call).toEqual({ stage: "dial", elapsed: 1 });
  for (let i = 0; i < 89; i++) world = stepWorld(world, { walk: false }).world;
  // 90 steps taken, all in DIAL: nothing frozen, the clock has run every step.
  expect(world.call).toEqual({ stage: "dial", elapsed: 90 });
  expect(world.clocks).toEqual([90]);
  const carrier = stepWorld(world, { walk: false });
  expect(carrier.world.call).toEqual({ stage: "carrier", elapsed: 1 });
  expect(carrier.events).toEqual([{ kind: "stage", stage: "carrier" }]);
  // Lines are frozen before device clocks move, so the clock does not move in step 91.
  expect(carrier.world.clocks).toEqual([90]);
});

test("a device clock starts at 0, and counts only steps in which its line wasn't frozen", () => {
  expect(createWorld(room(5)).clocks).toEqual([0, 0, 0]);
  // Modem on LINE 3. Steps 0-89 DIAL (nothing frozen), 90-269 CARRIER (LINE 3), 270-449 NEGOTIATE (3 and 4).
  expect(play(room(5), [{ at: 0, do: "dial" }], 4.5).world.clocks).toEqual([90, 270, 270]);
  expect(play(room(5), [{ at: 0, do: "dial" }], 7.5).world.clocks).toEqual([90, 270, 450]);
});

test("every new call begins at DIAL, and hanging up works in every stage", () => {
  for (const hangUpAt of [1, 3, 6, 10]) {
    const { world, events } = play(
      room(1),
      [{ at: 0, do: "dial" }, { at: hangUpAt, do: "hangup" }, { at: hangUpAt + 0.5, do: "dial" }],
      hangUpAt + 1,
    );
    expect(events.filter((e) => e.event.kind === "hangup")).toHaveLength(1);
    expect(world.call).toEqual({ stage: "dial", elapsed: 30 });
  }
});

test("each step reports dialing, each stage starting, and hanging up", () => {
  const { events } = play(room(1), [{ at: 0, do: "dial" }, { at: 9, do: "hangup" }], 9.5);
  expect(events).toEqual([
    { step: 0, event: { kind: "dialing" } },
    { step: 0, event: { kind: "stage", stage: "dial" } },
    { step: 90, event: { kind: "stage", stage: "carrier" } },
    { step: 270, event: { kind: "stage", stage: "negotiate" } },
    { step: 450, event: { kind: "stage", stage: "connect" } },
    { step: 540, event: { kind: "hangup" } },
  ]);
});

test("after hanging up nothing is frozen and devices carry on from where they stopped", () => {
  // Hang up in step 270: the clock ran in steps 0-89 only, then stood still in 90-269, and runs again from 270.
  const { world } = play(room(1), [{ at: 0, do: "dial" }, { at: 4.5, do: "hangup" }], 5.5);
  expect(world.call).toBeNull();
  expect(world.clocks).toEqual([90 + 60]);
});

test("the modem moves only when no call runs, and only to a line that exists", () => {
  const plugged = (line: number, dial = false) =>
    stepWorld(createWorld(room(4)), { walk: false, plug: line, dial }).world.modemLine;
  expect(plugged(4)).toBe(4);
  expect(plugged(9)).toBe(3);
  expect(plugged(2)).toBe(3);
  // During a call the modem stays.
  const calling = stepWorld(createWorld(room(4)), { walk: false, dial: true }).world;
  expect(stepWorld(calling, { walk: false, plug: 5 }).world.modemLine).toBe(3);
  // Plugging and dialing in one step plugs first.
  expect(plugged(5, true)).toBe(5);
});
