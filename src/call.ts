import { SETTINGS, STEPS_PER_SECOND } from "./settings";
import { UNITS_PER_KB } from "./stack";

export type Stage = "dial" | "carrier" | "negotiate" | "connect";

/** `elapsed` counts the steps already taken in the stage. */
export interface Call {
  stage: Stage;
  elapsed: number;
}

const NEXT: Record<Exclude<Stage, "connect">, Stage> = { dial: "carrier", carrier: "negotiate", negotiate: "connect" };

/** Steps a stage lasts, or null for CONNECT, which lasts until hang-up. */
export function stageLength(stage: Stage): number | null {
  const seconds = SETTINGS.stages[stage].seconds;
  return seconds === null ? null : Math.round(seconds * STEPS_PER_SECOND);
}

/** Stack units one step in the stage costs. */
export function stageCost(stage: Stage): number {
  return Math.round((SETTINGS.stages[stage].kbPerSecond * UNITS_PER_KB) / STEPS_PER_SECOND);
}

/**
 * Called at the start of each step: a stage whose steps are spent gives way to the next, which starts from 0.
 * `started` names the stage that began, or is null.
 */
export function enterStage(call: Call): { call: Call; started: Stage | null } {
  const length = stageLength(call.stage);
  if (length === null || call.elapsed < length || call.stage === "connect") return { call, started: null };
  const stage = NEXT[call.stage];
  return { call: { stage, elapsed: 0 }, started: stage };
}

/** The lines a stage reaches: the modem's line, then also its neighbours, then every line. */
function reached(stage: Stage, modemLine: number, lines: readonly number[]): number[] {
  switch (stage) {
    case "dial":
    case "carrier": return lines.filter((n) => n === modemLine);
    case "negotiate": return lines.filter((n) => Math.abs(n - modemLine) <= 1);
    case "connect": return [...lines];
  }
}

/** Lines that stand still. DIAL freezes nothing, and a line that is EMPTY freezes like any other. */
export function frozenLines(stage: Stage | null, modemLine: number, lines: readonly number[]): number[] {
  return stage === null || stage === "dial" ? [] : reached(stage, modemLine, lines);
}

/** Lines the bright frame surrounds during a call. It starts at DIAL, before anything is frozen. */
export function framedLines(stage: Stage | null, modemLine: number, lines: readonly number[]): number[] {
  return stage === null ? [] : reached(stage, modemLine, lines);
}
