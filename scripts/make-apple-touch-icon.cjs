/* eslint-disable */
// Draws public/apple-touch-icon.png (180x180, opaque) from the same
// rectangles as public/favicon.svg. Uses only Node's built-in modules.
// Run: node scripts/make-apple-touch-icon.cjs public/apple-touch-icon.png
const zlib = require('zlib');
const fs = require('fs');

const SIZE = 180;
const UNIT = 11; // 16 units x 11 px = 176 px, centred with a 2 px black border
const OFFSET = 2;
const BLACK = [0x05, 0x0a, 0x06];
const LIGHT = [0xb6, 0xff, 0xc4];
const RECTS = [
  [1, 2, 1, 12], [2, 2, 2, 1], [2, 13, 2, 1],
  [14, 2, 1, 12], [12, 2, 2, 1], [12, 13, 2, 1],
  [5, 3, 6, 1], [6, 4, 4, 2], [7, 6, 2, 4], [6, 10, 4, 2], [5, 12, 6, 1],
];

const pixels = Buffer.alloc(SIZE * SIZE * 3);
for (let i = 0; i < SIZE * SIZE; i++) Buffer.from(BLACK).copy(pixels, i * 3);
for (const [x, y, w, h] of RECTS) {
  for (let j = OFFSET + y * UNIT; j < OFFSET + (y + h) * UNIT; j++) {
    for (let i = OFFSET + x * UNIT; i < OFFSET + (x + w) * UNIT; i++) {
      Buffer.from(LIGHT).copy(pixels, (j * SIZE + i) * 3);
    }
  }
}

const raw = Buffer.alloc((SIZE * 3 + 1) * SIZE);
for (let j = 0; j < SIZE; j++) {
  pixels.copy(raw, j * (SIZE * 3 + 1) + 1, j * SIZE * 3, (j + 1) * SIZE * 3);
}

const table = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  table[n] = c >>> 0;
}
const crc = (buf) => {
  let c = 0xffffffff;
  for (const v of buf) c = table[(c ^ v) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const sum = Buffer.alloc(4);
  sum.writeUInt32BE(crc(body));
  return Buffer.concat([len, body, sum]);
};

const header = Buffer.alloc(13);
header.writeUInt32BE(SIZE, 0);
header.writeUInt32BE(SIZE, 4);
header[8] = 8; // bit depth
header[9] = 2; // RGB, no alpha

fs.writeFileSync(
  process.argv[2],
  Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]),
);
