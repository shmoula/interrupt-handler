import { moduleOf } from "./devices";
import type { Failure } from "./failure";
import type { Room } from "./rooms";
import { stopsOf } from "./route";
import { tileIndexOf } from "./walking";

interface Watcher {
  line: number;
  name: "camera" | "turret";
  positions: Set<number>;
}

/** Who watches which route positions now, lowest line number first. Devices without a module watch nothing. */
export function watchers(room: Room, clocks: readonly number[], frozen: readonly number[]): Watcher[] {
  const result: Watcher[] = [];
  room.lines.forEach((line, i) => {
    const module = line.device ? moduleOf(line.device) : undefined;
    if (!line.device || !module) return;
    const positions = new Set<number>();
    for (const [from, to] of module.watching(line.device, clocks[i] ?? 0, frozen.includes(line.number))) {
      for (let p = from; p <= to; p++) positions.add(p);
    }
    result.push({ line: line.number, name: module.name, positions });
  });
  return result.sort((a, b) => a.line - b.line);
}

/** Every route position that someone watches now. */
export function watchedPositions(room: Room, clocks: readonly number[], frozen: readonly number[]): Set<number> {
  const all = new Set<number>();
  for (const { positions } of watchers(room, clocks, frozen)) positions.forEach((p) => all.add(p));
  return all;
}

/**
 * Whether the tile nearest `units` is watched, and by which device. With two, the lower line number is named.
 * Safe spots are never watched, whatever a device says.
 */
export function seenAt(room: Room, clocks: readonly number[], frozen: readonly number[], units: number): Failure | null {
  const position = tileIndexOf(units);
  if (stopsOf(room.corridors).includes(position)) return null;
  const watcher = watchers(room, clocks, frozen).find((w) => w.positions.has(position));
  return watcher ? { kind: "seen", device: watcher.name, line: watcher.line } : null;
}
