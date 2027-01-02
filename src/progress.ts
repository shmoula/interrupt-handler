export type Medal = 'gold' | 'silver' | 'bronze';

/** What progress follows from: best stack per room number, and skipped room numbers. */
export interface Progress {
  readonly best: Readonly<Record<number, number>>;
  readonly skipped: readonly number[];
}

export type PlayTarget = { screen: 'room'; room: number } | { screen: 'rooms' };

export type CardState =
  | { kind: 'medal'; medal: Medal; best: number }
  | { kind: 'new' }
  | { kind: 'skipped' }
  | { kind: 'locked' };

export function medalFor(stack: number, gold: number, silver: number): Medal {
  if (stack <= gold) return 'gold';
  if (stack <= silver) return 'silver';
  return 'bronze';
}

export function isCleared(progress: Progress, room: number): boolean {
  return progress.best[room] !== undefined;
}

export function isSkipped(progress: Progress, room: number): boolean {
  return progress.skipped.includes(room);
}

function isDone(progress: Progress, room: number): boolean {
  return isCleared(progress, room) || isSkipped(progress, room);
}

export function isUnlocked(progress: Progress, room: number): boolean {
  return room === 1 || isDone(progress, room) || isDone(progress, room - 1);
}

export function recordClear(progress: Progress, room: number, stack: number): Progress {
  const old = progress.best[room];
  const best = { ...progress.best, [room]: old === undefined ? stack : Math.min(old, stack) };
  return { best, skipped: progress.skipped.filter((r) => r !== room) };
}

/** Marks a room skipped. Returns the progress unchanged when refused. */
export function skipRoom(progress: Progress, room: number, roomCount: number): Progress {
  if (room < 1 || room >= roomCount) return progress;
  if (isCleared(progress, room) || isSkipped(progress, room)) return progress;
  return { best: progress.best, skipped: [...progress.skipped, room] };
}

export function playTarget(progress: Progress, roomCount: number): PlayTarget {
  const rooms = Array.from({ length: roomCount }, (_, i) => i + 1);
  const fresh = rooms.find((r) => isUnlocked(progress, r) && !isDone(progress, r));
  if (fresh !== undefined) return { screen: 'room', room: fresh };
  const skipped = rooms.find((r) => isSkipped(progress, r));
  if (skipped !== undefined) return { screen: 'room', room: skipped };
  return { screen: 'rooms' };
}

export function nextTarget(stack: number, gold: number, silver: number): string {
  const medal = medalFor(stack, gold, silver);
  if (medal === 'bronze') return `SILVER ${silver}`;
  if (medal === 'silver') return `GOLD ${gold}`;
  return 'GOLD REACHED';
}

export function cardState(progress: Progress, room: number, gold: number, silver: number): CardState {
  const best = progress.best[room];
  if (best !== undefined) return { kind: 'medal', medal: medalFor(best, gold, silver), best };
  if (isSkipped(progress, room)) return { kind: 'skipped' };
  if (isUnlocked(progress, room)) return { kind: 'new' };
  return { kind: 'locked' };
}
