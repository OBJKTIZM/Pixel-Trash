import * as THREE from "three";

// A galvanised trash can lid, lying upside down: the dish faces up, the bent strap handle is underneath.
// Built in the "dome up" frame, then turned over. Units: metres.

const N = 18; // sides round the lid
const PX = 1834; // texture pixels per metre on the dome
const TEXR = 512 / PX; // radius the disc would reach
const ROLL_PX = [462, 470, 478, 486, 494, 502]; // texture radii for the unrolled edge: wall, then round the roll
const ROLL_CLOSE = 510;

// dome profile, centre out: [r, y]
const CENTRE_Y = 0.066;
const RINGS = [
  [0.060, 0.0645],
  [0.100, 0.0605],
  [0.111, 0.0655], // raised ring 1, standing 5 mm proud
  [0.122, 0.0580],
  [0.172, 0.0460],
  [0.183, 0.0505], // raised ring 2
  [0.194, 0.0425],
  [0.235, 0.0310], // shoulder
  [0.250, 0.0230],
  [0.2519, 0.00975], // wall, ends in the rolled edge
];
// the rolled edge: a small closed loop
const ROLL_C = [0.2575, 0.0065], ROLL_R = 0.0065;
const ROLL_ANG = [210, 270, 330, 30, 90];
// how much each ring follows the crushed rim
const CRUSH_F = [0, 0, 0, 0, 0, 0, 0, 0.2, 0.7, 1, 1, 1, 1, 1, 1];

const DENT = { x: 0.1226, z: 0.1028 };
const CRUSH_TH = -0.55, CRUSH_HW = 0.8;

function domeY(r) {
  const pts = [[0, CENTRE_Y], ...RINGS];
  for (let i = 1; i < pts.length; i++) {
    if (r <= pts[i][0]) {
      const t = (r - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
      return pts[i - 1][1] + t * (pts[i][1] - pts[i - 1][1]);
    }
  }
  return pts[pts.length - 1][1];
}

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

// ---------------------------------------------------------------- texture
function paint() {
  const S = 1024;
  const cv = makeCanvas(S, S);
  const g = cv.getContext("2d");
  const R = rng(11);
  const rn = (a, b) => a + (b - a) * R();
  const gauss = () => (R() + R() + R() + R() - 2) * 1.73;
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const dab = (x, y, r, c, a) => {
    g.fillStyle = rgba(c, a);
    g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
  };
  const pol = (r, a) => [512 + r * Math.cos(a), 512 + r * Math.sin(a)];
  const toPx = (x, z) => [512 + x * PX, 512 + z * PX];

  // ---- 1. base: galvanised, faded, mottled
  g.fillStyle = "rgb(114,118,118)";
  g.fillRect(0, 0, S, S);
  g.save();
  g.beginPath(); g.arc(512, 512, 512, 0, 6.2832); g.clip();

  for (let i = 0; i < 150; i++) {
    const [x, y] = pol(Math.sqrt(R()) * 500, rn(0, 6.28));
    const rad = rn(30, 170);
    const kind = R();
    const c = kind < 0.3 ? [212, 216, 214] : kind < 0.7 ? [52, 54, 54] : kind < 0.88 ? [118, 88, 58] : [70, 60, 44];
    const a = rn(0.1, 0.26);
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, rgba(c, a)); gr.addColorStop(1, rgba(c, 0));
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // spangle: crystal patches of the zinc
  for (let i = 0; i < 1500; i++) {
    const [cx, cy] = pol(Math.sqrt(R()) * 515, rn(0, 6.28));
    const s = rn(7, 34), n = 4 + (R() * 3 | 0);
    const v = rn(104, 172);
    g.fillStyle = rgba([v, v + 4, v + 5], rn(0.2, 0.48));
    g.beginPath();
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.28 + rn(-0.4, 0.4), rr = s * rn(0.5, 1);
      g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    g.fill();
  }
  // darker toward the rim (sediment), darker in the middle (where water stands)
  let gr = g.createRadialGradient(512, 512, 300, 512, 512, 512);
  gr.addColorStop(0, "rgba(40,36,30,0)"); gr.addColorStop(0.7, "rgba(40,36,30,0.18)"); gr.addColorStop(1, "rgba(30,26,20,0.5)");
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  gr = g.createRadialGradient(512, 512, 0, 512, 512, 200);
  gr.addColorStop(0, "rgba(44,38,30,0.5)"); gr.addColorStop(1, "rgba(44,38,30,0)");
  g.fillStyle = gr; g.fillRect(0, 0, S, S);

  // ---- 2. fine grain
  for (let i = 0; i < 16000; i++) {
    const v = R() < 0.5 ? rn(40, 90) : rn(170, 225);
    g.fillStyle = rgba([v, v, v], rn(0.12, 0.38));
    const s = 1 + (R() * 3 | 0);
    g.fillRect(rn(0, S), rn(0, S), s, s);
  }

  // ---- ring shading and grime in the creases
  const peaks = [0.111, 0.183].map(r => r * PX);
  const valleys = [0.1035, 0.119, 0.175, 0.191, 0.2475].map(r => r * PX);
  for (const rp of peaks) {
    // light side and dark side of each raised ring
    g.lineCap = "round";
    for (let k = 0; k < 30; k++) {
      const a0 = rn(3.4, 6.0);
      g.strokeStyle = rgba([225, 228, 226], rn(0.1, 0.25)); g.lineWidth = rn(1.5, 4);
      g.beginPath(); g.arc(512, 512, rp + rn(-3, 2), a0, a0 + rn(0.2, 0.7)); g.stroke();
      const a1 = rn(0.2, 3.1);
      g.strokeStyle = rgba([34, 32, 30], rn(0.12, 0.3)); g.lineWidth = rn(2, 5);
      g.beginPath(); g.arc(512, 512, rp + rn(2, 7), a1, a1 + rn(0.2, 0.8)); g.stroke();
    }
  }
  for (const rv of valleys) {
    for (let k = 0; k < 55; k++) {
      const a0 = rn(0, 6.28);
      g.strokeStyle = rgba([36, 30, 24], rn(0.1, 0.32)); g.lineWidth = rn(3, 10);
      g.beginPath(); g.arc(512, 512, rv + rn(-3, 3), a0, a0 + rn(0.15, 1.1)); g.stroke();
    }
    // white rust powder and brown stain in the creases
    for (let k = 0; k < 420; k++) {
      const [x, y] = pol(rv + gauss() * 3.5, rn(0, 6.28));
      dab(x, y, rn(0.8, 3), [226, 228, 220], rn(0.12, 0.34));
    }
    for (let k = 0; k < 170; k++) {
      const [x, y] = pol(rv + gauss() * 3, rn(0, 6.28));
      dab(x, y, rn(1, 3.5), [88, 54, 30], rn(0.15, 0.35));
    }
  }
  // the pool: a stained, ragged tide mark round the middle
  g.beginPath();
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * 6.28, rr = 112 + 18 * Math.sin(a * 3 + 1) + rn(-7, 7);
    const [x, y] = pol(rr, a); i ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.closePath();
  g.fillStyle = "rgba(52,42,32,0.26)"; g.fill();
  g.strokeStyle = "rgba(168,156,132,0.45)"; g.lineWidth = 3; g.stroke();
  g.strokeStyle = "rgba(40,32,24,0.4)"; g.lineWidth = 2;
  g.beginPath(); g.arc(512, 512, 92, 0.3, 5.1); g.stroke();
  for (let i = 0; i < 520; i++) {
    const [x, y] = pol(Math.abs(gauss()) * 90, rn(0, 6.28));
    dab(x, y, rn(1, 5), [44, 34, 24], rn(0.18, 0.5));
  }
  // leaf stains and grit in the dish
  for (let i = 0; i < 9; i++) {
    const [x, y] = pol(rn(150, 420), rn(0, 6.28));
    g.save(); g.translate(x, y); g.rotate(rn(0, 3.14));
    g.fillStyle = rgba(R() < 0.5 ? [86, 64, 36] : [56, 50, 34], rn(0.15, 0.3));
    g.beginPath(); g.ellipse(0, 0, rn(14, 38), rn(6, 16), 0, 0, 6.28); g.fill();
    g.strokeStyle = rgba([40, 34, 24], 0.3); g.lineWidth = 1;
    g.beginPath(); g.moveTo(-20, 0); g.lineTo(20, 0); g.stroke();
    g.restore();
  }
  for (let i = 0; i < 700; i++) {
    const [x, y] = pol(Math.sqrt(R()) * 500, rn(0, 6.28));
    dab(x, y, rn(0.7, 2.6), R() < 0.6 ? [58, 48, 36] : [150, 140, 120], rn(0.2, 0.5));
  }

  // ---- 4. rolled rim: worn through to rust, broken band
  const rimDab = (rA, rB, col, a, s0, s1, th0 = 0, th1 = 6.283) => {
    const [x, y] = pol(rn(rA, rB), rn(th0, th1));
    dab(x, y, rn(s0, s1), col, a);
  };
  g.strokeStyle = "rgba(86,54,34,0.6)"; g.lineWidth = 52;
  g.beginPath(); g.arc(512, 512, 487, 0, 6.2832); g.stroke();
  for (let i = 0; i < 260; i++) {
    const [x, y] = pol(rn(462, 512), rn(0, 6.28));
    const rad = rn(8, 22);
    const c = R() < 0.6 ? [58, 38, 26] : R() < 0.5 ? [124, 78, 44] : [130, 128, 122];
    const gg = g.createRadialGradient(x, y, 0, x, y, rad);
    gg.addColorStop(0, rgba(c, rn(0.25, 0.45))); gg.addColorStop(1, rgba(c, 0));
    g.fillStyle = gg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 2400; i++) {
    const k = R();
    if (k < 0.5) rimDab(462, 512, [70, 44, 28], rn(0.15, 0.35), 2, 6);
    else if (k < 0.72) rimDab(462, 512, [112, 66, 34], rn(0.15, 0.35), 2, 6);
    else if (k < 0.8) rimDab(462, 512, [160, 92, 44], rn(0.15, 0.3), 1, 3);
    else if (k < 0.9) rimDab(462, 512, [96, 96, 94], rn(0.15, 0.3), 2, 5);
    else rimDab(462, 512, [150, 150, 144], rn(0.12, 0.25), 1, 3.5);
  }
  // rust bleeding inward from the rim
  for (let i = 0; i < 2600; i++) {
    const rr = 462 - Math.abs(gauss()) * 24;
    const [x, y] = pol(rr, rn(0, 6.28));
    dab(x, y, rn(0.8, 4), R() < 0.7 ? [80, 48, 26] : [126, 72, 34], rn(0.1, 0.32));
  }
  // heavier at the crushed stretch
  for (let i = 0; i < 1300; i++) {
    const a = CRUSH_TH + rn(-0.9, 0.9);
    const rr = rn(446, 512);
    const [x, y] = pol(rr, a);
    const k = R();
    dab(x, y, rn(1, 5), k < 0.45 ? [58, 34, 20] : k < 0.7 ? [150, 150, 144] : k < 0.9 ? [104, 60, 30] : [30, 28, 26], rn(0.25, 0.6));
  }
  // the weld line where dome meets edge: white rust and brown
  for (let i = 0; i < 900; i++) {
    const [x, y] = pol(453 + gauss() * 5, rn(0, 6.28));
    dab(x, y, rn(0.8, 3.2), R() < 0.6 ? [226, 228, 218] : [96, 58, 30], rn(0.12, 0.34));
  }

  // brown blooms that grow out of the creases
  for (let i = 0; i < 70; i++) {
    const rv = [200, 230, 321, 352, 431, 454][R() * 6 | 0];
    const [x, y] = pol(rv + rn(-4, 4), rn(0, 6.28));
    const rad = rn(8, 30);
    const gg = g.createRadialGradient(x, y, 0, x, y, rad);
    gg.addColorStop(0, "rgba(92,56,30,0.3)"); gg.addColorStop(1, "rgba(92,56,30,0)");
    g.fillStyle = gg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    for (let k = 0; k < 30; k++) dab(x + gauss() * rad * 0.4, y + gauss() * rad * 0.4, rn(0.7, 2.4), R() < 0.7 ? [84, 50, 26] : [140, 80, 38], rn(0.15, 0.4));
  }
  // ---- 5. rust runs from the rim toward the middle (the dish drains inward)
  const run = (a, r0, len, w0, col, a0) => {
    let ang = a;
    const steps = Math.max(4, (len / 2) | 0);
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      ang += rn(-0.0016, 0.0016);
      const [x, y] = pol(r0 - t * len, ang);
      dab(x, y, w0 * (1 - 0.7 * t) * rn(0.8, 1.2) * 0.5, col, a0 * Math.pow(1 - t, 1.2));
    }
  };
  for (let i = 0; i < 95; i++) {
    const inCrush = R() < 0.35;
    const a = inCrush ? CRUSH_TH + rn(-0.9, 0.9) : rn(0, 6.28);
    const col = R() < 0.75 ? [74, 42, 22] : [140, 76, 34];
    run(a, rn(460, 500), rn(25, R() < 0.2 ? 260 : 130), rn(1.4, 5.5), col, rn(0.22, 0.5));
  }
  // grime tails of whitish run-off
  for (let i = 0; i < 30; i++) run(rn(0, 6.28), rn(440, 480), rn(30, 120), rn(2, 5), [200, 202, 196], rn(0.08, 0.18));

  // ---- the handle's peened rivet ends show here, rust round each
  const rivets = [[-0.088, 0], [-0.068, 0], [0.068, 0]];
  for (const [rx, rz] of rivets) {
    const [x, y] = toPx(rx, rz);
    for (let i = 0; i < 140; i++) dab(x + gauss() * 16, y + gauss() * 16, rn(0.8, 3.5), [74, 44, 24], rn(0.08, 0.28));
    dab(x, y, 8, [50, 40, 32], 0.8);
    dab(x - 1, y - 1, 6.2, [128, 100, 78], 0.9);
    dab(x - 2.5, y - 2.5, 2.4, [200, 190, 175], 0.7);
    for (let k = 0; k < 4; k++) run(Math.atan2(y - 512, x - 512) + rn(-0.1, 0.1), Math.hypot(x - 512, y - 512) - 8, rn(15, 55), rn(2, 4), [70, 40, 22], 0.4);
  }
  // sheared-off rivet: a dark hole with rust round it
  {
    const [x, y] = toPx(0.088, 0);
    for (let i = 0; i < 160; i++) dab(x + gauss() * 14, y + gauss() * 14, rn(1, 4), [96, 54, 28], rn(0.12, 0.34));
    dab(x, y, 8.5, [18, 14, 12], 0.95);
    g.strokeStyle = "rgba(150,90,44,0.7)"; g.lineWidth = 2.4;
    g.beginPath(); g.arc(x, y, 9.4, 0, 6.28); g.stroke();
  }
  // the handle's foot plates leave a pale clean outline and grime
  for (const sx of [-1, 1]) {
    const [x, y] = toPx(sx * 0.078, 0);
    g.strokeStyle = "rgba(34,30,26,0.22)"; g.lineWidth = 3;
    g.strokeRect(x - 39, y - 43, 78, 86);
  }

  // ---- the dent: scraped, creased, rust in the fold
  {
    const [x, y] = toPx(DENT.x, DENT.z);
    const dg = g.createRadialGradient(x - 14, y - 14, 4, x, y, 92);
    dg.addColorStop(0, "rgba(30,28,26,0.28)"); dg.addColorStop(1, "rgba(30,28,26,0)");
    g.fillStyle = dg; g.fillRect(x - 100, y - 100, 200, 200);
    for (let i = 0; i < 360; i++) {
      const a = rn(0, 6.28), rr = 66 + gauss() * 8;
      dab(x + Math.cos(a) * rr, y + Math.sin(a) * rr, rn(1, 4), R() < 0.7 ? [86, 50, 26] : [210, 212, 206], rn(0.15, 0.4));
    }
    for (let i = 0; i < 70; i++) {
      const a = rn(0, 6.28), l = rn(10, 44), o = rn(-30, 30);
      g.strokeStyle = rgba(R() < 0.5 ? [220, 222, 218] : [40, 36, 32], rn(0.3, 0.6));
      g.lineWidth = rn(0.7, 1.5);
      g.beginPath();
      g.moveTo(x + o, y + rn(-30, 30));
      g.lineTo(x + o + Math.cos(0.9 + rn(-0.2, 0.2)) * l, y + Math.sin(0.9 + rn(-0.2, 0.2)) * l + rn(-6, 6));
      g.stroke();
    }
    run(Math.atan2(y - 512, x - 512), Math.hypot(x - 512, y - 512) + 60, 70, 5, [74, 42, 22], 0.35);
  }

  // ---- 6. scratches, mostly on the dragged side
  g.lineCap = "round";
  for (let i = 0; i < 260; i++) {
    const drag = R() < 0.7;
    const [x, y] = drag ? pol(rn(260, 505), CRUSH_TH + rn(-1.0, 1.0)) : pol(Math.sqrt(R()) * 500, rn(0, 6.28));
    const dirA = drag ? 0.95 + rn(-0.22, 0.22) : rn(0, 6.28);
    const l = rn(8, 46);
    const pale = R() < 0.55;
    g.strokeStyle = rgba(pale ? [214, 217, 216] : [38, 35, 33], rn(0.3, 0.7));
    g.lineWidth = rn(0.7, 1.7);
    g.beginPath(); g.moveTo(x, y);
    g.lineTo(x + Math.cos(dirA) * l, y + Math.sin(dirA) * l);
    g.stroke();
  }

  // ---- 7. print: a faded stencilled size mark, chipped all through
  {
    const tc = makeCanvas(400, 200);
    const t = tc.getContext("2d");
    t.fillStyle = "rgb(40,58,84)";
    t.textAlign = "center"; t.textBaseline = "middle";
    t.font = "bold 66px Arial, Helvetica, sans-serif";
    t.fillText("40 L", 200, 60);
    t.font = "bold 24px Arial, Helvetica, sans-serif";
    t.fillText("HEAVY DUTY", 200, 110);
    t.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 1100; i++) {
      t.fillStyle = `rgba(0,0,0,${rn(0.5, 1)})`;
      const s = rn(1, 5); t.fillRect(rn(0, 400), rn(0, 200), s, s);
    }
    for (let i = 0; i < 30; i++) {
      t.fillStyle = `rgba(0,0,0,${rn(0.6, 1)})`;
      t.beginPath(); t.ellipse(rn(40, 360), rn(20, 150), rn(5, 20), rn(3, 11), rn(0, 3), 0, 6.28); t.fill();
    }
    for (let i = 0; i < 24; i++) {
      t.strokeStyle = "rgba(0,0,0,0.9)"; t.lineWidth = rn(1, 2.4);
      const x = rn(30, 370), y = rn(20, 150);
      t.beginPath(); t.moveTo(x, y); t.lineTo(x + rn(-30, 30), y + rn(-6, 6)); t.stroke();
    }
    g.save();
    g.globalAlpha = 0.78;
    g.translate(512, 765); g.scale(1, -1); // seen from the other side once turned over
    g.drawImage(tc, -200, -100);
    g.restore();
    // grime and rust over and into the chips
    for (let i = 0; i < 260; i++) dab(rn(340, 690), rn(700, 840), rn(0.8, 3), R() < 0.5 ? [80, 52, 30] : [170, 172, 166], rn(0.12, 0.3));
  }
  // a torn, bleached label remnant
  {
    const [x, y] = pol(382, 3.75);
    g.save(); g.translate(x, y); g.rotate(0.5);
    g.beginPath();
    const pts = [[-44, -26], [-10, -30], [26, -24], [46, -20], [40, 4], [48, 22], [14, 27], [-14, 20], [-30, 28], [-46, 8], [-40, -8]];
    pts.forEach(([px, py], i) => { const jx = px + rn(-4, 4), jy = py + rn(-4, 4); i ? g.lineTo(jx, jy) : g.moveTo(jx, jy); });
    g.closePath();
    g.fillStyle = "rgba(10,8,6,0.35)"; g.save(); g.translate(3, 4); g.fill(); g.restore();
    g.fillStyle = "rgba(206,198,164,0.88)"; g.fill();
    g.clip();
    g.fillStyle = "rgba(120,98,60,0.4)"; g.fillRect(14, -30, 40, 60);
    g.fillStyle = "rgba(60,70,90,0.5)"; g.fillRect(-38, -14, 40, 5); g.fillRect(-38, -4, 54, 3); g.fillRect(-38, 4, 30, 3);
    for (let i = 0; i < 160; i++) dab(rn(-48, 50), rn(-30, 30), rn(0.8, 3), R() < 0.5 ? [90, 70, 44] : [236, 232, 214], rn(0.12, 0.4));
    g.restore();
  }

  // corner finishing: a last dusting of fine grain over the whole dish
  for (let i = 0; i < 6000; i++) {
    const v = R() < 0.5 ? rn(30, 80) : rn(180, 230);
    g.fillStyle = rgba([v, v, v], rn(0.08, 0.22));
    g.fillRect(rn(0, S), rn(0, S), 1 + (R() * 2 | 0), 1 + (R() * 2 | 0));
  }
  g.restore();

  // ---- handle region, top-left corner of the texture (outside the disc)
  g.fillStyle = "rgb(112,115,115)"; g.fillRect(0, 0, 140, 140);
  // the strap: x 5..135 runs along its length, y 5..95 across its width
  for (let i = 0; i < 40; i++) {
    const x = rn(5, 135), y = rn(5, 95), rad = rn(10, 36);
    const gg = g.createRadialGradient(x, y, 0, x, y, rad);
    const c = R() < 0.5 ? [196, 200, 198] : [60, 62, 62];
    gg.addColorStop(0, rgba(c, rn(0.1, 0.22))); gg.addColorStop(1, rgba(c, 0));
    g.fillStyle = gg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 260; i++) {
    const v = rn(90, 170);
    g.fillStyle = rgba([v, v + 3, v + 3], rn(0.2, 0.5));
    g.fillRect(rn(5, 135), rn(5, 95), rn(2, 8), rn(1, 3));
  }
  // rust at the two ends, grown through the bend
  for (let i = 0; i < 1100; i++) {
    const side = R();
    let x = side < 0.35 ? rn(5, 32) : side < 0.55 ? rn(100, 135) : rn(58, 135);
    if (side >= 0.35 && side < 0.55) x = rn(100, 135);
    const y = rn(5, 95);
    const dens = side < 0.55 ? 1 : 0.55;
    if (R() > dens) continue;
    dab(x, y, rn(0.8, 4.2), R() < 0.7 ? [78, 46, 26] : R() < 0.7 ? [118, 66, 32] : [168, 96, 44], rn(0.14, 0.45));
  }
  // bare, rubbed steel at the bend and along both edges
  for (let i = 0; i < 360; i++) {
    const edge = R() < 0.6;
    const x = edge ? rn(5, 135) : rn(72, 112);
    const y = edge ? (R() < 0.5 ? rn(5, 13) : rn(88, 96)) : rn(10, 90);
    dab(x, y, rn(0.8, 3), R() < 0.6 ? [176, 178, 172] : [56, 54, 52], rn(0.2, 0.5));
  }
  for (let i = 0; i < 70; i++) {
    const x = rn(5, 125), y = rn(8, 92);
    g.strokeStyle = rgba(R() < 0.5 ? [34, 30, 28] : [206, 208, 204], rn(0.25, 0.55)); g.lineWidth = rn(0.6, 1.2);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rn(6, 30), y + rn(-2, 2)); g.stroke();
  }
  // grime in the middle of the strap's underside
  g.fillStyle = "rgba(30,26,22,0.22)"; g.fillRect(40, 42, 70, 12);
  // parts stripe (plates, rivets): rusty steel
  g.fillStyle = "rgb(84,66,54)"; g.fillRect(0, 100, 140, 40);
  for (let i = 0; i < 700; i++) {
    const k = R();
    g.fillStyle = rgba(k < 0.5 ? [60, 38, 24] : k < 0.8 ? [128, 80, 44] : k < 0.9 ? [160, 106, 56] : [120, 120, 116], rn(0.2, 0.55));
    g.fillRect(rn(2, 138), rn(102, 138), rn(1, 4), rn(1, 4));
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  return tex;
}

// ---------------------------------------------------------------- geometry
const uvDisc = (x, z) => [0.5 + x * PX / 1024, 0.5 - z * PX / 1024];
// polar: texture radius in px, angle round the lid
const uvPolar = (rpx, a) => [0.5 + (rpx * Math.cos(a)) / 1024, 0.5 - (rpx * Math.sin(a)) / 1024];
const uvStrap = (s, vv) => [(5 + s * 130) / 1024, 1 - (5 + vv * 90) / 1024];
const uvPart = () => [70 / 1024, 1 - 120 / 1024];

function deform(x, y, z, k) {
  let r = Math.hypot(x, z);
  const th = Math.atan2(z, x);
  // the dent pressed into the dome
  const dd = Math.hypot(x - DENT.x, z - DENT.z);
  if (k < 8) {
    y -= 0.019 * Math.exp(-Math.pow(dd / 0.075, 2));
    // a second, shallow ding and some hand-bent waviness
    const d2 = Math.hypot(x + 0.13, z - 0.12);
    y -= 0.004 * Math.exp(-Math.pow(d2 / 0.05, 2));
    y += 0.0012 * Math.sin(2 * th + 0.7) * (r / 0.25);
  }
  // the crushed rim: pushed in and up over a stretch
  const f = CRUSH_F[k];
  if (f > 0 && r > 0.001) {
    let dth = Math.atan2(Math.sin(th - CRUSH_TH), Math.cos(th - CRUSH_TH));
    let w = Math.abs(dth) < CRUSH_HW ? Math.pow(Math.cos((dth / CRUSH_HW) * Math.PI / 2), 2) : 0;
    let dth2 = Math.atan2(Math.sin(th - 2.35), Math.cos(th - 2.35));
    let w2 = Math.abs(dth2) < 0.4 ? Math.pow(Math.cos((dth2 / 0.4) * Math.PI / 2), 2) : 0;
    const nr = r - f * (0.014 * w + 0.005 * w2);
    y += f * 0.006 * w;
    x *= nr / r; z *= nr / r;
  }
  return [x, y, z];
}

function buildDome() {
  const pos = [], uv = [], idx = [];
  const add = (x, y, z, u, v) => { pos.push(x, y, z); uv.push(u, v); return pos.length / 3 - 1; };
  // centre
  {
    const [x, y, z] = deform(0, CENTRE_Y, 0, 0);
    const [u, v] = uvDisc(0, 0);
    add(x, y, z, u, v);
  }
  const ringList = RINGS.map(([r, y]) => [r, y]);
  for (const a of ROLL_ANG) {
    const ra = (a * Math.PI) / 180;
    ringList.push([ROLL_C[0] + ROLL_R * Math.cos(ra), ROLL_C[1] + ROLL_R * Math.sin(ra)]);
  }
  ringList.push(ringList[9]); // the wall again, for the far side of the roll
  const base = [];
  ringList.forEach(([r, y], k) => {
    base.push(pos.length / 3);
    const kk = k === 15 ? 9 : k;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const x = r * Math.cos(a), z = r * Math.sin(a);
      const [dx, dy, dz] = deform(x, y, z, kk);
      // the unrolled edge gets its own band of texture, so its steep faces are not smeared
      const [u, v] = k >= 9 ? uvPolar(k === 15 ? ROLL_CLOSE : ROLL_PX[k - 9], a) : uvDisc(x, z);
      add(dx, dy, dz, u, v);
    }
  });
  // fan from the centre
  for (let i = 0; i < N; i++) idx.push(0, base[0] + ((i + 1) % N), base[0] + i);
  const strip = (A, B) => {
    for (let i = 0; i < N; i++) {
      const i1 = (i + 1) % N;
      idx.push(A + i, A + i1, B + i, A + i1, B + i1, B + i);
    }
  };
  for (let k = 0; k < base.length - 1; k++) strip(base[k], base[k + 1]);
  
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function buildStrap(pts, tws, w, t) {
  const n = pts.length;
  const s = [0];
  for (let i = 1; i < n; i++) s.push(s[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const L = s[n - 1];
  const C = [];
  for (let i = 0; i < n; i++) {
    const T = pts[Math.min(i + 1, n - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    const W = new THREE.Vector3(0, 0, 1);
    W.addScaledVector(T, -W.dot(T)).normalize().applyAxisAngle(T, tws[i]);
    const Nn = new THREE.Vector3().crossVectors(T, W).normalize();
    const hw = w / 2, ht = t / 2;
    const c = (a, b) => pts[i].clone().addScaledVector(W, a * hw).addScaledVector(Nn, b * ht);
    C.push([c(1, 1), c(-1, 1), c(-1, -1), c(1, -1)]);
  }
  const pos = [], uv = [], idx = [];
  const addV = (p, u, v) => { pos.push(p.x, p.y, p.z); uv.push(u, v); return pos.length / 3 - 1; };
  const vvs = [[0, 1], [1, 1], [1, 0], [0, 0]];
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < 4; j++) {
      const j1 = (j + 1) % 4;
      const [v0, v1] = vvs[j];
      const a0 = addV(C[i][j], ...uvStrap(s[i] / L, v0));
      const a1 = addV(C[i][j1], ...uvStrap(s[i] / L, v1));
      const b0 = addV(C[i + 1][j], ...uvStrap(s[i + 1] / L, v0));
      const b1 = addV(C[i + 1][j1], ...uvStrap(s[i + 1] / L, v1));
      idx.push(a0, a1, b0, a1, b1, b0);
    }
  }
  const cap = (i, flip) => {
    const q = C[i].map(p => addV(p, ...uvStrap(s[i] / L, 0.5)));
    if (flip) idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    else idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  };
  cap(0, true); cap(n - 1, false);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function partUV(geo) {
  const n = geo.attributes.position.count;
  const [u, v] = uvPart();
  const a = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { a[i * 2] = u + (i % 3) * 0.002; a[i * 2 + 1] = v + (i % 2) * 0.002; }
  geo.setAttribute("uv", new THREE.BufferAttribute(a, 2));
  return geo;
}

// ---------------------------------------------------------------- model
export default function make() {
  const tex = paint();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0.28, side: THREE.DoubleSide });
  const lid = new THREE.Group();
  lid.name = "lid";
  lid.add(new THREE.Mesh(buildDome(), mat));

  // the strap handle: riveted down on two foot plates, knocked over sideways on one side
  const yp = domeY(0.078) + 0.0036; // plate top
  const yb = yp + 0.002;
  const P = (x, dy, z = 0) => new THREE.Vector3(x, yb + dy, z);
  const F = (x) => P(x, domeY(Math.abs(x)) - domeY(0.078)); // a point lying on a foot plate
  const pts = [
    F(-0.098), F(-0.074), P(-0.061, 0.010), P(-0.047, 0.025), P(-0.016, 0.033),
    P(0.020, 0.032, 0.003), P(0.046, 0.022, 0.008), P(0.062, 0.012, 0.016), P(0.076, 0.008, 0.026),
  ];
  const tws = [0, 0, 0, 0, 0.02, 0.2, 0.45, 0.7, 0.95];
  lid.add(new THREE.Mesh(buildStrap(pts, tws, 0.030, 0.004), mat));

  for (const sx of [-1, 1]) {
    const plate = partUV(new THREE.BoxGeometry(0.040, 0.003, 0.044));
    const m = new THREE.Mesh(plate, mat);
    m.position.set(sx * 0.078, domeY(0.078) + 0.0021, 0);
    m.rotation.z = -sx * 0.1; // follows the slope of the dome
    lid.add(m);
  }
  for (const rx of [-0.088, -0.068, 0.068]) {
    const g = new THREE.CylinderGeometry(0.0042, 0.0068, 0.0045, 5, 1, false);
    // drop the unseen underside cap
    const keep = g.groups[0].count + g.groups[1].count;
    g.setIndex(Array.from(g.index.array).slice(0, keep));
    g.clearGroups();
    partUV(g);
    const m = new THREE.Mesh(g, mat);
    const sgn = Math.sign(rx);
    m.position.set(rx, yp + 0.0045 / 2 + 0.0005, 0);
    // right-hand rivet stands on the plate under the bent strap end
    lid.add(m);
  }

  lid.rotation.x = Math.PI; // turn it over: dish up, handle underneath
  const tilt = new THREE.Group();
  tilt.add(lid);
  // propped up on its low rim edge and the handle: low side toward the front-left, so the dish faces the viewer
  const low = new THREE.Vector2(-0.5, 0.87).normalize();
  tilt.quaternion.setFromAxisAngle(new THREE.Vector3(low.y, 0, -low.x), 0.36);
  const root = new THREE.Group();
  root.name = "trash can lid";
  root.add(tilt);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root, true);
  const c = box.getCenter(new THREE.Vector3());
  tilt.position.set(-c.x, -box.min.y, -c.z);
  // bake the turn and tilt into the geometry so the box measures true
  root.updateMatrixWorld(true);
  const out = new THREE.Group();
  out.name = "trash can lid";
  root.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
    out.add(new THREE.Mesh(geo, mat));
  });
  return out;
}
