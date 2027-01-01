import { exitPosition, stopsOf, tileAt } from "./route";
import { SETTINGS, STEPS_PER_SECOND } from "./settings";

/** Positions along the route are counted in whole units: 60 per tile, so walking never adds up fractions. */
export const UNITS_PER_TILE = 60;

/** Units walked in one step. With 2 tiles per second this is exactly 2. */
export function unitsPerStep(): number {
  return Math.round((SETTINGS.walkSpeed * UNITS_PER_TILE) / STEPS_PER_SECOND);
}

export interface Walker {
  /** Position along the route, in units. */
  units: number;
  /** Index of the next stop in `stopsOf(corridors)`. */
  nextStop: number;
  walking: boolean;
}

export function startWalker(): Walker {
  return { units: 0, nextStop: 1, walking: false };
}

/** The tile they are on is the one nearest their position: at 4.5 they have just entered tile 5. */
export function tileIndexOf(units: number): number {
  return Math.floor((units + UNITS_PER_TILE / 2) / UNITS_PER_TILE);
}

/** The next safe spot or exit, or null once the exit is reached. */
export function nextStopPosition(walker: Walker, corridors: number): number | null {
  return stopsOf(corridors)[walker.nextStop] ?? null;
}

/** WALK works only while standing still with a stop ahead. */
export function canWalk(walker: Walker, corridors: number): boolean {
  return !walker.walking && nextStopPosition(walker, corridors) !== null;
}

/** WALK sends them to the next stop. It does nothing on the way. */
export function startWalking(walker: Walker, corridors: number): Walker {
  return canWalk(walker, corridors) ? { ...walker, walking: true } : walker;
}

/** One step of walking. Later: a shut door stops them in the middle of the tile before it. */
export function walkStep(walker: Walker, corridors: number): Walker {
  const target = nextStopPosition(walker, corridors);
  if (!walker.walking || target === null) return walker;
  const goal = target * UNITS_PER_TILE;
  const units = Math.min(walker.units + unitsPerStep(), goal);
  if (units < goal) return { ...walker, units };
  return { units, nextStop: walker.nextStop + 1, walking: false };
}

export function atExit(walker: Walker, corridors: number): boolean {
  return walker.units === exitPosition(corridors) * UNITS_PER_TILE;
}

/** Where to draw them, as fractional column and row, and which way the arrowhead points (column, row). */
export function pose(units: number, corridors: number): { col: number; row: number; dx: number; dy: number } {
  const exit = exitPosition(corridors);
  const whole = Math.floor(units / UNITS_PER_TILE);
  const fraction = (units % UNITS_PER_TILE) / UNITS_PER_TILE;
  // At rest on a tile they face the way they will walk; on the exit, the way they came.
  const from = whole >= exit ? exit - 1 : whole;
  const a = tileAt(from, corridors);
  const b = tileAt(from + 1, corridors);
  const here = tileAt(Math.min(whole, exit), corridors);
  const ahead = tileAt(Math.min(whole + 1, exit), corridors);
  return {
    col: here.col + (ahead.col - here.col) * fraction,
    row: here.row + (ahead.row - here.row) * fraction,
    dx: b.col - a.col,
    dy: b.row - a.row,
  };
}
