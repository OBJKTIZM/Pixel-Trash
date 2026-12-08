import * as THREE from "three";

const SEG = 16;
const TEX = 512;
// atlas regions (canvas pixels)
const G = { x: 0, y: 0, w: 384, h: 224 };     // glass wrap
const B = { x: 0, y: 232, w: 256, h: 64 };    // band side wrap
const T = { x: 264, y: 232, w: 96, h: 96 };   // metal top, planar
const S = { x: 368, y: 232, w: 64, h: 64 };   // sludge

function rnd(seed) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function uvIn(r, u, t) {
  u = Math.min(0.99, Math.max(0.01, u));
  t = Math.min(0.99, Math.max(0.01, t));
  return [(r.x + u * r.w) / TEX, 1 - (r.y + (1 - t) * r.h) / TEX];
}
const planar = (x, z) => uvIn(T, 0.5 + x / 0.08, 0.5 - z / 0.08);

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const R = rnd(7);
  g.clearRect(0, 0, TEX, TEX);

  // ---- glass: pale aqua, clear, with embossing, grime, cracks
  g.fillStyle = "rgba(150,205,190,0.26)";
  g.fillRect(G.x, G.y, G.w, G.h);
  // darker, dirtier toward the base; dust band
  const gr = g.createLinearGradient(0, G.y + G.h, 0, G.y + G.h - 70);
  gr.addColorStop(0, "rgba(70,60,35,0.55)");
  gr.addColorStop(1, "rgba(70,60,35,0)");
  g.fillStyle = gr;
  g.fillRect(G.x, G.y + G.h - 70, G.w, 70);
  // grime speckle + vertical streaks
  for (let i = 0; i < 700; i++) {
    g.fillStyle = `rgba(${60 + R() * 40},${50 + R() * 30},30,${0.04 + R() * 0.12})`;
    const s = 1 + R() * 3;
    g.fillRect(G.x + R() * G.w, G.y + R() * G.h, s, s * (1 + R() * 5));
  }
  // thick ridges: base heel and shoulder ring (lighter, more opaque)
  g.fillStyle = "rgba(235,250,245,0.55)";
  const yb = (y) => G.y + G.h * (1 - y / 0.165);
  g.fillRect(G.x, yb(0.014), G.w, 3);
  g.fillRect(G.x, yb(0.118), G.w, 3);
  g.fillRect(G.x, yb(0.124), G.w, 2);
  // embossed lettering on the front (u = 0.5)
  const cx = G.x + G.w / 2;
  g.textAlign = "center";
  g.fillStyle = "rgba(240,252,248,0.7)";
  g.font = "bold 12px Georgia, serif";
  g.fillText("HOMESEAL", cx, yb(0.092));
  g.font = "bold 10px Georgia, serif";
  g.fillText("QUART", cx, yb(0.074));
  g.fillRect(cx - 24, yb(0.082), 48, 1.5);
  g.fillRect(cx - 18, yb(0.062), 36, 1.5);
  // measure ticks on the side
  g.font = "9px Georgia, serif";
  for (let k = 0; k < 4; k++) g.fillRect(cx + 70, yb(0.03 + k * 0.016), 10 + (k % 2) * 5, 1.5);
  // cracks near shoulder, side-front
  g.strokeStyle = "rgba(255,255,255,0.8)";
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(cx + 40, yb(0.126));
  g.lineTo(cx + 46, yb(0.112)); g.lineTo(cx + 41, yb(0.101)); g.lineTo(cx + 48, yb(0.09));
  g.moveTo(cx + 46, yb(0.112)); g.lineTo(cx + 56, yb(0.108));
  g.stroke();
  // drip marks of old contents down one side
  g.fillStyle = "rgba(80,50,20,0.22)";
  for (let i = 0; i < 5; i++) g.fillRect(G.x + 40 + i * 9 + R() * 4, G.y + 30, 3, 60 + R() * 90);

  // ---- metal band side: knurled, rusty
  g.fillStyle = "#aeb0a8";
  g.fillRect(B.x, B.y, B.w, B.h);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = i % 2 ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.28)";
    g.fillRect(B.x + (i * B.w) / 40, B.y, B.w / 80 + 1, B.h);
  }
  const rust = (reg, n, big) => {
    for (let i = 0; i < n; i++) {
      const x = reg.x + R() * reg.w, y = reg.y + R() * reg.h;
      const rr = big * (0.3 + R());
      const gg = g.createRadialGradient(x, y, 0, x, y, rr);
      gg.addColorStop(0, `rgba(${120 + R() * 40},${55 + R() * 20},25,0.85)`);
      gg.addColorStop(1, "rgba(120,60,25,0)");
      g.fillStyle = gg;
      g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
  };
  g.save();
  g.beginPath(); g.rect(B.x, B.y, B.w, B.h); g.clip();
  rust(B, 12, 11);
  g.fillStyle = "rgba(90,45,20,0.4)"; g.fillRect(B.x, B.y + B.h - 4, B.w, 4);  // heavy rust at lower rim
  g.fillStyle = "rgba(40,35,30,0.35)"; g.fillRect(B.x, B.y, B.w, 4);
  g.restore();

  // ---- metal top (band annulus + lid): grey, ringed stamp, rust
  g.fillStyle = "#b4b5ac";
  g.fillRect(T.x, T.y, T.w, T.h);
  g.strokeStyle = "rgba(60,60,55,0.7)"; g.lineWidth = 2;
  g.beginPath(); g.arc(T.x + T.w / 2, T.y + T.h / 2, 0.0235 / 0.08 * T.w, 0, 7); g.stroke();
  g.strokeStyle = "rgba(230,230,220,0.5)"; g.lineWidth = 1;
  g.beginPath(); g.arc(T.x + T.w / 2, T.y + T.h / 2, 0.0185 / 0.08 * T.w, 0, 7); g.stroke();
  g.save();
  g.beginPath(); g.rect(T.x, T.y, T.w, T.h); g.clip();
  rust(T, 6, 10);
  g.restore();

  // ---- sludge
  g.fillStyle = "#3a2d1b";
  g.fillRect(S.x, S.y, S.w, S.h);
  for (let i = 0; i < 80; i++) {
    g.fillStyle = `rgba(${60 + R() * 50},${45 + R() * 30},20,0.5)`;
    g.fillRect(S.x + R() * S.w, S.y + R() * S.h, 4, 4);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Lathe with per-point hard edges. pts: {r,y,hard,reg,reg2}; profile direction gives the normal side.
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
    if (k === 0) rings.push({ p, n: ns[0], link: true, reg: p.reg });
    else if (k === pts.length - 1) rings.push({ p, n: ns[k - 1], link: false, reg: p.reg });
    else if (p.hard) {
      rings.push({ p, n: ns[k - 1], link: false, reg: p.reg });
      rings.push({ p, n: ns[k], link: true, reg: p.reg2 || p.reg });
    } else rings.push({ p, n: avg(ns[k - 1], ns[k]), link: true, reg: p.reg });
  });
  const pos = [], nor = [], uv = [], idx = [];
  rings.forEach((rg) => {
    for (let i = 0; i <= SEG; i++) {
      const th = (i / SEG) * Math.PI * 2 - Math.PI; // i = SEG/2 is the front (+Z)
      const s = Math.sin(th), co = Math.cos(th);
      const x = rg.p.r * s, z = rg.p.r * co;
      pos.push(x, rg.p.y, z);
      nor.push(rg.n[0] * s, rg.n[1], rg.n[0] * co);
      uv.push(...uvf(rg.reg, i / SEG, rg.p.y, x, z));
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

function cap(y, r, up, uvf, jitter) {
  const pos = [0, y + (jitter ? jitter(-1) : 0), 0], nor = [0, up ? 1 : -1, 0], uv = [...uvf(0, 0)], idx = [];
  for (let i = 0; i <= SEG; i++) {
    const th = (i / SEG) * Math.PI * 2 - Math.PI;
    const x = r * Math.sin(th), z = r * Math.cos(th);
    pos.push(x, y + (jitter ? jitter(i % SEG) : 0), z);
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

  // ---- glass body
  const glassPts = [
    { r: 0.038, y: 0.0 },
    { r: 0.0445, y: 0.006 },
    { r: 0.045, y: 0.022 },
    { r: 0.045, y: 0.118 },
    { r: 0.0415, y: 0.131 },
    { r: 0.0355, y: 0.146 },
    { r: 0.0345, y: 0.162 },
  ];
  const glassUV = (reg, u, y) => uvIn(G, u, y / 0.165);
  const glassGeo = merge([
    lathe(glassPts, glassUV),
    cap(0.0, 0.038, false, (x, z) => uvIn(G, 0.5 + x * 6, 0.02)),
  ]);
  const glassMat = new THREE.MeshStandardMaterial({
    map: tex, transparent: true, roughness: 0.12, metalness: 0.0,
    side: THREE.DoubleSide, depthWrite: false,
  });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.renderOrder = 2;

  // ---- dried sludge left in the bottom
  const R = rnd(3);
  const jit = [0, 0.004, 0.0015, 0.005, 0.002, 0.0035, 0, 0.0045, 0.001, 0.004, 0.0025, 0.0035, 0.0005, 0.005, 0.002, 0.003];
  const sludgeGeo = merge([
    lathe(
      [{ r: 0.0425, y: 0.004, reg: "S" }, { r: 0.0425, y: 0.03, reg: "S" }],
      () => uvIn(S, 0.5, 0.5)
    ),
    cap(0.03, 0.0425, true, () => uvIn(S, 0.5, 0.5), (i) => (i < 0 ? 0.004 : jit[i])),
  ]);
  const sludgeMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0 });
  const sludge = new THREE.Mesh(sludgeGeo, sludgeMat);
  sludge.renderOrder = 1;

  // ---- screw band + lid (one metal mesh), sitting a little crooked
  const bandUV = (reg, u, y, x, z) => (reg === "B" ? uvIn(B, u, (y - 0.146) / 0.0245) : planar(x, z));
  const bandGeo = merge([
    lathe(
      [
        { r: 0.0392, y: 0.0, reg: "B" },
        { r: 0.0392, y: 0.0205, reg: "B" },
        { r: 0.0372, y: 0.0245, hard: true, reg: "B", reg2: "T" },
        { r: 0.0300, y: 0.0245, hard: true, reg: "T" },
        { r: 0.0300, y: 0.0225, reg: "T" },
      ],
      bandUV
    ),
    cap(0.0225, 0.0299, true, (x, z) => planar(x, z)),
  ]);
  bandGeo.translate(0, 0.146, 0);
  const metalMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.55 });
  const band = new THREE.Mesh(bandGeo, metalMat);
  const bandGroup = new THREE.Group();
  bandGroup.add(band);
  bandGroup.position.set(0, 0.0015, 0);
  bandGroup.rotation.set(0.045, 0, 0.03);   // cross-threaded, a little lifted

  group.add(glass, sludge, bandGroup);
  return group;
}
