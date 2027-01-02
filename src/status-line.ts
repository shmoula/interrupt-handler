import { frozenLines } from "./call";
import { lineNumbers } from "./modem";
import type { World } from "./world";

/** Exactly the spec's texts. The lines are named only where they exist. */
export function statusText(world: World): string {
  const { call, modemLine } = world;
  if (!call) return world.hungUp !== null ? "ATH0" : `MODEM ON LINE ${modemLine}`;
  const frozen = frozenLines(call.stage, modemLine, lineNumbers(world.room));
  const first = frozen[0];
  const last = frozen[frozen.length - 1];
  switch (call.stage) {
    case "dial": return "ATDT 555-0199";
    case "carrier": return `CARRIER: LINE ${modemLine} FROZEN`;
    case "negotiate": return first === last ? `NEGOTIATE: LINE ${first} FROZEN` : `NEGOTIATE: LINES ${first}-${last} FROZEN`;
    case "connect": return "CONNECT: ALL LINES FROZEN";
  }
}

export function updateStatusLine(el: HTMLElement, world: World): void {
  const text = statusText(world);
  if (el.textContent !== text) el.textContent = text;
}
