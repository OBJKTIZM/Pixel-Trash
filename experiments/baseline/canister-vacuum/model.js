import * as THREE from "three";

// Canister vacuum, baseline: the fewest triangles that still look as detailed at 2 m.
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

// pictures of whole flat faces, in the part of the sheet the detailed model leaves empty
const FACE = { wheel: [20, 820, 210, 1010], mouth: [240, 820, 330, 910] };

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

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

  // ---- pictures for the baseline's flat faces: wheel side, socket mouth
  {
    const [x0, y0, x1, y1] = FACE.wheel, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, k = (x1 - x0) / 2 / 0.09;
    const disc = (r, col) => {
      c.fillStyle = col; c.beginPath();
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.lineTo(cx + r * k * Math.sin(a), cy + r * k * Math.cos(a)); }
      c.fill();
    };
    c.fillStyle = "#2c2b2a"; c.fillRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8);
    disc(0.0815, "#a0a29e");
    // the step down to the sunk middle: its lower side catches the light, its upper side is in shade
    const g = c.createLinearGradient(0, cy - 0.058 * k, 0, cy + 0.058 * k);
    g.addColorStop(0, "#62635f"); g.addColorStop(0.5, "#9a9c97"); g.addColorStop(1, "#e6e7e2");
    disc(0.059, g); disc(0.0505, "#989a96");
    c.save(); c.beginPath(); c.arc(cx, cy, 0.08 * k, 0, 7); c.clip();
    const cols = ["#6d5a44", "#5b4a38", "#d0d0cc", "#4c4c4a"];
    for (let i = 0; i < 230; i++) {
      const a = R() * 6.283, r = Math.sqrt(R()) * 0.08 * k;
      c.globalAlpha = 0.08 + R() * 0.32; c.fillStyle = cols[(R() * 4) | 0];
      c.beginPath(); c.ellipse(cx + r * Math.cos(a), cy + r * Math.sin(a), 1 + R() * 2.6, 0.8 + R() * 1.6, a, 0, 7); c.fill();
    }
    c.restore(); c.globalAlpha = 1;
  }
  {
    const [x0, y0, x1, y1] = FACE.mouth, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, k = (x1 - x0) / 2 / 0.04;
    c.fillStyle = "#a0a29f"; c.fillRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8);
    dots(x0, y0, x1, y1, 160, ["#6d5a44", "#5b4a38", "#d9d9d6"], 0.05, 0.45, 2);
    c.fillStyle = "#262626"; c.beginPath(); c.arc(cx, cy, 0.0275 * k, 0, 7); c.fill();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- mesh helper: corners are { p, n, t }, triangles turn themselves to face their normals ----------
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const px = (x, y) => [x / SZ, 1 - y / SZ];
const sw = (key, u, v) => {
  const [x0, y0, x1, y1] = RECT[key];
  return px(x0 + 3 + u * (x1 - x0 - 6), y0 + 3 + v * (y1 - y0 - 6));
};
const face = (key, r, a, b) => { // flat picture, a to the right and b up, in metres; r = half its size
  const [x0, y0, x1, y1] = FACE[key];
  return px((x0 + x1) / 2 + (a / r) * (x1 - x0) / 2, (y0 + y1) / 2 - (b / r) * (y1 - y0) / 2);
};
const C = (p, n, t) => ({ p, n: n.clone().normalize(), t });

class Part {
  constructor(name) { this.name = name; this.pos = []; this.nor = []; this.uv = []; this.idx = []; this.seen = new Map(); }
  add(c) {
    const f = [...c.p.toArray(), ...c.n.toArray(), ...c.t], key = f.map((x) => Math.round(x * 1e5)).join();
    if (!this.seen.has(key)) {
      this.seen.set(key, this.pos.length / 3);
      this.pos.push(f[0], f[1], f[2]); this.nor.push(f[3], f[4], f[5]); this.uv.push(f[6], f[7]);
    }
    return this.seen.get(key);
  }
  tri(a, b, c) {
    const g = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    const out = a.n.clone().add(b.n).add(c.n);
    const f = g.dot(out) < 0 ? [a, c, b] : [a, b, c];
    this.idx.push(...f.map((x) => this.add(x)));
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  poly(cs) { for (let i = 1; i < cs.length - 1; i++) this.tri(cs[0], cs[i], cs[i + 1]); }
  // two rows of corners along z, with different corners in each
  stitch(r, q) {
    let i = 0, j = 0;
    while (i < r.length - 1 || j < q.length - 1) {
      const goR = j === q.length - 1 || (i < r.length - 1 && r[i + 1].p.z <= q[j + 1].p.z + 1e-6);
      if (goR) { this.tri(r[i], q[j], r[i + 1]); i++; } else { this.tri(r[i], q[j], q[j + 1]); j++; }
    }
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    const m = new THREE.Mesh(g, mat);
    m.name = this.name;
    return m;
  }
}

// ---------- body ----------
// normals of the detailed shell, read at ring place t and depth z
function shellNormals() {
  const pos = [], idx = [];
  STA.forEach(([z, fw, fh]) => RING.forEach(([x, y]) => pos.push(x * HW * fw, Y0 + y * HT * fh, z)));
  for (let j = 0; j < STA.length - 1; j++)
    for (let i = 0; i < NR - 1; i++) {
      if (RING[i][0] === RING[i + 1][0] && RING[i][1] === RING[i + 1][1]) continue;
      const a = j * NR + i, b = a + 1, c = a + NR, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const N = g.attributes.normal, at = (j, i) => new THREE.Vector3().fromBufferAttribute(N, j * NR + i);
  return (t, z) => {
    let j = 0;
    while (j < STA.length - 2 && z > STA[j + 1][0]) j++;
    const f = (z - STA[j][0]) / (STA[j + 1][0] - STA[j][0]), i = Math.min(NR - 2, Math.floor(t)), e = t - i;
    return at(j, i).lerp(at(j, i + 1), e).lerp(at(j + 1, i).lerp(at(j + 1, i + 1), e), f).normalize();
  };
}

// z, width factor, height factor, and whether the bumper has a corner there (the wheels hide the rest)
const ST = [
  [-0.215, 0.45, 0.74, 1], [-0.207, 0.8, 0.91, 1], [-0.178, 0.968, 0.985, 1], [-0.125, 1, 1, 0], [-0.07, 1, 0.835, 0],
  [0.03, 1, 0.86, 0], [0.09, 0.98, 0.84, 1], [0.135, 0.865, 0.745, 1], [0.16, 0.665, 0.64, 1], [0.17, 0.45, 0.58, 1],
];
// x, y, place on the detailed ring (for the picture), place for the normal, on the bumper
const RP = [
  [0.87, 0, 1.5, 1.6, 1], [1, 0.15, 2.65, 2.7, 1], [1, 0.42, 4, 4, 1], [1, 0.42, 4, 7.6, 1],
  [0.915, 0.785, 9, 9, 0], [0.55, 0.99, 10.2, 10.2, 0],
];

function body() {
  const g = new Part("body"), nAt = shellNormals();
  const uAt = (t) => { const i = Math.floor(t); return U[i] + ((U[i + 1] ?? U[i]) - U[i]) * (t - i); };
  const row = ([x, y, t, tn, low], m) => ST.filter((s) => !low || s[3]).map(([z, fw, fh]) => {
    const n = nAt(tn, z);
    if (m < 0) n.x *= -1;
    const u = m > 0 ? uAt(t) : U[NR - 1] - uAt(t);
    return C(v3(m * x * HW * fw, Y0 + y * HT * fh, z), n, px(u, zp(z)));
  });
  const R = RP.map((r) => row(r, 1)), L = RP.map((r) => row(r, -1));
  [R, L].forEach((S) => { for (let k = 0; k < 5; k++) if (k !== 2) g.stitch(S[k], S[k + 1]); });
  g.stitch(R[5], L[5]);
  const down = v3(0, -1, 0);
  const flat = (S) => S[0].map(({ p }) => C(p, down, px(48 + p.x * 420, zp(p.z))));
  g.stitch(flat(L), flat(R));
  // end panels: one plain grey, as on the detailed model
  const [x0, y0, x1, y1] = RECT.cap, grey = px((x0 + x1) / 2, (y0 + y1) / 2);
  [0, 1].forEach((front) => {
    const end = (r) => r[front ? r.length - 1 : 0].p;
    const loop = [0, 1, 2, 4, 5].map((k) => end(R[k])).concat([5, 4, 2, 1, 0].map((k) => end(L[k])));
    g.poly(loop.map((p) => C(p, v3(0, 0, front ? 1 : -1), grey)));
  });
  return g;
}

// ---------- wheels: tread, outer bevel, one flat side with the hub painted on ----------
function wheel(s) {
  const g = new Part(s > 0 ? "wheel right" : "wheel left"), n = 12;
  const at = (r, h, i) => { const a = (i / n) * Math.PI * 2; return v3(s * (0.105 + h), 0.09 + r * Math.cos(a), -0.105 + r * Math.sin(a)); };
  const rad = (i, x) => { const a = (i / n) * Math.PI * 2; return v3(s * x, Math.cos(a), Math.sin(a)); };
  const band = (r0, h0, v0, r1, h1, v1, x) => {
    for (let i = 0; i < n; i++) {
      const c = (r, h, k, v) => C(at(r, h, k), rad(k, x), sw("tread", k / n, v));
      g.quad(c(r0, h0, i, v0), c(r1, h1, i, v1), c(r1, h1, i + 1, v1), c(r0, h0, i + 1, v0));
    }
  };
  band(0.086, 0, 0.2, 0.09, 0.029, 0.667, 0);
  band(0.09, 0.029, 0.68, 0.082, 0.035, 0.98, 1.3);
  const side = [];
  for (let i = 0; i < n; i++) { const p = at(0.082, 0.035, i); side.push(C(p, v3(s, 0, 0), face("wheel", 0.09, -s * (p.z + 0.105), p.y - 0.09))); }
  g.poly(side);
  // the back of the wheel where it hangs below the body
  g.poly([4, 5, 6, 7, 8].map((i) => C(at(0.086, 0, i), v3(-s, 0, 0), sw("dark", 0.2 + 0.1 * i % 0.6, 0.5))));
  return g;
}

// ---------- tubes in the x = 0 plane, mitred at every joint ----------
function tube(g, path, sec, key, { lean = 0, v0 = 0, v1 = 1, tear, cap }) {
  const P = path.map(([y, z]) => v3(0, y, z)), X = v3(1, 0, 0), n = sec.length, last = P.length - 1;
  const len = [0];
  for (let i = 1; i <= last; i++) len.push(len[i - 1] + P[i].distanceTo(P[i - 1]));
  const per = [0];
  for (let i = 0; i < n; i++) per.push(per[i] + Math.hypot(sec[(i + 1) % n][0] - sec[i][0], sec[(i + 1) % n][1] - sec[i][1]));
  const fn = sec.map(([x, y], i) => { const [a, b] = sec[(i + 1) % n], l = Math.hypot(a - x, b - y); return [(b - y) / l, -(a - x) / l]; });
  const cn = fn.map((f, i) => { const e = fn[(i + n - 1) % n], x = f[0] + e[0], y = f[1] + e[1], l = Math.hypot(x, y); return [x / l, y / l]; });
  const rings = P.map((p, k) => {
    const d0 = P[Math.max(k, 1)].clone().sub(P[Math.max(k, 1) - 1]).normalize();
    const d1 = P[Math.min(k, last - 1) + 1].clone().sub(P[Math.min(k, last - 1)]).normalize();
    const T = d0.clone().add(d1).normalize(), N = T.clone().cross(X), m = 1 / Math.max(0.8, T.dot(d1));
    return { T, N, p: sec.map(([x, y], i) => {
      const [f, sh] = tear && k === last ? tear[i] : [1, 0];
      return p.clone().addScaledVector(X, x * f).addScaledVector(N, y * f * m).addScaledVector(T, sh);
    }) };
  });
  const corner = (k, i, e) => {
    const j = (i + e) % n, r = rings[k];
    const x = cn[j][0] + (fn[i][0] - cn[j][0]) * lean, y = cn[j][1] + (fn[i][1] - cn[j][1]) * lean;
    const along = len[k] + (tear && k === last ? tear[j][1] : 0); // the ribs stay straight at the torn end
    return C(r.p[j], X.clone().multiplyScalar(x).addScaledVector(r.N, y), sw(key, per[i + e] / per[n], v0 + (v1 - v0) * along / (len[last] + (tear ? 0.004 : 0))));
  };
  for (let k = 0; k < last; k++)
    for (let i = 0; i < n; i++) g.quad(corner(k, i, 0), corner(k, i, 1), corner(k + 1, i, 1), corner(k + 1, i, 0));
  if (cap) g.poly(rings[last].p.map((p) => C(p, rings[last].T, sw(cap, 0.5, 0.5))));
  return g;
}

function hose() {
  const sec = [];
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; sec.push([0.0245 * Math.cos(a), 0.0268 * Math.sin(a)]); }
  return tube(new Part("hose"), [
    [0.09, 0.196], [0.094, 0.215], [0.11, 0.2275], [0.131, 0.2275], [0.166, 0.2], [0.194, 0.145], [0.2155, 0.078], [0.218, 0.048],
  ], sec, "hose", { v0: 0.045, cap: "dark", tear: [[0.95, 0.004], [0.84, -0.004], [1.02, 0.003], [0.9, -0.005], [1, 0.003], [0.88, -0.003]] });
}

function handle() {
  return tube(new Part("handle"), [
    [0.18, -0.0953], [0.2145, -0.0935], [0.2345, -0.0795], [0.2395, -0.055], [0.2395, -0.005], [0.2345, 0.0195], [0.2145, 0.0335], [0.18, 0.0353],
  ], [[0.0218, -0.003], [0.0125, 0.0103], [-0.0125, 0.0103], [-0.0218, -0.003], [0, -0.0113]], "cream", { lean: 0.2 });
}

function cord() {
  const r = 0.0074, sec = [45, 135, 225, 315].map((d) => [r * Math.cos(d * Math.PI / 180), r * Math.sin(d * Math.PI / 180)]);
  return tube(new Part("cord"), [
    [0.198, -0.188], [0.217, -0.2045], [0.231, -0.2068], [0.2418, -0.195], [0.2425, -0.173], [0.226, -0.142],
  ], sec, "cord", { lean: 0.25, cap: "cordEnd" });
}

function socket() {
  const g = new Part("hose socket"), n = 8;
  const at = (r, z, i) => v3(r * Math.cos(i * Math.PI / 4), 0.09 + r * Math.sin(i * Math.PI / 4), z);
  const c = (r, z, i, v) => C(at(r, z, i), v3(Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4), 0), sw("chrome", i / n, v));
  for (let i = 0; i < n; i++) g.quad(c(0.034, 0.169, i, 0), c(0.038, 0.198, i, 1), c(0.038, 0.198, i + 1, 1), c(0.034, 0.169, i + 1, 0));
  g.poly([...Array(n).keys()].map((i) => { const p = at(0.038, 0.198, i); return C(p, v3(0, 0, 1), face("mouth", 0.04, p.x, p.y - 0.09)); }));
  return g;
}

function roller() {
  const g = new Part("front roller");
  const q = [[-0.03, 0.037], [-0.0215, 0.0085], [0, 0], [0.0215, 0.0085], [0.03, 0.037]]; // z, y: only what hangs below the body
  const c = (k, x) => C(v3(x, q[k][1], 0.08 + q[k][0]), v3(0, q[k][1] - 0.03, q[k][0]), sw("dark", 0.5 + x * 12, k / 4));
  for (let k = 0; k < 4; k++) g.quad(c(k, -0.03), c(k + 1, -0.03), c(k + 1, 0.03), c(k, 0.03));
  [-1, 1].forEach((s) => g.poly(q.map(([z, y]) => C(v3(s * 0.03, y, 0.08 + z), v3(s, 0, 0), sw("dark", 0.5 + z * 12, y * 20)))));
  return g;
}

function button() {
  const g = new Part("button"), n = 8;
  const at = (r, y, i) => v3(0.04 + r * Math.cos(i * Math.PI / 4), y, -0.15 + r * Math.sin(i * Math.PI / 4));
  const c = (r, y, i, v) => C(at(r, y, i), v3(Math.cos(i * Math.PI / 4), 0.9, Math.sin(i * Math.PI / 4)), sw("accent", i / n, v));
  for (let i = 0; i < n; i++) g.quad(c(0.0205, 0.2115, i, 0), c(0.0165, 0.217, i, 0.5), c(0.0165, 0.217, i + 1, 0.5), c(0.0205, 0.2115, i + 1, 0));
  g.poly([...Array(n).keys()].map((i) => { const p = at(0.0165, 0.217, i); return C(p, v3(0, 1, 0), sw("accent", 0.5 + (p.x - 0.04) * 25, 0.5 + (p.z + 0.15) * 25)); }));
  return g;
}

export default function make(step) {
  if (step === "under") return null;
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.72, metalness: 0.05 });
  const grp = new THREE.Group();
  grp.name = "canister vacuum";
  [body(), wheel(1), wheel(-1), roller(), socket(), hose(), handle(), cord(), button()].forEach((p) => {
    const m = p.mesh(mat);
    m.position.z = -0.0177; // the detailed model's own centring, front to back
    grp.add(m);
  });
  return grp;
}
