import type { Action } from "./controls";
import { isUnlocked, playTarget, type Progress } from "./progress";

/** Later tickets add paused, crash and sideways. */
export type Screen = "title" | "rooms" | "room" | "results";

export interface ScreenState {
  /** Where the player was last. */
  current: Screen;
}

/** Decides which screen shows. */
export function screenToShow(state: ScreenState): Screen {
  return state.current;
}

/** Where a button takes the player. */
export type Destination =
  | { screen: "title" }
  | { screen: "rooms" }
  | { screen: "room"; room: number }
  | { screen: "results"; room: number; stack: number };

/** Which screen follows which action. Null when the action goes nowhere, such as a locked card. */
export function destinationFor(action: Action, progress: Progress, roomCount: number): Destination | null {
  switch (action.type) {
    case "play":
      return playTarget(progress, roomCount);
    case "show-rooms":
      return { screen: "rooms" };
    case "back":
      return { screen: "title" };
    case "open-room": {
      const { room } = action;
      const exists = Number.isInteger(room) && room >= 1 && room <= roomCount;
      return exists && isUnlocked(progress, room) ? { screen: "room", room } : null;
    }
    default:
      return null;
  }
}

/** Clearing a room opens its results. */
export function clearedDestination(room: number, stack: number): Destination {
  return { screen: "results", room, stack };
}
