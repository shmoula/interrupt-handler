export interface Size {
  width: number;
  height: number;
}

/** The canvas needs more pixels than CSS size on sharp screens; more than 2x only costs speed. */
export function canvasSize(css: Size, devicePixelRatio: number): Size & { scale: number } {
  const scale = Math.min(Math.max(devicePixelRatio, 1), 2);
  return { width: Math.round(css.width * scale), height: Math.round(css.height * scale), scale };
}
