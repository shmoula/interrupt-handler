import { expect, test } from "vitest";
import { waitAfterFailure } from "../src/failure";
import { SETTINGS } from "../src/settings";

test("a failed room waits for the crash time in the settings, then restarts", () => {
  const ms = SETTINGS.crashSeconds * 1000;
  expect(waitAfterFailure(0, ms - 1)).toEqual({ waitedMs: ms - 1, restart: false });
  expect(waitAfterFailure(ms - 1, 1)).toEqual({ waitedMs: 0, restart: true });
  expect(waitAfterFailure(0, ms)).toEqual({ waitedMs: 0, restart: true });
});

test("the wait adds up over many frames", () => {
  let waited = 0;
  let frames = 0;
  for (;;) {
    frames++;
    const result = waitAfterFailure(waited, 16);
    waited = result.waitedMs;
    if (result.restart) break;
  }
  expect(frames).toBe(Math.ceil((SETTINGS.crashSeconds * 1000) / 16));
});

test("time never runs backwards", () => {
  expect(waitAfterFailure(100, -50)).toEqual({ waitedMs: 100, restart: false });
});
