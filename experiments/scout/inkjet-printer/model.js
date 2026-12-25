import * as THREE from "three";

// A home inkjet printer, left behind in an empty office. Built in millimetres,
// scaled to metres at the end. One canvas atlas, one material.

const TEX = 1024, PAD = 4;
const DEG = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// body
const HW = 210, HD = 135, R = 28;
const MOUTH = { x: 155, y0: 30, y1: 78, back: 58 };
const CAV = { x: 172, z0: -56, z1: 84, floor: 95 };
// cover: pivot on the right hinge, lifted, and sagging on the side that came off
const HINGE = V(160, 172, -54);
const LIFT = 40 * DEG, SAG = 10 * DEG;
const COVER = { x0: -320, x1: 6, d: 142, t: 8 };

const PALE = "#a4a6a1", DARK = "#4b4e51";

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

// ---------------------------------------------------------------- paint helpers
function dab(g, x, y, r, rgb, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(0.55, `rgba(${rgb},${a * 0.8})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}
// a soft ragged patch made of many faint dabs
function patch(g, rand, cx, cy, rx, ry, n, rgb, a, r0 = 2, r1 = 8) {
  for (let i = 0; i < n; i++) {
    const t = rand() * Math.PI * 2, d = Math.pow(rand(), 0.75);
    dab(g, cx + Math.cos(t) * d * rx, cy + Math.sin(t) * d * ry, r0 + rand() * (r1 - r0), rgb, a * (0.5 + rand()));
  }
}
// dried ink: a ragged body of small dabs, a darker tide line, a few flecks
function ink(g, rand, cx, cy, rx, ry, rgb, a) {
  const p1 = rand() * 7, p2 = rand() * 7, p3 = rand() * 7;
  const edge = (t) => 1 + 0.28 * Math.sin(2 * t + p1) + 0.2 * Math.sin(5 * t + p2) + 0.13 * Math.sin(9 * t + p3);
  const at = (d) => {
    const t = rand() * Math.PI * 2, k = d * edge(t);
    return [cx + Math.cos(t) * k * rx, cy + Math.sin(t) * k * ry];
  };
  const n = Math.round(rx * ry * 0.3) + 30;
  const big = Math.min(rx, ry);
  for (let i = 0; i < n; i++) dab(g, ...at(Math.sqrt(rand()) * 0.75), big * (0.18 + rand() * 0.22) + 1.5, rgb, a * (0.1 + rand() * 0.14));
  for (let i = 0; i < n * 1.4; i++) dab(g, ...at(0.6 + rand() * 0.4), 1.6 + rand() * 3, rgb, a * (0.1 + rand() * 0.22));
  for (let i = 0; i < 5; i++) dab(g, ...at(Math.sqrt(rand()) * 0.45), big * 0.3 + rand() * 4, rgb, a * 0.3);
  for (let i = 0; i < 5; i++) dab(g, ...at(1.15 + rand() * 0.35), 1 + rand() * 1.5, rgb, a * 0.55);
}
// a run that thins and fades
function run(g, rand, x, y, len, w, rgb, a) {
  let px = x;
  for (let i = 0; i < len; i += 1.2) {
    const k = i / len;
    px += (rand() - 0.5) * 0.5;
    dab(g, px, y + i, w * (1 - 0.6 * k), rgb, a * (1 - k * 0.7) * 0.5);
  }
  dab(g, px, y + len, w * 0.9, rgb, a * 0.35);
}
// a moulded seam: shadow line with a light lip under it
function seam(g, pts, a = 1) {
  const line = (dy, style, w) => {
    g.strokeStyle = style; g.lineWidth = w; g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1] + dy) : g.moveTo(p[0], p[1] + dy)));
    g.stroke();
  };
  line(0, `rgba(30,30,28,${0.55 * a})`, 1.7);
  line(1.6, `rgba(240,240,232,${0.38 * a})`, 1.2);
}
function slot(g, x, y, w, h, fill = "rgba(28,29,30,0.9)") {
  const r = Math.min(w, h) / 2;
  g.fillStyle = "rgba(20,20,20,0.35)"; g.beginPath(); g.roundRect(x, y - 1.1, w, h, r); g.fill();
  g.fillStyle = "rgba(235,235,228,0.4)"; g.beginPath(); g.roundRect(x, y + 1.3, w, h, r); g.fill();
  g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
}
function button(g, x, y, r) {
  g.fillStyle = "rgba(10,10,12,0.65)"; g.beginPath(); g.arc(x, y + 0.8, r + 1.6, 0, 7); g.fill();
  g.fillStyle = "#62666a"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.lineWidth = 1.2;
  g.strokeStyle = "rgba(215,216,210,0.6)"; g.beginPath(); g.arc(x, y, r - 0.6, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  g.strokeStyle = "rgba(15,15,18,0.7)"; g.beginPath(); g.arc(x, y, r - 0.6, Math.PI * 0.05, Math.PI * 0.95); g.stroke();
}
function text(g, s, x, y, size, color, weight = 600, align = "center") {
  g.font = `${weight} ${size}px Helvetica, Arial, sans-serif`;
  g.textAlign = align; g.textBaseline = "middle";
  g.fillStyle = color; g.fillText(s, x, y);
}
// old plastic: slow yellowing and a little grime
function yellow(g, rand, w, h, a) {
  patch(g, rand, w * 0.6, h * 0.35, w * 0.55, h * 0.6, 24, "158,147,116", a * 0.13, h * 0.2, h * 0.55);
}

const DUST = "214,214,208", GRIME = "98,90,76";
const BLUE = "46,78,122", MAGENTA = "124,48,92", BLACK = "17,17,20";

// ---------------------------------------------------------------- charts
// every chart is drawn in mm, x right and y down
function charts() {
  const c = {};
  const add = (name, w, h, s, base, paint) => (c[name] = { name, w, h, s, base, paint });

  // front face (dark), with the control slope above it
  add("front", 364, 186, 1.35, DARK, (g, rand) => {
    const Y = (v) => 186 - v;
    // shallow crowning of the top lip, pale like the rest of the shell
    g.fillStyle = PALE; g.fillRect(-4, -4, 372, Y(174) + 4);
    seam(g, [[0, Y(174)], [364, Y(174)]]);
    seam(g, [[0, Y(139)], [364, Y(139)]], 0.9);
    // control strip
    button(g, 325, Y(156), 8.5);
    g.strokeStyle = "rgba(222,222,214,0.85)"; g.lineWidth = 1.5;
    g.beginPath(); g.arc(325, Y(156), 3.6, -1.1, Math.PI + 1.1); g.stroke();
    g.beginPath(); g.moveTo(325, Y(161.5)); g.lineTo(325, Y(156)); g.stroke();
    text(g, "POWER", 325, Y(143.6), 6.6, "rgba(214,214,206,0.8)");
    button(g, 291, Y(156), 6); text(g, "FEED", 291, Y(144), 6, "rgba(214,214,206,0.72)");
    button(g, 265, Y(156), 6); text(g, "STOP", 265, Y(144), 6, "rgba(214,214,206,0.72)");
    slot(g, 238, Y(159), 9, 5, "#56664f"); slot(g, 238, Y(150), 9, 5, "#6e5a3c");
    text(g, "VELLOR", 30, Y(156), 14, "rgba(216,216,208,0.82)", 700, "left");
    text(g, "PJ-240", 104, Y(155), 8, "rgba(216,216,208,0.6)", 500, "left");
    // mouth surround and lower seam
    const x0 = 182 - MOUTH.x, x1 = 182 + MOUTH.x;
    seam(g, [[x0 - 7, Y(MOUTH.y0 - 6)], [x0 - 7, Y(MOUTH.y1 + 7)], [x1 + 7, Y(MOUTH.y1 + 7)], [x1 + 7, Y(MOUTH.y0 - 6)]], 0.9);
    g.strokeStyle = "rgba(190,192,190,0.45)"; g.lineWidth = 2;
    g.strokeRect(x0 - 1, Y(MOUTH.y1) - 1, x1 - x0 + 2, MOUTH.y1 - MOUTH.y0 + 2);
    seam(g, [[0, Y(16)], [364, Y(16)]], 0.7);
    text(g, "PHOTO COLOUR INKJET", 334, Y(104), 6.4, "rgba(208,208,200,0.55)", 500, "right");
    // dust settled along the top of the mouth and into the corners
    patch(g, rand, 182, Y(10), 180, 7, 130, GRIME, 0.09, 3, 9);
    // dried ink round the mouth
    ink(g, rand, 54, Y(83), 40, 15, BLUE, 1);
    ink(g, rand, 24, Y(66), 15, 27, BLACK, 1);
    ink(g, rand, 92, Y(86), 20, 10, BLACK, 0.95);
    ink(g, rand, 17, Y(36), 12, 20, MAGENTA, 0.95);
    run(g, rand, 36, Y(58), 34, 4, BLACK, 0.95);
    ink(g, rand, 110, Y(22), 38, 9, MAGENTA, 0.95);
    ink(g, rand, 262, Y(23), 46, 10, BLUE, 0.9);
    run(g, rand, 88, Y(26), 18, 4.2, MAGENTA, 0.95);
    run(g, rand, 246, Y(26), 19, 4, BLUE, 0.95);
    ink(g, rand, 338, Y(58), 17, 28, MAGENTA, 1);
    ink(g, rand, 312, Y(83), 30, 11, BLACK, 0.95);
    ink(g, rand, 292, Y(82), 15, 8, BLUE, 0.85);
    run(g, rand, 346, Y(38), 24, 3.6, MAGENTA, 0.9);
  });

  // sides: u runs along the wall, y from the bottom
  const side = (name, sunny, seed, vents) => add(name, 300, 186, 0.95, PALE, (g, rand) => {
    const Y = (v) => 186 - v;
    if (sunny) yellow(g, rand, 300, 186, 1.0); else yellow(g, rand, 300, 90, 0.35);
    seam(g, [[0, Y(108)], [300, Y(108)]]);
    seam(g, [[0, Y(16)], [300, Y(16)]], 0.6);
    patch(g, rand, 150, Y(108), 150, 2.5, 120, GRIME, 0.09, 1.5, 4);
    patch(g, rand, 150, Y(8), 150, 6, 100, GRIME, 0.08, 3, 8);
    patch(g, rand, 150, Y(182), 140, 7, 110, DUST, 0.12, 3, 9);
    if (vents) for (let i = 0; i < 9; i++) slot(g, vents + i * 9, Y(84), 3.6, 40);
    else {
      seam(g, [[100, Y(92)], [190, Y(92)], [190, Y(62)], [100, Y(62)], [100, Y(92)]], 0.7);
    }
  });
  side("right", true, 3, 168);
  side("left", false, 4, 0);

  add("back", 364, 186, 0.95, PALE, (g, rand) => {
    const Y = (v) => 186 - v;
    seam(g, [[0, Y(108)], [364, Y(108)]]);
    seam(g, [[92, Y(16)], [92, Y(92)], [236, Y(92)], [236, Y(16)]], 0.9);
    slot(g, 150, Y(90), 28, 7);
    // usb and power sockets
    g.fillStyle = "#6a6c6c"; g.fillRect(260, Y(56), 24, 20);
    slot(g, 264, Y(51), 16, 11, "#161718");
    text(g, "USB", 272, Y(28), 7, "rgba(50,50,48,0.8)");
    button(g, 318, Y(46), 7); g.fillStyle = "#141516"; g.beginPath(); g.arc(318, Y(46), 3.6, 0, 7); g.fill();
    text(g, "24V", 318, Y(28), 7, "rgba(50,50,48,0.8)");
    for (let i = 0; i < 11; i++) slot(g, 26 + i * 8, Y(86), 3.2, 30);
    g.fillStyle = "#c3c1b4"; g.fillRect(112, Y(70), 96, 40);
    text(g, "VELLOR  PJ-240", 118, Y(62), 8.5, "#4a4842", 700, "left");
    text(g, "INPUT 24V  0.6A", 118, Y(51), 6.4, "#57554e", 500, "left");
    for (let i = 0, x = 118; i < 34; i++) { const w = 0.7 + rand() * 1.8; g.fillStyle = "#4a4842"; g.fillRect(x, Y(43), w, 9); x += w + 1.1; }
    patch(g, rand, 182, Y(10), 180, 7, 110, GRIME, 0.08, 3, 8);
    patch(g, rand, 182, Y(182), 170, 7, 130, DUST, 0.12, 3, 9);
  });

  // top deck, x = world x + 210, y = world z + 135
  add("deck", 420, 270, 1.0, PALE, (g, rand) => {
    const X = (x) => x + 210, Z = (z) => z + 135;
    yellow(g, rand, 420, 270, 1.25);
    // paper slot round the support
    slot(g, X(-150), Z(-108), 300, 15, "rgba(38,39,40,0.95)");
    seam(g, [[X(-168), Z(-113)], [X(168), Z(-113)]], 0.7);
    // rim of the opening
    g.strokeStyle = "rgba(232,232,224,0.55)"; g.lineWidth = 2.2;
    g.strokeRect(X(-CAV.x) - 1.5, Z(CAV.z0) - 1.5, CAV.x * 2 + 3, CAV.z1 - CAV.z0 + 3);
    seam(g, [[X(-188), Z(-70)], [X(-188), Z(97)]], 0.6);
    seam(g, [[X(188), Z(-70)], [X(188), Z(97)]], 0.6);
    // torn seat of the broken hinge
    slot(g, X(-158), Z(-66), 22, 8, "#55544e");
    // dust: the back deck and the left shoulder; the right front stays plain
    patch(g, rand, X(-100), Z(-78), 110, 24, 300, DUST, 0.19, 3, 10);
    patch(g, rand, X(178), Z(-88), 34, 36, 120, DUST, 0.18, 3, 10);
    patch(g, rand, X(-192), Z(20), 18, 100, 190, DUST, 0.18, 3, 9);
    patch(g, rand, X(20), Z(-118), 180, 7, 120, GRIME, 0.07, 2, 6);
  });

  add("coverTop", 326, 142, 0.95, PALE, (g, rand) => {
    yellow(g, rand, 326, 142, 1.3);
    seam(g, [[18, 22], [18, 118], [308, 118], [308, 22], [18, 22]], 0.6);
    slot(g, 133, 126, 60, 7, "rgba(70,70,66,0.8)");
    text(g, "VELLOR", 163, 70, 17, "rgba(82,83,80,0.75)", 700);
    patch(g, rand, 80, 40, 90, 45, 300, DUST, 0.17, 3, 11);
    patch(g, rand, 262, 26, 62, 24, 120, DUST, 0.13, 3, 9);
  });
  // underside, seen from the front while it hangs open
  add("coverUnder", 326, 142, 1.0, "#a3a49d", (g, rand) => {
    // y = 0 is the front edge
    seam(g, [[12, 10], [314, 10], [314, 130], [12, 130], [12, 10]], 0.9);
    for (const x of [70, 256]) seam(g, [[x, 12], [x, 128]], 0.8);
    seam(g, [[72, 34], [254, 34]], 0.6);
    g.fillStyle = "#c6c4b6"; g.fillRect(94, 52, 138, 58);
    g.fillStyle = "#484a4c"; g.fillRect(94, 52, 138, 13);
    text(g, "INK CARTRIDGES", 163, 59, 8.6, "#d2d1c6", 700);
    [["BK", "#2c2c30"], ["C", "#44708c"], ["M", "#87476c"], ["Y", "#a89a54"]].forEach(([s, col], i) => {
      g.fillStyle = col; g.fillRect(104 + i * 31, 72, 24, 17);
      text(g, s, 116 + i * 31, 99, 9, "#3c3c38", 700);
    });
    patch(g, rand, 24, 122, 30, 26, 60, GRIME, 0.08, 3, 9);
    patch(g, rand, 163, 8, 160, 7, 110, GRIME, 0.08, 2, 7);
  });

  add("supFront", 270, 126, 0.95, PALE, (g, rand) => {
    const Y = (v) => 126 - v;
    yellow(g, rand, 270, 126, 0.9);
    seam(g, [[55, Y(80)], [215, Y(80)]]);
    for (const x of [30, 232]) { slot(g, x, Y(52), 8, 46, "#8a8b85"); }
    seam(g, [[18, Y(8)], [252, Y(8)]], 0.6);
    text(g, "▲  LOAD PRINT SIDE UP", 135, Y(62), 8, "rgba(74,75,72,0.72)", 600);
    for (const x of [72, 135, 198]) seam(g, [[x, Y(116)], [x, Y(90)]], 0.45);
    patch(g, rand, 135, Y(5), 130, 9, 140, GRIME, 0.09, 2, 7);
    patch(g, rand, 135, Y(117), 62, 7, 80, DUST, 0.16, 2, 7);
  });
  add("supBack", 270, 126, 0.8, PALE, (g, rand) => {
    const Y = (v) => 126 - v;
    yellow(g, rand, 270, 126, 0.6);
    seam(g, [[20, Y(8)], [20, Y(68)], [250, Y(68)], [250, Y(8)]], 0.7);
    for (const x of [100, 135, 170]) seam(g, [[x, Y(8)], [x, Y(108)]], 0.55);
    patch(g, rand, 70, Y(30), 70, 30, 80, DUST, 0.09, 3, 10);
  });

  // catch tray: x = world x + 135, y = world z - 52
  add("trayTop", 270, 160, 1.05, "#54575a", (g, rand) => {
    const Z = (z) => z - 52;
    for (const x of [62, 208]) seam(g, [[x, Z(80)], [x, Z(182)]], 0.7);
    seam(g, [[14, Z(182)], [256, Z(182)]], 0.9);
    text(g, "A4   LETTER", 133, Z(174), 9, "rgba(208,208,200,0.6)", 600);
    ink(g, rand, 70, Z(146), 36, 21, BLUE, 1);
    ink(g, rand, 106, Z(157), 17, 13, MAGENTA, 0.95);
    ink(g, rand, 204, Z(140), 30, 19, BLACK, 0.8);
    ink(g, rand, 172, Z(152), 14, 11, MAGENTA, 0.9);
    ink(g, rand, 28, Z(140), 14, 17, BLACK, 0.85);
    // the hairline runs on from the split and thins to nothing
    const pts = [[190, Z(166)], [184, Z(155)], [185, Z(147)], [176, Z(136)], [173, Z(124)], [166, Z(114)]];
    for (let i = 0; i < pts.length - 1; i++) {
      const k = 1 - i / (pts.length - 1);
      g.strokeStyle = `rgba(16,16,18,${0.5 + 0.45 * k})`; g.lineWidth = 0.4 + 2.2 * k;
      g.beginPath(); g.moveTo(...pts[i]); g.lineTo(...pts[i + 1]); g.stroke();
      g.strokeStyle = `rgba(200,202,200,${0.7 * k})`; g.lineWidth = 0.3 + 1.2 * k;
      g.beginPath(); g.moveTo(pts[i][0] + 1.8, pts[i][1]); g.lineTo(pts[i + 1][0] + 1.8, pts[i + 1][1]); g.stroke();
    }
    patch(g, rand, 135, Z(66), 130, 12, 90, GRIME, 0.1, 3, 9);
  });
  add("trayBot", 270, 160, 0.5, "#45474a", (g) => {
    for (const x of [50, 135, 220]) seam(g, [[x, 20], [x, 140]], 0.7);
  });

  // inside: dim and dusty
  add("floor", 344, 140, 0.85, "#55554f", (g, rand) => {
    // y = 0 is the back wall
    g.fillStyle = "#2b2c2c"; g.fillRect(14, 58, 316, 22);
    for (let x = 26; x < 322; x += 17) { g.fillStyle = "#83847c"; g.fillRect(x, 58, 4, 22); g.fillStyle = "#32332f"; g.fillRect(x, 80, 4, 3); }
    g.fillStyle = "#77766b"; g.fillRect(10, 91, 324, 9);
    g.fillStyle = "#9d9e98"; g.fillRect(14, 112, 316, 5); g.fillStyle = "#2e2f2d"; g.fillRect(14, 117, 316, 3);
    for (const x of [46, 118, 190, 262]) slot(g, x, 94, 26, 4, "#3a3b39");
    // toothed belt and ribbon cable
    g.fillStyle = "#222324"; g.fillRect(8, 16, 328, 7);
    for (let x = 10; x < 334; x += 5) { g.fillStyle = "#55564f"; g.fillRect(x, 16, 2, 7); }
    g.fillStyle = "#b3b1a2"; g.fillRect(40, 32, 200, 15);
    for (let y = 35; y < 46; y += 3) { g.fillStyle = "#6f6e66"; g.fillRect(40, y, 200, 1); }
    patch(g, rand, 60, 110, 60, 26, 90, "170,170,162", 0.08, 3, 10);
  });
  add("cavwall", 344, 76, 0.8, "#77786f", (g, rand) => {
    const gr = g.createLinearGradient(0, 0, 0, 76);
    gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(12,12,12,0.55)");
    g.fillStyle = gr; g.fillRect(-4, -4, 352, 84);
    g.fillStyle = "rgba(225,225,215,0.55)"; g.fillRect(-4, -4, 352, 7);
    seam(g, [[0, 14], [344, 14]], 0.8);
    for (let x = 22; x < 330; x += 38) seam(g, [[x, 18], [x, 66]], 0.6);
    patch(g, rand, 100, 70, 100, 8, 60, "150,148,138", 0.09, 3, 8);
  });
  add("mouth", 310, 78, 0.7, "#2c2d2f", (g, rand) => {
    for (let x = 18; x < 300; x += 30) { g.fillStyle = "#47494b"; g.fillRect(x, 4, 7, 70); }
    ink(g, rand, 80, 62, 40, 12, BLUE, 0.85);
    ink(g, rand, 214, 66, 36, 10, MAGENTA, 0.8);
  });
  add("mouthBack", 310, 48, 0.9, "#1d1e20", (g) => {
    g.fillStyle = "#34363a"; g.fillRect(6, 8, 298, 12);
    for (let x = 34; x < 290; x += 48) {
      g.fillStyle = "#6f7072"; g.fillRect(x, 24, 22, 11);
      g.fillStyle = "#97988f"; g.fillRect(x, 24, 22, 3);
    }
    g.fillStyle = "#555759"; g.fillRect(0, 29, 34, 2); g.fillRect(276, 29, 34, 2);
  });

  add("carTop", 70, 58, 1.2, "#35373a", (g) => {
    for (const [x, col] of [[7, "#232427"], [37, "#44484d"]]) { slot(g, x, 8, 26, 40, col); }
    text(g, "BK", 20, 29, 11, "#c4c4ba", 700); text(g, "CL", 50, 29, 11, "#c4c4ba", 700);
    g.fillStyle = "#6c6f70"; g.fillRect(8, 50, 54, 4);
  });
  add("carSide", 70, 40, 1.0, "#2f3134", (g) => {
    seam(g, [[0, 9], [70, 9]]);
    slot(g, 12, 17, 46, 5, "#1c1d1f");
  });
  add("metal", 344, 14, 0.8, "#8d9092", (g) => {
    g.fillStyle = "#b9bcbc"; g.fillRect(-4, 2, 352, 4);
    g.fillStyle = "#5d6062"; g.fillRect(-4, 10, 352, 6);
  });
  add("edgePale", 340, 12, 0.8, "#a2a49e", () => {});
  add("edgeDark", 340, 12, 0.8, "#505356", () => {});
  add("black", 40, 16, 0.8, "#1f2022", () => {});
  add("bottom", 420, 270, 0.22, "#8f908a", (g) => {
    for (const [x, y] of [[40, 40], [380, 40], [40, 230], [380, 230]]) slot(g, x - 16, y - 9, 32, 18, "#2a2b2c");
  });
  return c;
}

function buildAtlas() {
  const c = charts();
  const list = Object.values(c).sort((a, b) => b.h * b.s - a.h * a.s);
  const pack = (k) => {
    const shelves = [];
    let used = 0;
    for (const ch of list) {
      const w = Math.ceil(ch.w * ch.s * k) + PAD * 2, h = Math.ceil(ch.h * ch.s * k) + PAD * 2;
      let sh = shelves.find((s) => s.x + w <= TEX && h <= s.h);
      if (!sh) {
        if (used + h > TEX || w > TEX) return false;
        shelves.push((sh = { x: 0, y: used, h }));
        used += h;
      }
      ch.px = sh.x + PAD; ch.py = sh.y + PAD; ch.k = ch.s * k;
      sh.x += w;
    }
    return true;
  };
  let k = 1.6;
  while (!pack(k)) k -= 0.01;

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  g.fillStyle = PALE; g.fillRect(0, 0, TEX, TEX);
  let seed = 11;
  for (const ch of Object.values(c)) {
    g.save();
    g.beginPath();
    g.rect(ch.px - PAD, ch.py - PAD, ch.w * ch.k + PAD * 2, ch.h * ch.k + PAD * 2);
    g.clip();
    g.fillStyle = ch.base; g.fill();
    g.translate(ch.px, ch.py); g.scale(ch.k, ch.k);
    ch.paint(g, rng(seed++));
    g.restore();
  }

  // fine grain and slow unevenness over everything
  const rand = rng(99);
  const grid = (n) => { const a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = rand() * 2 - 1; return { a, n }; };
  const sample = ({ a, n }, x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const at = (i, j) => a[((j % n) * n) + (i % n)];
    return (at(xi, yi) * (1 - fx) + at(xi + 1, yi) * fx) * (1 - fy) + (at(xi, yi + 1) * (1 - fx) + at(xi + 1, yi + 1) * fx) * fy;
  };
  const fine = grid(512), slow = grid(32), mid = grid(64);
  const img = g.getImageData(0, 0, TEX, TEX), d = img.data;
  for (let y = 0; y < TEX; y++)
    for (let x = 0; x < TEX; x++) {
      const i = (y * TEX + x) * 4;
      const m = 1 + 0.038 * sample(fine, x / 2, y / 2) + 0.04 * sample(slow, x / 70, y / 70) + 0.022 * sample(mid, x / 23, y / 23);
      d[i] *= m; d[i + 1] *= m; d[i + 2] *= m;
    }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, c };
}

// ---------------------------------------------------------------- mesh builder
class Part {
  constructor(atlas) { this.atlas = atlas; this.tris = []; }
  // map(p) gives [x, y] in the chart, in mm, y down
  tri(a, b, c, chart, map, group) {
    const ch = this.atlas.c[chart];
    const uv = [a, b, c].map((p) => {
      let [x, y] = map(p);
      x = Math.min(ch.w, Math.max(0, x)); y = Math.min(ch.h, Math.max(0, y));
      return [(ch.px + x * ch.k) / TEX, 1 - (ch.py + y * ch.k) / TEX];
    });
    this.tris.push({ p: [a, b, c], uv, group });
  }
  // planar polygon with optional holes, turned to face along "out"
  face(pts, out, chart, map, group = null, holes = []) {
    const n = V(0, 0, 0);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      n.x += (a.y - b.y) * (a.z + b.z); n.y += (a.z - b.z) * (a.x + b.x); n.z += (a.x - b.x) * (a.y + b.y);
    }
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    const flat = (p) => (ay >= ax && ay >= az ? new THREE.Vector2(p.x, p.z) : ax >= az ? new THREE.Vector2(p.z, p.y) : new THREE.Vector2(p.x, p.y));
    const all = pts.concat(...holes);
    const idx = THREE.ShapeUtils.triangulateShape(pts.map(flat), holes.map((h) => h.map(flat)));
    for (const [i, j, k] of idx) {
      let a = all[i], b = all[j], c = all[k];
      if (b.clone().sub(a).cross(c.clone().sub(a)).dot(out) < 0) [b, c] = [c, b];
      this.tri(a, b, c, chart, map, group);
    }
  }
  // quad already given counter-clockwise as seen from outside
  quad(a, b, c, d, chart, map, group = null) {
    this.tri(a, b, c, chart, map, group);
    this.tri(a, c, d, chart, map, group);
  }
  mesh(name, material) {
    const key = (p, g) => `${g}|${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`;
    const sums = new Map();
    for (const t of this.tris) {
      const [a, b, c] = t.p;
      t.n = b.clone().sub(a).cross(c.clone().sub(a));
      if (t.group) for (const p of t.p) {
        const k = key(p, t.group);
        if (!sums.has(k)) sums.set(k, V(0, 0, 0));
        sums.get(k).add(t.n);
      }
    }
    const pos = [], nor = [], uv = [];
    for (const t of this.tris)
      t.p.forEach((p, i) => {
        pos.push(p.x / 1000, p.y / 1000, p.z / 1000);
        const n = (t.group ? sums.get(key(p, t.group)) : t.n).clone().normalize();
        nor.push(n.x, n.y, n.z);
        uv.push(...t.uv[i]);
      });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// a box or slab from 8 corners; faces can be left out by name
function box(part, x0, x1, y0, y1, z0, z1, look, skip = []) {
  const P = (x, y, z) => V(x, y, z);
  const f = {
    front: [[P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], (p) => [p.x - x0, y1 - p.y]],
    back: [[P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0)], (p) => [x1 - p.x, y1 - p.y]],
    right: [[P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1)], (p) => [z1 - p.z, y1 - p.y]],
    left: [[P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0)], (p) => [p.z - z0, y1 - p.y]],
    top: [[P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)], (p) => [p.x - x0, p.z - z0]],
    bottom: [[P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)], (p) => [p.x - x0, z1 - p.z]],
  };
  for (const [name, [q, map]] of Object.entries(f)) {
    if (skip.includes(name)) continue;
    const chart = typeof look === "string" ? look : look[name] || look.rest;
    part.quad(...q, chart, map);
  }
}

// a rod along a path, "sides" corners, no end caps unless asked
function rod(part, path, r, sides, chart, group, capEnd = false) {
  const rings = path.map((p, i) => {
    const dir = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]).normalize();
    const a = Math.abs(dir.x) > 0.9 ? V(0, 1, 0) : V(1, 0, 0);
    const u = a.clone().addScaledVector(dir, -a.dot(dir)).normalize(), w = dir.clone().cross(u);
    return Array.from({ length: sides }, (_, s) => {
      const t = (s / sides) * Math.PI * 2;
      return p.clone().addScaledVector(u, Math.cos(t) * r).addScaledVector(w, Math.sin(t) * r);
    });
  });
  let len = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const l = path[i].distanceTo(path[i + 1]), from = len;
    for (let s = 0; s < sides; s++) {
      const a = rings[i][s], b = rings[i][(s + 1) % sides], c = rings[i + 1][(s + 1) % sides], d = rings[i + 1][s];
      const map = (p) => [from + (p === c || p === d ? l : 0), (p === a || p === d ? s : s + 1) * (12 / sides)];
      part.quad(a, b, c, d, chart, map, group);
    }
    len += l;
  }
  if (capEnd) {
    const end = rings[rings.length - 1];
    part.face(end, path[path.length - 1].clone().sub(path[path.length - 2]), chart, () => [2, 2]);
  }
}

export default function make() {
  const atlas = buildAtlas();
  const mat = new THREE.MeshStandardMaterial({ map: atlas.tex, roughness: 0.68, metalness: 0.03 });
  const body = new Part(atlas);

  // ---- shell: rings round a rounded rectangle
  const ring = (y, f, s, b) => {
    const x = HW - s, zf = HD - f, zb = -HD + b, r = R - s * 0.6, k = r * (1 - Math.SQRT1_2);
    return [
      V(-(x - r), y, zf), V(x - r, y, zf), V(x - k, y, zf - k), V(x, y, zf - r),
      V(x, y, zb + r), V(x - k, y, zb + k), V(x - r, y, zb), V(-(x - r), y, zb),
      V(-(x - k), y, zb + k), V(-x, y, zb + r), V(-x, y, zf - r), V(-(x - k), y, zf - k),
    ];
  };
  const rings = [ring(0, 6, 6, 6), ring(8, 0, 0, 0), ring(138, 0, 0, 0), ring(164, 25, 5, 5), ring(170, 37, 14, 14)];
  const RV = [0, 9, 139, 174, 186];
  const span = { front: [0], right: [1, 2, 3, 4, 5], back: [6], left: [7, 8, 9, 10, 11] };
  const mouthHole = [V(-MOUTH.x, MOUTH.y0, HD), V(MOUTH.x, MOUTH.y0, HD), V(MOUTH.x, MOUTH.y1, HD), V(-MOUTH.x, MOUTH.y1, HD)];
  const frontMap = (p) => [p.x + 182, 186 - (p.y >= 138 ? RV[p.y > 169 ? 4 : p.y > 163 ? 3 : 2] : p.y * (139 / 138))];

  for (const [name, segs] of Object.entries(span)) {
    const along = [0];
    for (const s of segs) along.push(along[along.length - 1] + rings[1][s].distanceTo(rings[1][(s + 1) % 12]));
    for (let j = 0; j < 4; j++) {
      if (name === "front" && j === 1) {
        body.face([rings[1][0], rings[1][1], rings[2][1], rings[2][0]], V(0, 0, 1), "front", frontMap, "wall", [mouthHole]);
        continue;
      }
      segs.forEach((s, i) => {
        const a = rings[j][s], b = rings[j][(s + 1) % 12], c = rings[j + 1][(s + 1) % 12], d = rings[j + 1][s];
        const map = name === "front" ? frontMap : (p) => {
          const u = p === a || p === d ? along[i] : along[i + 1];
          return [u * (300 / along[along.length - 1]) * (name === "back" ? 364 / 300 : 1), 186 - RV[p === a || p === b ? j : j + 1]];
        };
        const group = name === "front" && j === 2 ? "panel" : j === 0 ? "foot" : "wall";
        body.quad(a, b, c, d, name, map, group);
      });
    }
  }
  body.face(rings[0], V(0, -1, 0), "bottom", (p) => [p.x + 210, 135 - p.z]);

  // ---- top deck with the cover opening
  const hole = (y) => [V(-CAV.x, y, CAV.z0), V(CAV.x, y, CAV.z0), V(CAV.x, y, CAV.z1), V(-CAV.x, y, CAV.z1)];
  body.face(rings[4], V(0, 1, 0), "deck", (p) => [p.x + 210, p.z + 135], "wall", [hole(170)]);
  const hi = hole(170), lo = hole(CAV.floor);
  const inward = [V(0, 0, 1), V(-1, 0, 0), V(0, 0, -1), V(1, 0, 0)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    body.face([lo[i], lo[j], hi[j], hi[i]], inward[i], "cavwall", (p) => [i % 2 ? p.z - CAV.z0 : p.x + CAV.x, 170 - p.y]);
  }
  body.face(lo, V(0, 1, 0), "floor", (p) => [p.x + CAV.x, p.z - CAV.z0]);

  // ---- front mouth
  const back = mouthHole.map((p) => V(p.x, p.y, MOUTH.back));
  const [fbl, fbr, ftr, ftl] = mouthHole, [bbl, bbr, btr, btl] = back;
  const flo = (p) => [p.x + MOUTH.x, p.z - MOUTH.back];
  body.face([fbl, fbr, bbr, bbl], V(0, 1, 0), "mouth", flo);
  body.face([ftl, ftr, btr, btl], V(0, -1, 0), "mouth", (p) => [p.x + MOUTH.x, 78 - (p.z - MOUTH.back)]);
  body.face([bbl, bbr, btr, btl], V(0, 0, 1), "mouthBack", (p) => [p.x + MOUTH.x, MOUTH.y1 - p.y]);
  body.face([fbl, bbl, btl, ftl], V(1, 0, 0), "mouthBack", (p) => [HD - p.z, MOUTH.y1 - p.y]);
  body.face([fbr, bbr, btr, ftr], V(-1, 0, 0), "mouthBack", (p) => [p.z - MOUTH.back, MOUTH.y1 - p.y]);

  // ---- carriage rail and the print carriage parked to the right
  const car = { x0: 54, x1: 124, y0: 126, y1: 158, z0: -28, z1: 30 };
  rod(body, [V(-CAV.x, 142, 2), V(car.x0, 142, 2)], 6, 4, "metal", "rail");
  rod(body, [V(car.x1, 142, 2), V(CAV.x, 142, 2)], 6, 4, "metal", "rail");

  // cover stay, and the hinge that still holds
  const coverMatrix = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-LIFT, 0, SAG, "ZYX")).setPosition(HINGE);
  const stayTop = V(-12, 0, 112).applyMatrix4(coverMatrix);
  rod(body, [V(158, CAV.floor, 58), stayTop], 3.2, 3, "carSide", "stay");
  box(body, 150, 169, 169, 177, -66, -52, "edgeDark", ["bottom"]);
  // the stump where the other hinge tore out
  box(body, -156, -140, 170, 174, -68, -59, "edgeDark", ["bottom"]);

  // cut power lead
  rod(body, [V(92, 45, -HD), V(94, 43, -HD - 7), V(98, 12, -HD - 9)], 4, 4, "black", "cord", true);

  // ---- carriage
  const carriage = new Part(atlas);
  box(carriage, car.x0, car.x1, car.y0, car.y1, car.z0, car.z1, { top: "carTop", rest: "carSide" });

  // ---- paper support
  const support = new Part(atlas);
  const lean = 14 * DEG;
  const S = (x, h, t) => V(x, 166 + h * Math.cos(lean) + t * Math.sin(lean), -99 - h * Math.sin(lean) + t * Math.cos(lean));
  const outline = [[-135, 0], [135, 0], [135, 72], [123, 84], [82, 84], [82, 108], [68, 120], [-68, 120], [-82, 108], [-82, 84], [-123, 84], [-135, 72]];
  const sf = outline.map(([x, h]) => S(x, h, 3)), sb = outline.map(([x, h]) => S(x, h, -3));
  const hOf = (p) => (p.y - 166) * Math.cos(lean) - (p.z + 99) * Math.sin(lean);
  support.face(sf, V(0, Math.sin(lean), Math.cos(lean)), "supFront", (p) => [p.x + 135, 126 - hOf(p)]);
  support.face(sb, V(0, -Math.sin(lean), -Math.cos(lean)), "supBack", (p) => [135 - p.x, 126 - hOf(p)]);
  for (let i = 1; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    let along = 0;
    const a = sf[i], b = sb[i], c = sb[j], d = sf[j];
    along = a.distanceTo(d);
    support.quad(a, b, c, d, "edgePale", (p) => [p === a || p === b ? 0 : along, p === a || p === d ? 1 : 11]);
  }

  // ---- catch tray, split from its front edge with one side dropped
  const tray = new Part(atlas);
  const ty = (z) => 33 + Math.max(0, z - 60) * 0.035;
  const T = (x, z, drop = 0) => V(x, ty(z) - drop, z);
  const tmap = (p) => [p.x + 135, p.z - 52];
  // a slab from its top outline (clockwise seen from above); "open" edges get no side
  const slab = (top, open = []) => {
    const under = top.map((p) => V(p.x, p.y - 7, p.z));
    tray.face(top, V(0, 1, 0), "trayTop", tmap);
    tray.face(under, V(0, -1, 0), "trayBot", tmap);
    for (let i = 0; i < top.length; i++) {
      if (open.includes(i)) continue;
      const j = (i + 1) % top.length;
      const a = under[i], b = under[j], c = top[j], d = top[i];
      const l = d.distanceTo(c);
      tray.quad(b, a, d, c, "edgeDark", (p) => [p === a || p === d ? 0 : l, p === c || p === d ? 1 : 11]);
    }
  };
  // the sound part, and the broken corner sagging away from the split
  const tip = T(55, 166), side = T(135, 182);
  slab([T(-135, 62), T(135, 62), side, tip, T(49, 195), T(-122, 195), T(-135, 182)], [2]);
  slab([tip, side, T(122, 195, 6), T(59, 195, 11)], [0]);
  // paper stop: a small raised flap on the sound half
  const wedge = (x, z, h) => V(x, ty(z) + h, z);
  const a0 = wedge(-112, 186, 0), a1 = wedge(-38, 186, 0), b0 = wedge(-112, 192, 0), b1 = wedge(-38, 192, 0);
  const c0 = wedge(-108, 195, 11), c1 = wedge(-42, 195, 11);
  const fmap = (p) => [p.x + 112, p.y > ty(189) + 5 ? 1 : 11];
  tray.face([a0, a1, c1, c0], V(0, 1, -1), "edgeDark", fmap);
  tray.face([b0, b1, c1, c0], V(0, -0.3, 1), "edgeDark", fmap);
  tray.face([a0, b0, c0], V(-1, 0, 0), "edgeDark", fmap);
  tray.face([a1, b1, c1], V(1, 0, 0), "edgeDark", fmap);

  // ---- the cover, in its own frame with the pivot at the sound hinge
  const cover = new Part(atlas);
  const { x0, x1, d, t } = COVER, c = 14;
  const plan = [[x0, 0], [x1, 0], [x1, d - c], [x1 - c, d], [x0 + c, d], [x0, d - c]];
  const up = plan.map(([x, z]) => V(x, t, z)), dn = plan.map(([x, z]) => V(x, 0, z));
  cover.face(up, V(0, 1, 0), "coverTop", (p) => [p.x - x0, p.z]);
  cover.face(dn, V(0, -1, 0), "coverUnder", (p) => [p.x - x0, d - p.z]);
  for (let i = 0; i < plan.length; i++) {
    const j = (i + 1) % plan.length;
    const a = dn[i], b = dn[j], cc = up[j], dd = up[i];
    const l = a.distanceTo(b);
    cover.quad(b, a, dd, cc, "edgePale", (p) => [p === a || p === dd ? 0 : l, p === cc || p === dd ? 1 : 11]);
  }
  // the torn hinge tab, still on the loose corner
  box(cover, x0 + 8, x0 + 22, 1, 7, -10, 0, "edgeDark", ["front"]);

  const group = new THREE.Group();
  group.name = "inkjet_printer";
  const lid = cover.mesh("cover", mat);
  lid.position.copy(HINGE).divideScalar(1000);
  lid.rotation.set(-LIFT, 0, SAG, "ZYX");
  group.add(body.mesh("body", mat), carriage.mesh("carriage", mat), support.mesh("paper_support", mat), tray.mesh("tray", mat), lid);

  // stand the whole thing over the origin
  const bounds = new THREE.Box3().setFromObject(group, true);
  const mid = bounds.getCenter(new THREE.Vector3());
  for (const m of group.children) {
    if (m === lid) { m.position.x -= mid.x; m.position.z -= mid.z; }
    else m.geometry.translate(-mid.x, 0, -mid.z);
  }
  return group;
}
