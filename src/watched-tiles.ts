import { COLORS } from "./colors";
import { MAP_ROWS, tileAt } from "./route";
import { frozenNow } from "./devices";
import { watchedPositions } from "./seen";
import type { World } from "./world";

/** Amber diagonal stripes on exactly the tiles where the technician would be seen. */
export function drawWatchedTiles(ctx: CanvasRenderingContext2D, world: World, tile: number): void {
  const corridors = world.room.corridors;
  const spacing = Math.max(6, Math.round(tile / 5));
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = Math.max(2, Math.round(tile / 14));
  for (const position of watchedPositions(world.room, world.clocks, frozenNow(world))) {
    const { col, row } = tileAt(position, corridors);
    const x = col * tile;
    const y = (MAP_ROWS - 1 - row) * tile;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, tile, tile);
    ctx.clip();
    ctx.beginPath();
    // Lines rising to the right, on one grid for the whole map, so the stripes run on across tiles.
    for (let d = -tile - spacing; d < tile + spacing; d += spacing) {
      const offset = d - ((x + y + tile) % spacing);
      ctx.moveTo(x + offset, y + tile);
      ctx.lineTo(x + offset + tile, y);
    }
    ctx.stroke();
    ctx.restore();
  }
}
