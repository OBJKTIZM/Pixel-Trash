import * as THREE from "three";

// Baseline of the compost bin: the same black cone, thick wavy rim, V split, ribs, dent, opening, hanging lid,
// label and algae, on far fewer corners. One lofted shell (outside, rim, inside), the soil as one flat face,
// and the hinged hatch, "lid". No floor underneath.

// Compost bin: a black plastic cone, 800 across at the foot, 600 at the top, 900 tall.
// One lofted shell (outside, thick rim, inside, floor) with the access hatch cut out of it
// and its own hinged mesh named "lid" hanging open.

const SIDES = 18;
const STEP = (Math.PI * 2) / SIDES;
const DEG = Math.PI / 180;
const TEX = 1024;

// ---- profile rings: [y, radius, rib amount] --------------------------------------------
const R = [
  // outside, foot to lip (0..9)
  { y: 0.0, r: 0.398, A: 0 },
  { y: 0.04, r: 0.4, A: 0 },
  { y: 0.056, r: 0.388, A: 0 },
  { y: 0.17, r: 0.368, A: 0.014 },
  { y: 0.3, r: 0.35, A: 0.02 },
  { y: 0.48, r: 0.33, A: 0.022 },
  { y: 0.66, r: 0.31, A: 0.02 },
  { y: 0.84, r: 0.288, A: 0.008 },
  { y: 0.872, r: 0.303, A: 0 },
  { y: 0.905, r: 0.303, A: 0 },
  // inside, rim top to floor (10..16)
  { y: 0.905, r: 0.281, A: 0 },
  { y: 0.872, r: 0.275, A: 0 },
  { y: 0.54, r: 0.309, A: 0.022 },
  { y: 0.3, r: 0.336, A: 0.02 },
  { y: 0.17, r: 0.354, A: 0.014 },
  { y: 0.056, r: 0.372, A: 0 },
  { y: 0.04, r: 0.372, A: 0 },
];
const FLOOR_Y = 0.04;

// arc length down the whole path -> texture row
const S = [0];
for (let k = 1; k < R.length; k++) S.push(S[k - 1] + Math.hypot(R[k].y - R[k - 1].y, R[k].r - R[k - 1].r));
const S_CENTER = S[R.length - 1] + R[R.length - 1].r;
const S_TOTAL = S_CENTER;
for (let k = 0; k < S.length; k++) S[k] /= S_TOTAL;
const SC = S_CENTER / S_TOTAL;

const smooth = (a, b, x) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};
const angDiff = (a, b) => {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- damage ----------------------------------------------------------------------------
const TH_CRUSH = -160 * DEG; // rim crushed in and slumped here
const TH_NOTCH = -160 * DEG; // a chunk broken out of the lip
const TH_DENT = 100 * DEG; // side dent

function jitter(k, j) {
  const h = Math.sin(k * 12.9898 + j * 78.233) * 43758.5453;
  return (h - Math.floor(h) - 0.5) * 0.004;
}

// radius and height after damage, for a ring point
function shaped(k, jj, th) {
  const q = R[k];
  let r = q.r + (jj % 3 === 0 ? q.A : 0);
  let y = q.y;
  if (q.y > 0.06 && q.y < 0.9) r += jitter(k, jj % SIDES);
  // out of round at the foot
  r *= 1 + 0.014 * Math.cos(2 * (th - 0.5)) * (1 - smooth(0.0, 0.5, q.y));
  // rim crushed in, slumped, with a bite out of it
  const d = angDiff(th, TH_CRUSH);
  const g = Math.pow(Math.cos(Math.min(Math.abs(d) / (30 * DEG), 1) * Math.PI / 2), 2);
  const f = smooth(0.5, 0.9, q.y);
  const top = smooth(0.8, 0.87, q.y);
  r -= 0.028 * g * f;
  y -= 0.05 * g * top;
  const g2 = Math.exp(-Math.pow(angDiff(th, TH_NOTCH) / (11 * DEG), 2));
  y -= 0.045 * g2 * top;
  r -= 0.02 * g2 * top;
  // dent in the side
  const dd = angDiff(th, TH_DENT) / (26 * DEG);
  const dy = (q.y - 0.47) / 0.19;
  r -= 0.055 * Math.exp(-(dd * dd + dy * dy));
  return [r, y];
}

function P(k, j) {
  const th = -Math.PI + j * STEP;
  const [r, y] = shaped(k, j, th);
  return [r * Math.sin(th), y, r * Math.cos(th)];
}

// ---- texture ---------------------------------------------------------------------------
function rowOuter(y) {
  for (let k = 0; k < 9; k++) {
    const a = R[k], b = R[k + 1];
    if (y <= b.y || k === 8) {
      const t = Math.min(Math.max((y - a.y) / (b.y - a.y || 1), 0), 1);
      return (S[k] + (S[k + 1] - S[k]) * t) * TEX;
    }
  }
}
function rowInner(y) {
  for (let k = 11; k < 16; k++) {
    const a = R[k], b = R[k + 1];
    if (y >= b.y || k === 15) {
      const t = Math.min(Math.max((a.y - y) / (a.y - b.y || 1), 0), 1);
      return (S[k] + (S[k + 1] - S[k]) * t) * TEX;
    }
  }
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const rnd = mulberry32(4242);
  const rr = (a, b) => a + (b - a) * rnd();
  const W = TEX;
  const rimLipRow = S[9] * W; // top of outer wall
  const rimInRow = S[10] * W;
  const inTopRow = S[11] * W;
  const floorEdgeRow = S[16] * W;
  const rgba = (r, gg, b, a) => `rgba(${r | 0},${gg | 0},${b | 0},${a})`;

  const wrapped = (x, rad, fn) => {
    fn(x);
    if (x - rad < 0) fn(x + W);
    if (x + rad > W) fn(x - W);
  };
  const blob = (x, y, rad, r, gg, b, a) =>
    wrapped(x, rad, (xx) => {
      const gr = g.createRadialGradient(xx, y, 0, xx, y, rad);
      gr.addColorStop(0, rgba(r, gg, b, a));
      gr.addColorStop(1, rgba(r, gg, b, 0));
      g.fillStyle = gr;
      g.fillRect(xx - rad, y - rad, rad * 2, rad * 2);
    });
  const dab = (x, y, w, h, r, gg, b, a, rot) =>
    wrapped(x, w, (xx) => {
      g.save();
      g.translate(xx, y);
      g.rotate(rot || 0);
      g.fillStyle = rgba(r, gg, b, a);
      g.beginPath();
      g.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    });
  const line = (x0, y0, x1, y1, w, col) => {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  };

  // 1. base colour: outside faded, paler high up
  let gr = g.createLinearGradient(0, 0, 0, rimLipRow + 12);
  gr.addColorStop(0, "rgb(24,26,23)");
  gr.addColorStop(0.3, "rgb(40,42,39)");
  gr.addColorStop(0.65, "rgb(70,72,67)");
  gr.addColorStop(1, "rgb(112,114,106)");
  g.fillStyle = gr;
  g.fillRect(0, 0, W, rimInRow + 4);
  // inside: dark, a little paler under the rim
  gr = g.createLinearGradient(0, rimInRow, 0, floorEdgeRow);
  gr.addColorStop(0, "rgb(58,58,53)");
  gr.addColorStop(0.12, "rgb(34,35,31)");
  gr.addColorStop(0.6, "rgb(22,23,20)");
  gr.addColorStop(1, "rgb(15,16,13)");
  g.fillStyle = gr;
  g.fillRect(0, rimInRow, W, floorEdgeRow - rimInRow + 1);
  // floor: dirt
  g.fillStyle = "rgb(36,30,24)";
  g.fillRect(0, floorEdgeRow, W, W - floorEdgeRow);

  // 2. broad soft blotches of fade and dirt, brighter on the sunny front (u around 0.5)
  for (let i = 0; i < 160; i++) {
    const x = rnd() * W, y = rnd() * rimLipRow;
    const sun = Math.exp(-Math.pow((x - W * 0.5) / (W * 0.28), 2));
    const high = y / rimLipRow;
    if (rnd() < 0.5 * (0.3 + sun * high * 1.4)) blob(x, y, rr(30, 100), 140, 140, 128, rr(0.06, 0.2));
    else blob(x, y, rr(25, 90), 8, 9, 7, rr(0.1, 0.26));
  }
  for (let i = 0; i < 70; i++) {
    // faint warm and cool tint patches
    blob(rnd() * W, rnd() * rimLipRow, rr(30, 80), 84, 74, 58, 0.1);
    blob(rnd() * W, rnd() * rimLipRow, rr(30, 80), 52, 64, 74, 0.08);
  }

  // mid-scale mottling: palm-sized patches of lighter, darker, dusty and mossy plastic
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * W, y = rnd() * rimLipRow;
    const k = rnd();
    const h = y / rimLipRow;
    if (k < 0.3) dab(x, y, rr(6, 26), rr(5, 22), 160, 160, 148, rr(0.04, 0.16) * (0.4 + h), rnd() * 3);
    else if (k < 0.65) dab(x, y, rr(6, 28), rr(5, 24), 4, 5, 3, rr(0.08, 0.22), rnd() * 3);
    else if (k < 0.85) dab(x, y, rr(6, 24), rr(4, 18), 84, 68, 46, rr(0.05, 0.16) * (1.3 - h), rnd() * 3);
    else dab(x, y, rr(5, 20), rr(4, 14), 56, 74, 46, rr(0.05, 0.14) * (1.4 - h), rnd() * 3);
  }

  // 3. rib shading: dark in the grooves, a pale crest, grime pooled low
  for (let j = 0; j < SIDES; j++) {
    const x = (j / SIDES) * W;
    if (j % 3 === 0) {
      wrapped(x, 12, (xx) => {
        g.fillStyle = rgba(150, 150, 140, 0.1);
        g.fillRect(xx - 3, oyRow(0.06), 6, oyRow(0.84) - oyRow(0.06));
      });
    }
    const gx = x + (j % 3 === 1 ? 6 : -6);
    wrapped(gx, 14, (xx) => {
      const gg = g.createLinearGradient(0, 0, 0, rimLipRow);
      gg.addColorStop(0, rgba(5, 6, 4, 0.5));
      gg.addColorStop(0.6, rgba(5, 6, 4, 0.28));
      gg.addColorStop(1, rgba(5, 6, 4, 0.12));
      g.fillStyle = gg;
      g.fillRect(xx - 3, oyRow(0.06), 6, oyRow(0.84) - oyRow(0.06));
    });
  }
  function oyRow(y) {
    return rowOuter(y);
  }
  // moulded hoops, painted as light and shadow
  [0.235, 0.6].forEach((y) => {
    const row = rowOuter(y);
    g.fillStyle = rgba(4, 5, 4, 0.35);
    g.fillRect(0, row - 2, W, 3);
    g.fillStyle = rgba(150, 150, 140, 0.12);
    g.fillRect(0, row + 2, W, 2);
  });

  // 4. rain streaks down the outside from the rim
  for (let i = 0; i < 520; i++) {
    const x = rnd() * W;
    const top = rowOuter(rr(0.3, 0.87));
    const len = rr(20, 220);
    const dark = rnd() < 0.6;
    const col = dark ? rgba(8, 9, 7, rr(0.06, 0.18)) : rgba(160, 160, 150, rr(0.04, 0.1));
    line(x, top, x + rr(-2, 2), Math.max(top - len, 0), rr(1, 3.5), col);
  }

  // 5. grime in the lower third and the foot ring
  gr = g.createLinearGradient(0, 0, 0, rowOuter(0.34));
  gr.addColorStop(0, rgba(14, 12, 8, 0.7));
  gr.addColorStop(1, rgba(14, 12, 8, 0));
  g.fillStyle = gr;
  g.fillRect(0, 0, W, rowOuter(0.34));
  for (let i = 0; i < 90; i++) {
    blob(rnd() * W, rr(0, rowOuter(0.3)), rr(14, 50), 40, 32, 22, rr(0.1, 0.28));
  }
  // splashed ground dust right at the foot
  for (let i = 0; i < 400; i++) {
    dab(rnd() * W, rnd() * 26, rr(2, 9), rr(1, 3), 70, 60, 46, rr(0.1, 0.35), rr(-0.4, 0.4));
  }

  // 6. green algae low down, thickest at the foot and in the grooves
  for (let i = 0; i < 520; i++) {
    const e = Math.pow(rnd(), 2.3); // 0 at foot ... 1 up
    const y = e * rowOuter(0.55);
    const x = rnd() * W;
    const cl = [rr(46, 80), rr(74, 112), rr(28, 48)];
    dab(x, y, rr(4, 24), rr(2, 10), cl[0], cl[1], cl[2], rr(0.07, 0.22), rr(-0.6, 0.6));
  }
  for (let j = 0; j < SIDES; j++) {
    // algae creeping up each groove
    const x = (j / SIDES) * W + (j % 3 === 1 ? 6 : -6);
    const h = rr(40, 150);
    for (let i = 0; i < 14; i++) dab(x + rr(-4, 4), rr(0, h), rr(2, 5), rr(6, 16), 60, 92, 36, rr(0.1, 0.25), 1.5);
  }
  // wet slime streaks
  for (let i = 0; i < 120; i++) {
    const x = rnd() * W, y = rr(8, 130);
    line(x, y, x + rr(-3, 3), y + rr(20, 70), rr(1, 3), rgba(54, 84, 34, rr(0.08, 0.2)));
  }

  // 7. fine grain on everything: lighter and darker specks, 1 to 4 px
  for (let i = 0; i < 110000; i++) {
    const x = rnd() * W, y = rnd() * W, s = 1 + Math.floor(rnd() * 3.4);
    if (rnd() < 0.5) g.fillStyle = rgba(190, 190, 178, rr(0.04, 0.2));
    else g.fillStyle = rgba(0, 0, 0, rr(0.08, 0.3));
    g.fillRect(x, y, s, rnd() < 0.5 ? s : 1);
  }

  // 8. worn edges: the foot ring and the lip scuffed to pale plastic
  const lipLo = rowOuter(0.84), lipHi = rimLipRow;
  for (let i = 0; i < 700; i++) {
    const x = rnd() * W, y = rr(lipLo, lipHi + 8);
    if (rnd() < 0.7) line(x, y, x + rr(2, 22), y + rr(-1, 1), rr(1, 3), rgba(176, 176, 164, rr(0.2, 0.6)));
  }
  for (let i = 0; i < 420; i++) {
    const x = rnd() * W, y = rr(rimLipRow, rimInRow + 1);
    line(x, y, x + rr(2, 26), y + rr(-1, 1), rr(1, 3), (rnd() < 0.7 ? rgba(180, 180, 168, rr(0.25, 0.65)) : rgba(30, 27, 21, rr(0.3, 0.7))));
  }
  for (let i = 0; i < 300; i++) {
    const x = rnd() * W, y = rr(0, rowOuter(0.058));
    line(x, y, x + rr(2, 20), y + rr(-1, 1), rr(1, 2.5), rgba(130, 128, 116, rr(0.15, 0.5)));
  }
  // pale chalk where the sun hits the top
  for (let i = 0; i < 300; i++) {
    const x = rnd() * W, y = rr(rowOuter(0.6), rowOuter(0.88));
    const sun = Math.exp(-Math.pow((x - W * 0.5) / (W * 0.3), 2));
    if (rnd() < sun) dab(x, y, rr(4, 18), rr(2, 8), 150, 150, 140, rr(0.03, 0.09), rr(-1, 1));
  }

  // 9. scratches, mostly low down on the side it was dragged along
  for (let i = 0; i < 260; i++) {
    const low = rnd() < 0.75;
    const x = low ? W * rr(0.6, 0.98) : rnd() * W;
    const y = low ? rr(0, rowOuter(0.4)) : rr(0, rimLipRow);
    const a = rr(-0.5, 0.5), l = rr(6, 40);
    line(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l * 0.5, rr(0.7, 1.6), rgba(180, 180, 170, rr(0.18, 0.5)));
  }

  // 10. a torn, bleached sticker above the hatch (width 0.2 m, height 0.12 m)
  {
    const y0 = rowOuter(0.55), cx = W * 0.5;
    const w = 104, h = 58;
    const x0 = cx - w / 2, ys = y0 - h / 2;
    g.save();
    // canvas rows run foot to rim, so flip the sticker to read upright on the bin
    g.translate(0, 2 * y0);
    g.scale(1, -1);
    g.fillStyle = rgb3(176, 184, 160);
    g.beginPath();
    g.moveTo(x0, ys);
    g.lineTo(x0 + w * 0.8, ys);
    g.lineTo(x0 + w * 0.7, ys + h * 0.18); // torn top right
    g.lineTo(x0 + w, ys + h * 0.12);
    g.lineTo(x0 + w, ys + h * 0.7);
    g.lineTo(x0 + w * 0.86, ys + h * 0.64); // torn bottom right
    g.lineTo(x0 + w * 0.8, ys + h);
    g.lineTo(x0 + w * 0.1, ys + h);
    g.lineTo(x0, ys + h * 0.9);
    g.closePath();
    g.fill();
    g.clip();
    g.fillStyle = rgb3(70, 112, 62);
    g.fillRect(x0, ys, w, h * 0.34);
    // leaf mark
    g.fillStyle = rgb3(206, 214, 190);
    g.beginPath();
    g.ellipse(x0 + 20, ys + h * 0.17, 9, 4.5, -0.6, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = rgb3(206, 214, 190);
    g.font = "bold 11px sans-serif";
    g.fillText("COMPOST", x0 + 34, ys + h * 0.24);
    g.fillStyle = rgb3(88, 100, 80);
    g.font = "7px sans-serif";
    g.fillText("VEG PEELS  LEAVES", x0 + 8, ys + h * 0.56);
    g.fillText("NO MEAT  NO BONES", x0 + 8, ys + h * 0.72);
    g.fillText("KEEP LID ON", x0 + 8, ys + h * 0.88);
    // bleach, grime, peeling edge
    for (let i = 0; i < 90; i++) dab(x0 + rnd() * w, ys + rnd() * h, rr(2, 8), rr(1, 4), 30, 28, 22, rr(0.1, 0.35), rr(-1, 1));
    for (let i = 0; i < 40; i++) dab(x0 + rnd() * w, ys + rnd() * h, rr(3, 10), rr(2, 5), 214, 214, 200, rr(0.1, 0.3), rr(-1, 1));
    g.restore();
    g.save();
    g.translate(0, 2 * y0);
    g.scale(1, -1);
    // glue ghost where the sticker lifted, and a dark edge shadow
    g.fillStyle = rgba(110, 100, 70, 0.3);
    g.fillRect(x0 + w * 0.7, ys + 2, w * 0.3, h * 0.12);
    line(x0, ys + h, x0 + w * 0.8, ys + h + 1, 1.5, rgba(0, 0, 0, 0.5));
    line(x0 + w, ys + h * 0.12, x0 + w, ys + h * 0.7, 1.5, rgba(0, 0, 0, 0.35));
    g.restore();
  }
  function rgb3(r, gg, b) {
    return `rgb(${r},${gg},${b})`;
  }

  // 11. a faded spray tag on the dented side
  {
    const u = (14 / SIDES) * W;
    const y = rowOuter(0.36);
    g.save();
    g.globalAlpha = 0.5;
    g.strokeStyle = rgb3(150, 184, 196);
    g.lineWidth = 6;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(u - 70, y - 10);
    g.bezierCurveTo(u - 50, y + 30, u - 30, y - 40, u - 10, y + 5);
    g.bezierCurveTo(u + 4, y + 30, u + 20, y - 30, u + 40, y + 6);
    g.bezierCurveTo(u + 50, y + 18, u + 62, y - 6, u + 76, y + 16);
    g.stroke();
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(u - 74, y + 32);
    g.quadraticCurveTo(u, y + 52, u + 80, y + 30);
    g.stroke();
    g.restore();
    for (let i = 0; i < 160; i++) dab(u + rr(-90, 90), y + rr(-50, 60), rr(1, 4), rr(1, 4), 150, 184, 196, rr(0.05, 0.2), 0);
    for (let i = 0; i < 70; i++) line(u + rr(-60, 60), y + rr(-24, 40), u + rr(-60, 60), y + rr(-24, 40), 1, rgba(20, 20, 18, 0.35)); // chipped
  }

  // 12. cracks: one from the broken lip, one beside the dent, crazing near the top
  const crack = (x, y, dy, steps, w) => {
    let cx = x, cy = y;
    for (let i = 0; i < steps; i++) {
      const nx = cx + rr(-5, 5), ny = cy + dy * rr(4, 10);
      line(cx, cy, nx, ny, w, rgba(6, 6, 5, 0.85));
      line(cx + 1.5, cy, nx + 1.5, ny, 0.8, rgba(170, 170, 158, 0.4));
      if (rnd() < 0.25) line(nx, ny, nx + rr(-14, 14), ny + dy * rr(2, 8), 1, rgba(6, 6, 5, 0.7));
      cx = nx; cy = ny;
    }
  };
  crack(((-160 + 180) / 360) * W - 4, rimLipRow - 6, -1, 22, 2);
  crack(((-150 + 180) / 360) * W + 10, rimLipRow - 6, -1, 9, 1.4);
  crack((14.6 / SIDES) * W, rowOuter(0.58), -1, 12, 1.6);
  for (let i = 0; i < 60; i++) {
    const x = rnd() * W, y = rr(rowOuter(0.66), rowOuter(0.84));
    line(x, y, x + rr(-18, 18), y + rr(-12, 12), 0.8, rgba(170, 170, 158, 0.16));
  }

  // 13. hatch face: moulded frame, a recess for the grip, chipped and algae-stained
  {
    const xa = (8 / SIDES) * W, xb = (10 / SIDES) * W;
    const ya = rowOuter(0.056), yb = rowOuter(0.3);
    g.strokeStyle = rgba(4, 5, 4, 0.5);
    g.lineWidth = 3;
    g.strokeRect(xa + 5, ya + 5, xb - xa - 10, yb - ya - 10);
    g.strokeStyle = rgba(160, 160, 150, 0.2);
    g.lineWidth = 1.5;
    g.strokeRect(xa + 8, ya + 8, xb - xa - 16, yb - ya - 16);
    for (let i = 0; i < 90; i++) dab(rr(xa, xb), rr(ya, ya + 40) * rnd(), rr(3, 14), rr(2, 6), 60, 96, 36, rr(0.1, 0.3), rr(-1, 1));
    for (let i = 0; i < 60; i++) {
      const x = rr(xa, xb), y = rr(ya, yb);
      line(x, y, x + rr(-12, 12), y + rr(-8, 8), 1, rgba(176, 176, 164, rr(0.15, 0.4)));
    }
  }

  // 14. the inside: grime streaks, tide marks, slime, loose dirt
  for (let i = 0; i < 600; i++) {
    const x = rnd() * W, y = rr(inTopRow, floorEdgeRow);
    const len = rr(20, 160);
    const dark = rnd() < 0.7;
    line(x, y, x + rr(-2, 2), y + len, rr(1, 4), dark ? rgba(2, 2, 1, rr(0.1, 0.3)) : rgba(86, 74, 56, rr(0.05, 0.14)));
  }
  for (let i = 0; i < 100; i++) blob(rnd() * W, rr(inTopRow, floorEdgeRow), rr(14, 60), 60, 52, 38, rr(0.05, 0.16));
  for (let i = 0; i < 140; i++) blob(rnd() * W, rr(inTopRow, inTopRow + 80), rr(14, 40), 130, 130, 120, rr(0.03, 0.08)); // sun-paler under the rim
  for (let i = 0; i < 260; i++) {
    const y = floorEdgeRow - Math.pow(rnd(), 2) * 160;
    dab(rnd() * W, y, rr(5, 26), rr(3, 12), rr(30, 56), rr(52, 82), rr(20, 34), rr(0.08, 0.26), rr(-0.5, 0.5));
  }
  const tide = rowInner(0.2);
  line(0, tide, W, tide + 2, 3, rgba(76, 68, 48, 0.18));
  for (let i = 0; i < 12; i++) {
    const x = rnd() * W;
    line(x, tide, x + rr(-6, 6), tide - rr(10, 40), rr(2, 6), rgba(76, 68, 48, 0.12));
  }
  for (let i = 0; i < 40000; i++) {
    const x = rnd() * W, y = rr(inTopRow - 4, W), s = 1 + Math.floor(rnd() * 3);
    g.fillStyle = rnd() < 0.55 ? rgba(150, 140, 120, rr(0.05, 0.25)) : rgba(0, 0, 0, rr(0.1, 0.35));
    g.fillRect(x, y, s, s);
  }

  // 15. floor: mulch, a few leaves, algae film round the edge
  for (let i = 0; i < 700; i++) {
    const x = rnd() * W, y = rr(floorEdgeRow, W);
    const k = rnd();
    if (k < 0.45) dab(x, y, rr(2, 8), rr(1, 4), 18, 15, 11, rr(0.3, 0.7), rr(-1.5, 1.5));
    else if (k < 0.8) dab(x, y, rr(2, 9), rr(1, 4), rr(60, 92), rr(48, 70), rr(30, 44), rr(0.25, 0.6), rr(-1.5, 1.5));
    else dab(x, y, rr(3, 9), rr(2, 5), rr(40, 62), rr(60, 84), rr(26, 38), rr(0.2, 0.5), rr(-1.5, 1.5));
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

// ---- mesh builder ----------------------------------------------------------------------
class Mesher {
  constructor() {
    this.pos = [];
    this.uv = [];
    this.idx = [];
  }
  v(p, u, vv) {
    this.pos.push(p[0], p[1], p[2]);
    this.uv.push(u, vv);
    return this.pos.length / 3 - 1;
  }
  tri(a, b, c) {
    this.idx.push(a, b, c);
  }
  // flat quad (own vertices); face the normal toward (toward=true) or away from a reference point
  quad(p0, p1, p2, p3, uvs, ref, toward) {
    const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
    const e2 = [p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const c = [
      (p0[0] + p1[0] + p2[0] + p3[0]) / 4 - ref[0],
      (p0[1] + p1[1] + p2[1] + p3[1]) / 4 - ref[1],
      (p0[2] + p1[2] + p2[2] + p3[2]) / 4 - ref[2],
    ];
    let dot = n[0] * c[0] + n[1] * c[1] + n[2] * c[2];
    if (toward) dot = -dot;
    const a = this.v(p0, uvs[0][0], uvs[0][1]);
    const b = this.v(p1, uvs[1][0], uvs[1][1]);
    const cc = this.v(p2, uvs[2][0], uvs[2][1]);
    const d = this.v(p3, uvs[3][0], uvs[3][1]);
    if (dot >= 0) {
      this.tri(a, b, d);
      this.tri(b, cc, d);
    } else {
      this.tri(a, d, b);
      this.tri(b, d, cc);
    }
  }
  triAway(p0, p1, p2, uvp, ref) {
    const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
    const e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const c = [(p0[0] + p1[0] + p2[0]) / 3 - ref[0], (p0[1] + p1[1] + p2[1]) / 3 - ref[1], (p0[2] + p1[2] + p2[2]) / 3 - ref[2]];
    const a = this.v(p0, uvp[0], uvp[1]), b = this.v(p1, uvp[0], uvp[1]), cc = this.v(p2, uvp[0], uvp[1]);
    if (n[0] * c[0] + n[1] * c[1] + n[2] * c[2] >= 0) this.tri(a, b, cc);
    else this.tri(a, cc, b);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}

// ---- the model ---------------------------------------------------------------------------
export default function make(step) {
  const under = step === "under";
  const group = new THREE.Group();
  group.name = "compost bin";

  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0.0 });
  const vOf = (k) => 1 - S[k];
  const vRow = (row) => 1 - row / TEX;

  // ---- the detailed shell's shading: smooth up each strip, a hard edge up each rib
  const STRIPS = [[0, 1], [1, 2], [2, 3, 4, 5, 6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12, 13, 14, 15, 16]];
  const stripN = STRIPS.map((ks) => {
    const N = {};
    for (const k of ks) N[k] = Array.from({ length: SIDES + 1 }, (_, j) => {
      const s = new THREE.Vector3();
      return { s, e: j % 3 === 0 ? new THREE.Vector3() : s };
    });
    const V = (k, j) => new THREE.Vector3(...P(k, j));
    const add = (pts, ns) => {
      const n = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0]));
      for (const v of ns) v.add(n);
    };
    for (let i = 0; i < ks.length - 1; i++) {
      const a = ks[i], b = ks[i + 1];
      for (let j = 0; j < SIDES; j++) {
        add([V(a, j), V(a, j + 1), V(b, j)], [N[a][j].s, N[a][j + 1].e, N[b][j].s]);
        add([V(a, j + 1), V(b, j + 1), V(b, j)], [N[a][j + 1].e, N[b][j + 1].e, N[b][j].s]);
      }
    }
    // the seam at the back reads as one column
    for (const k of ks) {
      const first = N[k][0].s, last = N[k][SIDES].e, sum = first.clone().add(last);
      if (N[k][0].s === N[k][0].e) { first.copy(sum); last.copy(sum); }
    }
    return N;
  });
  // shading of ring k (strip s) at angle d, taken from the left (side "e") or the right (side "s")
  function shade(s, k, d, side) {
    const f = (d + 180) / 20, j = Math.round(f);
    if (Math.abs(f - j) < 1e-4) return stripN[s][k][j][side].clone().normalize();
    const i = Math.floor(f), t = f - i;
    return stripN[s][k][i].s.clone().normalize().lerp(stripN[s][k][i + 1].e.clone().normalize(), t).normalize();
  }
  const INSET = 0.955, TOPSET = 0.97;
  // a point of ring k at angle d: the detailed model's own shape there
  function at(k, d) {
    const f = (d + 180) / 20, j = Math.round(f);
    let p;
    if (Math.abs(f - j) < 1e-4) p = P(k, j);
    else {
      const th = d * DEG;
      const [r, y] = shaped(k, 1, th); // between the ribs
      p = [r * Math.sin(th), y, r * Math.cos(th)];
    }
    const by = (m) => [p[0] * m, p[1], p[2] * m];
    // at the bottom of the split the wall meets the lip itself: 5 mm lower, one sliver less
    if (k === 7 && d === -160) return at(8, d);
    // the top of the wall keeps more of its ribs, so they hold their line with no ring between
    if (k === 7) return by(1 + (Math.abs(f - j) < 1e-4 && j % 3 === 0 ? 0.005 : 0.004) / Math.hypot(p[0], p[2]));
    // inside, the wall stands a little further in, clear of the outer wall's flats
    if (k === 10) return by(TOPSET);
    if (k === 13 && Math.abs(d) > 20) return by(INSET);
    return p;
  }

  // ---- body ------------------------------------------------------------------------------
  const pos = [], uv = [], nor = [], idx = [];
  function vert(p, u, v, n) {
    pos.push(...p); uv.push(u, v); nor.push(n.x, n.y, n.z);
    return pos.length / 3 - 1;
  }
  // a ring of corners at these angles; on a rib each has a copy for each side, as in the detailed model
  const ring = (deg, k, s) => deg.map((d) => {
    const p = at(k, d), u = (d + 180) / 360;
    const a = shade(s, k, d, "s"), b = shade(s, k, d, "e");
    const vs = vert(p, u, vOf(k), a);
    return { d, p, s: vs, e: a.distanceTo(b) < 1e-4 ? vs : vert(p, u, vOf(k), b) };
  });
  // joins two rings with different column counts, winding as the detailed bands; "skip" leaves the opening
  function zip(a, b, skip, list, flip = []) {
    let i = 0, j = 0;
    const put = (t) => {
      if (skip && t.every((v) => v.d >= -20 && v.d <= 20)) return;
      if (list) { list.push(t); return; }
      emit(t);
    };
    while (i < a.length - 1 || j < b.length - 1) {
      // where both rings have the next column, "flip" says which way the diagonal runs
      const tie = i < a.length - 1 && j < b.length - 1 && a[i + 1].d === b[j + 1].d && flip.includes(a[i + 1].d);
      if (j === b.length - 1 || (i < a.length - 1 && a[i + 1].d <= b[j + 1].d && !tie)) { put([a[i], a[i + 1], b[j]]); i++; }
      else { put([a[i], b[j + 1], b[j]]); j++; }
    }
  }
  function emit(t) {
    // (corners that have met leave nothing to draw)
    for (let i = 0; i < 3; i++) if (t[i].p && t[(i + 1) % 3].p && t[i].p.every((x, k) => Math.abs(x - t[(i + 1) % 3].p[k]) < 1e-6)) return;
    const lo = Math.min(...t.map((v) => v.d)), hi = Math.max(...t.map((v) => v.d));
    idx.push(...t.map((v) => (v.d === hi && v.d !== lo ? v.e : v.s)));
  }
  // zips a band, then splits it at extra corners on single columns: "extras" is [angle, ring, strip] each
  function zipWith(a, b, extras, flip = []) {
    let list = [];
    zip(a, b, false, list, flip);
    for (const [d, k, s] of extras) {
      const lo = a.find((v) => v.d === d), hi = b.find((v) => v.d === d);
      const c = vert(at(k, d), (d + 180) / 360, vOf(k), shade(s, k, d, "s"));
      const mid = { d, s: c, e: c };
      const next = [];
      for (const t of list) {
        if (lo && hi) {
          // only the triangles on the upright edge are split
          if (t.includes(lo) && t.includes(hi)) next.push(t.map((v) => (v === hi ? mid : v)), t.map((v) => (v === lo ? mid : v)));
          else next.push(t);
        } else next.push(t.map((v) => (v === (lo || hi) ? mid : v)));
      }
      if (!(lo && hi)) {
        // only one ring has this column: fill from its two neighbours to the new corner
        const own = lo || hi, ringOf = lo ? a : b, i = ringOf.indexOf(own);
        if (lo) next.push([ringOf[i - 1], own, mid], [own, ringOf[i + 1], mid]);
        else next.push([mid, own, ringOf[i - 1]], [mid, ringOf[i + 1], own]);
      }
      list = next;
    }
    list.forEach(emit);
  }
  const even = (n) => Array.from({ length: n + 1 }, (_, c) => (360 / n) * c - 180);

  // the foot: round, no ribs; the hatch's sill needs -20, 0 and 20
  const side = (from, to, n) => Array.from({ length: n }, (_, c) => from + ((to - from) * c) / n);
  // corners under every rib, so the rib edges run straight down into the foot
  const FOOT = under ? [-180, -150, -120, -90, -60, -20, 0, 20, 60, 90, 120, 150, 180]
    : [-180, -150, -120, -100, -80, -60, -40, -20, 0, 20, 40, 60, 80, 100, 120, 150, 180];
  // the wall: a corner on each of the six ribs, the hatch's edges, the split, the dent
  const WALL = [-180, -160, -140, -120, -90, -60, -40, -20, 0, 20, 40, 60, 100, 120, 150, 180];
  // the rim: the three corners of the V, the rest even
  const LIP = [-180, -160, ...side(-140, 180, under ? 10 : 13), 180];

  const F0 = ring(FOOT, 0, 0), F1a = ring(FOOT, 1, 0);
  zip(F0, F1a);
  const F1b = ring(FOOT, 1, 1), F2a = ring(FOOT, 2, 1);
  zip(F1b, F2a);
  const F2 = ring(FOOT, 2, 2), W4 = ring(WALL, 4, 2), W7 = ring(WALL, 7, 2);
  zip(F2, W4, true);
  // the dent, and the bulge the split pushes out below it
  zipWith(W4, W7, [[100, 5, 2], [120, 5, 2], [-160, 6, 2]], [-140, 100, 120]);
  const U7 = ring(WALL, 7, 3), L8 = ring(LIP, 8, 3);
  zip(U7, L8);
  zip(ring(LIP, 8, 4), ring(LIP, 9, 4));
  zip(ring(LIP, 9, 5), ring(LIP, 10, 5));
  // inside: one band from the rim to the opening's height, one more down to the soil
  const I10 = ring(LIP, 10, 7 - 1);
  const I13 = ring(WALL, 13, 7);
  zipWith(I10, I13, [[100, 12, 7], [120, 12, 7]]);
  const I16 = ring(WALL, 16, 7);
  zip(I13, I16, true);

  // ---- the cut edge of the wall round the opening
  {
    const centre = [0, 0.178, 0.34];
    const patch = [[0.2, vRow(850)], [0.25, vRow(850)], [0.25, vRow(800)], [0.2, vRow(800)]];
    const pick = (list, d) => list.find((v) => v.d === d).p;
    function quad(p0, p1, p2, p3) {
      const q = [p0, p1, p2, p3].map((p) => new THREE.Vector3(...p));
      const n = q[1].clone().sub(q[0]).cross(q[3].clone().sub(q[0])).normalize();
      const c = q[0].clone().add(q[1]).add(q[2]).add(q[3]).divideScalar(4);
      const out = n.dot(new THREE.Vector3(...centre).sub(c)) >= 0;
      if (!out) n.negate();
      const v = [p0, p1, p2, p3].map((p, i) => vert(p, patch[i][0], patch[i][1], n));
      if (out) idx.push(v[0], v[1], v[3], v[1], v[2], v[3]);
      else idx.push(v[0], v[3], v[1], v[1], v[3], v[2]);
    }
    for (const d of [-20, 20]) quad(pick(F2, d), pick(W4, d), pick(I13, d), pick(I16, d)); // sides
    for (const [a, b] of [[-20, 0], [0, 20]]) {
      quad(pick(W4, a), pick(W4, b), pick(I13, b), pick(I13, a)); // head
      quad(pick(F2, a), pick(F2, b), pick(I16, b), pick(I16, a)); // sill, sloping down to the soil
    }
  }
  // ---- the soil: a flat fan, so its round picture lies as it did
  {
    const up = new THREE.Vector3(0, 1, 0), at16 = I16.slice(0, -1);
    const rim = I16.map((c) => vert(c.p, (c.d + 180) / 360, vOf(16), up));
    for (let j = 0; j < at16.length; j++) {
      const ctr = vert([0, FLOOR_Y, 0], (I16[j].d + I16[j + 1].d + 360) / 720, 1 - SC, up);
      idx.push(rim[j], rim[j + 1], ctr);
    }
  }
  {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const body = new THREE.Mesh(geo, mat);
    body.name = "body";
    group.add(body);
  }

  // ---- hatch ("lid"): a door hinged on the right edge of the opening, hanging open, its top corner bent
  {
    const L = new Mesher();
    const o = P(2, 10);
    const ox = o[0], oy = 0.056, oz = o[2];
    const F = [];
    for (let c = 0; c < 3; c++) F.push([P(2, 8 + c), P(4, 8 + c)]);
    F[0][0] = [F[0][0][0] + 0.004, F[0][0][1] + 0.01, F[0][0][2] + 0.03]; // torn off its hinge
    F[0][1] = [F[0][1][0] + 0.03, F[0][1][1] - 0.04, F[0][1][2] - 0.025]; // bent top corner
    const inward = (p, t) => {
      const r = Math.hypot(p[0], p[2]);
      return [p[0] * (r - t) / r, p[1], p[2] * (r - t) / r];
    };
    const B = F.map((col) => col.map((p) => inward(p, 0.014)));
    const rel = (p) => [-(p[0] - ox), p[1] - oy, -(p[2] - oz)];
    const all = [...F.flat(), ...B.flat()];
    const mean = (i) => all.reduce((t, p) => t + p[i], 0) / all.length;
    const centre = rel([mean(0), mean(1), mean(2)]);
    const uvF = (c, k) => [(8 + c) / SIDES, vRow(rowOuter(k === 0 ? 0.056 : 0.3))];
    const uvB = (c, k) => [0.4 + c * 0.04, vRow(700 + k * 50)];
    for (let c = 0; c < 2; c++) {
      L.quad(rel(F[c][0]), rel(F[c + 1][0]), rel(F[c + 1][1]), rel(F[c][1]), [uvF(c, 0), uvF(c + 1, 0), uvF(c + 1, 1), uvF(c, 1)], centre, false);
      L.quad(rel(B[c][0]), rel(B[c + 1][0]), rel(B[c + 1][1]), rel(B[c][1]), [uvB(c, 0), uvB(c + 1, 0), uvB(c + 1, 1), uvB(c, 1)], centre, false);
    }
    const worn = [0.62, vRow(rowOuter(0.38))];
    const e4 = [worn, worn, worn, worn];
    for (let c = 0; c < 2; c++) {
      L.quad(rel(F[c][1]), rel(F[c + 1][1]), rel(B[c + 1][1]), rel(B[c][1]), e4, centre, false);
      L.quad(rel(F[c][0]), rel(F[c + 1][0]), rel(B[c + 1][0]), rel(B[c][0]), e4, centre, false);
    }
    L.quad(rel(F[0][0]), rel(F[0][1]), rel(B[0][1]), rel(B[0][0]), e4, centre, false);
    L.quad(rel(F[2][0]), rel(F[2][1]), rel(B[2][1]), rel(B[2][0]), e4, centre, false);
    // pull grip near the free edge: a box without the face against the door
    const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    const gp = rel(lerp(lerp(F[0][0], F[0][1], 0.62), lerp(F[1][0], F[1][1], 0.62), 0.45));
    {
      const hx = 0.015, hy = 0.05, hz = 0.013, co = Math.cos(10 * DEG), si = Math.sin(10 * DEG);
      const pt = (x, y, z) => [gp[0] + x * co + z * si, gp[1] + y, gp[2] - 0.012 - x * si + z * co];
      const c = [
        pt(-hx, -hy, -hz), pt(hx, -hy, -hz), pt(hx, hy, -hz), pt(-hx, hy, -hz),
        pt(-hx, -hy, hz), pt(hx, -hy, hz), pt(hx, hy, hz), pt(-hx, hy, hz),
      ];
      const mid = [gp[0], gp[1], gp[2] - 0.012];
      [[0, 1, 2, 3], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]].forEach((f) =>
        L.quad(c[f[0]], c[f[1]], c[f[2]], c[f[3]], e4, mid, false));
    }
    // hinge barrels on the hinge line, three-sided: a whole one low down, a snapped stub above
    const barrel = (y0, y1) => {
      const rad = 0.0138;
      const ring3 = (y) => [0, 1, 2].map((i) => [Math.cos((i / 3) * Math.PI * 2 + 0.35) * rad - 0.003, y, Math.sin((i / 3) * Math.PI * 2 + 0.35) * rad - 0.003]);
      const a = ring3(y0), b = ring3(y1);
      const mid = [-0.003, (y0 + y1) / 2, -0.003];
      for (let i = 0; i < 3; i++) {
        const i2 = (i + 1) % 3;
        L.quad(a[i], a[i2], b[i2], b[i], e4, mid, false);
      }
      L.triAway(a[0], a[1], a[2], worn, [-0.003, y0 - 0.1, -0.003]);
      L.triAway(b[0], b[1], b[2], worn, [-0.003, y1 + 0.1, -0.003]);
    };
    barrel(0.008, 0.06);
    barrel(0.2, 0.225);

    const lid = new THREE.Mesh(L.geometry(), mat);
    lid.name = "lid";
    lid.position.set(ox, oy, oz);
    lid.rotation.order = "YXZ";
    lid.rotation.set(0, Math.PI + 1.75, -0.1);
    group.add(lid);
  }

  return group;
}
