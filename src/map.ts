import { COLORS, FONT_FAMILY } from "./colors";
import { MAP_COLUMNS, MAP_ROWS, exitPosition, stopsOf, tileAt } from "./route";
import { drawDevices } from "./devices";
import { nextStopPosition, pose } from "./walking";
import { drawWatchedTiles } from "./watched-tiles";
import type { World } from "./world";

/** The next safe spot or exit blinks once per second: lit for half a second, dark for half. */
export function blinkOn(timeMs: number): boolean {
  return Math.floor(timeMs / 500) % 2 === 0;
}

/** Draws the map alone, at the origin. `tile` is the tile size in CSS px. */
export function drawMap(ctx: CanvasRenderingContext2D, world: World, tile: number, fontSize: number, timeMs: number): void {
  const corridors = world.room.corridors;
  const exit = exitPosition(corridors);
  const next = nextStopPosition(world.walker, corridors);
  const topLeft = (col: number, row: number) => ({ x: col * tile, y: (MAP_ROWS - 1 - row) * tile });

  // Walls everywhere, then the route cut out of them in black.
  ctx.fillStyle = COLORS.darkGreen;
  ctx.fillRect(0, 0, MAP_COLUMNS * tile, MAP_ROWS * tile);
  ctx.fillStyle = COLORS.black;
  for (let p = 0; p <= exit; p++) {
    const { col, row } = tileAt(p, corridors);
    const { x, y } = topLeft(col, row);
    ctx.fillRect(x, y, tile, tile);
  }

  drawWatchedTiles(ctx, world, tile);

  const lit = blinkOn(timeMs);
  for (const stop of stopsOf(corridors)) {
    const { col, row } = tileAt(stop, corridors);
    const { x, y } = topLeft(col, row);
    const isNext = stop === next;
    if (stop === exit) drawExit(ctx, x, y, tile, fontSize, isNext && lit);
    else if (!isNext || lit) drawSafeSpot(ctx, x, y, tile, isNext);
  }

  drawDevices(ctx, world, tile, fontSize);
  drawTechnician(ctx, world, tile);
  drawScanlines(ctx, MAP_COLUMNS * tile, MAP_ROWS * tile);
}

/** A square in brackets. */
function drawSafeSpot(ctx: CanvasRenderingContext2D, x: number, y: number, tile: number, isNext: boolean): void {
  const color = isNext ? COLORS.lightGreen : COLORS.green;
  const inset = Math.max(2, Math.round(tile * 0.15));
  const arm = Math.max(3, Math.round(tile * 0.2));
  const line = 2;
  const left = x + inset;
  const right = x + tile - inset;
  const top = y + inset;
  const bottom = y + tile - inset;
  ctx.fillStyle = color;
  // Left bracket, right bracket.
  ctx.fillRect(left, top, line, bottom - top);
  ctx.fillRect(left, top, arm, line);
  ctx.fillRect(left, bottom - line, arm, line);
  ctx.fillRect(right - line, top, line, bottom - top);
  ctx.fillRect(right - arm, top, arm, line);
  ctx.fillRect(right - arm, bottom - line, arm, line);
  // The square inside.
  const pad = inset + arm;
  ctx.fillRect(x + pad, y + pad, tile - 2 * pad, tile - 2 * pad);
}

/** The word EXIT sits in the wall just above its tile, and the tile gets an outline that blinks while it is next. */
function drawExit(ctx: CanvasRenderingContext2D, x: number, y: number, tile: number, fontSize: number, outlined: boolean): void {
  ctx.fillStyle = COLORS.green;
  ctx.font = `${fontSize}px ${FONT_FAMILY}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("EXIT", x + 2, y - tile / 2);
  if (outlined) {
    ctx.strokeStyle = COLORS.lightGreen;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 2, y + 2, tile - 4, tile - 4);
  }
}

function drawTechnician(ctx: CanvasRenderingContext2D, world: World, tile: number): void {
  const { col, row, dx, dy } = pose(world.walker.units, world.room.corridors);
  const cx = (col + 0.5) * tile;
  const cy = (MAP_ROWS - 1 - row + 0.5) * tile;
  const r = tile * 0.36;
  // Canvas y runs down, rows run up: the arrow's y flips.
  const ux = dx;
  const uy = -dy;
  const px = -uy;
  const py = ux;
  ctx.fillStyle = COLORS.lightGreen;
  ctx.beginPath();
  ctx.moveTo(cx + ux * r, cy + uy * r);
  ctx.lineTo(cx - ux * r + px * r * 0.8, cy - uy * r + py * r * 0.8);
  ctx.lineTo(cx - ux * r * 0.4, cy - uy * r * 0.4);
  ctx.lineTo(cx - ux * r - px * r * 0.8, cy - uy * r - py * r * 0.8);
  ctx.closePath();
  ctx.fill();
}

/** Faint, still lines over the map only. */
function drawScanlines(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
  for (let y = 0; y < height; y += 3) ctx.fillRect(0, y, width, 1);
}
