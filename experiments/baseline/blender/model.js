import * as THREE from "three";

// Blender, baseline. The wall of the jar is one skin drawn from both faces, with the print on a
// thin label of its own. Buttons and their wells are paint. Jar, handle, foot and blades lift off.

const TS = 1024;
// cells of the old picture (what paintOld draws)
const CELLS = {
  jarOut: { x: 0, y: 0, w: 640, h: 480 },
  dark: { x: 640, y: 0, w: 384, h: 240 },
  steel: { x: 640, y: 240, w: 384, h: 240 },
  base: { x: 0, y: 480, w: 1024, h: 210 },
  jarIn: { x: 0, y: 690, w: 480, h: 334 },
  plate: { x: 500, y: 700, w: 400, h: 187 },
  button: { x: 910, y: 700, w: 100, h: 100 },
  copper: { x: 910, y: 820, w: 60, h: 60 },
};
// cells of the new picture. jar and base take the whole width, so they wrap round with no extra corners
const NEW = {
  jar: { x: 0, y: 0, w: 1024, h: 480 },
  base: { x: 0, y: 480, w: 1024, h: 210 },
  label: { x: 3, y: 693, w: 140, h: 328 },
  plate: { x: 150, y: 700, w: 400, h: 187 },
  dark: { x: 560, y: 700, w: 240, h: 150 },
  steel: { x: 560, y: 860, w: 240, h: 150 },
  copper: { x: 810, y: 700, w: 60, h: 60 },
  collarTop: { x: 820, y: 790, w: 160, h: 160 },
};
const uvOf = (c, u, v) => [(c.x + 2 + u * (c.w - 4)) / TS, 1 - (c.y + 2 + (1 - v) * (c.h - 4)) / TS];
// full width: u may run below 0 or past 1
const uvWrap = (c, u, v) => [u, 1 - (c.y + 2 + (1 - v) * (c.h - 4)) / TS];

const JAR_Y0 = 0.172, JAR_Y1 = 0.4005;
const JAR = [
  { y: 0.172, hw: 0.0415, r: 0.028 },
  { y: 0.230, hw: 0.0450, r: 0.026 },
  { y: 0.310, hw: 0.0525, r: 0.022 },
  { y: 0.380, hw: 0.0568, r: 0.018 },
  { y: 0.392, hw: 0.0578, r: 0.0165 },
];
const CZ = -0.010;
const wallZ = (y) => (y <= 0.07 ? 0.09 - (0.003 * Math.max(0, y - 0.006)) / 0.064 : 0.087 - (0.008 * Math.min(1, (y - 0.07) / 0.03)));
// the jar wall here is one straight face from foot to flare
const lerp = (a, b, t) => a + (b - a) * t;
const wallAt = (y) => { const t = (y - 0.172) / 0.22; return [lerp(0.0415, 0.0578, t), lerp(0.028, 0.0165, t)]; };

function jarLevels() {
  const J = [...JAR, { y: JAR_Y1, hw: 0.0585, r: 0.0165 }];
  const at = (y) => {
    for (let i = 0; i < J.length - 1; i++) {
      if (y >= J[i].y && y <= J[i + 1].y) {
        const t = (y - J[i].y) / (J[i + 1].y - J[i].y);
        return [J[i].hw + (J[i + 1].hw - J[i].hw) * t, J[i].r + (J[i + 1].r - J[i].r) * t];
      }
    }
    return [J[J.length - 1].hw, J[J.length - 1].r];
  };
  const out = [];
  let V = 0, next = 0.25;
  for (let y = 0.176; y < 0.4; y += 0.0005) {
    const [hw, r] = at(y);
    const h = hw - 0.003, rr = r - 0.003;
    V += (4 * h * h - (4 - Math.PI) * rr * rr) * 0.0005;
    while (V * 1000 >= next) {
      out.push({ L: next, v: (y - JAR_Y0) / (JAR_Y1 - JAR_Y0) });
      next += 0.25;
    }
  }
  return out;
}

// ---- texture ----
// The old picture, painted as before (same random run) but with no print on the jar; atlas() then lays it out again.
function paintOld() {
  const c = document.createElement("canvas");
  c.width = c.height = TS;
  const g = c.getContext("2d");
  let seed = 20261209;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const inCell = (cell, fn) => {
    g.save(); g.beginPath(); g.rect(cell.x, cell.y, cell.w, cell.h); g.clip(); g.translate(cell.x, cell.y);
    fn(cell.w, cell.h); g.restore();
  };
  const blot = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  const speck = (w, h, n, A, B, amax) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? A : B},${rnd() * amax})`;
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
    }
  };
  const levels = jarLevels();

  const crack = (pts, w) => {
    g.lineJoin = "round"; g.lineCap = "round";
    g.strokeStyle = "rgba(35,35,38,0.9)"; g.lineWidth = w;
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
    g.strokeStyle = "rgba(255,255,252,0.95)"; g.lineWidth = Math.max(1, w * 0.5);
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0] + 1.5, p[1]) : g.moveTo(p[0] + 1.5, p[1]))); g.stroke();
  };
  const jag = (x0, y0, x1, y1, n, amp) => {
    const out = [[x0, y0]];
    for (let i = 1; i < n; i++) {
      const t = i / n;
      out.push([x0 + (x1 - x0) * t + (rnd() - 0.5) * amp, y0 + (y1 - y0) * t + (rnd() - 0.3) * amp * 0.3]);
    }
    out.push([x1, y1]);
    return out;
  };

  const drawJar = (w, h, print) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = "rgba(208,218,214,0.58)"; g.fillRect(0, 0, w, h);
    const k = w / 640;
    for (let i = 0; i < 110; i++) {
      const light = rnd() < 0.55;
      blot(rnd() * w, rnd() * h, (18 + rnd() * 60) * k, light ? "244,246,240" : "150,148,112", light ? 0.28 : 0.2);
    }
    // residue and limescale at the bottom, a mineral line higher up
    const gr = g.createLinearGradient(0, h, 0, h * 0.62);
    gr.addColorStop(0, "rgba(140,112,62,0.62)"); gr.addColorStop(1, "rgba(140,112,62,0)");
    g.fillStyle = gr; g.fillRect(0, h * 0.62, w, h * 0.38);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(250,248,235,${0.1 + rnd() * 0.2})`;
      const x = rnd() * w, y = rnd() * h * 0.7;
      g.fillRect(x, y, 1 + rnd() * 3, 10 + rnd() * h * 0.3);
    }
    g.fillStyle = "rgba(236,230,208,0.5)";
    for (let x = 0; x < w; x += 8) g.fillRect(x, h * 0.66 + Math.sin(x * 0.07) * 3 + rnd() * 3, 9, 5 + rnd() * 5);
    // the print is on the label; only its pale wear stays here
    if (print) {
      // wear on the print
      for (let i = 0; i < 30; i++) blot(w * (0.42 + rnd() * 0.18), rnd() * h, (4 + rnd() * 10) * k, "205,214,208", 0.7);
    }
    // cracks: one long split from the rim, one star low on the left
    crack(jag(w * 0.62, 0, w * 0.55, h * 0.58, 9, 18 * k), 3.2 * k);
    crack(jag(w * 0.57, h * 0.30, w * 0.66, h * 0.46, 5, 12 * k), 2.2 * k);
    crack(jag(w * 0.55, h * 0.58, w * 0.50, h * 0.74, 4, 12 * k), 2.4 * k);
    const sx = w * 0.40, sy = h * 0.78;
    for (let a = 0; a < 7; a++) {
      const ang = a * 0.9 + 0.3, L = (40 + rnd() * 70) * k;
      crack(jag(sx, sy, sx + Math.cos(ang) * L, sy + Math.sin(ang) * L, 4, 10 * k), 2.2 * k);
    }
  };

  // jar, printed outside
  inCell(CELLS.jarOut, (w, h) => drawJar(w, h, true));
  // jar, plain inside
  inCell(CELLS.jarIn, (w, h) => drawJar(w, h, false));

  // dark plastic: collar, foot, hub, handle, cord
  inCell(CELLS.dark, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#2a2927"); gr.addColorStop(1, "#171615");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    speck(w, h, 2500, "90,88,84", "0,0,0", 0.22);
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `rgba(150,148,140,${0.08 + rnd() * 0.12})`; g.lineWidth = 1 + rnd();
      const x = rnd() * w, y = rnd() * h;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 40, y + (rnd() - 0.5) * 12); g.stroke();
    }
    for (let i = 0; i < 18; i++) blot(rnd() * w, rnd() * h, 12 + rnd() * 30, "200,190,150", 0.12);
    for (let i = 0; i < 10; i++) blot(rnd() * w, rnd() * h * 0.5 + h * 0.5, 10 + rnd() * 25, "150,115,70", 0.18);
  });

  // steel: blades and hub
  inCell(CELLS.steel, (w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, "#a9acaa"); gr.addColorStop(0.5, "#c6c8c4"); gr.addColorStop(1, "#8f9290");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? "255,255,255" : "40,40,40"},${rnd() * 0.12})`;
      g.fillRect(0, rnd() * h, w, 1 + rnd());
    }
    for (let i = 0; i < 40; i++) blot(rnd() * w, rnd() * h, 8 + rnd() * 30, "150,72,28", 0.45);
    for (let i = 0; i < 12; i++) blot(rnd() * w, rnd() * h, 6 + rnd() * 16, "70,40,24", 0.5);
  });

  // base: yellowed cream plastic, wrapping round, front centre at x = 512
  inCell(CELLS.base, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#e4dabb"); gr.addColorStop(0.5, "#d6caa6"); gr.addColorStop(0.85, "#bdae86"); gr.addColorStop(1, "#8a7c59");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) blot(rnd() * w, rnd() * h, 30 + rnd() * 80, rnd() < 0.6 ? "172,140,58" : "120,100,70", 0.08 + rnd() * 0.1);
    speck(w, h, 5000, "60,50,35", "250,245,225", 0.18);
    // dark foot band
    g.fillStyle = "#2b2724"; g.fillRect(0, h - 12, w, 12);
    g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, h - 17, w, 5);
    // retro stripe
    g.fillStyle = "rgba(98,66,44,0.85)"; g.fillRect(0, 20, w, 5);
    g.fillStyle = "rgba(98,66,44,0.6)"; g.fillRect(0, 29, w, 2);
    // drips and stains
    for (let i = 0; i < 60; i++) {
      const x = rnd() * w, y0 = rnd() * h * 0.5, len = 20 + rnd() * 90, ww = 2 + rnd() * 5;
      const dg = g.createLinearGradient(0, y0, 0, y0 + len);
      dg.addColorStop(0, "rgba(110,85,50,0)"); dg.addColorStop(0.3, "rgba(110,85,50,0.2)"); dg.addColorStop(1, "rgba(110,85,50,0)");
      g.fillStyle = dg; g.fillRect(x, y0, ww, len);
    }
    // dried smoothie splashes, front right
    for (let i = 0; i < 22; i++) {
      const x = 560 + rnd() * 200, y = 15 + rnd() * 120;
      blot(x, y, 3 + rnd() * 12, rnd() < 0.5 ? "150,64,78" : "96,120,60", 0.35 + rnd() * 0.3);
    }
    // rust at the foot
    for (let i = 0; i < 40; i++) blot(rnd() * w, h - 14 - rnd() * 26, 4 + rnd() * 12, "150,72,28", 0.3);
    // scuffs
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `rgba(245,240,225,${0.15 + rnd() * 0.2})`; g.lineWidth = 1 + rnd();
      const x = rnd() * w, y = rnd() * h * 0.8;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + rnd() * 30, y + (rnd() - 0.5) * 8); g.stroke();
    }
    // brand above the button plate, worn
    g.font = "bold 24px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    try { g.letterSpacing = "4px"; } catch (e) { /* older canvas */ }
    g.fillStyle = "rgba(92,60,40,0.82)"; g.fillText("BLENDRO", 516, 58);
    try { g.letterSpacing = "0px"; } catch (e) { /* older canvas */ }
    for (let i = 0; i < 20; i++) blot(450 + rnd() * 130, 50 + rnd() * 18, 2 + rnd() * 5, "214,204,170", 0.7);
    // rating sticker on the left side
    g.fillStyle = "#e9e3d0"; g.fillRect(190, 72, 140, 66);
    g.fillStyle = "rgba(60,55,50,0.8)"; g.font = "bold 11px sans-serif"; g.textAlign = "left";
    g.fillText("MODEL B-500", 198, 86);
    g.font = "9px sans-serif";
    g.fillText("120 V   60 Hz   400 W", 198, 102); g.fillText("5 SPEED   PULSE", 198, 114); g.fillText("NOT FOR DISHWASHER", 198, 126);
    blot(310, 134, 16, "120,95,55", 0.5);
    // cord grommet at the back, either side of the seam
    g.fillStyle = "#1c1a19";
    g.beginPath(); g.arc(0, 147, 13, 0, 7); g.fill(); g.beginPath(); g.arc(w, 147, 13, 0, 7); g.fill();
  });

  // button plate: dark, faded labels, dark wells round each button
  inCell(CELLS.plate, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#343231"); gr.addColorStop(1, "#242322");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(210,205,190,0.25)"; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10);
    const xs = [-30, -10, 10, 30].map((mm) => (mm + 45) * (w / 90));
    const labels = ["STIR", "MIX", "PUREE", "PULSE"];
    g.font = "bold 20px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    xs.forEach((x, i) => {
      g.fillStyle = "rgba(226,214,180,0.62)"; g.fillText(labels[i], x, 38);
      g.fillStyle = "#0b0b0b";
      g.beginPath(); g.roundRect(x - 40, 109 - 54, 80, 108, 10); g.fill();
    });
    speck(w, h, 800, "200,190,160", "0,0,0", 0.2);
    for (let i = 0; i < 10; i++) blot(rnd() * w, rnd() * h, 10 + rnd() * 25, "170,130,70", 0.18);
  });

  inCell(CELLS.button, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#5a5755"); gr.addColorStop(1, "#3c3a38");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    speck(w, h, 200, "200,190,170", "0,0,0", 0.2);
    blot(50, 50, 30, "170,130,70", 0.2);
  });
  inCell(CELLS.copper, (w, h) => { g.fillStyle = "#b5703a"; g.fillRect(0, 0, w, h); blot(30, 30, 20, "230,160,100", 0.5); });

  return c;
}

// ---- the new picture ----
const LS0 = -0.027, LS1 = 0.055, LY0 = 0.184, LY1 = 0.392; // what the label covers, in metres

function atlas() {
  const old = paintOld();
  const c = document.createElement("canvas");
  c.width = c.height = TS;
  const g = c.getContext("2d");
  const put = (from, to) => {
    const d = (x, y, w, h) => g.drawImage(old, from.x, from.y, from.w, from.h, x, y, w, h);
    if (to.w < TS) d(to.x - 3, to.y - 3, to.w + 6, to.h + 6); // a margin, so filtering stays inside
    d(to.x, to.y, to.w, to.h);
  };
  // buttons, painted into their wells on the plate (old picture, then copied)
  const og = old.getContext("2d"), P = CELLS.plate;
  [-30, -10, 10, 30].forEach((mm, i) => {
    const out = [1.4, 1.0, 2.6, 0.8][i];
    const x = P.x + (mm + 45) * (P.w / 90) - 35, y = P.y + 60, w = 70, h = 98;
    og.drawImage(old, CELLS.button.x, CELLS.button.y, 100, 100, x, y, w, h);
    og.fillStyle = `rgba(190,184,172,${0.25 + out * 0.1})`; og.fillRect(x, y, w, 7);
    og.fillStyle = "rgba(150,146,138,0.3)"; og.fillRect(x, y, 4, h);
    og.fillStyle = "rgba(0,0,0,0.55)"; og.fillRect(x, y + h - 7, w, 7); og.fillRect(x + w - 4, y, 4, h);
  });
  put(CELLS.jarOut, NEW.jar);
  put(CELLS.base, NEW.base);
  put(CELLS.plate, NEW.plate);
  put(CELLS.dark, NEW.dark);
  put(CELLS.steel, NEW.steel);
  put(CELLS.copper, NEW.copper);
  paintLabel(g);
  // the collar's top: dark, with a soft light line round its edge where the groove starts
  const T = NEW.collarTop, k = (T.w - 4) / 0.1162;
  g.drawImage(old, CELLS.dark.x, CELLS.dark.y, 200, 200, T.x - 3, T.y - 3, T.w + 6, T.h + 6);
  g.fillStyle = "rgba(0,0,0,0.6)"; // the shadow of the gap round the foot
  g.beginPath(); g.roundRect(T.x + 2 + 0.0024 * k, T.y + 2 + 0.0024 * k, T.w - 4 - 0.0048 * k, T.h - 4 - 0.0048 * k, 0.027 * k); g.fill();
  g.strokeStyle = "rgba(120,116,106,0.6)"; g.lineWidth = 0.0024 * k;
  g.beginPath(); g.roundRect(T.x + 2 + 0.0012 * k, T.y + 2 + 0.0012 * k, T.w - 4 - 0.0024 * k, T.h - 4 - 0.0024 * k, 0.028 * k); g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

// the measuring scale, drawn in true lengths: across is the distance round the jar from the front
// centre line, up is height, so nothing shears on the narrowing faces
function paintLabel(g) {
  const L = NEW.label;
  let seed = 91;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const kx = (L.w - 4) / (LS1 - LS0), ky = (L.h - 4) / (LY1 - LY0);
  const c = document.createElement("canvas");
  c.width = L.w; c.height = L.h;
  const d = c.getContext("2d");
  const around = (y) => { const [hw, r] = wallAt(y); return 8 * (hw - r) + 2 * Math.PI * r; };
  const H = JAR_Y1 - JAR_Y0, mm = H / 480; // metres in one pixel of the old print, up and down
  // draw with x in old-picture pixels (640 round) and y in old pixels, 0 at the middle of the mark
  const at = (y, fn) => {
    d.save();
    d.translate(2 - LS0 * kx, 2 + (LY1 - y) * ky);
    d.scale((around(y) / 640) * kx, mm * ky);
    fn(); d.restore();
  };
  const X = (u) => (u - 0.5) * 640;
  d.textBaseline = "middle";
  jarLevels().forEach((lv) => {
    const major = Math.abs(lv.L % 0.5) < 1e-6;
    at(JAR_Y0 + lv.v * H, () => {
      d.fillStyle = "rgba(28,32,38,0.8)";
      const x0 = X(major ? 0.45 : 0.472), x1 = X(0.535);
      d.fillRect(x0, -1.5, x1 - x0, major ? 3 : 2);
      d.font = "bold 17px sans-serif"; d.textAlign = "left";
      if (major) d.fillText(lv.L === 0.5 ? "0.5 L" : (lv.L % 1 ? lv.L.toFixed(1) : lv.L.toFixed(0)) + " L", X(0.545), 0);
      else d.fillRect(x1, -1.5, 640 * 0.012, 3);
    });
  });
  at(JAR_Y0 + 0.87 * H, () => {
    d.font = "bold 15px sans-serif"; d.textAlign = "center"; d.fillStyle = "rgba(28,32,38,0.75)"; d.fillText("MAX", 0, 0);
  });
  d.globalCompositeOperation = "destination-out"; // flaked print
  for (let i = 0; i < 16; i++) {
    const x = rnd() * L.w, y = rnd() * L.h, r = 3 + rnd() * 8;
    const gr = d.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(0,0,0,0.7)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    d.fillStyle = gr; d.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  g.clearRect(L.x - 3, L.y - 3, L.w + 6, L.h + 6);
  g.drawImage(c, L.x, L.y);
}

// ---- rounded-rectangle rings: seg pieces to a corner, from the back right, s = distance from the back centre ----
function ring(o, seg) {
  const { hw, r } = o, hd = o.hd ?? hw;
  const centres = [[hw - r, -(hd - r), -90], [hw - r, hd - r, 0], [-(hw - r), hd - r, 90], [-(hw - r), -(hd - r), 180]];
  const flat = [2 * (hd - r), 2 * (hw - r), 2 * (hd - r), 2 * (hw - r)];
  const pts = [];
  let s = hw - r;
  centres.forEach(([cx, cz, a0], c) => {
    for (let k = 0; k <= seg; k++) {
      const a = ((a0 + (90 * k) / seg) * Math.PI) / 180;
      pts.push({ x: cx + r * Math.cos(a), z: cz + r * Math.sin(a), s: s + (r * Math.PI * k) / (2 * seg) });
    }
    s += (r * Math.PI) / 2 + flat[c];
  });
  return { pts, total: 4 * (hw - r) + 4 * (hd - r) + 2 * Math.PI * r };
}

// normals of the detailed surface, from a finely cut copy of it (6 pieces to a corner)
function fineNormals(secs) {
  const p = [], idx = [], n = 28;
  secs.forEach((o) => ring(o, 6).pts.forEach((q) => p.push(q.x, o.y, q.z)));
  for (let k = 0; k < secs.length - 1; k++)
    for (let i = 0; i < n; i++) {
      const a = k * n + i, b = k * n + ((i + 1) % n), c = b + n, d = a + n;
      idx.push(a, c, b, a, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const N = g.attributes.normal;
  return (k, c, j) => new THREE.Vector3().fromBufferAttribute(N, k * n + c * 7 + j);
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);

class Builder {
  constructor() { this.p = []; this.n = []; this.uv = []; this.idx = []; }
  vert(p, n, uv) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.uv.push(uv[0], uv[1]); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.idx.push(a, b, c); }
  // flat polygon, corners anticlockwise seen from its face
  face(pts, uvs, normal) {
    const n = normal || pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
    const ids = pts.map((p, i) => this.vert(p, n, uvs[i]));
    for (let i = 1; i < pts.length - 1; i++) this.tri(ids[0], ids[i], ids[i + 1]);
  }
  // secs: { y, hw, r, v, d: which detailed ring the shading comes from }
  strip(secs, fine, cell, o = {}) {
    const cz = o.cz || 0;
    const rings = secs.map((s) => {
      const seg = s.seg || 2, { pts, total } = ring(s, seg);
      const ids = [], t = []; // t: how far round, to join rings cut differently
      for (let i = 0; i <= pts.length; i++) {
        const j = i % pts.length, q = pts[j], len = q.s + (i === pts.length ? total : 0);
        const nrm = fine(s.d, Math.floor(j / (seg + 1)), (j % (seg + 1)) * (6 / seg));
        const uv = o.wrap ? uvWrap(cell, 1 - len / total, s.v) : uvOf(cell, 1 - (len - pts[0].s) / total, s.v);
        ids.push(this.vert(V(q.x, s.y, cz + q.z), nrm, uv));
        t.push(i === pts.length ? 8 : 2 * Math.floor(j / (seg + 1)) + (j % (seg + 1)) / seg);
      }
      return { ids, t };
    });
    for (let k = 0; k < rings.length - 1; k++) {
      const A = rings[k], B = rings[k + 1];
      let i = 0, j = 0;
      while (i < A.ids.length - 1 || j < B.ids.length - 1) {
        const na = A.t[i + 1] ?? 99, nb = B.t[j + 1] ?? 99;
        if (Math.abs(na - nb) < 1e-6) {
          this.tri(A.ids[i], B.ids[j + 1], A.ids[i + 1]);
          this.tri(A.ids[i], B.ids[j], B.ids[j + 1]);
          i++; j++;
        } else if (na < nb) { this.tri(A.ids[i], B.ids[j], A.ids[i + 1]); i++; }
        else { this.tri(A.ids[i], B.ids[j], B.ids[j + 1]); j++; }
      }
    }
  }
  cap(s, cell, up, cz = 0, span = 0.8) {
    const { pts } = ring(s, 2), hd = s.hd ?? s.hw;
    const list = up ? [...pts].reverse() : pts;
    this.face(list.map((q) => V(q.x, s.y, cz + q.z)),
      list.map((q) => uvOf(cell, 0.5 + (q.x / (2 * s.hw)) * span, 0.5 - (q.z / (2 * hd)) * span)), V(0, up ? 1 : -1, 0));
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    return g;
  }
}

// a tube along a few points. profile: corners as [across, side] in units of the half sizes; ref is the side axis.
// lean: how far each corner's shading turns back to its flat face
function tube(b, pts, profile, size, ref, cell, lean, end) {
  const n = pts.length, m = profile.length;
  const len = [0];
  for (let i = 1; i < n; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const rings = pts.map((p, i) => {
    const before = i ? p.clone().sub(pts[i - 1]).normalize() : null, after = i < n - 1 ? pts[i + 1].clone().sub(p).normalize() : null;
    const T = (before && after ? before.clone().add(after) : before || after).normalize();
    const B = ref.clone().addScaledVector(T, -ref.dot(T)).normalize();
    const N = B.clone().cross(T);
    const miter = before && after ? Math.min(1.4, 1 / Math.max(0.3, Math.sqrt((1 + before.dot(after)) / 2))) : 1;
    const { a, b: bb } = size(len[i] / len[n - 1]);
    return { p, T, N, B, a, b: bb, at: profile.map(([u, v]) => {
      let q = p.clone().addScaledVector(N, a * u * miter).addScaledVector(B, bb * v);
      if (end.slide && (i === 0 || i === n - 1)) q = end.slide(q, T);
      return q;
    }) };
  });
  for (let j = 0; j < m; j++) {
    const k = (j + 1) % m;
    const mid = [(profile[j][0] + profile[k][0]) / 2, (profile[j][1] + profile[k][1]) / 2];
    const ids = rings.map((r, i) => [j, k].map((c, side) => {
      const dir = (u, v) => r.N.clone().multiplyScalar(u / r.a).addScaledVector(r.B, v / r.b).normalize();
      return b.vert(r.at[c], dir(...profile[c]).lerp(dir(...mid), lean).normalize(), uvOf(cell, len[i] / len[n - 1], (j + side) / m));
    }));
    for (let i = 0; i < n - 1; i++) {
      b.tri(ids[i][0], ids[i][1], ids[i + 1][1]);
      b.tri(ids[i][0], ids[i + 1][1], ids[i + 1][0]);
    }
  }
  const capAt = (i, forward, c) => {
    const list = forward ? rings[i].at : [...rings[i].at].reverse();
    const dot = uvOf(c, 0.5, 0.5);
    b.face(list, list.map(() => dot));
  };
  if (end.first) capAt(0, false, end.first);
  if (end.last) capAt(n - 1, true, end.last);
}

export default function make(step) {
  if (step === "under") return null;
  const tex = atlas();
  const mk = (name, o) => new THREE.MeshStandardMaterial({ name, map: tex, color: 0xffffff, ...o });
  const matBase = mk("cream", { roughness: 0.55, metalness: 0 });
  const matDark = mk("black", { roughness: 0.5, metalness: 0, side: THREE.DoubleSide });
  const matSteel = mk("steel", { roughness: 0.4, metalness: 0.35, side: THREE.DoubleSide });
  const matJar = mk("jar", { roughness: 0.4, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const matLabel = mk("print", { roughness: 0.4, metalness: 0, transparent: true, depthWrite: false });

  const group = new THREE.Group();
  group.name = "blender";
  const lift = new THREE.Group(); // what comes off the base
  lift.name = "jar assembly";
  const add = (name, b, m, parent = group, order = 0) => {
    const mesh = new THREE.Mesh(b.geometry(), m);
    mesh.name = name; mesh.renderOrder = order;
    parent.add(mesh);
  };
  group.add(lift);

  // base: the same five rings, two pieces to a corner
  const top = 0.1115;
  const baseSecs = [
    { y: 0, hw: 0.070, hd: 0.080, r: 0.016 },
    { y: 0.006, hw: 0.0798, hd: 0.0903, r: 0.022 },
    { y: 0.070, hw: 0.0768, hd: 0.0873, r: 0.024 },
    { y: 0.100, hw: 0.0693, hd: 0.0793, r: 0.030 },
    { y: top, hw: 0.0623, hd: 0.0723, r: 0.030 },
  ].map((s, d) => ({ ...s, d, v: s.y / top }));
  const base = new Builder(), under = new Builder();
  base.strip(baseSecs, fineNormals(baseSecs), NEW.base, { wrap: true });
  base.cap(baseSecs[4], NEW.base, true);
  under.cap(baseSecs[0], NEW.dark, false);
  add("base", base, matBase);
  add("base underside", under, matDark);

  // button plate: front and four edges
  const plate = new Builder();
  {
    const y0 = 0.036, y1 = 0.078, x = 0.045, zf = (y) => wallZ(y) + 0.0047, zb = (y) => wallZ(y) - 0.002;
    const F = [V(-x, y0, zf(y0)), V(x, y0, zf(y0)), V(x, y1, zf(y1)), V(-x, y1, zf(y1))];
    const K = [V(-x, y0, zb(y0)), V(x, y0, zb(y0)), V(x, y1, zb(y1)), V(-x, y1, zb(y1))];
    const full = [uvOf(NEW.plate, 0, 0), uvOf(NEW.plate, 1, 0), uvOf(NEW.plate, 1, 1), uvOf(NEW.plate, 0, 1)];
    const dot = uvOf(NEW.plate, 0.5, 0.5), flat = [dot, dot, dot, dot];
    plate.face(F, full);
    plate.face([F[3], F[2], K[2], K[3]], flat);
    plate.face([F[0], K[0], K[1], F[1]], flat);
    plate.face([K[0], F[0], F[3], K[3]], flat);
    plate.face([F[1], K[1], K[2], F[2]], flat);
  }
  add("button plate", plate, matDark);

  // collar, stays with the base: one band and a closed top
  const collarSecs = [
    { y: 0.1105, hw: 0.0603, r: 0.030 }, { y: 0.122, hw: 0.0592, r: 0.030 },
    { y: 0.130, hw: 0.0581, r: 0.029 }, { y: 0.130, hw: 0.0528, r: 0.026 },
  ];
  const cn = fineNormals(collarSecs), collar = new Builder();
  collar.strip([{ ...collarSecs[0], d: 0, v: 0 }, { ...collarSecs[2], d: 2, v: 1 }], cn, NEW.dark, { cz: CZ });
  collar.cap(collarSecs[2], NEW.collarTop, true, CZ, 1);
  add("collar", collar, matDark);

  // jar foot: neck, flange, step, and both ends closed
  const footSecs = [
    [0.128, 0.0500], [0.139, 0.0500], [0.1415, 0.0550], [0.150, 0.0550], [0.153, 0.0470], [0.172, 0.0436], [0.176, 0.0430],
  ].map(([y, hw]) => ({ y, hw, r: 0.028, v: (y - 0.128) / 0.048 }));
  const fn = fineNormals(footSecs), foot = new Builder();
  const grow = (i, y = footSecs[i].y) => ({ ...footSecs[i], y, hw: footSecs[i].hw + 0.0003, d: i, v: (y - 0.128) / 0.048 });
  foot.strip([grow(0, 0.130), grow(1), grow(2), grow(3), grow(4), grow(6)], fn, NEW.dark, { cz: CZ });
  foot.cap(grow(0, 0.130), NEW.dark, false, CZ);
  foot.cap(grow(6), NEW.dark, true, CZ);
  add("jar foot", foot, matDark, lift);

  // jar wall: one skin, straight from the foot to the flare, then the flare and the lip
  const jv = (y) => (y - JAR_Y0) / (JAR_Y1 - JAR_Y0);
  const jarSecs = [
    ...JAR,
    { y: 0.3985, hw: 0.0610, r: 0.018 },
    { y: 0.4005, hw: 0.0610, r: 0.018 },
    { y: 0.4005, hw: 0.0585, r: 0.0165 },
  ];
  const jn = fineNormals(jarSecs), jar = new Builder();
  const J = (i, d = i) => ({ ...jarSecs[i], d, v: jv(jarSecs[i].y) });
  // the rim's corners draw the outline, so it gets three pieces to a corner where the wall has two
  jar.strip([J(0), J(4, 3), { ...J(6), seg: 3 }, { ...J(7), seg: 3 }], jn, NEW.jar, { wrap: true, cz: CZ });
  add("jar", jar, matJar, lift, 2);

  // the print: the front face and half of the front right corner, half a millimetre proud
  const label = new Builder();
  {
    const P = 0.0005, rows = [LY0, 0.390].map((y) => {
      const [hw, r] = wallAt(y), flat = hw - r, chord = 2 * r * Math.sin(Math.PI / 8);
      const c45 = flat + r * Math.SQRT1_2;
      return [
        { s: Math.max(LS0, -flat), p: V(Math.max(LS0, -flat), y, CZ + hw + P) },
        { s: flat, p: V(flat + 0.0002, y, CZ + hw + P) },
        { s: flat + chord, p: V(c45 + P * Math.SQRT1_2, y, CZ + c45 + P * Math.SQRT1_2) },
      ].map((q) => ({ p: q.p, uv: uvOf(NEW.label, (q.s - LS0) / (LS1 - LS0), (y - LY0) / (LY1 - LY0)) }));
    });
    for (let i = 0; i < 2; i++) {
      const q = [rows[0][i], rows[0][i + 1], rows[1][i + 1], rows[1][i]];
      label.face(q.map((c) => c.p), q.map((c) => c.uv));
    }
  }
  add("print label", label, matLabel, lift, 3);

  // handle: a four-sided loop, both ends cut flat against the wall
  const curve = new THREE.CatmullRomCurve3([
    [0.0556, 0.372], [0.072, 0.381], [0.087, 0.355], [0.090, 0.305], [0.085, 0.262], [0.070, 0.232], [0.0437, 0.222],
  ].map(([x, y]) => V(x, y, CZ)), false, "catmullrom", 0.5).getPoints(12);
  const handle = new Builder();
  tube(handle, [0, 1, 2, 3, 4, 6, 8, 9, 10, 11, 12].map((i) => curve[i]), [[0.88, 0.88], [-0.88, 0.88], [-0.88, -0.88], [0.88, -0.88]],
    (t) => { const e = Math.pow(Math.abs(2 * t - 1), 4); return { a: 0.0068 * (1 + 0.22 * e), b: 0.0105 * (1 + 0.35 * e) }; },
    V(0, 0, 1), NEW.dark, 0.4, {
      first: NEW.dark, last: NEW.dark,
      slide: (q, T) => q.clone().addScaledVector(T, (wallAt(q.y)[0] + 0.0005 - q.x) / (T.x - (T.y * 0.0163) / 0.22)),
    });
  add("handle", handle, matDark, lift);

  // blades on the floor of the jar: a five-sided hub and four blades, one bent
  const hub = new Builder();
  {
    const at = (y, r) => [0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2; return V(Math.cos(a) * r, y, CZ - Math.sin(a) * r); });
    const lo = at(0.176, 0.0111), hi = at(0.190, 0.0080), uv = (u, v) => uvOf(NEW.steel, u, v);
    const nr = (i) => { const a = (i / 5) * Math.PI * 2; return V(Math.cos(a), 0.22, -Math.sin(a)).normalize(); };
    for (let i = 0; i < 5; i++) {
      const j = (i + 1) % 5;
      const a = hub.vert(lo[i], nr(i), uv(i / 5, 0)), b = hub.vert(lo[j], nr(i + 1), uv((i + 1) / 5, 0));
      const c = hub.vert(hi[j], nr(i + 1), uv((i + 1) / 5, 1)), d = hub.vert(hi[i], nr(i), uv(i / 5, 1));
      hub.tri(a, b, c); hub.tri(a, c, d);
    }
    hub.face(hi, hi.map((p) => uv(0.5 + p.x * 30, 0.5 - (p.z - CZ) * 30)), V(0, 1, 0));
  }
  add("blade hub", hub, matSteel, lift);
  const blades = new Builder();
  const tilts = [28, -20, 28, -62].map((d) => (d * Math.PI) / 180);
  for (let a = 0; a < 4; a++) {
    const ang = (a * Math.PI) / 2 + 0.35, tl = tilts[a];
    const d = [Math.cos(ang), Math.sin(ang)], s = [-Math.sin(ang), Math.cos(ang)];
    const r0 = 0.007, L = a === 1 ? 0.024 : 0.030, h0 = 0.186;
    const r1 = r0 + L * Math.cos(tl), h1 = h0 + L * Math.sin(tl);
    const P = (r, h, w) => V(d[0] * r + s[0] * w, h, CZ + d[1] * r + s[1] * w);
    blades.face([P(r0, h0, -0.005), P(r0, h0, 0.005), P(r1, h1, 0.008), P(r1, h1, -0.008)],
      [uvOf(NEW.steel, 0.1, 0.1), uvOf(NEW.steel, 0.9, 0.1), uvOf(NEW.steel, 0.9, 0.9), uvOf(NEW.steel, 0.1, 0.9)]);
  }
  add("blades", blades, matSteel, lift);

  // cord: three-sided, out of the back wall and round the corner, copper at the cut end
  const cord = new Builder();
  const tri = [15, 135, 255].map((d) => [Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)]);
  tube(cord, [[0, -0.087], [0.005, -0.0935], [0.020, -0.0956], [0.047, -0.0941], [0.0686, -0.0888], [0.0794, -0.0778], [0.0829, -0.058], [0.0830, -0.020]]
    .map(([x, z]) => V(x, 0.035, z)), tri, () => ({ a: 0.0042, b: 0.0042 }), V(0, 1, 0), NEW.dark, 0.35, { last: NEW.copper });
  add("cord", cord, matDark);

  return group;
}
