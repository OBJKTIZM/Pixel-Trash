import * as THREE from "three";

// A slim DVD player: dull silver front, grey steel cover, tray stuck half out
// with a disc in it, cover bent up at the back left corner.
// Built in millimetres, scaled to metres at the end.

const TEX = 1024;
const S_FRONT = 2.35;   // px per mm on the front panel
const S_TOP = 1.7;
const S_SIDE = 2.1;

/* ---------- paint ---------- */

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

function hash(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// very fine grain and a slow, soft unevenness over one rectangle
function grain(g, x, y, w, h, fine = 0.035, slow = 0.06) {
  const img = g.getImageData(x, y, w, h), d = img.data;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const px = x + i, py = y + j;
      const k = 1
        + (noise(px / 1.7, py / 1.7) - 0.5) * 2 * fine
        + (noise(px / 90 + 7, py / 70 + 3) - 0.5) * slow
        + (noise(px / 31 + 2, py / 27 + 9) - 0.5) * slow * 0.5;
      const o = (j * w + i) * 4;
      d[o] *= k; d[o + 1] *= k; d[o + 2] *= k;
    }
  }
  g.putImageData(img, x, y);
}

function dab(g, x, y, r, rgb, a) {
  const grd = g.createRadialGradient(x, y, 0, x, y, r);
  grd.addColorStop(0, `rgba(${rgb},${a})`);
  grd.addColorStop(0.55, `rgba(${rgb},${a * 0.7})`);
  grd.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grd;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

// thin pale grey haze, its amount given by a function of position
function dust(g, x, y, w, h, amount) {
  const img = g.getImageData(x, y, w, h), d = img.data;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      let a = amount(i / w, j / h);
      if (a <= 0) continue;
      const px = x + i, py = y + j;
      const n = noise(px / 23, py / 19) * 0.55 + noise(px / 7, py / 7) * 0.3 + noise(px / 2, py / 2) * 0.15;
      a = Math.min(0.7, a * (0.65 + n * 0.7));
      const o = (j * w + i) * 4;
      d[o] += (172 - d[o]) * a;
      d[o + 1] += (170 - d[o + 1]) * a;
      d[o + 2] += (163 - d[o + 2]) * a;
    }
  }
  g.putImageData(img, x, y);
}

const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// one continuous ragged rust band starting at an edge.
// at(t, depth) gives the pixel a distance `depth` in from the edge at t (0..1).
function rustBand(g, seed, length, depthOf, at) {
  const R = rng(seed);
  // soft brown stain that leads the band
  for (let i = 0; i < length * 1.4; i++) {
    const t = R(), D = depthOf(t);
    const [x, y] = at(t, Math.pow(R(), 1.3) * D * 1.2);
    dab(g, x, y, 4 + R() * 7, "112,86,62", 0.11);
  }
  // a solid core along the seam, so the band never breaks up
  for (let i = 0; i < length * 2; i++) {
    const t = (i + R()) / (length * 2), D = depthOf(t);
    const [x, y] = at(t, R() * D * 0.3);
    dab(g, x, y, 2.5 + D * 0.16 + R() * 2, "100,66,45", 0.42);
  }
  // the body of the band
  for (let i = 0; i < length * 8; i++) {
    const t = R(), D = depthOf(t);
    const [x, y] = at(t, Math.pow(R(), 1.45) * D * 0.95);
    const c = R();
    const rgb = c < 0.45 ? "96,62,42" : c < 0.8 ? "116,76,49" : c < 0.93 ? "76,52,39" : "134,92,59";
    dab(g, x, y, 1.6 + R() * 3.4, rgb, 0.34);
  }
  // ragged leading edge, tight to the band
  for (let i = 0; i < length * 1.2; i++) {
    const t = R(), D = depthOf(t);
    const [x, y] = at(t, D * (0.75 + Math.pow(R(), 2) * 0.4));
    dab(g, x, y, 1.2 + R() * 2.2, "104,72,50", 0.24);
  }
  // tiny pits, only a little darker
  for (let i = 0; i < length * 0.9; i++) {
    const t = R(), D = depthOf(t);
    const [x, y] = at(t, R() * D * 0.6);
    dab(g, x, y, 0.8 + R() * 0.9, "62,42,32", 0.5);
  }
}

function text(g, str, x, y, size, color = "#3b3e40", align = "center", weight = 700, spacing = 0) {
  g.font = `${weight} ${size}px Helvetica, Arial, sans-serif`;
  g.fillStyle = color;
  g.textBaseline = "middle";
  g.letterSpacing = spacing + "px";
  g.textAlign = align;
  g.fillText(str, x, y);
  g.letterSpacing = "0px";
}

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

// front panel coordinates: x in mm from the middle, y in mm above the ground
const FX = (x) => (x + 215) * S_FRONT + 1;
const CH = Math.SQRT2 * 3;
// unfolded profile: top 9, chamfer, face 36, chamfer, bottom 9
const FV = (y) => (9 + CH + (47 - y)) * S_FRONT;

function paintFront(g) {
  const H = Math.ceil((18 + 2 * CH + 36) * S_FRONT) + 2;
  g.fillStyle = "#999c99";
  g.fillRect(0, 0, TEX, H);
  grain(g, 0, 0, TEX, H, 0.04, 0.09);
  // chamfers catch a little light
  g.fillStyle = "rgba(255,255,250,0.05)";
  g.fillRect(0, 9 * S_FRONT, TEX, CH * S_FRONT);
  g.fillStyle = "rgba(20,22,24,0.10)";
  g.fillRect(0, FV(11), TEX, CH * S_FRONT);

  // a fine groove along the lower third of the face
  const gy = FV(16.5);
  g.fillStyle = "rgba(30,32,34,0.45)"; g.fillRect(FX(-215), gy, TEX, 2);
  g.fillStyle = "rgba(255,255,250,0.40)"; g.fillRect(FX(-215), gy + 2, TEX, 1.5);

  // tray slot
  const sx = FX(-68 - 72.5), sw = 145 * S_FRONT, sy = FV(37.5), sh = 15 * S_FRONT;
  g.fillStyle = "rgba(255,255,250,0.45)"; rr(g, sx - 1, sy + 1, sw + 2, sh + 1.5, 4); g.fill();
  g.fillStyle = "#1c1d1e"; rr(g, sx, sy, sw, sh, 3); g.fill();

  // display window, off
  const wx = FX(20), ww = 84 * S_FRONT, wy = FV(41), wh = 20 * S_FRONT;
  g.fillStyle = "rgba(30,32,34,0.55)"; rr(g, wx - 4, wy - 4, ww + 8, wh + 7, 6); g.fill();
  g.fillStyle = "rgba(255,255,250,0.5)"; rr(g, wx - 2, wy - 1, ww + 4, wh + 5, 5); g.fill();
  g.fillStyle = "#1b2624"; rr(g, wx, wy, ww, wh, 4); g.fill();
  grain(g, Math.round(wx + 3), Math.round(wy + 3), Math.round(ww - 6), Math.round(wh - 6), 0.05, 0.2);
  g.save(); rr(g, wx, wy, ww, wh, 4); g.clip();
  dust(g, Math.round(wx), Math.round(wy), Math.round(ww), Math.round(wh),
    (u, v) => smooth(0.45, 1.05, v) * 0.42 + 0.03);
  g.restore();

  // maker and power
  text(g, "VELLMAR", FX(-206), FV(40.5), 15, "#35383a", "left", 700, 2);
  const btn = (x, y, r) => {
    const cx = FX(x), cy = FV(y), R = r * S_FRONT;
    g.fillStyle = "rgba(255,255,250,0.55)"; g.beginPath(); g.arc(cx, cy + 2, R + 2.5, 0, 7); g.fill();
    g.fillStyle = "#3f4244"; g.beginPath(); g.arc(cx, cy, R + 2, 0, 7); g.fill();
    const grd = g.createLinearGradient(cx, cy - R, cx, cy + R);
    grd.addColorStop(0, "#c4c5c0"); grd.addColorStop(1, "#80837f");
    g.fillStyle = grd; g.beginPath(); g.arc(cx, cy, R - 0.5, 0, 7); g.fill();
  };
  btn(-190, 28.5, 7);
  text(g, "POWER", FX(-190), FV(13.8), 11);
  g.fillStyle = "#4a3230"; g.beginPath(); g.arc(FX(-171), FV(28.5), 3.2, 0, 7); g.fill();

  for (const [x, label, icon] of [[135, "OPEN", "eject"], [163, "PLAY", "play"], [191, "STOP", "stop"]]) {
    btn(x, 30, 7.2);
    const cx = FX(x), cy = FV(30);
    g.fillStyle = "#2f3234";
    g.beginPath();
    if (icon === "play") { g.moveTo(cx - 4, cy - 6); g.lineTo(cx + 6, cy); g.lineTo(cx - 4, cy + 6); }
    else if (icon === "stop") { g.rect(cx - 4.5, cy - 4.5, 9, 9); }
    else { g.moveTo(cx - 6, cy + 1); g.lineTo(cx, cy - 6); g.lineTo(cx + 6, cy + 1); g.rect(cx - 6, cy + 3, 12, 3); }
    g.fill();
    text(g, label, cx, FV(13.8), 11);
  }
  text(g, "DVD VIDEO PLAYER", FX(62), FV(13.6), 11, "#3b3e40", "center", 700, 1.5);
  text(g, "DP-430", FX(115), FV(30), 10, "#4a4d4f", "center", 600);
}

const TU = (x) => (x + 213.5) * S_TOP + 4;
const TV = (z) => (z + 120) * S_TOP + 160;

function paintTop(g) {
  const x0 = 0, y0 = 154, w = 735, h = 400;
  g.fillStyle = "#5f6467";
  g.fillRect(x0, y0, w, h);
  grain(g, x0, y0, w, h, 0.05, 0.13);
  // soft light on the chamfer creases
  g.fillStyle = "rgba(230,232,230,0.20)";
  g.fillRect(TU(-209.8), TV(-120), 2.5, 228 * S_TOP);
  g.fillRect(TU(208.4), TV(-120), 2.5, 228 * S_TOP);

  // rear vent slots, pressed into the steel
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 13; i++) {
      const x = TU(40 + i * 10), y = TV(-98 + r * 34);
      g.fillStyle = "rgba(225,228,228,0.35)"; rr(g, x + 1, y + 1.5, 6, 45, 3); g.fill();
      g.fillStyle = "#24272a"; rr(g, x, y, 6, 45, 3); g.fill();
    }
  }

  // dust: a soft drift over the back and right, the rest left plain
  dust(g, x0, y0, w, h, (u, v) => {
    const wob = (noise(u * 5 + 11, v * 4 + 5) - 0.5) * 0.45 + (noise(u * 13, v * 11) - 0.5) * 0.18;
    const back = smooth(0.66, 0.10, v + wob - (u - 0.5) * 0.42);
    return back * 0.4;
  });

  // rust band along the front edge
  rustBand(g, 41, 720,
    (t) => 9 + Math.pow(noise(t * 9 + 3, 1.5), 2) * 52 + noise(t * 37, 8) * 9
      + Math.pow(Math.abs(t - 0.5) * 2, 6) * 22,
    (t, d) => [TU(-212.5) + t * 425 * S_TOP, TV(108) + 2 - d]);
}

// sides: U runs toward the viewer's right
const SV = (y) => (64 - y) * S_SIDE + 620;

function paintSide(g, x0, frontRight, seed) {
  const w = Math.round(228 * S_SIDE), y0 = 616, h = 136;
  g.fillStyle = "#585d60";
  g.fillRect(x0, y0, w, h);
  grain(g, x0, y0, w, h, 0.045, 0.11);
  const U = (z) => x0 + (frontRight ? z + 120 : 108 - z) * S_SIDE;
  // chamfer crease
  g.fillStyle = "rgba(230,232,230,0.22)"; g.fillRect(x0, SV(45.5), w, 2);
  // two screws
  for (const z of [-92, 70]) {
    const cx = U(z), cy = SV(27);
    g.fillStyle = "rgba(225,228,228,0.4)"; g.beginPath(); g.arc(cx, cy + 1.5, 9, 0, 7); g.fill();
    g.fillStyle = "#34383a"; g.beginPath(); g.arc(cx, cy, 8.5, 0, 7); g.fill();
    g.fillStyle = "#777b7c"; g.beginPath(); g.arc(cx, cy, 6.5, 0, 7); g.fill();
    g.fillStyle = "#2b2e30"; g.fillRect(cx - 4.5, cy - 1, 9, 2); g.fillRect(cx - 1, cy - 4.5, 2, 9);
  }
  g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  // the band turns down the front end of the side
  rustBand(g, seed, 110,
    (t) => 5 + Math.pow(1 - t, 1.7) * 26 + noise(t * 11, seed) * 7,
    (t, d) => [U(108) + (frontRight ? -d : d), SV(50) + t * 43 * S_SIDE]);
  g.restore();
}

const BU = (x) => (212.5 - x) * S_SIDE + 10;
const BV = (y) => (64 - y) * S_SIDE + 760;

function paintBack(g) {
  g.fillStyle = "#565a5c";
  g.fillRect(0, 756, TEX, 140);
  grain(g, 0, 756, TEX, 140, 0.045, 0.1);
  // the dim inside, above the back panel, seen under the lifted cover
  g.fillStyle = "#24231f"; g.fillRect(0, 756, TEX, BV(48.5) - 756);
  g.fillStyle = "rgba(190,192,186,0.55)"; g.fillRect(0, BV(48.5), TEX, 3);

  const sock = (x, y, col) => {
    g.fillStyle = "rgba(220,222,220,0.4)"; g.beginPath(); g.arc(BU(x), BV(y) + 1.5, 12, 0, 7); g.fill();
    g.fillStyle = "#8d908d"; g.beginPath(); g.arc(BU(x), BV(y), 11, 0, 7); g.fill();
    g.fillStyle = col; g.beginPath(); g.arc(BU(x), BV(y), 8, 0, 7); g.fill();
    g.fillStyle = "#151617"; g.beginPath(); g.arc(BU(x), BV(y), 3.5, 0, 7); g.fill();
  };
  sock(150, 30, "#8a7c42"); sock(125, 30, "#c2c0b6"); sock(100, 30, "#7a3b34");
  sock(62, 30, "#4d5052");
  text(g, "VIDEO", BU(150), BV(15), 11, "#c9cbc6");
  text(g, "L  AUDIO  R", BU(112), BV(15), 11, "#c9cbc6");
  text(g, "DIGITAL", BU(62), BV(15), 11, "#c9cbc6");
  // wide multi-pin socket
  g.fillStyle = "#909390"; rr(g, BU(25), BV(39), 58 * S_SIDE, 18 * S_SIDE, 6); g.fill();
  g.fillStyle = "#1c1d1e"; rr(g, BU(25) + 5, BV(39) + 6, 58 * S_SIDE - 10, 18 * S_SIDE - 12, 4); g.fill();
  g.fillStyle = "#77786f";
  for (let i = 0; i < 10; i++) g.fillRect(BU(25) + 13 + i * 10, BV(39) + 16, 4, 6);
  // rating label and the stub hole for the cut mains lead
  g.fillStyle = "#b5b2a2"; g.fillRect(BU(-55), BV(40), 90 * S_SIDE, 24 * S_SIDE);
  text(g, "VELLMAR  DP-430", BU(-55) + 8, BV(40) + 12, 13, "#35342f", "left");
  text(g, "230 V ~ 50 Hz  12 W", BU(-55) + 8, BV(40) + 27, 10, "#35342f", "left", 500);
  text(g, "CLASS 1 LASER PRODUCT", BU(-55) + 8, BV(40) + 40, 10, "#35342f", "left", 500);
  g.fillStyle = "#1b1c1d"; g.beginPath(); g.arc(BU(-182), BV(27), 11, 0, 7); g.fill();
}

const DC = { x: 880, y: 300, r: 136 };

function paintDisc(g) {
  const { x, y, r } = DC;
  g.fillStyle = "#b9bcbc";
  g.fillRect(x - r - 4, y - r - 4, 2 * r + 8, 2 * r + 8);
  g.save();
  g.beginPath(); g.arc(x, y, r + 3, 0, 7); g.clip();
  // faded sheen of the reading side: two soft fans of colour
  const fan = g.createConicGradient(-0.35, x, y);
  const stops = [
    [0.00, "#b9bcbc"], [0.05, "#b5a5bd"], [0.09, "#9db0c2"], [0.12, "#a6bda8"], [0.15, "#c4bd9c"],
    [0.20, "#d4d6d4"], [0.30, "#9fa3a5"], [0.46, "#b9bcbc"], [0.55, "#b3a6bb"], [0.59, "#9eb1c1"],
    [0.62, "#a8bca9"], [0.65, "#c2bb9d"], [0.71, "#d0d2d0"], [0.82, "#999da0"], [1.00, "#b9bcbc"],
  ];
  for (const [s, c] of stops) fan.addColorStop(s, c);
  g.fillStyle = fan;
  g.fillRect(x - r - 4, y - r - 4, 2 * r + 8, 2 * r + 8);
  const ring = (rad, width, col) => {
    g.strokeStyle = col; g.lineWidth = width; g.beginPath(); g.arc(x, y, rad, 0, 7); g.stroke();
  };
  ring(r - 4, 5, "rgba(225,228,228,0.6)");
  g.fillStyle = "#a3a7a7"; g.beginPath(); g.arc(x, y, r * 0.37, 0, 7); g.fill();
  g.fillStyle = "#c3c6c5"; g.beginPath(); g.arc(x, y, r * 0.27, 0, 7); g.fill();
  ring(r * 0.37, 2, "rgba(60,64,66,0.55)");
  ring(r * 0.21, 3, "rgba(235,238,236,0.8)");
  // spindle hole and hub
  g.fillStyle = "#26282a"; g.beginPath(); g.arc(x, y, r * 0.135, 0, 7); g.fill();
  g.fillStyle = "#55585a"; g.beginPath(); g.arc(x, y, r * 0.065, 0, 7); g.fill();

  // scratches: thin hairlines that fade out at both ends
  const R = rng(9);
  const scratch = (ax, ay, bx, by, bend, a, dark) => {
    const n = 26;
    for (let i = 0; i < n; i++) {
      const p = (t) => {
        const mx = (ax + bx) / 2 + bend, my = (ay + by) / 2 + bend;
        return [x + r * ((1 - t) * (1 - t) * ax + 2 * t * (1 - t) * mx + t * t * bx),
                y + r * ((1 - t) * (1 - t) * ay + 2 * t * (1 - t) * my + t * t * by)];
      };
      const t = i / n, f = Math.sin(Math.PI * (t + 0.5 / n));
      g.strokeStyle = dark ? `rgba(62,66,70,${a * f})` : `rgba(248,250,250,${a * f})`;
      g.lineWidth = 0.8 + f * 1.4;
      g.beginPath(); g.moveTo(...p(t)); g.lineTo(...p((i + 1) / n)); g.stroke();
    }
  };
  scratch(-0.85, 0.20, 0.10, 0.82, -0.06, 0.95, true);
  scratch(-0.80, 0.26, 0.05, 0.84, -0.05, 0.8, false);
  scratch(0.30, 0.34, 0.78, 0.52, 0.05, 0.85, true);
  scratch(-0.55, 0.55, -0.30, 0.90, 0.02, 0.7, true);
  for (let i = 0; i < 9; i++) {
    const a = R() * Math.PI, d = 0.45 + R() * 0.45, len = 0.08 + R() * 0.18;
    const cx = Math.cos(a) * d, cy = Math.sin(a) * d, dir = R() * Math.PI;
    scratch(cx, cy, cx + Math.cos(dir) * len, cy + Math.sin(dir) * len, 0.01, 0.5, R() < 0.5);
  }
  g.restore();
  grain(g, x - r - 4, y - r - 4, 2 * r + 8, 2 * r + 8, 0.03, 0.05);
  dust(g, x - r - 4, y - r - 4, 2 * r + 8, 2 * r + 8, (u, v) => smooth(0.55, 0.15, u) * 0.30);
}

const YU = (x) => (x + 67) * 2 + 748;
const YV = (z) => z * 2 + 446;

function paintTray(g) {
  const x0 = 744, y0 = 442, w = 278, h = 172;
  g.fillStyle = "#35373a";
  g.fillRect(x0, y0, w, h);
  grain(g, x0, y0, w, h, 0.05, 0.08);
  g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  // the round well for the disc, and the small one inside it
  const well = (rad) => {
    const cx = YU(0), cy = YV(18);
    g.lineWidth = 3;
    g.strokeStyle = "rgba(10,11,12,0.7)"; g.beginPath(); g.arc(cx, cy - 1.5, rad * 2, 0, 7); g.stroke();
    g.strokeStyle = "rgba(190,194,194,0.45)"; g.beginPath(); g.arc(cx, cy + 1.5, rad * 2, 0, 7); g.stroke();
  };
  well(62);
  g.restore();
  dust(g, x0, y0, w, h, (u, v) => 0.14 + smooth(0.55, 1.0, Math.abs(u - 0.5) * 2) * 0.22 + smooth(0.7, 1, v) * 0.14);
}

function paintSmall(g) {
  // underside, feet, tray edges, inside, plain silver
  const sw = (x, y, w, h, c, f = 0.045, s = 0.08) => {
    g.fillStyle = c; g.fillRect(x, y, w, h); grain(g, x, y, w, h, f, s);
  };
  sw(0, 900, 256, 124, "#4b4f51");
  g.fillStyle = "#222426";
  for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) g.fillRect(90 + i * 7, 930 + j * 24, 3, 16);
  sw(260, 900, 60, 124, "#2b2c2d");
  sw(330, 900, 110, 124, "#35373a");
  sw(450, 900, 150, 124, "#24231f", 0.08, 0.2);
  sw(610, 900, 40, 124, "#9d9f9c");

  // tray front strip
  sw(662, 900, 340, 50, "#9b9e9b", 0.04, 0.07);
  g.fillStyle = "rgba(255,255,250,0.45)"; g.fillRect(662, 902, 340, 3);
  g.fillStyle = "rgba(30,32,34,0.3)"; g.fillRect(662, 944, 340, 4);
  text(g, "DVD  ·  CD  ·  MP3", 832, 926, 17, "#35383a", "center", 700, 2);
  // its back and top
  sw(662, 960, 340, 50, "#3d3f42");
  dust(g, 662, 960, 340, 50, () => 0.22);
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#5f6467";
  g.fillRect(0, 0, TEX, TEX);
  paintFront(g);
  paintTop(g);
  paintSide(g, 0, true, 5);
  paintSide(g, 512, false, 17);
  paintBack(g);
  paintDisc(g);
  paintTray(g);
  paintSmall(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------- geometry ---------- */

class Builder {
  constructor() { this.tris = []; }
  // a convex face: pts in mm, uvs in texture pixels, out = a rough outward direction
  face(pts, uvs, out, group = null) {
    for (let i = 1; i < pts.length - 1; i++) {
      let v = [pts[0], pts[i], pts[i + 1]].map((p) => new THREE.Vector3(...p));
      let t = [uvs[0], uvs[i], uvs[i + 1]];
      const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]));
      if (n.dot(new THREE.Vector3(...out)) < 0) { v = [v[0], v[2], v[1]]; t = [t[0], t[2], t[1]]; n.negate(); }
      this.tris.push({ v, t, n, group });
    }
  }
  mesh(name, material) {
    const sums = new Map();
    const key = (g, p) => `${g}|${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}`;
    for (const tri of this.tris) {
      if (tri.group === null) continue;
      for (const p of tri.v) {
        const k = key(tri.group, p);
        if (!sums.has(k)) sums.set(k, new THREE.Vector3());
        sums.get(k).add(tri.n.clone().normalize());
      }
    }
    const pos = [], nor = [], uv = [];
    for (const tri of this.tris) {
      tri.v.forEach((p, i) => {
        const n = (tri.group === null ? tri.n : sums.get(key(tri.group, p))).clone().normalize();
        pos.push(p.x / 1000, p.y / 1000, p.z / 1000);
        nor.push(n.x, n.y, n.z);
        uv.push(tri.t[i][0] / TEX, 1 - tri.t[i][1] / TEX);
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(geo, material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// a flat swatch: spread a face's points into a small rectangle of the texture
const swatch = (x, y, w, h, n) =>
  [[x, y + h], [x + w, y + h], [x + w, y], [x, y], [x + w / 2, y]].slice(0, n);

function buildBody(B) {
  // front panel: profile in (z, y, unfolded distance), extruded across the width
  const prof = [
    [108, 50, 0], [117, 50, 9], [120, 47, 9 + CH], [120, 11, 45 + CH],
    [117, 8, 45 + 2 * CH], [108, 8, 54 + 2 * CH],
  ];
  const outs = [[0, 1, 0], [0, 1, 1], [0, 0, 1], [0, -1, 1], [0, -1, 0]];
  for (let i = 0; i < 5; i++) {
    const [z0, y0, d0] = prof[i], [z1, y1, d1] = prof[i + 1];
    B.face(
      [[-215, y0, z0], [215, y0, z0], [215, y1, z1], [-215, y1, z1]],
      [[FX(-215), d0 * S_FRONT], [FX(215), d0 * S_FRONT], [FX(215), d1 * S_FRONT], [FX(-215), d1 * S_FRONT]],
      outs[i]);
  }
  for (const s of [-1, 1]) {
    B.face(prof.map(([z, y]) => [215 * s, y, z]),
      prof.map(([z, y]) => [614 + (z - 108) * 2, 1000 - (y - 8) * 2]), [s, 0, 0]);
    // the small step back to the cover
    const x = 215 * s, xi = 212.5 * s, xc = 209.5 * s;
    B.face([[x, 8, 108], [xi, 8, 108], [xi, 45.5, 108], [x, 48.5, 108]], swatch(450, 900, 8, 80, 4), [0, 0, -1]);
    B.face([[xi, 45.5, 108], [xc, 48.5, 108], [x, 48.5, 108]], swatch(450, 900, 8, 8, 3), [0, 0, -1]);
  }
  B.face([[-215, 48.5, 108], [215, 48.5, 108], [215, 50, 108], [-215, 50, 108]], swatch(450, 900, 100, 6, 4), [0, 0, -1]);

  // underside and back panel
  B.face([[-212.5, 8, 108], [212.5, 8, 108], [212.5, 8, -120], [-212.5, 8, -120]], swatch(0, 900, 256, 124, 4), [0, -1, 0]);
  const back = [[-212.5, 8], [212.5, 8], [212.5, 45.5], [209.5, 48.5], [-209.5, 48.5], [-212.5, 45.5]];
  B.face(back.map(([x, y]) => [x, y, -120]), back.map(([x, y]) => [BU(x), BV(y)]), [0, 0, -1]);

  // four feet, a little tapered
  for (const [cx, cz] of [[-182, -90], [182, -90], [-182, 88], [182, 88]]) {
    const q = (hx, hz, y) => [[cx - hx, y, cz - hz], [cx + hx, y, cz - hz], [cx + hx, y, cz + hz], [cx - hx, y, cz + hz]];
    const t = q(15, 13, 8), b = q(12, 10, 0);
    const outs = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      B.face([b[i], b[j], t[j], t[i]], swatch(262, 904, 56, 18, 4), outs[i]);
    }
    B.face(b, swatch(262, 940, 56, 50, 4), [0, -1, 0]);
  }
}

function buildCover(B) {
  const top = 48.5, edge = 45.5;
  // [x, z, lift]
  const P0 = [-209.5, 108, 0], P1 = [209.5, 108, 0], P2 = [209.5, -120, 0];
  const A2 = [-70, -120, 0], A1 = [-142, -120, 2.8], C = [-209.5, -120, 11.5];
  const B2 = [-209.5, -16, 0], B1 = [-209.5, -68, 2.8];
  const T = ([x, z, l]) => [x, top + l, z];
  const Tuv = ([x, z]) => [TU(x), TV(z)];
  const up = [0, 1, 0];
  const topFace = (ps, g) => B.face(ps.map(T), ps.map(Tuv), up, g);
  topFace([P0, P1, P2, A2, B2], 1);
  topFace([B2, A2, A1], 1);
  topFace([B2, A1, B1], 1);
  topFace([B1, A1, C], 1);

  // left chamfer and side follow the bend
  const L = [[108, 0], [-16, 0], [-68, 2.8], [-120, 11.5]];
  const low = [8, 8, 10.5, 18];
  for (let i = 0; i < 3; i++) {
    const [z0, l0] = L[i], [z1, l1] = L[i + 1];
    B.face(
      [[-212.5, edge + l0, z0], [-212.5, edge + l1, z1], [-209.5, top + l1, z1], [-209.5, top + l0, z0]],
      [Tuv([-212.5, z0]), Tuv([-212.5, z1]), Tuv([-209.5, z1]), Tuv([-209.5, z0])],
      [-1, 1, 0], 2);
    B.face(
      [[-212.5, low[i], z0], [-212.5, low[i + 1], z1], [-212.5, edge + l1, z1], [-212.5, edge + l0, z0]],
      [[(z0 + 120) * S_SIDE, SV(low[i] - l0)], [(z1 + 120) * S_SIDE, SV(low[i + 1] - l1)],
       [(z1 + 120) * S_SIDE, SV(edge)], [(z0 + 120) * S_SIDE, SV(edge)]],
      [-1, 0, 0]);
  }
  // right side, straight
  B.face([[212.5, edge, 108], [212.5, edge, -120], [209.5, top, -120], [209.5, top, 108]],
    [Tuv([212.5, 108]), Tuv([212.5, -120]), Tuv([209.5, -120]), Tuv([209.5, 108])], [1, 1, 0]);
  const RU = (z) => 512 + (108 - z) * S_SIDE;
  B.face([[212.5, 8, 108], [212.5, 8, -120], [212.5, edge, -120], [212.5, edge, 108]],
    [[RU(108), SV(8)], [RU(-120), SV(8)], [RU(-120), SV(edge)], [RU(108), SV(edge)]], [1, 0, 0]);

  // the dim inside, showing where the cover has been bent up
  const iuv = (z, y) => [455 + (z + 120) * 1.2, 985 - y * 1.5];
  const inside = (ps) => B.face(ps.map(([z, y]) => [-212.5, y, z]), ps.map(([z, y]) => iuv(z, y)), [-1, 0, 0]);
  inside([[-16, 8], [-68, 8], [-68, 10.5]]);
  inside([[-68, 8], [-120, 8], [-120, 18], [-68, 10.5]]);
  const g = (x, y) => [x, y, -120];
  const gap = (ps) => B.face(ps.map(([x, y]) => g(x, y)), ps.map(([x, y]) => [BU(x), BV(y)]), [0, 0, -1]);
  gap([[-70, top], [-142, top], [-142, top + 2.8]]);
  gap([[-142, top], [-209.5, top], [-209.5, top + 11.5], [-142, top + 2.8]]);
  gap([[-209.5, top], [-212.5, edge], [-212.5, edge + 11.5], [-209.5, top + 11.5]]);
}

function buildTray(B) {
  // plan outline (x, z), top at y = 0
  const o = [[-67, 0], [67, 0], [67, 62], [50, 83], [-50, 83], [-67, 62]];
  const at = (y) => o.map(([x, z]) => [x, y, z]);
  B.face(at(0), o.map(([x, z]) => [YU(x), YV(z)]), [0, 1, 0]);
  B.face(at(-6), o.map(([x, z]) => [335 + (x + 67) * 0.75, 905 + z]), [0, -1, 0]);
  const outs = [null, [1, 0, 0], [1, 0, 1], null, [-1, 0, 1], [-1, 0, 0]];
  for (let i = 0; i < 6; i++) {
    if (!outs[i]) continue; // the ends are hidden in the slot and the front strip
    const a = o[i], b = o[(i + 1) % 6];
    B.face([[a[0], -6, a[1]], [b[0], -6, b[1]], [b[0], 0, b[1]], [a[0], 0, a[1]]], swatch(335, 905, 90, 10, 4), outs[i]);
  }
  // the silver strip on the tray's front
  const x = 71.5, y0 = -8, y1 = 5.5, z0 = 83, z1 = 90;
  const q = (p, uv, n) => B.face(p, uv, n);
  q([[-x, y0, z1], [x, y0, z1], [x, y1, z1], [-x, y1, z1]], swatch(664, 902, 336, 46, 4), [0, 0, 1]);
  q([[x, y0, z0], [-x, y0, z0], [-x, y1, z0], [x, y1, z0]], swatch(664, 962, 336, 46, 4), [0, 0, -1]);
  q([[-x, y1, z1], [x, y1, z1], [x, y1, z0], [-x, y1, z0]], swatch(664, 962, 336, 20, 4), [0, 1, 0]);
  q([[-x, y0, z0], [x, y0, z0], [x, y0, z1], [-x, y0, z1]], swatch(612, 902, 36, 12, 4), [0, -1, 0]);
  for (const s of [-1, 1]) {
    q([[x * s, y0, z0], [x * s, y0, z1], [x * s, y1, z1], [x * s, y1, z0]], swatch(612, 920, 20, 30, 4), [s, 0, 0]);
  }
}

function buildDisc(B) {
  // an 18-sided disc, cut off where it goes into the player
  const R = 60, cz = 19, N = 18;
  const full = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + 0.05;
    full.push([Math.cos(a) * R, cz + Math.sin(a) * R]);
  }
  const cut = [];
  const zc = 0.3;
  for (let i = 0; i < N; i++) {
    const a = full[i], b = full[(i + 1) % N];
    if (a[1] >= zc) cut.push(a);
    if ((a[1] >= zc) !== (b[1] >= zc)) {
      const t = (zc - a[1]) / (b[1] - a[1]);
      cut.push([a[0] + (b[0] - a[0]) * t, zc]);
    }
  }
  const k = DC.r / R;
  B.face(cut.map(([x, z]) => [x, 1.2, z]), cut.map(([x, z]) => [DC.x + x * k, DC.y + (z - cz) * k]), [0, 1, 0]);
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.56, metalness: 0.22 });
  const group = new THREE.Group();
  group.name = "dvd_player";

  const body = new Builder(); buildBody(body);
  const cover = new Builder(); buildCover(cover);
  const tray = new Builder(); buildTray(tray);
  const disc = new Builder(); buildDisc(disc);

  const trayMesh = tray.mesh("tray", material);
  trayMesh.position.set(-0.068, 0.030, 0.120);
  trayMesh.rotation.set(0.135, 0, -0.022, "XYZ"); // stuck out, drooping, a little askew
  trayMesh.add(disc.mesh("disc", material));

  group.add(body.mesh("body", material), cover.mesh("cover", material), trayMesh);
  return group;
}
