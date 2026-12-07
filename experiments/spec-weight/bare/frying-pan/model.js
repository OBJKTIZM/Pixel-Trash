import * as THREE from "three";

// Frying pan, found junk. Real size in metres: about 0.285 m across, 0.34 m with handle.
// Y up, origin on the ground under the middle of the pan, handle toward +Z (front).

const TEX = 1024;
const BODY_H = 600; // rows of the texture used by the pan body (the rest is handle)

// ---- profile of the pan wall, (radius, height), from inside centre out and down to the base
const PROFILE = [
  [0.0, 0.0075], [0.095, 0.0068], [0.108, 0.009], [0.1185, 0.021], [0.1335, 0.0455], // 0-4 inside
  [0.1365, 0.0488], [0.1405, 0.0496], [0.1425, 0.0472],                               // 5-7 rolled lip
  [0.1345, 0.033], [0.1215, 0.0175], [0.1085, 0.0065], [0.1, 0.0],                    // 8-11 outside
  [0.0, 0.0],                                                                          // 12 base centre
];
const ZONE = ["in", "in", "in", "in", "in", "lip", "lip", "out", "out", "out", "out", "base"];
const CUM = [0];
for (let i = 1; i < PROFILE.length; i++) {
  CUM.push(CUM[i - 1] + Math.hypot(PROFILE[i][0] - PROFILE[i - 1][0], PROFILE[i][1] - PROFILE[i - 1][1]));
}
const TOTAL = CUM[CUM.length - 1];

// ---- noise
function hash(ix, iy) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
function vnoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm(x, y) {
  return (vnoise(x, y) * 0.5 + vnoise(x * 2.1 + 5.2, y * 2.1 + 1.3) * 0.28 +
          vnoise(x * 4.3 + 9.1, y * 4.3 + 3.7) * 0.15 + vnoise(x * 8.7 + 2.9, y * 8.7 + 6.1) * 0.07);
}
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
function mix(c1, c2, t) { return [c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t]; }

function surfAt(s) {
  let k = 0;
  while (k < CUM.length - 2 && CUM[k + 1] < s) k++;
  const t = clamp01((s - CUM[k]) / (CUM[k + 1] - CUM[k]));
  return {
    r: PROFILE[k][0] + (PROFILE[k + 1][0] - PROFILE[k][0]) * t,
    y: PROFILE[k][1] + (PROFILE[k + 1][1] - PROFILE[k][1]) * t,
    zone: ZONE[k],
  };
}

// ---- texture
function makeCanvas() {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = c.height = TEX;
    return c;
  }
  return new OffscreenCanvas(TEX, TEX);
}

function paintTexture() {
  const canvas = makeCanvas();
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(TEX, TEX);
  const d = img.data;

  for (let py = 0; py < TEX; py++) {
    let surf = null;
    if (py < BODY_H) surf = surfAt(((py + 0.5) / BODY_H) * TOTAL);
    for (let px = 0; px < TEX; px++) {
      let c;
      if (surf) {
        const th = (px / TEX) * Math.PI * 2;
        const x = surf.r * Math.sin(th), z = surf.r * Math.cos(th), r = surf.r, y = surf.y;
        const n1 = fbm(x * 55 + 3.1, z * 55 + 7.7);
        const n2 = fbm(x * 16 + 11, z * 16 + 5);
        const n3 = vnoise(x * 400, z * 400);
        if (surf.zone === "in") {
          c = [70, 70, 68];
          const rings = 0.5 + 0.5 * Math.sin(r * 1500 + n2 * 4);
          const k = 0.88 + 0.12 * rings + 0.12 * (n3 - 0.5);
          c = [c[0] * k, c[1] * k, c[2] * k];
          // bright worn steel patches
          c = mix(c, [118, 117, 112], smooth(0.62, 0.8, 1 - n2) * 0.55);
          // brown residue ring and burnt centre
          c = mix(c, [78, 48, 24], smooth(0.5, 0.75, n1) * smooth(0.03, 0.07, r) * smooth(0.12, 0.09, r) * 0.8);
          const burn = clamp01(smooth(0.1, 0.0, r) * 1.2 + (n2 - 0.5) * 1.1 + smooth(0.05, 0.02, Math.abs(r - 0.075)) * (n1 - 0.4));
          c = mix(c, [22, 15, 11], clamp01(burn));
          // rust creeping up the wall
          c = mix(c, [98, 54, 32], smooth(0.64, 0.82, n1 + smooth(0.11, 0.136, r) * 0.18) * smooth(0.11, 0.13, r) * 0.85);
        } else if (surf.zone === "lip") {
          c = mix([128, 124, 116], [88, 86, 80], n1);
          c = mix(c, [96, 52, 30], smooth(0.6, 0.78, n2) * 0.8);
          c = mix(c, [30, 26, 24], smooth(0.4, 0.2, n1) * 0.6);
        } else if (surf.zone === "out") {
          const soot = smooth(0.032, 0.006, y);
          c = mix([46, 40, 36], [14, 12, 12], clamp01(soot + (n1 - 0.5) * 0.6));
          c = mix(c, [92, 50, 30], smooth(0.58, 0.76, n1 + (n2 - 0.5) * 0.3) * (1 - soot * 0.6) * 0.85);
          c = mix(c, [120, 66, 34], smooth(0.74, 0.88, n1) * 0.5);
          const k = 0.9 + 0.2 * n3; c = [c[0] * k, c[1] * k, c[2] * k];
        } else {
          c = mix([34, 29, 26], [14, 12, 11], n2);
          c = mix(c, [92, 50, 30], smooth(0.6, 0.76, n1) * 0.8);
          c = mix(c, [86, 82, 74], smooth(0.004, 0.0, Math.abs(r - 0.078)) * 0.9);
          c = mix(c, [70, 66, 60], smooth(0.032, 0.026, r) * 0.7);
          const k = 0.9 + 0.2 * n3; c = [c[0] * k, c[1] * k, c[2] * k];
        }
      } else {
        // handle zone: charred black coating, worn steel streaks, rust
        const n1 = fbm(px * 0.05, py * 0.09);
        const n2 = fbm(px * 0.015 + 4, py * 0.5 + 9);
        const n3 = vnoise(px * 0.8, py * 0.8);
        c = [26, 24, 24];
        c = mix(c, [96, 93, 88], smooth(0.58, 0.78, n2) * 0.9);
        c = mix(c, [92, 50, 30], smooth(0.62, 0.8, n1) * 0.7);
        const k = 0.85 + 0.3 * n3; c = [c[0] * k, c[1] * k, c[2] * k];
        if (px < 44 && py > 980) { c = mix([104, 100, 94], [78, 56, 38], n1 * 0.7); }
      }
      const o = (py * TEX + px) * 4;
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // scratches on the cooking surface
  ctx.lineWidth = 1;
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const inRows = (CUM[5] / TOTAL) * BODY_H;
  for (let i = 0; i < 90; i++) {
    const x0 = rnd() * TEX, y0 = rnd() * inRows * 0.95;
    const a = rnd() * Math.PI, len = 12 + rnd() * 40;
    ctx.strokeStyle = `rgba(190,188,180,${0.1 + rnd() * 0.18})`;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + Math.cos(a) * len, y0 + Math.sin(a) * len * 0.5); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- geometry
const SEGS = 28;
const DENT_A = 2.35;

function dent(r, y, th) {
  let da = Math.abs(th - DENT_A);
  da = Math.min(da, Math.PI * 2 - da);
  const f = Math.exp(-Math.pow(da / 0.32, 2)) * smooth(0.02, 0.046, y);
  return { r: r - 0.011 * f, y: y - 0.0045 * f };
}

function ringGeometry(from, to, dented) {
  const n = to - from + 1;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= SEGS; i++) {
    const th = (i / SEGS) * Math.PI * 2;
    for (let j = from; j <= to; j++) {
      let r = PROFILE[j][0], y = PROFILE[j][1];
      if (dented) { const p = dent(r, y, th); r = p.r; y = p.y; }
      pos.push(r * Math.sin(th), y, r * Math.cos(th));
      uv.push(i / SEGS, 1 - ((CUM[j] / TOTAL) * BODY_H) / TEX);
    }
  }
  for (let i = 0; i < SEGS; i++) {
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j, a1 = a + 1, b = (i + 1) * n + j, b1 = b + 1;
      idx.push(a, a1, b, a1, b1, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nr = g.attributes.normal;
  const v = new THREE.Vector3();
  for (let j = 0; j < n; j++) {
    const a = j, b = SEGS * n + j;
    v.set(nr.getX(a) + nr.getX(b), nr.getY(a) + nr.getY(b), nr.getZ(a) + nr.getZ(b)).normalize();
    nr.setXYZ(a, v.x, v.y, v.z); nr.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

function pinNormals(g, n, j, nx, ny, nz) {
  const nr = g.attributes.normal;
  for (let i = 0; i <= SEGS; i++) nr.setXYZ(i * n + j, nx, ny, nz);
}

// handle UV: planar into the handle area of the texture
function handleUV(g, zoff) {
  const p = g.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const px = 512 + p.getX(i) * 6000;
    const py = 660 + (p.getZ(i) + zoff - 0.13) * (300 / 0.22);
    uv[i * 2] = px / TEX;
    uv[i * 2 + 1] = 1 - py / TEX;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

// pressed channel handle: an inverted U lofted along +Z, thinning toward the tip
function handleChannel() {
  const secs = [
    { z: 0.0,  w: 0.032, h: 0.0135 },
    { z: 0.04, w: 0.027, h: 0.0130 },
    { z: 0.09, w: 0.023, h: 0.0115 },
    { z: 0.13, w: 0.020, h: 0.0085 },
    { z: 0.155, w: 0.018, h: 0.005 },
  ];
  const t = 0.0026, K = 5;
  const pos = [];
  for (const s of secs) {
    const ring = [];
    for (let k = 0; k < K; k++) {
      const a = (k * Math.PI) / (K - 1);
      ring.push([Math.cos(a) * s.w / 2, Math.sin(a) * s.h, s.z]);
    }
    for (let k = K - 1; k >= 0; k--) {
      const a = (k * Math.PI) / (K - 1);
      ring.push([Math.cos(a) * (s.w / 2 - t), Math.sin(a) * (s.h - t), s.z]);
    }
    for (const q of ring) pos.push(...q);
  }
  const M = K * 2, idx = [];
  for (let s = 0; s < secs.length - 1; s++) {
    for (let p = 0; p < M; p++) {
      const A = s * M + p, B = s * M + ((p + 1) % M), C = (s + 1) * M + p, D = (s + 1) * M + ((p + 1) % M);
      idx.push(A, B, C, B, D, C);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  // flat-ish shading: un-index so the pressed facets read
  const ng = g.toNonIndexed();
  ng.computeVertexNormals();
  handleUV(ng, 0.134);
  return ng;
}

// flat hanging paddle with a hole
function handlePaddle() {
  const shape = new THREE.Shape();
  const cy = 0.045, R = 0.022;
  const pts = [[-0.0085, -0.012], [0.0085, -0.012], [0.0095, 0.015]];
  const a0 = (-50 * Math.PI) / 180, a1 = (230 * Math.PI) / 180, N = 14;
  for (let i = 0; i <= N; i++) {
    const a = a0 + ((a1 - a0) * i) / N;
    pts.push([Math.cos(a) * R, cy + Math.sin(a) * R]);
  }
  pts.push([-0.0095, 0.015]);
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  const hole = new THREE.Path();
  const HN = 10;
  for (let i = 0; i < HN; i++) {
    const a = (i / HN) * Math.PI * 2;
    const x = Math.cos(a) * 0.0085, y = cy + Math.sin(a) * 0.0085;
    if (i === 0) hole.moveTo(x, y); else hole.lineTo(x, y);
  }
  hole.closePath();
  shape.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.004, bevelEnabled: false, curveSegments: 4 });
  g.rotateX(Math.PI / 2);
  g.translate(0, 0.005, 0);
  handleUV(g, 0.134 + 0.14);
  return g;
}

export default function make() {
  const root = new THREE.Group();
  root.name = "frying-pan";
  const mat = new THREE.MeshStandardMaterial({ map: paintTexture(), roughness: 0.68, metalness: 0.3 });

  // body
  const body = ringGeometry(0, 11, true);
  pinNormals(body, 12, 0, 0, 1, 0);
  const base = ringGeometry(11, 12, false);
  pinNormals(base, 2, 0, 0, -1, 0);
  pinNormals(base, 2, 1, 0, -1, 0);
  // base ring mapped as a continuation; its first ring edge shares position with body's last
  for (const [g, name] of [[body, "pan-body"], [base, "pan-base"]]) {
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.castShadow = true; m.receiveShadow = true;
    root.add(m);
  }

  // handle, riveted on at the front, rising a little and bent near the tip
  const handle = new THREE.Group();
  handle.name = "handle";
  handle.position.set(0, 0.034, 0.134);
  handle.rotation.set(-0.075, 0.045, 0);
  const chan = new THREE.Mesh(handleChannel(), mat);
  chan.name = "handle-channel"; chan.castShadow = true;
  handle.add(chan);
  const tip = new THREE.Group();
  tip.position.set(0, 0, 0.14);
  tip.rotation.set(-0.12, 0.05, 0.0);
  const pad = new THREE.Mesh(handlePaddle(), mat);
  pad.name = "handle-paddle"; pad.castShadow = true;
  tip.add(pad);
  handle.add(tip);
  root.add(handle);

  // rivet heads inside the wall
  const rg = new THREE.SphereGeometry(0.0068, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2);
  rg.scale(1, 0.55, 1);
  const ruv = rg.attributes.uv;
  for (let i = 0; i < ruv.count; i++) ruv.setXY(i, 22 / TEX, 1 - 1002 / TEX);
  [[0.029, 0.1235], [0.0405, 0.1305]].forEach(([y, r], i) => {
    const m = new THREE.Mesh(rg, mat);
    m.name = "rivet-" + i;
    m.position.set(0, y, r - 0.0006);
    m.rotation.x = -1.0;
    root.add(m);
  });

  return root;
}
