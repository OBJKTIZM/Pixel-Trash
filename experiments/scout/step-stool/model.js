// Folding steel two-step stool, junk from an abandoned workshop.
// 0.42 wide, 0.70 tall, 0.47 deep. Front faces +Z. One 1024 px texture drawn in code.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- noise ----------
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const f = t => t * t * (3 - 2 * t);
  const u = f(x - i), v = f(y - j), w = f(z - k);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(i, j, k), hash(i + 1, j, k), u), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
    l(l(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), l(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
}
const fbm = (p, f) => noise(p.x * f, p.y * f, p.z * f) * 0.57 +
  noise(p.x * f * 2.1 + 7, p.y * f * 2.1, p.z * f * 2.1) * 0.29 +
  noise(p.x * f * 4.3, p.y * f * 4.3 + 3, p.z * f * 4.3) * 0.14;

// ---------- layout ----------
const R = 0.0125, RB = 0.011;
const FOOT = V(0.19, 0, 0.215), TOP = V(0.170, 0.688, -0.085);
const HINGE = V(0.153, 0.447, 0.024), BFOOT = V(0.172, 0, -0.216);
const along = (a, b, y) => a.clone().lerp(b, (y - a.y) / (b.y - a.y));
const mirror = (p, s) => V(p.x * s, p.y, p.z);
const BARE = 1; // the front foot on +X is lost

const LOWER = { y: 0.224, hw: 0.181, zf: 0.196, zb: 0.048, sag: 0 };
const UPPER = { y: 0.454, hw: 0.173, zf: 0.087, zb: -0.094, sag: 0.014 };

// Atlas regions, in pixels: [x, y, w, h]
const AT = {
  frameA: [0, 0, 1024, 64], frameB: [0, 64, 1024, 64],
  back: [0, 128, 1024, 48], bar: [0, 176, 512, 32], link: [512, 176, 512, 32],
  upper: [0, 208, 640, 336], lower: [0, 544, 640, 304],
  under: [640, 208, 384, 92], grey: [640, 304, 384, 112],
  rubber: [640, 420, 192, 80], rivet: [832, 420, 80, 80], bore: [928, 420, 96, 96],
  matU: [0, 850, 512, 174], matL: [512, 850, 512, 174],
};

// ---------- geometry ----------
// A surface swept through stations; each station is a list of profile points.
function sweep({ st, closed = true, crease = [], uv, caps = null, capUV }) {
  const n = st[0].length, edges = closed ? n : n - 1, J = st.length - 1;
  const fn = [];
  for (let j = 0; j < J; j++) {
    fn[j] = [];
    for (let k = 0; k < edges; k++) {
      const a = st[j][k], b = st[j][(k + 1) % n], c = st[j + 1][(k + 1) % n], d = st[j + 1][k];
      fn[j][k] = c.clone().sub(a).cross(d.clone().sub(b)).negate().normalize();
      const want = b.clone().sub(a).add(c).sub(d).cross(d.clone().sub(a).add(c).sub(b));
      if (fn[j][k].dot(want) < 0) fn[j][k].negate();
    }
  }
  const normal = (j, k, e) => { // station j, profile point k, seen from edge e
    const out = V(0, 0, 0);
    const es = [e];
    const other = k % n === e % n ? (e - 1 + edges) % edges : (e + 1) % edges;
    const isEnd = !closed && (k === 0 || k === n - 1);
    if (!crease.includes(k % n) && !isEnd) es.push(other);
    for (const ee of es) for (const jj of [j - 1, j]) if (jj >= 0 && jj < J) out.add(fn[jj][ee]);
    return out.normalize();
  };
  const P = [], N = [], U = [];
  const push = (p, nn, t) => { P.push(p.x, p.y, p.z); N.push(nn.x, nn.y, nn.z); U.push(t[0] / 1024, 1 - t[1] / 1024); };
  for (let j = 0; j < J; j++) for (let e = 0; e < edges; e++) {
    const q = [[j, e], [j, e + 1], [j + 1, e + 1], [j + 1, e]];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [jj, k] = q[i];
      push(st[jj][k % n], normal(jj, k, e), uv(jj, k, e, j));
    }
  }
  if (caps) for (const end of caps) {
    const j = end ? J : 0, pts = st[j];
    const c = pts.reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(n);
    const dir = c.clone().sub(st[end ? J - 1 : 1].reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(n)).normalize();
    const nrm = V(0, 0, 0);
    for (let i = 0; i < n; i++) nrm.add(pts[i].clone().sub(c).cross(pts[(i + 1) % n].clone().sub(c)));
    nrm.normalize(); if (nrm.dot(dir) < 0) nrm.negate();
    const e1 = pts[0].clone().sub(c).normalize(), e2 = nrm.clone().cross(e1);
    const flat = pts.map(p => new THREE.Vector2(p.clone().sub(c).dot(e1), p.clone().sub(c).dot(e2)));
    for (const tri of THREE.ShapeUtils.triangulateShape(flat, [])) {
      const [a, b, d] = tri.map(i => flat[i]);
      if ((b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) < 0) tri.reverse();
      for (const i of tri) push(pts[i], nrm, capUV(flat[i], pts[i], j));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  return g;
}

// Rings of a round tube along a polyline.
function rings(path, r, sides) {
  const tan = [];
  for (let i = 0; i < path.length; i++) {
    const t = V(0, 0, 0);
    if (i > 0) t.add(path[i].clone().sub(path[i - 1]).normalize());
    if (i < path.length - 1) t.add(path[i + 1].clone().sub(path[i]).normalize());
    tan.push(t.normalize());
  }
  let nrm = V(0, 0, 1);
  nrm.addScaledVector(tan[0], -nrm.dot(tan[0])).normalize();
  const out = [], len = [0], frames = [];
  for (let i = 0; i < path.length; i++) {
    if (i) {
      len.push(len[i - 1] + path[i].distanceTo(path[i - 1]));
      nrm = nrm.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(tan[i - 1], tan[i]));
    }
    const bi = tan[i].clone().cross(nrm);
    frames.push({ n: nrm, b: bi });
    out.push(Array.from({ length: sides }, (_, k) => {
      const a = k / sides * Math.PI * 2;
      return path[i].clone().addScaledVector(nrm, Math.cos(a) * r).addScaledVector(bi, Math.sin(a) * r);
    }));
  }
  return { out, len, frames };
}
const stripUV = (region, len, sides, s0, pxm) => (j, k) =>
  [region[0] + (len[j] - s0) * pxm + 2, region[1] + 3 + (k / sides) * (region[3] - 6)];
const disc = (region, r) => p => [region[0] + region[2] / 2 + p.x / r * region[2] * 0.45, region[1] + region[3] / 2 - p.y / r * region[3] * 0.45];

// Point and frame at distance s along a tube, for painting it.
function onTube(t, path, s, a, r) {
  let i = 0;
  while (i < path.length - 2 && s > t.len[i + 1]) i++;
  const f = clamp((s - t.len[i]) / (t.len[i + 1] - t.len[i]), -0.2, 1.2);
  const c = path[i].clone().lerp(path[i + 1], f);
  const fr = t.frames[f < 0.5 ? i : i + 1];
  return c.addScaledVector(fr.n, Math.cos(a) * r).addScaledVector(fr.b, Math.sin(a) * r);
}

// ---------- paint ----------
const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const CREAM = hex(0xa39b86), GREY = hex(0x696b67), MAT = hex(0x1f1f1d), RUST1 = hex(0x5f4636), RUST2 = hex(0x6b5140),
  STEEL = hex(0x77736b), DUST = hex(0x8d877a), GRIME = hex(0x4c453a);

// grain and slow unevenness shared by every plain surface
function aged(base, p, px, py, amt = 1) {
  const g = (noise(px / 1.8, py / 1.8, 5) - 0.5) * 0.085 + (hash(px, py, 9) - 0.5) * 0.035;
  const u = (fbm(p, 17) - 0.5) * 0.2;
  const k = 1 + (g + u) * amt;
  return [base[0] * k, base[1] * k, base[2] * k * (1 - (u > 0 ? 0 : -u * 0.25))];
}
const rustCol = (p) => {
  let c = mix(RUST1, RUST2, smooth(0.3, 0.7, fbm(p, 90)));
  const pit = smooth(0.66, 0.8, noise(p.x * 520, p.y * 520, p.z * 520));
  const g = 1 - pit * 0.16 + (noise(p.x * 260, p.y * 260, p.z * 260) - 0.5) * 0.16;
  return [c[0] * g, c[1] * g, c[2] * g];
};
// painted tube: w is how hard this spot has been worn (0..1.3)
function tubeColor(p, px, py, w, wAbove) {
  let c = aged(CREAM, p, px, py);
  const reach = smooth(0.02, 0.45, w); // noise only breaks up worn places, never plain paint
  const n = ((fbm(p, 48) - 0.5) * 1.9 + (fbm(p, 170) - 0.5) * 0.85) * reach;
  // soft brown film round and below the chips
  const stain = smooth(0.12, 0.75, Math.max(w, wAbove) + (fbm(p, 30) - 0.5) * 0.7 * smooth(0.02, 0.45, Math.max(w, wAbove)));
  c = mix(c, GRIME, stain * 0.42);
  const m = w + n - 0.62;
  // the edge feathers from stained paint into rust, broken up by fine noise
  const e = m + (noise(p.x * 420, p.y * 420, p.z * 420) - 0.5) * 0.2;
  c = mix(c, hex(0x776450), 0.7 * smooth(-0.18, -0.01, e));
  return mix(c, rustCol(p), smooth(-0.05, 0.09, e));
}

export default function make() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#6b6a64";
  ctx.fillRect(0, 0, 1024, 1024);
  const paint = ([x0, y0, w, h], fn) => {
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = fn(x, y, x + x0, y + y0), i = (y * w + x) * 4;
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, x0, y0);
  };

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const steel = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.62, metalness: 0.2 });
  const rubber = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.92, metalness: 0 });
  const group = new THREE.Group();
  const add = (name, geo, mat = steel) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; group.add(m); return m;
  };

  // ----- front frame: one bent tube -----
  const dirs = [1, -1].map(s => mirror(TOP, s).sub(mirror(FOOT, s)).normalize());
  const bend = (side, radius = 0.052, steps = 3) => { // fillet at a top corner, from leg to rail
    const s = side, d = dirs[s > 0 ? 0 : 1], e = V(-s, 0, 0), c = mirror(TOP, s);
    const phi = Math.acos(d.dot(e)), t = radius * Math.tan(phi / 2);
    const a = c.clone().addScaledVector(d, -t);
    const inward = e.clone().addScaledVector(d, -e.dot(d)).normalize();
    const o = a.clone().addScaledVector(inward, radius);
    return Array.from({ length: steps + 1 }, (_, i) => {
      const th = phi * i / steps;
      return o.clone().addScaledVector(inward, -Math.cos(th) * radius).addScaledVector(d, Math.sin(th) * radius);
    });
  };
  const legEnd = s => along(mirror(FOOT, s), mirror(TOP, s), s === BARE ? 0.0095 : 0.026);
  const path = [legEnd(-1), ...bend(-1), ...bend(1).reverse(), legEnd(1)];
  const front = rings(path, R, 6);
  const split = 4; // strip A: left leg and bend; strip B: rail and right leg
  const sMid = front.len[split], total = front.len[path.length - 1];
  const pxm = 1018 / Math.max(sMid, total - sMid);
  const uvA = stripUV(AT.frameA, front.len, 6, 0, pxm), uvB = stripUV(AT.frameB, front.len, 6, sMid, pxm);
  add("frame", sweep({
    st: front.out, uv: (j, k, e, seg) => (seg < split ? uvA : uvB)(j, k),
  }));
  const bends = [(front.len[1] + front.len[4]) / 2, (front.len[5] + front.len[8]) / 2];
  const frontWear = (s, p) => {
    let w = 0;
    // bends: one ragged patch each, heavier on the outside of the corner
    for (const [i, b] of bends.entries()) w = Math.max(w, (i ? 0.92 : 1.04) * (1 - smooth(0.015, 0.105, Math.abs(s - b))));
    w = Math.max(w, 1.3 * (1 - smooth(0.03, 0.17, s)));
    w = Math.max(w, (BARE === 1 ? 1.55 : 1.3) * (1 - smooth(0.035, 0.2, total - s)));
    return w;
  };
  for (const [reg, s0] of [[AT.frameA, 0], [AT.frameB, sMid]]) {
    paint(reg, (x, y, px, py) => {
      const s = (x - 2) / pxm + s0, a = (y - 3) / (reg[3] - 6) * Math.PI * 2;
      const p = onTube(front, path, s, a, R);
      const down = p.y > 0.35 && p.z < -0.02 ? 0 : 0.035;
      return tubeColor(p, px, py, frontWear(s, p), frontWear(s + (s < total / 2 ? down : -down), p) * 0.9);
    });
  }

  // the bare tube end: a rusty rim round a dim bore
  {
    const d = dirs[0].clone().negate(), end = front.out[path.length - 1];
    const c = path[path.length - 1];
    const e1 = end[0].clone().sub(c).normalize(), e2 = d.clone().cross(e1);
    const P = [], N = [], U = [];
    const flat = end.map(p => [p.clone().sub(c).dot(e1), p.clone().sub(c).dot(e2)]);
    for (let i = 1; i < 5; i++) {
      let tri = [0, i, i + 1];
      if (end[tri[1]].clone().sub(end[0]).cross(end[tri[2]].clone().sub(end[0])).dot(d) < 0) tri = [0, i + 1, i];
      for (const k of tri) {
        P.push(...end[k].toArray()); N.push(d.x, d.y, d.z);
        const t = disc(AT.bore, R)({ x: flat[k][0], y: flat[k][1] });
        U.push(t[0] / 1024, 1 - t[1] / 1024);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    add("tube_end", g);
    paint(AT.bore, (x, y, px, py) => {
      const r = Math.hypot(x - 48, y - 48) / 43;
      const p = V(x / 2000, y / 2000, 0.3);
      return mix(hex(0x25201c), rustCol(p), smooth(0.6, 0.82, r + (noise(x / 7, y / 7, 2) - 0.5) * 0.25));
    });
  }

  // ----- back legs, hinged at the sides -----
  const backParts = [];
  const legs = [-1, 1].map(s => {
    const a = along(mirror(BFOOT, s), mirror(HINGE, s), 0.026), b = mirror(HINGE, s);
    return { path: [a, b], t: rings([a, b], RB, 6) };
  });
  const blen = legs[0].t.len[1], bpx = 504 / blen;
  legs.forEach((l, i) => {
    const reg = [i * 512, AT.back[1], 512, AT.back[3]];
    backParts.push(sweep({ st: l.t.out, uv: stripUV(reg, l.t.len, 6, 0, bpx) }));
    paint(reg, (x, y, px, py) => {
      const s = (x - 2) / bpx, a = (y - 3) / (reg[3] - 6) * Math.PI * 2;
      const p = onTube(l.t, l.path, s, a, RB);
      const w = q => 1.28 * (1 - smooth(0.025, 0.16, q));
      return tubeColor(p, px, py, w(s), w(s - 0.03) * 0.9);
    });
  });
  add("back_legs", merge(backParts));
  { // rear brace
    const y = 0.135, a = along(BFOOT, HINGE, y), path2 = [mirror(a, -1), a];
    const t = rings(path2, 0.0085, 6), k = 504 / t.len[1];
    add("back_brace", sweep({ st: t.out, uv: stripUV(AT.bar, t.len, 6, 0, k) }));
    paint(AT.bar, (x, y2, px, py) => {
      const s = (x - 2) / k, p = onTube(t, path2, s, (y2 - 3) / (AT.bar[3] - 6) * Math.PI * 2, 0.0085);
      const w = 0.75 * (1 - smooth(0.005, 0.05, Math.min(s, t.len[1] - s)));
      return tubeColor(p, px, py, w, 0);
    });
  }
  { // folding links
    const parts = [];
    for (const s of [-1, 1]) {
      const a = along(mirror(BFOOT, s), mirror(HINGE, s), 0.285);
      const b = along(mirror(FOOT, s), mirror(TOP, s), 0.315);
      b.x -= s * 0.012; a.x += s * 0.006;
      const prof = p => [V(p.x - s * 0.002, p.y, p.z), V(p.x, p.y + 0.009, p.z), V(p.x + s * 0.002, p.y, p.z), V(p.x, p.y - 0.009, p.z)];
      parts.push(sweep({ st: [prof(a), prof(b)], crease: [0, 1, 2, 3], uv: (j, k) => [AT.link[0] + 2 + j * 500, AT.link[1] + 3 + k / 4 * 26] }));
    }
    add("folding_links", merge(parts));
    paint(AT.link, (x, y, px, py) => {
      const p = V(x / 2900, y / 1000, 0.7);
      const w = 0.85 * (1 - smooth(0.0, 0.2, Math.min(x, 512 - x) / 512));
      return tubeColor(p, px, py, w, 0);
    });
  }

  // ----- treads -----
  const sagAt = (t, x) => -t.sag * clamp((t.hw - Math.abs(x)) / (t.hw * 0.62));
  const xs = t => t.sag ? [-t.hw, -t.hw * 0.38, t.hw * 0.38, t.hw] : [-t.hw, t.hw];
  const tread = (t, reg, name) => {
    const prof = [[t.zb, -0.018], [t.zb, 0], [t.zf - 0.013, 0], [t.zf - 0.003, -0.004], [t.zf, -0.014], [t.zf - 0.004, -0.024], [t.zf - 0.016, -0.023]];
    const arc = [0]; // along the visible part: back face, top, rolled lip
    for (let k = 1; k < prof.length; k++) arc.push(arc[k - 1] + Math.hypot(prof[k][0] - prof[k - 1][0], prof[k][1] - prof[k - 1][1]));
    const vis = arc[prof.length - 1];
    const stations = xs(t).map(x => prof.map(([z, y]) => V(x, t.y + y + sagAt(t, x), z)));
    const g = sweep({
      st: stations, crease: [0, 1, 6],
      uv: (j, k, e) => {
        const x = stations[j][0].x, u = (x + t.hw) / (2 * t.hw);
        if (e === 6) return [AT.under[0] + 4 + u * 376, AT.under[1] + 4 + (k === 6 ? 0 : 84)];
        return [reg[0] + 2 + u * (reg[2] - 4), reg[1] + 2 + arc[k] / vis * (reg[3] - 4)];
      },
      caps: [0, 1],
      capUV: (f, p) => [AT.grey[0] + 20 + (p.z - t.zb) * 1700, AT.grey[1] + 20 + (t.y - p.y) * 1700],
    });
    add(name, g);
    paint(reg, (x, y, px, py) => {
      const u = (x - 2) / (reg[2] - 4), xx = -t.hw + u * 2 * t.hw;
      const s = clamp((y - 2) / (reg[3] - 4)) * vis;
      let k = 0;
      while (k < prof.length - 2 && s > arc[k + 1]) k++;
      const f = (s - arc[k]) / (arc[k + 1] - arc[k]);
      const z = prof[k][0] + (prof[k + 1][0] - prof[k][0]) * f;
      const yy = t.y + prof[k][1] + (prof[k + 1][1] - prof[k][1]) * f;
      const p = V(xx, yy, z);
      let c = aged(GREY, p, px, py);
      // thin dust, grime gathered where tread meets frame
      c = mix(c, DUST, 0.16 * smooth(0.45, 0.75, fbm(p, 14)) * (k === 1 ? 1 : 0.3));
      const edge = t.hw - Math.abs(xx);
      c = mix(c, GRIME, 0.55 * (1 - smooth(0.006, 0.035, edge + (fbm(p, 80) - 0.5) * 0.025)));
      // pressed fold where the lip turns down
      const fold = s - arc[2];
      if (Math.abs(fold) < 0.006) c = mix(c, hex(0x8a8c86), 0.55 * (1 - Math.abs(fold) / 0.006));
      if (s > arc[5] - 0.008) c = mix(c, GRIME, 0.5 * smooth(arc[5] - 0.008, arc[5], s));
      // where the mat tore away: old glue and dirt, with soft ragged ends
      if (name === "tread_lower" && k === 1) {
        const q = (fbm(p, 42) - 0.5) * 0.05;
        const inZ = smooth(t.zb + 0.008, t.zb + 0.022, z + q * 0.5) * (1 - smooth(t.zf - 0.03, t.zf - 0.018, z + q * 0.5));
        const m = smooth(-0.012, 0.012, xx + q) * (1 - smooth(0.15, 0.172, xx + q)) * inZ;
        const glue = mix(hex(0x504e46), hex(0x666051), smooth(0.35, 0.7, fbm(p, 55)));
        const g2 = (noise(px / 2, py / 2, 8) - 0.5) * 0.12 + 1;
        c = mix(c, [glue[0] * g2, glue[1] * g2, glue[2] * g2], m * 0.85);
      }
      return c;
    });
  };
  tread(LOWER, AT.lower, "tread_lower");
  tread(UPPER, AT.upper, "tread_upper");
  paint(AT.under, (x, y, px, py) => aged(mix(GREY, GRIME, 0.45), V(x / 1100, y / 1100, 0.2), px, py));
  paint(AT.grey, (x, y, px, py) => aged(mix(GREY, GRIME, 0.2), V(x / 1700, y / 1700, 0.9), px, py));

  // ----- mats -----
  const TH = 0.0055;
  const matColor = (p, px, py, sx, z, len, z0, z1) => {
    const edge = Math.min(sx, len - sx, z - z0, z1 - z);
    let c = aged(MAT, p, px, py, 1.3);
    // worn paler in the middle
    const dx = (sx - len * 0.5) / (len * 0.36), dz = (z - (z0 + z1) / 2 - 0.008) / ((z1 - z0) * 0.48);
    const worn = 1 - smooth(0.25, 1.25, Math.hypot(dx, dz) + (fbm(p, 38) - 0.5) * 0.45);
    c = mix(c, hex(0x59544a), worn * 0.92);
    if (edge > 0.011) { // ribs running side to side, lit edge and shaded groove
      const ph = ((z - z0) / 0.0155) % 1;
      const hi = smooth(0.08, 0.24, ph) * (1 - smooth(0.34, 0.52, ph));
      const lo = smooth(0.55, 0.7, ph) * (1 - smooth(0.85, 0.99, ph));
      const fade = smooth(0.011, 0.015, edge) * (1 - worn * 0.45);
      c = mix(c, hex(worn > 0.5 ? 0x77716a : 0x48463f), hi * 0.6 * fade);
      c = mix(c, hex(0x090908), lo * 0.75 * fade);
    } else {
      c = mix(c, hex(0x45433e), 0.55 * (1 - smooth(0.001, 0.0045, edge)));
    }
    return mix(c, DUST, 0.08 * smooth(0.48, 0.8, fbm(p, 22)) * (1 - worn));
  };
  { // upper mat, whole, following the bow
    const t = UPPER, hw = 0.158, z0 = t.zb + 0.014, z1 = t.zf - 0.017;
    const x = [-hw, -t.hw * 0.38, t.hw * 0.38, hw];
    const st = x.map(v => {
      const y = t.y + sagAt(t, v);
      return [V(v, y, z0), V(v, y + TH, z0 + 0.003), V(v, y + TH, z1 - 0.003), V(v, y, z1)];
    });
    const R0 = AT.matU;
    const at = (xx, z) => [R0[0] + 2 + (xx + hw) / (2 * hw) * (R0[2] - 4), R0[1] + 2 + (z - z0) / (z1 - z0) * (R0[3] - 4)];
    add("mat_upper", sweep({
      st, closed: false, crease: [1, 2],
      uv: (j, k) => at(x[j], st[j][k].z),
      caps: [0, 1], capUV: (f, p) => at(p.x * 0.985, p.z),
    }), rubber);
    paint(R0, (i, j, px, py) => {
      const sx = (i - 2) / (R0[2] - 4) * 2 * hw, z = z0 + (j - 2) / (R0[3] - 4) * (z1 - z0);
      return matColor(V(sx - hw, t.y, z), px, py, sx, z, 2 * hw, z0, z1);
    });
  }
  { // lower mat: stuck down on the left half, torn loose and curled on the right
    const t = LOWER, z0 = t.zb + 0.016, z1 = t.zf - 0.019;
    // [back x, back y, front x, front y, back z, front z]  (y above the tread)
    const run = [
      [-0.164, 0, -0.164, 0, z0, z1],
      [-0.018, 0, 0.012, 0, z0, z1],
      [0.026, 0.008, 0.050, 0.012, z0 + 0.002, z1 + 0.002],
      [0.059, 0.031, 0.074, 0.043, z0 - 0.001, z1 + 0.006],
      [0.074, 0.065, 0.071, 0.081, z0 - 0.002, z1 + 0.010],
      [0.068, 0.099, 0.043, 0.105, z0 + 0.004, z1 + 0.008],
      [0.042, 0.116, 0.004, 0.101, z0 + 0.012, z1 - 0.008],
    ];
    const st = run.map(([bx, by, fx, fy, zb, zf], i) => {
      const side = (x, y, z, which) => {
        const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)];
        const o = which ? 2 : 0;
        let tx = b[o] - a[o], ty = b[o + 1] - a[o + 1];
        if (i <= 1) { tx = 1; ty = 0; }
        const l = Math.hypot(tx, ty);
        const low = V(x, t.y + y, z);
        return [low, V(x - ty / l * TH, t.y + y + tx / l * TH, z)];
      };
      const back = side(bx, by, zb, 0), fr = side(fx, fy, zf, 1);
      return [back[0], back[1], fr[1], fr[0]];
    });
    const sx = [0];
    for (let i = 1; i < st.length; i++) sx.push(sx[i - 1] + (st[i][1].distanceTo(st[i - 1][1]) + st[i][2].distanceTo(st[i - 1][2])) / 2);
    const len = sx[sx.length - 1];
    const R0 = AT.matL;
    const at = (s, z) => [R0[0] + 2 + s / len * (R0[2] - 4), R0[1] + 2 + clamp((z - z0) / (z1 - z0)) * (R0[3] - 4)];
    const g = sweep({
      st, crease: [0, 1, 2, 3],
      uv: (j, k, e) => {
        if (e === 3) return [AT.under[0] + 4 + sx[j] / len * 376, AT.under[1] + 100 - 96 + (k % 4 === 3 ? 4 : 80)];
        if (e === 0) return at(sx[j], k === 0 ? z0 : z0 + 0.005);
        if (e === 2) return at(sx[j], k === 2 ? z1 : z1 - 0.005);
        return at(sx[j], k === 1 ? z0 : z1);
      },
      caps: [0, 1],
      capUV: (f, p, j) => at(j ? len - 0.002 : 0.002, p.z),
    });
    // a ragged tongue left hanging on the torn end
    const lip = st[st.length - 1], prev = st[st.length - 2], p1 = lip[1], p2 = lip[2];
    const root = [p1.clone().lerp(p2, 0.3), p1.clone().lerp(p2, 0.72)];
    const tip = p1.clone().lerp(p2, 0.6).add(p1.clone().sub(prev[1]).add(p2).sub(prev[2]).normalize().multiplyScalar(0.026));
    const tri = [root[0], root[1], tip], nrm = tri[1].clone().sub(tri[0]).cross(tri[2].clone().sub(tri[0])).normalize();
    const P = [], N = [], U = [];
    for (const [order, side] of [[[0, 1, 2], 1], [[0, 2, 1], -1]]) for (const i of order) {
      P.push(...tri[i].toArray()); N.push(nrm.x * side, nrm.y * side, nrm.z * side);
      const t = [AT.under[0] + 200 + i * 30, AT.under[1] + (i === 2 ? 60 : 30)];
      U.push(t[0] / 1024, 1 - t[1] / 1024);
    }
    const tongue = new THREE.BufferGeometry();
    tongue.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    tongue.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    tongue.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    add("mat_lower_torn", merge([g, tongue]), rubber);
    paint(R0, (i, j, px, py) => {
      const s = (i - 2) / (R0[2] - 4) * len, z = z0 + (j - 2) / (R0[3] - 4) * (z1 - z0);
      return matColor(V(s - 0.16, t.y, z), px, py, s, z, len, z0, z1);
    });
  }
  // underside of the loose mat shares the top of the "under" region: brown-black with glue
  paint([AT.under[0], AT.under[1], AT.under[2], 92], (x, y, px, py) => {
    const p = V(x / 1100, y / 600, 0.45);
    let c = mix(hex(0x252422), hex(0x403c34), smooth(0.45, 0.8, fbm(p, 40)) * 0.8);
    // faint print of the ribs through the back
    c = mix(c, hex(0x11100f), 0.25 * smooth(0.35, 0.95, Math.sin(y / 92 * Math.PI * 2 * 7)));
    // the moulded edge strips catch a little light
    if (Math.min(y, 91 - y) < 5) c = mix(c, hex(0x55534c), 0.6);
    return aged(c, p, px, py, 1.1);
  });

  // ----- rubber feet -----
  const foot = (name, base, top, r) => {
    const up = top.clone().sub(base).normalize();
    const c1 = along(base, top, 0.04);
    const t = rings([base.clone(), c1], r + 0.0004, 6);
    const low = t.out[0].map((_, k) => {
      const a = k / 6 * Math.PI * 2;
      const q = t.out[1][k].clone().sub(c1).multiplyScalar((r + 0.0068) / (r + 0.0004));
      q.addScaledVector(up, -q.y / up.y); // flatten onto the ground
      return base.clone().add(q);
    });
    add(name, sweep({
      st: [low, t.out[1]], crease: [],
      uv: (j, k) => [AT.rubber[0] + 3 + k / 6 * 186, AT.rubber[1] + (j ? 4 : 76)],
      caps: [0], capUV: f => disc(AT.rubber, 0.03)(f),
    }), rubber);
  };
  foot("foot_front_left", mirror(FOOT, -1), mirror(TOP, -1), R);
  foot("foot_back_left", mirror(BFOOT, -1), mirror(HINGE, -1), RB);
  foot("foot_back_right", BFOOT, HINGE, RB);
  paint(AT.rubber, (x, y, px, py) => {
    const p = V(x / 1500, y / 1500, 0.1);
    let c = aged(hex(0x33322f), p, px, py, 1.2);
    if (y < 12) c = mix(c, hex(0x57534b), 0.6 * (1 - y / 12)); // lit top lip
    return mix(c, DUST, 0.45 * smooth(40, 76, y + (fbm(p, 120) - 0.5) * 40));
  });

  // ----- hinge rivets -----
  {
    const parts = [];
    for (const s of [-1, 1]) {
      const c = along(mirror(FOOT, s), mirror(TOP, s), 0.405);
      const P = [], N = [], U = [], rr = 0.0095;
      const apex = V(c.x + s * (R + 0.006), c.y, c.z);
      const rim = k => V(c.x + s * R * 0.75, c.y + Math.cos(k / 6 * Math.PI * 2) * rr, c.z + Math.sin(k / 6 * Math.PI * 2) * rr);
      for (let k = 0; k < 6; k++) {
        const tri = s > 0 ? [apex, rim(k), rim(k + 1)] : [apex, rim(k + 1), rim(k)];
        for (const p of tri) {
          P.push(...p.toArray());
          const n = p === apex ? V(s, 0, 0) : V(s * 0.55, (p.y - c.y) / rr, (p.z - c.z) / rr).normalize();
          N.push(n.x, n.y, n.z);
          U.push((AT.rivet[0] + 40 + (p.z - c.z) / rr * 36) / 1024, 1 - (AT.rivet[1] + 40 - (p.y - c.y) / rr * 36) / 1024);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
      parts.push(g);
    }
    add("hinge_rivets", merge(parts));
    paint(AT.rivet, (x, y, px, py) => {
      const p = V(x / 2000, y / 2000, 0.55), r = Math.hypot(x - 40, y - 40) / 36;
      const c = aged(STEEL, p, px, py);
      return mix(c, rustCol(p), smooth(0.45, 0.85, r + (noise(x / 9, y / 9, 4) - 0.5) * 0.7));
    });
  }

  settle(group);
  return group;
}

function merge(list) {
  const g = new THREE.BufferGeometry();
  for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]]) {
    g.setAttribute(name, new THREE.Float32BufferAttribute(list.flatMap(l => Array.from(l.attributes[name].array)), size));
  }
  return g;
}

// With one foot gone the stool rocks onto the bare tube end, about the diagonal
// through the front-left and back-right feet.
function settle(group) {
  const a = V(-FOOT.x, 0, FOOT.z), b = V(BFOOT.x, 0, BFOOT.z);
  const axis = b.clone().sub(a).normalize();
  const end = group.getObjectByName("tube_end").geometry.attributes.position;
  const lowest = q => {
    let m = Infinity;
    const p = V(0, 0, 0);
    for (let i = 0; i < end.count; i++) m = Math.min(m, p.fromBufferAttribute(end, i).sub(a).applyQuaternion(q).add(a).y);
    return m;
  };
  const rot = ang => new THREE.Quaternion().setFromAxisAngle(axis, ang);
  const sign = lowest(rot(0.01)) < lowest(rot(-0.01)) ? 1 : -1;
  let lo = 0, hi = 0.08;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (lowest(rot(sign * mid)) > 0) lo = mid; else hi = mid;
  }
  const q = rot(sign * lo);
  const M = new THREE.Matrix4().makeTranslation(a.x, a.y, a.z)
    .multiply(new THREE.Matrix4().makeRotationFromQuaternion(q))
    .multiply(new THREE.Matrix4().makeTranslation(-a.x, -a.y, -a.z));
  let min = Infinity;
  for (const m of group.children) {
    m.geometry.applyMatrix4(M);
    m.geometry.computeBoundingBox();
    min = Math.min(min, m.geometry.boundingBox.min.y);
  }
  for (const m of group.children) m.geometry.translate(0, -min, 0);
}
