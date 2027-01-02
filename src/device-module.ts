import type { Device, Span } from "./rooms";

/** What a kind of device brings. A kind without a module does nothing and isn't drawn yet. */
export interface DeviceModule {
  /** How the failure names it. */
  name: "camera" | "turret";
  /** The route positions it watches, given its clock (steps it wasn't frozen) and whether it is frozen now. */
  watching(device: Device, clock: number, frozen: boolean): readonly Span[];
  /** Draws the icon in the tile whose top left is (x, y). */
  drawIcon(ctx: CanvasRenderingContext2D, x: number, y: number, tile: number, fontSize: number, line: number, frozen: boolean): void;
}
