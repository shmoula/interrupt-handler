import "./crash-screen.css";
import { COLORS, FONT_FAMILY } from "./colors";
import { CRASH_HEADING } from "./crash";

export interface CrashScreen {
  root: HTMLElement;
  /** Shows the cause and draws the first picture. */
  show(cause: string): void;
  hide(): void;
  /** Draws a new picture of hex code. The caller keeps it to three a second. */
  redraw(): void;
}

const HEX = "0123456789ABCDEF";

/** One row of random hex code in groups of four. The randomness lives only in drawing code. */
function hexRow(columns: number): string {
  let row = "";
  for (let i = 0; i < columns; i++) {
    row += HEX[Math.floor(Math.random() * 16)];
    if (i % 4 === 3) row += " ";
  }
  return row;
}

export function createCrashScreen(parent: HTMLElement): CrashScreen {
  const root = document.createElement("div");
  root.className = "crash-screen";
  root.hidden = true;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const box = document.createElement("main");
  box.className = "crash-box";
  box.setAttribute("role", "alert");
  const heading = document.createElement("h1");
  heading.textContent = CRASH_HEADING;
  const cause = document.createElement("p");
  box.append(heading, cause);
  root.append(canvas, box);
  parent.append(root);

  const redraw = (): void => {
    const scale = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext("2d");
    if (!context) return;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.fillStyle = COLORS.black;
    context.fillRect(0, 0, width, height);
    const phone = width < 700; // The same breakpoint as the stylesheet.
    const size = phone ? 20 : 24;
    const top = phone ? 88 : 0; // The top 88 px stay empty on a phone.
    context.font = `${size}px ${FONT_FAMILY}`;
    context.textBaseline = "top";
    context.fillStyle = COLORS.green;
    const columns = Math.ceil(width / (size * 0.4 * 1.25)) + 1;
    for (let y = top; y < height; y += size) context.fillText(hexRow(columns), 0, y);
  };

  return {
    root,
    show(text) {
      cause.textContent = text;
      root.hidden = false;
      redraw();
    },
    hide() {
      root.hidden = true;
    },
    redraw,
  };
}
