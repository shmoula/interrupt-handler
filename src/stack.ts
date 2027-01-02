/** The stack is counted in 1/60 KB, so 20 KB per second is exactly 20 units in each 1/60 s step. */
export const UNITS_PER_KB = 60;
export const STACK_LIMIT_KB = 640;
export const STACK_LIMIT = STACK_LIMIT_KB * UNITS_PER_KB;
/** The bar turns amber from here. */
export const STACK_AMBER_KB = 480;

/** Whole KB, rounded up. This is the number on screen and the score. */
export function stackKb(units: number): number {
  return Math.ceil(units / UNITS_PER_KB);
}

export function stackText(units: number): string {
  return `STACK ${stackKb(units)}/${STACK_LIMIT_KB}`;
}

export function stackIsAmber(units: number): boolean {
  return stackKb(units) >= STACK_AMBER_KB;
}

/** How full the bar is, from 0 to 1. */
export function stackFill(units: number): number {
  return Math.min(1, units / STACK_LIMIT);
}

/** The stack only rises, and stops at the limit. */
export function addToStack(units: number, cost: number): number {
  return Math.min(STACK_LIMIT, units + Math.max(cost, 0));
}

export function isOverflow(units: number): boolean {
  return units >= STACK_LIMIT;
}
