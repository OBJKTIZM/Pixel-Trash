import * as THREE from "three";

// Drip coffee maker, found as junk. Built in millimetres, scaled to metres at the end.
// Front is +Z, Y is up. C-shaped body: back column, arm over the carafe, base with warmer plate.

// ---------------------------------------------------------------- atlas
const GUT = 6;
const TILES = {
  PL: [0, 0, 512, 512],      // body plastic, yellowed
  DK: [512, 0, 256, 256],    // dark plastic
  MT: [768, 0, 256, 256],    // warmer plate, rusty steel
  GO: [512, 256, 512, 256],  // carafe, outside: marks and cracks
  GI: [512, 512, 512, 256],  // carafe, inside: dried brown ring
  DC: [0, 512, 512, 384],    // front print on the column
  TP: [0, 896, 512, 128],    // print on the tank lid
  SH: [512, 768, 256, 256],  // shower head, seen from below
  BK: [768, 768, 256, 256],  // filter basket, stained
};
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
    fillAll(g, W, H, "rgba(190,220,210,0.15)");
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
  tile(g, "GI", (g, W, H) => {
    g.clearRect(-GUT, -GUT, W + 2 * GUT, H + 2 * GUT);
    fillAll(g, W, H, "rgba(185,215,205,0.12)");
    g.fillStyle = "rgba(140,92,42,0.3)"; g.fillRect(-GUT, H * 0.88, W + 2 * GUT, H * 0.2);
    g.fillStyle = "rgba(72,42,18,0.92)"; g.fillRect(-GUT, H * 0.95, W + 2 * GUT, H * 0.1);
    for (let x = -GUT; x < W + GUT; x += 4) {
      const top = H * 0.83 + Math.sin(x * 0.09) * 4 + Math.sin(x * 0.31) * 2 + rnd() * 3;
      g.fillStyle = "rgba(98,58,26,0.8)"; g.fillRect(x, top, 5, H * 0.89 - top);
    }
    for (let i = 0; i < 26; i++) {
      const x = rnd() * W, len = 12 + rnd() * 50;
      g.fillStyle = `rgba(100,60,28,${0.35 + rnd() * 0.3})`; g.fillRect(x, H * 0.83 - len, 1.5 + rnd() * 2.5, len + 4);
    }
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(110,70,32,${0.2 + rnd() * 0.3})`; g.fillRect(rnd() * W, H * (0.4 + rnd() * 0.4), 1 + rnd() * 2, 1 + rnd() * 2); }
  });

  // front print on the column, in millimetres: 172 wide, 186 tall
  tile(g, "DC", (g, W, H) => {
    g.save(); g.scale(W / 172, H / 186);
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

  // tank lid print, 150 x 50 mm
  tile(g, "TP", (g, W, H) => {
    g.save(); g.scale(W / 150, H / 50);
    g.strokeStyle = "rgba(60,48,30,0.75)"; g.lineWidth = 1.2; rr(g, 4, 4, 142, 42, 8); g.stroke();
    g.strokeStyle = "rgba(255,250,230,0.35)"; g.lineWidth = 0.8; rr(g, 5.3, 5.3, 139.4, 39.4, 7); g.stroke();
    g.fillStyle = "rgba(60,48,30,0.7)"; g.fillRect(24, 2, 14, 3); g.fillRect(112, 2, 14, 3);
    g.lineWidth = 1.2; g.strokeStyle = "rgba(60,48,30,0.7)"; g.beginPath(); g.arc(75, 46, 11, Math.PI, 0); g.stroke();
    g.fillStyle = "rgba(70,58,38,0.6)"; g.font = "bold 7px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("FILL TO MAX 10", 75, 20);
    g.beginPath(); g.moveTo(24, 26); g.quadraticCurveTo(29, 34, 24, 36); g.quadraticCurveTo(19, 34, 24, 26); g.fill();
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(250,248,235,${0.3 + rnd() * 0.4})`; g.fillRect(6 + rnd() * 138, 6 + rnd() * 38, 1 + rnd(), 1 + rnd()); }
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
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------- geometry helpers
function mkGeo(pos, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const planarDK = (x, y, z) => uvOf("DK", clamp01((x + 130) / 260), clamp01((y * 0.5 + z * 0.5 + 150) / 400));
function retile(geo, fn) {
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { const t = fn(p.getX(i), p.getY(i), p.getZ(i)); uv.setXY(i, t[0], t[1]); }
  return geo;
}

// lathe around Y, points [r, y] from bottom to top; r = 0 closes the end
function lathe(pts, segs, uvFn) {
  const pos = [], uv = [], idx = [], W = segs + 1;
  pts.forEach((p, i) => {
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs) * Math.PI * 2, x = p[0] * Math.cos(a), z = p[0] * Math.sin(a);
      pos.push(x, p[1], z); uv.push(...uvFn(x, p[1], z, j / segs));
    }
  });
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < segs; j++) {
    const a = i * W + j, b = a + 1, d = a + W, c = d + 1;
    if (pts[i][0] > 0) idx.push(a, d, b);
    if (pts[i + 1][0] > 0) idx.push(b, d, c);
  }
  return mkGeo(pos, uv, idx);
}

// sweep a ring along a path with parallel-transported frames
function sweep(path, sides, ru, rv, phase, capStart, capEnd, uvFn) {
  const n = path.length, P = path.map((p) => new THREE.Vector3(...p)), T = [];
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
    T.push(new THREE.Vector3().subVectors(b, a).normalize());
  }
  let u = new THREE.Vector3().crossVectors(Math.abs(T[0].z) > 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1), T[0]).normalize();
  const rings = [];
  for (let i = 0; i < n; i++) {
    if (i > 0) u.sub(T[i].clone().multiplyScalar(u.dot(T[i]))).normalize();
    const v = new THREE.Vector3().crossVectors(T[i], u);
    const ring = [];
    for (let s = 0; s < sides; s++) {
      const f = phase + (s / sides) * Math.PI * 2;
      ring.push(P[i].clone().addScaledVector(u, Math.cos(f) * ru).addScaledVector(v, Math.sin(f) * rv));
    }
    rings.push(ring);
  }
  const pos = [], uv = [], idx = [];
  const add = (p) => { pos.push(p.x, p.y, p.z); uv.push(...uvFn(p.x, p.y, p.z)); return pos.length / 3 - 1; };
  const base = rings.map((r) => r.map(add));
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < sides; s++) {
    const a = base[i][s], b = base[i][(s + 1) % sides], c = base[i + 1][(s + 1) % sides], d = base[i + 1][s];
    idx.push(a, b, d, b, c, d);
  }
  const cap = (ri, start) => {
    const c = add(P[ri]), r = rings[ri].map(add);
    for (let s = 0; s < sides; s++) { const a = r[s], b = r[(s + 1) % sides]; if (start) idx.push(c, b, a); else idx.push(c, a, b); }
  };
  if (capStart) cap(0, true);
  if (capEnd) cap(n - 1, false);
  return mkGeo(pos, uv, idx);
}

// ---------------------------------------------------------------- the C-shaped body
const hw = (z, y) => 98 * (1 - 0.17 * sstep(z, -45, 108) * sstep(y, 200, 255)); // arm narrows toward its nose

function profile() {
  // [z, y, corner radius, corner segments], counter-clockwise seen from -X
  const V = [
    [-124, 0, 14, 3], [130, 0, 14, 3], [130, 30, 12, 3], [-50, 30, 14, 3], [-50, 252, 18, 3],
    [104, 246, 16, 4], [108, 304, 26, 4], [-56, 350, 40, 2], [-120, 350, 28, 4],
  ];
  const out = [], n = V.length;
  for (let k = 0; k < n; k++) {
    const P = V[(k + n - 1) % n], C = V[k], Q = V[(k + 1) % n];
    const l1 = Math.hypot(C[0] - P[0], C[1] - P[1]), l2 = Math.hypot(Q[0] - C[0], Q[1] - C[1]);
    const d1 = [(C[0] - P[0]) / l1, (C[1] - P[1]) / l1], d2 = [(Q[0] - C[0]) / l2, (Q[1] - C[1]) / l2];
    const cr = d1[0] * d2[1] - d1[1] * d2[0], dot = d1[0] * d2[0] + d1[1] * d2[1];
    const th = Math.acos(Math.min(1, Math.max(-1, dot))), r = C[2], t = r * Math.tan(th / 2), sg = cr >= 0 ? 1 : -1;
    const S = [C[0] - d1[0] * t, C[1] - d1[1] * t];
    const cen = [S[0] - d1[1] * r * sg, S[1] + d1[0] * r * sg];
    for (let i = 0; i <= C[3]; i++) {
      const a = (sg * th * i) / C[3], vx = S[0] - cen[0], vy = S[1] - cen[1];
      out.push([cen[0] + vx * Math.cos(a) - vy * Math.sin(a), cen[1] + vx * Math.sin(a) + vy * Math.cos(a)]);
    }
  }
  return out;
}

function buildBody() {
  const P = profile(), N = P.length, nr = [];
  for (let k = 0; k < N; k++) {
    const a = P[(k + N - 1) % N], c = P[k], b = P[(k + 1) % N];
    const e1 = [c[0] - a[0], c[1] - a[1]], e2 = [b[0] - c[0], b[1] - c[1]];
    const l1 = Math.hypot(...e1), l2 = Math.hypot(...e2);
    const n1 = [e1[1] / l1, -e1[0] / l1], n2 = [e2[1] / l2, -e2[0] / l2];
    let vx = n1[0] + n2[0], vy = n1[1] + n2[1]; const l = Math.hypot(vx, vy); vx /= l; vy /= l;
    nr.push([vx, vy, 1 / Math.max(0.55, vx * n2[0] + vy * n2[1])]);
  }
  // rings from -X to +X: [side, distance in from the cap, inset of the outline]; a rounded edge of radius 10
  const defs = [[-1, 0, 10], [-1, 2.93, 2.93], [-1, 10, 0], [1, 10, 0], [1, 2.93, 2.93], [1, 0, 10]];
  const pos = [], uv = [], idx = [];
  const bodyUV = (x, y, z) => uvOf("PL", clamp01((x + 0.6 * z + 190) / 400), clamp01(y / 350));
  const ringPts = defs.map(([sd, e, ins]) => P.map((p, k) => [sd * (hw(p[0], p[1]) - e), p[1] - nr[k][1] * ins * nr[k][2], p[0] - nr[k][0] * ins * nr[k][2]]));
  ringPts.forEach((r) => r.forEach((q) => { pos.push(q[0], q[1], q[2]); uv.push(...bodyUV(q[0], q[1], q[2])); }));
  for (let r = 0; r < 5; r++) for (let k = 0; k < N; k++) {
    const a = r * N + k, b = r * N + ((k + 1) % N), d = (r + 1) * N + k, c = (r + 1) * N + ((k + 1) % N);
    idx.push(a, d, b, b, d, c);
  }
  // caps: the outline's inset ring, triangulated; the side faces lean in a little on the arm
  const capL = pos.length / 3;
  ringPts[0].forEach((q) => { pos.push(q[0], q[1], q[2]); uv.push(...bodyUV(q[0], q[1], q[2])); });
  const capR = pos.length / 3;
  ringPts[5].forEach((q) => { pos.push(q[0], q[1], q[2]); uv.push(...bodyUV(q[0], q[1], q[2])); });
  const contour = ringPts[0].map((q) => new THREE.Vector2(q[2], q[1]));
  const tris = THREE.ShapeUtils.triangulateShape(contour, []);
  tris.forEach(([a, b, c]) => {
    const A = contour[a], B = contour[b], C = contour[c];
    const area = (B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y);
    if (area < 0) { const t = b; b = c; c = t; }
    idx.push(capL + a, capL + b, capL + c);
    idx.push(capR + a, capR + c, capR + b);
  });
  const geo = mkGeo(pos, uv, idx);
  const nrm = geo.attributes.normal;
  for (let k = 0; k < N; k++) {
    const z = P[k][0], y = P[k][1];
    const hy = (hw(z, y + 1) - hw(z, y - 1)) / 2, hz = (hw(z + 1, y) - hw(z - 1, y)) / 2;
    [[capL, -1], [capR, 1]].forEach(([o, sd]) => {
      const v = new THREE.Vector3(sd, -hy, -hz).normalize();
      nrm.setXYZ(o + k, v.x, v.y, v.z);
    });
  }
  return geo;
}

// ---------------------------------------------------------------- the whole thing
export default function make() {
  const tex = makeTexture();
  const mat = (o) => new THREE.MeshStandardMaterial({ map: tex, ...o });
  const plastic = mat({ roughness: 0.72, metalness: 0 });
  const metal = mat({ roughness: 0.5, metalness: 0.4 });
  const thin = mat({ roughness: 0.72, metalness: 0, side: THREE.DoubleSide });
  const glassOut = mat({ roughness: 0.12, metalness: 0, transparent: true, depthWrite: false });
  const glassIn = mat({ roughness: 0.12, metalness: 0, transparent: true, depthWrite: false, side: THREE.BackSide });
  const decal = mat({ roughness: 0.8, metalness: 0, transparent: true, alphaTest: 0.02, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

  const content = new THREE.Group();
  const add = (geo, m, x = 0, y = 0, z = 0, order = 0) => {
    const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.renderOrder = order; content.add(mesh); return mesh;
  };

  // body: base, column and arm in one rounded form
  add(buildBody(), plastic);

  // front print on the column face (z = -50), top print on the sloping arm
  const planeUV = (geo, name) => {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) { const t = uvOf(name, uv.getX(i), uv.getY(i)); uv.setXY(i, t[0], t[1]); }
    return geo;
  };
  add(planeUV(new THREE.PlaneGeometry(172, 186), "DC"), decal, 0, 139, -49.5, 2);
  const slope = Math.atan(46 / 164), topY = (z) => 350 - (z + 56) * (46 / 164);
  const lid = add(planeUV(new THREE.PlaneGeometry(150, 50), "TP"), decal, 0, topY(14) + 0.5 * Math.cos(slope), 14 + 0.5 * Math.sin(slope), 2);
  lid.rotation.x = -Math.PI / 2 + slope;

  // warmer plate on the base
  const cz = 28;
  add(lathe([[78, 30], [77.5, 34.5], [0, 36]], 12, (x, y, z) => uvOf("MT", clamp01(x / 156 + 0.5), clamp01(z / 156 + 0.5))), metal, 0, 0, cz);

  // carafe: cracked glass with a dried ring, black lid and handle
  const glassPts = [[0, 1.5], [52, 0], [66, 10], [69, 60], [66, 115], [57, 146], [54, 158]];
  add(lathe(glassPts, 12, (x, y, z, f) => uvOf("GI", 1 - f, clamp01(y / 158))), glassIn, 0, 36, cz, 3);
  add(lathe(glassPts, 12, (x, y, z, f) => uvOf("GO", 1 - f, clamp01(y / 158))), glassOut, 0, 36, cz, 4);
  add(lathe([[58, 148], [58.5, 158], [46, 166], [11, 168], [0, 174]], 12, planarDK), plastic, 0, 36, cz);
  const handle = sweep([[57, 142, 0], [74, 146, 0], [92, 137, 0], [100, 108, 0], [98, 76, 0], [88, 52, 0], [72, 44, 0], [64, 42, 0]], 4, 4 * Math.SQRT2, 6.5 * Math.SQRT2, Math.PI / 4, false, false, planarDK);
  add(handle, plastic, 0, 36, cz);

  // shower head under the arm
  add(lathe([[34, 249.5], [33.5, 244.5], [0, 243.5]], 12, (x, y, z) => uvOf("SH", clamp01(x / 68 + 0.5), clamp01(z / 68 + 0.5))), plastic, 0, 0, cz);

  // filter basket swung open on a pivot at the arm's left, 100 degrees out
  const pivot = new THREE.Vector3(-66, 0, cz), ang = (100 * Math.PI) / 180;
  const dir = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang));
  const bc = pivot.clone().addScaledVector(dir, 66);
  add(retile(new THREE.CylinderGeometry(6.5, 6.5, 13.5, 8, 1, true).translate(pivot.x, 243, pivot.z), planarDK), plastic);
  const plate = add(retile(new THREE.BoxGeometry(46, 5, 16), (x, y, z) => planarDK(x * 0.7, y, z)), plastic,
    pivot.x + dir.x * 23, 239.5, pivot.z + dir.z * 23);
  plate.rotation.y = -ang;
  add(lathe([[0, 191], [21, 191], [36, 241], [37.5, 244], [34.5, 244]], 12, (x, y, z, f) => uvOf("BK", f, clamp01((y - 191) / 53))), thin, bc.x, 0, bc.z);

  // power cord cut short, coiled flat against the back of the column
  const R = 26, cx = 62, cy = 26 + R, zb = -127;
  const cord = [[62, 26, -122], [62, 26, zb]];
  for (let t = -50; t <= 190; t += 40) { const a = (t * Math.PI) / 180; cord.push([cx + R * Math.cos(a), cy + R * Math.sin(a), zb]); }
  add(sweep(cord, 5, 3.5, 3.5, 0, false, true, planarDK), plastic);

  // size and placement: centre on the ground, then metres
  const box = new THREE.Box3().setFromObject(content);
  content.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  const root = new THREE.Group();
  root.add(content);
  root.scale.setScalar(0.001);
  root.name = "coffee maker";
  return root;
}
