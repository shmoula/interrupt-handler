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

/** Reads the stored state. Null when nothing is stored or it is blocked or broken. */
function readSave(storage: SaveStorage | null): SaveData | null {
  try {
    const text = storage?.getItem(SAVE_KEY);
    if (text === null || text === undefined) return null;
    return parse(JSON.parse(text));
  } catch {
    return null;
  }
}

/** Loads the saved state. Anything missing, blocked or broken gives a fresh state. */
export function loadSave(storage: SaveStorage | null): SaveData {
  return readSave(storage) ?? freshSave();
}

/** Joins what another tab stored with this tab's state: the lowest best wins, and a cleared room is not skipped. */
export function mergeSaves(stored: SaveData, mine: SaveData): SaveData {
  const best: Record<number, number> = { ...mine.best };
  for (const [key, stack] of Object.entries(stored.best)) {
    const room = Number(key);
    best[room] = best[room] === undefined ? stack : Math.min(best[room], stack);
  }
  const skipped = [...new Set([...mine.skipped, ...stored.skipped])].filter((room) => best[room] === undefined);
  return { best, skipped, sound: stored.sound, modemMoved: stored.modemMoved || mine.modemMoved };
}

/** Saves the state. A failure is ignored, so the game works without saving. */
export function saveSave(storage: SaveStorage | null, data: SaveData): boolean {
  try {
    storage?.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch {
    // Saving is blocked or full: play on without it.
    return false;
  }
}

/** States whose write failed. Storage still holds older settings, so this tab's own sound choice must win over it. */
const notStored = new WeakSet<SaveData>();

/**
 * Applies a change on top of what is stored now, so an older tab cannot undo newer progress, then saves.
 * When nothing can be read, the change is applied to this tab's own state.
 */
export function updateSave(storage: SaveStorage | null, mine: SaveData, change: (save: SaveData) => SaveData): SaveData {
  const stored = readSave(storage);
  const merged = stored ? mergeSaves(stored, mine) : mine;
  const next = change(stored && notStored.has(mine) ? { ...merged, sound: mine.sound } : merged);
  if (!saveSave(storage, next)) notStored.add(next);
  return next;
}
