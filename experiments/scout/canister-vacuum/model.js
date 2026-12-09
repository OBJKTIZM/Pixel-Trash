import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Canister vacuum, found as junk: wand gone, hose torn to a stub, lid cracked, bumper scuffed.
// Metres. Y up, origin on the ground under the middle, nose and hose socket face +Z.

const SZ = 1024;
const RECT = {
  tread: [0, 470, 160, 570],
  hub: [180, 470, 340, 570],
  hose: [360, 440, 500, 800],
  cord: [520, 470, 580, 570],
  cordEnd: [520, 590, 580, 650],
  cream: [600, 470, 760, 570],
  dark: [780, 470, 900, 570],
  cap: [780, 590, 900, 690],
  chrome: [920, 470, 1000, 570],
  accent: [920, 590, 1000, 690],
};

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function mk(pos, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// map a geometry's 0..1 uvs into a swatch of the atlas
function place(g, key) {
  const [x0, y0, x1, y1] = RECT[key];
  const a = g.attributes.uv;
  for (let i = 0; i < a.count; i++) {
    const u = a.getX(i), v = a.getY(i);
    a.setXY(i, (x0 + 3 + u * (x1 - x0 - 6)) / SZ, 1 - (y0 + 3 + v * (y1 - y0 - 6)) / SZ);
  }
  return g;
}

// surface of revolution about +Y; profile = [r, y] going outward then up then inward (outside on the right)
function lathe(prof, sides, key) {
  const pos = [], uv = [], idx = [];
  const nb = prof.length - 1;
  for (let k = 0; k < nb; k++) {
    const [r0, y0] = prof[k], [r1, y1] = prof[k + 1];
    const b = pos.length / 3;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      pos.push(r0 * c, y0, r0 * s, r1 * c, y1, r1 * s);
      uv.push(i / sides, k / nb, i / sides, (k + 1) / nb);
    }
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const a0 = b + 2 * i, a1 = a0 + 1, b0 = b + 2 * j, b1 = b0 + 1;
      idx.push(a0, a1, b0, b0, a1, b1);
    }
  }
  return place(mk(pos, uv, idx), key);
}

// tube along a path in the YZ plane (x = 0): ra across (x), rb in the plane
function tube(pts, sides, ra, rb, key, o = {}) {
  const n = pts.length, pos = [], uv = [], idx = [];
  const len = [0];
  for (let i = 1; i < n; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const X = new THREE.Vector3(1, 0, 0);
  const R = rng(5);
  const ends = [];
  for (let k = 0; k < n; k++) {
    const T = pts[Math.min(k + 1, n - 1)].clone().sub(pts[Math.max(k - 1, 0)]).normalize();
    const N = new THREE.Vector3().crossVectors(T, X).normalize();
    const tear = o.tear && k === n - 1;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      let f = 1, sh = 0;
      if (tear) { f = 0.72 + 0.5 * R(); sh = (R() - 0.5) * 0.012; }
      const p = pts[k].clone().addScaledVector(X, ra * f * Math.cos(a)).addScaledVector(N, rb * f * Math.sin(a)).addScaledVector(T, sh);
      pos.push(p.x, p.y, p.z);
      uv.push(i / sides, len[k] / len[n - 1]);
      if (k === n - 1) ends.push(p);
    }
    if (k === n - 1) o._T = T;
  }
  for (let k = 0; k < n - 1; k++)
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const a = k * sides + i, b = k * sides + j, c = (k + 1) * sides + i, d = (k + 1) * sides + j;
      idx.push(a, b, c, b, d, c);
    }
  let g = place(mk(pos, uv, idx), key);
  if (o.cap) {
    // flat cap just inside the torn end
    const c0 = pts[n - 1].clone().addScaledVector(o._T, -o.back);
    const cp = [], cu = [], ci = [];
    cp.push(c0.x, c0.y, c0.z); cu.push(0.5, 0.5);
    for (let i = 0; i < sides; i++) { const p = ends[i]; cp.push(p.x, p.y, p.z); cu.push(0.5, 0.5); }
    for (let i = 0; i < sides; i++) ci.push(0, 1 + i, 1 + ((i + 1) % sides));
    const cg = place(mk(cp, cu, ci), o.cap);
    g = mergeGeometries([g, cg]);
  }
  return g;
}

function V(y, z) { return new THREE.Vector3(0, y, z); }

// ---------- body loft ----------
const HW = 0.125, HT = 0.18, Y0 = 0.035, ZMIN = -0.215, ZMAX = 0.17;
const HALF = [
  [0, 0], [0.78, 0], [0.96, 0.06], [1.0, 0.2], [1.0, 0.42, 1], [0.955, 0.45, 1],
  [0.96, 0.52], [0.9, 0.78], [0.62, 0.96], [0.28, 1.0], [0, 1.0],
];
// z, width factor, height factor
const STA = [
  [-0.215, 0.45, 0.74], [-0.208, 0.78, 0.9], [-0.185, 0.95, 0.98], [-0.125, 1, 1.0],
  [-0.07, 1, 0.84], [-0.02, 1, 0.82], [0.03, 1, 0.86], [0.09, 0.97, 0.84],
  [0.135, 0.86, 0.74], [0.16, 0.66, 0.64], [0.17, 0.45, 0.58],
];
const RING = [];
HALF.forEach((p) => { RING.push([p[0], p[1]]); if (p[2]) RING.push([p[0], p[1]]); });
{
  const right = RING.slice();
  for (let i = right.length - 2; i >= 0; i--) RING.push([-right[i][0], right[i][1]]);
}
const NR = RING.length; // 25
const UARC = [0];
for (let i = 1; i < NR; i++)
  UARC.push(UARC[i - 1] + Math.hypot((RING[i][0] - RING[i - 1][0]) * HW, (RING[i][1] - RING[i - 1][1]) * HT));
const SC = 760 / UARC[NR - 1];
const U = UARC.map((u) => u * SC);
const zp = (z) => (z - ZMIN) * SC;

function bodyGeo() {
  const pos = [], uv = [], idx = [];
  STA.forEach(([z, fw, fh]) => {
    RING.forEach(([x, y], i) => {
      pos.push(x * HW * fw, Y0 + y * HT * fh, z);
      uv.push(U[i] / SZ, 1 - zp(z) / SZ);
    });
  });
  for (let j = 0; j < STA.length - 1; j++)
    for (let i = 0; i < NR - 1; i++) {
      if (RING[i][0] === RING[i + 1][0] && RING[i][1] === RING[i + 1][1]) continue;
      const a = j * NR + i, b = a + 1, c = (j + 1) * NR + i, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  const g = mk(pos, uv, idx);
  // end caps
  const caps = [];
  [0, STA.length - 1].forEach((j, ci) => {
    const [z, fw, fh] = STA[j];
    const p = [0, Y0 + 0.5 * HT * fh, z], t = [], id = [];
    const [x0, y0, x1, y1] = RECT.cap;
    const cu = ((x0 + x1) / 2) / SZ, cv = 1 - ((y0 + y1) / 2) / SZ;
    t.push(cu, cv);
    RING.forEach(([x, y]) => { p.push(x * HW * fw, Y0 + y * HT * fh, z); t.push(cu, cv); });
    for (let i = 0; i < NR - 1; i++) { if (ci === 0) id.push(0, i + 2, i + 1); else id.push(0, i + 1, i + 2); }
    caps.push(mk(p, t, id));
  });
  return mergeGeometries([g, ...caps]);
}

// ---------- texture ----------
function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = SZ;
  const c = cv.getContext("2d");
  const R = rng(11);
  c.fillStyle = "#74746f";
  c.fillRect(0, 0, SZ, SZ);
  const zEnd = zp(ZMAX);
  const band = (u0, u1, col) => { c.fillStyle = col; c.fillRect(u0, 0, u1 - u0, zEnd + 2); };
  band(U[0], U[2], "#7b7d7a"); band(U[2], U[4], "#55575a"); band(U[4], U[7], "#3b3d3f");
  band(U[7], U[17], "#cfc4a6");
  band(U[17], U[20], "#3b3d3f"); band(U[20], U[22], "#55575a"); band(U[22], U[24], "#7b7d7a");

  const dots = (x0, y0, x1, y1, n, cols, amin, amax, smax) => {
    for (let i = 0; i < n; i++) {
      c.globalAlpha = amin + R() * (amax - amin);
      c.fillStyle = cols[(R() * cols.length) | 0];
      const s = 1 + R() * smax;
      c.fillRect(x0 + R() * (x1 - x0), y0 + R() * (y1 - y0), s, s);
    }
    c.globalAlpha = 1;
  };
  const blot = (cx, cy, rx, ry, col, a) => {
    c.save(); c.translate(cx, cy); c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)");
    c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); c.globalAlpha = 1;
  };
  // yellowed and dusty lid, mottled
  for (let i = 0; i < 40; i++) blot(U[8] + R() * (U[16] - U[8]), R() * zEnd, 30 + R() * 50, 20 + R() * 40, R() < 0.5 ? "#b9a56f" : "#a7a398", 0.25);
  // faded teal accent stripe along each lid flank
  c.fillStyle = "#7e9a93"; c.globalAlpha = 0.95;
  c.fillRect(U[8] + 12, 0, 22, zEnd); c.fillRect(U[15] + 12, 0, 22, zEnd);
  c.globalAlpha = 1;
  dots(U[8] + 12, 0, U[8] + 34, zEnd, 400, ["#cfc4a6", "#5f7a74"], 0.3, 0.6, 2);
  dots(U[15] + 12, 0, U[15] + 34, zEnd, 400, ["#cfc4a6", "#5f7a74"], 0.3, 0.6, 2);

  // rear exhaust vent across the top
  const vx0 = U[10], vx1 = U[14], vy0 = zp(-0.2), vy1 = zp(-0.135);
  c.fillStyle = "#5c5e5a"; c.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0);
  c.fillStyle = "#2f302f";
  for (let y = vy0 + 3; y < vy1 - 3; y += 8) c.fillRect(vx0 + 4, y, vx1 - vx0 - 8, 4);
  c.fillStyle = "#cfc4a6"; c.globalAlpha = 0.5; c.fillRect(vx0 - 2, vy0 - 2, vx1 - vx0 + 4, 2); c.fillRect(vx0 - 2, vy1, vx1 - vx0 + 4, 2); c.globalAlpha = 1;

  // rewind button ring and a worn slider mark on the top
  c.strokeStyle = "#8b8470"; c.lineWidth = 2; c.globalAlpha = 0.7;
  c.beginPath(); c.arc(U[12] + 40, zp(-0.15), 24, 0, 7); c.stroke(); c.globalAlpha = 1;
  c.fillStyle = "#5d5a52"; c.globalAlpha = 0.6; c.fillRect(U[12] - 60, zp(0.1), 40, 7); c.globalAlpha = 1;

  // the crack across the lid, from the handle's front post out to the right flank
  const cr = [[-10, 0.05], [-30, 0.062], [-45, 0.07], [-70, 0.086], [-95, 0.088], [-120, 0.105], [-150, 0.11]];
  const line = (pts, col, w, a, dx = 0, dy = 0) => {
    c.strokeStyle = col; c.lineWidth = w; c.globalAlpha = a; c.beginPath();
    pts.forEach(([du, z], i) => { const X = U[12] + du + dx, Y = zp(z) + dy; i ? c.lineTo(X, Y) : c.moveTo(X, Y); });
    c.stroke(); c.globalAlpha = 1;
  };
  line(cr, "#e6dfc6", 1.5, 0.7, 1.5, 1.5);
  line(cr, "#1d1a18", 2.2, 1);
  const br = [[-45, 0.07], [-55, 0.095], [-62, 0.115]];
  line(br, "#e6dfc6", 1.2, 0.7, 1.5, 1.5); line(br, "#1d1a18", 1.6, 1);

  // bumper scuffs and grime
  [[U[2], U[4]], [U[20], U[22]]].forEach(([a, b]) => {
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = R() < 0.7 ? "#93959a" : "#2a2b2d"; c.globalAlpha = 0.25 + R() * 0.4; c.lineWidth = 1 + R() * 1.5;
      const x = a + R() * (b - a), y = R() * zEnd, l = 8 + R() * 40;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * 3, y + l); c.stroke();
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 10; i++) blot(a + R() * (b - a), R() * zEnd, 10 + R() * 14, 14 + R() * 30, "#a0a2a4", 0.25);
    dots(a, 0, b, zEnd, 700, ["#111", "#777"], 0.1, 0.35, 2);
  });
  // dust and dirt over everything on the body
  dots(U[0], 0, U[24], zEnd, 7000, ["#3a3025", "#8e8b80", "#5a5143"], 0.04, 0.14, 2.5);
  for (let i = 0; i < 50; i++) {
    c.strokeStyle = "#4a4034"; c.globalAlpha = 0.07; c.lineWidth = 1 + R() * 2;
    const x = U[2] + R() * (U[22] - U[2]), y = R() * zEnd;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 15 + R() * 40); c.stroke();
  }
  c.globalAlpha = 1;
  // ends of the shell: grubbier
  blot(SZ / 2 - 100, 0, 380, 24, "#2e2a22", 0.35); blot(SZ / 2 - 100, zEnd, 380, 24, "#2e2a22", 0.3);

  // ---- swatches for the parts ----
  const sw = (k, col, n, cols, a) => {
    const [x0, y0, x1, y1] = RECT[k];
    c.fillStyle = col; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    dots(x0, y0, x1, y1, n, cols, 0.05, a, 2);
  };
  // tyre: chamfer / tread / chamfer
  sw("tread", "#2a2a29", 500, ["#555", "#111", "#6b6558"], 0.25);
  const [tx0, ty0, tx1, ty1] = RECT.tread;
  c.fillStyle = "#3b3a38"; c.fillRect(tx0, ty0 + 33, tx1 - tx0, 34);
  c.strokeStyle = "#171716"; c.lineWidth = 3;
  for (let i = 0; i < 12; i++) { const x = tx0 + (i + 0.5) * ((tx1 - tx0) / 12); c.beginPath(); c.moveTo(x, ty0 + 33); c.lineTo(x, ty0 + 67); c.stroke(); }
  sw("hub", "#9a9c98", 700, ["#6d5a44", "#5b4a38", "#d0d0cc", "#4c4c4a"], 0.4);
  sw("cream", "#cdc2a4", 600, ["#8c8266", "#a49a80", "#e0d8bf"], 0.3);
  sw("dark", "#2c2c2d", 400, ["#555", "#111"], 0.3);
  sw("cap", "#5f615f", 400, ["#303030", "#8a8a86"], 0.3);
  sw("chrome", "#a0a29f", 500, ["#6d5a44", "#5b4a38", "#d9d9d6"], 0.45);
  sw("accent", "#9b6e5d", 300, ["#6b4a3e", "#c0a392"], 0.3);
  sw("cord", "#34332f", 200, ["#5a5850", "#111"], 0.3);
  sw("cordEnd", "#2a2724", 120, ["#a5683a", "#d1a05e"], 0.7);
  // hose: dusty faded grey with painted ribs along its length
  sw("hose", "#aaa79b", 1200, ["#6a665a", "#d0ccbe", "#4a4338"], 0.25);
  const [hx0, hy0, hx1, hy1] = RECT.hose;
  for (let y = hy0 + 3; y < hy1; y += 9) {
    c.fillStyle = "#5f5c52"; c.globalAlpha = 0.85; c.fillRect(hx0, y, hx1 - hx0, 3);
    c.fillStyle = "#d9d5c6"; c.globalAlpha = 0.5; c.fillRect(hx0, y + 4, hx1 - hx0, 1);
  }
  c.globalAlpha = 1;
  blot((hx0 + hx1) / 2, hy1 - 20, 60, 50, "#2c2820", 0.5); // grimy torn end

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const geos = [];
  geos.push(bodyGeo());

  // big rear wheels, half sunk in the flanks
  [1, -1].forEach((s) => {
    const tire = lathe([[0.08, 0], [0.09, 0.006], [0.09, 0.029], [0.082, 0.035]], 12, "tread");
    const hub = lathe([[0.082, 0.035], [0.058, 0.035], [0.052, 0.028], [0, 0.028]], 12, "hub");
    [tire, hub].forEach((g) => {
      g.rotateZ(-s * Math.PI / 2);
      g.translate(s * 0.105, 0.09, -0.105);
      geos.push(g);
    });
  });

  // front roller under the nose
  {
    const g = lathe([[0, -0.03], [0.027, -0.03], [0.03, -0.027], [0.03, 0.027], [0.027, 0.03], [0, 0.03]], 8, "dark");
    g.rotateZ(-Math.PI / 2);
    g.translate(0, 0.03, 0.08);
    geos.push(g);
  }

  // hose socket collar in the nose
  {
    const shell = lathe([[0.045, 0], [0.045, 0.007], [0.034, 0.009], [0.034, 0.03], [0.038, 0.036], [0.027, 0.036]], 8, "chrome");
    const hole = lathe([[0.027, 0.036], [0.027, 0.02], [0, 0.02]], 8, "dark");
    [shell, hole].forEach((g) => { g.rotateX(Math.PI / 2); g.translate(0, 0.09, 0.162); geos.push(g); });
  }

  // torn hose stub curled up over the nose onto the lid
  const hosePath = [
    [0.09, 0.185], [0.09, 0.208], [0.096, 0.218], [0.11, 0.227], [0.13, 0.227], [0.15, 0.218],
    [0.166, 0.2], [0.18, 0.175], [0.194, 0.145], [0.208, 0.108], [0.216, 0.075], [0.218, 0.048],
  ].map(([y, z]) => V(y, z));
  geos.push(tube(hosePath, 8, 0.024, 0.024, "hose", { tear: true, cap: "dark", back: 0.012 }));

  // carry handle: a strap moulded up from the lid
  const hp = [
    [0.185, -0.095], [0.215, -0.093], [0.234, -0.08], [0.2395, -0.055], [0.2395, -0.03],
    [0.2395, -0.005], [0.234, 0.02], [0.215, 0.033], [0.185, 0.035],
  ].map(([y, z]) => V(y, z));
  geos.push(tube(hp, 6, 0.022, 0.011, "cream"));

  // cut power cord stub curled on the rear of the lid
  const cp = [
    [0.2, -0.19], [0.215, -0.203], [0.23, -0.207], [0.24, -0.197], [0.243, -0.178], [0.238, -0.16], [0.226, -0.142],
  ].map(([y, z]) => V(y, z));
  geos.push(tube(cp, 6, 0.0065, 0.0065, "cord", { cap: "cordEnd", back: 0.002 }));

  // rewind button
  {
    const g = lathe([[0.02, 0], [0.02, 0.006], [0.016, 0.009], [0, 0.009]], 8, "accent");
    g.translate(0.04, 0.208, -0.15);
    geos.push(g);
  }

  const mesh = new THREE.Mesh(
    mergeGeometries(geos),
    new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.72, metalness: 0.05 })
  );
  // centre on the origin front to back
  const box = new THREE.Box3().setFromObject(mesh);
  mesh.position.z = -(box.min.z + box.max.z) / 2;
  mesh.position.x = -(box.min.x + box.max.x) / 2;
  const grp = new THREE.Group();
  grp.name = "canister vacuum";
  grp.add(mesh);
  return grp;
}
