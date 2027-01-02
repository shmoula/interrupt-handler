import { frozenLines } from "./call";
import { cameraModule } from "./camera";
import type { DeviceModule } from "./device-module";
import { lineNumbers } from "./modem";
import type { Device } from "./rooms";
import { MAP_ROWS } from "./route";
import type { World } from "./world";

/** Each device kind adds its module here. Turrets and doors have none yet. */
const MODULES: Partial<Record<Device["kind"], DeviceModule>> = {
  camera: cameraModule,
};

export const moduleOf = (device: Device): DeviceModule | undefined => MODULES[device.kind];

/** The lines that stand still now. */
export function frozenNow(world: World): number[] {
  return frozenLines(world.call?.stage ?? null, world.modemLine, lineNumbers(world.room));
}

/** Draws the icon of every device that has a module. */
export function drawDevices(ctx: CanvasRenderingContext2D, world: World, tile: number, fontSize: number): void {
  const frozen = frozenNow(world);
  for (const line of world.room.lines) {
    const module = line.device ? moduleOf(line.device) : undefined;
    if (!module || !line.icon) continue;
    const x = line.icon.col * tile;
    const y = (MAP_ROWS - 1 - line.icon.row) * tile;
    module.drawIcon(ctx, x, y, tile, fontSize, line.number, frozen.includes(line.number));
  }
}
