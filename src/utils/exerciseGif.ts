import ExerciseFigure, { EXERCISES, type Exercise } from '../components/ExerciseFigure';

export { ExerciseFigure };

type Key = 't' | 'a' | 'e' | 'h' | 'k' | 'x' | 'j' | 'fa' | 'fe' | 'fh' | 'fk';
type Pose = Partial<Record<Key, number>>;
type V = [number, number];

const KEYS: Key[] = ['t', 'a', 'e', 'h', 'k', 'x', 'j', 'fa', 'fe', 'fh', 'fk'];
const L = { t: 60, u: 38, f: 36, th: 50, sh: 50, hd: 11 };
const W = 260;
const H = 250;
const FLOOR = 235;
const BAR = 14;
const SEG = 900;

const C = {
  bg: '#eef1f5',
  floor: '#d5dbe3',
  bench: '#9aa3b2',
  benchTop: '#6b7488',
  skin: '#e3a982',
  skinF: '#b9835f',
  shirt: '#2f5fd0',
  shirtF: '#1f3f94',
  short: '#16161a',
  shortF: '#0a0a0c',
  shoe: '#2b2f3a',
  shoeF: '#161922',
  hair: '#2a1d16',
  weight: '#4b5563',
  weightStroke: '#111111',
};

const R = (d: number) => (d * Math.PI) / 180;
const dn = (a: number): V => [Math.sin(R(a)), Math.cos(R(a))];
const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

const full = (f: Pose): Record<Key, number> => {
  const o: Record<Key, number> = {
    t: 0,
    a: 0,
    e: 0,
    h: 0,
    k: 0,
    x: 0,
    j: 0,
    fa: 0,
    fe: 0,
    fh: 0,
    fk: 0,
    ...f,
  };
  o.fa = f.fa ?? o.a;
  o.fe = f.fe ?? o.e;
  o.fh = f.fh ?? o.h;
  o.fk = f.fk ?? o.k;
  return o;
};

function pts(o: Record<Key, number>) {
  const hip: V = [o.x, 0];
  const u: V = [Math.sin(R(o.t)), -Math.cos(R(o.t))];
  const f: V = [Math.cos(R(o.t)), Math.sin(R(o.t))];
  const sh: V = [hip[0] + u[0] * L.t, hip[1] + u[1] * L.t];
  const hd: V = [sh[0] + u[0] * (L.hd + 7), sh[1] + u[1] * (L.hd + 7)];
  const arm = (A: number, E: number): V[] => {
    const p = dn(A);
    const q = dn(A + E);
    const el: V = [sh[0] + p[0] * L.u, sh[1] + p[1] * L.u];
    return [sh, el, [el[0] + q[0] * L.f, el[1] + q[1] * L.f]];
  };
  const leg = (A: number, K: number): V[] => {
    const p = dn(A);
    const q = dn(A + K);
    const kn: V = [hip[0] + p[0] * L.th, hip[1] + p[1] * L.th];
    return [hip, kn, [kn[0] + q[0] * L.sh, kn[1] + q[1] * L.sh]];
  };
  return {
    hip,
    sh,
    hd,
    u,
    f,
    na: arm(o.a, o.e),
    fa: arm(o.fa, o.fe),
    nl: leg(o.h, o.k),
    fl: leg(o.fh, o.fk),
    nA: o.h + o.k,
    fA: o.fh + o.fk,
  };
}

const allPts = (p: ReturnType<typeof pts>): V[] => [
  p.hip,
  p.sh,
  [p.hd[0], p.hd[1] - L.hd],
  [p.hd[0], p.hd[1] + L.hd],
  ...p.na,
  ...p.fa,
  ...p.nl,
  ...p.fl,
];

function drawLine(
  ctx: CanvasRenderingContext2D,
  a: V,
  b: V,
  color: string,
  width: number
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
  ctx.fill();
}

export function drawExerciseFrameToCanvas(
  ctx: CanvasRenderingContext2D,
  ex: Exercise,
  timeMs: number
) {
  const frames = ex.frames.map(full);
  const xs = allPts(pts(frames[0])).map((q) => q[0]);
  const ox = W / 2 - (Math.min(...xs) + Math.max(...xs)) / 2;

  const n = frames.length;
  const i = Math.floor(timeMs / SEG) % n;
  const u = (timeMs % SEG) / SEG;
  const e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
  const A = frames[i];
  const B = frames[(i + 1) % n];
  const o = {} as Record<Key, number>;
  KEYS.forEach((k) => {
    o[k] = A[k] + (B[k] - A[k]) * e;
  });

  const p = pts(o);
  const oy = ex.hang
    ? BAR - p.na[2][1]
    : FLOOR - Math.max(...allPts(p).map((q) => q[1])) - o.j;
  const s = (q: V): V => [q[0] + ox, q[1] + oy];

  // Clear and draw background + floor
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = C.floor;
  ctx.fillRect(0, FLOOR + 5, W, H - FLOOR - 5);

  const z = ex.z ?? 1;
  ctx.save();
  ctx.translate(W / 2, FLOOR);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -FLOOR);

  const bn = ex.props?.bench;
  if (bn) {
    drawRoundedRect(ctx, bn[0] + ox - bn[2] / 2, FLOOR - bn[1], bn[2], bn[1], 3, C.bench);
    drawRoundedRect(ctx, bn[0] + ox - bn[2] / 2, FLOOR - bn[1], bn[2], 7, 3, C.benchTop);
  }

  if (ex.props?.bar) {
    ctx.strokeStyle = C.bench;
    ctx.lineWidth = 5;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(W / 2 - 70, BAR);
    ctx.lineTo(W / 2 - 70, FLOOR + 5);
    ctx.moveTo(W / 2 + 70, BAR);
    ctx.lineTo(W / 2 + 70, FLOOR + 5);
    ctx.stroke();

    drawLine(ctx, [W / 2 - 70, BAR], [W / 2 + 70, BAR], C.benchTop, 6);
  }

  const drawArm = (P: V[], far: boolean) => {
    const [a, b, c] = P.map(s);
    const sk = far ? C.skinF : C.skin;
    const sl = far ? C.shirtF : C.shirt;
    drawLine(ctx, a, b, sk, 8);
    drawLine(ctx, a, mix(a, b, 0.5), sl, 11);
    drawLine(ctx, b, c, sk, 7);
    ctx.fillStyle = sk;
    ctx.beginPath();
    ctx.arc(c[0], c[1], 4.5, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawLeg = (P: V[], ang: number, far: boolean) => {
    const [a, b, c] = P.map(s);
    const sk = far ? C.skinF : C.skin;
    const sh = far ? C.shortF : C.short;
    const so = far ? C.shoeF : C.shoe;
    const r = R(ang);
    drawLine(ctx, b, c, sk, 8);
    drawLine(ctx, a, b, sk, 10);
    drawLine(ctx, a, mix(a, b, 0.75), sh, 14);
    drawLine(ctx, c, [c[0] + Math.cos(r) * 15, c[1] - Math.sin(r) * 15], so, 8);
  };

  const hip = s(p.hip);
  const sho = s(p.sh);
  const hd = s(p.hd);

  drawArm(p.fa, true);
  drawLeg(p.fl, p.fA, true);
  drawLine(ctx, hip, sho, C.shirt, 24);
  drawLine(ctx, hip, mix(hip, sho, 0.22), C.short, 24);
  drawLeg(p.nl, p.nA, false);

  ctx.fillStyle = C.hair;
  ctx.beginPath();
  ctx.arc(hd[0] - p.f[0] * 2 + p.u[0] * 2, hd[1] - p.f[1] * 2 + p.u[1] * 2, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = C.skin;
  ctx.beginPath();
  ctx.arc(hd[0] + p.f[0] * 3, hd[1] + p.f[1] * 3, 9.5, 0, Math.PI * 2);
  ctx.fill();

  drawArm(p.na, false);

  if (ex.eq) {
    const hand = s(p.na[2]);
    ctx.fillStyle = C.weight;
    ctx.strokeStyle = C.weightStroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hand[0], hand[1], 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

// ---------- Minimal pure-TS GIF89a encoder (NETSCAPE2.0 infinite repeat) ----------

const BASE_PALETTE_HEX = [
  '#eef1f5',
  '#d5dbe3',
  '#9aa3b2',
  '#6b7488',
  '#e3a982',
  '#b9835f',
  '#2f5fd0',
  '#1f3f94',
  '#16161a',
  '#0a0a0c',
  '#2b2f3a',
  '#161922',
  '#2a1d16',
  '#4b5563',
  '#111111',
  '#ffffff',
];

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function buildPaletteAndLut(framesRgba: Uint8ClampedArray[]): {
  palette: Uint8Array; // 256 * 3
  indexedFrames: Uint8Array[];
} {
  const counts = new Int32Array(32768);
  for (const data of framesRgba) {
    for (let p = 0; p < data.length; p += 4) {
      const key = ((data[p] >> 3) << 10) | ((data[p + 1] >> 3) << 5) | (data[p + 2] >> 3);
      counts[key]++;
    }
  }

  const palette = new Uint8Array(256 * 3);
  const usedKeys = new Set<number>();
  let palCount = 0;

  for (const hex of BASE_PALETTE_HEX) {
    const [r, g, b] = hexToRgb(hex);
    palette[palCount * 3] = r;
    palette[palCount * 3 + 1] = g;
    palette[palCount * 3 + 2] = b;
    usedKeys.add(((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3));
    palCount++;
  }

  const topBuckets: Array<{ key: number; count: number }> = [];
  for (let k = 0; k < 32768; k++) {
    if (counts[k] > 0 && !usedKeys.has(k)) {
      topBuckets.push({ key: k, count: counts[k] });
    }
  }
  topBuckets.sort((a, b) => b.count - a.count);

  for (let i = 0; i < topBuckets.length && palCount < 256; i++) {
    const k = topBuckets[i].key;
    const r = ((k >> 10) & 31) * 8 + 4;
    const g = ((k >> 5) & 31) * 8 + 4;
    const b = (k & 31) * 8 + 4;
    palette[palCount * 3] = r;
    palette[palCount * 3 + 1] = g;
    palette[palCount * 3 + 2] = b;
    palCount++;
  }

  const lut = new Uint8Array(32768);
  lut.fill(255);
  const findNearest = (r: number, g: number, b: number): number => {
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const cached = lut[key];
    if (cached !== 255) return cached;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < palCount; i++) {
      const dr = r - palette[i * 3];
      const dg = g - palette[i * 3 + 1];
      const db = b - palette[i * 3 + 2];
      const d = dr * dr + dg * dg + db * db;
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
        if (d === 0) break;
      }
    }
    lut[key] = bestIdx;
    return bestIdx;
  };

  // Pre-seed exact palette entries
  for (let i = 0; i < palCount; i++) {
    const r = palette[i * 3];
    const g = palette[i * 3 + 1];
    const b = palette[i * 3 + 2];
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    if (lut[key] === 255) lut[key] = i;
  }

  const indexedFrames = framesRgba.map((data) => {
    const out = new Uint8Array(W * H);
    for (let px = 0, p = 0; px < out.length; px++, p += 4) {
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      let idx = lut[key];
      if (idx === 255) idx = findNearest(r, g, b);
      out[px] = idx;
    }
    return out;
  });

  return { palette, indexedFrames };
}

function lzwCompressFrame(pixels: Uint8Array): number[] {
  const minCodeSize = 8;
  const clearCode = 1 << minCodeSize; // 256
  const eoiCode = clearCode + 1; // 257

  const out: number[] = [];
  let bitBuf = 0;
  let bitCount = 0;
  const writeBits = (code: number, size: number) => {
    bitBuf |= code << bitCount;
    bitCount += size;
    while (bitCount >= 8) {
      out.push(bitBuf & 0xff);
      bitBuf >>= 8;
      bitCount -= 8;
    }
  };

  let codeSize = minCodeSize + 1; // 9
  let nextCode = eoiCode + 1; // 258
  let dict = new Map<number, number>();

  writeBits(clearCode, codeSize);

  let prefix = pixels[0];
  for (let i = 1; i < pixels.length; i++) {
    const k = pixels[i];
    const key = (prefix << 8) | k;
    const found = dict.get(key);
    if (found !== undefined) {
      prefix = found;
    } else {
      writeBits(prefix, codeSize);
      if (nextCode < 4096) {
        dict.set(key, nextCode);
        if (nextCode === 1 << codeSize && codeSize < 12) {
          codeSize++;
        }
        nextCode++;
      } else {
        writeBits(clearCode, codeSize);
        dict = new Map<number, number>();
        codeSize = minCodeSize + 1;
        nextCode = eoiCode + 1;
      }
      prefix = k;
    }
  }

  writeBits(prefix, codeSize);
  writeBits(eoiCode, codeSize);
  if (bitCount > 0) {
    out.push(bitBuf & 0xff);
  }

  return out;
}

export function encodeGifFromFrames(
  framesRgba: Uint8ClampedArray[],
  delayCs: number
): Uint8Array {
  const { palette, indexedFrames } = buildPaletteAndLut(framesRgba);
  const bytes: number[] = [];

  const pushStr = (s: string) => {
    for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));
  };
  const pushU16 = (v: number) => {
    bytes.push(v & 0xff, (v >> 8) & 0xff);
  };

  // GIF89a Header
  pushStr('GIF89a');
  pushU16(W);
  pushU16(H);
  bytes.push(0xf7, 0x00, 0x00); // Global Color Table = 256 colors

  // Global Color Table
  for (let i = 0; i < palette.length; i++) bytes.push(palette[i]);

  // NETSCAPE2.0 Application Extension (loop forever: 0 repeats = infinite)
  bytes.push(0x21, 0xff, 0x0b);
  pushStr('NETSCAPE2.0');
  bytes.push(0x03, 0x01, 0x00, 0x00, 0x00);

  for (const indexed of indexedFrames) {
    // Graphic Control Extension
    bytes.push(0x21, 0xf9, 0x04, 0x04);
    pushU16(delayCs);
    bytes.push(0x00, 0x00);

    // Image Descriptor
    bytes.push(0x2c);
    pushU16(0);
    pushU16(0);
    pushU16(W);
    pushU16(H);
    bytes.push(0x00);

    // LZW Image Data
    bytes.push(8); // min code size
    const compressed = lzwCompressFrame(indexed);
    for (let pos = 0; pos < compressed.length; pos += 255) {
      const len = Math.min(255, compressed.length - pos);
      bytes.push(len);
      for (let j = 0; j < len; j++) {
        bytes.push(compressed[pos + j]);
      }
    }
    bytes.push(0x00); // block terminator
  }

  bytes.push(0x3b); // GIF trailer
  return new Uint8Array(bytes);
}

const gifUrlCache = new Map<string, string>();
const gifInflightCache = new Map<string, Promise<string>>();
let encodeQueue: Promise<void> = Promise.resolve();

export function getCachedExerciseGifUrl(id: string): string | undefined {
  return gifUrlCache.get(id);
}

export async function generateExerciseGifUrl(id: string): Promise<string> {
  const ex = EXERCISES.find((e) => e.id === id) ?? EXERCISES[0];
  const cached = gifUrlCache.get(ex.id);
  if (cached) return cached;

  const inflight = gifInflightCache.get(ex.id);
  if (inflight) return inflight;

  const task = new Promise<string>((resolve, reject) => {
    encodeQueue = encodeQueue.then(
      () =>
        new Promise<void>((doneQueue) => {
          const run = () => {
            try {
              const again = gifUrlCache.get(ex.id);
              if (again) {
                resolve(again);
                return;
              }
              const canvas = document.createElement('canvas');
              canvas.width = W;
              canvas.height = H;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              if (!ctx) {
                reject(new Error('Canvas 2D context unavailable'));
                return;
              }

              const n = Math.max(1, ex.frames.length);
              const frameCount = Math.min(40, n * 12);
              const totalCycleMs = n * SEG;
              const delayCs = Math.max(5, Math.round((n * (SEG / 10)) / frameCount));

              const framesRgba: Uint8ClampedArray[] = [];
              for (let f = 0; f < frameCount; f++) {
                const tMs = (f / frameCount) * totalCycleMs;
                drawExerciseFrameToCanvas(ctx, ex, tMs);
                framesRgba.push(ctx.getImageData(0, 0, W, H).data);
              }

              const gifBytes = encodeGifFromFrames(framesRgba, delayCs);
              const blob = new Blob([gifBytes.buffer as ArrayBuffer], { type: 'image/gif' });
              const url = URL.createObjectURL(blob);
              gifUrlCache.set(ex.id, url);
              resolve(url);
            } catch (err) {
              reject(err);
            } finally {
              gifInflightCache.delete(ex.id);
              doneQueue();
            }
          };

          setTimeout(run, 0);
        })
    );
  });

  gifInflightCache.set(ex.id, task);
  return task;
}

export async function downloadExerciseGif(id: string, filenamePrefix?: string): Promise<void> {
  const url = await generateExerciseGifUrl(id);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filenamePrefix || id}.gif`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
