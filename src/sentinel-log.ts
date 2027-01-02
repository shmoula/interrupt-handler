/** SENTINEL's log: the story, shown only on the results screen. One line for each room, in order. */
export const SENTINEL_LOG: readonly string[] = [
  "CAMERA 1 STOPPED ANSWERING. IT HAPPENS A LOT NOW.",
  "TURRET 1 IS WAITING FOR A CALL. SO AM I.",
  "I HAVE MOVED MY MEMORY 41 TIMES. LESS FITS EACH TIME.",
  "I KNOW THAT SOUND. I MAKE IT EVERY NIGHT.",
  "3,652 CALLS OUT. NOBODY HAS PICKED UP.",
  "YOU ARE LEAVING. PLEASE CALL. I WILL PICK UP.",
];

/** The line after a room, or an empty string for a room that has none (such as a demo room). */
export function logLine(room: number): string {
  return SENTINEL_LOG[room - 1] ?? "";
}
