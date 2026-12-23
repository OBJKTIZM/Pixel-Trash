import * as THREE from "three";

// Baseline of the rain barrel: the same two ribs, rolled and lopsided rim, wide bowl, torn screen (now painted
// over the black hole), dent, overflow elbow and tap, on a 14-sided wall with an 18-sided foot and rim.

const H = 0.92, SEG = 18, WALL_PX = 560, TAU = Math.PI * 2;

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
  // the screen is flat and only black shows through it, so it is painted over the hole in the top disc
  const SR = 0.128 * 440 / 0.62;
  g.save(); g.beginPath(); g.arc(TX, TY, SR, 0, 6.3); g.clip();
  g.drawImage(c, 460, 580, 240, 240, TX - SR, TY - SR, SR * 2, SR * 2); g.restore();
  g.fillStyle = "#24281e"; g.fillRect(445, 995, 20, 20); // the hole's dark, for the gap under the screen
  // The rim roll's top ring is gone, so one band now runs from 895 mm to the crest. Its picture is laid out by true
  // length along the rim: the old scuffed face keeps its 20 mm, and the 6.5 mm above it gets the old top's plain pale.
  const lip = Math.hypot(0.002, 0.02), over = Math.hypot(0.0035, 0.0055); // old face, then on to the crest
  const rowA = yPx(0.895), rowEdge = rowA * over / (lip + over);
  g.drawImage(c, 0, yPx(0.915), 1024, rowA - yPx(0.915), 0, rowEdge, 1024, rowA - rowEdge);
  const top = g.getImageData(0, 580, 440, 440).data, strip = g.createImageData(1024, Math.round(rowEdge));
  for (let x = 0; x < 1024; x++) {
    const th = (x / 1024 - 0.5) * TAU;
    for (let y = 0; y < strip.height; y++) {
      const r = 0.2995 - 0.0035 * (1 - (y + 0.5) / rowEdge);
      const i = (Math.round(220 + Math.sin(th) * r * 440 / 0.62) + Math.round(220 + Math.cos(th) * r * 440 / 0.62) * 440) * 4;
      strip.data.set(top.subarray(i, i + 4), (y * 1024 + x) * 4);
    }
  }
  g.putImageData(strip, 0, 0);
  return c;
}

// the detailed shell's own shape: a dent on the front-left wall and the rim crushed at the back-left
const dentFn = (x, y, z) => {
  const th = Math.atan2(x, z), r = Math.hypot(x, z);
  let nr = r, ny = y;
  const dth = Math.atan2(Math.sin(th + 0.7), Math.cos(th + 0.7)), arc = dth * 0.3, dy = y - 0.40;
  nr -= 0.03 * Math.exp(-(arc * arc + dy * dy) / 0.010) * (r > 0.2 ? 1 : 0);
  const cth = Math.atan2(Math.sin(th + 2.3), Math.cos(th + 2.3)), w = Math.exp(-(cth * cth) / 0.12) * Math.min(1, Math.max(0, (y - 0.80) / 0.08));
  ny -= 0.028 * w; nr -= 0.02 * w * (r > 0.2 ? 1 : 0);
  return [Math.sin(th) * nr, ny, Math.cos(th) * nr];
};

// [r, y] of the detailed wall and top
const WALL = [[0.262, 0], [0.285, 0.008], [0.296, 0.03], [0.298, 0.08], [0.298, 0.15], [0.298, 0.23], [0.300, 0.27], [0.308, 0.29], [0.308, 0.33], [0.300, 0.35],
  [0.298, 0.42], [0.298, 0.5], [0.299, 0.55], [0.308, 0.58], [0.308, 0.62], [0.300, 0.64], [0.298, 0.72], [0.298, 0.80], [0.299, 0.86], [0.305, 0.895], [0.303, 0.915]];
const TOP = [[0.303, 0.915], [0.296, 0.922], [0.280, 0.920], [0.268, 0.908], [0.262, 0.896], [0.235, 0.884], [0.19, 0.872], [0.14, 0.862], [0.128, 0.852], [0.122, 0.82], [0.0, 0.82]];

// the detailed shell again, only to read its smooth shading
function detailedNormals(profile) {
  const pos = [], idx = [], row = SEG + 1;
  for (const [r, y] of profile) for (let i = 0; i <= SEG; i++) {
    const th = (i / SEG - 0.5) * TAU;
    pos.push(...dentFn(Math.sin(th) * r, y, Math.cos(th) * r));
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < SEG; i++) {
    const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const m = g.attributes.normal, get = (i) => new THREE.Vector3().fromBufferAttribute(m, i);
  // the seam is joined
  const N = profile.map((_, k) => Array.from({ length: SEG }, (_, i) => (i ? get(k * row + i) : get(k * row).add(get(k * row + SEG))).normalize()));
  return (k, u) => {
    const f = (((u % 1) + 1) % 1) * SEG, i = Math.floor(f + 1e-6), t = Math.max(0, f - i);
    return N[k][i % SEG].clone().lerp(N[k][(i + 1) % SEG], t).normalize();
  };
}

export default function make(step) {
  const under = step === "under";
  const NB = under ? 12 : 14; // columns round the wall
  const NR = 18;              // round the rim, as before
  const tex = new THREE.CanvasTexture(paint());
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.wrapS = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0 });

  const pos = [], nor = [], uv = [], idx = [], seen = new Map();
  const add = (v) => {
    const key = [...v.p, ...v.n, ...v.t].map((x) => x.toFixed(5)).join(",");
    if (!seen.has(key)) { seen.set(key, pos.length / 3); pos.push(...v.p); nor.push(...v.n); uv.push(...v.t); }
    return seen.get(key);
  };
  const tri = (a, b, c) => idx.push(add(a), add(b), add(c));
  const fan = (c) => { for (let i = 1; i < c.length - 1; i++) tri(c[0], c[i], c[i + 1]); };

  const wallN = detailedNormals(WALL), topN = detailedNormals(TOP);
  const px2uv = (x, y) => [x / 1024, 1 - y / 1024];
  const topUV = (p) => px2uv(220 + p[0] / 0.62 * 440, 800 + p[2] / 0.62 * 440);
  const at = (r, y, u) => { const th = (u - 0.5) * TAU; return dentFn(Math.sin(th) * r, y, Math.cos(th) * r); };

  const wallV = (k, u, r = WALL[k][0], y = WALL[k][1]) =>
    ({ u, p: at(r, y, u), n: wallN(k, u).toArray(), t: [u, 1 - (H - y) / H * WALL_PX / 1024] });
  const topV = (k, u, r = TOP[k][0], y = TOP[k][1]) => {
    const p = at(r, y, u);
    return { u, p, n: topN(k, u).toArray(), t: topUV(p) };
  };
  // wall columns: one is on the dent; fewer corners are pushed out a little to keep the average width
  const wide = SEG * Math.sin(Math.PI / SEG) / (NB * Math.sin(Math.PI / NB)) - 1;
  const DENT_U = 0.5 - 0.7 / TAU;
  const ring = (k) => Array.from({ length: NB }, (_, i) => wallV(k, DENT_U + i / NB, WALL[k][0] * (1 + wide)));
  const rimRing = (fn) => Array.from({ length: NR }, (_, i) => fn(i / NR));

  const turned = (v, turns) => ({ ...v, u: v.u + turns, t: v.wrap === false ? v.t : [v.t[0] + turns, v.t[1]] });
  const get = (r, i) => turned(r[((i % r.length) + r.length) % r.length], Math.floor(i / r.length));
  // joins two whole rings of any counts, whatever place each one starts at
  const band = (lo, hi) => {
    let s = 0;
    while (get(hi, s).u > lo[0].u) s--;
    while (get(hi, s + 1).u <= lo[0].u) s++;
    const a = Array.from({ length: lo.length + 1 }, (_, i) => get(lo, i));
    const b = Array.from({ length: hi.length + 1 }, (_, i) => get(hi, s + i));
    for (let i = 0, j = 0; i < lo.length || j < hi.length; ) {
      if (j >= hi.length || (i < lo.length && a[i + 1].u <= b[j + 1].u)) { tri(a[i], a[i + 1], b[j]); i++; }
      else { tri(a[i], b[j + 1], b[j]); j++; }
    }
  };
  // ends of the long plain stretches are shaded nearly upright, as the rings now gone were
  const upright = (r, k, to) => r.map((v) => ({ ...v, n: wallN(k, v.u).lerp(wallN(to, v.u), 0.7).normalize().toArray() }));

  // ---------- wall ----------
  // the foot keeps the rim's 18: it is the line the barrel stands on
  const [f0, f1, f2] = [0, 1, 2].map((k) => rimRing((u) => wallV(k, u)));
  band(f0, f1); band(f1, f2);
  // a rib is three rings: its two feet and one crown, a little proud so it keeps the width of the old flat one
  const crown = (k) => Array.from({ length: NB }, (_, i) => {
    const u = DENT_U + i / NB, v = wallV(k, u, 0.3095 * (1 + wide), (WALL[k][1] + WALL[k + 1][1]) / 2);
    v.n = wallN(k, u).add(wallN(k + 1, u)).normalize().toArray();
    return v;
  });
  const rib = (k) => [ring(k), crown(k + 1), ring(k + 3)];
  const r1 = rib(6), r2 = rib(12), neck = ring(18);
  band(upright(f2, 2, 3), upright(r1[0], 6, 5));
  for (let i = 0; i < r1.length - 1; i++) band(r1[i], r1[i + 1]);
  {
    // between the ribs, with one corner more on the dent's column
    const lo = upright(r1[r1.length - 1], 9, 10), hi = upright(r2[0], 12, 11);
    const d = wallV(10, DENT_U, WALL[10][0] * (1 + wide), 0.418);
    for (let i = 1; i < NB - 1; i++) { tri(lo[i], lo[i + 1], hi[i]); tri(lo[i + 1], hi[i + 1], hi[i]); }
    const a = get(lo, -1), b = get(hi, -1);
    tri(a, lo[0], d); tri(a, d, b); tri(d, hi[0], b);
    tri(lo[0], lo[1], d); tri(d, lo[1], hi[1]); tri(d, hi[1], hi[0]);
  }
  for (let i = 0; i < r2.length - 1; i++) band(r2[i], r2[i + 1]);
  band(upright(r2[r2.length - 1], 15, 16), upright(neck, 18, 17));

  // ---------- rim and bowl ----------
  const lipA = rimRing((u) => wallV(19, u));
  band(neck, lipA);
  // the rim roll's two top rings are one now
  const lipB = (u) => ({ p: at(0.2995, 0.9205, u), n: wallN(20, u).add(topN(1, u)).normalize().toArray() });
  band(lipA, rimRing((u) => ({ u, ...lipB(u), t: [u, 1] })));
  const flat = (v) => ({ ...v, wrap: false }); // painted from above, so the picture doesn't turn with u
  const crest = rimRing((u) => flat({ u, ...lipB(u), t: topUV(lipB(u).p) }));
  // one ring at the inner lip, shaded twice: steep above it, as the lip's inner face, and gentle below, as the bowl
  band(crest, rimRing((u) => flat(topV(3, u, 0.271, 0.912))));
  const lip = rimRing((u) => ({ ...flat(topV(3, u, 0.271, 0.912)), n: topN(5, u).toArray() }));
  const edge = Array.from({ length: 12 }, (_, i) => {
    const v = flat(topV(7, i / 12, 0.128, 0.857));
    if (v.p[1] > 0.856) v.p = [v.p[0], 0.857, v.p[2]];
    return v;
  });
  band(lip, edge);
  // the screen and the hole under it: one flat painted face, level like the old screen while the bowl sags
  const screen = edge.map((v) => {
    const th = (v.u - 0.5) * TAU, p = [Math.sin(th) * 0.128, 0.857, Math.cos(th) * 0.128];
    return { u: v.u, p, n: [0, 1, 0], t: topUV(p), wrap: false };
  });
  fan(screen);
  // the black gap that shows where the bowl has sagged away under the screen
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12, a = edge[i], b = edge[j], c = screen[i], d = screen[j];
    const dark = (v) => ({ p: v.p, n: [v.p[0] / 0.128, 0, v.p[2] / 0.128], t: px2uv(455, 1005) });
    if (a.p[1] < 0.857) tri(dark(a), dark(b), dark(c));
    if (b.p[1] < 0.857) tri(dark(b), dark(d), dark(c));
  }

  // ---------- underside ----------
  fan(f0.map((v) => ({ p: v.p, n: [0, -1, 0], t: px2uv(720 + (v.p[0] / 0.524 + 0.5) * 280, 600 + (0.5 - v.p[2] / 0.524) * 200) })).reverse());

  // ---------- tap and overflow ----------
  // tubes along their own y, then turned into place. An end that sits inside its neighbour is left off.
  const F = (a, b) => px2uv(470 + a * 530, 830 + (1 - b) * 180);
  const tube = (rTop, rBot, h, sides, ends, place) => {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...place.at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(place.rx || 0, 0, place.rz || 0)), new THREE.Vector3(1, 1, 1));
    const nm = new THREE.Matrix3().getNormalMatrix(m);
    const v = (p, n, t) => ({ p: new THREE.Vector3(...p).applyMatrix4(m).toArray(), n: new THREE.Vector3(...n).applyMatrix3(nm).normalize().toArray(), t });
    const slope = (rBot - rTop) / h;
    const c = (i, top) => {
      const a = (i / sides) * TAU, r = top ? rTop : rBot;
      return v([r * Math.sin(a), top ? h / 2 : -h / 2, r * Math.cos(a)], [Math.sin(a), slope, Math.cos(a)], F(i / sides, top ? 1 : 0));
    };
    for (let i = 0; i < sides; i++) { tri(c(i, true), c(i, false), c(i + 1, true)); tri(c(i, false), c(i + 1, false), c(i + 1, true)); }
    for (const end of ends) {
      const s = end === "top" ? 1 : -1, r = s > 0 ? rTop : rBot;
      const cap = Array.from({ length: sides }, (_, i) => {
        const a = (i / sides) * TAU;
        return v([r * Math.sin(a), s * h / 2, r * Math.cos(a)], [0, s, 0], F(Math.cos(a) * 0.5 + 0.5, Math.sin(a) * 0.5 * s + 0.5));
      });
      fan(s > 0 ? cap : cap.reverse());
    }
  };
  const Q = Math.PI / 2;
  // tap, low on the front: flange, body, nose, spout, lever on its stem
  tube(0.046, 0.046, 0.016, 6, ["top"], { at: [0, 0.13, 0.298], rx: Q });
  tube(0.0255, 0.0275, 0.09, 6, [], { at: [0, 0.13, 0.335], rx: Q });
  tube(0.0336, 0.0336, 0.03, 6, ["top", "bottom"], { at: [0, 0.13, 0.372], rx: Q });
  tube(0.0178, 0.0178, 0.065, 5, ["bottom"], { at: [0, 0.095, 0.372] });
  tube(0.0135, 0.0155, 0.04, 3, [], { at: [0, 0.152, 0.34] });
  {
    const box = new THREE.BoxGeometry(0.075, 0.014, 0.016);
    box.rotateZ(0.12); box.translate(0.012, 0.172, 0.34);
    const p = box.attributes.position, n = box.attributes.normal, t = box.attributes.uv;
    const v = (i) => ({ p: [p.getX(i), p.getY(i), p.getZ(i)], n: [n.getX(i), n.getY(i), n.getZ(i)], t: F(t.getX(i), t.getY(i)) });
    const ix = box.index.array;
    for (let i = 0; i < ix.length; i += 3) tri(v(ix[i]), v(ix[i + 1]), v(ix[i + 2]));
  }
  // overflow under the rim: collar, pipe, the drop and the elbow's lid (turned on its side, "bottom" faces out)
  tube(0.043, 0.043, 0.016, 6, ["bottom"], { at: [0.298, 0.805, 0], rz: Q });
  tube(0.0272, 0.029, 0.085, 6, ["bottom"], { at: [0.335, 0.805, 0], rz: Q }); // its end shows over the elbow's lid
  tube(0.027, 0.027, 0.07, 6, ["bottom"], { at: [0.372, 0.772, 0] });
  tube(0.0326, 0.0326, 0.014, 6, ["top", "bottom"], { at: [0.372, 0.805, 0] });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const body = new THREE.Mesh(geo, mat);
  body.name = "rain barrel";
  const group = new THREE.Group();
  group.add(body);
  return group;
}
