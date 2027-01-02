import { expect, test } from "vitest";
import { decide, gameTakesKey, type Context, type RawInput } from "../src/controls";
import { crashCause, crashPressCounts, hexChangesNow } from "../src/crash";
import { waitAfterFailure } from "../src/failure";
import { computeLayout } from "../src/layout";
import { PARTS } from "../src/parts";
import { SETTINGS } from "../src/settings";

const layout = computeLayout({ width: 390, height: 844 }, { touch: true, bottomInset: 0, lineCount: 1 });
const onCrash = (crashMs: number): Context => ({ screen: "crash", layout, world: null, crashMs });
const key = (name: string, repeat = false): RawInput => ({ kind: "key", key: name, repeat });
const tap: RawInput = { kind: "tap", x: 100, y: 300, onButton: false };

test("the cause names the device and its real line", () => {
  expect(crashCause({ kind: "seen", device: "camera", line: 3 })).toBe("CAMERA ON LINE 3 SAW YOU");
  expect(crashCause({ kind: "seen", device: "turret", line: 7 })).toBe("TURRET ON LINE 7 SAW YOU");
  expect(crashCause({ kind: "seen", device: "camera", line: 5 })).toBe("CAMERA ON LINE 5 SAW YOU");
});

test("a stack overflow says it and why", () => {
  expect(crashCause({ kind: "overflow" })).toBe("STACK OVERFLOW. YOU HELD THE LINE TOO LONG.");
});

test("the crash screen restarts the room after the time in the settings", () => {
  const ms = SETTINGS.crashSeconds * 1000;
  expect(ms).toBe(2000);
  expect(waitAfterFailure(ms - 1, 0).restart).toBe(false);
  expect(waitAfterFailure(ms - 1, 1).restart).toBe(true);
});

test("a press counts from half a second on, and not before", () => {
  expect(crashPressCounts(499)).toBe(false);
  expect(crashPressCounts(500)).toBe(true);
});

test("an early tap or key does nothing", () => {
  expect(decide(tap, onCrash(499), PARTS).action).toBeNull();
  expect(decide(key(" "), onCrash(100), PARTS).action).toBeNull();
});

test("a tap or key from half a second on ends the crash screen and does nothing else", () => {
  expect(decide(tap, onCrash(500), PARTS).action).toEqual({ type: "end-crash" });
  for (const name of [" ", "Enter", "ArrowRight", "a", "3", "r"]) {
    expect(decide(key(name), onCrash(500), PARTS).action).toEqual({ type: "end-crash" });
  }
});

test("P and Esc do not pause and do not end the crash screen", () => {
  for (const name of ["p", "P", "Escape"]) {
    expect(decide(key(name), onCrash(1000), PARTS).action).toBeNull();
    expect(decide(key(name), onCrash(0), PARTS).action).toBeNull();
  }
});

test("a held key ends nothing, and M still switches sound", () => {
  expect(decide(key(" ", true), onCrash(1000), PARTS).action).toBeNull();
  expect(decide(key("m"), onCrash(1000), PARTS).action).toEqual({ type: "toggle-sound" });
});

test("the browser does not act on room keys during the crash screen", () => {
  expect(gameTakesKey("crash", " ")).toBe(true);
  expect(gameTakesKey("crash", "F5")).toBe(false);
});

test("the hex picture changes at most three times a second", () => {
  expect(hexChangesNow(null, 0)).toBe(true);
  expect(hexChangesNow(0, 333)).toBe(false);
  expect(hexChangesNow(0, 334)).toBe(true);
});
