import { enterStage, frozenLines, stageCost, type Call, type Stage } from "./call";
import type { Failure } from "./failure";
import { lineNumbers, plugInto } from "./modem";
import type { Room } from "./rooms";
import { addToStack, isOverflow } from "./stack";
import { seenAt } from "./seen";
import { atExit, startWalker, startWalking, walkStep, type Walker } from "./walking";

/** What the player asked for, in the step where it happens. */
export interface StepInput {
  walk: boolean;
  /** Plug the modem into this line. */
  plug?: number;
  /** The DIAL button: starts a call, or hangs up during one. */
  dial?: boolean;
}

export const NO_INPUT: StepInput = { walk: false };

/** Two inputs in one step, `a` first. A later plug wins, but not one that comes after a dial: the modem can't move then. */
export function mergeInput(a: StepInput, b: StepInput): StepInput {
  const plug = a.dial ? a.plug : (b.plug ?? a.plug);
  return { walk: a.walk || b.walk, plug, dial: a.dial || b.dial };
}

/** What happened in a step. Sound and screens react to these. Later tickets add more kinds. */
export type StepEvent =
  | { kind: "cleared" }
  | { kind: "dialing" }
  | { kind: "stage"; stage: Stage }
  | { kind: "hangup" }
  | { kind: "overflow" }
  | { kind: "seen"; device: "camera" | "turret"; line: number };

export interface World {
  room: Room;
  /** Steps taken so far. The first step is step 0. */
  step: number;
  /** Time not yet spent on a step, in 1/60000 of a second (whole units, so frame sizes don't matter). */
  carry: number;
  walker: Walker;
  cleared: boolean;
  /** The line the modem is plugged into. */
  modemLine: number;
  call: Call | null;
  /** In 1/60 KB. It never goes down. */
  stack: number;
  /** One clock per line, in the order of the room's lines, in steps in which the line wasn't frozen. */
  clocks: number[];
  /** Steps since hanging up while the status line still shows ATH0, otherwise null. */
  hungUp: number | null;
  failure: Failure | null;
}

export interface StepResult {
  world: World;
  events: StepEvent[];
}

/** One fixed step lasts 1/60 s, which is 1000 carry units at 60 units per millisecond. */
const CARRY_PER_STEP = 1000;
const CARRY_PER_MILLISECOND = 60;
/** ATH0 shows for the first second after hanging up. */
const ATH0_STEPS = 60;

export function createWorld(room: Room): World {
  return {
    room, step: 0, carry: 0, walker: startWalker(), cleared: false,
    modemLine: room.modemLine, call: null, stack: 0, clocks: room.lines.map(() => 0), hungUp: null, failure: null,
  };
}

/** The player's input, in the spec's order of work: the modem and the call, then walking. */
function applyInput(world: World, input: StepInput, events: StepEvent[]): Pick<World, "modemLine" | "call" | "hungUp" | "walker"> {
  let { call, hungUp } = world;
  const modemLine = input.plug === undefined ? world.modemLine : plugInto(world.room, world.modemLine, call !== null, input.plug);
  if (input.dial && call) {
    call = null;
    hungUp = 0;
    events.push({ kind: "hangup" });
  } else if (input.dial) {
    call = { stage: "dial", elapsed: 0 };
    hungUp = null;
    events.push({ kind: "dialing" }, { kind: "stage", stage: "dial" });
  } else if (hungUp !== null) {
    hungUp = hungUp + 1 < ATH0_STEPS ? hungUp + 1 : null;
  }
  const walker = input.walk ? startWalking(world.walker, world.room.corridors) : world.walker;
  return { modemLine, call, hungUp, walker };
}

/** One step, in the spec's order of work. A cleared or failed room stops. */
export function stepWorld(world: World, input: StepInput): StepResult {
  if (world.cleared || world.failure) return { world, events: [] };
  const events: StepEvent[] = [];
  const corridors = world.room.corridors;

  // 1. The player's input.
  const applied = applyInput(world, input, events);
  const { modemLine, hungUp } = applied;
  let call = applied.call;
  // 2. The stage of the call and the stack.
  let stack = world.stack;
  let frozen: number[] = [];
  if (call) {
    const entered = enterStage(call);
    if (entered.started) events.push({ kind: "stage", stage: entered.started });
    frozen = frozenLines(entered.call.stage, modemLine, lineNumbers(world.room));
    stack = addToStack(stack, stageCost(entered.call.stage));
    call = { stage: entered.call.stage, elapsed: entered.call.elapsed + 1 };
  }
  const base = { ...world, step: world.step + 1, modemLine, call, hungUp, stack };
  // 3. The stack limit.
  if (isOverflow(stack)) {
    events.push({ kind: "overflow" });
    return { world: { ...base, failure: { kind: "overflow" } }, events };
  }
  // 4. Device clocks. Lines are frozen before they move.
  const numbers = lineNumbers(world.room);
  const clocks = world.clocks.map((clock, i) => (frozen.includes(numbers[i] ?? -1) ? clock : clock + 1));
  // 5. Walking. (later: a shut door holds them in the middle of the tile before it)
  const walker = walkStep(applied.walker, corridors);
  // 6. Being seen.
  const seen = seenAt(world.room, clocks, frozen, walker.units);
  if (seen && seen.kind === "seen") {
    events.push({ kind: "seen", device: seen.device, line: seen.line });
    return { world: { ...base, clocks, walker, failure: seen }, events };
  }
  // 7. Reaching the exit.
  const cleared = atExit(walker, corridors);
  if (cleared) events.push({ kind: "cleared" });

  return { world: { ...base, clocks, walker, cleared }, events };
}

/**
 * Spend `elapsedMs` of real time in whole 1/60 s steps. The input counts in the first step only.
 * Any split of the same total time gives the same result.
 */
export function advance(world: World, elapsedMs: number, input: StepInput): StepResult & { steps: number } {
  let current: World = { ...world, carry: world.carry + Math.round(Math.max(elapsedMs, 0) * CARRY_PER_MILLISECOND) };
  const events: StepEvent[] = [];
  let steps = 0;
  while (current.carry >= CARRY_PER_STEP && !current.cleared && !current.failure) {
    const result = stepWorld({ ...current, carry: current.carry - CARRY_PER_STEP }, steps === 0 ? input : NO_INPUT);
    current = result.world;
    events.push(...result.events);
    steps++;
  }
  return { world: current, events, steps };
}
