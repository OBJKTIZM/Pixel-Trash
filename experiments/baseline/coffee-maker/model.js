import * as THREE from "three";

// Drip coffee maker, found as junk: the baseline. Built in millimetres, scaled to metres at the end.
// Front is +Z, Y is up. C-shaped body: back column, arm over the carafe, base with warmer plate.

// ---------------------------------------------------------------- atlas
const GUT = 6;
const TILES = {
  PL: [0, 0, 512, 512],      // body plastic, yellowed
  DK: [512, 0, 256, 256],    // dark plastic
  MT: [768, 0, 256, 256],    // warmer plate, rusty steel
  GO: [512, 256, 512, 256],  // carafe: marks and cracks, over the dried brown ring
  TP: [512, 512, 512, 256],  // the arm's sloping top, with the tank lid's print
  DC: [0, 512, 512, 384],    // the column's front, with its print
  SH: [512, 768, 256, 256],  // shower head, seen from below
  BK: [768, 768, 256, 256],  // filter basket, stained
};
const SLOPE = Math.atan(46 / 164);
const PANEL = { w: 182, h: 199.6, top: 239.4 };   // the column's front face
const TOP = { w: 182, h: 152 };                   // the sloping top, down from its upper edge
let seed = 20261209;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const sstep = (v, a, b) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
function uvOf(name, u, v) {
  const [x, y, w, h] = TILES[name];
  return [(x + GUT + u * (w - 2 * GUT)) / 1024, 1 - (y + GUT + (1 - v) * (h - 2 * GUT)) / 1024];
}
function tile(g, name, fn) {
  const [x, y, w, h] = TILES[name];
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.translate(x + GUT, y + GUT);
  fn(g, w - 2 * GUT, h - 2 * GUT);
  g.restore();
}
function fillAll(g, W, H, c) { g.fillStyle = c; g.fillRect(-GUT, -GUT, W + 2 * GUT, H + 2 * GUT); }
function blob(g, x, y, r, rgb, a) {
  const c = g.createRadialGradient(x, y, 0, x, y, r);
  c.addColorStop(0, `rgba(${rgb},${a})`); c.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = c; g.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
// a clear layer the size of a tile's inside, with the same margin round it
function layer(W, H, fn) {
  const w = W + 2 * GUT, h = H + 2 * GUT;
  const c = typeof document !== "undefined" ? document.createElement("canvas") : new OffscreenCanvas(w, h);
  c.width = w; c.height = h;
  const g = c.getContext("2d"); g.translate(GUT, GUT); fn(g, W, H);
  return c;
}
function crack(g, x, y, a, len, lw, depth) {
  const pts = [[x, y]]; const steps = Math.max(3, Math.round(len / 9)); let px = x, py = y; const br = [];
  for (let i = 0; i < steps; i++) {
    a += (rnd() - 0.5) * 0.8; px += Math.cos(a) * len / steps; py += Math.sin(a) * len / steps; pts.push([px, py]);
    if (depth > 0 && rnd() < 0.3) br.push([px, py, a + (rnd() < 0.5 ? 1 : -1) * (0.5 + rnd() * 0.6), len * 0.45]);
  }
  const path = () => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); };
  g.lineJoin = "round";
  path(); g.strokeStyle = "rgba(25,40,40,0.25)"; g.lineWidth = lw * 2.2; g.stroke();
  path(); g.strokeStyle = "rgba(255,255,255,0.8)"; g.lineWidth = lw; g.stroke();
  br.forEach((b) => crack(g, b[0], b[1], b[2], b[3], lw * 0.7, depth - 1));
}

function makeTexture() {
  const cv = typeof document !== "undefined" ? document.createElement("canvas") : new OffscreenCanvas(1024, 1024);
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d");
  g.clearRect(0, 0, 1024, 1024);
  // the body's own plastic, as a layer to lay under the two prints
  const plasticCopy = () => { const c = layer(500, 500, (q) => q.drawImage(cv, 0, 0, 512, 512, -GUT, -GUT, 512, 512)); return c; };

  // body plastic: yellowed cream, grime gathering at the bottom, drip streaks from the top
  tile(g, "PL", (g, W, H) => {
    fillAll(g, W, H, "#d8cfac");
    for (let i = 0; i < 220; i++) blob(g, rnd() * W, rnd() * H, 18 + rnd() * 55, rnd() < 0.6 ? "176,142,66" : "240,234,210", 0.05 + rnd() * 0.08);
    for (let i = 0; i < 14; i++) blob(g, rnd() * W, rnd() * H * 0.9, 30 + rnd() * 50, "90,70,45", 0.12 + rnd() * 0.15);
    const gr = g.createLinearGradient(0, H, 0, H * 0.45);
    gr.addColorStop(0, "rgba(70,54,32,0.65)"); gr.addColorStop(1, "rgba(70,54,32,0)");
    g.fillStyle = gr; g.fillRect(-GUT, -GUT, W + 2 * GUT, H + 2 * GUT);
    for (let i = 0; i < 30; i++) {
      const x = rnd() * W, y0 = rnd() * H * 0.6, len = 40 + rnd() * 220;
      const l = g.createLinearGradient(0, y0, 0, y0 + len);
      l.addColorStop(0, "rgba(110,80,40,0)"); l.addColorStop(0.2, `rgba(110,80,40,${0.04 + rnd() * 0.06})`); l.addColorStop(1, "rgba(110,80,40,0)");
      g.fillStyle = l; g.fillRect(x, y0, 1 + rnd() * 3, len);
    }
    for (let i = 0; i < 450; i++) {
      g.fillStyle = rnd() < 0.7 ? `rgba(60,45,25,${0.08 + rnd() * 0.15})` : `rgba(255,252,235,${0.15 + rnd() * 0.2})`;
      g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
    }
    g.lineWidth = 1;
    for (let i = 0; i < 40; i++) {
      const x = rnd() * W, y = rnd() * H, a = rnd() * 3.14, l = 8 + rnd() * 40;
      g.strokeStyle = rnd() < 0.5 ? "rgba(255,250,230,0.25)" : "rgba(60,45,25,0.22)";
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  });

  // dark plastic
  tile(g, "DK", (g, W, H) => {
    fillAll(g, W, H, "#312e2b");
    for (let i = 0; i < 90; i++) blob(g, rnd() * W, rnd() * H, 14 + rnd() * 40, rnd() < 0.6 ? "90,86,78" : "10,10,10", 0.1 + rnd() * 0.12);
    for (let i = 0; i < 700; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? "170,160,140" : "0,0,0"},${0.1 + rnd() * 0.2})`;
      g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd());
    }
    g.lineWidth = 1;
    for (let i = 0; i < 30; i++) {
      const x = rnd() * W, y = rnd() * H, a = rnd() * 3.14, l = 6 + rnd() * 30;
      g.strokeStyle = "rgba(175,168,150,0.3)"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  });

  // warmer plate (planar from above, 156 mm across)
  tile(g, "MT", (g, W, H) => {
    fillAll(g, W, H, "#2e2b29");
    const c = W / 2, s = W / 156;
    g.fillStyle = "#6f6b63"; g.beginPath(); g.arc(c, c, 78 * s, 0, 7); g.arc(c, c, 66 * s, 0, 7, true); g.fill();
    for (let i = 0; i < 40; i++) blob(g, c + (rnd() - 0.5) * 150 * s, c + (rnd() - 0.5) * 150 * s, (6 + rnd() * 16) * s, "150,72,28", 0.25 + rnd() * 0.3);
    blob(g, c - 10 * s, c + 6 * s, 40 * s, "60,34,14", 0.5);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = rnd() < 0.5 ? `rgba(190,110,50,${0.2 + rnd() * 0.3})` : `rgba(0,0,0,${0.2 + rnd() * 0.2})`;
      g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    g.strokeStyle = "rgba(200,195,180,0.25)"; g.lineWidth = 1;
    for (let r = 20; r < 78; r += 6) { g.beginPath(); g.arc(c, c, r * s, 0, 7); g.stroke(); }
  });

  // glass, outside: faint tint, cup marks on the front, cracks
  tile(g, "GO", (g, W, H) => {
    g.clearRect(-GUT, -GUT, W + 2 * GUT, H + 2 * GUT);
    const hl = g.createLinearGradient(W * 0.52, 0, W * 0.6, 0);
    hl.addColorStop(0, "rgba(255,255,255,0)"); hl.addColorStop(0.5, "rgba(255,255,255,0.3)"); hl.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = hl; g.fillRect(W * 0.52, 0, W * 0.08, H);
    // cup marks, front is u = 0.75
    g.strokeStyle = "rgba(55,50,45,0.85)"; g.fillStyle = "rgba(55,50,45,0.85)"; g.font = "bold 15px sans-serif"; g.textBaseline = "middle"; g.textAlign = "left";
    [[0.2, "4"], [0.42, "8"], [0.64, "12"]].forEach(([v, t]) => {
      const y = H * (1 - v); g.lineWidth = 2; g.beginPath(); g.moveTo(W * 0.72, y); g.lineTo(W * 0.72 + 26, y); g.stroke(); g.fillText(t, W * 0.72 + 31, y);
    });
    g.lineWidth = 1;
    for (let v = 0.1; v < 0.74; v += 0.06) { const y = H * (1 - v); g.beginPath(); g.moveTo(W * 0.72, y); g.lineTo(W * 0.72 + 10, y); g.stroke(); }
    // cracks: impact star left of the marks, a long crack from the rim
    const ix = W * 0.62, iy = H * 0.5;
    for (let i = 0; i < 5; i++) crack(g, ix, iy, (i / 5) * 6.28 + rnd() * 0.6, 35 + rnd() * 50, 1.3, 1);
    g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = 1;
    [18].forEach((r) => { g.beginPath(); for (let i = 0; i <= 12; i++) { const a = (i / 12) * 6.28, rr2 = r * (0.8 + rnd() * 0.4); const px = ix + Math.cos(a) * rr2, py = iy + Math.sin(a) * rr2; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); });
    crack(g, W * 0.92, 0, 1.6, H * 0.75, 1.4, 1);
    for (let i = 0; i < 30; i++) {
      const x = rnd() * W, y = rnd() * H, a = rnd() * 3.14, l = 5 + rnd() * 22;
      g.strokeStyle = "rgba(255,255,255,0.22)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  });

  // glass, inside: the dried brown ring and the crust under it
  // thinner than the detailed one, which showed only on the far side: this skin shows near and far
  const ring = layer(500, 244, (g, W, H) => {
    g.fillStyle = "rgba(140,92,42,0.17)"; g.fillRect(-GUT, H * 0.88, W + 2 * GUT, H * 0.2);
    g.fillStyle = "rgba(72,42,18,0.92)"; g.fillRect(-GUT, H * 0.95, W + 2 * GUT, H * 0.1);
    for (let x = -GUT; x < W + GUT; x += 4) {
      const top = H * 0.83 + Math.sin(x * 0.09) * 4 + Math.sin(x * 0.31) * 2 + rnd() * 3;
      g.fillStyle = "rgba(88,50,22,0.6)"; g.fillRect(x, top, 5, H * 0.89 - top);
    }
    for (let i = 0; i < 26; i++) {
      const x = rnd() * W, len = 12 + rnd() * 50;
      g.fillStyle = `rgba(92,54,24,${0.25 + rnd() * 0.25})`; g.fillRect(x, H * 0.83 - len, 1.5 + rnd() * 2.5, len + 4);
    }
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(110,70,32,${0.2 + rnd() * 0.3})`; g.fillRect(rnd() * W, H * (0.4 + rnd() * 0.4), 1 + rnd() * 2, 1 + rnd() * 2); }
  });
  tile(g, "GO", (g) => {   // under the marks: the coffee, then the glass's tint
    g.globalCompositeOperation = "destination-over"; g.drawImage(ring, -GUT, -GUT); fillAll(g, 500, 244, "rgba(190,220,210,0.15)");
  });

  // the column's front face, in millimetres: plastic, then the print, 172 wide and 186 tall
  const PLc = plasticCopy();
  tile(g, "DC", (g, W, H) => {
    g.save(); g.scale(W / PANEL.w, H / PANEL.h); g.transform(0.8, 0, 0, 0.7, PANEL.w / 2 - 160, PANEL.top - 350);
    g.drawImage(PLc, -GUT, -GUT); g.restore();
  });
  const print = layer(500, 372, (g, W, H) => {
    g.save(); g.scale(W / PANEL.w, H / PANEL.h); g.translate(PANEL.w / 2 - 86, PANEL.top - 232);
    g.strokeStyle = "rgba(90,76,48,0.55)"; g.lineWidth = 1.1; rr(g, 5, 5, 162, 176, 10); g.stroke();
    g.strokeStyle = "rgba(255,250,230,0.35)"; g.lineWidth = 0.7; rr(g, 6.2, 6.2, 159.6, 173.6, 9); g.stroke();
    // water window with scale
    rr(g, 10, 12, 34, 150, 5); g.fillStyle = "#6f6649"; g.fill();
    rr(g, 14, 16, 26, 142, 3);
    const wg = g.createLinearGradient(0, 16, 0, 158); wg.addColorStop(0, "#d9cc98"); wg.addColorStop(0.6, "#c4b27a"); wg.addColorStop(1, "#8a6a36");
    g.fillStyle = wg; g.fill();
    g.fillStyle = "rgba(70,40,15,0.5)"; g.fillRect(14, 132, 26, 26);
    for (let x = 14; x < 40; x += 2) { g.fillStyle = "rgba(60,36,14,0.55)"; g.fillRect(x, 126 + Math.sin(x * 1.7) * 3 + rnd() * 3, 2, 8); }
    g.strokeStyle = "#45361f"; g.fillStyle = "#45361f"; g.font = "bold 6.5px sans-serif"; g.textAlign = "left"; g.textBaseline = "middle";
    for (let n = 1; n <= 10; n++) {
      const y = 152 - (n - 1) * 13; g.lineWidth = n % 2 ? 0.7 : 1.1;
      g.beginPath(); g.moveTo(40, y); g.lineTo(n % 2 ? 35 : 30, y); g.stroke();
      if (n % 2 === 0) g.fillText(String(n), 16, y);
    }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(250,248,235,${0.3 + rnd() * 0.4})`; g.fillRect(14 + rnd() * 26, 20 + rnd() * 134, 1 + rnd(), 1 + rnd()); }
    g.fillStyle = "rgba(255,255,255,0.22)"; g.beginPath(); g.moveTo(34, 16); g.lineTo(38, 16); g.lineTo(22, 158); g.lineTo(18, 158); g.closePath(); g.fill();
    // brand, invented
    g.fillStyle = "rgba(70,58,40,0.82)"; g.font = "bold 15px sans-serif"; g.textAlign = "center"; g.fillText("DAWN 10", 108, 18);
    g.font = "bold 6px sans-serif"; g.fillText("AUTO  DRIP  COFFEE", 108, 30);
    // switch and lamps
    rr(g, 92, 118, 32, 44, 4); g.fillStyle = "#34312d"; g.fill();
    rr(g, 96, 122, 24, 36, 3); g.fillStyle = "#4a4338"; g.fill();
    g.fillStyle = "#5e5547"; g.fillRect(96, 122, 24, 15);
    g.fillStyle = "#cfc6a6"; g.font = "bold 8px sans-serif"; g.textAlign = "center"; g.fillText("I", 108, 129);
    g.strokeStyle = "#cfc6a6"; g.lineWidth = 1.1; g.beginPath(); g.arc(108, 148, 3.2, 0, 7); g.stroke();
    g.beginPath(); g.arc(108, 104, 5, 0, 7); g.fillStyle = "#5b3f19"; g.fill(); g.strokeStyle = "#2b2926"; g.lineWidth = 1.4; g.stroke();
    g.fillStyle = "rgba(255,230,160,0.35)"; g.beginPath(); g.arc(106.5, 102.5, 1.6, 0, 7); g.fill();
    g.beginPath(); g.arc(142, 140, 9, 0, 7); g.fillStyle = "#3b3834"; g.fill(); g.strokeStyle = "#cfc6a6"; g.lineWidth = 1; g.stroke();
    g.fillStyle = "rgba(70,58,40,0.8)"; g.font = "bold 5.5px sans-serif"; g.fillText("WARM", 142, 156);
    g.fillText("POWER", 108, 168);
    // wear: chip the print, add scuffs
    g.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${0.35 + rnd() * 0.5})`; g.fillRect(rnd() * 172, rnd() * 186, 1 + rnd() * 3, 1 + rnd() * 2); }
    g.globalCompositeOperation = "source-over";
    g.lineWidth = 0.6;
    for (let i = 0; i < 40; i++) {
      const x = rnd() * 172, y = rnd() * 186, a = rnd() * 3.14, l = 3 + rnd() * 14;
      g.strokeStyle = rnd() < 0.5 ? "rgba(255,250,230,0.2)" : "rgba(60,45,25,0.18)"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    g.restore();
  });

  tile(g, "DC", (g) => g.drawImage(print, -GUT, -GUT));

  // the arm's sloping top: plastic, then the tank lid's print, 150 x 50 mm
  tile(g, "TP", (g, W, H) => {
    g.save(); g.scale(W / TOP.w, H / TOP.h);
    const d = 0.7 / Math.sin(SLOPE);
    g.save(); g.transform(0.8, 0, -0.6 * Math.cos(SLOPE) * d, d, TOP.w / 2 - 190 + 0.6 * 56, 0);
    g.drawImage(PLc, -GUT, -GUT); g.restore();
    g.translate(TOP.w / 2 - 75, 70 / Math.cos(SLOPE) - 25);
    g.strokeStyle = "rgba(60,48,30,0.75)"; g.lineWidth = 1.2; rr(g, 4, 4, 142, 42, 8); g.stroke();
    g.strokeStyle = "rgba(255,250,230,0.35)"; g.lineWidth = 0.8; rr(g, 5.3, 5.3, 139.4, 39.4, 7); g.stroke();
    g.fillStyle = "rgba(60,48,30,0.7)"; g.fillRect(24, 2, 14, 3); g.fillRect(112, 2, 14, 3);
    g.lineWidth = 1.2; g.strokeStyle = "rgba(60,48,30,0.7)"; g.beginPath(); g.arc(75, 46, 11, Math.PI, 0); g.stroke();
    g.fillStyle = "rgba(70,58,38,0.6)"; g.font = "bold 7px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("FILL TO MAX 10", 75, 20);
    g.beginPath(); g.moveTo(24, 26); g.quadraticCurveTo(29, 34, 24, 36); g.quadraticCurveTo(19, 34, 24, 26); g.fill();
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(250,248,235,${0.2 + rnd() * 0.25})`; g.fillRect(6 + rnd() * 138, 6 + rnd() * 38, 1 + rnd(), 1 + rnd()); }
    g.restore();
  });

  // shower head from below, 68 mm across
  tile(g, "SH", (g, W, H) => {
    fillAll(g, W, H, "#2a2825");
    const c = W / 2, s = W / 68;
    g.fillStyle = "#4b463e"; g.beginPath(); g.arc(c, c, 33 * s, 0, 7); g.arc(c, c, 27 * s, 0, 7, true); g.fill();
    [[0, 1], [7.5, 6], [15, 12], [22, 17]].forEach(([r, n]) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.28 + r, x = c + Math.cos(a) * r * s, y = c + Math.sin(a) * r * s, clog = rnd() < 0.3;
        g.beginPath(); g.arc(x, y, 2.2 * s, 0, 7); g.fillStyle = clog ? "#a89f86" : "#0e0d0c"; g.fill();
        g.strokeStyle = "rgba(205,196,170,0.7)"; g.lineWidth = 1; g.stroke();
      }
    });
    blob(g, c + 8 * s, c - 6 * s, 16 * s, "110,70,30", 0.45);
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(200,190,160,${0.15 + rnd() * 0.3})`; g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd() * 2); }
  });

  // filter basket: cream plastic brown with old grounds
  tile(g, "BK", (g, W, H) => {
    fillAll(g, W, H, "#d9d0ae");
    const gg = g.createLinearGradient(0, 0, 0, H);
    gg.addColorStop(0, "rgba(110,75,35,0.12)"); gg.addColorStop(0.35, "rgba(95,60,28,0.4)"); gg.addColorStop(1, "rgba(38,22,10,0.95)");
    g.fillStyle = gg; g.fillRect(-GUT, -GUT, W + 2 * GUT, H + 2 * GUT);
    for (let i = 0; i < 700; i++) {
      const y = H * (0.25 + 0.75 * Math.sqrt(rnd()));
      g.fillStyle = `rgba(${rnd() < 0.7 ? "42,26,12" : "90,60,30"},${0.3 + rnd() * 0.5})`; g.fillRect(rnd() * W, y, 1 + rnd() * 3, 1 + rnd() * 3);
    }
    for (let i = 0; i < 18; i++) blob(g, rnd() * W, H * (0.5 + rnd() * 0.5), 6 + rnd() * 12, "35,20,8", 0.7);
    for (let i = 0; i < 20; i++) { const x = rnd() * W, len = 10 + rnd() * 50; g.fillStyle = `rgba(90,55,25,${0.2 + rnd() * 0.3})`; g.fillRect(x, 0, 1.5 + rnd() * 2, len); }
    g.fillStyle = "rgba(226,218,188,0.92)"; g.fillRect(-GUT, -GUT, W + 2 * GUT, GUT + H * 0.055);   // the rim's lip
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------- geometry
// Corners with their own normals; every triangle is turned to face the way its normals point.
class Build {
  constructor() { this.p = []; this.n = []; this.t = []; this.i = []; }
  v(p, n, t) {
    const l = Math.hypot(...n); this.p.push(...p); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.t.push(...t);
    return this.p.length / 3 - 1;
  }
  tri(a, b, c) {
    const P = (k) => new THREE.Vector3().fromArray(this.p, k * 3), N = (k) => new THREE.Vector3().fromArray(this.n, k * 3);
    const A = P(a), f = P(b).sub(A).cross(P(c).sub(A));
    this.i.push(...(f.dot(N(a).add(N(b)).add(N(c))) < 0 ? [a, c, b] : [a, b, c]));
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  poly(l) {   // flat and convex, as a zigzag, so there are no long slivers
    let i = 0, j = l.length - 1, side = true;
    while (j - i > 1) { if (side) { this.tri(l[i], l[i + 1], l[j]); i++; } else { this.tri(l[i], l[j - 1], l[j]); j--; } side = !side; }
  }
  // a ring round Y at height y; one corner more than its sides, for the texture's seam
  ring(sides, r, y, nr, ny, uv, turn = 0) {
    const out = [];
    for (let j = 0; j <= sides; j++) {
      const f = j / sides, a = f * Math.PI * 2 + turn, c = Math.cos(a), s = Math.sin(a);
      out.push(this.v([r * c, y, r * s], [nr * c, ny, nr * s], uv(r * c, y, r * s, f)));
    }
    return out;
  }
  band(A, B) {   // joins two rings, also of different side counts
    let i = 0, j = 0; const n = A.length - 1, m = B.length - 1;
    while (i < n || j < m) {
      if (j >= m || (i < n && (i + 0.5) / n <= (j + 0.5) / m)) { this.tri(A[i], A[i + 1], B[j]); i++; } else { this.tri(A[i], B[j + 1], B[j]); j++; }
    }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    g.setIndex(this.i);
    return g;
  }
}
const planarDK = (x, y, z) => uvOf("DK", clamp01((x + 130) / 260), clamp01((y * 0.5 + z * 0.5 + 150) / 400));

// ---------------------------------------------------------------- the C-shaped body
const hw = (z, y) => 98 * (1 - 0.17 * sstep(z, -45, 108) * sstep(y, 200, 255)); // arm narrows toward its nose
const BEVEL = 7;   // stands in for a rounded edge of radius 10

// The outline from the side: [z, y, normal z, normal y]. A corner is one bevel, two on the big ones, a point on the slight one.
function profile() {
  const V = [
    [-124, 0, 14, 1], [130, 0, 14, 1], [130, 30, 12, 1], [-50, 30, 14, 1], [-50, 252, 18, 1],
    [104, 246, 16, 1], [108, 304, 26, 2], [-56, 350, 40, 0], [-120, 350, 28, 2],
  ];
  const out = [], first = [], n = V.length;
  for (let k = 0; k < n; k++) {
    const P = V[(k + n - 1) % n], C = V[k], Q = V[(k + 1) % n];
    const l1 = Math.hypot(C[0] - P[0], C[1] - P[1]), l2 = Math.hypot(Q[0] - C[0], Q[1] - C[1]);
    const d1 = [(C[0] - P[0]) / l1, (C[1] - P[1]) / l1], d2 = [(Q[0] - C[0]) / l2, (Q[1] - C[1]) / l2];
    const n1 = [d1[1], -d1[0]], n2 = [d2[1], -d2[0]], m = [n1[0] + n2[0], n1[1] + n2[1]], ml = Math.hypot(...m);
    const th = Math.acos(d1[0] * d2[0] + d1[1] * d2[1]), t = C[2] * Math.tan(th / 2);
    first.push(out.length);
    if (C[3] === 0) { out.push([C[0], C[1], m[0], m[1]]); continue; }
    const e = t * (C[3] === 1 ? 0.7 : 0.9);
    out.push([C[0] - d1[0] * e, C[1] - d1[1] * e, ...n1]);
    if (C[3] === 2) { const q = 0.92 * C[2] * (1 / Math.cos(th / 2) - 1) / ml; out.push([C[0] - m[0] * q, C[1] - m[1] * q, ...m]); }
    out.push([C[0] + d2[0] * e, C[1] + d2[1] * e, ...n2]);
  }
  // the base's front is nearly a half circle: five corners, not two bevels
  out.splice(first[1], 4, [117.5, 0, 0, -1], [126.6, 3.5, 0.75, -0.66], [130, 15, 1, 0], [127, 27, 0.72, 0.7], [119, 30, 0, 1]);
  return { out, first: first.map((i, k) => (k > 2 ? i + 1 : i)) };
}

function buildBody() {
  const { out: P, first } = profile(), N = P.length, b = new Build();
  const bodyUV = (x, y, z) => uvOf("PL", clamp01((x + 0.6 * z + 190) / 400), clamp01(y / 350));
  // the outline moved in by the bevel, for the side faces
  const inset = P.map((c, k) => {
    const a = P[(k + N - 1) % N], q = P[(k + 1) % N];
    const l1 = Math.hypot(c[0] - a[0], c[1] - a[1]), l2 = Math.hypot(q[0] - c[0], q[1] - c[1]);
    const n1 = [(c[1] - a[1]) / l1, -(c[0] - a[0]) / l1], n2 = [(q[1] - c[1]) / l2, -(q[0] - c[0]) / l2];
    const v = [n1[0] + n2[0], n1[1] + n2[1]], s = BEVEL * 2 / (v[0] * v[0] + v[1] * v[1]);
    return [c[0] - v[0] * s, c[1] - v[1] * s];
  });
  const rings = [[-1, true], [-1, false], [1, false], [1, true]].map(([sd, side]) => P.map((p, k) => {
    const [z, y] = p, h = hw(z, y);
    if (!side) return b.v([sd * (h - BEVEL), y, z], [0, p[3], p[2]], bodyUV(sd * (h - BEVEL), y, z));
    const hy = (hw(z, y + 1) - hw(z, y - 1)) / 2, hz = (hw(z + 1, y) - hw(z - 1, y)) / 2, [zi, yi] = inset[k];
    return b.v([sd * h, yi, zi], [sd, -hy, -hz], bodyUV(sd * h, yi, zi));
  }));
  // two flat faces carry their print, so they have their own place in the texture
  const top0 = first[7], printed = {
    [first[4] - 1]: (x, y) => uvOf("DC", x / PANEL.w + 0.5, (y - PANEL.top) / PANEL.h + 1),
    [top0 - 1]: (x, y, z) => uvOf("TP", x / TOP.w + 0.5, 1 - (z + 56) / Math.cos(SLOPE) / TOP.h),
  };
  for (let r = 0; r < 3; r++) for (let k = 0; k < N; k++) {
    const k2 = (k + 1) % N; let q = [rings[r][k], rings[r + 1][k], rings[r + 1][k2], rings[r][k2]];
    if (r === 1 && printed[k]) q = q.map((i) => { const p = b.p.slice(i * 3, i * 3 + 3); return b.v(p, b.n.slice(i * 3, i * 3 + 3), printed[k](...p)); });
    b.quad(...q);
  }
  const tris = THREE.ShapeUtils.triangulateShape(inset.map((q) => new THREE.Vector2(q[0], q[1])), []);
  [0, 3].forEach((r) => tris.forEach((t) => b.tri(...t.map((k) => rings[r][k]))));
  return b.geo();
}

// ---------------------------------------------------------------- the other parts
const CZ = 28;   // the plate, the carafe and the shower head share this centre

function buildPlate() {
  const b = new Build(), uv = (x, y, z) => uvOf("MT", clamp01(x / 156 + 0.5), clamp01(z / 156 + 0.5));
  const lo = b.ring(12, 78, 29.5, 1, 0, uv), hi = b.ring(12, 77.5, 34.8, 1, 0.5, uv);
  for (let j = 0; j < 12; j++) if (j !== 8 && j !== 9) b.quad(lo[j], lo[j + 1], hi[j + 1], hi[j]);   // two sides are buried in the column
  b.poly(b.ring(12, 77.5, 34.8, 0, 1, uv).slice(0, 12));
  return b.geo();
}

function buildShower() {
  const b = new Build(), uv = (x, y, z) => uvOf("SH", clamp01(x / 68 + 0.5), clamp01(z / 68 + 0.5));
  const r = b.ring(10, 34, 0, 0, -1, uv).slice(0, 10);
  r.forEach((i) => { b.p[i * 3 + 1] = 246.9 - b.p[i * 3 + 2] * (6 / 154); });   // 2 mm under the arm, and sloping with it
  b.poly(r);
  return b.geo();
}

function buildGlass() {
  const b = new Build(), uv = (x, y, z, f) => uvOf("GO", 1 - f, clamp01(y / 158));
  const rings = [[52, 0, 0.35, -0.94], [66.5, 10, 0.93, -0.36], [69, 60, 1, 0], [66, 115, 0.98, 0.18], [55.5, 154, 0.97, 0.24]]
    .map(([r, y, nr, ny]) => b.ring(12, r, y, nr, ny, uv));
  for (let i = 0; i < 4; i++) b.band(rings[i], rings[i + 1]);
  b.poly(rings[0].slice(0, 12));   // shares its corners with the foot
  return b.geo();
}

function buildLid() {
  const b = new Build();
  const a = b.ring(12, 58.5, 148, 1, 0, planarDK), c = b.ring(12, 58.5, 158, 0.85, 0.5, planarDK), d = b.ring(12, 45, 166.5, 0.25, 0.97, planarDK);
  b.band(a, c); b.band(c, d); b.poly(d.slice(0, 12));
  b.poly(b.ring(12, 58.5, 148, 0, -1, planarDK).slice(0, 12));   // the underside, for when it is off
  const k = b.ring(6, 12.5, 165.8, 0.5, 0.86, planarDK), tip = b.v([0, 174, 0], [0, 1, 0], planarDK(0, 174, 0));
  for (let j = 0; j < 6; j++) b.tri(k[j], k[j + 1], tip);
  return b.geo();
}

function buildHandle() {
  const path = [[57, 142.5], [76, 145.5], [92.5, 136], [100, 109], [98, 75], [87.5, 52], [66.5, 42.5]], b = new Build(), n = path.length;
  const rings = path.map((p, i) => {
    const A = path[Math.max(0, i - 1)], B = path[Math.min(n - 1, i + 1)];
    const u = (s, e) => { const l = Math.hypot(e[0] - s[0], e[1] - s[1]); return [(e[1] - s[1]) / l, -(e[0] - s[0]) / l]; };
    const n1 = i ? u(A, p) : u(p, B), n2 = i < n - 1 ? u(p, B) : n1, m = [n1[0] + n2[0], n1[1] + n2[1]], q = 2 / (m[0] ** 2 + m[1] ** 2);
    return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([o, w]) => {
      const x = p[0] + m[0] * q * 4 * o, y = p[1] + m[1] * q * 4 * o, l = Math.hypot(...m);
      return b.v([x, y, w * 6.5], [m[0] / l * o, m[1] / l * o, w * 0.8], planarDK(x, y, w * 6.5));
    });
  });
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < 4; s++) { const t = (s + 1) % 4; b.quad(rings[i][s], rings[i][t], rings[i + 1][t], rings[i + 1][s]); }
  [0, n - 1].forEach((i) => b.poly(rings[i].map((k) => { const p = b.p.slice(k * 3, k * 3 + 3); return b.v(p, [-1, 0, 0], planarDK(...p)); })));
  return b.geo();
}

// round its own middle; `turn` puts a flat side against the pivot arm
function buildBasket(turn) {
  const b = new Build(), uv = (x, y, z, f) => uvOf("BK", f, clamp01((y - 191) / 53));
  b.band(b.ring(8, 21, 191, 0.96, -0.29, uv, turn), b.ring(12, 37.5, 244, 0.96, -0.29, uv, turn));
  b.poly(b.ring(8, 21, 191, 0, -1, (x, y, z) => uvOf("BK", 0.3 + x / 200, 0.12 + z / 200), turn).slice(0, 8));
  return b.geo();
}

// a flat bar from the pivot to the basket's wall, along +X from the pivot, and the post up into the arm
function buildPivot() {
  const b = new Build(), x0 = -6.5, X = (y) => (y < 240 ? 32.6 : 31), lo = 237, hi = 242, w = 8;
  const face = (pts, n) => b.poly(pts.map((p) => b.v(p, n, planarDK(p[0] * 0.7, p[1], p[2]))));
  face([[x0, hi, -w], [X(hi), hi, -w], [X(hi), hi, w], [x0, hi, w]], [0, 1, 0]);
  face([[x0, lo, -w], [X(lo), lo, -w], [X(lo), lo, w], [x0, lo, w]], [0, -1, 0]);
  [-1, 1].forEach((s) => face([[x0, lo, s * w], [X(lo), lo, s * w], [X(hi), hi, s * w], [x0, hi, s * w]], [0, 0, s]));
  face([[x0, lo, -w], [x0, lo, w], [x0, hi, w], [x0, hi, -w]], [-1, 0, 0]);
  b.band(b.ring(4, 7, 241.5, 1, 0, planarDK, 0.4), b.ring(4, 7, 250, 1, 0, planarDK, 0.4));
  return b.geo();
}

// the cord lies against the back: a ridge of two faces, with nothing on the side that touches
function buildCord() {
  const R = 26, cx = 62, cy = 52, b = new Build(), pts = [[62, 26]];
  for (let t = -50; t <= 190; t += 48) { const a = (t * Math.PI) / 180; pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
  const n = pts.length, rings = pts.map((p, i) => {
    const A = pts[Math.max(0, i - 1)], B = pts[Math.min(n - 1, i + 1)], l = Math.hypot(B[0] - A[0], B[1] - A[1]), s = [(B[1] - A[1]) / l, -(B[0] - A[0]) / l];
    return [[-3.7, -123.5], [0, i ? -130.5 : -124], [3.7, -123.5]].map(([o, z]) => {
      const q = [p[0] + s[0] * o, p[1] + s[1] * o, z];
      return b.v(q, [s[0] * Math.sign(o), s[1] * Math.sign(o), o ? -0.6 : -1], planarDK(...q));
    });
  });
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < 2; s++) b.quad(rings[i][s], rings[i][s + 1], rings[i + 1][s + 1], rings[i + 1][s]);
  const d = [pts[n - 1][0] - pts[n - 2][0], pts[n - 1][1] - pts[n - 2][1], 0];
  b.tri(...rings[n - 1].map((k) => { const p = b.p.slice(k * 3, k * 3 + 3); return b.v(p, d, planarDK(...p)); }));
  return b.geo();
}

// ---------------------------------------------------------------- the whole thing
export default function make(step) {
  if (step === "under") return null;
  const tex = makeTexture();
  const mat = (name, o) => { const m = new THREE.MeshStandardMaterial({ map: tex, ...o }); m.name = name; return m; };
  const plastic = mat("plastic", { roughness: 0.72, metalness: 0 });
  const metal = mat("warmer steel", { roughness: 0.5, metalness: 0.4 });
  const thin = mat("basket plastic", { roughness: 0.72, metalness: 0, side: THREE.DoubleSide });
  const glass = mat("glass", { roughness: 0.12, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide });

  const content = new THREE.Group();
  const add = (parent, name, geo, m) => { const o = new THREE.Mesh(geo, m); o.name = name; parent.add(o); return o; };
  const group = (name) => { const g = new THREE.Group(); g.name = name; content.add(g); return g; };

  add(content, "body", buildBody(), plastic);
  add(content, "warmer plate", buildPlate(), metal).position.z = CZ;
  add(content, "shower head", buildShower(), plastic).position.z = CZ;
  add(content, "power cord", buildCord(), plastic);

  const carafe = group("carafe");
  carafe.position.set(0, 36, CZ);
  add(carafe, "carafe glass", buildGlass(), glass).renderOrder = 3;
  add(carafe, "carafe lid", buildLid(), plastic);
  add(carafe, "carafe handle", buildHandle(), plastic);

  // swung open on its pivot at the arm's left, 100 degrees out; its origin is the pivot
  const ang = (100 * Math.PI) / 180, basket = group("filter basket");
  basket.position.set(-66, 0, CZ);
  basket.rotation.y = -ang;
  add(basket, "basket", buildBasket(Math.PI / 12), thin).position.x = 66;
  add(basket, "pivot arm", buildPivot(), plastic);

  content.position.set(5.49, 0, 0);   // the detailed model's own placing
  const root = new THREE.Group();
  root.add(content);
  root.scale.setScalar(0.001);
  root.name = "coffee maker";
  return root;
}
