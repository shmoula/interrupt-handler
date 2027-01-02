import { expect, test } from "vitest";
import { screenToShow } from "../src/screen";

test("for now the only screen is the room", () => {
  expect(screenToShow({ current: "room" })).toBe("room");
});
