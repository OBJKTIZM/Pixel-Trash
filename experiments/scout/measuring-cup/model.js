// A one-pint glass measuring jug, left in the cupboard. Units in metres; built in millimetres.
import * as THREE from "three";

const MM = 0.001;
const SHIFT = -14; // puts the origin under the middle of spout-to-handle
const TEX = 512, WALL_H = 384;
const D = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// ---- profile of the jug (y, radius) ----
const R0 = { y: 0, r: 43.5 }, R1 = { y: 5, r: 47 }, R2 = { y: 96, r: 52 };
const A = { y: 115.5, r: 55 }, B = { y: 119.3, r: 53.6 }, C = { y: 116.8, r: 50.4 };
const RINGS = [R0, R1, R2, A, B, C];
const S = [0];
for (let i = 1; i < RINGS.length; i++) S.push(S[i - 1] + Math.hypot(RINGS[i].y - RINGS[i - 1].y, RINGS[i].r - RINGS[i - 1].r));
const K = WALL_H / S[S.length - 1]; // texture rows per mm
const wallR = (y) => y < R1.y ? lerp(R0.r, R1.r, y / R1.y)
  : y < R2.y ? lerp(R1.r, R2.r, (y - R1.y) / (R2.y - R1.y))
  : lerp(R2.r, A.r, (y - R2.y) / (A.y - R2.y));
// arc length up the outside for a height
const sOfY = (y) => y < R1.y ? lerp(S[0], S[1], y / R1.y)
  : y < R2.y ? lerp(S[1], S[2], (y - R1.y) / (R2.y - R1.y))
  : lerp(S[2], S[3], (y - R2.y) / (A.y - R2.y));

// angle -> texture column. The front quarter gets the most pixels. Seam at the back.
const UK = [[-101.25, 512], [45, 366], [135, 146], [258.75, 0]];
const pxOfDeg = (d) => {
  for (let i = 1; i < UK.length; i++) if (d <= UK[i][0]) return lerp(UK[i - 1][1], UK[i][1], (d - UK[i - 1][0]) / (UK[i][0] - UK[i - 1][0]));
  return 0;
};
const degOfPx = (p) => {
  for (let i = 1; i < UK.length; i++) if (p >= UK[i][1]) return lerp(UK[i - 1][0], UK[i][0], (p - UK[i - 1][1]) / (UK[i][1] - UK[i - 1][1]));
  return 258.75;
};
const uv = (px, py) => [px / TEX, 1 - py / TEX];

// ---- noise ----
function hash(x, y, z) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return lerp(lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.15;

// ---- texture ----
const GLASS = [186, 201, 193], THICK = [153, 176, 164], HAZE = [226, 226, 216], STAIN = [128, 90, 48], RED = [146, 66, 50];

// straight-alpha "over"
function over(p, col, a) {
  const out = a + p[3] * (1 - a);
  if (out <= 0) return;
  for (let i = 0; i < 3; i++) p[i] = (col[i] * a + p[i] * p[3] * (1 - a)) / out;
  p[3] = out;
}

function drawMarks() {
  const c = document.createElement("canvas");
  c.width = TEX; c.height = WALL_H;
  const g = c.getContext("2d");
  const kx = 220 / (51.5 * Math.PI / 2); // columns per mm on the front
  g.fillStyle = "#000";
  const py = (y) => WALL_H - sOfY(y) * K;
  const bar = (x0, x1, y, t) => g.fillRect(256 + x0 * kx, py(y) - t * K / 2, (x1 - x0) * kx, t * K);
  const text = (s, x, y, size, align) => {
    g.save();
    g.translate(256 + x * kx, py(y));
    g.scale(kx, K);
    g.font = `bold ${size}px Arial, Helvetica, sans-serif`;
    g.textAlign = align; g.textBaseline = "middle";
    g.fillText(s, 0, 0);
    g.restore();
  };
  const levels = [[27, "\u00bc", "5"], [46.5, "\u00bd", "10"], [66, "\u00be", "15"], [85, "1", "20"]];
  for (const [y, p, oz] of levels) {
    bar(-7.5, 7.5, y, 1.5);
    text(p, -11, y, p === "1" ? 11 : 12, "right");
    text(oz, 11, y, 9, "left");
  }
  for (const y of [36.7, 56.2, 75.5]) bar(-4, 4, y, 1.1);
  text("PINT", -16, 97, 8, "center");
  text("FL OZ", 17, 97, 7, "center");
  return g.getImageData(0, 0, TEX, WALL_H).data;
}

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d");
  const img = g.createImageData(TEX, TEX);
  const marks = drawMarks();
  const put = (x, y, p) => {
    const i = (y * TEX + x) * 4;
    img.data[i] = p[0]; img.data[i + 1] = p[1]; img.data[i + 2] = p[2]; img.data[i + 3] = clamp(p[3]) * 255;
  };
  // fine grain and slow unevenness, shared by all the glass
  const glass = (x, y, z, a, col = GLASS) => {
    const fine = hash(x * 2.3, y * 2.3, z * 2.3) - 0.5;
    const slow = fbm(x / 17 + 3, y / 23, z / 17) - 0.5;
    return [col[0] + fine * 12 + slow * 14, col[1] + fine * 12 + slow * 12, col[2] + fine * 12 + slow * 10,
      a * (1 + slow * 0.55 + fine * 0.16)];
  };

  // the wall: rows run up the outside, over the lip
  for (let py = 0; py < WALL_H; py++) {
    const s = (WALL_H - py - 0.5) / K;
    let y, lip = 0;
    if (s < S[1]) y = lerp(R0.y, R1.y, s / S[1]);
    else if (s < S[2]) y = lerp(R1.y, R2.y, (s - S[1]) / (S[2] - S[1]));
    else if (s < S[3]) y = lerp(R2.y, A.y, (s - S[2]) / (S[3] - S[2]));
    else { y = 118; lip = 1; }
    for (let px = 0; px < TEX; px++) {
      const t = degOfPx(px + 0.5) * D, x = Math.cos(t) * 50, z = Math.sin(t) * 50;
      const p = glass(x, y, z, 0.15);
      // thick foot and heavier lip
      if (y < 9) over(p, THICK, 0.45 * (1 - smooth(4, 9, y)));
      if (lip) over(p, [186, 208, 197], 0.3);
      else if (y > 110) over(p, THICK, 0.16 * smooth(110, 115, y));

      // cloudy haze, heavy low down, its top edge soft and uneven
      const top = 30 + (fbm(x / 19, 5.3, z / 19) - 0.5) * 30 + (fbm(x / 6, y / 6, z / 6) - 0.5) * 13;
      const haze = (1 - smooth(top - 13, top + 7, y)) * smooth(1, 8, y);
      if (haze > 0) {
        const cloud = smooth(0.25, 0.75, fbm(x / 11 + 9, y / 8, z / 11));
        const fine = fbm(x / 2.2, y / 2.2, z / 2.2) - 0.5;
        over(p, HAZE, clamp(haze * (0.3 + cloud * 0.32 + fine * 0.2)));
      }
      // one brown stain line a third up, with a faint wash below
      const line = 40.5 + (fbm(x / 26, 1.7, z / 26) - 0.5) * 5 + (noise(x / 4, 8.1, z / 4) - 0.5) * 1.3;
      const d = y - line;
      const strength = 0.2 + smooth(0.3, 0.68, fbm(x / 21 + 40, 2.2, z / 21)) * 0.8;
      const dab = fbm(x / 2.4, y / 2.4, z / 2.4);
      const core = Math.exp(-Math.pow(d / (d > 0 ? 0.9 : 1.9), 2)) * strength * (0.55 + dab * 0.9);
      if (core > 0.01) over(p, STAIN, clamp(core * 0.82));
      if (d < 0 && d > -17) over(p, [158, 124, 78], clamp((1 - smooth(0, 17, -d)) * 0.3 * (0.35 + fbm(x / 5, y / 9, z / 5)) * strength));

      // the red marks: about half rubbed away, in soft patches
      const m = marks[(py * TEX + px) * 4 + 3] / 255;
      if (m > 0) {
        const ax = Math.cos(t) * 51.5; // across the front, left is negative (+x is to the right)
        let keep = smooth(0.37, 0.55, fbm(ax / 9 + 2.7, y / 8 + 1.1, 4.4));
        // the side by the fl oz and the foot have had the most scrubbing
        keep *= 1 - 0.85 * smooth(3, 14, ax) * (1 - smooth(68, 84, y));
        keep *= 0.25 + 0.75 * smooth(26, 50, y);
        if (y > 80 && ax < 6) keep = Math.max(keep, 0.85); // the pint line survived
        if (y > 92) keep = Math.max(keep, 0.5);
        const speck = fbm(ax / 1.3, y / 1.3, 9);
        const a = m * clamp(keep * (0.72 + speck * 0.55) + 0.07);
        const fade = (fbm(ax / 7, y / 7, 12) - 0.5) * 36;
        over(p, [RED[0] + fade, RED[1] + fade * 0.8, RED[2] + fade * 0.6], a * 0.96);
      }
      put(px, py, p);
    }
  }

  // the hairline crack, down from the bottom of the bite, thinning to nothing
  const path = [[35, 103.8], [35.5, 96], [35.7, 89], [36.8, 81], [37.4, 76], [38.8, 70]];
  const at = (d, y) => [pxOfDeg(d), WALL_H - sOfY(y) * K];
  g.putImageData(img, 0, 0);
  for (const [col, off, w] of [["rgba(88,106,97,", 0, 1.5], ["rgba(244,248,240,", 1.3, 1.6]]) {
    for (let i = 0; i < path.length - 1; i++) {
      for (let j = 0; j < 8; j++) {
        const f = (i + j / 8) / (path.length - 1), a = at(...path[i]), b = at(...path[i + 1]);
        g.strokeStyle = col + (0.85 - f * 0.55) + ")";
        g.lineWidth = w * (1 - f) + 0.25;
        g.beginPath();
        g.moveTo(lerp(a[0], b[0], j / 8) + off, lerp(a[1], b[1], j / 8));
        g.lineTo(lerp(a[0], b[0], (j + 1) / 8) + off, lerp(a[1], b[1], (j + 1) / 8));
        g.stroke();
      }
    }
  }
  const done = g.getImageData(0, 0, TEX, TEX);
  img.data.set(done.data);

  // base (0..128), handle (128..384), broken edge (384..512)
  for (let py = WALL_H; py < TEX; py++) {
    for (let px = 0; px < TEX; px++) {
      let p;
      if (px < 128) {
        const x = (px - 64) / 64 * 44, z = (py - 448) / 64 * 44, r = Math.hypot(x, z);
        p = glass(x, 1, z, 0.2, THICK);
        over(p, THICK, 0.3 * smooth(33, 42, r));
        over(p, HAZE, 0.22 * smooth(0.35, 0.75, fbm(x / 12, 3, z / 12)));
      } else if (px < 384) {
        const along = (px - 128) / 256, around = (py - WALL_H) / 128 * Math.PI * 2;
        const x = 70 + along * 140, y = Math.cos(around) * 7, z = Math.sin(around) * 7;
        p = glass(x, y, z, 0.19);
        over(p, THICK, 0.16);
        // grime gathered at the two joins, more at the low one
        const grime = Math.max((1 - smooth(0.02, 0.2, along)) * 0.35, smooth(0.6, 1, along) * 0.75);
        over(p, HAZE, grime * 0.55 * (0.3 + fbm(x / 5, y / 5, z / 5)));
        over(p, STAIN, smooth(0.78, 1, along) * 0.2 * smooth(0.3, 0.75, fbm(x / 6, y / 6, z / 6)));
      } else {
        p = glass(px / 3, py / 3, 0, 0.8, [218, 234, 224]);
      }
      put(px, py, p);
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.name = "jug-glass";
  return tex;
}

// ---- geometry ----
// triangles with a smoothing group; normals are averaged inside a group
function builder() {
  const tris = [];
  const tri = (group, a, b, c) => {
    const ab = new THREE.Vector3().subVectors(b.p, a.p), ac = new THREE.Vector3().subVectors(c.p, a.p);
    const n = ab.cross(ac);
    if (n.length() < 1e-3) return; // collapsed at the bite
    tris.push({ group, v: [a, b, c], n });
  };
  const geometry = () => {
    const key = (g, p) => `${g}|${p.x.toFixed(2)}|${p.y.toFixed(2)}|${p.z.toFixed(2)}`;
    const sum = new Map();
    for (const t of tris) for (const v of t.v) {
      const k = key(t.group, v.p);
      if (!sum.has(k)) sum.set(k, new THREE.Vector3());
      sum.get(k).add(t.n);
    }
    const pos = [], nor = [], tex = [];
    for (const t of tris) for (const v of t.v) {
      const n = sum.get(key(t.group, v.p)).clone().normalize();
      pos.push((v.p.x + SHIFT) * MM, v.p.y * MM, v.p.z * MM);
      nor.push(n.x, n.y, n.z);
      tex.push(...v.uv);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(tex, 2));
    return geo;
  };
  return { tri, geometry };
}

const polar = (deg, r, y) => new THREE.Vector3(Math.cos(deg * D) * r, y, Math.sin(deg * D) * r);

function jugGeometry() {
  // the seam is at the back; 180 is the spout, flat facets face the front and the handle
  const degs = [-101.25, -78.75, -56.25, -33.75, -11.25, 11.25, 27, 35, 42, 56.25, 78.75, 101.25, 123.75, 146.25,
    168.75, 180, 191.25, 213.75, 236.25, 258.75];
  const BITE = { 27: 108, 35: 103.8 };
  // the pouring lip: the tip drawn out, its neighbours following a little
  const LIP = { 180: [0, 0, 0.6, 7.6, 9, 8.4], 168.75: [0, 0, 0.2, 1.8, 2.2, 2], 191.25: [0, 0, 0.2, 1.8, 2.2, 2] };
  const RISE = [0, 0, 0, 0.3, 0.7, 1.5];
  const columns = degs.map((d) => RINGS.map((ring, i) => {
    if (BITE[d] && i >= 3) {
      const y = BITE[d];
      return { p: polar(d, wallR(y), y), uv: uv(pxOfDeg(d), WALL_H - sOfY(y) * K) };
    }
    const r = ring.r + (LIP[d]?.[i] ?? 0), y = ring.y + (d === 180 ? RISE[i] : 0);
    return { p: polar(d, r, y), uv: uv(pxOfDeg(d), clamp(WALL_H - S[i] * K, 0.5, WALL_H - 0.5)) };
  }));

  const { tri, geometry } = builder();
  const edgeUv = (p, u, v) => ({ p, uv: uv(400 + u * 90, 400 + v * 90) });
  for (let j = 0; j < degs.length - 1; j++) {
    const L = columns[j], M = columns[j + 1];
    const broken = BITE[degs[j]] || BITE[degs[j + 1]];
    for (let i = 0; i < RINGS.length - 1; i++) {
      const group = i < 2 ? i + 1 : 3;
      if (broken && i === 4) continue; // made below as the pale broken face
      tri(group, L[i], L[i + 1], M[i + 1]);
      tri(group, L[i], M[i + 1], M[i]);
    }
  }
  // the bite: a pale, thick edge where the rim broke away
  const col = (d) => columns[degs.indexOf(d)];
  const outer = [col(11.25)[4].p, col(27)[4].p, col(35)[4].p, col(42)[4].p];
  const inner = [col(11.25)[5].p, polar(27, wallR(BITE[27]) - 3.6, BITE[27] - 0.6),
    polar(35, wallR(BITE[35]) - 3.6, BITE[35] - 0.3), col(42)[5].p];
  for (let i = 0; i < 3; i++) {
    const a = edgeUv(outer[i], i / 3, 0), b = edgeUv(inner[i], i / 3, 1);
    const c = edgeUv(inner[i + 1], (i + 1) / 3, 1), d = edgeUv(outer[i + 1], (i + 1) / 3, 0);
    // wound to face up and out of the break
    tri(4 + i, a, c, d);
    tri(4 + i, a, b, c);
  }
  // the bottom it stands on
  const base = degs.slice(0, -1).map((d, j) => {
    const p = columns[j][0].p;
    return { p, uv: uv(64 + p.x / 44 * 62, 448 + p.z / 44 * 62) };
  });
  const punt = { p: new THREE.Vector3(0, 2.2, 0), uv: uv(64, 448) };
  for (let j = 0; j < base.length; j++) tri(0, punt, base[j], base[(j + 1) % base.length]);
  return geometry();
}

function handleGeometry() {
  // centre line of the D, in the x-y plane: [x, y, half thickness, half width]
  const path = [
    [null, 104, 7.6, 9.8], [68, 107.5, 6.2, 8.4], [81.5, 100.5, 6.1, 8.6], [85, 80, 6.1, 8.8],
    [80, 54.5, 6, 8.4], [67, 37, 5.9, 8.2], [null, 29.5, 7.4, 9.6],
  ];
  const SIDES = 6;
  const face = (y) => wallR(y) * Math.cos(11.25 * D); // the flat facet the handle grows from
  const rings = path.map(([x, y, a, b], i) => {
    const end = x === null;
    const px = (j) => path[j][0] === null ? face(path[j][1]) : path[j][0];
    const i0 = Math.max(0, i - 1), i1 = Math.min(path.length - 1, i + 1);
    const t = new THREE.Vector2(px(i1) - px(i0), path[i1][1] - path[i0][1]).normalize();
    const n = new THREE.Vector2(-t.y, t.x); // in the plane, toward the outside of the D
    const along = i / (path.length - 1);
    return Array.from({ length: SIDES + 1 }, (_, k) => {
      const q = (k % SIDES) / SIDES * Math.PI * 2;
      const u = Math.cos(q) * a, z = Math.sin(q) * b;
      let p;
      if (end) {
        const yy = y + u * (i === 0 ? 1 : 1.05);
        p = new THREE.Vector3(face(yy), yy, z); // sits right on the glass
      } else p = new THREE.Vector3(x + n.x * u, y + n.y * u, z);
      return { p, uv: uv(130 + along * 252, WALL_H + 2 + (k / SIDES) * 124) };
    });
  });
  const { tri, geometry } = builder();
  // weld the wrap-around so smoothing has no seam (positions match exactly)
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < SIDES; k++) {
      const a = rings[i][k], b = rings[i][k + 1], c = rings[i + 1][k + 1], d = rings[i + 1][k];
      tri(1, a, b, c);
      tri(1, a, c, d);
    }
  }
  return geometry();
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({
    map: makeTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide,
    roughness: 0.14, metalness: 0,
  });
  material.name = "old clear glass";
  const group = new THREE.Group();
  group.name = "measuring cup";
  const jug = new THREE.Mesh(jugGeometry(), material);
  jug.name = "jug";
  const handle = new THREE.Mesh(handleGeometry(), material);
  handle.name = "handle";
  group.add(jug, handle);
  return group;
}
