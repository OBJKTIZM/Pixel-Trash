// Scrub brush: a grey bleached wood back over dull straw bristles, standing on the
// bristles and tipped down to the matted, worn end. In the brush's own frame X runs
// along it, Y is up from the wood's underside and Z is its width. Built in millimetres,
// tilted onto the ground and scaled to metres at the end.
import * as THREE from "three";

const TOP = 22;      // thickness of the wood
const BASE = 22;     // bristle length half way along
const WEAR = 0.2;    // bristle length lost per mm toward the worn end
const TILT = Math.atan(WEAR);
const CAP = 0.76;    // how far down the bristles the closed underside sits

// stand the brush on its strand ends
const stand = ([x, y, z]) => new THREE.Vector3(
  x * Math.cos(TILT) + y * Math.sin(TILT) - 4,
  -x * Math.sin(TILT) + y * Math.cos(TILT) + BASE * Math.cos(TILT),
  z);

// ---------- outlines, as [x, z] ----------
const mirror = (side) => [...side, ...side.slice(1, -1).reverse().map(([x, w]) => [x, -w])];
const BLOCK = mirror([[-100, 0], [-90, 14.5], [-72, 24], [-44, 30], [44, 30], [72, 24], [90, 14.5], [100, 0]]);

// bristle roots and ends share their point order: the front from the sound end to the
// worn one (with the bay where tufts have gone), then back along the far side
const ROOT = [
  [-92, 0], [-83, 14], [-70, 22], [-57, 25], [-46, 6], [-12, 6], [0, 25], [20, 25.5], [45, 25], [66, 22], [82, 14], [92, 0],
  [82, -14], [66, -22], [45, -25], [15, -25.5], [-20, -25.5], [-57, -25], [-70, -22], [-83, -14]];
const END = [ // the worn end is bent over toward the front
  [-101, 0], [-93, 21], [-78, 31], [-60, 34], [-45, 11], [-13, 11], [3, 34], [22, 34.5], [47, 35], [68, 35.5], [86, 28], [99, 8],
  [90, -10], [72, -18], [49, -30], [16, -34], [-21, -34], [-61, -33.5], [-78, -31], [-93, -21]]
  .map(([x, z]) => [x, -(BASE - WEAR * x), z]);
const FRONT = 11; // wall segments 0..10 face the front

// ---------- noise ----------
const hash = (x, y, z) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const sm = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const u = sm(x - i), v = sm(y - j), w = sm(z - k);
  const n = (a, b, c) => hash(i + a, j + b, k + c);
  return lerp(
    lerp(lerp(n(0, 0, 0), n(1, 0, 0), u), lerp(n(0, 1, 0), n(1, 1, 0), u), v),
    lerp(lerp(n(0, 0, 1), n(1, 0, 1), u), lerp(n(0, 1, 1), n(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.57 + noise(x * 2.3, y * 2.3, z * 2.3) * 0.28 + noise(x * 5.1, y * 5.1, z * 5.1) * 0.15;
const ramp = (a, b, v) => sm(Math.min(1, Math.max(0, (v - a) / (b - a))));
const mix = (c, d, t) => [lerp(c[0], d[0], t), lerp(c[1], d[1], t), lerp(c[2], d[2], t)];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// ---------- paint, by position on the brush (mm) ----------
// black damp stain: soaked into the back, over the front edge and down the side
function damp(x, y, z) {
  const dx = (x - 30) / 38, dz = (z - 22) / 27, dy = (y - TOP) / 34;
  const d = Math.sqrt(dx * dx + dz * dz + dy * dy) + (fbm(x / 13, z / 9, y / 9) - 0.5) * 1.15;
  const core = 1 - ramp(0.45, 0.95, d);
  const halo = (1 - ramp(0.8, 1.25, d)) * 0.34;
  return Math.min(0.93, Math.max(core * (0.8 + 0.35 * noise(x / 4, z / 3, y / 3)), halo));
}

function wood(x, y, z) {
  let c = [137, 131, 120];
  // soft unevenness: silvered patches and slightly browner ones
  c = mix(c, [126, 115, 98], ramp(0.42, 0.75, fbm(x / 45 + 3, z / 22, y / 22)));
  c = mix(c, [158, 155, 146], ramp(0.5, 0.8, fbm(x / 30 + 11, z / 18 + 5, y / 18)) * 0.8);
  // long grain: growth rings of a log lying along X
  const r = Math.hypot(z + 55, y - 62) + fbm(x / 60, z / 14, y / 14) * 9 + noise(x / 18, z / 6, y / 6) * 1.2;
  const ring = (r / 6.5) % 1;
  c = mul(c, 1 - 0.14 * ramp(0.55, 0.8, ring) * (1 - ramp(0.85, 1, ring)));
  c = mul(c, 0.955 + 0.09 * noise(x / 5, z / 0.8, y / 0.8));
  c = mul(c, 0.975 + 0.05 * hash(x * 2.4, z * 2.4, y * 2.4));
  return mix(c, [c[0] * 0.2 + 10, c[1] * 0.19 + 9, c[2] * 0.17 + 6], damp(x, y, z));
}

// the drilled holes left where the front tufts have gone
const HOLES = [-42, -33, -23.5, -15];

function sidePaint(x, y, z) {
  let c = wood(x, y, z);
  // finger groove along the grip: a shaded upper lip and a lit lower one
  const fade = 1 - ramp(52, 68, Math.abs(x));
  const g = y - 10;
  c = mul(c, 1 - fade * 0.4 * Math.exp(-((g - 0.8) ** 2) / 2.4));
  c = mul(c, 1 + fade * 0.22 * Math.exp(-((g + 1.8) ** 2) / 1.4));
  // hand dirt gathered where the wood meets the bristles
  c = mix(c, [86, 73, 54], (1 - ramp(0, 5, y)) * 0.35);
  if (z > 0 && x > -58 && x < 0) {
    // the holes break the underside edge: dark mouths with a pale rim
    c = mix(c, [80, 66, 46], (1 - ramp(3, 9, y)) * 0.45 * ramp(-55, -43, x) * (1 - ramp(-15, -3, x)));
    for (const h of HOLES) {
      const hy = 1.7 + (hash(h | 0, 2, 2) - 0.5) * 1.2;
      const d = Math.hypot(x - h, (y - hy) * 0.95);
      c = mix(c, [178, 164, 136], (1 - ramp(3.6, 4.8, d)) * (y < hy ? 0.55 : 0.1));
      c = mix(c, [30, 23, 15], 1 - ramp(2.9, 3.9, d));
    }
  }
  return c;
}

function underPaint(x, y, z) {
  let c = mix(wood(x, y, z), [108, 92, 66], 0.3);
  if (z > 9) for (const h of HOLES) c = mix(c, [26, 20, 14], 1 - ramp(3.0, 3.9, Math.hypot(x - h, z - 19.5)));
  return c;
}

// 0 at the sound end, 1 where the bristles are dark and matted
const matted = (x, y, z) => ramp(34, 68, x + (fbm(x / 11, z / 8, y / 14) - 0.5) * 30);

function straw(x, y, z, tone) {
  let c = mix([160, 140, 100], [134, 117, 84], ramp(0.35, 0.75, fbm(x / 35, z / 20 + 7, y / 30)));
  c = mul(c, tone);
  const m = matted(x, y, z);
  if (m > 0) {
    const dark = mix([40, 32, 22], [78, 62, 40], ramp(0.3, 0.72, fbm(x / 6, z / 5, y / 6)));
    c = mix(c, mul(dark, 0.7 + 0.3 * tone), m * 0.94);
  }
  return c;
}

// bristle tufts in a line: index and distance from the middle of the nearest one, unevenly spaced
function tuftAt(a, pitch, seed) {
  const g = a / pitch, base = Math.round(g);
  let best = 9, col = base;
  for (let c = base - 1; c <= base + 1; c++) {
    const d = Math.abs(g - c - (hash(c, seed, 11) - 0.5) * 0.45);
    if (d < best) { best = d; col = c; }
  }
  return [col, best * 2]; // 0 middle, about 1 at the gap
}

// the face of the bristle tips: rows of tufts, packed along the row, parted between rows
function capPaint(x, y, z) {
  const bay = x > -52 && x < -6 && z > 2;
  return mul(tipPaint(x, y, z), bay ? 0.3 : 0.62);
}

function tipPaint(x, y, z) {
  const w = z;
  const m = matted(x, y, z);
  const wob = (fbm(x / 9, w / 9, 2) - 0.5) * (1.6 + m * 12); // matting drags the rows about
  const v = (w + wob + 31) / 15.5, row = Math.floor(v);
  const across = Math.abs(v - row - 0.5) * 2; // 0 row middle, 1 row edge
  const [col, d] = tuftAt(x + wob * 1.4 + (row % 2) * 4.6 + hash(row, 3, 3) * 2, 9.2, row + 20);
  const rag = (noise(x / 1.3, w / 1.3, 4) - 0.5) * 0.7;
  const gap = ramp(0.74, 1.1, Math.hypot(d * 0.93, across * 1.02) + rag * 0.8) * (1 - m * 0.6);
  // cut ends: a fine grain of light and dark
  const tone = (0.93 + 0.18 * hash(col, row, 3)) * (0.66 + 0.68 * noise(x / 0.85, w / 0.85, 9)) * (1.06 - 0.14 * d * d);
  let c = straw(x, y, z, tone);
  if (m > 0) {
    // bent-over locks lying across the rows
    const bend = (fbm(x / 12, w / 12, 21) - 0.5) * 14;
    const lay = ramp(0.6, 0.82, noise((x + w * 0.8 + bend) / 11, (w - x * 0.8 + bend) / 2.2, 12));
    c = mix(c, [104, 86, 56], lay * m * 0.6);
  }
  return mix(c, [52, 41, 25], gap * 0.86);
}

// ---------- geometry ----------
function build() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(size, size);
  const mask = new Uint8Array(size * size);
  // neutral fill behind the islands
  for (let i = 0; i < size * size; i++) img.data.set([128, 114, 88, 255], i * 4);

  // rasterise one triangle: a, b, c are {p:[x,w,z], uv:[px,py], s}
  function raster(a, b, c, paint) {
    const [ax, ay] = a.uv, [bx, by] = b.uv, [cx, cy] = c.uv;
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(den) < 1e-6) return;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - 2)), x1 = Math.min(size - 1, Math.ceil(Math.max(ax, bx, cx) + 2));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - 2)), y1 = Math.min(size - 1, Math.ceil(Math.max(ay, by, cy) + 2));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      let l1 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den;
      let l2 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den;
      let l3 = 1 - l1 - l2;
      const inside = l1 >= -1e-4 && l2 >= -1e-4 && l3 >= -1e-4;
      const idx = y * size + x;
      if (!inside) {
        if (mask[idx]) continue;
        // nearest point on the triangle's edges, so long thin triangles keep a full margin
        let best = Infinity;
        const P = [a.uv, b.uv, c.uv];
        for (let e = 0; e < 3; e++) {
          const [ux, uy] = P[e], [vx, vy] = P[(e + 1) % 3];
          const t = Math.min(1, Math.max(0, ((px - ux) * (vx - ux) + (py - uy) * (vy - uy)) / ((vx - ux) ** 2 + (vy - uy) ** 2 || 1)));
          const d = Math.hypot(ux + (vx - ux) * t - px, uy + (vy - uy) * t - py);
          if (d < best) {
            best = d;
            const w = [0, 0, 0];
            w[e] = 1 - t; w[(e + 1) % 3] = t;
            [l1, l2, l3] = w;
          }
        }
        if (best > 2.2) continue;
      }
      const f = (k) => l1 * a.p[k] + l2 * b.p[k] + l3 * c.p[k];
      const col = paint(f(0), f(1), f(2), l1 * (a.s || 0) + l2 * (b.s || 0) + l3 * (c.s || 0));
      img.data.set([col[0], col[1], col[2], 255], idx * 4);
      mask[idx] = inside ? 2 : 1;
    }
  }

  const wood_ = [], bristle = [];
  // add a triangle, turned so that it faces along `out`
  function tri(list, a, b, c, out, paint) {
    const v = (q) => new THREE.Vector3(q.p[0], q.p[1], q.p[2]);
    const n = v(b).sub(v(a)).cross(v(c).sub(v(a)));
    if (n.dot(new THREE.Vector3(...out)) < 0) [b, c] = [c, b];
    list.push([a, b, c]);
    if (paint) raster(a, b, c, paint);
  }
  const edgeOut = (ring, i) => {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    return [-(b[1] - a[1]), 0, b[0] - a[0]];
  };
  const v2 = (ring) => ring.map((q) => new THREE.Vector2(q[0], q[1]));

  // --- wood: side, two steps of round-over, flat top ---
  const inset = (d) => BLOCK.map(([x, w]) => [x - Math.sign(x) * d * (Math.abs(x) > 95 ? 1.5 : Math.abs(x) > 80 ? 0.9 : Math.abs(x) > 60 ? 0.5 : 0.2),
    w - Math.sign(w) * d * (Math.abs(x) > 80 ? 0.85 : 1)]);
  const rings = [[BLOCK, 0], [BLOCK, 13], [inset(2.6), 19.4], [inset(8), TOP]];
  const at = (r, i) => [rings[r][0][i][0], rings[r][1], rings[r][0][i][1]];
  const topUV = (p) => [(p[0] + 100) * 2.4, 200 + (p[2] + 31) * 2.35];
  const sBlock = [0];
  for (let i = 0; i < 7; i++) sBlock.push(sBlock[i] + Math.hypot(BLOCK[i + 1][0] - BLOCK[i][0], BLOCK[i + 1][1] - BLOCK[i][1]));
  const sideU = (k) => 2 + sBlock[k] / sBlock[7] * 508;
  const sideV = (y, front) => (front ? 394 : 441) - y * 2.3;
  const n = BLOCK.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, front = i < 7;
    const k0 = front ? i : n - i, k1 = front ? i + 1 : n - i - 1;
    for (let r = 0; r < 3; r++) {
      const flat = r === 2;
      const vert = (ri, idx, k) => {
        const p = at(ri, idx);
        return { p, uv: flat ? topUV(p) : [sideU(k), sideV(p[1], front)] };
      };
      const a = vert(r, i, k0), b = vert(r, j, k1), c = vert(r + 1, j, k1), d = vert(r + 1, i, k0);
      const o = edgeOut(BLOCK, i);
      const out = [o[0], r ? (Math.abs(o[0]) + Math.abs(o[2])) * 0.4 : 0, o[2]];
      const paint = flat ? wood : sidePaint;
      tri(wood_, a, b, c, out, paint);
      tri(wood_, a, c, d, out, paint);
    }
  }
  const capFaces = [[0, 1, 13], [6, 7, 8]];
  for (let i = 1; i < 6; i++) capFaces.push([i, i + 1, 13 - i], [i, 13 - i, 14 - i]);
  for (const f of capFaces) {
    const [a, b, c] = f.map((i) => { const p = at(3, i); return { p, uv: topUV(p) }; });
    tri(wood_, a, b, c, [0, 1, 0], wood);
  }
  // underside: only what the bristles leave uncovered
  const under = [...BLOCK, ...ROOT].map(([x, z]) => ({ p: [x, 0, z], uv: [(x + 100) * 1.25, 444 + (z + 31) * 1.09] }));
  for (const f of THREE.ShapeUtils.triangulateShape(v2(BLOCK), [v2(ROOT)])) {
    const [a, b, c] = f.map((i) => under[i]);
    tri(wood_, a, b, c, [0, -1, 0], underPaint);
  }

  // --- the underside of the bristles, set up inside the ragged edge ---
  const capPts = END.map((e, i) => {
    // drawn in a little, so its rim never fights with the sides
    const p = [lerp(ROOT[i][0], e[0], CAP) * 0.98, e[1] * CAP, lerp(ROOT[i][1], e[2], CAP) * 0.93];
    return { p, uv: [256 + (p[0] + 102) * 1.25, 444 + (p[2] + 36) * 0.93] };
  });
  for (const f of THREE.ShapeUtils.triangulateShape(v2(capPts.map((q) => [q.p[0], q.p[2]])), [])) {
    const [a, b, c] = f.map((i) => capPts[i]);
    tri(bristle, a, b, c, [0, -1, 0], capPaint);
  }

  // --- bristle sides: one strip for the front, one for the far side ---
  const m = ROOT.length;
  const run = (from, count) => {
    const s = [0];
    for (let i = 0; i < count; i++) {
      const a = (from + i) % m, b = (from + i + 1) % m;
      s.push(s[i] + (Math.hypot(ROOT[b][0] - ROOT[a][0], ROOT[b][1] - ROOT[a][1]) + Math.hypot(END[b][0] - END[a][0], END[b][2] - END[a][2])) / 2);
    }
    return s;
  };
  const STRIPS = [
    { from: 0, count: FRONT, y: 0, h: 128, w: 476 },
    { from: FRONT, count: m - FRONT, y: 130, h: 66, w: 508 }];
  for (const st of STRIPS) {
    st.s = run(st.from, st.count);
    st.k = st.w / st.s[st.count]; // pixels per mm
    for (let i = 0; i < st.count; i++) {
      const a = st.from + i, b = (a + 1) % m;
      const u0 = 2 + st.s[i] * st.k, u1 = 2 + st.s[i + 1] * st.k;
      const va = { p: [ROOT[a][0], 0, ROOT[a][1]], uv: [u0, st.y + 1] };
      const vb = { p: [ROOT[b][0], 0, ROOT[b][1]], uv: [u1, st.y + 1] };
      const vc = { p: END[b], uv: [u1, st.y + st.h - 1] };
      const vd = { p: END[a], uv: [u0, st.y + st.h - 1] };
      const o = edgeOut(ROOT, a);
      tri(bristle, va, vb, vc, o);
      tri(bristle, va, vc, vd, o);
    }
  }

  // --- strands, drawn straight onto the strips ---
  ctx.putImageData(img, 0, 0);
  let seed = 41;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rgb = (c, a = 1) => `rgba(${c.map((v) => Math.round(Math.min(255, v))).join(",")},${a})`;
  for (const st of STRIPS) {
    const { y, h, k, w } = st;
    const where = (u) => { // the object x and the wall segment under a strip position
      const s = Math.min(st.s[st.count] - 1e-3, Math.max(0, (u - 2) / k));
      let i = 0;
      while (s > st.s[i + 1]) i++;
      const t = (s - st.s[i]) / (st.s[i + 1] - st.s[i]);
      const a = (st.from + i) % m, b = (a + 1) % m;
      return { x: lerp(END[a][0], END[b][0], t), z: lerp(END[a][2], END[b][2], t), seg: a };
    };
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, w + 4, h);
    ctx.clip();
    ctx.clearRect(0, y, w + 4, h);
    // the dark inside of the brush, its lower edge broken
    for (let u = 0; u < w + 4; u += 2) {
      ctx.fillStyle = rgb([44, 34, 21]);
      const behind = st.from === 0 && where(u).seg >= 3 && where(u).seg <= 5;
      ctx.fillRect(u, y, 2, h * ((behind ? 0.74 : 0.54) + 0.14 * rnd()));
    }
    ctx.lineCap = "butt";
    for (let uc = 2 + 3 * k; uc < w; uc += (8.6 + rnd() * 1.6) * k) {
      const at_ = where(uc);
      const mat = ramp(32, 64, at_.x);
      const bay = at_.seg >= 3 && at_.seg <= 5 && st.from === 0;
      const shade = (bay ? 0.44 : 1) * (0.9 + rnd() * 0.2);
      const lean = (rnd() - 0.5) * 1.6 * k;
      const len = 0.93 + rnd() * 0.07;
      // the body of the tuft, narrow at the root and flaring
      ctx.fillStyle = rgb(mix(mul([106, 90, 60], shade), [38, 29, 18], mat * 0.85));
      ctx.beginPath();
      ctx.moveTo(uc - 2.7 * k, y);
      ctx.lineTo(uc + 2.7 * k, y);
      ctx.lineTo(uc + lean + 3.8 * k + mat * 5 * k, y + h * Math.min(0.68, len));
      ctx.lineTo(uc + lean - 3.8 * k + mat * 5 * k, y + h * Math.min(0.68, len));
      ctx.fill();
      const strands = 17;
      for (let i = 0; i < strands; i++) {
        const t = (i + rnd() * 0.8) / strands * 2 - 0.8 - 0.1;
        const end = len * (1 - rnd() * rnd() * 0.24);
        const u0 = uc + t * 3.0 * k;
        const u1 = uc + lean + t * 4.7 * k + (rnd() - 0.5) * 1.2 * k;
        const bend = mat * (6 + rnd() * 8) * k; // matted strands are pushed over sideways
        const tone = shade * [0.62, 0.86, 1.06, 1.28][Math.floor(rnd() * 4)];
        let c = mul([150, 131, 93], tone);
        c = mix(c, mul(rnd() > 0.8 ? [100, 80, 50] : [48, 37, 23], 0.8 + rnd() * 0.4), mat * 0.94);
        ctx.strokeStyle = rgb(c);
        ctx.lineWidth = (0.55 + rnd() * 0.3) * k + mat * 0.8;
        ctx.beginPath();
        ctx.moveTo(u0, y);
        ctx.quadraticCurveTo(lerp(u0, u1, 0.45) - bend * 0.15, y + h * end * 0.55, u1 + bend, y + h * end * (1 - mat * 0.08));
        ctx.stroke();
      }
    }
    // shadow under the wood
    ctx.globalCompositeOperation = "source-atop";
    const g = ctx.createLinearGradient(0, y, 0, y + h * 0.45);
    g.addColorStop(0, "rgba(30,22,12,0.75)");
    g.addColorStop(1, "rgba(30,22,12,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, y, w + 4, h);
    // matted: dirt clotted in soft dabs
    for (let i = 0; i < 700; i++) {
      const u = rnd() * w;
      if (where(u).x < 40 + rnd() * 30) continue;
      ctx.fillStyle = rgb(rnd() > 0.8 ? [118, 97, 64] : [40, 31, 20], 0.28);
      ctx.beginPath();
      ctx.ellipse(u, y + rnd() * h, (1 + rnd() * 2.5) * k, (0.5 + rnd()) * k, 0.3 + rnd() * 0.5, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }

  // --- loose locks: one cut-out triangle each, narrow at the root ---
  const sprite = (y0, base) => {
    ctx.clearRect(481, y0, 31, 64);
    ctx.save();
    ctx.beginPath();
    ctx.rect(481, y0, 31, 64);
    ctx.clip();
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      ctx.strokeStyle = rgb(mul(base, 0.75 + rnd() * 0.5));
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(496 + (t - 0.5) * 6, y0 + 63);
      ctx.quadraticCurveTo(496 + (t - 0.5) * 16 + (rnd() - 0.5) * 7, y0 + 34, 483 + t * 26 + (rnd() - 0.5) * 3, y0 + 2 + rnd() * 18);
      ctx.stroke();
    }
    ctx.restore();
  };
  sprite(0, [150, 130, 92]);
  sprite(64, [56, 43, 28]);
  // root, end (x and z; the height is measured from the ground line), half-width, sprite
  const ground = (x, up) => up - (BASE - WEAR * x);
  const LOCKS = [
    // the matted end, bent over sideways
    [[62, -3, 23], [82, ground(82, 2), 31], [2, 0, 7], 1],
    [[76, -2, 17], [95, ground(95, 2.5), 26], [3, 0, 8], 1],
    [[87, -1, 7], [106, ground(106, 4), 14], [2, 1, 8], 1],
    [[44, -5, 27], [66, ground(66, 3), 34], [3, 4, 5], 1],
    [[84, -1, -9], [100, ground(100, 3), -5], [1, 1, 8], 1],
    // strays on the sound side
    [[-72, -8, 23], [-84, ground(-84, 9), 35], [7, 0, 4], 0],
    [[-4, -6, 25], [-9, ground(-9, 5), 37], [6, 0, 0], 0],
    [[-88, -6, 6], [-105, ground(-105, 14), 9], [0, 2, 7], 0],
    // one left hanging in the bay
    [[-36, -1, 7], [-23, -18, 19], [3, 5, 0], 0],
  ];
  for (const [root, end, hw, dk] of LOCKS) {
    const y0 = dk ? 64 : 0;
    bristle.push([
      { p: root, uv: [496, y0 + 63] },
      { p: end.map((v, i) => v - hw[i]), uv: [482, y0 + 1] },
      { p: end.map((v, i) => v + hw[i]), uv: [511, y0 + 1] }]);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return { map, wood_, bristle, size };
}

// smooth across shallow angles, hard at real folds
function geometry(tris, size, crease = 52) {
  const P = tris.map((t) => t.map((q) => stand(q.p).multiplyScalar(0.001)));
  const N = P.map(([a, b, c]) => b.clone().sub(a).cross(c.clone().sub(a)).normalize());
  const key = (v) => `${Math.round(v.x * 1e5)},${Math.round(v.y * 1e5)},${Math.round(v.z * 1e5)}`;
  const share = new Map();
  P.forEach((t, f) => t.forEach((v, i) => {
    const a = v.clone(), e1 = t[(i + 1) % 3].clone().sub(a), e2 = t[(i + 2) % 3].clone().sub(a);
    const k = key(v);
    if (!share.has(k)) share.set(k, []);
    share.get(k).push({ f, angle: e1.angleTo(e2) });
  }));
  const pos = [], nor = [], uv = [];
  const cos = Math.cos(THREE.MathUtils.degToRad(crease));
  P.forEach((t, f) => t.forEach((v, i) => {
    const n = new THREE.Vector3();
    for (const s of share.get(key(v))) if (N[s.f].dot(N[f]) > cos) n.addScaledVector(N[s.f], s.angle);
    n.normalize();
    pos.push(v.x, v.y, v.z);
    nor.push(n.x, n.y, n.z);
    uv.push(tris[f][i].uv[0] / size, 1 - tris[f][i].uv[1] / size);
  }));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export default function make() {
  const { map, wood_, bristle, size } = build();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.88, metalness: 0 });
  const cut = new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0, alphaTest: 0.4, side: THREE.DoubleSide });
  const group = new THREE.Group();
  group.name = "scrub brush";
  for (const [name, tris, m] of [["block", wood_, mat], ["bristles", bristle, cut]]) {
    const mesh = new THREE.Mesh(geometry(tris, size), m);
    mesh.name = name;
    group.add(mesh);
  }
  return group;
}
