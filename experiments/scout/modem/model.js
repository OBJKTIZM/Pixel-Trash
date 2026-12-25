import * as THREE from "three";

// Desktop telephone modem, junk. 165 wide, 236 deep case (plus a cut cord), 39 tall.
const W = 0.0825, D = 0.118;          // half width, half depth
const CUT = 0.007;                    // plan chamfer of the vertical corners
const Y_SPLIT = 0.027, Y_SHOULDER = 0.0345, Y_TOP = 0.0385;
const LIFT = 0.0055;                  // lid sprung up along the +X side
const TEX = 512;

// atlas regions [x, y, w, h]; "turn" panels are stored rotated a quarter turn
const R = {
  front:  { r: [0, 0, 512, 118] },
  top:    { r: [0, 122, 244, 348] },
  right:  { r: [248, 122, 60, 348], turn: true },
  left:   { r: [312, 122, 60, 348], turn: true },
  back:   { r: [376, 122, 80, 360], turn: true },
  bottom: { r: [460, 122, 52, 76] },
  inside: { r: [460, 202, 52, 50] },
  edge:   { r: [460, 256, 52, 24] },
  cord:   { r: [460, 284, 52, 24] },
  core:   { r: [460, 312, 24, 24] },
};

function uvOf(name, s, t) {
  const { r: [x, y, w, h], turn } = R[name];
  s = Math.min(0.995, Math.max(0.005, s));
  t = Math.min(0.99, Math.max(0.01, t));
  const px = turn ? x + t * w : x + s * w;
  const py = turn ? y + s * h : y + (1 - t) * h;
  return [px / TEX, 1 - py / TEX];
}

// projection of a design-space point into a region
const PROJ = {
  front: p => uvOf("front", (p[0] + W) / (2 * W), p[1] / 0.039),
  back:  p => uvOf("back", (W - p[0]) / (2 * W), p[1] / 0.039),
  right: p => uvOf("right", (D - p[2]) / (2 * D), p[1] / 0.039),
  left:  p => uvOf("left", (p[2] + D) / (2 * D), p[1] / 0.039),
  top:   p => uvOf("top", (p[0] + W) / (2 * W), (D - p[2]) / (2 * D)),
  bottom: p => uvOf("bottom", (p[0] + W) / (2 * W), (p[2] + D) / (2 * D)),
};

// ---------------------------------------------------------------- texture ---
function makeTexture() {
  let seed = 7411;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const atlas = canvas(TEX, TEX), A = atlas.getContext("2d");

  const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
  const smooth = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y) => smooth(x, y) * 0.6 + smooth(x * 2.3 + 9, y * 2.3 + 4) * 0.28 + smooth(x * 5.1 + 2, y * 5.1 + 8) * 0.12;
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const step = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

  const CLEAN = [172, 169, 157];   // factory beige, dulled
  const YELLOW = [152, 137, 104];  // sun-yellowed
  const GRIME = "90,79,62";

  // grain + slow unevenness; `col(x,y)` gives the local base colour
  function ground(ctx, w, h, col, grain = 0.045, ox = 0) {
    const im = ctx.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = col(x, y);
      const k = 1 + (rnd() - 0.5) * grain * 1.6 + (smooth(x / 2.2 + ox, y / 2.2) - 0.5) * grain + (fbm(x / 38 + ox, y / 38) - 0.5) * 0.1;
      const i = (y * w + x) * 4;
      d[i] = c[0] * k; d[i + 1] = c[1] * k; d[i + 2] = c[2] * k; d[i + 3] = 255;
    }
    ctx.putImageData(im, 0, 0);
  }
  function dab(ctx, x, y, r, rgb, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function smear(ctx, x0, y0, x1, y1, spread, n, r, a, rgb = GRIME) {
    for (let i = 0; i < n; i++) {
      const k = rnd(), j = (rnd() + rnd() + rnd() - 1.5) * spread;
      const big = fbm(k * 9 + x0, y0 * 0.1);
      dab(ctx, x0 + (x1 - x0) * k + (rnd() - 0.5) * 3, y0 + (y1 - y0) * k + j * big * 2, r * (0.5 + rnd()), rgb, a * (0.4 + big));
    }
  }
  function hairline(ctx, pts, w0, a) {
    for (let i = 0; i < pts.length - 1; i++) {
      const k = 1 - i / (pts.length - 1);
      ctx.strokeStyle = `rgba(52,40,28,${a * (0.35 + 0.65 * k)})`; ctx.lineWidth = w0 * k + 0.3; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(...pts[i]); ctx.lineTo(...pts[i + 1]); ctx.stroke();
    }
  }
  // a groove: dark line with a soft light lip under it
  function groove(ctx, x0, y0, x1, y1, w = 1.4) {
    ctx.lineCap = "butt"; ctx.lineWidth = w;
    ctx.strokeStyle = "rgba(60,48,32,0.6)"; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = "rgba(235,224,196,0.4)"; ctx.beginPath(); ctx.moveTo(x0, y0 + w); ctx.lineTo(x1, y1 + w); ctx.stroke();
  }
  function put(name, c) {
    const { r: [x, y, w, h], turn } = R[name];
    A.save();
    if (turn) { A.translate(x + w, y); A.rotate(Math.PI / 2); } else A.translate(x, y);
    A.drawImage(c, 0, 0);
    A.restore();
  }
  function panel(name) {
    const { r: [, , w, h], turn } = R[name];
    const c = canvas(turn ? h : w, turn ? w : h);
    return [c, c.getContext("2d"), c.width, c.height];
  }
  A.fillStyle = "#8d826b"; A.fillRect(0, 0, TEX, TEX);

  // ---- front: beige surround, smoked strip, lamps
  {
    const [c, g, w, h] = panel("front");
    const px = mm => (mm / 1000 + W) / (2 * W) * w;            // x in mm from middle
    const py = mm => (1 - mm / 39) * h;                        // height in mm
    ground(g, w, h, (x, y) => mix(CLEAN, YELLOW, 0.08 + 0.15 * step(0.35, 0.75, fbm(x / 90, y / 50)) + 0.2 * x / w), 0.045, 3);
    // smoked strip, set in
    const x0 = px(-74), x1 = px(68), y0 = py(24.5), y1 = py(7.5), sw = x1 - x0, sh = y1 - y0;
    const s = canvas(Math.round(sw), Math.round(sh)), sg = s.getContext("2d");
    ground(sg, s.width, s.height, (x, y) => mix([50, 43, 37], [66, 56, 46], step(0.3, 0.7, fbm(x / 70, y / 30))), 0.05, 11);
    for (let i = 0; i < 260; i++) {                            // dust settled along the bottom edge
      const x = rnd() * s.width, k = fbm(x / 45, 3);
      dab(sg, x, s.height - Math.pow(rnd(), 2) * 16 * k, 2 + rnd() * 5, "158,140,110", 0.1 + 0.12 * k);
    }
    g.drawImage(s, x0, y0);
    g.fillStyle = "rgba(30,22,14,0.75)"; g.fillRect(x0 - 2, y0 - 3, sw + 4, 3);
    g.fillStyle = "rgba(30,22,14,0.4)"; g.fillRect(x0 - 2, y0, 2, sh);
    g.fillStyle = "rgba(240,230,204,0.55)"; g.fillRect(x0 - 1, y1, sw + 3, 2.5);
    // maker
    g.textBaseline = "middle"; g.fillStyle = "rgba(196,188,168,0.85)";
    g.font = "bold 19px Helvetica, Arial"; g.textAlign = "left"; g.fillText("OSTREL", px(-69), py(18.5));
    g.font = "10px Helvetica, Arial"; g.fillText("DATA MODEM 1200", px(-69), py(12));
    const names = ["HS", "AA", "CD", "OH", "RD", "SD", "TR", "MR"];
    names.forEach((n, i) => {
      const x = px(-21 + i * 11), y = py(18);
      g.fillStyle = "#17110d"; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill();
      g.strokeStyle = "rgba(190,170,140,0.45)"; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 10.5, 0.15, Math.PI - 0.15); g.stroke();
      const lens = g.createRadialGradient(x - 2, y - 3, 1, x, y, 8);
      const col = i === 7 ? ["#8b9a68", "#46543a"] : ["#b06a52", "#5e2a20"];
      lens.addColorStop(0, col[0]); lens.addColorStop(1, col[1]);
      g.fillStyle = lens; g.beginPath(); g.arc(x, y, 7.6, 0, 7); g.fill();
      dab(g, x - 2.5, y - 3, 3, "235,215,195", 0.55);
      dab(g, x, y + 5, 6, "150,130,100", 0.25);
      g.fillStyle = "rgba(200,192,172,0.8)"; g.font = "bold 10px Helvetica, Arial"; g.textAlign = "center";
      g.fillText(n, x, py(10.8));
    });
    for (let i = 0; i < 26; i++) dab(g, px(-20 + rnd() * 80), py(8 + rnd() * 6), 4 + rnd() * 5, "66,56,46", 0.14); // print rubbed
    // grime: under the parting line and along the plinth
    smear(g, 0, py(26.6), w, py(26.6), 2, 240, 4, 0.16);
    smear(g, 0, py(1), w, py(1), 5, 320, 7, 0.14);
    groove(g, 0, py(6), w, py(6), 1.2);
    // lid lip stays fairly plain
    smear(g, 0, py(28), w, py(28), 1.5, 150, 3, 0.18);
    // stress bloom and cracks by the crushed corner
    for (let i = 0; i < 40; i++) dab(g, px(64 + rnd() * 14), py(27 + rnd() * 9), 3 + rnd() * 7, "210,205,190", 0.14);
    for (let i = 0; i < 50; i++) dab(g, px(70 + rnd() * 14), py(3 + rnd() * 24), 4 + rnd() * 9, GRIME, 0.14);
    hairline(g, [[px(72), py(25)], [px(66), py(21)], [px(63), py(20)], [px(57), py(16.5)], [px(53), py(16)]], 2.2, 0.85);
    hairline(g, [[px(62), py(29)], [px(56), py(31.5)], [px(52), py(31)], [px(46), py(33)]], 1.8, 0.8);
    put("front", c);
  }

  // ---- top: yellowed, one clean square, a moulded step line
  {
    const [c, g, w, h] = panel("top");
    const k = w / 165;                                        // px per mm
    const cx = w / 2 - 13 * k, cy = h / 2 - 22 * k, half = 39 * k, ang = 0.14;
    const sq = (x, y) => {
      const dx = x - cx, dy = y - cy, u = dx * Math.cos(ang) + dy * Math.sin(ang), v = -dx * Math.sin(ang) + dy * Math.cos(ang);
      return Math.max(Math.abs(u), Math.abs(v)) - half + (fbm(x / 9, y / 9) - 0.5) * 4;
    };
    ground(g, w, h, (x, y) => {
      const tone = 0.72 + 0.55 * (x / w - 0.5) - 0.25 * (y / h - 0.5) + 0.22 * (fbm(x / 130 + 4, y / 150) - 0.5);
      let col = mix(CLEAN, YELLOW, Math.min(1, Math.max(0, tone)));
      col = mix(col, [131, 116, 90], 0.3 * step(0.55, 0.9, fbm(x / 60 + 20, y / 75 + 7)) * step(0.4, 1, x / w));
      return mix(col, CLEAN, 0.6 * (1 - step(-6, 6, sq(x, y))));
    }, 0.045, 17);
    for (let i = 0; i < 520; i++) {                            // a little dust banked along its far side
      const u = (rnd() * 2 - 1) * (half + 3), v = -half - 3 - (rnd() + rnd() - 1) * 11;
      const x = cx + u * Math.cos(ang) - v * Math.sin(ang), y = cy + u * Math.sin(ang) + v * Math.cos(ang);
      dab(g, x, y, 2 + rnd() * 3.5, GRIME, 0.11 * fbm(u / 14 + 5, 2.5) * (1 - Math.pow(Math.abs(u) / (half + 4), 3)));
    }
    const fy = mm => h - mm * k;                               // mm back from the front edge
    groove(g, 0, fy(34), w, fy(34), 1.6);
    groove(g, 0, fy(39), w, fy(39), 1.6);
    g.fillStyle = "rgba(62,50,34,0.72)"; g.font = "bold 12px Helvetica, Arial"; g.textAlign = "left"; g.textBaseline = "middle";
    g.fillText("OSTREL", 13 * k, fy(20));
    g.font = "8px Helvetica, Arial"; g.fillText("1200 BAUD", 13 * k + 56, fy(20));
    for (let i = 0; i < 16; i++) dab(g, 13 * k + rnd() * 100, fy(20) + (rnd() - 0.5) * 9, 3 + rnd() * 4, "162,148,116", 0.3);
    // grime settled at the back and the rim
    smear(g, 0, 3, w, 3, 5, 260, 8, 0.12);
    smear(g, 3, 0, 3, h, 1, 110, 6, 0.1);
    smear(g, w - 3, 0, w - 3, h, 1, 160, 7, 0.13);
    // crushed corner: bruised plastic, dirt, hairlines from the split
    const X = mm => w / 2 + mm * k, Z = mm => h / 2 + mm * k;   // design x,z in mm
    for (let i = 0; i < 80; i++) dab(g, X(54 + rnd() * 26), Z(86 + rnd() * 30), 3 + rnd() * 7, i % 3 ? GRIME : "210,205,190", 0.16);
    hairline(g, [[X(55.5), Z(91)], [X(51), Z(85)], [X(50), Z(80)], [X(45), Z(73)], [X(43), Z(66)], [X(39), Z(60)]], 2.4, 0.9);
    hairline(g, [[X(50), Z(80)], [X(43), Z(80)], [X(37), Z(77)]], 1.2, 0.7);
    put("top", c);
  }

  // ---- sides: rows of slots choked with dust
  for (const name of ["right", "left"]) {
    const [c, g, w, h] = panel(name);
    const sun = name === "right" ? 0.36 : 0.14;
    ground(g, w, h, (x, y) => mix(CLEAN, YELLOW, sun + 0.3 * (fbm(x / 80 + sun * 30, y / 40) - 0.5)), 0.045, sun * 50);
    const py = mm => (1 - mm / 39) * h, pw = w / 236;
    groove(g, 0, py(6), w, py(6), 1);
    for (let i = 0; i < 19; i++) {
      const x = (name === "right" ? 66 + i * 7.6 : 26 + i * 7.6) * pw, top = py(23), bot = py(9);
      g.fillStyle = "#2b231a"; g.beginPath(); g.roundRect(x, top, 4.6, bot - top, 2); g.fill();
      g.fillStyle = "rgba(240,230,204,0.5)"; g.fillRect(x + 4.6, top + 2, 1.4, bot - top - 3);
      const fill = fbm(i * 0.7, sun * 9);
      for (let j = 0; j < 9; j++) dab(g, x + 1 + rnd() * 3, bot - rnd() * (bot - top) * fill, 1.6 + rnd() * 2, "170,154,126", 0.55);
      for (let j = 0; j < 4; j++) dab(g, x + 2 + rnd() * 4, bot + rnd() * 3, 3 + rnd() * 4, GRIME, 0.2);
    }
    smear(g, 0, py(1), w, py(1), 3, 200, 6, 0.14);
    smear(g, 0, py(26.5), w, py(26.5), 1, 150, 3, 0.16);
    smear(g, 0, py(28), w, py(28), 1, 90, 3, 0.14);
    if (name === "right") {
      for (let i = 0; i < 55; i++) dab(g, rnd() * 34 * pw, py(rnd() * 36), 3 + rnd() * 6, i % 3 ? GRIME : "210,205,190", 0.16);
      hairline(g, [[23 * pw, py(27)], [30 * pw, py(21)], [33 * pw, py(20)], [40 * pw, py(14)], [46 * pw, py(13)]], 1.6, 0.85);
    }
    put(name, c);
  }

  // ---- back: sockets
  {
    const [c, g, w, h] = panel("back");
    const k = w / 165, px = mm => mm * k, py = mm => (1 - mm / 39) * h;
    ground(g, w, h, (x, y) => mix(CLEAN, YELLOW, 0.15 + 0.3 * (fbm(x / 60, y / 40) - 0.5)), 0.045, 29);
    const hole = (x, y0, y1, wd, r = 1.5) => {
      g.fillStyle = "rgba(245,236,212,0.55)"; g.beginPath(); g.roundRect(px(x) - 2, py(y1) - 2, px(wd) + 4, py(y0) - py(y1) + 2, r); g.fill();
      g.fillStyle = "rgba(48,36,22,0.7)"; g.beginPath(); g.roundRect(px(x) - 2, py(y1), px(wd) + 4, py(y0) - py(y1) + 2, r); g.fill();
      g.fillStyle = "#221b14"; g.beginPath(); g.roundRect(px(x), py(y1), px(wd), py(y0) - py(y1), r); g.fill();
    };
    const label = (s, x) => { g.fillStyle = "rgba(52,42,28,0.82)"; g.font = "bold 9px Helvetica, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, px(x), py(24.5)); };
    // line and phone jacks
    for (const [x, s] of [[12, "LINE"], [31, "PHONE"]]) {
      hole(x, 9, 21, 13); g.fillStyle = "#221b14"; g.fillRect(px(x + 3.5), py(9) - 1, px(6), 4);
      g.fillStyle = "#8f7440"; for (let i = 0; i < 4; i++) g.fillRect(px(x + 3 + i * 2.2), py(20), 2, 6);
      label(s, x + 6.5);
    }
    // serial connector
    g.fillStyle = "#8b8a82"; g.beginPath(); g.moveTo(px(62), py(21)); g.lineTo(px(106), py(21)); g.lineTo(px(103), py(10)); g.lineTo(px(65), py(10)); g.closePath(); g.fill();
    g.strokeStyle = "rgba(40,32,22,0.7)"; g.lineWidth = 1.5; g.stroke();
    hole(67, 12.5, 18.5, 34, 4);
    g.fillStyle = "#98917c"; for (let i = 0; i < 13; i++) g.fillRect(px(69.5 + i * 2.35), py(17.4), 2, 2);
    for (let i = 0; i < 12; i++) g.fillRect(px(70.7 + i * 2.35), py(14.6), 2, 2);
    for (const x of [58, 110]) {
      g.fillStyle = "#77736a"; g.beginPath(); g.arc(px(x), py(15.5), 5.5, 0, 7); g.fill();
      g.strokeStyle = "#35302a"; g.beginPath(); g.moveTo(px(x) - 4, py(15.5) - 2); g.lineTo(px(x) + 4, py(15.5) + 2); g.stroke();
      smear(g, px(x), py(12), px(x), py(6), 2, 16, 3, 0.25, "118,84,52");
    }
    label("SERIAL", 84);
    hole(122, 11, 21, 11, 5); label("ON  OFF", 127.5);
    g.fillStyle = "#4c443a"; g.fillRect(px(123.5), py(19.5), px(4), py(12.5) - py(19.5));
    g.fillStyle = "#221b14"; g.beginPath(); g.arc(px(147), py(16), px(5), 0, 7); g.fill();
    g.strokeStyle = "rgba(245,236,212,0.5)"; g.beginPath(); g.arc(px(147), py(16), px(5) + 1, 3.4, 6.0); g.stroke();
    label("9V AC", 147);
    smear(g, 0, py(2), w, py(2), 4, 200, 6, 0.14);
    smear(g, 0, py(27), w, py(27), 1, 120, 3, 0.18);
    put("back", c);
  }

  // ---- underside
  {
    const [c, g, w, h] = panel("bottom");
    ground(g, w, h, () => mix(CLEAN, YELLOW, 0.15), 0.05, 41);
    g.fillStyle = "#c4beae"; g.fillRect(12, 24, 28, 22);
    g.fillStyle = "#4d4436"; for (let i = 0; i < 5; i++) g.fillRect(14, 27 + i * 4, 14 + rnd() * 10, 1);
    g.fillStyle = "#332c23"; for (const [x, y] of [[8, 8], [44, 8], [8, 68], [44, 68]]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
    for (let i = 0; i < 40; i++) dab(g, rnd() * w, rnd() * h, 3 + rnd() * 8, GRIME, 0.14);
    put("bottom", c);
  }
  // ---- dim dusty inside: a board edge and a few parts
  {
    const [c, g, w, h] = panel("inside");
    ground(g, w, h, (x, y) => mix([66, 56, 44], [92, 80, 62], step(0.35, 0.7, fbm(x / 14, y / 14))), 0.09, 53);
    g.fillStyle = "rgba(76,88,64,0.7)"; g.fillRect(0, h * 0.66, w * 0.9, h * 0.12);
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? "#2e2822" : "#8a7a58"; g.fillRect(rnd() * w, h * 0.54 + rnd() * 5, 3 + rnd() * 5, 4); }
    for (let i = 0; i < 40; i++) dab(g, rnd() * w, h - rnd() * rnd() * h, 2 + rnd() * 4, "150,134,106", 0.25);
    put("inside", c);
  }
  { // broken wall: pale moulded plastic
    const [c, g, w, h] = panel("edge");
    ground(g, w, h, () => [204, 197, 178], 0.09, 61);
    put("edge", c);
  }
  {
    const [c, g, w, h] = panel("cord");
    ground(g, w, h, (x, y) => mix([54, 50, 44], [88, 78, 62], step(0.4, 0.75, fbm(x / 12, y / 8))), 0.06, 71);
    put("cord", c);
  }
  {
    const [c, g, w, h] = panel("core");
    g.fillStyle = "#3a352e"; g.fillRect(0, 0, w, h);
    for (const [x, y, col] of [[8, 9, "#b7834c"], [16, 10, "#b7834c"], [12, 16, "#9b8d74"]]) { g.fillStyle = col; g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); }
    put("core", c);
  }

  const tex = new THREE.CanvasTexture(atlas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// --------------------------------------------------------------- geometry ---
const V = a => new THREE.Vector3(...a);

class Soup {
  constructor() { this.tris = []; this.group = 0; }
  // corners: [{p:[x,y,z], uv:[u,v]}]; `face` (optional) is a direction the front must look towards
  tri(a, b, c, face) {
    let n = V(b.p).sub(V(a.p)).cross(V(c.p).sub(V(a.p)));
    if (face && n.dot(V(face)) < 0) { [b, c] = [c, b]; n.negate(); }
    this.tris.push({ v: [a, b, c], n, g: this.group });
  }
  quad(a, b, c, d, face) { this.tri(a, b, c, face); this.tri(a, c, d, face); }
  // smooth across shallow folds (area weighted), hard elsewhere and between groups
  geometry(crease = 50) {
    const key = (p, g) => g + ":" + p.map(x => x.toFixed(5)).join(",");
    const at = new Map();
    for (const t of this.tris) for (const v of t.v) {
      const k = key(v.p, t.g); if (!at.has(k)) at.set(k, []); at.get(k).push(t.n);
    }
    const lim = Math.cos(THREE.MathUtils.degToRad(crease));
    const pos = [], uv = [], nor = [];
    for (const t of this.tris) {
      const own = t.n.clone().normalize();
      for (const v of t.v) {
        const sum = new THREE.Vector3();
        for (const n of at.get(key(v.p, t.g))) if (n.clone().normalize().dot(own) > lim) sum.add(n);
        sum.normalize();
        pos.push(...v.p); uv.push(...v.uv); nor.push(sum.x, sum.y, sum.z);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }
}

const lift = (x, z) => LIFT * ((x + W) / (2 * W)) * (0.55 + 0.45 * (z + D) / (2 * D));

export default function make() {
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.66, metalness: 0 });

  // ---------- lid outlines (design x, z; dy = crush). Order runs front-left round by the right.
  const c = CUT;
  const P = (x, z, y, dy = 0) => ({ x, z, y, dy });
  const lidRing = (y, k1, k2) => [
    P(-W, D - c, y), P(-W + c, D, y), P(0.046, D, y), k1, k2, P(W, 0.086, y, -0.0012),
    P(W, -D + c, y), P(W - c, -D, y), P(-W + c, -D, y), P(-W, -D + c, y),
  ];
  const L0 = lidRing(Y_SPLIT, P(0.0530, 0.1160, Y_SPLIT, -0.0008), P(0.0745, 0.1055, Y_SPLIT, -0.0042));
  const L1 = lidRing(Y_SHOULDER, P(0.0560, 0.1150, Y_SHOULDER, -0.0034), P(0.0715, 0.1050, Y_SHOULDER, -0.0072));
  const tip = P(0.0555, 0.0910, Y_TOP, -0.0050);
  const i4 = 0.004, c2 = c - 0.001;
  const L2 = [
    P(-W + i4, D - c2 - 0.003, Y_TOP), P(-W + c2 + 0.001, D - 0.0055, Y_TOP), P(0.045, D - 0.0055, Y_TOP), tip, tip,
    P(W - i4, 0.083, Y_TOP, -0.0018), P(W - i4, -D + c2 + 0.001, Y_TOP), P(W - c2 - 0.001, -D + i4, Y_TOP),
    P(-W + c2 + 0.001, -D + i4, Y_TOP), P(-W + i4, -D + c2 + 0.001, Y_TOP),
  ];
  const world = q => [q.x, q.y + q.dy + lift(q.x, q.z), q.z];
  // wall panel of each outline segment i -> i+1
  const LID_SIDE = ["front", "front", "front", null, "right", "right", "back", "back", "back", "left"];

  const at = (q, proj) => ({ p: world(q), uv: PROJ[proj]([q.x, q.y, q.z]) });
  const lid = new Soup();
  for (let i = 0; i < 10; i++) {
    const j = (i + 1) % 10, s = LID_SIDE[i];
    if (!s) continue;                                          // the split
    lid.quad(at(L0[i], s), at(L0[j], s), at(L1[j], s), at(L1[i], s));
    // top chamfer, mapped with the top
    if (i === 2) lid.quad(at(L1[2], "top"), at(L1[3], "top"), at(tip, "top"), at(L2[2], "top"));
    else if (i === 4) lid.quad(at(L1[4], "top"), at(L1[5], "top"), at(L2[5], "top"), at(tip, "top"));
    else lid.quad(at(L1[i], "top"), at(L1[j], "top"), at(L2[j], "top"), at(L2[i], "top"));
  }
  // top face, with a shallow hollow by the crushed corner
  const H = P(0.036, 0.074, Y_TOP, -0.0008);
  const cap = [L2[0], L2[1], L2[2], H, L2[5], L2[6], L2[7], L2[8], L2[9]];
  for (const f of THREE.ShapeUtils.triangulateShape(cap.map(q => new THREE.Vector2(q.x, -q.z)), []))
    lid.tri(at(cap[f[0]], "top"), at(cap[f[1]], "top"), at(cap[f[2]], "top"), [0, 1, 0]);
  lid.tri(at(L2[2], "top"), at(tip, "top"), at(H, "top"), [0, 1, 0]);
  lid.tri(at(H, "top"), at(tip, "top"), at(L2[5], "top"), [0, 1, 0]);

  // ---------- the split: pale wall thickness, then the dim inside
  const outer = [L0[3], L1[3], tip, L1[4], L0[4]].map(world);
  const centre = outer.reduce((s, p) => s.add(V(p)), new THREE.Vector3()).multiplyScalar(1 / 5);
  const inner = outer.map((p, i) => {
    const inward = i === 2 ? new THREE.Vector3(-0.3, -1, -0.3) : new THREE.Vector3(-1, 0, -1);
    const q = V(p).addScaledVector(inward.normalize(), 0.0032);
    q.addScaledVector(centre.clone().sub(V(p)).setY(0).normalize(), i === 2 ? 0.0024 : 0.0016);
    return q.toArray();
  });
  const eUV = [uvOf("edge", 0.1, 0.2), uvOf("edge", 0.9, 0.2), uvOf("edge", 0.9, 0.8), uvOf("edge", 0.1, 0.8)];
  for (let i = 0; i < 4; i++) {
    const a = outer[i], b = outer[i + 1];
    const mid = V(a).add(V(b)).multiplyScalar(0.5);
    const face = centre.clone().sub(mid).normalize().add(new THREE.Vector3(0.4, 0.4, 0.4)).toArray();
    lid.group = 1 + i;
    lid.quad({ p: a, uv: eUV[0] }, { p: b, uv: eUV[1] }, { p: inner[i + 1], uv: eUV[2] }, { p: inner[i], uv: eUV[3] }, face);
  }
  lid.group = 9;
  const dim = (p, s, t) => ({ p, uv: uvOf("inside", s, t) });
  const inUV = [[0.2, 0.05], [0.2, 0.6], [0.5, 0.9], [0.8, 0.6], [0.8, 0.05]];
  const In = inner.map((p, i) => dim(p, ...inUV[i]));
  for (const [a, b, d] of [[0, 1, 2], [0, 2, 3], [0, 3, 4]]) lid.tri(In[a], In[b], In[d], [1, 0.6, 1]);

  // ---------- base tray
  const zf = D - 0.001, zt = D - 0.0045;                       // front slopes back under the lid's brow
  const baseRing = (y, front, inset, corner) => [
    P(-W + inset, front - c, y), P(-W + c, front - inset, y), P(0.046, front - inset, y), corner,
    P(W - inset, 0.086, y), P(W - inset, -D + c, y), P(W - c, -D + inset, y), P(-W + c, -D + inset, y), P(-W + inset, -D + c, y),
  ];
  const B0 = baseRing(0, zf, 0.004, P(0.0700, 0.1060, 0));
  const B1 = baseRing(0.006, zf, 0, P(0.0745, 0.1080, 0.006));
  const B2 = baseRing(Y_SPLIT, zt, 0, P(0.0695, 0.1010, Y_SPLIT, -0.0055));
  const BASE_SIDE = ["front", "front", "front", "right", "right", "back", "back", "back", "left"];
  const flat = (q, proj) => ({ p: [q.x, q.y + q.dy, q.z], uv: PROJ[proj]([q.x, q.y, q.z]) });
  const base = new Soup();
  for (let i = 0; i < 9; i++) {
    const j = (i + 1) % 9, s = BASE_SIDE[i];
    base.quad(flat(B0[i], s), flat(B0[j], s), flat(B1[j], s), flat(B1[i], s));
    base.quad(flat(B1[i], s), flat(B1[j], s), flat(B2[j], s), flat(B2[i], s));
  }
  for (const f of THREE.ShapeUtils.triangulateShape(B0.map(q => new THREE.Vector2(q.x, -q.z)), []))
    base.tri(flat(B0[f[0]], "bottom"), flat(B0[f[1]], "bottom"), flat(B0[f[2]], "bottom"), [0, -1, 0]);

  // ---------- what shows in the gap under the sprung lid (and under the front brow)
  base.group = 1;
  const under = (q, dx, dz, up, s) => { const w = world(q); return dim([w[0] - dx, w[1] + up, w[2] - dz], s, 0.95); };
  const edge = (q, s) => dim(flat(q, "front").p, s, 0.75);
  const uLF = dim(world(L0[0]), 0.02, 0.95), uFL = dim(world(L0[1]), 0.08, 0.95);
  const uF0 = under(L0[2], 0, 0.006, 0.0012, 0.7);
  const uR1 = under(L0[5], 0.0042, 0, 0.0012, 0.3);
  const uRB = under(L0[6], 0.0042, -0.002, 0.0012, 0.95);
  const uBR = under(L0[7], 0.002, -0.0042, 0.0012, 0.05);
  const b = B2.map((q, i) => edge(q, [0, 0.08, 0.7, 0.9, 0.3, 0.95, 0.05, 0.9, 1][i]));
  base.tri(b[0], b[1], uFL, [0, -1, 0.3]);                     // brow, left
  base.tri(b[0], uFL, uLF, [0, -1, 0.3]);
  base.quad(b[1], b[2], uF0, uFL, [0, -0.3, 1]);
  const i1 = In[0], i2 = In[4];
  base.tri(b[2], i1, uF0, [1, 0.3, 1]);
  base.tri(b[2], b[3], i1, [1, 0.3, 1]);
  base.tri(b[3], i2, i1, [1, 0.3, 1]);
  base.tri(b[3], uR1, i2, [1, 0.3, 1]);
  base.tri(b[3], b[4], uR1, [1, 0.3, 1]);
  base.quad(b[4], b[5], uRB, uR1, [1, 0.3, 0]);
  base.quad(b[5], b[6], uBR, uRB, [1, 0.3, -1]);
  base.tri(b[6], b[7], uBR, [0, 0.3, -1]);                     // wedge along the back

  // ---------- cut power cord, a stub of about 45 mm
  const cord = new Soup();
  const path = [[-0.0645, 0.0160, -0.1175], [-0.0640, 0.0138, -0.1275], [-0.0600, 0.0058, -0.1325], [-0.0485, 0.0040, -0.1350]].map(V);
  const RAD = 0.0034, N = 4;
  let prevSide = new THREE.Vector3(1, 0, 0);
  const rings = path.map((p, i) => {
    const dir = path[Math.min(i + 1, 3)].clone().sub(path[Math.max(i - 1, 0)]).normalize();
    const side = prevSide.clone().addScaledVector(dir, -prevSide.dot(dir)).normalize();
    prevSide = side;
    const up = dir.clone().cross(side);
    return [...Array(N)].map((_, k) => {
      const a = k / N * Math.PI * 2 + Math.PI / 4;
      const q = p.clone().addScaledVector(side, Math.cos(a) * RAD).addScaledVector(up, Math.sin(a) * RAD);
      return q;
    });
  });
  // settle the lying end flat on the ground
  for (const i of [2, 3]) { const low = Math.min(...rings[i].map(q => q.y)); for (const q of rings[i]) q.y -= low; }
  for (let i = 0; i < 3; i++) for (let k = 0; k < N; k++) {
    const m = (k + 1) % N;
    const q = (r, n, s, t) => ({ p: rings[r][n].toArray(), uv: uvOf("cord", s, t) });
    const mid = rings[i].reduce((a, v) => a.add(v), new THREE.Vector3()).divideScalar(N);
    const face = rings[i][k].clone().add(rings[i][m]).multiplyScalar(0.5).sub(mid).toArray();
    const s0 = i / 3, s1 = (i + 1) / 3, t0 = k / N, t1 = (k + 1) / N;
    cord.quad(q(i, k, s0, t0), q(i, m, s0, t1), q(i + 1, m, s1, t1), q(i + 1, k, s1, t0), face);
  }
  cord.group = 1;
  const coreUV = [[0.95, 0.95], [0.05, 0.95], [0.05, 0.05], [0.95, 0.05]];
  cord.quad(...[0, 1, 2, 3].map(k => ({ p: rings[3][k].toArray(), uv: uvOf("core", ...coreUV[k]) })), path[3].clone().sub(path[2]).toArray());

  const group = new THREE.Group();
  group.name = "modem";
  for (const [name, soup, crease] of [["case", base, 50], ["lid", lid, 50], ["cord", cord, 75]]) {
    const mesh = new THREE.Mesh(soup.geometry(crease), mat);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
