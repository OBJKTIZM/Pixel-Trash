import * as THREE from "three";

// A junked video cassette recorder. Metres, Y up, front +Z.
const Y0 = 0.008;                 // underside of the case (feet below)
const H = 0.095, CH = 0.093;      // front panel top, steel cover top
const FW = 0.215, CW = 0.213;     // half widths: front panel, cover
const C = 0.005;                  // edge chamfer
const ZF = 0.1385;                // front face
const ZS = ZF - 0.022;            // seam between front panel and cover
const ZB = -0.1865;               // back

const SLOT = { x0: -0.205, x1: 0.001, y0: 0.035, y1: 0.078, d: 0.076 };
const KEYS = { x0: 0.099, x1: 0.205, y0: 0.022, y1: 0.056, d: 0.007 };

/* ---------- texture ---------- */

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, y) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3 + 17, y * 2.3 + 5) * 0.3 + noise(x * 5.1 + 3, y * 5.1 + 41) * 0.15;
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// atlas regions in pixels
const R = {
  front: [0, 0, 990, 200],      // 2.3 px/mm
  top: [0, 208, 731, 515],      // 1.7 px/mm
  sideL: [0, 732, 486, 139],    // 1.6 px/mm
  sideR: [500, 732, 486, 139],
  back: [0, 880, 688, 139],
  spine: [740, 210, 282, 40],
  tapeTop: [740, 258, 282, 152],
  flap: [740, 418, 282, 40],
  lip: [696, 880, 328, 20],     // top edge of the front panel
  dark: [740, 468, 60, 60],     // inside of the slot
  wall: [808, 468, 60, 60],     // sides of the key well
  plastic: [876, 468, 60, 130],
  steel: [944, 468, 78, 130],
  tape: [740, 540, 60, 60],
  rubber: [808, 540, 60, 60],
};

function paintTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const rand = rng(77);

  // per-pixel pass over a region
  const pass = (r, fn) => {
    const [x, y, w, h] = r;
    const im = g.getImageData(x, y, w, h), d = im.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) fn(d, (j * w + i) * 4, i, j);
    g.putImageData(im, x, y);
  };
  const mix = (d, k, col, a) => { for (let c = 0; c < 3; c++) d[k + c] += (col[c] - d[k + c]) * a; };
  // old material: fine grain and a slow soft unevenness
  const base = (r, col, seed = 0) => pass([r[0] - 3, r[1] - 3, r[2] + 6, r[3] + 6].map((v, n) =>
    n < 2 ? Math.max(0, v) : Math.min(v, 1024 - Math.max(0, r[n - 2] - 3))), (d, k, i, j) => {
    const f = 1 + (noise(i * 0.55 + seed, j * 0.55) - 0.5) * 0.11 + (fbm(i * 0.018 + seed, j * 0.022) - 0.5) * 0.2;
    d[k] = col[0] * f; d[k + 1] = col[1] * f; d[k + 2] = col[2] * f; d[k + 3] = 255;
  });

  const STEEL = [39, 40, 42], PLASTIC = [68, 69, 73];
  g.fillStyle = "rgb(50,51,54)"; g.fillRect(0, 0, 1024, 1024);
  base(R.front, PLASTIC, 1);
  base(R.top, STEEL, 2); base(R.sideL, STEEL, 3); base(R.sideR, STEEL, 4); base(R.back, [36, 37, 39], 5);
  base(R.lip, PLASTIC, 6); base(R.plastic, PLASTIC, 7); base(R.steel, STEEL, 8);
  base(R.flap, [96, 97, 101], 9); base(R.wall, [42, 42, 43], 10); base(R.dark, [13, 13, 14], 11);
  base(R.tape, [25, 25, 27], 12); base(R.rubber, [22, 22, 22], 13);
  base(R.spine, [27, 27, 29], 14); base(R.tapeTop, [27, 27, 29], 15);

  const rr = (x, y, w, h, rad, fill) => { g.beginPath(); g.roundRect(x, y, w, h, rad); g.fillStyle = fill; g.fill(); };
  const line = (x0, y0, x1, y1, col, lw = 2) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = col; g.lineWidth = lw; g.stroke(); };
  const groove = (x0, y0, x1, y1) => { line(x0, y0, x1, y1, "rgba(0,0,0,0.55)", 2); line(x0, y0 + 2, x1, y1 + 2, "rgba(255,255,255,0.13)", 1.5); };
  const text = (s, x, y, size, col, opt = {}) => {
    g.font = `${opt.weight || 700} ${size}px ${opt.font || "Arial, Helvetica, sans-serif"}`;
    g.textAlign = opt.align || "left"; g.textBaseline = "middle";
    g.letterSpacing = (opt.track || 0) + "px";
    g.fillStyle = col; g.fillText(s, x, y);
    g.letterSpacing = "0px";
  };
  const PRINT = "rgba(184,183,176,0.82)";

  // ----- front panel (mm from its left and from the ground) -----
  const fx = (mm) => mm * 2.3, fy = (mm) => (95 - mm) * 2.3;
  const sx0 = (SLOT.x0 + FW) * 1000, sx1 = (SLOT.x1 + FW) * 1000;
  const kx0 = (KEYS.x0 + FW) * 1000, kx1 = (KEYS.x1 + FW) * 1000;
  // long factory step under the top edge and above the bottom
  groove(0, fy(84.5), 990, fy(84.5));
  groove(0, fy(14.5), 990, fy(14.5));
  // slot bezel
  g.lineWidth = 7; g.strokeStyle = "rgba(10,10,11,0.55)";
  g.strokeRect(fx(sx0) - 4, fy(76) - 4, fx(sx1 - sx0) + 8, fx(40) + 8);
  line(fx(sx0) - 8, fy(36) + 9, fx(sx1) + 8, fy(36) + 9, "rgba(255,255,255,0.22)", 2);
  text("VIDEO CASSETTE RECORDER", fx(sx0) + 2, fy(24.5), 15, PRINT, { track: 2, weight: 400 });
  // display window
  const dx = fx(221), dy = fy(76), dw = fx(84), dh = fx(30);
  rr(dx - 7, dy - 7, dw + 14, dh + 14, 8, "rgb(22,22,24)");
  line(dx - 5, dy + dh + 8, dx + dw + 5, dy + dh + 8, "rgba(255,255,255,0.2)", 2);
  rr(dx, dy, dw, dh, 4, "rgb(19,31,29)");
  g.globalAlpha = 0.16;
  text("88:88", dx + dw / 2 + 8, dy + dh / 2, 36, "#6f9a90", { align: "center", font: "monospace" });
  text("CH", dx + 12, dy + dh / 2 - 14, 11, "#7aa69b");
  text("REC", dx + 12, dy + dh / 2 + 14, 11, "#7aa69b");
  g.globalAlpha = 1;
  pass([Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh)], (d, k, i, j) => {
    const t = j / dh;
    mix(d, k, [112, 113, 107], clamp(0.05 + 0.42 * smooth(0.45, 1.05, t + (fbm(i * 0.05, j * 0.08) - 0.5) * 0.6)));
  });
  // power key and timer lamp
  const key = (x, y, w, h, col = "rgb(92,93,97)") => {
    rr(x - 2.5, y - 2.5, w + 5, h + 5, 5, "rgb(17,17,18)");
    rr(x, y, w, h, 3.5, col);
    line(x + 2, y + 1.5, x + w - 2, y + 1.5, "rgba(255,255,255,0.35)", 2);
    line(x + 2, y + h - 1.5, x + w - 2, y + h - 1.5, "rgba(0,0,0,0.55)", 2.5);
  };
  key(fx(223), fy(33), fx(17), fx(8));
  text("POWER", fx(231.5), fy(20), 13, PRINT, { align: "center" });
  g.fillStyle = "rgb(70,30,28)"; g.beginPath(); g.arc(fx(260), fy(29), 5, 0, 7); g.fill();
  text("TIMER", fx(260), fy(20), 13, PRINT, { align: "center" });
  key(fx(281), fy(33), fx(21), fx(8));
  text("CHANNEL", fx(291.5), fy(20), 13, PRINT, { align: "center" });
  text("NORVALE", fx(kx0) - 2, fy(74), 27, PRINT, { track: 3 });
  text("VR-420   4 HEAD", fx(kx1), fy(63), 13, PRINT, { align: "right" });
  // where the drop door was: a rim, two empty pivots
  g.lineWidth = 4; g.strokeStyle = "rgba(12,12,13,0.6)";
  g.strokeRect(fx(kx0) - 2, fy(56) - 2, fx(kx1 - kx0) + 4, fx(34) + 4);
  line(fx(kx0) - 4, fy(22) + 6, fx(kx1) + 4, fy(22) + 6, "rgba(255,255,255,0.2)", 2);
  for (const x of [kx0 - 4.5, kx1 + 4.5]) { rr(fx(x) - 5, fy(26.5), 10, 9, 2, "rgb(12,12,13)"); line(fx(x) - 5, fy(26.5) + 11, fx(x) + 5, fy(26.5) + 11, "rgba(255,255,255,0.22)", 1.5); }
  // the well and its row of keys (the panel's texture shows on its floor)
  g.fillStyle = "rgb(47,47,49)"; g.fillRect(fx(kx0), fy(56), fx(kx1 - kx0), fx(34));
  g.fillStyle = "rgba(0,0,0,0.4)"; g.fillRect(fx(kx0), fy(56), fx(kx1 - kx0), 7);
  const names = ["EJECT", "REW", "PLAY", "FWD", "STOP", "REC"];
  const pitch = (kx1 - kx0 - 6) / 6;
  names.forEach((n, i) => {
    const cx = kx0 + 3 + pitch * (i + 0.5);
    text(n, fx(cx), fy(49.5), 12.5, "rgba(196,195,188,0.88)", { align: "center" });
    key(fx(cx - 6.4), fy(43.5), fx(12.8), fx(12), i === 5 ? "rgb(104,62,57)" : "rgb(100,101,105)");
    g.fillStyle = "rgba(20,20,22,0.8)";
    const px = fx(cx), py = fy(37.5);
    const tri = (x, dir) => { g.beginPath(); g.moveTo(x - 4 * dir, py - 5); g.lineTo(x + 4 * dir, py); g.lineTo(x - 4 * dir, py + 5); g.fill(); };
    if (i === 0) { g.beginPath(); g.moveTo(px - 6, py); g.lineTo(px, py - 7); g.lineTo(px + 6, py); g.fill(); g.fillRect(px - 6, py + 3, 12, 3); }
    if (i === 1) { tri(px - 4, -1); tri(px + 4, -1); }
    if (i === 2) tri(px, 1);
    if (i === 3) { tri(px - 4, 1); tri(px + 4, 1); }
    if (i === 4) g.fillRect(px - 5, py - 5, 10, 10);
    if (i === 5) { g.beginPath(); g.arc(px, py, 5, 0, 7); g.fill(); }
  });
  text("TRACKING  –  +", fx((kx0 + kx1) / 2), fy(26.5), 11, "rgba(170,169,163,0.7)", { align: "center" });

  // grime round the keys: many small faint dabs, gathered in the gaps and corners
  const dab = (x, y, r, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5;
  // packed into the gap round each key, heaviest along its lower side
  for (let i = 0; i < 6; i++) {
    const cx = fx(kx0 + 3 + pitch * (i + 0.5)), cy = fy(37.5), hw = fx(6.6), hh = fx(6.3);
    for (let n = 0; n < 220; n++) {
      const t = rand() * 4, s = Math.floor(t), u = (t - s) * 2 - 1;
      let x = s < 2 ? u * hw : (s === 2 ? -hw : hw), y = s < 2 ? (s ? hh : -hh) : u * hh;
      if (s === 0 && rand() < 0.55) y = hh;
      x += cx + gauss() * 3.2; y += cy + gauss() * 3.2;
      dab(x, y, 1.6 + rand() * 3.4, rand() < 0.8 ? "22,19,14" : "108,96,76", 0.15 + rand() * 0.24);
    }
  }
  // crust along the foot of the well and up into its corners, a little over the rim
  for (let n = 0; n < 1900; n++) {
    let x, y;
    const t = rand();
    if (t < 0.55) { x = kx0 + rand() * (kx1 - kx0); y = 22 + Math.abs(gauss()) * 9 * (0.3 + 1.4 * noise(x * 0.11, 7)) - 1; }
    else if (t < 0.85) { const e = rand() < 0.5; y = 22 + rand() * rand() * 34; x = (e ? kx0 : kx1) + gauss() * 5; }
    else { x = kx0 - 3 + rand() * (kx1 - kx0 + 6); y = 20 + gauss() * 5; }
    if (noise(x * 0.16, y * 0.16) < 0.3) continue;
    dab(fx(x), fy(y), 2 + rand() * 6, rand() < 0.74 ? "24,21,16" : "108,97,78", 0.1 + rand() * 0.2);
  }
  // fingers leave a faint greasy film under the keys
  for (let n = 0; n < 200; n++) dab(fx((kx0 + kx1) / 2 + gauss() * 60), fy(19 + gauss() * 7), 5 + rand() * 11, "100,88,66", 0.03 + rand() * 0.06);

  // ----- steel cover: seams, vents, screws -----
  const tx = (x) => (x + FW) * 1700, tz = (z) => 208 + (z - ZB) * 1700;
  const topVents = () => { for (const x0 of [-0.175, -0.108]) for (let i = 0; i < 9; i++) {
    const z = -0.155 + i * 0.0125;
    rr(tx(x0), tz(z), 0.052 * 1700, 7, 3.5, "rgb(8,8,9)");
    line(tx(x0) + 3, tz(z) + 8.5, tx(x0 + 0.052) - 3, tz(z) + 8.5, "rgba(255,255,255,0.17)", 1.5);
  } };
  topVents();
  const screw = (x, y, r = 6) => {
    g.fillStyle = "rgb(13,13,14)"; g.beginPath(); g.arc(x, y, r + 2, 0, 7); g.fill();
    g.fillStyle = "rgb(76,72,66)"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    line(x - r * 0.6, y - r * 0.6, x + r * 0.6, y + r * 0.6, "rgb(24,22,20)", 2);
    line(x - r * 0.6, y + r * 0.6, x + r * 0.6, y - r * 0.6, "rgb(24,22,20)", 2);
  };
  // side vents and screws
  for (const [r, backAtLeft] of [[R.sideL, true], [R.sideR, false]]) {
    const at = (fromBack) => backAtLeft ? r[0] + fromBack * 1.6 : r[0] + r[2] - fromBack * 1.6;
    for (let i = 0; i < 9; i++) {
      const x = at(62 + i * 11);
      rr(x - 3, r[1] + (95 - 72) * 1.6, 6, 42 * 1.6, 3, "rgb(8,8,9)");
      line(x + 4, r[1] + (95 - 71) * 1.6, x + 4, r[1] + (95 - 31) * 1.6, "rgba(255,255,255,0.16)", 1.5);
    }
    screw(at(22), r[1] + (95 - 66) * 1.6, 5);
    screw(at(262), r[1] + (95 - 66) * 1.6, 5);
  }
  // back: recessed plate, sockets, maker's plate, the cut cord's entry
  const bx = (mm) => mm * 1.6, by = (mm) => 880 + (95 - mm) * 1.6;
  groove(bx(12), by(82), bx(418), by(82));
  for (const [mm, n] of [[60, "ANT IN"], [92, "RF OUT"]]) {
    g.fillStyle = "rgb(102,101,97)"; g.beginPath(); g.arc(bx(mm), by(52), 13, 0, 7); g.fill();
    g.fillStyle = "rgb(10,10,11)"; g.beginPath(); g.arc(bx(mm), by(52), 6, 0, 7); g.fill();
    text(n, bx(mm), by(70), 11, PRINT, { align: "center" });
  }
  rr(bx(128), by(64), bx(52), bx(22), 4, "rgb(10,10,11)");
  for (let i = 0; i < 10; i++) for (const row of [0, 1]) { g.fillStyle = "rgb(116,108,86)"; g.fillRect(bx(132) + i * 7.2, by(59) + row * 11, 4, 5); }
  text("AV 1", bx(154), by(72), 11, PRINT, { align: "center" });
  for (const [i, c] of ["rgb(142,130,82)", "rgb(176,174,166)", "rgb(128,62,54)"].entries()) {
    g.fillStyle = c; g.beginPath(); g.arc(bx(204 + i * 22), by(52), 10, 0, 7); g.fill();
    g.fillStyle = "rgb(10,10,11)"; g.beginPath(); g.arc(bx(204 + i * 22), by(52), 4, 0, 7); g.fill();
  }
  text("VIDEO   L – AUDIO – R", bx(226), by(70), 11, PRINT, { align: "center" });
  rr(bx(278), by(70), bx(72), bx(34), 2, "rgb(132,130,120)");
  text("NORVALE  VR-420", bx(314), by(64), 12, "rgb(30,30,30)", { align: "center" });
  text("230V ~ 50Hz  21W", bx(314), by(54), 10, "rgb(40,40,40)", { align: "center", weight: 400 });
  text("SERIAL 083-5172", bx(314), by(44), 10, "rgb(40,40,40)", { align: "center", weight: 400 });
  g.fillStyle = "rgb(16,16,17)"; g.beginPath(); g.arc(bx(382), by(46), 14, 0, 7); g.fill();
  g.fillStyle = "rgb(4,4,4)"; g.beginPath(); g.arc(bx(382), by(46), 8, 0, 7); g.fill();
  for (const mm of [24, 190, 406]) screw(bx(mm), by(76), 5);

  // ----- thick dust on top -----
  const DUST = [138, 135, 127];
  pass(R.top, (d, k, i, j) => {
    const x = i / 1700 - FW, z = j / 1700 + ZB;
    const back = 1 - j / R.top[3];
    const dent = clamp(1 - Math.hypot((x - 0.148) / 0.085, (z + 0.062) / 0.08));
    const edge = 1 - smooth(0, 0.05, Math.min(x + CW, CW - x, z - ZB));
    const n = fbm(i * 0.0065 + 3, j * 0.0065 + 9) + (fbm(i * 0.028, j * 0.028) - 0.5) * 0.4;
    let a = smooth(0.1, 0.82, back * 0.8 + edge * 0.24 + smooth(0, 0.6, dent) * 0.45 + (n - 0.5) * 0.9 + 0.08);
    a *= (0.84 + 0.32 * fbm(i * 0.085, j * 0.085)) * 0.82;
    a += ((hash(i, j) - 0.5) * 0.13 + (noise(i * 0.45, j * 0.45) - 0.5) * 0.16) * smooth(0.04, 0.3, a);
    mix(d, k, DUST, clamp(a + 0.03));
  });
  g.globalAlpha = 0.55; topVents(); g.globalAlpha = 1;
  pass(R.lip, (d, k, i, j) => mix(d, k, DUST, clamp(smooth(0.25, 0.8, fbm(i * 0.03, j * 0.09)) * 0.55 + (hash(i, j) - 0.5) * 0.12)));
  // dust slides a little way over the top of the walls
  for (const r of [R.sideL, R.sideR, R.back]) pass(r, (d, k, i, j) => {
    mix(d, k, DUST, 0.34 * (1 - smooth(1, 13, j + (fbm(i * 0.04, j * 0.1) - 0.5) * 16 - 2)));
  });

  // ----- rust along the cover's lower back edge -----
  const rust = (r, along) => pass(r, (d, k, i, j) => {
    const { s, t } = along(i);              // s: mm round the edge, t: strength
    if (t <= 0) return;
    const up = (r[3] - 1 - j) / 1.6 - 1.5;  // mm above the edge
    const h = t * (5 + 34 * Math.pow(fbm(s * 0.028, 2.5), 1.7));
    const q = h - up + (fbm(s * 0.16, up * 0.16) - 0.5) * 13 + (noise(s * 0.6, up * 0.6) - 0.5) * 4;
    const a = smooth(-3.5, 3.5, q);
    const halo = smooth(-12, 1, q) * 0.32 * t;
    mix(d, k, [88, 72, 55], clamp(halo));
    if (a <= 0) return;
    const m = fbm(s * 0.09 + 11, up * 0.09);
    const col = [74 + m * 48, 56 + m * 31, 43 + m * 19];
    const pit = noise(s * 0.55 + 31, up * 0.55) > 0.72 ? 0.8 : 1;
    const gr = 0.9 + hash(i, j) * 0.2;
    mix(d, k, col.map((v) => v * pit * gr), a * 0.95);
  });
  rust(R.back, (i) => ({ s: i / 1.6, t: 1 }));
  rust(R.sideL, (i) => ({ s: -i / 1.6, t: 1 - smooth(20, 150, i / 1.6) }));
  rust(R.sideR, (i) => { const fromBack = (R.sideR[2] - i) / 1.6; return { s: 430 + fromBack, t: 1 - smooth(20, 150, fromBack) }; });

  // ----- the tape -----
  const [px, py, pw, ph] = R.spine;
  groove(px, py + 3, px + pw, py + 3);
  rr(px + 30, py + 6, pw - 60, ph - 11, 2, "rgb(176,171,152)");
  g.fillStyle = "rgb(122,74,60)"; g.fillRect(px + 30, py + 6, 13, ph - 11);
  text("HOLIDAY '93", px + 52, py + 21, 23, "rgb(38,42,58)", { font: "'Bradley Hand','Comic Sans MS',cursive" });
  text("E-180", px + pw - 36, py + 21, 13, "rgb(48,46,42)", { align: "right" });
  pass([px + 30, py + 6, pw - 60, ph - 11], (d, k, i, j) => mix(d, k, [112, 99, 74], smooth(0.45, 0.9, fbm(i * 0.04 + 5, j * 0.07)) * 0.4));
  // top of the tape: spine is at the bottom edge of this patch
  const [qx, qy, qw, qh] = R.tapeTop;
  for (const x of [qx + 26, qx + qw - 92]) {
    rr(x, qy + 62, 66, 58, 12, "rgb(12,12,13)");
    rr(x + 3, qy + 65, 60, 52, 10, "rgb(38,42,42)");
    g.strokeStyle = "rgb(112,111,104)"; g.lineWidth = 5; g.beginPath(); g.arc(x + 33, qy + 91, 12, 0, 7); g.stroke();
    line(x + 6, qy + 122, x + 60, qy + 122, "rgba(255,255,255,0.16)", 1.5);
  }
  rr(qx + 102, qy + 70, qw - 204, 44, 3, "rgb(140,136,122)");
  groove(qx, qy + 134, qx + qw, qy + 134);
  pass(R.tapeTop, (d, k, i, j) => mix(d, k, DUST, smooth(0.42, 0.9, fbm(i * 0.025 + 7, j * 0.025)) * 0.38));

  // ----- the flap -----
  const [lx, ly, lw, lh] = R.flap;
  line(lx, ly + 3, lx + lw, ly + 3, "rgba(0,0,0,0.5)", 3);
  line(lx, ly + lh - 3, lx + lw, ly + lh - 3, "rgba(255,255,255,0.28)", 3);
  text("HI-FI STEREO", lx + lw / 2, ly + lh / 2 + 1, 19, "rgba(205,204,196,0.9)", { align: "center", track: 2 });

  // soft edge light on the plain swatches' seams
  groove(R.steel[0], R.steel[1] + 64, R.steel[0] + R.steel[2], R.steel[1] + 64);

  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/* ---------- geometry ---------- */

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UV = (px, py) => [px / 1024, 1 - py / 1024];

const uvFront = (p) => UV((p.x + FW) * 2300, (H - p.y) * 2300);
const uvTop = (p) => UV((p.x + FW) * 1700, 208 + (p.z - ZB) * 1700);
const uvSideL = (p) => UV((p.z - ZB) * 1600, 732 + (H - p.y) * 1600);
const uvSideR = (p) => UV(500 + (ZS - p.z) * 1600, 732 + (H - p.y) * 1600);
const uvBack = (p) => UV((FW - p.x) * 1600, 880 + (H - p.y) * 1600);
// stretch-free-enough patch: fit a face's own two axes into a region
const patch = (r, a, a0, a1, b, b0, b1) => (p) =>
  UV(r[0] + 2 + ((p[a] - a0) / (a1 - a0)) * (r[2] - 4), r[1] + 2 + (1 - (p[b] - b0) / (b1 - b0)) * (r[3] - 4));
const swatch = (r, a, b, k = 1500) => (p) =>
  UV(r[0] + r[2] / 2 + THREE.MathUtils.clamp(p[a] * k, -r[2] / 2 + 2, r[2] / 2 - 2),
     r[1] + r[3] / 2 - THREE.MathUtils.clamp((p[b] - 0.05) * k, -r[3] / 2 + 2, r[3] / 2 - 2));

function builder() {
  const pos = [], nor = [], uv = [];
  // one triangle; wound to agree with its normals
  const tri = (p, n, m) => {
    const f = new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[2], p[0]));
    const ns = n || [f.clone().normalize(), f.clone().normalize(), f.clone().normalize()];
    const flip = f.dot(ns[0].clone().add(ns[1]).add(ns[2])) < 0;
    for (const i of flip ? [0, 2, 1] : [0, 1, 2]) {
      pos.push(p[i].x, p[i].y, p[i].z);
      nor.push(ns[i].x, ns[i].y, ns[i].z);
      uv.push(...m(p[i]));
    }
  };
  // flat face: a b c d in order round it, facing `out`
  const quad = (a, b, c, d, out, m) => {
    tri([a, b, c], [out, out, out], m);
    tri([a, c, d], [out, out, out], m);
  };
  // quad with its own normal at each corner
  const soft = (p, n, m) => {
    tri([p[0], p[1], p[2]], [n[0], n[1], n[2]], m);
    tri([p[0], p[2], p[3]], [n[0], n[2], n[3]], m);
  };
  // flat polygon with holes, all in one plane
  const poly = (pts, holes, a, b, out, m) => {
    const flat = (l) => l.map((p) => new THREE.Vector2(p[a], p[b]));
    const all = pts.concat(...holes);
    for (const f of THREE.ShapeUtils.triangulateShape(flat(pts), holes.map(flat)))
      tri(f.map((i) => all[i]), [out, out, out], m);
  };
  const geometry = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  };
  return { tri, quad, soft, poly, geometry };
}

const LEFT = V(-1, 0, 0), RIGHT = V(1, 0, 0), UP = V(0, 1, 0), DOWN = V(0, -1, 0), FRONT = V(0, 0, 1), BACK = V(0, 0, -1);

// cross-section: bottom left, up the side, over the top, down to bottom right
const profile = (w, top, z) => [
  V(-w, Y0, z), V(-w, top - C, z), V(-w + C, top, z), V(w - C, top, z), V(w, top - C, z), V(w, Y0, z),
];
const PN = [LEFT, LEFT, UP, UP, RIGHT, RIGHT];

function cover(b) {
  const xs = [-CW + C, 0.02, 0.09, 0.155, CW - C];
  const zs = [ZB, -0.12, -0.075, -0.03, ZS];
  const dent = (x, z) => {
    if (z === ZB || z === ZS || x < 0) return 0;
    const r2 = ((x - 0.15) / 0.11) ** 2 + ((z + 0.064) / 0.095) ** 2;
    return r2 < 1 ? 0.025 * (1 - r2) ** 2 : 0;
  };
  const P = zs.map((z) => xs.map((x) => V(x, CH - dent(x, z), z)));
  const N = zs.map(() => xs.map(() => V(0, 0, 0)));
  const faces = [];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const a = [j, i], c = [j + 1, i + 1], d = [j + 1, i], e = [j, i + 1];
    // diagonals turned toward the dent's middle so the hollow reads round
    if ((i >= 2) === (j >= 2)) faces.push([a, d, c], [a, c, e]);
    else faces.push([a, d, e], [e, d, c]);
  }
  for (const f of faces) {
    const [p, q, r] = f.map(([j, i]) => P[j][i]);
    const n = q.clone().sub(p).cross(r.clone().sub(p));
    if (n.y < 0) n.negate();
    for (const [j, i] of f) N[j][i].add(n);
  }
  N.flat().forEach((n) => n.normalize());
  for (const f of faces) b.tri(f.map(([j, i]) => P[j][i]), f.map(([j, i]) => N[j][i]), uvTop);

  const yb = CH - C;
  // left: flat, never dented
  const lb = V(-CW, yb, ZB), lf = V(-CW, yb, ZS);
  b.tri([lb, P[0][0], lf], [LEFT, N[0][0], LEFT], uvTop);
  for (let j = 0; j < 4; j++) b.tri([P[j][0], P[j + 1][0], lf], [N[j][0], N[j + 1][0], LEFT], uvTop);
  b.quad(V(-CW, Y0, ZB), V(-CW, Y0, ZS), lf, lb, LEFT, uvSideL);
  // right: the dent drags the edge down
  const rp = zs.map((z, j) => V(CW, P[j][4].y - C, z));
  for (let j = 0; j < 4; j++) b.soft([P[j][4], P[j + 1][4], rp[j + 1], rp[j]], [N[j][4], N[j + 1][4], RIGHT, RIGHT], uvTop);
  b.poly([V(CW, Y0, ZS), V(CW, Y0, ZB), ...rp], [], "z", "y", RIGHT, uvSideR);
  // back
  b.poly([V(-CW, Y0, ZB), V(CW, Y0, ZB), V(CW, yb, ZB), ...P[0].slice().reverse(), lb], [], "x", "y", BACK, uvBack);
  // underside
  b.quad(V(-CW, Y0, ZB), V(CW, Y0, ZB), V(CW, Y0, ZS), V(-CW, Y0, ZS), DOWN, swatch(R.steel, "x", "z", 280));
  return P[4];
}

function frontPanel(b, coverTop) {
  const seam = profile(FW, H, ZS);
  const bend = profile(FW, H, ZF - C);
  const k = C * Math.tan(Math.PI / 8);
  const face = [
    V(-FW + C, Y0, ZF), V(-FW + C, H - C - k, ZF), V(-FW + C + k, H - C, ZF),
    V(FW - C - k, H - C, ZF), V(FW - C, H - C - k, ZF), V(FW - C, Y0, ZF),
  ];
  const sideL = swatch(R.plastic, "z", "y"), sideR = swatch(R.plastic, "z", "y");
  const lip = patch(R.lip, "x", -FW, FW, "z", ZS, ZF - C);
  const under = swatch(R.plastic, "x", "z", 130);
  const maps = [sideL, lip, lip, lip, sideR, under];
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6, n0 = i === 5 ? DOWN : PN[i], n1 = i === 5 ? DOWN : PN[j];
    b.soft([seam[i], seam[j], bend[j], bend[i]], [n0, n1, n1, n0], maps[i]);
    b.soft([bend[i], bend[j], face[j], face[i]], i === 5 ? [DOWN, DOWN, DOWN, DOWN] : [n0, n1, FRONT, FRONT], i === 5 ? under : uvFront);
  }
  const rect = (h, z) => [V(h.x0, h.y0, z), V(h.x1, h.y0, z), V(h.x1, h.y1, z), V(h.x0, h.y1, z)];
  b.poly(face, [rect(SLOT, ZF), rect(KEYS, ZF)], "x", "y", FRONT, uvFront);

  // wells: four walls and a floor
  const well = (h, floorMap, wallMap) => {
    const a = rect(h, ZF), z = rect(h, ZF - h.d);
    const out = [UP, LEFT, DOWN, RIGHT];
    for (let i = 0; i < 4; i++) b.quad(a[i], a[(i + 1) % 4], z[(i + 1) % 4], z[i], out[i], wallMap(i));
    b.quad(z[0], z[1], z[2], z[3], FRONT, floorMap);
  };
  well(SLOT, swatch(R.dark, "x", "y", 250), (i) => swatch(R.dark, i % 2 ? "z" : "x", i % 2 ? "y" : "z", 250));
  well(KEYS, uvFront, (i) => swatch(R.wall, i % 2 ? "z" : "x", i % 2 ? "y" : "z", 500));

  // the narrow step from the front panel in to the steel cover, facing back
  const cp = profile(CW, CH, ZS);
  const m = swatch(R.steel, "x", "y", 160);
  for (const i of [0, 1, 3, 4]) b.quad(seam[i], seam[i + 1], cp[i + 1], cp[i], BACK, m);
  b.poly([seam[2], seam[3], ...coverTop.slice().reverse()], [], "x", "y", BACK, m);
}

function feet(b) {
  const m = swatch(R.rubber, "x", "z", 60);
  for (const x of [-0.175, 0.175]) for (const z of [ZB + 0.035, ZF - 0.032]) {
    const ring = (s, y) => [V(x - s, y, z + s), V(x + s, y, z + s), V(x + s, y, z - s), V(x - s, y, z - s)];
    const t = ring(0.014, Y0), u = ring(0.0105, 0);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      b.tri([u[i], u[j], t[j]], null, m);
      b.tri([u[i], t[j], t[i]], null, m);
    }
    b.quad(u[0], u[1], u[2], u[3], DOWN, m);
  }
}

function tape() {
  const b = builder();
  const w = 0.1870 / 2, h = 0.025 / 2, l = 0.101 / 2;
  const p = (x, y, z) => V(x * w, y * h, z * l);
  const c = [p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), p(-1, -1, -1), p(1, -1, -1), p(1, 1, -1), p(-1, 1, -1)];
  b.quad(c[0], c[1], c[2], c[3], FRONT, patch(R.spine, "x", -w, w, "y", -h, h));
  b.quad(c[3], c[2], c[6], c[7], UP, (q) => UV(R.tapeTop[0] + ((q.x + w) / (2 * w)) * R.tapeTop[2], R.tapeTop[1] + R.tapeTop[3] - (l - q.z) * 1500));
  b.quad(c[0], c[1], c[5], c[4], DOWN, swatch(R.tape, "x", "z", 250));
  b.quad(c[1], c[5], c[6], c[2], RIGHT, swatch(R.tape, "z", "y", 400));
  b.quad(c[4], c[0], c[3], c[7], LEFT, swatch(R.tape, "z", "y", 400));
  b.quad(c[5], c[4], c[7], c[6], BACK, swatch(R.tape, "x", "y", 250));
  return b.geometry();
}

function flap() {
  // hinge pin popped on the right: the sheet rides on the tape at the left and
  // hangs down past the tape's end at the right
  const tl = V(SLOT.x0 + 0.001, SLOT.y1 - 0.0005, ZF - 0.0005);
  const tr = V(SLOT.x1 - 0.001, SLOT.y1 - 0.012, ZF - 0.0005);
  const br = V(SLOT.x1 - 0.003, 0.0405, ZF - 0.0015);
  const bm = V(SLOT.x1 - 0.013, 0.0608, ZF - 0.003);
  const bl = V(SLOT.x0 + 0.002, 0.0630, ZF - 0.0085);
  const uvm = new Map([[tl, [0, 0]], [tr, [1, 0]], [br, [1, 1]], [bm, [0.9, 1]], [bl, [0, 1]]]);
  const b = builder();
  const m = (p) => { const [u, v] = uvm.get(p); return UV(R.flap[0] + u * R.flap[2], R.flap[1] + v * R.flap[3]); };
  b.tri([tl, bl, bm], null, m);
  b.tri([tl, bm, tr], null, m);
  b.tri([tr, bm, br], null, m);
  return b.geometry();
}

export default function make() {
  const map = paintTexture();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.66, metalness: 0.12 });
  const sheet = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.05, side: THREE.DoubleSide });

  const b = builder();
  const coverTop = cover(b);
  frontPanel(b, coverTop);
  feet(b);

  const group = new THREE.Group();
  group.name = "vcr";
  const body = new THREE.Mesh(b.geometry(), mat);
  body.name = "body";

  const cassette = new THREE.Mesh(tape(), mat);
  cassette.name = "tape";
  // crooked: the right end went further in, and sits low
  cassette.position.set(SLOT.x0 + 0.0988, SLOT.y0 + 0.0140, ZF + 0.0375 - 0.0505);
  cassette.rotation.set(0, 0.095, -0.012, "YXZ");

  const door = new THREE.Mesh(flap(), sheet);
  door.name = "flap";

  group.add(body, cassette, door);
  return group;
}
