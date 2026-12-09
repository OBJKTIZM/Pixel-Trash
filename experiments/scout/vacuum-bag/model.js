import * as THREE from "three";

// Vacuum bag: a full paper pillow, 300 x 230 x 70 mm, lying flat, card collar glued to the top.
const XS = [-150, -138, -100, -50, 0, 50, 100, 138, 150].map(v => v / 1000);
const FX = [0, 0.25, 0.8, 1, 1, 1, 0.8, 0.25, 0];
const ZS = [-115, -103, -60, 0, 60, 103, 115].map(v => v / 1000);
const FZ = [0, 0.25, 0.85, 1, 0.85, 0.25, 0];
const NX = XS.length - 1, NZ = ZS.length - 1;

function interp(xs, fs, x) {
  if (x <= xs[0]) return fs[0];
  for (let i = 0; i < xs.length - 1; i++) {
    if (x <= xs[i + 1]) { const t = (x - xs[i]) / (xs[i + 1] - xs[i]); const s = t * t * (3 - 2 * t); return fs[i] + (fs[i + 1] - fs[i]) * (0.5 * t + 0.5 * s); }
  }
  return fs[fs.length - 1];
}
const F = (x, z) => interp(XS, FX, x) * interp(ZS, FZ, z);
const topY = (x, z) => 0.0095 + F(x, z) * 0.0605;
const botY = (x, z) => 0.0075 - F(x, z) * 0.0075;

// atlas layout (px, 512 square): top (0,0,300,230), bottom (0,256,300,230), card (320,0,192,168), inside (320,200,192,56)
const A = 512;
const uvTop = (x, z) => [((x * 1000 + 150)) / A, 1 - ((z * 1000 + 115)) / A];
const uvBot = (x, z) => [((x * 1000 + 150)) / A, 1 - ((z * 1000 + 115) + 256) / A];

function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = A;
  const g = c.getContext("2d");
  const r = rng(7);
  g.fillStyle = "#6b6860"; g.fillRect(0, 0, A, A);

  function paper(x0, y0, w, h, top) {
    g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    g.fillStyle = "#b3aa92"; g.fillRect(x0, y0, w, h);
    // dust staining: many low-opacity grey dabs, heavier toward the middle bulge
    for (let i = 0; i < 700; i++) {
      const px = x0 + 12 + r() * (w - 24), py = y0 + 12 + r() * (h - 24);
      const d = 1 - Math.hypot((px - x0 - w / 2) / (w / 2), (py - y0 - h / 2) / (h / 2));
      g.globalAlpha = 0.07 + 0.08 * Math.max(0, d);
      g.fillStyle = r() < 0.7 ? "#7c7a76" : "#5e5b55";
      g.beginPath(); g.arc(px, py, 3 + r() * 14, 0, 7); g.fill();
    }
    // long creases that run along the bulge
    g.globalAlpha = 0.18; g.strokeStyle = "#4f4b44"; g.lineWidth = 1;
    for (let i = 0; i < 16; i++) {
      const yy = y0 + 24 + r() * (h - 48), xx = x0 + 20 + r() * (w - 80);
      g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + 30 + r() * 50, yy + (r() - 0.5) * 10); g.stroke();
    }
    // crimped seam border, 12 px: ridges across it
    g.globalAlpha = 1; g.fillStyle = "#a49a82";
    g.fillRect(x0, y0, w, 12); g.fillRect(x0, y0 + h - 12, w, 12); g.fillRect(x0, y0, 12, h); g.fillRect(x0 + w - 12, y0, 12, h);
    g.strokeStyle = "#6c6551"; g.globalAlpha = 0.8; g.lineWidth = 1;
    for (let i = 0; i < w; i += 3) { g.beginPath(); g.moveTo(x0 + i, y0); g.lineTo(x0 + i, y0 + 11); g.moveTo(x0 + i, y0 + h - 11); g.lineTo(x0 + i, y0 + h); g.stroke(); }
    for (let i = 0; i < h; i += 3) { g.beginPath(); g.moveTo(x0, y0 + i); g.lineTo(x0 + 11, y0 + i); g.moveTo(x0 + w - 11, y0 + i); g.lineTo(x0 + w, y0 + i); g.stroke(); }
    // grey dust smeared out of the split corner (+x, +z)
    g.globalAlpha = 0.18; g.fillStyle = "#58564f";
    for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(x0 + w - 8 - r() * 40, y0 + h - 8 - r() * 36, 2 + r() * 6, 0, 7); g.fill(); }
    // ragged torn edge
    g.globalAlpha = 0.9; g.strokeStyle = "#2f2d29"; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + w - 60, y0 + h - 3);
    for (let i = 1; i <= 9; i++) g.lineTo(x0 + w - 60 + i * 6, y0 + h - 3 - (i > 6 ? (i - 6) * 9 : 0) + (r() - 0.5) * 6);
    g.stroke();
    if (top) {
      // faded printing: invented name, a stripe, small ticks
      g.globalAlpha = 0.75; g.fillStyle = "#7a8c8a"; g.fillRect(x0 + 140, y0 + 60, 140, 30);
      g.globalAlpha = 0.85; g.fillStyle = "#ece4cf"; g.font = "bold 22px sans-serif"; g.fillText("SWIRLO", x0 + 153, y0 + 83);
      g.globalAlpha = 0.6; g.fillStyle = "#4a4640"; g.font = "bold 13px sans-serif"; g.fillText("DUST BAG  TYPE K", x0 + 142, y0 + 112);
      g.font = "10px sans-serif"; g.fillText("PAPER FILTER - 3 PACK", x0 + 142, y0 + 128);
      g.fillRect(x0 + 142, y0 + 150, 90, 2); g.fillRect(x0 + 142, y0 + 156, 60, 2);
      // punched hole under the card's hole: dark, dusty
      g.globalAlpha = 1; g.fillStyle = "#2b2a27";
      const hx = x0 + 65, hy = y0 + 115;
      g.beginPath(); g.roundRect(hx - 23, hy - 14, 46, 28, 12); g.fill();
    }
    g.restore(); g.globalAlpha = 1;
  }
  paper(0, 0, 300, 230, true);
  paper(0, 256, 300, 230, false);

  // card: 192 x 168 px, 2 px per mm
  const cx = 320, cy = 0;
  g.fillStyle = "#c9b995"; g.fillRect(cx, cy, 192, 168);
  for (let i = 0; i < 160; i++) { g.globalAlpha = 0.07; g.fillStyle = r() < 0.5 ? "#8b8570" : "#e0d4b4"; g.beginPath(); g.arc(cx + r() * 192, cy + r() * 168, 3 + r() * 10, 0, 7); g.fill(); }
  g.globalAlpha = 0.85; g.fillStyle = "#6f8a88"; g.fillRect(cx, cy + 8, 192, 26);
  g.fillStyle = "#e6dcc3"; g.font = "bold 18px sans-serif"; g.fillText("SWIRLO  K", cx + 40, cy + 28);
  g.fillStyle = "#4a4640"; g.globalAlpha = 0.7; g.font = "bold 12px sans-serif"; g.fillText("FITS UPRIGHT MODELS", cx + 22, cy + 150);
  g.globalAlpha = 0.5; g.strokeStyle = "#5a5446"; g.lineWidth = 2; g.strokeRect(cx + 4, cy + 4, 184, 160);
  g.globalAlpha = 0.35; g.fillStyle = "#4f3f2c"; // glue stains and a dirty corner
  for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(cx + 150 + r() * 42, cy + 40 + r() * 30, 3 + r() * 8, 0, 7); g.fill(); }
  // hole cut out (alpha 0), centre of card
  g.globalAlpha = 1; g.globalCompositeOperation = "destination-out";
  g.beginPath(); g.roundRect(cx + 96 - 46, cy + 84 - 28, 92, 56, 24); g.fill();
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = 1;

  // inside of the split: dark dust
  g.fillStyle = "#3d3b36"; g.fillRect(320, 200, 192, 56);
  for (let i = 0; i < 80; i++) { g.globalAlpha = 0.2; g.fillStyle = r() < 0.5 ? "#6d6a63" : "#25241f"; g.beginPath(); g.arc(320 + r() * 192, 200 + r() * 56, 2 + r() * 6, 0, 7); g.fill(); }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function build(pos, uv, idx) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export default function make() {
  const tex = makeTexture();
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 });
  const cardMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 });
  const inMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0, side: THREE.DoubleSide });

  // pillow shell
  const pos = [], uv = [], idx = [];
  const vi = (i, j, side) => side * (NX + 1) * (NZ + 1) + j * (NX + 1) + i;
  const corner = (i, j) => (i >= NX - 1 && j >= NZ - 1);
  for (const side of [0, 1]) {
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const x = XS[i], z = ZS[j];
      let y = side === 0 ? topY(x, z) : botY(x, z);
      let px = x, pz = z;
      if (side === 0 && i === NX && j === NZ) { y += 0.013; px += 0.004; pz += 0.004; }
      else if (side === 0 && corner(i, j) && (i === NX || j === NZ)) { y += 0.007; }
      pos.push(px, y, pz);
      const u = side === 0 ? uvTop(x, z) : uvBot(x, z);
      uv.push(u[0], u[1]);
    }
  }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = vi(i, j, 0), b = vi(i + 1, j, 0), c = vi(i, j + 1, 0), d = vi(i + 1, j + 1, 0);
    idx.push(a, c, b, b, c, d);
    const e = vi(i, j, 1), f = vi(i + 1, j, 1), g2 = vi(i, j + 1, 1), h = vi(i + 1, j + 1, 1);
    idx.push(e, f, g2, f, h, g2);
  }
  const body = new THREE.Mesh(build(pos, uv, idx), mat);
  group.add(body);

  // the split at the +x,+z corner: dark inside showing between the lifted top and the bottom
  {
    const p = [], u = [], ix = [];
    const T = (i, j) => { const k = vi(i, j, 0) * 3; return [pos[k], pos[k + 1], pos[k + 2]]; };
    const B = (i, j) => { const k = vi(i, j, 1) * 3; return [pos[k], pos[k + 1], pos[k + 2]]; };
    const pts = [T(NX, NZ), T(NX - 1, NZ), B(NX - 1, NZ), B(NX, NZ), T(NX, NZ - 1), B(NX, NZ - 1)];
    const uvs = [[0.7, 0.45], [0.8, 0.45], [0.8, 0.5], [0.7, 0.5], [0.9, 0.45], [0.9, 0.5]];
    for (const q of pts) p.push(...q);
    for (const q of uvs) u.push(...q);
    ix.push(0, 1, 2, 0, 2, 3, 0, 3, 5, 0, 5, 4);
    group.add(new THREE.Mesh(build(p, u, ix), inMat));
  }

  // card collar, glued flat to the top (follows the bulge; one corner has peeled up)
  {
    const x0 = -0.133, x1 = -0.037, z0 = -0.042, z1 = 0.042, cn = 4, cm = 3;
    const p = [], u = [], ix = [];
    for (let j = 0; j <= cm; j++) for (let i = 0; i <= cn; i++) {
      const s = i / cn, t = j / cm;
      const x = x0 + (x1 - x0) * s, z = z0 + (z1 - z0) * t;
      const lift = Math.pow(s * (1 - t), 2.2) * 0.011;
      p.push(x, topY(x, z) + 0.0025 + lift, z);
      u.push((320 + 192 * s) / A, 1 - (168 * t) / A);
    }
    for (let j = 0; j < cm; j++) for (let i = 0; i < cn; i++) {
      const a = j * (cn + 1) + i, b = a + 1, c = a + cn + 1, d = c + 1;
      ix.push(a, c, b, b, c, d);
    }
    group.add(new THREE.Mesh(build(p, u, ix), cardMat));
  }
  return group;
}
