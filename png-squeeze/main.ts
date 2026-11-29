// png-squeeze: lossless PNG re-encoder.
// Reads 1280x720 RGBA screenshots from /input/<id>/image.png and writes each
// again as a PNG in as few bytes as possible, losslessly. Pipeline:
// decode the stored PNG, reduce the colour type (palette / grey / RGB /
// grey+alpha / RGBA, with tRNS where it is exact), try several PNG filter
// strategies per image (ranked by a fast zlib pass, the best two re-ranked
// by the real encoder), then compress with a custom DEFLATE: hash-chain
// LZ77 with lazy matching (deep chain) and dynamic Huffman, in 256 KiB
// blocks. Deterministic: no clock, no randomness, bounded work.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync, inflateSync } from 'node:zlib';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const WIDTH = 1280;
const HEIGHT = 720;

// ---- CRC32 (PNG chunk checksums) ----
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Uint8Array, start: number, end: number): number {
  let c = 0xffffffff;
  for (let i = start; i < end; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out, 4, 8 + data.length));
  return out;
}

function ihdr(width: number, height: number, bitDepth: number, colourType: number): Uint8Array {
  const d = new Uint8Array(13);
  const v = new DataView(d.buffer);
  v.setUint32(0, width);
  v.setUint32(4, height);
  d[8] = bitDepth;
  d[9] = colourType;
  d[10] = 0; // compression
  d[11] = 0; // filter
  d[12] = 0; // interlace
  return chunk('IHDR', d);
}

// ---- PNG decoding (stored RGBA input) ----
interface Decoded {
  width: number;
  height: number;
  rgba: Uint8Array; // width*height*4, row-major
}

function decodePng(buf: Uint8Array): Decoded {
  if (buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47) {
    throw new Error('not a PNG');
  }
  let pos = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colourType = 0;
  const idat: Uint8Array[] = [];
  while (pos + 8 <= buf.length) {
    const len = (buf[pos] << 24) | (buf[pos + 1] << 16) | (buf[pos + 2] << 8) | buf[pos + 3];
    const type = String.fromCharCode(buf[pos + 4], buf[pos + 5], buf[pos + 6], buf[pos + 7]);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = (data[0] << 24) | (data[1] << 16) | (data[2] << 8) | data[3];
      height = (data[4] << 24) | (data[5] << 16) | (data[6] << 8) | data[7];
      bitDepth = data[8];
      colourType = data[9];
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    pos += 12 + len;
  }
  if (colourType !== 6 || bitDepth !== 8) {
    throw new Error(`expected RGBA 8-bit input, got colour ${colourType} depth ${bitDepth}`);
  }
  const total = idat.reduce((s, b) => s + b.length, 0);
  const comp = new Uint8Array(total);
  let off = 0;
  for (const b of idat) {
    comp.set(b, off);
    off += b.length;
  }
  const raw = inflateSync(comp);
  const stride = width * 4;
  const rgba = new Uint8Array(width * height * 4);
  // Input rows are unfiltered (filter byte 0), but unfilter properly anyway.
  let src = 0;
  for (let y = 0; y < height; y++) {
    const f = raw[src++];
    const row = rgba.subarray(y * stride, (y + 1) * stride);
    const prev = y > 0 ? rgba.subarray((y - 1) * stride, y * stride) : null;
    for (let x = 0; x < stride; x++) {
      const a = x >= 4 ? row[x - 4] : 0;
      const b = prev ? prev[x] : 0;
      const c = prev && x >= 4 ? prev[x - 4] : 0;
      const v = raw[src++];
      if (f === 0) row[x] = v;
      else if (f === 1) row[x] = (v + a) & 0xff;
      else if (f === 2) row[x] = (v + b) & 0xff;
      else if (f === 3) row[x] = (v + ((a + b) >> 1)) & 0xff;
      else {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        const pr = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
        row[x] = (v + pr) & 0xff;
      }
    }
  }
  return { width, height, rgba };
}

// ---- Colour analysis and reduction ----
interface Analysis {
  unique: Map<number, number>; // 32-bit RGBA key -> count (capped at 257 entries)
  isGrey: boolean;
  alphaAll255: boolean;
  alphaBinary: boolean; // alpha only 0 or 255
  transparentRgb: number | null; // RGB of transparent pixels if all identical
}

function analyse(rgba: Uint8Array): Analysis {
  const unique = new Map<number, number>();
  let isGrey = true;
  let alphaAll255 = true;
  let alphaBinary = true;
  let transparentRgb: number | null = null;
  let transparentMixed = false;
  for (let i = 0; i < rgba.length; i += 4) {
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    const a = rgba[i + 3];
    if (r !== g || g !== b) isGrey = false;
    if (a !== 255) alphaAll255 = false;
    if (a !== 0 && a !== 255) alphaBinary = false;
    if (a === 0) {
      const rgb = (r << 16) | (g << 8) | b;
      if (transparentRgb === null) transparentRgb = rgb;
      else if (transparentRgb !== rgb) transparentMixed = true;
    }
    if (unique.size <= 256) {
      const key = (r << 24) | (g << 16) | (b << 8) | a;
      unique.set(key, (unique.get(key) ?? 0) + 1);
    }
  }
  if (transparentMixed) transparentRgb = null;
  return { unique, isGrey, alphaAll255, alphaBinary, transparentRgb };
}

interface Reduced {
  colourType: number;
  bpp: number;
  rowBytes: number;
  rows: Uint8Array; // height * rowBytes, raw pixel bytes, no filter bytes
  palette?: Uint8Array; // RGB triples, type 3
  trns?: Uint8Array; // tRNS payload
}

// Order palette entries by greedy nearest neighbour in RGB space from the
// most frequent colour, so adjacent pixels (similar colours) get near
// indices and the Sub filter stays small.
function orderPalette(entries: [number, number][]): [number, number][] {
  const rest = entries.slice().sort((x, y) => y[1] - x[1] || x[0] - y[0]);
  const out: [number, number][] = [];
  let cur = rest.shift()!;
  out.push(cur);
  const dist = (a: number, b: number): number => {
    const dr = ((a >>> 24) & 0xff) - ((b >>> 24) & 0xff);
    const dg = ((a >>> 16) & 0xff) - ((b >>> 16) & 0xff);
    const db = ((a >>> 8) & 0xff) - ((b >>> 8) & 0xff);
    return dr * dr + dg * dg + db * db;
  };
  while (rest.length > 0) {
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < rest.length; i++) {
      const d = dist(cur[0], rest[i][0]);
      if (d < bestD || (d === bestD && rest[i][0] < rest[best][0])) {
        bestD = d;
        best = i;
      }
    }
    cur = rest.splice(best, 1)[0];
    out.push(cur);
  }
  return out;
}

function reduce(rgba: Uint8Array, width: number, height: number, an: Analysis): Reduced {
  const n = width * height;
  if (an.unique.size <= 256) {
    // Palette (colour type 3). Index per pixel, 1 byte.
    const entries = orderPalette([...an.unique.entries()]);
    const indexOf = new Map<number, number>();
    const palette = new Uint8Array(entries.length * 3);
    const alphas = new Uint8Array(entries.length);
    let hasAlpha = false;
    entries.forEach(([key,], idx) => {
      indexOf.set(key, idx);
      palette[idx * 3] = (key >>> 24) & 0xff;
      palette[idx * 3 + 1] = (key >>> 16) & 0xff;
      palette[idx * 3 + 2] = (key >>> 8) & 0xff;
      alphas[idx] = key & 0xff;
      if ((key & 0xff) !== 255) hasAlpha = true;
    });
    const rows = new Uint8Array(n);
    for (let p = 0, i = 0; p < n; p++, i += 4) {
      const key = (rgba[i] << 24) | (rgba[i + 1] << 16) | (rgba[i + 2] << 8) | rgba[i + 3];
      rows[p] = indexOf.get(key)!;
    }
    let trns: Uint8Array | undefined;
    if (hasAlpha) {
      let last = entries.length - 1;
      while (last > 0 && alphas[last] === 255) last--;
      trns = alphas.subarray(0, last + 1);
    }
    return { colourType: 3, bpp: 1, rowBytes: width, rows, palette, trns };
  }
  if (an.isGrey) {
    if (an.alphaAll255) {
      const rows = new Uint8Array(n);
      for (let p = 0, i = 0; p < n; p++, i += 4) rows[p] = rgba[i];
      return { colourType: 0, bpp: 1, rowBytes: width, rows };
    }
    const rows = new Uint8Array(n * 2);
    for (let p = 0, i = 0; p < n; p++, i += 4) {
      rows[p * 2] = rgba[i];
      rows[p * 2 + 1] = rgba[i + 3];
    }
    return { colourType: 4, bpp: 2, rowBytes: width * 2, rows };
  }
  if (an.alphaAll255) {
    const rows = new Uint8Array(n * 3);
    for (let p = 0, i = 0; p < n; p++, i += 4) {
      rows[p * 3] = rgba[i];
      rows[p * 3 + 1] = rgba[i + 1];
      rows[p * 3 + 2] = rgba[i + 2];
    }
    return { colourType: 2, bpp: 3, rowBytes: width * 3, rows };
  }
  if (an.alphaBinary && an.transparentRgb !== null) {
    // RGB + tRNS: every transparent pixel shares one colour, so the tRNS
    // colour reproduces it exactly.
    const rows = new Uint8Array(n * 3);
    for (let p = 0, i = 0; p < n; p++, i += 4) {
      rows[p * 3] = rgba[i];
      rows[p * 3 + 1] = rgba[i + 1];
      rows[p * 3 + 2] = rgba[i + 2];
    }
    const trns = new Uint8Array(6);
    trns[0] = 0;
    trns[1] = (an.transparentRgb >>> 16) & 0xff;
    trns[2] = 0;
    trns[3] = (an.transparentRgb >>> 8) & 0xff;
    trns[4] = 0;
    trns[5] = an.transparentRgb & 0xff;
    return { colourType: 2, bpp: 3, rowBytes: width * 3, rows, trns };
  }
  // Full RGBA.
  return { colourType: 6, bpp: 4, rowBytes: width * 4, rows: rgba.slice() };
}

// ---- Per-row filter choice ----
function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function filterRow(row: Uint8Array, prev: Uint8Array | null, bpp: number, f: number, out: Uint8Array): void {
  const n = row.length;
  if (f === 0) {
    out.set(row);
    return;
  }
  for (let x = 0; x < n; x++) {
    const left = x >= bpp ? row[x - bpp] : 0;
    const up = prev ? prev[x] : 0;
    const upLeft = prev && x >= bpp ? prev[x - bpp] : 0;
    let pred = 0;
    if (f === 1) pred = left;
    else if (f === 2) pred = up;
    else if (f === 3) pred = (left + up) >> 1;
    else pred = paeth(left, up, upLeft);
    out[x] = (row[x] - pred) & 0xff;
  }
}

function sumAbs(buf: Uint8Array): number {
  let s = 0;
  for (let i = 0; i < buf.length; i++) {
    const v = buf[i];
    s += v >= 128 ? 256 - v : v;
  }
  return s;
}

// Strategies: 'sad' picks per row by minimum sum of absolute differences;
// 'sadsq' picks per row by minimum sum of squared signed bytes; 'all0'..'all4'
// use one filter for every row. The caller tries several and keeps the
// smallest compressed result.
function filterWithStrategy(red: Reduced, height: number, strategy: string): Uint8Array {
  const rowBytes = red.rowBytes;
  const out = new Uint8Array(height * (1 + rowBytes));
  const scratch: Uint8Array[] = [];
  for (let f = 0; f < 5; f++) scratch.push(new Uint8Array(rowBytes));
  let opos = 0;
  for (let y = 0; y < height; y++) {
    const row = red.rows.subarray(y * rowBytes, (y + 1) * rowBytes);
    const prev = y > 0 ? red.rows.subarray((y - 1) * rowBytes, y * rowBytes) : null;
    let bestF = 0;
    if (strategy.startsWith('all')) {
      bestF = strategy.charCodeAt(3) - 48;
      filterRow(row, prev, red.bpp, bestF, scratch[bestF]);
    } else {
      let bestCost = Infinity;
      for (let f = 0; f < 5; f++) {
        filterRow(row, prev, red.bpp, f, scratch[f]);
        let cost = 0;
        if (strategy === 'sadsq') {
          const buf = scratch[f];
          for (let i = 0; i < buf.length; i++) {
            const v = buf[i] >= 128 ? buf[i] - 256 : buf[i];
            cost += v * v;
          }
        } else {
          cost = sumAbs(scratch[f]);
        }
        if (cost < bestCost) {
          bestCost = cost;
          bestF = f;
        }
      }
    }
    out[opos++] = bestF;
    out.set(scratch[bestF], opos);
    opos += rowBytes;
  }
  return out;
}

// ---- Custom DEFLATE (v2): hash-chain LZ77 + lazy matching + dynamic Huffman ----
// Length codes 257..285: base length and extra bits.
const LEN_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LEN_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
// Distance codes 0..29: base distance and extra bits.
const DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DIST_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];

function lengthCode(len: number): number {
  // Largest code whose base <= len (lengths are increasing; 258 maps to 285).
  let lo = 0;
  let hi = 28;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (LEN_BASE[mid] <= len) lo = mid;
    else hi = mid - 1;
  }
  return 257 + lo;
}

function distCode(d: number): number {
  let lo = 0;
  let hi = 29;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (DIST_BASE[mid] <= d) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

function adler32(data: Uint8Array): number {
  let a = 1;
  let b = 0;
  for (let i = 0; i < data.length; i++) {
    a = (a + data[i]) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

// Bit writer: DEFLATE packs bits LSB-first into bytes.
class BitWriter {
  buf: number[] = [];
  acc = 0;
  nbits = 0;
  writeBits(value: number, count: number): void {
    this.acc |= (value & ((1 << count) - 1)) << this.nbits;
    this.nbits += count;
    while (this.nbits >= 8) {
      this.buf.push(this.acc & 0xff);
      this.acc >>>= 8;
      this.nbits -= 8;
    }
  }
  // Write a Huffman code: codes are stored MSB-first, so reverse the bits.
  writeCode(code: number, len: number): void {
    let rev = 0;
    for (let i = 0; i < len; i++) rev = (rev << 1) | ((code >> i) & 1);
    this.writeBits(rev, len);
  }
  flush(): Uint8Array {
    if (this.nbits > 0) {
      this.buf.push(this.acc & 0xff);
      this.acc = 0;
      this.nbits = 0;
    }
    return new Uint8Array(this.buf);
  }
}

// Build length-limited Huffman code lengths from symbol frequencies.
// Returns an array of lengths (0 = unused). Uses a Huffman tree, then the
// zlib overflow fix on the length counts, then reassigns the shortest
// lengths to the most frequent symbols.
function buildLengths(freq: number[], maxBits: number): number[] {
  const n = freq.length;
  const lengths = new Array<number>(n).fill(0);
  // Symbols with non-zero frequency.
  const syms: number[] = [];
  for (let i = 0; i < n; i++) if (freq[i] > 0) syms.push(i);
  if (syms.length === 0) return lengths;
  if (syms.length === 1) {
    lengths[syms[0]] = 1;
    return lengths;
  }
  // Build a Huffman tree over the symbols. Nodes 0..m-1 are leaves (the
  // symbols, in syms order); internal nodes follow. parent[i] and freq2[i]
  // track the tree; leavesOf is not stored: depths are found by walking up.
  const m = syms.length;
  const nodeFreq: number[] = [];
  const parent: number[] = [];
  const left: number[] = [];
  const right: number[] = [];
  for (let i = 0; i < m; i++) {
    nodeFreq.push(freq[syms[i]]);
    parent.push(-1);
    left.push(-1);
    right.push(-1);
  }
  // Active node indices, kept as a list; repeatedly combine the two smallest.
  const active: number[] = [];
  for (let i = 0; i < m; i++) active.push(i);
  let next = m;
  while (active.length > 1) {
    // Find the two smallest by frequency (ties: smaller index first, for
    // determinism).
    let i1 = 0;
    let i2 = 1;
    if (nodeFreq[active[i1]] > nodeFreq[active[i2]]) {
      const t = i1;
      i1 = i2;
      i2 = t;
    }
    for (let i = 2; i < active.length; i++) {
      const f = nodeFreq[active[i]];
      if (f < nodeFreq[active[i1]]) {
        i2 = i1;
        i1 = i;
      } else if (f < nodeFreq[active[i2]]) {
        i2 = i;
      }
    }
    const a = active[i1];
    const b = active[i2];
    nodeFreq.push(nodeFreq[a] + nodeFreq[b]);
    parent.push(-1);
    left.push(a);
    right.push(b);
    parent[a] = next;
    parent[b] = next;
    // Remove a and b from active (remove the larger index first).
    const hi = Math.max(i1, i2);
    const lo = Math.min(i1, i2);
    active.splice(hi, 1);
    active.splice(lo, 1);
    active.push(next);
    next++;
  }
  const root = active[0];
  // Depths by walking up from each leaf.
  const depth: number[] = new Array<number>(m).fill(0);
  for (let i = 0; i < m; i++) {
    let d = 0;
    let cur = i;
    while (parent[cur] !== -1) {
      d++;
      cur = parent[cur];
    }
    depth[i] = d;
  }
  void root;
  // Count codes per length.
  const maxLen = Math.max(...depth);
  const blCount: number[] = new Array<number>(maxLen + 2).fill(0);
  for (const d of depth) blCount[d]++;
  if (maxLen <= maxBits) {
    for (let i = 0; i < m; i++) lengths[syms[i]] = depth[i];
    return lengths;
  }
  // Overflow fix (zlib's gen_bitlen): redistribute the counts so no code
  // exceeds maxBits, keeping the Kraft sum at 1.
  let overflow = 0;
  for (let l = maxBits + 1; l <= maxLen; l++) overflow += blCount[l];
  // blCount beyond maxBits is folded in: move codes down.
  for (let l = maxLen; l > maxBits; l--) {
    // Move all codes at length l to shorter lengths via the standard step.
    while (blCount[l] > 0) {
      // Find the largest length < maxBits with a code to move down.
      let bits = maxBits - 1;
      while (bits > 0 && blCount[bits] === 0) bits--;
      if (bits === 0) break;
      blCount[bits]--;
      blCount[bits + 1] += 2;
      blCount[l]--;
      overflow -= 2;
      if (overflow <= 0) break;
    }
    if (overflow <= 0) break;
  }
  // Any codes still above maxBits are clamped to maxBits.
  let over = 0;
  for (let l = maxBits + 1; l <= maxLen; l++) {
    over += blCount[l];
    blCount[l] = 0;
  }
  blCount[maxBits] += over;
  // Reassign lengths: sort symbols by frequency (descending), give the
  // shortest lengths to the most frequent.
  const order = syms.slice().sort((a, b) => freq[b] - freq[a] || a - b);
  let idx = 0;
  for (let l = 1; l <= maxBits; l++) {
    for (let c = 0; c < blCount[l] && idx < order.length; c++) {
      lengths[order[idx++]] = l;
    }
  }
  return lengths;
}

// Canonical Huffman codes from lengths. Returns codes[i] for each symbol.
function buildCodes(lengths: number[]): number[] {
  const maxLen = Math.max(...lengths, 0);
  const blCount: number[] = new Array<number>(maxLen + 1).fill(0);
  for (const l of lengths) if (l > 0) blCount[l]++;
  const nextCode: number[] = new Array<number>(maxLen + 1).fill(0);
  let code = 0;
  for (let l = 1; l <= maxLen; l++) {
    code = (code + blCount[l - 1]) << 1;
    nextCode[l] = code;
  }
  const codes: number[] = new Array<number>(lengths.length).fill(0);
  for (let i = 0; i < lengths.length; i++) {
    const l = lengths[i];
    if (l > 0) codes[i] = nextCode[l]++;
  }
  return codes;
}

// LZ77 tokenization: hash chains plus lazy matching.
// Tokens: lit[i] is a literal byte (0..255) or a length code (257..285);
// dist[i] is 0 for a literal, else the distance code (0..29). The extra
// bits for a match are derived from the raw length/distance kept in
// matchLen[i] / matchDist[i] (0 for a literal).
const HASH_BITS = 15;
const HASH_SIZE = 1 << HASH_BITS;
const HASH_MASK = HASH_SIZE - 1;
const MAX_CHAIN = 16384;
const GOOD_LEN = 258;
const MAX_MATCH = 258;
const MIN_MATCH = 3;

interface Tokens {
  lit: number[];
  dist: number[];
  matchLen: number[];
  matchDist: number[];
}

class Lz77 {
  data: Uint8Array;
  head: Int32Array;
  prev: Int32Array;
  constructor(data: Uint8Array) {
    this.data = data;
    this.head = new Int32Array(HASH_SIZE).fill(-1);
    this.prev = new Int32Array(data.length).fill(-1);
  }
  hashAt(pos: number): number {
    const d = this.data;
    return (((d[pos] << 10) ^ (d[pos + 1] << 5) ^ d[pos + 2]) & HASH_MASK) >>> 0;
  }
  insert(pos: number): void {
    const h = this.hashAt(pos);
    this.prev[pos] = this.head[h];
    this.head[h] = pos;
  }
  // Longest match at pos, within [pos, end). Returns [length, distance].
  findMatch(pos: number, end: number): [number, number] {
    const d = this.data;
    const maxLen = Math.min(MAX_MATCH, end - pos);
    if (maxLen < MIN_MATCH) return [0, 0];
    const h = this.hashAt(pos);
    let bestLen = 0;
    let bestDist = 0;
    let cand = this.head[h];
    let chain = 0;
    while (cand >= 0 && chain < MAX_CHAIN) {
      const dist = pos - cand;
      if (dist > 32768) break;
      // Quick check: the byte after the current best length must match, or
      // the candidate cannot beat it.
      let len = 0;
      if (bestLen === 0 || d[cand + bestLen] === d[pos + bestLen]) {
        while (len < maxLen && d[cand + len] === d[pos + len]) len++;
      }
      if (len > bestLen) {
        bestLen = len;
        bestDist = dist;
        if (len >= maxLen || len >= GOOD_LEN) break;
      }
      cand = this.prev[cand];
      chain++;
    }
    return [bestLen, bestDist];
  }
}

// Tokenize data[start..end). The shared Lz77 keeps the hash table across
// blocks so matches can reach into the previous block (window 32 KiB).
// Lazy matching: at each position compare the best match here with the best
// match at pos+1 and take the longer one. Positions are inserted into the
// chain exactly once, after the match at that position is found, so a
// search never sees the position itself.
function tokenize(lz: Lz77, start: number, end: number): Tokens {
  const d = lz.data;
  const lit: number[] = [];
  const dist: number[] = [];
  const matchLen: number[] = [];
  const matchDist: number[] = [];
  let pos = start;
  // Match for the current pos, carried over from the previous lookahead.
  let cachedLen = -1;
  let cachedDist = 0;
  while (pos < end) {
    let len1: number;
    let dist1: number;
    if (cachedLen >= 0) {
      len1 = cachedLen;
      dist1 = cachedDist;
      cachedLen = -1;
    } else {
      [len1, dist1] = lz.findMatch(pos, end);
    }
    // Insert pos so the lookahead at pos+1 can reference it.
    if (pos + MIN_MATCH <= end) lz.insert(pos);
    // Lookahead: best match at pos+1 (chain holds positions <= pos).
    let len2 = 0;
    let dist2 = 0;
    if (pos + 1 + MIN_MATCH <= end) {
      [len2, dist2] = lz.findMatch(pos + 1, end);
    }
    if (len2 > len1) {
      // A longer match starts at pos+1: emit a literal and step forward.
      lit.push(d[pos]);
      dist.push(0);
      matchLen.push(0);
      matchDist.push(0);
      pos++;
      cachedLen = len2;
      cachedDist = dist2;
    } else if (len1 >= MIN_MATCH) {
      const code = lengthCode(len1);
      lit.push(code);
      dist.push(distCode(dist1));
      matchLen.push(len1);
      matchDist.push(dist1);
      // Insert every position the match covers (except the last two, which
      // cannot start a 3-byte match).
      for (let k = 1; k < len1; k++) {
        if (pos + k + MIN_MATCH <= end) lz.insert(pos + k);
      }
      pos += len1;
      cachedLen = -1;
    } else {
      lit.push(d[pos]);
      dist.push(0);
      matchLen.push(0);
      matchDist.push(0);
      pos++;
      cachedLen = len2;
      cachedDist = dist2;
    }
  }
  return { lit, dist, matchLen, matchDist };
}

// Emit one dynamic-Huffman DEFLATE block for the token stream.
const CL_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

interface ClSym {
  code: number;
  extra: number;
  extraBits: number;
}

// Huffman code lengths for one block's token stream.
function blockLengths(toks: Tokens): { litLen: number[]; distLen: number[] } {
  const litFreq = new Array<number>(288).fill(0);
  const distFreq = new Array<number>(32).fill(0);
  for (let i = 0; i < toks.lit.length; i++) {
    litFreq[toks.lit[i]]++;
    if (toks.matchLen[i] > 0) distFreq[toks.dist[i]]++;
  }
  litFreq[256]++; // end of block
  return { litLen: buildLengths(litFreq, 15), distLen: buildLengths(distFreq, 15) };
}

function emitBlock(bw: BitWriter, toks: Tokens, isFinal: boolean, pre?: { litLen: number[]; distLen: number[] }): void {
  const { litLen, distLen } = pre ?? blockLengths(toks);
  let hlit = 288;
  while (hlit > 257 && litLen[hlit - 1] === 0) hlit--;
  let hdist = 32;
  while (hdist > 1 && distLen[hdist - 1] === 0) hdist--;
  // RLE-encode the combined code lengths.
  const allLens = litLen.slice(0, hlit).concat(distLen.slice(0, hdist));
  const clFreq = new Array<number>(19).fill(0);
  const clSyms: ClSym[] = [];
  let i = 0;
  while (i < allLens.length) {
    const v = allLens[i];
    let run = 1;
    while (i + run < allLens.length && allLens[i + run] === v) run++;
    if (v === 0) {
      let r = run;
      while (r >= 11) {
        const take = Math.min(r, 138);
        clSyms.push({ code: 18, extra: take - 11, extraBits: 7 });
        clFreq[18]++;
        r -= take;
      }
      if (r >= 3) {
        clSyms.push({ code: 17, extra: r - 3, extraBits: 3 });
        clFreq[17]++;
        r = 0;
      }
      for (let k = 0; k < r; k++) {
        clSyms.push({ code: 0, extra: 0, extraBits: 0 });
        clFreq[0]++;
      }
    } else {
      clSyms.push({ code: v, extra: 0, extraBits: 0 });
      clFreq[v]++;
      let r = run - 1;
      while (r >= 3) {
        const take = Math.min(r, 6);
        clSyms.push({ code: 16, extra: take - 3, extraBits: 2 });
        clFreq[16]++;
        r -= take;
      }
      for (let k = 0; k < r; k++) {
        clSyms.push({ code: v, extra: 0, extraBits: 0 });
        clFreq[v]++;
      }
    }
    i += run;
  }
  const clLen = buildLengths(clFreq, 7);
  const clCode = buildCodes(clLen);
  let hclen = 19;
  while (hclen > 4 && clLen[CL_ORDER[hclen - 1]] === 0) hclen--;
  // Block header.
  bw.writeBits(isFinal ? 1 : 0, 1);
  bw.writeBits(2, 2); // dynamic Huffman
  bw.writeBits(hlit - 257, 5);
  bw.writeBits(hdist - 1, 5);
  bw.writeBits(hclen - 4, 4);
  for (let k = 0; k < hclen; k++) bw.writeBits(clLen[CL_ORDER[k]], 3);
  for (const s of clSyms) {
    bw.writeCode(clCode[s.code], clLen[s.code]);
    if (s.extraBits > 0) bw.writeBits(s.extra, s.extraBits);
  }
  // The data.
  const litCode = buildCodes(litLen);
  const distCodeArr = buildCodes(distLen);
  for (let t = 0; t < toks.lit.length; t++) {
    const l = toks.lit[t];
    bw.writeCode(litCode[l], litLen[l]);
    if (toks.matchLen[t] > 0) {
      const len = toks.matchLen[t];
      const eb = LEN_EXTRA[l - 257];
      if (eb > 0) bw.writeBits(len - LEN_BASE[l - 257], eb);
      const dc = toks.dist[t];
      bw.writeCode(distCodeArr[dc], distLen[dc]);
      const deb = DIST_EXTRA[dc];
      if (deb > 0) bw.writeBits(toks.matchDist[t] - DIST_BASE[dc], deb);
    }
  }
  bw.writeCode(litCode[256], litLen[256]);
}

// DEFLATE the whole stream in 256 KiB blocks, each its own dynamic-Huffman
// block, then wrap it as a zlib stream.
const BLOCK_SIZE = 262144;

function deflateCustom(data: Uint8Array): Uint8Array {
  const bw = new BitWriter();
  const lz = new Lz77(data);
  let start = 0;
  while (start < data.length) {
    const end = Math.min(start + BLOCK_SIZE, data.length);
    const toks = tokenize(lz, start, end);
    emitBlock(bw, toks, end >= data.length);
    start = end;
  }
  const deflated = bw.flush();
  const out = new Uint8Array(2 + deflated.length + 4);
  out[0] = 0x78;
  out[1] = 0xda;
  out.set(deflated, 2);
  const ad = adler32(data);
  out[2 + deflated.length] = (ad >>> 24) & 0xff;
  out[3 + deflated.length] = (ad >>> 16) & 0xff;
  out[4 + deflated.length] = (ad >>> 8) & 0xff;
  out[5 + deflated.length] = ad & 0xff;
  return out;
}

// ---- PNG assembly ----
function encodePng(red: Reduced, comp: Uint8Array, width: number, height: number): Uint8Array {
  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const parts: Uint8Array[] = [sig, ihdr(width, height, 8, red.colourType)];
  if (red.palette) parts.push(chunk('PLTE', red.palette));
  if (red.trns) parts.push(chunk('tRNS', red.trns));
  parts.push(chunk('IDAT', comp));
  parts.push(chunk('IEND', new Uint8Array(0)));
  const total = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

// ---- main ----
const STRATEGIES = ['sad', 'sadsq', 'all0', 'all1', 'all2', 'all3', 'all4'];

function compress(filtered: Uint8Array): Uint8Array {
  return deflateCustom(filtered);
}

function main(): void {
  for (const id of readdirSync(I).sort()) {
    const img = decodePng(new Uint8Array(readFileSync(join(I, id, 'image.png'))));
    const an = analyse(img.rgba);
    const red = reduce(img.rgba, img.width, img.height, an);
    // Rank the filter strategies by a fast zlib level 1 pass, then re-rank
    // the best few with the real encoder and keep the smallest.
    const ranked: { s: string; filtered: Uint8Array; size: number }[] = [];
    for (const s of STRATEGIES) {
      const filtered = filterWithStrategy(red, img.height, s);
      const trial = deflateSync(filtered, { level: 1 });
      ranked.push({ s, filtered, size: trial.length });
    }
    ranked.sort((a, b) => a.size - b.size);
    // Re-rank with the real encoder: the zlib-1 winner, plus 'all0' (the
    // custom encoder often prefers it even when zlib-1 ranks it low).
    const shortlist = [ranked[0]];
    const all0 = ranked.find((r) => r.s === 'all0');
    if (all0 && all0 !== ranked[0]) shortlist.push(all0);
    let bestFiltered = shortlist[0].filtered;
    let bestComp = compress(bestFiltered);
    let bestStrategy = shortlist[0].s;
    for (let k = 1; k < shortlist.length; k++) {
      const comp = compress(shortlist[k].filtered);
      if (comp.length < bestComp.length) {
        bestComp = comp;
        bestFiltered = shortlist[k].filtered;
        bestStrategy = shortlist[k].s;
      }
    }
    const png = encodePng(red, bestComp, img.width, img.height);
    mkdirSync(join(O, id), { recursive: true });
    writeFileSync(join(O, id, 'image.png'), png);
    console.log(`${id}: type ${red.colourType} ${png.length} bytes [${bestStrategy}]`);
  }
}

main();
