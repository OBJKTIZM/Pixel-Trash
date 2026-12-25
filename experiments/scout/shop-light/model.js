import * as THREE from "three";

// Twin work light on an H foot. Metres, Y up, front +Z.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const S = 512;

/* ---------- texture atlas (pixels, top-left origin) ---------- */
const R = {
  bezel: [6, 6, 228, 168],
  paint: [246, 6, 228, 196],
  back: [6, 186, 180, 114],
  refl: [198, 214, 185, 125],
  glass: [396, 214, 104, 72],
  shard: [396, 300, 104, 40],
  dark: [6, 352, 200, 64],
  knob: [218, 352, 64, 64],
  wireV: [6, 432, 372, 22],
  wireH: [6, 468, 372, 22],
  bulb: [396, 354, 104, 24],
  cut: [396, 392, 40, 40],
  tube: [294, 352, 88, 64],
  reflB: [398, 442, 104, 66], // the open head's reflector: dimmer, dustier
};

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const lattice = Array.from({ length: 4096 }, () => rnd());
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const g = (a, b) => lattice[(((a * 73) ^ (b * 179)) >>> 0) % 4096];
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const top = g(xi, yi) + (g(xi + 1, yi) - g(xi, yi)) * sx;
  const bot = g(xi, yi + 1) + (g(xi + 1, yi + 1) - g(xi, yi + 1)) * sx;
  return top + (bot - top) * sy;
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// fill a region (with a 4 px bleed): base colour, fine grain, slow unevenness, then extra(s,t,rgb)
function fill(ctx, rect, base, extra, alpha = 1) {
  const [x, y, w, h] = rect, P = 4;
  const img = ctx.createImageData(w + 2 * P, h + 2 * P);
  for (let j = 0; j < h + 2 * P; j++) for (let i = 0; i < w + 2 * P; i++) {
    const px = x - P + i, py = y - P + j;
    const grain = (noise(px / 1.7, py / 1.7) - 0.5) * 0.11;
    const slow = (noise(px / 34 + 9, py / 34) - 0.5) * 0.13 + (noise(px / 13, py / 13 + 5) - 0.5) * 0.05;
    let c = base.map((v) => v * (1 + grain + slow)), a = alpha;
    if (extra) {
      const r = extra(clamp((i - P) / w), clamp((j - P) / h), c, px, py);
      if (r) { c = r.slice(0, 3); if (r.length > 3) a = r[3]; }
    }
    const k = (j * (w + 2 * P) + i) * 4;
    img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = a * 255;
  }
  ctx.putImageData(img, x - P, y - P);
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const ctx = cv.getContext("2d");
  const ochre = [117, 102, 74], dark = [55, 53, 49], alu = [112, 110, 104], dust = [142, 135, 118];
  const brown = [94, 70, 54];

  const film = (s, t, c, px, py) => mix(c, [136, 131, 119], 0.08 + 0.1 * noise(px / 47 + 3, py / 47 + 11));
  for (const r of [R.paint, R.bezel, R.back, R.tube]) fill(ctx, r, ochre, film);

  // small painted screw with a soft light and dark edge
  const screw = (x, y, r) => {
    let g = ctx.createRadialGradient(x + 1, y + 1.5, r * 0.6, x + 1, y + 1.5, r * 1.7);
    g.addColorStop(0, "rgba(35,28,16,0.55)"); g.addColorStop(1, "rgba(35,28,16,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + 1, y + 1.5, r * 1.7, 0, 7); ctx.fill();
    g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, "#9a978d"); g.addColorStop(1, "#55534d");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(40,36,30,0.75)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x - r * 0.65, y + r * 0.3); ctx.lineTo(x + r * 0.65, y - r * 0.3); ctx.stroke();
  };

  { // bezel: gasket shadow round the opening, lit outer bevel, screws, small label
    const [x, y, w, h] = R.bezel, iw = 154 * 1.2, ih = 104 * 1.2;
    const ix = x + (w - iw) / 2, iy = y + (h - ih) / 2;
    ctx.strokeStyle = "rgba(45,38,24,0.55)"; ctx.lineWidth = 6;
    ctx.strokeRect(ix - 2, iy - 2, iw + 4, ih + 4);
    ctx.strokeStyle = "rgba(200,190,164,0.22)"; ctx.lineWidth = 2;
    ctx.strokeRect(ix - 7, iy - 7, iw + 14, ih + 14);
    ctx.fillStyle = "rgba(202,192,166,0.18)"; ctx.fillRect(x, y, w, 3);
    ctx.fillStyle = "rgba(40,32,18,0.25)"; ctx.fillRect(x, y + h - 3, w, 3);
    for (const sx of [x + 17, x + w - 17]) for (const sy of [y + 11, y + h - 11]) screw(sx, sy, 4.6);
    ctx.fillStyle = "#a59e88"; ctx.fillRect(x + w / 2 - 34, y + h - 16, 68, 14);
    ctx.fillStyle = "#33302a"; ctx.font = "bold 11px Arial, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("500 W MAX", x + w / 2, y + h - 8.5);
  }
  { // back plate: rating plate and screws
    const [x, y, w, h] = R.back;
    ctx.fillStyle = "rgba(45,36,20,0.5)"; ctx.fillRect(x + 36, y + 30, 112, 58);
    ctx.fillStyle = "#99958a"; ctx.fillRect(x + 34, y + 28, 112, 58);
    ctx.fillStyle = "#34322d"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = "bold 14px Arial, sans-serif"; ctx.fillText("WORK LIGHT", x + 90, y + 40);
    ctx.font = "12px Arial, sans-serif"; ctx.fillText("230 V   2 x 500 W", x + 90, y + 57);
    ctx.font = "bold 12px Arial, sans-serif"; ctx.fillText("CAUTION HOT", x + 90, y + 74);
    for (const sx of [x + 24, x + w - 24]) for (const sy of [y + 22, y + h - 22]) screw(sx, sy, 4);
  }
  // reflector (front projection of the opening): creased slopes and a pale dust haze
  const reflector = (rect, dim) => fill(ctx, rect, alu, (s, t, c) => {
    const X = (s - 0.5) * 154, Y = (0.5 - t) * 104; // mm
    const ex = smooth(52, 74, Math.abs(X)), ey = smooth(27, 50, Math.abs(Y));
    const side = (Math.abs(X) - 55) / 22 - Math.abs(Y) / 52; // > 0 on the end walls
    let col = c.map((v) => v * (side > 0 ? 0.9 : Y > 0 ? 0.8 + 0.12 * smooth(30, 0, Y) : 1.1 + 0.1 * smooth(-30, 0, Y)));
    col = col.map((v) => v * (1 + 0.22 * Math.exp(-(Y * Y) / 14) * (side > 0 ? 0 : 1)));
    if (Math.abs(side) < 0.07) col = col.map((v) => v * 0.82);
    const cloud = noise(s * 7 + 3, t * 6) * 0.7 + noise(s * 19, t * 17) * 0.3;
    const haze = clamp(0.1 + 0.55 * smooth(5, -48, Y) * (0.5 + cloud) + 0.3 * ex * ey + 0.2 * (cloud - 0.4));
    return mix(col, dust, haze * 0.8).map((v) => v * dim);
  });
  reflector(R.refl, 1);
  reflector(R.reflB, 0.7);
  // clear glass: barely there, a soft sheen
  fill(ctx, R.glass, [112, 130, 124], (s, t, c) => {
    const sheen = Math.exp(-(((s + t * 0.6) - 0.45) ** 2) / 0.008) * 0.2;
    const edge = smooth(0.38, 0.5, Math.max(Math.abs(s - 0.5), Math.abs(t - 0.5)));
    return [...c.map((v) => v * (1 + sheen * 2.2)), 0.2 + sheen + 0.16 * edge];
  });
  fill(ctx, R.shard, [104, 124, 118], (s, t, c) => {
    const d = Math.abs(Math.abs(s - 0.5) - 0.4 * (1 - clamp((t - 0.1) / 0.9))) * 104; // px from a broken side
    const e = 1 - smooth(1, 3.5, d);
    return [...mix(c, [190, 205, 198], e * 0.75), 0.56 + 0.34 * e];
  });
  fill(ctx, R.dark, dark);
  fill(ctx, R.knob, dark, (s, t, c) => {
    const x = s - 0.5, y = t - 0.5, r = Math.hypot(x, y), a = Math.atan2(y, x);
    let k = 1;
    if (r > 0.3) k = 1 + 0.28 * Math.sin(a * 10) * smooth(0.3, 0.36, r);
    k += 0.3 * Math.exp(-((r - 0.27) ** 2) / 0.0008) * (y < 0 ? 1 : -0.5);
    if (r < 0.13) return Math.abs(x + y * 0.3) < 0.025 ? [50, 47, 42] : mix(c, [120, 116, 106], 0.8);
    return c.map((v) => v * k);
  });
  // cage wire: dull dark steel, a soft brown film round each weld
  const wire = (rect, welds, lenmm) => fill(ctx, rect, [80, 77, 71], (s, t, c, px, py) => {
    let f = 0;
    for (const w of welds) {
      const d = Math.abs(s - w) * lenmm + (noise(px / 5, py / 4) - 0.5) * 9;
      f = Math.max(f, 1 - smooth(10, 28, d));
    }
    const m = noise(px / 2.5 + 40, py / 2.5);
    return mix(c.map((v) => v * (1.08 - 0.16 * t)), brown.map((v) => v * (0.88 + 0.22 * m)), f * 0.95);
  });
  wire(R.wireV, [0, 0.5, 1], 150);
  wire(R.wireH, [0, 0.33, 0.67, 1], 200);
  fill(ctx, R.bulb, [170, 166, 150], (s, t, c) => (s < 0.1 || s > 0.9 ? [118, 115, 106] : c));
  fill(ctx, R.cut, [42, 40, 37], (s, t, c) => {
    for (const [a, b] of [[0.38, 0.6], [0.62, 0.6], [0.5, 0.36]])
      if (Math.hypot(s - a, t - b) < 0.11) return [128, 92, 66];
    return c;
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------- geometry helpers ---------- */
const uvr = (r, s, t) => [(r[0] + clamp(s) * r[2]) / S, 1 - (r[1] + clamp(t) * r[3]) / S];
const buf = () => ({ p: [], n: [], u: [] });

// one triangle, wound so that it faces `out`; normals optional (flat if not given)
function tri(B, p, uv, out, nn) {
  const fn = V(0, 0, 0).subVectors(p[1], p[0]).cross(V(0, 0, 0).subVectors(p[2], p[0])).normalize();
  let order = [0, 1, 2];
  if (fn.dot(out) < 0) { order = [0, 2, 1]; fn.negate(); }
  for (const i of order) {
    const n = nn ? nn[i] : fn;
    B.p.push(p[i].x, p[i].y, p[i].z); B.n.push(n.x, n.y, n.z); B.u.push(...uv[i]);
  }
}
function quad(B, p, uv, out, nn) {
  for (const k of [[0, 1, 2], [0, 2, 3]])
    tri(B, k.map((i) => p[i]), k.map((i) => uv[i]), out, nn && k.map((i) => nn[i]));
}
// planar uv by dominant axis, at `ppm` pixels per metre, centred on `c`
function planar(rect, c, out, ppm = 1000) {
  const ax = Math.abs(out.x), ay = Math.abs(out.y), az = Math.abs(out.z);
  return (p) => {
    const d = V(0, 0, 0).subVectors(p, c);
    let a, b;
    if (ax >= ay && ax >= az) { a = d.z; b = d.y; }
    else if (ay >= az) { a = d.x; b = d.z; }
    else { a = out.z < 0 ? -d.x : d.x; b = d.y; }
    return uvr(rect, 0.5 + (a * ppm) / rect[2], 0.5 - (b * ppm) / rect[3]);
  };
}
function face(B, pts, rect, out, c, nn, ppm) {
  const f = planar(rect, c, out, ppm);
  if (pts.length === 3) tri(B, pts, pts.map(f), out, nn);
  else quad(B, pts, pts.map(f), out, nn);
}

// mitred tube along a path
function tube(B, pts, r, sides, rect, { caps = [], capRect, t0 = 0, t1 = 1, segRect } = {}) {
  const dirs = pts.slice(1).map((p, i) => p.clone().sub(pts[i]).normalize());
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const up = Math.abs(dirs[0].y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0);
  let n = up.clone().addScaledVector(dirs[0], -up.dot(dirs[0])).normalize();
  const radial = [];
  dirs.forEach((d, i) => {
    if (i) n.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(dirs[i - 1], d));
    const b = d.clone().cross(n);
    radial.push(Array.from({ length: sides }, (_, k) => {
      const a = (k / sides) * Math.PI * 2;
      return n.clone().multiplyScalar(Math.cos(a)).addScaledVector(b, Math.sin(a));
    }));
  });
  const rings = pts.map((p, i) => {
    const s = Math.min(i, dirs.length - 1), pr = Math.max(i - 1, 0);
    const t = dirs[pr].clone().add(dirs[s]).normalize(), d = dirs[pr];
    return radial[pr].map((o) => {
      const off = o.clone().multiplyScalar(r);
      off.addScaledVector(d, -off.dot(t) / d.dot(t));
      return p.clone().add(off);
    });
  });
  const normals = pts.map((_, i) => radial[Math.max(i - 1, 0)].map((o, k) =>
    o.clone().add(radial[Math.min(i, dirs.length - 1)][k]).normalize()));
  const total = len[len.length - 1];
  for (let i = 0; i < dirs.length; i++) for (let k = 0; k < sides; k++) {
    const j = (k + 1) % sides, rc = segRect ? segRect(i) : rect;
    const s0 = segRect ? 0.1 : len[i] / total, s1 = segRect ? 0.9 : len[i + 1] / total;
    const v0 = t0 + (t1 - t0) * (k / sides), v1 = t0 + (t1 - t0) * ((k + 1) / sides);
    const out = radial[i][k].clone().add(radial[i][j]);
    const hard = (a, q) => (Math.abs(dirs[i].dot(normals[a][q])) > 0.5 ? radial[i][q] : normals[a][q]);
    quad(B, [rings[i][k], rings[i + 1][k], rings[i + 1][j], rings[i][j]],
      [uvr(rc, s0, v0), uvr(rc, s1, v0), uvr(rc, s1, v1), uvr(rc, s0, v1)], out,
      [hard(i, k), hard(i + 1, k), hard(i + 1, j), hard(i, j)]);
  }
  for (const end of caps) {
    const i = end ? pts.length - 1 : 0, out = end ? dirs[dirs.length - 1] : dirs[0].clone().negate();
    const cr = capRect || rect;
    for (let k = 1; k < sides - 1; k++) {
      const ids = [0, k, k + 1];
      tri(B, ids.map((q) => rings[i][q]), ids.map((q) => {
        const a = (q / sides) * Math.PI * 2;
        return uvr(cr, 0.5 + 0.48 * Math.cos(a), 0.5 - 0.48 * Math.sin(a));
      }), out);
    }
  }
}

function mesh(B, mat, name) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(B.p, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(B.n, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(B.u, 2));
  const m = new THREE.Mesh(g, mat);
  m.name = name;
  m.castShadow = m.receiveShadow = true;
  return m;
}

/* ---------- lamp head ---------- */
const W = 0.19, H = 0.14, IW = 0.154, IH = 0.104;
const C = V(0, 0.095, 0.028);                 // head centre, from the pivot
const FZ = C.z + 0.04, SZ = FZ - 0.024, BZ = FZ - 0.084, CZ = FZ + 0.023;
const at = (x, y, z) => V(x, C.y + y, z);
const ring = (w, h, c, z) => [
  [w / 2 - c, h / 2], [-w / 2 + c, h / 2], [-w / 2, h / 2 - c], [-w / 2, -h / 2 + c],
  [-w / 2 + c, -h / 2], [w / 2 - c, -h / 2], [w / 2, -h / 2 + c], [w / 2, h / 2 - c],
].map(([x, y]) => at(x, y, z));

// band between two octagon rings; the flats stay flat, the corner faces shade round
function band(B, A, Bk) {
  const mid = at(0, 0, 0);
  const flat = [0, 2, 4, 6].map((i) => {
    const n = A[i + 1].clone().sub(A[i]).cross(Bk[i].clone().sub(A[i])).normalize();
    const out = A[i].clone().add(A[i + 1]).multiplyScalar(0.5).sub(mid);
    out.z = 0;
    return n.dot(out) < 0 ? n.negate() : n;
  });
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const ni = i % 2 ? flat[(i - 1) / 2] : flat[i / 2];
    const nj = i % 2 ? flat[((i + 1) / 2) % 4] : flat[i / 2];
    const out = ni.clone().add(nj);
    face(B, [A[i], Bk[i], Bk[j], A[j]], R.paint, out, at(0, 0, (FZ + BZ) / 2), [ni, ni, nj, nj]);
  }
}

function lampHead(mat, glassMat, broken, side) {
  const g = new THREE.Group();
  g.name = side < 0 ? "lamp head left" : "lamp head right";
  const B = buf(), fwd = V(0, 0, 1);
  const front = ring(W, H, 0.014, FZ), shoulder = ring(W, H, 0.014, SZ), back = ring(0.156, 0.098, 0.018, BZ);
  band(B, front, shoulder);
  band(B, shoulder, back);
  for (let k = 1; k < 7; k++) face(B, [back[0], back[k], back[k + 1]], R.back, V(0, 0, -1), at(0, 0, BZ), null, 1200);

  // bezel and reflector
  const rect = (w, h, z) => [at(w / 2, h / 2, z), at(-w / 2, h / 2, z), at(-w / 2, -h / 2, z), at(w / 2, -h / 2, z)];
  const I = rect(IW, IH, FZ);
  const D = [at(0.055, 0, FZ - 0.05), at(-0.055, 0, FZ - 0.05)]; // the trough's back line
  const c0 = at(0, 0, FZ);
  for (let q = 0; q < 4; q++) {
    const a = q * 2, b = a + 1, n = (q + 1) % 4;
    face(B, [front[a], front[b], I[n], I[q]], R.bezel, fwd, c0, null, 1200);
    face(B, [front[b], front[(b + 1) % 8], I[n]], R.bezel, fwd, c0, null, 1200);
    const mid = I[q].clone().add(I[n]).multiplyScalar(0.5).sub(c0);
    const out = V(-mid.x * 8, -mid.y * 8, 0.6).normalize();
    const deep = [[D[0], D[1]], [D[1]], [D[1], D[0]], [D[0]]][q];
    face(B, [I[q], I[n], ...[...deep].reverse()].slice(0, 2 + deep.length), broken ? R.reflB : R.refl, out, c0, null, broken ? 660 : 1200);
  }

  // cooling fins: thin wedges on the sloping back
  for (const x of [-0.044, 0, 0.044]) {
    const t = 0.0035;
    const A = (s) => at(x + s * t, H / 2, SZ), Bb = (s) => at(x + s * t, 0.049, BZ), T = (s) => at(x + s * t, H / 2 - 0.003, BZ - 0.004);
    const c = at(x, 0.06, BZ);
    for (const s of [-1, 1]) face(B, [A(s), Bb(s), T(s)], R.paint, V(s, 0, 0), c);
    face(B, [A(-1), A(1), T(1), T(-1)], R.paint, V(0, 1, 0), c);
    face(B, [Bb(-1), Bb(1), T(1), T(-1)], R.paint, V(0, 0, -1), c);
  }

  // tongue down to the pivot
  {
    const x = 0.0065, z = 0.017, y0 = -0.014, y1 = C.y - H / 2 + 0.003;
    const P = (sx, y, sz) => V(sx * x, y, sz * z), c = V(0, 0.01, 0);
    for (const s of [-1, 1]) {
      face(B, [P(s, y0, -1), P(s, y0, 1), P(s, y1, 1), P(s, y1, -1)], R.dark, V(s, 0, 0), c);
      face(B, [P(-1, y0, s), P(1, y0, s), P(1, y1, s), P(-1, y1, s)], R.dark, V(0, 0, s), c);
    }
    face(B, [P(-1, y0, -1), P(1, y0, -1), P(1, y0, 1), P(-1, y0, 1)], R.dark, V(0, -1, 0), c);
  }

  // wire cage
  const wr = 0.0033, r0 = IH / 2 + 0.008, r1 = IH / 2 - 0.006;
  for (const x of [-0.034, 0.034])
    tube(B, [at(x, r0, FZ - 0.001), at(x, r1, CZ), at(x, -r1, CZ), at(x, -r0, FZ - 0.001)], wr, 3, R.wireV);
  const h0 = IW / 2 + 0.008, h1 = IW / 2 - 0.006;
  tube(B, [at(-h0, 0, FZ - 0.001), at(-h1, 0, CZ), at(h1, 0, CZ), at(h0, 0, FZ - 0.001)], wr, 3, R.wireH);

  // lamp holders, and the tube if it is still there
  const bz = FZ - 0.03, half = 0.064;
  if (!broken) tube(B, [at(-half, 0.004, bz), at(half, 0.004, bz)], 0.0062, 3, R.bulb);
  else for (const s of [-1, 1])
    tube(B, [at(s * (half + 0.003), 0.004, bz), at(s * (half - 0.015), 0.004, bz)], 0.0085, 3, R.dark, { caps: [1], capRect: R.cut });
  g.add(mesh(B, mat, "housing"));

  // glass
  const G = buf(), gz = FZ - 0.004, gw = IW - 0.0035, gh = IH - 0.0035;
  const gp = (s, t) => at((s - 0.5) * gw, (0.5 - t) * gh, gz);
  if (!broken) {
    const c = [[0, 0], [1, 0], [1, 1], [0, 1]];
    quad(G, c.map(([s, t]) => gp(s, t)), c.map(([s, t]) => uvr(R.glass, s, t)), fwd);
    g.add(mesh(G, glassMat, "glass"));
  } else {
    // jagged pieces still held in the gasket
    const shard = (a, b, tip) => tri(G, [gp(...a), gp(...b), gp(...tip)],
      [uvr(R.shard, 0.1, 0.1), uvr(R.shard, 0.9, 0.1), uvr(R.shard, 0.5, 1)], fwd);
    shard([0, 1], [0.34, 1], [0.08, 0.46]);
    shard([0.34, 1], [0.68, 1], [0.42, 0.7]);
    shard([0.68, 1], [1, 1], [0.84, 0.56]);
    shard([1, 1], [1, 0.22], [0.84, 0.56]);
    shard([0, 1], [0, 0.32], [0.08, 0.46]);
    shard([0, 0], [0.4, 0], [0.07, 0.4]);
    shard([1, 0], [0.74, 0], [0.96, 0.24]);
    g.add(mesh(G, glassMat, "broken glass"));
  }

  // knob on the outer side of the pivot
  const K = buf();
  tube(K, [V(side * 0.0065, 0, 0), V(side * 0.024, 0, 0)], 0.0185, 10, R.dark, { caps: [1], capRect: R.knob });
  g.add(mesh(K, mat, "knob"));
  return g;
}

export default function make() {
  const map = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.66, metalness: 0.22 });
  const glassMat = new THREE.MeshStandardMaterial({
    map, roughness: 0.25, metalness: 0.1, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const root = new THREE.Group();
  root.name = "shop light";
  const body = new THREE.Group();
  root.add(body);

  // H-shaped foot
  {
    const B = buf();
    const box = (x0, x1, y0, y1, z0, z1, endsX = true) => {
      const P = (i, j, k) => V(i ? x1 : x0, j ? y1 : y0, k ? z1 : z0);
      const c = V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      const f = (pts, out) => face(B, pts, R.dark, out, c, null, 700);
      f([P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1)], V(0, 1, 0));
      f([P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1)], V(0, -1, 0));
      f([P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)], V(0, 0, 1));
      f([P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0)], V(0, 0, -1));
      if (endsX) {
        f([P(0, 0, 0), P(0, 0, 1), P(0, 1, 1), P(0, 1, 0)], V(-1, 0, 0));
        f([P(1, 0, 0), P(1, 0, 1), P(1, 1, 1), P(1, 1, 0)], V(1, 0, 0));
      }
    };
    box(-0.171, -0.141, 0, 0.026, -0.125, 0.125);
    box(0.141, 0.171, 0, 0.026, -0.125, 0.125);
    box(-0.141, 0.141, 0.001, 0.025, -0.015, 0.015, false);
    body.add(mesh(B, mat, "foot"));
  }

  // post and crossbar
  const PY = 0.272;
  {
    const B = buf();
    tube(B, [V(0, 0.022, 0), V(0, PY, 0)], 0.0135, 5, R.tube);
    tube(B, [V(-0.112, PY, 0), V(0.112, PY, 0)], 0.0115, 5, R.tube);
    body.add(mesh(B, mat, "stand"));
  }
  // U-shaped carrying handle behind the heads, with a rubber grip across the top
  {
    const B = buf(), x = 0.05, z = -0.056;
    const rad = 0.03, top = 0.472;
    const bend = (s) => [0, 1, 2, 3].map((i) => {
      const a = (i / 3) * Math.PI / 2;
      return V(s * (x - rad + rad * Math.cos(a)), top - rad + rad * Math.sin(a), z - 0.002);
    });
    tube(B, [V(-x, PY, -0.009), ...bend(-1), ...bend(1).reverse(), V(x, PY, -0.009)],
      0.0092, 4, R.tube, { segRect: (i) => (i === 4 ? R.dark : R.tube) });
    body.add(mesh(B, mat, "handle"));
  }
  // cord, cut to a stub
  {
    const B = buf();
    const curve = new THREE.CubicBezierCurve3(
      V(0, 0.082, -0.008), V(-0.004, -0.008, -0.052), V(0.03, 0.0055, -0.11), V(0.108, 0.0055, -0.102));
    const path = curve.getSpacedPoints(11).map((p) => p.setY(Math.max(p.y, 0.0055)));
    tube(B, path, 0.0062, 3, R.dark, { caps: [1], capRect: R.cut });
    // settle the lowest corner on the ground
    let low = 1;
    for (let i = 1; i < B.p.length; i += 3) low = Math.min(low, B.p[i]);
    for (let i = 1; i < B.p.length; i += 3) if (B.p[i] < 0.012) B.p[i] -= low;
    body.add(mesh(B, mat, "cord"));
  }

  for (const side of [-1, 1]) {
    const head = lampHead(mat, glassMat, side > 0, side);
    head.position.set(side * 0.112, PY, 0);
    head.rotation.x = side > 0 ? THREE.MathUtils.degToRad(27) : THREE.MathUtils.degToRad(-3);
    body.add(head);
  }

  body.rotation.y = THREE.MathUtils.degToRad(13);
  root.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(root, true);
  body.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  return root;
}
