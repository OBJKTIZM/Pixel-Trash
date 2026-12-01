/* One can generator, shared by four examples. Parameters in, one mesh with one material out.

   buildCan(params)        a THREE.Group at real size in metres, base at y = 0
   buildGeometry(params)   only its shape (fast: no label is painted)
   profileOf(params)       the outline that is turned around the axis, in metres
   PRESETS                 drink, fish and food: the same generator with different parameters

   Lengths in params are in millimetres. Every random choice comes from `seed`, with a separate
   number stream per use, so adding a dent never changes the label. */
import * as THREE from "three";

export const DEFAULTS = {
  diameter: 66, height: 115, stretch: [0, 0],   // stretch adds straight sides: [wide, deep]
  sides: 16, rings: 4,
  neckIn: 5.5, neckHigh: 13, footIn: 7, footHigh: 9, baseDome: 9, baseSeam: false,
  rimHigh: 2.6, rimOut: 1.2, rimWide: 1.8, lidDrop: 5.5, lidRise: 2.5,
  ribs: 0, ribDepth: 1.4,
  open: false, hole: false, tab: "none",
  label: "drink", brand: "ZINDARO", hue: 16, torn: 0,
  seed: 1, dents: 0, crush: 0,
};
export const PRESETS = {
  drink: { hole: true, tab: "stay" },
  fish: {
    diameter: 44, height: 25, stretch: [62, 18], sides: 20, rings: 1, neckIn: 0, neckHigh: 0, footIn: 3, footHigh: 3.5, baseDome: 0.8,
    rimHigh: 2.6, rimOut: 1.6, lidDrop: 2.8, lidRise: 0.9, tab: "ring", label: "fish", brand: "GULLMARSH", hue: 212,
  },
  food: {
    diameter: 74, height: 108, sides: 14, neckIn: 0, neckHigh: 0, footIn: 0, footHigh: 0, baseDome: 0, baseSeam: true,
    rimHigh: 3.2, rimOut: 1.6, lidDrop: 4, ribs: 4, ribDepth: 2.2, open: true, label: "food", brand: "HOBBENFELD", hue: 150, torn: 0.3,
  },
};
export const canParams = (...changes) => Object.assign({}, DEFAULTS, ...changes);

// A repeatable stream of numbers from 0 to 1 for one seed and one use (mulberry32).
export function random(seed, use = "") {
  let a = Math.imul(seed + 1, 0x9e3779b1);
  for (const ch of use) a = Math.imul(a ^ ch.charCodeAt(0), 0x01000193);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* The outline, from the middle of the base, up the outside, over the rim and in to the middle of the lid.
   Each point: r and y in metres, s (0 = moves with the base, 1 = with the top, between = wall),
   hard (crisp edge here), part (what the band after this point is painted with). */
function outline(p) {
  const mm = 0.001, R = (p.diameter / 2) * mm, H = p.height * mm, rimH = p.rimHigh * mm;
  const pts = [];
  const add = (r, y, s, part, hard = false) => pts.push({ r: Math.max(0, r), y, s, part, hard });
  const rimIn = (r) => r + (p.rimOut - p.rimWide) * mm;

  // Base
  const bottom = p.baseSeam ? rimH : p.footHigh * mm;
  if (p.baseSeam) {
    const out = R + p.rimOut * mm, up = p.lidDrop * mm * 0.7;
    add(0, up, 0, "base");
    add(rimIn(R), up, 0, "metal", true);
    add(rimIn(R), 0, 0, "metal", true);
    add(out, 0, 0, "metal", true);
    add(out, rimH, 0, "metal", true);
  } else {
    const foot = R - p.footIn * mm, dome = p.baseDome * mm;
    add(0, dome, 0, "base");
    add(foot - 0.0016, 0, 0, "metal", true);
    add(foot, 0.0006, 0, p.label === "drink" ? "wall" : "metal", true);
  }

  // Wall
  const neckTop = H - rimH, top = neckTop - p.neckHigh * mm, span = top - bottom;
  const rows = [];
  if (p.ribs) {
    const a = 0.12, n = p.ribs * 2;
    rows.push([0, R]);
    for (let i = 0; i <= n; i++) rows.push([a + (1 - 2 * a) * (i / n), i % 2 ? R - p.ribDepth * mm : R]);
    rows.push([1, R]);
  } else {
    for (let i = 0; i <= p.rings; i++) rows.push([i / p.rings, R]);
  }
  for (const [s, r] of rows) add(r, bottom + span * s, s, "wall", s === 0 && p.baseSeam);
  pts.at(-1).part = p.neckHigh ? "wall" : "metal";
  if (!p.neckHigh) pts.at(-1).hard = true;

  // Rim
  const neck = R - p.neckIn * mm, out = neck + p.rimOut * mm, inner = rimIn(neck);
  if (p.neckHigh) {
    add(neck + p.neckIn * mm * 0.3, top + p.neckHigh * mm * 0.62, 1, "wall");
    add(neck, neckTop, 1, "metal", true);
  }
  add(out, neckTop + 0.0004, 1, "metal", true);
  add(out, H, 1, "metal", true);
  add(inner, H, 1, p.open ? "inside" : "metal", true);

  // Lid, or the hollow inside
  if (p.open) {
    const floor = p.baseSeam ? p.lidDrop * mm * 0.7 + 0.0004 : Math.max(p.baseDome * mm, 0.001) + 0.0004;
    const wall = inner - (p.ribs ? p.ribDepth * mm : 0);
    for (const i of [0.5]) add(wall, bottom + span * i, i, "inside");
    add(wall, floor, 0, "floor", true);
    add(0, floor, 0, "floor");
  } else {
    const low = H - p.lidDrop * mm;
    add(inner - 0.0006, low, 1, p.lidRise > 1.5 ? "metal" : "lid", true);
    if (p.lidRise > 1.5) {
      add(inner - 0.0036, low + p.lidRise * mm, 1, "lid", true);
    } else add(inner - 0.004, low + p.lidRise * mm, 1, "lid");
    add(0, low + p.lidRise * mm, 1, "lid");
  }
  return pts;
}
function wallSpan(pts) {
  const ys = pts.flatMap((q, i) => (q.part === "wall" ? [q.y, pts[i + 1].y] : []));
  return [Math.min(...ys), Math.max(...ys)];
}
export const profileOf = (params) => outline(canParams(params)).map(({ r, y }) => [r, y]);

/* Columns around the can. Round cans turn around a point. Stretched ones turn around the four
   corners of a rectangle, which leaves straight sides between them. */
const START = -Math.PI / 2 - 0.5;      // puts the label's first brand where viewers start looking
function columnsOf(p) {
  const R = p.diameter / 2000, ex = p.stretch[0] / 2000, ez = p.stretch[1] / 2000;
  if (!ex && !ez) {
    const list = [];
    for (let i = 0; i <= p.sides; i++) { const a = START + (i / p.sides) * Math.PI * 2; list.push({ a, x: 0, z: 0, u: i / p.sides }); }
    return { list, perimeter: 2 * Math.PI * R, ex, ez, R };
  }
  const m = Math.max(1, Math.round(p.sides / 4)), list = [], perimeter = 2 * Math.PI * R + 4 * (ex + ez);
  let arc = 0;
  for (const [k, [sx, sz]] of [[-1, 1], [1, 1], [1, -1], [-1, -1]].entries()) {
    for (let i = 0; i <= m; i++) {
      list.push({ a: -Math.PI / 2 + (k + i / m) * (Math.PI / 2), x: sx * ex, z: sz * ez, u: arc / perimeter });
      if (i < m) arc += (R * Math.PI) / 2 / m;
    }
    arc += 2 * (k % 2 ? ez : ex);
  }
  list.push({ ...list[0], u: 1 });
  return { list, perimeter, ex, ez, R };
}

// Seeded damage. Depends only on a point's undamaged position, so shared edges stay closed.
function damage(p, cols) {
  const { R, ex, ez } = cols, H = p.height / 1000;
  const dentRnd = random(p.seed, "dents"), dents = [];
  for (let i = 0; i < p.dents; i++) {
    const a = dentRnd() * Math.PI * 2, y = H * (0.28 + dentRnd() * 0.44), size = R * (0.95 + dentRnd() * 0.45), depth = R * (0.16 + dentRnd() * 0.16);
    const nx = Math.sin(a), nz = Math.cos(a);
    dents.push({ nx, nz, size, depth, x: Math.sign(nx) * ex + nx * R, y, z: Math.sign(nz) * ez + nz * R });
  }
  const rnd = random(p.seed, "crush");
  const c = p.crush, lobes = p.sides >= 12 ? 3 : Math.max(2, Math.floor(p.sides / 2));
  const phase = (rnd() - 0.5) * 0.8, side = rnd() * Math.PI * 2, worst = rnd() * Math.PI * 2, folds = p.ribs ? 3 : Math.max(2, p.rings);
  const lx = Math.sin(side), lz = Math.cos(side);
  return (v, a, s) => {
    const soft = Math.sqrt(Math.max(0, Math.sin(Math.PI * s)));
    let { x, y, z } = v;
    for (const d of dents) {
      const far = Math.hypot(x - d.x, y - d.y, z - d.z) / d.size;
      if (far >= 1) continue;
      const push = d.depth * (1 - far * far) ** 1.5 * soft;
      x -= d.nx * push; z -= d.nz * push;
    }
    if (c) {
      const wave = Math.cos(lobes * (a - START) + phase) * Math.cos(folds * Math.PI * s);
      const more = 0.62 + 0.38 * Math.cos(a - worst);      // one side folds harder than the other
      const bulge = c * R * soft * (wave * 0.72 - 0.26) * more;
      x += Math.sin(a) * bulge; z += Math.cos(a) * bulge;
      const along = x * lx + z * lz;
      y -= c * H * s + along * c * 0.55 * s;
      x += lx * c * R * 0.55 * s; z += lz * c * R * 0.55 * s;
    }
    return new THREE.Vector3(x, y, z);
  };
}

// Where each part sits on the 1024 texture: x, y, width, height, from the top left.
const SIZE = 1024;
const AREA = { wall: [0, 0, 1024, 512], lid: [4, 524, 496, 496], metal: [512, 524, 508, 236], tab: [516, 776, 112, 112], inside: [644, 772, 376, 248] };
AREA.base = AREA.metal; AREA.floor = AREA.inside;
const PAD = 3;
const toUV = (part, u, v) => { const [x, y, w, h] = AREA[part]; const px = part === "wall" ? 0 : PAD; return [(x + px + u * (w - 2 * px)) / SIZE, 1 - (y + PAD + (1 - v) * (h - 2 * PAD)) / SIZE]; };

export function buildGeometry(params) {
  const p = canParams(params), pts = outline(p), cols = columnsOf(p), n = cols.list.length - 1;
  const harm = damage(p, cols), H = p.height / 1000;
  const [lo, hi] = wallSpan(pts);
  const reach = [cols.ex + cols.R, cols.ez + cols.R], wide = Math.max(...reach);
  const pos = [], uv = [], keys = [], index = [];
  let group = 0;

  const place = (pt, col) => {
    const flat = pt.r === 0;
    const v = { x: flat ? 0 : col.x + Math.sin(col.a) * pt.r, y: pt.y, z: flat ? 0 : col.z + Math.cos(col.a) * pt.r };
    return [harm(v, col.a, pt.s), v];
  };
  const vertex = (at, [u, v], key) => { pos.push(at.x, at.y, at.z); uv.push(u, v); keys.push(key); return pos.length / 3 - 1; };
  const planar = (part, v) => toUV(part, 0.5 + v.x / (2 * wide), 0.5 - v.z / (2 * wide));
  const ring = (pt, part, g) => cols.list.map((col, i) => {
    const [at, v] = place(pt, col);
    const t = part === "wall" ? toUV("wall", col.u, (pt.y - lo) / (hi - lo))
      : part === "metal" || part === "inside" ? toUV(part, col.u, Math.min(1, Math.max(0, pt.y / H)))
      : planar(part, v);
    return vertex(at, t, `${g}:${i % n}`);
  });
  const tri = (a, b, c) => index.push(a, b, c);

  let above = null;                       // the ring that ended the previous band
  for (let j = 0; j < pts.length - 1; j++) {
    const a = pts[j], b = pts[j + 1], part = a.part;
    if (a.hard) group++;
    if (a.r === 0 || b.r === 0) {
      const [at, v] = place(a.r ? b : a, cols.list[0]);
      const edge = a.r ? ring(a, part, `${group}:${j}`) : ring(b, part, `${group}:${j + 1}`);
      const mid = vertex(at, planar(part, v), `tip${j}`);
      for (let i = 0; i < n; i++) a.r ? tri(edge[i], edge[i + 1], mid) : tri(mid, edge[i + 1], edge[i]);
      above = a.r ? null : { part, ids: edge };
      continue;
    }
    const low = above && above.part === part && !a.hard ? above.ids : ring(a, part, `${group}:${j}`);
    const high = ring(b, part, `${group}:${j + 1}`);
    for (let i = 0; i < n; i++) { tri(low[i], low[i + 1], high[i + 1]); tri(low[i], high[i + 1], high[i]); }
    above = { part, ids: high };
  }

  // Extra flat pieces: a pull tab, and the lid left bent up on an opened tin.
  const polygon = (points, part, uvs, name) => {
    const ids = points.map((q, i) => vertex(q, uvs[i], `${name}:${i}`));
    for (let i = 2; i < ids.length; i++) tri(ids[0], ids[i - 1], ids[i]);
  };
  const lift = (v) => harm(v, 0, 1);
  if (p.tab !== "none" && !p.open) {
    const ringTab = p.tab === "ring", deck = H - (p.lidDrop - p.lidRise) / 1000 + 0.0004;
    const k = Math.min(1, (reach[0] - 0.006) / 0.026), L = (ringTab ? 0.0125 : 0.0115) * k, W = (ringTab ? 0.0095 : 0.0078) * k, th = 0.0013;
    // Stay tabs sit in the middle and point at the mouth. Ring pulls lie along one end.
    const cx = ringTab ? reach[0] - L - 0.007 : 0, cz = ringTab ? 0 : -0.0035 * k;
    const tabShape = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, nose = 1 - 0.22 * Math.max(0, Math.cos(a));
      const along = Math.cos(a) * L, across = Math.sin(a) * W * nose;
      tabShape.push(ringTab ? { x: cx - along, z: cz + across, u: along, w: across } : { x: cx + across, z: cz + along, u: along, w: across });
    }
    const uvs = tabShape.map((q) => toUV("tab", 0.5 + q.w / (2.2 * W), 0.5 - q.u / (2.2 * L)));
    const tilt = (q) => (ringTab ? 0.0012 : 0.0006) * (1 - q.u / L);
    const topFace = tabShape.map((q) => lift({ x: q.x, y: deck + th + tilt(q), z: q.z }));
    const under = tabShape.map((q) => lift({ x: q.x, y: deck + tilt(q), z: q.z }));
    const area = tabShape.reduce((t, q, i) => { const r = tabShape[(i + 1) % 10]; return t + (q.z * r.x - q.x * r.z); }, 0);
    const order = area > 0 ? [...tabShape.keys()] : [...tabShape.keys()].reverse();
    polygon(order.map((i) => topFace[i]), "tab", order.map((i) => uvs[i]), "tab");
    const side = order.map((i) => [topFace[i], under[i], toUV("metal", 0.1 + i * 0.02, 0.5)]);
    const ids = side.map(([t, b, q], i) => [vertex(t, q, `side:${i}`), vertex(b, q, `side:${i}`)]);
    ids.forEach(([t, b], i) => { const [t2, b2] = ids[(i + 1) % ids.length]; tri(b, b2, t2); tri(b, t2, t); });
  }
  if (p.open) {
    const jag = random(p.seed, "lid"), rad = cols.R - (p.neckIn + p.rimWide - p.rimOut + 0.6) / 1000, turn = 2.95, up = 1.95;
    const hx = Math.sin(turn), hz = Math.cos(turn), m = Math.max(8, Math.min(16, p.sides));
    const lid = [];
    const cut = [[0, -0.24], [0, 0.24]];      // the uncut strip it bends on
    for (let i = 1; i < m; i++) { const a = (i / m) * Math.PI * 2, r = 1 - jag() * 0.05; cut.push([1 - Math.cos(a) * r, Math.sin(a) * r]); }
    for (const [away, aside] of cut) {
      const along = rad * away, across = rad * aside;      // along: distance from the hinge
      const bend = up + (along / rad) * 0.18, out = -Math.cos(bend) * along, high = Math.sin(bend) * along;
      const x = hx * (rad + 0.001 + out) + hz * across, z = hz * (rad + 0.001 + out) - hx * across;
      lid.push({ p: lift({ x, y: H + 0.0003 + high, z }), u: 0.5 + across / (2.1 * rad), v: 0.5 + (along - rad) / (2.1 * rad) });
    }
    polygon(lid.map((q) => q.p), "lid", lid.map((q) => toUV("lid", q.u, q.v)), "lidA");
    const back = [...lid].reverse();
    polygon(back.map((q) => q.p), "lid", back.map((q) => toUV("lid", q.u, q.v)), "lidB");
  }

  // Normals: faces meeting at a point are blended, weighted by angle, unless a hard edge separates them.
  const sum = new Map(), A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
  const at = (i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  for (let t = 0; t < index.length; t += 3) {
    const ids = [index[t], index[t + 1], index[t + 2]], v = ids.map(at);
    N.subVectors(v[1], v[0]).cross(A.subVectors(v[2], v[0]));
    if (N.lengthSq() < 1e-18) continue;
    N.normalize();
    for (let k = 0; k < 3; k++) {
      A.subVectors(v[(k + 1) % 3], v[k]); B.subVectors(v[(k + 2) % 3], v[k]);
      const key = keys[ids[k]];
      if (!sum.has(key)) sum.set(key, new THREE.Vector3());
      sum.get(key).addScaledVector(N, A.angleTo(B));
    }
  }
  const nrm = keys.flatMap((k) => (sum.get(k) ?? new THREE.Vector3(0, 1, 0)).clone().normalize().toArray());

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

/* ---------- Label ---------- */
const FONT = "Arial, Helvetica, sans-serif";
// Paints color and surface (roughness, metalness) together.
class Paint {
  constructor(size) {
    this.canvas = Object.assign(document.createElement("canvas"), { width: size, height: size });
    this.surface = Object.assign(document.createElement("canvas"), { width: size / 2, height: size / 2 });
    this.c = this.canvas.getContext("2d");
    this.o = this.surface.getContext("2d");
    this.c.lineJoin = "round";
    this.o.scale(0.5, 0.5);
  }
  both(fn) { fn(this.c); fn(this.o); }
  fill(path, color, rough, metal) {
    this.c.fillStyle = color; this.c.beginPath(); path(this.c); this.c.fill();
    if (rough === undefined) return;
    this.o.fillStyle = `rgb(255,${Math.round(rough * 255)},${Math.round(metal * 255)})`;
    this.o.beginPath(); path(this.o); this.o.fill();
  }
  text(s, x, y, size, max, color, { weight = 800, align = "center", outline } = {}) {
    const { c } = this;
    c.font = `${weight} ${size}px ${FONT}`;
    const w = c.measureText(s).width;
    if (w > max) c.font = `${weight} ${(size * max) / w}px ${FONT}`;
    c.textAlign = align; c.textBaseline = "middle";
    if (outline) { c.lineWidth = size * 0.16; c.strokeStyle = outline; c.strokeText(s, x, y); }
    c.fillStyle = color; c.fillText(s, x, y);
  }
}
const hsl = (h, s, l) => `hsl(${h},${s}%,${l}%)`;

function barcode(P, x, y, w, h, rnd) {
  P.fill((c) => c.rect(x, y, w, h), "#f4f2ea");
  for (let i = w * 0.08; i < w * 0.9;) { const b = w * (0.012 + rnd() * 0.03); P.fill((c) => c.rect(x + i, y + h * 0.1, b, h * 0.66), "#1a1a1a"); i += b + w * (0.015 + rnd() * 0.03); }
}
function smallPrint(P, x, y, w, lines, gap, color, rnd) {
  for (let i = 0; i < lines; i++) P.fill((c) => c.rect(x, y + i * gap, w * (0.7 + rnd() * 0.3), gap * 0.34), color);
}

// Each artwork draws in a space 1000 wide and h high, in true proportion to the can.
const ART = {
  drink(P, h, p, rnd) {
    const main = hsl(p.hue, 78, 44), deep = hsl(p.hue, 82, 26), light = hsl((p.hue + 32) % 360, 92, 62);
    P.fill((c) => c.rect(0, 0, 1000, h), main, 0.36, 0.45);
    for (const x of [0, 500]) {
      P.fill((c) => { c.moveTo(x, h * 0.74); c.bezierCurveTo(x + 170, h * 0.5, x + 300, h * 0.98, x + 500, h * 0.74); c.lineTo(x + 500, h); c.lineTo(x, h); }, deep);
      P.fill((c) => { c.moveTo(x, h * 0.7); c.bezierCurveTo(x + 170, h * 0.46, x + 300, h * 0.94, x + 500, h * 0.7); c.lineTo(x + 500, h * 0.745); c.bezierCurveTo(x + 300, h * 0.99, x + 170, h * 0.51, x, h * 0.745); }, light);
      // A slice of fruit behind the name
      const fx = x + 250, fy = h * 0.4, r = h * 0.215;
      P.fill((c) => c.arc(fx, fy, r, 0, 7), light);
      P.fill((c) => c.arc(fx, fy, r * 0.88, 0, 7), "#fff3d6");
      for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; P.fill((c) => { c.moveTo(fx + Math.cos(a) * r * 0.12, fy + Math.sin(a) * r * 0.12); c.arc(fx, fy, r * 0.8, a + 0.07, a + 0.62); }, light); }
      P.text(p.brand, fx, fy, 118, 330, "#fffaf0", { outline: deep });
      P.text("CITRUS SODA", fx, h * 0.685, 30, 260, "#fffaf0", { weight: 700 });
      P.text("330 ml", fx, h * 0.87, 26, 200, light, { weight: 700 });
      for (let k = 0; k < 16; k++) { const s = 2 + rnd() * 6; P.fill((c) => c.arc(x + rnd() * 500, h * (0.06 + rnd() * 0.5), s, 0, 7), "rgba(255,255,255,.16)"); }
    }
    barcode(P, 465, h * 0.42, 80, h * 0.2, rnd);
    smallPrint(P, 965, h * 0.2, 60, 11, h * 0.045, "rgba(255,255,255,.75)", rnd);
    P.fill((c) => c.rect(0, 0, 1000, h * 0.012), "#c9ccce", 0.35, 1);
  },
  food(P, h, p, rnd) {
    const main = hsl(p.hue, 52, 27), accent = hsl((p.hue + 235) % 360, 70, 46);
    P.fill((c) => c.rect(0, 0, 1000, h), "#efe3c4", 0.78, 0);
    P.fill((c) => c.rect(0, h * 0.1, 1000, h * 0.8), main);
    for (const y of [0.115, 0.875]) P.fill((c) => c.rect(0, h * y, 1000, h * 0.012), "#e3bd5a");
    for (const x of [250, 750]) {
      P.fill((c) => c.ellipse(x, h * 0.34, 178, h * 0.155, 0, 0, 7), "#e3bd5a");
      P.fill((c) => c.ellipse(x, h * 0.34, 170, h * 0.142, 0, 0, 7), accent);
      P.text(p.brand, x, h * 0.345, 62, 300, "#fff6dd");
      P.text("BUTTER BEANS", x, h * 0.56, 40, 320, "#f6e9c8", { weight: 700 });
      const colors = ["#e9d3a0", "#d9b878", "#f0e0b8"];
      for (let k = 0; k < 22; k++) {
        const bx = x + (rnd() - 0.5) * 260, by = h * (0.72 + (rnd() - 0.5) * 0.15), turn = rnd() * 3;
        P.fill((c) => c.ellipse(bx, by + 3, 25, 15, turn, 0, 7), "rgba(40,25,8,.45)");
        P.fill((c) => c.ellipse(bx, by, 24, 14, turn, 0, 7), colors[k % 3]);
      }
    }
    P.text("400 g", 500, h * 0.82, 30, 120, "#f6e9c8");
    barcode(P, 455, h * 0.2, 90, h * 0.2, rnd);
    P.fill((c) => c.rect(940, h * 0.18, 60, h * 0.55), "#efe3c4");
    smallPrint(P, 944, h * 0.2, 48, 14, h * 0.036, "#5b5340", rnd);
  },
  fish(P, h, p) {
    P.fill((c) => c.rect(0, 0, 1000, h), hsl(p.hue, 68, 30), 0.4, 0.35);
    P.fill((c) => c.rect(0, h * 0.14, 1000, h * 0.07), "#e8c565");
    P.fill((c) => c.rect(0, h * 0.8, 1000, h * 0.07), "#e8c565");
    for (const x of [220, 720]) P.text(`${p.brand} SARDINES`, x, h * 0.51, h * 0.42, 300, "#fff5dc", { weight: 700 });
    for (const x of [470, 970]) P.text("125 g", x, h * 0.51, h * 0.36, 70, "#fff5dc", { weight: 700 });
  },
};

function lidArt(P, p, aspect) {
  const [x, y, w, h] = AREA.lid, mx = x + w / 2, my = y + h / 2;
  P.fill((c) => c.rect(x - 4, y - 8, w + 8, h + 8), p.open ? "#84888a" : "#c6c9cb", p.open ? 0.5 : 0.36, 1);
  if (p.label === "fish") {
    const lw = w, lh = w * aspect, top = my - lh / 2;
    P.fill((c) => c.rect(x - 4, top, lw + 8, lh), hsl(p.hue, 68, 32), 0.4, 0.35);
    P.c.save(); P.c.translate(mx, my);
    const c = P.c;
    c.strokeStyle = "#e8c565"; c.lineWidth = 5; c.beginPath(); c.roundRect(-lw * 0.415, -lh * 0.365, lw * 0.83, lh * 0.73, 60); c.stroke();
    P.text(p.brand, -50, -lh * 0.21, 56, lw * 0.56, "#fff5dc");
    const fish = (fx, fy, k, body, back) => {
      P.fill((g) => { g.moveTo(fx - 95 * k, fy); g.quadraticCurveTo(fx - 20 * k, fy - 38 * k, fx + 72 * k, fy - 4 * k); g.lineTo(fx + 108 * k, fy - 26 * k); g.lineTo(fx + 98 * k, fy + 2 * k); g.lineTo(fx + 108 * k, fy + 28 * k); g.lineTo(fx + 72 * k, fy + 6 * k); g.quadraticCurveTo(fx - 20 * k, fy + 36 * k, fx - 95 * k, fy); }, body);
      P.fill((g) => { g.moveTo(fx - 95 * k, fy); g.quadraticCurveTo(fx - 20 * k, fy - 38 * k, fx + 72 * k, fy - 4 * k); g.quadraticCurveTo(fx - 10 * k, fy - 12 * k, fx - 95 * k, fy); }, back);
      P.fill((g) => g.arc(fx - 70 * k, fy - 3 * k, 4.5 * k, 0, 7), "#14202c");
    };
    fish(-70, lh * 0.06, 0.95, "#dfe7ea", "#6f8fa3");
    fish(-18, lh * 0.2, 0.85, "#d2dde2", "#5f8095");
    P.text("SARDINES IN OIL", -20, lh * 0.325, 24, lw * 0.5, "#e8c565", { weight: 700 });
    c.restore();
    return;
  }
  // Spun metal, darker toward the groove
  for (let r = w / 2; r > 6; r -= 7) { P.c.strokeStyle = `rgba(${r % 2 ? "255,255,255" : "40,45,50"},${p.open ? 0.2 : 0.1})`; P.c.lineWidth = 2; P.c.beginPath(); P.c.arc(mx, my, r, 0, 7); P.c.stroke(); }
  if (p.hole) {
    const hy = my + h * 0.165;
    P.fill((c) => c.ellipse(mx, hy, w * 0.135, h * 0.118, 0, 0, 7), "#8d9194", 0.45, 1);
    P.fill((c) => c.ellipse(mx, hy, w * 0.117, h * 0.1, 0, 0, 7), "#0c0b0a", 0.9, 0);
  }
}

// Returns the color and surface canvases for a can's label, lid and bare metal.
export function paintLabel(params) {
  const p = canParams(params), P = new Paint(SIZE), cols = columnsOf(p), rnd = random(p.seed, "label");
  P.fill((c) => c.rect(0, 0, SIZE, SIZE), "#c2c5c7", 0.36, 1);
  // Bare metal and the inside: fine streaks
  const streak = (area, base, rough, metal, tint, n) => {
    const [x, y, w, h] = area;
    P.fill((c) => c.rect(x - 6, y - 4, w + 10, h + 8), base, rough, metal);
    for (let i = 0; i < n; i++) P.fill((c) => c.rect(x - 6, y + rnd() * h, w + 10, 1 + rnd() * 3), tint);
  };
  streak(AREA.metal, "#c2c5c7", 0.34, 1, "rgba(60,64,68,.05)", 40);
  streak(AREA.inside, "#a99f8d", 0.48, 0.9, "rgba(92,58,28,.12)", 46);
  const [tx, ty, tw, th] = AREA.tab;
  P.fill((c) => c.rect(tx - 4, ty - 4, tw + 8, th + 8), "#d6d8d9", 0.3, 1);
  if (p.tab === "ring") P.fill((c) => c.ellipse(tx + tw / 2, ty + th * 0.6, tw * 0.28, th * 0.24, 0, 0, 7), "#3d4246", 0.6, 1);
  else P.fill((c) => c.ellipse(tx + tw / 2, ty + th * 0.72, tw * 0.26, th * 0.13, 0, 0, 7), "#3d4246", 0.6, 1);
  P.fill((c) => c.arc(tx + tw / 2, ty + th * 0.32, tw * 0.09, 0, 7), "#9a9ea1", 0.4, 1);

  // Wall, drawn in true proportion
  const [lo, hi] = wallSpan(outline(p)), tall = hi - lo;
  const h = (1000 * tall) / cols.perimeter;
  P.both((c) => { c.save(); c.beginPath(); c.rect(0, 0, 1024, 512); c.clip(); c.scale(1.024, 512 / h); });
  if (ART[p.label]) ART[p.label](P, h, p, random(p.seed, "art"));
  else P.fill((c) => c.rect(0, 0, 1000, h), "#c2c5c7", 0.36, 1);
  if (p.torn && ART[p.label]) {
    const tear = random(p.seed, "tear"), x0 = 412, x1 = x0 + 1000 * p.torn, steps = 14;
    const edge = (x, slant) => Array.from({ length: steps + 1 }, (_, i) => [x + Math.sin(i * 0.9) * 20 + (tear() - 0.5) * 34 + (i / steps) * slant, -5 + ((h + 10) * i) / steps]);
    const left = edge(x0, 50), right = edge(x1, -40).reverse();
    const shape = (d) => (c) => { left.forEach(([x, y], i) => (i ? c.lineTo(x - d, y) : c.moveTo(x - d, y))); right.forEach(([x, y]) => c.lineTo(x + d, y)); };
    P.fill(shape(9), "#f5eedd", 0.85, 0);
    P.fill(shape(0), "#bcbfc0", 0.36, 1);
    // Old glue, and paper left behind
    for (let i = 0; i < 9; i++) { const gx = x0 + 70 + tear() * (x1 - x0 - 120), gy = tear() * h; P.fill((c) => c.ellipse(gx, gy, 8 + tear() * 22, 5 + tear() * 14, tear() * 3, 0, 7), i % 2 ? "#b09f78" : "#d8ccb0", 0.8, 0); }
  }
  // Shade the grooves, since there is no ambient occlusion map
  for (let i = 0; i < p.ribs; i++) {
    const s = 0.12 + 0.76 * ((2 * i + 1) / (2 * p.ribs)), neckH = p.neckHigh / 1000;
    const wallLo = p.baseSeam ? lo : p.footHigh / 1000, wallHi = hi - neckH;
    const y = h * (1 - (wallLo + (wallHi - wallLo) * s - lo) / (hi - lo)), half = (h * 0.3 * (wallHi - wallLo)) / (hi - lo) / p.ribs;
    const grad = P.c.createLinearGradient(0, y - half, 0, y + half);
    grad.addColorStop(0, "rgba(15,10,5,0)"); grad.addColorStop(0.5, "rgba(15,10,5,.34)"); grad.addColorStop(1, "rgba(15,10,5,0)");
    P.fill((c) => c.rect(0, y - half, 1000, half * 2), grad);
  }
  // Wear: scuffs and grime
  const wear = random(p.seed, "wear");
  for (let i = 0; i < 26; i++) {
    const x = wear() * 1000, y = wear() * h, l = 6 + wear() * 34, a = wear() * 3;
    P.c.strokeStyle = `rgba(235,235,230,${0.1 + wear() * 0.25})`; P.c.lineWidth = 0.8 + wear() * 1.6;
    P.c.beginPath(); P.c.moveTo(x, y); P.c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); P.c.stroke();
  }
  for (const [y0, y1] of [[0, h * 0.06], [h, h * 0.93]]) {
    const grad = P.c.createLinearGradient(0, y0, 0, y1);
    grad.addColorStop(0, "rgba(20,14,8,.35)"); grad.addColorStop(1, "rgba(20,14,8,0)");
    P.fill((c) => c.rect(0, Math.min(y0, y1), 1000, Math.abs(y1 - y0)), grad);
  }
  P.both((c) => c.restore());
  lidArt(P, p, (p.diameter + p.stretch[1]) / (p.diameter + p.stretch[0]));
  return { color: P.canvas, surface: P.surface };
}

export function buildCan(params) {
  const { color, surface } = paintLabel(params);
  const map = new THREE.CanvasTexture(color), orm = new THREE.CanvasTexture(surface);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, orm]) { t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; }
  const mesh = new THREE.Mesh(buildGeometry(params), new THREE.MeshStandardMaterial({ map, metalnessMap: orm, roughnessMap: orm, metalness: 1, roughness: 1 }));
  mesh.name = "can";
  const can = new THREE.Group();
  can.add(mesh);
  return can;
}

/* ---------- Measuring and comparing ---------- */
export function sizeOf(object) {
  const s = new THREE.Box3().setFromObject(object, true).getSize(new THREE.Vector3());
  return [s.x, s.y, s.z].map((v) => Math.round(v * 1000));
}
const arraysOf = (g) => [...["position", "normal", "uv"].map((k) => g.attributes[k].array), g.index.array];
// Compares every stored number of two shapes exactly.
export function compareGeometry(a, b) {
  const A = arraysOf(a), B = arraysOf(b);
  let checked = 0, different = 0;
  for (let k = 0; k < A.length; k++) {
    const n = Math.max(A[k].length, B[k].length);
    checked += n;
    for (let i = 0; i < n; i++) if (!Object.is(A[k][i], B[k][i])) different++;
  }
  return { checked, different };
}
// A short code made from every byte of the shape (FNV-1a).
export function fingerprint(g) {
  let h = 0x811c9dc5;
  for (const arr of arraysOf(g)) for (const b of new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength)) h = Math.imul(h ^ b, 0x01000193);
  return (h >>> 0).toString(16).padStart(8, "0");
}

// A soft shadow where the can stands, for a viewer entry's `setup`.
export function ground({ table, object, size }) {
  // Only the lower part stands on the ground: an open lid sticks out above it.
  const low = new THREE.Box3(), v = new THREE.Vector3();
  object.traverse((o) => {
    if (!o.isMesh) return;
    const { position } = o.geometry.attributes;
    for (let i = 0; i < position.count; i++) if (v.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld).y < -size.y * 0.1) low.expandByPoint(v);
  });
  const c = Object.assign(document.createElement("canvas"), { width: 128, height: 128 }), x = c.getContext("2d");
  const grad = x.createRadialGradient(64, 64, 10, 64, 64, 63);
  grad.addColorStop(0, "rgba(0,0,0,.5)"); grad.addColorStop(0.55, "rgba(0,0,0,.28)"); grad.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = grad; x.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(c), geo = new THREE.PlaneGeometry((low.max.x - low.min.x) * 1.35, (low.max.z - low.min.z) * 1.35);
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  const disc = new THREE.Mesh(geo, mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.set((low.max.x + low.min.x) / 2, -size.y / 2 - 0.0005, (low.max.z + low.min.z) / 2);
  table.add(disc);
  return { dispose() { map.dispose(); geo.dispose(); mat.dispose(); } };
}
