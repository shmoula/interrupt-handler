import type { ControlPart } from "./controls";
import { contains, tapArea, tileRect } from "./layout";
import { tileAt } from "./route";
import { canWalk, nextStopPosition } from "./walking";
import type { World } from "./world";

export const WALK_BUTTON_ID = "walk";

/** WALK is dimmed while it can't be used. */
export function walkEnabled(world: World): boolean {
  return !world.cleared && canWalk(world.walker, world.room.corridors);
}

/** WALK by button, Right arrow, Enter, or a tap on the next safe spot or exit. */
export const walkPart: ControlPart = (input, { screen, layout, world }) => {
  if (screen !== "room" || !world) return null;
  if (input.kind === "button") return input.id === WALK_BUTTON_ID ? { type: "walk" } : null;
  if (input.kind === "key") return input.key === "ArrowRight" || input.key === "Enter" ? { type: "walk" } : null;
  const target = nextStopPosition(world.walker, world.room.corridors);
  if (target === null) return null;
  const { col, row } = tileAt(target, world.room.corridors);
  return contains(tapArea(tileRect(layout, col, row)), input.x, input.y) ? { type: "walk" } : null;
};

export function createWalkButton(parent: HTMLElement, onPress: () => void): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.id = "walk-button";
  button.textContent = "WALK";
  button.setAttribute("aria-label", "Walk to the next safe spot");
  button.addEventListener("click", onPress);
  parent.append(button);
  return button;
}

export function updateWalkButton(button: HTMLButtonElement, world: World): void {
  const enabled = walkEnabled(world);
  if (button.disabled === enabled) button.disabled = !enabled;
}
