import * as THREE from "three";

// Street litter bin: a perforated steel drum on a base plate, under a domed rain hood on posts.
// As found: black paint chipped to rust, base torn from the pavement so it leans, hood dented,
// a liner hanging out of the slot.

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

// ---- geometry helpers ----------------------------------------------------------------------
function fixWinding(pos, idx, want) {
  const v = (i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  for (let t = 0; t < idx.length; t += 3) {
    const a = v(idx[t]), b = v(idx[t + 1]), c = v(idx[t + 2]);
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (n.lengthSq() < 1e-12) continue;
    const cen = new THREE.Vector3().add(a).add(b).add(c).multiplyScalar(1 / 3);
    if (n.dot(want(cen)) < 0) for (let k = 0; k < idx.length; k += 3) { const tmp = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = tmp; }
    return;
  }
}
function toGeo(pos, uvpx, idx) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const uv = [];
  for (let i = 0; i < uvpx.length; i += 2) uv.push(uvpx[i] / W, 1 - uvpx[i + 1] / W);
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
const radialOut = (c) => new THREE.Vector3(c.x, 0, c.z);
const radialIn = (c) => new THREE.Vector3(-c.x, 0, -c.z);

// Lathe with hard edges where a row says brk. Rows: {r, y, brk}.
function lathe({ rows, sides, uv, want = radialOut, deform }) {
  const pos = [], uvpx = [], idx = [], strips = [];
  const groups = [];
  let cur = [rows[0]];
  for (let j = 1; j < rows.length; j++) {
    cur.push(rows[j]);
    if (rows[j].brk && j < rows.length - 1) { groups.push(cur); cur = [rows[j]]; }
  }
  groups.push(cur);
  for (const grp of groups) {
    const base = pos.length / 3;
    strips.push({ base, grp });
    for (let j = 0; j < grp.length; j++) {
      for (let i = 0; i <= sides; i++) {
        const th = -Math.PI + (2 * Math.PI * i) / sides;
        const p = new THREE.Vector3(grp[j].r * Math.sin(th), grp[j].y, grp[j].r * Math.cos(th));
        const [px, py] = uv(grp[j], i, p);
        const q = deform ? deform(p.clone()) : p;
        pos.push(q.x, q.y, q.z); uvpx.push(px, py);
      }
    }
    for (let j = 0; j < grp.length - 1; j++) {
      for (let i = 0; i < sides; i++) {
        const a = base + j * (sides + 1) + i, b = a + 1, c = a + sides + 1, d = c + 1;
        if (grp[j].r > 0) idx.push(a, c, b);
        if (grp[j + 1].r > 0) idx.push(b, c, d);
      }
    }
  }
  fixWinding(pos, idx, want);
  const geo = toGeo(pos, uvpx, idx);
  const nor = geo.attributes.normal;
  for (const s of strips) {
    for (let j = 0; j < s.grp.length; j++) {
      const i0 = s.base + j * (sides + 1);
      const v = new THREE.Vector3();
      if (s.grp[j].r === 0) {
        for (let i = 0; i <= sides; i++) v.add(new THREE.Vector3().fromBufferAttribute(nor, i0 + i));
        v.normalize();
        for (let i = 0; i <= sides; i++) nor.setXYZ(i0 + i, v.x, v.y, v.z);
      } else {
        v.fromBufferAttribute(nor, i0).add(new THREE.Vector3().fromBufferAttribute(nor, i0 + sides)).normalize();
        nor.setXYZ(i0, v.x, v.y, v.z); nor.setXYZ(i0 + sides, v.x, v.y, v.z);
      }
    }
  }
  return geo;
}

function dentRadial(p, th0, y0, sa, sy, depth) {
  const r = Math.hypot(p.x, p.z);
  if (r < 1e-6) return p;
  let dth = Math.atan2(p.x, p.z) - th0;
  dth = Math.atan2(Math.sin(dth), Math.cos(dth));
  const arc = dth * r;
  const f = Math.exp(-(arc * arc) / (sa * sa) - ((p.y - y0) * (p.y - y0)) / (sy * sy));
  const nr = r - depth * f;
  p.x *= nr / r; p.z *= nr / r;
  return p;
}

export default function make() {
  const cv = paintAtlas();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const mSolid = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.12, side: THREE.DoubleSide });
  const mDrum = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.12, alphaTest: 0.5, side: THREE.DoubleSide });
  const mInner = new THREE.MeshStandardMaterial({ map: tex, color: 0x6a5c52, roughness: 0.9, metalness: 0.05, alphaTest: 0.5, side: THREE.DoubleSide });
  const mLiner = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.0, alphaTest: 0.5, side: THREE.DoubleSide });

  const bin = new THREE.Group();
  const S = 16;

  // ---- drum ----
  const drumDeform = (p) => {
    dentRadial(p, 0.95, 0.27, 0.085, 0.09, 0.03);
    dentRadial(p, -1.25, 0.62, 0.07, 0.05, 0.022);
    return p;
  };
  const drumRows = [
    { r: 0.268, y: 0.012 }, { r: 0.268, y: 0.075, brk: true }, { r: 0.256, y: 0.09, brk: true },
    { r: 0.256, y: 0.25 }, { r: 0.256, y: 0.40 }, { r: 0.256, y: 0.57, brk: true },
    { r: 0.268, y: 0.585, brk: true }, { r: 0.268, y: 0.62 },
  ];
  const drumUv = (row, i) => [(i / S) * W, drumPy(row.y)];
  const drum = new THREE.Mesh(lathe({ rows: drumRows, sides: S, uv: drumUv, deform: drumDeform }), mDrum);
  drum.name = "drum";
  bin.add(drum);
  const innerRows = [
    { r: 0.249, y: 0.09 }, { r: 0.249, y: 0.25 }, { r: 0.249, y: 0.40 }, { r: 0.249, y: 0.57 },
  ];
  const inner = new THREE.Mesh(lathe({ rows: innerRows, sides: S, uv: drumUv, deform: drumDeform, want: radialIn }), mInner);
  inner.name = "drum-inner";
  bin.add(inner);
  const floor = new THREE.Mesh(lathe({
    rows: [{ r: 0, y: 0.1 }, { r: 0.249, y: 0.085 }], sides: S, want: () => new THREE.Vector3(0, 1, 0),
    uv: (row, i, p) => [D.x + (p.x / 0.5 + 0.5) * D.w, D.y + (p.z / 0.5 + 0.5) * D.w],
  }), mSolid);
  floor.name = "floor";
  bin.add(floor);

  // ---- base plate, bent up on one side ----
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const lift = (x, z) => 0.03 * sm(0.24, 0.29, Math.hypot(x, z)) * sm(-0.1, 0.25, x);
  const plateDeform = (p) => { p.y += lift(p.x, p.z); return p; };
  const up = () => new THREE.Vector3(0, 1, 0), down = () => new THREE.Vector3(0, -1, 0);
  const plateTop = new THREE.Mesh(lathe({
    rows: [{ r: 0, y: 0.014 }, { r: 0.25, y: 0.014 }, { r: 0.29, y: 0.014 }], sides: S, want: up, deform: plateDeform,
    uv: (row, i, p) => planarP(p.x, p.z),
  }), mSolid);
  plateTop.name = "plate";
  bin.add(plateTop);
  const dUv = (row, i, p) => [D.x + 10 + (i / S) * 90, D.y + 20 + row.y * 3000];
  const plateEdge = new THREE.Mesh(lathe({ rows: [{ r: 0.29, y: 0.014 }, { r: 0.29, y: 0 }], sides: S, deform: plateDeform, uv: dUv }), mSolid);
  bin.add(plateEdge);
  const plateBot = new THREE.Mesh(lathe({
    rows: [{ r: 0, y: 0 }, { r: 0.29, y: 0 }], sides: S, want: down, deform: plateDeform,
    uv: (row, i, p) => [D.x + (p.x / 0.6 + 0.5) * D.w, D.y + 100 + (p.z / 0.6 + 0.5) * 100],
  }), mSolid);
  bin.add(plateBot);

  // ears: bolt tabs, one torn up, one broken
  EARS.forEach((deg, k) => {
    const a = (deg * Math.PI) / 180;
    const rad = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), tan = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
    const outer = k === 1 ? [0.29, 0.32] : [0.315, 0.315];
    const half = [0.036, 0.032, 0.032];
    const corners = [
      [0.262, -half[0]], [0.262, half[0]], [outer[1], half[1] * 0.8], [outer[0], -half[1] * 0.8],
    ];
    const pos = [], uvp = [], idx = [];
    const thick = 0.008;
    for (const layer of [0, 1]) {
      for (const [rr, tt] of corners) {
        let x = rad.x * rr + tan.x * tt, z = rad.z * rr + tan.z * tt;
        let y = 0.014 - layer * thick + lift(x, z);
        if (k === 0 && rr > 0.28) {
          const ext = rr - 0.28, beta = 0.95;
          const nr = 0.28 + ext * Math.cos(beta);
          y += ext * Math.sin(beta) + tt * 0.25 * ext * 5;
          x = rad.x * nr + tan.x * tt; z = rad.z * nr + tan.z * tt;
        }
        pos.push(x, y, z);
        const [px, py] = layer ? [D.x + 20 + rr * 100, D.y + 150 + tt * 400] : planarP(rad.x * rr + tan.x * tt, rad.z * rr + tan.z * tt);
        uvp.push(px, py);
      }
    }
    idx.push(0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 3, 2, 6, 3, 6, 7);
    const ear = new THREE.Mesh(toGeo(pos, uvp, idx), mSolid);
    ear.name = "ear";
    bin.add(ear);
  });

  // ---- hood ----
  const hoodPivot = new THREE.Vector3(0, 0.74, 0);
  const hoodM = new THREE.Matrix4()
    .makeTranslation(hoodPivot.x, hoodPivot.y - 0.012, hoodPivot.z)
    .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.02, 0, -0.065)))
    .multiply(new THREE.Matrix4().makeTranslation(-hoodPivot.x, -hoodPivot.y, -hoodPivot.z));
  const dentC = new THREE.Vector3(0.26 * Math.sin(0.6), 0.795, 0.26 * Math.cos(0.6));
  const hoodDeform = (p) => {
    const d = p.distanceTo(dentC);
    const f = 0.05 * Math.exp(-(d * d) / (0.1 * 0.1));
    const rr = Math.hypot(p.x, p.z) || 1;
    p.x -= (p.x / rr) * 0.6 * f; p.z -= (p.z / rr) * 0.6 * f; p.y -= 0.8 * f;
    return p.applyMatrix4(hoodM);
  };
  const hoodRows = [
    { r: 0, y: 0.895 }, { r: 0.075, y: 0.888 }, { r: 0.16, y: 0.866 }, { r: 0.235, y: 0.828 },
    { r: 0.282, y: 0.782 }, { r: 0.30, y: 0.745 }, { r: 0.298, y: 0.712 },
  ];
  let acc = 0;
  hoodRows.forEach((r, i) => { if (i) acc += Math.hypot(r.r - hoodRows[i - 1].r, r.y - hoodRows[i - 1].y); r.s = acc; });
  hoodRows.forEach((r) => { r.s /= acc; });
  const hood = new THREE.Mesh(lathe({
    rows: hoodRows, sides: S, deform: hoodDeform,
    uv: (row, i) => [row.r === 0 ? ((i + 0.5) / S) * W : (i / S) * W, B.y + 2 + row.s * 196],
  }), mSolid);
  hood.name = "hood";
  bin.add(hood);
  const underside = new THREE.Mesh(lathe({
    rows: [{ r: 0, y: 0.75 }, { r: 0.29, y: 0.716 }], sides: S, want: down, deform: (p) => p.applyMatrix4(hoodM),
    uv: (row, i, p) => planarU(p.x, p.z),
  }), mSolid);
  underside.name = "hood-underside";
  bin.add(underside);

  // ---- posts ----
  [45, 135, 225, 315].forEach((deg, k) => {
    const a = (deg * Math.PI) / 180;
    const rad = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), tan = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
    const rp = 0.262, hw = 0.014;
    const bottom = new THREE.Vector3(rad.x * rp, 0.612, rad.z * rp);
    const top = new THREE.Vector3(rad.x * rp, 0.735, rad.z * rp).applyMatrix4(hoodM);
    const stages = k === 1 ? [0, 0.5, 1] : [0, 1];
    const rings = stages.map((t) => {
      const c = bottom.clone().lerp(top, t);
      if (k === 1 && t === 0.5) c.addScaledVector(rad, 0.02).addScaledVector(tan, 0.012);
      return [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]].map(([u, v]) => c.clone().addScaledVector(tan, u).addScaledVector(rad, v));
    });
    const pos = [], uvp = [], idx = [];
    for (let s = 0; s < rings.length - 1; s++) {
      for (let f = 0; f < 4; f++) {
        const base = pos.length / 3;
        const q = [rings[s][f], rings[s][(f + 1) % 4], rings[s + 1][(f + 1) % 4], rings[s + 1][f]];
        q.forEach((v, n) => {
          pos.push(v.x, v.y, v.z);
          uvp.push(D.x + 10 + f * 22 + (n === 1 || n === 2 ? 20 : 0), D.y + 20 + (s + (n >= 2 ? 1 : 0)) * 50);
        });
        idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
    const post = new THREE.Mesh(toGeo(pos, uvp, idx), mSolid);
    post.name = "post";
    bin.add(post);
  });

  // ---- liner hanging out of the front slot ----
  {
    const ncol = 6, profile = [[0.215, 0.60], [0.268, 0.642], [0.292, 0.585], [0.299, 0.47], [0.297, 0.37]];
    const pos = [], uvp = [], idx = [];
    const r2 = rng(7);
    const wob = [];
    for (let i = 0; i <= ncol; i++) wob.push([r2() * 0.02 - 0.004, r2() * 0.05]);
    for (let j = 0; j < profile.length; j++) {
      for (let i = 0; i <= ncol; i++) {
        const th = 0.12 + (i / ncol - 0.5) * 0.85;
        let [r, y] = profile[j];
        if (j >= 2) { r += wob[i][0] * (j - 1) * 0.6; y -= j === 4 ? wob[i][1] : 0; }
        if (j >= 2 && (i === 3 || i === 4)) r += 0.014 * (j - 1);
        pos.push(r * Math.sin(th), y, r * Math.cos(th));
        uvp.push(L.x + 4 + (i / ncol) * (L.w - 8), L.y + 4 + (j / (profile.length - 1)) * (L.h - 8));
      }
    }
    for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < ncol; i++) {
      const a = j * (ncol + 1) + i, b = a + 1, c = a + ncol + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const liner = new THREE.Mesh(toGeo(pos, uvp, idx), mLiner);
    liner.name = "liner";
    bin.add(liner);
  }

  // ---- lean, then ground it ----
  const root = new THREE.Group();
  root.name = "street-litter-bin";
  root.add(bin);
  bin.rotation.set(0.015, 0, 0.08);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root, true);
  const c = box.getCenter(new THREE.Vector3());
  bin.position.set(-c.x, -box.min.y, -c.z);
  return root;
}
