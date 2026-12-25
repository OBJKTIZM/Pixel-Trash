import * as THREE from "three";

// Cable television box, about 280 x 200 x 60 mm. Built in millimetres, scaled at the end.
const SIZE = 512;
const HW = 138, ZB = -95, ZF = 77;          // steel cover: half width, back, front
const Y0 = 6, Y1 = 59.5, CH = 4;            // cover underside, top, side chamfer
const PW = 140;                             // plastic front: half width

// atlas regions: x, y, pixels per mm
const K = 1.3, KF = 512 / 280;
const R = {
  top:   { x: 0,   y: 0,   w: 359, h: 224 },
  sideR: { x: 362, y: 0,   w: 71,  h: 224 },
  sideL: { x: 437, y: 0,   w: 71,  h: 224 },
  front: { x: 0,   y: 236, w: 512, h: 114 },
  back:  { x: 0,   y: 360, w: 359, h: 70 },
  chas:  { x: 0,   y: 434, w: 359, h: 70 },
  inner: { x: 362, y: 360, w: 150, h: 32 },
  end:   { x: 362, y: 396, w: 24,  h: 72 },
  barrel:{ x: 392, y: 398, w: 66,  h: 18 },
  cap:   { x: 462, y: 396, w: 32,  h: 32 },
  foot:  { x: 392, y: 422, w: 40,  h: 30 },
  under: { x: 440, y: 434, w: 70,  h: 44 },
};

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function vnoise(seed) {
  const r = rng(seed), g = new Float32Array(4096);
  for (let i = 0; i < 4096; i++) g[i] = r();
  const at = (i, j) => g[((i & 63) << 6) | (j & 63)];
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = SIZE;
  const c = cv.getContext("2d");
  const rand = rng(7), n1 = vnoise(11), n2 = vnoise(23);
  const rr = (a, b) => a + (b - a) * rand();

  const STEEL = "#292928", PLASTIC = "#5d5248";
  const dab = (x, y, r, rgb, a) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(0.55, `rgba(${rgb},${a * 0.6})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const box = (x, y, w, h, col, rad = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, rad); c.fill(); };
  // work inside a region, in millimetres from its top left
  const inMM = (reg, k, fn) => {
    c.save(); c.beginPath(); c.rect(reg.x - 1, reg.y - 1, reg.w + 2, reg.h + 2); c.clip();
    c.translate(reg.x, reg.y); c.scale(k, k); fn(); c.restore();
  };
  const fill = (reg, col) => { c.fillStyle = col; c.fillRect(reg.x - 2, reg.y - 2, reg.w + 4, reg.h + 4); };

  fill(R.top, STEEL); fill(R.sideR, STEEL); fill(R.sideL, STEEL); fill(R.back, "#262625");
  fill(R.front, PLASTIC); fill(R.chas, "#3d3c38"); fill(R.inner, "#453e37"); fill(R.end, "#564c43");
  fill(R.under, "#242423"); fill(R.foot, "#1c1b1a"); fill(R.barrel, "#77766f"); fill(R.cap, "#85847c");

  // a slot pressed in: light lip above and left, dark below
  const slot = (x, y, w, h) => {
    box(x - 0.2, y - 1.1, w + 0.4, h + 1, "rgba(0,0,0,0.55)", 1.6);
    box(x - 0.1, y + 0.3, w + 1, h + 0.7, "rgba(150,146,138,0.55)", 1.6);
    box(x, y, w, h, "#0d0d0c", 1.5);
  };
  const screw = (x, y) => {
    dab(x, y + 0.6, 4.6, "0,0,0", 0.7);
    c.fillStyle = "#6b6a65"; c.beginPath(); c.arc(x, y, 2.7, 0, 7); c.fill();
    c.strokeStyle = "#232322"; c.lineWidth = 0.9;
    c.beginPath(); c.moveTo(x - 1.7, y - 0.9); c.lineTo(x + 1.7, y + 0.9); c.moveTo(x + 0.9, y - 1.7); c.lineTo(x - 0.9, y + 1.7); c.stroke();
  };

  // soft ragged rust: one band hanging from an edge at y = y0, going down the region
  const rustBand = (x0, x1, y0, depth, runs, seed) => {
    const m = vnoise(seed);
    for (let x = x0; x <= x1; x += 0.9) {
      const d = depth(x) * (0.45 + 0.8 * m(x / 13, 1) + 0.35 * m(x / 4, 9));
      if (d <= 0.3) continue;
      for (let i = 0; i < d * 1.5; i++) {
        const t = rand() ** 1.25;
        const y = y0 + t * d + rr(-0.8, 0.8);
        const tone = m(x / 6, y / 6);
        const col = tone < 0.4 ? "69,50,39" : tone < 0.68 ? "94,68,49" : "111,85,63";
        dab(x + rr(-1.6, 1.6), y, rr(1.1, 3.2), col, (1 - t * 0.6) * rr(0.35, 0.75));
      }
      dab(x, y0 + 0.8, 2.6, "96,69,50", 0.7);
    }
    for (const [x, len, w] of runs) {
      let px = x;
      for (let s = 0; s < len; s += 0.8) {
        px += rr(-0.25, 0.25);
        const f = 1 - s / len;
        dab(px, y0 + depth(x) * 0.5 + s, w * (0.4 + 0.6 * f), "92,66,48", 0.32 * f + 0.05);
      }
    }
    for (let i = 0; i < (x1 - x0) * 0.8; i++) {      // tiny shallow pits
      const x = rr(x0, x1), d = depth(x);
      if (d > 3) dab(x, y0 + rr(0.5, d * 0.7), rr(0.5, 0.9), "62,42,31", 0.5);
    }
  };

  // ---- top of the cover: u from the left, v from the back edge ----
  inMM(R.top, K, () => {
    const banks = [[26, 10], [172, 10]];
    for (const [bx, n] of banks) {
      for (let i = 0; i < n; i++) {
        const x = bx + i * 8.4;
        slot(x, 26, 3.8, 48);
      }
      // thin grey dust lying in and across the slots, heaviest toward the back
      for (let i = 0; i < n; i++) {
        const x = bx + i * 8.4 + 1.9;
        const heavy = 0.45 + 0.7 * n1(i * 0.7 + bx, 3);
        for (let k = 0; k < 46; k++) {
          const t = rand() ** 1.6;
          dab(x + rr(-1.6, 1.6), 27 + t * 46, rr(1, 2.6), "150,146,137", rr(0.15, 0.4) * heavy * (1 - t * 0.55));
        }
      }
      for (let k = 0; k < 130; k++) dab(bx + rr(-4, n * 8.4 + 1), rr(20, 62), rr(3, 8), "142,139,131", rr(0.015, 0.05));
    }
    // mark left by a strip of sticky tape, holding dirt
    c.save(); c.translate(183, 124); c.rotate(-0.2);
    const hw = 46, hh = 17;
    // how far the torn ends and long edges wander
    const endX = (y, s) => hw - 7 * n2(y / 5 + (s > 0 ? 3 : 19), 2) - 2 * n2(y / 1.6, s + 5);
    const edgeY = (x, s) => hh - 3 * n1(x / 17, s + 9) - 1.4 * n2(x / 3, s + 4);
    for (let i = 0; i < 2600; i++) {                 // faint, patchy glue
      const x = rr(-hw, hw), y = rr(-hh, hh);
      if (Math.abs(x) > endX(y, Math.sign(x)) - 0.8 || Math.abs(y) > edgeY(x, Math.sign(y)) - 0.6) continue;
      const patch = n1(x / 14 + 7, y / 9 + 3);
      dab(x, y, rr(1.2, 3.6), patch > 0.5 ? "132,122,103" : "112,100,82", rr(0.03, 0.11) * (0.4 + patch));
    }
    for (let i = 0; i < 2100; i++) {                 // grime caught on it, thick at the ends, broken along the sides
      let x, y, a = rr(0.1, 0.34);
      if (rand() < 0.55) {
        x = rr(-hw + 4, hw - 4); const s = rand() < 0.5 ? -1 : 1; y = s * (edgeY(x, s) - rand() ** 2 * 4);
        a *= Math.max(0, n1(x / 15 + 2, s + 4) * 2.2 - 0.6);
        if (a < 0.02) continue;
      } else {
        y = rr(-hh + 1, hh - 1); const s = rand() < 0.5 ? -1 : 1; x = s * (endX(y, s) - rand() ** 2 * 9);
        if (s < 0) a *= 1.3;
      }
      dab(x, y, rr(0.6, 2), rand() < 0.5 ? "135,124,104" : "100,86,66", a);
    }
    for (let i = 0; i < 110; i++) dab(rr(-hw + 5, hw - 5), rr(-hh + 3, hh - 3), rr(0.5, 1.3), rand() < 0.5 ? "160,152,134" : "14,12,10", rr(0.3, 0.65));
    c.restore();
    // pressed edge where the lid folds down at the front
    box(0, 170, 276, 0.9, "rgba(150,146,138,0.3)");
    rustBand(0, 276, 0, (u) => 6.5 + 8 * Math.max(0, 1 - Math.abs(u - 62) / 90) - 3.5 * Math.max(0, 1 - Math.abs(u - 185) / 45), [[52, 18, 3.5], [74, 11, 2.6]], 41);
  });

  // ---- sides: drawn as seen (u along depth, v down), then turned into a column ----
  const side = (reg, backAtRight, seed) => {
    c.save(); c.beginPath(); c.rect(reg.x - 1, reg.y - 1, reg.w + 2, reg.h + 2); c.clip();
    c.translate(reg.x + reg.w, reg.y); c.rotate(Math.PI / 2); c.scale(K, K);
    screw(14, 36); screw(158, 36);
    box(0, 45.5, 172, 0.8, "rgba(0,0,0,0.5)"); box(0, 46.3, 172, 0.8, "rgba(150,146,138,0.28)");
    rustBand(backAtRight ? 118 : 0, backAtRight ? 172 : 54, 0, (u) => { const d = backAtRight ? 172 - u : u; return Math.max(0, 8 * (1 - d / 46)); }, [], seed);
    const bx = backAtRight ? 171 : 1;
    for (let i = 0; i < 90; i++) { const t = rand(); dab(bx + rr(-2.5, 2.5), t * 36, rr(1, 2.8), "92,66,48", (1 - t) * 0.55); }
    c.restore();
  };
  side(R.sideR, true, 53);
  side(R.sideL, false, 67);

  // ---- back, as seen from behind: u from the left, v from the top ----
  inMM(R.back, K, () => {
    const text = (s, x, y, size = 6) => { c.font = `600 ${size}px Arial, sans-serif`; c.textAlign = "center"; c.fillStyle = "#98968c"; c.fillText(s, x, y); };
    for (let i = 0; i < 7; i++) slot(13 + i * 7, 17, 3, 24);
    for (let i = 0; i < 260; i++) dab(rr(13, 58), 17 + rr(0, 24), rr(0.8, 2), "148,144,135", rr(0.05, 0.22));
    // jack collars under the two threaded sockets
    for (const [u, label] of [[138 - 62, "TO TV"], [138 - 18, "CABLE IN"]]) {
      c.fillStyle = "#0e0e0d"; c.beginPath(); c.arc(u, 29.5, 10.5, 0, 7); c.fill();
      c.fillStyle = "#5f5e58"; c.beginPath(); c.arc(u, 29.5, 8.6, 0, 7); c.fill();
      text(label, u, 47.5);
    }
    box(158, 21, 26, 14, "#0e0e0d", 2); box(160, 23, 11, 10, "#55544f", 1); box(160, 23, 11, 1.4, "#8a887f");
    text("3  4", 171, 17, 6.5); text("CHANNEL", 171, 45);
    c.fillStyle = "#0e0e0d"; c.beginPath(); c.arc(238, 31, 8, 0, 7); c.fill();
    c.fillStyle = "#34332f"; c.beginPath(); c.arc(238, 31, 5.6, 0, 7); c.fill();
    c.fillStyle = "#080807"; c.beginPath(); c.arc(238, 32, 3.4, 0, 7); c.fill();
    text("AC 120V 60Hz", 238, 47.5, 5.5);
    screw(8, 44); screw(268, 44); screw(205, 44);
    // rust from the top edge; u runs the other way from the top face
    rustBand(0, 276, 0, (u) => 7 + 9 * Math.max(0, 1 - Math.abs(u - 214) / 90) - 3 * Math.max(0, 1 - Math.abs(u - 100) / 50) - 3.5 * Math.max(0, 1 - Math.abs(u - 171) / 30), [[198, 34, 4.2], [221, 24, 3.2], [256, 15, 2.6], [88, 9, 2.4], [8, 20, 2.6]], 79);
  });

  // ---- plastic front: u from the left, v from the back of its top ledge ----
  inMM(R.front, KF, () => {
    const ink = "#c3bbab";
    const text = (s, x, y, size, col = ink, sp = 0.5) => { c.font = `700 ${size}px Arial, sans-serif`; c.letterSpacing = `${sp}px`; c.textAlign = "center"; c.fillStyle = col; c.fillText(s, x, y); c.letterSpacing = "0px"; };
    // top ledge and chamfer catch more light and have yellowed a little
    const g = c.createLinearGradient(0, 0, 0, 34);
    g.addColorStop(0, "rgba(140,126,98,0.34)"); g.addColorStop(1, "rgba(140,126,98,0)");
    c.fillStyle = g; c.fillRect(0, 0, 280, 34);
    box(0, 12, 280, 1, "rgba(190,178,158,0.45)");
    box(4, 55.6, 272, 1.1, "rgba(25,20,16,0.7)"); box(4, 56.7, 272, 0.9, "rgba(170,158,140,0.4)");

    text("VANTREX", 31, 31, 8.4, ink, 0.7);
    text("CABLE CONVERTER", 31, 39, 3.9, "#a39b8d", 0.3);

    // number window
    box(61, 19.5, 68, 31, "rgba(20,16,13,0.75)", 3);
    box(62, 21.6, 68, 30, "rgba(178,166,146,0.55)", 3);
    box(62.5, 21, 65, 28, "#1b221f", 2);
    c.strokeStyle = "rgba(120,140,128,0.13)"; c.lineWidth = 2; c.lineCap = "round";
    for (const dx of [84, 99]) {
      for (const [a, b, d, e] of [[1, 0, 8, 0], [0, 1, 0, 8.5], [9, 1, 9, 8.5], [1, 9.5, 8, 9.5], [0, 10.5, 0, 18], [9, 10.5, 9, 18], [1, 19, 8, 19]]) {
        c.beginPath(); c.moveTo(dx + a, 25.5 + b); c.lineTo(dx + d, 25.5 + e); c.stroke();
      }
    }
    const haze = c.createLinearGradient(0, 49, 0, 24);
    haze.addColorStop(0, "rgba(140,139,128,0.42)"); haze.addColorStop(0.35, "rgba(140,139,128,0.13)"); haze.addColorStop(1, "rgba(140,139,128,0.02)");
    c.fillStyle = haze; c.beginPath(); c.roundRect(62.5, 21, 65, 28, 2); c.fill();
    for (let i = 0; i < 240; i++) { const t = rand() ** 2.4; dab(rr(64, 126), 47.5 - t * 24, rr(0.7, 1.6), "154,152,140", rr(0.04, 0.12) * (1 - t * 0.6)); }

    const button = (x, y, w, h) => {
      box(x - 1.6, y - 1.8, w + 3.2, h + 3.2, "rgba(18,14,11,0.82)", 3);
      box(x - 1, y + 0.6, w + 2, h + 1.8, "rgba(178,166,146,0.45)", 3);
      box(x, y, w, h, "#3a342f", 2);
      box(x + 0.8, y + 0.5, w - 1.6, 1.5, "rgba(190,180,162,0.6)", 1);
      box(x + 0.8, y + h - 2.2, w - 1.6, 2, "rgba(10,8,6,0.55)", 1);
    };
    const arrow = (x, y, s) => { c.fillStyle = ink; c.beginPath(); c.moveTo(x - 3.2, y - 1.8 * s); c.lineTo(x + 3.2, y - 1.8 * s); c.lineTo(x, y + 2.4 * s); c.fill(); };
    button(148, 34, 21, 13); button(176, 34, 21, 13);
    arrow(158.5, 40.3, 1); arrow(186.5, 40.7, -1);
    text("CHANNEL", 172.5, 28, 5.6);
    button(234, 34, 29, 13);
    text("POWER", 248.5, 28, 5.6);
    // remote control lens
    box(207, 35, 17, 11, "rgba(170,158,140,0.5)", 3); box(207, 34, 17, 11, "#211513", 3); box(209, 35.3, 13, 2, "rgba(130,100,90,0.45)", 1);
    // grime settled round the keys and in the seam
    for (const [x, y, w] of [[148, 48.5, 21], [176, 48.5, 21], [234, 48.5, 29], [62, 52, 66]]) for (let i = 0; i < w; i++) dab(x + rr(0, w), y + rr(-0.8, 1.6), rr(1, 2.4), "88,78,64", rr(0.15, 0.35));

    // cracked corner: a break across it, with a finer hair running on into the face
    const hair = (pts, w0, w1) => {
      const path = [];
      for (let s = 0; s < pts.length - 1; s++) {
        const [ax, ay] = pts[s], [bx, by] = pts[s + 1];
        for (let i = 0; i < 6; i++) { const t = i / 6; path.push([ax + (bx - ax) * t + rr(-0.18, 0.18), ay + (by - ay) * t + rr(-0.18, 0.18)]); }
      }
      path.push(pts[pts.length - 1]);
      c.lineCap = "round";
      for (let i = 0; i < path.length - 1; i++) {
        const w = w0 + (w1 - w0) * (i / (path.length - 1));
        const [a, b] = [path[i], path[i + 1]];
        c.strokeStyle = "rgba(172,158,136,0.5)"; c.lineWidth = w * 0.7;
        c.beginPath(); c.moveTo(a[0] + w * 0.25, a[1] + w * 0.75); c.lineTo(b[0] + w * 0.25, b[1] + w * 0.75); c.stroke();
        c.strokeStyle = "#140f0c"; c.lineWidth = w;
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      }
    };
    hair([[280, 32], [269, 27], [259, 22.5], [242, 18], [228, 12.5], [225, 5], [224, 0]], 2.1, 0.6);
    hair([[259, 22], [251, 23.5], [238, 23], [228, 26], [221, 30.5]], 1.2, 0.15);
  });

  // ---- chassis seen past the loose front ----
  inMM(R.chas, K, () => {
    box(8, 8, 260, 40, "#4a5142", 1);
    box(8, 8, 260, 1.5, "#7a7c68");
    for (let x = 14; x < 254; ) {
      const w = rr(3, 11), h = rr(6, 21), y = 40 - h;
      box(x, y + 1.5, w, h, "rgba(10,10,8,0.6)", 1);
      box(x, y, w, h, ["#626056", "#2b2a27", "#6c5e47", "#4c4e47"][Math.floor(rand() * 4)], 1.5);
      x += w + rr(1.5, 14);
    }
    // bare steel edges of the cover and tray
    box(0, 0, 276, 3, "#69685f"); box(0, 50, 276, 4, "#5b5a53");
    box(0, 0, 3, 54, "#69685f"); box(273, 0, 3, 54, "#69685f");
    for (let i = 0; i < 500; i++) dab(rr(4, 272), 50 - rand() ** 2 * 40, rr(1.5, 5), "146,141,130", rr(0.04, 0.14));
  });

  // inside of the loose front: thin wall, pale at its edge
  c.strokeStyle = "#9b8e7c"; c.lineWidth = 2;
  c.strokeRect(R.inner.x + 1, R.inner.y + 1, R.inner.w - 2, R.inner.h - 2);
  for (const u of [26, 70, 112, 138]) { box(R.inner.x + u, R.inner.y + 7, 4, 18, "#6a6056", 1); box(R.inner.x + u, R.inner.y + 23, 4, 2, "#241f1a"); }
  for (let i = 0; i < 90; i++) dab(R.inner.x + rr(3, 147), R.inner.y + 30 - rand() ** 2 * 22, rr(2, 4), "140,132,118", rr(0.05, 0.16));
  box(R.end.x + 1.5, R.end.y, 1.5, R.end.h, "rgba(22,17,13,0.6)");

  // threaded sockets, dull and chalky
  for (let y = R.barrel.y + 2; y < R.barrel.y + 13; y += 3.4) { box(R.barrel.x, y, R.barrel.w, 1.2, "#3d3c38"); box(R.barrel.x, y + 1.2, R.barrel.w, 1, "#a3a298"); }
  for (let i = 0; i < 60; i++) dab(R.barrel.x + rr(0, R.barrel.w), R.barrel.y + rr(0, 18), rr(1, 3), "150,150,142", rr(0.1, 0.3));
  const cx = R.cap.x + 16, cy = R.cap.y + 16;
  const disc = (r, col) => { c.fillStyle = col; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); };
  disc(12.5, "#a09f95"); disc(10, "#55544e"); disc(8, "#cfcbbd"); disc(7, "#1a1917"); disc(2.4, "#8d8468");

  // old surface: fine grain and a slow unevenness everywhere
  const img = c.getImageData(0, 0, SIZE, SIZE), d = img.data;
  const g1 = vnoise(101), g2 = vnoise(131), g3 = vnoise(151);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = (y * SIZE + x) * 4;
    const slow = (g1(x / 46, y / 46) - 0.5) * 0.17 + (g2(x / 15, y / 15) - 0.5) * 0.07;
    const fine = (g3(x / 1.7, y / 1.7) - 0.5) * 0.1 + (rand() - 0.5) * 0.04;
    const lum = (d[i] + d[i + 1] + d[i + 2]) / 3;
    const add = (slow + fine) * (lum * 0.6 + 26);
    d[i] += add + slow * 4; d[i + 1] += add; d[i + 2] += add - slow * 6;
  }
  c.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---- geometry ----
function mesher() {
  const pos = [], nor = [], uv = [];
  const V = (a) => new THREE.Vector3(...a);
  const push = (p, n, t) => { pos.push(...p); nor.push(n.x, n.y, n.z); uv.push(t[0] / SIZE, 1 - t[1] / SIZE); };
  return {
    // flat polygon, corners anticlockwise seen from outside; map gives atlas pixels
    poly(pts, map) {
      for (let i = 1; i < pts.length - 1; i++) {
        const tri = [pts[0], pts[i], pts[i + 1]];
        const n = V(tri[1]).sub(V(tri[0])).cross(V(tri[2]).sub(V(tri[0]))).normalize();
        for (const p of tri) push(p, n, map(p));
      }
    },
    smoothQuad(pts, normals, uvs) {
      for (const i of [0, 1, 2, 0, 2, 3]) push(pts[i], normals[i], uvs[i]);
    },
    build(origin = [0, 0, 0]) {
      const g = new THREE.BufferGeometry();
      const p = pos.map((v, i) => (v - origin[i % 3]) / 1000);
      g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return g;
    },
  };
}

export default function make() {
  const map = paint();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.6, metalness: 0.08 });
  const root = new THREE.Group();
  root.name = "cable box";

  // steel cover
  const body = mesher();
  const sec = [[-HW, Y0], [HW, Y0], [HW, Y1 - CH], [HW - CH, Y1], [-HW + CH, Y1], [-HW, Y1 - CH]];
  const at = (i, z) => [sec[i][0], sec[i][1], z];
  const topMap = (p) => [R.top.x + (p[0] + HW) * K, R.top.y + (p[2] - ZB) * K];
  const rightMap = (p) => [R.sideR.x + R.sideR.w - (Y1 - p[1]) * K, R.sideR.y + (ZF - p[2]) * K];
  const leftMap = (p) => [R.sideL.x + R.sideL.w - (Y1 - p[1]) * K, R.sideL.y + (p[2] - ZB) * K];
  const underMap = (p) => [R.under.x + (p[0] + HW) * 0.25, R.under.y + (p[2] - ZB) * 0.25];
  const faceMaps = [underMap, rightMap, topMap, topMap, topMap, leftMap];
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    body.poly([at(i, ZF), at(i, ZB), at(j, ZB), at(j, ZF)], faceMaps[i]);
  }
  body.poly(sec.map((_, i) => at(i, ZF)), (p) => [R.chas.x + (p[0] + HW) * K, R.chas.y + (Y1 - p[1]) * K]);
  body.poly(sec.map((_, i) => at(5 - i, ZB)), (p) => [R.back.x + (HW - p[0]) * K, R.back.y + (Y1 - p[1]) * K]);

  // two threaded sockets behind
  const SIDES = 10, RS = 6.2, LEN = 9;
  for (const x of [62, 18]) {
    const ring = [];
    for (let i = 0; i <= SIDES; i++) {
      const a = (i / SIDES) * Math.PI * 2;
      ring.push({ n: new THREE.Vector3(Math.cos(a), Math.sin(a), 0), x: x + Math.cos(a) * RS, y: 30 + Math.sin(a) * RS, a });
    }
    for (let i = 0; i < SIDES; i++) {
      const p = ring[i], q = ring[i + 1];
      const u0 = R.barrel.x + (i / SIDES) * R.barrel.w, u1 = R.barrel.x + ((i + 1) / SIDES) * R.barrel.w;
      body.smoothQuad([[p.x, p.y, ZB], [p.x, p.y, ZB - LEN], [q.x, q.y, ZB - LEN], [q.x, q.y, ZB]], [p.n, p.n, q.n, q.n],
        [[u0, R.barrel.y + 15], [u0, R.barrel.y + 1], [u1, R.barrel.y + 1], [u1, R.barrel.y + 15]]);
    }
    const cap = ring.slice(0, SIDES).reverse().map((p) => [p.x, p.y, ZB - LEN]);
    body.poly(cap, (p) => [R.cap.x + 16 - (p[0] - x) * 2, R.cap.y + 16 - (p[1] - 30) * 2]);
  }

  // four low rubber feet, a flat face turned outward
  for (const fx of [-112, 112]) for (const [fz, out] of [[ZF - 16, 1], [ZB + 18, -1]]) {
    const tri = out > 0
      ? [[fx - 9, fz + 5], [fx + 9, fz + 5], [fx, fz - 9]]
      : [[fx + 9, fz - 5], [fx - 9, fz - 5], [fx, fz + 9]];
    for (let i = 0; i < 3; i++) {
      const [ax, az] = tri[i], [bx, bz] = tri[(i + 1) % 3];
      const q = [[ax, Y0, az], [bx, Y0, bz], [bx, 0, bz], [ax, 0, az]];
      const n = new THREE.Vector3(bx - ax, 0, bz - az).cross(new THREE.Vector3(0, -1, 0));
      if (n.x * ((ax + bx) / 2 - fx) + n.z * ((az + bz) / 2 - fz) < 0) q.reverse();
      body.poly(q, (p) => [R.foot.x + 20 + (p[0] - fx) + (p[2] - fz) * 0.5, R.foot.y + 20 - p[1] * 1.5]);
    }
    const under = tri.map(([x, z]) => [x, 0, z]);
    const up = (under[1][2] - under[0][2]) * (under[2][0] - under[0][0]) - (under[1][0] - under[0][0]) * (under[2][2] - under[0][2]);
    if (up > 0) under.reverse();
    body.poly(under, (p) => [R.foot.x + 20 + (p[0] - fx), R.foot.y + 15 + (p[2] - fz)]);
  }

  const cover = new THREE.Mesh(body.build(), mat);
  cover.name = "cover";
  root.add(cover);

  // plastic front, sprung loose at the right end; its cracked corner has sunk in
  const f = mesher();
  const A = [5, ZF], B = [5, ZF + 17], D = [54, ZF + 9.5], E = [60, ZF + 5], F = [60, ZF];
  const P = (s, x) => [x, s[0], s[1]];
  const L = -PW, Rt = PW;
  const topLen = 5, chamLen = Math.hypot(6, 4.5), frontLen = Math.hypot(49, 7.5);
  const vOf = (y, z) => {
    if (y >= 59.99) return topLen * (z - F[1]) / (E[1] - F[1]);
    if (y >= D[0]) return topLen + chamLen * (E[0] - y) / (E[0] - D[0]);
    return topLen + chamLen + frontLen * (D[0] - y) / (D[0] - B[0]);
  };
  const fMap = (p) => [R.front.x + (p[0] + PW) * KF, R.front.y + vOf(p[1], p[2]) * KF];
  const rimMap = (p) => [R.end.x + 2 + (p[2] - ZF) * 1.15, R.end.y + 3 + (60 - p[1]) * 1.18];
  const tr = (37 - B[0]) / (D[0] - B[0]);
  const Rp = [Rt, 37, B[1] + (D[1] - B[1]) * tr];         // where the break meets the end
  const Tp = [88, D[0], D[1]];                              // and the top edge
  const C = [Rt, D[0] - 0.8, D[1] - 4];                     // the corner, pushed in

  f.poly([P(A, L), P(A, Rt), P(B, Rt), P(B, L)], (p) => [R.inner.x + 4 + ((p[0] + PW) / 280) * 142, R.inner.y + 6 + (p[2] - ZF) * 0.5]);
  f.poly([P(B, L), P(B, Rt), Rp, Tp, P(D, L)], fMap);
  f.poly([Rp, C, Tp], fMap);
  f.poly([P(D, L), Tp, C, P(E, Rt), P(E, L)], fMap);
  f.poly([P(E, L), P(E, Rt), P(F, Rt), P(F, L)], fMap);
  f.poly([P(F, L), P(F, Rt), P(A, Rt), P(A, L)], (p) => [R.inner.x + ((Rt - p[0]) / 280) * R.inner.w, R.inner.y + ((60 - p[1]) / 55) * R.inner.h]);
  f.poly([A, B, D, E, F].map((s) => P(s, L)), rimMap);
  f.poly([P(A, Rt), P(F, Rt), P(E, Rt), C, Rp, P(B, Rt)], rimMap);

  const hinge = [L, 32, ZF];
  const front = new THREE.Mesh(f.build(hinge), mat);
  front.name = "front panel";
  front.position.set(hinge[0] / 1000, hinge[1] / 1000, hinge[2] / 1000);
  front.rotation.set(0, THREE.MathUtils.degToRad(-4.2), THREE.MathUtils.degToRad(-0.6));
  root.add(front);

  for (const m of root.children) m.position.z -= 0.005;   // middle of the whole thing over the origin
  return root;
}
