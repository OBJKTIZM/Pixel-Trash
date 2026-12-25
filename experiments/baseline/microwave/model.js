// Baseline of the scout's microwave: same texture painting, far fewer triangles. See notes.md.
import * as THREE from "three";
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

const KCAP = { x: 400, y: 880, w: 64, h: 64 };   // knob face with its pointer
const CORD = { x: 500, y: 880, w: 200, h: 20 };  // cord, dark band, copper end

function drawExtras(g, c) {
  // back of the door: the pane seen through its deep opening, mirrored, with the reveal painted round it
  const hx = R.inner.x + 58, hy = R.inner.y + 30;
  g.save(); g.translate(hx + 244, hy); g.scale(-1, 1);
  g.drawImage(c, R.glass.x, R.glass.y, R.glass.w, R.glass.h, 0, 0, 244, 186);
  g.restore();
  g.fillStyle = "#d6ceae"; g.fillRect(hx, hy + 177, 244, 9);
  g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(hx, hy, 244, 7);
  g.fillStyle = "#57534a"; g.fillRect(hx, hy, 5, 177);
  // latch hooks, painted over their slots
  const X = (x) => R.inner.x + (326 - x), Y = (y) => R.inner.y + (268 - y);
  for (const y of [66, 240]) { g.fillStyle = "#1f1f21"; g.fillRect(X(306), Y(y), 14, 16); }
  // front of the window: the shallow step round the pane
  const r = R.glass;
  g.fillStyle = "rgba(214,206,174,.85)"; g.fillRect(r.x, r.y + r.h - 6, r.w, 6);
  g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(r.x, r.y, r.w, 6);
  g.fillStyle = "rgba(190,182,152,.5)"; g.fillRect(r.x, r.y, 4, r.h);
  // turntable rim
  const px = R.plate.x + 60, py = R.plate.y + 60;
  const ring = (rad, width, col) => {
    g.lineWidth = width; g.strokeStyle = col; g.beginPath();
    for (let i = 0; i <= 12; i++) {
      const t = (i / 12) * Math.PI * 2;
      g[i ? "lineTo" : "moveTo"](px + Math.sin(t) * rad, py + Math.cos(t) * rad);
    }
    g.stroke();
  };
  ring(50.5, 2.5, "rgba(45,40,30,.28)");
  ring(55.5, 3.5, "rgba(232,238,222,.45)");
  // knob face
  g.fillStyle = "#1f1f21"; g.fillRect(KCAP.x, KCAP.y, KCAP.w, KCAP.h);
  g.fillStyle = "#d9d1b2"; g.fillRect(KCAP.x + 32 - 3, KCAP.y + 32 - 18 * 1.4, 6, 14 * 1.4);
  // cord strip
  g.fillStyle = "#cfc9b4"; g.fillRect(CORD.x, CORD.y, CORD.w, CORD.h);
  g.fillStyle = "#141414"; g.fillRect(CORD.x + CORD.w * 0.82, CORD.y, CORD.w * 0.08, CORD.h);
  g.fillStyle = "#b86a3a"; g.fillRect(CORD.x + CORD.w * 0.9, CORD.y, CORD.w * 0.1, CORD.h);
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
  drawExtras(g, c);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- geometry ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / Math.hypot(...a));

// Triangles in mm. The normals given also decide which way each triangle faces.
class Geo {
  constructor(off = [0, 0, 0]) { this.p = []; this.u = []; this.n = []; this.off = off; }
  tri(v, uv, n) {
    const ns = Array.isArray(n[0]) ? n : [n, n, n];
    const f = cross(sub(v[1], v[0]), sub(v[2], v[0]));
    const order = dot(f, add(add(ns[0], ns[1]), ns[2])) < 0 ? [0, 2, 1] : [0, 1, 2];
    for (const i of order) {
      this.p.push(...add(v[i], this.off)); this.u.push(...uv[i]); this.n.push(...unit(ns[i]));
    }
  }
  // corners in order round the face; uvFn takes a corner
  quad(v, uvFn, n) {
    const uv = v.map(uvFn), ns = Array.isArray(n[0]) ? n : [n, n, n, n];
    for (const t of [[0, 1, 2], [0, 2, 3]]) this.tri(t.map((i) => v[i]), t.map((i) => uv[i]), t.map((i) => ns[i]));
  }
  // flat polygon, maybe with a hole; pts are [a, b] pairs, at() lifts them into space
  poly(pts, hole, at, uvFn, n) {
    const v2 = (l) => l.map(([a, b]) => new THREE.Vector2(a, b));
    const all = [...pts, ...hole].map(([a, b]) => at(a, b));
    for (const t of THREE.ShapeUtils.triangulateShape(v2(pts), hole.length ? [v2(hole)] : []))
      this.tri(t.map((i) => all[i]), t.map((i) => uvFn(all[i])), n);
  }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p.map((v) => v * MM), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    const m = new THREE.Mesh(g, mat); m.name = name; return m;
  }
}
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const texUV = (x, y) => [x / TEX, 1 - y / TEX];

function cabinet(g) {
  // the soft box: two pieces to each long corner, shaded as the round edge
  const r = 14, k = 0.7 * r, d = r * 0.293, s = Math.SQRT1_2;
  const prof = [];
  const corner = (cx, cy, sx, sy, first) => {
    const onX = [[cx - sx * k, cy], [0, sy]], mid = [[cx - sx * d, cy - sy * d], [sx * s, sy * s]], onY = [[cx, cy - sy * k], [sx, 0]];
    prof.push(...(first === "x" ? [onX, mid, onY] : [onY, mid, onX]));
  };
  corner(240, 10, 1, -1, "x"); corner(240, 280, 1, 1, "y"); corner(-240, 280, -1, 1, "x"); corner(-240, 10, -1, -1, "y");
  prof.forEach(([a, na], i) => {
    const [b, nb] = prof[(i + 1) % prof.length];
    const fx = b[1] - a[1], fy = a[0] - b[0]; // outward
    const uv = Math.abs(fx) >= Math.abs(fy) ? (v) => P.side(v[2], v[1]) : fy > 0 ? (v) => P.top(v[0], -v[2]) : swUV(6);
    g.quad([[...a, -180], [...b, -180], [...b, 180], [...a, 180]], uv,
      [[...na, 0], [...nb, 0], [...nb, 0], [...na, 0]]);
  });
  const outline = prof.map(([p]) => p);
  const DOOR = rect(-228, 22, 98, 268), CAV = rect(-214, 34, 84, 256);
  g.poly(outline, [], (x, y) => [x, y, -180], (v) => P.back(v[0], v[1]), [0, 0, -1]);
  g.poly(outline, DOOR, (x, y) => [x, y, 180], (v) => P.front(v[0], v[1]), [0, 0, 1]);
  // the step the door closes into, and the frame at the bottom of it
  const tube = (l, z0, z1, uvOf) => l.forEach((a, i) => {
    const b = l[(i + 1) % 4], n = [a[1] - b[1], b[0] - a[0], 0]; // inward
    g.quad([[...a, z0], [...b, z0], [...b, z1], [...a, z1]], uvOf(n), n);
  });
  tube(DOOR, 140, 180, () => swUV(0));
  g.poly(DOOR, CAV, (x, y) => [x, y, 140], (v) => P.front(v[0], v[1]), [0, 0, 1]);
  // cavity
  tube(CAV, -100, 140, (n) => n[0] ? (v) => P.interiorSideWall(v[2], v[1]) : (v) => P.interiorFloor(v[0], v[2]));
  // back wall: the detailed model spread this picture over the whole body width, so it is kept that way
  g.quad(CAV.map((p) => [...p, -100]),
    (v) => P.interiorBack(-214 + ((v[0] + 240) / 480) * 298, 34 + ((v[1] - 10) / 270) * 222), [0, 0, 1]);
}

function knob(g) {
  const N = 10, c = [170, 62], at = (i, rad, z) => {
    const a = (i / N) * Math.PI * 2 + Math.PI / 2;
    return [c[0] + Math.cos(a) * rad * 1.02, c[1] + Math.sin(a) * rad * 1.02, z];
  };
  const dark = swUV(1);
  for (let i = 0; i < N; i++) {
    const v = [at(i, 22, 180), at(i + 1, 22, 180), at(i + 1, 20, 194), at(i, 20, 194)];
    const nrm = v.map((p) => [...unit([p[0] - c[0], p[1] - c[1], 0]).slice(0, 2), 0.14]);
    g.quad(v, dark, nrm);
  }
  const cap = Array.from({ length: N }, (_, i) => at(i, 20, 194).slice(0, 2));
  g.poly(cap, [], (x, y) => [x, y, 194],
    (v) => texUV(KCAP.x + 32 + (v[0] - c[0]) * 1.4, KCAP.y + 32 - (v[1] - c[1]) * 1.4), [0, 0, 1]);
}

function feet(g) {
  // right-angled wedges: full width from the front, back and sides
  const uv = swUV(4);
  for (const [x, z] of [[-200, -130], [200, -130], [-200, 100], [200, 100]]) {
    const sx = Math.sign(x), sz = Math.sign(z);
    const l = [[x + 14 * sx, z + 14 * sz], [x - 14 * sx, z + 14 * sz], [x + 14 * sx, z - 14 * sz]];
    const n = [[0, 0, sz], [-sx, 0, -sz], [sx, 0, 0]];
    l.forEach((a, i) => {
      const b = l[(i + 1) % 3];
      g.quad([[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 10, b[1]], [a[0], 10, a[1]]], uv, n[i]);
    });
    g.tri(l.map((p) => [p[0], 0, p[1]]), [uv(), uv(), uv()], [0, -1, 0]);
  }
}

function cord(g) {
  const dk = swUV(1);
  const q = (z) => rect(143, 34, 157, 48).map((p) => [...p, z]);
  const a = q(-180), b = q(-196), n = [[0, -1, 0], [1, 0, 0], [0, 1, 0], [-1, 0, 0]];
  for (let i = 0; i < 4; i++) g.quad([a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]], dk, n[i]);
  g.quad(b, dk, [0, 0, -1]);

  const pts = [[150, 41, -194], [150, 41, -214], [164, 39, -230], [192, 35, -234], [220, 31, -224], [234, 27, -210]];
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(...sub(pts[i], pts[i - 1])));
  const rad = 5.4;
  const tan = pts.map((p, i) => {
    const into = i > 0 ? unit(sub(p, pts[i - 1])) : null, out = i < pts.length - 1 ? unit(sub(pts[i + 1], p)) : null;
    return unit(add(into || out, out || into));
  });
  const ring = pts.map((p, i) => {
    const side = unit(cross(tan[i], [0, 1, 0])), up = cross(side, tan[i]);
    return [0, 1, 2].map((k) => {
      const t = Math.PI / 12 + (k * Math.PI * 2) / 3;
      const radial = add(mul(side, Math.cos(t)), mul(up, Math.sin(t)));
      return { p: add(p, mul(radial, rad)), radial, side, up, t };
    });
  });
  const uvAt = (i, k) => texUV(CORD.x + 1 + (len[i] / len[len.length - 1]) * (CORD.w - 2), CORD.y + 4 + k * 6);
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 3; k++) {
    const j = (k + 1) % 3;
    const nrm = (ri, rk) => {
      const c = ring[ri][rk], m = Math.PI / 12 + (k * Math.PI * 2) / 3 + Math.PI / 3;
      const flat = add(mul(c.side, Math.cos(m)), mul(c.up, Math.sin(m)));
      return unit(add(mul(c.radial, 0.6), mul(flat, 0.4)));
    };
    const v = [ring[i][k].p, ring[i][j].p, ring[i + 1][j].p, ring[i + 1][k].p];
    const uv = [uvAt(i, 0), uvAt(i, 1), uvAt(i + 1, 1), uvAt(i + 1, 0)];
    const ns = [nrm(i, k), nrm(i, j), nrm(i + 1, j), nrm(i + 1, k)];
    for (const t of [[0, 1, 2], [0, 2, 3]]) g.tri(t.map((x) => v[x]), t.map((x) => uv[x]), t.map((x) => ns[x]));
  }
  const last = pts.length - 1;
  g.tri(ring[last].map((c) => c.p), [uvAt(last, 0), uvAt(last, 1), uvAt(last, 0)], tan[last]);
}

// turntable: a flat glass dish with sloped sides, closed underneath so that it can come off
function turntable(g) {
  const N = 12, cx = -65, cz = 20;
  const at = (i, r, y) => {
    const a = (i / N) * Math.PI * 2;
    return [cx + Math.sin(a) * r, y, cz + Math.cos(a) * r];
  };
  const uv = (v) => texUV(R.plate.x + 60 + (v[0] - cx) * 0.46, R.plate.y + 60 + (v[2] - cz) * 0.46);
  for (let i = 0; i < N; i++) {
    const v = [at(i, 112, 36), at(i + 1, 112, 36), at(i + 1, 124, 42.5), at(i, 124, 42.5)];
    const nrm = [i, i + 1, i + 1, i].map((j) => {
      const a = (j / N) * Math.PI * 2;
      return [Math.sin(a) * 0.55, -0.83, Math.cos(a) * 0.55];
    });
    // lean outward and up, so the rim catches the light as a lip does
    g.quad(v, uv, nrm.map((n) => [n[0] * 1.5, 0.55, n[2] * 1.5]));
  }
  for (const [r, y, ny] of [[124, 42.5, 1], [112, 36, -1]]) {
    const l = Array.from({ length: N }, (_, i) => { const p = at(i, r, y); return [p[0], p[2]]; });
    g.poly(l, [], (x, z) => [x, y, z], uv, [0, ny, 0]);
  }
}

// ---------- the model ----------
export default function make(step) {
  if (step === "under") return null;
  const tex = makeTexture();
  const matMain = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.05 });
  const matGlass = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, metalness: 0.1, side: THREE.DoubleSide });
  const root = new THREE.Group();
  root.name = "microwave";

  const body = new Geo();
  cabinet(body); knob(body); feet(body); cord(body);
  root.add(body.mesh(matMain, "body"));

  const plate = new Geo();
  turntable(plate);
  root.add(plate.mesh(matGlass, "plate"));

  // door: design coords dx 0..326 from the hinge, y world, z local (hinge axis at z = 170)
  const off = [0, -145, 0];
  const d = new Geo(off);
  const front = (v) => P.front(v[0] - 228, v[1]);
  const back = (v) => P.inner(326 - v[0], v[1]);
  const edgeTop = (v) => P.front(v[0] - 228, 274);
  const edgeSide = (v) => P.front(-30 + v[2] * 0.2, 274);
  const face = (z) => rect(0, 22, 326, 268).map((p) => [...p, z]);
  const f = face(10), b = face(-30);
  d.quad(f, front, [0, 0, 1]);
  d.quad(b, back, [0, 0, -1]);
  [[[0, -1, 0], edgeTop], [[1, 0, 0], edgeSide], [[0, 1, 0], edgeTop], [[-1, 0, 0], edgeSide]].forEach(([n, uv], i) => {
    d.quad([f[i], f[(i + 1) % 4], b[(i + 1) % 4], b[i]], uv, n);
  });
  // handle: bar and posts in one bent shape
  const dk = swUV(1);
  const prof = [[73, 10], [73, 28], [217, 28], [217, 10], [203, 10], [203, 18], [87, 18], [87, 10]]; // [y, z]
  const out = [[-1, 0], [0, 1], [1, 0], null, [-1, 0], [0, -1], [1, 0], null];
  prof.forEach((p, i) => {
    if (!out[i]) return; // the feet sit on the door
    const q = prof[(i + 1) % prof.length];
    d.quad([[284, p[0], p[1]], [298, p[0], p[1]], [298, q[0], q[1]], [284, q[0], q[1]]], dk, [0, ...out[i]]);
  });
  for (const [x, nx] of [[284, -1], [298, 1]]) d.poly(prof, [], (y, z) => [x, y, z], dk, [nx, 0, 0]);

  const w = new Geo(off);
  w.quad(rect(24, 52, 268, 238).map((p) => [...p, 10.7]), (v) => P.glass(v[0], v[1]), [0, 0, 1]);

  const hinge = new THREE.Group();
  hinge.name = "door";
  hinge.rotation.order = "YXZ";
  hinge.position.set(-228 * MM, 145 * MM, 170 * MM);
  hinge.rotation.y = -40 * Math.PI / 180;
  hinge.rotation.z = -0.03; // sagging a little on a worn hinge
  hinge.add(d.mesh(matMain, "door"), w.mesh(matGlass, "window"));
  root.add(hinge);
  return root;
}
