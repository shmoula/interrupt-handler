import { recordClear } from "./progress";
import type { SaveData } from "./save";

/** What saving a cleared room changes: the best stack, and the skipped mark goes. Nothing else. */
export function clearRoom(save: SaveData, room: number, stack: number): SaveData {
  return { ...save, ...recordClear(save, room, stack) };
}
