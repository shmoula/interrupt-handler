import { expect, test } from "vitest";
import { canvasSize } from "../src/viewport";

test("the canvas matches the screen's sharpness, up to double", () => {
  expect(canvasSize({ width: 390, height: 844 }, 3)).toEqual({ width: 780, height: 1688, scale: 2 });
  expect(canvasSize({ width: 1280, height: 800 }, 1)).toEqual({ width: 1280, height: 800, scale: 1 });
});
