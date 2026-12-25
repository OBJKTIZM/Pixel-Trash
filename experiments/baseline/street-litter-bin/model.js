import * as THREE from "three";

// Street litter bin, baseline: a drum with its holes cut out in the texture and a darker skin inside it, on a bent plate
// with torn bolt ears, under a dented hood on four posts, with a liner hanging out of the slot.
// The painting is the detailed model's own. Units: metres.

const W = 1024;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

// ---- atlas layout (pixels) -------------------------------------------------------------
// A drum strip 0..388, B hood 396..596, P plate top, L liner, D dark steel, U hood underside
const A = { x: 0, y: 0, w: 1024, h: 388 };
const B = { x: 0, y: 396, w: 1024, h: 200 };
const P = { x: 0, y: 604, w: 360, h: 360 };
const L = { x: 370, y: 604, w: 270, h: 330 };
const D = { x: 650, y: 604, w: 110, h: 220 };
const U = { x: 770, y: 604, w: 250, h: 250 };

// drum heights
const DRUM_TOP = 0.62;
const DRUM_BOT = 0.012;
const drumPy = (y) => ((DRUM_TOP - y) / (DRUM_TOP - DRUM_BOT)) * A.h;
const planarP = (x, z) => [P.x + (x / 0.7 + 0.5) * P.w, P.y + (z / 0.7 + 0.5) * P.h];
const planarU = (x, z) => [U.x + (x / 0.62 + 0.5) * U.w, U.y + (z / 0.62 + 0.5) * U.h];

// ear positions (angle from +Z toward +X, degrees)
const EARS = [70, 190, 310];
const HOLE_COLS = 24;
const HOLE_ROWS = [62, 96, 130, 164, 232, 266, 300];

function paintAtlas() {
  const R = rng(20261210);
  const rnd = (a, b) => a + (b - a) * R();
  const cv = makeCanvas(W, W);
  const g = cv.getContext("2d");
  g.fillStyle = "#201c18";
  g.fillRect(0, 0, W, W);
  let wrap = false;
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const offs = () => (wrap ? [-W, 0, W] : [0]);

  const UMBER = [50, 29, 17], BROWN = [92, 52, 26], RUST = [128, 70, 30], ORANGE = [176, 98, 40];
  const DARK = [24, 15, 9], BARE = [122, 118, 110], PALE = [104, 102, 96];

  function begin(r) { g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip(); }
  function end() { g.restore(); wrap = false; }
  function disc(x, y, r, col, a) {
    g.fillStyle = rgba(col, a);
    for (const o of offs()) {
      const xx = x + o;
      if (xx + r < 0 || xx - r > W) continue;
      g.beginPath(); g.arc(xx, y, r, 0, 6.2832); g.fill();
    }
  }
  function rect(x, y, w, h, col, a) {
    g.fillStyle = rgba(col, a);
    for (const o of offs()) g.fillRect(x + o, y, w, h);
  }
  function blot(x, y, r, col, a) {
    for (const o of offs()) {
      const xx = x + o;
      if (xx + r < 0 || xx - r > W) continue;
      const gr = g.createRadialGradient(xx, y, 0, xx, y, r);
      gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0));
      g.fillStyle = gr; g.fillRect(xx - r, y - r, r * 2, r * 2);
    }
  }
  function line(x0, y0, x1, y1, w, col, a) {
    g.strokeStyle = rgba(col, a); g.lineWidth = w; g.lineCap = "round";
    for (const o of offs()) { g.beginPath(); g.moveTo(x0 + o, y0); g.lineTo(x1 + o, y1); g.stroke(); }
  }
  function rustPatch(cx, cy, rw, rh, n) {
    const k1 = R() * 6.28, k2 = R() * 6.28, k3 = R() * 6.28;
    const wob = (a) => 1 + 0.28 * Math.sin(a * 3 + k1) + 0.18 * Math.sin(a * 5 + k2) + 0.1 * Math.sin(a * 8 + k3);
    for (let i = 0; i < n; i++) {
      const a = R() * 6.2832, d = Math.pow(R(), 0.55), w = wob(a);
      const x = cx + Math.cos(a) * d * rw * w, y = cy + Math.sin(a) * d * rh * w;
      let col = d < 0.45 ? UMBER : d < 0.8 ? BROWN : RUST;
      if (R() < 0.03 + 0.05 * d) col = ORANGE;
      disc(x, y, rnd(1.2, 4.2), col, rnd(0.12, 0.42));
      if (R() < 0.3) disc(x + rnd(-2, 2), y + rnd(-2, 2), rnd(0.6, 1.2), DARK, rnd(0.3, 0.7));
    }
    for (let i = 0; i < n * 0.14; i++) {
      const a = R() * 6.2832, w = wob(a) * rnd(0.97, 1.12);
      disc(cx + Math.cos(a) * rw * w, cy + Math.sin(a) * rh * w, rnd(0.8, 1.8), PALE, 0.35);
    }
  }
  function run(x, y0, len, w, col) {
    let xx = x;
    for (let t = 0; t < len; t += 2) {
      const f = t / len;
      xx += rnd(-0.35, 0.35);
      const ww = w * (1 - 0.6 * f);
      rect(xx - ww / 2, y0 + t, ww, 2.5, col || BROWN, 0.3 * (1 - f) + 0.03);
      if (R() < 0.05) rect(xx - ww, y0 + t, ww * 2, 1.5, col || BROWN, 0.1);
    }
  }
  function scratches(r, n, fx0, fx1, lowBias, paintedLimit) {
    for (let i = 0; i < n; i++) {
      const x = r.x + (fx0 + (fx1 - fx0) * R()) * r.w;
      const y = r.y + (1 - Math.pow(R(), lowBias)) * r.h;
      const len = rnd(6, 40), ang = R() < 0.25 ? rnd(1.2, 1.9) : rnd(-0.4, 0.4);
      const bare = y > r.y + paintedLimit * r.h;
      line(x, y, x + Math.cos(ang) * len, y + Math.sin(ang) * len, rnd(0.8, 1.4),
        bare ? [10, 7, 5] : [165, 160, 148], bare ? rnd(0.35, 0.6) : rnd(0.18, 0.4));
    }
  }
  function steelBase(r, o) {
    begin(r); wrap = !!o.wrap;
    g.fillStyle = o.base; g.fillRect(r.x, r.y, r.w, r.h);
    for (let i = 0; i < o.blots; i++) {
      const x = r.x + R() * r.w, y = r.y + R() * r.h, rr = rnd(25, 95) * (o.bs || 1);
      blot(x, y, rr, R() < 0.5 ? o.lite : o.dark, rnd(0.06, 0.2));
    }
    const gt = g.createLinearGradient(0, r.y, 0, r.y + r.h * 0.6);
    gt.addColorStop(0, rgba(o.lite, o.sun)); gt.addColorStop(1, rgba(o.lite, 0));
    g.fillStyle = gt; g.fillRect(r.x, r.y, r.w, r.h);
    const gb = g.createLinearGradient(0, r.y + r.h * 0.5, 0, r.y + r.h);
    gb.addColorStop(0, rgba(o.dirt, 0)); gb.addColorStop(1, rgba(o.dirt, o.grime));
    g.fillStyle = gb; g.fillRect(r.x, r.y, r.w, r.h);
    for (let i = 0; i < o.speck; i++) {
      const x = r.x + R() * r.w, y = r.y + R() * r.h;
      const s = R() < 0.65 ? 1 : R() < 0.7 ? 2 : 3;
      g.fillStyle = R() < 0.5 ? rgba(o.lite, rnd(0.08, 0.3)) : rgba([0, 0, 0], rnd(0.15, 0.4));
      g.fillRect(x, y, s, s);
    }
    end();
  }
  function speckle(r, n, a) {
    begin(r);
    for (let i = 0; i < n; i++) {
      const x = r.x + R() * r.w, y = r.y + R() * r.h, s = R() < 0.7 ? 1 : 2;
      g.fillStyle = R() < 0.5 ? rgba([140, 134, 120], rnd(0.05, a)) : rgba([0, 0, 0], rnd(0.1, a * 1.4));
      g.fillRect(x, y, s, s);
    }
    end();
  }

  // ---- A: drum strip -------------------------------------------------------------------
  steelBase(A, { wrap: true, base: "#262727", lite: [98, 96, 88], dark: [0, 0, 0], dirt: [44, 30, 18], sun: 0.3, grime: 0.55, blots: 100, speck: 16000 });
  begin(A); wrap = true;
  // grime under the top rim, over the foot, and in the weld seam
  for (let x = 0; x < W; x += rnd(6, 20)) run(x, 30, rnd(10, 40), rnd(2, 6), [18, 12, 8]);
  line(256, 34, 256, 340, 2.2, [8, 6, 5], 0.45); line(258, 34, 258, 340, 1.2, BARE, 0.18);
  for (let i = 0; i < 9; i++) { rustPatch(257, rnd(40, 330), rnd(5, 9), rnd(10, 26), 80); }
  // old graffiti tag, faded
  g.lineJoin = "round";
  for (let k = 0; k < 3; k++) {
    g.strokeStyle = rgba([118, 160, 126], 0.2 + k * 0.05); g.lineWidth = 7 - k * 2; g.lineCap = "round";
    g.beginPath(); g.moveTo(330, 150 + k * 3);
    g.bezierCurveTo(350, 90, 380, 220, 400, 150); g.bezierCurveTo(420, 100, 440, 200, 450, 140); g.stroke();
  }
  blot(390, 160, 50, [118, 160, 126], 0.07);
  // stencilled slogan on the solid band
  g.font = "bold 27px Arial, Helvetica, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = rgba([196, 190, 166], 0.5); g.fillText("KEEP IT TIDY", 512, 199);
  for (let i = 0; i < 380; i++) {
    const x = 512 + rnd(-95, 95), y = 199 + rnd(-14, 14);
    disc(x, y, rnd(1, 3.2), [32, 32, 31], 0.85);
    if (R() < 0.12) disc(x, y, rnd(1, 2), BROWN, 0.5);
  }
  blot(512, 199, 90, [30, 24, 18], 0.25);
  // hole rims: the bare edges where the paint is gone
  for (let r = 0; r < HOLE_ROWS.length; r++) {
    const py = HOLE_ROWS[r], low = py / A.h;
    for (let c = 0; c < HOLE_COLS; c++) {
      const cx = (c + 0.5 + (r % 2) * 0.5) * (W / HOLE_COLS);
      if (R() < 0.35 + 0.55 * low) {
        g.lineWidth = rnd(2, 4.5);
        g.strokeStyle = rgba(R() < 0.5 ? BROWN : UMBER, rnd(0.3, 0.75));
        for (const o of [-W, 0, W]) { g.beginPath(); g.arc(cx + o, py, 14.5, 0, 6.2832); g.stroke(); }
        if (R() < 0.5) { g.lineWidth = 1.5; g.strokeStyle = rgba(BARE, 0.35); g.beginPath(); g.arc(cx, py, 14, 0.5, 2.4); g.stroke(); }
      }
      if (R() < 0.18 + 0.45 * low) { run(cx + rnd(-4, 4), py + 14, rnd(8, 46), rnd(2, 4), R() < 0.6 ? BROWN : [18, 12, 8]); }
    }
  }
  // top rim: mostly rust; foot: mostly rust
  for (let x = 0; x < W; x += rnd(22, 55)) rustPatch(x, rnd(2, 22), rnd(18, 40), rnd(9, 16), 190);
  for (let x = 0; x < W; x += rnd(18, 45)) rustPatch(x, rnd(352, 384), rnd(20, 44), rnd(14, 26), 260);
  for (let x = 0; x < W; x += rnd(40, 90)) rustPatch(x, rnd(332, 346), rnd(14, 30), rnd(6, 12), 120);
  // chips on the body, growing from the low parts
  for (let i = 0; i < 26; i++) {
    const y = 40 + (1 - Math.pow(R(), 1.7)) * 290, x = R() * W;
    rustPatch(x, y, rnd(7, 30), rnd(6, 22), 70 + (y / 4) | 0);
    if (R() < 0.7) run(x, y + 8, rnd(20, 120), rnd(2, 4));
  }
  // runs from the rims
  for (let i = 0; i < 70; i++) run(R() * W, rnd(14, 34), rnd(30, 240), rnd(1.2, 3.2), R() < 0.7 ? BROWN : UMBER);
  for (let i = 0; i < 40; i++) run(R() * W, rnd(336, 352), rnd(10, 40), rnd(1.5, 3));
  // dent area scuffed bare
  for (let i = 0; i < 22; i++) { const x = (0.5 + 0.95 / 6.2832) * W + rnd(-70, 70), y = rnd(190, 270); line(x, y, x + rnd(-24, 24), y + rnd(-10, 10), 1.3, BARE, 0.3); }
  scratches(A, 170, 0.05, 0.75, 1.6, 0.8);
  end();
  speckle(A, 5000, 0.2);
  // the perforations
  g.save(); g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000";
  for (let r = 0; r < HOLE_ROWS.length; r++) {
    for (let c = 0; c < HOLE_COLS; c++) {
      const cx = (c + 0.5 + (r % 2) * 0.5) * (W / HOLE_COLS);
      for (const o of [-W, 0, W]) { g.beginPath(); g.ellipse(cx + o, HOLE_ROWS[r], 13, 13.5, 0, 0, 6.2832); g.fill(); }
    }
  }
  g.restore();

  // ---- B: hood -------------------------------------------------------------------------
  steelBase(B, { wrap: true, base: "#252626", lite: [124, 122, 112], dark: [0, 0, 0], dirt: [46, 32, 20], sun: 0.4, grime: 0.5, blots: 70, speck: 7500 });
  begin(B); wrap = true;
  // gull splats near the crown
  for (let i = 0; i < 9; i++) {
    const x = R() * W, y = rnd(402, 470);
    blot(x, y, rnd(8, 18), [200, 196, 180], 0.28);
    for (let k = 0; k < 8; k++) disc(x + rnd(-14, 14), y + rnd(-10, 10), rnd(0.8, 2.2), [205, 200, 186], 0.4);
    run(x, y, rnd(14, 50), rnd(2, 4), [196, 192, 176]);
  }
  // lip and shoulder: rust
  for (let x = 0; x < W; x += rnd(18, 42)) rustPatch(x, rnd(574, 594), rnd(18, 40), rnd(8, 15), 190);
  for (let x = 0; x < W; x += rnd(40, 90)) rustPatch(x, rnd(552, 568), rnd(10, 26), rnd(5, 10), 90);
  // runs down from the crown and from the dent
  for (let i = 0; i < 55; i++) run(R() * W, rnd(410, 540), rnd(20, 70), rnd(1.2, 3), R() < 0.55 ? [14, 10, 8] : BROWN);
  // the dent, paint cracked
  const dentPx = (0.5 + 0.6 / 6.2832) * W;
  rustPatch(dentPx, 515, 36, 22, 330);
  rustPatch(300, 420, 60, 18, 200); rustPatch(700, 410, 40, 12, 120);
  rustPatch(dentPx + 40, 530, 16, 10, 120);
  for (let i = 0; i < 16; i++) line(dentPx + rnd(-50, 50), rnd(498, 540), dentPx + rnd(-50, 50), rnd(498, 540), 1.2, BARE, 0.3);
  for (let i = 0; i < 6; i++) run(dentPx + rnd(-30, 30), 525, rnd(20, 60), rnd(2, 4));
  // slogan around the shoulder
  g.font = "bold 25px Arial, Helvetica, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = rgba([200, 196, 172], 0.55); g.fillText("LITTER", 512, 542);
  for (let i = 0; i < 260; i++) {
    const x = 512 + rnd(-62, 62), y = 542 + rnd(-13, 13);
    disc(x, y, rnd(1, 3), [34, 34, 33], 0.85);
    if (R() < 0.1) disc(x, y, rnd(1, 2), BROWN, 0.5);
  }
  scratches({ x: 0, y: 470, w: 1024, h: 126 }, 60, 0, 1, 1.0, 0.85);
  end();
  speckle(B, 2500, 0.2);

  // ---- P: plate top --------------------------------------------------------------------
  steelBase(P, { base: "#2d2119", lite: [110, 96, 80], dark: [0, 0, 0], dirt: [40, 28, 18], sun: 0.1, grime: 0.4, blots: 50, bs: 0.7, speck: 8000 });
  begin(P);
  for (let i = 0; i < 70; i++) rustPatch(rnd(0, 360), rnd(604, 964), rnd(22, 60), rnd(18, 46), 280);
  for (let i = 0; i < 160; i++) disc(rnd(0, 360), rnd(604, 964), rnd(2, 8), [16, 15, 14], rnd(0.3, 0.6));
  for (let k = 0; k < EARS.length; k++) {
    const a = (EARS[k] * Math.PI) / 180;
    const [ex, ey] = planarP(0.3 * Math.sin(a), 0.3 * Math.cos(a));
    for (let i = 0; i < 120; i++) disc(ex + rnd(-26, 26), ey + rnd(-26, 26), rnd(2, 7), [138, 134, 124], rnd(0.3, 0.6));
    blot(ex, ey, 24, UMBER, 0.6);
    disc(ex + (R() - 0.5) * 1.5, ey, 6.5, [6, 5, 4], 0.95);
    g.strokeStyle = rgba(ORANGE, 0.6); g.lineWidth = 2; g.beginPath(); g.arc(ex, ey, 8, 0, 6.2832); g.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const a = rnd(0.5, 2.1), [cx0, cy0] = planarP(0.3 * Math.sin(a), 0.3 * Math.cos(a));
    for (let k = 0; k < 140; k++) disc(cx0 + rnd(-30, 30), cy0 + rnd(-30, 30), rnd(1.5, 5), [150, 146, 136], rnd(0.25, 0.55));
  }
  scratches(P, 70, 0, 1, 1, 0.0);
  end();
  speckle(P, 4000, 0.2);

  // ---- D: dark rusty steel (posts, edges, floor) ---------------------------------------
  steelBase(D, { base: "#2a1e16", lite: [100, 88, 72], dark: [0, 0, 0], dirt: [36, 24, 14], sun: 0.1, grime: 0.4, blots: 14, bs: 0.4, speck: 2500 });
  begin(D);
  for (let i = 0; i < 24; i++) rustPatch(rnd(650, 760), rnd(604, 824), rnd(10, 26), rnd(10, 26), 110);
  for (let i = 0; i < 40; i++) disc(rnd(650, 760), rnd(604, 824), rnd(1.5, 5), [12, 11, 10], 0.4);
  end();

  // ---- U: hood underside ---------------------------------------------------------------
  steelBase(U, { base: "#1b1613", lite: [90, 80, 66], dark: [0, 0, 0], dirt: [40, 26, 14], sun: 0.1, grime: 0.3, blots: 30, bs: 0.8, speck: 5000 });
  begin(U);
  for (let i = 0; i < 40; i++) rustPatch(rnd(770, 1020), rnd(604, 854), rnd(14, 40), rnd(10, 30), 150);
  for (let i = 0; i < 30; i++) run(rnd(770, 1020), rnd(604, 800), rnd(20, 60), rnd(2, 5), [10, 8, 6]);
  end();

  // ---- L: liner film -------------------------------------------------------------------
  begin(L);
  g.fillStyle = "rgb(138,138,128)"; g.fillRect(L.x, L.y, L.w, L.h);
  for (let i = 0; i < 40; i++) blot(rnd(L.x, L.x + L.w), rnd(L.y, L.y + L.h), rnd(20, 60), R() < 0.5 ? [86, 84, 74] : [214, 214, 204], rnd(0.12, 0.3));
  for (let i = 0; i < 70; i++) {
    const x = rnd(L.x, L.x + L.w);
    const x2 = x + rnd(-20, 20);
    line(x, rnd(L.y, L.y + 60), x2, rnd(L.y + 120, L.y + L.h), rnd(0.8, 2), R() < 0.5 ? [255, 255, 250] : [96, 100, 96], rnd(0.1, 0.25));
  }
  // where the liner crossed the rusty rim, and grime lower down
  const ry = L.y + L.h * 0.25;
  for (let x = L.x; x < L.x + L.w; x += rnd(10, 22)) rustPatch(x, ry + rnd(-6, 6), rnd(10, 22), rnd(6, 12), 90);
  for (let i = 0; i < 12; i++) run(rnd(L.x, L.x + L.w), ry, rnd(30, 150), rnd(2, 5), BROWN);
  for (let i = 0; i < 46; i++) blot(rnd(L.x, L.x + L.w), rnd(L.y + 40, L.y + L.h), rnd(8, 34), [64, 50, 34], rnd(0.12, 0.34));
  for (let i = 0; i < 6; i++) blot(rnd(L.x, L.x + L.w), rnd(L.y + 60, L.y + L.h - 40), rnd(14, 30), [70, 90, 56], 0.18);
  for (let i = 0; i < 3500; i++) { g.fillStyle = R() < 0.5 ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.18)"; g.fillRect(rnd(L.x, L.x + L.w), rnd(L.y, L.y + L.h), 1 + (R() < 0.3 ? 1 : 0), 1); }
  end();
  // tears
  g.save(); g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000";
  const by = L.y + L.h;
  g.beginPath(); g.moveTo(L.x - 4, by + 4);
  let tx = L.x - 4, ty = by - 30;
  g.lineTo(tx, ty);
  while (tx < L.x + L.w + 4) { tx += rnd(12, 38); ty = Math.min(by - 3, Math.max(by - 120, ty + rnd(-45, 45))); g.lineTo(tx, ty); }
  g.lineTo(L.x + L.w + 4, by + 4); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(L.x - 4, L.y + 150); g.lineTo(L.x + 46, by - 60); g.lineTo(L.x - 4, by - 30); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(L.x + 205, by - 20); g.lineTo(L.x + 214, by - 105); g.lineTo(L.x + 226, by - 30); g.closePath(); g.fill();
  g.beginPath(); g.ellipse(L.x + 150, L.y + 190, 14, 9, 0.4, 0, 6.2832); g.fill();
  g.restore();

  return cv;
}

// ---- the baseline's shape ------------------------------------------------------------------
const TAU = Math.PI * 2, rad = (d) => (d * Math.PI) / 180;
const wrapTo = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function dentRadial(p, th0, y0, sa, sy, depth) {
  const r = Math.hypot(p.x, p.z);
  if (r < 1e-6) return p;
  const arc = wrapTo(Math.atan2(p.x, p.z) - th0) * r;
  const nr = r - depth * Math.exp(-(arc * arc) / (sa * sa) - ((p.y - y0) * (p.y - y0)) / (sy * sy));
  p.x *= nr / r; p.z *= nr / r;
  return p;
}
const DENT = { a: 0.95, y: 0.27 }, RIM_DENT = { a: -1.25, y: 0.62 };
const drumDeform = (p) => dentRadial(dentRadial(p, DENT.a, DENT.y, 0.085, 0.09, 0.03), RIM_DENT.a, RIM_DENT.y, 0.07, 0.05, 0.022);

const hoodM = new THREE.Matrix4().makeTranslation(0, 0.728, 0)
  .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.02, 0, -0.065)))
  .multiply(new THREE.Matrix4().makeTranslation(0, -0.74, 0));
const HOOD_DENT = 0.6, dentC = V(0.26 * Math.sin(HOOD_DENT), 0.795, 0.26 * Math.cos(HOOD_DENT));
const hoodDeform = (p) => {
  const d = p.distanceTo(dentC), f = 0.05 * Math.exp(-(d * d) / 0.01), rr = Math.hypot(p.x, p.z) || 1;
  p.x -= (p.x / rr) * 0.6 * f; p.z -= (p.z / rr) * 0.6 * f; p.y -= 0.8 * f;
  return p.applyMatrix4(hoodM);
};
// the detailed hood's line from crown to lip, for the shading and for the place in the picture
const HOOD = [[0, 0.895], [0.075, 0.888], [0.16, 0.866], [0.235, 0.828], [0.282, 0.782], [0.3, 0.745], [0.298, 0.712]];
const HOOD_S = HOOD.reduce((s, q, i) => [...s, i ? s[i - 1] + Math.hypot(q[0] - HOOD[i - 1][0], q[1] - HOOD[i - 1][1]) : 0], []);
const HOOD_L = HOOD_S[HOOD_S.length - 1];
const hoodAt = (s) => { let i = 1; while (i < HOOD.length - 1 && s > HOOD_S[i]) i++; const t = (s - HOOD_S[i - 1]) / (HOOD_S[i] - HOOD_S[i - 1]); return [0, 1].map((k) => HOOD[i - 1][k] + (HOOD[i][k] - HOOD[i - 1][k]) * t); };
const nearestS = (r, y) => { let best = 0, d = 9; for (let i = 0; i <= 300; i++) { const s = (HOOD_L * i) / 300, q = hoodAt(s), e = Math.hypot(q[0] - r, q[1] - y); if (e < d) { d = e; best = s; } } return best; };

// The hood's strip of paint runs together at the crown, which only works on a fan of thin triangles. So the crown gets its
// own round picture, seen from above: the strip, wrapped into a disc.
const CROWN = { x: 890, y: 940, half: 82, r: 0.175 };
const crownUv = (x, z) => [CROWN.x + (x / CROWN.r) * 80, CROWN.y + (z / CROWN.r) * 80];
function paintCrown(cv) {
  const g = cv.getContext("2d"), n = CROWN.half * 2, strip = g.getImageData(B.x, B.y, B.w, B.h).data, im = g.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = ((i + 0.5 - CROWN.half) / 80) * CROWN.r, z = ((j + 0.5 - CROWN.half) / 80) * CROWN.r, r = Math.hypot(x, z);
    let k = 1; while (k < HOOD.length - 1 && r > HOOD[k][0]) k++;
    const s = HOOD_S[k - 1] + ((r - HOOD[k - 1][0]) / (HOOD[k][0] - HOOD[k - 1][0])) * (HOOD_S[k] - HOOD_S[k - 1]);
    const fx = ((Math.atan2(x, z) + Math.PI) / TAU) * W, fy = 2 + (s / HOOD_L) * 196, x0 = Math.floor(fx), y0 = Math.min(B.h - 2, Math.floor(fy));
    for (let c = 0; c < 4; c++) {
      const at = (a, b) => strip[(b * W + (a % W)) * 4 + c], u = fx - x0, v = fy - y0;
      im.data[(j * n + i) * 4 + c] = (at(x0, y0) * (1 - u) + at(x0 + 1, y0) * u) * (1 - v) + (at(x0, y0 + 1) * (1 - u) + at(x0 + 1, y0 + 1) * u) * v;
    }
  }
  g.putImageData(im, CROWN.x - CROWN.half, CROWN.y - CROWN.half);
  return cv;
}

// the smooth shading of a turned, dented surface: measured across a hand's width, as the detailed mesh does
function turnedNormal(line, deform, s, a, es, ea) {
  const at = (q, b) => { const [r, y] = line(q); return deform(V(r * Math.sin(b), y, r * Math.cos(b))); };
  const n = at(s, a + ea).sub(at(s, a - ea)).cross(at(s + es, a).sub(at(s - es, a))).normalize();
  const [r] = line(s), out = V(Math.sin(a), 0, Math.cos(a));
  if (r > 0.02 && n.dot(V(0, 0.8, 0).add(out)) < 0) n.negate();
  return n;
}

class Mesher {
  constructor() { this.p = []; this.n = []; this.uv = []; this.i = []; this.seen = new Map(); }
  v(q) { // {p, n, t}: place, shading, place in the picture in pixels
    const k = [...q.p.toArray(), ...q.n.toArray(), ...q.t].map((x) => x.toFixed(5)).join();
    if (!this.seen.has(k)) { this.seen.set(k, this.p.length / 3); this.p.push(...q.p.toArray()); this.n.push(...q.n.toArray()); this.uv.push(q.t[0] / W, 1 - q.t[1] / W); }
    return this.seen.get(k);
  }
  tri(a, b, c, flip) { this.i.push(this.v(a), this.v(flip ? c : b), this.v(flip ? b : c)); }
  // a flat piece with one shading all over; corners go round it
  face(pts, uvs, n) {
    n ||= pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
    const q = pts.map((p, i) => ({ p, n, t: uvs[i] }));
    for (let i = 1; i < q.length - 1; i++) this.tri(q[0], q[i], q[i + 1]);
  }
  mesh(name, mat, m) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i); g.applyMatrix4(m);
    const o = new THREE.Mesh(g, mat); o.name = name; return o;
  }
}
// rings are lists of corners {a, p, n, t}, going round by angle a; past the end they carry on into the next turn
const get = (ring, k) => { const n = ring.length, t = Math.floor(k / n), q = ring[k - t * n]; return { ...q, a: q.a + t * TAU, t: q.wrap ? [q.t[0] + t * W, q.t[1]] : q.t }; };
// joins an upper ring to a lower one of any count; faces outward unless turned round
function band(m, hi, lo, inward) {
  let s = 0;
  for (let k = -lo.length; k < lo.length; k++) if (Math.abs(get(lo, k).a - hi[0].a) < Math.abs(get(lo, s).a - hi[0].a)) s = k;
  for (let i = 0, j = 0; i < hi.length || j < lo.length;) {
    if (j >= lo.length || (i < hi.length && get(hi, i + 1).a - get(lo, s + j).a <= get(lo, s + j + 1).a - get(hi, i).a)) { m.tri(get(hi, i), get(lo, s + j), get(hi, i + 1), inward); i++; }
    else { m.tri(get(hi, i), get(lo, s + j), get(lo, s + j + 1), inward); j++; }
  }
}
// n columns round, spaced as evenly as they can be with one on each of the given angles
function columns(n, on) {
  const pins = on.map((a) => ((a % TAU) + TAU) % TAU).sort((a, b) => a - b), gaps = pins.map((a, i) => (i + 1 < pins.length ? pins[i + 1] : pins[0] + TAU) - a);
  const parts = gaps.map(() => 1);
  for (let k = pins.length; k < n; k++) { let w = 0; gaps.forEach((g, i) => { if (g / parts[i] > gaps[w] / parts[w]) w = i; }); parts[w]++; }
  return pins.flatMap((a, i) => Array.from({ length: parts[i] }, (_, k) => a + (gaps[i] * k) / parts[i])).map((a) => a % TAU).sort((a, b) => a - b);
}
const widen = (n) => (16 * Math.sin(Math.PI / 16)) / (n * Math.sin(Math.PI / n)); // fewer corners stand out a little further

export default function make(step) {
  const under = step === "under";
  const tex = new THREE.CanvasTexture(paintCrown(paintAtlas()));
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.wrapS = THREE.RepeatWrapping;
  const steel = { map: tex, roughness: 0.78, metalness: 0.12, side: THREE.DoubleSide };
  const mSolid = new THREE.MeshStandardMaterial(steel), mDrum = new THREE.MeshStandardMaterial({ ...steel, alphaTest: 0.5 });
  const mInner = new THREE.MeshStandardMaterial({ ...steel, color: 0x6a5c52, roughness: 0.9, metalness: 0.05, alphaTest: 0.5 });
  const mLiner = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide });
  // the whole bin leans
  const lean = new THREE.Matrix4().makeTranslation(0.035772, 0.023173, -0.02039).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.015, 0, 0.08)));
  const out = new THREE.Group(); out.name = "street litter bin";

  // ---- drum: outside, and a darker wall just inside it that gives the holes their depth. The rim and the foot make the
  // outline and have more columns than the wall between them. The
  // wall's columns stand closer together beside the dent: wide faces there make it look too big
  const pins = [DENT.a, RIM_DENT.a], drum = new Mesher(), rimA = columns(under ? 9 : 12, pins), dA = columns(under ? 8 : 10, under ? pins : [DENT.a - 0.54, DENT.a, DENT.a + 0.54]), ND = dA.length;
  const uOf = (a) => ((a + Math.PI) / TAU) * W;
  const drumRing = (at, r, y, tilt, face = 1) => at.map((a) => {
    const k = r * widen(at.length), p = drumDeform(V(k * Math.sin(a), y, k * Math.cos(a)));
    const n = turnedNormal((s) => [r, s], drumDeform, y, a, 0.05, 0.3);
    return { a, p, n: tilt ? n.multiplyScalar(0.77).add(V(0, tilt * 0.63, 0)).normalize() : n.multiplyScalar(face), t: [uOf(a), drumPy(y)], wrap: true };
  });
  band(drum, drumRing(rimA, 0.268, 0.62), drumRing(rimA, 0.268, 0.585));
  band(drum, drumRing(rimA, 0.268, 0.585, -1), drumRing(dA, 0.256, 0.57, -1));
  const wall = (m, r, face) => {
    // one corner sits in the bottom of the dent
    const hi = drumRing(dA, r, 0.57, 0, face), lo = drumRing(dA, r, 0.09, 0, face), mid = drumRing(dA, r, DENT.y, 0, face), d = dA.findIndex((a) => Math.abs(wrapTo(a - DENT.a)) < 1e-4);
    const tri = (a, b, c) => m.tri(a, b, c, face < 0);
    for (let k = 0; k < ND; k++) {
      const [h0, h1, l0, l1] = [get(hi, k), get(hi, k + 1), get(lo, k), get(lo, k + 1)];
      if (k === d) { tri(h0, mid[d], h1); tri(mid[d], l1, h1); tri(mid[d], l0, l1); }
      else if ((k + 1) % ND === d) { const q = get(mid, k + 1); tri(h0, q, h1); tri(h0, l0, q); tri(q, l0, l1); }
      else { tri(h0, l0, h1); tri(h1, l0, l1); }
    }
  };
  wall(drum, 0.256, 1);
  band(drum, drumRing(dA, 0.256, 0.09, 1), drumRing(rimA, 0.268, 0.075, 1));
  band(drum, drumRing(rimA, 0.268, 0.075), drumRing(rimA, 0.268, 0.012));
  out.add(drum.mesh("drum", mDrum, lean));

  const inside = new Mesher();
  wall(inside, 0.249, -1);
  out.add(inside.mesh("drum-inner", mInner, lean));

  const floor = new Mesher(), ring = dA.map((a) => V(0.257 * Math.sin(a), 0.092, 0.257 * Math.cos(a)));
  floor.face(ring, ring.map((p) => [D.x + (p.x / 0.53 + 0.5) * D.w, D.y + (p.z / 0.53 + 0.5) * D.w]), V(0, 1, 0));
  out.add(floor.mesh("floor", mSolid, lean));

  // ---- base plate, bent up on one side, with its bolt ears
  const NP = 14, plate = new Mesher(), sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const lift = (x, z) => 0.03 * sm(0.24, 0.29, Math.hypot(x, z)) * sm(-0.1, 0.25, x);
  const rim = Array.from({ length: NP }, (_, i) => (i / NP) * TAU);
  const edge = (y, n, uv) => rim.map((a) => { const p = V(0.29 * Math.sin(a), y, 0.29 * Math.cos(a)); p.y += lift(p.x, p.z); return { a, p, n: n || V(Math.sin(a), 0, Math.cos(a)), t: uv(p, a), wrap: false }; });
  const upN = V(0, 1, 0), onP = (p) => planarP(p.x, p.z);
  // the plate's top runs just under the drum's foot
  const inner = rimA.map((a) => { const p = V(0.25 * Math.sin(a), 0.014, 0.25 * Math.cos(a)); p.y += lift(p.x, p.z); return { a, p, n: upN, t: onP(p) }; });
  band(plate, inner, edge(0.014, upN, onP));
  const eUv = (y) => (p, a) => [D.x + 55 + (Math.abs(wrapTo(a)) / Math.PI) * 45, D.y + 20 + y * 3000];
  band(plate, edge(0.014, null, eUv(0.014)), edge(0, null, eUv(0)));
  const bot = edge(0, V(0, -1, 0), (p) => [D.x + (p.x / 0.6 + 0.5) * D.w, D.y + 100 + (p.z / 0.6 + 0.5) * 100]);
  const lowSide = Math.round(NP * 0.75); // the fan starts opposite the bent side
  for (let i = 1; i < NP - 1; i++) plate.tri(get(bot, lowSide), get(bot, lowSide + i + 1), get(bot, lowSide + i));
  EARS.forEach((deg, k) => {
    const a = rad(deg), R = V(Math.sin(a), 0, Math.cos(a)), T = V(Math.cos(a), 0, -Math.sin(a));
    const outer = k === 1 ? [0.29, 0.32] : [0.315, 0.315], half = [0.036, 0.032, 0.032];
    const corners = [[0.262, -half[0]], [0.262, half[0]], [outer[1], half[1] * 0.8], [outer[0], -half[1] * 0.8]];
    const [top, low] = [0, 1].map((layer) => corners.map(([rr, tt]) => {
      const p = R.clone().multiplyScalar(rr).addScaledVector(T, tt); p.y = 0.014 - layer * 0.008 + lift(p.x, p.z);
      if (k === 0 && rr > 0.28) { // torn up
        const ext = rr - 0.28, y = p.y + ext * Math.sin(0.95) + tt * ext * 1.25;
        p.copy(R).multiplyScalar(0.28 + ext * Math.cos(0.95)).addScaledVector(T, tt); p.y = y;
      }
      return p;
    }));
    const uv = corners.map(([rr, tt]) => { const q = R.clone().multiplyScalar(rr).addScaledVector(T, tt); return onP(q); });
    plate.face(top, uv);
    // the outer edge, worn bare; only the torn ear shows its underside
    const lit = top[1].clone().sub(top[0]).cross(top[2].clone().sub(top[0])).normalize().add(R).normalize();
    plate.face([top[3], top[2], low[2], low[3]], [uv[3], uv[2], uv[2], uv[3]], lit);
    if (k === 0) plate.face([low[0], low[3], low[2], low[1]], corners.map((_, i) => [D.x + [46, 51, 52, 46][i], D.y + [136, 137, 163, 164][i]]));
  });
  out.add(plate.mesh("plate", mSolid, lean));

  // ---- hood
  const hood = new Mesher();
  const hoodRing = (n, r, y, on = [HOOD_DENT]) => { const s = nearestS(r, y); return columns(n, on).map((a) => {
    const k = r * widen(n);
    return { a, p: hoodDeform(V(k * Math.sin(a), y, k * Math.cos(a))), n: turnedNormal(hoodAt, hoodDeform, Math.min(s, HOOD_L - 0.02), a, 0.02, 0.2), t: [uOf(a), B.y + 2 + (s / HOOD_L) * 196], wrap: true, top: crownUv(k * Math.sin(a), k * Math.cos(a)) };
  }); };
  const NH = 14, lip = hoodRing(NH, 0.298, 0.712), shoulder = hoodRing(NH, 0.301, 0.747);
  const bulge = hoodRing(12, 0.284, 0.781), upper = hoodRing(10, 0.225, 0.836), high = hoodRing(7, 0.147, 0.873), crown = hoodRing(5, 0.06, 0.8935);
  band(hood, shoulder, lip); band(hood, bulge, shoulder); band(hood, upper, bulge); band(hood, high, upper);
  const fromAbove = (ring) => ring.map((q) => ({ ...q, t: q.top, wrap: false }));
  const flat = fromAbove(crown);
  band(hood, flat, fromAbove(high));
  for (let i = 1; i < flat.length - 1; i++) hood.tri(flat[0], flat[i], flat[i + 1]);
  const down = V(0, -1, 0).transformDirection(hoodM);
  const under0 = lip.map((q) => ({ p: q.p, n: down, t: planarU(0.298 * Math.sin(q.a), 0.298 * Math.cos(q.a)) }));
  for (let i = 1; i < under0.length - 1; i++) hood.tri(under0[0], under0[i + 1], under0[i]);
  out.add(hood.mesh("hood", mSolid, lean));

  // ---- posts
  const posts = new Mesher();
  [45, 135, 225, 315].forEach((deg, k) => {
    const a = rad(deg), R = V(Math.sin(a), 0, Math.cos(a)), T = V(Math.cos(a), 0, -Math.sin(a)), hw = 0.014;
    const bottom = R.clone().multiplyScalar(0.262).setY(0.612), top = R.clone().multiplyScalar(0.262).setY(0.735).applyMatrix4(hoodM);
    const rows = (k === 1 ? [0, 0.5, 1] : [0, 1]).map((t) => {
      const c = bottom.clone().lerp(top, t);
      if (t === 0.5) c.addScaledVector(R, 0.02).addScaledVector(T, 0.012);
      return [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]].map(([u, v]) => c.clone().addScaledVector(T, u).addScaledVector(R, v));
    });
    for (let s = 0; s < rows.length - 1; s++) for (let f = 0; f < 4; f++) {
      const g = (f + 1) % 4, x = D.x + 10 + f * 22, y = D.y + 20 + s * 50;
      posts.face([rows[s][f], rows[s][g], rows[s + 1][g], rows[s + 1][f]], [[x, y], [x + 20, y], [x + 20, y + 50], [x, y + 50]]);
    }
  });
  out.add(posts.mesh("posts", mSolid, lean));

  // ---- liner: over the rim and down the front
  const liner = new Mesher(), line = [[0.215, 0.6], [0.268, 0.642], [0.292, 0.585], [0.299, 0.47], [0.297, 0.37]];
  const r2 = rng(7), wob = Array.from({ length: 7 }, () => [r2() * 0.02 - 0.004, r2() * 0.05]);
  const film = (j, i) => {
    const th = 0.12 + (i / 6 - 0.5) * 0.85; let [r, y] = line[j];
    if (j >= 2) { r += wob[i][0] * (j - 1) * 0.6; y -= j === 4 ? wob[i][1] : 0; if (i === 3 || i === 4) r += 0.014 * (j - 1); }
    return V(r * Math.sin(th), y, r * Math.cos(th));
  };
  // few corners where it is taut over the rim, all seven where it hangs in folds; the shading is the detailed film's
  const cloth = [[0, [0, 3, 6]], [1, [0, 3, 6]], [2, [0, 1, 4, 6]], [4, [0, 1, 2, 3, 4, 5, 6]]].map(([j, cols]) => cols.map((i) => {
    const e = film(j, Math.min(6, i + 1)).sub(film(j, Math.max(0, i - 1))), f = film(Math.max(0, j - 1), i).sub(film(Math.min(4, j + 1), i));
    return { i, p: film(j, i), n: e.cross(f).normalize(), t: [L.x + 4 + (i / 6) * (L.w - 8), L.y + 4 + (j / 4) * (L.h - 8)] };
  }));
  for (let j = 0; j < cloth.length - 1; j++) for (let a = cloth[j], b = cloth[j + 1], i = 0, k = 0; i < a.length - 1 || k < b.length - 1;) {
    if (k === b.length - 1 || (i < a.length - 1 && a[i + 1].i - b[k].i < b[k + 1].i - a[i].i)) liner.tri(a[i], b[k], a[++i]);
    else liner.tri(a[i], b[k], b[++k]);
  }
  out.add(liner.mesh("liner", mLiner, lean));
  return out;
}
