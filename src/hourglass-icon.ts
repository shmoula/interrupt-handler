import { COLORS } from "./colors";

/** A small hourglass, for a frozen device. `size` is its height in px. */
export function drawHourglass(ctx: CanvasRenderingContext2D, left: number, top: number, size: number): void {
  const w = size * 0.7;
  const bottom = top + size;
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(left - 1, top - 1, w + 2, size + 2);
  ctx.strokeStyle = COLORS.lightGreen;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(left + w, top);
  ctx.lineTo(left, bottom);
  ctx.lineTo(left + w, bottom);
  ctx.closePath();
  ctx.stroke();
}
