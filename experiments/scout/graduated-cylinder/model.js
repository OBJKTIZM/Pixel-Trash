import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// A 100 ml graduated cylinder: glass tube in a six-sided blue plastic foot, as found.
// Worked in millimetres, scaled to metres at the end. θ = 0 is the front (+Z), 270 is -X (the spout is by it, a little toward the front).

const MM = 0.001, TAU = Math.PI * 2;
const rad = d => d * Math.PI / 180;

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const between = (a, b) => a + (b - a) * rnd();

// ---------- shapes ----------
const at = (r, y, t) => [r * Math.sin(rad(t)), y, r * Math.cos(rad(t))];

// Tube: one wall, a flared lip, a soft spout pulled out to the left and a big bite out of the front right.
const TUBE_R = 15, FLOOR = 48, S0 = 36, S1 = 253;
const COLS = [180, 202.5, 225, 247.5, 258.75, 270, 281.25, 292.5, 303.75, 315, 337.5, 360, 371, 390, 405, 427.5, 450, 472.5, 495, 517.5, 540];
const BITE = [0, 11, 30, 45, 67.5, 90];
const RIM = {                       // θ : [rim height, rim radius]
  258.75: [250, 17.9], 270: [250, 19.8], 281.25: [249.4, 23], 292.5: [250, 19.8], 303.75: [250, 17.9],
  11: [238.5, 17.3], 30: [233.5, 17], 45: [242.5, 17.7], 67.5: [234, 17],
};
const rimAt = t => RIM[t] || [250, 18.2];
function tubeColumn(t) {
  const [top, R] = rimAt(t);
  const spout = R - 18.2;
  const out = Math.max(0, spout);
  const y1 = Math.min(238 - out * 1.3, top - 5), y2 = Math.min(245 - out * 0.5, top - 2.2);
  return [
    { r: TUBE_R, y: S0, s: S0 },
    { r: TUBE_R, y: y1, s: y1 },
    { r: TUBE_R + 1 + out * 0.6, y: y2, s: y2 },
    { r: R, y: top, s: top },
    { r: R - 1.7, y: top - 0.6, s: top + 3 },   // the wall's thickness at the rim
  ];
}

// Foot: a hexagon plinth that swells into a round collar.
const FOOT = [ // y, corner radius, how round
  [0, 31.5, 0], [1.8, 34, 0], [8, 33.6, 0], [10.8, 30.6, 0.08], [17, 24, 0.55],
  [26, 20.3, 1], [36, 19.8, 1], [39.3, 21.3, 1], [41, 15.1, 1],
];
const FOOT_S = [0];
for (let i = 1; i < FOOT.length; i++)
  FOOT_S.push(FOOT_S[i - 1] + Math.hypot(FOOT[i][0] - FOOT[i - 1][0], FOOT[i][1] - FOOT[i - 1][1]));
const S_MAX = FOOT_S[FOOT_S.length - 1];
const hexFactor = t => (((t % 60) + 60) % 60 === 30 ? 1 : Math.cos(rad(30)));
function footPoint(i, t) {
  let [y, R, b] = FOOT[i];
  let r = R * (hexFactor(t) * (1 - b) + b);
  if (((t % 360) + 360) % 360 === 30) {       // a corner knocked off, front right
    if (i === 1) r -= 3.2;
    if (i === 2) { r -= 7; y -= 1.6; }
    if (i === 3) { r -= 1.5; y -= 0.8; }
  }
  return at(r, y, t);
}

// ---------- texture ----------
const canvas = document.createElement("canvas");
canvas.width = canvas.height = 512;
const g = canvas.getContext("2d");
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function dab(x, y, rx, ry, c, a, rot = 0) {
  g.fillStyle = rgba(c, a);
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill();
}
function soft(x, y, rx, ry, c, a) {
  g.save(); g.translate(x, y); g.scale(1, ry / rx);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  gr.addColorStop(0, rgba(c, a)); gr.addColorStop(0.55, rgba(c, a * 0.6)); gr.addColorStop(1, rgba(c, 0));
  g.fillStyle = gr; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore();
}
function line(pts, c, a, w) {
  g.strokeStyle = rgba(c, a); g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
}
function region(x, y, w, h, draw) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); draw(); g.restore();
}

// Glass wall: x 0..160 round the tube, height S0..S1 up the canvas.
const GW = 160;
const gx = t => ((((t - 180) % 360) + 360) % 360) / 360 * GW;
const gy = h => 512 - (h - S0) / (S1 - S0) * 512;
const wrap = f => { f(-GW); f(0); f(GW); };

region(0, 0, GW, 512, () => {
  g.fillStyle = "rgba(192,204,194,0.15)"; g.fillRect(0, 0, GW, 512);
  // cloud
  for (let i = 0; i < 90; i++) {
    const x = rnd() * GW, h = 40 + Math.pow(rnd(), 1.3) * 200, rx = between(8, 26), ry = between(12, 45), a = between(0.03, 0.10);
    wrap(o => soft(x + o, gy(h), rx, ry, [205, 204, 188], a));
  }
  for (let i = 0; i < 46; i++) {
    const x = rnd() * GW, h = between(105, 236), rx = between(5, 17), ry = between(7, 30);
    const c = i % 3 ? [222, 222, 208] : [150, 142, 108], a = between(0.09, 0.2);
    wrap(o => soft(x + o, gy(h), rx, ry, c, a));
  }
  // thick bottom
  g.fillStyle = "rgba(92,116,98,0.45)"; g.fillRect(0, gy(FLOOR), GW, 512 - gy(FLOOR));
  g.fillStyle = "rgba(60,82,66,0.5)"; g.fillRect(0, gy(FLOOR) - 1, GW, 3);
  g.fillStyle = "rgba(205,224,208,0.35)"; g.fillRect(0, gy(FLOOR - 4), GW, 3);
  // green algae film, bottom third, ragged and uneven round the tube
  const top = t => 103 + 3 * Math.sin(rad(t) + 1) + 1.6 * Math.sin(rad(t) * 3) + 0.5 * Math.sin(rad(t) * 7);
  const thick = t => 0.72 + 0.28 * Math.sin(rad(t) + 2.4) + 0.14 * Math.sin(rad(t) * 3);
  for (let x = 0; x < GW; x += 4) {
    const t = 180 + x / GW * 360;
    const gr = g.createLinearGradient(0, gy(top(t)), 0, gy(FLOOR));
    const k = thick(t);
    gr.addColorStop(0, rgba([112, 128, 48], 0.22 * k)); gr.addColorStop(0.45, rgba([98, 120, 40], 0.24 * k));
    gr.addColorStop(1, rgba([60, 78, 26], 0.62 * k));
    g.fillStyle = gr; g.fillRect(x, gy(top(t)), 4, gy(FLOOR) - gy(top(t)));
  }
  const greens = [[76, 104, 34], [104, 130, 44], [56, 80, 28], [128, 134, 58], [92, 84, 38]];
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * GW, t = 180 + x / GW * 360, k = Math.pow(rnd(), 1.8);
    const h = FLOOR + k * (top(t) - FLOOR);
    const c = greens[rnd() * greens.length | 0], r = between(0.8, 3.2), a = between(0.08, 0.3) * thick(t);
    wrap(o => dab(x + o, gy(h), r, r * between(0.7, 1.7), c, a));
  }
  // where it stood: tide rings
  [[0, 0.55, 1.9], [-15, 0.3, 1.4], [-31, 0.3, 2.2]].forEach(([dh, a, r]) => {
    for (let x = 0; x < GW; x += 1.2) {
      const t = 180 + x / GW * 360;
      const h = top(t) + dh + Math.sin(x * 0.11 + dh) * 0.5 + between(-0.6, 0.6);
      dab(x, gy(h), r, r * between(0.5, 1), [78, 82, 32], a * between(0.3, 1));
      if (dh === 0) dab(x, gy(h + 1.6), 1.6, 1, [190, 186, 140], 0.25 * rnd());
    }
  });
  // fainter rings higher up, from older fillings
  [[152, 0.3], [187, 0.2]].forEach(([h0, a]) => {
    for (let x = 0; x < GW; x += 1.3) {
      const t = 180 + x / GW * 360;
      if (Math.sin(rad(t) * 2 + h0) > -0.6)
        dab(x, gy(h0 + 1.5 * Math.sin(rad(t) + h0) + between(-0.6, 0.6)), 2.2, between(1.2, 2.8), [134, 122, 78], a * between(0.2, 1));
    }
    wrap(o => soft(40 + o + h0, gy(h0 - 5), 30, 12, [160, 148, 100], a * 0.35));
  });
  // dried runs down the inside
  for (let i = 0; i < 16; i++) {
    let x = rnd() * GW, h = between(130, 236);
    const len = between(20, 80), c = rnd() < 0.5 ? [140, 130, 90] : [215, 214, 196], w = between(1, 2.6);
    for (let d = 0; d < len; d += 2.5) {
      x += between(-0.5, 0.5);
      dab(x, gy(h - d), w * (0.6 + 0.4 * d / len), 3.5, c, 0.13 * (0.35 + d / len));
    }
    dab(x, gy(h - len), w * 1.3, w * 1.6, c, 0.3);
  }
  // dust haze under the lip and at the collar
  for (let i = 0; i < 60; i++) {
    const x = rnd() * GW, low = i < 30;
    wrap(o => soft(x + o, gy(low ? between(41, 54) : between(228, 240)), between(7, 18), between(4, 10), low ? [112, 104, 72] : [178, 168, 140], between(0.08, 0.2)));
  }
  // a wiped patch and fingerprints in the dust
  for (let i = 0; i < 4; i++) line([[gx(-60) + i * 5, gy(158 + i * 2)], [gx(-30) + i * 5, gy(184 + i * 2)]], [225, 230, 215], 0.09, 4);
  [[318, 142], [330, 133], [40, 196]].forEach(([t, h]) => {
    for (let k = 1; k <= 4; k++) {
      g.strokeStyle = "rgba(208,200,170,0.22)"; g.lineWidth = 1;
      g.beginPath(); g.ellipse(gx(t), gy(h), k * 2.1, k * 3, 0.35, between(0, 2), between(4, 6.2)); g.stroke();
    }
  });
  // soft glints, fading out at both ends
  [[322, 6, 0.42, 52, 232], [333, 2, 0.28, 70, 215], [42, 3.5, 0.3, 100, 236], [140, 7, 0.22, 60, 225], [225, 4, 0.2, 90, 220]].forEach(([t, w, a, h0, h1]) => {
    soft(gx(t), gy((h0 + h1) / 2), w, (gy(h0) - gy(h1)) / 2, [242, 248, 240], a);
  });
  // lip: thicker glass, nearly clean
  const lg = g.createLinearGradient(0, gy(241), 0, gy(248));
  lg.addColorStop(0, "rgba(110,134,118,0)"); lg.addColorStop(1, "rgba(108,134,118,0.30)");
  g.fillStyle = lg; g.fillRect(0, gy(248), GW, gy(241) - gy(248));
  // the lip following its heights, and a crack running down from the break
  const rimPts = COLS.map(t => [gx(t === 540 ? 539.9 : t), gy(rimAt(t % 360)[0])]);
  line(rimPts, [90, 116, 102], 0.45, 5);
  const br = BITE.map(t => [gx(t), gy(rimAt(t)[0])]);
  line(br, [222, 240, 228], 0.95, 3.4);
  const crack = [[67.5, 234], [71, 224], [66, 216], [74, 207], [72, 197], [78, 188]].map(([t, h]) => [gx(t), gy(h)]);
  const branch = [crack[2], [gx(58), gy(210)], [gx(55), gy(202)]];
  [crack, branch].forEach(c => {
    line(c.map(p => [p[0] + 1, p[1]]), [48, 66, 56], 0.6, 0.9);
    line(c, [232, 246, 236], 0.9, 1);
  });
});

// Printed scale: x 160..300 is the front quarter of the tube, heights 58..228.
const my = h => 512 - (h - 58) / 170 * 512;
const mx = a => 160 + (a + 45) / 90 * 140;
const WIDE = (140 / (TUBE_R * Math.PI / 2)) / (512 / 170);    // keeps the lettering in proportion
region(160, 0, 140, 512, () => {
  const ink = [30, 66, 152];
  const hAt = ml => FLOOR + ml * 1.67;
  const word = (text, x, y, size, align) => {
    g.save(); g.translate(x, y); g.scale(WIDE * 0.9, 1);
    g.fillStyle = rgba(ink, 1); g.font = `bold ${size}px Arial, sans-serif`;
    g.textBaseline = "middle"; g.textAlign = align; g.fillText(text, 0, 0); g.restore();
  };
  for (let ml = 10; ml <= 100; ml += 2) {
    const ten = ml % 10 === 0, five = ml % 10 === 4;
    const h = five ? hAt(ml + 1) : hAt(ml);
    line([[mx(ten ? -29 : five ? -22 : -15), my(h)], [mx(2), my(h)]], ink, 1, ten ? 3.6 : 2.6);
    if (ten) word(String(ml), mx(6), my(h) + 0.5, 18, "left");
  }
  word("ORRIN", mx(0), my(225.3), 14, "center");
  word("100 ml", mx(0), my(220.3), 14, "center");
  // worn thin in soft patches
  g.globalCompositeOperation = "destination-out";
  [[-18, 92, 24, 40], [20, 143, 20, 26], [-4, 178, 18, 18], [-26, 66, 22, 18], [30, 205, 14, 22]].forEach(([a, h, rx, ry]) => {
    soft(mx(a), my(h), rx, ry, [0, 0, 0], 0.95);
    for (let i = 0; i < 7; i++) soft(mx(a) + between(-rx, rx), my(h) + between(-ry, ry), between(6, 12), between(5, 10), [0, 0, 0], between(0.35, 0.7));
  });
  for (let i = 0; i < 70; i++) soft(between(160, 300), rnd() * 512, between(4, 10), between(4, 10), [0, 0, 0], between(0.2, 0.55));
  g.globalCompositeOperation = "source-over";
});

// The wall's thickness at the rim: plain pale glass, worn lip above and fresh break below.
region(300, 110, 60, 402, () => {
  g.fillStyle = "rgba(196,222,206,0.62)"; g.fillRect(300, 110, 60, 100);
  g.fillStyle = "rgba(214,236,222,0.88)"; g.fillRect(300, 210, 60, 302);
});

// Crust in the bottom: x 300..360.
region(300, 0, 60, 110, () => {
  g.fillStyle = "rgb(70,76,32)"; g.fillRect(300, 0, 60, 110);
  for (let i = 0; i < 90; i++) soft(between(300, 360), rnd() * 110, between(3, 10), between(3, 9), [[120, 128, 48], [42, 50, 20], [112, 86, 40], [150, 150, 92]][i % 4], 0.6);
  for (let i = 0; i < 700; i++) dab(between(300, 360), rnd() * 110, between(0.5, 1.6), between(0.5, 1.6), rnd() < 0.5 ? [160, 164, 100] : [30, 34, 14], between(0.3, 0.8));
  for (let i = 0; i < 14; i++) {
    let x = between(302, 356), y = between(4, 104);
    const p = [[x, y]];
    for (let k = 0; k < 3; k++) p.push([x += between(-7, 7), y += between(-7, 7)]);
    line(p, [24, 26, 10], 0.8, 1);
  }
});

// Foot: x 360..512 up the profile (bottom edge to collar top), y 0..512 round it.
const FX = 362, FW = 148;
const fx = s => FX + s / S_MAX * FW;
const fy = t => ((((t - 180) % 360) + 360) % 360) / 360 * 512;
region(360, 0, 152, 512, () => {
  const base = g.createLinearGradient(FX, 0, FX + FW, 0);
  base.addColorStop(0, "rgb(30,62,112)"); base.addColorStop(0.3, "rgb(40,88,148)");
  base.addColorStop(0.7, "rgb(56,112,172)"); base.addColorStop(1, "rgb(78,128,178)");
  g.fillStyle = base; g.fillRect(360, 0, 152, 512);
  // broad fade, chalk and dirt
  for (let i = 0; i < 150; i++) {
    const x = between(360, 512), y = rnd() * 512, pale = rnd() < 0.55;
    const rx = between(6, 24), ry = between(8, 34), a = between(0.12, 0.38);
    [-512, 0, 512].forEach(o => soft(x, y + o, rx, ry, pale ? [132, 166, 198] : [34, 52, 72], a));
  }
  // grain
  for (let i = 0; i < 6500; i++)
    dab(between(360, 512), rnd() * 512, between(0.5, 1.6), between(0.5, 1.6), rnd() < 0.5 ? [140, 174, 206] : [18, 38, 70], between(0.18, 0.45));
  // grime: low down, in the groove above the plinth, round the collar
  const muck = [[62, 56, 36], [44, 42, 28], [84, 74, 46], [58, 72, 34]];
  const grime = (s, spread, n, a, green = false) => {
    for (let i = 0; i < n; i++) {
      const c = green && rnd() < 0.55 ? [76, 98, 36] : muck[rnd() * muck.length | 0];
      dab(fx(s + between(-spread, spread) * rnd()), rnd() * 512, between(0.8, 3.2), between(1, 4.5), c, between(a * 0.4, a));
    }
  };
  grime(1, 7, 520, 0.6);
  grime(FOOT_S[3] + 1.5, 4, 380, 0.55);
  grime(FOOT_S[5], 5, 280, 0.45);
  grime(S_MAX - 1.5, 4, 460, 0.8, true);
  for (let i = 0; i < 36; i++) soft(fx(between(0, 11)), rnd() * 512, between(8, 16), between(8, 26), [50, 46, 30], between(0.2, 0.45));
  // lime left where drips dried: ragged pale tide marks
  [[FOOT_S[2] - 2.5, 0.4]].forEach(([s, a]) => {
    for (let y = 0; y < 512; y += 2) {
      const w = Math.sin(y * 0.037) + Math.sin(y * 0.11);
      if (w > -0.6) dab(fx(s + w * 1.3 + between(-0.5, 0.5)), y, between(0.7, 2), between(1.2, 3), [164, 180, 180], a * between(0.3, 1));
    }
  });
  // runs from the collar down
  for (let i = 0; i < 44; i++) {
    let y = rnd() * 512;
    const s0 = i % 3 ? FOOT_S[7] : FOOT_S[5], len = between(8, 30), w = between(0.8, 2.4);
    const c = i % 4 === 0 ? [182, 196, 198] : [52, 54, 30];
    for (let d = 0; d < len; d += 1.4) {
      y += between(-0.6, 0.6);
      dab(fx(s0 - d), y, 3, w * (1 - 0.6 * d / len), c, 0.34 * (1 - d / len * 0.7));
    }
  }
  // worn edges, broken bands of pale chalky plastic
  const pale = () => rnd() < 0.2 ? [176, 198, 214] : [112, 154, 194];
  [FOOT_S[1], FOOT_S[3], FOOT_S[7]].forEach((s, k) => {
    for (let y = 0; y < 512; y += 2.2)
      if (Math.sin(y * 0.061 + k * 2) + Math.sin(y * 0.023 + k) > -0.55)
        dab(fx(s + between(-0.9, 0.9)), y, between(0.9, 2.6), between(1.5, 4), pale(), between(0.35, 0.85));
  });
  [30, 90, 150, 210, 270, 330].forEach(t => {
    for (let s = 0; s < FOOT_S[4]; s += 0.8)
      if (rnd() < 0.85) dab(fx(s), fy(t) + between(-3.5, 3.5), between(1.2, 3), between(1, 4), pale(), between(0.4, 0.9));
  });
  // the knocked corner: fresh break in the plastic, gone dirty
  for (let i = 0; i < 110; i++) dab(fx(between(1.5, FOOT_S[3] - 0.5)), fy(30) + between(-17, 17) * rnd(), between(1.5, 4), between(1.5, 4), rnd() < 0.7 ? [132, 170, 204] : [84, 108, 130], 0.85);
  line([[fx(2), fy(30) - 15], [fx(7), fy(30) - 9], [fx(13), fy(30) - 2], [fx(9), fy(30) + 8], [fx(3), fy(30) + 16]], [184, 206, 222], 0.9, 1.4);
  // scratches and scuffs
  for (let i = 0; i < 170; i++) {
    const s = Math.pow(rnd(), 1.6) * (S_MAX - 6), x = fx(s), y = rnd() * 512, a = between(-1.5, 1.5), l = between(3, 13);
    line([[x, y], [x + Math.sin(a) * l * 0.5, y + Math.cos(a) * l]], rnd() < 0.8 ? [184, 208, 228] : [14, 26, 48], between(0.35, 0.8), between(0.6, 1.2));
  }
  // crazing
  [[0, 24], [52, 16], [318, 27], [210, 12], [100, 22]].forEach(([t, s]) => {
    for (let k = 0; k < 6; k++) {
      let x = fx(s) + between(-9, 9), y = fy(t) + between(-18, 18);
      const p = [[x, y]];
      for (let j = 0; j < 4; j++) p.push([x += between(-5, 5), y += between(-6, 6)]);
      line(p, [12, 26, 48], 0.7, 0.9);
      line(p.map(q => [q[0] + 1, q[1]]), [176, 204, 224], 0.35, 0.8);
    }
  });
});

const texture = new THREE.CanvasTexture(canvas);
texture.colorSpace = THREE.SRGBColorSpace;
texture.anisotropy = 8;
const uv = (px, py) => [px / 512, 1 - py / 512];

// ---------- geometry ----------
function build(tris) {   // tris: [[point, uv], x3]
  const p = [], t = [];
  for (const tri of tris) for (const [q, w] of tri) { p.push(q[0] * MM, q[1] * MM, q[2] * MM); t.push(...w); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(t, 2));
  geo.computeVertexNormals();
  return toCreasedNormals(geo, rad(42));
}
const quad = (out, a, b, c, d) => out.push([a, b, c], [a, c, d]);

export default function make() {
  const group = new THREE.Group();
  group.name = "graduated cylinder";
  const add = (name, tris, mat) => {
    const m = new THREE.Mesh(build(tris), mat);
    m.name = name; m.castShadow = m.receiveShadow = true;
    group.add(m); return m;
  };

  // foot
  const foot = [];
  const footV = (i, t) => [footPoint(i, t), uv(fx(FOOT_S[i]), (t - 180) / 360 * 512)];
  for (let i = 0; i < FOOT.length - 1; i++)
    for (let t = 180; t < 540; t += 30) quad(foot, footV(i, t), footV(i, t + 30), footV(i + 1, t + 30), footV(i + 1, t));
  const under = k => { const t = k * 30, p = footPoint(0, t); return [p, uv(420 + p[0] * 1.2, 256 + p[2] * 1.2)]; };
  for (let k = 1; k < 11; k++) foot.push([under(0), under(k + 1), under(k)]);
  add("foot", foot, new THREE.MeshStandardMaterial({ map: texture, roughness: 0.78, metalness: 0 }));

  // crust on the glass floor, climbing the wall in places
  const crust = [];
  const cu = (x, z) => uv(330 + x * 1.9, 55 + z * 3.4);
  const cv = (r, y, t) => { const p = at(r, y, t); return [p, cu(p[0], p[2])]; };
  const climb = [3, 4.5, 2.5, 0.8, 3.5, 5, 3, 1.5, 4], lump = [2.6, 1.6, 3, 1.8, 1.4, 2.6, 3.2, 1.8, 2.2];
  const mid = k => cv(8.5 + (k % 3), FLOOR + lump[k % 9], k * 40 + 12);
  const out = k => cv(14.55, FLOOR + climb[k % 9], k * 40);
  const centre = cv(0, FLOOR + 2.2, 0);
  for (let k = 0; k < 9; k++) {
    crust.push([centre, mid(k), mid(k + 1)]);
    quad(crust, mid(k), out(k), out(k + 1), mid(k + 1));
  }
  add("crust", crust, new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9, side: THREE.DoubleSide }));

  // the printed scale: faces out only, so it never reads backwards through the glass
  const marks = [];
  const arc = [-45, -22.5, 0, 11, 30, 45];          // the glass's own columns, so it lies flat on the wall
  for (let k = 0; k < arc.length - 1; k++) {
    const v = (a, h) => [at(TUBE_R + 0.18, h, a), uv(mx(a), my(h))];
    quad(marks, v(arc[k], 58), v(arc[k + 1], 58), v(arc[k + 1], 228), v(arc[k], 228));
  }
  const print = add("marks", marks, new THREE.MeshStandardMaterial({
    map: texture, roughness: 0.45, transparent: true, depthWrite: false,
  }));
  print.castShadow = false;
  print.renderOrder = 1;                            // blended on after the glass

  // glass
  const glass = [];
  const columns = COLS.map(t => tubeColumn(t % 360));
  const gv = (j, i) => {
    const c = columns[j][i], t = COLS[j];
    return [at(c.r, c.y, t), uv((t - 180) / 360 * GW, gy(c.s))];
  };
  for (let j = 0; j < COLS.length - 1; j++) {
    for (let i = 0; i < 3; i++) quad(glass, gv(j, i), gv(j + 1, i), gv(j + 1, i + 1), gv(j, i + 1));
    const y = COLS[j] >= 360 && COLS[j] < 450 ? 260 : 160;               // broken, or whole
    const edge = (col, i, x, dy) => [gv(col, i)[0], uv(x, y + dy)];
    quad(glass, edge(j, 3, 320, 4), edge(j + 1, 3, 340, 4), edge(j + 1, 4, 340, -4), edge(j, 4, 320, -4));
  }
  const wall = add("glass", glass, new THREE.MeshStandardMaterial({
    map: texture, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 0.1, metalness: 0,
  }));
  wall.castShadow = false;

  return group;
}
