import * as THREE from "three";

const SEG = 18;
const TEX = 512;
// atlas regions (canvas pixels)
const G = { x: 0, y: 0, w: 384, h: 224 };     // glass wrap
const B = { x: 0, y: 232, w: 256, h: 64 };    // band side wrap
const T = { x: 264, y: 232, w: 96, h: 96 };   // lid, planar
const S = { x: 368, y: 232, w: 64, h: 64 };   // dried residue
const GH = 0.152;                              // glass height

function rnd(seed) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function uvIn(r, u, t) {
  u = Math.min(0.99, Math.max(0.01, u));
  t = Math.min(0.99, Math.max(0.01, t));
  return [(r.x + u * r.w) / TEX, 1 - (r.y + (1 - t) * r.h) / TEX];
}
const planar = (x, z) => uvIn(T, 0.5 + x / 0.07, 0.5 - z / 0.07);

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const R = rnd(11);
  g.clearRect(0, 0, TEX, TEX);
  const yb = (y) => G.y + G.h * (1 - y / GH);
  const gx = (u) => G.x + G.w * u;

  // ---- glass: pale aqua, mostly clear
  g.fillStyle = "rgba(140,200,185,0.24)";
  g.fillRect(G.x, G.y, G.w, G.h);
  // thick glass at the base
  g.fillStyle = "rgba(150,205,190,0.55)";
  g.fillRect(G.x, yb(0.008), G.w, yb(0) - yb(0.008));
  // dusty film toward the base
  const gr = g.createLinearGradient(0, yb(0), 0, yb(0.05));
  gr.addColorStop(0, "rgba(95,80,50,0.35)");
  gr.addColorStop(1, "rgba(95,80,50,0)");
  g.fillStyle = gr;
  g.fillRect(G.x, yb(0.05), G.w, yb(0) - yb(0.05));
  // fine grime speckle
  for (let i = 0; i < 420; i++) {
    g.fillStyle = `rgba(${70 + R() * 40},${60 + R() * 30},40,${0.03 + R() * 0.09})`;
    const s = 1 + R() * 2.5;
    g.fillRect(G.x + R() * G.w, G.y + R() * G.h, s, s * (1 + R() * 3));
  }
  // old dried drips from the neck down one side
  g.fillStyle = "rgba(90,60,30,0.16)";
  for (let i = 0; i < 4; i++) g.fillRect(gx(0.62) + i * 8 + R() * 3, yb(0.13), 2.5, 40 + R() * 70);
  // thicker bands of glass: shoulder, neck ring
  g.fillStyle = "rgba(220,245,238,0.45)";
  g.fillRect(G.x, yb(0.1215), G.w, 3);
  g.fillRect(G.x, yb(0.1395), G.w, G.h * 0.006);
  g.fillStyle = "rgba(160,205,192,0.5)";
  g.fillRect(G.x, yb(0.1475), G.w, yb(0.1385) - yb(0.1475));
  // mould seams at the sides
  g.fillStyle = "rgba(235,250,245,0.3)";
  g.fillRect(gx(0.25) - 0.7, G.y, 1.5, G.h);
  g.fillRect(gx(0.75) - 0.7, G.y, 1.5, G.h);
  // painted reflection strips (fake window glints), front-left
  const hl = (u, w, a, y0, y1) => {
    const gg = g.createLinearGradient(0, yb(y1), 0, yb(y0));
    gg.addColorStop(0, "rgba(255,255,255,0)");
    gg.addColorStop(0.15, `rgba(255,255,255,${a})`);
    gg.addColorStop(0.85, `rgba(255,255,255,${a})`);
    gg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gg;
    g.fillRect(gx(u), yb(y1), w, yb(y0) - yb(y1));
  };
  hl(0.40, 9, 0.42, 0.014, 0.112);
  hl(0.425, 3, 0.35, 0.016, 0.105);
  hl(0.40, 4, 0.3, 0.123, 0.135);
  hl(0.60, 2, 0.18, 0.02, 0.1);
  // a few scratches
  g.strokeStyle = "rgba(255,255,255,0.28)";
  g.lineWidth = 1;
  g.beginPath();
  for (let i = 0; i < 6; i++) {
    const x = gx(0.45 + R() * 0.2), y = yb(0.03 + R() * 0.07);
    g.moveTo(x, y); g.lineTo(x + 6 + R() * 14, y + (R() - 0.5) * 8);
  }
  g.stroke();

  // ---- screw band side: ribbed zinc steel, rust at the foot
  g.fillStyle = "#a9aca6";
  g.fillRect(B.x, B.y, B.w, B.h);
  for (let i = 0; i < 72; i++) {
    g.fillStyle = i % 2 ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.26)";
    g.fillRect(B.x + (i * B.w) / 72, B.y + 8, B.w / 144 + 1, B.h - 14);
  }
  // smooth rolled bead at foot and a smooth flat at the top
  g.fillStyle = "#9b9e98";
  g.fillRect(B.x, B.y + B.h - 8, B.w, 8);
  g.fillStyle = "rgba(255,255,255,0.35)";
  g.fillRect(B.x, B.y + B.h - 6, B.w, 2);
  g.fillStyle = "#b4b6b0";
  g.fillRect(B.x, B.y, B.w, 8);
  const rust = (reg, n, big, a) => {
    for (let i = 0; i < n; i++) {
      const x = reg.x + R() * reg.w, y = reg.y + R() * reg.h;
      const rr = big * (0.3 + R());
      const gg = g.createRadialGradient(x, y, 0, x, y, rr);
      gg.addColorStop(0, `rgba(${125 + R() * 40},${58 + R() * 20},25,${a})`);
      gg.addColorStop(1, "rgba(120,60,25,0)");
      g.fillStyle = gg;
      g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
  };
  g.save();
  g.beginPath(); g.rect(B.x, B.y, B.w, B.h); g.clip();
  rust(B, 14, 10, 0.7);
  g.fillStyle = "rgba(95,48,22,0.4)";
  g.fillRect(B.x, B.y + B.h - 5, B.w, 5);
  g.restore();

  // ---- lid: silver, stamped rings, light rust
  g.fillStyle = "#bcbdb4";
  g.fillRect(T.x, T.y, T.w, T.h);
  const cx = T.x + T.w / 2, cy = T.y + T.h / 2, k = T.w / 0.07;
  g.strokeStyle = "rgba(70,70,64,0.65)"; g.lineWidth = 2;
  g.beginPath(); g.arc(cx, cy, 0.0265 * k, 0, 7); g.stroke();
  g.strokeStyle = "rgba(245,245,235,0.55)"; g.lineWidth = 1.5;
  g.beginPath(); g.arc(cx, cy, 0.0235 * k, 0, 7); g.stroke();
  g.strokeStyle = "rgba(80,80,74,0.35)"; g.lineWidth = 1;
  g.beginPath(); g.arc(cx, cy, 0.0135 * k, 0, 7); g.stroke();
  g.save();
  g.beginPath(); g.rect(T.x, T.y, T.w, T.h); g.clip();
  rust(T, 5, 9, 0.6);
  g.restore();

  // ---- dried residue
  g.fillStyle = "#3b2e1c";
  g.fillRect(S.x, S.y, S.w, S.h);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(${60 + R() * 50},${45 + R() * 30},20,0.5)`;
    g.fillRect(S.x + R() * S.w, S.y + R() * S.h, 4, 4);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Lathe from a profile. Points marked hard get two rings so the edge stays sharp.
function lathe(pts, uvf) {
  const ns = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const dr = pts[k + 1].r - pts[k].r, dy = pts[k + 1].y - pts[k].y;
    const l = Math.hypot(dr, dy);
    ns.push([dy / l, -dr / l]);
  }
  const rings = [];
  const avg = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
  pts.forEach((p, k) => {
    if (k === 0) rings.push({ p, n: ns[0], link: true });
    else if (k === pts.length - 1) rings.push({ p, n: ns[k - 1], link: false });
    else if (p.hard) {
      rings.push({ p, n: ns[k - 1], link: false });
      rings.push({ p, n: ns[k], link: true });
    } else rings.push({ p, n: avg(ns[k - 1], ns[k]), link: true });
  });
  const pos = [], nor = [], uv = [], idx = [];
  rings.forEach((rg) => {
    for (let i = 0; i <= SEG; i++) {
      const th = (i / SEG) * Math.PI * 2 - Math.PI; // i = SEG/2 is the front (+Z)
      const s = Math.sin(th), co = Math.cos(th);
      const x = rg.p.r * s, z = rg.p.r * co;
      pos.push(x, rg.p.y, z);
      nor.push(rg.n[0] * s, rg.n[1], rg.n[0] * co);
      uv.push(...uvf(rg.p, i / SEG, x, z));
    }
  });
  const W = SEG + 1;
  for (let j = 0; j < rings.length - 1; j++) {
    if (!rings[j].link) continue;
    for (let i = 0; i < SEG; i++) {
      const a = j * W + i, b = a + 1, c = (j + 1) * W + i, d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
  }
  return build(pos, nor, uv, idx);
}

function disc(y, r, up, uvf, lift) {
  const pos = [0, y + (lift || 0), 0], nor = [0, up ? 1 : -1, 0], uv = [...uvf(0, 0)], idx = [];
  for (let i = 0; i <= SEG; i++) {
    const th = (i / SEG) * Math.PI * 2 - Math.PI;
    const x = r * Math.sin(th), z = r * Math.cos(th);
    pos.push(x, y, z);
    nor.push(0, up ? 1 : -1, 0);
    uv.push(...uvf(x, z));
  }
  for (let i = 0; i < SEG; i++) up ? idx.push(0, i + 1, i + 2) : idx.push(0, i + 2, i + 1);
  return build(pos, nor, uv, idx);
}

function build(pos, nor, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function merge(list) {
  let off = 0;
  const pos = [], nor = [], uv = [], idx = [];
  for (const g of list) {
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
    uv.push(...g.attributes.uv.array);
    for (const i of g.index.array) idx.push(i + off);
    off += g.attributes.position.count;
  }
  return build(pos, nor, uv, idx);
}

export default function make() {
  const tex = makeTexture();
  const group = new THREE.Group();

  // ---- glass: heel, straight body, round shoulder, neck, lip ring under the band.
  // The glass stops inside the band, so nothing of it is in front of the metal.
  const glassPts = [
    { r: 0.039, y: 0.0 },
    { r: 0.0445, y: 0.005 },
    { r: 0.045, y: 0.016 },
    { r: 0.045, y: 0.106 },
    { r: 0.0405, y: 0.1215 },
    { r: 0.0345, y: 0.132 },
    { r: 0.0366, y: 0.1385 },
    { r: 0.0366, y: GH },
  ];
  const glassGeo = merge([
    lathe(glassPts, (p, u) => uvIn(G, u, p.y / GH)),
    disc(0.0, 0.039, false, (x, z) => uvIn(G, 0.5 + x * 6, 0.02)),
  ]);
  const glassMat = new THREE.MeshStandardMaterial({
    map: tex, transparent: true, roughness: 0.1, metalness: 0.0,
    side: THREE.DoubleSide, depthWrite: false,
  });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.renderOrder = 2;

  // ---- dried residue film on the floor of the jar
  const sludgeGeo = disc(0.0065, 0.0405, true, () => uvIn(S, 0.5, 0.5), 0.0025);
  const sludge = new THREE.Mesh(sludgeGeo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0 }));
  sludge.renderOrder = 1;

  // ---- screw band and flat lid: one solid metal piece, level and centred
  const BY0 = 0.1465, BY1 = 0.1685, BT = 0.1700, LY = 0.1665;
  const bandUV = (p, u, x, z) =>
    p.reg === "T" ? planar(x, z) : uvIn(B, u, p.reg === "flange" ? 0.97 : (p.y - BY0) / (BY1 - BY0));
  const bandGeo = merge([
    lathe([
      { r: 0.0375, y: 0.1520, reg: "flange" },
      { r: 0.0375, y: BY0, hard: true, reg: "flange" },
      { r: 0.0391, y: BY0, hard: true, reg: "side" },
      { r: 0.0391, y: BY1, hard: true, reg: "side" },
      { r: 0.0325, y: BT, hard: true, reg: "flange" },
      { r: 0.0325, y: LY, reg: "flange" },
    ], bandUV),
    disc(LY, 0.0325, true, (x, z) => planar(x, z)),
  ]);
  const metalMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.6 });
  const band = new THREE.Mesh(bandGeo, metalMat);

  group.add(glass, sludge, band);
  return group;
}
