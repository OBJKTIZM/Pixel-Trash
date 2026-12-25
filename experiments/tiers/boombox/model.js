import * as THREE from "three";

// Boombox in four tier steps. Metres, Y up, standing on y = 0, front +Z.
// Every part is described once below; each step picks what to build from it.
const S = 1024, W = 0.64, D = 0.18, TOP = 0.247, FOOT = 0.012; // case size, its top, the height of its feet
export const steps = ["far", "lowest", "one up", "two up"];
const STEPS = {
  "far":     { corner: 0, card: true },
  "lowest":  { corner: 1, handle: 3, sides: 3 },
  "one up":  { corner: 1, handle: 5, sides: 3, grip: true, aerial: 2, speaker: 12, door: true, keys: "bar" },
  "two up":  { corner: 2, bevel: true, handle: 5, sides: 5, grip: true, aerial: 3, speaker: 16, cap: true, door: true, keys: "six", knobs: 7, feet: true },
};
// ---- the front face, in mm: x from the middle, y down from the top of the case ----
const SPK = { x: 228, y: 129, r: 80, crest: 76, cap: 21 }, TWE = { x: 228, y: 26, r: 13 };
const DECK = [-141, 8, 282, 219], DIAL = [-105, 15, 210, 36], DOOR = [-85, 57, 170, 97], WIN = [-62, 66, 124, 72];
const KEY = { x: -132, y: 172, w: 44, h: 42, n: 6 }, KNOB = { x: 123, y: 33, r: 14, face: 12 };

// ---- where each picture lies in the texture (px), and px per mm ----
const R = { front: [4, 4, 1.5875], back: [4, 404, 1], left: [652, 404, 1], right: [838, 404, 1], top: [4, 660, 1], under: [4, 846, 0.96] };
const HANDLE = [652, 664, 364, 40], AERIAL = [652, 712, 364, 14];
const WALL = [652, 780, 160, 28]; // the speaker ring's wall: silver, rusting to the right once worn
const SW = { silver: [660, 740], black: [700, 740], rubber: [740, 740], red: [780, 740] }; // plain 28 px swatches for side walls
const CARD = [660, 832, 336, 186, 0.5]; // the far step's handle and aerial as one cut-out: px, and px per mm; its left edge is x = -235 mm
const mm = 1000, uv = (px, py) => [px / S, 1 - py / S];
const on = {
  front: (p) => uv(R.front[0] + (p[0] * mm + 320) * R.front[2], R.front[1] + (TOP - p[1]) * mm * R.front[2]),
  back: (p) => uv(R.back[0] + 320 - p[0] * mm, R.back[1] + (TOP - p[1]) * mm),
  left: (p) => uv(R.left[0] + 90 + p[2] * mm, R.left[1] + (TOP - p[1]) * mm),
  right: (p) => uv(R.right[0] + 90 - p[2] * mm, R.right[1] + (TOP - p[1]) * mm),
  top: (p) => uv(R.top[0] + 320 + p[0] * mm, R.top[1] + 90 + p[2] * mm),
  under: (p) => uv(R.under[0] + (320 + p[0] * mm) * R.under[2], R.under[1] + (90 - p[2] * mm) * R.under[2]),
};
const swatch = (n) => () => uv(SW[n][0] + 14, SW[n][1] + 14);
const F = (x, y, z) => [x / mm, TOP - y / mm, D / 2 + z / mm]; // a point on the front, z mm proud

function rng(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ================= paint =================
const at = (c, r, f) => { c.save(); c.beginPath(); c.rect(r[0], r[1], r[3], r[4]); c.clip(); c.translate(r[0], r[1]); c.scale(r[2], r[2]); f(); c.restore(); };
const frontIn = [...R.front, 1016, 393], backIn = [...R.back, 640, 247], topIn = [...R.top, 640, 180];
function kit(c) {
  const box = (x, y, w, h, r, fill, line, lw = 1) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw; c.stroke(); } };
  const disc = (x, y, r, fill) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); };
  const ring = (x, y, r, w, col, a = 0, b = 7) => { c.beginPath(); c.arc(x, y, r, a, b); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  const poly = (p, fill, line, lw = 1, open) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (!open) c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw; c.stroke(); } };
  const glow = (x, y, r, col, sy = 1) => { c.save(); c.translate(x, y); c.scale(1, sy); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${col})`); g.addColorStop(1, `rgba(${col.split(",").slice(0, 3)},0)`); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); };
  const text = (s, x, y, size, col, align = "left") => { c.fillStyle = col; c.font = `bold ${size}px Helvetica, Arial, sans-serif`; c.textAlign = align; c.fillText(s, x, y); };
  return { box, disc, ring, poly, glow, text };
}

// Pass one: the colours as it left the shop.
function paintClean(c) {
  const { box, disc, ring, poly, glow, text } = kit(c), RED = "#ae251d", SILVER = "#cfd2d0", BLACK = "#1b1c1e";
  c.fillStyle = RED; c.fillRect(0, 0, S, S);
  const plinth = (w) => { c.fillStyle = "#120c0b"; c.fillRect(0, 235, w, 12); }; // the gap under the case, for the steps with no real feet
  at(c, frontIn, () => {
    c.translate(320, 0);
    // moulded edge: a light line above, a dark one below
    box(-318, 2, 636, 231, 21, null, "rgba(255,170,150,0.55)", 3); box(-314, 6, 628, 225, 18, null, "rgba(60,5,5,0.35)", 1.5);
    c.fillStyle = "#120c0b"; c.fillRect(-320, 235, 640, 12); for (const s of [-1, 1]) box(s * 260 - 27, 235, 54, 14, 2, "#29292b");
    for (const s of [-1, 1]) {
      const x = s * SPK.x, y = SPK.y;
      glow(x + 3, y + 6, 92, "40,0,0,0.6");
      disc(x, y, SPK.r, SILVER); ring(x, y, 79, 1.5, "#83888a"); ring(x, y, 75, 2, "#f2f4f3"); ring(x, y, 71.5, 3, "#5b5f61");
      disc(x, y, 70, "#0d0d0e"); ring(x, y, 64, 7, "#26272a"); ring(x, y, 65, 2, "#44464a"); // rubber surround
      const g = c.createRadialGradient(x, y, SPK.cap, x, y, 59); g.addColorStop(0, "#0c0c0d"); g.addColorStop(0.5, "#1f2022"); g.addColorStop(1, "#37393c"); disc(x, y, 59, g);
      for (const r of [50, 41, 32]) ring(x, y, r, 1.2, "rgba(0,0,0,0.45)");
      // punched grille over the cone
      c.fillStyle = "rgba(150,155,158,0.34)";
      for (let j = -18; j <= 18; j++) for (let i = -18; i <= 18; i++) { const px = (i + (j & 1) / 2) * 4, py = j * 3.5; if (Math.hypot(px, py) < 67) { c.beginPath(); c.arc(x + px, y + py, 1.25, 0, 7); c.fill(); } }
      const h = c.createRadialGradient(x - 6, y - 8, 1, x, y, SPK.cap); h.addColorStop(0, "#eceeed"); h.addColorStop(0.6, "#a9adae"); h.addColorStop(1, "#5f6365"); disc(x, y, SPK.cap, h); ring(x, y, SPK.cap, 1.5, "#0b0b0c");
      disc(s * TWE.x, TWE.y, TWE.r, SILVER); disc(s * TWE.x, TWE.y, 10, "#101012"); disc(s * TWE.x, TWE.y, 4.5, "#8f9496");
      text(s < 0 ? "2 WAY" : "SPEAKER", s * 284, 29, 8, "#f0d9c8", "center");
    }
    // silver deck
    const [x, y, w, h] = DECK, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "#dcdfdd"); g.addColorStop(1, "#bcc0be");
    box(x - 1, y - 1, w + 2, h + 2, 5, "#5a0f0b"); box(x, y, w, h, 4, g);
    // tuning dial
    box(DIAL[0], DIAL[1], DIAL[2], DIAL[3], 3, "#0b0d0c"); box(DIAL[0] + 3, DIAL[1] + 3, DIAL[2] - 6, DIAL[3] - 6, 2, "#10261e");
    text("FM", -98, 29, 8, "#e9e6cc"); text("AM", -98, 44, 8, "#e9e6cc"); c.fillStyle = "#e9e6cc";
    for (let i = 0; i <= 32; i++) { const t = i % 4 === 0; c.fillRect(-78 + i * 5, 30, t ? 1.3 : 0.8, t ? -7 : -4); c.fillRect(-78 + i * 5, 35, t ? 1.3 : 0.8, t ? 7 : 4); }
    c.fillStyle = "#e9e6cc"; c.fillRect(-79, 32, 162, 1); c.fillStyle = "#ff5a26"; c.fillRect(26, 19, 3, 28); disc(92, 26, 3, "#ff4a2a"); disc(92, 40, 3, "#7fbf6a");
    // knobs
    for (const s of [-1, 1]) { const kx = s * KNOB.x; glow(kx + 1, KNOB.y + 3, 19, "0,0,0,0.5"); disc(kx, KNOB.y, KNOB.r, "#0e0e10"); disc(kx, KNOB.y, KNOB.face, "#2b2c2f"); ring(kx, KNOB.y, 11, 1.2, "#6f7376");
      c.save(); c.translate(kx, KNOB.y); c.rotate(s * 0.6); c.fillStyle = "#f3f3ee"; c.fillRect(-1.2, -11, 2.4, 9); c.restore(); }
    // cassette door
    glow(0, DOOR[1] + 52, 100, "0,0,0,0.5", 0.62);
    box(...DOOR, 5, "#0b0b0c"); box(DOOR[0] + 3, DOOR[1] + 3, DOOR[2] - 6, DOOR[3] - 6, 3, BLACK, "#4a4c50", 1.2);
    box(...WIN, 3, "#050606"); box(WIN[0] + 2, WIN[1] + 2, WIN[2] - 4, WIN[3] - 4, 2, "#2b3a35");
    c.save(); c.translate(0, -4); box(-50, 76, 100, 62, 3, "#ecdfb6", "#8d8260", 1); box(-43, 81, 86, 38, 2, "#fbf6e2"); c.fillStyle = "#e2641f"; c.fillRect(-43, 91, 86, 7); text("MIX 4", -38, 90, 8, "#36332c");
    box(-31, 100, 62, 17, 8, "#3a2f28"); for (const s of [-1, 1]) { disc(s * 21, 108.5, 7, "#f5f3ea"); disc(s * 21, 108.5, 3.6, "#23211e"); } c.fillStyle = "#8f8462"; c.fillRect(-14, 128, 28, 10);
    poly([[-60, 72], [-28, 72], [-52, 140], [-60, 140]], "rgba(255,255,255,0.10)"); c.restore();
    text("STEREO CASSETTE", 0, 148, 7.5, "#d9dcda", "center");
    // sliders, switches, badge
    for (let i = 0; i < 3; i++) { const sx = 98 + i * 14; box(sx - 2, 74, 4, 62, 2, "#141416"); c.fillStyle = "#8d9190"; for (let k = 0; k < 5; k++) c.fillRect(sx - 5, 78 + k * 13, 2, 1); box(sx - 5, [84, 104, 94][i], 10, 9, 1.5, "#26272a", "#e8eae8", 0.8); }
    text("TONE", 112, 149, 7, "#2b2c2e", "center");
    for (let i = 0; i < 3; i++) { box(-131, 76 + i * 21, 34, 9, 2, "#141416"); box(-129 + [0, 18, 0][i], 77.5 + i * 21, 13, 6, 1, "#e6e8e6"); } disc(-114, 146, 3.2, "#e0301e");
    text("HI-TONE 2000", 0, 165, 8.5, "#2b2c2e", "center");
    // six keys
    box(KEY.x - 3, KEY.y - 3, KEY.w * KEY.n + 6, KEY.h + 6, 3, "#0a0a0b");
    const sign = [() => poly([[-5, -7], [8, 0], [-5, 7]], c.fillStyle), () => { poly([[1, -6], [-9, 0], [1, 6]], c.fillStyle); poly([[10, -6], [0, 0], [10, 6]], c.fillStyle); }, () => { poly([[-1, -6], [9, 0], [-1, 6]], c.fillStyle); poly([[-10, -6], [0, 0], [-10, 6]], c.fillStyle); },
      () => c.fillRect(-6, -6, 12, 12), () => { poly([[-8, 3], [0, -7], [8, 3]], c.fillStyle); c.fillRect(-8, 5, 16, 3); }, () => disc(0, 0, 7, c.fillStyle)];
    for (let i = 0; i < KEY.n; i++) { const kx = KEY.x + i * KEY.w, rec = i === 5, k = c.createLinearGradient(0, KEY.y, 0, KEY.y + KEY.h); k.addColorStop(0, rec ? "#e2433a" : "#56595d"); k.addColorStop(0.25, rec ? "#d02a20" : "#303235"); k.addColorStop(1, rec ? "#a81d15" : "#222326");
      box(kx + 2, KEY.y + 1, KEY.w - 4, KEY.h - 2, 2, k); c.save(); c.translate(kx + KEY.w / 2, KEY.y + 24); c.fillStyle = "#f4f4ee"; sign[i](); c.restore(); }
  });
  at(c, backIn, () => {
    box(3, 3, 634, 230, 18, null, "rgba(255,170,150,0.4)", 2.5); plinth(640); for (const x of [60, 580]) box(x - 27, 235, 54, 14, 2, "#29292b");
    box(20, 20, 600, 200, 6, "#8f1c15", "#5c0f0a", 2);
    for (const x of [36, 494]) for (let i = 0; i < 9; i++) { box(x, 36 + i * 14, 110, 7, 3, "#1a0605"); c.fillStyle = "rgba(255,150,130,0.35)"; c.fillRect(x + 3, 43 + i * 14, 104, 1); }
    box(172, 34, 296, 170, 6, "#a3221a", "#4a0b08", 3); for (const x of [215, 425]) box(x - 16, 192, 32, 9, 2, "#6d130e"); text("6 x D  9V", 320, 124, 15, "#e9b9ab", "center");
    box(500, 172, 96, 34, 2, "#e6e2d2"); c.fillStyle = "#55534c"; for (let i = 0; i < 4; i++) c.fillRect(506, 178 + i * 7, [70, 84, 56, 76][i], 2.5); disc(52, 192, 7, "#0d0d0e"); text("DC 9V", 64, 196, 10, "#e9b9ab");
  });
  for (const k of ["left", "right"]) at(c, [...R[k], 180, 247], () => { plinth(180); box(24, 235, 132, 14, 2, "#29292b"); c.fillStyle = "rgba(60,5,5,0.5)"; c.fillRect(k === "left" ? 124 : 54, 0, 2, 235); c.fillStyle = "rgba(255,170,150,0.35)"; c.fillRect(k === "left" ? 126 : 56, 0, 1.5, 235); box(66, 56, 34, 12, 3, "#8f1c15"); });
  at(c, topIn, () => { c.fillStyle = "rgba(60,5,5,0.5)"; c.fillRect(0, 124, 640, 2); c.fillStyle = "rgba(255,170,150,0.35)"; c.fillRect(0, 126, 640, 1.5);
    for (const x of [100, 540]) { glow(x, 62, 34, "30,0,0,0.6"); box(x - 18, 44, 36, 34, 5, "#6d130e", "#4a0b08", 1.5); } disc(600, 28, 11, "#3a0a07"); });
  at(c, [...R.under, 614, 173], () => { c.fillStyle = "#7d1812"; c.fillRect(0, 0, 640, 180); for (const x of [60, 580]) box(x - 27, 22, 54, 136, 3, "#29292b"); });
  // handle: its length runs left to right, the grip in the middle
  const [hx, hy, hw, hh] = HANDLE; c.fillStyle = "#232427"; c.fillRect(hx - 4, hy - 4, hw + 6, hh + 8); c.fillStyle = "#0f0f10"; c.fillRect(hx + hw * 0.31, hy - 4, hw * 0.38, hh + 8); c.fillStyle = "#3b3c40"; for (let i = 0; i <= 18; i++) c.fillRect(hx + hw * (0.32 + i * 0.02), hy - 4, 2, hh + 8);
  c.fillStyle = "#8f9496"; for (const u of [0.305, 0.688]) c.fillRect(hx + hw * u, hy - 4, 3, hh + 8);
  const [ax, ay, aw, ah] = AERIAL; c.fillStyle = "#a4a9ab"; c.fillRect(ax - 4, ay - 4, aw + 6, ah + 8); c.fillStyle = "#7b8082"; for (const u of [0.2, 0.42, 0.62, 0.8]) c.fillRect(ax + aw * u, ay - 4, 3, ah + 8);
  c.fillStyle = "#bfc3c2"; c.fillRect(...WALL);
  // the far card: handle and aerial drawn about twice their real width, or they fall between the pixels at 20 m
  c.save(); c.clearRect(646, 812, 378, 212); // cleared well past the card, or small mip levels pull its neighbours in and draw a frame
  c.beginPath(); c.rect(...CARD.slice(0, 4)); c.clip(); c.translate(CARD[0] + 235 * CARD[4], CARD[1] + CARD[3]); c.scale(CARD[4], -CARD[4]);
  poly([[-219, -20], [-219, 0], [-190, 64], [190, 64], [219, 0], [219, -20]], null, "#1b1c1e", 21, true); poly([[278, -20], [282, 0], [347, 292], [419, 356]], null, "#a4a9ab", 20, true); c.restore();
  for (const [k, col] of Object.entries({ silver: "#bfc3c2", black: "#17181a", rubber: "#232326", red: RED })) { c.fillStyle = col; c.fillRect(SW[k][0], SW[k][1], 28, 28); }
}

// Pass two: age, heavy in a few places. More than half of the case is left alone.
function paintWear(c) {
  const { box, disc, ring, poly, glow, text } = kit(c), rand = rng(11), spots = (n, x, y, w, h, cols, s) => { for (let i = 0; i < n; i++) { c.fillStyle = cols[(rand() * cols.length) | 0]; const r = s * (0.3 + rand()); c.beginPath(); c.ellipse(x + rand() * w, y + rand() * h, r * 0.7, r * (0.4 + rand() * 0.4), 0, 0, 7); c.fill(); } };
  at(c, frontIn, () => {
    c.translate(320, 0);
    // left grille torn open, the paper cone split behind it
    const x = -SPK.x, y = SPK.y, hole = [[-50, -8], [-44, -26], [-30, -30], [-26, -46], [-8, -44], [4, -54], [20, -46], [24, -34], [40, -30], [38, -14], [46, -2], [34, 6], [36, 20], [20, 18], [12, 30], [-2, 22], [-14, 28], [-20, 14], [-36, 14], [-38, 0]].map(([a, b]) => [x + a, y + b]);
    c.save(); poly(hole, "#0a0a0b"); c.clip(); disc(x, y, 58, "#6a5a46"); ring(x, y, 57, 9, "#1c1916"); ring(x, y, 38, 2, "#54472f"); ring(x, y, 27, 12, "#3c3226"); disc(x, y, 20, "#16130f"); disc(x - 4, y - 5, 12, "#2b2520");
    poly([[x + 18, y - 44], [x + 26, y - 26], [x + 14, y - 14], [x + 12, y - 28]], "#0b0907"); poly([[x - 36, y + 2], [x - 22, y - 4], [x - 16, y + 12], [x - 24, y + 12]], "#0b0907");
    c.save(); c.translate(3, 5); poly(hole, null, "rgba(0,0,0,0.55)", 7); c.restore(); c.restore();
    poly(hole, null, "#8f9596", 1.6); for (const [a, b, u, v] of [[1, 2, -34, -16], [6, 7, 12, -32], [12, 13, 24, 8], [15, 16, -6, 14]]) poly([hole[a], hole[b], [x + u, y + v]], "#a7acad", "#5e6365", 0.8);
    // right ring rusting from its foot up
    for (let i = 0; i < 420; i++) { const a = Math.PI * (0.5 + (rand() - 0.5) * 0.95 * (0.4 + rand())), r = 71 + rand() * 9; c.fillStyle = ["#7a3b18", "#9a5423", "#5c2a12", "#b06a30"][(rand() * 4) | 0]; c.beginPath(); c.arc(SPK.x + Math.cos(a) * r, SPK.y + Math.sin(a) * r, 0.8 + rand() * 2.6, 0, 7); c.fill(); }
    for (const [dx, l] of [[-20, 20], [6, 24], [28, 16]]) { const g = c.createLinearGradient(0, 204, 0, 206 + l); g.addColorStop(0, "rgba(110,52,20,0.75)"); g.addColorStop(1, "rgba(110,52,20,0)"); c.fillStyle = g; c.fillRect(SPK.x + dx, 204, 6, l + 2); }
    // cracked window
    c.save(); c.translate(0, -4);
    for (const p of [[[50, 72], [26, 98], [34, 118], [8, 140]], [[26, 98], [-8, 90], [-30, 104]], [[34, 118], [60, 124]], [[26, 98], [40, 86], [60, 90]]]) poly(p, null, "rgba(245,250,248,0.9)", 1.5, true);
    poly([[26, 98], [34, 118], [60, 124], [60, 90], [40, 86]], "rgba(5,8,7,0.55)"); c.restore();
    // mud and scraped plastic, bottom right corner
    poly([[232, 235], [246, 222], [262, 224], [276, 210], [290, 212], [300, 186], [312, 180], [320, 158], [320, 247], [232, 247]], "#5d4932"); poly([[262, 235], [280, 220], [300, 214], [320, 186], [320, 247], [262, 247]], "#4a3926"); spots(90, 226, 168, 94, 70, ["#5d4932", "#6c563c", "#4d3a27"], 5);
    for (let i = 0; i < 9; i++) { const sx = 262 + rand() * 40, sy = 150 + rand() * 50; poly([[sx, sy], [sx + 14 + rand() * 18, sy - 8 - rand() * 14]], null, "#e08a7c", 1 + rand(), true); }
    // one key rubbed bare, dirt where the deck meets the keys
    glow(KEY.x + 22, KEY.y + 26, 20, "150,152,150,0.7"); glow(0, 170, 132, "70,55,38,0.35", 0.05); spots(26, -141, 212, 120, 14, ["#7a3b18", "#9a5423"], 4);
  });
  at(c, backIn, () => {
    // battery door gone: a dark bay, six cells, one end crusted
    box(172, 34, 296, 170, 6, "#3a0907"); box(182, 44, 276, 150, 4, "#0a0808");
    for (let i = 0; i < 4; i++) { box(190 + i * 66, 52, 60, 134, 8, "#2d3033"); box(190 + i * 66, 52, 60, 34, 6, i === 2 ? "#5b3a1e" : "#c98a2b"); c.fillStyle = "rgba(255,255,255,0.18)"; c.fillRect(200 + i * 66, 56, 8, 126); text("D", 220 + i * 66, 140, 24, "#c8cbca", "center"); }
    for (let i = 0; i < 150; i++) disc(352 + (rand() + rand() - 1) * 46, 172 + (rand() + rand() - 1) * 26, 1.5 + rand() * 6, ["#dfeee4", "#b9d6c8", "#8fb9a8"][(rand() * 3) | 0]);
    poly([[0, 247], [0, 176], [16, 196], [34, 206], [60, 228], [84, 235], [84, 247]], "#5d4932");
  });
  at(c, [...R.right, 180, 247], () => { poly([[0, 160], [22, 184], [44, 182], [70, 208], [110, 214], [150, 200], [180, 184], [180, 247], [0, 247]], "#5d4932"); poly([[0, 190], [40, 206], [90, 226], [180, 214], [180, 247], [0, 247]], "#4a3926"); spots(60, 0, 150, 180, 70, ["#5d4932", "#6c563c"], 5); });
  at(c, topIn, () => {
    // the sun took the red out of the back half; dust lies along it
    const g = c.createLinearGradient(0, 0, 0, 112); g.addColorStop(0, "rgba(222,176,152,0.85)"); g.addColorStop(0.55, "rgba(214,150,128,0.55)"); g.addColorStop(1, "rgba(214,150,128,0)"); c.fillStyle = g; c.fillRect(0, 0, 640, 112);
    for (let i = 0; i < 24; i++) glow(rand() * 640, rand() * 46, 20 + rand() * 40, "150,132,104,0.4", 0.4);
    for (let i = 0; i < 8; i++) { const sx = 220 + rand() * 180, sy = 110 + rand() * 50; poly([[sx, sy], [sx + 20 + rand() * 40, sy + rand() * 12 - 6]], null, "#e08a7c", 1.4, true); }
  });
  const [hx, hy, hw] = HANDLE; c.fillStyle = "#6f7274"; for (let i = 0; i < 12; i++) c.fillRect(hx + hw * (0.12 + rand() * 0.1), hy + rand() * 40, 5 + rand() * 9, 2);
  const [ax, ay, aw, ah] = AERIAL, rusty = c.createLinearGradient(ax, 0, ax + aw * 0.4, 0); rusty.addColorStop(0, "rgba(104,58,28,0.95)"); rusty.addColorStop(0.4, "rgba(104,58,28,0.6)"); rusty.addColorStop(1, "rgba(104,58,28,0)"); c.fillStyle = rusty; c.fillRect(ax - 4, ay - 4, aw * 0.4 + 4, ah + 8);
  const [wx, wy, ww, wh] = WALL, foot = c.createLinearGradient(wx, 0, wx + ww, 0); foot.addColorStop(0.1, "rgba(122,59,24,0)"); foot.addColorStop(0.55, "rgba(122,59,24,0.9)"); foot.addColorStop(1, "rgba(92,42,18,1)"); c.fillStyle = foot; c.fillRect(wx, wy, ww, wh);
}

// The relief of the front face, as a height in mm, for the normal map. It carries whatever isn't shape yet.
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const slab = (x, y, [bx, by, w, h], ramp) => { const d = Math.min(x - bx, bx + w - x, y - by, by + h - y); return smooth(0, ramp, d); };
function relief(x, y) {
  const ax = Math.abs(x); let r = Math.hypot(ax - SPK.x, y - SPK.y);
  if (r < 82) { const rim = 6 * smooth(80, 77, r) * smooth(70, 74, r); if (r > 70) return rim; if (r > 58) return 2.5 * Math.sin(((r - 58) / 12) * Math.PI); if (r > SPK.cap) return -(58 - r) * 0.5; return -18.5 + 9 * Math.cos((r / SPK.cap) * Math.PI / 2); }
  r = Math.hypot(ax - TWE.x, y - TWE.y); if (r < 14) return 3 * smooth(13, 11.5, r) * smooth(8, 10, r) + 2 * smooth(5, 0, r);
  r = Math.hypot(ax - KNOB.x, y - KNOB.y); if (r < 15) return 2 + 6 * smooth(14, 12, r);
  let h = 2 * slab(x, y, DECK, 2) - 2.5 * slab(x, y, DIAL, 2.5) + 6 * slab(x, y, DOOR, 3) - 3 * slab(x, y, WIN, 2.5);
  if (y > KEY.y && y < KEY.y + KEY.h && x > KEY.x && x < KEY.x + KEY.w * KEY.n) h += 4 * slab(((x - KEY.x) % KEY.w), y, [1, KEY.y, KEY.w - 2, KEY.h], 3);
  for (let i = 0; i < 3; i++) h += 3 * slab(x, y, [93 + i * 14, [84, 104, 94][i], 10, 9], 2);
  return h;
}
function paintNormals(c) {
  c.fillStyle = "rgb(128,128,255)"; c.fillRect(0, 0, S, S);
  const [ox, oy, k] = R.front, w = 1016, h = 392, a = new Float32Array(w * h), im = c.getImageData(ox, oy, w, h), g = (i, j) => a[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) a[j * w + i] = relief(i / k - 320, j / k);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let dx = -(g(i + 1, j) - g(i - 1, j)) * k / 2, dy = (g(i, j + 1) - g(i, j - 1)) * k / 2; const m = Math.hypot(dx, dy), q = m > 1.3 ? 1.3 / m : 1; dx *= q; dy *= q;
    const l = Math.hypot(dx, dy, 1), o = (j * w + i) * 4; im.data[o] = 127.5 + 127.5 * dx / l; im.data[o + 1] = 127.5 + 127.5 * dy / l; im.data[o + 2] = 127.5 + 127.5 / l;
  }
  c.putImageData(im, ox, oy);
}
const made = {};
function material(clean) {
  if (made[clean]) return made[clean];
  const draw = (srgb, ...f) => { const cv = document.createElement("canvas"); cv.width = cv.height = S; const c = cv.getContext("2d", { willReadFrequently: true }); f.forEach((g) => g(c)); const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return (made[clean] = new THREE.MeshStandardMaterial({ map: clean ? draw(true, paintClean) : draw(true, paintClean, paintWear), normalMap: draw(false, paintNormals), roughness: 0.55, metalness: 0.05 }));
}

// ================= shape =================
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((a) => a / l); };
const cross3 = (a, b, c) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
class Part {
  constructor(name) { this.name = name; this.v = [[], [], []]; this.idx = []; this.seen = new Map(); this.m = null; }
  put(p, n, t) { const k = [...p, ...n, ...t].map((x) => x.toFixed(5)).join(); if (!this.seen.has(k)) { this.seen.set(k, this.seen.size); [p, n, t].forEach((a, i) => this.v[i].push(...a)); } return this.seen.get(k); }
  // corners: [point, normal or null for the flat one]; wound to face its normals; "out" settles it when every normal is flat
  face(pts, map, out) {
    for (let i = 1; i < pts.length - 1; i++) {
      let t = [pts[0], pts[i], pts[i + 1]], f = unit(cross3(t[0][0], t[1][0], t[2][0]));
      const want = out || t.reduce((s, [, n]) => s.map((a, k) => a + (n ? n[k] : 0)), [0, 0, 0]);
      if (f[0] * want[0] + f[1] * want[1] + f[2] * want[2] < 0) { t = [t[0], t[2], t[1]]; f = f.map((a) => -a); }
      this.idx.push(...t.map(([p, n], k) => this.put(p, n || f, typeof map === "function" ? map(p) : map[pts.indexOf(t[k])])));
    }
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry(); [["position", 3], ["normal", 3], ["uv", 2]].forEach(([k, n], i) => g.setAttribute(k, new THREE.Float32BufferAttribute(this.v[i], n))); g.setIndex(this.idx);
    if (this.m) g.applyMatrix4(this.m); const o = new THREE.Mesh(g, mat); o.name = this.name; return o;
  }
}

function buildCase(s) {
  if (!s.corner) { // the far step: a plain box, 12 triangles
    const p = new Part("case"), x = W / 2, z = D / 2, all = [-1, 1].flatMap((a) => [0, TOP].flatMap((y) => [-1, 1].map((b) => [a * x, y, b * z])));
    for (const [axis, v, map, out] of [[0, x, on.right, [1, 0, 0]], [0, -x, on.left, [-1, 0, 0]], [1, TOP, on.top, [0, 1, 0]], [1, 0, on.under, [0, -1, 0]], [2, z, on.front, [0, 0, 1]], [2, -z, on.back, [0, 0, -1]]]) {
      const [a, b, c, d] = all.filter((q) => q[axis] === v); p.face([a, b, d, c].map((q) => [q, out]), map);
    }
    return p;
  }
  const part = new Part("case"), r = 0.022, foot = s.feet ? FOOT : 0, z = D / 2, pts = [];
  for (let q = 0; q < 4; q++) { // counter-clockwise from the right side's lower end
    const sx = q === 0 || q === 3 ? 1 : -1, sy = q < 2 ? 1 : -1, a0 = q * Math.PI / 2, cut = s.corner === 1 ? r * 0.75 : r, cx = sx * (W / 2 - cut), cy = sy > 0 ? TOP - cut : foot + cut;
    for (let i = 0; i <= s.corner; i++) { const a = a0 + (i / s.corner) * Math.PI / 2; pts.push([cx + Math.cos(a) * cut, cy + Math.sin(a) * cut, Math.cos(a), Math.sin(a)]); }
  }
  const zf = s.bevel ? z - 0.009 : z, inner = pts.map(([x, y, a, b]) => (s.bevel ? [x - a * 0.007, y - b * 0.007] : [x, y])), F1 = [0, 0, 1];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], j = (i + 1) % pts.length, nx = p[2] + q[2], ny = p[3] + q[3], map = Math.abs(nx) >= Math.abs(ny) - 1e-6 ? (nx > 0 ? on.right : on.left) : ny > 0 ? on.top : on.under;
    const a = [p[2], p[3], 0], b = [q[2], q[3], 0];
    part.face([[[p[0], p[1], zf], a], [[q[0], q[1], zf], b], [[q[0], q[1], -z], b], [[p[0], p[1], -z], a]], map);
    if (s.bevel) part.face([[[...inner[i], z], F1], [[...inner[j], z], F1], [[q[0], q[1], zf], b], [[p[0], p[1], zf], a]], on.front);
  });
  part.face(inner.map((p) => [[...p, z], F1]), on.front);
  part.face(pts.map((p) => [[p[0], p[1], -z], [0, 0, -1]]), on.back);
  return part;
}

// A tube along a path in a plane, joints cut on the slant, one flat side turned outward. Radii per point.
function tube(part, path, radii, sides, map, { caps = [], lean = 0.35, uAt } = {}) {
  const dirs = path.slice(1).map((p, i) => unit([p[0] - path[i][0], p[1] - path[i][1]])), len = [0]; path.slice(1).forEach((p, i) => len.push(len[i] + Math.hypot(p[0] - path[i][0], p[1] - path[i][1])));
  const all = len[len.length - 1], at2 = uAt || ((i) => len[i] / all);
  const rings = path.map((p, i) => {
    const a = dirs[Math.max(0, i - 1)], b = dirs[Math.min(dirs.length - 1, i)], t = unit([a[0] + b[0], a[1] + b[1]]), n = [-t[1], t[0]], k = radii[i] / Math.max(0.5, t[0] * a[0] + t[1] * a[1]);
    return Array.from({ length: sides + 1 }, (_, j) => { const w = Math.PI / 2 + Math.PI / sides + (j / sides) * Math.PI * 2, y = Math.sin(w), z = Math.cos(w); return { p: [p[0] + n[0] * y * k, p[1] + n[1] * y * k, (p[2] || 0) + z * radii[i]], n: [n[0] * y, n[1] * y, z] }; });
  });
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < sides; j++) {
    const q = [rings[i][j], rings[i + 1][j], rings[i + 1][j + 1], rings[i][j + 1]], flat = unit(q.reduce((s, c) => s.map((v, k) => v + c.n[k]), [0, 0, 0]));
    const nor = (c) => (sides > 4 ? unit(c.n) : unit(c.n.map((v, k) => v * (1 - lean) + flat[k] * lean)));
    const along = (e, k) => { const c = rings[e][k]; return at2(e) + (uAt ? 0 : ((c.p[0] - path[e][0]) * dirs[i][0] + (c.p[1] - path[e][1]) * dirs[i][1]) / all); };
    part.face(q.map((c) => [c.p, nor(c)]), [[along(i, j), j], [along(i + 1, j), j], [along(i + 1, j + 1), j + 1], [along(i, j + 1), j + 1]].map(([u, v]) => uv(map[0] + u * map[2], map[1] + (v / sides) * map[3])));
  }
  for (const i of caps) { const d = i ? dirs[dirs.length - 1] : dirs[0].map((v) => -v), n = [d[0], d[1], 0]; part.face(rings[i].slice(0, sides).map((c) => [c.p, n]), () => uv(map[0] + at2(i) * map[2], map[1] + map[3] / 2), n); }
}

function buildHandle(s) {
  const part = new Part("handle"), half = s.handle === 3 ? [[-0.221, -0.005], [-0.196, 0.066]] : [[-0.22, -0.005], [-0.216, 0.041], [-0.186, 0.066]];
  const path = [...half, ...half.map(([x, y]) => [-x, y]).reverse()], fat = s.sides === 3 ? 1.2 : 1.04, r = (s.grip ? 0.0078 : 0.0095) * fat;
  tube(part, path, path.map(() => r), s.sides, HANDLE);
  if (s.grip) tube(part, [[-0.1, 0.066], [0.1, 0.066]], [0.0118 * fat, 0.0118 * fat], s.sides, HANDLE, { caps: [0, 1], uAt: (i) => (i ? 0.688 : 0.312) });
  part.m = new THREE.Matrix4().makeTranslation(0, TOP, -0.03).multiply(new THREE.Matrix4().makeRotationX(-0.28));
  return part;
}

function buildAerial(s) {
  const part = new Part("aerial"), full = [[0, -0.004], [0.035, 0.17], [0.065, 0.295], [0.14, 0.365]], path = s.aerial === 2 ? [full[0], full[2], full[3]] : full, r = s.aerial === 2 ? [0.0062, 0.0042, 0.0034] : [0.0062, 0.005, 0.004, 0.0032], n = path.length - 1;
  tube(part, path, r, 3, AERIAL, { caps: s.aerial === 2 ? [n] : [] });
  if (s.aerial === 3) {
    const [x, y] = full[3], k = 0.0065, e = [[k, 0, 0], [0, 0, k], [-k, 0, 0], [0, 0, -k]], chrome = swatch("silver"), at3 = (d) => [[x + d[0], y + d[1], d[2]], unit(d)]; // tip
    for (let i = 0; i < 4; i++) for (const up of [[0, k, 0], [0, -k, 0]]) part.face([at3(e[i]), at3(e[(i + 1) % 4]), at3(up)], chrome);
    const b = 0.012, t = 0.009, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; // swivel block
    q.forEach((a, i) => { const c = q[(i + 1) % 4]; part.face([[[a[0] * b, 0, a[1] * b]], [[c[0] * b, 0, c[1] * b]], [[c[0] * t, 0.014, c[1] * t]], [[a[0] * t, 0.014, a[1] * t]]], swatch("rubber"), [a[0] + c[0], 0.3, a[1] + c[1]]); });
    part.face(q.map((a) => [[a[0] * t, 0.014, a[1] * t]]), swatch("rubber"), [0, 1, 0]);
  }
  part.m = new THREE.Matrix4().makeTranslation(0.28, TOP, -0.062).multiply(new THREE.Matrix4().makeRotationX(-0.06));
  return part;
}

// The far step's handle and aerial: one flat card with both cut out of it, seen from either side.
function buildCard() {
  const p = new Part("handle and aerial"), [px, py, pw, ph, k] = CARD, x0 = -0.235, x1 = x0 + pw / k / mm, h = ph / k / mm, n = [0, 0, 1];
  p.face([[[x0, 0, 0], n], [[x1, 0, 0], n], [[x1, h, 0], n], [[x0, h, 0], n]], [[px, py + ph], [px + pw, py + ph], [px + pw, py], [px, py]].map((q) => uv(...q)));
  p.m = new THREE.Matrix4().makeTranslation(0, TOP, -0.04).multiply(new THREE.Matrix4().makeRotationX(-0.12));
  return p;
}

// Raised things on the front. Their faces keep the front's picture and its normal map (so they are shaded flat);
// their walls take a plain swatch, so the relief isn't counted twice.
const FLAT = [0, 0, 1];
function drum(part, cx, cy, r0, r1, z, n, wall, centre) {
  const ringOf = (r, zz, m = n, off = 0) => Array.from({ length: m }, (_, i) => { const a = ((i + off) / m) * Math.PI * 2 + Math.PI / 2; return [F(cx + Math.cos(a) * r, cy - Math.sin(a) * r, zz), [Math.cos(a), Math.sin(a), 0.25]]; });
  const lo = ringOf(r0, 0), hi = ringOf(r1, z), un = (a) => a.map(([p, q]) => [p, unit(q)]);
  for (let i = 0; i < n; i++) part.face(un([lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]]), wall);
  const top = hi.map(([p]) => [p, FLAT]);
  if (!centre) return part.face(top, on.front);
  const mid = [F(cx, cy, centre.z), FLAT];
  if (!centre.cap) { for (let i = 0; i < n; i++) part.face([top[i], top[(i + 1) % n], mid], on.front); return; }
  const m = n / 2, inn = ringOf(centre.cap, centre.low, m).map(([p]) => [p, FLAT]);
  for (let i = 0; i < m; i++) { const a = top[2 * i], b = top[2 * i + 1], c = top[(2 * i + 2) % n], d = inn[i], e = inn[(i + 1) % m]; part.face([a, b, d], on.front); part.face([b, e, d], on.front); part.face([b, c, e], on.front); part.face([d, e, mid], on.front); }
}
function buildSpeakers(s) { const p = new Part("speakers"); for (const k of [-1, 1]) drum(p, k * SPK.x, SPK.y, SPK.r, SPK.crest, 14, s.speaker, (p) => uv(WALL[0] + 4 + (k < 0 ? 0 : Math.min(1, Math.max(0, (TOP - p[1] - SPK.y / mm) / (SPK.r / mm) + 0.05)) * (WALL[2] - 8)), WALL[1] + 14), s.cap ? { cap: SPK.cap, low: 1.5, z: 8 } : { z: 1.5 }); return p; }
function buildKnobs(s) { const p = new Part("knobs"); for (const k of [-1, 1]) drum(p, k * KNOB.x, KNOB.y, KNOB.r, KNOB.face, 13, s.knobs, swatch("black")); return p; }
function buildDoor() {
  const p = new Part("cassette door"), [x, y, w, h] = DOOR, i = 3, z = 11, lo = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], hi = [[x + i, y + i], [x + w - i, y + i], [x + w - i, y + h - i], [x + i, y + h - i]], out = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  lo.forEach((a, k) => { const b = (k + 1) % 4; p.face([[F(...a, 0)], [F(...lo[b], 0)], [F(...hi[b], z)], [F(...hi[k], z)]], swatch("black"), [...out[k], 0.2]); });
  p.face(hi.map((a) => [F(...a, z), FLAT]), on.front); return p;
}
// A piano key is a wedge: a sloping face, a lip under it, two triangle ends. One bar, or six.
function buildKeys(s) {
  const p = new Part("key row"), y0 = KEY.y, y1 = KEY.y + KEY.h, z = 16;
  const wedge = (a, b, end, d = z) => { p.face([[F(a, y0, 1)], [F(b, y0, 1)], [F(b, y1 - 3, d)], [F(a, y1 - 3, d)]], on.front, FLAT); p.face([[F(a, y1 - 3, d)], [F(b, y1 - 3, d)], [F(b, y1, 0)], [F(a, y1, 0)]], swatch(end), [0, -1, 0.1]);
    for (const [x, o] of [[a, -1], [b, 1]]) p.face([[F(x, y0, 0)], [F(x, y1 - 3, d)], [F(x, y1, 0)]], swatch(end), [o, 0, 0]); };
  if (s.keys === "bar") wedge(KEY.x, KEY.x + KEY.w * KEY.n, "black");
  else for (let i = 0; i < KEY.n; i++) wedge(KEY.x + i * KEY.w + 1.5, KEY.x + (i + 1) * KEY.w - 1.5, i === 5 ? "red" : "black", i === 0 ? 8 : z); // play is pressed in
  return p;
}
function buildFeet() {
  const p = new Part("feet"), sq = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  for (const x of [-0.26, 0.26]) { const hi = sq.map(([a, b]) => [x + a * 0.027, FOOT + 0.001, b * 0.068]), lo = sq.map(([a, b]) => [x + a * 0.024, 0, b * 0.065]);
    sq.forEach((a, i) => { const j = (i + 1) % 4; p.face([[hi[i]], [hi[j]], [lo[j]], [lo[i]]], swatch("rubber"), [a[0] + sq[j][0], 0, a[1] + sq[j][1]]); }); p.face(lo.map((a) => [a]), swatch("rubber"), [0, -1, 0]); }
  return p;
}

// The far step's own material: the same picture with its cut-outs on, and no normal map, which can't be seen from 20 m.
const farMade = {};
const farMaterial = (clean) => (farMade[clean] ||= new THREE.MeshStandardMaterial({ map: material(clean).map, roughness: 0.55, metalness: 0.05, alphaTest: 0.5, side: THREE.DoubleSide }));

export default function make(step = "lowest", opts = {}) {
  const s = STEPS[step] || STEPS.lowest, mat = (s.card ? farMaterial : material)(!!opts.clean), group = new THREE.Group(); group.name = "boombox";
  const parts = [buildCase(s), s.card ? buildCard() : buildHandle(s), s.aerial && buildAerial(s), s.speaker && buildSpeakers(s), s.door && buildDoor(), s.keys && buildKeys(s), s.knobs && buildKnobs(s), s.feet && buildFeet()];
  for (const p of parts) if (p) group.add(p.mesh(mat));
  return group;
}
