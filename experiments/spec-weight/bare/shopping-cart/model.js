import * as THREE from "three";

// Abandoned shopping cart, real size in metres. Y up, +Z is the basket's nose, handle at -Z.
// One 1024 canvas atlas: wire mesh (alpha-cut), zinc/rust bars, rubber, wheel face,
// red grip, plaque, bag plastic. Two materials share it (metal, plastic).

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const AT = 1024;
const REG = {
  wire: [0, 0, 1024, 640],
  metal: [0, 640, 512, 768],
  rubber: [512, 640, 640, 768],
  wheel: [640, 640, 768, 768],
  grip: [768, 640, 896, 768],
  plaque: [896, 640, 1024, 768],
  rust: [0, 768, 512, 896],
  bag: [512, 768, 1024, 1024],
};

function makeAtlas() {
  const c = document.createElement("canvas");
  c.width = c.height = AT;
  const g = c.getContext("2d");
  const r = rng(11);
  const blot = (x0, y0, x1, y1, n, cols, rmin, rmax, alpha) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[Math.floor(r() * cols.length)];
      g.globalAlpha = alpha * (0.4 + r() * 0.6);
      g.beginPath();
      g.arc(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), rmin + r() * (rmax - rmin), 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  };

  // --- wire mesh: only the wires are opaque
  g.save();
  g.beginPath();
  g.rect(0, 0, 1024, 640);
  g.clip();
  g.fillStyle = "#9da1a3";
  for (let y = 0; y < 640; y += 64) g.fillRect(0, y - 4.5, 1024, 9);
  for (let x = 0; x < 1024; x += 64) g.fillRect(x - 3.5, 0, 7, 640);
  g.globalCompositeOperation = "source-atop";
  blot(0, 0, 1024, 640, 260, ["#7a4524", "#9a5a2a", "#5d3620", "#b06d34"], 3, 15, 0.7);
  blot(0, 0, 1024, 640, 120, ["#3a3631", "#4a443c"], 4, 12, 0.45);
  for (let y = 0; y < 640; y += 64)
    for (let x = 0; x < 1024; x += 64) {
      g.fillStyle = "rgba(30,25,20,0.35)";
      g.beginPath();
      g.arc(x, y, 7, 0, 7);
      g.fill();
    }
  g.restore();
  g.globalCompositeOperation = "source-over";

  const fillReg = (k, base) => {
    const [x0, y0, x1, y1] = REG[k];
    g.fillStyle = base;
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
  };

  // --- clean-ish zinc bar, streaks along its length (down the region)
  fillReg("metal", "#979b9d");
  for (let i = 0; i < 160; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)";
    g.fillRect(REG.metal[0] + r() * 512, REG.metal[1], 1 + r() * 3, 128);
  }
  blot(0, 640, 512, 768, 40, ["#7a4524", "#9a5a2a"], 3, 12, 0.55);
  blot(0, 640, 512, 768, 25, ["#3a3631"], 4, 12, 0.35);

  // --- heavy rust chassis
  fillReg("rust", "#7e7370");
  for (let i = 0; i < 160; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.14)";
    g.fillRect(REG.rust[0] + r() * 512, REG.rust[1], 1 + r() * 3, 128);
  }
  blot(0, 768, 512, 896, 140, ["#7a4524", "#9a5a2a", "#5d3620", "#a8642c"], 4, 20, 0.7);
  blot(0, 768, 512, 896, 40, ["#2e2a26"], 4, 14, 0.4);

  // --- tire rubber
  fillReg("rubber", "#222222");
  for (let i = 0; i < 200; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.3)";
    g.fillRect(512 + r() * 128, 640 + r() * 128, 1 + r() * 4, 1 + r() * 4);
  }

  // --- wheel face (cap UV is a disc): dark sidewall ring, grey rim, hub
  {
    const cx = 704, cy = 704;
    g.fillStyle = "#26262a";
    g.fillRect(640, 640, 128, 128);
    g.fillStyle = "#1c1c1c";
    g.beginPath(); g.arc(cx, cy, 58, 0, 7); g.fill();
    g.fillStyle = "#7d8186";
    g.beginPath(); g.arc(cx, cy, 42, 0, 7); g.fill();
    g.fillStyle = "#5c6065";
    g.beginPath(); g.arc(cx, cy, 30, 0, 7); g.fill();
    g.strokeStyle = "#8c9094";
    g.lineWidth = 7;
    for (let k = 0; k < 6; k++) {
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(k * 1.047) * 40, cy + Math.sin(k * 1.047) * 40);
      g.stroke();
    }
    g.fillStyle = "#3a3d40";
    g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill();
    blot(646, 646, 762, 762, 30, ["#6b4a30", "#3d3a36"], 2, 6, 0.4);
  }

  // --- red grip with scuffs and a pale band in the middle
  fillReg("grip", "#a42f26");
  g.fillStyle = "#c9c1b0";
  g.fillRect(768, 696, 128, 18);
  g.fillStyle = "rgba(0,0,0,0.25)";
  for (let i = 0; i < 70; i++) g.fillRect(768 + r() * 128, 640 + r() * 128, 1 + r() * 8, 1 + r() * 2);
  blot(768, 640, 896, 768, 40, ["#6d1c17", "#c46a52", "#4b4540"], 2, 8, 0.4);

  // --- plaque: cream plate with red stripe and unreadable faded marks
  fillReg("plaque", "#cfc6ae");
  g.fillStyle = "#a42f26";
  g.fillRect(896, 664, 128, 22);
  g.fillStyle = "rgba(40,35,30,0.7)";
  for (let k = 0; k < 4; k++) g.fillRect(906 + k * 6, 700, 4, 40);
  g.fillRect(940, 710, 60, 5);
  g.fillRect(940, 724, 44, 5);
  blot(896, 640, 1024, 768, 40, ["#7a6a50", "#3d3a36", "#8a4a2a"], 3, 10, 0.4);

  // --- bag plastic: pale blue-grey, creases, grime, a faded stripe
  fillReg("bag", "#b9c4cb");
  g.fillStyle = "#4f7da6";
  g.fillRect(512, 830, 512, 28);
  blot(512, 768, 1024, 1024, 60, ["#8d9aa3", "#d5dde2", "#6f7b82"], 6, 36, 0.35);
  g.strokeStyle = "rgba(60,70,80,0.35)";
  g.lineWidth = 2;
  for (let i = 0; i < 40; i++) {
    g.beginPath();
    const x = 512 + r() * 512, y = 768 + r() * 256;
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * 90, y + (r() - 0.5) * 90);
    g.stroke();
  }
  blot(512, 768, 1024, 1024, 30, ["#5b4a38", "#3f3b36"], 6, 22, 0.35);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

class MeshBuilder {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.i = [];
  }
  v(p, n, uv) {
    this.p.push(p.x, p.y, p.z);
    this.n.push(n.x, n.y, n.z);
    this.u.push(uv[0], uv[1]);
    return this.p.length / 3 - 1;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i);
    return g;
  }
  get tris() {
    return this.i.length / 3;
  }
}

// UV inside a region, fractions a (across) and b (down), inset to avoid bleeding
function ruv(reg, a, b) {
  const [x0, y0, x1, y1] = REG[reg];
  const x = x0 + 6 + a * (x1 - x0 - 12);
  const y = y0 + 6 + b * (y1 - y0 - 12);
  return [x / AT, 1 - y / AT];
}
// UV from absolute atlas pixels
function puv(x, y) {
  return [x / AT, 1 - y / AT];
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const XA = V(1, 0, 0);

// Prism between two points. sides >= 3; optional caps; side/cap regions.
function bar(B, p0, p1, r, sides, reg, o = {}) {
  const d = new THREE.Vector3().subVectors(p1, p0).normalize();
  const ref = Math.abs(d.y) < 0.9 ? UP : XA;
  const u = new THREE.Vector3().crossVectors(d, ref).normalize();
  const w = new THREE.Vector3().crossVectors(d, u).normalize();
  const rot = o.rot ?? 0;
  const r1 = o.r1 ?? r;
  const base = B.p.length / 3;
  const ring = [];
  for (let k = 0; k <= sides; k++) {
    const a = (2 * Math.PI * k) / sides + rot;
    ring.push(u.clone().multiplyScalar(Math.cos(a)).add(w.clone().multiplyScalar(Math.sin(a))));
  }
  for (let k = 0; k <= sides; k++) {
    const n = ring[k];
    B.v(p0.clone().addScaledVector(n, r), n, ruv(reg, k / sides, 0));
    B.v(p1.clone().addScaledVector(n, r1), n, ruv(reg, k / sides, 1));
  }
  for (let k = 0; k < sides; k++) {
    const a = base + 2 * k, b = a + 1, c = a + 2, e = a + 3;
    B.i.push(a, c, b, c, e, b);
  }
  if (o.caps) {
    const creg = o.capReg ?? reg;
    const cap = (p, rr, nrm, flip) => {
      const c0 = B.v(p, nrm, ruv(creg, 0.5, 0.5));
      const ids = [];
      for (let k = 0; k <= sides; k++) {
        const a = (2 * Math.PI * k) / sides + rot;
        ids.push(B.v(p.clone().addScaledVector(ring[k], rr), nrm, ruv(creg, 0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a))));
      }
      for (let k = 0; k < sides; k++) flip ? B.i.push(c0, ids[k + 1], ids[k]) : B.i.push(c0, ids[k], ids[k + 1]);
    };
    cap(p1, r1, d.clone(), false);
    cap(p0, r, d.clone().negate(), true);
  }
}

// Polyline of bars
function chain(B, pts, r, sides, reg, o) {
  for (let i = 0; i < pts.length - 1; i++) bar(B, pts[i], pts[i + 1], r, sides, reg, o);
}

// Planar quad/tri with given 3D points and UV pairs
function poly(B, pts, uvs) {
  const n = new THREE.Vector3()
    .crossVectors(new THREE.Vector3().subVectors(pts[1], pts[0]), new THREE.Vector3().subVectors(pts[2], pts[0]))
    .normalize();
  const ids = pts.map((p, k) => B.v(p, n, uvs[k]));
  for (let k = 1; k < pts.length - 1; k++) B.i.push(ids[0], ids[k], ids[k + 1]);
}

// wire-mesh panel; uv chosen by projection ("zy", "xy", "xz")
function wirePanel(B, pts, proj) {
  const f = {
    zy: (p) => puv((p.z + 0.4) * 1000, (0.95 - p.y) * 1000),
    xy: (p) => puv((p.x + 0.5) * 1000, (0.95 - p.y) * 1000),
    xz: (p) => puv((p.x + 0.5) * 1000, (0.32 - p.z) * 1000),
  }[proj];
  poly(B, pts, pts.map(f));
}

export default function make() {
  const tex = makeAtlas();
  const metalMat = new THREE.MeshStandardMaterial({
    map: tex, alphaTest: 0.4, alphaToCoverage: true, side: THREE.DoubleSide, metalness: 0.55, roughness: 0.5,
  });
  const plasticMat = new THREE.MeshStandardMaterial({
    map: tex, side: THREE.DoubleSide, metalness: 0.0, roughness: 0.85,
  });
  const M = new MeshBuilder(); // metal, zinc/wire
  const P = new MeshBuilder(); // plastic, rubber

  // ---------- basket geometry
  const yT = 0.92, yB = 0.42;
  const corner = (t, sx, sz) => {
    const x = sx * (0.19 + t * 0.095);
    const z = sz > 0 ? 0.3 + t * 0.2 : -0.26 - t * 0.04;
    return V(x, yB + t * (yT - yB), z);
  };
  const bRL = corner(0, -1, -1), bRR = corner(0, 1, -1), bFL = corner(0, -1, 1), bFR = corner(0, 1, 1);
  const tRL = corner(1, -1, -1), tRR = corner(1, 1, -1), tFL = corner(1, -1, 1), tFR = corner(1, 1, 1);
  const mid = (a, b) => a.clone().add(b).multiplyScalar(0.5);

  // dent in the right top rim
  const dent = V(-0.03, -0.065, 0.0);
  const tMidR = mid(tRR, tFR).add(dent);
  const bMidR = mid(bRR, bFR);

  // wire panels
  wirePanel(M, [bFL, bRL, tRL, tFL], "zy");
  wirePanel(M, [bRR, bMidR, tMidR, tRR], "zy");
  wirePanel(M, [bMidR, bFR, tFR, tMidR], "zy");
  wirePanel(M, [bFL, bFR, tFR, tFL], "xy");
  wirePanel(M, [bRL, bRR, bFR, bFL], "xz");

  // top rim (thicker), with dented right side
  const rimR = 0.0105;
  bar(M, tRL, tFL, rimR, 6, "metal");
  bar(M, tFL, tFR, rimR, 6, "metal");
  bar(M, tRL, tRR, rimR, 6, "metal");
  chain(M, [tRR, tMidR, tFR], rimR, 6, "metal");
  // mid rails
  const midRail = (sx, sz) => corner(0.5, sx, sz);
  bar(M, midRail(-1, 1), midRail(1, 1), 0.006, 4, "metal", { rot: Math.PI / 4 });
  bar(M, midRail(-1, -1), midRail(-1, 1), 0.006, 4, "metal", { rot: Math.PI / 4 });
  chain(M, [midRail(1, -1), mid(midRail(1, -1), midRail(1, 1)).add(dent.clone().multiplyScalar(0.4)), midRail(1, 1)], 0.006, 4, "metal", { rot: Math.PI / 4 });
  // corner posts
  bar(M, bFL, tFL, 0.008, 4, "metal", { rot: Math.PI / 4 });
  bar(M, bFR, tFR, 0.008, 4, "metal", { rot: Math.PI / 4 });
  bar(M, bRL, tRL, 0.008, 4, "metal", { rot: Math.PI / 4 });
  bar(M, bRR, tRR, 0.008, 4, "metal", { rot: Math.PI / 4 });
  // bottom rim
  bar(M, bFL, bFR, 0.008, 4, "metal", { rot: Math.PI / 4 });
  bar(M, bRL, bFL, 0.008, 4, "metal", { rot: Math.PI / 4 });
  bar(M, bRR, bFR, 0.008, 4, "metal", { rot: Math.PI / 4 });
  bar(M, bRL, bRR, 0.008, 4, "metal", { rot: Math.PI / 4 });
  // floor runners
  bar(M, V(-0.07, yB - 0.004, -0.27), V(-0.07, yB - 0.004, 0.31), 0.006, 4, "metal", { rot: Math.PI / 4 });
  bar(M, V(0.07, yB - 0.004, -0.27), V(0.07, yB - 0.004, 0.31), 0.006, 4, "metal", { rot: Math.PI / 4 });

  // ---------- rear gate, swung open inward
  {
    const th = (40 * Math.PI) / 180;
    const L = 0.47;
    const dir = V(0, -Math.cos(th), Math.sin(th));
    const topY = yT - 0.006, topZ = -0.298;
    const gt0 = V(-0.262, topY, topZ), gt1 = V(0.262, topY, topZ);
    const gb0 = gt0.clone().addScaledVector(dir, L).add(V(0.055, 0, 0));
    const gb1 = gt1.clone().addScaledVector(dir, L).add(V(-0.055, 0, 0));
    const f = (p) => puv((p.x + 0.5) * 1000, 40 + p.clone().sub(gt0).dot(dir) * 1000);
    poly(M, [gb0, gb1, gt1, gt0], [gb0, gb1, gt1, gt0].map(f));
    bar(M, gt0, gb0, 0.0075, 4, "metal", { rot: Math.PI / 4 });
    bar(M, gt1, gb1, 0.0075, 4, "metal", { rot: Math.PI / 4 });
    bar(M, gb0, gb1, 0.0075, 4, "metal", { rot: Math.PI / 4 });
    bar(M, gt0, gt1, 0.0065, 4, "metal", { rot: Math.PI / 4 }); // hinge pin
  }

  // ---------- chassis
  const yF = 0.19;
  const fr = 0.0105;
  bar(M, V(-0.2, yF, -0.4), V(-0.2, yF, 0.42), fr, 6, "rust");
  bar(M, V(0.2, yF, -0.4), V(0.2, yF, 0.42), fr, 6, "rust");
  bar(M, V(-0.2, yF, 0.42), V(0.2, yF, 0.42), fr, 6, "rust");
  bar(M, V(-0.2, yF, -0.4), V(0.2, yF, -0.4), fr, 6, "rust");
  bar(M, V(-0.2, yF, 0.0), V(0.2, yF, 0.0), 0.008, 4, "rust", { rot: Math.PI / 4 });
  // supports up to the basket
  bar(M, V(-0.2, yF, -0.29), bRL, 0.008, 4, "rust", { rot: Math.PI / 4 });
  bar(M, V(0.2, yF, -0.29), bRR, 0.008, 4, "rust", { rot: Math.PI / 4 });
  bar(M, V(-0.2, yF, 0.4), bFL, 0.008, 4, "rust", { rot: Math.PI / 4 });
  bar(M, V(0.2, yF, 0.4), bFR, 0.008, 4, "rust", { rot: Math.PI / 4 });
  bar(M, V(-0.2, yF, 0.04), V(-0.2, yB, 0.03), 0.007, 4, "rust", { rot: Math.PI / 4 });
  bar(M, V(0.2, yF, 0.04), V(0.2, yB, 0.03), 0.007, 4, "rust", { rot: Math.PI / 4 });
  // lower tray slats; the middle one sags, one is gone
  for (const x of [-0.14, -0.07, 0.07, 0.14]) bar(M, V(x, yF + 0.002, -0.38), V(x, yF + 0.002, 0.41), 0.005, 4, "metal", { rot: Math.PI / 4 });
  chain(M, [V(0, yF + 0.002, -0.38), V(0, yF - 0.028, -0.02), V(0, yF + 0.002, 0.41)], 0.005, 4, "metal", { rot: Math.PI / 4 });

  // ---------- handle frame
  const hz = -0.43;
  for (const sx of [-1, 1]) {
    chain(M, [V(sx * 0.2, yF, -0.4), V(sx * 0.255, 0.74, -0.415), V(sx * 0.285, 0.99, hz)], 0.0105, 6, "metal");
    // arm to the gate hinge
    bar(M, V(sx * 0.272, 0.9, -0.416), V(sx * 0.285, yT, -0.3), 0.0075, 4, "metal", { rot: Math.PI / 4 });
  }
  bar(M, V(-0.285, 0.99, hz), V(-0.19, 0.99, hz), 0.0115, 6, "metal");
  bar(M, V(0.19, 0.99, hz), V(0.285, 0.99, hz), 0.0115, 6, "metal");
  bar(P, V(-0.19, 0.99, hz), V(0.19, 0.99, hz), 0.0185, 8, "grip", { caps: true });
  // brace under handle
  bar(M, V(-0.255, 0.74, -0.415), V(0.255, 0.74, -0.415), 0.0075, 4, "metal", { rot: Math.PI / 4 });

  // plaque on the front rim
  {
    const pz = tFR.z + 0.003;
    const a = V(-0.07, 0.905, 0.512), b = V(0.07, 0.905, 0.512), c = V(0.07, 0.845, 0.504), d = V(-0.07, 0.845, 0.504);
    poly(P, [d, c, b, a], [puv(904, 764), puv(1020, 764), puv(1020, 644), puv(904, 644)]);
    // keep the plate in front of the panel; thin standoff post
    void pz;
  }

  // ---------- wheels
  const wheel = (cx, cz, ang, camber = 0, label = "") => {
    const ax = V(Math.cos(ang), 0, Math.sin(ang));
    const perp = V(-Math.sin(ang), 0, Math.cos(ang));
    const wc = V(cx, 0.07, cz).addScaledVector(perp, -0.012);
    const w = 0.032;
    const axis = ax.clone();
    axis.y = Math.sin(camber);
    axis.normalize();
    bar(P, wc.clone().addScaledVector(axis, -w / 2), wc.clone().addScaledVector(axis, w / 2), 0.07, 10, "rubber", { caps: true, capReg: "wheel" });
    const top = V(cx, yF - 0.012, cz);
    bar(M, top, V(cx, yF - 0.02, cz), 0.03, 6, "rust", { caps: true });
    for (const s of [-1, 1]) {
      const fx = wc.clone().addScaledVector(axis, s * 0.026);
      bar(M, V(cx, yF - 0.02, cz).addScaledVector(ax, s * 0.026), fx, 0.0065, 4, "rust", { rot: Math.PI / 4 });
    }
    bar(M, wc.clone().addScaledVector(axis, -0.032), wc.clone().addScaledVector(axis, 0.032), 0.006, 4, "metal", { rot: Math.PI / 4 });
    void label;
  };
  wheel(-0.2, 0.4, 0, 0.09); // front left, bent axle
  wheel(0.2, 0.4, 0.05);
  wheel(-0.2, -0.37, 0.0);
  wheel(0.2, -0.37, (58 * Math.PI) / 180); // swivelled sideways

  // ---------- caught bag over the left rim, front half
  {
    const zs = [0.05, 0.14, 0.23, 0.31];
    const outer = [
      V(-0.3, 0.745, 0.04), V(-0.31, 0.7, 0.13), V(-0.303, 0.79, 0.22), V(-0.31, 0.66, 0.3),
    ];
    const outTop = zs.map((z) => V(-0.299, 0.925, z));
    const inTop = zs.map((z) => V(-0.256, 0.935, z));
    const inner = [V(-0.236, 0.8, 0.06), V(-0.24, 0.76, 0.14), V(-0.235, 0.84, 0.22), V(-0.24, 0.74, 0.31)];
    const strip = (rowA, rowB, flipV) => {
      for (let k = 0; k < 3; k++) {
        const u0 = k / 3, u1 = (k + 1) / 3;
        const va = flipV ? 0.5 : 0.0, vb = flipV ? 1.0 : 0.5;
        poly(P, [rowA[k], rowA[k + 1], rowB[k + 1], rowB[k]], [ruv("bag", u0, va), ruv("bag", u1, va), ruv("bag", u1, vb), ruv("bag", u0, vb)]);
      }
    };
    strip(outTop, outer, false);
    strip(outTop, inTop, true);
    strip(inTop, inner, true);
  }

  // ---------- assemble and ground
  const group = new THREE.Group();
  group.name = "shopping-cart";
  const mm = new THREE.Mesh(M.geometry(), metalMat);
  mm.name = "cart-metal";
  const pm = new THREE.Mesh(P.geometry(), plasticMat);
  pm.name = "cart-plastic";
  group.add(mm, pm);

  const box = new THREE.Box3().setFromObject(group);
  const c = box.getCenter(new THREE.Vector3());
  mm.position.set(-c.x, -box.min.y, -c.z);
  pm.position.copy(mm.position);
  return group;
}
