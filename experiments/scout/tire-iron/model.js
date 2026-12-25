import * as THREE from "three";

// Four-way lug wrench, old garage find. Built flat in millimetres (cross in XZ,
// axes at y = 0), then settled on its three socket cups and scaled to metres.

const TEX = 512;
const RAD = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);
const BAR = 10;            // bar radius
const TEAR = 54 * RAD;     // where the split cup is torn: up, towards the front
const STRIP = 96 / 385;    // texture rows per degree round an arm
const HUB_D = 34;          // where the round bar starts to flatten
const SH_D = 187, BASE_D = 200, MOUTH_D = 240, FLOOR_D = 214;

// ---------- noise ----------
function hash(x, y, z) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = t => t * t * (3 - 2 * t);
  const fx = s(x - xi), fy = s(y - yi), fz = s(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), fx), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), fx), fy),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), fx), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), fx), fy),
    fz);
}
const nz = (p, mm, o = 0) => vnoise(p.x / mm + o, p.y / mm + o * 1.7, p.z / mm - o);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hex = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ---------- mesh collection ----------
const tris = [];
function tri(a, b, c, hint, group, info) {
  const n = new THREE.Vector3().subVectors(b.p, a.p).cross(new THREE.Vector3().subVectors(c.p, a.p));
  if (n.dot(hint) < 0) [b, c] = [c, b];
  tris.push({ v: [a, b, c], group, info });
}
// walk two ordered strips by angle: a.length-1 + b.length-1 triangles
function stitch(a, b, emit) {
  let i = 0, j = 0;
  while (i < a.length - 1 || j < b.length - 1) {
    const adv = j >= b.length - 1 || (i < a.length - 1 && a[i + 1].t <= b[j + 1].t);
    if (adv) { emit(a[i], b[j], a[i + 1]); i++; }
    else { emit(a[i], b[j], b[j + 1]); j++; }
  }
}
const closed = list => {
  const s = list.slice().sort((x, y) => x.t - y.t);
  // the closing point needs its own UV, one full turn further down the strip
  s.push({ ...s[0], t: s[0].t + 360, uv: [s[0].uv[0], s[0].uv[1] + Math.min(360, 382.5 - s[0].t) * STRIP] });
  return s;
};

// ---------- arms ----------
const arms = [
  { dir: new THREE.Vector3(1, 0, 0), R: 15.5, af: 17, label: "17" },
  { dir: new THREE.Vector3(0, 0, 1), R: 16.5, af: 19, label: "19", split: true },
  { dir: new THREE.Vector3(0, 0, -1), R: 17.5, af: 21, label: "21" },
  { dir: new THREE.Vector3(-1, 0, 0), pry: true },
];
arms.forEach((A, i) => { A.i = i; A.lat = new THREE.Vector3().crossVectors(UP, A.dir); });

const P = (A, d, a, b) => A.dir.clone().multiplyScalar(d).addScaledVector(A.lat, a).addScaledVector(UP, b);

// strip UV: along the arm across the page, round the bar down it
function armV(A, p, t, d) {
  return { p, t, d, uv: [d / 245 * TEX, A.i * 96 + t * STRIP] };
}
function ring(A, d, r, centre, dir2) {
  const out = [];
  const C = centre || P(A, d, 0, 0);
  const lat = dir2 ? new THREE.Vector3().crossVectors(UP, dir2).normalize() : A.lat;
  const up = dir2 ? new THREE.Vector3().crossVectors(dir2, lat).normalize() : UP;
  for (let k = 0; k < 8; k++) {
    const th = 22.5 + 45 * k;
    const p = C.clone().addScaledVector(lat, r * Math.cos(th * RAD)).addScaledVector(up, r * Math.sin(th * RAD));
    const v = armV(A, p, (th + 90) % 360, d);
    v.axis = C;
    out.push(v);
  }
  return closed(out);
}
function tube(A, r0, r1, group, kind) {
  stitch(r0, r1, (a, b, c) => {
    const mid = new THREE.Vector3().add(a.p).add(b.p).add(c.p).divideScalar(3);
    const ax = new THREE.Vector3().add(a.axis).add(b.axis).add(c.axis).divideScalar(3);
    tri(a, b, c, mid.sub(ax), group, { kind, arm: A });
  });
}

// flattened welded middle: each arm runs into its two mitre edges
function hub(A) {
  const w = 17;
  const seam = [
    [20, w, w, 5.2], [90, 0, 0, 7.6], [160, w, -w, 5.2],
    [200, w, -w, -5.2], [270, 0, 0, -7.6], [340, w, w, -5.2],
  ].map(([th, d, a, b]) => {
    const v = armV(A, P(A, d, a, b), (th + 90) % 360, d);
    v.axis = P(A, d, 0, 0);
    return v;
  });
  tube(A, closed(seam), ring(A, HUB_D, BAR), "bar", "bar");
}

function cup(A) {
  const R = A.R, hr = A.af / Math.sqrt(3), spread = A.split ? 1 : 0;
  const top = A.split ? TEAR / RAD : 90; // first corner of the cup, where any split is
  // a point of the cup: angle th (up = 90), radius, distance; open = 0..1 how far the split gapes there
  const pt = (th, r, d, open, side) => {
    let delta = ((th - top) % 360 + 360) % 360;
    if (delta > 180) delta -= 360;
    if (side) delta = side * 1e-3;
    const near = 1 - Math.abs(delta) / 180;
    const bend = spread * open * near ** 5;
    const ang = th * RAD, sg = Math.sign(delta);
    const rr = r + 5 * bend;
    return P(A, d, rr * Math.cos(ang) - sg * 2.9 * bend, rr * Math.sin(ang));
  };
  const sideOf = (k, n) => (k === 0 ? 1 : k === n ? -1 : 0);
  const wallUV = (k, d) => [A.i * 170 + 2 + k / 10 * 166, 386 + (d - BASE_D) / (MOUTH_D - BASE_D) * 68];
  const faceUV = p => {
    const a = p.dot(A.lat), b = p.y;
    return [A.i * 56 + 28 + a * 1.25, 484 - b * 1.25];
  };
  const inUV = (k, d) => [200 + A.i * 104 + k / 6 * 74, 458 + (MOUTH_D - d) / (MOUTH_D - FLOOR_D) * 50];

  const base = [], mouth = [], face = [], lipIn = [], deepFace = [], deep = [];
  for (let k = 0; k <= 10; k++) {
    const th = top + 36 * k, s = sideOf(k, 10);
    base.push({ p: pt(th, R, BASE_D, 0), t: 36 * k, uv: wallUV(k, BASE_D) });
    const m = pt(th, R, MOUTH_D, 1, s);
    mouth.push({ p: m, t: 36 * k, uv: wallUV(k, MOUTH_D) });
    face.push({ p: m, t: 36 * k, uv: faceUV(m) });
  }
  for (let k = 0; k <= 6; k++) {
    const th = top + 60 * k, s = sideOf(k, 6);
    const m = pt(th, hr, MOUTH_D, 1, s);
    deepFace.push({ p: m, t: 60 * k, uv: faceUV(m) });
    lipIn.push({ p: m, t: 60 * k, uv: inUV(k, MOUTH_D) });
    deep.push({ p: pt(th, hr, FLOOR_D, 0), t: 60 * k, uv: inUV(k, FLOOR_D) });
  }
  const info = kind => ({ kind, arm: A });
  // shoulder, forged out of the bar end
  const armEnd = ring(A, SH_D, BAR);
  const baseRing = closed(base.slice(0, 10).map(v => {
    const th = (top + v.t) % 360, t = (th + 90) % 360;
    return { ...armV(A, v.p, t, BASE_D), axis: P(A, BASE_D, 0, 0) };
  }));
  tube(A, armEnd, baseRing, "sh" + A.i, "shoulder");
  // wall
  stitch(base, mouth, (a, b, c) => {
    const mid = new THREE.Vector3().add(a.p).add(b.p).add(c.p).divideScalar(3);
    tri(a, b, c, mid.sub(P(A, mid.dot(A.dir), 0, 0)), "wall" + A.i, info("wall"));
  });
  stitch(face, deepFace, (a, b, c) => tri(a, b, c, A.dir, null, info("face")));
  stitch(deep, lipIn, (a, b, c) => {
    const mid = new THREE.Vector3().add(a.p).add(b.p).add(c.p).divideScalar(3);
    tri(a, b, c, P(A, mid.dot(A.dir), 0, 0).sub(mid), null, info("inner"));
  });
  // floor of the hex
  const fl = deep.slice(0, 6).map(v => ({ p: v.p, uv: [200 + A.i * 104 + 88 + v.p.dot(A.lat) * 0.8, 484 - v.p.y * 0.8] }));
  for (let k = 1; k < 5; k++) tri(fl[0], fl[k], fl[k + 1], A.dir, null, info("floor"));
  // the two torn faces of the split
  if (A.split) {
    [[0, 0, 1], [10, 6, -1]].forEach(([ko, ki, sgn], n) => {
      const x = 171 + n * 14;
      const q = [
        { p: base[ko].p, uv: [x, 458] }, { p: mouth[ko].p, uv: [x, 508] },
        { p: deepFace[ki].p, uv: [x + 10, 508] }, { p: deep[ki].p, uv: [x + 10, 475] },
      ];
      const h = A.lat.clone().multiplyScalar(sgn);
      tri(q[0], q[1], q[2], h, null, info("torn"));
      tri(q[0], q[2], q[3], h, null, info("torn"));
    });
  }
}

// bent pry arm: kinked part way out, swung forward and lifted a little
const KINK = 116;
const pryArm = arms[3];
const bentDir = pryArm.dir.clone()
  .applyAxisAngle(UP, 16 * RAD)
  .multiplyScalar(Math.cos(4 * RAD)).addScaledVector(UP, Math.sin(4 * RAD)).normalize();

function pry(A) {
  const K = P(A, KINK, 0, 0);
  const half = bentDir.clone().add(A.dir).normalize();
  const flat = K.clone().addScaledVector(bentDir, 204 - KINK);
  const r0 = ring(A, HUB_D, BAR);
  const r1 = ring(A, KINK, BAR, K, half);
  const r2 = ring(A, 204, BAR, flat, bentDir);
  tube(A, r0, r1, "bar", "bar");
  tube(A, r1, r2, "bar", "bar");
  const lat = new THREE.Vector3().crossVectors(UP, bentDir).normalize();
  const tipC = K.clone().addScaledVector(bentDir, 240 - KINK);
  const edge = closed([0, 180].map((th, n) => {
    const v = armV(A, tipC.clone().addScaledVector(lat, (n ? -1 : 1) * 12.5), (th + 90) % 360, 240);
    v.axis = tipC;
    return v;
  }));
  stitch(r2, edge, (a, b, c) => {
    const mid = new THREE.Vector3().add(a.p).add(b.p).add(c.p).divideScalar(3);
    const ax = new THREE.Vector3().add(a.axis).add(b.axis).add(c.axis).divideScalar(3);
    const out = mid.sub(ax);
    tri(a, b, c, out, out.y > 0 ? "tipTop" : "tipBot", { kind: "bar", arm: A });
  });
}

function build() {
  tris.length = 0;
  for (const A of arms) {
    hub(A);
    if (A.pry) pry(A);
    else {
      tube(A, ring(A, HUB_D, BAR), ring(A, SH_D, BAR), "bar", "bar");
      cup(A);
    }
  }
}

// ---------- paint ----------
const DIGITS = {
  "1": [[0.08, 0.76], [0.36, 1], [0.36, 0]],
  "2": [[0, 0.78], [0.16, 1], [0.46, 1], [0.6, 0.8], [0.54, 0.6], [0, 0], [0.62, 0]],
  "7": [[0, 1], [0.62, 1], [0.2, 0]],
  "9": [[0.6, 0.66], [0.44, 0.48], [0.16, 0.48], [0, 0.66], [0, 0.84], [0.16, 1], [0.44, 1], [0.6, 0.82], [0.56, 0.3], [0.36, 0], [0.08, 0.04]],
};
function textDist(label, x, y) { // mm, origin at the label's lower left
  const H = 7.4;
  let best = 99;
  for (let c = 0; c < label.length; c++) {
    const pts = DIGITS[label[c]];
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i][0] * H + c * H * 0.9, ay = pts[i][1] * H;
      const bx = pts[i + 1][0] * H + c * H * 0.9, by = pts[i + 1][1] * H;
      const dx = bx - ax, dy = by - ay;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
    }
  }
  return best;
}

const PAINT = hex(0x2b2a28), STEEL = hex(0x6b6863), STEEL_HI = hex(0x827f77);
const RUST_A = hex(0x523b2e), RUST_B = hex(0x6c4f3c), DIM = hex(0x1e1a17);

function shade(p, info) {
  const A = info.arm, kind = info.kind;
  const along = p.dot(A.dir), side = p.dot(A.lat);
  const grain = (nz(p, 0.9, 3) - 0.5) * 0.11 + (nz(p, 2.1, 9) - 0.5) * 0.05;
  const long = kind === "bar" || kind === "shoulder" ? { x: along / 5 + A.i * 31, y: p.y, z: side } : p;
  const slow = (nz(long, 16, 5) - 0.5) * 0.11 + (nz(long, 8, 2) - 0.5) * 0.04;
  let c = PAINT.slice();

  // worn to steel where hands turned it: one long soft patch on top of each arm
  if (kind === "bar") {
    const ragged = (nz(p, 5, 11) - 0.5) * 0.6 + (nz(p, 2.2, 13) - 0.5) * 0.5;
    const mid = 122 + [5, -6, 2, -4][A.i];
    const run = 1 - smooth(16, 64, Math.abs(along - mid) + ragged * 16);
    const top = smooth(-1, 9.5, p.y + ragged * 6);
    c = mix(c, STEEL, run * top * (0.8 + ragged * 0.35));
  }
  // paint gone off the hard edges and working ends
  if (kind === "wall") {
    const e = Math.max(smooth(234.5, 240, along + (nz(p, 3.5, 21) - 0.5) * 7),
      smooth(204, 200, along + (nz(p, 3.5, 23) - 0.5) * 5) * 0.7);
    c = mix(c, STEEL, e * 0.9);
    if (A.split && side * Math.cos(TEAR) + p.y * Math.sin(TEAR) > 0) {
      const off = Math.abs(side * Math.sin(TEAR) - p.y * Math.cos(TEAR));
      c = mix(c, STEEL_HI, smooth(6.5, 3.2, off + (nz(p, 2, 25) - 0.5) * 2) * 0.7);
    }
  }
  if (A.pry) {
    const tipAlong = (p.x - -KINK) * bentDir.x + p.z * bentDir.z + p.y * bentDir.y + KINK;
    const e = smooth(216, 236, tipAlong + (nz(p, 5, 29) - 0.5) * 16);
    c = mix(c, STEEL_HI, e * 0.85);
  }
  if (kind === "face") {
    const rad = Math.hypot(side, p.y);
    const w = smooth(A.R - 5, A.R, rad + (nz(p, 3, 31) - 0.5) * 5);
    c = mix(mix(c, STEEL, 0.45), STEEL_HI, w * 0.75);
  }

  // rust film: round the crossing, fading away along each arm
  const rc = Math.hypot(p.x, p.z);
  const jag = (nz(p, 9, 41) - 0.5) * 14 + (nz(p, 3.5, 43) - 0.5) * 11 + (nz(p, 1.6, 47) - 0.5) * 7;
  let rust = smooth(72, 10, rc + jag) * 0.86;
  // and in and about the cups
  if (kind === "inner") rust = 0.72 + 0.28 * smooth(236, 220, along);
  if (kind === "floor") rust = 1;
  if (kind === "face") {
    const rad = Math.hypot(side, p.y);
    rust = Math.max(rust, smooth(A.R - 2, A.af / 2, rad + (nz(p, 2.5, 51) - 0.5) * 6) * 0.95);
  }
  if (kind === "torn") rust = 0.45 * nz(p, 4, 59);
  if (rust > 0.001) {
    const tone = mix(RUST_A, RUST_B, smooth(0.25, 0.75, nz(p, 7, 61) * 0.6 + nz(p, 2.4, 67) * 0.4));
    const dabs = nz(p, 4.5, 71) * 0.5 + nz(p, 1.8, 73) * 0.5;
    c = mix(c, tone, Math.min(1, rust * (0.62 + 0.75 * smooth(0.25, 0.75, dabs))));
    if (nz(p, 1.0, 79) > 0.74) c = mix(c, RUST_A, 0.3 * rust);
  }

  // weld bead along the two mitres
  if (kind === "bar" && rc < 34) {
    const off = (Math.abs(p.x) - Math.abs(p.z)) / Math.SQRT2 + (nz(p, 3, 83) - 0.5) * 1.4;
    const t = (Math.abs(p.x) + Math.abs(p.z)) / Math.SQRT2;
    const fade = smooth(27, 22, t);
    const bead = smooth(4.2, 1.4, Math.abs(off)) * fade;
    const ripple = Math.sin(t * 2.1 + nz(p, 4, 87) * 4 + Math.abs(off) * 0.9);
    c = mix(c, mix(RUST_B, STEEL, 0.5), bead * (0.28 + 0.2 * ripple));
    const groove = smooth(2.2, 0, Math.abs(off - 3.8)) * fade;
    c = mix(c, DIM, groove * 0.3 * smooth(0.2, 0.6, nz(p, 6, 97)));
  }

  // inside of the sockets: dim, deeper is darker, flats told apart
  if (kind === "inner") c = mix(c, DIM, smooth(240, 214, along) * 0.62 + 0.08);
  if (kind === "floor") c = mix(c, DIM, 0.62);
  if (kind === "torn") c = mix(mix(c, STEEL, 0.4), DIM, 0.3 + smooth(236, 208, along) * 0.45);

  // size stamped into the upper flat
  if (kind === "bar" && !A.pry && p.y > 7.5) {
    const x = along - 162, y = side + 3.7;
    if (x > -3 && x < 17 && y > -3 && y < 11) {
      const lit = textDist(A.label, x - 0.45, y + 0.65);
      const d = textDist(A.label, x, y);
      c = mix(c, STEEL_HI, smooth(1.25, 0.6, lit) * 0.95);
      c = mix(c, DIM, smooth(1.05, 0.55, d));
    }
  }
  const k = 1 + grain + slow;
  return [c[0] * k, c[1] * k, c[2] * k];
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const img = g.createImageData(TEX, TEX);
  const px = img.data;
  for (let i = 0; i < px.length; i += 4) { px[i] = 45; px[i + 1] = 41; px[i + 2] = 38; px[i + 3] = 255; }
  const done = new Uint8Array(TEX * TEX); // 1 = margin, 2 = true inside
  const p = new THREE.Vector3();
  for (const T of tris) {
    const [a, b, c] = T.v;
    const [ax, ay] = a.uv, [bx, by] = b.uv, [cx, cy] = c.uv;
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(den) < 1e-6) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - 2)), x1 = Math.min(TEX - 1, Math.ceil(Math.max(ax, bx, cx) + 2));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - 2)), y1 = Math.min(TEX - 1, Math.ceil(Math.max(ay, by, cy) + 2));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const qx = x + 0.5, qy = y + 0.5;
      let u = ((by - cy) * (qx - cx) + (cx - bx) * (qy - cy)) / den;
      let v = ((cy - ay) * (qx - cx) + (ax - cx) * (qy - cy)) / den;
      let w = 1 - u - v;
      const inside = u >= -1e-4 && v >= -1e-4 && w >= -1e-4;
      const at = y * TEX + x;
      if (!inside) {
        if (done[at]) continue;
        const cu = Math.max(0, u), cv2 = Math.max(0, v), cw = Math.max(0, w), s = cu + cv2 + cw;
        u = cu / s; v = cv2 / s; w = cw / s;
        const ex = u * ax + v * bx + w * cx - qx, ey = u * ay + v * by + w * cy - qy;
        if (ex * ex + ey * ey > 5) continue;
      }
      p.set(0, 0, 0).addScaledVector(a.p, u).addScaledVector(b.p, v).addScaledVector(c.p, w);
      const col = shade(p, T.info);
      px[at * 4] = col[0]; px[at * 4 + 1] = col[1]; px[at * 4 + 2] = col[2];
      done[at] = inside ? 2 : 1;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  build();
  // normals: smooth within a group, hard everywhere else
  const sums = new Map();
  const key = (p, g) => `${g}:${Math.round(p.x * 100)},${Math.round(p.y * 100)},${Math.round(p.z * 100)}`;
  for (const T of tris) {
    const [a, b, c] = T.v.map(v => v.p);
    T.n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    if (!T.group) continue;
    [[a, b, c], [b, c, a], [c, a, b]].forEach(([o, q, r]) => {
      const w = q.clone().sub(o).angleTo(r.clone().sub(o));
      const k = key(o, T.group);
      if (!sums.has(k)) sums.set(k, new THREE.Vector3());
      sums.get(k).addScaledVector(T.n, w);
    });
  }
  const pos = [], nor = [], uv = [];
  for (const T of tris) for (const v of T.v) {
    pos.push(v.p.x, v.p.y, v.p.z);
    const n = T.group ? sums.get(key(v.p, T.group)).clone().normalize() : T.n;
    nor.push(n.x, n.y, n.z);
    uv.push(v.uv[0] / TEX, 1 - v.uv[1] / TEX);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const map = paint();

  // settle on the three cups, turn, and stand the origin under the middle
  const [c0, c1, c2] = [arms[0], arms[1], arms[2]].map(A => P(A, MOUTH_D, 0, -A.R));
  const n = c1.clone().sub(c0).cross(c2.clone().sub(c0)).normalize();
  if (n.y < 0) n.negate();
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(n, UP));
  geo.rotateY(-15 * RAD);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  geo.scale(0.001, 0.001, 0.001);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.66, metalness: 0.38 });
  mat.name = "old black paint on steel";
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "wrench";
  const group = new THREE.Group();
  group.name = "tire iron";
  group.add(mesh);
  return group;
}
