import type { ControlPart } from "./controls";
import type { SaveData } from "./save";

export const SOUND_BUTTON_ID = "sound";

export function soundLabel(on: boolean): string {
  return on ? "Sound on" : "Sound off";
}

/** Holding Enter on a focused button would click it again and again. Only the first press counts. */
export function isRepeatedEnter(key: string, repeat: boolean): boolean {
  return key === "Enter" && repeat;
}

export function toggleSound(save: SaveData): SaveData {
  return { ...save, sound: !save.sound };
}

/** The sound button on the title and rooms screens, and M on every screen. */
export const soundPart: ControlPart = (input, { screen }) => {
  if (input.kind === "key") return input.key === "m" || input.key === "M" ? { type: "toggle-sound" } : null;
  if (input.kind === "button" && input.id === SOUND_BUTTON_ID && (screen === "title" || screen === "rooms")) {
    return { type: "toggle-sound" };
  }
  return null;
};

const SVG = "http://www.w3.org/2000/svg";

function shape(tag: string, attributes: Record<string, string>): SVGElement {
  const el = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
  return el;
}

/** The speaker is drawn in code: waves when sound is on, a cross when it is off. */
function drawSymbol(svg: SVGElement, on: boolean): void {
  svg.replaceChildren(
    shape("path", { d: "M3 9h4l5-4v14l-5-4H3z", fill: "currentColor" }),
    ...(on
      ? [
          shape("path", { d: "M15 9q2 3 0 6", fill: "none", stroke: "currentColor", "stroke-width": "2" }),
          shape("path", { d: "M18 6q5 6 0 12", fill: "none", stroke: "currentColor", "stroke-width": "2" }),
        ]
      : [shape("path", { d: "M15 9l6 6M21 9l-6 6", fill: "none", stroke: "currentColor", "stroke-width": "2" })]),
  );
}

export interface SoundButton {
  button: HTMLButtonElement;
  update(on: boolean): void;
}

export function createSoundButton(parent: HTMLElement, onPress: () => void): SoundButton {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "sound-button";
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  button.append(svg);
  button.addEventListener("click", onPress);
  button.addEventListener("keydown", (event) => {
    if (isRepeatedEnter(event.key, event.repeat)) event.preventDefault();
  });
  parent.append(button);
  const update = (on: boolean): void => {
    button.setAttribute("aria-label", soundLabel(on));
    drawSymbol(svg, on);
  };
  return { button, update };
}
