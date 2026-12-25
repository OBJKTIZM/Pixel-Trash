import * as THREE from "three";

// A sledgehammer lying on its head and the handle's end. Built in millimetres,
// with the handle along +X and the head's axis along Z, then turned and scaled.

const S = 512;                       // texture size
const YAW = 8 * Math.PI / 180;       // the loose head sits this far out of square
const HEAD = [377, 33, 0];           // centre of the head, at the eye
const BUTT_X = -402, BUTT_Y = 18.5;    // where the handle's flare meets the ground
const TURN = -15 * Math.PI / 180;    // working end comes a little to the front

const rad = d => d * Math.PI / 180;
const clamp = v => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

/* ---------- noise ---------- */
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), w = smooth(0, 1, z - k);
  const f = (a, b, c) => hash(i + a, j + b, k + c);
  return lerp(lerp(lerp(f(0, 0, 0), f(1, 0, 0), u), lerp(f(0, 1, 0), f(1, 1, 0), u), v),
              lerp(lerp(f(0, 0, 1), f(1, 0, 1), u), lerp(f(0, 1, 1), f(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.3, y * 2.3, z * 2.3) * 0.3 + noise(x * 5.1, y * 5.1, z * 5.1) * 0.15;

/* ---------- triangles: each carries uv (px), a smoothing group and paint data ---------- */
// p: points in mm (model frame); q: the same points in the part's own frame, for painting
function tri(list, p, uv, group, part, q = p) { list.push({ p, uv, group, part, q }); }
function quad(list, p, uv, group, part, q = p) {
  tri(list, [p[0], p[1], p[2]], [uv[0], uv[1], uv[2]], group, part, [q[0], q[1], q[2]]);
  tri(list, [p[0], p[2], p[3]], [uv[0], uv[2], uv[3]], group, part, [q[0], q[2], q[3]]);
}

/* ---------- head ---------- */
const SIDE = 1.75; // texels per mm on the head
const headToModel = ([x, y, z]) => [
  HEAD[0] + x * Math.cos(YAW) + z * Math.sin(YAW),
  HEAD[1] + y,
  HEAD[2] - x * Math.sin(YAW) + z * Math.cos(YAW)];

// half-width across the flats along the head's axis, waisted at the eye
const PROFILE = [[-76, 27.5], [-66, 33], [-30, 33], [0, 29.2], [30, 33], [66, 33], [76, 27.5]];
function flatsAt(z) {
  for (let i = 0; i < PROFILE.length - 1; i++) {
    const [z0, a0] = PROFILE[i], [z1, a1] = PROFILE[i + 1];
    if (z <= z1) return lerp(a0, a1, clamp((z - z0) / (z1 - z0)));
  }
  return 27.5;
}

let chipPoint;
function buildHead(list) {
  const t22 = Math.tan(rad(22.5));
  // a point on flat k; side -1/+1 picks one of its two edges
  const flat = (k, side, z, a) => {
    const th = rad(45 * k), w = a * t22 * side;
    return [a * Math.cos(th) - w * Math.sin(th), a * Math.sin(th) + w * Math.cos(th), z];
  };
  const flatUV = (k, side, z, a) => [(z + 80) * SIDE, 25 + 50 * k + a * t22 * side * SIDE];

  for (let s = 0; s < PROFILE.length - 1; s++) {
    const [z0, a0] = PROFILE[s], [z1, a1] = PROFILE[s + 1];
    const name = (s === 2 || s === 3) ? "waist" : "seg" + s; // the waist is one soft curve
    for (let k = 0; k < 8; k++) {
      const q = [flat(k, -1, z0, a0), flat(k, 1, z0, a0), flat(k, 1, z1, a1), flat(k, -1, z1, a1)];
      const uv = [flatUV(k, -1, z0, a0), flatUV(k, 1, z0, a0), flatUV(k, 1, z1, a1), flatUV(k, -1, z1, a1)];
      quad(list, q.map(headToModel), uv, "h" + name + k, "body", q);
    }
  }

  for (const end of [-1, 1]) {
    // the lip: sixteen round points, spread and a little uneven from years of blows
    const lip = [];
    for (let j = 0; j < 16; j++) {
      const th = rad(11.25 + 22.5 * j);
      let r = 32.4 + (hash(j, end + 3, 7) - 0.5) * 1.6, z = 80.6 + (hash(j, end + 3, 11) - 0.5) * 0.9;
      if (end === 1 && j === 2) { r = 21.5; z = 76.6; }   // the chip
      if (end === 1 && j === 3) { r = 28; z = 79.2; }
      lip.push([r * Math.cos(th), r * Math.sin(th), end * z]);
    }
    if (end === 1) chipPoint = lip[2];
    const centre = [0, 0, end * 85];
    const C = end < 0 ? [366, 68] : [366, 200];
    // unrolled radius: face out to the lip, then on round the back of the lip
    const lipUV = (j, r = 32) => { const th = rad(11.25 + 22.5 * j); return [C[0] + r * Math.cos(th) * 1.75, C[1] + r * Math.sin(th) * 1.75]; };
    const rootUV = (deg) => { const th = rad(deg); return [C[0] + 37.5 * Math.cos(th) * 1.75, C[1] + 37.5 * Math.sin(th) * 1.75]; };
    const put = (pts, uv, group = "lip" + end) => {
      if (end < 0) { pts = [pts[0], pts[2], pts[1]]; uv = [uv[0], uv[2], uv[1]]; }
      tri(list, pts.map(headToModel), uv, group, "face", pts);
    };
    for (let k = 0; k < 8; k++) {
      const lo = flat(k, -1, end * 76, 27.5), hi = flat(k, 1, end * 76, 27.5);
      const a = (2 * k + 15) % 16, b = (2 * k) % 16, c = (2 * k + 1) % 16; // a, b sit on flat k
      put([lo, hi, lip[b]], [rootUV(45 * k - 22.5), rootUV(45 * k + 22.5), lipUV(b)]);
      put([lo, lip[b], lip[a]], [rootUV(45 * k - 22.5), lipUV(b), lipUV(a)]);
      put([hi, lip[c], lip[b]], [rootUV(45 * k + 22.5), lipUV(c), lipUV(b)]);
    }
    for (let j = 0; j < 16; j++) {
      const n = (j + 1) % 16;
      put([lip[j], lip[n], centre], [lipUV(j), lipUV(n), C], "cap" + end);
    }
  }
}

/* ---------- handle ---------- */
const axisY = x => BUTT_Y + (HEAD[1] - BUTT_Y) * (x - BUTT_X) / (HEAD[0] - BUTT_X);
// x, half height, half width
const RINGS = [[-410, 15, 22], [-402, 18.5, 26.6], [-336, 14.2, 20], [236, 15, 21.5], [296, 14.5, 21], [347, 13.4, 20]];
const BITE = { 3: 0.74, 4: 0.68, 5: 0.86 };     // wood torn out below the head
const phiOf = i => rad(-90 + 36 * i);

function ringPoint(r, i) {
  const [x0, hy, hz] = RINGS[r], f = phiOf(i);
  const bite = r === 4 ? (BITE[i % 10] ?? 1) : 1;
  let x = x0 + (r === 4 ? (hash(i % 10, 5, 9) - 0.5) * 22 : 0);
  const y = axisY(x) + hy * bite * Math.sin(f), z = hz * bite * Math.cos(f);
  if (r === RINGS.length - 1) {
    // stop the handle just inside the head's face, following its yaw
    const c = Math.cos(YAW), s = Math.sin(YAW);
    let dx = -28;
    for (let n = 0; n < 5; n++) {
      const lz = dx * s + z * c, lx = dx * c - z * s, a = flatsAt(lz);
      const surf = Math.min(a, a * Math.SQRT2 - Math.abs(y - HEAD[1]));
      dx += (-(surf - 1.2) - lx) / c;
    }
    x = HEAD[0] + dx;
  }
  return [x, y, z];
}
const woodUV = (x, i) => [6 + (x + 410) / 760 * 500, 408 + i * 10];

function buildHandle(list) {
  for (let r = 0; r < RINGS.length - 1; r++) {
    for (let i = 0; i < 10; i++) {
      const p = [ringPoint(r, i), ringPoint(r, i + 1), ringPoint(r + 1, i + 1), ringPoint(r + 1, i)];
      const uv = [woodUV(p[0][0], i), woodUV(p[1][0], i + 1), woodUV(p[2][0], i + 1), woodUV(p[3][0], i)];
      // wound so the outside faces out
      quad(list, [p[0], p[3], p[2], p[1]], [uv[0], uv[3], uv[2], uv[1]], r === 0 ? "chamfer" : "wood", "wood");
    }
  }
  const cap = [], capUV = [];
  for (let i = 0; i < 10; i++) {
    const p = ringPoint(0, i);
    cap.push(p); capUV.push([466 + p[2] * 1.9, 338 - (p[1] - axisY(-410)) * 1.9]);
  }
  for (let i = 1; i < 9; i++) tri(list, [cap[0], cap[i], cap[i + 1]], [capUV[0], capUV[i], capUV[i + 1]], "butt", "butt");

  // slivers: rooted near the head, peeling away down the grain
  const onSurface = (x, deg, k = 1) => {
    let r = 0; while (r < RINGS.length - 2 && x > RINGS[r + 1][0]) r++;
    const f = ((deg + 90) / 36 + 10) % 10, i = Math.floor(f), t = f - i;
    const u = clamp((x - RINGS[r][0]) / (RINGS[r + 1][0] - RINGS[r][0]));
    const a = ringPoint(r, i), b = ringPoint(r, i + 1), c = ringPoint(r + 1, i), d = ringPoint(r + 1, i + 1);
    const y = lerp(lerp(a[1], b[1], t), lerp(c[1], d[1], t), u), z = lerp(lerp(a[2], b[2], t), lerp(c[2], d[2], t), u);
    const cy = axisY(x);
    return [x, cy + (y - cy) * k, z * k];
  };
  // root x, tip x, angle, half-spread in degrees, lift
  [[328, 214, 58, 36, 17], [342, 276, 122, 28, 4], [312, 226, 4, 36, 18]].forEach(([xr, xt, deg, w, lift], n) => {
    const A = onSurface(xr, deg - w, 0.97), B = onSurface(xr, deg + w, 0.97), D = onSurface(xr - 36, deg, 0.4);
    const T = onSurface(xt, deg + 4);
    T[1] += Math.sin(rad(deg)) * lift; T[2] += Math.cos(rad(deg)) * lift;
    const mid = [0, 1, 2].map(j => (A[j] + B[j] + D[j] + T[j]) / 4);
    const v = p => new THREE.Vector3(...p);
    [[A, B, T, "split"], [B, D, T, "under"], [D, A, T, "under"]].forEach(([a, b, c, part], m) => {
      const nrm = v(b).sub(v(a)).cross(v(c).sub(v(a)));
      const out = v(a).add(v(b)).add(v(c)).divideScalar(3).sub(v(mid));
      const pts = nrm.dot(out) < 0 ? [b, a, c] : [a, b, c];
      const ox = 348 + n * 8, oy = 272 + m * 36;
      const uvOf = p => p === T ? [ox + 2, oy + 16] : p === A ? [ox + 82, oy + 4] : p === B ? [ox + 82, oy + 30] : [ox + 66, part === "under" && m === 1 ? oy + 6 : oy + 28];
      tri(list, pts, pts.map(uvOf), "sliver" + n + m, part);
    });
  });
}

/* ---------- paint ---------- */
const STEEL = [80, 78, 74], PALE = [113, 110, 102], RUST = [102, 74, 54], RUST2 = [86, 64, 50];
const WOOD = [112, 101, 86], GREASE = [68, 57, 45], SPLIT = [128, 112, 90], DIM = [58, 48, 39];

function steelColour(part, [x, y, z]) {
  let c = mul(STEEL, 1 + (fbm(x / 30, y / 30, z / 30) - 0.5) * 0.2);
  const az = Math.abs(z);

  // brown film round the eye, one ragged soft band
  const onSide = smooth(14, 27, Math.abs(x));               // strongest on the two eye faces
  const n = fbm(x / 13 + 5, y / 13, z / 13), m = fbm(x / 4.5, y / 4.5 + 9, z / 4.5);
  const reach = 29 + 12 * onSide;
  let film = smooth(reach + 8, reach - 15, az + (n - 0.5) * 62 + (m - 0.5) * 28);
  film *= 0.93;
  if (part === "body" && film > 0) {
    c = mix(c, mix(RUST2, RUST, smooth(0.3, 0.7, n)), film);
    c = mul(c, 1 - film * smooth(0.64, 0.82, noise(x / 2.2, y / 2.2, z / 2.2)) * 0.13);
  }

  // faces and lips rubbed pale
  const worn = smooth(72.5, 80, az + (fbm(x / 7, y / 7, z / 7) - 0.5) * 6);
  c = mix(c, mul(PALE, 0.96 + fbm(x / 16, y / 16, z / 22) * 0.09), worn);
  // the rolled rim catches the most rubbing
  if (part === "face") {
    const r = Math.hypot(x, y) + (noise(x / 5, y / 5, z / 5) - 0.5) * 3.5;
    c = mul(c, 1 + 0.045 * smooth(25.5, 30.5, r) - 0.045 * smooth(17, 24, r) * smooth(30, 25, r));
  }
  // where the lip has rolled over, a soft shade behind it
  if (part === "face" && az < 80) c = mul(c, 1 - 0.14 * smooth(80, 77.5, az) * smooth(74, 76.5, az));

  // the chip: a dull broken hollow, barely different from the steel
  const cx = x - chipPoint[0], cy = y - chipPoint[1], cz = z - chipPoint[2];
  const d = Math.hypot(cx, cy, cz * 1.3) + (fbm(x / 3.5, y / 3.5, z / 3.5) - 0.5) * 7;
  if (z > 70) c = mix(c, mul([88, 85, 80], 0.86 + noise(x / 1.8, y / 1.8, z / 1.8) * 0.3), smooth(13, 10.5, d));

  if (part === "body") {
    // far side of the eye: the handle's end and its iron wedge, gone slack
    if (x > 20 && az < 30) {
      const q = Math.hypot((y + 0.6) / 10.8, (z - 0.8) / 18);
      const hole = Math.hypot(y / 12.3, z / 20);
      if (hole < 1.3) c = mix(c, DIM, smooth(1.3, 0.9, hole) * 0.78);
      if (q < 1) {
        const rings = Math.sin(Math.hypot(y - 5, z + 7) * 1.55 + fbm(y / 6, z / 6, 1) * 3);
        let w = mul([108, 95, 79], 0.93 + rings * 0.08 + (noise(y / 2, z / 2, 3) - 0.5) * 0.14);
        w = mix(w, [78, 62, 48], smooth(0.55, 1, q) * 0.6);
        if (Math.abs(y + z * 0.04) < 2.1 && Math.abs(z) < 14.5) w = mix([74, 63, 54], [96, 75, 58], fbm(y / 3, z / 5, 2));
        c = mix(c, w, smooth(1, 0.9, q));
      }
    }
    // the near side: a dim slack gap where the handle goes in
    if (x < -20 && az < 32) {
      const q = Math.hypot((y + 0.5) / 13, (z - 1.5) / 20);
      c = mix(c, DIM, smooth(1.55, 1.0, q) * 0.75);
    }
  }
  return c;
}

function woodColour(part, [x, y, z]) {
  const cy = axisY(x), ang = Math.atan2(y - cy, z * 0.7);   // round the handle
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const streak = noise(x / 110, ca * 6.5, sa * 6.5), fine = noise(x / 45 + 7, ca * 15, sa * 15);
  let c = mul(WOOD, 1 + (streak - 0.5) * 0.2 + (fine - 0.5) * 0.13 + (fbm(x / 60, y / 20, z / 20) - 0.5) * 0.14);
  c = mul(c, 1 - smooth(0.66, 0.8, fine) * 0.1);
  if (part === "butt") {
    const r = Math.hypot((y - axisY(-410) + 5) / 0.8, z + 8);
    c = mul([100, 88, 73], 0.94 + Math.sin(r * 1.3 + fbm(y / 7, z / 7, 4) * 5) * 0.06 + (fbm(y / 9, z / 9, 6) - 0.5) * 0.2);
    return mix(c, GREASE, smooth(10, 24, Math.hypot((y - axisY(-410)) * 1.4, z)) * 0.55);
  }
  if (part === "split" || part === "under") {
    const g = noise(x / 40, y / 1.7, z / 1.7);
    return mul(part === "split" ? [122, 108, 89] : [88, 73, 57], 0.88 + g * 0.24);
  }
  // paler, drier ends
  c = mix(c, [129, 120, 104], Math.max(smooth(-368, -404, x), smooth(120, 270, x)) * 0.45);
  // old hand grease where it was held
  const hn = (fbm(x / 34, y / 11, z / 11) - 0.5) * 80;
  const held = smooth(-400, -362, x + hn * 0.3) * smooth(-165, -285, x + hn) * 0.9 +
               smooth(-150, -40, x + hn) * smooth(130, 20, x + hn) * 0.4;
  c = mix(c, mul(GREASE, 0.94 + streak * 0.14), held);

  // splintered below the head: torn fibres along the grain
  const side = smooth(-0.75, 0.15, sa * 0.7 + ca * 0.55);
  const jag = (noise(x / 60, ca * 8, sa * 8) - 0.5) * 100;
  const torn = smooth(238, 262, x + jag) * side;
  c = mix(c, mul(SPLIT, 0.88 + noise(x / 28, ca * 9, sa * 9) * 0.24), torn * 0.85);
  c = mix(c, DIM, torn * smooth(0.62, 0.8, noise(x / 40 + 3, ca * 6, sa * 6)) * 0.65);
  // two hairline splits running down from the head, thinning to nothing
  for (const [deg, x0] of [[72, 112], [28, 168]]) {
    if (x < x0) continue;
    const t = (x - x0) / (347 - x0);
    let da = ang - rad(deg) - (noise(x / 38, deg, 0) - 0.5) * 0.3;
    const dist = Math.abs(Math.atan2(Math.sin(da), Math.cos(da))) * 16;
    c = mix(c, DIM, smooth(0.6 + t * 1.9, t * 1.0, dist) * smooth(0, 0.25, t));
  }
  // grime at the mouth of the eye
  return mix(c, [84, 62, 46], smooth(322, 347, x + jag * 0.1) * 0.55);
}

function makeTexture(tris) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const g = canvas.getContext("2d");

  // the stamp, on the top flat of the head's front end
  const stamp = document.createElement("canvas");
  stamp.width = stamp.height = S;
  const sg = stamp.getContext("2d", { willReadFrequently: true });
  sg.translate((48 + 80) * SIDE, 25 + 50 * 2);
  sg.rotate(Math.PI);
  sg.font = "bold 18px Arial, Helvetica, sans-serif";
  sg.textAlign = "center"; sg.textBaseline = "middle";
  sg.fillStyle = "#fff";
  if ("letterSpacing" in sg) sg.letterSpacing = "1px";
  sg.fillText("4.5 KG", 0, 0);
  const mask = sg.getImageData(0, 0, S, S).data;
  const ink = (x, y) => (x >= 0 && y >= 0 && x < S && y < S) ? mask[(y * S + x) * 4 + 3] / 255 : 0;

  const img = g.createImageData(S, S), done = new Uint8Array(S * S);
  const shade = (t, w0, w1, w2, px, py) => {
    const q = [0, 1, 2].map(j => t.q[0][j] * w0 + t.q[1][j] * w1 + t.q[2][j] * w2);
    const steel = t.part === "body" || t.part === "face";
    let c = steel ? steelColour(t.part, q) : woodColour(t.part, q);
    // fine grain, two texels or so across
    const gr = (noise(px / 1.6, py / 1.6, 0.5) - 0.5) * 0.11 + (hash(px, py, 3) - 0.5) * 0.045;
    c = mul(c, 1 + gr);
    if (t.part === "body") {
      const a = ink(px, py), lit = Math.max(0, ink(px, py + 1) - a);
      c = mul(c, 1 - a * 0.46 + lit * 0.34);
    }
    const o = (py * S + px) * 4;
    img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
  };
  // paint every texel from where it sits on the model, so seams match
  for (const pad of [0, 6]) {
    for (const t of tris) {
      const [[ax, ay], [bx, by], [cx, cy]] = t.uv;
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(area) < 1e-4) continue;
      const eps = [Math.hypot(cx - bx, cy - by), Math.hypot(ax - cx, ay - cy), Math.hypot(bx - ax, by - ay)].map(l => pad * l / Math.abs(area) + 1e-6);
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - pad)), x1 = Math.min(S - 1, Math.ceil(Math.max(ax, bx, cx) + pad));
      const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - pad)), y1 = Math.min(S - 1, Math.ceil(Math.max(ay, by, cy) + pad));
      for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
        if (done[py * S + px]) continue;
        const x = px + 0.5, y = py + 0.5;
        const w0 = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / area;
        const w1 = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < -eps[0] || w1 < -eps[1] || w2 < -eps[2]) continue;
        shade(t, w0, w1, w2, px, py);
        done[py * S + px] = 1;
      }
    }
  }
  g.fillStyle = "rgb(90,84,74)"; g.fillRect(0, 0, S, S);
  const tmp = document.createElement("canvas");
  tmp.width = tmp.height = S;
  tmp.getContext("2d").putImageData(img, 0, 0);
  g.drawImage(tmp, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------- assembly ---------- */
function geometryFrom(tris) {
  const v = p => new THREE.Vector3(...p);
  const key = (p, group) => group + "|" + p.map(n => Math.round(n * 100)).join(",");
  const sums = new Map();
  const faceN = tris.map(t => v(t.p[1]).sub(v(t.p[0])).cross(v(t.p[2]).sub(v(t.p[0]))).normalize());
  tris.forEach((t, i) => t.p.forEach((p, j) => {
    // weight each face by the angle it makes at this corner
    const a = v(t.p[(j + 1) % 3]).sub(v(p)), b = v(t.p[(j + 2) % 3]).sub(v(p));
    const k = key(p, t.group);
    if (!sums.has(k)) sums.set(k, new THREE.Vector3());
    sums.get(k).addScaledVector(faceN[i], a.angleTo(b));
  }));
  const pos = [], nor = [], uv = [];
  tris.forEach((t, i) => t.p.forEach((p, j) => {
    pos.push(...p);
    let n = sums.get(key(p, t.group)).clone().normalize();
    if (n.dot(faceN[i]) < 0.35) n = faceN[i]; // the broken lip folds too sharply to smooth
    nor.push(n.x, n.y, n.z);
    uv.push(t.uv[j][0] / S, 1 - t.uv[j][1] / S);
  }));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

export default function make() {
  const head = [], handle = [];
  buildHead(head);
  buildHandle(handle);
  const map = makeTexture([...head, ...handle]);

  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.35 });
  const wood = new THREE.MeshStandardMaterial({ map, roughness: 0.84, metalness: 0 });

  const geos = [geometryFrom(head), geometryFrom(handle)];
  const box = new THREE.Box3();
  for (const geo of geos) {
    geo.rotateY(TURN);
    geo.computeBoundingBox();
    box.union(geo.boundingBox);
  }
  const mid = box.getCenter(new THREE.Vector3());
  const group = new THREE.Group();
  group.name = "sledgehammer";
  geos.forEach((geo, i) => {
    geo.translate(-mid.x, -box.min.y, -mid.z);
    geo.scale(0.001, 0.001, 0.001);
    const mesh = new THREE.Mesh(geo, i === 0 ? steel : wood);
    mesh.name = i === 0 ? "head" : "handle";
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  });
  return group;
}
