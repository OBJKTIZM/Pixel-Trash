import * as THREE from "three";

// Abandoned city bicycle, baseline: the look of experiments/scout/bicycle at the fewest triangles.
// Metres, Y up, front +Z. Both wheels come off: each is one mesh, placed by its own axle.
//
// Most bars here are "gutters": a 3-sided tube with one side left out. The outline is the same as the full
// tube's from every side, for 4 triangles instead of 6, and two-sided faces show the inside of the other two.

const V = THREE.Vector3;
const P = (x, y, z) => new V(x, y, z);
const CELL = { frame: 0, rubber: 1, steel: 2, leather: 3, black: 4, chrome: 5, red: 6, rust: 7 };

// ---------------------------------------------------------------- texture
function makeTexture() {
  const S = 1024, C = 256;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const ctx = cv.getContext("2d");
  const img = ctx.createImageData(S, S);
  const d = img.data;
  const hash = (x, y, s) => {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  const vn = (x, y, s) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hash(x0, y0, s), b = hash(x0 + 1, y0, s), c = hash(x0, y0 + 1, s), e = hash(x0 + 1, y0 + 1, s);
    return (a + (b - a) * sx) * (1 - sy) + (c + (e - c) * sx) * sy;
  };
  const fbm = (x, y, s, sc) =>
    vn(x / sc, y / sc, s) * 0.55 + vn(x / (sc / 2.3), y / (sc / 2.3), s + 11) * 0.3 + vn(x / (sc / 5), y / (sc / 5), s + 23) * 0.15;
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;

  for (let py = 0; py < S; py++) {
    for (let px = 0; px < S; px++) {
      const cell = ((py / C) | 0) * 4 + ((px / C) | 0);
      const lx = px % C;
      const fine = hash(px, py, 3) - 0.5;
      const lo = fbm(px, py, cell * 7 + 1, 60);
      const rm = ss(0.5, 0.62, fbm(px, py, cell * 7 + 2, 40));
      const rv = 0.75 + 0.5 * vn(px / 5, py / 5, 8);
      let r, g, b;
      switch (cell) {
        case 0: { // faded teal paint, rust, chips
          const f = ss(0.35, 0.7, lo);
          r = mix(58, 118, f); g = mix(104, 146, f); b = mix(98, 132, f);
          const chip = ss(0.77, 0.8, vn(px / 7, py / 7, 99));
          r = mix(r, 112, chip); g = mix(g, 98, chip); b = mix(b, 92, chip);
          r = mix(r, 130 * rv, rm); g = mix(g, 68 * rv, rm); b = mix(b, 32 * rv, rm);
          r += fine * 16; g += fine * 16; b += fine * 16;
          break;
        }
        case 1: { // rubber with tread and dust
          const tread = (lx % 12) < 5 ? -9 : 0;
          const dust = ss(0.55, 0.8, lo) * 38;
          r = g = b = 30 + lo * 10 + fine * 9 + tread + dust;
          r += dust * 0.15;
          break;
        }
        case 2: { // rusty steel
          r = 100 + lo * 20; g = 94 + lo * 18; b = 90 + lo * 16;
          const m = ss(0.42, 0.55, fbm(px, py, 31, 30));
          r = mix(r, 142 * rv, m); g = mix(g, 76 * rv, m); b = mix(b, 36 * rv, m);
          r += fine * 14; g += fine * 14; b += fine * 14;
          break;
        }
        case 3: { // cracked leather
          const worn = ss(0.5, 0.75, lo);
          r = mix(92, 140, worn); g = mix(58, 100, worn); b = mix(34, 66, worn);
          const cr = 1 - ss(0, 0.04, Math.abs(vn(px / 10, py / 10, 5) - 0.5));
          r = mix(r, 30, cr * 0.9); g = mix(g, 18, cr * 0.9); b = mix(b, 10, cr * 0.9);
          r += fine * 12; g += fine * 12; b += fine * 12;
          break;
        }
        case 4: { // black plastic, worn
          const w = ss(0.55, 0.8, lo) * 50;
          r = g = b = 34 + w + fine * 10;
          break;
        }
        case 5: { // dull chrome, pitted
          const v = 112 + (lo - 0.5) * 50;
          r = v; g = v + 2; b = v - 3;
          const m = ss(0.58, 0.68, fbm(px, py, 22, 25));
          r = mix(r, 120, m); g = mix(g, 70, m); b = mix(b, 40, m);
          const pit = ss(0.8, 0.85, vn(px / 4, py / 4, 41));
          r -= pit * 60; g -= pit * 60; b -= pit * 60;
          r += fine * 12; g += fine * 12; b += fine * 12;
          break;
        }
        case 6: { // red reflector, dirty
          r = 165 + lo * 40; g = 24 + lo * 10; b = 24 + lo * 10;
          const dirt = ss(0.6, 0.8, lo);
          r = mix(r, 90, dirt); g = mix(g, 60, dirt); b = mix(b, 45, dirt);
          r += fine * 10;
          break;
        }
        default: { // rust-orange painted-off wire
          const dk = ss(0.45, 0.6, fbm(px, py, 52, 35));
          r = mix(125, 70, dk) * rv; g = mix(68, 38, dk) * rv; b = mix(32, 22, dk) * rv;
          const br = ss(0.7, 0.8, lo) * 30;
          r += br; g += br * 0.6;
          r += fine * 16; g += fine * 12; b += fine * 8;
        }
      }
      const i = (py * S + px) * 4;
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  // Strips for parts that were joined: [cell, its part across, its part along] painted into the empty lower half.
  const paint = (cell, sx, sy, sw, sh, x, y, w, h) => ctx.drawImage(cv, (cell % 4) * C + sx, ((cell / 4) | 0) * C + sy, sw, sh, x, y, w, h);
  // Inner side of the tire, then the rim. Runs the whole way round the wheel; y 520 is the tire's widest line, y 648 the rim's inner edge.
  paint(1, 15, 128, 225, 60, 0, 498, S, 106);
  paint(5, 15, 15, 225, 100, 0, 606, S, 52);
  ctx.fillStyle = "rgba(12,11,10,.55)"; ctx.fillRect(0, 602, S, 6);
  ctx.fillStyle = "rgba(30,24,18,.08)"; ctx.fillRect(0, 608, S, 50);
  // Bars whose rust should sit where it did: each strip holds the paint twice, side by side, so a bar can start anywhere round.
  for (const k of [0, 1]) {
    paint(0, 15, 15, 225, 225, 8 + k * 120, 768, 120, 240);     // seat tube, then the chrome post
    paint(5, 15, 15, 225, 225, 8 + k * 120, 664, 120, 104);
    paint(0, 15, 15, 225, 225, 280 + k * 120, 664, 120, 344);   // head tube between two steel cups
    paint(2, 15, 15, 225, 60, 280 + k * 120, 664, 120, 62);
    paint(2, 15, 80, 225, 60, 280 + k * 120, 946, 120, 62);
    paint(0, 15, 15, 225, 225, 552 + k * 232, 664, 232, 344);   // every other teal bar
  }
  ctx.fillStyle = "rgba(20,16,12,.45)"; ctx.fillRect(8, 765, 240, 4); ctx.fillRect(280, 725, 240, 4); ctx.fillRect(280, 943, 240, 4);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
const STRIP = { rim: [0, 520, 1024, 128], post: [8, 672, 240, 328], head: [280, 672, 240, 328], teal: [552, 672, 464, 328] };

// ---------------------------------------------------------------- helpers
// A place in the picture: u and v run 0 to 1 inside a cell (with the detailed model's margin) or a strip; v goes up.
function place(cell, u, v) {
  if (cell in CELL) { const c = CELL[cell]; return [((c % 4) + 0.06 + 0.88 * u) / 4, 1 - (((c / 4) | 0) + 0.06 + 0.88 * (1 - v)) / 4]; }
  const [x, y, w, h] = STRIP[cell];
  return [(x + w * u) / 1024, 1 - (y + h * (1 - v)) / 1024];
}

class Build {
  constructor() { this.p = []; this.n = []; this.t = []; this.i = []; }
  vert(p, n, uv) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.t.push(...uv); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  // A flat face, its corners counter-clockwise from outside; `at` gives each corner's place in the picture
  face(pts, at, normal) {
    const n = normal || pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
    const v = pts.map((p, k) => this.vert(p, n, at[k]));
    for (let k = 2; k < v.length; k++) this.tri(v[0], v[k - 1], v[k]);
  }
  geometry(matrix) {
    // Every triangle's front is the side its shading faces
    const at = (list, i) => P(list[3 * i], list[3 * i + 1], list[3 * i + 2]);
    for (let k = 0; k < this.i.length; k += 3) {
      const [a, c, d] = this.i.slice(k, k + 3), o = at(this.p, a), n = at(this.n, a).add(at(this.n, c)).add(at(this.n, d));
      if (at(this.p, c).sub(o).cross(at(this.p, d).sub(o)).dot(n) < 0) { this.i[k + 1] = d; this.i[k + 2] = c; }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    g.setIndex(this.i);
    if (matrix) g.applyMatrix4(matrix);
    return g;
  }
}

const ROUND = 0.55;   // how round a bar is shaded: 0 flat, 1 a full tube
// A bar through `pts`, `wide[k]` metres across at each. 3 sides, with the one facing away from `ridge` left out unless
// `closed`. Bends share one slanted cut. `cells` names each piece's paint; `back[k]` runs that piece's paint the other way.
function bar(b, pts, wide, ridge, cells, { sides = 3, closed = false, capA = false, capB = false, back = [] } = {}) {
  const dirs = pts.slice(1).map((p, k) => p.clone().sub(pts[k]).normalize()), step = (2 * Math.PI) / sides, R = Math.PI / (2 * sides * Math.sin(Math.PI / sides));
  let out = ridge.clone().addScaledVector(dirs[0], -ridge.dot(dirs[0])).normalize();
  const outs = dirs.map((d, k) => (k ? (out = out.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(dirs[k - 1], d))) : out));
  const round = (k, a) => outs[k].clone().multiplyScalar(Math.cos(a)).addScaledVector(dirs[k].clone().cross(outs[k]), Math.sin(a));
  const first = closed ? -step / 2 : -step, faces = closed ? sides : sides - 1, angle = (j) => first + j * step;
  const rings = pts.map((p, k) => {
    const s = Math.min(k, dirs.length - 1), d = dirs[s], cut = k && k < dirs.length ? dirs[k - 1].clone().add(d).normalize() : d;
    return [...Array(sides)].map((_, j) => { const off = round(s, angle(j)).multiplyScalar(wide[k] * R); return p.clone().add(off.addScaledVector(d, -off.dot(cut) / d.dot(cut))); });
  });
  const name = (k) => (Array.isArray(cells) ? cells[k] : cells);
  dirs.forEach((d, k) => {
    // Where the detailed model's tube had its seam, so the rust lands in the same place
    const way = back[k] ? d.clone().negate() : d, home = new THREE.Quaternion().setFromUnitVectors(P(0, 1, 0), way).invert();
    const l = round(k, first).applyQuaternion(home), turn = back[k] ? -1 : 1, u0 = ((Math.atan2(l.x, l.z) / (2 * Math.PI)) % 1 + 1) % 1, twice = name(k) in STRIP;
    const across = (j) => (twice ? ((turn < 0 && u0 < 0.7 ? u0 + 1 : u0) + (turn * j) / sides) / 2 : j / sides);
    for (let f = 0; f < faces; f++) {
      const mid = round(k, angle(f + 0.5)), n0 = mid.clone().lerp(round(k, angle(f)), ROUND).normalize(), n1 = mid.clone().lerp(round(k, angle(f + 1)), ROUND).normalize();
      const v = [[k, f, n0, 0], [k, f + 1, n1, 0], [k + 1, f + 1, n1, 1], [k + 1, f, n0, 1]].map(([r, j, n, t]) => b.vert(rings[r][j % sides], n, place(name(k), across(j), back[k] ? 1 - t : t)));
      b.tri(v[0], v[1], v[2]); b.tri(v[0], v[2], v[3]);
    }
  });
  const end = (r, k, n) => b.face(rings[r], rings[r].map((_, j) => place(name(k), 0.5 + 0.4 * Math.cos(angle(j)), 0.5 + 0.4 * Math.sin(angle(j)))), n);
  if (capA) end(0, 0, dirs[0].clone().negate());
  if (capB) end(pts.length - 1, dirs.length - 1, dirs.at(-1));
}

// A thin wire: a ribbon of 2 triangles that faces `face`, twisted a little from end to end so it never quite vanishes.
function wire(b, from, to, wide, cell, face, twist = 0.42) {
  const d = to.clone().sub(from).normalize(), n = face.clone().addScaledVector(d, -face.dot(d)).normalize(), e = d.clone().cross(n), h = wide * (twist > 0.5 ? 0.68 : 0.6);
  const arm = (a) => e.clone().multiplyScalar(Math.cos(a) * h).addScaledVector(n, Math.sin(a) * h), s = arm(twist), t = arm(-twist);
  // shaded as a round wire: its two edges lean apart
  const v = [[from, s, -1, 0], [from, s, 1, 0], [to, t, 1, 1], [to, t, -1, 1]].map(([p, arm, k, y]) =>
    b.vert(p.clone().addScaledVector(arm, k), n.clone().addScaledVector(e, 0.8 * k).normalize(), place(cell, 0.5 + 0.3 * k, y)));
  b.tri(v[0], v[1], v[2]); b.tri(v[0], v[2], v[3]);
}

// Joins two closed rings of different counts, walking round both by angle
function stitch(b, A, B, angA, angB) {
  let i = 0, j = 0;
  const nA = A.length - 1, nB = B.length - 1;   // the last corner repeats the first, for the picture's seam
  while (i < nA || j < nB) {
    if (j >= nB || (i < nA && angA[i + 1] <= angB[j + 1] + 1e-6)) { b.tri(A[i], A[i + 1], B[j]); i++; }
    else { b.tri(A[i], B[j + 1], B[j]); j++; }
  }
}

// ---------------------------------------------------------------- model
export default function make(step) {
  const under = step === "under";
  const tex = makeTexture();
  const rough = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.05, side: THREE.DoubleSide });
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.3, side: THREE.DoubleSide });

  const LEAN = -0.2, STEER = 0.3;
  const ML = new THREE.Matrix4().makeRotationZ(LEAN);
  // The detailed model's own shift, which put its middle on the ground
  const MO = new THREE.Matrix4().makeTranslation(-0.148888, 0.003271, -0.024134);

  const H = 0.345;
  const BB = P(0, 0.285, -0.03), RA = P(0, H, -0.51);
  const sdir = P(0, Math.sin(1.274), -Math.cos(1.274));
  const SC = BB.clone().addScaledVector(sdir, 0.52), postTop = BB.clone().addScaledVector(sdir, 0.72);
  const u = P(0, Math.sin(1.239), -Math.cos(1.239));
  const HB = P(0, 0.70, 0.44), HT = HB.clone().addScaledVector(u, 0.14), FA = P(0, 0.31, 0.60);
  const ssTop = BB.clone().addScaledVector(sdir, 0.47);
  const MS = new THREE.Matrix4().makeTranslation(HB.x, HB.y, HB.z)
    .multiply(new THREE.Matrix4().makeRotationAxis(u, STEER))
    .multiply(new THREE.Matrix4().makeTranslation(-HB.x, -HB.y, -HB.z));

  const fixed = MO.clone().multiply(ML), steered = fixed.clone().multiply(MS);
  const group = new THREE.Group();
  group.name = "bicycle";
  function part(name, mat, matrix, fill) {
    const b = new Build(); fill(b);
    const m = new THREE.Mesh(b.geometry(matrix), mat);
    m.name = name; m.castShadow = m.receiveShadow = true;
    group.add(m); return m;
  }
  const up = P(0, 1, 0), down = P(0, -1, 0), ahead = P(0, 0, 1), behind = P(0, 0, -1), side = (s) => P(s, 0, 0);

  // ---- frame
  part("frame", rough, fixed, (b) => {
    bar(b, [HB.clone().addScaledVector(u, -0.012), HT.clone().addScaledVector(u, 0.012)], [0.045, 0.045], ahead, "head", { capB: true });
    bar(b, [SC.clone().addScaledVector(sdir, 0.02), HB.clone().addScaledVector(u, 0.115)], [0.03, 0.03], up, "teal");
    bar(b, [BB, HB.clone().addScaledVector(u, 0.03)], [0.037, 0.0355], up, "teal");
    bar(b, [BB, postTop.clone().addScaledVector(sdir, 0.03)], [0.031, 0.0235], ahead, "post");
    for (const s of [-1, 1]) {
      const ra = P(s * 0.065, H, RA.z);
      bar(b, [P(s * 0.03, BB.y, BB.z), ra], [0.02, 0.016], side(s), "teal");
      bar(b, [P(s * 0.018, ssTop.y, ssTop.z), ra], [0.017, 0.014], side(s), "teal");
    }
  });

  // ---- saddle
  part("saddle", rough, fixed, (b) => {
    const tilt = new THREE.Matrix4().makeTranslation(postTop.x, postTop.y + 0.032, postTop.z - 0.015).multiply(new THREE.Matrix4().makeRotationX(-0.12));
    // Half outlines, nose (+z) to back, then mirrored
    const ring = (half, y, tiltN) => {
      const pts = [...half, ...half.map(([x, z]) => [-x, z]).reverse()], n = pts.length, v = [], ang = [];
      for (let k = 0; k <= n; k++) {
        const [x, z] = pts[k % n], [x0, z0] = pts[(k + n - 1) % n], [x1, z1] = pts[(k + 1) % n];
        const e0 = P(z0 - z, 0, x - x0).normalize(), e1 = P(z - z1, 0, x1 - x).normalize();
        const out = e0.add(e1).normalize().multiplyScalar(Math.cos(tiltN)); if (out.x * x + out.z * (z + 0.02) < 0) out.multiplyScalar(-1); out.y = Math.sin(tiltN);
        const q = P(x, y, z).applyMatrix4(tilt), nn = out.transformDirection(tilt);
        v.push(b.vert(q, nn, place("leather", (x + 0.09) / 0.18, Math.min(1, (0.152 - z) / 1.164 + (0.034 - y) * 0.9))));
        const a = Math.atan2(x, z + 0.03); ang.push(a < 0 ? a + 2 * Math.PI : a);
      }
      // how far round each corner is from the nose's first one
      return { v, ang: ang.map((a, k) => (k === n ? 2 * Math.PI : a - ang[0])) };
    };
    const T = ring([[0.02, 0.14], [0.046, 0.0], [0.078, -0.053], [0.074, -0.104], [0.04, -0.132]], 0.034, 1.0);
    const M = ring([[0.027, 0.15], [0.058, 0.005], [0.091, -0.05], [0.086, -0.11], [0.046, -0.144]], 0.021, 0.25);
    const B = ring([[0.026, 0.148], [0.056, 0.005], [0.088, -0.051], [0.083, -0.108], [0.044, -0.141]], -0.006, -0.12);
    stitch(b, T.v, M.v, T.ang, M.ang); stitch(b, M.v, B.v, M.ang, B.ang);
    for (const [r, f] of [[T, 0], [B, 1]]) { const n = r.v.length - 1; for (let k = 2; k < n; k++) f ? b.tri(r.v[0], r.v[k], r.v[k - 1]) : b.tri(r.v[0], r.v[k - 1], r.v[k]); }
  });
  part("saddle clamp", metal, fixed, (b) => bar(b, [P(-0.04, postTop.y + 0.012, postTop.z), P(0.04, postTop.y + 0.012, postTop.z)], [0.018, 0.018], down, "steel"));

  // ---- drivetrain
  const xR = -0.085;
  const ang = -0.35, cr = P(0, Math.sin(ang) * 0.17, Math.cos(ang) * 0.17);
  const endR = BB.clone().add(cr).add(P(-0.1, 0, 0)), endL = BB.clone().sub(cr).add(P(0.075, 0, 0));
  part("cranks", metal, fixed, (b) => {
    const disc = (y, z, r, n, x1, dome) => {   // the chainring: one flat two-sided face; the cog: a low cone that reaches the frame
      const pts = [...Array(n)].map((_, k) => { const a = ((k + 0.5) / n) * 2 * Math.PI; return P(x1, y + Math.cos(a) * r, z + Math.sin(a) * r); });
      const at = pts.map((p) => place("steel", 0.5 + (p.z - z) / r / 2, 0.5 + (p.y - y) / r / 2));
      if (!dome) return b.face(pts, at, P(-1, 0, 0));
      const c = b.vert(P(x1 + dome, y, z), P(-1, 0, 0), place("steel", 0.5, 0.5)), v = pts.map((p, k) => b.vert(p, P(-1, 0, 0), at[k]));
      v.forEach((_, k) => b.tri(c, v[k], v[(k + 1) % n]));
    };
    disc(BB.y, BB.z, 0.0905, 10, xR);
    disc(RA.y, RA.z, 0.0415, 6, xR, 0.022);
    bar(b, [endR, BB.clone().setX(-0.1), BB.clone().setX(0.066), endL], [0.018, 0.024, 0.024, 0.018], P(-1, 0, 0), "steel");
    bar(b, [endL, endL.clone().add(P(0.03, 0, 0))], [0.013, 0.01], up, "steel");   // the snapped left pedal
  });
  part("pedal", rough, fixed, (b) => {
    const x0 = endR.x - 0.112, x1 = endR.x - 0.006, y0 = endR.y - 0.011, y1 = endR.y + 0.011, z0 = endR.z - 0.045, z1 = endR.z + 0.045;
    const at = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, c]) => place("black", a, c));
    b.face([P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)], at);
    b.face([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], at);
    b.face([P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0)], at);
    b.face([P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0)], at);
    b.face([P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1)], at);
  });
  part("chain", metal, fixed, (b) => {
    const run = (pts) => bar(b, pts, pts.map(() => 0.0105), up, "steel");
    const b1 = P(xR, BB.y - 0.09, BB.z), b2 = P(xR, RA.y - 0.04, RA.z), mid = b1.clone().lerp(b2, 0.5); mid.y -= 0.075;
    run([P(xR, BB.y + 0.09, BB.z), P(xR, RA.y + 0.04, RA.z)]);
    run([b1, mid, b2.clone().lerp(b1, 0.12).add(P(0, -0.02, 0))]);
  });

  // ---- wheels
  const missing = { rear: [3, 8, 13], front: [5] };
  function wheel(which, axle, matrix) {
    const flat = which === "front", N = 24, nS = under ? 20 : 24;   // nS: the widest line, which is the outline once the wheel is turned
    const m = part(`${which} wheel`, rough, null, (b) => {
      // Four lines round the tire: its crown, its two widest lines, the rim's inner edge. x and radius of each, with its corner count.
      const at = (x, r, a) => {   // a is 0 at the ground
        let y = -Math.cos(a) * r, z = Math.sin(a) * r;
        if (flat && r > 0.298) {
          let w = Math.max(0, 1 - Math.abs(a > Math.PI ? a - 2 * Math.PI : a) / 0.6); w = w * w * (3 - 2 * w);
          const nr = 0.298 + (r - 0.298) * (1 - 0.8 * w); const q = nr + (x ? 0.0025 * w : 0); y *= q / r; z *= q / r; x *= 1 + 0.8 * w;
        }
        return P(x, y, z);
      };
      const ring = (n, x, r, nx, nr, uv) => {
        const v = [], ang = [];
        for (let k = 0; k <= n; k++) {
          const a = ((k + (flat ? 0.5 : 0)) / n) * 2 * Math.PI;   // the flat tire rests on an edge, not on a corner
          ang.push(a); v.push(b.vert(at(x, r, a), P(nx, -Math.cos(a) * nr, Math.sin(a) * nr).normalize(), uv(k / n)));
        }
        return { v, ang };
      };
      const go = (A, B) => stitch(b, A.v, B.v, A.ang, B.ang);
      for (const s of [-1, 1]) {
        const crown = ring(N, 0, 0.3455, 0, 1, (t) => place("rubber", t, 0));
        const wideO = ring(nS, s * 0.0225, 0.326, s, 0.4, (t) => place("rubber", t, 0.25));
        const wideI = ring(nS, s * 0.0225, 0.326, s, 0.1, (t) => place("rim", t, 1));
        const inner = ring(N, 0, 0.2815, s * 0.95, -0.35, (t) => place("rim", t, 0));
        go(crown, wideO); go(wideI, inner);
      }
      // hub: a bar with a five-sided plate at each end
      bar(b, [P(-0.045, 0, 0), P(0.045, 0, 0)], [0.032, 0.032], up, "chrome");
      for (const s of [-1, 1]) {
        const pts = [...Array(5)].map((_, k) => { const a = (k / 5) * 2 * Math.PI * s; return P(s * 0.03, Math.sin(a) * 0.031, Math.cos(a) * 0.031); }).reverse();
        b.face(pts, pts.map((p) => place("chrome", 0.5 + p.z * 16, 0.5 + p.y * 16)), P(s, 0, 0));
      }
      for (let i = 0; i < 16; i++) {
        if (missing[which].includes(i)) continue;
        const a = (i / 16) * Math.PI * 2, s = i % 2 ? 1 : -1, ra = a + s * 0.5;
        const h = P(s * 0.03, Math.cos(a) * 0.028, Math.sin(a) * 0.028), r = P(0, Math.cos(ra) * 0.286, Math.sin(ra) * 0.286);
        wire(b, h, r, 0.0046, "chrome", P(s, 0, 0), 0.65);
      }
    });
    matrix.clone().multiply(new THREE.Matrix4().makeTranslation(axle.x, axle.y, axle.z)).decompose(m.position, m.quaternion, m.scale);
  }
  // Moved by a hair, so both tires touch the ground (the detailed model's rear one hangs 3 mm above it)
  wheel("rear", RA.clone().add(P(0, -0.0028, 0)), fixed);
  wheel("front", FA.clone().add(P(0, 0.0008, 0)), steered);

  // ---- fork and bars (these turn)
  const S0 = HT.clone().addScaledVector(u, 0.09), crown = HB.clone().addScaledVector(u, -0.028), S = S0.clone().add(P(0, 0.008, 0.065));
  part("fork", rough, steered, (b) => {
    bar(b, [HT, S0], [0.021, 0.021], ahead, "steel");
    const leg = (s) => { const top = P(s * 0.054, crown.y, crown.z), bot = P(s * 0.05, FA.y, FA.z); return [bot, top.clone().lerp(bot, 0.72).add(P(0, 0.006, 0.016)), top]; };
    bar(b, [...leg(-1), ...leg(1).reverse()], [0.016, 0.02, 0.025, 0.025, 0.02, 0.016], side(-1), "teal", { back: [true, true, false, false, false] });
  });
  part("handlebars", metal, steered, (b) => {
    const p2 = (s) => P(s * 0.3, S.y + (s > 0 ? 0 : 0.02), S.z - 0.115), p3 = (s) => (s > 0 ? P(0.315, S.y - 0.065, S.z - 0.19) : P(-0.322, S.y + 0.02, S.z - 0.215));
    bar(b, [p2(-1), P(-0.16, S.y, S.z), P(0.16, S.y, S.z), p2(1)], [0.0215, 0.0215, 0.0215, 0.0215], up, "chrome");
    for (const s of [-1, 1]) bar(b, [p2(s).lerp(p3(s), -0.03), p3(s)], [0.032, 0.032], up, "black", { sides: 4, closed: true, capB: true });
    for (const s of [-1, 1]) {
      const l0 = p2(s).lerp(p3(s), 0.4).add(P(0, -0.012, 0.01));
      bar(b, [l0, l0.clone().add(P(s * 0.012, -0.035, s > 0 ? 0.045 : 0.09))], [0.011, 0.011], down, "black");
    }
    // stem: top, two sides, back
    const x = 0.0175, y0 = S.y - 0.02, y1 = S.y + 0.01, z0 = S.z - 0.0675, z1 = S.z + 0.0075;
    const at = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, c]) => place("steel", a, c));
    b.face([P(-x, y1, z1), P(x, y1, z1), P(x, y1, z0), P(-x, y1, z0)], at);
    b.face([P(x, y0, z1), P(x, y0, z0), P(x, y1, z0), P(x, y1, z1)], at);
    b.face([P(-x, y0, z0), P(-x, y0, z1), P(-x, y1, z1), P(-x, y1, z0)], at);
    b.face([P(x, y0, z0), P(-x, y0, z0), P(-x, y1, z0), P(x, y1, z0)], at);
    // bell: six corners, then three, then a flat top, shaded as a dome
    const c = P(0.1, S.y + 0.008, S.z), R = 0.029, pt = (n, k, r, y) => { const a = (k / n) * 2 * Math.PI; return P(Math.sin(a) * r, y, Math.cos(a) * r); };
    const v = (q) => b.vert(q.clone().add(c), q.clone().normalize(), place("chrome", 0.5 + q.x * 16, 0.5 + q.z * 16));
    const lo = [0, 1, 2, 3, 4, 5].map((k) => v(pt(6, k + 0.5, R, 0))), hi = [0, 1, 2].map((k) => v(pt(3, k + 0.25, R * 0.62, R * 0.95)));
    for (let k = 0; k < 3; k++) { b.tri(lo[2 * k], lo[2 * k + 1], hi[k]); b.tri(lo[2 * k + 1], lo[(2 * k + 2) % 6], hi[(k + 1) % 3]); b.tri(lo[2 * k + 1], hi[(k + 1) % 3], hi[k]); }
    b.tri(hi[0], hi[1], hi[2]);
  });
  part("brake cable", rough, steered, (b) => {
    const c0 = P(-0.29, S.y - 0.04, S.z - 0.12), c1 = P(-0.12, S.y - 0.11, S.z + 0.04), c2 = P(-0.02, crown.y + 0.03, crown.z + 0.03);
    wire(b, c0, c1, 0.0041, "black", behind); wire(b, c1, c2, 0.0041, "black", ahead);
  });
  part("basket", rough, steered, (b) => {
    const yb = 0.78, yt = 0.945, z0 = 0.44, z1 = 0.7, hx = 0.17, w = 0.0058;
    const C = (sx, top, fr) => (sx < 0 && top && fr ? P(-hx - 0.012, yt - 0.04, z1 + 0.025) : P(sx * hx, top ? yt : yb, fr ? z1 : z0));
    // The box's edges and posts are bars, which hold their width from every side; the floor wires are ribbons
    const post = (p, q, f) => bar(b, [p, q], [w, w], f, "rust");
    for (const t of [0, 1]) {
      post(C(-1, t, 0), C(1, t, 0), behind); post(C(-1, t, 1), C(1, t, 1), ahead);
      for (const sx of [-1, 1]) post(C(sx, t, 0), C(sx, t, 1), side(sx));
    }
    for (const sx of [-1, 1]) for (const fr of [0, 1]) post(C(sx, 0, fr), C(sx, 1, fr), P(sx, 0, fr ? 1 : -1));
    for (const fr of [0, 1]) for (const k of [-0.057, 0.057]) post(P(k, yb, fr ? z1 : z0), P(k, yt, fr ? z1 : z0), fr ? ahead : behind);
    for (const sx of [-1, 1]) post(P(sx * hx, yb, (z0 + z1) / 2), P(sx * hx, yt, (z0 + z1) / 2), side(sx));
    for (const k of [-0.057, 0, 0.057]) wire(b, P(k, yb, z0), P(k, yb, z1), w, "rust", P(0.7, 0.7, 0));
  });

  // ---- rear rack, reflector, mudguard
  const ry = 0.75, zr0 = -0.7, zr1 = -0.27, hw = 0.06;
  part("rack", rough, fixed, (b) => {
    const w = 0.0072, thin = (p, q, f) => wire(b, p, q, w, "rust", f);
    for (const s of [-1, 1]) {
      const ax = P(s * 0.075, H, RA.z), top = P(s * hw, ry, zr0 + 0.02);
      thin(P(s * hw, ry, zr0), P(s * hw, ry, zr1), P(s, 0.2, 0));
      if (s > 0) { const kink = P(0.105, 0.55, -0.62); bar(b, [top, kink, ax], [w, w, w], side(s), "rust"); } else bar(b, [top, ax], [w, w], side(s), "rust");
      thin(P(s * hw, ry, zr1), P(s * 0.018, ssTop.y, ssTop.z).lerp(P(s * 0.065, H, RA.z), 0.45), side(s));
    }
    [-0.3, -0.42, -0.54, -0.66].forEach((z) => thin(P(-hw, ry, z), P(hw, ry, z), P(0, 0.2, -1)));
  });
  part("reflector", rough, fixed, (b) => {   // its back and its top
    const x = 0.03, y0 = ry - 0.0425, y1 = ry - 0.0075, z0 = zr0 - 0.016, z1 = zr0 + 0.004, at = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, c]) => place("red", a, c));
    b.face([P(x, y0, z0), P(-x, y0, z0), P(-x, y1, z0), P(x, y1, z0)], at);
    b.face([P(x, y1, z0), P(-x, y1, z0), P(-x, y1, z1), P(x, y1, z1)], at);
  });
  // One sheet. Its edges' corners alternate, so it never vanishes when seen from the side.
  part("mudguard", rough, fixed, (b) => {
    const n = 8, ends = [[...Array(n + 1).keys()], [0, ...[...Array(n)].map((_, k) => k + 0.5), n]];
    const edge = ends.map((list, e) => {
      const s = e ? 1 : -1, ang = list.map((k) => 0.2 + (2 * k) / n);
      return { ang, v: ang.map((a, k) => {
        const r = 0.377 - s * 0.003, o = P(0, Math.sin(a), -Math.cos(a));
        return b.vert(P(s * 0.04, H + r * Math.sin(a), RA.z - r * Math.cos(a)), o.clone().add(P(s * 0.25, 0, 0)).normalize(), place("frame", list[k] / n, e ? 0.15 : 0.8));
      }) };
    });
    stitch(b, edge[0].v, edge[1].v, edge[0].ang, edge[1].ang);
  });

  // ---- kickstand: stands in the world, not leaned
  part("kickstand", rough, MO, (b) => {
    const A = P(0.04, BB.y, BB.z).lerp(P(0.065, H, RA.z), 0.55).applyMatrix4(ML), F = P(A.x + 0.14, 0, A.z - 0.03), g = -0.003;
    bar(b, [A.clone().add(P(0, 0.003, 0)), F.clone().setY(0.004)], [0.02, 0.013], P(1, 0, 0), "steel");
    // foot: two slopes, meeting in a ridge under the leg
    const x = F.x + 0.01;
    for (const s of [-1, 1]) b.face([P(x - 0.0225, 0.0095, F.z), P(x + 0.0225, 0.0095, F.z), P(x + 0.0225, g, F.z + s * 0.026), P(x - 0.0225, g, F.z + s * 0.026)], [[0, 0.5], [1, 0.5], [1, 0.5 - s / 2], [0, 0.5 - s / 2]].map(([a, c]) => place("black", a, c)), P(0, 1, s * 0.3).normalize());
  });
  return group;
}
