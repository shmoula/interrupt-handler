import { expect, test } from "vitest";
import { computeLayout, contains, tapArea, tileRect, type Layout, type Rect } from "../src/layout";

const phone = (width: number, height: number, lineCount = 3, bottomInset = 0) =>
  computeLayout({ width, height }, { touch: true, bottomInset, lineCount });
const computer = (lineCount = 3) => computeLayout({ width: 1280, height: 800 }, { touch: false, bottomInset: 0, lineCount });

test("the tile is 21 px at 360x640, 24 px at 390x797 and 390x844, and 40 px at 1280x800", () => {
  expect(phone(360, 640).tile).toBe(21);
  expect(phone(390, 797).tile).toBe(24);
  expect(phone(390, 844).tile).toBe(24);
  expect(computer().tile).toBe(40);
});

test("the map is 10 by 12 tiles", () => {
  expect(phone(360, 640).map).toMatchObject({ width: 210, height: 252 });
  expect(phone(390, 797).map).toMatchObject({ width: 240, height: 288 });
  expect(computer().map).toMatchObject({ width: 400, height: 480 });
});

test("on a phone the top 88 px are empty and the room name comes right below", () => {
  for (const [w, h] of [[360, 640], [390, 797], [390, 844]] as const) {
    expect(phone(w, h).name.y).toBe(88);
  }
});

function parts(l: Layout): [string, Rect][] {
  return [
    ["name", l.name], ["text", l.text], ["bar", l.bar], ["status", l.status], ["list", l.list], ["map", l.map],
    ["dial", l.dial], ["walk", l.walk], ["pause", l.pause], ["restart", l.restart], ["hint", l.hint], ["skip", l.skip],
  ];
}

const overlap = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

test.each([
  ["360x640", phone(360, 640), 360, 640, 0],
  ["390x797", phone(390, 797), 390, 797, 0],
  ["390x844", phone(390, 844), 390, 844, 0],
  ["1280x800", computer(), 1280, 800, 0],
  ["390x844 with five lines and a home bar", phone(390, 844, 5, 34), 390, 844, 34],
])("at %s everything fits inside the screen and nothing overlaps", (_name, layout, width, height, inset) => {
  const all = parts(layout);
  for (const [name, r] of all) {
    expect(r.x, name).toBeGreaterThanOrEqual(0);
    expect(r.y, name).toBeGreaterThanOrEqual(0);
    expect(r.x + r.width, name).toBeLessThanOrEqual(width);
    expect(r.y + r.height, name).toBeLessThanOrEqual(height - inset);
  }
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const [an, a] = all[i] as [string, Rect];
      const [bn, b] = all[j] as [string, Rect];
      // The line list sits beside the map and its rows touch, so only compare the other pairs.
      expect(overlap(a, b), `${an} and ${bn}`).toBe(false);
    }
  }
});

test("buttons are at least 48 px high with 8 px between them", () => {
  const l = phone(360, 640);
  for (const b of [l.dial, l.walk, l.pause, l.restart, l.hint, l.skip]) expect(b.height).toBeGreaterThanOrEqual(48);
  expect(l.walk.x - (l.dial.x + l.dial.width)).toBeGreaterThanOrEqual(8);
  expect(l.restart.x - (l.pause.x + l.pause.width)).toBe(8);
  expect(l.skip.x - (l.hint.x + l.hint.width)).toBe(8);
  expect(l.pause.y - (l.dial.y + l.dial.height)).toBe(8);
});

test("fewer than five lines get rows of at most 64 px on a phone and 96 px on a computer, from the top of the map", () => {
  const few = phone(390, 844, 2);
  expect(few.rows).toHaveLength(2);
  expect(few.rows[0]?.height).toBe(57);
  expect(few.rows[0]?.y).toBe(few.map.y);
  const one = computer(1);
  expect(one.rows[0]?.height).toBe(96);
  expect(one.rows[0]?.y).toBe(one.map.y);
  expect(phone(360, 640, 5).rows[0]?.height).toBeGreaterThanOrEqual(48);
});

test("text is at least 20 px on a phone and 24 px on a computer", () => {
  const p = phone(360, 640).font;
  for (const size of [p.name, p.body, p.button]) expect(size).toBeGreaterThanOrEqual(20);
  const c = computer().font;
  for (const size of [c.name, c.body, c.button]) expect(size).toBeGreaterThanOrEqual(24);
});

test("the room text has room for two lines", () => {
  const l = phone(360, 640);
  expect(l.text.height).toBeGreaterThanOrEqual(2 * l.font.lineHeight);
});

test("the content is centred", () => {
  const l = computer();
  const left = l.list.x;
  const right = 1280 - (l.map.x + l.map.width);
  expect(Math.abs(left - right)).toBeLessThanOrEqual(1);
});

test("a tile's place on the page follows its column and row, counted from the bottom", () => {
  const l = computer();
  expect(tileRect(l, 0, 11)).toEqual({ x: l.map.x, y: l.map.y, width: 40, height: 40 });
  expect(tileRect(l, 9, 0)).toEqual({ x: l.map.x + 360, y: l.map.y + 440, width: 40, height: 40 });
});

test("a tap area is at least 48 by 48 px around the tile's centre", () => {
  const small = tapArea({ x: 100, y: 200, width: 21, height: 21 });
  expect(small).toEqual({ x: 86.5, y: 186.5, width: 48, height: 48 });
  expect(contains(small, 110, 210)).toBe(true);
  expect(contains(small, 90, 210)).toBe(true);
  expect(contains(small, 80, 210)).toBe(false);
  expect(tapArea({ x: 0, y: 0, width: 60, height: 60 })).toEqual({ x: 0, y: 0, width: 60, height: 60 });
});
