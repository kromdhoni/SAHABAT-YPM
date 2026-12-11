// One-off: render PWA icons (rounded green tile + white shield + green check) as PNG
// with a tiny dependency-free encoder and 3x3 supersampling.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "web", "public", "icons");
mkdirSync(outDir, { recursive: true });

const GREEN = [0x17, 0x6b, 0x45];
const WHITE = [0xff, 0xff, 0xff];

// --- PNG encoder (RGBA8) ---
const crcTable = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // filter none
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// --- Shape helpers (unit space, y-down, roughly [-1,1]) ---
const SHIELD = [
  [0, -0.6], [0.5, -0.48], [0.5, -0.06], [0.42, 0.2], [0.24, 0.42], [0, 0.58],
  [-0.24, 0.42], [-0.42, 0.2], [-0.5, -0.06], [-0.5, -0.48],
];

function distToSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax, aby = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / (abx * abx + aby * aby)));
  const dx = px - (ax + t * abx), dy = py - (ay + t * aby);
  return Math.hypot(dx, dy);
}

function polyDist(px, py, pts) {
  let min = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[(i + 1) % pts.length];
    min = Math.min(min, distToSegment(px, py, ax, ay, bx, by));
  }
  return min;
}

function polyInside(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function roundedRectDist(px, py, half, r) {
  const qx = Math.abs(px) - half + r, qy = Math.abs(py) - half + r;
  return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r;
}

const CHECK = [
  [-0.22, 0.0],
  [-0.06, 0.17],
  [0.26, -0.17],
];

// Per-supersample color decision; returns [r,g,b,a] in 0..255.
function sample(u, v, opts) {
  const { maskable } = opts;
  // Background tile
  const bgHalf = maskable ? 1.0 : 0.94;
  const bgRadius = maskable ? 0.0 : 0.42; // in unit space (unit = half tile)
  const bgSdf = roundedRectDist(u, v, bgHalf, bgRadius);
  if (bgSdf > 0) return [0, 0, 0, 0];
  let r = GREEN[0], g = GREEN[1], b = GREEN[2];

  // Shield
  const scale = maskable ? 0.52 : 0.62;
  const sx = u / scale, sy = (v + 0.02) / scale;
  const inShield = polyInside(sx, sy, SHIELD);
  const shieldD = polyDist(sx, sy, SHIELD) * scale;
  if (inShield || shieldD < 0.02) {
    const cov = Math.max(0, Math.min(1, 0.5 - shieldD / (1 / 96)));
    r = r + (WHITE[0] - r) * cov;
    g = g + (WHITE[1] - g) * cov;
    b = b + (WHITE[2] - b) * cov;
    // Check stroke cut into the shield
    let cd = Infinity;
    for (let i = 0; i < CHECK.length - 1; i++) {
      cd = Math.min(cd, distToSegment(sx, sy, CHECK[i][0], CHECK[i][1], CHECK[i + 1][0], CHECK[i + 1][1]));
    }
    const halfW = 0.085;
    if (cd < halfW + 0.02 && inShield) {
      const cov2 = Math.max(0, Math.min(1, 0.5 - (cd - halfW) / (1 / 96)));
      r = r + (GREEN[0] - r) * cov2;
      g = g + (GREEN[1] - g) * cov2;
      b = b + (GREEN[2] - b) * cov2;
    }
  }
  return [r, g, b, 255];
}

function render(size, opts) {
  const rgba = Buffer.alloc(size * size * 4);
  const SS = 3;
  const px = 2 / size; // unit per pixel
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const u = (x + (sx + 0.5) / SS) * px - 1;
          const v = (y + (sy + 0.5) / SS) * px - 1;
          const [cr, cg, cb, ca] = sample(u, v, opts);
          r += cr; g += cg; b += cb; a += ca;
        }
      }
      const n = SS * SS;
      const o = (y * size + x) * 4;
      rgba[o] = Math.round(r / n);
      rgba[o + 1] = Math.round(g / n);
      rgba[o + 2] = Math.round(b / n);
      rgba[o + 3] = Math.round(a / n);
    }
  }
  return encodePng(size, rgba);
}

writeFileSync(join(outDir, "icon-192.png"), render(192, { maskable: false }));
writeFileSync(join(outDir, "icon-512.png"), render(512, { maskable: false }));
writeFileSync(join(outDir, "icon-maskable-512.png"), render(512, { maskable: true }));
writeFileSync(join(outDir, "apple-touch-icon.png"), render(180, { maskable: false }));
console.log("icons written to", outDir);
