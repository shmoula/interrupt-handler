import type { Room } from "./rooms";
import { atExit, startWalker, startWalking, walkStep, type Walker } from "./walking";

/** What the player asked for, in the step where it happens. Later tickets add dial, plug and so on. */
export interface StepInput {
  walk: boolean;
}

export const NO_INPUT: StepInput = { walk: false };

/** What happened in a step. Sound and screens react to these. Later tickets add more kinds. */
export type StepEvent = { kind: "cleared" };

export interface World {
  room: Room;
  /** Steps taken so far. The first step is step 0. */
  step: number;
  /** Time not yet spent on a step, in 1/60000 of a second (whole units, so frame sizes don't matter). */
  carry: number;
  walker: Walker;
  cleared: boolean;
}

export interface StepResult {
  world: World;
  events: StepEvent[];
}

/** One fixed step lasts 1/60 s, which is 1000 carry units at 60 units per millisecond. */
const CARRY_PER_STEP = 1000;
const CARRY_PER_MILLISECOND = 60;

export function createWorld(room: Room): World {
  return { room, step: 0, carry: 0, walker: startWalker(), cleared: false };
}

/** One step, in the spec's order of work. A cleared room stops. */
export function stepWorld(world: World, input: StepInput): StepResult {
  if (world.cleared) return { world, events: [] };
  const events: StepEvent[] = [];
  const corridors = world.room.corridors;
  let walker = world.walker;

  // 1. The player's input.
  if (input.walk) walker = startWalking(walker, corridors);
  // 2. The stage of the call and the stack. (later: the call ticket)
  // 3. The stack limit. (later: the call ticket)
  // 4. Device clocks. (later: the device tickets)
  // 5. Walking. (later: a shut door holds them in the middle of the tile before it)
  walker = walkStep(walker, corridors);
  // 6. Being seen. (later: the device tickets)
  // 7. Reaching the exit.
  const cleared = atExit(walker, corridors);
  if (cleared) events.push({ kind: "cleared" });

  return { world: { ...world, step: world.step + 1, walker, cleared }, events };
}

/**
 * Spend `elapsedMs` of real time in whole 1/60 s steps. The input counts in the first step only.
 * Any split of the same total time gives the same result.
 */
export function advance(world: World, elapsedMs: number, input: StepInput): StepResult & { steps: number } {
  let current: World = { ...world, carry: world.carry + Math.round(Math.max(elapsedMs, 0) * CARRY_PER_MILLISECOND) };
  const events: StepEvent[] = [];
  let steps = 0;
  while (current.carry >= CARRY_PER_STEP && !current.cleared) {
    const result = stepWorld({ ...current, carry: current.carry - CARRY_PER_STEP }, steps === 0 ? input : NO_INPUT);
    current = result.world;
    events.push(...result.events);
    steps++;
  }
  return { world: current, events, steps };
}
