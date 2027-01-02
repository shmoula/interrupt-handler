import type { Layout } from "./layout";
import type { Screen } from "./screen";
import type { StepInput, World } from "./world";

/** What the player asked for. Each control adds its own kind. */
export type Action =
  | { type: "walk" }
  | { type: "dial" }
  | { type: "plug"; line: number }
  | { type: "play" }
  | { type: "show-rooms" }
  | { type: "back" }
  | { type: "open-room"; room: number }
  | { type: "toggle-sound" }
  | { type: "end-crash" };

/** What the rules get for an action. Actions that only change screens give nothing. */
export function toStepInput(action: Action | null): StepInput {
  switch (action?.type) {
    case "walk": return { walk: true };
    case "dial": return { walk: false, dial: true };
    case "plug": return { walk: false, plug: action.line };
    default: return { walk: false };
  }
}

/** What the page saw, before anyone decides what it means. */
export type RawInput =
  | { kind: "key"; key: string; repeat: boolean }
  | { kind: "button"; id: string }
  /** `onButton`: the tap landed on a real button, which handles itself. */
  | { kind: "tap"; x: number; y: number; onButton: boolean };

export interface Context {
  screen: Screen;
  layout: Layout;
  /** The room being played; null on the title and rooms screens. */
  world: World | null;
  /** Milliseconds the crash screen has shown. Only read on the crash screen. */
  crashMs?: number;
}

/** One control's part of the decision: an action for inputs it knows, otherwise null. */
export type ControlPart = (input: RawInput, context: Context) => Action | null;

export interface Decision {
  action: Action | null;
  /** The listener stops the browser's own reaction, such as Enter pressing a focused button. */
  preventDefault: boolean;
}

/** In a room, these keys belong to the game and never to a focused button or the page. */
const ROOM_KEYS = new Set(["Enter", " ", "ArrowRight", "ArrowUp", "ArrowDown"]);

/** Whether the game takes a key in this screen, so the browser must not act on it too. Used on key down and key up. */
export function gameTakesKey(screen: Screen, key: string): boolean {
  return (screen === "room" || screen === "crash") && ROOM_KEYS.has(key);
}

/** Decides what a key, tap or button does. The listeners only pass the event on. */
export function decide(input: RawInput, context: Context, parts: readonly ControlPart[]): Decision {
  const preventDefault = input.kind === "key" && gameTakesKey(context.screen, input.key);
  // Holding a key down counts as one press.
  if (input.kind === "key" && input.repeat) return { action: null, preventDefault };
  if (input.kind === "tap" && input.onButton) return { action: null, preventDefault };
  for (const part of parts) {
    const action = part(input, context);
    if (action) return { action, preventDefault };
  }
  return { action: null, preventDefault };
}
