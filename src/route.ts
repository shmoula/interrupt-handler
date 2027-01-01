/** Map size in tiles. Columns count from the left, rows from the bottom. */
export const MAP_COLUMNS = 10;
export const MAP_ROWS = 12;

export interface Tile {
  col: number;
  row: number;
}

/** Row of corridor 1, by number of corridors. */
const FIRST_ROW: Record<number, number> = { 2: 4, 3: 2, 4: 1 };

/** Each corridor is 8 tiles, then 2 tiles of passage: 10 positions per corridor. */
const PER_CORRIDOR = 10;
const CORRIDOR_LENGTH = 8;

/** The exit is the last tile of the last corridor: 17, 27 or 37. */
export function exitPosition(corridors: number): number {
  return PER_CORRIDOR * corridors - 3;
}

/** Where the technician stops: position 0, the first tile of each passage, then the exit. */
export function stopsOf(corridors: number): number[] {
  const stops = [0];
  for (let k = 0; k < corridors - 1; k++) stops.push(PER_CORRIDOR * k + CORRIDOR_LENGTH);
  stops.push(exitPosition(corridors));
  return stops;
}

/** Column and row of a route position. */
export function tileAt(position: number, corridors: number): Tile {
  const k = Math.floor(position / PER_CORRIDOR);
  const within = position % PER_CORRIDOR;
  const firstRow = FIRST_ROW[corridors];
  if (firstRow === undefined) throw new Error(`No room has ${corridors} corridors`);
  const rightward = k % 2 === 0;
  const row = firstRow + 3 * k;
  if (within < CORRIDOR_LENGTH) return { col: rightward ? 1 + within : 8 - within, row };
  return { col: rightward ? 8 : 1, row: row + (within - CORRIDOR_LENGTH + 1) };
}
