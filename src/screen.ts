/** Later tickets add the title, rooms, paused, crash, results and sideways screens. */
export type Screen = "room";

export interface ScreenState {
  /** Where the player was last. For now there is only the room. */
  current: Screen;
}

/** Decides which screen shows. */
export function screenToShow(state: ScreenState): Screen {
  return state.current;
}
