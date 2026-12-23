import * as THREE from "three";

// Baseline of the sun-worn green water tank: the same five ribs, slumped dome, chewed lid,
// snapped outlet and overflow stub on fewer corners. The painting is the detailed model's own.

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };


// ---------- the detailed model's outline (radius, height), and where each ring sits in the picture ----------
const P = [[0, 0], [0.47, 0], [0.50, 0.025], [0.512, 0.07]];
for (let k = 0; k < 5; k++) {
  const y0 = 0.07 + k * 0.11;
  P.push([0.54, y0 + 0.028], [0.54, y0 + 0.074], [0.512, y0 + 0.11]);
}
P.push([0.525, 0.67], [0.505, 0.735], [0.45, 0.80], [0.37, 0.855], [0.27, 0.885], [0.19, 0.898]);
const lidStart = P.length;
P.push([0.16, 0.9], [0.16, 0.942], [0.135, 0.95], [0, 0.95]);
const along = [0, 0];
for (let i = 2; i < P.length; i++) along.push(along[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
const V0 = 1 - 780 / 1024;
const vOf = (i) => V0 + (1 - V0) * (along[i] / along[along.length - 1]);
const rowOf = (i) => (1 - vOf(i)) * 1024;
const rowAtY = (y) => {
  for (let i = 2; i < P.length; i++) {
    if (y <= P[i][1] || i === P.length - 1) {
      const a = P[i - 1][1], b = P[i][1];
      const t = b === a ? 0 : Math.min(1, Math.max(0, (y - a) / (b - a)));
      return rowOf(i - 1) + (rowOf(i) - rowOf(i - 1)) * t;
    }
  }
  return 0;
};

function makeTexture() {
  const rand = rng(11);
  const R = (a, b) => a + (b - a) * rand();
  // ---- texture: one unique band round the tank. Front (+Z) is the middle of the canvas, the back is the seam.
  const c = document.createElement("canvas"); c.width = c.height = 1024;
  const g = c.getContext("2d");
  const W = 1024, BODY = 780;
  const wrap = (fn) => { fn(0); fn(W); fn(-W); };
  const xOf = (th) => (((th / (Math.PI * 2) + 0.5) % 1) + 1) % 1 * W;
  const rib = [];
  for (let k = 0; k < 5; k++) rib.push({ a: rowOf(3 + 3 * k), b: rowOf(4 + 3 * k), c: rowOf(5 + 3 * k), d: rowOf(6 + 3 * k) });
  const rowTop = rowOf(19), rowLid = rowAtY(0.9), rowFoot = rowOf(3);
  const rowShoulder = rowOf(19);
  const slumpX = xOf(4.0), crushX = xOf(1.6), outX = W / 2 + 3, outY = rowAtY(0.115);
  const rgb = (r, gg, b, a) => `rgba(${r | 0},${gg | 0},${b | 0},${a})`;

  // quiet, soft, low-contrast noise (isotropic, no streaks)
  function noise(size, amount) {
    const n = document.createElement("canvas"); n.width = size; n.height = Math.round(size * BODY / W);
    const nc = n.getContext("2d"), im = nc.createImageData(n.width, n.height);
    for (let i = 0; i < im.data.length; i += 4) {
      const lt = rand() < 0.5, v = lt ? 235 : 20;
      im.data[i] = v; im.data[i + 1] = v; im.data[i + 2] = v; im.data[i + 3] = 255 * R(0.2, 1);
    }
    nc.putImageData(im, 0, 0);
    g.save(); g.imageSmoothingEnabled = true; g.globalAlpha = amount; g.drawImage(n, 0, 0, W, BODY); g.restore();
  }

  // 1 base: mid green plastic, paler and chalky up top, deeper low down
  const gr = g.createLinearGradient(0, 0, 0, BODY);
  gr.addColorStop(0, "#62785a"); gr.addColorStop(0.22, "#566e4c"); gr.addColorStop(0.5, "#40583a");
  gr.addColorStop(0.8, "#314a2e"); gr.addColorStop(1, "#263c24");
  g.fillStyle = gr; g.fillRect(0, 0, W, 1024);
  g.fillStyle = "#2c3f2a"; g.fillRect(0, BODY, W, 1024 - BODY);
  // sun side (front, left) a touch paler than the shaded back
  const sunG = g.createLinearGradient(0, 0, W, 0);
  sunG.addColorStop(0, "rgba(0,0,0,0.12)"); sunG.addColorStop(0.35, "rgba(210,215,190,0.05)");
  sunG.addColorStop(0.5, "rgba(210,215,190,0.05)"); sunG.addColorStop(1, "rgba(0,0,0,0.14)");
  g.fillStyle = sunG; g.fillRect(0, 0, W, BODY);
  // chalk: dome and upper ribs go pale and powdery
  const ch = g.createLinearGradient(0, 0, 0, rowLid + 150);
  ch.addColorStop(0, "rgba(212,218,192,0.20)"); ch.addColorStop(0.5, "rgba(205,214,188,0.07)"); ch.addColorStop(1, "rgba(205,212,190,0)");
  g.fillStyle = ch; g.fillRect(0, 0, W, rowLid + 150);
  // broad soft fade and dirt blotches
  for (let n = 0; n < 60; n++) {
    const x = R(0, W), y = R(0, BODY), rad = R(40, 120), light = rand() < 0.45 && y < 420;
    const col = light ? "205,210,185" : (rand() < 0.5 ? "28,42,22" : "76,62,40");
    wrap((o) => {
      g.save(); g.translate(x + o, y); g.scale(1.25, 1);
      const rg = g.createRadialGradient(0, 0, 0, 0, 0, rad);
      rg.addColorStop(0, `rgba(${col},${R(0.06, 0.13)})`); rg.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = rg; g.fillRect(-rad, -rad, rad * 2, rad * 2); g.restore();
    });
  }
  // rib light and shadow: pale on the upward face, a dark shadow under every rib, crisp edges
  for (const r of rib) {
    const up = g.createLinearGradient(0, r.d, 0, r.c);
    up.addColorStop(0, "rgba(225,232,205,0.20)"); up.addColorStop(1, "rgba(225,232,205,0.06)");
    g.fillStyle = up; g.fillRect(0, r.d, W, r.c - r.d);
    g.fillStyle = "rgba(225,232,205,0.10)"; g.fillRect(0, r.c, W, r.b - r.c);
    const sh = g.createLinearGradient(0, r.b, 0, r.a);
    sh.addColorStop(0, "rgba(8,16,6,0.15)"); sh.addColorStop(1, "rgba(6,12,4,0.62)");
    g.fillStyle = sh; g.fillRect(0, r.b, W, r.a - r.b);
    g.fillStyle = "rgba(235,240,215,0.34)"; g.fillRect(0, r.c - 1, W, 2.5);   // crisp upper edge catch-light
    g.fillStyle = "rgba(235,240,215,0.22)"; g.fillRect(0, r.b - 1, W, 2);     // crisp lower edge
    g.fillStyle = "rgba(4,10,3,0.55)"; g.fillRect(0, r.a - 1.5, W, 3);        // valley line
  }
  // shoulder where the last rib meets the dome
  g.fillStyle = "rgba(235,240,215,0.2)"; g.fillRect(0, rowShoulder - 2, W, 3);

  // 2 fine quiet grain, then thousands of small specks
  noise(128, 0.07); noise(300, 0.06); noise(600, 0.05); noise(1024, 0.05);
  for (let n = 0; n < 50000; n++) {
    g.fillStyle = rand() < 0.5 ? `rgba(225,232,205,${R(0.03, 0.08)})` : `rgba(10,20,8,${R(0.04, 0.1)})`;
    g.fillRect(R(0, W), R(0, BODY), R(1, 2.5), R(1, 2.5));
  }

  // 3 grime: lower third, under every rib, thick algae in the underside, mud on the lowest rib
  const gm = g.createLinearGradient(0, BODY * 0.5, 0, BODY);
  gm.addColorStop(0, "rgba(40,36,20,0)"); gm.addColorStop(1, "rgba(34,28,14,0.42)");
  g.fillStyle = gm; g.fillRect(0, BODY * 0.5, W, BODY * 0.5);
  rib.forEach((r, k) => {
    const strong = 0.45 + 0.15 * k; // lower ribs dirtier
    for (let x = 0; x < W; x += 2) {
      const dens = 0.5 + 0.4 * Math.sin(x * 0.019 + r.a) * Math.sin(x * 0.0071 + 2 + k);
      const h = (r.a - r.b) * R(0.25, 0.95) * dens;
      g.fillStyle = rgb(R(8, 24), R(18, 32), R(8, 16), R(0.25, 0.65) * strong + 0.12);
      g.fillRect(x, r.a - h, 3, h + 3);
    }
    for (let x = 0; x < W; x += 3) { g.fillStyle = rgb(5, 10, 4, R(0.3, 0.65)); g.fillRect(x, r.a - 2, 3, 4); }
    // dirt hanging off the underside edge of the rib
    for (let n = 0; n < 40; n++) {
      const x = R(0, W), len = R(6, 26);
      for (let t = 0; t < len; t += 2) { g.fillStyle = rgb(14, 24, 10, 0.4 * (1 - t / len)); g.fillRect(x, r.b + (r.a - r.b) * 0.2 + t, R(1, 2.5), 2); }
    }
  });
  for (let n = 0; n < 7000; n++) { // mud splashed up the lowest rib
    const y = rowFoot + 12 - Math.pow(rand(), 1.8) * (rowFoot - rib[1].a + 20);
    const k = 1 - Math.min(1, Math.abs(y - rowFoot) / 190);
    g.fillStyle = rgb(R(80, 110), R(62, 80), R(36, 52), R(0.12, 0.45) * (0.4 + k));
    g.fillRect(R(0, W), y, R(1, 5), R(1, 3));
  }
  g.fillStyle = "rgba(80,62,38,0.22)"; g.fillRect(0, rowFoot - 18, W, 40);

  // 4 chalky worn rib tops: broken pale bands on the upper ribs, thinner low down
  rib.forEach((r, k) => {
    const amt = (k + 1) / 5;
    for (let n = 0; n < 34; n++) {
      const x = R(0, W), wd = R(12, 80), y = R(r.d, r.c);
      g.fillStyle = rgb(R(195, 225), R(200, 228), R(178, 205), R(0.1, 0.3) * (0.4 + amt * 0.6));
      wrap((o) => g.fillRect(x + o, y, wd, R(1.5, 4)));
    }
  });
  g.fillStyle = "rgba(205,212,188,0.3)"; g.fillRect(0, rowLid - 4, W, 10);
  for (let n = 0; n < 160; n++) {
    g.fillStyle = rgb(R(195, 225), R(200, 225), R(175, 205), R(0.15, 0.4));
    g.fillRect(R(0, W), R(rowLid - 5, rowLid + 8), R(2, 10), R(1, 3));
  }

  // 5 rain streaks: dead straight, from the lid down the dome and on down the ribs
  const streak = (x, y0, len, wd, dark, amt) => {
    for (let t = 0; t < len; t += 3) {
      const f = Math.pow(1 - t / len, 1.5) * amt;
      const col = dark ? [12, 24, 8] : [215, 222, 198];
      for (const [m, al] of [[3, 0.3], [1.8, 0.5], [1, 0.7]]) {
        g.fillStyle = rgb(col[0], col[1], col[2], f * al * (dark ? 0.5 : 0.3));
        g.fillRect(x - wd * m / 2, y0 + t, wd * m, 3.5);
      }
    }
  };
  for (let gi = 0; gi < 16; gi++) { // irregular groups, some a single streak
    const cx = R(0, W), cnt = rand() < 0.4 ? 1 : 2 + ((rand() * 3) | 0);
    for (let q = 0; q < cnt; q++) {
      const long = rand() < 0.35;
      streak(cx + R(-26, 26), rowLid + 4, long ? R(300, rowTop + 330) : R(60, 200), R(4, 11), rand() < 0.8, R(0.7, 1.3));
    }
  }
  for (let n = 0; n < 30; n++) { // short soft runs from the rib edges
    const r = rib[(rand() * 5) | 0];
    streak(R(0, W), r.d + 4, R(20, 120), R(3, 8), rand() < 0.85, R(0.6, 1));
  }
  for (let n = 0; n < 240; n++) { // from the undersides of the ribs
    const r = rib[(rand() * 5) | 0], x = Math.floor(R(0, W)), y0 = r.b + (r.a - r.b) * R(0.2, 0.9), len = R(16, 150), wd = R(1, 3.2);
    for (let t = 0; t < len; t += 3) { g.fillStyle = rgb(9, 20, 6, 0.55 * (1 - t / len)); g.fillRect(x, y0 + t, wd, 3.5); }
  }
  // thick black-green round the outlet, running down from it
  for (let n = 0; n < 3; n++) {
    const rg = g.createRadialGradient(outX, outY, 0, outX, outY, 100);
    rg.addColorStop(0, "rgba(3,8,3,0.9)"); rg.addColorStop(0.5, "rgba(4,10,3,0.5)"); rg.addColorStop(1, "rgba(4,9,3,0)");
    g.fillStyle = rg; g.fillRect(outX - 105, outY - 105, 210, 210);
  }
  for (let n = 0; n < 70; n++) {
    const x = outX + R(-55, 55), y0 = outY + R(-28, 18), len = R(40, 170), wd = R(1.5, 4);
    for (let t = 0; t < len; t += 3) { g.fillStyle = rgb(4, 9, 3, 0.7 * (1 - t / len)); g.fillRect(Math.floor(x), y0 + t, wd, 3.5); }
  }

  // dome: sun crazing (fine pale hairline network), a few real cracks with dirt in them
  for (let n = 0; n < 150; n++) {
    let x = R(0, W), y = R(rowLid + 8, rowTop - 10);
    const bias = Math.exp(-Math.pow((x - slumpX) / 130, 2));
    if (rand() > 0.35 + 0.65 * bias) continue;
    g.strokeStyle = rgb(R(30, 60), R(40, 60), R(25, 40), R(0.18, 0.38)); g.lineWidth = R(0.5, 0.9);
    g.beginPath(); g.moveTo(x, y);
    for (let t = 0; t < 4; t++) { x += R(-9, 9); y += R(-5, 9); g.lineTo(x, y); }
    g.stroke();
  }
  for (let n = 0; n < 9; n++) {
    let x = rand() < 0.6 ? slumpX + R(-90, 90) : R(0, W), y = rowLid + 8;
    const reach = R(50, rowTop - rowLid - 8), pts = [[x, y]];
    for (let t = 0; t < reach; t += R(4, 10)) { x += R(-4, 4); y += R(4, 10); pts.push([x, y]); }
    const stroke = (style, wd, dx) => {
      g.strokeStyle = style; g.lineWidth = wd; g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(p[0] + dx, p[1]) : g.moveTo(p[0] + dx, p[1]))); g.stroke();
    };
    stroke("rgba(30,25,12,0.3)", 3.2, 0); stroke("rgba(10,14,6,0.85)", 0.8, 0); stroke("rgba(215,222,195,0.25)", 0.6, 1.2);
  }

  // label: torn, bleached, peeling sticker low on the front, left of the outlet black
  {
    const LW = 200, LH = 124;
    const lc = document.createElement("canvas"); lc.width = LW; lc.height = LH;
    const l = lc.getContext("2d");
    l.fillStyle = "#bdbb9c"; l.fillRect(0, 0, LW, LH);
    l.fillStyle = "rgba(80,100,128,0.8)"; l.fillRect(0, 0, LW, 22);
    l.fillStyle = "rgba(228,228,208,0.6)"; l.font = "bold 17px sans-serif"; l.fillText("AQUAVAT 1000 L", 8, 17);
    l.fillStyle = "rgba(44,56,70,0.75)"; l.font = "bold 34px sans-serif"; l.fillText("WATER", 12, 62);
    l.font = "bold 14px sans-serif"; l.fillText("NOT FOR DRINKING", 12, 86);
    l.font = "10px sans-serif"; l.fillText("MAX 40 C  KEEP SEALED", 12, 106);
    for (let n = 0; n < 900; n++) { l.fillStyle = rand() < 0.5 ? "rgba(70,60,35,0.35)" : "rgba(205,205,180,0.3)"; l.fillRect(R(0, LW), R(0, LH), R(1, 3), R(1, 2)); }
    for (let n = 0; n < 40; n++) { l.fillStyle = "rgba(40,45,25,0.4)"; l.fillRect(R(0, LW), R(40, LH), R(1, 3), R(15, 60)); }
    l.globalCompositeOperation = "destination-out";
    for (let n = 0; n < 1300; n++) {
      const x = R(0, LW), y = R(0, LH);
      const edge = Math.min(x, LW - x, y, LH - y);
      const k = Math.sin(x * 0.09 + 1) * Math.cos(y * 0.13) + R(-0.3, 0.3);
      if (k > 0.5 - Math.min(0.5, 16 / (edge + 6))) l.fillRect(x, y, R(2, 10), R(2, 7));
    }
    for (let x = 0; x < LW; x += 3) { l.fillRect(x, 0, 3, R(0, 8)); l.fillRect(x, LH - R(0, 14), 3, 16); }
    for (let y = 0; y < LH; y += 3) { l.fillRect(LW - R(0, 38), y, 60, 3); l.fillRect(0, y, R(0, 8), 3); }
    l.fillRect(R(60, 120), R(20, 50), R(30, 50), 3);
    l.globalCompositeOperation = "source-over";
    const lx = W / 2 - 150, ly = rowAtY(0.46) - LH / 2;
    g.save(); g.globalAlpha = 0.5; g.drawImage(lc, lx, ly, LW, LH); g.restore();
    g.save(); g.globalCompositeOperation = "source-atop"; g.restore();
    for (let n = 0; n < 700; n++) { g.fillStyle = rgb(R(30, 70), R(40, 70), R(20, 40), R(0.05, 0.16)); g.fillRect(lx + R(0, LW), ly + R(0, LH), R(2, 8), R(2, 6)); }
    for (let n = 0; n < 26; n++) { const x = lx + R(5, LW - 5); for (let t = 0; t < R(15, 60); t += 3) { g.fillStyle = rgb(12, 22, 8, 0.2 * (1 - t / 60)); g.fillRect(x, ly + LH - 6 + t, R(1.5, 4), 3.5); } }
    g.fillStyle = "rgba(225,230,205,0.2)"; g.fillRect(lx, ly - 1, LW, 2); g.fillRect(lx - 1, ly, 2, LH);
    g.fillStyle = "rgba(10,16,8,0.28)"; g.fillRect(lx + 12, ly + LH - 4, LW - 40, 3);
  }

  // 6 scratches: pale, low, on the dragged side (right of front)
  for (let n = 0; n < 190; n++) {
    const x = rand() < 0.75 ? R(crushX - 160, crushX + 160) : R(0, W), y = BODY - Math.pow(rand(), 1.6) * 520, a = R(-0.5, 0.5), len = R(8, 55);
    g.strokeStyle = rand() < 0.75 ? `rgba(215,225,195,${R(0.15, 0.4)})` : `rgba(15,22,10,${R(0.25, 0.5)})`;
    g.lineWidth = R(0.5, 1.2); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  // lid: darker, grubby cap with a pale worn rim
  g.fillStyle = "rgba(30,50,28,0.3)"; g.fillRect(0, 0, W, rowLid - 8);
  // bottom strip: fittings (outlet and stub), dark crusted
  for (let n = 0; n < 9000; n++) {
    g.fillStyle = rand() < 0.5 ? `rgba(140,150,120,${R(0.05, 0.2)})` : `rgba(5,8,4,${R(0.2, 0.5)})`;
    g.fillRect(R(0, W), R(BODY, 1024), R(1, 3), 1 + rand() * 2);
  }
  g.fillStyle = "rgba(5,10,4,0.35)"; g.fillRect(0, BODY + 100, W, 60);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

// ---------- the detailed surface: a point of ring i at angle th (0 at the front) ----------
const SRC = 20;
const sharp = (i) => i > 0 && i < P.length - 1 && (i <= 19 || i >= lidStart);
function surface(i, th) {
  let r = P[i][0], y = P[i][1];
  const jj = Math.round((th / (Math.PI * 2)) * SRC) % SRC;
  if (i >= lidStart && i < lidStart + 3) { // the chewed lid: only ever read at the detailed model's own corners
    r += (jj % 2 ? 0.008 : 0);
    if (jj >= 3 && jj <= 6) r -= 0.012 * (jj === 4 || jj === 5 ? 1.2 : 0.6);
    if (jj === 13) r -= 0.008;
  }
  const dth = Math.atan2(Math.sin(th - 4.0), Math.cos(th - 4.0));
  const w = Math.exp(-Math.pow(dth / 0.7, 2));
  const hh = smooth(0.58, 0.8, y) * (1 - smooth(0.88, 0.9, y));
  if (r > 0.17) { r *= 1 - 0.27 * w * hh; y -= 0.10 * w * hh; }
  const dt2 = Math.atan2(Math.sin(th - 1.6), Math.cos(th - 1.6));
  const w2 = Math.exp(-Math.pow(dt2 / 0.4, 2));
  if (y < 0.5 && y > 0.04 && r > 0.3) r -= 0.02 * w2 * smooth(0.04, 0.12, y);
  if (r > 0.3) r *= 1 + 0.004 * Math.sin(th * 3 + y * 5);
  return { r, y };
}

// the detailed model's shading: its own rings, split at hard edges, smoothed the same way
function sourceNormals() {
  const rows = [];
  for (let i = 0; i < P.length; i++) {
    if (sharp(i)) rows.push({ i, cut: true }, { i, cut: false }); else rows.push({ i, cut: false });
  }
  const NC = SRC + 1, pos = new Float32Array(rows.length * NC * 3), idx = [];
  rows.forEach((row, ri) => {
    for (let j = 0; j < NC; j++) {
      const th = (j / SRC) * Math.PI * 2, { r, y } = surface(row.i, th);
      pos.set([r * Math.sin(th), y, r * Math.cos(th)], (ri * NC + j) * 3);
    }
  });
  for (let ri = 0; ri < rows.length - 1; ri++) {
    if (rows[ri].cut) continue;
    for (let j = 0; j < SRC; j++) {
      const p0 = ri * NC + j, p1 = p0 + 1, p2 = p0 + NC, p3 = p2 + 1;
      idx.push(p0, p1, p2, p1, p3, p2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  const at = (ri, j) => new THREE.Vector3().fromBufferAttribute(n, ri * NC + j);
  const col = (ri, j) => (j % SRC === 0 ? at(ri, 0).add(at(ri, SRC)).normalize() : at(ri, j % SRC));
  // ring i as seen by the band above it ("up") or below it
  return (i, up, th) => {
    const ri = rows.findIndex((row) => row.i === i && (!sharp(i) || row.cut !== up));
    const f = ((((th / (Math.PI * 2)) % 1) + 1) % 1) * SRC, j = Math.floor(f + 1e-6), t = Math.max(0, f - j);
    return col(ri, j).lerp(col(ri, j + 1), t).normalize();
  };
}

// ---------- the two snapped fittings, as the detailed model lathes them ----------
function sourceStub(prof, sides, jag, seed) {
  const rr = rng(seed), nr = prof.length, nc = sides + 1;
  const p = new Float32Array(nr * nc * 3), ix = [];
  for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) {
    const th = (j / sides) * Math.PI * 2;
    let r = prof[i][0], t = prof[i][1];
    if (jag.includes(i)) t += (rr() - 0.5) * 0.02 + (j % sides === 2 ? -0.012 : 0);
    // the last corner is the first one again: the detailed model jags it afresh, which leaves a slit
    if (j === sides) t = p[i * nc * 3 + 1];
    p.set([r * Math.sin(th), t, r * Math.cos(th)], (i * nc + j) * 3);
  }
  for (let i = 0; i < nr - 1; i++) for (let j = 0; j < sides; j++) {
    const a = i * nc + j, b = a + 1, c = a + nc, d = c + 1;
    ix.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return { pos: p, nrm: g.attributes.normal, nc, sides };
}

// ---------- building ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

function builder() {
  let pos = [], nrm = [], uv = [], idx = [];
  const add = (p, n, u, v) => { pos.push(p.x, p.y, p.z); nrm.push(n.x, n.y, n.z); uv.push(u, v); return pos.length / 3 - 1; };
  const tri = (a, b, c) => { if (a !== b && b !== c && a !== c) idx.push(a, b, c); };
  const take = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    pos = []; nrm = []; uv = []; idx = [];
    return g;
  };
  // a flat many-cornered face, zig-zagged so no sliver fans out from one corner
  const face = (ids) => {
    let lo = 0, hi = ids.length - 1;
    while (hi - lo > 1) { tri(ids[lo], ids[lo + 1], ids[hi]); lo++; if (hi - lo > 1) { tri(ids[lo], ids[hi - 1], ids[hi]); hi--; } }
  };
  // a band between two rings that may not have the same number of corners; each corner is { id, th }, going round once
  const band = (a, b) => {
    const loop = (r) => [...r, { id: r[0].id2 ?? r[0].id, th: r[0].th + TAU }];
    const low = loop(a), high = loop(b);
    let i = 0, k = 0;
    while (i < low.length - 1 || k < high.length - 1) {
      const up = k === high.length - 1 || (i < low.length - 1 && low[i].th + low[i + 1].th <= high[k].th + high[k + 1].th);
      if (up) { tri(low[i].id, low[i + 1].id, high[k].id); i++; }
      else { tri(low[i].id, high[k + 1].id, high[k].id); k++; }
    }
  };
  return { add, tri, take, face, band };
}

export default function make(step) {
  const under = step === "under";
  const SIDES = under ? 14 : 16;
  // fewer corners than the detailed model's 20, so they stand a little further out: the same way round
  const grow = (SRC * Math.sin(Math.PI / SRC)) / (SIDES * Math.sin(Math.PI / SIDES));
  const B = builder(), normal = sourceNormals();
  const material = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.66, metalness: 0.0, color: 0xf2f2ea });
  const group = new THREE.Group();
  group.name = "water tank";
  const part = (name) => { const m = new THREE.Mesh(B.take(), material); m.name = name; group.add(m); };

  const point = (i, th, out = grow) => { const { r, y } = surface(i, th); return V(r * out * Math.sin(th), y, r * out * Math.cos(th)); };
  const corner = (i, th, n, row = i) => ({ id: B.add(point(i, th), n, th / TAU + 0.5, vOf(row)), th });
  // a whole ring; its last corner is its first one again, further round the picture
  const ring = (i, up) => {
    const c = Array.from({ length: SIDES + 1 }, (_, j) => corner(i, (j / SIDES) * TAU, normal(i, up, (j / SIDES) * TAU)));
    c[0].id2 = c[SIDES].id;
    return c.slice(0, SIDES);
  };
  // a flat face, its picture laid straight on it from a plain patch: cx, cy in the canvas, half its width there
  const flat = (points, n, cx, cy, half, size) => points.map((p) => B.add(p, n, (cx + (p.x / size) * half) / 1024, 1 - (cy + (p.z / size) * half) / 1024));

  /* ---------- the foot and the five ribs ---------- */
  B.face(flat(Array.from({ length: SIDES }, (_, j) => point(1, (-j / SIDES) * TAU)), V(0, -1, 0), 410, 735, 40, 0.47));
  for (let i = 1; i < 19; i++) B.band(ring(i, true), ring(i + 1, false));
  part("ribbed wall");

  /* ---------- the dome, slumped at the back left, up to the lid ---------- */
  const r19 = ring(19, true), r20 = ring(20, true), r21 = ring(21, true), r22 = ring(22, true), r23 = ring(23, true);
  B.band(r19, r20); B.band(r20, r21); B.band(r21, r22); B.band(r22, r23);
  // the lid's corners: every other one of the detailed model's, and the bite out of it
  const lidAt = [1, 3, 4, 5, 7, 9, 11, 13, 15, 17, 19].map((j) => (j / SRC) * TAU);
  const lidRing = (at, n, row) => {
    const make = (th, more) => B.add(at(th), n(th), (th + more) / TAU + 0.5, vOf(row));
    const c = lidAt.map((th) => ({ id: make(th, 0), th }));
    c[0].id2 = make(lidAt[0], TAU);
    return c;
  };
  const foot = lidRing((th) => point(25, th, 1), (th) => normal(25, false, th), 25);
  // where the slump drops away beside the lid, the dome keeps its last ring, so the edge above the hollow stays
  const mid = r23.map((c, j) => {
    const th = c.th, a = surface(23, th), m = surface(24, th), b = surface(25, th);
    const t = (a.r - m.r) / (a.r - b.r), off = Math.abs(a.y + (b.y - a.y) * t - m.y);
    return off > 0.006 ? corner(24, th, normal(24, true, th)) : c;
  });
  mid[0].id2 = r23[0].id2;
  if (mid.some((c, j) => c !== r23[j])) B.band(r23, mid);
  B.band(mid, foot);
  part("dome");

  /* ---------- the chewed lid ---------- */
  const lidTop = (th) => { const { r } = surface(26, th); return V((r - 0.004) * Math.sin(th), 0.946, (r - 0.004) * Math.cos(th)); };
  B.band(lidRing((th) => point(25, th, 1), (th) => normal(25, true, th), 25), lidRing(lidTop, (th) => normal(26, false, th), 27));
  // the chewed edge makes the top a shape with a notch, so it is cut up as that shape
  const top = lidAt.map(lidTop);
  const topIds = flat(top, V(0, 1, 0), 180, 34, 30, 0.168);
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(top.map((p) => new THREE.Vector2(p.x, -p.z)), [])) B.tri(topIds[a], topIds[b], topIds[c]);
  part("lid");

  /* ---------- the snapped outlet at the foot and the overflow stub at the back ---------- */
  // rings: indices of the detailed model's own, or a ring made up as [radius, along]
  // the two snapped pipes: six sides where the detailed stubs have eight, a little bigger to keep their width. Rings are
  // [profile row, radius, height],
  // ending on the floor of the mouth, or on the inner edge of the broken rim
  const SIX = 6, WIDE = (8 * Math.sin(Math.PI / 8)) / (SIX * Math.sin(Math.PI / SIX));
  const fitting = (prof, jag, seed, broken, rings, floor, vA, vB, move) => {
    const s = sourceStub(prof, 8, jag, seed);
    // j: our corner; the first is turned back half a side, which keeps the deep notch on the side it was on
    const turn = (j) => (j / SIX - 1 / 12) * TAU;
    const normal = (i, j) => {
      const f = ((j / SIX - 1 / 12 + 1) % 1) * 8, k = Math.floor(f + 1e-6), t = Math.max(0, f - k);
      const read = (c) => new THREE.Vector3().fromBufferAttribute(s.nrm, i * s.nc + c);
      return read(k).lerp(read(Math.min(8, k + 1)), t).normalize();
    };
    const vAt = (i) => vA + (vB - vA) * (i / (prof.length - 1));
    const ring = (i, r = prof[i][0], t = prof[i][1], deep = i) => Array.from({ length: SIX + 1 }, (_, j) => {
      // a jagged ring takes its six heights from six of the detailed rim's eight
      const y = jag.includes(i) ? s.pos[(i * s.nc + broken[j % SIX]) * 3 + 1] : t;
      return B.add(move(new THREE.Vector3(r * WIDE * Math.sin(turn(j)), y, r * WIDE * Math.cos(turn(j)))), move(normal(deep, j), true), j / SIX, vAt(deep));
    });
    const band = (a, b) => { for (let j = 0; j < SIX; j++) { B.tri(a[j], a[j + 1], b[j]); B.tri(a[j + 1], b[j + 1], b[j]); } };
    const made = rings.map(([i, r, t]) => ring(i, r, t));
    for (let i = 0; i < made.length - 1; i++) band(made[i], made[i + 1]);
    // the mouth. With a floor row given there is no recess: a lid on the jagged inner rim, shaded and painted like the
    // floor that lay behind it. The overflow stub keeps its recess, whose far wall shows through its loose inner end.
    B.face((floor === null ? made.at(-1) : ring(rings.at(-1)[0], undefined, undefined, floor)).slice(0, SIX));
  };
  const turned = (angle, x, y, z) => (v, isNormal) => { v.applyAxisAngle(V(1, 0, 0), angle); return isNormal ? v : v.add(V(x, y, z)); };
  fitting([[0.05, -0.03], [0.05, 0.035], [0.066, 0.04], [0.066, 0.065], [0.036, 0.07], [0.036, 0.105], [0.036, 0.118], [0.022, 0.118], [0.022, 0.09], [0, 0.09]],
    [6, 7], 5, [7, 1, 2, 3, 4, 6], [[2, 0.066, 0.02], [3], [4], [6], [7]], 8, 0.08, 0.2, turned(Math.PI / 2, 0.02, 0.115, 0.485));
  part("outlet");
  fitting([[0.04, -0.03], [0.04, 0.03], [0.03, 0.035], [0.03, 0.065], [0.03, 0.078], [0.018, 0.078], [0.018, 0.05], [0, 0.05]],
    [4, 5], 9, [7, 1, 2, 3, 4, 6], [[0], [1], [2], [4], [5], [6]], null, 0.2, 0.3, turned(-Math.PI / 2 - 0.35, -0.08, 0.72, -0.46));
  part("overflow stub");
  return group;
}
