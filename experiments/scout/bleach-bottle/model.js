import * as THREE from "three";

// Bleach bottle, junk. 165 x 115 x 300 mm. Front +Z, handle on -X, neck off-centre to +X.
// One 1024 px atlas, painted texel by texel from each point's place on the bottle.

const TEX = 1024;
const NECK_X = 0.032;
const CAP_R = 0.0305;
const CRACK = (24 * Math.PI) / 180; // cap angle of the crack, 0 = front

/* ---------- noise ---------- */
const hash = (x, y, z) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const f = x - i, g = y - j, h = z - k;
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h);
  return lerp(
    lerp(lerp(hash(i, j, k), hash(i + 1, j, k), u), lerp(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
    lerp(lerp(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), lerp(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v),
    w);
}
// signed, roughly -1..1; f is cycles per metre
const sn = (p, f, seed = 0) => noise(p[0] * f + seed, p[1] * f + seed * 1.7, p[2] * f + seed * 2.3) * 2 - 1;
const fbm = (p, f, seed = 0) => sn(p, f, seed) * 0.57 + sn(p, f * 2.3, seed + 11) * 0.29 + sn(p, f * 5.1, seed + 23) * 0.14;

/* ---------- body rings ---------- */
function rrect({ xL, xR, b, h, rx, yL, yR }) {
  const rz = b - h, k = 0.29, m = 0.71;
  const pts = [
    [xL, 0], [xL, h], [xL + rx * k, h + rz * m], [xL + rx, b], [xR - rx, b], [xR - rx * k, h + rz * m],
    [xR, h], [xR, -h], [xR - rx * k, -h - rz * m], [xR - rx, -b], [xL + rx, -b], [xL + rx * k, -h - rz * m], [xL, -h],
  ];
  return pts.map(([x, z]) => [x, lerp(yL, yR, (x - xL) / (xR - xL)), z]);
}
const ANG = [180, 145, 125, 103, 77, 55, 35, -35, -55, -77, -103, -125, -145];
const round = (r, y) => ANG.map((a) => [NECK_X + r * Math.cos((a * Math.PI) / 180), y, r * Math.sin((a * Math.PI) / 180)]);

const RINGS = [
  rrect({ xL: -0.0765, xR: 0.0765, b: 0.0515, h: 0.021, rx: 0.033, yL: 0, yR: 0 }),
  rrect({ xL: -0.0825, xR: 0.0825, b: 0.0575, h: 0.022, rx: 0.035, yL: 0.011, yR: 0.011 }),
  rrect({ xL: -0.0825, xR: 0.0825, b: 0.0575, h: 0.022, rx: 0.035, yL: 0.168, yR: 0.168 }),
  rrect({ xL: -0.055, xR: 0.0815, b: 0.0562, h: 0.022, rx: 0.033, yL: 0.187, yR: 0.190 }),
  rrect({ xL: -0.012, xR: 0.068, b: 0.040, h: 0.0185, rx: 0.028, yL: 0.232, yR: 0.237 }),
  round(0.0262, 0.256),
  round(0.022, 0.2679),
];
const RING_T = [0, 0.013, 0.171, 0.199, 0.252, 0.281, 0.296]; // height in the atlas

/* ---------- mesh builder ---------- */
function builder() {
  const faces = [];
  return {
    faces,
    tri(p, uv, group = 0) { faces.push({ p, uv, group }); },
    quad(p, uv, group = 0) {
      const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      const s = d(p[0], p[2]) <= d(p[1], p[3]) ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]];
      for (const t of s) faces.push({ p: t.map((i) => p[i]), uv: t.map((i) => uv[i]), group });
    },
  };
}

function bodyFaces() {
  const m = builder();
  const ref = RINGS[2];
  const s = [0];
  for (let i = 1; i <= 13; i++) {
    const a = ref[i - 1], b = ref[i % 13];
    s.push(s[i - 1] + Math.hypot(a[0] - b[0], a[2] - b[2]));
  }
  const PX = 1006 / s[13];
  const uv = (r, i) => [9 + s[i] * PX, 596 - RING_T[r] * 1990];
  for (let r = 0; r < RINGS.length - 1; r++) {
    for (let i = 0; i < 13; i++) {
      const j = (i + 1) % 13;
      // the two places the handle grows from
      if ((r === 2 || r === 4) && (i === 0 || i === 12)) continue;
      const p = [RINGS[r][i], RINGS[r][j], RINGS[r + 1][j], RINGS[r + 1][i]];
      const t = [uv(r, i), uv(r, i + 1), uv(r + 1, i + 1), uv(r + 1, i)];
      if (r === 1 && i === 3) { dent(m, p, t); continue; }
      m.quad(p, t);
    }
  }
  // base
  const base = RINGS[0].slice().reverse();
  const buv = (p) => [430 + p[0] * 1500, 830 + p[2] * 1500];
  for (let i = 1; i < 12; i++) m.tri([base[0], base[i], base[i + 1]], [base[0], base[i], base[i + 1]].map(buv));
  // mouth, seen when the cap is off
  const top = RINGS[6];
  const muv = (p) => [665 + (p[0] - NECK_X) * 2600, 800 + p[2] * 2600];
  for (let i = 1; i < 12; i++) m.tri([top[0], top[i], top[i + 1]], [top[0], top[i], top[i + 1]].map(muv));
  handle(m);
  return m.faces;
}

// the front's lower quad, with a dent pushed into it
function dent(m, [A, B, C, D], [ta, tb, tc, td]) {
  const Z = A[2];
  const at = (x, y, z = Z) => [x, y, z];
  const E = at(-0.027, 0.060), F = at(0.002, 0.027), G = at(0.039, 0.052), H = at(0.012, 0.092);
  const P = at(0.010, 0.055, Z - 0.0115);
  const t = (p) => [lerp(ta[0], tb[0], (p[0] - A[0]) / (B[0] - A[0])), lerp(ta[1], td[1], (p[1] - A[1]) / (D[1] - A[1]))];
  const c = new Map([[A, ta], [B, tb], [C, tc], [D, td]]);
  const uv = (p) => c.get(p) || t(p);
  for (const f of [[A, B, F], [B, G, F], [B, C, G], [C, H, G], [C, D, H], [D, E, H], [D, A, E], [A, F, E]])
    m.tri(f, f.map(uv), 0);
  [[E, F, P], [F, G, P], [G, H, P], [H, E, P]].forEach((f, i) => m.tri(f, f.map(uv), i < 2 ? 1 : 2));
}

function handle(m) {
  const R = RINGS;
  const station = (O, I, hz) => {
    const mix = (a, b, k, z) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), z];
    return [mix(O, I, 0.13, -hz), mix(O, I, 0, 0), mix(O, I, 0.13, hz), mix(I, O, 0.13, hz), mix(I, O, 0, 0), mix(I, O, 0.13, -hz)];
  };
  const st = [
    [R[2][12], R[2][0], R[2][1], R[3][1], R[3][0], R[3][12]],
    station([-0.0828, 0.222], [-0.0595, 0.213], 0.0195),
    station([-0.068, 0.2535], [-0.051, 0.2335], 0.019),
    station([-0.034, 0.2655], [-0.032, 0.2425], 0.018),
    [R[5][12], R[5][0], R[5][1], R[4][1], R[4][0], R[4][12]],
  ];
  const u = [0, 0.022, 0.044, 0.069, 0.091, 0.113, 0.138];
  const v = [0, 0.052, 0.088, 0.122, 0.160];
  const uv = (k, i) => [10 + u[i] * 2100, 960 - v[k] * 2100];
  for (let k = 0; k < st.length - 1; k++)
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      m.quad([st[k][i], st[k][j], st[k + 1][j], st[k + 1][i]], [uv(k, i), uv(k, i + 1), uv(k + 1, i + 1), uv(k + 1, i)]);
    }
}

function capFaces() {
  const m = builder();
  const N = 12;
  const at = (a, r, y) => [NECK_X + r * Math.sin(a), y, r * Math.cos(a)];
  const y0 = 0.268, y1 = 0.2955, y2 = 0.300;
  const ang = (k) => CRACK + (k * Math.PI * 2) / N;
  const col = (a) => 302 + ((a - ang(-6)) / (Math.PI * 2)) * 500;
  const vv = { [y0]: 712, [y1]: 636, [y2]: 620 };
  const uv = (a, y) => [col(a), vv[y]];
  const W = 0.075;
  for (let k = -6; k < 6; k++) {
    const a = ang(k), b = ang(k + 1);
    const a0 = k === 0 ? a + W : a, b0 = k + 1 === 0 ? b - W : b;
    m.quad([at(a0, CAP_R + (k === 0 ? 0.0009 : 0), y0), at(b0, CAP_R, y0), at(b, CAP_R - 0.0004, y1), at(a, CAP_R - 0.0004, y1)],
      [uv(a0, y0), uv(b0, y0), uv(b, y1), uv(a, y1)]);
    m.quad([at(a, CAP_R - 0.0004, y1), at(b, CAP_R - 0.0004, y1), at(b, CAP_R - 0.0042, y2), at(a, CAP_R - 0.0042, y2)],
      [uv(a, y1), uv(b, y1), uv(b, y2), uv(a, y2)]);
  }
  // the split: a narrow V opening at the lower lip, closing toward the top
  const a = ang(0);
  const L = at(a - W, CAP_R, y0), D = at(a, CAP_R - 0.0055, y0 + 0.001), Rr = at(a + W, CAP_R + 0.0009, y0), T = at(a, CAP_R - 0.0004, y1);
  const du = (x, y) => [col(a) + x, y];
  m.tri([L, D, T], [uv(a - W, y0), du(-1, 708), uv(a, y1)], 7);
  m.tri([D, Rr, T], [du(1, 708), uv(a + W, y0), uv(a, y1)], 8);
  // top
  const flat = (cx, cy) => (p) => [cx + (p[0] - NECK_X) * 2600, cy + p[2] * 2600];
  const top = [];
  for (let k = 0; k < N; k++) top.push(at(ang(k), CAP_R - 0.0042, y2));
  for (let i = 1; i < N - 1; i++) m.tri([top[0], top[i], top[i + 1]], [top[0], top[i], top[i + 1]].map(flat(880, 690)));
  // underside
  const ring = [Rr];
  for (let k = 1; k < N; k++) ring.push(at(ang(k), CAP_R, y0));
  ring.push(L, D);
  const tris = THREE.ShapeUtils.triangulateShape(ring.map((p) => new THREE.Vector2(p[0], -p[2])), []);
  for (const t of tris) {
    let f = t.map((i) => ring[i]);
    const ny = (f[1][2] - f[0][2]) * (f[2][0] - f[0][0]) - (f[1][0] - f[0][0]) * (f[2][2] - f[0][2]);
    if (ny > 0) f = [f[0], f[2], f[1]];
    m.tri(f, f.map(flat(880, 855)), 9);
  }
  return m.faces;
}

/* ---------- normals ---------- */
function geometry(faces) {
  const key = (p) => p.map((v) => Math.round(v * 1e5)).join(",");
  const at = new Map();
  for (const f of faces) {
    const [a, b, c] = f.p.map((p) => new THREE.Vector3(...p));
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    f.area = n.length() / 2;
    f.n = n.normalize();
    const v = [a, b, c];
    f.ang = v.map((q, i) => v[(i + 1) % 3].clone().sub(q).angleTo(v[(i + 2) % 3].clone().sub(q)));
    f.p.forEach((p, i) => {
      const k = key(p);
      if (!at.has(k)) at.set(k, []);
      at.get(k).push({ f, i });
    });
  }
  const pos = [], nor = [], uv = [];
  const limit = Math.cos((56 * Math.PI) / 180);
  for (const f of faces) {
    f.vn = f.p.map((p, i) => {
      const s = new THREE.Vector3();
      for (const { f: g, i: j } of at.get(key(p)))
        if (g.group === f.group && g.n.dot(f.n) > limit) s.addScaledVector(g.n, g.ang[j] * Math.sqrt(g.area) * g.area ** 0.3);
      return s.normalize().toArray();
    });
    for (let i = 0; i < 3; i++) {
      pos.push(...f.p[i]);
      nor.push(...f.vn[i]);
      uv.push(f.uv[i][0] / TEX, 1 - f.uv[i][1] / TEX);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/* ---------- the label's print, drawn flat ---------- */
const LAB = { half: 0.064, y0: 0.034, y1: 0.148, px: 4000 };
function labelArt() {
  const W = Math.round(LAB.half * 2 * LAB.px), H = Math.round((LAB.y1 - LAB.y0) * LAB.px);
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d", { willReadFrequently: true });
  const box = (l, t, w, h, r, fill) => { x.fillStyle = fill; x.beginPath(); x.roundRect(l, t, w, h, r); x.fill(); };
  const text = (s, cx, cy, size, fill, width, weight = "bold") => {
    x.fillStyle = fill; x.textAlign = "center"; x.textBaseline = "middle";
    x.font = `${weight} ${size}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
    x.fillText(s, cx, cy, width);
  };
  const cream = "#dcd8c2", blue = "#4c6f93", deep = "#2e4a6c";
  box(0, 0, W, H, 30, blue);
  // pale water sweep behind the name
  x.fillStyle = cream;
  x.beginPath(); x.moveTo(0, 62); x.bezierCurveTo(150, 30, 330, 92, W, 48);
  x.lineTo(W, 214); x.bezierCurveTo(350, 262, 170, 188, 0, 236); x.fill();
  text("ORIGINAL STRENGTH", W / 2, 30, 30, cream, 380);
  text("KESTREL", W / 2, 120, 104, deep, 430, "900");
  text("THICK  BLEACH", W / 2, 188, 48, "#8c4a42", 380);
  text("kills germs · whitens", W / 2, 270, 34, cream, 380);
  // drop mark
  x.fillStyle = cream;
  x.beginPath(); x.moveTo(80, 298); x.bezierCurveTo(98, 325, 122, 346, 122, 370); x.arc(80, 370, 42, 0, Math.PI);
  x.bezierCurveTo(38, 346, 62, 325, 80, 298); x.fill();
  text("3 L", 80, 376, 38, deep, 70);
  // warning panel
  box(148, 302, 332, 122, 10, cream);
  x.save(); x.translate(195, 352); x.rotate(Math.PI / 4);
  box(-27, -27, 54, 54, 3, "#8c4a42"); box(-19, -19, 38, 38, 2, cream);
  x.restore();
  text("!", 195, 353, 40, "#33302a", 20, "900");
  text("DANGER", 355, 327, 34, "#33302a", 220, "900");
  text("Do not mix with other", 355, 360, 24, "#33302a", 224);
  text("cleaners. Keep away", 355, 385, 24, "#33302a", 224);
  text("from children.", 355, 410, 24, "#33302a", 224);
  x.fillStyle = cream; x.fillRect(30, H - 24, W - 60, 6);
  return { W, H, d: x.getImageData(0, 0, W, H).data };
}

// distance along the front of the bottle from the middle of the label
const FRONT = [1, 2, 3, 4, 5, 6].map((i) => [RINGS[2][i][0], RINGS[2][i][2]]);
const FRONT_S = (() => {
  const s = [0];
  for (let i = 1; i < 6; i++) s.push(s[i - 1] + Math.hypot(FRONT[i][0] - FRONT[i - 1][0], FRONT[i][1] - FRONT[i - 1][1]));
  const mid = (s[2] + s[3]) / 2;
  return s.map((v) => v - mid);
})();
function frontS(px, pz) {
  if (Math.abs(px) <= FRONT[3][0]) return px;
  let best = 1e9, out = 0;
  for (let i = 0; i < 5; i++) {
    const [ax, az] = FRONT[i], [bx, bz] = FRONT[i + 1];
    const dx = bx - ax, dz = bz - az;
    const t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz));
    const d = Math.hypot(px - ax - dx * t, pz - az - dz * t);
    if (d < best) { best = d; out = lerp(FRONT_S[i], FRONT_S[i + 1], t); }
  }
  return out;
}

/* ---------- paint ---------- */
const PLASTIC = [208, 202, 174], YELLOW = [196, 181, 134], GRIME = [146, 112, 52], GRIME_D = [92, 70, 38],
  DUST = [128, 122, 108], CAP = [56, 88, 128];
const mix = (c, d, t) => [lerp(c[0], d[0], t), lerp(c[1], d[1], t), lerp(c[2], d[2], t)];
const add = (c, v) => [c[0] + v, c[1] + v, c[2] + v];

// returns colour and moulded height in metres
function paint(p, n, part, art, px, py) {
  const [x, y, z] = p;
  const grain = (hash(px >> 1, py >> 1, 5) - 0.5) * 9 + (hash(px, py, 9) - 0.5) * 5;
  const slow = fbm(p, 22, 3);
  let c, h = 0;

  if (part === "cap") {
    c = mix(CAP, [92, 116, 142], clamp(0.35 + fbm(p, 40, 8) * 0.6));
    const a = Math.atan2(x - NECK_X, z), r = Math.hypot(x - NECK_X, z);
    const side = 1 - smooth(0.4, 0.75, Math.abs(n[1]));
    if (side > 0 && y > 0.2705 && y < 0.2958) {
      // 22 ribs, one of them on the split
      const w = ((((a - CRACK) * 22) / (Math.PI * 2)) % 1 + 1) % 1;
      const rib = smooth(0.12, 0.32, w) * (1 - smooth(0.68, 0.88, w));
      const fade = smooth(0.2705, 0.273, y) * (1 - smooth(0.2935, 0.2958, y)) * side;
      h += rib * 0.0011 * fade;
      c = add(c, ((rib - 0.5) * 18 + (smooth(0.08, 0.2, w) - smooth(0.2, 0.34, w)) * 14 - (smooth(0.66, 0.8, w) - smooth(0.8, 0.94, w)) * 18) * fade);
    }
    if (y < 0.2715) c = add(c, y < 0.2695 ? -18 : 9);
    if (y > 0.2993) {
      h += smooth(0.019, 0.017, r) * 0.0008;
      c = add(c, (smooth(0.0205, 0.019, r) - smooth(0.019, 0.0165, r)) * (z > 0 ? 18 : -14));
    }
    // pale scuffed lip and dust on top
    c = mix(c, DUST, smooth(0.5, 0.95, n[1]) * clamp(0.3 + fbm(p, 70, 4) * 0.7) * 0.75);
    // grime under the ribs, low down
    c = mix(c, [88, 76, 52], smooth(0.279, 0.269, y + fbm(p, 160, 6) * 0.005) * 0.45);
    // the split: a dark ragged line down one rib, stress-whitened beside it
    let da = a - CRACK - fbm([0, y, 0], 260, 31) * 0.085 * smooth(0.268, 0.276, y);
    da = Math.atan2(Math.sin(da), Math.cos(da));
    const d = Math.abs(da) * r;
    const onTop = y > 0.299 ? smooth(0.017, 0.024, r) : 1;
    const wide = 0.0006 + smooth(0.296, 0.269, y) * 0.0011;
    c = mix(c, [176, 190, 196], smooth(wide + 0.0022, wide, d) * 0.55 * onTop * (da > 0 ? 1 : 0.35));
    c = mix(c, [22, 25, 30], smooth(wide + 0.0005, wide - 0.0003, d) * onTop);
    return { c: add(c, grain * 0.8), h };
  }

  if (part === "mouth") {
    const r = Math.hypot(x - NECK_X, z);
    c = r < 0.0165 ? [44, 38, 26] : mix(PLASTIC, GRIME, 0.35);
    return { c: add(c, grain), h };
  }

  c = mix(PLASTIC, YELLOW, clamp(0.3 + fbm(p, 14, 1) * 0.9));
  c = add(c, slow * 8 + fbm(p, 90, 2) * 3);

  // mould seam round the sides, and the collar under the cap
  const seam = Math.abs(z - 0.0004);
  if (Math.abs(n[2]) < 0.35 && y > 0.008) {
    const k = smooth(0.0016, 0, seam);
    h += k * 0.0005;
    c = add(c, k * 5 - smooth(0.003, 0.0012, seam) * (1 - k) * 8);
  }
  for (const [ry, amp] of [[0.2625, 0.0012], [0.0135, 0.0007]]) {
    const d = (y - ry) / 0.0022;
    if (Math.abs(d) < 1 && (ry < 0.1 || Math.hypot(x - NECK_X, z) < 0.03)) {
      h += (1 - d * d) * amp;
      c = add(c, d * 16 * (1 - Math.abs(d)) * 2);
    }
  }
  // recycling mark moulded into the back
  if (n[2] < -0.7) {
    const dx = x + 0.0, dy = y - 0.045;
    const tri = Math.max(-dy - 0.008, dy * 0.5 + Math.abs(dx) * 0.866 - 0.008);
    const k = smooth(0.0022, 0.0004, Math.abs(tri));
    h += k * 0.0005;
    c = add(c, -k * 9);
  }

  // label
  let onLabel = 0, ink = 0;
  if (n[2] > 0.2 && z > 0 && y > LAB.y0 - 0.004 && y < LAB.y1 + 0.004) {
    const s = frontS(x, z);
    const u = (s + LAB.half) * LAB.px, v = (LAB.y1 - y) * LAB.px;
    const out = Math.max(Math.abs(s) - LAB.half, y - LAB.y1, LAB.y0 - y);
    c = add(c, smooth(0.0022, 0.0004, out) * smooth(-0.0002, 0.0006, out) * -20);
    if (u >= 0 && v >= 0 && u < art.W && v < art.H) {
      const o = ((v | 0) * art.W + (u | 0)) * 4;
      if (art.d[o + 3] > 40) {
        onLabel = art.d[o + 3] / 255;
        let l = [art.d[o], art.d[o + 1], art.d[o + 2]];
        l = mix(l, [176, 173, 152], 0.17 + clamp(fbm(p, 30, 12)) * 0.28); // sun fade
        l = add(l, slow * 7);
        // edges lifted and worn
        const edge = Math.min(LAB.half - Math.abs(s), LAB.y1 - y, y - LAB.y0);
        l = mix(l, [200, 193, 160], smooth(0.0045, 0.0, edge + fbm(p, 220, 13) * 0.004) * 0.8);
        c = mix(c, l, onLabel);
        h += 0.00025 * smooth(0, 0.0015, edge);
        ink = 1;
      }
    }
  }

  // a run of bleach down the right of the front, from the neck
  if (n[2] > 0.05 && z > 0 && x > 0.0 && y > 0.016) {
    const cx = 0.0405 + fbm([y, 0, 0], 28, 41) * 0.007 - smooth(0.15, 0.25, y) * 0.009;
    const half = 0.0095 + smooth(0.155, 0.06, y) * 0.0055 + fbm([y, 1, 0], 55, 43) * 0.0045
      - smooth(0.04, 0.018, y) * 0.009;
    const d = Math.abs(x - cx) + fbm(p, 190, 44) * 0.0038 + fbm(p, 60, 45) * 0.0028 - half;
    // a second, thinner trickle beside it
    const d2 = Math.abs(x - (0.062 + fbm([y, 2, 0], 40, 46) * 0.005)) - 0.0035 * smooth(0.062, 0.11, y) + fbm(p, 210, 47) * 0.002;
    const top = smooth(0.245, 0.225, y);
    const k = Math.max(smooth(0.0035, -0.004, d), smooth(0.0025, -0.002, d2) * 0.8) * top;
    if (ink) {
      c = mix(c, [210, 207, 188], k * clamp(0.9 + fbm([x * 3, y * 0.35, z], 130, 48) * 0.3, 0, 0.96));
      const rim = smooth(0.0035, 0.0005, Math.abs(d - 0.0012)) * top;
      c = mix(c, [190, 176, 128], rim * clamp(0.15 + fbm(p, 55, 49) * 0.6) * 0.6);
    } else {
      c = mix(c, [228, 225, 207], k * 0.58);
      c = mix(c, GRIME, smooth(0.0045, 0.0, Math.abs(d - 0.001)) * top * clamp(fbm(p, 48, 50) * 0.9) * 0.3);
    }
  }

  // crease of the dent: scuffed light on its lower lip, dirt held in the hollow
  if (z > 0.04 && y < 0.1 && Math.abs(x) < 0.048) {
    const d = Math.hypot((x - 0.01) / 1.1, y - 0.055);
    c = mix(c, [104, 88, 58], smooth(0.02, 0.0, d + fbm(p, 150, 51) * 0.008) * 0.3);
    const seg = (ax, ay, bx, by) => {
      const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2));
      return Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t) + fbm(p, 240, 52) * 0.0012;
    };
    const fold = seg(-0.022, 0.056, 0.01, 0.055), fold2 = seg(0.01, 0.055, 0.035, 0.0595);
    const f = Math.min(fold, fold2);
    c = mix(c, [222, 218, 198], smooth(0.0016, 0.0002, f) * clamp(0.4 + fbm(p, 120, 53)) * 0.6);
    // shade gathered under the upper lip, light on the lower one
    const bowl = smooth(0.036, 0.008, d);
    c = add(c, -bowl * lerp(17, 8, smooth(0.05, 0.062, y)));
    c = mix(c, [70, 62, 48], smooth(0.0022, 0.0002, Math.min(seg(-0.021, 0.0575, 0.01, 0.0566), seg(0.01, 0.0566, 0.033, 0.061))) * 0.6);
  }

  // dust lying on the shoulders
  const up = smooth(0.12, 0.7, n[1]) * smooth(0.168, 0.19, y);
  if (up > 0) {
    const k = up * clamp(0.82 + fbm(p, 45, 61) * 0.5 + fbm(p, 190, 62) * 0.3);
    c = mix(c, DUST, k * 0.82);
  }

  // yellow-brown grime: the foot
  const foot = 0.024 + fbm(p, 38, 71) * 0.018 + fbm(p, 120, 72) * 0.008 + smooth(0.02, 0.085, Math.abs(x)) * 0.007;
  let g = smooth(foot + 0.012, foot - 0.012, y);
  g *= clamp(0.82 + fbm(p, 260, 73) * 0.5);
  c = mix(c, GRIME, g * 0.88);
  c = mix(c, GRIME_D, smooth(0.017, 0.001, y + fbm(p, 90, 74) * 0.009) * 0.8);
  // and the crook of the handle
  const dc = Math.hypot((x + 0.046) * 0.9, y - 0.188, z * 0.65);
  const kc = smooth(0.037, 0.007, dc + fbm(p, 70, 75) * 0.016 + fbm(p, 200, 76) * 0.006);
  c = mix(c, GRIME, kc * 0.9);
  c = mix(c, GRIME_D, smooth(0.6, 1, kc) * 0.6);
  // a little runs down from the crook on the left side
  if (x < -0.06 && y < 0.175) {
    const run = smooth(0.008, 0.0, Math.abs(z - 0.006 - fbm([y, 3, 0], 35, 77) * 0.008) + fbm(p, 200, 78) * 0.004);
    c = mix(c, GRIME, run * smooth(0.095, 0.17, y) * 0.55);
  }
  if (n[1] < -0.8 && y < 0.002) c = mix(c, GRIME_D, clamp(0.35 + fbm(p, 50, 79)) * 0.5);
  return { c: add(c, grain), h };
}

function textures(groups) {
  const art = labelArt();
  const col = new Uint8ClampedArray(TEX * TEX * 4);
  const height = new Float32Array(TEX * TEX);
  const done = new Uint8Array(TEX * TEX);
  const scale = new Float32Array(TEX * TEX * 2); // metres per texel across and down
  for (const { faces, part } of groups) {
    for (const f of faces) {
      const [a, b, c] = f.uv;
      const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
      if (Math.abs(den) < 1e-6) continue;
      let kind = part;
      if (part === "body" && f.p.every((p) => Math.abs(p[1] - 0.2679) < 1e-5)) kind = "mouth";
      const dx = [(b[1] - c[1]) / den, (c[1] - a[1]) / den], dy = [(c[0] - b[0]) / den, (a[0] - c[0]) / den];
      const per = (d) => Math.hypot(...[0, 1, 2].map((k) => (f.p[0][k] - f.p[2][k]) * d[0] + (f.p[1][k] - f.p[2][k]) * d[1]));
      const mx = per(dx), my = per(dy);
      const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - 2)), x1 = Math.min(TEX - 1, Math.ceil(Math.max(a[0], b[0], c[0]) + 2));
      const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - 2)), y1 = Math.min(TEX - 1, Math.ceil(Math.max(a[1], b[1], c[1]) + 2));
      for (let py = y0; py <= y1; py++)
        for (let px = x0; px <= x1; px++) {
          let l0 = ((b[1] - c[1]) * (px + 0.5 - c[0]) + (c[0] - b[0]) * (py + 0.5 - c[1])) / den;
          let l1 = ((c[1] - a[1]) * (px + 0.5 - c[0]) + (a[0] - c[0]) * (py + 0.5 - c[1])) / den;
          let l2 = 1 - l0 - l1;
          const inside = l0 >= -1e-4 && l1 >= -1e-4 && l2 >= -1e-4;
          const i = py * TEX + px;
          if (!inside) {
            // bleed a texel and a half past the edge, never over a real texel
            const slack = (g) => -1.5 * g;
            if (done[i] || l0 < slack(Math.hypot(dx[0], dy[0])) || l1 < slack(Math.hypot(dx[1], dy[1])) || l2 < slack(Math.hypot(dx[0] + dx[1], dy[0] + dy[1]))) continue;
          }
          const p = [0, 1, 2].map((k) => l0 * f.p[0][k] + l1 * f.p[1][k] + l2 * f.p[2][k]);
          let n = [0, 1, 2].map((k) => l0 * f.vn[0][k] + l1 * f.vn[1][k] + l2 * f.vn[2][k]);
          const len = Math.hypot(...n) || 1;
          n = n.map((v) => v / len);
          const r = paint(p, n, kind, art, px, py);
          col.set([r.c[0], r.c[1], r.c[2], 255], i * 4);
          height[i] = r.h;
          scale[i * 2] = mx; scale[i * 2 + 1] = my;
          if (inside) done[i] = 1;
        }
    }
  }
  const nor = new Uint8ClampedArray(TEX * TEX * 4);
  for (let py = 0; py < TEX; py++)
    for (let px = 0; px < TEX; px++) {
      const i = py * TEX + px;
      let nx = 0, ny = 0;
      if (done[i] && px > 0 && py > 0 && px < TEX - 1 && py < TEX - 1 && done[i - 1] && done[i + 1] && done[i - TEX] && done[i + TEX]) {
        nx = -(height[i + 1] - height[i - 1]) / (2 * scale[i * 2] || 1);
        ny = (height[i + TEX] - height[i - TEX]) / (2 * scale[i * 2 + 1] || 1);
        nx = clamp(nx, -1.2, 1.2); ny = clamp(ny, -1.2, 1.2);
      }
      const l = Math.hypot(nx, ny, 1);
      nor.set([128 + (nx / l) * 127, 128 + (ny / l) * 127, 128 + (1 / l) * 127, 255], i * 4);
    }
  // fill the unused space so mipmaps do not darken the edges
  for (let i = 0; i < TEX * TEX; i++) if (!col[i * 4 + 3]) col.set([...PLASTIC, 255], i * 4);
  const tex = (data) => {
    const c = document.createElement("canvas");
    c.width = c.height = TEX;
    c.getContext("2d").putImageData(new ImageData(data, TEX, TEX), 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 8;
    return t;
  };
  const map = tex(col);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, normalMap: tex(nor) };
}

export default function make() {
  const body = bodyFaces(), cap = capFaces();
  const bg = geometry(body), cg = geometry(cap);
  const { map, normalMap } = textures([{ faces: body, part: "body" }, { faces: cap, part: "cap" }]);
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.55, metalness: 0 });
  const g = new THREE.Group();
  g.name = "bleach bottle";
  const a = new THREE.Mesh(bg, mat); a.name = "bottle";
  const b = new THREE.Mesh(cg, mat); b.name = "cap";
  g.add(a, b);
  return g;
}
