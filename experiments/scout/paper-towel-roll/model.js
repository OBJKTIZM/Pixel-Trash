import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// A part-used roll of paper towel, lying on its side, one torn sheet hanging
// off the front. +X is the end that stood in water and got crushed.

const R = 0.0525;                 // roll radius
const N = 14;                     // sides of the roll
const STEP = (Math.PI * 2) / N;
const CY = R * Math.cos(STEP / 2); // axis height: rests on a flat side
const X0 = -0.134, XW = 0.078, X3 = 0.132; // paper: plain end, cockle ring, wet end
const TA = -0.142, TB = 0.145;    // tube tips
const RT = 0.0212, NT = 10;       // tube
const SHIFT = -0.084;             // centres the box on the origin

// Texture layout, in pixels of a 512 square
const T = 512;
const BODY = { x: 4, y: 4, w: 248, h: 320 };
const SHEET = { x: 264, y: 4, w: 244, h: 194 }; // clear padding below, so mips don't fill the tear
const DISC = [{ x: 322, y: 276 }, { x: 450, y: 276 }]; // plain end, wet end
const DR = 58;
const TUBE = { x: 4, y: 344, w: 248, h: 96 };

// ---------- noise ----------
function hash(i, j, k) {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z = 0) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - i), v = f(y - j), w = f(z - k);
  const L = (a, b, t) => a + (b - a) * t;
  const face = (kk) => L(L(hash(i, j, kk), hash(i + 1, j, kk), u), L(hash(i, j + 1, kk), hash(i + 1, j + 1, kk), u), v);
  return L(face(k), face(k + 1), w) * 2 - 1;
}
const fbm = (x, y, z = 0) => noise(x, y, z) * 0.6 + noise(x * 2.1 + 7, y * 2.1, z * 2.1) * 0.28 + noise(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.12;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// ---------- sheet path: [z, y] from under the front of the roll to the curled end ----------
const at = (a) => [Math.cos(a) * R, CY + Math.sin(a) * R];
const A0 = -STEP * 2;             // where the sheet leaves the roll
const START = at(A0);
const PATH = [
  // x0 column (plain end)      mid column                 wet end column
  [START, START, START],
  [[0.0470, 0.0034], [0.0460, 0.0032], [0.0475, 0.0038]],
  [[0.0680, 0.0012], [0.0670, 0.0012], [0.0700, 0.0022]],
  [[0.1050, 0.0040], [0.1020, 0.0012], [0.1080, 0.0080]],
  [[0.1420, 0.0012], [0.1440, 0.0060], [0.1430, 0.0030]],
  [[0.1750, 0.0050], [0.1830, 0.0012], [0.1770, 0.0012]],
  [[0.1970, 0.0180], [0.2100, 0.0085], [0.1990, 0.0100]],
  [[0.2000, 0.0380], [0.2200, 0.0270], [0.2100, 0.0260]],
  [[0.1850, 0.0455], [0.2100, 0.0420], [0.2060, 0.0400]],
];
const skew = (i) => -0.016 * Math.pow(i / (PATH.length - 1), 1.5); // unrolled a little askew
const SX = [X0, -0.012, X3];
const ARC = [0, 1, 2].map((c) => {
  const a = [0];
  for (let i = 1; i < PATH.length; i++) a.push(a[i - 1] + Math.hypot(PATH[i][c][0] - PATH[i - 1][c][0], PATH[i][c][1] - PATH[i - 1][c][1]));
  return a;
});
const SL = ARC[1][ARC[1].length - 1]; // sheet length

// ---------- painting ----------
const PAPER = [193, 189, 177];   // old off-white
const YELLOWED = [185, 169, 130];
// water-stained paper: the same sheet seen through weak tea, so the emboss stays
const tea = (col, k) => [col[0] * (1 - 0.19 * k), col[1] * (1 - 0.245 * k), col[2] * (1 - 0.31 * k)];
// short soft puckers running in from the wet end: [angle, length, offset]
const PUCKERS = [[0.12, 0.030, 0], [0.55, 0.043, 1], [1.08, 0.024, 2], [1.52, 0.038, 3], [2.25, 0.028, 4], [3.3, 0.034, 5]];

// Paper: x along the roll, a = angle round the roll, fade = how far down the sheet
function paper(x, a, fade = 0) {
  const s = a * R, cz = Math.cos(a) * R, cy = Math.sin(a) * R;
  let col = PAPER.slice(), h = 0;
  const slow = fbm(x * 28, cy * 28, cz * 28);
  col = mul(col, 1 + slow * 0.055);
  const end = 1 - smooth(0.0, 0.045, Math.min(x - X0, X3 - x) + fbm(cy * 60, cz * 60, x * 30) * 0.012);
  col = mix(col, YELLOWED, clamp(end * (x > 0 ? 0.3 : 0.62) + clamp(fbm(x * 14 + 9, cy * 20, cz * 20)) * 0.22));
  // embossed diamond lines: faint, a little crooked, pressed flat in places
  const P = 0.026;
  const line = (v) => { const d = Math.abs(v / P - Math.round(v / P)) * P; return 1 - smooth(0.0006, 0.0022, d); };
  const bend = noise(x * 35, cy * 35, cz * 35) * 0.0022;
  const e = Math.max(line(x + s * 1.02 + bend), line(x - s * 1.02 + bend));
  const es = smooth(-0.32, 0.30, fbm(x * 22 + 31, cy * 22, cz * 22));
  col = mul(col, 1 - e * 0.050 * es);
  h -= e * 0.34 * es;

  // water stain wicked in from the wet end
  const depth = X3 - x;
  const ragged = fbm(x * 55, cy * 55, cz * 55) * 0.013 + noise(x * 190, cy * 190, cz * 190) * 0.0028;
  const tongue = Math.exp(-((Math.atan2(Math.sin(a - 1.0), Math.cos(a - 1.0)) / 0.55) ** 2));
  let reach = 0.052 + fbm(cy * 42 + 3, cz * 42, 1.7) * 0.028 + tongue * 0.030 - fade * 0.75;
  const d = depth + ragged;
  const inside = 1 - smooth(reach - 0.003, reach + 0.0015, d);
  if (inside > 0) {
    const mott = fbm(x * 48 + 4, cy * 48, cz * 48);
    col = tea(col, clamp(0.62 + mott * 0.55 + (1 - smooth(0, 0.02, depth)) * 0.15) * inside);
  }
  // one thin tide line: crisp outside, soft inside, gone in places
  const rim = d < reach ? Math.exp(-(((reach - d) / 0.0036) ** 2)) : Math.exp(-(((d - reach) / 0.0011) ** 2));
  const strength = smooth(-0.42, 0.34, fbm(x * 38 + 2, cy * 38, cz * 38));
  if (reach > 0.004) col = mix(col, [120, 97, 72], rim * (0.08 + strength * 0.70));
  // cockled where it dried: a few short puckers, and a little soft unevenness
  const wet = (1 - smooth(reach - 0.004, reach + 0.012, d)) * smooth(0.0, 0.01, reach);
  if (wet > 0) {
    h += noise(x * 85, cy * 85, cz * 85) * 0.55 * wet;
    if (fade === 0) {
      for (const [pa, len, k] of PUCKERS) {
        const across = (Math.atan2(Math.sin(a - pa), Math.cos(a - pa)) * R + noise(x * 60, k * 7, 0) * 0.0025) / 0.0038;
        const along = (1 - smooth(len * 0.3, len, depth)) * Math.exp(-across * across);
        h += along * 3.8;
        col = mul(col, 1 - across * along * 0.19);
      }
    }
  }
  return { col, h };
}

function disc(dx, dy, wet) { // dx, dy in metres from the axis, as seen
  const r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
  let col = mul(PAPER, 0.965 + fbm(dx * 60, dy * 60, wet) * 0.05), h = 0;
  // wound layers: a faint spiral that comes and goes
  const P = 0.0052;
  const q = (r + (a / (Math.PI * 2)) * P + noise(dx * 110, dy * 110, 2) * 0.0009) / P;
  const l = 1 - smooth(0.0004, 0.0017, Math.abs(q - Math.round(q)) * P);
  const ls = clamp(0.65 + noise(dx * 70, dy * 70, 5 + wet) * 0.8);
  col = mul(col, 1 - l * (wet ? 0.07 : 0.11) * ls);
  h -= l * 0.5 * ls;
  col = mul(col, 1 - (1 - smooth(RT, RT + 0.007, r)) * 0.16);
  col = mix(col, YELLOWED, clamp(0.22 + smooth(R - 0.014, R, r) * 0.38 + fbm(dx * 40, dy * 40, 4) * 0.2));
  if (wet) {
    // soaked from below; the top stays dry above one tide edge
    const level = 0.019 + fbm(dx * 48, dy * 20, 3) * 0.015 + noise(dx * 170, dy * 170, 6) * 0.003;
    const d = level - dy;
    const inside = smooth(-0.0015, 0.002, d);
    col = tea(col, inside * clamp(0.70 + fbm(dx * 70, dy * 70, 9) * 0.55));
    const rim = d > 0 ? Math.exp(-((d / 0.0036) ** 2)) : Math.exp(-((d / 0.0011) ** 2));
    col = mix(col, [120, 97, 72], rim * (0.08 + smooth(-0.42, 0.34, fbm(dx * 60, dy * 60, 1)) * 0.70));
    const swell = noise(dx * 110, dy * 110, 2); // the layers have swollen unevenly
    h += swell * 0.6 * inside;
  }
  return { col, h };
}

function tube(x, t) { // t = 0..1 round the tube
  const a = t * Math.PI * 2, cy = Math.sin(a) * RT, cz = Math.cos(a) * RT;
  let col = mul([168, 133, 93], 1 + fbm(x * 70, cy * 70, cz * 70) * 0.09);
  // the spiral joint of the card
  const q = x / 0.075 + t;
  const d = (q - Math.round(q)) * 0.075;
  col = mul(col, 1 - Math.exp(-((d / 0.0016) ** 2)) * 0.2 + Math.exp(-(((d - 0.0028) / 0.0016) ** 2)) * 0.1);
  const wet = smooth(0.03, 0.12, x + fbm(cy * 90, cz * 90, x * 40) * 0.02);
  col = mix(col, [112, 78, 46], wet * 0.55);
  // pale cut edge at the tips, then dark down the bore
  const tip = Math.min(x - TA, TB - x);
  col = mix(col, [200, 170, 128], (1 - smooth(0.001, 0.0032, tip)) * (x > 0 ? 0.45 : 0.75));
  const inward = Math.min(x - X0, X3 - x);
  col = mul(col, 1 - smooth(-0.001, 0.016, inward) * 0.74);
  return { col, h: 0 };
}

// torn along the perforation: small teeth, and at one corner the tear ran off the line
function torn(x, s) {
  const u = (x - X0) / (X3 - X0);
  const q = x / 0.0085;
  const tooth = Math.abs(q - Math.floor(q) - 0.5) * 2;
  let cut = 0.0015 + tooth * 0.0042 * (0.6 + noise(q * 0.7, 0, 3) * 0.6) + fbm(x * 40, 1, 2) * 0.003;
  const stray = 0.24;
  if (u < stray) cut += 0.012 * smooth(0, 0.03, stray - u) + ((stray - u) / stray) * 0.026 + noise(x * 260, 4, 1) * 0.003;
  return SL - cut - s; // negative = gone
}

function paint() {
  const make2d = () => { const c = document.createElement("canvas"); c.width = c.height = T; return c; };
  const cc = make2d(), nc = make2d();
  const cg = cc.getContext("2d"), ng = nc.getContext("2d");
  const img = cg.createImageData(T, T), height = new Float32Array(T * T), region = new Uint8Array(T * T);
  for (let py = 0; py < T; py++) {
    for (let px = 0; px < T; px++) {
      const i = py * T + px, X = px + 0.5, Y = py + 0.5;
      let o = { col: PAPER, h: 0 }, alpha = 255;
      if (px < 256 && py < 330) {
        const x = X0 + ((X - BODY.x) / BODY.w) * (X3 - X0);
        const a = -Math.PI / 2 + STEP / 2 + ((Y - BODY.y) / BODY.h) * Math.PI * 2;
        o = paper(x, a); region[i] = 1;
        o.col = mul(o.col, 1 - smooth(0.55, 1, -Math.sin(a)) * 0.14); // dim underneath
      } else if (px >= 256 && py < 214) {
        const x = X0 + ((X - SHEET.x) / SHEET.w) * (X3 - X0);
        const s = ((Y - SHEET.y) / SHEET.h) * SL;
        o = paper(x, A0 - s / R, Math.max(0, s) * 0.55); region[i] = 2;
        o.col = mul(o.col, 1 - (1 - smooth(0.004, 0.05, s)) * 0.20);
        // yellowed most at the far end, where it has lain in the open
        o.col = mix(o.col, YELLOWED, smooth(SL - 0.07, SL, s + noise(x * 45, s * 45, 8) * 0.014) * 0.5);
        const left = torn(x, s);
        if (left < 0) alpha = 64;
        else if (left < 0.002) o.col = mix(o.col, [212, 209, 197], 0.25);
      } else if (py >= 214 && py < 340 && px >= 256) {
        const w = px < 386 ? 0 : 1;
        o = disc(((X - DISC[w].x) / DR) * R, ((DISC[w].y - Y) / DR) * R, w); region[i] = 3 + w;
      } else if (py >= 332 && py < 452 && px < 256) {
        const x = TA + ((X - TUBE.x) / TUBE.w) * (TB - TA);
        o = tube(x, (Y - TUBE.y) / TUBE.h); region[i] = 5;
      }
      // fine grain, about 2 px across
      const g = 1 + noise(px * 0.62, py * 0.62, 11) * 0.040 + (hash(px, py, 5) - 0.5) * 0.022;
      for (let k = 0; k < 3; k++) img.data[i * 4 + k] = clamp(o.col[k] * g, 0, 255);
      img.data[i * 4 + 3] = alpha;
      height[i] = o.h + noise(px * 0.45, py * 0.45, 21) * 0.18;
    }
  }
  cg.putImageData(img, 0, 0);

  const nim = ng.createImageData(T, T);
  const H = (x, y, i) => {
    const j = clamp(y, 0, T - 1) * T + clamp(x, 0, T - 1);
    return region[j] === region[i] ? height[j] : height[i];
  };
  for (let py = 0; py < T; py++) {
    for (let px = 0; px < T; px++) {
      const i = py * T + px;
      const gx = (H(px + 1, py, i) - H(px - 1, py, i)) * 0.5;
      const gy = (H(px, py - 1, i) - H(px, py + 1, i)) * 0.5; // up on the canvas
      const n = new THREE.Vector3(-gx * 0.75, -gy * 0.75, 1).normalize();
      nim.data.set([(n.x * 0.5 + 0.5) * 255, (n.y * 0.5 + 0.5) * 255, (n.z * 0.5 + 0.5) * 255, 255], i * 4);
    }
  }
  ng.putImageData(nim, 0, 0);

  const map = new THREE.CanvasTexture(cc);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.anisotropy = 8;
  return { map, normalMap };
}

// ---------- geometry ----------
// A part is a list of corners {p, uv, n?}; corners sharing a point are smoothed
function Part() {
  const tris = [];
  return {
    // wind the triangle so that it faces `out`
    tri(a, b, c, out) {
      const n = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
      tris.push(n.dot(out) >= 0 ? [a, b, c] : [a, c, b]);
    },
    quad(a, b, c, d, out) { this.tri(a, b, c, out); this.tri(a, c, d, out); },
    mesh(name, material, flat) {
      const key = (p) => `${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`;
      const sum = new Map(), faces = [];
      for (const t of tris) {
        const n = t[1].p.clone().sub(t[0].p).cross(t[2].p.clone().sub(t[0].p));
        faces.push(n.clone().normalize());
        for (const v of t) sum.set(key(v.p), (sum.get(key(v.p)) || new THREE.Vector3()).add(n));
      }
      const pos = [], nor = [], uv = [];
      tris.forEach((t, i) => {
        for (const v of t) {
          const n = v.n || (flat ? faces[i] : sum.get(key(v.p)).clone().normalize());
          pos.push(v.p.x, v.p.y, v.p.z + SHIFT);
          nor.push(n.x, n.y, n.z);
          uv.push(v.uv[0] / T, 1 - v.uv[1] / T);
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      const m = new THREE.Mesh(g, material);
      m.name = name;
      return m;
    },
  };
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export default function make() {
  const { map, normalMap } = paint();
  const material = new THREE.MeshStandardMaterial({
    map, normalMap, roughness: 0.94, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide,
  });
  const group = new THREE.Group();
  group.name = "paper towel roll";

  const angle = (k) => -Math.PI / 2 + STEP / 2 + k * STEP;

  // outer points of the roll at its three rings
  const ringPoint = (ri, k) => {
    const a = angle(k % N);
    let r = R;
    const x = [X0, XW, X3][ri];
    const onSheet = Math.abs(a - A0) < 0.1; // kept true: the sheet starts on this edge
    if (!onSheet) {
      if (ri === 1) r += [0.0016, -0.0012, 0.0020, -0.0008][(k % N) % 4];
      if (ri === 2) {
        r += [-0.0012, 0.0010, -0.0004, 0.0014][(k % N) % 4];
        r -= 0.0050 * Math.max(0, Math.cos(a - 2.0)) ** 3; // pushed in with the tube
      }
    }
    const y = CY + Math.sin(a) * r;
    return V(x, Math.max(0, y), Math.cos(a) * r);
  };

  // ---- the roll: skin and both end faces ----
  const skin = Part();
  for (let ri = 0; ri < 2; ri++) {
    for (let k = 0; k < N; k++) {
      const c = (i, j) => {
        const p = ringPoint(i, j);
        return { p, uv: [BODY.x + ((p.x - X0) / (X3 - X0)) * BODY.w, BODY.y + (j / N) * BODY.h] };
      };
      const a = angle(k) + STEP / 2;
      skin.quad(c(ri, k), c(ri + 1, k), c(ri + 1, k + 1), c(ri, k + 1), V(0, Math.sin(a), Math.cos(a)));
    }
  }
  const parts = [skin.mesh("skin", material)];

  // ---- the tube: one thin surface, round at one tip and crushed oval at the other ----
  const ta = (k) => V(TA, CY + Math.sin(angle(0) + (k / NT) * Math.PI * 2) * RT, Math.cos(angle(0) + (k / NT) * Math.PI * 2) * RT);
  const tb = (k) => {
    const a = angle(0) + ((k % NT) / NT) * Math.PI * 2, tilt = 0.38;
    const dent = k % NT === 5 ? 0.42 : 1; // the top folded in
    const u = Math.cos(a - tilt) * RT * 1.28, v = Math.sin(a - tilt) * RT * 0.62 * dent;
    const back = [0, 0, 0, 0.0025, 0.0055, 0.0015, 0, 0, 0, 0][k % NT];
    return V(TB - back, CY - 0.0025 + u * Math.sin(tilt) + v * Math.cos(tilt), u * Math.cos(tilt) - v * Math.sin(tilt));
  };
  const bore = Part();
  for (let k = 0; k < NT; k++) {
    const c = (p, j) => ({ p, uv: [TUBE.x + ((p.x - TA) / (TB - TA)) * TUBE.w, TUBE.y + (j / NT) * TUBE.h] });
    const out = ta(k).add(ta(k + 1)).sub(V(2 * TA, 2 * CY, 0));
    bore.quad(c(ta(k), k), c(tb(k), k), c(tb(k + 1), k + 1), c(ta(k + 1), k + 1), out);
  }
  parts.push(bore.mesh("tube", material));

  // ---- end faces: ring between the paper and the tube ----
  const ends = Part();
  for (const [wet, x, ri] of [[0, X0, 0], [1, X3, 2]]) {
    const out = V(wet ? 1 : -1, 0, 0);
    const corner = (p) => ({
      p, n: out,
      uv: [DISC[wet].x + ((wet ? -p.z : p.z) / R) * DR, DISC[wet].y - ((p.y - CY) / R) * DR],
    });
    const inner = (k) => ta(k % NT).lerp(tb(k % NT), (x - TA) / (TB - TA)).setX(x);
    // zip the 14-sided rim to the 10-sided hole, in order of angle
    let i = 0, j = 0;
    while (i < N || j < NT) {
      if (j >= NT || (i < N && (i + 1) / N <= (j + 1) / NT)) {
        ends.tri(corner(ringPoint(ri, i)), corner(ringPoint(ri, i + 1)), corner(inner(j)), out);
        i++;
      } else {
        ends.tri(corner(ringPoint(ri, i)), corner(inner(j + 1)), corner(inner(j)), out);
        j++;
      }
    }
  }
  parts.push(ends.mesh("ends", material, true));
  const roll = new THREE.Mesh(mergeGeometries(parts.map((m) => m.geometry)), material);
  roll.name = "roll";
  group.add(roll);

  // ---- the loose sheet ----
  const sheet = Part();
  const sc = (i, c) => ({
    p: V(SX[c] + skew(i), PATH[i][c][1], PATH[i][c][0]),
    uv: [SHEET.x + ((SX[c] - X0) / (X3 - X0)) * SHEET.w, SHEET.y + (ARC[c][i] / ARC[c][PATH.length - 1]) * SHEET.h],
  });
  for (let i = 0; i < PATH.length - 1; i++) {
    for (let c = 0; c < 2; c++) {
      const dz = PATH[i + 1][c][0] - PATH[i][c][0], dy = PATH[i + 1][c][1] - PATH[i][c][1];
      // the outer face stays on the same side all the way round the curl
      sheet.quad(sc(i, c), sc(i + 1, c), sc(i + 1, c + 1), sc(i, c + 1), V(0, dz, -dy));
    }
  }
  group.add(sheet.mesh("sheet", material));

  return group;
}
