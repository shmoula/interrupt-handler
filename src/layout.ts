import { MAP_COLUMNS, MAP_ROWS } from "./route";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LayoutOptions {
  /** A touch screen. Phones keep the top 88 px empty and use smaller type. */
  touch: boolean;
  /** Space under the home bar, in px. */
  bottomInset: number;
  /** How many lines the room has, 1 to 5. */
  lineCount: number;
}

export interface Layout {
  tile: number;
  touch: boolean;
  /** Type sizes in px: name, text/status, buttons. */
  font: { name: number; body: number; button: number; lineHeight: number };
  name: Rect;
  text: Rect;
  bar: Rect;
  status: Rect;
  list: Rect;
  rows: Rect[];
  map: Rect;
  dial: Rect;
  walk: Rect;
  pause: Rect;
  restart: Rect;
  hint: Rect;
  skip: Rect;
}

/** The top of a phone stays empty: iOS blurs what is closer. */
export const PHONE_TOP = 88;
export const MIN_TAP = 48;
const GAP = 8;
/** Between the line list and the map, and the least left on each side. */
const LIST_GAP = 2;
const SIDE_MARGIN = 2;
const LIST_COLUMNS = 6;
const ROOM_TEXT_LINES = 2;

const PHONE = {
  font: { name: 28, body: 20, button: 22, lineHeight: 26 },
  nameHeight: 32,
  statusHeight: 26,
  maxRow: 64,
  bottomPad: 16,
};
const COMPUTER = {
  font: { name: 32, body: 24, button: 24, lineHeight: 30 },
  nameHeight: 36,
  statusHeight: 30,
  maxRow: 96,
  bottomPad: 12,
};
const BAR_HEIGHT = 20;
const BUTTON_HEIGHT = MIN_TAP;

/**
 * Tile size and the place of every part of the page. The tile is the largest whole number of px that fits.
 * Every part always has a place, so later features never move anything.
 */
export function computeLayout(viewport: { width: number; height: number }, options: LayoutOptions): Layout {
  const kind = options.touch ? PHONE : COMPUTER;
  const textHeight = kind.font.lineHeight * ROOM_TEXT_LINES;
  const stack = kind.nameHeight + textHeight + BAR_HEIGHT + kind.statusHeight + 2 * BUTTON_HEIGHT;
  // Between the seven blocks (name, text, bar, status, map, two button rows) there are six gaps.
  const fixed = stack + 6 * GAP;
  const top = options.touch ? PHONE_TOP : 0;
  const bottom = options.touch ? kind.bottomPad + options.bottomInset : kind.bottomPad;
  const reserved = options.touch ? fixed + bottom : fixed + 2 * kind.bottomPad;

  const byHeight = Math.floor((viewport.height - top - reserved) / MAP_ROWS);
  const byWidth = Math.floor((viewport.width - LIST_GAP - 2 * SIDE_MARGIN) / (MAP_COLUMNS + LIST_COLUMNS));
  const tile = Math.max(1, Math.min(byHeight, byWidth));

  const contentWidth = (MAP_COLUMNS + LIST_COLUMNS) * tile + LIST_GAP;
  const left = Math.floor((viewport.width - contentWidth) / 2);
  const contentHeight = fixed + MAP_ROWS * tile;
  const startY = options.touch ? top : Math.max(0, Math.floor((viewport.height - contentHeight) / 2));

  let y = startY;
  const block = (height: number): Rect => {
    const rect = { x: left, y, width: contentWidth, height };
    y += height + GAP;
    return rect;
  };
  const name = block(kind.nameHeight);
  const text = block(textHeight);
  const bar = block(BAR_HEIGHT);
  const status = block(kind.statusHeight);

  const mapHeight = MAP_ROWS * tile;
  const map: Rect = { x: left + LIST_COLUMNS * tile + LIST_GAP, y, width: MAP_COLUMNS * tile, height: mapHeight };
  const rowHeight = Math.min(kind.maxRow, Math.floor(mapHeight / 5));
  const lineCount = Math.min(Math.max(options.lineCount, 1), 5);
  const rows = Array.from({ length: lineCount }, (_, i) => ({
    x: left,
    y: y + i * rowHeight,
    width: LIST_COLUMNS * tile,
    height: rowHeight,
  }));
  const list: Rect = { x: left, y, width: LIST_COLUMNS * tile, height: lineCount * rowHeight };
  y += mapHeight + GAP;

  const half = Math.floor((contentWidth - GAP) / 2);
  const dial: Rect = { x: left, y, width: half, height: BUTTON_HEIGHT };
  const walk: Rect = { x: left + contentWidth - half, y, width: half, height: BUTTON_HEIGHT };
  y += BUTTON_HEIGHT + GAP;

  const quarter = Math.floor((contentWidth - 3 * GAP) / 4);
  const small = (i: number): Rect => ({ x: left + i * (quarter + GAP), y, width: quarter, height: BUTTON_HEIGHT });

  return {
    tile,
    touch: options.touch,
    font: kind.font,
    name, text, bar, status, list, rows, map, dial, walk,
    pause: small(0), restart: small(1), hint: small(2), skip: small(3),
  };
}

/** The rectangle of a map tile on the page. Rows count from the bottom. */
export function tileRect(layout: Layout, col: number, row: number): Rect {
  const { tile, map } = layout;
  return { x: map.x + col * tile, y: map.y + (MAP_ROWS - 1 - row) * tile, width: tile, height: tile };
}

/** A tap area around a rect: the rect itself, or 48 by 48 px around its centre if that is bigger. */
export function tapArea(rect: Rect): Rect {
  const width = Math.max(rect.width, MIN_TAP);
  const height = Math.max(rect.height, MIN_TAP);
  return { x: rect.x + (rect.width - width) / 2, y: rect.y + (rect.height - height) / 2, width, height };
}

export function contains(rect: Rect, x: number, y: number): boolean {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}
