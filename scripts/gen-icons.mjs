// Generates the PWA app icons: a gold palette glyph on the dark theme
// background, at 192/512 px plus maskable variants. Pure node (zlib PNG).
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const BG = [0x14, 0x11, 0x0f];
const GOLD = [0xc9, 0xa2, 0x27];
const DOTS = [
  [0x96, 0x0c, 0x09], // Mephiston Red-ish
  [0x0f, 0x3d, 0x7c], // Macragge Blue-ish
  [0x1e, 0x6b, 0x34], // green
  [0xf9, 0xf9, 0xf9], // white
  [0x70, 0x65, 0x42], // Agrax-ish
];

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4);
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function draw(size, scale) {
  const px = new Uint8Array(size * size * 4);
  const set = (x, y, [r, g, b]) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const i = (y * size + x) * 4;
    px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = 255;
  };
  const disc = (cx, cy, r, col) => {
    for (let y = Math.floor(cy - r); y <= cy + r; y++)
      for (let x = Math.floor(cx - r); x <= cx + r; x++)
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) set(Math.round(x), Math.round(y), col);
  };
  const ellipse = (cx, cy, rx, ry, col) => {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) set(Math.round(x), Math.round(y), col);
  };

  for (let i = 0; i < size * size; i++) { px[i * 4] = BG[0]; px[i * 4 + 1] = BG[1]; px[i * 4 + 2] = BG[2]; px[i * 4 + 3] = 255; }

  const u = size * scale; // glyph scale
  ellipse(size * 0.5, size * 0.56, u * 0.34, u * 0.3, GOLD); // palette body
  disc(size * 0.63, size * 0.7, u * 0.085, BG);              // thumb hole
  // paint dots along the top rim
  const angles = [205, 245, 285, 325, 5];
  angles.forEach((deg, i) => {
    const a = (deg * Math.PI) / 180;
    const cx = size * 0.5 + Math.cos(a) * u * 0.34 * 0.82;
    const cy = size * 0.56 + Math.sin(a) * u * 0.3 * 0.82 - u * 0.02;
    disc(cx, cy, u * 0.05, DOTS[i % DOTS.length]);
  });
  return px;
}

function writePng(path, size, scale) {
  const raw = Buffer.alloc(size * (1 + size * 4));
  const px = draw(size, scale);
  for (let y = 0; y < size; y++) {
    raw[y * (1 + size * 4)] = 0;
    Buffer.from(px.buffer, y * size * 4, size * 4).copy(raw, y * (1 + size * 4) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  writeFileSync(path, png);
  console.log('wrote', path, png.length, 'bytes');
}

mkdirSync('public', { recursive: true });
writePng('public/icon-192.png', 192, 1.0);
writePng('public/icon-512.png', 512, 1.0);
writePng('public/icon-maskable-192.png', 192, 0.72); // extra padding for maskable safe zone
writePng('public/icon-maskable-512.png', 512, 0.72);
