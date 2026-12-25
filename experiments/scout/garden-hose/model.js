import * as THREE from "three";

// A coiled garden hose, left out in the yard: one continuous hose, a brass screw
// coupling on the trailing end, the other end cut. Metres, Y up, front +Z.
export default function make() {
  const R = 0.012;                      // hose radius
  const D = Math.PI / 180;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const UP = V(0, 1, 0);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  // ---- the path ------------------------------------------------------------
  // Four loops, each a true circle, drifting a little from one to the next.
  const LOOPS = [ // [radius, cx, cz]
    [0.240, -0.018, -0.004], [0.220, 0.036, -0.026], [0.248, -0.016, 0.012], [0.224, -0.012, 0.022],
  ];
  const T0 = 62;                        // degrees where the coil starts
  function loopAt(u) {                  // u = turns from the start
    const x = clamp(u - 0.5, 0, LOOPS.length - 1);
    const i = Math.min(LOOPS.length - 2, Math.floor(x)), t = smooth(0, 1, x - i);
    return LOOPS[i].map((v, k) => mix(v, LOOPS[i + 1][k], t));
  }
  const coil = (deg) => {
    const [r, cx, cz] = loopAt((deg - T0) / 360);
    return V(cx + r * Math.cos(deg * D), R, cz + r * Math.sin(deg * D));
  };

  const pts = [];                       // { p, flat, wide, tag, deg }
  const add = (p, o = {}) => pts.push({ p, flat: 1, wide: 1, deg: null, ...o });

  // the trailing end, from the coupling back to the coil
  const p0 = coil(T0);
  const back = V(Math.sin(T0 * D), 0, -Math.cos(T0 * D));
  const end = V(0.438, R, 0.232), endDir = V(0.91, 0, 0.415).normalize();
  const bez = new THREE.CubicBezierCurve3(end, end.clone().addScaledVector(endDir, -0.14), p0.clone().addScaledVector(back, 0.14), p0);
  for (let i = 0; i < 6; i++) add(bez.getPointAt(i / 6), { tag: "tail" });

  // the loops, 24 pieces round
  const TOP = T0 + 360 * 3 - 45;        // where the last, uppermost loop begins
  const split = T0 + 360 * 3 + 12;      // front of the top loop
  const kink = T0 + 360 * 3 + 118;      // left side of the top loop
  const degs = [];
  for (let d = T0; d <= TOP; d += 15) degs.push(d);
  degs.push(TOP + 15, TOP + 30, split - 15, split - 7.5, split, split + 7.5, split + 15, split + 31, split + 46, split + 61,
    split + 76, split + 91, kink - 7, kink, kink + 7, kink + 21, kink + 36, kink + 51, kink + 68);
  for (const d of degs) {
    const p = coil(d);
    let flat = 1, wide = 1;
    if (d > TOP) {                      // this loop bellies out sideways to its kink
      const t = clamp(1 - Math.abs(d - kink) / (d < kink ? 80 : 68));
      const [, cx, cz] = loopAt((d - T0) / 360);
      const out = V(p.x - cx, 0, p.z - cz).normalize();
      p.addScaledVector(out, 0.17 * Math.pow(t, 1.7));
    }
    const dk = Math.abs(d - kink);
    if (dk < 1) { flat = 0.26; wide = 1.9; } else if (dk < 8) { flat = 0.68; wide = 1.35; }
    add(p, { flat, wide, deg: d, quad: d > TOP, tag: d < T0 + 360 ? "low" : "coil" });
  }

  // ---- let every piece sag onto what lies under it ---------------------------
  // Each ring settles on the hose already laid there (soft edged, so no sharp
  // humps), else on the ground; then the climbs and drops are eased.
  const N = pts.length;
  const along = [0];
  for (let i = 1; i < N; i++) along.push(along[i - 1] + pts[i].p.distanceTo(pts[i - 1].p));
  for (let i = 1; i < N; i++) {
    const p = pts[i].p;
    for (let j = 0; j < i - 1; j++) for (let k = 0; k <= 8; k++) {
      const a = pts[j].p, b = pts[j + 1].p, f = k / 8;
      if (along[i] - mix(along[j], along[j + 1], f) < 0.3) continue;
      const d = Math.hypot(mix(a.x, b.x, f) - p.x, mix(a.z, b.z, f) - p.z);
      if (d < 2.6 * R) p.y = Math.max(p.y, mix(a.y, b.y, f) + 2.05 * R * smooth(2.7 * R, 1.25 * R, d));
    }
  }
  const laid = pts.map((q) => q.p.y);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) pts[i].p.y = Math.max(pts[i].p.y, laid[j] - 0.2 * Math.abs(along[i] - along[j]));
  for (let k = 0; k < 2; k++) {
    const y = pts.map((q) => q.p.y);
    for (let i = 1; i < N - 1; i++) pts[i].p.y = (y[i - 1] + 2 * y[i] + y[i + 1]) / 4;
  }
  const ik = pts.findIndex((q) => q.deg === kink);
  // the coupling is fatter than the hose, so the end rides a little higher
  pts[0].p.y = 0.020; pts[1].p.y = Math.max(pts[1].p.y, 0.0135);
  pts[0].wide = 0.75; pts[0].flat = 0.85;

  // frames
  let s = 0;
  pts.forEach((q, i) => {
    const t = pts[Math.min(N - 1, i + 1)].p.clone().sub(pts[Math.max(0, i - 1)].p).normalize();
    q.t = t;
    q.o = UP.clone().cross(t).normalize();   // away from the middle of the coil
    q.n = t.clone().cross(q.o).normalize();  // up
    // the split has rolled toward the outside, where it can be seen
    const roll = q.deg === null ? 0 : 42 * D * smooth(24, 9, Math.abs(q.deg - split));
    if (roll) { q.o.applyAxisAngle(t, roll * Math.sign(q.o.clone().applyAxisAngle(t, 0.1).y - q.o.y) * -1); q.n = t.clone().cross(q.o).normalize(); }
    if (i) s += q.p.distanceTo(pts[i - 1].p);
    q.s = s;
  });
  const LEN = s;

  // ---- texture atlas ---------------------------------------------------------
  const S = 512, ROWS = 10, RH = 40, ROWV = 32;
  const rowLen = (LEN / ROWS) * 1.07;
  const PXM = S / rowLen;
  // give each hose piece a place in a row, never straddling two
  const place = [];
  { let row = 0, x = 0;
    for (let i = 0; i < N - 1; i++) {
      const L = pts[i + 1].s - pts[i].s;
      if ((x + L) * PXM > S - 1) { row++; x = 0; }
      place.push({ row, x0: x * PXM, x1: (x + L) * PXM });
      x += L;
    }
  }

  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const img = g.createImageData(S, S);
  const hash = (x, y, z) => {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const noise = (x, y, z) => {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    const f = (t) => t * t * (3 - 2 * t), fx = f(x - ix), fy = f(y - iy), fz = f(z - iz);
    const c = (a, b, d) => hash(ix + a, iy + b, iz + d);
    return mix(mix(mix(c(0, 0, 0), c(1, 0, 0), fx), mix(c(0, 1, 0), c(1, 1, 0), fx), fy),
      mix(mix(c(0, 0, 1), c(1, 0, 1), fx), mix(c(0, 1, 1), c(1, 1, 1), fx), fy), fz);
  };
  const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
  const blend = (c, d, t) => c.map((v, i) => mix(v, d[i], clamp(t)));
  const put = (x, y, c, k = 1) => {
    if (x < 0 || y < 0 || x >= S || y >= S) return;
    const o = (y * S + x) * 4;
    img.data[o] = c[0] * k; img.data[o + 1] = c[1] * k; img.data[o + 2] = c[2] * k; img.data[o + 3] = 255;
  };
  const grain = (x, y) => 1 + (noise(x / 1.7, y / 1.7, 7) - 0.5) * 0.11 + (hash(x, y, 3) - 0.5) * 0.045;

  const GREEN = rgb(0x474e42), BLEACH = rgb(0x5c6253), STRIPE = rgb(0x7c8370);
  const SOIL = rgb(0x574a3d), SOILD = rgb(0x4b4035);
  const splitAt = pts.findIndex((q) => q.deg === split);
  const sSplit = pts[splitAt].s, sHalf = pts[splitAt + 2].s - sSplit;
  const sKink = pts[ik].s;
  const sLow = pts.filter((q) => q.tag !== "coil").at(-1).s;

  let seg = 0;
  const P = V(0, 0, 0), Nr = V(0, 0, 0);
  for (let row = 0; row < ROWS; row++) {
    const mine = place.map((p, i) => ({ ...p, i })).filter((p) => p.row === row);
    if (!mine.length) continue;
    for (let x = 0; x < S; x++) {
      const m = mine.find((p) => x + 0.5 < p.x1) || mine.at(-1);
      const f = clamp((x + 0.5 - m.x0) / (m.x1 - m.x0));
      const A = pts[m.i], B = pts[m.i + 1];
      const sm = mix(A.s, B.s, f);
      for (let y = 0; y < RH; y++) {
        // v runs upward in the atlas row
        let phi = ((RH - 4 - (y + 0.5)) / ROWV) * Math.PI * 2;
        phi = ((phi % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const cp = Math.cos(phi), sp = Math.sin(phi);
        P.copy(A.p).lerp(B.p, f).addScaledVector(A.o, cp * R).addScaledVector(A.n, sp * R);
        Nr.copy(A.o).multiplyScalar(cp).addScaledVector(A.n, sp);
        const py = y + row * RH;
        const slow = noise(P.x * 14, P.y * 14, P.z * 14) - 0.5;
        const slow2 = noise(P.x * 45 + 9, P.y * 45, P.z * 45) - 0.5;
        // sun has had the left and back of the coil
        const sun = smooth(0.14, -0.2, P.x + P.z * 0.45 + slow * 0.1) * smooth(-0.6, 0.6, Nr.y);
        let c = blend(GREEN, BLEACH, sun * 0.8);
        // one thin paler stripe, on the upper outer shoulder
        const ds = Math.abs(phi - 48 * D) / (Math.PI * 2) * ROWV;
        c = blend(c, blend(STRIPE, rgb(0x8f9482), sun), smooth(3.0, 1.6, ds));
        let k = grain(x, py) * (1 + slow * 0.12 + slow2 * 0.07);
        // dry soil on the lowest ring and the trailing end
        const lowRing = smooth(sLow + 0.12, sLow - 0.12, sm);
        if (lowRing > 0) {              // one even, soft film of dry soil
          const crumbs = noise(x / 1.6, py / 1.6, 11) - 0.5;
          const w = lowRing * (0.5 + 0.22 * smooth(0.04, 0.0, P.y));
          c = blend(c, blend(SOIL, SOILD, smooth(0.04, 0.0, P.y)), w);
          k *= 1 + crumbs * 0.1 * w;
        }
        // the crease of the kink
        const dk = Math.abs(sm - sKink);
        if (dk < 0.05) k *= 1 - 0.38 * smooth(0.016, 0.0, dk + Math.abs(slow2) * 0.006);
        // thin, barely paler lip round the split
        const dsplit = (sm - sSplit) / sHalf;
        if (Math.abs(dsplit) < 1.08) {
          const open = 0.8 * clamp(1 - Math.abs(dsplit) ** 1.6);   // as the mesh opens
          const edge = 90 * D, half = open * 90 * D;
          const off = Math.abs(Math.abs(phi - edge) - half) / (Math.PI * 2) * ROWV;
          c = blend(c, rgb(0x787e6b), smooth(2.2, 0.4, off) * 0.75);
        }
        put(x, py, c, k);
      }
    }
  }

  // bottom band: coupling (x 0..255), the inside of the split, the bore, the cut face
  const BY = ROWS * RH;                 // 400
  const BRASS = rgb(0x5c5140), TARN = rgb(0x3f382d), BRASSL = rgb(0x6f644e);
  // profile of the coupling: [along, radius]
  const PROF = [[0, 0.0135], [0.024, 0.0158], [0.024, 0.020], [0.050, 0.020], [0.050, 0.0138], [0.068, 0.0138]];
  const plen = [0];
  for (let i = 1; i < PROF.length; i++) plen.push(plen[i - 1] + Math.hypot(PROF[i][0] - PROF[i - 1][0], PROF[i][1] - PROF[i - 1][1]));
  const PT = plen.at(-1);
  const CH = 112;
  for (let y = 0; y < CH; y++) for (let x = 0; x < 256; x++) {
    const l = ((y + 0.5) / CH) * PT;
    const phi = -Math.PI / 2 + (x / 256) * Math.PI * 2;
    const seg = plen.findIndex((v, i) => l >= v && l < plen[i + 1]);
    const f = (l - plen[seg]) / (plen[seg + 1] - plen[seg]);
    const tn = noise(Math.cos(phi) * 3, Math.sin(phi) * 3, l * 90);
    let c = blend(BRASS, TARN, smooth(0.42, 0.8, tn) * 0.75);
    let k = grain(x, y + BY);
    if (seg === 0) {                    // crimped sleeve: two soft grooves
      for (const at of [0.38, 0.7]) {
        const d = (f - at) * 0.024 * 1000;
        if (Math.abs(d) < 1.6) { c = blend(c, d < 0 ? TARN : BRASSL, 1 - Math.abs(d) / 1.6); }
      }
    }
    if (seg === 2) {                    // grip flutes on the collar
      const w = Math.sin((x / 256) * Math.PI * 2 * 20);
      const inb = smooth(0.1, 0.22, f) * smooth(0.9, 0.78, f);
      c = blend(c, w > 0 ? BRASSL : TARN, Math.abs(w) * 0.6 * inb);
    }
    if (seg === 4) {                    // screw thread
      const w = Math.sin(f * Math.PI * 2 * 4 + phi);
      c = blend(c, w > 0 ? BRASSL : TARN, Math.abs(w) * 0.65);
    }
    if (seg === 1 || seg === 3) c = blend(c, TARN, 0.45);
    // worn-through edges of the collar catch the light
    if (seg === 2 && (f < 0.07 || f > 0.93)) c = blend(c, BRASSL, 0.6);
    const under = smooth(0.1, -0.8, Math.sin(phi) + (noise(x / 9, y / 9, 2) - 0.5) * 0.9);
    c = blend(c, SOIL, under * 0.25);
    put(x, BY + y, c, k);
  }
  for (let y = BY; y < S; y++) for (let x = 256; x < S; x++) {
    let c, k = grain(x, y);
    if (x < 384) {                      // inside of the split: dim, the braid just showing
      c = rgb(0x2b2e24);
      const w = Math.sin((x + y) * 0.55) * Math.sin((x - y) * 0.55);
      k *= 1 + w * 0.16 + (noise(x / 14, y / 14, 1) - 0.5) * 0.35;
    } else if (x < 448) {               // bore
      c = blend(rgb(0x3a3529), rgb(0x1d1b16), (y - BY) / CH);
    } else {                            // cut vinyl, a shade paler than the skin
      c = blend(rgb(0x636a57), SOIL, smooth(0.55, 0.8, noise(x / 8, y / 8, 5)) * 0.4);
    }
    put(x, y, c, k);
  }
  g.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  // ---- geometry ----------------------------------------------------------------
  const builder = () => {
    const pos = [], nor = [], uv = [];
    const vert = (v) => {
      pos.push(v.p.x, v.p.y, v.p.z);
      nor.push(v.n.x, v.n.y, v.n.z);
      uv.push(v.u / S, 1 - v.v / S);
    };
    const tri = (a, b, c) => { vert(a); vert(b); vert(c); };
    const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
    const flatTri = (a, b, c) => {
      const n = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)).normalize();
      tri({ ...a, n }, { ...b, n }, { ...c, n });
    };
    const done = () => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return geo;
    };
    return { tri, quad, flatTri, done };
  };

  const hose = builder();
  // a point on ring q at angle phi (0 outward, 90 up); the covered loops are three-sided
  const ringV = (q, phi, u, v, quad = q.quad) => {
    let cp = Math.cos(phi), sp = Math.sin(phi);
    if (!quad && sp < 0) { cp = Math.sign(cp); sp = -1; }
    return {
      p: q.p.clone().addScaledVector(q.o, cp * R * q.wide).addScaledVector(q.n, sp * R * q.flat),
      n: q.o.clone().multiplyScalar(cp / q.wide).addScaledVector(q.n, sp / q.flat).normalize(),
      u, v,
    };
  };
  const openAt = (i) => (i === splitAt ? 0.8 : Math.abs(i - splitAt) === 1 ? 0.8 * (1 - 0.5 ** 1.6) : 0);
  // lips of the split: part way from the top corner to each side corner, curled up a little
  const lip = (q, i, side, u, v) => {
    const f = openAt(i);
    const top = ringV(q, 90 * D, u, v), sd = ringV(q, side > 0 ? 0 : Math.PI, u, v);
    const p = top.p.clone().lerp(sd.p, f).addScaledVector(q.n, f * 0.0045);
    const n = top.n.clone().lerp(sd.n, f).normalize();
    return { p, n, u, v };
  };
  const inner = (q, i) => ({
    p: q.p.clone().addScaledVector(q.n, -R * 0.15), n: q.n,
    u: 256 + 64 + (i - splitAt) * 26, v: BY + 56,
  });
  for (let i = 0; i < N - 1; i++) {
    const A = pts[i], B = pts[i + 1], pl = place[i];
    const vAt = (k) => pl.row * RH + RH - 4 - (k / 4) * ROWV;
    const splitSeg = openAt(i) > 0 || openAt(i + 1) > 0;
    if (!B.quad) {                      // three-sided piece
      const at = (q, d, u) => ringV(q, d * D, u, vAt(d / 90));
      for (let d = -30; d < 330; d += 120) hose.quad(at(A, d, pl.x0), at(A, d + 120, pl.x0), at(B, d + 120, pl.x1), at(B, d, pl.x1));
      continue;
    }
    if (!A.quad) {                      // where three sides become four
      const a = (d) => ringV(A, d * D, pl.x0, vAt(d / 90)), b = (d) => ringV(B, d * D, pl.x1, vAt(d / 90));
      hose.tri(a(-30), b(90), b(0)); hose.tri(a(-30), a(90), b(90)); hose.tri(a(90), b(180), b(90));
      hose.tri(a(90), a(210), b(180)); hose.tri(a(210), b(270), b(180)); hose.tri(a(210), a(330), b(270));
      hose.tri(a(330), b(360), b(270));
      continue;
    }
    for (let k = 0; k < 4; k++) {
      const a0 = ringV(A, k * 90 * D, pl.x0, vAt(k)), a1 = ringV(A, (k + 1) * 90 * D, pl.x0, vAt(k + 1));
      const b0 = ringV(B, k * 90 * D, pl.x1, vAt(k)), b1 = ringV(B, (k + 1) * 90 * D, pl.x1, vAt(k + 1));
      if (splitSeg && (k === 0 || k === 1)) {
        const side = k === 0 ? 1 : -1;
        const vl = (j) => vAt(1) + side * openAt(j) * ROWV / 4;
        const la = openAt(i) ? lip(A, i, side, pl.x0, vl(i)) : null;
        const lb = openAt(i + 1) ? lip(B, i + 1, side, pl.x1, vl(i + 1)) : null;
        if (k === 0) hose.quad(a0, la || a1, lb || b1, b0);
        else hose.quad(la || a0, a1, b1, lb || b0);
      } else hose.quad(a0, a1, b1, b0);
    }
    if (splitSeg) {                     // the dim inside
      for (const side of [1, -1]) {
        const la = openAt(i) ? lip(A, i, side, 0, 0) : null, lb = openAt(i + 1) ? lip(B, i + 1, side, 0, 0) : null;
        const ia = openAt(i) ? inner(A, i) : null, ib = openAt(i + 1) ? inner(B, i + 1) : null;
        const dim = (p, j, s2) => ({ p: p.p, n: p.n, u: 256 + 64 + (j - splitAt) * 26, v: BY + 56 + s2 * 30 });
        const tipA = ringV(A, 90 * D, 0, 0), tipB = ringV(B, 90 * D, 0, 0);
        const LA = la && dim(la, i, side), LB = lb && dim(lb, i + 1, side);
        const f = side > 0 ? (x, y, z) => hose.flatTri(x, z, y) : (x, y, z) => hose.flatTri(x, y, z);
        if (LA && LB) { f(ia, LA, LB); f(ia, LB, ib); }
        else if (LB) { const t = dim(tipA, i, 0); f(t, LB, ib); }
        else { const t = dim(tipB, i + 1, 0); f(ia, LA, t); }
      }
    }
  }
  // the cut end: wall, then the bore going dim
  {
    const q = pts[N - 1], o = [], inr = [];
    for (let k = 0; k < 4; k++) {
      const phi = k * 90 * D;
      const radial = q.o.clone().multiplyScalar(Math.cos(phi)).addScaledVector(q.n, Math.sin(phi));
      o.push({ p: ringV(q, phi, 0, 0).p, n: q.t, u: 480 + Math.cos(phi) * 26, v: BY + 56 - Math.sin(phi) * 26 });
      inr.push({ p: q.p.clone().addScaledVector(radial, R * 0.64), n: q.t, u: 480 + Math.cos(phi) * 16, v: BY + 56 - Math.sin(phi) * 16 });
    }
    const apex = { p: q.p.clone().addScaledVector(q.t, -0.016), u: 416, v: S - 4 };
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4;
      hose.quad(o[k], o[j], inr[j], inr[k]);
      const bu = (m) => ({ p: inr[m].p, u: 416 + (m % 2 ? 20 : -20), v: BY + 6 });
      hose.flatTri(bu(k), bu(j), apex);
    }
  }

  // the brass coupling on the trailing end
  const fit = builder();
  {
    const q = pts[0];
    const d = q.p.clone().sub(pts[1].p); d.y = 0; d.normalize();
    const o = UP.clone().cross(d).normalize(), n = d.clone().cross(o).normalize();
    const M = 10;
    const radial = (k) => {
      const phi = -Math.PI / 2 + (k / M) * Math.PI * 2;
      return o.clone().multiplyScalar(Math.cos(phi)).addScaledVector(n, Math.sin(phi));
    };
    const base = q.p.clone().addScaledVector(d, -0.008);
    const at = (x, r, k) => base.clone().addScaledVector(d, x).addScaledVector(radial(k), r);
    for (let i = 0; i < PROF.length - 1; i++) {
      const [x0, r0] = PROF[i], [x1, r1] = PROF[i + 1];
      const dx = x1 - x0, dr = r1 - r0, L = Math.hypot(dx, dr);
      for (let k = 0; k < M; k++) {
        const vx = (x, r, kk, l) => ({
          p: at(x, r, kk), n: radial(kk).multiplyScalar(dx / L).addScaledVector(d, -dr / L),
          u: (kk / M) * 256, v: BY + (l / PT) * CH,
        });
        fit.quad(vx(x0, r0, k, plen[i]), vx(x0, r0, k + 1, plen[i]), vx(x1, r1, k + 1, plen[i + 1]), vx(x1, r1, k, plen[i + 1]));
      }
    }
    // back face (the hose runs into it)
    const bk = (k) => ({ p: at(PROF[0][0], PROF[0][1], k), n: d.clone().negate(), u: (k / M) * 256, v: BY + 4 });
    for (let k = 1; k < M - 1; k++) fit.tri(bk(0), bk(k + 1), bk(k));
    // the open mouth
    const [xe, re] = PROF.at(-1);
    const apex = { p: at(xe - 0.016, 0, 0), u: 416, v: S - 6 };
    for (let k = 0; k < M; k++) {
      const m = (kk) => ({ p: at(xe, re, kk), u: 416 + (kk % 2 ? 24 : -24), v: BY + 8 });
      fit.flatTri(m(k), m(k + 1), apex);
    }
  }

  const vinyl = new THREE.MeshStandardMaterial({ map, roughness: 0.75, metalness: 0.0 });
  const brass = new THREE.MeshStandardMaterial({ map, roughness: 0.65, metalness: 0.3 });
  const group = new THREE.Group();
  group.name = "garden_hose";
  const m1 = new THREE.Mesh(hose.done(), vinyl); m1.name = "hose";
  const m2 = new THREE.Mesh(fit.done(), brass); m2.name = "coupling";
  group.add(m1, m2);

  // sit on the ground, origin under the middle of the coil
  const box = new THREE.Box3().setFromObject(group);
  const mid = V(0.006, box.min.y, 0.004);
  for (const m of [m1, m2]) m.geometry.translate(-mid.x, -mid.y, -mid.z);
  return group;
}
