import "./line-list.css";
import { framedLines, frozenLines } from "./call";
import { ICONS } from "./line-icons";
import type { Layout, Rect } from "./layout";
import { lineButtonId, lineNumbers } from "./modem";
import type { Device, Room } from "./rooms";
import type { World } from "./world";

/** What one row of the list shows. */
export interface RowState {
  number: number;
  device: Device["kind"] | null;
  plugged: boolean;
  frozen: boolean;
  /** Only while no call runs. */
  enabled: boolean;
  label: string;
}

/** The spoken label of a row. */
export function rowLabel(row: Omit<RowState, "label" | "enabled">): string {
  const parts = [`Line ${row.number}`, row.device ?? "empty"];
  if (row.plugged) parts.push("modem plugged in");
  if (row.frozen) parts.push("frozen");
  return parts.join(", ");
}

export function rowStates(world: World): RowState[] {
  const frozen = frozenLines(world.call?.stage ?? null, world.modemLine, lineNumbers(world.room));
  return world.room.lines.map((line) => {
    const row = {
      number: line.number,
      device: line.device?.kind ?? null,
      plugged: line.number === world.modemLine,
      frozen: frozen.includes(line.number),
    };
    return { ...row, enabled: world.call === null && !world.cleared && !world.failure, label: rowLabel(row) };
  });
}

/** The first and last row inside the bright frame, as indexes, or null outside a call. */
export function frameSpan(world: World): [first: number, last: number] | null {
  const framed = framedLines(world.call?.stage ?? null, world.modemLine, lineNumbers(world.room));
  const indexes = world.room.lines.flatMap((line, i) => (framed.includes(line.number) ? [i] : []));
  const first = indexes[0];
  const last = indexes[indexes.length - 1];
  return first === undefined || last === undefined ? null : [first, last];
}

interface RowView {
  button: HTMLButtonElement;
  plug: HTMLElement;
  glass: HTMLElement;
  /** What the row shows now, so an unchanged row isn't touched. */
  shown: string;
}

export interface LineList {
  root: HTMLElement;
  rows: RowView[];
  frame: HTMLElement;
  rowHeight: number;
}

function span(className: string, html?: string, text?: string): HTMLElement {
  const el = document.createElement("span");
  el.className = className;
  if (html !== undefined) el.innerHTML = html; // Only our own drawn symbols, never player text.
  if (text !== undefined) el.textContent = text;
  return el;
}

export function createLineList(parent: HTMLElement, room: Room, onPress: (id: string) => void): LineList {
  const rows = room.lines.map((line): RowView => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "line-row";
    button.id = lineButtonId(line.number);
    const kind = line.device?.kind;
    const device = kind ? span("line-icon", ICONS[kind]) : span("line-empty", undefined, "EMPTY");
    const plug = span("line-plug", ICONS.plug);
    const glass = span("line-glass", ICONS.hourglass);
    const label = span("line-label");
    label.append(span("line-name", undefined, `LINE ${line.number}`), device);
    button.append(plug, label, glass);
    button.addEventListener("click", () => onPress(button.id));
    return { button, plug, glass, shown: "" };
  });
  const frame = document.createElement("div");
  frame.className = "line-frame";
  frame.hidden = true;
  parent.replaceChildren(...rows.map((row) => row.button), frame);
  return { root: parent, rows, frame, rowHeight: 0 };
}

function place(el: HTMLElement, rect: Rect, origin: Rect): void {
  el.style.left = `${rect.x - origin.x}px`;
  el.style.top = `${rect.y - origin.y}px`;
  el.style.width = `${rect.width}px`;
  el.style.height = `${rect.height}px`;
}

export function layoutLineList(list: LineList, layout: Layout): void {
  list.rows.forEach((row, i) => {
    const rect = layout.rows[i];
    if (rect) place(row.button, rect, layout.list);
  });
  list.rowHeight = layout.rows[0]?.height ?? 0;
  list.frame.style.left = "0px";
  list.frame.style.width = `${layout.list.width}px`;
  list.root.style.fontSize = `${layout.font.body}px`;
}

export function updateLineList(list: LineList, world: World): void {
  const states = rowStates(world);
  list.rows.forEach((row, i) => {
    const state = states[i];
    if (!state) return;
    const shown = `${state.plugged}|${state.frozen}|${state.enabled}`;
    if (shown === row.shown) return;
    row.shown = shown;
    row.button.setAttribute("aria-label", state.label);
    row.button.disabled = !state.enabled;
    row.button.classList.toggle("plugged", state.plugged);
    row.plug.style.visibility = state.plugged ? "visible" : "hidden";
    row.glass.style.visibility = state.frozen ? "visible" : "hidden";
  });
  const framed = frameSpan(world);
  list.frame.hidden = framed === null;
  if (framed) {
    list.frame.style.top = `${framed[0] * list.rowHeight}px`;
    list.frame.style.height = `${(framed[1] - framed[0] + 1) * list.rowHeight}px`;
  }
}
