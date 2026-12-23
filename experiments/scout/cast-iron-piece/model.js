import * as THREE from "three";

// A broken corner of a cast iron stove plate. All layout in millimetres,
// built lying flat, then tipped onto its stub foot.

const T = 12;          // plate thickness
const RIM = 19;        // top of the raised border
const FOOT = 26;       // how far the foot stands below the plate

// finished curved edge: outer line, and the inner foot of the border
const O = [[-70,-73],[-87,-45],[-92,-15],[-89,14],[-99,37],[-105,57],[-96,72],[-77,75],[-55,64],[-28,51]];
const I = [[-53,-73.4],[-70,-40],[-75,-14],[-72,13],[-81,36],[-86,55],[-83,59],[-77,59],[-62,49],[-34,35]];
// snapped edges, from the front end of the curve round to the back end
const S = [[-21,69],[42,62],[51,53],[105,32],[88,-28],[94,-37],[78,-68],[30,-61],[22,-75]];

// ornament: half a boss cut through by the right-hand break, with a fan
const nrm = (x, z) => { const l = Math.hypot(x, z); return [x / l, z / l]; };
const U = nrm(88 - 105, -28 - 32);          // along the break
const N = [U[1], -U[0]];                    // into the plate
const C = [105 - 0.65 * 17, 32 - 0.65 * 60];
const at = (ang, r) => {                    // ang from N, towards U
  const c = Math.cos(ang), s = Math.sin(ang);
  return [C[0] + r * (c * N[0] + s * U[0]), C[1] + r * (c * N[1] + s * U[1])];
};
const PETALS = [-58, -29, 0, 29, 58].map((deg) => {
  const a = deg * Math.PI / 180;
  const side = (r, w) => { const p = at(a, r); const t = at(a + Math.PI / 2, 1);
    return [p[0] + (t[0] - C[0]) * w, p[1] + (t[1] - C[1]) * w]; };
  const long = deg === 0 ? 57 : Math.abs(deg) === 29 ? 55 : 52;
  return { root: at(a, 20), left: side(long - 12, 9.4), right: side(long - 12, -9.4), tip: at(a, long), apex: at(a, 34) };
});
const BOSS = [0, 45, 90, 135, 180].map((d) => (d - 90) * Math.PI / 180);
const bossBase = BOSS.map((a) => at(a, 19));
const bossTop = BOSS.map((a) => at(a, 11));
const BOSS_H = 21;

// ---------- texture ----------
const SIZE = 512, K = 2, WS = 1.8;
const planUV = (x, z) => [(x + 105) * K, (z + 75) * K];
const rowA = 304, rowB = 350, rowC = 396, ROWH = 44;
const bottomUV = (x, z) => [4 + (x + 105) * 1.0, 432 + (z + 75) * 0.52];

function rng(seed) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}

function paint() {
  const R = rng(71);
  const cv = document.createElement("canvas");
  cv.width = cv.height = SIZE;
  const g = cv.getContext("2d");

  g.fillStyle = "#2f2825";
  g.fillRect(0, 0, SIZE, SIZE);

  const dab = (x, y, r, rgb, a) => {
    g.fillStyle = `rgba(${rgb},${a})`;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  };
  // slow unevenness: black-iron and brown-iron patches, very soft
  for (let i = 0; i < 260; i++) {
    const x = R() * SIZE, y = R() * SIZE, r = 14 + R() * 34;
    const rgb = R() < 0.45 ? "24,23,23" : R() < 0.7 ? "70,50,37" : "56,50,47";
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},0.3)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const path = (pts, close) => {
    g.beginPath();
    pts.forEach((p, i) => { const q = planUV(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); });
    if (close) g.closePath();
  };
  // soft irregular deposit along a line (plan mm)
  const along = (pts, o) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = planUV(...pts[i]), b = planUV(...pts[i + 1]);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let j = 0; j < len * o.n; j++) {
        const t = R(), sp = o.spread * (R() - 0.5) * (R() + 0.3) * 2;
        const x = a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / len * sp;
        const y = a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / len * sp;
        const patch = 0.55 + 0.45 * Math.sin(x * 0.071 + Math.sin(y * 0.053) * 2.3) * Math.sin(y * 0.063 + x * 0.019);
        const c = R();
        dab(x, y, 0.8 + R() * o.r, c < 0.55 ? "98,67,45" : c < 0.82 ? "76,51,37" : "117,83,55", o.a * patch);
      }
    }
  };

  // plan layout of the top face, kept to its own patch of the sheet
  g.save();
  g.beginPath(); g.rect(0, 0, 420, 300); g.clip();

  // stove-black left on the raised border
  const mid = (f) => O.map((o, i) => [o[0] + (I[i][0] - o[0]) * f, o[1] + (I[i][1] - o[1]) * f]);
  const top = [...mid(0.22), ...mid(0.72).reverse()];
  g.fillStyle = "rgba(17,17,18,0.86)"; path(top, true); g.fill();
  // ...and on the ornament
  for (const p of PETALS) { g.fillStyle = "rgba(21,21,22,0.72)"; path([p.root, p.left, p.tip, p.right], true); g.fill(); }
  g.fillStyle = "rgba(20,20,21,0.85)"; path(bossBase, true); g.fill();

  // where the black has thinned, brown shows through in one stretch of border
  for (let i = 0; i < 260; i++) {
    const t = R(), f = 0.25 + R() * 0.45;
    const a = mid(f)[2], b = mid(f)[4], m = mid(f)[3];
    const p = t < 0.5 ? [a[0] + (m[0] - a[0]) * t * 2, a[1] + (m[1] - a[1]) * t * 2]
                      : [m[0] + (b[0] - m[0]) * (t - 0.5) * 2, m[1] + (b[1] - m[1]) * (t - 0.5) * 2];
    const q = planUV(...p);
    dab(q[0], q[1], 1 + R() * 3.4, "72,54,42", 0.13);
  }

  // rust in the recesses: the gutter inside the border, and round the ornament
  const gutter = I.map((p, i) => [p[0] + (p[0] - O[i][0]) * 0.1, p[1] + (p[1] - O[i][1]) * 0.1]);
  along(gutter, { n: 5.2, spread: 13, r: 2.6, a: 0.2 });
  along(gutter.slice(1, 4), { n: 1.6, spread: 20, r: 3.0, a: 0.09 });
  for (const p of PETALS) along([p.root, p.left, p.tip, p.right, p.root], { n: 3.4, spread: 10, r: 2.0, a: 0.2 });
  along([...bossBase].map((p) => [C[0] + (p[0] - C[0]) * 1.12, C[1] + (p[1] - C[1]) * 1.12]), { n: 5, spread: 11, r: 2.2, a: 0.22 });
  for (let k = 0; k < 4; k++) {
    const a = PETALS[k], b = PETALS[k + 1];
    const m = [(a.left[0] + b.right[0]) / 2, (a.left[1] + b.right[1]) / 2];
    const r = [(a.root[0] + b.root[0]) / 2, (a.root[1] + b.root[1]) / 2];
    along([r, m], { n: 8, spread: 11, r: 2.4, a: 0.22 });
  }

  // moulded bead line running inside the border, painted light over dark
  const bead = I.map((p, i) => [p[0] + (p[0] - O[i][0]) * 0.42, p[1] + (p[1] - O[i][1]) * 0.42]);
  const beadPts = [bead[0], bead[1], bead[2], bead[3], bead[4]];
  const stroke = (pts, col, w, dx, dy) => {
    g.save(); g.translate(dx, dy); g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round";
    path(pts, false); g.stroke(); g.restore();
  };
  stroke(beadPts, "rgba(12,10,9,0.5)", 6, 1.5, 1.5);
  stroke(beadPts, "rgba(98,86,76,0.55)", 3, -1, -1);
  along(beadPts.map((p) => [p[0] + 1.6, p[1] + 0.6]), { n: 1.6, spread: 5, r: 1.6, a: 0.2 });

  // soft light and shadow on the moulded edges
  for (const [f, col, w] of [[0.22, "rgba(132,120,108,0.42)", 2.6], [0.72, "rgba(122,110,100,0.36)", 2.4], [1.02, "rgba(10,8,7,0.45)", 3.4], [0.02, "rgba(112,100,90,0.3)", 2]]) stroke(mid(f), col, w, 0, 0);
  for (const p of PETALS) {
    stroke([p.root, p.apex, p.tip], "rgba(138,126,115,0.4)", 3, 0, 0);
    stroke([p.root, p.left, p.tip, p.right, p.root], "rgba(9,7,6,0.4)", 2.4, 0.8, 0.8);
  }
  stroke(bossTop, "rgba(146,134,122,0.55)", 2.6, 0, 0);
  stroke(bossBase, "rgba(9,7,6,0.45)", 3, 0.5, 0.5);
  // a small dimple ring on the boss
  stroke(BOSS.map((a) => at(a, 5.5)), "rgba(8,7,6,0.6)", 2.6, 0, 0);
  stroke(BOSS.map((a) => at(a, 4)), "rgba(118,106,96,0.4)", 1.6, 0, 0);

  // fresh break catches a thin worn lip on the face
  const lip = [O[9], ...S, O[0]];
  stroke(lip, "rgba(124,116,108,0.32)", 2.4, 0, 0);
  g.restore();

  // finished-edge wall: rust along the bottom
  // uneven reach: random knots, a few tall tongues, long low stretches
  const bandRust = (x0, x1, yBase, h, n) => {
    const knots = [];
    for (let x = x0; x < x1 + 60; ) { knots.push([x, R() < 0.22 ? 0.85 + R() * 0.4 : 0.1 + R() * 0.55]); x += 7 + R() * 34; }
    for (let i = 0; i < n; i++) {
      const x = x0 + R() * (x1 - x0);
      const k = knots.findIndex((q) => q[0] > x);
      const [a, b] = [knots[k - 1], knots[k]];
      const reach = h * (a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]));
      const y = yBase - Math.pow(R(), 1.5) * reach * 1.25;
      const c = R();
      dab(x, y, 0.7 + R() * 2.6, c < 0.55 ? "95,66,46" : c < 0.82 ? "74,51,38" : "113,81,55", 0.2);
    }
  };
  bandRust(0, 512, rowC + 32, 15, 3200);
  g.fillStyle = "rgba(125,113,102,0.3)"; g.fillRect(0, rowC + 32 - T * WS - 0.5, 512, 2);

  // broken faces: even dark grey iron, rust filming up from the lower edge
  for (const y0 of [rowA, rowB]) {
    const y1 = y0 + ROWH;
    g.fillStyle = "#4c4b49"; g.fillRect(0, y0, SIZE, ROWH);
    // smooth uneven reach, in two sizes of swell
    const wide = Array.from({ length: 24 }, () => R()), fine = Array.from({ length: 72 }, () => R());
    const swell = (k, step, x) => {
      const i = Math.floor(x / step), t = x / step - i, e = t * t * (3 - 2 * t);
      return k[i] + (k[i + 1] - k[i]) * e;
    };
    for (let x = 0; x < SIZE; x++) {
      const reach = 3 + 13 * swell(wide, 26, x) ** 1.6 + 5 * swell(fine, 8, x);
      const gr = g.createLinearGradient(0, y1, 0, y1 - reach);
      gr.addColorStop(0, "rgba(97,66,46,0.75)");
      gr.addColorStop(0.45, "rgba(94,66,48,0.45)");
      gr.addColorStop(1, "rgba(90,66,50,0)");
      g.fillStyle = gr; g.fillRect(x, y1 - reach, 1, reach);
    }
  }

  // foot patch and underside
  g.fillStyle = "#302724"; g.fillRect(420, 0, 92, 96);
  for (let i = 0; i < 700; i++) {
    const x = 421 + R() * 90, y = 8 + FOOT * 2 - Math.pow(R(), 1.6) * 34;
    const c = R();
    dab(x, y, 1 + R() * 2.6, c < 0.6 ? "104,68,43" : "78,50,35", 0.2);
  }
  g.fillStyle = "rgba(100,66,43,0.55)"; g.fillRect(420, 66, 92, 30);
  for (let i = 0; i < 700; i++) {
    const x = 6 + R() * 206, y = 433 + R() * 77;
    dab(x, y, 1.5 + R() * 5, R() < 0.6 ? "100,66,43" : "70,46,33", 0.11);
  }

  // fine grain everywhere
  const img = g.getImageData(0, 0, SIZE, SIZE), d = img.data;
  const coarse = [];
  for (let i = 0; i < 258 * 258; i++) coarse.push(R() - 0.5);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = (y * SIZE + x) * 4;
    const v = coarse[(y >> 1) * 258 + (x >> 1)] * 8 + (R() - 0.5) * 7;
    d[i] += v; d[i + 1] += v; d[i + 2] += v;
  }
  for (let i = rowA * SIZE * 4; i < (rowB + ROWH) * SIZE * 4; i += 4) {
    const c = R();
    const v = c < 0.12 ? 9 : c > 0.9 ? -7 : 0;
    d[i] += v; d[i + 1] += v; d[i + 2] += v;
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- geometry ----------
export default function make() {
  const pos = [], uv = [], smooth = [];
  const V = (p, y) => new THREE.Vector3(p[0], y, p[1]);
  const tri = (a, b, c, ua, ub, uc, out, soft = false) => {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (n.dot(out) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    for (const [v, t] of [[a, ua], [b, ub], [c, uc]]) {
      pos.push(v.x, v.y, v.z);
      uv.push(t[0] / SIZE, 1 - t[1] / SIZE);
      smooth.push(soft);
    }
  };
  const quad = (a, b, c, d, ua, ub, uc, ud, out, soft) => {
    tri(a, b, c, ua, ub, uc, out, soft);
    tri(a, c, d, ua, uc, ud, out, soft);
  };
  const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
  // outward normal of a plan edge, for a path running back → front → right → back
  const outline = [...O, ...S];
  let area = 0;
  outline.forEach((p, i) => { const q = outline[(i + 1) % outline.length]; area += p[0] * q[1] - q[0] * p[1]; });
  const outOf = (a, b) => {
    const s = Math.sign(area);
    return new THREE.Vector3((b[1] - a[1]) * s, 0, -(b[0] - a[0]) * s).normalize();
  };

  // flat faces
  const flat = (pts, y, map, dir) => {
    const faces = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], p[1])), []);
    for (const f of faces) {
      const [a, b, c] = f.map((i) => pts[i]);
      tri(V(a, y), V(b, y), V(c, y), map(...a), map(...b), map(...c), dir);
    }
  };
  flat([...I, O[9], ...S], T, planUV, UP);
  flat(outline, 0, bottomUV, DOWN);

  // finished edge: wall, then the moulded border
  let run = 4;
  const lerp = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  for (let i = 0; i + 1 < O.length; i++) {
    const a = O[i], b = O[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const out = outOf(a, b);
    const u0 = run, u1 = run + len * WS; run = u1;
    const base = rowC + 32;
    quad(V(a, 0), V(b, 0), V(b, T), V(a, T), [u0, base], [u1, base], [u1, base - T * WS], [u0, base - T * WS], out, true);
    const prof = [[0, T], [0.22, RIM], [0.72, RIM], [1, T]];
    for (let k = 0; k < 3; k++) {
      const [f0, y0] = prof[k], [f1, y1] = prof[k + 1];
      const a0 = lerp(a, I[i], f0), b0 = lerp(b, I[i + 1], f0), a1 = lerp(a, I[i], f1), b1 = lerp(b, I[i + 1], f1);
      const hint = k === 0 ? out.clone().add(UP) : k === 1 ? UP : out.clone().negate().add(UP);
      quad(V(a0, y0), V(b0, y0), V(b1, y1), V(a1, y1), planUV(...a0), planUV(...b0), planUV(...b1), planUV(...a1), hint, true);
    }
  }

  // snapped walls
  const snapped = [O[9], ...S, O[0]];
  let u = 4, row = rowA;
  for (let i = 0; i + 1 < snapped.length; i++) {
    const a = snapped[i], b = snapped[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (i === 5) { u = 4; row = rowB; }
    const base = row + ROWH - 1, u1 = u + len * WS;
    quad(V(a, 0), V(b, 0), V(b, T), V(a, T), [u, base], [u1, base], [u1, base - T * WS], [u, base - T * WS], outOf(a, b));
    u = u1;
  }
  // the border's two snapped ends
  const cap = (i, x0, out) => {
    const o = O[i], n = I[i];
    const pts = [[0, T], [0.22, RIM], [0.72, RIM], [1, T]];
    const w = Math.hypot(n[0] - o[0], n[1] - o[1]);
    const base = rowA + ROWH - 1;
    const v = pts.map(([f, y]) => V(lerp(o, n, f), y));
    const t = pts.map(([f, y]) => [x0 + f * w * WS, base - y * WS]);
    quad(v[0], v[1], v[2], v[3], t[0], t[1], t[2], t[3], out);
  };
  cap(9, 432, outOf(O[9], I[9]));
  cap(0, 470, outOf(I[0], O[0]));

  // half boss on the right-hand break
  for (let k = 0; k < 4; k++) {
    const a = bossBase[k], b = bossBase[k + 1], c = bossTop[k + 1], d = bossTop[k];
    const out = new THREE.Vector3((a[0] + b[0]) / 2 - C[0], 8, (a[1] + b[1]) / 2 - C[1]);
    quad(V(a, T), V(b, T), V(c, BOSS_H), V(d, BOSS_H), planUV(...a), planUV(...b), planUV(...c), planUV(...d), out, true);
  }
  for (let k = 1; k < 4; k++) {
    tri(V(bossTop[0], BOSS_H), V(bossTop[k], BOSS_H), V(bossTop[k + 1], BOSS_H),
      planUV(...bossTop[0]), planUV(...bossTop[k]), planUV(...bossTop[k + 1]), UP);
  }
  {
    const base = rowB + ROWH - 1, x = 420;
    quad(V(bossBase[0], T), V(bossBase[4], T), V(bossTop[4], BOSS_H), V(bossTop[0], BOSS_H),
      [x, base - T * WS], [x + 38 * WS, base - T * WS], [x + 30 * WS, base - BOSS_H * WS], [x + 8 * WS, base - BOSS_H * WS],
      new THREE.Vector3(-N[0], 0, -N[1]));
  }

  // fan petals: low ridged leaves
  for (const p of PETALS) {
    const apex = V(p.apex, T + 5);
    const ring = [p.root, p.left, p.tip, p.right];
    for (let k = 0; k < 4; k++) {
      const a = ring[k], b = ring[(k + 1) % 4];
      tri(V(a, T), V(b, T), apex, planUV(...a), planUV(...b), planUV(...p.apex), UP);
    }
  }

  // the ground, tipped: foot under the front-left, the far break resting
  const footC = [-87, 58];
  const g1 = V(S[5], 0), g2 = V(S[3], 0), gf = V(footC, -FOOT);
  const gn = new THREE.Vector3().subVectors(g1, gf).cross(new THREE.Vector3().subVectors(g2, gf)).normalize();
  if (gn.y < 0) gn.negate();
  const groundY = (x, z) => gf.y - (gn.x * (x - gf.x) + gn.z * (z - gf.z)) / gn.y;

  // stub foot, splaying a little outwards
  {
    const ang = [0, 1, 2, 3, 4].map((k) => k / 5 * Math.PI * 2 + 0.5);
    const top = ang.map((a) => [footC[0] + Math.cos(a) * 17, footC[1] + Math.sin(a) * 15]);
    const bot = ang.map((a) => [footC[0] - 7 + Math.cos(a) * 10, footC[1] + 6 + Math.sin(a) * 9.5]);
    for (let k = 0; k < 5; k++) {
      const j = (k + 1) % 5;
      const out = new THREE.Vector3((top[k][0] + top[j][0]) / 2 - footC[0], 0, (top[k][1] + top[j][1]) / 2 - footC[1]);
      const x0 = 422 + k * 17.6, x1 = x0 + 17.6;
      quad(V(bot[k], groundY(...bot[k])), V(bot[j], groundY(...bot[j])), V(top[j], 0), V(top[k], 0),
        [x0, 8 + FOOT * 2], [x1, 8 + FOOT * 2], [x1, 8], [x0, 8], out, true);
    }
    for (let k = 1; k < 4; k++) {
      const t = (p) => [466 + (p[0] - footC[0]), 81 + (p[1] - footC[1])];
      tri(V(bot[0], groundY(...bot[0])), V(bot[k], groundY(...bot[k])), V(bot[k + 1], groundY(...bot[k + 1])),
        t(bot[0]), t(bot[k]), t(bot[k + 1]), DOWN);
    }
  }

  // tip onto the ground and turn millimetres into metres
  const q = new THREE.Quaternion().setFromUnitVectors(gn, UP);
  const pts = [];
  for (let i = 0; i < pos.length; i += 3) pts.push(new THREE.Vector3(pos[i], pos[i + 1], pos[i + 2]).applyQuaternion(q));
  const box = new THREE.Box3().setFromPoints(pts);
  const mid = box.getCenter(new THREE.Vector3());
  for (const p of pts) p.set(p.x - mid.x, p.y - box.min.y, p.z - mid.z).multiplyScalar(0.001);

  // normals: round off shallow joins on the curved parts, keep real folds hard
  const faceN = [];
  for (let i = 0; i < pts.length; i += 3) {
    faceN.push(new THREE.Vector3().subVectors(pts[i + 1], pts[i]).cross(new THREE.Vector3().subVectors(pts[i + 2], pts[i])));
  }
  const key = (p) => `${Math.round(p.x * 1e5)},${Math.round(p.y * 1e5)},${Math.round(p.z * 1e5)}`;
  const share = new Map();
  pts.forEach((p, i) => { if (smooth[i]) { const k = key(p); if (!share.has(k)) share.set(k, []); share.get(k).push(i / 3 | 0); } });
  const normals = [];
  const limit = Math.cos(38 * Math.PI / 180);
  pts.forEach((p, i) => {
    const mine = faceN[i / 3 | 0].clone().normalize();
    let n = mine;
    if (smooth[i]) {
      n = new THREE.Vector3();
      for (const f of share.get(key(p))) if (faceN[f].clone().normalize().dot(mine) > limit) n.add(faceN[f]);
      n.normalize();
    }
    normals.push(n.x, n.y, n.z);
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts.flatMap((p) => [p.x, p.y, p.z]), 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.6, metalness: 0.35 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "cast-iron-piece";
  const group = new THREE.Group();
  group.name = "cast iron piece";
  group.add(mesh);
  return group;
}
