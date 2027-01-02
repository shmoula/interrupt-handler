import { describe, expect, it } from 'vitest';
import {
  cardState,
  isCleared,
  isUnlocked,
  medalFor,
  nextTarget,
  playTarget,
  recordClear,
  skipRoom,
  type Progress,
} from '../src/progress';

const fresh: Progress = { best: {}, skipped: [] };
const ROOMS = 6;

describe('medalFor', () => {
  it('gives gold at or below the gold number', () => {
    expect(medalFor(100, 100, 200)).toBe('gold');
    expect(medalFor(90, 100, 200)).toBe('gold');
  });
  it('gives silver above gold and at or below silver', () => {
    expect(medalFor(101, 100, 200)).toBe('silver');
    expect(medalFor(200, 100, 200)).toBe('silver');
  });
  it('gives bronze otherwise', () => {
    expect(medalFor(201, 100, 200)).toBe('bronze');
  });
});

describe('recordClear', () => {
  it('stores the first stack as best', () => {
    expect(recordClear(fresh, 1, 290).best).toEqual({ 1: 290 });
  });
  it('keeps the lowest stack', () => {
    const a = recordClear(fresh, 1, 290);
    expect(recordClear(a, 1, 250).best[1]).toBe(250);
    expect(recordClear(a, 1, 300).best[1]).toBe(290);
  });
  it('removes the skipped mark', () => {
    const skipped = skipRoom(fresh, 1, ROOMS);
    expect(skipped.skipped).toEqual([1]);
    expect(recordClear(skipped, 1, 100).skipped).toEqual([]);
  });
  it('does not change its input', () => {
    recordClear(fresh, 1, 100);
    expect(fresh).toEqual({ best: {}, skipped: [] });
  });
});

describe('isUnlocked', () => {
  it('unlocks only room 1 at first', () => {
    expect(isUnlocked(fresh, 1)).toBe(true);
    for (let r = 2; r <= ROOMS; r++) expect(isUnlocked(fresh, r)).toBe(false);
  });
  it('unlocks the next room after a clear', () => {
    const p = recordClear(fresh, 1, 100);
    expect(isUnlocked(p, 2)).toBe(true);
    expect(isUnlocked(p, 3)).toBe(false);
  });
  it('unlocks the next room after a skip', () => {
    const p = skipRoom(fresh, 1, ROOMS);
    expect(isUnlocked(p, 2)).toBe(true);
    expect(isUnlocked(p, 3)).toBe(false);
  });
  it('counts a cleared or skipped room as unlocked itself', () => {
    expect(isUnlocked({ best: { 4: 300 }, skipped: [] }, 4)).toBe(true);
    expect(isUnlocked({ best: {}, skipped: [5] }, 5)).toBe(true);
  });
});

describe('skipRoom', () => {
  it('marks the room as skipped', () => {
    expect(skipRoom(fresh, 2, ROOMS).skipped).toEqual([2]);
  });
  it('is refused for a cleared room', () => {
    const p = recordClear(fresh, 2, 100);
    expect(skipRoom(p, 2, ROOMS)).toEqual(p);
  });
  it('is refused for the last room', () => {
    expect(skipRoom(fresh, ROOMS, ROOMS)).toEqual(fresh);
  });
  it('does not mark a room twice', () => {
    const once = skipRoom(fresh, 1, ROOMS);
    expect(skipRoom(once, 1, ROOMS).skipped).toEqual([1]);
  });
});

describe('playTarget', () => {
  it('starts at room 1', () => {
    expect(playTarget(fresh, ROOMS)).toEqual({ screen: 'room', room: 1 });
  });
  it('picks the first unlocked room that is neither cleared nor skipped', () => {
    const p = recordClear(recordClear(fresh, 1, 100), 2, 100);
    expect(playTarget(p, ROOMS)).toEqual({ screen: 'room', room: 3 });
  });
  it('skips over skipped rooms while a fresh one is unlocked', () => {
    const p = recordClear(skipRoom(fresh, 1, ROOMS), 2, 100);
    expect(playTarget(p, ROOMS)).toEqual({ screen: 'room', room: 3 });
  });
  it('falls back to the first skipped room', () => {
    let p = fresh;
    for (let r = 1; r <= 5; r++) p = r === 2 ? skipRoom(p, r, ROOMS) : recordClear(p, r, 1);
    p = recordClear(p, 6, 1);
    expect(playTarget(p, ROOMS)).toEqual({ screen: 'room', room: 2 });
  });
  it('falls back to the rooms screen when all are cleared', () => {
    let p = fresh;
    for (let r = 1; r <= ROOMS; r++) p = recordClear(p, r, 1);
    expect(playTarget(p, ROOMS)).toEqual({ screen: 'rooms' });
  });
});

describe('nextTarget', () => {
  it('names silver after bronze', () => {
    expect(nextTarget(330, 220, 320)).toBe('SILVER 320');
  });
  it('names gold after silver', () => {
    expect(nextTarget(300, 220, 320)).toBe('GOLD 220');
  });
  it('says GOLD REACHED after gold', () => {
    expect(nextTarget(200, 220, 320)).toBe('GOLD REACHED');
  });
});

describe('cardState', () => {
  it('shows a medal with the best', () => {
    const p = recordClear(fresh, 1, 150);
    expect(cardState(p, 1, 100, 200)).toEqual({ kind: 'medal', medal: 'silver', best: 150 });
  });
  it('shows NEW for an unlocked untouched room', () => {
    expect(cardState(fresh, 1, 100, 200)).toEqual({ kind: 'new' });
  });
  it('shows SKIPPED for a skipped room', () => {
    expect(cardState(skipRoom(fresh, 1, ROOMS), 1, 100, 200)).toEqual({ kind: 'skipped' });
  });
  it('shows LOCKED for a locked room', () => {
    expect(cardState(fresh, 3, 100, 200)).toEqual({ kind: 'locked' });
  });
  it('puts a medal before SKIPPED', () => {
    const p: Progress = { best: { 1: 90 }, skipped: [1] };
    expect(cardState(p, 1, 100, 200)).toEqual({ kind: 'medal', medal: 'gold', best: 90 });
  });
  it('puts SKIPPED before NEW', () => {
    expect(cardState({ best: {}, skipped: [2] }, 2, 100, 200).kind).toBe('skipped');
  });
});

describe('isCleared', () => {
  it('is true only with a best', () => {
    expect(isCleared(fresh, 1)).toBe(false);
    expect(isCleared(recordClear(fresh, 1, 5), 1)).toBe(true);
  });
});
