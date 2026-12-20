// Generates the app icons without external dependencies.
// Mark: a fine ivory bar ("the standard") followed by a champagne period — the wordmark's final point.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const out = (name) => fileURLToPath(new URL(`../public/${name}`, import.meta.url));

const OBSIDIAN = [0x0c, 0x0f, 0x14];
const IVORY = [0xf1, 0xee, 0xe8];
const GOLD = [0xc2, 0xab, 0x84];

// Geometry in unit space (0..1). `scale` shrinks the mark toward the centre for maskable safe zones.
function shapes(scale) {
  const s = (v) => 0.5 + (v - 0.5) * scale;
  return {
    bar: { x0: s(0.27), x1: s(0.63), y0: s(0.5) - 0.017 * scale, y1: s(0.5) + 0.017 * scale },
    dot: { cx: s(0.715), cy: s(0.5), r: 0.036 * scale },
  };
}

function render(size, scale) {
  const { bar, dot } = shapes(scale);
  const SS = 4; // supersampling per axis
  const rows = [];
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 3);
    row[0] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      let cBar = 0;
      let cDot = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const u = (x + (sx + 0.5) / SS) / size;
          const v = (y + (sy + 0.5) / SS) / size;
          if (u >= bar.x0 && u <= bar.x1 && v >= bar.y0 && v <= bar.y1) cBar++;
          else if ((u - dot.cx) ** 2 + (v - dot.cy) ** 2 <= dot.r ** 2) cDot++;
        }
      }
      const n = SS * SS;
      const a = cBar / n;
      const b = cDot / n;
      for (let c = 0; c < 3; c++) {
        row[1 + x * 3 + c] = Math.round(OBSIDIAN[c] * (1 - a - b) + IVORY[c] * a + GOLD[c] * b);
      }
    }
    rows.push(row);
  }
  return png(size, size, Buffer.concat(rows));
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, raw) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

writeFileSync(out('icon-192.png'), render(192, 1));
writeFileSync(out('icon-512.png'), render(512, 1));
writeFileSync(out('icon-maskable-512.png'), render(512, 0.82));
writeFileSync(out('apple-touch-icon.png'), render(180, 1));

const { bar, dot } = shapes(1);
const f = (v) => +(v * 64).toFixed(2);
writeFileSync(
  out('favicon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#0C0F14"/>` +
    `<rect x="${f(bar.x0)}" y="${f(bar.y0) - 0.6}" width="${f(bar.x1 - bar.x0)}" height="${f(bar.y1 - bar.y0) + 1.2}" fill="#F1EEE8"/>` +
    `<circle cx="${f(dot.cx)}" cy="${f(dot.cy)}" r="${f(dot.r) + 0.6}" fill="#C2AB84"/></svg>\n`,
);

console.log('Icons written to public/.');
