// A full desktop keyboard left in an empty office. Built in millimetres, scaled to metres at the end.
import * as THREE from "three";

const U = 19.05;                              // key pitch
const W = 455, D = 165, HW = W / 2, HD = D / 2;
const MAIN_X = -217.4, NAV_X = MAIN_X + 15 * U + 8, NUM_X = NAV_X + 3 * U + 8;
const ROW_Z = [0, 1, 2, 3, 4].map((i) => 68.5 - i * U); // front edge of each row, front to back
const F_Z = -36.25;
const H_F = 8.0, H_B = 5.4;                   // key height above the case at a row's front and back
const plane = (z) => 15 + (HD - z) * (11 / D); // the case's sloped top

// ---------- key layouts: [width in units, legend, darker, gone] ----------
const k = (w, t = "", d = 0, gone = 0) => ({ w, t, d, gone });
const letters = (s) => s.split("").map((c) => k(1, c));
const MAIN = [
  [k(1.25, "CTRL", 1), k(1.25, "OS", 1), k(1.25, "ALT", 1), k(6.25), k(1.25, "ALT", 1), k(1.25, "OS", 1), k(1.25, "MENU", 1), k(1.25, "CTRL", 1)],
  [k(2.25, "SHIFT", 1), ...letters("ZXCVBNM,./"), k(2.75, "SHIFT", 1)],
  [k(1.75, "CAPS", 1), ...letters("ASDFGHJKL;'"), k(2.25, "ENTER", 1)],
  [k(1.5, "TAB", 1), ...letters("QW"), k(1, "E", 0, 1), k(1, "R", 0, 1), ...letters("TYUIOP[]"), k(1.5, "\\", 1)],
  [...letters("`1234567890-="), k(2, "BACK", 1)],
];
// number pad: [column, width, row, rows tall, legend, darker]
const NUM = [
  [0, 2, 0, 1, "0"], [2, 1, 0, 1, "."], [3, 1, 0, 2, "ENT", 1],
  [0, 1, 1, 1, "1"], [1, 1, 1, 1, "2"], [2, 1, 1, 1, "3"],
  [0, 1, 2, 1, "4"], [1, 1, 2, 1, "5"], [2, 1, 2, 1, "6"], [3, 1, 2, 2, "+", 1],
  [0, 1, 3, 1, "7"], [1, 1, 3, 1, "8"], [2, 1, 3, 1, "9"],
  [0, 1, 4, 1, "NUM", 1], [1, 1, 4, 1, "/", 1], [2, 1, 4, 1, "*", 1], [3, 1, 4, 1, "-", 1],
];
const F_GROUPS = [
  { x: MAIN_X + 2 * U, keys: ["F1", "F2", "F3", "F4"] },
  { x: MAIN_X + 6.5 * U, keys: ["F5", "F6", "F7", "F8"], d: 1 },
  { x: MAIN_X + 11 * U, keys: ["F9", "F10", "F11"] },            // F12 is gone
  { x: NAV_X, keys: ["PRT", "SCR", "BRK"], d: 1 },
];
// keys gone from whole blocks: a bare stem on the case
const BARE = [
  { x: MAIN_X, zf: F_Z },                       // ESC
  { x: MAIN_X + 14 * U, zf: F_Z },              // F12
  { x: NAV_X + U, zf: ROW_Z[1] },               // up arrow
];

// ---------- atlas regions ----------
const S = 2.75;
const R = {
  top: { px: 0, py: 0, x: -HW, z: -HD, sx: 1024 / W, sz: 1.8, w: 1024, h: 297 },
  main: { px: 0, py: 300, x: MAIN_X - 2, z: -28, sx: S, sz: S, w: 797, h: 270 },
  num: { px: 803, py: 300, x: NUM_X - 2, z: -28, sx: S, sz: S, w: 218, h: 270 },
  nav: { px: 0, py: 574, x: NAV_X - 2, z: -28, sx: S, sz: S, w: 168, h: 112 },
  arrow: { px: 174, py: 574, x: NAV_X - 2, z: ROW_Z[0] - U - 1, sx: S, sz: S, w: 168, h: 60 },
  f: { px: 0, py: 690, x: MAIN_X - 2, z: F_Z - U - 1, sx: S, sz: S, w: 975, h: 58 },
};
// upright faces: u runs along x (or z), v runs up from the base
const strip = (px, py, w, h, along, from, su, sv) => ({ px, py, w, h, along, from, su, sv });
const V = {
  front0: strip(0, 750, 1024, 27, "x", -HW, 1024 / W, 3),
  frontF: strip(0, 778, 1024, 27, "x", -HW, 1024 / W, 3),
  frontN: strip(0, 806, 1024, 27, "x", -HW, 1024 / W, 3),
  back: strip(0, 834, 1024, 27, "x", -HW, 1024 / W, 3),
  cap: strip(0, 862, 450, 27, "z", -HD, 2.7, 3),
  caseF: strip(0, 892, 1024, 40, "x", -HW, 1024 / W, 3),
  caseB: strip(0, 934, 1024, 40, "x", -HW, 1024 / W, 1.6),
  caseL: strip(0, 976, 372, 46, "z", -HD, 2.25, 1.9),
  caseR: strip(376, 976, 372, 46, "z", -HD, 2.25, 1.9),
};
const SW = { wall: [752, 976, 80, 46], stem: [840, 976, 56, 46], under: [904, 976, 56, 46], foot: [966, 976, 56, 46] };

// ---------- noise ----------
const hash = (x, y) => {
  let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const sm = (t) => t * t * (3 - 2 * t);
const noise = (x, y) => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = sm(x - ix), fy = sm(y - iy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
};
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 7.3, y * 2.1 + 1.9) * 0.3 + noise(x * 4.7 + 3.1, y * 4.7 + 9.2) * 0.15;
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => sm(clamp((v - a) / (b - a)));
let seed = 41;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---------- painting ----------
const CASE = "#a8a290", KEY = "#b4b2a8", DARK = "#86847b", GAP = "#474033", INK = "#3b382f";

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d", { willReadFrequently: true });
  g.fillStyle = CASE;
  g.fillRect(0, 0, 1024, 1024);

  const X = (r, x) => r.px + (x - r.x) * r.sx, Z = (r, z) => r.py + (z - r.z) * r.sz;
  const rect = (r, x0, z0, x1, z1, fill) => { g.fillStyle = fill; g.fillRect(X(r, x0), Z(r, z0), (x1 - x0) * r.sx, (z1 - z0) * r.sz); };
  const region = (r, draw) => { g.save(); g.beginPath(); g.rect(r.px, r.py, r.w, r.h); g.clip(); draw(); g.restore(); };
  const dab = (x, y, rad, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${col},${a})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };

  // one keycap seen from above: soft sides, a slightly raised face, grime sitting round its edge
  const cap = (r, x0, x1, zBack, zFront, key) => {
    const a = X(r, x0 + 1.25), b = X(r, x1 - 1.25), c = Z(r, zBack), d = Z(r, zFront);
    g.fillStyle = key.d ? DARK : KEY;
    g.beginPath(); g.roundRect(a, c, b - a, d - c, 4); g.fill();
    // some caps have yellowed a little more than their neighbours
    g.fillStyle = `rgba(140,122,76,${rnd() * rnd() * 0.2})`; g.fill();
    const ix = 4.5, it = 2.5, ib = 7;
    g.fillStyle = "rgba(255,250,236,0.13)";
    g.beginPath(); g.roundRect(a + ix, c + it, b - a - 2 * ix, d - c - it - ib, 4); g.fill();
    g.fillStyle = "rgba(255,252,240,0.5)"; g.fillRect(a + ix + 2, c + it, b - a - 2 * ix - 4, 1.6);
    g.fillStyle = "rgba(60,52,38,0.3)"; g.fillRect(a + ix + 2, d - ib, b - a - 2 * ix - 4, 2);
    g.fillStyle = "rgba(60,52,38,0.14)"; g.fillRect(a, d - 4, b - a, 4);
    if (key.t) {
      const one = key.t.length === 1;
      g.fillStyle = INK; g.globalAlpha = 0.9;
      g.font = `${one ? 600 : 700} ${one ? 19 : key.t.length > 3 ? 10.5 : 11.5}px Helvetica, Arial, sans-serif`;
      g.textBaseline = "top"; g.textAlign = "left";
      g.fillText(key.t, a + ix + 3, c + it + (one ? 4 : 5));
      g.globalAlpha = 1;
    }
    for (let i = 0; i < 9; i++) {
      const left = rnd() < 0.5;
      const px = rnd() < 0.6 ? a + rnd() * (b - a) : left ? a : b;
      const py = px === a || px === b ? c + rnd() * (d - c) : d - rnd() * 3;
      dab(px, py, 3 + rnd() * 6, "76,64,44", 0.1 + rnd() * 0.22);
    }
  };
  const gapUnder = (r, x0, x1, z0, z1) => rect(r, x0, z0, x1, z1, GAP);

  // case top
  region(R.top, () => {
    // the dim plate where whole keys are gone
    for (const s of BARE) {
      const r = R.top;
      g.fillStyle = "#6c634f"; g.beginPath(); g.roundRect(X(r, s.x + 1), Z(r, s.zf - U + 2), (U - 2) * r.sx, (U - 3) * r.sz, 4); g.fill();
      rect(r, s.x + 2.5, s.zf - U + 3.5, s.x + U - 2.5, s.zf - 3, "#565040");
      for (let i = 0; i < 24; i++) dab(X(r, s.x + 2 + rnd() * 15), Z(r, s.zf - 2 - rnd() * 15), 3 + rnd() * 6, "42,36,24", 0.3);
    }
    // grime collected round the foot of each block and along the front lip
    const around = (x0, x1, z0, z1) => {
      for (let i = 0; i < (x1 - x0 + z1 - z0) * 4; i++) {
        const side = rnd() * 2 * (x1 - x0 + z1 - z0);
        let x, z;
        if (side < x1 - x0) { x = x0 + side; z = z0; }
        else if (side < 2 * (x1 - x0)) { x = x0 + side - (x1 - x0); z = z1; }
        else { const t = side - 2 * (x1 - x0); x = t < z1 - z0 ? x0 : x1; z = z0 + (t % (z1 - z0)); }
        const heavy = smooth(0.35, 0.75, noise(x / 30, z / 30));
        dab(X(R.top, x + (rnd() - 0.5) * 3), Z(R.top, z + (rnd() - 0.5) * 3), 2.5 + rnd() * 4, "72,62,45", 0.025 + heavy * 0.085);
      }
    };
    around(MAIN_X, MAIN_X + 15 * U, ROW_Z[4] - U + 1, ROW_Z[0] + 1);
    around(NUM_X, NUM_X + 4 * U, ROW_Z[4] - U + 1, ROW_Z[0] + 1);
    around(NAV_X, NAV_X + 3 * U, ROW_Z[4] - U + 1, ROW_Z[3] + 1);
    around(NAV_X, NAV_X + 3 * U, ROW_Z[0] - U, ROW_Z[0] + 1);
    for (const f of F_GROUPS) around(f.x, f.x + f.keys.length * U, F_Z - U + 1, F_Z);
    // thin pale dust, only along the back corners
    for (let i = 0; i < 700; i++) {
      const left = i % 3 > 0;
      const x = left ? -HW + rnd() * rnd() * 190 : HW - rnd() * rnd() * 80;
      dab(X(R.top, x), Z(R.top, -HD + rnd() * rnd() * 30), 5 + rnd() * 12, "188,188,182", 0.05);
    }
    // back margin: parting line, lamps, invented maker's name
    rect(R.top, -HW + 6, -63, HW - 6, -62.2, "rgba(70,61,44,0.45)");
    rect(R.top, -HW + 6, -62.2, HW - 6, -61.4, "rgba(250,246,226,0.4)");
    g.fillStyle = "#4d493c"; g.font = "700 17px Helvetica, Arial, sans-serif"; g.textAlign = "left"; g.textBaseline = "middle";
    g.fillText("O R R I N", X(R.top, MAIN_X + 2), Z(R.top, -72));
    ["NUM", "CAPS", "SCROLL"].forEach((t, i) => {
      const x = NUM_X + 10 + i * 24;
      g.fillStyle = "rgba(250,246,226,0.45)"; g.beginPath(); g.roundRect(X(R.top, x - 5), Z(R.top, -50.5), 10 * R.top.sx, 5 * R.top.sz, 3); g.fill();
      g.fillStyle = "#47503f"; g.beginPath(); g.roundRect(X(R.top, x - 4), Z(R.top, -50), 8 * R.top.sx, 3.8 * R.top.sz, 3); g.fill();
      g.fillStyle = "#4d493c"; g.font = "700 10px Helvetica, Arial, sans-serif"; g.textAlign = "center";
      g.fillText(t, X(R.top, x), Z(R.top, -41));
    });
  });

  // key blocks from above (each row's cap also covers the little riser behind it)
  const rowBack = (i) => ROW_Z[i] - U + 2.2;
  const lipDark = "#706d65", lip = "#949186";
  region(R.main, () => {
    gapUnder(R.main, MAIN_X - 2, MAIN_X + 15 * U + 2, -28, 70);
    MAIN.forEach((row, i) => {
      let x = MAIN_X;
      for (const key of row) {
        const x1 = x + key.w * U;
        if (key.gone) rect(R.main, x, rowBack(i), x1, ROW_Z[i] - 0.8, "#4c4435"); // the plate under it
        else {
          cap(R.main, x, x1, rowBack(i) + 0.2, ROW_Z[i] - 0.5, key);
          // front side of this row's caps: the riser seen above the row in front
          if (i > 0) rect(R.main, x + 1.2, ROW_Z[i] - 0.5, x1 - 1.2, ROW_Z[i] + 2.2, key.d ? lipDark : lip);
        }
        x = x1;
      }
    });
  });
  region(R.main, () => {
    const sx = MAIN_X + 3.75 * U;
    for (let i = 0; i < 260; i++) {
      const x = sx + 62 + (rnd() + rnd() - 1) * 55, z = ROW_Z[0] - 6 + (rnd() + rnd() - 1) * 6;
      dab(X(R.main, x), Z(R.main, z), 3 + rnd() * 6, "92,80,56", 0.06);
    }
  });
  region(R.num, () => {
    gapUnder(R.num, NUM_X - 2, NUM_X + 4 * U + 2, -28, 70);
    for (const [c, w, r, n, t, d] of NUM) {
      const x = NUM_X + c * U;
      cap(R.num, x, x + w * U, rowBack(r + n - 1) + 0.2, ROW_Z[r] - 0.5, { t, d });
      if (r > 0) rect(R.num, x + 1.2, ROW_Z[r] - 0.5, x + w * U - 1.2, ROW_Z[r] + 2.2, d ? lipDark : lip);
    }
  });
  region(R.nav, () => {
    gapUnder(R.nav, NAV_X - 2, NAV_X + 3 * U + 2, -28, 14);
    [["DEL", "END", "PGDN"], ["INS", "HOME", "PGUP"]].forEach((row, j) => {
      const i = 3 + j;
      row.forEach((t, c) => {
        cap(R.nav, NAV_X + c * U, NAV_X + (c + 1) * U, rowBack(i) + 0.2, ROW_Z[i] - 0.5, { t, d: 1 });
        if (i === 4) rect(R.nav, NAV_X + c * U + 1.2, ROW_Z[i] - 0.5, NAV_X + (c + 1) * U - 1.2, ROW_Z[i] + 2.2, lipDark);
      });
    });
  });
  region(R.arrow, () => {
    gapUnder(R.arrow, NAV_X - 2, NAV_X + 3 * U + 2, ROW_Z[0] - U - 1, 71);
    ["←", "↓", "→"].forEach((t, c) => cap(R.arrow, NAV_X + c * U, NAV_X + (c + 1) * U, rowBack(0) + 0.2, ROW_Z[0] - 0.5, { t }));
  });
  region(R.f, () => {
    for (const f of F_GROUPS) {
      gapUnder(R.f, f.x, f.x + f.keys.length * U, F_Z - U - 1, F_Z + 1);
      f.keys.forEach((t, c) => cap(R.f, f.x + c * U, f.x + (c + 1) * U, F_Z - U + 2.4, F_Z - 0.5, { t, d: f.d }));
    }
  });

  // upright faces
  const face = (r, base) => { g.fillStyle = base; g.fillRect(r.px, r.py, r.w, r.h); };
  const seg = (r, a, b, fill) => { g.fillStyle = fill; g.fillRect(r.px + (a - r.from) * r.su, r.py, (b - a) * r.su, r.h); };
  const sides = (r, list) => {
    face(r, GAP);
    for (const [a, b, d] of list) seg(r, a + 1.2, b - 1.2, d ? "#75726a" : "#98958a");
    g.fillStyle = "rgba(252,248,232,0.35)"; g.fillRect(r.px, r.py + 1, r.w, 2); // top lip
    for (let i = 0; i < 420; i++) dab(r.px + rnd() * r.w, r.py + r.h - rnd() * 8, 3 + rnd() * 7, "76,64,44", 0.2);
  };
  const cells = (x, row) => row.map((key) => { const c = [x, x + key.w * U, key.d]; x = c[1]; return c; });
  const numCells = (r) => NUM.filter((n) => n[2] <= r && n[2] + n[3] > r).map((n) => [NUM_X + n[0] * U, NUM_X + (n[0] + n[1]) * U, n[5]]);
  const navCells = (d) => [0, 1, 2].map((c) => [NAV_X + c * U, NAV_X + (c + 1) * U, d]);
  sides(V.front0, [...cells(MAIN_X, MAIN[0]), ...navCells(0), ...numCells(0)]);
  sides(V.frontF, F_GROUPS.flatMap((f) => f.keys.map((_, c) => [f.x + c * U, f.x + (c + 1) * U, f.d])));
  sides(V.frontN, navCells(1));
  sides(V.back, [...cells(MAIN_X, MAIN[4]), ...navCells(1), ...numCells(4)]);
  sides(V.cap, [...ROW_Z.map((z) => [z - U, z, 0]), [F_Z - U, F_Z, 0]]);

  // case walls: parting seam, grime on the front, cord exit at the back (the cord is gone)
  for (const r of [V.caseF, V.caseB, V.caseL, V.caseR]) {
    face(r, CASE);
    const y = r.py + r.h - 6 * r.sv;
    g.fillStyle = "rgba(62,54,38,0.6)"; g.fillRect(r.px, y, r.w, 1.6);
    g.fillStyle = "rgba(250,244,220,0.45)"; g.fillRect(r.px, y + 1.6, r.w, 1.4);
  }
  {
    const r = V.caseB, px = r.px + (-40 - r.from) * r.su, py = r.py + r.h - 12 * r.sv;
    g.fillStyle = "#5f5846"; g.beginPath(); g.ellipse(px, py, 13, 10, 0, 0, 7); g.fill();
    g.fillStyle = "#2c2920"; g.beginPath(); g.ellipse(px, py + 1, 7, 5.5, 0, 0, 7); g.fill();
  }

  // swatches
  const sw = ([x, y, w, h], top, bottom) => {
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, top); gr.addColorStop(1, bottom);
    g.fillStyle = gr; g.fillRect(x - 3, y - 2, w + 6, h + 4);
  };
  sw(SW.wall, "#8d8877", "#4b4435");
  sw(SW.stem, "#3b372d", "#27241d");
  sw(SW.under, "#8e856c", "#877e66");
  sw(SW.foot, "#9c937a", "#776f59");

  weather(g);
  return cv;
}

// yellowing, the dried spill and fine grain, all laid out in the keyboard's own millimetres
function weather(g) {
  const img = g.getImageData(0, 0, 1024, 1024), p = img.data;
  const mul = (i, r, gg, b, a) => { p[i] *= 1 + (r - 1) * a; p[i + 1] *= 1 + (gg - 1) * a; p[i + 2] *= 1 + (b - 1) * a; };

  // distance into the spill: below 1 is inside
  const spill = (x, z) => {
    const wx = x + (fbm(x / 17, z / 17) - 0.5) * 22 + (noise(x / 4.5, z / 4.5) - 0.5) * 4;
    const wz = z + (fbm(x / 17 + 31, z / 17 + 12) - 0.5) * 22 + (noise(x / 4.5 + 9, z / 4.5) - 0.5) * 4;
    const blob = (cx, cz, rx, rz) => Math.hypot((wx - cx) / rx, (wz - cz) / rz);
    return Math.min(blob(186, -4, 34, 29), blob(197, 18, 19, 27), blob(204, 40, 8, 17), blob(166, -18, 20, 15));
  };

  const age = (i, x, z, px, py, onTop) => {
    const uneven = 1 + (fbm(x / 38 + 5, z / 38) - 0.5) * 0.13;
    const grain = 1 + (noise(px / 1.7, py / 1.7) - 0.5) * 0.085;
    p[i] *= uneven * grain; p[i + 1] *= uneven * grain; p[i + 2] *= uneven * grain;
    // yellowing: strongest toward the back left, where the window was; front and sides stay greyer
    const sun = clamp((fbm(x / 95 + 2, z / 70 + 4) - 0.42) * 2.6 + (-x / W) * 0.85 + (-z / D) * 0.45 + 0.1);
    mul(i, 0.97, 0.935, 0.82, sun * (onTop ? 0.75 : 0.15));
    if (!onTop) mul(i, 0.95, 0.96, 0.985, 1);
    mul(i, 0.92, 0.925, 0.94, smooth(0.5, 0.8, fbm(x / 55 + 20, z / 40 + 8)));
    const d = spill(x, z);
    if (d < 1.06) {
      const inside = 1 - smooth(0.9, 1.06, d);
      const pool = 0.42 + fbm(x / 11 + 3, z / 11) * 0.4;
      mul(i, 0.63, 0.49, 0.34, inside * pool);
      // the darker line where it dried
      const rim = smooth(0.66, 0.96, d) * (1 - smooth(0.96, 1.06, d));
      mul(i, 0.62, 0.51, 0.39, rim * (0.25 + noise(x / 6, z / 6) * 0.55));
    }
  };

  // one continuous ragged band of hand grime along the front, heavier where wrists rested
  const grime = (i, x, reach, depth) => {
    const heavy = smooth(0.2, 0.8, fbm(x / 90 + 4, 2.7));
    const edge = reach * (0.45 + heavy * 0.6 + (fbm(x / 8, depth / 8 + 11) - 0.5) * 0.7);
    const a = (1 - smooth(edge * 0.25, edge, depth)) * (0.45 + heavy * 0.35) * (0.6 + noise(x / 1.6, depth / 1.6) * 0.8);
    mul(i, 0.64, 0.61, 0.54, clamp(a));
  };
  for (let y = R.top.py; y < R.top.py + R.top.h; y++) for (let x = 0; x < 1024; x++) {
    const depth = HD - (R.top.z + (y - R.top.py) / R.top.sz);
    if (depth < 24) grime((y * 1024 + x) * 4, R.top.x + x / R.top.sx, 12, depth);
  }
  for (let y = V.caseF.py; y < V.caseF.py + V.caseF.h; y++) for (let x = 0; x < 1024; x++) {
    const h = (V.caseF.py + V.caseF.h - y) / V.caseF.sv;
    grime((y * 1024 + x) * 4, V.caseF.from + x / V.caseF.su, 9, h);
    grime((y * 1024 + x) * 4, V.caseF.from + x / V.caseF.su, 4, 12 - h);
  }

  for (const r of Object.values(R)) {
    for (let y = r.py; y < r.py + r.h; y++) for (let x = r.px; x < Math.min(1024, r.px + r.w); x++) {
      age((y * 1024 + x) * 4, r.x + (x - r.px) / r.sx, r.z + (y - r.py) / r.sz, x, y, true);
    }
  }
  const fixed = { front0: ROW_Z[0], frontF: F_Z, frontN: ROW_Z[3], back: ROW_Z[4] - U, caseF: HD, caseB: -HD, caseL: -HW, caseR: HW };
  for (const [name, r] of Object.entries(V)) {
    for (let y = r.py; y < r.py + r.h; y++) for (let x = r.px; x < Math.min(1024, r.px + r.w); x++) {
      const a = r.from + (x - r.px) / r.su;
      // the end faces are shared between blocks, so they are placed clear of the spill
      const wx = name === "cap" ? 0 : r.along === "x" ? a : fixed[name];
      const wz = r.along === "z" ? a : fixed[name];
      age((y * 1024 + x) * 4, wx, wz, x, y, false);
    }
  }
  for (const [x0, y0, w, h] of Object.values(SW)) {
    for (let y = y0 - 2; y < Math.min(1024, y0 + h + 2); y++) for (let x = x0 - 3; x < Math.min(1024, x0 + w + 3); x++) {
      const i = (y * 1024 + x) * 4, n = 1 + (noise(x / 1.7, y / 1.7) - 0.5) * 0.1 + (noise(x / 14, y / 14) - 0.5) * 0.12;
      p[i] *= n; p[i + 1] *= n; p[i + 2] *= n;
    }
  }
  g.putImageData(img, 0, 0);
}

// ---------- geometry ----------
export default function make() {
  seed = 41;
  const pos = [], uv = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // points are [x, y, z]; "out" says which way the face should look
  const tri = (a, b, c, ta, tb, tc, out) => {
    if (dot(cross(sub(b, a), sub(c, a)), out) < 0) { [b, c] = [c, b]; [tb, tc] = [tc, tb]; }
    for (const v of [a, b, c]) pos.push(...v);
    for (const t of [ta, tb, tc]) uv.push(t[0] / 1024, 1 - t[1] / 1024);
  };
  const quad = (q, t, out) => { tri(q[0], q[1], q[2], t[0], t[1], t[2], out); tri(q[0], q[2], q[3], t[0], t[2], t[3], out); };
  const plan = (r) => (v) => [r.px + (v[0] - r.x) * r.sx, r.py + (v[2] - r.z) * r.sz];
  const up = (r, base) => (v) => [r.px + ((r.along === "x" ? v[0] : v[2]) - r.from) * r.su, r.py + r.h - 1 - Math.max(0, v[1] - base(v)) * r.sv];
  const swatch = ([x, y, w, h]) => [[x + 2, y + 2], [x + w - 2, y + 2], [x + w - 2, y + h - 2], [x + 2, y + h - 2]];

  // case: straight walls, a chamfer all round the top edge, a flat bottom
  const ring = (ix, iz, y) => [[-ix, iz], [ix, iz], [ix, -iz], [-ix, -iz]].map(([x, z]) => [x, y(z), z]);
  const bottom = ring(HW, HD, () => 0), shoulder = ring(HW, HD, (z) => plane(z) - 3), top = ring(HW - 3, HD - 3, plane);
  const walls = [[V.caseF, [0, 0, 1]], [V.caseR, [1, 0, 0]], [V.caseB, [0, 0, -1]], [V.caseL, [-1, 0, 0]]];
  walls.forEach(([r, out], i) => {
    const j = (i + 1) % 4, q = [bottom[i], bottom[j], shoulder[j], shoulder[i]];
    quad(q, q.map(up(r, () => 0)), out);
    const c = [shoulder[i], shoulder[j], top[j], top[i]];
    quad(c, c.map(plan(R.top)), [out[0], 1, out[2]]);
  });
  quad(top, top.map(plan(R.top)), [0, 1, 0]);
  quad(bottom, swatch(SW.under), [0, -1, 0]);

  // a key block: one sawtooth side profile, a step for every row, drawn out along x
  const at = (x, z, h) => [x, plane(z) + h, z];
  const above = (v) => plane(v[2]);
  const block = (x0, x1, fronts, r, frontStrip, backStrip, holes = null) => {
    const prof = [[fronts[0] + 0.6, -0.3, 0]];
    for (const zf of fronts) prof.push([zf - 0.8, H_F, 1], [zf - U + 2.2, H_B, 1]);
    prof.push([fronts[fronts.length - 1] - U + 0.8, -0.3, 0]);
    const pt = (i, side) => { const [z, h, isTop] = prof[i]; const inset = isTop ? 1.25 : 0.4; return at(side ? x1 - inset : x0 + inset, z, h); };
    for (let i = 0; i < prof.length - 1; i++) {
      const q = [pt(i, 0), pt(i, 1), pt(i + 1, 1), pt(i + 1, 0)];
      if (i === 0) quad(q, q.map(up(frontStrip, above)), [0, 0.2, 1]);
      else if (i === prof.length - 2) quad(q, q.map(up(backStrip, above)), [0, 0.2, -1]);
      else if (holes && holes.seg === i) holed(q, holes, r);
      else quad(q, q.map(plan(r)), [0, 1, 0.2]);
    }
    const contour = prof.map(([z, h]) => new THREE.Vector2(z, plane(z) + h));
    const caps = THREE.ShapeUtils.triangulateShape(contour.slice(), []);
    for (const side of [0, 1]) for (const [a, b, c] of caps) {
      const v = [pt(a, side), pt(b, side), pt(c, side)];
      const t = v.map(up(V.cap, above));
      tri(v[0], v[1], v[2], t[0], t[1], t[2], [side ? 1 : -1, 0, 0]);
    }
  };

  // a row top with keys gone: the face keeps a rectangular opening, with walls down to the plate
  const holed = (q, { x0, x1 }, r) => {
    const zf = q[0][2], zb = q[2][2];
    const yAt = (z) => q[2][1] + (q[0][1] - q[2][1]) * ((z - zb) / (zf - zb));
    const z0 = zb + 1.2, z1 = zf - 1.2;
    const rim = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(([x, z]) => [x, yAt(z), z]);
    const flat = (v) => new THREE.Vector2(v[0], -v[2]);
    const all = [...q, ...rim];
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(q.map(flat), [rim.map(flat)])) {
      const v = [all[a], all[b], all[c]], t = v.map(plan(r));
      tri(v[0], v[1], v[2], t[0], t[1], t[2], [0, 1, 0]);
    }
    const floor = rim.map((v) => at(v[0], v[2], 0.8));
    const inward = [[0, 0, -1], [-1, 0, 0], [0, 0, 1], [1, 0, 0]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      quad([rim[i], rim[j], floor[j], floor[i]], swatch(SW.wall), inward[i]);
    }
    quad(floor, floor.map(plan(r)), [0, 1, 0]);
  };

  // main block, with E and R gone (row 3 is the profile's 7th segment)
  const gx = MAIN_X + 3.5 * U;
  block(MAIN_X, MAIN_X + 15 * U, ROW_Z, R.main, V.front0, V.back, { seg: 7, x0: gx + 1.3, x1: gx + 2 * U - 1.3 });
  block(NUM_X, NUM_X + 4 * U, ROW_Z, R.num, V.front0, V.back);
  block(NAV_X, NAV_X + 3 * U, [ROW_Z[3], ROW_Z[4]], R.nav, V.frontN, V.back);
  block(NAV_X, NAV_X + 3 * U, [ROW_Z[0]], R.arrow, V.front0, V.frontN);
  for (const f of F_GROUPS) block(f.x, f.x + f.keys.length * U, [F_Z], R.f, V.frontF, V.frontF);

  // bare switch stems
  const stem = (x, z, h0, h1) => {
    const s = 3.3;
    const lo = [[x - s, z + s], [x + s, z + s], [x + s, z - s], [x - s, z - s]].map(([a, b]) => at(a, b, h0));
    const hi = [[x - s, z + s], [x + s, z + s], [x + s, z - s], [x - s, z - s]].map(([a, b]) => at(a, b, h1));
    const t = swatch(SW.stem), out = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad([lo[i], lo[j], hi[j], hi[i]], t, out[i]); }
    quad(hi, t, [0, 1, 0]);
  };
  for (const b of BARE) stem(b.x + U / 2, b.zf - U / 2 - 0.5, -0.2, 5.6);
  const holeZ = (ROW_Z[3] - 0.8 + ROW_Z[3] - U + 2.2) / 2;
  stem(gx + U / 2, holeZ, 0.8, 6.4);
  stem(gx + U * 1.5, holeZ, 0.8, 6.4);

  // back feet: the left one still flipped out, the right one snapped to a ragged stub.
  // It rests on the left foot, the stub and the front right corner, so the front left lifts.
  const A = [-194, -10, -68], B = [190, -1.8, -68], C = [HW, 0, HD];
  const n = cross(sub(B, A), sub(C, A));
  if (n[1] < 0) n.forEach((_, i) => (n[i] = -n[i]));
  const ground = (x, z) => A[1] - (n[0] * (x - A[0]) + n[2] * (z - A[2])) / n[1];
  const foot = (x0, x1, lows) => {
    const hi = [[x0, -64], [x1, -64], [x1, -76], [x0, -76]].map(([x, z]) => [x, 0, z]);
    const lo = [[x0 + 2, -66], [x1 - 2, -66], [x1 - 2, -73], [x0 + 2, -73]].map(([x, z], i) => [x, lows(x, z, i), z]);
    const out = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]], t = swatch(SW.foot);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad([hi[i], hi[j], lo[j], lo[i]], t, out[i]); }
    quad(lo, t, [0, -1, 0]);
  };
  foot(-213, -177, (x, z) => ground(x, z));
  foot(177, 213, (x, z, i) => Math.max(ground(x, z), [-1.2, -1.9, -0.7, -3.6][i]));

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  // settle it on the ground, then centre it
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...n).normalize(), new THREE.Vector3(0, 1, 0));
  geo.applyQuaternion(q);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  geo.scale(0.001, 0.001, 0.001);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  const tex = new THREE.CanvasTexture(paint());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.66, metalness: 0 }));
  mesh.name = "keyboard";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "computer keyboard";
  group.add(mesh);
  return group;
}
