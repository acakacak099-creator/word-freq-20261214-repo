import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

// Fastest top-10 word frequency (Node 22, stdlib only).
// One pass over the raw bytes: an FNV-style hash picks a slot in a custom
// open-addressing table, and a base-27 code of the first 11 letters is an
// exact identity for words up to 11 letters (27^11 < 2^53, digits 1..26),
// so short words never need a byte comparison. Longer words fall back to a
// full byte comparison (Buffer.compare for long ones), so hash collisions
// can never merge distinct words. The top ten are then selected in one
// scan of the table: count descending, ties by ascending byte order.

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const buf = readFileSync(inDir + '/' + name);
const n = buf.length;

let cap = 65536;
let mask = cap - 1;
let starts = new Int32Array(cap); // word offset + 1, 0 = empty slot
let lens = new Int32Array(cap);
let counts = new Int32Array(cap);
let hashes = new Int32Array(cap);
let codes = new Float64Array(cap);
let distinct = 0;

let i = 0;
while (i < n) {
  let c = buf[i];
  if (c < 97 || c > 122) { i++; continue; }
  const st = i;
  let code = 0;
  let k = 0;
  let h = 0x811c9dc5 ^ 0x5bd1e995;
  do {
    h = Math.imul(h ^ c, 16777619);
    if (k < 11) code = code * 27 + (c - 96);
    k++;
    i++;
    if (i >= n) break;
    c = buf[i];
  } while (c >= 97 && c <= 122);
  const len = i - st;
  h ^= len;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  let idx = h & mask;
  for (;;) {
    const s0 = starts[idx];
    if (s0 === 0) {
      starts[idx] = st + 1;
      lens[idx] = len;
      counts[idx] = 1;
      hashes[idx] = h;
      codes[idx] = code;
      distinct++;
      if (distinct > cap * 0.75) {
        const oS = starts, oL = lens, oC = counts, oH = hashes, oK = codes, oCap = cap;
        cap *= 2;
        mask = cap - 1;
        starts = new Int32Array(cap);
        lens = new Int32Array(cap);
        counts = new Int32Array(cap);
        hashes = new Int32Array(cap);
        codes = new Float64Array(cap);
        for (let oi = 0; oi < oCap; oi++) {
          if (oS[oi] === 0) continue;
          let j = oH[oi] & mask;
          while (starts[j] !== 0) j = (j + 1) & mask;
          starts[j] = oS[oi];
          lens[j] = oL[oi];
          counts[j] = oC[oi];
          hashes[j] = oH[oi];
          codes[j] = oK[oi];
        }
      }
      break;
    }
    if (hashes[idx] === h && lens[idx] === len) {
      if (len <= 11) {
        if (codes[idx] === code) { counts[idx]++; break; }
      } else {
        const a = s0 - 1;
        let eq;
        if (len > 24) {
          eq = buf.compare(buf, st, st + len, a, a + len) === 0;
        } else {
          eq = true;
          for (let q = 0; q < len; q++) {
            if (buf[a + q] !== buf[st + q]) { eq = false; break; }
          }
        }
        if (eq) { counts[idx]++; break; }
      }
    }
    idx = (idx + 1) & mask;
  }
}

// Select the best ten: count descending, word ascending on ties.
// Parallel typed arrays, kept sorted best-first, so the scan allocates
// nothing however many distinct words tie near the cut.
const bestSlot = new Int32Array(10);
const bestCount = new Int32Array(10);
let bestLen = 0;
const cmpWord = (a, b) => {
  const la = lens[a], lb = lens[b];
  const m = la < lb ? la : lb;
  const sa = starts[a] - 1, sb = starts[b] - 1;
  for (let q = 0; q < m; q++) {
    const d = buf[sa + q] - buf[sb + q];
    if (d) return d;
  }
  return la - lb;
};
for (let slot = 0; slot < cap; slot++) {
  if (starts[slot] === 0) continue;
  const c = counts[slot];
  if (bestLen === 10) {
    if (c < bestCount[9]) continue;
    if (c === bestCount[9] && cmpWord(slot, bestSlot[9]) > 0) continue;
  }
  let j = bestLen < 10 ? bestLen : 9;
  while (j > 0) {
    if (bestCount[j - 1] > c) break;
    if (bestCount[j - 1] === c && cmpWord(bestSlot[j - 1], slot) < 0) break;
    bestSlot[j] = bestSlot[j - 1];
    bestCount[j] = bestCount[j - 1];
    j--;
  }
  bestSlot[j] = slot;
  bestCount[j] = c;
  if (bestLen < 10) bestLen++;
}

let out = '';
for (let j = 0; j < bestLen; j++) {
  const slot = bestSlot[j];
  out += buf.toString('latin1', starts[slot] - 1, starts[slot] - 1 + lens[slot]) + ' ' + bestCount[j] + '\n';
}
const outName = name.endsWith('.in') ? name.slice(0, -3) + '.out' : name + '.out';
writeFileSync(outDir + '/' + outName, out);
