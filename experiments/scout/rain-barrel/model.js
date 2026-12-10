import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Rain barrel, as found. Metres, Y up, front +Z. One 1024 canvas:
//  wall strip  x0-1024, y0-560   (u 0.5 = front, seam at the back)
//  top disc    x0-440,  y580-1020
//  mesh screen x460-700, y580-820 (holes = transparent pixels)
//  underside   x720-1000,y600-800
//  fittings    x470-1000,y830-1010
const H = 0.92, SEG = 18, WALL_PX = 560;

function rngMaker(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function paint() {
  const R = rngMaker(7);
  const c = document.createElement("canvas"); c.width = c.height = 1024;
  const g = c.getContext("2d");
  const yPx = (y) => (H - y) / H * WALL_PX;
  const rr = (a, b) => a + (b - a) * R();
  const blot = (x, y, r, col, a) => {
    const xs = (y < WALL_PX && (x < r + 10 || x > 1014 - r)) ? [x - 1024, x, x + 1024] : [x];
    for (const X of xs) {
      const gr = g.createRadialGradient(X, y, 0, X, y, r);
      gr.addColorStop(0, col.replace("A", a)); gr.addColorStop(1, col.replace("A", 0));
      g.fillStyle = gr; g.fillRect(X - r, y - r, r * 2, r * 2);
    }
  };
  const streak = (x, y, w, len, rgb, a) => {
    const gr = g.createLinearGradient(0, y, 0, y + len);
    gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.6, `rgba(${rgb},${a * 0.5})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(x, y, w, len);
  };
  const grain = (x0, y0, w, h, n) => {
    for (let i = 0; i < n; i++) {
      const s = rr(1, 3.5), l = R() < 0.5;
      g.fillStyle = l ? `rgba(200,220,200,${rr(0.03, 0.1)})` : `rgba(4,12,6,${rr(0.05, 0.22)})`;
      g.fillRect(x0 + R() * w, y0 + R() * h, s, s * rr(0.6, 1.4));
    }
  };
  const scratches = (x0, y0, w, h, n, dark) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + R() * w, y = y0 + R() * h, a = rr(-0.5, 0.5) + (R() < 0.5 ? 0 : Math.PI / 2 * 0.3), l = rr(8, 36);
      g.strokeStyle = dark ? `rgba(15,20,12,${rr(0.2, 0.5)})` : `rgba(215,225,205,${rr(0.2, 0.5)})`;
      g.lineWidth = rr(0.6, 1.6); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  };

  // ---- wall strip ----
  g.fillStyle = "#1f3a29"; g.fillRect(0, 0, 1024, 1024);
  let gr = g.createLinearGradient(0, 0, 0, WALL_PX);
  gr.addColorStop(0, "#3d5646"); gr.addColorStop(0.18, "#2c4934"); gr.addColorStop(0.34, "#1f3a29"); gr.addColorStop(1, "#14271b");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, WALL_PX);
  for (let i = 0; i < 90; i++) {
    const y = R() * WALL_PX, lite = R() < 0.35 && y < 200;
    blot(R() * 1024, y, rr(30, 110), lite ? "rgba(120,145,125,A)" : "rgba(4,14,8,A)", rr(0.08, 0.26));
  }
  // sun fade on the front
  blot(512, 110, 240, "rgba(125,150,130,A)", 0.2); blot(512, 220, 200, "rgba(110,135,115,A)", 0.07);
  // print: faded and chipped
  g.save(); g.textAlign = "center"; g.globalAlpha = 0.55;
  g.fillStyle = "#b9c4b2"; g.font = "bold 64px Helvetica, Arial, sans-serif"; g.fillText("RAINKEEPER", 512, 245);
  g.font = "bold 26px Helvetica, Arial, sans-serif"; g.fillText("CAP. 200 L   NOT FOR DRINKING", 512, 285);
  g.fillRect(330, 296, 364, 4); g.restore();
  for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(28,50,36,${rr(0.5, 0.95)})`; const s = rr(2, 12); g.fillRect(330 + R() * 370, 200 + R() * 100, s, s * rr(0.4, 1.2)); }
  blot(430, 235, 60, "rgba(28,50,36,A)", 0.6); blot(610, 270, 50, "rgba(28,50,36,A)", 0.55); blot(500, 262, 45, "rgba(28,50,36,A)", 0.5);
  grain(0, 0, 1024, WALL_PX, 26000);
  // moulded ribs: shade bands
  for (const [y0, y1] of [[0.29, 0.33], [0.58, 0.62]]) {
    const a = yPx(y1), b = yPx(y0);
    g.fillStyle = "rgba(0,0,0,0.20)"; g.fillRect(0, b - 6, 1024, 12);
    g.fillStyle = "rgba(190,210,185,0.12)"; g.fillRect(0, a - 2, 1024, 6);
    // worn through to pale plastic along the rib crest
    for (let i = 0; i < 260; i++) {
      const x = R() * 1024, w = rr(6, 40);
      g.fillStyle = `rgba(${R() < 0.5 ? "190,205,185" : "150,170,150"},${rr(0.15, 0.5)})`;
      g.fillRect(x, rr(a, b - 3), w, rr(1.5, 4));
    }
    // grime hanging under the rib
    for (let i = 0; i < 220; i++) streak(R() * 1024, b, rr(1, 5), rr(20, 110), R() < 0.6 ? "4,14,6" : "26,40,14", rr(0.3, 0.7));
    for (let i = 0; i < 40; i++) blot(R() * 1024, b + 6, rr(14, 40), "rgba(3,12,5,A)", rr(0.25, 0.5));
  }
  // rim and foot: worn pale, grubby
  g.fillStyle = "rgba(170,190,168,0.25)"; g.fillRect(0, 0, 1024, 14);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(200,215,195,${rr(0.2, 0.6)})`; g.fillRect(R() * 1024, rr(0, 12), rr(5, 30), rr(1, 3)); }
  for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(30,25,15,${rr(0.2, 0.6)})`; g.fillRect(R() * 1024, rr(WALL_PX - 28, WALL_PX), rr(5, 30), rr(1, 4)); }
  // grime in the lower third: soft, no edge
  for (let i = 0; i < 40; i++) blot(R() * 1024, rr(300, WALL_PX), rr(50, 120), "rgba(20,16,8,A)", rr(0.08, 0.2));
  // mud splashed up from the foot: ragged, thinning out upward, with drips
  for (let i = 0; i < 1800; i++) {
    const t = Math.pow(R(), 2.6), y = WALL_PX - t * 190 + rr(-6, 6), s = rr(1.5, 7) * (1.2 - t * 0.7);
    g.fillStyle = `rgba(${R() < 0.5 ? "88,66,40" : "62,46,28"},${rr(0.25, 0.75) * (1 - t * 0.6)})`; g.fillRect(R() * 1024, y, s, s * rr(0.8, 2.4));
  }
  for (let i = 0; i < 70; i++) blot(R() * 1024, WALL_PX - Math.pow(R(), 2) * 110, rr(14, 45), "rgba(78,58,34,A)", rr(0.15, 0.35));
  for (let i = 0; i < 90; i++) streak(R() * 1024, WALL_PX - rr(30, 150), rr(1, 3.5), rr(25, 90), "70,52,30", rr(0.3, 0.6));
  gr = g.createLinearGradient(0, WALL_PX - 40, 0, WALL_PX);
  gr.addColorStop(0, "rgba(70,52,30,0)"); gr.addColorStop(1, "rgba(70,52,30,0.5)"); g.fillStyle = gr; g.fillRect(0, WALL_PX - 40, 1024, 40);
  // algae from the overflow (x=768, y=0.80)
  const ox = 768, oy = yPx(0.80);
  const ALG = ["6,18,8", "3,10,4", "38,64,22", "22,44,16"];
  blot(ox, oy + 10, 46, "rgba(4,14,6,A)", 0.85);
  for (let i = 0; i < 130; i++) {
    const x = ox + rr(-70, 70) * (0.4 + R()), w = rr(2, 8), len = rr(120, 500) * (1 - Math.abs(x - ox) / 140);
    streak(x, oy + rr(0, 14), w, Math.max(40, len), ALG[(R() * 4) | 0], rr(0.55, 0.95));
  }
  blot(ox, oy + 160, 110, "rgba(10,30,12,A)", 0.4);
  // runs from the rim all round, thick on the back and the front-left
  for (let i = 0; i < 90; i++) {
    const back = R() < 0.55, x = back ? ((rr(-130, 130) + 1024) % 1024) : R() * 1024;
    streak(x, rr(8, 30), rr(1.5, 6), rr(60, 260), ALG[(R() * 4) | 0], rr(0.25, 0.6));
  }
  // algae thick in the rib undersides
  for (const y0 of [0.29, 0.58]) {
    const b = yPx(y0);
    for (let i = 0; i < 90; i++) streak(R() * 1024, b - 4, rr(2, 8), rr(25, 120), ALG[(R() * 4) | 0], rr(0.5, 0.9));
    for (let i = 0; i < 24; i++) blot(R() * 1024, b + 8, rr(16, 40), "rgba(8,24,8,A)", rr(0.3, 0.6));
  }
  // tap crust and drips (front x=512, y=0.13)
  const tx = 512, ty = yPx(0.13);
  blot(tx, ty, 50, "rgba(6,16,6,A)", 0.8);
  for (let i = 0; i < 45; i++) streak(tx + rr(-40, 40), ty + rr(-6, 14), rr(1.5, 6), rr(40, 150), ALG[(R() * 4) | 0], rr(0.5, 0.9));
  // dent: scuffed and crazed (x~398, y~0.40)
  const dx = 398, dy = yPx(0.40);
  blot(dx, dy, 60, "rgba(190,205,185,A)", 0.25);
  g.strokeStyle = "rgba(8,14,8,0.6)"; g.lineWidth = 1.2;
  for (let k = 0; k < 7; k++) { g.beginPath(); let x = dx + rr(-10, 10), y = dy + rr(-10, 10); g.moveTo(x, y);
    for (let j = 0; j < 6; j++) { x += rr(-10, 10); y += rr(-9, 9); g.lineTo(x, y); } g.stroke(); }
  // crushed rim crack (x~137)
  g.strokeStyle = "rgba(10,16,10,0.7)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(130, 0);
  let cx = 130, cy = 0; for (let j = 0; j < 8; j++) { cx += rr(-6, 6); cy += rr(6, 14); g.lineTo(cx, cy); } g.stroke();
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(210,222,205,${rr(0.2, 0.5)})`; g.fillRect(100 + R() * 80, R() * 40, rr(2, 10), rr(1, 2.5)); }
  // sun crazing and vertical weathering
  for (let i = 0; i < 160; i++) streak(R() * 1024, rr(0, 380), rr(0.8, 2), rr(30, 160), R() < 0.5 ? "12,22,12" : "170,190,168", rr(0.08, 0.25));
  scratches(0, 90, 1024, 470, 170, false); scratches(250, 300, 300, 250, 80, true);
  grain(0, 0, 1024, WALL_PX, 8000);

  // ---- top disc (centre 220,800; 710 px per metre) ----
  const TX = 220, TY = 800, K = 710;
  g.save(); g.beginPath(); g.rect(0, 580, 440, 440); g.clip();
  g.fillStyle = "#728a76"; g.fillRect(0, 580, 440, 440);
  for (let i = 0; i < 40; i++) blot(R() * 440, 580 + R() * 440, rr(30, 90), R() < 0.5 ? "rgba(170,190,170,A)" : "rgba(40,60,42,A)", rr(0.15, 0.3));
  // rim ring: worn pale
  g.strokeStyle = "rgba(190,205,185,0.45)"; g.lineWidth = 7; g.beginPath(); g.arc(TX, TY, 0.288 * K, 0, 6.3); g.stroke();
  // bowl: grime, algae, silt gathered in the floor
  blot(TX, TY, 0.25 * K, "rgba(30,40,22,A)", 0.5); blot(TX, TY, 0.14 * K, "rgba(40,30,16,A)", 0.7);
  blot(TX + 40, TY - 70, 60, "rgba(25,50,20,A)", 0.5); blot(TX - 70, TY + 50, 55, "rgba(30,55,20,A)", 0.4);
  // dead leaves
  for (let i = 0; i < 16; i++) {
    const a = R() * 6.28, d = rr(0.1, 0.24) * K; g.save(); g.translate(TX + Math.cos(a) * d, TY + Math.sin(a) * d); g.rotate(R() * 6.28);
    g.fillStyle = ["#6b5530", "#4e3a1e", "#7d6a38", "#3b2d18"][i & 3]; g.globalAlpha = 0.85;
    g.beginPath(); g.ellipse(0, 0, rr(8, 16), rr(4, 8), 0, 0, 6.3); g.fill();
    g.strokeStyle = "rgba(20,12,5,0.6)"; g.lineWidth = 1; g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.stroke(); g.restore();
  }
  // the hole under the screen: black
  g.fillStyle = "#0a0c08"; g.beginPath(); g.arc(TX, TY, 0.125 * K, 0, 6.3); g.fill();
  g.fillStyle = "rgba(45,50,30,0.5)"; g.beginPath(); g.arc(TX, TY, 0.135 * K, 0, 6.3); g.arc(TX, TY, 0.115 * K, 0, 6.3, true); g.fill();
  // spokes of grime toward the hole, scratches, crazing
  for (let i = 0; i < 60; i++) { const a = R() * 6.28; g.strokeStyle = `rgba(20,30,15,${rr(0.1, 0.35)})`; g.lineWidth = rr(1, 3);
    g.beginPath(); g.moveTo(TX + Math.cos(a) * 0.25 * K, TY + Math.sin(a) * 0.25 * K); g.lineTo(TX + Math.cos(a) * 0.14 * K, TY + Math.sin(a) * 0.14 * K); g.stroke(); }
  // crushed rim side (theta -2.3 -> x=-sin..., z=cos...): mark it
  blot(TX - 0.22 * K, TY - 0.2 * K, 40, "rgba(210,220,205,A)", 0.35);
  grain(0, 580, 440, 440, 12000); scratches(0, 580, 440, 440, 110, false); scratches(60, 620, 300, 300, 40, true);
  g.restore();

  // ---- mesh screen (240px, 960 px/m, disc diameter .25) ----
  g.fillStyle = "#2c3a2a"; g.fillRect(460, 580, 240, 240);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "90,105,80" : "10,18,10"},${rr(0.2, 0.6)})`; g.fillRect(460 + R() * 240, 580 + R() * 240, rr(1, 4), rr(1, 4)); }
  // cut the grid holes
  for (let y = 0; y < 240; y += 8) for (let x = 0; x < 240; x += 8) g.clearRect(460 + x + 3, 580 + y + 3, 5, 5);
  // torn: ragged hole and loose edge
  g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); let a0 = 0;
  for (let i = 0; i < 14; i++) { a0 = i / 14 * 6.28; const rad = rr(34, 70); const px = 590 + 20 + Math.cos(a0) * rad * 1.1, py = 700 - 10 + Math.sin(a0) * rad * 0.8;
    if (i) g.lineTo(px, py); else g.moveTo(px, py); }
  g.closePath(); g.fill(); g.restore();
  g.save(); g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 30; i++) { g.lineWidth = rr(1, 3); g.beginPath(); const a = R() * 6.28, d = rr(30, 80); g.moveTo(610 + Math.cos(a) * d, 690 + Math.sin(a) * d * 0.8);
    g.lineTo(610 + Math.cos(a) * (d + rr(10, 30)), 690 + Math.sin(a) * (d + rr(10, 30)) * 0.8); g.stroke(); }
  g.restore();
  // ring of the screen frame: opaque, grimy (outer 14 px)
  g.save(); g.fillStyle = "#33432f"; g.beginPath(); g.rect(460, 580, 240, 240); g.arc(580, 700, 106, 0, 6.3, true); g.fill(); g.restore();
  // leaf bits caught on it
  for (let i = 0; i < 6; i++) { g.fillStyle = "#4b3a1c"; g.beginPath(); g.ellipse(520 + R() * 120, 640 + R() * 120, 9, 4, R() * 3, 0, 6.3); g.fill(); }

  // ---- underside (720..1000, 600..800) ----
  g.fillStyle = "#1e2a1e"; g.fillRect(720, 600, 280, 200);
  for (let i = 0; i < 12; i++) blot(720 + R() * 280, 600 + R() * 200, rr(20, 60), "rgba(60,45,25,A)", 0.35);
  grain(720, 600, 280, 200, 4000);

  // ---- fittings (470..1000, 830..1010): crusted green-black plastic ----
  g.fillStyle = "#31462f"; g.fillRect(470, 830, 530, 180);
  for (let i = 0; i < 50; i++) blot(470 + R() * 530, 830 + R() * 180, rr(15, 50), R() < 0.5 ? "rgba(80,110,70,A)" : "rgba(10,20,8,A)", rr(0.2, 0.5));
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "160,185,150" : "230,235,215"},${rr(0.15, 0.5)})`; g.fillRect(470 + R() * 530, 830 + R() * 180, rr(1, 5), rr(1, 4)); } // lime crust
  grain(470, 830, 530, 180, 6000);
  return c;
}

// ---- geometry helpers ----
const dentFn = (x, y, z) => {
  const th = Math.atan2(x, z), r = Math.hypot(x, z);
  let nr = r, ny = y;
  // dent on the front-left side wall
  const dth = Math.atan2(Math.sin(th + 0.7), Math.cos(th + 0.7)), arc = dth * 0.3, dy = y - 0.40;
  nr -= 0.03 * Math.exp(-(arc * arc + dy * dy) / 0.010) * (r > 0.2 ? 1 : 0);
  // crushed rim at the back-left, with the bowl sagging toward it
  const cth = Math.atan2(Math.sin(th + 2.3), Math.cos(th + 2.3)), w = Math.exp(-(cth * cth) / 0.12) * Math.min(1, Math.max(0, (y - 0.80) / 0.08));
  ny -= 0.028 * w; nr -= 0.02 * w * (r > 0.2 ? 1 : 0);
  return [Math.sin(th) * nr, ny, Math.cos(th) * nr];
};

function lathe(profile, uvOf) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j < profile.length; j++) for (let i = 0; i <= SEG; i++) {
    const th = (i / SEG - 0.5) * Math.PI * 2, [r, y] = profile[j];
    const [x, yy, z] = dentFn(Math.sin(th) * r, y, Math.cos(th) * r);
    pos.push(x, yy, z); uv.push(...uvOf(i / SEG, x, y, z));
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < SEG; i++) {
    const a = j * (SEG + 1) + i, b = a + 1, c = a + SEG + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
const px2uv = (x, y) => [x / 1024, 1 - y / 1024];
const remap = (g, x0, y0, x1, y1) => {
  const u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) { const [a, b] = px2uv(x0 + u.getX(i) * (x1 - x0), y0 + (1 - u.getY(i)) * (y1 - y0)); u.setXY(i, a, b); }
  return g;
};
const fit = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };

export default function make() {
  const tex = new THREE.CanvasTexture(paint());
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0 });
  const meshMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide });
  const group = new THREE.Group();

  // wall: one lofted shell with the foot chamfer, two moulded ribs and the rim roll
  const wallProfile = [[0.262, 0], [0.285, 0.008], [0.296, 0.03], [0.298, 0.08], [0.298, 0.15], [0.298, 0.23], [0.300, 0.27], [0.308, 0.29], [0.308, 0.33], [0.300, 0.35],
    [0.298, 0.42], [0.298, 0.5], [0.299, 0.55], [0.308, 0.58], [0.308, 0.62], [0.300, 0.64], [0.298, 0.72], [0.298, 0.80], [0.299, 0.86], [0.305, 0.895], [0.303, 0.915]];
  const wall = lathe(wallProfile, (u, x, y) => px2uv(u * 1024, yPxOf(y)));
  function yPxOf(y) { return (H - Math.min(H, Math.max(0, y))) / H * WALL_PX; }
  // top: lip, then the wide shallow bowl down to the screen hole
  const topProfile = [[0.303, 0.915], [0.296, 0.922], [0.280, 0.920], [0.268, 0.908], [0.262, 0.896], [0.235, 0.884], [0.19, 0.872], [0.14, 0.862], [0.128, 0.852], [0.122, 0.82], [0.0, 0.82]];
  const top = lathe(topProfile, (u, x, y, z) => px2uv(220 + x / 0.62 * 440, 800 + z / 0.62 * 440));
  const base = new THREE.CircleGeometry(0.262, SEG); base.rotateX(Math.PI / 2); // faces down
  remap(base, 720, 600, 1000, 800);

  // tap low on the front: flange, body, spout, stub of lever
  const parts = [wall, top, base];
  const F = (g) => remap(g, 470, 830, 1000, 1010);
  const cyl = (r0, r1, h, s = 8) => new THREE.CylinderGeometry(r0, r1, h, s, 1);
  parts.push(F(fit(cyl(0.045, 0.045, 0.016, 12), 0, 0.13, 0.298, Math.PI / 2)));
  parts.push(F(fit(cyl(0.024, 0.026, 0.09), 0, 0.13, 0.335, Math.PI / 2)));
  parts.push(F(fit(cyl(0.032, 0.032, 0.03), 0, 0.13, 0.372, Math.PI / 2)));
  parts.push(F(fit(cyl(0.017, 0.017, 0.065), 0, 0.095, 0.372)));
  parts.push(F(fit(new THREE.BoxGeometry(0.075, 0.014, 0.016), 0.012, 0.172, 0.34, 0, 0, 0.12)));
  parts.push(F(fit(cyl(0.012, 0.014, 0.04), 0, 0.152, 0.34)));
  // overflow fitting under the rim, +X side: collar, pipe, elbow dropping down
  parts.push(F(fit(cyl(0.042, 0.042, 0.016, 12), 0.298, 0.805, 0, 0, 0, Math.PI / 2)));
  parts.push(F(fit(cyl(0.026, 0.028, 0.085), 0.335, 0.805, 0, 0, 0, Math.PI / 2)));
  parts.push(F(fit(cyl(0.026, 0.026, 0.07), 0.372, 0.772, 0)));
  parts.push(F(fit(cyl(0.031, 0.031, 0.014), 0.372, 0.805, 0)));

  const body = new THREE.Mesh(mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p))), mat);
  group.add(body);

  // mesh screen: sits in the bowl's centre, torn
  const screen = new THREE.CircleGeometry(0.128, SEG); screen.rotateX(-Math.PI / 2); screen.translate(0, 0.857, 0);
  const su = screen.attributes.uv; for (let i = 0; i < su.count; i++) { const [a, b] = px2uv(460 + su.getX(i) * 240, 580 + (1 - su.getY(i)) * 240); su.setXY(i, a, b); }
  // flip v so the circle's own uv is used 1:1 in its region
  group.add(new THREE.Mesh(screen, meshMat));
  return group;
}
