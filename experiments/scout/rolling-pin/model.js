import * as THREE from "three";

// Rolling pin, junk find. All sizes below are in millimetres; the group is scaled to metres.
const R = 29.5;                               // barrel radius at the corners
const HALF = 135, CH = 4;                     // barrel half length, rounded end
const SIDES = 12;
const CY = R * Math.cos(Math.PI / SIDES);     // rests on a flat
const SEAM = -105 * Math.PI / 180;            // barrel texture seam, low at the back
const GAP = 5, AXLE = 5, ROD = 74;            // gap to handle, axle radius, bare axle length
const HX = -HALF - GAP;                       // handle's inner face
// turned handle: [distance out from inner face, radius]
const HP = [[0, 14], [12, 9.8], [53, 17.5], [70, 13.5], [77, 0]];
const SHIFT = -((HX - 77) + (HALF + ROD)) / 2;
const TAU = Math.PI * 2;

// ---------- texture layout (pixels) ----------
const S = 512;
const BAR = { x: 0, y: 0, w: 512, h: 338 };
const HAN = { x: 0, y: 346, w: 198, h: 166 };
const CAPL = { x: 262, y: 404, r: 52, mm: R - CH };
const CAPR = { x: 376, y: 404, r: 52, mm: R - CH };
const FACE = { x: 466, y: 380, r: 30, mm: 14 };
const TIP = { x: 466, y: 438, r: 14, mm: AXLE };
const AX = { x: 208, y: 468, w: 304, h: 44 };

const chLen = Math.hypot(CH, CH);
const barLen = 2 * (HALF - CH) + 2 * chLen;
const handS = [0];
for (let i = 1; i < HP.length; i++) handS.push(handS[i - 1] + Math.hypot(HP[i][0] - HP[i - 1][0], HP[i][1] - HP[i - 1][1]));
const handLen = handS[handS.length - 1];

// ---------- noise ----------
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = t => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v),
    w) * 2 - 1;
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, a) => [c[0] + (d[0] - c[0]) * a, c[1] + (d[1] - c[1]) * a, c[2] + (d[2] - c[2]) * a];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// ---------- materials of the surface ----------
const WOOD = [170, 148, 115];
const BLUE = [94, 114, 129];

// dry pale wood, grain running along x
function wood(x, y, z) {
  let c = WOOD;
  const slow = noise(x * 0.018, y * 0.06, z * 0.06);
  const band = noise(x * 0.009 + 7, y * 0.17, z * 0.17);
  const streak = noise(x * 0.045, y * 0.75 + 3, z * 0.75);
  const fine = noise(x * 0.5, y * 0.9, z * 0.9);
  c = mix(c, [146, 120, 89], smooth(0.05, 0.6, band) * 0.55);
  c = mix(c, [176, 164, 141], smooth(0.0, 0.6, -slow) * 0.7);
  c = mul(c, 1 + slow * 0.045 + streak * 0.06 + fine * 0.035);
  c = mix(c, [116, 92, 66], smooth(0.32, 0.62, streak) * 0.3);
  return c;
}

// grey water stain: rises from the underside to a ragged, soft tide edge
function water(c, x, y, z) {
  const up = Math.atan2(Math.abs(z), -(y - CY));   // 0 = bottom, PI = top
  const front = z > 0 ? 1 : 0.85;
  const edge = (72 + 20 * noise(x * 0.017 + 11, 0.5, z > 0 ? 0 : 5) + 9 * noise(x * 0.055, 2.5, 1)
    + 6 * noise(x * 0.15, y * 0.15, z * 0.15)) * Math.PI / 180 * front;
  const d = (edge - up) * R                         // mm inside the stain
    + noise(x * 0.22, y * 0.22, z * 0.22) * 2.6 + noise(x * 0.6, y * 0.6, z * 0.6) * 1.1;
  const inside = smooth(-3, 3, d);
  const blot = smooth(-0.5, 0.6, noise(x * 0.04 + 3, y * 0.08, z * 0.08));
  const deep = smooth(0, 22, d);
  c = mix(c, [108, 104, 95], inside * clamp(0.24 + 0.26 * blot + 0.2 * deep));
  // the tide edge: soft, heavy in places and gone in others
  const rimW = 1.6 + 5 * smooth(-0.4, 0.7, noise(x * 0.033, 9, 2));
  const rim = Math.exp(-Math.pow((d - rimW) / rimW, 2)) * smooth(-0.45, 0.5, noise(x * 0.055 + 17, y * 0.04, z * 0.04));
  c = mix(c, [92, 82, 69], rim * 0.62);
  c = mix(c, [76, 73, 66], inside * smooth(0.05, 0.65, noise(x * 0.09, y * 0.13, z * 0.13)) * 0.35);
  return c;
}

// drying crack: starts at the +x end and thins to nothing
const CRACK_PHI = 120 * Math.PI / 180;
function crackSide(c, x, phi) {
  const run = (HALF - x) / 186;                     // 0 at the end, 1 at the tail
  if (run > 1) return c;
  const centre = CRACK_PHI + (noise(x * 0.021, 1.5, 0) * 1.6 + noise(x * 0.17, 5.5, 0) * 0.7 - run * 4) * Math.PI / 180;
  let d = (phi - centre) * R;
  d = Math.atan2(Math.sin(d / R), Math.cos(d / R)) * R;
  const w = 3.0 * Math.pow(1 - clamp(run), 1.25) * (1 + 0.35 * noise(x * 0.09, 0, 3)) + 0.35;
  const fade = 1 - smooth(0.82, 1, run);
  const lip = Math.exp(-Math.pow((d + w * 0.5 + 0.9) / 0.8, 2));
  c = mix(c, [213, 193, 158], lip * 0.55 * fade);
  c = mix(c, [120, 93, 66], Math.exp(-Math.pow(d / (w * 0.9 + 0.7), 2)) * 0.45 * fade);
  c = mix(c, [56, 41, 28], (1 - smooth(w * 0.5 - 0.35, w * 0.5 + 0.35, Math.abs(d))) * fade);
  // a finer split running beside it near the end
  if (run < 0.34) {
    const d2 = d - 3.2 - run * 9;
    c = mix(c, [86, 66, 46], (1 - smooth(0.1, 0.9, Math.abs(d2))) * (1 - run / 0.34) * 0.85);
  }
  return c;
}

// end grain on the barrel ends
function endGrain(x, y, z, side) {
  const dy = y - CY - 3.5, dz = z + (side > 0 ? 6 : -4);
  const rho = Math.hypot(dy, dz) + noise(y * 0.12, z * 0.12, side * 7) * 1.4;
  const ring = noise(rho * 0.62, side * 3, 0.5);
  let c = mix(WOOD, [146, 115, 80], 0.38 + smooth(0.0, 0.55, ring) * 0.42);
  c = mul(c, 1 + noise(y * 0.9, z * 0.9, side) * 0.06 + noise(y * 0.09, z * 0.09, side * 2) * 0.06);
  return c;
}

function paintBarrel(px, py) {
  const s = clamp((px + 0.5 - BAR.x) / BAR.w) * barLen;
  let x, r = R;
  if (s < chLen) { const t = s / chLen; x = -HALF + CH * t; r = R - CH + CH * t; }
  else if (s > barLen - chLen) { const t = (barLen - s) / chLen; x = HALF - CH * t; r = R - CH + CH * t; }
  else x = -(HALF - CH) + (s - chLen);
  const phi = SEAM + (py + 0.5 - BAR.y) / BAR.h * TAU;
  const y = CY - r * Math.cos(phi), z = r * Math.sin(phi);
  let c = wood(x, y, z);
  const edge = Math.abs(x) - (HALF - CH);
  if (edge > -0.8) c = mix(c, [190, 172, 140], Math.exp(-Math.pow((edge - 0.8) / 1.3, 2)) * 0.4);
  c = water(c, x, y, z);
  return crackSide(c, x, phi);
}

function paintCap(px, py, cap, side) {
  let z = side * -1 * (px + 0.5 - cap.x) / cap.r * cap.mm;
  let y = CY - (py + 0.5 - cap.y) / cap.r * cap.mm;
  const x = side * HALF;
  const rho = Math.hypot(y - CY, z), phi = Math.atan2(z, -(y - CY));
  let c = endGrain(x, y, z, side);
  c = water(c, x, y, z);
  c = mix(c, [112, 88, 62], smooth(cap.mm - 3, cap.mm, rho) * 0.3);
  // axle bushing let into the end
  c = mix(c, [205, 185, 150], Math.exp(-Math.pow((rho - 10.2) / 0.8, 2)) * 0.45);
  c = mix(c, [92, 82, 70], 1 - smooth(8.8, 9.8, rho));
  c = mix(c, [50, 42, 34], 1 - smooth(5.6, 6.8, rho));
  if (side > 0) {
    const centre = CRACK_PHI + noise(rho * 0.16, 8, 8) * 0.09;
    const d = Math.atan2(Math.sin(phi - centre), Math.cos(phi - centre)) * rho;
    const w = 3.2 * smooth(8, cap.mm + 1, rho);
    c = mix(c, [205, 182, 145], Math.exp(-Math.pow((d + w * 0.5 + 0.8) / 0.8, 2)) * 0.45 * smooth(9, 14, rho));
    if (w > 0.15) c = mix(c, [50, 35, 24], (1 - smooth(w * 0.5 - 0.3, w * 0.5 + 0.35, Math.abs(d))) * smooth(9, 13, rho));
  }
  return c;
}

// faded blue paint on the handle; u = distance out from the inner face
function blue(u, y, z) {
  let c = BLUE;
  const slow = noise(u * 0.05 + 20, y * 0.09, z * 0.09);
  c = mix(c, [129, 143, 149], smooth(0.0, 0.65, slow) * 0.55);
  c = mul(c, 1 + noise(u * 0.06, y * 0.7, z * 0.7) * 0.055 + noise(u * 0.8 + 2, y * 0.9, z * 0.9) * 0.04 - slow * 0.02);
  return c;
}
// dark hand grease, heavy on the grip
function grease(c, u, y, z) {
  const n = noise(u * 0.1, y * 0.12 + 4, z * 0.12) * 7 + noise(u * 0.3, y * 0.32, z * 0.32) * 4
    + noise(u * 0.8, y * 0.85, z * 0.85) * 2;
  // a ragged, soft-edged film round the belly, and a thin smudge by the collar
  const grip = smooth(-5, 7, 17 - Math.abs(u - 50) + n);
  const thumb = smooth(-2, 4, 3.5 - u + n * 0.4);
  const m = Math.max(grip, thumb * 0.7);
  const patch = smooth(-0.35, 0.55, noise(u * 0.13 + 9, y * 0.17, z * 0.17));
  c = mix(c, [66, 56, 44], smooth(-12, 10, 17 - Math.abs(u - 50) + n) * 0.3);
  c = mix(c, [68, 52, 36], m * (0.55 + 0.22 * patch));
  c = mix(c, [45, 34, 24], m * patch * 0.38);
  return mul(c, 1 + noise(u * 0.9, y, z) * 0.07 * m);
}

function groove(c, u, at) {
  c = mix(c, [44, 52, 60], Math.exp(-Math.pow((u - at) / 0.8, 2)) * 0.75);
  return mix(c, [156, 172, 180], Math.exp(-Math.pow((u - at - 1.6) / 0.8, 2)) * 0.55);
}

function paintHandle(px, py) {
  const s = clamp((px + 0.5 - HAN.x) / HAN.w) * handLen;
  // texture u runs toward +x, so it starts at the tip
  const rs = handLen - s;
  let i = 0;
  while (i < HP.length - 2 && rs > handS[i + 1]) i++;
  const t = (rs - handS[i]) / (handS[i + 1] - handS[i]);
  const u = HP[i][0] + (HP[i + 1][0] - HP[i][0]) * t;
  const r = HP[i][1] + (HP[i + 1][1] - HP[i][1]) * t;
  const phi = (py + 0.5 - HAN.y) / HAN.h * TAU + SEAM;
  const y = CY - r * Math.cos(phi), z = r * Math.sin(phi);
  let c = blue(u, y, z);
  c = grease(c, u, y, z);
  c = groove(c, u, 17);
  c = groove(c, u, 66);
  c = mix(c, [132, 150, 162], Math.exp(-Math.pow((u - 1.2) / 1.1, 2)) * 0.35);
  return c;
}

function paintFace(px, py) {
  const z = (px + 0.5 - FACE.x) / FACE.r * FACE.mm;
  const y = CY - (py + 0.5 - FACE.y) / FACE.r * FACE.mm;
  const rho = Math.hypot(y - CY, z);
  let c = mul(blue(0, y, z), 0.92);
  c = grease(c, 1, y, z);
  c = mix(c, [60, 54, 46], 1 - smooth(6, 8, rho));
  return c;
}

// plain steel, rust from the barrel seam and the threaded tip
function steel(t, y, z) {
  let c = [126, 122, 114];
  c = mul(c, 1 + noise(t * 0.09, y * 0.2, z * 0.2) * 0.09 + noise(t * 0.7, y * 0.8, z * 0.8) * 0.05);
  const n = noise(t * 0.16, y * 0.22, z * 0.22) * 8 + noise(t * 0.6, y * 0.7, z * 0.7) * 3;
  const base = 1 - smooth(11, 23, t + n);
  const tip = smooth(ROD - 17, ROD - 5, t + n);
  const rust = clamp(Math.max(base, tip));
  c = mix(c, [112, 82, 58], rust * 0.92);
  c = mix(c, [83, 60, 44], rust * smooth(0.0, 0.6, noise(t * 0.45 + 5, y * 0.55, z * 0.55)) * 0.6);
  c = mix(c, [118, 98, 78], smooth(0.1, 0.7, noise(t * 0.07 + 8, y * 0.15, z * 0.15)) * 0.4);
  if (t > ROD - 18) {                                 // thread for the lost handle's nut
    const k = smooth(ROD - 18, ROD - 16, t);
    const w = Math.sin(t * TAU / 3.4);
    c = mul(c, 1 + w * 0.13 * k);
  }
  return c;
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const img = g.createImageData(S, S);
  const d = img.data;
  const put = (x0, y0, x1, y1, fn) => {
    for (let py = Math.max(0, y0 | 0); py < Math.min(S, y1); py++)
      for (let px = Math.max(0, x0 | 0); px < Math.min(S, x1); px++) {
        const c = fn(px, py), i = (py * S + px) * 4;
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
      }
  };
  put(0, 0, S, S, () => WOOD);
  put(BAR.x, BAR.y, BAR.x + BAR.w, BAR.y + BAR.h + 4, paintBarrel);
  put(HAN.x, HAN.y - 4, HAN.x + HAN.w + 5, HAN.y + HAN.h, paintHandle);
  const disc = (c, fn) => put(c.x - c.r - 4, c.y - c.r - 4, c.x + c.r + 4, c.y + c.r + 4, fn);
  disc(CAPL, (px, py) => paintCap(px, py, CAPL, -1));
  disc(CAPR, (px, py) => paintCap(px, py, CAPR, 1));
  disc(FACE, paintFace);
  disc(TIP, (px, py) => {
    const a = (px + 0.5 - TIP.x) / TIP.r * AXLE, b = (py + 0.5 - TIP.y) / TIP.r * AXLE;
    return mix(steel(ROD, CY + b, a), [134, 126, 112], 1 - smooth(1.5, 3.5, Math.hypot(a, b)));
  });
  put(AX.x, AX.y - 3, AX.x + AX.w, AX.y + AX.h, (px, py) => {
    const t = clamp((px + 0.5 - AX.x) / AX.w) * ROD;
    const phi = (py + 0.5 - AX.y) / AX.h * TAU;
    return steel(t, CY - AXLE * Math.cos(phi), AXLE * Math.sin(phi));
  });
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- geometry ----------
function builder() {
  const pos = [], nor = [], uv = [];
  const vert = v => {
    pos.push((v.p[0] + SHIFT) / 1000, v.p[1] / 1000, v.p[2] / 1000);
    nor.push(...v.n);
    uv.push(v.t[0] / S, 1 - v.t[1] / S);
  };
  const tri = (a, b, c) => { vert(a); vert(b); vert(c); };
  return {
    tri,
    quad: (a, b, c, d) => { tri(a, b, c); tri(a, c, d); },
    mesh(name, mat) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      const m = new THREE.Mesh(g, mat);
      m.name = name;
      m.castShadow = m.receiveShadow = true;
      return m;
    },
  };
}
const ring = (x, r, phi) => [x, CY - r * Math.cos(phi), r * Math.sin(phi)];
const radial = (nx, nr, phi) => { const l = Math.hypot(nx, nr); return [nx / l, -nr / l * Math.cos(phi), nr / l * Math.sin(phi)]; };

// flat many-sided end with no centre point
function cap(b, x, r, sides, start, dir, map) {
  const v = [];
  for (let i = 0; i < sides; i++) {
    const phi = start + i / sides * TAU;
    const p = ring(x, r, phi);
    v.push({ p, n: [dir, 0, 0], t: map(p) });
  }
  if (dir > 0) v.reverse();
  // zig-zag strip, so no long slivers from one corner
  let lo = 0, hi = sides - 1, turn = true;
  while (hi - lo > 1) {
    if (turn) { b.tri(v[lo], v[lo + 1], v[hi]); lo++; }
    else { b.tri(v[lo], v[hi - 1], v[hi]); hi--; }
    turn = !turn;
  }
}

export default function make() {
  const map = makeTexture();
  const matte = new THREE.MeshStandardMaterial({ map, roughness: 0.78, metalness: 0 });
  matte.name = "wood and paint";
  const metal = new THREE.MeshStandardMaterial({ map, roughness: 0.48, metalness: 0.55 });
  metal.name = "steel";
  const group = new THREE.Group();
  group.name = "rolling pin";

  // barrel
  const b = builder();
  const start = Math.PI / SIDES;                      // a flat at the bottom
  const k0 = Math.round((SEAM - start) / TAU * SIDES);
  const phis = [];
  for (let i = 0; i <= SIDES; i++) phis.push(start + (k0 + i) / SIDES * TAU);
  const prof = [
    { x: -HALF, r: R - CH, s: 0 }, { x: -HALF + CH, r: R, s: chLen },
    { x: HALF - CH, r: R, s: barLen - chLen }, { x: HALF, r: R - CH, s: barLen },
  ];
  const normals = [[[-1.5, 1], [0, 1]], [[0, 1], [0, 1]], [[0, 1], [1.5, 1]]];
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < SIDES; i++) {
      const at = (e, phi) => {
        const q = prof[j + e];
        return {
          p: ring(q.x, q.r, phi), n: radial(normals[j][e][0], normals[j][e][1], phi),
          t: [BAR.x + q.s / barLen * BAR.w, BAR.y + (phi - SEAM) / TAU * BAR.h],
        };
      };
      b.quad(at(0, phis[i]), at(1, phis[i]), at(1, phis[i + 1]), at(0, phis[i + 1]));
    }
  }
  const flat = (c, side) => p => [c.x - side * p[2] / c.mm * c.r, c.y - (p[1] - CY) / c.mm * c.r];
  cap(b, -HALF, R - CH, SIDES, start, -1, flat(CAPL, -1));
  cap(b, HALF, R - CH, SIDES, start, 1, flat(CAPR, 1));
  group.add(b.mesh("barrel", matte));

  // the one handle left
  const h = builder();
  const HS = 8;
  // profile from tip to inner face, so x increases
  const pts = HP.map(([u, r], i) => ({ x: HX - u, r, s: handLen - handS[i] })).reverse();
  const segN = [];
  for (let j = 0; j < pts.length - 1; j++) {
    const dx = pts[j + 1].x - pts[j].x, dr = pts[j + 1].r - pts[j].r, l = Math.hypot(dx, dr);
    segN.push([-dr / l, dx / l]);
  }
  const ptN = pts.map((q, j) => {
    if (j === 0) return [-1, 0];
    const a = segN[j - 1], c = segN[Math.min(j, segN.length - 1)];
    return [a[0] + c[0], a[1] + c[1]];
  });
  for (let j = 0; j < pts.length - 1; j++) {
    for (let i = 0; i < HS; i++) {
      const p0 = SEAM + i / HS * TAU, p1 = SEAM + (i + 1) / HS * TAU;
      const at = (e, phi) => {
        const q = pts[j + e], n = ptN[j + e];
        return {
          p: ring(q.x, q.r, phi), n: radial(n[0], n[1], phi),
          t: [HAN.x + q.s / handLen * HAN.w, HAN.y + (phi - SEAM) / TAU * HAN.h],
        };
      };
      if (pts[j].r === 0) h.tri(at(0, (p0 + p1) / 2), at(1, p0), at(1, p1));   // domed tip
      else h.quad(at(0, p0), at(1, p0), at(1, p1), at(0, p1));
    }
  }
  cap(h, HX, HP[0][1], HS, SEAM, 1, p => [FACE.x + p[2] / FACE.mm * FACE.r, FACE.y - (p[1] - CY) / FACE.mm * FACE.r]);
  group.add(h.mesh("handle", matte));

  // steel axle: a short neck under the handle, and the bare end where the other was
  const a = builder();
  const tube = (x0, x1, t0, t1, sides) => {
    for (let i = 0; i < sides; i++) {
      const p0 = i / sides * TAU, p1 = (i + 1) / sides * TAU;
      const at = (x, t, phi) => ({ p: ring(x, AXLE, phi), n: radial(0, 1, phi), t: [AX.x + t / ROD * AX.w, AX.y + phi / TAU * AX.h] });
      a.quad(at(x0, t0, p0), at(x1, t1, p0), at(x1, t1, p1), at(x0, t0, p1));
    }
  };
  tube(HX, -HALF, GAP + 3, 3, 4);
  tube(HALF, HALF + ROD, 0, ROD, 5);
  cap(a, HALF + ROD, AXLE, 5, 0, 1, p => [TIP.x - p[2] / AXLE * TIP.r, TIP.y - (p[1] - CY) / AXLE * TIP.r]);
  group.add(a.mesh("axle", metal));

  return group;
}
