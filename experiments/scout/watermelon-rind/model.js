import * as THREE from "three";

// ---------- small deterministic noise ----------
function hh(ix, iy, s) {
  let n = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(s, 1442695041)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n ^= n >>> 16;
  return (n >>> 0) / 4294967296;
}
function vn(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hh(ix, iy, s), b = hh(ix + 1, iy, s), c = hh(ix, iy + 1, s), d = hh(ix + 1, iy + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s, o = 4) {
  let a = 0, amp = 0.5, f = 1, tot = 0;
  for (let i = 0; i < o; i++) { a += vn(x * f, y * f, s + i * 7) * amp; tot += amp; f *= 2; amp *= 0.5; }
  return a / tot;
}
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mixc = (c1, c2, k) => [c1[0] + (c2[0] - c1[0]) * k, c1[1] + (c2[1] - c1[1]) * k, c1[2] + (c2[2] - c1[2]) * k];
function rngf(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- shape data (millimetres, built in plan: arc round +Z, centre at origin) ----------
const N = 14;
const A0 = (-80 * Math.PI) / 180, A1 = (80 * Math.PI) / 180;
const RB = 100;
const RW = [-2, 0, 1.5, 2, 0.5, -1, -2.5, -1, 1, 2, 1.5, 0, -1, -2, -3];
const T = [14, 19, 26, 21, 29, 23, 18, 27, 22, 30, 24, 19, 26, 25, 27];     // rind thickness skin -> eaten face
const DIP = [7, 2, 0, 4, 0, 3, 7, 0, 2, 0, 5, 1, 0, 3, 8];                 // bitten dips on the top inner edge
const SC = [3, 5, 2, 6, 4, 7, 3, 5, 2, 6, 3, 4, 5, 2, 3];                   // spoon scoop depth
const DENT = [0, 0, 0, 0, 1, 3, 4, 2, 0, 0, 0, 0, 0, 0, 0];                 // soft dent in the skin
const aOf = (i) => A0 + ((A1 - A0) * i) / N;
const lerpArr = (arr, f) => { const i = Math.min(N - 1, Math.max(0, Math.floor(f))); const k = Math.min(1, Math.max(0, f - i)); return arr[i] + (arr[i + 1] - arr[i]) * k; };
const idxf = (a) => ((a - A0) / (A1 - A0)) * N;

function profile(i) {
  const t = T[i], dip = DIP[i], s = SC[i], dent = DENT[i];
  const last = i === N;
  return [
    [3, 0],
    [0 + dent * 0.6, 9],
    [-1.8 + dent, 25],
    [0 + dent * 0.5, 41],
    [3.5, last ? 44 : 50],
    [t, (last ? 44 : 50) - dip],
    [t - s, 27],
    [t - 1, 0],
  ];
}

// ---------- texture atlas 512 ----------
// skin 0..112 (full width) | top face x0..400,y112..322 | mould sample x400..512,y112..222 | seed sample x400..512,y222..322
// eaten face x0..400,y322..450 | cap sample x400..512,y322..450 | underside y450..512
function makeTexture() {
  const W = 512;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = W;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "#4a3f2c";
  ctx.fillRect(0, 0, W, W);
  const R = rngf(20261210);

  function region(x0, y0, w, h, fn) {
    const img = ctx.createImageData(w, h);
    const o = [0, 0, 0];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      fn(x0 + i, y0 + j, o);
      const q = (j * w + i) * 4;
      img.data[q] = Math.max(0, Math.min(255, o[0]));
      img.data[q + 1] = Math.max(0, Math.min(255, o[1]));
      img.data[q + 2] = Math.max(0, Math.min(255, o[2]));
      img.data[q + 3] = 255;
    }
    ctx.putImageData(img, x0, y0);
  }
  const grain = (X, Y, o, amt) => {
    const g = (hh(X, Y, 91) - 0.5) * amt;
    o[0] += g; o[1] += g; o[2] += g * 0.8;
  };

  // --- skin: stripes run across the slice thickness (vertical in this strip) ---
  region(0, 0, 512, 112, (X, Y, o) => {
    const warp = fbm(X * 0.012, Y * 0.05, 1) * 26 + Math.sin(Y * 0.09 + X * 0.01) * 4;
    const ph = (((X + warp) % 46) + 46) % 46 / 46;
    const edge = (fbm(X * 0.07, Y * 0.12, 2) - 0.5) * 0.3;
    const dk = sm(0.1 + edge, 0.22 + edge, ph) * (1 - sm(0.56 + edge, 0.7 + edge, ph));
    const streak = fbm(X * 0.4 + 9, Y * 0.04, 4, 2);
    let c = mixc([112, 146, 68], [140, 166, 88], sm(0.55, 0.8, fbm(X * 0.02, Y * 0.03, 5)));
    c = mixc(c, [160, 184, 104], 0.3 * sm(0.4, 0.7, streak) * (1 - dk));
    const dc = mixc([24, 68, 30], [42, 92, 42], sm(0.3, 0.7, fbm(X * 0.1, Y * 0.2, 6)));
    c = mixc(c, dc, dk * 0.92);
    // dull dusty bloom and brown stain
    c = mixc(c, [150, 160, 118], 0.16 * sm(0.6, 0.8, fbm(X * 0.03, Y * 0.04, 7)));
    c = mixc(c, [110, 78, 32], 0.4 * sm(0.58, 0.76, fbm(X * 0.018, Y * 0.045, 8)));
    c = mixc(c, [60, 44, 26], 0.4 * sm(0.64, 0.8, fbm(X * 0.05 + 3, Y * 0.05, 9)));
    // old dry cracks and pits
    const cr = Math.abs(fbm(X * 0.06, Y * 0.08, 10, 3) - 0.5);
    if (cr < 0.012) c = mixc(c, [30, 24, 14], 0.6);
    const pit = hh(X >> 1, Y >> 1, 33);
    if (pit > 0.965) c = mixc(c, [38, 30, 18], 0.55);
    // wet dark line where it lay, grit low down
    c = mixc(c, [30, 24, 16], 0.8 * sm(84, 106, Y));
    if (Y > 78 && hh(X, Y, 12) > 0.955) c = [176, 164, 132];
    if (Y < 7) c = mixc(c, [190, 200, 120], 0.3);
    o[0] = c[0]; o[1] = c[1]; o[2] = c[2];
    grain(X, Y, o, 26);
  });

  // top face, pale rind seen from above, planar (x,z) at 2 px per mm
  const rIn = (a) => RB + lerpArr(RW, idxf(a));
  region(0, 112, 400, 210, (X, Y, o) => {
    const x = X / 2 - 100, z = (Y - 112) / 2;
    const r = Math.hypot(x, z), a = Math.atan2(x, z);
    const f = idxf(a);
    const d = rIn(a) - r;
    const t = lerpArr(T, f);
    let c;
    if (d < 0 || d > t + 2 || a < A0 - 0.05 || a > A1 + 0.05) {
      c = mixc([70, 60, 40], [96, 82, 52], fbm(X * 0.1, Y * 0.1, 3));
    } else {
      const fib = fbm(a * 260, d * 1.4, 11, 3);
      const fine = hh(X, Y, 14);
      c = mixc([228, 214, 156], [242, 230, 176], fib);
      // radial fibres
      c = mixc(c, [196, 176, 112], 0.3 * sm(0.55, 0.8, fbm(a * 500, d * 0.6, 12, 2)));
      // skin line and green band
      c = mixc(c, [136, 178, 86], sm(5.8, 3.2, d) * 0.95);
      c = mixc(c, [28, 70, 32], sm(2.8, 1.2, d) * 0.95);
      // yellowing from the cut
      c = mixc(c, [214, 182, 100], 0.3 * sm(t * 0.3, t, d) * (0.5 + fbm(X * 0.05, Y * 0.05, 13)));
      // faded pink left at the eaten edge, broken
      const pk = sm(t - 7.5, t - 1.5, d) * (1 - sm(t - 0.6, t + 0.6, d)) * sm(0.34, 0.54, fbm(a * 14, d * 0.3, 15, 3));
      c = mixc(c, [226, 84, 84], pk * (0.75 + 0.25 * sm(-0.3, 0.9, a)));
      // browning grows from the cut
      const br = sm(t - 11, t, d) * (0.35 + 0.65 * fbm(X * 0.04, Y * 0.04, 16));
      c = mixc(c, [128, 82, 36], br * 0.7);
      c = mixc(c, [66, 44, 24], sm(t - 3.2, t - 0.4, d) * 0.65 * fbm(X * 0.2, Y * 0.2, 17));
      // old stain blotches and dust
      c = mixc(c, [158, 118, 56], 0.35 * sm(0.5, 0.72, fbm(X * 0.03 + 4, Y * 0.03, 18)));
      c = mixc(c, [170, 184, 120], 0.15 * sm(0.58, 0.78, fbm(X * 0.045 + 9, Y * 0.045, 20)));
      c = mixc(c, [236, 226, 180], 0.12 * sm(0.55, 0.8, fbm(X * 0.08, Y * 0.08, 19)));
      if (fine > 0.97) c = mixc(c, [90, 64, 34], 0.55);
      if (fine < 0.012) c = [90, 70, 40];
    }
    o[0] = c[0]; o[1] = c[1]; o[2] = c[2];
    grain(X, Y, o, 22);
  });

  // eaten face, soft and stringy
  region(0, 322, 400, 128, (X, Y, o) => {
    const u = X, v = Y - 322;
    const strand = fbm(u * 0.55, v * 0.035, 21, 4);
    const fine = fbm(u * 0.15 + 2, v * 0.4, 22, 3);
    let c = mixc([172, 128, 62], [212, 170, 88], strand);
    c = mixc(c, [110, 66, 28], 0.7 * sm(0.5, 0.72, fbm(u * 0.03, v * 0.05, 23)));
    c = mixc(c, [64, 44, 22], 0.6 * sm(0.62, 0.8, fbm(u * 0.07 + 6, v * 0.09, 24)));
    c = mixc(c, [220, 96, 88], 0.5 * sm(0.46, 0.66, fine) * sm(70, 8, v) * sm(0, 0.8, u / 400));
    // dark wet seep line near top edge and bottom
    c = mixc(c, [50, 36, 20], 0.55 * (1 - sm(0, 10, v)));
    c = mixc(c, [36, 28, 18], 0.7 * sm(104, 127, v));
    // glossy wet streaks
    c = mixc(c, [232, 200, 120], 0.35 * sm(0.66, 0.82, fbm(u * 0.3, v * 0.02, 25, 2)));
    const sc = Math.abs(fbm(u * 0.4, v * 0.03, 26, 2) - 0.5);
    if (sc < 0.012) c = mixc(c, [70, 52, 26], 0.5);
    o[0] = c[0]; o[1] = c[1]; o[2] = c[2];
    grain(X, Y, o, 24);
  });

  // cap (cut tips) cross-section, d -4..24 over 3.2 px/mm; y over 2.4 px/mm
  region(400, 322, 112, 128, (X, Y, o) => {
    const d = (X - 400) / 3.2 - 4, yy = 50 - (Y - 322) / 2.4;
    let c = mixc([220, 204, 142], [240, 224, 164], fbm(X * 0.2, Y * 0.2, 31));
    c = mixc(c, [128, 172, 80], sm(5, 2.6, d));
    c = mixc(c, [28, 68, 32], sm(1.2, -0.4, d));
    c = mixc(c, [140, 92, 40], 0.55 * sm(10, 22, d) * (0.5 + fbm(X * 0.1, Y * 0.1, 32)));
    c = mixc(c, [92, 64, 32], 0.5 * (1 - sm(0, 6, yy)) + 0.5 * sm(44, 50, yy));
    o[0] = c[0]; o[1] = c[1]; o[2] = c[2];
    grain(X, Y, o, 22);
  });

  // mould sample (fuzzy grey-green) and seed sample
  region(400, 112, 112, 110, (X, Y, o) => {
    let c = mixc([92, 100, 78], [206, 208, 192], sm(0.5, 0.8, fbm(X * 0.35, Y * 0.35, 41)));
    c = mixc(c, [78, 108, 94], 0.55 * sm(0.5, 0.72, fbm(X * 0.12, Y * 0.12, 42)));
    c = mixc(c, [28, 30, 24], 0.7 * sm(0.58, 0.76, fbm(X * 0.4, Y * 0.4, 43)));
    o[0] = c[0]; o[1] = c[1]; o[2] = c[2];
    grain(X, Y, o, 36);
  });
  region(400, 222, 112, 100, (X, Y, o) => {
    const k = fbm(X * 0.3, Y * 0.3, 44);
    const c = mixc([20, 17, 14], [54, 46, 38], k);
    o[0] = c[0]; o[1] = c[1]; o[2] = c[2];
  });

  // underside: mud, grit, wet
  region(0, 450, 512, 62, (X, Y, o) => {
    let c = mixc([56, 44, 30], [92, 76, 52], fbm(X * 0.05, Y * 0.1, 51));
    c = mixc(c, [28, 22, 15], 0.6 * sm(0.5, 0.75, fbm(X * 0.03, Y * 0.08, 52)));
    if (hh(X, Y, 53) > 0.94) c = [170, 156, 124];
    o[0] = c[0]; o[1] = c[1]; o[2] = c[2];
    grain(X, Y, o, 20);
  });

  // ---------- soft dabs ----------
  function dab(x, y, r, col, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${a})`);
    g.addColorStop(0.55, `rgba(${col[0]},${col[1]},${col[2]},${a * 0.55})`);
    g.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const PAL = [[230, 232, 214], [140, 170, 110], [90, 150, 126], [28, 28, 22], [200, 212, 170], [70, 118, 84]];
  function cluster(cx, cy, rad, n, clip) {
    dab(cx, cy, rad * 1.35, [120, 146, 100], 0.14);
    for (let k = 0; k < n * 0.75; k++) {
      const ang = R() * 6.283, rr = rad * Math.pow(R(), 0.7);
      const x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr * (clip || 1);
      const col = PAL[Math.floor(R() * PAL.length)];
      dab(x, y, 1.4 + R() * 2.8, col, 0.45 + R() * 0.4);
    }
  }
  const topXY = (xmm, zmm) => [(xmm + 100) * 2, 112 + zmm * 2];
  const pol = (aDeg, r) => { const a = (aDeg * Math.PI) / 180; return [r * Math.sin(a), r * Math.cos(a)]; };
  // blooms around the three mould bumps on the top face
  const B = [pol(-55, 84), pol(10, 82), pol(62, 85)];
  B.forEach((p, k) => { const [x, y] = topXY(p[0], p[1]); cluster(x, y, [20, 15, 14][k], [70, 46, 40][k]); });
  // spots creeping along the eaten edge
  for (let k = 0; k < 9; k++) {
    const aD = -70 + R() * 140, [x, y] = (() => { const p = pol(aD, 74 + R() * 8); return topXY(p[0], p[1]); })();
    cluster(x, y, 4 + R() * 6, 8 + (R() * 10) | 0);
  }
  // eaten face clusters
  [[60, 40, 24, 40], [170, 70, 20, 34], [300, 30, 26, 44], [360, 90, 16, 26], [120, 105, 14, 22]].forEach(([x, y, r, n]) => cluster(x, 322 + y, r, n, 0.7));
  // skin: a few damp colonies, mostly low
  [[40, 94, 14, 18], [200, 100, 12, 14], [330, 96, 16, 20], [460, 90, 12, 14], [120, 40, 5, 6]].forEach(([x, y, r, n]) => cluster(x, y, r, n, 0.7));
  // cap
  cluster(430, 322 + 100, 8, 10);
  // black seeds stuck on, painted on the eaten face and top
  function seed(x, y, ang, len) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = "rgba(24,20,16,0.95)";
    ctx.beginPath(); ctx.ellipse(0, 0, len, len * 0.5, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = "rgba(120,112,96,0.5)";
    ctx.beginPath(); ctx.ellipse(-len * 0.2, -len * 0.2, len * 0.45, len * 0.12, 0, 0, 6.283); ctx.fill();
    ctx.restore();
  }
  [[48, 352, 0.4, 6], [140, 390, -0.6, 5.5], [250, 362, 1.1, 6], [330, 410, 0.1, 5], [380, 345, -0.3, 5]].forEach(([x, y, a, l]) => seed(x, y, a, l));
  // darker wet smears at the dirty low side of the skin
  for (let k = 0; k < 14; k++) dab(R() * 512, 98 + R() * 12, 8 + R() * 10, [34, 24, 12], 0.4);
  // yellow-brown dried juice on the white
  for (let k = 0; k < 10; k++) { const p = pol(-75 + R() * 150, 60 + R() * 30); const [x, y] = topXY(p[0], p[1]); dab(x, y, 6 + R() * 8, [190, 130, 40], 0.22); }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- geometry ----------
export default function make() {
  const tex = makeTexture();
  const matte = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.93, metalness: 0 });
  const wet = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0 });

  const A = (v) => new THREE.Vector3(...v);
  const P = [];
  for (let i = 0; i <= N; i++) {
    const a = aOf(i), R = RB + RW[i];
    P.push(profile(i).map(([d, y]) => new THREE.Vector3((R - d) * Math.sin(a), y, (R - d) * Math.cos(a))));
  }
  const arcU = (i) => i / N;
  // uv helpers (canvas px -> uv)
  const UV = (px, py) => [px / 512, 1 - py / 512];
  const skinPY = [108, 4 + (50 - 9) * 2.08, 4 + (50 - 25) * 2.08, 4 + (50 - 41) * 2.08, 4];
  const topUV = (p) => UV((p.x + 100) * 2, 112 + p.z * 2);

  const mat = { pos: [], uv: [], nrm: [] }, wt = { pos: [], uv: [], nrm: [] };
  const smoothAcc = new Map();

  function tri(dst, a, b, c, ua, ub, uc, expectDir, smoothKeys) {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (n.dot(expectDir) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; if (smoothKeys) [smoothKeys[1], smoothKeys[2]] = [smoothKeys[2], smoothKeys[1]]; n.negate(); }
    [a, b, c].forEach((v, k) => { dst.pos.push(v.x, v.y, v.z); dst.uv.push(...[ua, ub, uc][k]); });
    const nn = n.clone().normalize();
    [0, 1, 2].forEach(() => dst.nrm.push(nn.x, nn.y, nn.z));
    if (smoothKeys) {
      const base = dst.pos.length / 3 - 3;
      smoothKeys.forEach((key, k) => {
        if (!smoothAcc.has(key)) smoothAcc.set(key, { n: new THREE.Vector3(), idx: [] });
        const s = smoothAcc.get(key); s.n.add(n); s.idx.push(base + k);
      });
    }
  }

  for (let i = 0; i < N; i++) {
    const centre = new THREE.Vector3();
    P[i].concat(P[i + 1]).forEach((p) => centre.add(p));
    centre.multiplyScalar(1 / 16);
    for (let e = 0; e < 8; e++) {
      const e1 = (e + 1) % 8;
      const a = P[i][e], b = P[i][e1], c = P[i + 1][e1], d = P[i + 1][e];
      const mid = new THREE.Vector3().add(a).add(b).add(c).add(d).multiplyScalar(0.25);
      const exp = mid.clone().sub(centre);
      const isSkin = e <= 3;
      let ua, ub, uc, ud;
      const u0 = arcU(i), u1 = arcU(i + 1);
      if (isSkin) {
        ua = UV(u0 * 512, skinPY[e]); ub = UV(u0 * 512, skinPY[e + 1]); uc = UV(u1 * 512, skinPY[e + 1]); ud = UV(u1 * 512, skinPY[e]);
      } else if (e === 4) {
        ua = topUV(a); ub = topUV(b); uc = topUV(c); ud = topUV(d);
      } else if (e === 5 || e === 6) {
        const vy = e === 5 ? [325, 386] : [386, 446];
        ua = UV(u0 * 398 + 1, vy[0]); ub = UV(u0 * 398 + 1, vy[1]); uc = UV(u1 * 398 + 1, vy[1]); ud = UV(u1 * 398 + 1, vy[0]);
      } else {
        ua = UV(u0 * 510 + 1, 462); ub = UV(u0 * 510 + 1, 500); uc = UV(u1 * 510 + 1, 500); ud = UV(u1 * 510 + 1, 462);
      }
      const dst = e === 5 || e === 6 ? wt : mat;
      const keys = (v) => (isSkin ? [`s${v[0]},${v[1]}`] : null);
      // two triangles; skin ones share smooth normals along the ring and the length
      if (isSkin) {
        tri(dst, a, b, c, ua, ub, uc, exp, [`${i},${e}`, `${i},${e1}`, `${i + 1},${e1}`]);
        tri(dst, a, c, d, ua, uc, ud, exp, [`${i},${e}`, `${i + 1},${e1}`, `${i + 1},${e}`]);
      } else {
        tri(dst, a, b, c, ua, ub, uc, exp, null);
        tri(dst, a, c, d, ua, uc, ud, exp, null);
      }
    }
  }
  // smooth the skin
  for (const s of smoothAcc.values()) {
    const n = s.n.clone().normalize();
    s.idx.forEach((ix) => { mat.nrm[ix * 3] = n.x; mat.nrm[ix * 3 + 1] = n.y; mat.nrm[ix * 3 + 2] = n.z; });
  }

  // end caps: the cut tips (section drawn in d,y and triangulated)
  [0, N].forEach((i) => {
    const ring = P[i];
    const prof = profile(i);
    const contour = prof.map(([d, y]) => new THREE.Vector2(d, y));
    const idx = THREE.ShapeUtils.triangulateShape(contour, []);
    const other = P[i === 0 ? 1 : N - 1];
    const exp = new THREE.Vector3();
    ring.forEach((p, k) => exp.add(p).sub(other[k]));
    idx.forEach(([x, y, z]) => {
      const q = [x, y, z].map((k) => ({ p: ring[k], uv: UV(400 + (prof[k][0] + 4) * 3.2, 322 + (50 - prof[k][1]) * 2.4) }));
      tri(mat, q[0].p, q[1].p, q[2].p, q[0].uv, q[1].uv, q[2].uv, exp, null);
    });
  });

  // ---------- bumps: mould colonies and seeds (separate small geometry, own UVs) ----------
  const ext = { pos: [], uv: [], nrm: [] }, extSeed = { pos: [], uv: [], nrm: [] };
  const topYAt = (aDeg, r) => {
    const a = (aDeg * Math.PI) / 180, f = idxf(a);
    const tt = lerpArr(T, f), dp = lerpArr(DIP, f), Rr = RB + lerpArr(RW, f);
    const d = Rr - r;
    return 50 - dp * Math.min(1, Math.max(0, (d - 3.5) / (tt - 3.5)));
  };
  const polv = (aDeg, r) => { const a = (aDeg * Math.PI) / 180; return [r * Math.sin(a), r * Math.cos(a)]; };
  function blob(dst, aDeg, r, rad, h, seedv) {
    const [cx, cz] = polv(aDeg, r), y0 = topYAt(aDeg, r) - 1.5;
    const rg = rngf(seedv);
    const top = new THREE.Vector3(cx + (rg() - 0.5) * 2, y0 + 1.5 + h, cz + (rg() - 0.5) * 2);
    const bot = new THREE.Vector3(cx, y0 - 1, cz);
    const eq = [0, 1, 2, 3].map((k) => {
      const ang = (k * Math.PI) / 2 + rg() * 0.6, rr = rad * (0.8 + rg() * 0.5);
      return new THREE.Vector3(cx + Math.cos(ang) * rr, y0 + 1.5 + h * 0.18, cz + Math.sin(ang) * rr);
    });
    const uvAt = (v) => UV(456 + (v.x - cx) * 3.2, 168 + (v.z - cz) * 3.2 - (v.y - y0) * 2);
    const c = new THREE.Vector3(cx, y0 + h * 0.4, cz);
    for (let k = 0; k < 4; k++) {
      const a = eq[k], b = eq[(k + 1) % 4];
      [[top, a, b], [bot, b, a]].forEach(([p, q, s]) => tri(dst, p, q, s, uvAt(p), uvAt(q), uvAt(s), new THREE.Vector3().add(p).add(q).add(s).multiplyScalar(1 / 3).sub(c), null));
    }
  }
  blob(ext, -55, 84, 11, 6.5, 3);
  blob(ext, 10, 82, 8.5, 5, 5);
  blob(ext, 62, 85, 7.5, 4.5, 8);
  function seedMesh(dst, aDeg, r, rot, big) {
    const [cx, cz] = polv(aDeg, r), cy = topYAt(aDeg, r) + 0.2;
    const L1 = 5.2 * big, L2 = 3.6 * big, W = 2.6 * big, H = 1.0 * big;
    const loc = [[L1, 0, 0], [-L2, 0, 0], [0.4, H, 0], [0.4, -H * 0.4, 0], [0, 0, W], [0, 0, -W]];
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const v = loc.map(([x, y, z]) => new THREE.Vector3(cx + x * cs - z * sn, cy + y, cz + x * sn + z * cs));
    const c = new THREE.Vector3(cx, cy, cz);
    const uvs = UV(456, 272);
    [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [0, 4, 3], [4, 1, 3], [1, 5, 3], [5, 0, 3]].forEach(([i, j, k]) => {
      const p = v[i], q = v[j], s = v[k];
      tri(dst, p, q, s, uvs, uvs, uvs, new THREE.Vector3().add(p).add(q).add(s).multiplyScalar(1 / 3).sub(c), null);
    });
  }
  seedMesh(extSeed, 30, 80, 0.5, 1);
  seedMesh(extSeed, -20, 82, -0.9, 0.9);
  seedMesh(extSeed, 48, 78, 1.9, 1);

  // ---------- assemble, centre the box, scale to metres ----------
  const all = [mat, wt, ext, extSeed];
  const total = all.map((g) => g.pos.length / 3);
  const pos = [].concat(...all.map((g) => g.pos));
  const uv = [].concat(...all.map((g) => g.uv));
  const nrm = [].concat(...all.map((g) => g.nrm));
  let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
  for (let k = 0; k < (total[0] + total[1]) * 3; k += 3) {
    minx = Math.min(minx, pos[k]); maxx = Math.max(maxx, pos[k]);
    minz = Math.min(minz, pos[k + 2]); maxz = Math.max(maxz, pos[k + 2]);
  }
  const cx = (minx + maxx) / 2, cz = (minz + maxz) / 2;
  for (let k = 0; k < pos.length; k += 3) { pos[k] = (pos[k] - cx) * 0.001; pos[k + 1] *= 0.001; pos[k + 2] = (pos[k + 2] - cz) * 0.001; }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  // groups: matte rind, wet eaten face, matte mould bumps, wet seeds
  let off = 0;
  [[total[0], 0], [total[1], 1], [total[2], 0], [total[3], 1]].forEach(([n, m]) => { geo.addGroup(off, n, m); off += n; });
  const mesh = new THREE.Mesh(geo, [matte, wet]);
  mesh.name = "watermelon-rind";
  const g = new THREE.Group();
  g.name = "watermelon rind";
  g.add(mesh);
  return g;
}
