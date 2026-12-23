// Washer fluid jug, one gallon, 155 square and 300 tall with its cap. Units are metres, front is +Z.
// One watertight blow-moulded body (the handle hole is a real through-hole) and a push cap, sharing one painted atlas.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const R2 = Math.SQRT1_2;
// The handle's corner is back-right: d runs out along that diagonal, l across it.
const hp = (d, y, l = 0) => V((d + l) * R2, y, (-d + l) * R2);

// ---------------------------------------------------------------- shape
const HALF = 0.0775, RAD = 0.028;
function squareRing(y, half, r) {
  const c = half - r, pts = [];
  [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([sx, sz], k) => {
    for (let j = 0; j < 3; j++) {
      const a = (k * 90 + j * 45) * Math.PI / 180;
      pts.push(V(sx * c + r * Math.sin(a), y, sz * c + r * Math.cos(a)));
    }
  });
  return pts;
}
function roundRing(y, r) {
  return Array.from({ length: 12 }, (_, i) => {
    const a = (15 + i * 30) * Math.PI / 180;
    return V(r * Math.sin(a), y, r * Math.cos(a));
  });
}

function buildShape() {
  const R = [
    squareRing(0, 0.0695, 0.022),
    squareRing(0.012, HALF, RAD),
    squareRing(0.096, HALF, RAD),
    squareRing(0.165, HALF, RAD),
    squareRing(0.214, 0.062, 0.027),
    roundRing(0.256, 0.0215),
    roundRing(0.278, 0.0200),
  ];
  // The middle ring rides low at the front-right and high at the back-right, so the crease runs aslant.
  [0, 1, 2].forEach((i) => (R[2][i].y = 0.072));
  [3, 4, 5].forEach((i) => (R[2][i].y = 0.120));
  // Buckled wall: the two corners of the caved side are dragged in a little at the crease.
  R[2][1].x -= 0.009; R[2][2].x -= 0.014; R[2][3].x -= 0.013; R[2][4].x -= 0.007; R[2][4].z += 0.004;
  const crease = V(HALF - 0.035, 0.090, 0.004);

  // Upper section: the handle corner is scooped out (a, i, b) and the handle (a, m, b, i) spans it.
  const i3 = hp(0.055, 0.176);
  R[4][3] = hp(0.040, 0.213, 0.024);
  R[4][5] = hp(0.040, 0.213, -0.024);
  const i4 = hp(0.031, 0.212);
  const i5 = hp(0.019, 0.235);

  // Profile length per ring, for the unwrap.
  const vAt = [0, 0.016, 0.100, 0.171, 0.228, 0.280, 0.302];
  const uAt = [0];
  for (let i = 0; i < 12; i++) uAt.push(uAt[i] + R[1][i].distanceTo(R[1][(i + 1) % 12]));

  const faces = [];
  const tri = (p, uv, part, group = "s") => faces.push({ p, uv, part, group });
  const quad = (p, uv, part, group) => {
    const id = {};
    tri([p[0], p[1], p[2]], [uv[0], uv[1], uv[2]], part, group);
    tri([p[0], p[2], p[3]], [uv[0], uv[2], uv[3]], part, group);
    faces[faces.length - 1].poly = faces[faces.length - 2].poly = id;
  };
  const uvb = (col, j, p) => [uAt[col], vAt[j] + (j === 2 ? p.y - 0.096 : 0)];

  for (let j = 0; j < 6; j++) {
    for (let i = 0; i < 12; i++) {
      const n = (i + 1) % 12;
      if (i === 2 && (j === 1 || j === 2)) continue; // the caved panel, below
      let a = R[j][i], b = R[j][n], c = R[j + 1][n], d = R[j + 1][i];
      // Columns 3 to 5 between rings 3 and 5 use the scoop's inner point instead of the corner's middle.
      if (j === 3 || j === 4) {
        const inner = [i3, i4, i5];
        const lo = inner[j - 3], up = inner[j - 2];
        if (i === 3) { b = lo; c = up; }
        if (i === 4) { a = lo; d = up; }
      }
      quad([a, b, c, d], [uvb(i, j, a), uvb(i + 1, j, b), uvb(i + 1, j + 1, c), uvb(i, j + 1, d)], "body");
    }
  }

  // Caved side: two facets meeting in one sharp crease.
  {
    const P = [R[1][2], R[2][2], R[3][2]], Q = [R[1][3], R[2][3], R[3][3]];
    const uP = [uvb(2, 1, P[0]), uvb(2, 2, P[1]), uvb(2, 3, P[2])];
    const uQ = [uvb(3, 1, Q[0]), uvb(3, 2, Q[1]), uvb(3, 3, Q[2])];
    const t = (P[0].z - crease.z) / (P[0].z - Q[0].z);
    const uc = [uAt[2] + (uAt[3] - uAt[2]) * t, vAt[2] + crease.y - 0.096];
    tri([P[0], Q[0], crease], [uP[0], uQ[0], uc], "body", "lo");
    tri([Q[0], Q[1], crease], [uQ[0], uQ[1], uc], "body", "lo");
    tri([P[0], crease, P[1]], [uP[0], uc, uP[1]], "body", "lo");
    tri([P[1], crease, P[2]], [uP[1], uc, uP[2]], "body", "hi");
    tri([crease, Q[2], P[2]], [uc, uQ[2], uP[2]], "body", "hi");
    tri([crease, Q[1], Q[2]], [uc, uQ[1], uQ[2]], "body", "hi");
    const lo = {}, hi = {};
    for (const f of faces.slice(-6)) f.poly = f.group === "lo" ? lo : hi;
  }

  // Bottom face, no centre point.
  for (let i = 1; i < 11; i++) {
    const p = [R[0][0], R[0][i + 1], R[0][i]];
    tri(p, p.map((q) => [q.x, q.z]), "bottom");
  }

  // Handle: a four-sided tube from the neck out and down onto the corner.
  const sect = (md, my, id, iy, w) => [
    hp((md + id) / 2 + 0.004, (my + iy) / 2 + 0.001, w), hp(md, my), hp((md + id) / 2 + 0.004, (my + iy) / 2 + 0.001, -w), hp(id, iy),
  ];
  const S = [
    [R[5][3], R[5][4], R[5][5], i5],
    sect(0.060, 0.263, 0.053, 0.240, 0.0150),
    sect(0.091, 0.240, 0.071, 0.222, 0.0160),
    sect(0.099, 0.204, 0.076, 0.196, 0.0165),
    [R[3][3], R[3][4], R[3][5], i3],
  ];
  const hu = [0, 0.029, 0.058, 0.087, 0.116], hv = [0, 0.042, 0.082, 0.118, 0.155];
  for (let s = 0; s < 4; s++) {
    for (let e = 0; e < 4; e++) {
      const f = (e + 1) % 4;
      const p = [S[s][e], S[s + 1][e], S[s + 1][f], S[s][f]];
      quad(p, [[hu[e], hv[s]], [hu[e], hv[s + 1]], [hu[e + 1], hv[s + 1]], [hu[e + 1], hv[s]]], "handle", "s");
    }
  }

  // Cap (its own mesh): underside lip, side, chamfer, top.
  const capRings = [roundRing(0.277, 0.0200), roundRing(0.277, 0.0248), roundRing(0.2965, 0.0243), roundRing(0.300, 0.0212)];
  const cap = [];
  const cv = [0, 0.006, 0.027, 0.032];
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 12; i++) {
      const n = (i + 1) % 12;
      const p = [capRings[j][i], capRings[j][n], capRings[j + 1][n], capRings[j + 1][i]];
      const uv = [[i * 0.0131, cv[j]], [(i + 1) * 0.0131, cv[j]], [(i + 1) * 0.0131, cv[j + 1]], [i * 0.0131, cv[j + 1]]];
      cap.push({ p: [p[0], p[1], p[2]], uv: [uv[0], uv[1], uv[2]], part: "capside", group: "s" });
      cap.push({ p: [p[0], p[2], p[3]], uv: [uv[0], uv[2], uv[3]], part: "capside", group: "s" });
    }
  }
  for (let i = 1; i < 11; i++) {
    const p = [capRings[3][0], capRings[3][i], capRings[3][i + 1]];
    cap.push({ p, uv: p.map((q) => [q.x, -q.z]), part: "captop", group: "s" });
  }
  return { body: faces, cap, crease: [R[2][2], crease, R[2][3]] };
}

// Area-weighted normals, split at folds and at the crease.
function normals(faces, maxDeg) {
  const key = (p) => `${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`;
  const at = new Map(), whole = new Map(), cos = Math.cos(maxDeg * Math.PI / 180);
  for (const f of faces) {
    const fn = V(0, 0, 0).subVectors(f.p[1], f.p[0]).cross(V(0, 0, 0).subVectors(f.p[2], f.p[0]));
    f.poly ||= {};
    (whole.get(f.poly) || whole.set(f.poly, V(0, 0, 0)).get(f.poly)).add(fn);
    for (const p of f.p) (at.get(key(p)) || at.set(key(p), []).get(key(p))).push(f);
  }
  for (const f of faces) { f.fn = whole.get(f.poly); f.un = f.fn.clone().normalize(); }
  for (const f of faces) {
    f.n = f.p.map((p) => {
      const sum = V(0, 0, 0), seen = new Set();
      for (const g of at.get(key(p))) {
        const split = (f.group === "lo" && g.group === "hi") || (f.group === "hi" && g.group === "lo");
        if (!split && !seen.has(g.poly) && (g.poly === f.poly || f.un.dot(g.un) > cos)) { sum.add(g.fn); seen.add(g.poly); }
      }
      return sum.normalize();
    });
  }
}

// ---------------------------------------------------------------- atlas
const SIZE = 1024, PX = 1720; // pixels per metre
// Where each chart's (0,0) lands, in pixels from the atlas's bottom left.
const CHART = {
  body: [8, 488], bottom: [142, 150], handle: [300, 16], capside: [524, 16], captop: [860, 70],
};
const toPx = (part, [u, v]) => [CHART[part][0] + u * PX, CHART[part][1] + v * PX];

// ---------------------------------------------------------------- paint
const hash = (x, y, z) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const sm = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
function noise(p, f, seed = 0) {
  const x = p.x * f + seed, y = p.y * f + seed * 1.7, z = p.z * f + seed * 2.3;
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const u = sm(x - X), v = sm(y - Y), w = sm(z - Z);
  const c = (i, j, k) => hash(X + i, Y + j, Z + k);
  return mix(mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v),
    mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (p, f, s = 0) => noise(p, f, s) * 0.55 + noise(p, f * 2.3, s + 11) * 0.3 + noise(p, f * 5.1, s + 23) * 0.15;
const clamp = (t) => Math.min(1, Math.max(0, t));
const step = (a, b, x) => sm(clamp((x - a) / (b - a)));
const over = (c, col, a) => { a = clamp(a); c[0] += (col[0] - c[0]) * a; c[1] += (col[1] - c[1]) * a; c[2] += (col[2] - c[2]) * a; };
const shade = (c, k) => { c[0] *= k; c[1] *= k; c[2] *= k; };

const DIRT = [101, 86, 60], DUST = [137, 122, 92], TIDE = [112, 156, 140];

// Label art, at the atlas's own scale: 100 x 92 mm, on the front.
const LAB = { x0: -0.050, y0: 0.060, w: 0.100, h: 0.092 };
function labelArt() {
  const c = document.createElement("canvas");
  c.width = Math.round(LAB.w * PX); c.height = Math.round(LAB.h * PX);
  const g = c.getContext("2d");
  g.scale(c.width / 100, c.width / 100); // draw in millimetres, y down
  g.fillStyle = "#4f7394"; g.fillRect(0, 0, 100, 92);
  g.fillStyle = "#3d5c7c"; g.fillRect(0, 0, 100, 27);
  g.textAlign = "center"; g.textBaseline = "middle";
  const text = (s, y, size, col, wide = 88) => {
    g.fillStyle = col; g.font = `900 ${size}px "Arial Narrow", Arial, Helvetica, sans-serif`;
    g.fillText(s, 50, y, wide);
  };
  text("PANEBRITE", 14.5, 18, "#dcd9c8", 90);
  // windscreen, one wiper and its swept arc
  g.fillStyle = "#c9d0c8";
  g.beginPath(); g.moveTo(24, 32); g.quadraticCurveTo(50, 28, 76, 32); g.lineTo(85, 55); g.quadraticCurveTo(50, 51, 15, 55); g.closePath(); g.fill();
  g.strokeStyle = "#7f9db3"; g.lineWidth = 6; g.lineCap = "round";
  g.beginPath(); g.arc(40, 56, 17, Math.PI * 1.12, Math.PI * 1.82); g.stroke();
  g.strokeStyle = "#2c4259"; g.lineWidth = 2.6;
  g.beginPath(); g.moveTo(40, 53); g.lineTo(64, 35); g.stroke();
  text("SCREEN WASH", 64, 12.5, "#e2dfcd", 90);
  g.fillStyle = "#c9c9b6"; g.fillRect(8, 72.5, 84, 14);
  text("READY MIXED  \u221220\u00b0C", 79.5, 8.2, "#31495f", 70);
  return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data };
}
function sample(art, u, v) { // u right, v down, 0..1
  const x = clamp(u) * (art.w - 1), y = clamp(v) * (art.h - 1);
  const X = Math.min(art.w - 2, x | 0), Y = Math.min(art.h - 2, y | 0), fx = x - X, fy = y - Y;
  return [0, 1, 2].map((k) => {
    const at = (i, j) => art.d[((Y + j) * art.w + X + i) * 4 + k];
    return mix(mix(at(0, 0), at(1, 0), fx), mix(at(0, 1), at(1, 1), fx), fy);
  });
}

function segDist(p, a, b) {
  const ab = V(0, 0, 0).subVectors(b, a), t = clamp(V(0, 0, 0).subVectors(p, a).dot(ab) / ab.lengthSq());
  return { d: p.distanceTo(a.clone().addScaledVector(ab, t)), t, y: a.y + ab.y * t };
}

// A moulded groove or panel edge: a soft dark line with a soft light one under it.
function groove(c, dist, width, strength) {
  // dist is signed, positive above the edge
  const dark = Math.exp(-(((dist - width * 0.6) / width) ** 2));
  const light = Math.exp(-(((dist + width * 0.9) / width) ** 2));
  shade(c, 1 - strength * dark + strength * 0.65 * light);
}

function colourAt(part, p, n, art, crease) {
  const grain = (noise(p, 850, 3) - 0.5) * 0.075 + (noise(p, 1600, 9) - 0.5) * 0.03;
  const slow = fbm(p, 22, 5) - 0.5;
  if (part === "capside" || part === "captop") {
    const c = [56, 96, 134];
    over(c, [104, 128, 146], step(0.45, 0.75, fbm(p, 55, 2)) * 0.55); // sun fade
    if (part === "capside" && p.y > 0.2785 && p.y < 0.2945) {
      const a = Math.atan2(p.x, p.z);
      shade(c, 1 + 0.13 * Math.sin(a * 28));
    }
    if (part === "captop") {
      const r = Math.hypot(p.x, p.z);
      groove(c, r - 0.0145, 0.0014, 0.2);
      over(c, DUST, step(0.3, 0.75, fbm(p, 90, 4)) * 0.6);
    }
    over(c, DIRT, step(0.2842, 0.2775, p.y) * (0.25 + 0.6 * step(0.4, 0.7, fbm(p, 120, 8))));
    shade(c, 1 + grain + slow * 0.12);
    return c;
  }

  const c = [197, 191, 165];
  over(c, [184, 171, 128], step(0.42, 0.72, fbm(p, 14, 1)) * 0.5); // yellowing
  over(c, [175, 176, 166], step(0.48, 0.75, fbm(p, 19, 7)) * 0.4); // greying
  shade(c, 1 + grain + slow * 0.09);
  const ax = Math.abs(p.x), az = Math.abs(p.z);

  // Moulded recesses: a panel on the back and the left, a belt under the shoulder.
  let pocket = 0;
  const panel = (s, y) => {
    const qx = Math.abs(s) - (0.040 - 0.012), qy = Math.abs(y - 0.085) - (0.052 - 0.012);
    const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 0.012;
    // top and sides shadowed, bottom lip lit
    const lit = y < 0.050 ? 1 : -1;
    shade(c, 1 + lit * 0.095 * Math.exp(-((d / 0.0035) ** 2)));
    if (d < 0) shade(c, 0.975);
    pocket = Math.max(pocket, Math.exp(-(((d + 0.003) / 0.004) ** 2)) * step(0.075, 0.035, y));
  };
  if (p.z < -0.070) panel(p.x, p.y);
  if (p.x < -0.070) panel(p.z, p.y);
  if (p.y > 0.140 && p.y < 0.170 && part === "body" && !(p.x > 0.04 && p.z < -0.02)) {
    groove(c, p.y - 0.156, 0.0022, 0.11);
    over(c, DIRT, Math.exp(-(((p.y - 0.157) / 0.0028) ** 2)) * step(0.52, 0.74, fbm(p, 90, 13)) * 0.5);
  }
  if (part === "body") groove(c, p.y - 0.020, 0.0015, 0.09);

  // Tide mark: a dried ring near the bottom, a fainter one under it.
  if (part === "body" && p.y < 0.07) {
    const y0 = 0.046 + (fbm(p, 28, 31) - 0.5) * 0.012;
    const d = p.y - y0 + (fbm(p, 130, 33) - 0.5) * 0.004, broken = 0.25 + 0.95 * step(0.28, 0.66, fbm(p, 42, 17));
    const fat = 0.0009 + 0.0055 * step(0.3, 0.75, fbm(p, 55, 35));
    over(c, TIDE, (d < 0 ? Math.exp(d / 0.011) * 0.62 : Math.exp(-((d / 0.0016) ** 2)) * 0.6) * broken);
    over(c, [92, 130, 114], Math.exp(-(((d + fat * 0.6) / fat) ** 2)) * step(0.36, 0.68, fbm(p, 70, 19)) * 0.6);
    const y1 = 0.031 + (fbm(p, 40, 41) - 0.5) * 0.008;
    over(c, TIDE, Math.exp(-(((p.y - y1) / 0.0022) ** 2)) * step(0.4, 0.75, fbm(p, 50, 43)) * 0.6);
  }

  // The label.
  if (part === "body" && p.z > 0.066) {
    const u = (p.x - LAB.x0) / LAB.w, v = 1 - (p.y - LAB.y0) / LAB.h;
    const edge = Math.min(u * LAB.w, (1 - u) * LAB.w, v * LAB.h, (1 - v) * LAB.h) + (fbm(p, 140, 51) - 0.5) * 0.004;
    // one corner has lifted and gone
    const torn = (1 - u) * LAB.w + (1 - v) * LAB.h + (fbm(p, 110, 53) - 0.5) * 0.016 - 0.017;
    const inside = step(0, 0.0012, Math.min(edge, torn));
    if (inside > 0) {
      const ink = sample(art, u, v);
      over(ink, [150, 165, 166], 0.14 + step(0.42, 0.75, fbm(p, 30, 57)) * 0.34); // faded
      shade(ink, 1 + grain + slow * 0.1);
      over(c, ink, inside);
    }
    const rim = Math.min(edge, torn);
    if (rim < 0 && rim > -0.0025) shade(c, 0.9);
    if (rim > 0 && rim < 0.0018) shade(c, 1.07);
    over(c, DIRT, Math.exp(-((rim / 0.003) ** 2)) * step(0.5, 0.75, fbm(p, 80, 59)) * step(0.10, 0.065, p.y) * 0.45);
  }

  // Stress-whitened crease with grime caught under it.
  if (part === "body" && p.x > 0.03) {
    const [a, b, d] = crease;
    const s1 = segDist(p, a, b), s2 = segDist(p, b, d), s = s1.d < s2.d ? s1 : s2;
    const dy = p.y - s.y, fat = 0.0016 + 0.0016 * fbm(p, 60, 61);
    if (p.x < HALF + 0.001 && p.y < 0.165) {
      // the folded-in wall sits in its own shade, deepest just above the fold
      const near = Math.exp(-((s.d / 0.030) ** 2));
      shade(c, 1 - near * (dy > 0 ? 0.15 : 0.02));
      over(c, [228, 224, 206], Math.exp(-(((dy + 0.0018) / fat) ** 2)) * 0.7 * step(0.062, 0.030, Math.abs(p.z) - 0.006));
      over(c, [108, 96, 70], Math.exp(-(((dy - 0.0018) / (fat * 1.2)) ** 2)) * (0.3 + 0.5 * fbm(p, 90, 63)) * step(0.066, 0.035, Math.abs(p.z) - 0.006));
    }
  }

  // Dirt: lower corners, the recess pockets, under the cap and in the handle's roots.
  const corner = step(0.040, 0.064, Math.min(ax, az));
  const low = step(0.062, 0.0, p.y);
  let dirt = step(0.36, 1.05, low * (0.55 + 0.65 * corner) + (fbm(p, 48, 71) - 0.5) * 1.1 + (fbm(p, 190, 72) - 0.5) * 0.8) * 0.88;
  dirt = Math.max(dirt, step(0.010, 0.001, p.y) * 0.55);
  dirt = Math.max(dirt, pocket * step(0.3, 0.7, fbm(p, 70, 73)) * 0.75);
  if (p.y > 0.245 && part === "body") dirt = Math.max(dirt, step(0.262, 0.256, p.y) * step(0.245, 0.256, p.y) * (0.35 + 0.5 * fbm(p, 120, 75)));
  const d = (p.x - p.z) * R2;
  if (p.y > 0.160 && d > 0.015) {
    const roots = Math.max(Math.exp(-((p.distanceTo(hp(0.052, 0.172)) / 0.020) ** 2)), Math.exp(-((p.distanceTo(hp(0.022, 0.234)) / 0.015) ** 2)));
    dirt = Math.max(dirt, roots * (0.4 + 0.9 * step(0.35, 0.7, fbm(p, 85, 77))) * 0.85);
  }
  over(c, DIRT, dirt);
  if (dirt > 0.2) shade(c, 1 + (noise(p, 420, 79) - 0.5) * 0.22 * dirt);

  // Dust settled on the shoulders and the handle's back.
  if (p.y > 0.163 && n.y > 0.15) {
    const lie = step(0.2, 0.7, n.y) * step(0.163, 0.185, p.y);
    const amt = lie * (0.34 + 0.62 * step(0.32, 0.68, fbm(p, 34, 81)));
    over(c, DUST, amt * 0.85);
    shade(c, 1 + (noise(p, 520, 83) - 0.5) * 0.16 * amt);
  }
  return c;
}

function paint(all, crease) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext("2d");
  g.fillStyle = "#c0b99f"; g.fillRect(0, 0, SIZE, SIZE);
  const img = g.getImageData(0, 0, SIZE, SIZE);
  const art = labelArt();
  const done = new Uint8Array(SIZE * SIZE);
  const p = V(0, 0, 0), n = V(0, 0, 0);
  // exact texels first, then a few pixels of bleed around each chart
  for (const pad of [0, 4]) {
    for (const f of all) {
      const q = f.uv.map((uv) => toPx(f.part, uv));
      const [a, b, c] = q;
      const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
      if (Math.abs(den) < 1e-6) continue;
      // height of each corner over its opposite edge, to turn barycentrics into pixels
      const H = [0, 1, 2].map((i) => {
        const s = q[(i + 1) % 3], t = q[(i + 2) % 3];
        return Math.abs(den) / Math.hypot(t[0] - s[0], t[1] - s[1]);
      });
      const xs = q.map((v) => v[0]), ys = q.map((v) => v[1]);
      for (let y = Math.max(0, Math.floor(Math.min(...ys) - pad)); y <= Math.min(SIZE - 1, Math.ceil(Math.max(...ys) + pad)); y++) {
        for (let x = Math.max(0, Math.floor(Math.min(...xs) - pad)); x <= Math.min(SIZE - 1, Math.ceil(Math.max(...xs) + pad)); x++) {
          const k = (SIZE - 1 - y) * SIZE + x;
          if (done[k]) continue;
          const px = x + 0.5, py = y + 0.5;
          let w0 = ((b[1] - c[1]) * (px - c[0]) + (c[0] - b[0]) * (py - c[1])) / den;
          let w1 = ((c[1] - a[1]) * (px - c[0]) + (a[0] - c[0]) * (py - c[1])) / den;
          let w2 = 1 - w0 - w1;
          if (Math.min(w0 * H[0], w1 * H[1], w2 * H[2]) < -(pad || 0.01)) continue;
          if (pad) { w0 = Math.max(0, w0); w1 = Math.max(0, w1); w2 = Math.max(0, w2); const s = w0 + w1 + w2; w0 /= s; w1 /= s; w2 /= s; }
          p.set(0, 0, 0).addScaledVector(f.p[0], w0).addScaledVector(f.p[1], w1).addScaledVector(f.p[2], w2);
          n.set(0, 0, 0).addScaledVector(f.n[0], w0).addScaledVector(f.n[1], w1).addScaledVector(f.n[2], w2).normalize();
          const col = colourAt(f.part, p, n, art, crease);
          img.data.set([col[0], col[1], col[2], 255], k * 4);
          done[k] = 1;
        }
      }
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function geometry(faces, origin) {
  const pos = [], nor = [], uv = [];
  for (const f of faces) {
    f.p.forEach((p, i) => {
      pos.push(p.x - origin.x, p.y - origin.y, p.z - origin.z);
      nor.push(f.n[i].x, f.n[i].y, f.n[i].z);
      const [x, y] = toPx(f.part, f.uv[i]);
      uv.push(x / SIZE, y / SIZE);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export default function make() {
  const { body, cap, crease } = buildShape();
  normals(body, 50);
  normals(cap, 46);
  // Bottom and cap-top charts are centred on their own middles.
  const map = paint([...body, ...cap], crease);
  // Double sided so the open neck still reads as a jug when the cap is taken off.
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.52, metalness: 0, side: THREE.DoubleSide });
  const group = new THREE.Group();
  group.name = "washer fluid jug";
  const jug = new THREE.Mesh(geometry(body, V(0, 0, 0)), material);
  jug.name = "jug";
  const lid = new THREE.Mesh(geometry(cap, V(0, 0.277, 0)), material);
  lid.name = "cap";
  lid.position.y = 0.277;
  group.add(jug, lid);
  return group;
}
