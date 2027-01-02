import type { Room } from "../src/rooms";
import { NO_INPUT, mergeInput, stepWorld, createWorld, type StepEvent, type StepInput, type World } from "../src/world";

/** One thing the player does, at a second counted from the start of the room. */
export type TimedAction =
  | { at: number; do: "plug"; line: number }
  | { at: number; do: "dial" }
  | { at: number; do: "hangup" }
  | { at: number; do: "walk" };

export interface Played {
  world: World;
  /** Every event, with the step it happened in. */
  events: { step: number; event: StepEvent }[];
}

/** An action at second t happens in step 60 × t. */
export const stepOf = (seconds: number): number => Math.round(seconds * 60);

function inputOf(action: TimedAction): StepInput {
  switch (action.do) {
    case "plug": return { walk: false, plug: action.line };
    case "dial":
    case "hangup": return { walk: false, dial: true };
    case "walk": return { walk: true };
  }
}

/**
 * Plays timed actions through the rules in 1/60 s steps, until the room is cleared, fails,
 * or `seconds` have passed. A dial during a call or a hang-up without one is a mistake in the script.
 */
export function play(room: Room, actions: readonly TimedAction[], seconds = 60): Played {
  let world = createWorld(room);
  const events: Played["events"] = [];
  for (let step = 0; step < stepOf(seconds) && !world.cleared && !world.failure; step++) {
    let input: StepInput = NO_INPUT;
    for (const action of actions) {
      if (stepOf(action.at) !== step) continue;
      if (action.do === "dial" && world.call) throw new Error(`DIAL at ${action.at} s during a call`);
      if (action.do === "hangup" && !world.call) throw new Error(`HANG UP at ${action.at} s without a call`);
      input = mergeInput(input, inputOf(action));
    }
    const result = stepWorld(world, input);
    for (const event of result.events) events.push({ step, event });
    world = result.world;
  }
  return { world, events };
}
