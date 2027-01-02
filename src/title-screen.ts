import "./screens.css";
import type { ControlPart } from "./controls";
import { createSoundButton, type SoundButton } from "./sound-button";

/** PLAY and ROOMS on the title screen. */
export const titlePart: ControlPart = (input, { screen }) => {
  if (screen !== "title" || input.kind !== "button") return null;
  if (input.id === "play") return { type: "play" };
  if (input.id === "rooms") return { type: "show-rooms" };
  return null;
};

export interface TitleScreen {
  root: HTMLElement;
  sound: SoundButton;
}

function textButton(parent: HTMLElement, id: string, label: string, onPress: (id: string) => void): void {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", () => onPress(id));
  parent.append(button);
}

export function createTitleScreen(
  parent: HTMLElement,
  onButton: (id: string) => void,
  onSound: () => void,
): TitleScreen {
  const root = document.createElement("main");
  root.className = "screen title-screen";
  const heading = document.createElement("h1");
  heading.textContent = "INTERRUPT HANDLER";
  const story = document.createElement("p");
  for (const line of ["1996. THE BUNKER IS SEALED.", "YOU HAVE A MODEM."]) {
    const span = document.createElement("span");
    span.textContent = line;
    story.append(span);
  }
  const buttons = document.createElement("div");
  buttons.className = "buttons";
  textButton(buttons, "play", "PLAY", onButton);
  textButton(buttons, "rooms", "ROOMS", onButton);
  const sound = createSoundButton(buttons, onSound);
  root.append(heading, story, buttons);
  parent.append(root);
  return { root, sound };
}
