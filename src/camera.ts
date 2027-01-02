import { COLORS, FONT_FAMILY } from "./colors";
import type { DeviceModule } from "./device-module";
import { drawHourglass } from "./hourglass-icon";

/** A camera watches the same tiles at all times, and none while its line is frozen. */
export const cameraModule: DeviceModule = {
  name: "camera",
  watching: (device, _clock, frozen) => (device.kind === "camera" && !frozen ? device.watches : []),
  drawIcon(ctx, x, y, tile, fontSize, line, frozen) {
    const cx = x + tile / 2;
    const cy = y + tile / 2;
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(x, y, tile, tile);
    ctx.strokeStyle = COLORS.green;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, tile * 0.44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.green;
    ctx.font = `${fontSize}px ${FONT_FAMILY}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(line), cx, cy + 1);
    if (!frozen) return;
    // Crossed out, with an hourglass.
    ctx.strokeStyle = COLORS.lightGreen;
    ctx.beginPath();
    ctx.moveTo(x + 2, y + tile - 2);
    ctx.lineTo(x + tile - 2, y + 2);
    ctx.stroke();
    const size = Math.round(tile * 0.4);
    drawHourglass(ctx, x + tile - size * 0.7 - 1, y + tile - size - 1, size);
  },
};
