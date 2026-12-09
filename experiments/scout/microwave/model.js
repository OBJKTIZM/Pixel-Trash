import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// Countertop microwave, found junk. Built in millimetres, baked to metres.
// Body 480 wide, 360 deep (door closed), 280 tall. Door hangs open ~40 degrees on its left hinge.
const MM = 0.001;
const TEX = 1024;

// ---------- texture atlas regions (pixels) ----------
const R = {
  front: { x: 0, y: 0, w: 576, h: 324 },      // whole front, 480 x 270 mm at 1.2 px/mm
  inner: { x: 590, y: 0, w: 326, h: 246 },    // back of the door
  glass: { x: 0, y: 332, w: 294, h: 224 },    // window pane
  interior: { x: 304, y: 332, w: 300, h: 256 },
  side: { x: 620, y: 260, w: 340, h: 270 },
  top: { x: 0, y: 600, w: 384, h: 256 },
  back: { x: 390, y: 600, w: 384, h: 216 },
  plate: { x: 780, y: 600, w: 120, h: 120 },
};
// small flat swatches: 0 cream, 1 dark plastic, 2 metal, 3 copper, 4 rubber, 5 cord, 6 underside
const SW = [
  "#d9d1b2", "#1f1f21", "#7d7f80", "#b86a3a", "#141414", "#cfc9b4", "#2a2824",
];
const swRect = (i) => ({ x: 10 + i * 50, y: 880, w: 40, h: 40 });

function proj(r, a0, a1, b0, b1) {
  const x0 = r.x + 1, y0 = r.y + 1, w = r.w - 2, h = r.h - 2;
  return (a, b) => {
    const t = Math.min(1, Math.max(0, (a - a0) / (a1 - a0)));
    const s = Math.min(1, Math.max(0, (b - b0) / (b1 - b0)));
    return [(x0 + t * w) / TEX, 1 - (y0 + (1 - s) * h) / TEX];
  };
}
const swUV = (i) => {
  const r = swRect(i);
  const u = (r.x + r.w / 2) / TEX, v = 1 - (r.y + r.h / 2) / TEX;
  return () => [u, v];
};

const P = {
  front: proj(R.front, -240, 240, 10, 280),
  interiorBack: proj(R.interior, -214, 84, 34, 256),
  interiorSideWall: proj(R.interior, -100, 140, 34, 256),
  interiorFloor: proj(R.interior, -214, 84, -100, 140),
  back: proj(R.back, 240, -240, 10, 280),
  side: proj(R.side, -180, 180, 10, 280),
  top: proj(R.top, -240, 240, -180, 180),
  glass: proj(R.glass, 24, 268, 52, 238),
  inner: proj(R.inner, 0, 326, 22, 268),
};

// ---------- texture drawing ----------
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clipTo(g, r) { g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip(); }

function grime(g, r, rnd, n, cols, amax = 0.1) {
  clipTo(g, r);
  for (let i = 0; i < n; i++) {
    const x = r.x + rnd() * r.w, y = r.y + rnd() * r.h, rad = 6 + rnd() * 34;
    const c = cols[(rnd() * cols.length) | 0], a = 0.02 + rnd() * amax;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.restore();
}
function speckle(g, r, rnd, n, col, a) {
  clipTo(g, r);
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${col},${a * rnd()})`;
    g.fillRect(r.x + rnd() * r.w, r.y + rnd() * r.h, 1 + rnd() * 2, 1 + rnd() * 2);
  }
  g.restore();
}
function drips(g, r, rnd, n, col, a, len) {
  clipTo(g, r);
  for (let i = 0; i < n; i++) {
    const x = r.x + rnd() * r.w, y = r.y + rnd() * r.h, l = len * (0.3 + rnd());
    const gr = g.createLinearGradient(0, y, 0, y + l);
    gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.fillRect(x, y, 1 + rnd() * 2.5, l);
  }
  g.restore();
}
function rustPatch(g, x, y, rad, rnd, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.283, d = rnd() * rad;
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.7, rr = 1.5 + rnd() * rad * 0.35;
    const gr = g.createRadialGradient(px, py, 0, px, py, rr);
    gr.addColorStop(0, `rgba(${rnd() < 0.5 ? "150,70,25" : "105,50,22"},${0.35 + rnd() * 0.4})`);
    gr.addColorStop(1, "rgba(120,60,25,0)");
    g.fillStyle = gr; g.fillRect(px - rr, py - rr, rr * 2, rr * 2);
  }
}
function scratches(g, r, rnd, n, col) {
  clipTo(g, r);
  g.lineWidth = 0.8;
  for (let i = 0; i < n; i++) {
    const x = r.x + rnd() * r.w, y = r.y + rnd() * r.h, a = rnd() * 3.14, l = 8 + rnd() * 40;
    g.strokeStyle = `rgba(${col},${0.15 + rnd() * 0.25})`;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.restore();
}

function drawFront(g, rnd) {
  const r = R.front, S = 1.2;
  const X = (x) => r.x + (x + 240) * S, Y = (y) => r.y + (280 - y) * S;
  clipTo(g, r);
  let gr = g.createLinearGradient(0, r.y, 0, r.y + r.h);
  gr.addColorStop(0, "#dcd4b4"); gr.addColorStop(1, "#c2b58c");
  g.fillStyle = gr; g.fillRect(r.x, r.y, r.w, r.h);
  // door face, a touch lighter, with its seam
  g.fillStyle = "#e0d9bc"; g.fillRect(X(-228), Y(268), 326 * S, 246 * S);
  g.fillStyle = "#1a1917"; g.fillRect(X(-204), Y(238), 244 * S, 186 * S);
  g.strokeStyle = "rgba(70,58,35,.6)"; g.lineWidth = 2;
  g.strokeRect(X(-228) + 1, Y(268) + 1, 326 * S - 2, 246 * S - 2);
  g.strokeStyle = "rgba(60,50,35,.55)"; g.lineWidth = 3;
  g.strokeRect(X(-204) - 3, Y(238) - 3, 244 * S + 6, 186 * S + 6);
  // handle shadow strip on the door's right edge
  g.fillStyle = "rgba(70,60,40,.18)"; g.fillRect(X(52), Y(228), 24 * S, 168 * S);
  // keypad panel
  g.fillStyle = "#2c2c2f";
  g.fillRect(X(106), Y(266), 128 * S, 242 * S);
  g.strokeStyle = "#56565a"; g.lineWidth = 2; g.strokeRect(X(106), Y(266), 128 * S, 242 * S);
  // display, faded
  g.fillStyle = "#47523f"; g.fillRect(X(116), Y(254), 108 * S, 32 * S);
  g.strokeStyle = "#17180f"; g.lineWidth = 2; g.strokeRect(X(116), Y(254), 108 * S, 32 * S);
  g.font = "700 26px monospace"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "rgba(25,32,20,.22)"; g.fillText("88:88", X(170), Y(238));
  g.fillStyle = "rgba(135,160,120,.35)"; g.fillText("0:3", X(174), Y(238));
  // keys
  const labels = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "CLR", "0", "GO", "POWER", "TIME", "COOK"];
  for (let i = 0; i < 15; i++) {
    const cx = 134 + (i % 3) * 36, cy = 202 - Math.floor(i / 3) * 22;
    const worn = rnd();
    g.fillStyle = worn < 0.2 ? "#a5a396" : worn < 0.6 ? "#7f7e78" : "#615f5c";
    g.fillRect(X(cx - 15), Y(cy + 8), 30 * S, 16 * S);
    g.strokeStyle = "rgba(0,0,0,.5)"; g.lineWidth = 1; g.strokeRect(X(cx - 15), Y(cy + 8), 30 * S, 16 * S);
    g.font = "700 9px sans-serif";
    g.fillStyle = `rgba(215,210,195,${0.15 + rnd() * 0.35})`;
    g.fillText(labels[i], X(cx), Y(cy));
  }
  // timer dial ring and ticks
  const dx = X(170), dy = Y(62);
  g.strokeStyle = "rgba(200,195,180,.45)"; g.lineWidth = 1.5;
  for (let i = 0; i < 14; i++) {
    const a = -2.4 + i * (4.8 / 13);
    g.beginPath();
    g.moveTo(dx + Math.sin(a) * 30 * S, dy - Math.cos(a) * 30 * S);
    g.lineTo(dx + Math.sin(a) * 36 * S, dy - Math.cos(a) * 36 * S); g.stroke();
  }
  g.fillStyle = "rgba(200,195,180,.4)"; g.font = "700 8px sans-serif"; g.fillText("TIMER", dx, Y(28));
  // dirt
  grime(g, r, rnd, 150, ["110,90,50", "70,55,30", "150,130,80"], 0.09);
  drips(g, r, rnd, 60, "90,70,40", 0.22, 60);
  speckle(g, r, rnd, 700, "60,45,25", 0.5);
  scratches(g, r, rnd, 40, "60,50,35");
  // grease halo round the handle and the knob
  grime(g, { x: X(40), y: Y(228), w: 40 * S, h: 170 * S }, rnd, 25, ["80,60,30"], 0.15);
  // rust creeping in at the bottom edge and the corners
  g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
  for (const [x, y, rad] of [[-215, 16, 20], [-90, 14, 12], [30, 15, 14], [150, 14, 18], [225, 18, 14], [-232, 150, 8]]) rustPatch(g, X(x), Y(y), rad, rnd);
  g.restore();
  g.restore();
}

function drawInner(g, rnd) {
  const r = R.inner;
  const X = (x) => r.x + (326 - x), Y = (y) => r.y + (268 - y); // x flipped: seen from behind
  clipTo(g, r);
  g.fillStyle = "#cdc4a2"; g.fillRect(r.x, r.y, r.w, r.h);
  // choke frame around the window
  g.fillStyle = "#3a3935"; g.fillRect(X(268) - 8, Y(238) - 8, 244 + 16, 186 + 16);
  g.fillStyle = "#1c1b19"; g.fillRect(X(268), Y(238), 244, 186);
  g.strokeStyle = "rgba(60,50,35,.6)"; g.lineWidth = 2; g.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
  // latch hook slots
  g.fillStyle = "#4a4741";
  g.fillRect(X(306), Y(66), 16, 16); g.fillRect(X(306), Y(240), 16, 16);
  // hinge side, dark band
  g.fillStyle = "rgba(60,55,45,.5)"; g.fillRect(X(12), Y(268), 12, 246);
  grime(g, r, rnd, 90, ["110,90,50", "60,45,25"], 0.12);
  drips(g, r, rnd, 40, "90,70,40", 0.25, 40);
  speckle(g, r, rnd, 400, "60,45,25", 0.5);
  rustPatch(g, X(6), Y(40), 14, rnd); rustPatch(g, X(318), Y(250), 10, rnd);
  g.restore();
}

function drawGlass(g, rnd) {
  const r = R.glass;
  clipTo(g, r);
  let gr = g.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
  gr.addColorStop(0, "#2d2a26"); gr.addColorStop(1, "#1b1a18");
  g.fillStyle = gr; g.fillRect(r.x, r.y, r.w, r.h);
  // perforated metal screen: a fine dot grid
  g.fillStyle = "rgba(120,116,104,.55)";
  for (let y = r.y + 3; y < r.y + r.h; y += 5) for (let x = r.x + 3 + ((((y - r.y) / 5) | 0) % 2) * 2.5; x < r.x + r.w; x += 5) {
    g.fillRect(x, y, 1.6, 1.6);
  }
  // dull reflection band
  gr = g.createLinearGradient(r.x, r.y + r.h, r.x + r.w, r.y);
  gr.addColorStop(0.35, "rgba(255,255,240,0)"); gr.addColorStop(0.5, "rgba(255,255,240,.10)"); gr.addColorStop(0.65, "rgba(255,255,240,0)");
  g.fillStyle = gr; g.fillRect(r.x, r.y, r.w, r.h);
  // greasy bloom, yellow-brown
  grime(g, r, rnd, 60, ["130,100,40", "90,70,30"], 0.2);
  // crack web, impact upper right of centre
  const cx = r.x + 205, cy = r.y + 78;
  const arms = [];
  for (let i = 0; i < 11; i++) arms.push(i * 0.57 + rnd() * 0.3);
  const crackLine = (x0, y0, a, len, w) => {
    let x = x0, y = y0, aa = a;
    g.beginPath(); g.moveTo(x, y);
    const n = 6 + ((rnd() * 4) | 0);
    for (let k = 0; k < n; k++) {
      aa += (rnd() - 0.5) * 0.5; const l = len / n;
      x += Math.cos(aa) * l; y += Math.sin(aa) * l; g.lineTo(x, y);
    }
    g.lineWidth = w; g.stroke();
    return [x, y, aa];
  };
  for (const pass of [0, 1]) {
    for (const a of arms) {
      g.strokeStyle = pass === 0 ? "rgba(0,0,0,.65)" : "rgba(225,222,205,.8)";
      const off = pass === 0 ? 1.2 : 0;
      const [ex, ey, ea] = crackLine(cx + off, cy + off, a, 60 + rnd() * 140, pass === 0 ? 2.2 : 1.1);
      if (pass === 1 && rnd() < 0.5) { g.strokeStyle = "rgba(225,222,205,.65)"; crackLine(ex, ey, ea + 0.7, 30 + rnd() * 30, 0.8); }
    }
    for (const rad of [16, 34, 58]) {
      g.strokeStyle = pass === 0 ? "rgba(0,0,0,.5)" : "rgba(225,222,205,.6)"; g.lineWidth = pass === 0 ? 1.8 : 0.9;
      g.beginPath(); g.arc(cx, cy, rad, rnd() * 6, rnd() * 6 + 2.5 + rnd() * 2); g.stroke();
    }
  }
  g.fillStyle = "rgba(235,232,215,.9)"; g.beginPath(); g.arc(cx, cy, 3, 0, 6.3); g.fill();
  speckle(g, r, rnd, 300, "200,190,160", 0.5);
  g.restore();
}

function drawInterior(g, rnd) {
  const r = R.interior;
  clipTo(g, r);
  let gr = g.createLinearGradient(0, r.y, 0, r.y + r.h);
  gr.addColorStop(0, "#d5cfb8"); gr.addColorStop(1, "#b9b095");
  g.fillStyle = gr; g.fillRect(r.x, r.y, r.w, r.h);
  // old splatter: brown and orange blotches
  for (let i = 0; i < 70; i++) {
    const x = r.x + rnd() * r.w, y = r.y + rnd() * r.h, rad = 2 + rnd() * 13;
    g.fillStyle = `rgba(${rnd() < 0.5 ? "120,70,30" : "170,110,45"},${0.25 + rnd() * 0.4})`;
    g.beginPath(); g.ellipse(x, y, rad, rad * (0.6 + rnd() * 0.5), rnd() * 3, 0, 6.3); g.fill();
  }
  grime(g, r, rnd, 120, ["80,55,25", "40,30,15", "150,120,60"], 0.14);
  // burnt black patch
  const bg = g.createRadialGradient(r.x + 90, r.y + 70, 0, r.x + 90, r.y + 70, 40);
  bg.addColorStop(0, "rgba(15,12,10,.8)"); bg.addColorStop(1, "rgba(15,12,10,0)");
  g.fillStyle = bg; g.fillRect(r.x + 40, r.y + 20, 100, 100);
  // waveguide cover: mica square with a burn hole
  g.fillStyle = "#6b5a3a"; g.fillRect(r.x + 215, r.y + 90, 55, 70);
  g.fillStyle = "#2a1f12"; g.beginPath(); g.arc(r.x + 240, r.y + 118, 7, 0, 6.3); g.fill();
  g.strokeStyle = "rgba(40,30,15,.7)"; g.lineWidth = 2; g.strokeRect(r.x + 215, r.y + 90, 55, 70);
  drips(g, r, rnd, 40, "90,60,25", 0.3, 50);
  scratches(g, r, rnd, 60, "80,70,50");
  for (const [x, y] of [[8, 8], [292, 14], [14, 245], [285, 240]]) rustPatch(g, r.x + x, r.y + y, 14, rnd, 8);
  g.restore();
}

function drawSide(g, rnd) {
  const r = R.side;
  clipTo(g, r);
  let gr = g.createLinearGradient(0, r.y, 0, r.y + r.h);
  gr.addColorStop(0, "#d6ceae"); gr.addColorStop(1, "#bcb088");
  g.fillStyle = gr; g.fillRect(r.x, r.y, r.w, r.h);
  // seam where the front band starts, z = 140
  const seam = r.x + ((140 + 180) / 360) * r.w;
  g.fillStyle = "rgba(60,50,30,.5)"; g.fillRect(seam, r.y, 2, r.h);
  // vent slots, rear upper corner (z -170..-60, y 200..265)
  const vx0 = r.x + ((-170 + 180) / 360) * r.w;
  for (let c = 0; c < 14; c++) {
    for (let k = 0; k < 2; k++) {
      const x = vx0 + c * 6.5, y = r.y + 14 + k * 30;
      g.fillStyle = "#26231f"; g.fillRect(x, y, 3, 22);
      rustPatch(g, x + 1.5, y + 11, 8, rnd, 3);
    }
  }
  drips(g, { x: vx0 - 4, y: r.y + 30, w: 100, h: 160 }, rnd, 28, "140,65,25", 0.55, 70);
  grime(g, r, rnd, 120, ["110,90,50", "60,45,25", "150,130,80"], 0.1);
  drips(g, r, rnd, 40, "90,70,40", 0.2, 60);
  speckle(g, r, rnd, 500, "60,45,25", 0.5);
  scratches(g, r, rnd, 50, "60,50,35");
  // dent shading low at the front
  const dg = g.createRadialGradient(r.x + 230, r.y + 200, 0, r.x + 230, r.y + 200, 40);
  dg.addColorStop(0, "rgba(40,30,15,.28)"); dg.addColorStop(1, "rgba(40,30,15,0)");
  g.fillStyle = dg; g.fillRect(r.x + 180, r.y + 150, 100, 100);
  rustPatch(g, r.x + 40, r.y + 262, 20, rnd); rustPatch(g, r.x + 300, r.y + 6, 12, rnd, 8);
  g.restore();
}

function drawTop(g, rnd) {
  const r = R.top;
  clipTo(g, r);
  let gr = g.createLinearGradient(0, r.y, 0, r.y + r.h);
  gr.addColorStop(0, "#c6bc98"); gr.addColorStop(1, "#d6cdae");
  g.fillStyle = gr; g.fillRect(r.x, r.y, r.w, r.h);
  // cabinet seams
  g.fillStyle = "rgba(60,50,30,.5)"; g.fillRect(r.x, r.y + 52, r.w, 2); g.fillRect(r.x, r.y + 202, r.w, 2);
  // vent slots along the back
  for (let c = 0; c < 26; c++) {
    const x = r.x + 40 + c * 12;
    g.fillStyle = "#26231f"; g.fillRect(x, r.y + 14, 4, 30);
    rustPatch(g, x + 2, r.y + 30, 9, rnd, 3);
  }
  // warning sticker, curled
  g.fillStyle = "#e8e2cc"; g.fillRect(r.x + 250, r.y + 150, 110, 70);
  g.fillStyle = "rgba(70,55,35,.7)";
  for (let i = 0; i < 7; i++) g.fillRect(r.x + 258, r.y + 158 + i * 8, 60 + (i % 3) * 20, 3);
  grime(g, r, rnd, 140, ["110,90,50", "60,45,25", "150,130,80"], 0.1);
  speckle(g, r, rnd, 600, "60,45,25", 0.5);
  scratches(g, r, rnd, 60, "60,50,35");
  rustPatch(g, r.x + 60, r.y + 20, 22, rnd); rustPatch(g, r.x + 320, r.y + 24, 14, rnd, 8);
  g.restore();
}

function drawBack(g, rnd) {
  const r = R.back;
  const X = (x) => r.x + (240 - x) * 0.8, Y = (y) => r.y + (280 - y) * 0.8; // seen from behind: x runs right to left
  clipTo(g, r);
  g.fillStyle = "#bfb590"; g.fillRect(r.x, r.y, r.w, r.h);
  // big vent grille
  for (let row = 0; row < 12; row++) {
    for (let c = 0; c < 22; c++) {
      g.fillStyle = "#24211d"; g.fillRect(X(-215 + c * 9), Y(256 - row * 13), 4.5, 7);
    }
  }
  // screws
  for (const [x, y] of [[-225, 265], [225, 265], [-225, 25], [225, 25]]) {
    g.fillStyle = "#7d7f80"; g.beginPath(); g.arc(X(x), Y(y), 3.5, 0, 6.3); g.fill();
    g.strokeStyle = "#333"; g.beginPath(); g.moveTo(X(x) - 3, Y(y)); g.lineTo(X(x) + 3, Y(y)); g.stroke();
  }
  // rating plate
  g.fillStyle = "#d9d4c0"; g.fillRect(X(-65), Y(80), 120, 40);
  g.fillStyle = "rgba(60,50,35,.8)"; g.font = "700 8px sans-serif"; g.textAlign = "left"; g.textBaseline = "middle";
  g.fillText("MODEL MW-2800  120 V ~ 60 Hz", X(-65) + 6, Y(68));
  g.fillText("1100 W  MADE FOR HOME USE", X(-65) + 6, Y(54));
  g.fillText("DO NOT OPERATE EMPTY", X(-65) + 6, Y(40));
  grime(g, r, rnd, 120, ["110,90,50", "60,45,25"], 0.12);
  drips(g, r, rnd, 80, "140,65,25", 0.4, 60);
  speckle(g, r, rnd, 500, "60,45,25", 0.5);
  scratches(g, r, rnd, 40, "60,50,35");
  for (const [x, y, rad] of [[-100, 200, 30], [60, 160, 36], [180, 230, 24], [-180, 120, 22]]) rustPatch(g, X(x), Y(y), rad, rnd, 20);
  g.restore();
}

function drawPlate(g, rnd) {
  const r = R.plate;
  clipTo(g, r);
  g.fillStyle = "#9fa89c"; g.fillRect(r.x, r.y, r.w, r.h);
  g.strokeStyle = "rgba(255,255,255,.25)"; g.lineWidth = 2;
  g.beginPath(); g.arc(r.x + 60, r.y + 60, 50, 0, 6.3); g.stroke();
  grime(g, r, rnd, 40, ["120,80,30", "60,40,15"], 0.3);
  g.strokeStyle = "rgba(230,230,215,.6)"; g.lineWidth = 1;
  g.beginPath(); g.moveTo(r.x + 30, r.y + 40); g.lineTo(r.x + 62, r.y + 60); g.lineTo(r.x + 96, r.y + 52); g.moveTo(r.x + 62, r.y + 60); g.lineTo(r.x + 70, r.y + 96); g.stroke();
  g.restore();
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  g.fillStyle = "#222"; g.fillRect(0, 0, TEX, TEX);
  const rnd = rng(91);
  drawFront(g, rnd); drawInner(g, rnd); drawGlass(g, rnd); drawInterior(g, rnd);
  drawSide(g, rnd); drawTop(g, rnd); drawBack(g, rnd); drawPlate(g, rnd);
  SW.forEach((col, i) => { const r = swRect(i); g.fillStyle = col; g.fillRect(r.x, r.y, r.w, r.h); });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- geometry helpers ----------
class Geo {
  constructor() { this.p = []; this.u = []; this.off = [0, 0, 0]; }
  tri(a, b, c, ua, ub, uc) {
    for (const [v, uv] of [[a, ua], [b, ub], [c, uc]]) {
      this.p.push(v[0] + this.off[0], v[1] + this.off[1], v[2] + this.off[2]);
      this.u.push(uv[0], uv[1]);
    }
  }
  quad(a, b, c, d, ua, ub, uc, ud) { this.tri(a, b, c, ua, ub, uc); this.tri(a, c, d, ua, uc, ud); }
  box(x0, x1, y0, y1, z0, z1, f = {}) {
    const d = f.all || swUV(0);
    const F = (k) => f[k] || d;
    let fn;
    fn = F("pz"); this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], fn(x0, y0), fn(x1, y0), fn(x1, y1), fn(x0, y1));
    fn = F("nz"); this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], fn(x1, y0), fn(x0, y0), fn(x0, y1), fn(x1, y1));
    fn = F("px"); this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], fn(z1, y0), fn(z0, y0), fn(z0, y1), fn(z1, y1));
    fn = F("nx"); this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], fn(z0, y0), fn(z1, y0), fn(z1, y1), fn(z0, y1));
    fn = F("py"); this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], fn(x0, z1), fn(x1, z1), fn(x1, z0), fn(x0, z0));
    fn = F("ny"); this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], fn(x0, z0), fn(x1, z0), fn(x1, z1), fn(x0, z1));
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    g.computeVertexNormals();
    return g;
  }
}

function roundRect(path, x0, y0, x1, y1, r) {
  path.moveTo(x0 + r, y0);
  path.lineTo(x1 - r, y0); path.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false);
  path.lineTo(x1, y1 - r); path.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false);
  path.lineTo(x0 + r, y1); path.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(x0, y0 + r); path.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
}
function rectHole(x0, y0, x1, y1) {
  const h = new THREE.Path();
  h.moveTo(x0, y0); h.lineTo(x0, y1); h.lineTo(x1, y1); h.lineTo(x1, y0); h.lineTo(x0, y0);
  return h;
}

// Extrude the body's rounded rectangle (optionally with a hole) along z, then assign UVs by face.
function extrudeBody({ z0, z1, hole, holeBox, mapFn }) {
  const shape = new THREE.Shape();
  roundRect(shape, -240, 10, 240, 280, 14);
  if (hole) shape.holes.push(rectHole(...hole));
  let geo = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false, curveSegments: 4 });
  geo.translate(0, 0, z0);
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    n.subVectors(c, b).cross(new THREE.Vector3().subVectors(a, b)).normalize();
    for (let k = 0; k < 3; k++) {
      const v = [a, b, c][k];
      const t = mapFn(v.x, v.y, v.z, n, holeBox);
      uv[(i + k) * 2] = t[0]; uv[(i + k) * 2 + 1] = t[1];
    }
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.deleteAttribute("normal");
  geo = toCreasedNormals(geo, 0.6);
  return geo;
}

const inBox = (x, y, b) => x > b[0] - 0.5 && x < b[2] + 0.5 && y > b[1] - 0.5 && y < b[3] + 0.5;

function shellMap(x, y, z, n, hb) {
  const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
  if (az > 0.7) {
    if (n.z > 0) return z > 139 ? P.front(x, y) : P.interiorBack(x, y);
    return z < -179 ? P.back(x, y) : swUV(6)();
  }
  if (hb && inBox(x, y, hb)) return ax > ay ? P.interiorSideWall(z, y) : P.interiorFloor(x, z);
  if (ax >= ay) return P.side(z, y);
  return n.y > 0 ? P.top(x, -z) : swUV(6)();
}
function bandMap(x, y, z, n, hb) {
  const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
  if (az > 0.7) return n.z > 0 ? P.front(x, y) : swUV(6)();
  if (inBox(x, y, hb)) return swUV(0)();
  if (ax >= ay) return P.side(z, y);
  return n.y > 0 ? P.top(x, -z) : swUV(6)();
}

function mergeFlat(list) {
  return mergeGeometries(list.map((g) => {
    let q = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(q.attributes)) if (!["position", "normal", "uv"].includes(k)) q.deleteAttribute(k);
    return q;
  }));
}
function setUV(geo, uvFn) {
  const n = geo.attributes.position.count, uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const t = uvFn(geo.attributes.position, i); uv[i * 2] = t[0]; uv[i * 2 + 1] = t[1]; }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

// ---------- the model ----------
export default function make() {
  const tex = makeTexture();
  const matMain = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.05 });
  const matGlass = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, metalness: 0.1, side: THREE.DoubleSide });
  const root = new THREE.Group();
  root.name = "microwave";
  const mk = (geo, mat, name) => {
    geo.scale(MM, MM, MM);
    const m = new THREE.Mesh(geo, mat); m.name = name; return m;
  };

  // --- body: cabinet front half with the cavity hole, rear half, and the front band ---
  const CAV = [-214, 34, 84, 256];
  const DOORHOLE = [-228, 22, 98, 268];
  const parts = [];
  parts.push(extrudeBody({ z0: -100, z1: 140, hole: CAV, holeBox: CAV, mapFn: shellMap }));
  parts.push(extrudeBody({ z0: -180, z1: -100, mapFn: shellMap }));
  parts.push(extrudeBody({ z0: 140, z1: 180, hole: DOORHOLE, holeBox: DOORHOLE, mapFn: bandMap }));

  // knob, with a pointer ridge
  const knob = new THREE.CylinderGeometry(20, 22, 14, 12);
  knob.rotateX(Math.PI / 2); knob.translate(170, 62, 187);
  setUV(knob, swUV(1));
  parts.push(knob);
  const bits = new Geo();
  bits.box(168, 172, 66, 80, 193, 196, { all: swUV(0) });
  // feet
  for (const [x, z] of [[-200, -130], [200, -130], [-200, 100], [200, 100]]) bits.box(x - 14, x + 14, 0, 10, z - 14, z + 14, { all: swUV(4) });
  // cord strain relief
  bits.box(143, 157, 34, 48, -196, -180, { all: swUV(1) });
  parts.push(bits.build());
  // cut-short power cord, curled against the back, copper showing at the cut end
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(150, 41, -196), new THREE.Vector3(150, 41, -214), new THREE.Vector3(164, 39, -230),
    new THREE.Vector3(192, 35, -234), new THREE.Vector3(220, 31, -224), new THREE.Vector3(234, 27, -210),
  ]);
  const cord = new THREE.TubeGeometry(curve, 10, 4.5, 6, false);
  {
    const cu = swUV(5), co = swUV(3), n = cord.attributes.position.count, uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const ring = Math.floor(i / 7);
      const t = ring >= 9 ? co() : cu();
      uv[i * 2] = t[0]; uv[i * 2 + 1] = t[1];
    }
    cord.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  }
  parts.push(cord);
  root.add(mk(mergeFlat(parts), matMain, "body"));

  // turntable plate, a shallow glass dish lying in the cavity floor
  const plate = new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 36), new THREE.Vector2(112, 36), new THREE.Vector2(124, 42),
    new THREE.Vector2(121, 44), new THREE.Vector2(110, 39), new THREE.Vector2(0.01, 39),
  ], 12);
  plate.translate(-65, 0, 20);
  setUV(plate, (p, i) => {
    const x = p.getX(i) + 65, z = p.getZ(i) - 20;
    return [(R.plate.x + 60 + x * 0.46) / TEX, 1 - (R.plate.y + 60 + z * 0.46) / TEX];
  });
  root.add(mk(plate, matGlass, "plate"));

  // --- door: hinged on its left edge, hanging open about 40 degrees ---
  // design coords: dx 0..326 from the hinge, y world, z local (hinge axis at z = 170)
  const d = new Geo();
  d.off = [0, -145, 0];
  const frontUV = (dx, y) => P.front(dx - 228, y);
  const backUV = (dx, y) => P.inner(326 - dx, y);
  const edgeTop = (a) => P.front(a - 228, 274);
  const edgeSide = (a) => P.front(-30 + a * 0.2, 274);
  const faces = { pz: frontUV, nz: backUV, py: edgeTop, ny: edgeTop, px: edgeSide, nx: edgeSide };
  const Z0 = -30, Z1 = 10;
  d.box(0, 326, 22, 52, Z0, Z1, faces);
  d.box(0, 326, 238, 268, Z0, Z1, faces);
  d.box(0, 24, 52, 238, Z0, Z1, faces);
  d.box(268, 326, 52, 238, Z0, Z1, faces);
  // handle: two posts and a bar on the door's right side
  const dk = { all: swUV(1) };
  d.box(286, 296, 76, 90, 10, 18, dk);
  d.box(286, 296, 200, 214, 10, 18, dk);
  d.box(284, 298, 70, 220, 18, 28, dk);
  // hinge knuckles, latch hooks
  const mt = { all: swUV(2) };
  d.box(-6, 3, 36, 72, -26, -4, mt);
  d.box(-6, 3, 218, 254, -26, -4, mt);
  d.box(292, 306, 50, 66, -36, Z0, dk);
  d.box(292, 306, 224, 240, -36, Z0, dk);
  const doorBody = mk(d.build(), matMain, "door");
  // window: one surface, recessed, the screen and the crack drawn on it
  const w = new Geo();
  w.off = [0, -145, 0];
  const gz = 4;
  w.quad([24, 52, gz], [268, 52, gz], [268, 238, gz], [24, 238, gz],
    P.glass(24, 52), P.glass(268, 52), P.glass(268, 238), P.glass(24, 238));
  const pane = mk(w.build(), matGlass, "window");
  const hinge = new THREE.Group();
  hinge.name = "door";
  hinge.rotation.order = "YXZ";
  hinge.position.set(-228 * MM, 145 * MM, 170 * MM);
  hinge.rotation.y = -40 * Math.PI / 180;
  hinge.rotation.z = -0.03; // sagging a little on a worn hinge
  hinge.add(doorBody, pane);
  root.add(hinge);

  return root;
}
