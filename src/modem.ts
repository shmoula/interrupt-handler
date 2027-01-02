import type { ControlPart } from "./controls";
import type { Room } from "./rooms";

export const LINE_BUTTON_PREFIX = "line-";

export const lineButtonId = (line: number): string => `${LINE_BUTTON_PREFIX}${line}`;

/** The line a list button stands for, or null for any other button. */
export function lineOfButton(id: string): number | null {
  if (!id.startsWith(LINE_BUTTON_PREFIX)) return null;
  const rest = id.slice(LINE_BUTTON_PREFIX.length);
  return /^\d+$/.test(rest) ? Number(rest) : null;
}

export function lineNumbers(room: Room): number[] {
  return room.lines.map((line) => line.number);
}

/** Moving the modem is free and instant, but not during a call, and only to a line that exists. */
export function plugInto(room: Room, modemLine: number, calling: boolean, requested: number): number {
  return !calling && lineNumbers(room).includes(requested) ? requested : modemLine;
}

/** Up is the line above in the list, Down the one below. They stop at the ends. */
function neighbour(room: Room, modemLine: number, step: -1 | 1): number | null {
  const lines = lineNumbers(room);
  return lines[lines.indexOf(modemLine) + step] ?? null;
}

/** Tapping a line, Up and Down, and the number keys. */
export const modemPart: ControlPart = (input, { screen, world }) => {
  if (screen !== "room" || !world || world.call) return null;
  let line: number | null = null;
  if (input.kind === "button") line = lineOfButton(input.id);
  else if (input.kind === "key") {
    if (input.key === "ArrowUp") line = neighbour(world.room, world.modemLine, -1);
    else if (input.key === "ArrowDown") line = neighbour(world.room, world.modemLine, 1);
    else if (/^[3-7]$/.test(input.key)) line = Number(input.key);
  }
  if (line === null || !lineNumbers(world.room).includes(line)) return null;
  return { type: "plug", line };
};
