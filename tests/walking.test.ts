import { expect, test } from "vitest";
import { canWalk, nextStopPosition, pose, startWalker, startWalking, tileIndexOf, unitsPerStep, walkStep } from "../src/walking";

function walkSteps(walker: ReturnType<typeof startWalker>, corridors: number, steps: number) {
  let w = walker;
  for (let i = 0; i < steps; i++) w = walkStep(w, corridors);
  return w;
}

test("they walk 2 tiles per second, which is 2 units in each 1/60 s step", () => {
  expect(unitsPerStep()).toBe(2);
});

test("they stand still until WALK", () => {
  const w = walkSteps(startWalker(), 2, 100);
  expect(w.units).toBe(0);
});

test("one WALK takes them to the first safe spot in 4 seconds and there they stop", () => {
  const started = startWalking(startWalker(), 2);
  const almost = walkSteps(started, 2, 239);
  expect(almost.walking).toBe(true);
  expect(almost.units).toBe(478);
  const arrived = walkSteps(almost, 2, 1);
  expect(arrived).toEqual({ units: 480, nextStop: 2, walking: false });
  expect(walkSteps(arrived, 2, 500).units).toBe(480);
});

test("the next stop after the last safe spot is the exit, and after the exit there is none", () => {
  let w = walkSteps(startWalking(startWalker(), 2), 2, 240);
  expect(nextStopPosition(w, 2)).toBe(17);
  w = walkSteps(startWalking(w, 2), 2, 270);
  expect(w.units).toBe(17 * 60);
  expect(nextStopPosition(w, 2)).toBeNull();
  expect(canWalk(w, 2)).toBe(false);
  expect(startWalking(w, 2)).toBe(w);
});

test("WALK on the way changes nothing, and they never turn back", () => {
  const walking = walkSteps(startWalking(startWalker(), 2), 2, 50);
  expect(canWalk(walking, 2)).toBe(false);
  expect(startWalking(walking, 2)).toBe(walking);
  expect(walkSteps(walking, 2, 10).units).toBe(walking.units + 20);
});

test("at 4.5 tiles they have just entered tile 5", () => {
  expect(tileIndexOf(269)).toBe(4);
  expect(tileIndexOf(270)).toBe(5);
  expect(tileIndexOf(0)).toBe(0);
  expect(tileIndexOf(29)).toBe(0);
  expect(tileIndexOf(30)).toBe(1);
});

test("the arrowhead points the way they walk, including up the passage and left in corridor 2", () => {
  expect(pose(0, 2)).toMatchObject({ col: 1, row: 4, dx: 1, dy: 0 });
  expect(pose(30, 2)).toMatchObject({ col: 1.5, row: 4, dx: 1, dy: 0 });
  expect(pose(7 * 60 + 30, 2)).toMatchObject({ col: 8, row: 4.5, dx: 0, dy: 1 });
  expect(pose(8 * 60, 2)).toMatchObject({ col: 8, row: 5, dx: 0, dy: 1 });
  expect(pose(10 * 60, 2)).toMatchObject({ col: 8, row: 7, dx: -1, dy: 0 });
  expect(pose(17 * 60, 2)).toMatchObject({ col: 1, row: 7, dx: -1, dy: 0 });
});
