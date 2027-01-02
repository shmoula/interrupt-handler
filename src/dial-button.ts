import "./dial-button.css";
import type { ControlPart } from "./controls";
import type { World } from "./world";

export const DIAL_BUTTON_ID = "dial";

/** DIAL reads HANG UP during a call. */
export function dialLabel(world: World): string {
  return world.call ? "HANG UP" : "DIAL";
}

/** DIAL is dimmed once the room is over. */
export function dialEnabled(world: World): boolean {
  return !world.cleared && !world.failure;
}

/** DIAL by button or Space. The same control starts and ends a call. */
export const dialPart: ControlPart = (input, { screen }) => {
  if (screen !== "room") return null;
  if (input.kind === "button") return input.id === DIAL_BUTTON_ID ? { type: "dial" } : null;
  if (input.kind === "key") return input.key === " " ? { type: "dial" } : null;
  return null;
};

export function createDialButton(parent: HTMLElement, onPress: () => void): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.id = "dial-button";
  button.addEventListener("click", onPress);
  parent.append(button);
  return button;
}

export function updateDialButton(button: HTMLButtonElement, world: World): void {
  const label = dialLabel(world);
  if (button.textContent !== label) {
    button.textContent = label;
    button.setAttribute("aria-label", world.call ? "Hang up" : "Dial");
  }
  const enabled = dialEnabled(world);
  if (button.disabled === enabled) button.disabled = !enabled;
}
