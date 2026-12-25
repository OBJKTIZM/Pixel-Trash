import * as THREE from "three";

// A child's rubber play ball, gone soft: 210 mm full, 175 mm tall now.

const V = THREE.Vector3;
const DEG = Math.PI / 180;
const R = 0.105;                 // radius when full
const TOP = 0.101;               // top of the slumped ball above its old centre
const FOOT = 0.074;              // flattened foot below it: about 175 mm in all
const SQUASH_LOW = 0.090 / R;

const dirOf = (lat, lon) => new V(
  Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG), Math.cos(lat * DEG) * Math.cos(lon * DEG));

// the dimple: a dish about 110 across and 25 deep, pressed into the upper front
const DLAT = 48, DLON = 0;
const DC = dirOf(DLAT, DLON);
const DA = 31 * DEG;             // angular radius
const DEPTH = 0.025;
const DE1 = new V(0, 1, 0).cross(DC).normalize();
const DE2 = DC.clone().cross(DE1).normalize();   // points up the ball
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

function dimpleInfo(d) {
  const a = Math.acos(Math.min(1, Math.max(-1, d.dot(DC))));
  const tx = d.dot(DE1), ty = d.dot(DE2), l = Math.hypot(tx, ty) || 1;
  const low = Math.max(0, -ty / l);       // 1 at the lower edge
  return { q: a / DA, low };              // q: 0 in the middle, 1 at the edge
}

// unit direction from the ball's centre -> point on the slumped ball (foot at y = 0)
function surface(d) {
  const { q } = dimpleInfo(d);
  let r = R;
  if (q < 1) r -= DEPTH * (1 - q * q) ** 1.15;
  // the soft rounded rim, all the way round
  r += 0.0038 * Math.exp(-(((q - 1.07) / 0.2) ** 2));
  const p = d.clone().multiplyScalar(r);
  const h = Math.hypot(d.x, d.z);
  const hx = h > 1e-6 ? d.x / h : 0, hz = h > 1e-6 ? d.z / h : 0;
  // belly, and one side (left and back) sagging further
  const side = Math.max(0, hx * -0.92 + hz * -0.38);
  const g = 1 + 0.038 * Math.exp(-(((d.y + 0.36) / 0.42) ** 2))
              + 0.085 * side * side * Math.exp(-(((d.y + 0.42) / 0.36) ** 2));
  p.x *= g; p.z *= g;
  p.y *= p.y > 0 ? TOP / R : SQUASH_LOW;
  p.x -= 0.006 * Math.max(0, d.y) ** 1.5;
  p.y = Math.max(p.y, -FOOT) + FOOT;
  return p;
}

// ---------- the mesh: rings round the ball, and rings round the hollow ----------
const FOOT_LAT = -Math.asin(FOOT / (R * SQUASH_LOW)) / DEG;
const bandLo = () => -11;
const bandHi = () => 14;

function points() {
  const P = [];
  const near = (d, ang) => P.some((q) => q.angleTo(d) < ang);
  const ringAt = (lat, n) => {
    for (let j = 0; j < n; j++) { const lon = j * 360 / n; P.push(dirOf(lat(lon), lon)); }
  };
  // the foot, the underside and the band come first and are always whole
  ringAt(() => FOOT_LAT, 20); ringAt(() => -46, 20); ringAt(() => -29, 20); ringAt(bandLo, 20);
  ringAt((o) => (bandLo(o) + bandHi(o)) / 2, 20); ringAt(bandHi, 20);
  // the hollow: its middle, two rings down its side, the rim
  const clear = (d) => d.y > Math.sin((bandHi() + 1) * DEG);
  const around = (q, n, off) => {
    for (let j = 0; j < n; j++) {
      const t = (j + off) / n * Math.PI * 2;
      const a = q * DA;
      const d = DC.clone().multiplyScalar(Math.cos(a))
        .addScaledVector(DE1, Math.sin(a) * Math.cos(t)).addScaledVector(DE2, Math.sin(a) * Math.sin(t)).normalize();
      if (clear(d) && !near(d, 5.5 * DEG)) P.push(d);
    }
  };
  P.push(DC.clone());
  around(0.4, 7, 0); around(0.76, 14, 0.5); around(1.06, 22, 0);
  // the rest of the top, kept off the hollow
  for (const [lat, n] of [[28, 20], [41, 20], [54, 20], [67, 16], [79, 10], [90, 1]]) {
    for (let j = 0; j < n; j++) {
      const d = dirOf(lat, j * 360 / n);
      if (dimpleInfo(d).q > 1.3 && !near(d, 7 * DEG)) P.push(d);
    }
  }
  return P;
}

function mesh() {
  const P = points();
  const tris = hull(P);
  return { P, pos: P.map(surface), tris };
}

// triangulation of points on a sphere = their convex hull
function hull(P) {
  const J = P.map((p, i) => p.clone().multiplyScalar(1 + 1e-7 * Math.sin(i * 91.7)));
  const n = new V(), ab = new V(), ac = new V();
  const plane = (a, b, c) => {
    n.crossVectors(ab.subVectors(J[b], J[a]), ac.subVectors(J[c], J[a])).normalize();
    return { v: [a, b, c], n: n.clone(), o: n.dot(J[a]) };
  };
  // first tetrahedron
  let i0 = 0, i1 = 1, i2 = 2, i3 = -1;
  const f0 = plane(i0, i1, i2);
  let best = 0;
  J.forEach((p, i) => { const s = Math.abs(f0.n.dot(p) - f0.o); if (s > best) { best = s; i3 = i; } });
  const mid = new V().add(J[i0]).add(J[i1]).add(J[i2]).add(J[i3]).multiplyScalar(0.25);
  const make = (a, b, c) => { let f = plane(a, b, c); if (f.n.dot(mid) - f.o > 0) f = plane(a, c, b); return f; };
  let faces = [make(i0, i1, i2), make(i0, i1, i3), make(i0, i2, i3), make(i1, i2, i3)];
  for (let i = 0; i < J.length; i++) {
    if (i === i0 || i === i1 || i === i2 || i === i3) continue;
    const seen = faces.filter((f) => f.n.dot(J[i]) - f.o > 1e-12);
    if (!seen.length) continue;
    const edges = new Set();
    for (const f of seen) for (let k = 0; k < 3; k++) edges.add(f.v[k] + "," + f.v[(k + 1) % 3]);
    faces = faces.filter((f) => !seen.includes(f));
    for (const e of edges) {
      const [a, b] = e.split(",").map(Number);
      if (!edges.has(b + "," + a)) faces.push(plane(a, b, i));
    }
  }
  return faces.map((f) => f.v);
}

// ---------- noise ----------
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const u = smooth(0, 1, x - X), v = smooth(0, 1, y - Y), w = smooth(0, 1, z - Z);
  const c = (i, j, k) => hash(X + i, Y + j, Z + k);
  return mix(mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v),
             mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (p, s, o = 0) =>
  0.55 * noise(p.x * s + o, p.y * s, p.z * s) + 0.3 * noise(p.x * s * 2.1, p.y * s * 2.1 + o, p.z * s * 2.1) +
  0.15 * noise(p.x * s * 4.3, p.y * s * 4.3, p.z * s * 4.3 + o);

// distance to the nearest wall between random cells (for crazing)
function cellEdge(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  let a = 9, b = 9;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const cx = X + i, cy = Y + j, cz = Z + k;
    const dx = cx + hash(cx, cy, cz) - x, dy = cy + hash(cy, cz, cx + 7) - y, dz = cz + hash(cz, cx, cy + 13) - z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return b - a;
}

// ---------- paint ----------
const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const RED = rgb(0x784030), PALE = rgb(0x8a685a), DEEP = rgb(0x673426), CREAM = rgb(0xaaa28c), CREAM_SUN = rgb(0xb3ae9e);
const MUD = rgb(0xab9c84), DUST = rgb(0x97948e), CRACK = rgb(0x4a241f);

const VALVE = dirOf(-1, 40);
const CRAZE = dirOf(40, 54);         // beside the dimple

// short hairlines, nearly all running one way (along the hollow's edge)
const C1 = DC.clone().sub(CRAZE).projectOnPlane(CRAZE).normalize(), C2 = CRAZE.clone().cross(C1);
const HAIRS = [];
for (let i = 0; i < 30; i++) {
  const rnd = (k) => hash(i, k, 77);
  const rad = 0.0185 * Math.sqrt(rnd(1)), th = rnd(2) * Math.PI * 2;
  const x = rad * Math.cos(th) * 0.85, y = rad * Math.sin(th) * 1.15;
  const ang = Math.PI / 2 + (rnd(3) - 0.5) * 0.45, len = 0.0045 + 0.007 * rnd(4), bend = (rnd(5) - 0.5) * 0.0018;
  const ux = Math.cos(ang), uy = Math.sin(ang);
  HAIRS.push([x - ux * len / 2, y - uy * len / 2, x - uy * bend, y + ux * bend, x + ux * len / 2, y + uy * len / 2, 0.55 + 0.45 * rnd(6)]);
}
function hairs(x, y) {
  let best = 0;
  for (const [ax, ay, bx, by, cx, cy, strength] of HAIRS) {
    for (const [px, py, qx, qy, t0] of [[ax, ay, bx, by, 0], [bx, by, cx, cy, 0.5]]) {
      const dx = qx - px, dy = qy - py;
      const t = Math.min(1, Math.max(0, ((x - px) * dx + (y - py) * dy) / (dx * dx + dy * dy)));
      const dist = Math.hypot(x - px - t * dx, y - py - t * dy);
      const taper = Math.sin(Math.PI * (0.06 + 0.88 * (t0 + t * 0.5)));
      best = Math.max(best, (1 - smooth(0.15, 1, dist / (0.00062 * (0.55 + 0.45 * taper)))) * taper * strength);
    }
  }
  return best;
}

function lerpC(c, t, k) { for (let i = 0; i < 3; i++) c[i] += (t[i] - c[i]) * k; }

function paint(d, p) {   // d: direction from the centre, p: point on the mesh
  const lat = Math.asin(Math.max(-1, Math.min(1, d.y))) / DEG;
  const slow = fbm(p, 26, 3.1) - 0.5, mid = fbm(p, 70, 11) - 0.5;
  const { q, low } = dimpleInfo(d);
  const inside = 1 - smooth(0.75, 1.02, q);

  // red and the cream band
  const lo = bandLo(), hi = bandHi();
  const bandLat = lat + (noise(p.x * 90, p.y * 90, p.z * 90) - 0.5) * 0.5;
  const band = smooth(lo - 0.45, lo + 0.45, bandLat) * (1 - smooth(hi - 0.45, hi + 0.45, bandLat));
  const sun = smooth(16, 82, lat + slow * 38 + mid * 10) * (1 - 0.55 * inside);
  const c = RED.slice();
  lerpC(c, DEEP, 0.45 * inside);
  lerpC(c, PALE, sun * 0.95);
  // the underside gets less light, so its red is painted a little stronger
  const lift = 1 + 0.17 * smooth(-8, -38, lat);
  for (let i = 0; i < 3; i++) c[i] *= lift;
  const cr = CREAM.slice(); lerpC(cr, CREAM_SUN, sun);
  lerpC(c, cr, band);
  // the band is a moulded step: a soft dark and light edge
  for (const [e, s] of [[lo, -1], [hi, 1]]) {
    const t = lat - e;
    const dark = Math.exp(-(((t - 0.8 * s) / 0.75) ** 2));
    const lite = Math.exp(-(((t + 0.8 * s) / 0.75) ** 2));
    for (let i = 0; i < 3; i++) c[i] *= 1 - 0.12 * dark + 0.06 * lite;
  }
  // wear has taken a little off the band here and there, softly
  if (band > 0) lerpC(c, rgb(0x9a8f7c), band * smooth(0.56, 0.78, fbm(p, 34, 40)) * 0.35);

  // fine cracking: faint hairlines in one small patch
  if (d.angleTo(CRAZE) < 17 * DEG) lerpC(c, CRACK, hairs(d.dot(C1) * R, d.dot(C2) * R) * 0.5);

  // the bowl's own shade: under its upper edge, light on the wall that faces up
  if (q < 1.05) {
    const up = d.dot(DE2) / Math.sin(DA);
    const fill = 1 - smooth(0.8, 1.04, q);
    const cres = Math.exp(-(((q - 0.7) / 0.25) ** 2)) * smooth(-0.35, 0.6, up);
    const k = 1 - fill * (0.05 + 0.05 * smooth(-0.45, 0.6, up) - 0.12 * smooth(0.05, 0.65, -up)) - 0.14 * cres;
    for (let i = 0; i < 3; i++) c[i] *= k;
  }
  // the rounded rim, rubbed a little lighter all the way round
  const rim = Math.exp(-(((q - 1.07) / 0.13) ** 2)) * (0.6 + noise(p.x * 45, p.y * 45, p.z * 45) * 0.8);
  for (let i = 0; i < 3; i++) c[i] *= 1 + 0.1 * rim * (0.7 + 0.6 * low);

  // thin grey dust: in the hollow and at the back
  const hollow = Math.exp(-(((q - 0.3) / 0.45) ** 2)) * smooth(-0.3, 0.7, -d.dot(DE2) + 0.25);
  const back = smooth(0.2, 0.95, -d.z) * smooth(-35, 30, lat) * (1 - smooth(45, 75, lat));
  lerpC(c, DUST, Math.min(0.26, hollow * 0.2 + back * 0.12) * (0.75 + fbm(p, 50, 21) * 0.5));

  // mud dried round the foot: one soft band on the lowest 25 mm or so
  const h = p.y + (fbm(p, 55, 9) - 0.5) * 0.009 + (noise(p.x * 230, p.y * 230, p.z * 230) - 0.5) * 0.004;
  const mud = 1 - smooth(0.02, 0.029, h);
  if (mud > 0) {
    const mc = MUD.slice();
    const tone = 0.95 + 0.26 * fbm(p, 90, 30);
    for (let i = 0; i < 3; i++) mc[i] *= tone;
    lerpC(c, mc, mud * 0.95);
  }

  // valve seat
  const va = d.angleTo(VALVE) * R;
  if (va < 0.022) {
    const k = Math.exp(-(((va - 0.0072) / 0.0013) ** 2));
    for (let i = 0; i < 3; i++) c[i] *= 1 - 0.2 * k;
  }

  // grain and slow unevenness
  const g = 1 + (noise(p.x * 520, p.y * 520, p.z * 520) - 0.5) * 0.085
    + (noise(p.x * 260, p.y * 260, p.z * 260) - 0.5) * 0.04 + slow * 0.13 + mid * 0.06;
  return [c[0] * g, c[1] * g, c[2] * g];
}

// ---------- texture atlas: six cube faces ----------
const FACES = [
  [new V(0, 0, 1), new V(1, 0, 0), new V(0, 1, 0)], [new V(0, 0, -1), new V(-1, 0, 0), new V(0, 1, 0)],
  [new V(1, 0, 0), new V(0, 0, -1), new V(0, 1, 0)], [new V(-1, 0, 0), new V(0, 0, 1), new V(0, 1, 0)],
  [new V(0, 1, 0), new V(1, 0, 0), new V(0, 0, -1)], [new V(0, -1, 0), new V(1, 0, 0), new V(0, 0, 1)],
];
const W = 1024, H = 1024, TW = 341, TH = 500, PAD = 4;

export default function make() {
  const { P, pos, tris } = mesh();
  const footY = 1e-5;
  const isFoot = (t) => t.every((i) => pos[i].y < footY);

  // smooth normals, the foot face left out so its edge stays a fold
  const nrm = P.map(() => new V());
  for (const t of tris) {
    if (isFoot(t)) continue;
    const [a, b, c] = t.map((i) => pos[i]);
    const fn = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    for (let k = 0; k < 3; k++) {
      const u = pos[t[(k + 1) % 3]].clone().sub(pos[t[k]]), v = pos[t[(k + 2) % 3]].clone().sub(pos[t[k]]);
      nrm[t[k]].addScaledVector(fn, u.angleTo(v));
    }
  }
  nrm.forEach((n) => n.normalize());

  // give each triangle a cube face and find how much of each face is used
  const faceOf = tris.map((t) => {
    const m = t.reduce((s, i) => s.add(P[i]), new V()).normalize();
    let best = 0;
    FACES.forEach((f, k) => { if (m.dot(f[0]) > m.dot(FACES[best][0])) best = k; });
    return best;
  });
  const proj = (d, k) => { const [n, x, y] = FACES[k], z = d.dot(n); return [d.dot(x) / z, d.dot(y) / z]; };
  const box = FACES.map(() => [9, 9, -9, -9]);
  tris.forEach((t, j) => t.forEach((i) => {
    const [x, y] = proj(P[i], faceOf[j]), b = box[faceOf[j]];
    b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y);
  }));
  const tile = (k) => [(k % 3) * TW, Math.floor(k / 3) * TH];
  const uvOf = (d, k) => {
    const [x, y] = proj(d, k), b = box[k], [ox, oy] = tile(k);
    const px = ox + PAD + (x - b[0]) / (b[2] - b[0]) * (TW - 2 * PAD);
    const py = oy + PAD + (b[3] - y) / (b[3] - b[1]) * (TH - 2 * PAD);
    return [px / W, 1 - py / H];
  };

  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext("2d");
  g.fillStyle = "#8f453b"; g.fillRect(0, 0, W, H);
  const img = g.getImageData(0, 0, W, H), D = img.data;
  const done = new Uint8Array(W * H);
  const d = new V(), p = new V();
  // every triangle, then a margin round it for the mipmaps
  for (const margin of [0, 5]) tris.forEach((t, j) => {
    const q = t.map((i) => { const [u, v] = uvOf(P[i], faceOf[j]); return [u * W, (1 - v) * H]; });
    const [[ax, ay], [bx, by], [cx, cy]] = q;
    const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(det) < 1e-9) return;
    // barycentric change per pixel of distance from each edge
    const k = [Math.hypot(cx - bx, cy - by), Math.hypot(ax - cx, ay - cy), Math.hypot(bx - ax, by - ay)].map((l) => -(margin + 0.01) * l / Math.abs(det));
    const [ox, oy] = tile(faceOf[j]);
    const x0 = Math.max(ox, Math.floor(Math.min(ax, bx, cx) - margin)), x1 = Math.min(ox + TW - 1, Math.ceil(Math.max(ax, bx, cx) + margin));
    const y0 = Math.max(oy, Math.floor(Math.min(ay, by, cy) - margin)), y1 = Math.min(oy + TH - 1, Math.ceil(Math.max(ay, by, cy) + margin));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const n = y * W + x;
      if (done[n]) continue;
      const w0 = ((by - cy) * (x + 0.5 - cx) + (cx - bx) * (y + 0.5 - cy)) / det;
      const w1 = ((cy - ay) * (x + 0.5 - cx) + (ax - cx) * (y + 0.5 - cy)) / det;
      const w2 = 1 - w0 - w1;
      if (w0 < k[0] || w1 < k[1] || w2 < k[2]) continue;
      d.set(0, 0, 0).addScaledVector(P[t[0]], w0).addScaledVector(P[t[1]], w1).addScaledVector(P[t[2]], w2).normalize();
      p.set(0, 0, 0).addScaledVector(pos[t[0]], w0).addScaledVector(pos[t[1]], w1).addScaledVector(pos[t[2]], w2);
      const col = paint(d, p);
      D[n * 4] = col[0]; D[n * 4 + 1] = col[1]; D[n * 4 + 2] = col[2]; D[n * 4 + 3] = 255;
      done[n] = 1;
    }
  });
  // swatch for the valve plug, along the bottom strip: the band's own colour, its edge darker
  const cream = paint(VALVE, surface(VALVE));
  for (let j = TH * 2; j < H; j++) for (let i = 0; i < W; i++) {
    const n = 1 + (noise(i * 0.5, j * 0.5, 0) - 0.5) * 0.07 + (noise(i * 0.07, j * 0.2, 5) - 0.5) * 0.06;
    const k = i < W / 2 ? 0.72 : 0.95;
    const o = (j * W + i) * 4;
    D[o] = cream[0] * n * k; D[o + 1] = cream[1] * n * k; D[o + 2] = cream[2] * n * k; D[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68, metalness: 0 });

  // body geometry
  const position = [], normal = [], uv = [];
  tris.forEach((t, j) => {
    const foot = isFoot(t);
    for (const i of t) {
      position.push(...pos[i].toArray());
      normal.push(...(foot ? [0, -1, 0] : nrm[i].toArray()));
      uv.push(...uvOf(P[i], faceOf[j]));
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const body = new THREE.Mesh(geo, mat);
  body.name = "ball";

  const group = new THREE.Group();
  group.name = "rubber ball";
  group.add(body, valve(body, mat));
  return group;
}

// the valve plug: a small flat stopper seated on the facets of the ball
function valve(body, mat) {
  body.updateMatrixWorld(true);
  const centre = new V(0, FOOT, 0);
  const ray = new THREE.Raycaster();
  // cast inwards from outside, so the front sides are hit
  const cast = (to) => {
    const out = to.clone().sub(centre).normalize();
    ray.set(centre.clone().addScaledVector(out, 0.3), out.negate());
    return ray.intersectObject(body)[0];
  };
  const hit = cast(surface(VALVE));
  const n = hit.face.normal.clone().lerp(hit.point.clone().sub(centre).normalize(), 0.5).normalize();
  const e1 = new V(0, 1, 0).cross(n).normalize(), e2 = n.clone().cross(e1);
  const N = 10, base = [], top = [];
  for (let i = 0; i < N; i++) {
    const t = i / N * Math.PI * 2;
    const off = e1.clone().multiplyScalar(Math.cos(t)).addScaledVector(e2, Math.sin(t));
    const b = cast(hit.point.clone().addScaledVector(off, 0.006)).point;
    base.push(b.addScaledVector(n, -0.0006));
    top.push(hit.point.clone().addScaledVector(off, 0.0052).addScaledVector(n, 0.0013));
  }
  const position = [], normal = [], uv = [];
  const push = (p, nn, u, v) => { position.push(p.x, p.y, p.z); normal.push(nn.x, nn.y, nn.z); uv.push(u, v); };
  const radial = (p) => p.clone().sub(hit.point).projectOnPlane(n).normalize().addScaledVector(n, 0.45).normalize();
  const vv = 12 / H;
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    for (const [p, u] of [[base[i], 0.1], [base[j], 0.3], [top[j], 0.3], [base[i], 0.1], [top[j], 0.3], [top[i], 0.1]])
      push(p, radial(p), u, vv);
  }
  const flat = (p) => {
    const q = p.clone().sub(hit.point);
    push(p, n, 0.75 + q.dot(e1) * 1000 / W, vv + q.dot(e2) * 1000 / H);
  };
  for (let i = 1; i < N - 1; i++) { flat(top[0]); flat(top[i]); flat(top[i + 1]); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(geo, mat);
  m.name = "plug";
  return m;
}
