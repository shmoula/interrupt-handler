import type { Progress } from './progress';

export const SAVE_KEY = 'interrupt-handler';

export interface SaveData extends Progress {
  readonly sound: boolean;
  readonly modemMoved: boolean;
}

/** The part of Storage that saving needs. */
export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function freshSave(): SaveData {
  return { best: {}, skipped: [], sound: true, modemMoved: false };
}

const isRoomNumber = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1;

/** A Stack is a whole number of KB. It can be 0, so that a value saved once always loads. */
const isStack = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0;

function parse(value: unknown): SaveData | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const { best, skipped, sound, modemMoved } = value as Record<string, unknown>;
  if (typeof sound !== 'boolean' || typeof modemMoved !== 'boolean') return null;
  if (typeof best !== 'object' || best === null || Array.isArray(best)) return null;
  if (!Array.isArray(skipped) || !skipped.every(isRoomNumber)) return null;
  const cleanBest: Record<number, number> = {};
  for (const [key, stack] of Object.entries(best)) {
    const room = Number(key);
    if (!isRoomNumber(room) || !isStack(stack)) return null;
    cleanBest[room] = stack;
  }
  return { best: cleanBest, skipped: [...skipped], sound, modemMoved };
}

/** Loads the saved state. Anything missing, blocked or broken gives a fresh state. */
export function loadSave(storage: SaveStorage | null): SaveData {
  try {
    const text = storage?.getItem(SAVE_KEY);
    if (text === null || text === undefined) return freshSave();
    return parse(JSON.parse(text)) ?? freshSave();
  } catch {
    return freshSave();
  }
}

/** Saves the state. A failure is ignored, so the game works without saving. */
export function saveSave(storage: SaveStorage | null, data: SaveData): void {
  try {
    storage?.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Saving is blocked or full: play on without it.
  }
}
