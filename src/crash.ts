import type { ControlPart } from "./controls";
import { waitAfterFailure, type Failure } from "./failure";
import { SETTINGS } from "./settings";

export const CRASH_HEADING = "SYSTEM CRASH";

/** The cause shown under the heading, in the spec's wording. The line number is the real one. */
export function crashCause(failure: Failure): string {
  if (failure.kind === "overflow") return "STACK OVERFLOW. YOU HELD THE LINE TOO LONG.";
  return `${failure.device.toUpperCase()} ON LINE ${failure.line} SAW YOU`;
}

/** Whether a tap or key press ends the crash screen yet. Earlier presses do nothing. */
export function crashPressCounts(waitedMs: number): boolean {
  return waitedMs >= SETTINGS.crashPressSeconds * 1000;
}

/** Time passing on the crash screen: the room starts again after the crash time. */
export function advanceCrash(waitedMs: number, elapsedMs: number): { waitedMs: number; restart: boolean } {
  return waitAfterFailure(waitedMs, elapsedMs);
}

/** The hex picture changes at most this often. */
export function hexChangesNow(lastChangeMs: number | null, nowMs: number): boolean {
  return lastChangeMs === null || nowMs - lastChangeMs >= 1000 / SETTINGS.crashPicturesPerSecond;
}

/** Keys that never end the crash screen: modifiers alone, P and Esc (no pause here), M (sound). */
const IGNORED_KEYS = new Set(["Shift", "Control", "Alt", "Meta", "CapsLock", "Escape", "p", "P", "m", "M"]);

/** A tap or key press ends the crash screen from 0.5 s on, and does nothing else. */
export const crashPart: ControlPart = (input, { screen, crashMs }) => {
  if (screen !== "crash" || input.kind === "button") return null;
  if (!crashPressCounts(crashMs ?? 0)) return null;
  if (input.kind === "key" && IGNORED_KEYS.has(input.key)) return null;
  return { type: "end-crash" };
};
