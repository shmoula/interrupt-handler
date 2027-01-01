import "@fontsource/vt323/latin-400.css";
import "./page.css";
import type { Layout, Rect } from "./layout";
import type { Room } from "./rooms";
import { canvasSize } from "./viewport";

/** Every part of the page has an element and a fixed place, even before its feature exists. */
const PARTS = ["name", "text", "bar", "status", "list", "dial", "walk", "pause", "restart", "hint", "skip"] as const;
type Part = (typeof PARTS)[number];

export interface Page {
  root: HTMLElement;
  parts: Record<Part, HTMLElement>;
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
}

export function createPage(): Page {
  const root = document.createElement("div");
  root.id = "page";
  const parts = {} as Record<Part, HTMLElement>;
  for (const part of PARTS) {
    const el = document.createElement("div");
    el.className = part;
    parts[part] = el;
    root.append(el);
  }
  const canvas = document.createElement("canvas");
  canvas.id = "map";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Map of the room");
  root.append(canvas);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can't draw the game");
  document.body.append(root);
  return { root, parts, canvas, context };
}

function place(el: HTMLElement, rect: Rect): void {
  el.style.left = `${rect.x}px`;
  el.style.top = `${rect.y}px`;
  el.style.width = `${rect.width}px`;
  el.style.height = `${rect.height}px`;
}

export function showRoom(page: Page, room: Room): void {
  page.parts.name.textContent = `${room.number} ${room.name}`;
  page.parts.text.textContent = room.text;
}

/** Moves every part to its place and sets its type size. Sizes the map canvas for sharp screens. */
export function applyLayout(page: Page, layout: Layout): void {
  const { font } = layout;
  for (const part of PARTS) place(page.parts[part], layout[part]);
  place(page.canvas, layout.map);
  const { name, text, status } = page.parts;
  name.style.fontSize = `${font.name}px`;
  text.style.fontSize = `${font.body}px`;
  text.style.lineHeight = `${font.lineHeight}px`;
  status.style.fontSize = `${font.body}px`;
  for (const part of ["dial", "walk", "pause", "restart", "hint", "skip"] as const) {
    page.parts[part].style.fontSize = `${font.button}px`;
  }
  const size = canvasSize(layout.map, window.devicePixelRatio);
  page.canvas.width = size.width;
  page.canvas.height = size.height;
  page.context.setTransform(size.scale, 0, 0, size.scale, 0, 0);
}

/** Space under the home bar, read from the browser's safe area. */
export function readBottomInset(): number {
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;left:0;bottom:0;width:0;height:env(safe-area-inset-bottom,0px);visibility:hidden";
  document.body.append(probe);
  const inset = probe.getBoundingClientRect().height;
  probe.remove();
  return inset;
}
