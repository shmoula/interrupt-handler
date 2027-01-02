import { SETTINGS } from "./settings";

/** What ended the try, and where there is one, the device and its line. */
export type Failure =
  | { kind: "overflow" }
  | { kind: "seen"; device: "camera" | "turret"; line: number };

/**
 * A failed room stands still for the crash time, then starts again.
 * The crash screen shows in this time, and a press from 0.5 s on ends it early.
 */
export function waitAfterFailure(waitedMs: number, elapsedMs: number): { waitedMs: number; restart: boolean } {
  const total = waitedMs + Math.max(elapsedMs, 0);
  return total >= SETTINGS.crashSeconds * 1000 ? { waitedMs: 0, restart: true } : { waitedMs: total, restart: false };
}
