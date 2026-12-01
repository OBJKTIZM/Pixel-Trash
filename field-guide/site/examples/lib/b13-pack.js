/* Mesh packing for compressed-meshes: reordering, quantizing, delta coding, and a small writer for meshopt's file format.
   The format is meshopt's (EXT_meshopt_compression, version 0 vertices and version 1 triangles). The writer is not meshopt's encoder:
   it is written from the published format, and everything it writes is unpacked again by meshopt's own decoder. */

/* ---------- Order ---------- */
// Triangles that share vertices come next to each other (a small version of Forsyth's method), then vertices in order of first use.
export function reorder(index, count) {
  const tris = index.length / 3, uses = new Int32Array(count + 1);
  for (const i of index) uses[i + 1]++;
  for (let i = 0; i < count; i++) uses[i + 1] += uses[i];
  const list = new Int32Array(index.length), fill = uses.slice();
  for (let i = 0; i < index.length; i++) list[fill[index[i]]++] = Math.floor(i / 3);
  const left = new Int32Array(count);
  for (let i = 0; i < count; i++) left[i] = uses[i + 1] - uses[i];
  const CACHE = 24, place = new Int32Array(count).fill(-1), done = new Uint8Array(tris), out = new Uint32Array(index.length);
  const worth = (v) => { if (!left[v]) return -1; const p = place[v]; return (p < 0 ? 0 : p < 3 ? 0.75 : (1 - (p - 3) / (CACHE - 3)) ** 1.5) + 2 / Math.sqrt(left[v]); };
  const triWorth = (t) => worth(index[t * 3]) + worth(index[t * 3 + 1]) + worth(index[t * 3 + 2]);
  let cache = [], cursor = 0, n = 0;
  while (n < tris) {
    let best = -1, score = -1;
    for (const v of cache) for (let k = uses[v]; k < uses[v + 1]; k++) { const t = list[k]; if (!done[t]) { const s = triWorth(t); if (s > score) { score = s; best = t; } } }
    if (best < 0) { while (done[cursor]) cursor++; best = cursor; }
    done[best] = 1;
    const c = [index[best * 3], index[best * 3 + 1], index[best * 3 + 2]];
    out.set(c, n++ * 3);
    for (const v of c) left[v]--;
    for (const v of cache) place[v] = -1;
    cache = [...c, ...cache.filter((v) => !c.includes(v))].slice(0, CACHE);
    cache.forEach((v, i) => { place[v] = i; });
  }
  const to = new Int32Array(count).fill(-1), from = [];
  for (let i = 0; i < out.length; i++) { if (to[out[i]] < 0) { to[out[i]] = from.length; from.push(out[i]); } out[i] = to[out[i]]; }
  return { index: out, from };
}
// Vertices worked out per triangle with a 16 entry first-in first-out cache.
export function misses(index, size = 16) {
  let cache = [], n = 0;
  for (const v of index) if (!cache.includes(v)) { n++; cache.push(v); if (cache.length > size) cache.shift(); }
  return n / (index.length / 3);
}

/* ---------- Vertices ---------- */
export function rawVertices({ pos, nrm, uv }) {
  const n = pos.length / 3, w = 6 + (uv ? 2 : 0), f = new Float32Array(n * w);
  for (let i = 0; i < n; i++) { f.set(pos.subarray(i * 3, i * 3 + 3), i * w); f.set(nrm.subarray(i * 3, i * 3 + 3), i * w + 3); if (uv) f.set(uv.subarray(i * 2, i * 2 + 2), i * w + 6); }
  return { bytes: new Uint8Array(f.buffer), stride: w * 4 };
}
/* 16 bytes a vertex, or 12 without UVs: position as three 16 bit whole numbers (using only `bits` of them) and two spare bytes,
   normal as three signed bytes and a spare, UV as two 16 bit whole numbers. Scale and offset go in the file once. */
export function quantize({ pos, nrm, uv }, bits) {
  const n = pos.length / 3, stride = uv ? 16 : 12, out = new Uint8Array(n * stride), d = new DataView(out.buffer), top = 2 ** bits - 1;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], pos[i]); hi[i % 3] = Math.max(hi[i % 3], pos[i]); }
  const scale = Math.max(...hi.map((h, k) => h - lo[k])) / top || 1;
  let u0 = 0, u1 = 1;
  if (uv) for (const v of uv) { u0 = Math.min(u0, v); u1 = Math.max(u1, v); }
  let worst = 0, turn = 0;
  const back = new Float32Array(pos.length), backN = new Float32Array(pos.length);
  for (let i = 0; i < n; i++) {
    const at = i * stride;
    let e = 0, dot = 0, len = 0;
    for (let k = 0; k < 3; k++) {
      const q = Math.round((pos[i * 3 + k] - lo[k]) / scale), m = Math.round(nrm[i * 3 + k] * 127);
      d.setUint16(at + k * 2, q, true); d.setInt8(at + 8 + k, m);
      back[i * 3 + k] = lo[k] + q * scale; backN[i * 3 + k] = m / 127;
      e += (back[i * 3 + k] - pos[i * 3 + k]) ** 2; dot += m * nrm[i * 3 + k]; len += m * m;
    }
    worst = Math.max(worst, Math.sqrt(e)); turn = Math.max(turn, Math.acos(Math.min(1, dot / Math.sqrt(len))));
    if (uv) for (let k = 0; k < 2; k++) d.setUint16(at + 12 + k * 2, Math.round((uv[i * 2 + k] - u0) / (u1 - u0) * 65535), true);
  }
  return { bytes: out, stride, worst, turn: turn * 180 / Math.PI, step: scale, pos: back, nrm: backN };
}
export function indexBytes(index, wide) { return new Uint8Array((wide ? Uint32Array : Uint16Array).from(index).buffer); }
export function join(...list) { const out = new Uint8Array(list.reduce((n, b) => n + b.length, 0)); let o = 0; for (const b of list) { out.set(b, o); o += b.length; } return out; }

/* ---------- My own delta coding ---------- */
// Each byte of a vertex becomes its own stream of differences, so gzip sees long runs of small numbers.
export function deltaVertices(bytes, stride) {
  const n = bytes.length / stride, out = new Uint8Array(bytes.length);
  for (let k = 0; k < stride; k++) { let p = 0; for (let i = 0; i < n; i++) { const v = bytes[i * stride + k], s = ((v - p) << 24) >> 24; out[k * n + i] = (s << 1) ^ (s >> 7); p = v; } }
  return out;
}
export function undeltaVertices(bytes, stride) {
  const n = bytes.length / stride, out = new Uint8Array(bytes.length);
  for (let k = 0; k < stride; k++) { let p = 0; for (let i = 0; i < n; i++) { const z = bytes[k * n + i]; p = (p + ((z >> 1) ^ -(z & 1))) & 255; out[i * stride + k] = p; } }
  return out;
}
// Each index as the distance back from the highest one so far: 0 means a new vertex.
export function deltaIndex(index) {
  const out = [];
  let next = 0;
  for (const i of index) { let v = next - i; if (i === next) next++; while (v > 127) { out.push((v & 127) | 128); v >>>= 7; } out.push(v); }
  return Uint8Array.from(out);
}
export function undeltaIndex(bytes) {
  const out = [];
  let next = 0, v = 0, s = 0;
  for (const b of bytes) { v |= (b & 127) << s; s += 7; if (b & 128) continue; const i = next - v; if (!v) next++; out.push(i); v = 0; s = 0; }
  return Uint32Array.from(out);
}

/* ---------- meshopt's format ---------- */
export function meshoptVertices(bytes, stride) {
  const n = bytes.length / stride, most = Math.min(256, Math.floor(8192 / stride) & ~15), out = [0xa0];
  const last = bytes.slice(0, stride);
  for (let from = 0; from < n; from += most) {
    const size = Math.min(most, n - from), groups = Math.ceil(size / 16);
    for (let k = 0; k < stride; k++) {
      const z = new Uint8Array(groups * 16);
      let p = last[k];
      for (let i = 0; i < size; i++) { const v = bytes[(from + i) * stride + k], s = ((v - p) << 24) >> 24; z[i] = (s << 1) ^ (s >> 7); p = v; }
      const head = new Uint8Array(Math.ceil(groups / 4)), data = [];
      for (let g = 0; g < groups; g++) {
        const set = z.subarray(g * 16, g * 16 + 16);
        // 0, 2, 4 or 8 bits each, whichever is smallest. Values that don't fit follow as whole bytes.
        const cost = [set.every((v) => !v) ? 0 : Infinity, 4 + set.reduce((c, v) => c + (v >= 3), 0), 8 + set.reduce((c, v) => c + (v >= 15), 0), 16], mode = cost.indexOf(Math.min(...cost));
        head[g >> 2] |= mode << ((g & 3) * 2);
        if (mode === 3) data.push(...set);
        else if (mode) {
          const wide = mode * 2, cap = 2 ** wide - 1, per = 8 / wide;
          for (let i = 0; i < 16; i += per) { let b = 0; for (let j = 0; j < per; j++) b = (b << wide) | Math.min(cap, set[i + j]); data.push(b); }
          for (const v of set) if (v >= cap) data.push(v);
        }
      }
      out.push(...head, ...data);
    }
    for (let k = 0; k < stride; k++) last[k] = bytes[(from + size - 1) * stride + k];
  }
  for (let i = stride; i < 32; i++) out.push(0);
  out.push(...bytes.slice(0, stride));
  return Uint8Array.from(out);
}
const AUX = [0x00, 0x76, 0x87, 0x56, 0x67, 0x78, 0xa9, 0x86, 0x65, 0x89, 0x68, 0x98, 0x01, 0x69, 0, 0];
export function meshoptTriangles(index) {
  const code = [], data = [], edges = new Array(16).fill(null), verts = new Array(16).fill(-1);
  let eo = 0, vo = 0, next = 0, last = 0;
  const pushEdge = (a, b) => { edges[eo] = [a, b]; eo = (eo + 1) & 15; }, pushVertex = (v) => { verts[vo] = v; vo = (vo + 1) & 15; };
  const findVertex = (v) => { for (let i = 0; i < 16; i++) if (verts[(vo - 1 - i) & 15] === v) return i; return -1; };
  const put = (i) => { const d = i - last; let v = ((d << 1) ^ (d >> 31)) >>> 0; while (v > 127) { data.push((v & 127) | 128); v >>>= 7; } data.push(v); last = i; };
  for (let t = 0; t < index.length; t += 3) {
    let tri = [index[t], index[t + 1], index[t + 2]], fe = -1, rot = 0;
    find: for (let i = 0; i < 15; i++) {
      const e = edges[(eo - 1 - i) & 15];
      if (e) for (let k = 0; k < 3; k++) if (e[0] === tri[k] && e[1] === tri[(k + 1) % 3]) { fe = i; rot = k; break find; }
    }
    if (fe >= 0) {
      const [a, b, c] = [tri[rot], tri[(rot + 1) % 3], tri[(rot + 2) % 3]], fc = findVertex(c);
      let fec = fc >= 1 && fc < 13 ? fc : c === next ? (next++, 0) : 15;
      if (fec === 15) { if (c + 1 === last) { fec = 13; last = c; } else if (c === last + 1) { fec = 14; last = c; } }
      code.push((fe << 4) | fec);
      if (fec === 15) put(c);
      if (fec === 0 || fec >= 13) pushVertex(c);
      pushEdge(c, b); pushEdge(a, c);
    } else {
      rot = tri[1] === next ? 1 : tri[2] === next ? 2 : 0;
      const [a, b, c] = [tri[rot], tri[(rot + 1) % 3], tri[(rot + 2) % 3]], fb = findVertex(b), fc = findVertex(c);
      const fea = a === next ? (next++, 0) : 15, feb = fb >= 0 && fb < 14 ? fb + 1 : b === next ? (next++, 0) : 15, fec = fc >= 0 && fc < 14 ? fc + 1 : c === next ? (next++, 0) : 15;
      const aux = (feb << 4) | fec, short = AUX.indexOf(aux);
      if (fea === 0 && short >= 0 && short < 14) code.push(0xf0 | short);
      else { code.push(0xfe | (fea ? 1 : 0)); data.push(aux); }
      if (fea === 15) put(a);
      if (feb === 15) put(b);
      if (fec === 15) put(c);
      if (fea === 0 || fea === 15) pushVertex(a);
      if (feb === 0 || feb === 15) pushVertex(b);
      if (fec === 0 || fec === 15) pushVertex(c);
      pushEdge(b, a); pushEdge(c, b); pushEdge(a, c);
    }
  }
  return Uint8Array.from([0xe1, ...code, ...data, ...AUX]);
}
export const equal = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
// The same triangles, whichever corner each one starts from.
export function sameTriangles(a, b) {
  if (a.length !== b.length) return false;
  for (let t = 0; t < a.length; t += 3) if (![0, 1, 2].some((r) => [0, 1, 2].every((k) => a[t + k] === b[t + ((k + r) % 3)]))) return false;
  return true;
}
