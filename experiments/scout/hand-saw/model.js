import * as THREE from "three";

// A carpenter's hand saw, 640 mm, junk. Worked in mm in plan first:
// u runs heel -> toe, v runs teeth -> back, y is thickness. x = u, z = -v.

const TEX = 1024;

// ---------- plan outlines ----------
// [u, v, chamfer inset]. Counter-clockwise, starting at the broken lower horn.
const OUTER = [
  [48, -6, 1.5], [62, 2.5, 3.5], [80, 8, 4], [106, 9, 4], [137, 8.5, 3], [149, 15, 3.5], [146, 29, 4],
  [135, 47, 4], [131, 67, 4], [138, 88, 4], [136, 104, 4], [130, 117, 3], [151, 127, 2.5], [149, 137, 3],
  [134, 141, 4], [101, 143, 4.5], [72, 140, 4.5], [55, 133, 4.5], [38, 132.5, 4], [21, 139.5, 3.5], [8, 140, 3],
  [0.5, 133.5, 2], [7, 126, 2.5], [21, 118, 3.5], [33, 107, 4], [38.5, 93, 4.5],
  [29, 75, 5], [21, 54, 5], [22, 34, 5], [16, 17, 1.5],
  [27, 14, 0.2], [26, 4, 0.2], [37, 9, 0.2], [37, -2, 0.2],
];
const BREAK = [29, 30, 31, 32, 33]; // segments that are the torn face
// the hand hole, clockwise
const HOLE = [
  [49, 35], [46, 56], [53, 85], [64, 107], [77, 115], [92, 111], [98, 94], [94, 65], [88, 40], [78, 29], [62, 28],
].map((p) => [p[0], p[1], 4]);
const SCREWS = [[117, 118, 0.5], [114, 71, -0.35], [119, 27, 1.15]];

const Y0 = -12, YM = 6, Y1 = 12;

// blade
const HEEL = 126, TOE = 640, BEND0 = 468, BEND1 = 540, SLOPE = 0.19;
const backV = (u) => 134 - (u - 140) * (78 / 486);
const COLS = [HEEL, BEND0, 504, BEND1, 590, 624, 635, TOE];
const topV = (u) => (u >= TOE ? 41 : u >= 635 ? 51.5 : backV(u));
const bendY = (u) => (u <= BEND0 ? 0 : u <= BEND1 ? -SLOPE * (u - BEND0) ** 2 / (2 * (BEND1 - BEND0)) : -SLOPE * (u - (BEND0 + BEND1) / 2));
const bendSlope = (u) => (u <= BEND0 ? 0 : u >= BEND1 ? -SLOPE : -SLOPE * (u - BEND0) / (BEND1 - BEND0));

// ---------- noise ----------
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const xf = s(x - xi), yf = s(y - yi), zf = s(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (k) => l(
    l(hash(xi, yi, zi + k), hash(xi + 1, yi, zi + k), xf),
    l(hash(xi, yi + 1, zi + k), hash(xi + 1, yi + 1, zi + k), xf), yf);
  return l(c(0), c(1), zf) * 2 - 1;
}
const fbm = (x, y, z = 0) => noise(x, y, z) * 0.55 + noise(x * 2.3, y * 2.3, z * 2.3) * 0.3 + noise(x * 5.1, y * 5.1, z * 5.1) * 0.15;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return [Math.hypot(px - ax - dx * t, py - ay - dy * t), t];
}

// ---------- paint: wood ----------
const GA = 68 * Math.PI / 180, GC = Math.cos(GA), GS = Math.sin(GA);
function wood(u, v, y, broken) {
  const a = u * GC + v * GS;          // along the grain
  const b = -u * GS + v * GC;         // across it
  const warp = noise(a / 70, b / 40) * 2.2;
  let c = [101, 88, 71];
  // fine straight grain
  const g1 = noise((b + warp) / 2.1, a / 90, y / 2.1);
  const g2 = noise((b + warp) / 6.5, a / 160, y / 6.5);
  c = mul(c, 1 + g1 * 0.12 + g2 * 0.11 + fbm(u / 38, v / 38, y / 38) * 0.07 + noise(u / 1.3, v / 1.3, y / 1.3) * 0.025);
  // old hand grease on the grip and top of the hand hole
  const grip = Math.min(segDist(u, v, 30, 38, 47, 100)[0], segDist(u, v, 47, 108, 82, 130)[0] + 5);
  const grease = 1 - sm(9, 38, grip + fbm(u / 22, v / 22, y / 22) * 14);
  c = mix(c, [62, 49, 38], grease * 0.65);
  // dry pale ends: upper horn, front nib, bottom
  const dry = Math.max(
    1 - sm(6, 36, Math.hypot(u - 2, v - 132) + fbm(u / 11, v / 11, y / 11) * 10),
    1 - sm(8, 34, Math.hypot(u - 142, v - 4) + fbm(u / 11, v / 11, y / 11) * 10));
  c = mix(c, [122, 111, 94], dry * 0.55);
  // torn wood shows a little past the break on both faces
  const torn = Math.min(segDist(u, v, 16, 17, 27, 14)[0], segDist(u, v, 27, 14, 37, 9)[0], segDist(u, v, 37, 9, 48, -6)[0]);
  c = mix(c, [128, 110, 86], (1 - sm(1.5, 6, torn + noise(u / 2.5, v / 2.5, 21) * 2.5)) * 0.8);
  // one split, out of the break, along the grain
  const [d, t] = segDist(u + noise(v / 7, 3) * 0.9, v, 34, 9, 47, 34);
  c = mix(c, [58, 47, 36], (1 - sm(0.25, 0.4 + 1.2 * (1 - t), d)) * (1 - t * 0.6) * 0.9);
  if (broken) {
    // torn fibres: a little paler, rough along the grain
    c = mix(c, [128, 108, 83], 0.65);
    c = mul(c, 1 + noise(u / 1.2, y / 1.2, v / 6) * 0.16 + noise(u / 3.5, y / 2, v / 3.5) * 0.08);
  }
  return c;
}

// brass saw screws, painted on both faces
function screws(c, u, v) {
  for (const [su, sv, ang] of SCREWS) {
    const du = u - su, dv = v - sv, d = Math.hypot(du, dv);
    if (d > 16) continue;
    const R = 9.6;
    const lit = (-du * 0.55 + dv * 0.83) / (d || 1);
    // soft shadow of the counterbore in the wood
    c = mix(c, [62, 50, 38], (1 - sm(R, R + 3.4, d)) * (0.55 - lit * 0.2));
    if (d < R + 0.6) {
      let k = [112, 96, 66];
      k = mix(k, [76, 64, 45], sm(-0.3, 0.6, fbm(u / 5, v / 5, 9)) * 0.75);
      k = mul(k, 1 + lit * sm(R * 0.35, R, d) * 0.3 + (1 - sm(0, 6, Math.hypot(du + 2, dv - 3))) * 0.14 + noise(u / 0.9, v / 0.9) * 0.04);
      const across = -du * Math.sin(ang) + dv * Math.cos(ang);
      k = mix(k, [58, 47, 32], (1 - sm(0.8, 1.6, Math.abs(across))) * (1 - sm(R - 2.2, R - 0.8, d)));
      k = mul(k, 1 + (1 - sm(0.5, 1.2, Math.abs(across + 1.9))) * 0.16 * (1 - sm(R - 2.5, R - 1, d)));
      c = mix(c, k, 1 - sm(R - 0.4, R + 0.6, d));
    }
  }
  return c;
}

// ---------- paint: steel ----------
function stampMask() {
  // etched maker's mark, drawn once; 4 px per mm
  const W = 640, H = 200;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  g.fillStyle = g.strokeStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const text = (s, y, size, sp, weight = "bold") => {
    g.font = `${weight} ${size}px Georgia, "Times New Roman", serif`;
    const w = [...s].map((ch) => g.measureText(ch).width + sp);
    let x = W / 2 - (w.reduce((a, b) => a + b, 0) - sp) / 2;
    [...s].forEach((ch, i) => { g.fillText(ch, x + (w[i] - sp) / 2, y); x += w[i]; });
  };
  text("DUNVALE", 70, 92, 8);
  text("TEMPERED STEEL", 138, 36, 4);
  text("No 8", 178, 34, 3);
  g.lineWidth = 6;
  g.beginPath(); g.moveTo(90, 12); g.quadraticCurveTo(320, -2, 550, 12); g.stroke();
  g.beginPath(); g.moveTo(90, 178); g.lineTo(230, 178); g.moveTo(410, 178); g.lineTo(550, 178); g.stroke();
  const data = g.getImageData(0, 0, W, H).data;
  return (u, v) => {
    const x = Math.round((u - 176) * 5), y = Math.round((96 - v) * 5);
    return x < 0 || y < 0 || x >= W || y >= H ? 0 : data[(y * W + x) * 4 + 3] / 255;
  };
}

function steel(u, v, stamp) {
  let c = [92, 91, 87];
  c = mul(c, 1 + fbm(u / 55, v / 30, 2) * 0.075 + noise(u / 5, v / 0.9, 4) * 0.028 + noise(u / 1.1, v / 1.1, 5) * 0.022);
  // rubbed paler along the teeth
  const worn = 1 - sm(19, 33, v + fbm(u / 26, v / 9, 6) * 8);
  c = mix(c, [103, 101, 94], worn * 0.85);
  // the mark, under the rust
  if (stamp) c = mix(c, [56, 54, 50], stamp(u, v) * (0.78 + fbm(u / 14, v / 14, 8) * 0.55));
  // one band of rust: the back edge, swelling over the toe third
  const n = fbm(u / 34, v / 24, 11) * 0.75 + fbm(u / 9, v / 9, 12) * 0.35;
  const toBack = backV(u) - v;
  const back = 1 - (toBack / (17 + sm(330, 520, u) * 17));
  const toe = sm(425, 600, u) * 1.25 - 0.32 - (1 - sm(14, 48, v)) * 0.55;
  const f = Math.max(back, toe) + n * 0.75;
  const film = sm(0.0, 0.75, f) * (1 - worn * 0.6);
  let rust = mix([94, 73, 58], [75, 58, 47], sm(-0.4, 0.5, fbm(u / 17, v / 14, 13)));
  rust = mul(rust, 1 + noise(u / 2.2, v / 2.2, 14) * 0.06 - sm(0.45, 0.8, noise(u / 1.6, v / 1.6, 15)) * 0.14);
  c = mix(c, rust, film * 0.93);
  // the bend: a soft light and shade across the blade
  const bx = u - (BEND0 + 26 + (v - 50) * 0.16);
  c = mul(c, 1 + Math.exp(-((bx + 6) ** 2) / 90) * 0.06 - Math.exp(-((bx - 7) ** 2) / 110) * 0.1);
  return c;
}

// teeth cut into the outline: true if this point of the blade is there
const PITCH = 14, TOOTH = 11.5, FIRST = 134;
const MISSING = [6, 7, 16, 25]; // four teeth gone
function toothed(u, v) {
  if (v > TOOTH + 1.5) return true;
  const s = (u - FIRST) / PITCH, i = Math.floor(s), f = s - i;
  if (MISSING.includes(i)) return v > TOOTH + 0.8 + noise(u / 2, i) * 0.9;
  if (i >= Math.floor((TOE - FIRST) / PITCH)) return v > TOOTH;
  const g = f < 0.74 ? TOOTH * (1 - f / 0.74) : TOOTH * (f - 0.74) / 0.26;
  return v > g;
}

// ---------- texture layout (pixels) ----------
const BT = { x: 0, y: 2, s: 1.95, u0: 122, v1: 138 };      // blade, top
const BB = { x: 490, y: 300, s: 0.975, u0: 122, v1: 138 }; // blade, underside
const HF = { x: 2, y: 296, s: 3.0, u0: -3, v1: 147 };      // handle faces
const STRIP = [{ y: 782, loop: OUTER }, { y: 896, loop: HOLE }];
const STRIP_H = 104;
const planUV = (r, u, v) => [(r.x + (u - r.u0) * r.s) / TEX, 1 - (r.y + (r.v1 - v) * r.s) / TEX];

// inward offset of each outline point, for the rounded top edge
function insets(loop) {
  return loop.map((p, i) => {
    const a = loop[(i + loop.length - 1) % loop.length], b = loop[(i + 1) % loop.length];
    const nrm = (q, r) => { const dx = r[0] - q[0], dy = r[1] - q[1], l = Math.hypot(dx, dy); return [-dy / l, dx / l]; };
    const n1 = nrm(a, p), n2 = nrm(p, b);
    let mx = n1[0] + n2[0], my = n1[1] + n2[1];
    const l = Math.hypot(mx, my);
    mx /= l; my /= l;
    const k = p[2] / Math.max(0.6, mx * n1[0] + my * n1[1]);
    return [p[0] + mx * k, p[1] + my * k];
  });
}
function lengths(loop) {
  const s = [0];
  loop.forEach((p, i) => { const q = loop[(i + 1) % loop.length]; s.push(s[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); });
  return s;
}
// profile distance across a strip: bottom face -> side -> rounded edge
const T_M = YM - Y0, T_1 = T_M + 7.5;

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d");
  const img = g.createImageData(TEX, TEX);
  const px = img.data;
  const base = [110, 98, 80];
  for (let i = 0; i < px.length; i += 4) { px[i] = base[0]; px[i + 1] = base[1]; px[i + 2] = base[2]; px[i + 3] = 255; }
  const put = (x, y, c, a = 255) => {
    if (x < 0 || y < 0 || x >= TEX || y >= TEX) return;
    const i = (y * TEX + x) * 4;
    px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = a;
  };
  const stamp = stampMask();
  for (const [r, mark] of [[BT, stamp], [BB, null]]) {
    const w = Math.ceil((TOE - r.u0 + 3) * r.s), h = Math.ceil((r.v1 + 3) * r.s);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const u = r.u0 + (i + 0.5) / r.s, v = r.v1 - (j + 0.5) / r.s;
      // cut pixels keep their colour, just under the alpha test, so tooth edges get no dark rim
      put(r.x + i, r.y + j, steel(u, v, mark), toothed(u, v) ? 255 : 96);
    }
  }
  const hw = Math.ceil(158 * HF.s);
  for (let j = 0; j < hw; j++) for (let i = 0; i < hw; i++) {
    const u = HF.u0 + (i + 0.5) / HF.s, v = HF.v1 - (j + 0.5) / HF.s;
    put(HF.x + i, HF.y + j, screws(wood(u, v, Y1, false), u, v));
  }
  for (const st of STRIP) {
    const loop = st.loop, n = loop.length, ins = insets(loop), s = lengths(loop), total = s[n];
    let k = 0;
    for (let i = 0; i < TEX; i++) {
      const d = ((i + 0.5) / TEX) * total;
      while (d > s[k + 1]) k++;
      const f = (d - s[k]) / (s[k + 1] - s[k]), k2 = (k + 1) % n;
      const broken = loop === OUTER && BREAK.includes(k);
      for (let j = -4; j < STRIP_H + 4; j++) {
        const t = Math.min(T_1, Math.max(0, (1 - (j + 0.5) / STRIP_H) * T_1));
        const y = t < T_M ? Y0 + t : YM + ((t - T_M) / (T_1 - T_M)) * (Y1 - YM);
        const e = t < T_M ? 0 : (t - T_M) / (T_1 - T_M);
        const u = loop[k][0] + (loop[k2][0] - loop[k][0]) * f + e * ((ins[k][0] - loop[k][0]) * (1 - f) + (ins[k2][0] - loop[k2][0]) * f);
        const v = loop[k][1] + (loop[k2][1] - loop[k][1]) * f + e * ((ins[k][1] - loop[k][1]) * (1 - f) + (ins[k2][1] - loop[k2][1]) * f);
        let c = screws(wood(u, v, y, broken), u, v);
        // a little grime low on the sides
        if (!broken) c = mul(c, 1 - (1 - sm(-12, -4, y)) * 0.08);
        put(i, st.y + j, c);
      }
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- geometry ----------
function builder() {
  const pos = [], nor = [], uv = [];
  const vert = (p, n, t) => { pos.push(p[0], p[1], p[2]); const l = Math.hypot(...n); nor.push(n[0] / l, n[1] / l, n[2] / l); uv.push(t[0], t[1]); };
  return {
    tri(a, b, c) { vert(...a); vert(...b); vert(...c); },
    quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return g;
    },
  };
}

function handleGeometry() {
  const B = builder();
  const at = (u, v, y) => [u, y, -v];
  const up = [0, 1, 0], down = [0, -1, 0];
  const loops = [OUTER, HOLE];
  // faces
  for (const [y, shape, n] of [[Y1, loops.map(insets), up], [Y0, loops.map((l) => l.map((p) => [p[0], p[1]])), down]]) {
    const v2 = shape.map((l) => l.map((p) => new THREE.Vector2(p[0], p[1])));
    const all = [...shape[0], ...shape[1]];
    for (const f of THREE.ShapeUtils.triangulateShape(v2[0], [v2[1]])) {
      const [a, b, c] = f.map((i) => all[i]);
      const ccw = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
      const t = (ccw === (n === up)) ? [a, b, c] : [a, c, b];
      B.tri(...t.map((p) => [at(p[0], p[1], y), n, planUV(HF, p[0], p[1])]));
    }
  }
  // sides and rounded top edge
  loops.forEach((loop, li) => {
    const n = loop.length, ins = insets(loop), s = lengths(loop), total = s[n], st = STRIP[li];
    const segN = loop.map((p, i) => { const q = loop[(i + 1) % n]; const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); return [dy / l, -dx / l]; });
    const isBroken = (i) => li === 0 && BREAK.includes(i);
    const vn = (seg, i) => { // smooth round the curves, hard at real corners
      const other = i === seg ? (seg + n - 1) % n : (seg + 1) % n;
      const a = segN[seg], b = segN[other];
      if (isBroken(seg) || isBroken(other) || a[0] * b[0] + a[1] * b[1] < 0.45) return a;
      return [a[0] + b[0], a[1] + b[1]].map((x, _, m) => x / Math.hypot(...m));
    };
    const tex = (d, t) => [d / total, 1 - (st.y + (1 - t / T_1) * STRIP_H) / TEX];
    for (let k = 0; k < n; k++) {
      const k2 = (k + 1) % n, a = loop[k], b = loop[k2], na = vn(k, k), nb = vn(k, k2);
      const flat = (m, lift) => [m[0], lift, -m[1]];
      const L0 = [at(a[0], a[1], Y0), flat(na, 0), tex(s[k], 0)];
      const L1 = [at(b[0], b[1], Y0), flat(nb, 0), tex(s[k + 1], 0)];
      const M0 = [at(a[0], a[1], YM), flat(na, 0.18), tex(s[k], T_M)];
      const M1 = [at(b[0], b[1], YM), flat(nb, 0.18), tex(s[k + 1], T_M)];
      const top = isBroken(k) ? (m) => flat(m, 0.3) : () => up;
      const U0 = [at(ins[k][0], ins[k][1], Y1), top(na), tex(s[k], T_1)];
      const U1 = [at(ins[k2][0], ins[k2][1], Y1), top(nb), tex(s[k + 1], T_1)];
      B.quad(L0, L1, M1, M0);
      B.quad(M0, M1, U1, U0);
    }
  });
  return B.geometry();
}

function bladeGeometry() {
  const B = builder();
  const H = 0.75, V0 = -0.3;
  const P = (u, v, side, r) => {
    const m = bendSlope(u);
    return [[u, bendY(u) + side * H, -v], [-m * side, side, 0], planUV(r, u, v)];
  };
  for (let i = 0; i < COLS.length - 1; i++) {
    const a = COLS[i], b = COLS[i + 1];
    B.quad(P(a, V0, 1, BT), P(b, V0, 1, BT), P(b, topV(b), 1, BT), P(a, topV(a), 1, BT));
    B.quad(P(a, V0, -1, BB), P(a, topV(a), -1, BB), P(b, topV(b), -1, BB), P(b, V0, -1, BB));
    // the thickness of the back and the nose
    const E = (u, side) => [[u, bendY(u) + side * H, -topV(u)], [0, 0, -1], planUV(BB, u, topV(u) - 2)];
    B.quad(E(a, 1), E(b, 1), E(b, -1), E(a, -1));
  }
  // the end of the toe
  const T = (v, side) => [[TOE, bendY(TOE) + side * H, -v], [1, 0, 0], planUV(BB, TOE - 2, v)];
  B.quad(T(TOOTH, 1), T(TOOTH, -1), T(topV(TOE), -1), T(topV(TOE), 1));
  return B.geometry();
}

export default function make() {
  const tex = paint();
  const steelMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.35, alphaTest: 0.5 });
  const woodMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.74, metalness: 0 });
  const handle = new THREE.Mesh(handleGeometry(), woodMat);
  handle.name = "handle";
  const blade = new THREE.Mesh(bladeGeometry(), steelMat);
  blade.name = "blade";

  // settle: the back of the handle and the toe on the ground
  const rearU = Math.min(...OUTER.map((p) => p[0]));
  const toeY = bendY(TOE) - 0.75;
  const tilt = Math.atan((Y0 - toeY) / (TOE - rearU));
  const m = new THREE.Matrix4().makeRotationY(-15 * Math.PI / 180)
    .multiply(new THREE.Matrix4().makeRotationZ(tilt));
  const meshes = [handle, blade];
  const box = new THREE.Box3();
  for (const mesh of meshes) {
    mesh.geometry.applyMatrix4(m);
    mesh.geometry.computeBoundingBox();
    box.union(mesh.geometry.boundingBox);
  }
  const c = box.getCenter(new THREE.Vector3());
  const group = new THREE.Group();
  group.name = "hand saw";
  for (const mesh of meshes) {
    mesh.geometry.translate(-c.x, -box.min.y, -c.z);
    mesh.geometry.scale(0.001, 0.001, 0.001);
    mesh.geometry.computeBoundingBox();
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
