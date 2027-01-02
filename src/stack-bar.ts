import "./stack-bar.css";
import { stackFill, stackIsAmber, stackText } from "./stack";
import type { World } from "./world";

export interface StackBar {
  fill: HTMLElement;
  /** The text in green over the empty part, and the same text in black over the filled part. */
  text: HTMLElement;
  filledText: HTMLElement;
  track: HTMLElement;
}

export function createStackBar(parent: HTMLElement): StackBar {
  const track = document.createElement("div");
  track.className = "stack-track";
  const text = document.createElement("div");
  text.className = "stack-text";
  const fill = document.createElement("div");
  fill.className = "stack-fill";
  const filledText = document.createElement("div");
  filledText.className = "stack-text stack-text-on-fill";
  filledText.setAttribute("aria-hidden", "true");
  fill.append(filledText);
  track.append(text, fill);
  parent.append(track);
  return { fill, text, filledText, track };
}

/** The copy of the text inside the fill is as wide as the whole bar, so both copies line up. */
export function sizeStackBar(bar: StackBar, width: number, fontSize: number): void {
  bar.filledText.style.width = `${width}px`;
  bar.track.style.fontSize = `${fontSize}px`;
}

export function updateStackBar(bar: StackBar, world: World): void {
  const text = stackText(world.stack);
  if (bar.text.textContent !== text) {
    bar.text.textContent = text;
    bar.filledText.textContent = text;
  }
  bar.fill.style.width = `${(stackFill(world.stack) * 100).toFixed(2)}%`;
  bar.track.classList.toggle("amber", stackIsAmber(world.stack));
}
