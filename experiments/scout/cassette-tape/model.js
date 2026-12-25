import * as THREE from "three";

// A cassette tape found as junk: smoky grey shell, stained cream label, tape pulled out.
// All sizes below are in millimetres; the meshes are scaled to metres at the end.

const MM = 0.001;
const TEX = 512;

// case
const T = 4.4;          // half thickness of the thin part
const TH = 6;           // half thickness over the tape-edge wedge
const HUB_X = 21.25, HUB_Z = -3, HOLE_R = 6.4;

// texture regions [x, y, w, h] in pixels
const R_TOP = [0, 0, 500, 320];     // 5 px per mm, plan view
const R_BOT = [0, 320, 250, 160];   // 2.5 px per mm
const R_FRONT = [252, 322, 256, 48];
const R_BACK = [252, 374, 256, 30];
const R_SIDE = [252, 408, 256, 30];
const R_TAPE = [252, 440, 256, 12];
const R_HUB = [256, 456, 56, 56];
const R_FLAP = [320, 456, 56, 56];

const TAPE = "#281e18", TAPE_EDGE = "#4c3d33";

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const range = (a, b) => a + rnd() * (b - a);

/* ---------------------------------------------------------------- texture */

function valueNoise(cell) {
  const n = 64, v = [];
  for (let i = 0; i < n * n; i++) v.push(rnd());
  const at = (i, j) => v[((j & 63) * n) + (i & 63)];
  return (x, y) => {
    const fx = x / cell, fy = y / cell, i = Math.floor(fx), j = Math.floor(fy);
    let a = fx - i, b = fy - j;
    a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
    const top = at(i, j) * (1 - a) + at(i + 1, j) * a;
    const bot = at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a;
    return top * (1 - b) + bot * b;
  };
}

// one faint soft spot
function dab(g, x, y, r, rgb, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(0.6, `rgba(${rgb},${a * 0.6})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

function cloud(g, x, y, sx, sy, count, r0, r1, rgb, a) {
  for (let i = 0; i < count; i++) {
    const t = rnd() * Math.PI * 2, d = Math.sqrt(rnd());
    dab(g, x + Math.cos(t) * d * sx, y + Math.sin(t) * d * sy, range(r0, r1), rgb, a * range(0.6, 1.4));
  }
}

// a dried water or coffee stain: faint body, ragged darker tide edge
function stain(g, x, y, rx, ry, strength) {
  const p = [range(0, 6), range(0, 6), range(0, 6)];
  const edge = (t) => 1 + 0.17 * Math.sin(2 * t + p[0]) + 0.11 * Math.sin(3 * t + p[1]) + 0.07 * Math.sin(7 * t + p[2]);
  for (let i = 0; i < 260; i++) {
    const t = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 0.86 * edge(t);
    dab(g, x + Math.cos(t) * rx * d, y + Math.sin(t) * ry * d, range(4, 11), "122,84,45", 0.05 * strength);
  }
  for (let i = 0; i < 520; i++) {
    const t = rnd() * Math.PI * 2, d = edge(t) * range(0.93, 1.02);
    const weight = 0.55 + 0.45 * Math.sin(t + p[0]);
    dab(g, x + Math.cos(t) * rx * d, y + Math.sin(t) * ry * d, range(1.2, 3.4), "98,64,34", 0.13 * weight * strength);
  }
}

function hairline(g, pts, w0, rgb, a) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    const f = 1 - i / (pts.length - 1);
    g.strokeStyle = `rgba(${rgb},${a * (0.35 + 0.65 * f)})`;
    g.lineWidth = Math.max(0.5, w0 * f);
    g.lineCap = "round";
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  }
}

function rrect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function cut(g, x, y, r) {
  g.save();
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = "#000";
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.restore();
}

function inRegion(g, [x, y, w, h], draw) {
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  draw();
  g.restore();
}

// screw in its hole: dark recess, dull steel head, grime pooled round it
function screw(g, x, y, r, angle) {
  cloud(g, x, y, r * 1.5, r * 1.4, 40, 1.5, 4, "52,42,30", 0.11);
  g.fillStyle = "rgba(168,166,156,0.55)";
  g.beginPath(); g.arc(x, y + 1.2, r + 0.6, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#272622";
  g.beginPath(); g.arc(x, y - 0.3, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#6d6b62";
  g.beginPath(); g.arc(x, y + 0.5, r * 0.62, 0, Math.PI * 2); g.fill();
  g.save();
  g.translate(x, y + 0.5); g.rotate(angle);
  g.fillStyle = "#2e2c27";
  g.fillRect(-r * 0.5, -r * 0.11, r, r * 0.22);
  g.fillRect(-r * 0.11, -r * 0.5, r * 0.22, r);
  g.restore();
  cloud(g, x - r * 0.3, y + r * 0.2, r * 0.7, r * 0.6, 10, 1, 2.5, "70,52,32", 0.22);
}

function paintTop(g) {
  const X = (x) => (x + 50) * 5, Z = (z) => (z + 32) * 5;

  // reels and rollers showing faintly through the smoky shell
  for (const [hx, r] of [[-HUB_X, 25], [HUB_X, 16]]) {
    for (let k = 0; k < 3; k++) dab(g, X(hx), Z(HUB_Z), r * 5 * (1.04 - k * 0.04), "30,24,20", 0.1);
  }
  for (const x of [-38, 38]) { dab(g, X(x), Z(22), 24, "34,32,28", 0.28); dab(g, X(x), Z(22), 8, "150,146,132", 0.25); }

  // moulded step round the wedge: light lip above, shade below
  g.lineWidth = 2;
  g.strokeStyle = "rgba(178,176,164,0.45)";
  g.beginPath(); g.moveTo(X(-33), Z(31)); g.lineTo(X(-28.5), Z(16.8)); g.lineTo(X(28.5), Z(16.8)); g.lineTo(X(33), Z(31)); g.stroke();
  g.strokeStyle = "rgba(24,22,19,0.4)";
  g.beginPath(); g.moveTo(X(-36), Z(30.8)); g.lineTo(X(-31), Z(13.6)); g.lineTo(X(31), Z(13.6)); g.lineTo(X(36), Z(30.8)); g.stroke();
  // guide holes in the wedge
  for (const [x, r] of [[-22, 2.1], [22, 2.1], [-13, 1.3], [13, 1.3]]) {
    g.fillStyle = "rgba(170,168,156,0.5)"; g.beginPath(); g.arc(X(x), Z(26) + 1.2, r * 5 + 0.6, 0, 7); g.fill();
    g.fillStyle = "#252420"; g.beginPath(); g.arc(X(x), Z(26), r * 5, 0, 7); g.fill();
    cloud(g, X(x), Z(26), r * 7, r * 6, 14, 1.5, 3.5, "58,46,32", 0.12);
  }
  // small moulded arrow and side mark on the wedge
  g.font = "bold 13px Arial, Helvetica, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "rgba(30,28,24,0.55)"; g.fillText("\u25C0  A", X(0), Z(20.5) - 1);
  g.fillStyle = "rgba(182,180,166,0.45)"; g.fillText("\u25C0  A", X(0), Z(20.5) + 0.6);

  /* ---- paper label ---- */
  const L = X(-42), Tz = Z(-28), W = 84 * 5, H = 39.5 * 5;
  // paper's own shadow on the shell
  g.fillStyle = "rgba(25,22,18,0.32)"; rrect(g, L - 0.5, Tz + 1.5, W + 1.5, H + 0.8, 12); g.fill();
  g.save();
  rrect(g, L, Tz, W, H, 12); g.clip();
  g.fillStyle = "#b2ab95"; g.fillRect(L, Tz, W, H);
  // uneven yellowing
  cloud(g, X(30), Z(-20), 90, 50, 26, 30, 60, "150,128,84", 0.05);
  cloud(g, X(-22), Z(0), 90, 60, 14, 30, 55, "205,200,182", 0.07);

  // faded stripes
  g.fillStyle = "rgba(132,74,58,0.82)"; g.fillRect(L, Z(-16.2), W, 14);
  g.fillStyle = "rgba(74,84,88,0.7)"; g.fillRect(L, Z(-16.2) + 18, W, 5);

  // side letter box
  g.fillStyle = "#4b4a43"; rrect(g, X(-39), Z(-25.6), 40, 41, 4); g.fill();
  g.fillStyle = "#b2ab95"; g.font = "bold 34px Arial, Helvetica, sans-serif";
  g.fillText("A", X(-35), Z(-21.4) + 1);

  // ruled lines and a ballpoint title
  g.strokeStyle = "rgba(84,80,66,0.55)"; g.lineWidth = 1.2;
  for (const z of [-22.6, -18]) { g.beginPath(); g.moveTo(X(-29), Z(z)); g.lineTo(X(20), Z(z)); g.stroke(); }
  g.fillStyle = "rgba(42,50,78,0.9)";
  g.textAlign = "left"; g.textBaseline = "alphabetic";
  g.save(); g.translate(X(-27), Z(-23)); g.rotate(-0.018);
  g.font = "italic 26px 'Bradley Hand', 'Segoe Print', cursive";
  g.fillText("summer drive mix", 0, 0, 225);
  g.restore();
  g.font = "italic 19px 'Bradley Hand', 'Segoe Print', cursive";
  g.fillText("tape 2  \u2013  keep!", X(-21), Z(-18.5));

  // maker and length
  g.fillStyle = "#45443d"; g.textAlign = "right";
  g.font = "bold 20px Arial, Helvetica, sans-serif";
  g.fillText("MERROW", X(39.5), Z(-22.4));
  g.font = "bold 27px Arial, Helvetica, sans-serif";
  g.fillText("C-60", X(39.5), Z(-17.1));
  g.textAlign = "left"; g.font = "11px Arial, Helvetica, sans-serif";
  g.fillText("NORMAL BIAS  120\u00B5s EQ", X(-29), Z(9.3));
  g.textAlign = "right";
  g.fillText("LOW NOISE  \u00B7  2 \u00D7 30 MIN", X(40), Z(9.3));

  // printed panel round the hubs and window
  g.fillStyle = "rgba(104,103,91,0.72)"; rrect(g, X(-31), Z(-11.6), 310, 86, 42); g.fill();

  // stains: one big one low on the right, a small one by the curled corner
  stain(g, X(31), Z(2), 70, 52, 1.9);
  stain(g, X(21), Z(10), 34, 24, 1.3);
  stain(g, X(-36), Z(7), 40, 34, 1.5);
  cloud(g, X(-41), Z(10), 22, 20, 30, 4, 9, "104,72,40", 0.09);
  g.restore();

  // case shows through the label's hub cut-outs
  for (const s of [-1, 1]) {
    const x = X(s * HUB_X), y = Z(HUB_Z), r = 40;
    g.fillStyle = "#57564f"; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.lineWidth = 1.6;
    g.strokeStyle = "rgba(40,36,28,0.45)"; g.beginPath(); g.arc(x, y, r - 0.5, Math.PI, 0); g.stroke();
    g.strokeStyle = "rgba(214,208,186,0.4)"; g.beginPath(); g.arc(x, y, r - 0.5, 0, Math.PI); g.stroke();
    // lip of the hole
    g.lineWidth = 3.5;
    g.strokeStyle = "rgba(160,158,146,0.75)"; g.beginPath(); g.arc(x, y, HOLE_R * 5 + 1.6, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 2;
    g.strokeStyle = "rgba(30,28,24,0.55)"; g.beginPath(); g.arc(x, y, HOLE_R * 5 + 1, Math.PI * 0.95, Math.PI * 2.05); g.stroke();
    // grime packed round the hub
    cloud(g, x + s * 3, y + 9, 38, 30, 80, 2, 7, "50,38,24", 0.11);
  }

  /* ---- window ---- */
  const wx = X(-11), wy = Z(-8.6), ww = 110, wh = 56;
  g.fillStyle = "rgba(178,175,160,0.8)"; rrect(g, wx - 4, wy - 3, ww + 8, wh + 8, 9); g.fill();
  g.fillStyle = "#22211d"; rrect(g, wx - 4, wy - 4, ww + 8, wh + 6, 9); g.fill();
  g.save();
  rrect(g, wx, wy, ww, wh, 6); g.clip();
  g.fillStyle = "#48514e"; g.fillRect(wx, wy, ww, wh);
  // tape packs, most of it wound on the left
  for (const [hx, r] of [[-HUB_X, 82], [HUB_X, 60]]) {
    g.fillStyle = TAPE;
    g.beginPath(); g.arc(X(hx), Z(HUB_Z), r, 0, Math.PI * 2); g.fill();
    g.lineWidth = 1.4; g.strokeStyle = TAPE_EDGE;
    g.beginPath(); g.arc(X(hx), Z(HUB_Z), r - 0.7, 0, Math.PI * 2); g.stroke();
  }
  // counting marks
  g.fillStyle = "rgba(190,188,170,0.7)";
  for (let i = 0; i <= 10; i++) g.fillRect(wx + 12 + i * 8.6, wy + 5, 1.6, i % 5 ? 6 : 10);
  g.font = "9px Arial, Helvetica, sans-serif"; g.textAlign = "center";
  g.fillText("100", wx + 14, wy + 24); g.fillText("50", wx + 55, wy + 24); g.fillText("0", wx + 98, wy + 24);
  // dust haze, thicker low down
  const haze = g.createLinearGradient(0, wy, 0, wy + wh);
  haze.addColorStop(0, "rgba(170,172,162,0.03)");
  haze.addColorStop(0.65, "rgba(170,172,162,0.08)");
  haze.addColorStop(1, "rgba(172,170,156,0.34)");
  g.fillStyle = haze; g.fillRect(wx, wy, ww, wh);
  cloud(g, wx + ww / 2, wy + wh, ww / 2, 8, 40, 2, 6, "168,164,148", 0.07);
  g.restore();

  // bare patch and old glue where the label corner has lifted
  g.save();
  g.beginPath(); g.moveTo(X(-42) - 1, Z(2)); g.lineTo(X(-31), Z(11.5) + 2); g.lineTo(X(-42) - 1, Z(11.5) + 2); g.closePath(); g.clip();
  g.fillStyle = "#595850"; g.fillRect(X(-43), Z(1), 70, 60);
  cloud(g, X(-39), Z(8.5), 24, 18, 50, 2, 6, "138,110,70", 0.14);
  cloud(g, X(-37.5), Z(8), 20, 14, 34, 3, 8, "28,24,18", 0.16);
  g.restore();

  // screws
  screw(g, X(-45.6), Z(-27.4), 11, 0.3);
  screw(g, X(45.6), Z(-27.4), 11, 1.1);
  screw(g, X(-44), Z(26.4), 11, 0.8);
  screw(g, X(44), Z(26.4), 11, 0.1);
  screw(g, X(0), Z(27), 11, 0.6);

  // crack across the front right corner, thinning to nothing
  const crack = [[50, 17.6], [48.4, 19.4], [47, 21.8], [45.2, 22.9], [43.6, 25], [42.6, 26.6], [40.6, 27.6], [39.6, 29.4], [38.4, 30.2]].map(([x, z]) => [X(x), Z(z)]);
  hairline(g, crack.map(([x, y]) => [x + 1.2, y + 1.6]), 2, "176,174,160", 0.5);
  hairline(g, crack, 3.4, "18,16,13", 0.95);

  // thin dust gathered at the back edge
  cloud(g, X(30), Z(-30), 90, 7, 40, 4, 10, "150,146,130", 0.07);

  // hub holes: real cut-outs
  cut(g, X(-HUB_X), Z(HUB_Z), HOLE_R * 5);
  cut(g, X(HUB_X), Z(HUB_Z), HOLE_R * 5);
}

function paintBottom(g) {
  const [, oy] = R_BOT;
  const X = (x) => (x + 50) * 2.5, Z = (z) => oy + (z + 32) * 2.5;
  // side B label
  g.fillStyle = "#aaa48e"; rrect(g, X(-42), Z(-28), 210, 99, 6); g.fill();
  g.fillStyle = "rgba(132,74,58,0.75)"; g.fillRect(X(-42), Z(-16.2), 210, 7);
  g.fillStyle = "#4b4a43"; rrect(g, X(-39), Z(-26), 20, 21, 2); g.fill();
  g.fillStyle = "#aaa48e"; g.font = "bold 17px Arial, Helvetica, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("B", X(-35), Z(-21.6));
  g.fillStyle = "#45443d"; g.font = "bold 13px Arial, Helvetica, sans-serif";
  g.fillText("MERROW  C-60", X(20), Z(-22));
  g.fillStyle = "rgba(104,103,91,0.7)"; rrect(g, X(-31), Z(-11.6), 155, 43, 21); g.fill();
  g.fillStyle = "#2a2a25"; rrect(g, X(-11), Z(-8.6), 55, 28, 3); g.fill();
  stain(g, X(-24), Z(4), 30, 20, 0.8);
  for (const [x, z] of [[-45.6, -27.4], [45.6, -27.4], [-44, 26.4], [44, 26.4], [0, 27]]) screw(g, X(x), Z(z), 5.5, x * 0.1);
  for (const s of [-1, 1]) {
    g.lineWidth = 2; g.strokeStyle = "rgba(160,158,146,0.7)";
    g.beginPath(); g.arc(X(s * HUB_X), Z(HUB_Z), HOLE_R * 2.5 + 1.2, 0, Math.PI * 2); g.stroke();
    cloud(g, X(s * HUB_X), Z(HUB_Z), 20, 18, 30, 1.5, 4, "50,38,24", 0.12);
    cut(g, X(s * HUB_X), Z(HUB_Z), HOLE_R * 2.5);
  }
}

function paintFront(g) {
  const [ox, oy, w, h] = R_FRONT;
  const X = (x) => ox + (x + 36) / 72 * w, Y = (y) => oy + (6 - y) / 12 * h;
  const open = (x0, x1, y0, y1) => {
    g.fillStyle = "rgba(182,180,166,0.7)"; rrect(g, X(x0) - 1, Y(y1), X(x1) - X(x0) + 2, Y(y0) - Y(y1) + 2, 3); g.fill();
    g.fillStyle = "#14120f"; rrect(g, X(x0), Y(y1), X(x1) - X(x0), Y(y0) - Y(y1), 2.5); g.fill();
  };
  const spans = [[-22.5, -12.5], [-7.5, 7.5], [12.5, 22.5], [-30, -27], [27, 30]];
  spans.forEach(([a, b], i) => open(a, b, i > 2 ? -2.6 : i === 1 ? -3.8 : -3.4, i > 2 ? 2.6 : i === 1 ? 3.8 : 3.4));
  // tape running behind the openings
  for (const [a, b] of spans) {
    g.fillStyle = TAPE; g.fillRect(X(a), Y(1.9), X(b) - X(a), Y(-1.9) - Y(1.9));
    g.fillStyle = TAPE_EDGE; g.fillRect(X(a), Y(1.9), X(b) - X(a), 1.4); g.fillRect(X(a), Y(-1.9) - 1.4, X(b) - X(a), 1.4);
  }
  // felt pad on its spring
  g.fillStyle = "#97896a"; g.fillRect(X(-3), Y(3), X(3) - X(-3), Y(1.9) - Y(3));
  g.fillRect(X(-3), Y(-1.9), X(3) - X(-3), Y(-3) - Y(-1.9));
  cloud(g, X(0), Y(-3), 40, 5, 30, 1.5, 4, "62,48,32", 0.14);
  // seam between the two shell halves
  for (const [a, b] of [[-36, -31], [-26, -23.5], [-11.5, -8.5], [8.5, 11.5], [23.5, 26], [31, 36]]) {
    g.fillStyle = "rgba(20,18,15,0.6)"; g.fillRect(X(a), Y(0), X(b) - X(a), 1.4);
    g.fillStyle = "rgba(176,174,160,0.45)"; g.fillRect(X(a), Y(0) + 1.4, X(b) - X(a), 1.2);
  }
}

function paintWalls(g) {
  // back edge: seam and the two write-protect recesses
  const [bx, by, bw, bh] = R_BACK;
  const seamY = by + 3.4 / 7.8 * bh;
  g.fillStyle = "rgba(20,18,15,0.6)"; g.fillRect(bx, seamY, bw, 1.4);
  g.fillStyle = "rgba(176,174,160,0.45)"; g.fillRect(bx, seamY + 1.4, bw, 1.2);
  for (const x of [34, bw - 34 - 26]) {
    g.fillStyle = "rgba(180,178,164,0.6)"; g.fillRect(bx + x - 1, by + 7, 28, 19);
    g.fillStyle = "#25231f"; g.fillRect(bx + x, by + 6, 26, 18);
    cloud(g, bx + x + 13, by + 22, 12, 3, 16, 1.5, 3.5, "90,74,52", 0.16);
  }
  cloud(g, bx + bw / 2, seamY + 1, bw / 2, 1.5, 70, 1.5, 4, "52,42,30", 0.1);
  // sides: seam, grime, and the crack running down the right wall
  const [sx, sy, sw, sh] = R_SIDE;
  const s2 = sy + 3.4 / 7.8 * sh;
  g.fillStyle = "rgba(20,18,15,0.6)"; g.fillRect(sx, s2, sw, 1.4);
  g.fillStyle = "rgba(176,174,160,0.45)"; g.fillRect(sx, s2 + 1.4, sw, 1.2);
  cloud(g, sx + sw / 2, s2 + 1, sw / 2, 1.5, 70, 1.5, 4, "52,42,30", 0.1);
  const cx = sx + (29 - 17.6) / 58 * 150;
  hairline(g, [[cx + 1.6, sy], [cx + 0.4, sy + 7], [cx + 2.4, sy + 13], [cx + 1.6, sy + 20]], 2.2, "18,16,13", 0.95);
}

function paintSmall(g) {
  // loose tape: very dark brown film with a faint paler edge
  const [tx, ty, tw, th] = R_TAPE;
  g.fillStyle = TAPE; g.fillRect(tx, ty, tw, th);
  for (let i = 0; i < 18; i++) dab(g, tx + rnd() * tw, ty + range(3, th - 3), range(7, 16), rnd() < 0.5 ? "66,50,40" : "22,15,11", 0.3);
  g.fillStyle = TAPE_EDGE; g.fillRect(tx, ty, tw, 1.8); g.fillRect(tx, ty + th - 1.8, tw, 1.8);

  // hub: toothed wheel seen down the hole, 16 mm across the region
  const [hx, hy, hw] = R_HUB;
  const cx = hx + hw / 2, cy = hy + hw / 2, s = hw / 16;
  g.fillStyle = "#1c1814"; g.fillRect(hx, hy, hw, hw);
  g.fillStyle = TAPE; g.beginPath(); g.arc(cx, cy, 7.6 * s, 0, Math.PI * 2); g.fill();
  g.strokeStyle = TAPE_EDGE; g.lineWidth = 1.2;
  g.beginPath(); g.arc(cx, cy, 7.4 * s, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#b4ad97"; g.beginPath(); g.arc(cx, cy, 6.1 * s, 0, Math.PI * 2); g.fill();
  cloud(g, cx, cy, 6 * s, 6 * s, 30, 2, 6, "74,56,34", 0.14);
  g.strokeStyle = "rgba(60,48,32,0.55)"; g.lineWidth = 2;
  g.beginPath(); g.arc(cx, cy, 5.1 * s, 0, Math.PI * 2); g.stroke();
  cut(g, cx, cy, 4.1 * s);
  for (let i = 0; i < 6; i++) {
    g.save();
    g.translate(cx, cy); g.rotate(i * Math.PI / 3);
    g.fillStyle = "#a8a18c";
    g.fillRect(2.3 * s, -0.8 * s, 2.1 * s, 1.6 * s);
    g.fillStyle = "rgba(74,56,34,0.3)";
    g.fillRect(2.3 * s, 0.25 * s, 2.1 * s, 0.55 * s);
    g.restore();
  }

  // lifted label corner: paper browned toward its tip
  const [fx, fy, fw, fh] = R_FLAP;
  g.fillStyle = "#aea58c"; g.fillRect(fx, fy, fw, fh);
  const gr = g.createLinearGradient(0, fy + fh, 0, fy);
  gr.addColorStop(0, "rgba(122,86,48,0.1)");
  gr.addColorStop(1, "rgba(112,78,42,0.55)");
  g.fillStyle = gr; g.fillRect(fx, fy, fw, fh);
  cloud(g, fx + fw * 0.4, fy + fh * 0.35, 24, 18, 40, 2, 7, "104,70,38", 0.12);
}

function makeTexture() {
  seed = 7;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d", { willReadFrequently: true });

  // smoky grey plastic everywhere first
  g.fillStyle = "#5a5952"; g.fillRect(0, 0, TEX, TEX);
  // slow old-plastic yellowing, heaviest toward the back right
  cloud(g, 380, 60, 170, 100, 30, 50, 110, "128,116,82", 0.04);
  cloud(g, 90, 250, 130, 80, 18, 40, 90, "40,42,42", 0.05);

  inRegion(g, R_TOP, () => paintTop(g));
  inRegion(g, R_BOT, () => paintBottom(g));
  inRegion(g, R_FRONT, () => paintFront(g));
  paintWalls(g);
  paintSmall(g);

  // fine grain and slow unevenness over everything, holes left alone
  const img = g.getImageData(0, 0, TEX, TEX), d = img.data;
  const fine = valueNoise(1.7), slow = valueNoise(38), mid = valueNoise(13);
  for (let y = 0; y < TEX; y++) {
    for (let x = 0; x < TEX; x++) {
      const i = (y * TEX + x) * 4;
      if (d[i + 3] === 0) continue;
      const k = 1 + (fine(x, y) - 0.5) * 0.11 + (slow(x, y) - 0.5) * 0.09 + (mid(x, y) - 0.5) * 0.04;
      d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
    }
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* --------------------------------------------------------------- geometry */

const uvPx = (px, py) => [px / TEX, 1 - py / TEX];
const uvTop = ([x, , z]) => uvPx((x + 50) * 5, (z + 32) * 5);
const uvBot = ([x, , z]) => uvPx((-x + 50) * 2.5, R_BOT[1] + (z + 32) * 2.5);
const uvFront = ([x, y]) => uvPx(R_FRONT[0] + (x + 36) / 72 * R_FRONT[2], R_FRONT[1] + (6 - y) / 12 * R_FRONT[3]);
const uvWall = (p, q) => ([x, y, z]) => {
  const v = (3.4 - y) / 7.8;
  if (p[1] === -32 && q[1] === -32) return uvPx(R_BACK[0] + (47 - x) / 94 * R_BACK[2], R_BACK[1] + v * R_BACK[3]);
  if (p[0] === 50 && q[0] === 50) return uvPx(R_SIDE[0] + (29 - z) / 58 * 150, R_SIDE[1] + v * R_SIDE[3]);
  // other walls: by distance along the wall, in the plain end of the strip
  const along = Math.hypot(x - p[0], z - p[1]);
  return uvPx(R_SIDE[0] + 154 + along / 60 * 100, R_SIDE[1] + v * R_SIDE[3]);
};

class Builder {
  constructor() { this.pos = []; this.uv = []; }
  // flat polygon, turned so it faces "out"
  poly(pts, uvf, out) {
    const n = new THREE.Vector3();
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      n.x += (a[1] - b[1]) * (a[2] + b[2]);
      n.y += (a[2] - b[2]) * (a[0] + b[0]);
      n.z += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const ax = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
    const drop = ax.indexOf(Math.max(...ax));
    const flat = pts.map((p) => new THREE.Vector2(...p.filter((_, i) => i !== drop)));
    const o = new THREE.Vector3(...out);
    for (const tri of THREE.ShapeUtils.triangulateShape(flat, [])) {
      const [a, b, c] = tri.map((i) => new THREE.Vector3(...pts[i]));
      const fn = b.clone().sub(a).cross(c.clone().sub(a));
      const order = fn.dot(o) >= 0 ? tri : [tri[0], tri[2], tri[1]];
      for (const i of order) { this.pos.push(...pts[i]); this.uv.push(...uvf(pts[i])); }
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    return g;
  }
}

function caseGeometry() {
  const b = new Builder();
  const up = [0, 1, 0], down = [0, -1, 0];
  // plan outline [x, z]
  const O = [[-47, -32], [47, -32], [50, -29], [50, 29], [47, 32], [36, 32], [-36, 32], [-47, 32], [-50, 29], [-50, -29]];
  // the top face's own edge, inside the chamfer: one point to a corner is enough
  const ka = [-48.8, -30.8], kb = [48.8, -30.8], kc = [48.8, 30.8], kd = [-48.8, 30.8];
  const p1 = [36, 30.8], p2 = [-36, 30.8];
  // inner points matching each outline segment's two ends
  const I = [[ka, kb], [kb, kb], [kb, kc], [kc, kc], [kc, p1], null, [p2, kd], [kd, kd], [kd, ka], [ka, ka]];
  const c = T - 1;
  for (let i = 0; i < O.length; i++) {
    if (i === 5) continue; // the wedge's own front face
    const p = O[i], q = O[(i + 1) % O.length];
    const [pi, qi] = I[i];
    const out = [q[1] - p[1], 0, p[0] - q[0]];
    b.poly([[p[0], -T, p[1]], [q[0], -T, q[1]], [q[0], c, q[1]], [p[0], c, p[1]]], uvWall(p, q), out);
    const lipPts = [[p[0], c, p[1]], [q[0], c, q[1]], [qi[0], T, qi[1]]];
    if (pi !== qi) lipPts.push([pi[0], T, pi[1]]);
    b.poly(lipPts, uvTop, [out[0], Math.hypot(out[0], out[2]), out[2]]);
  }

  // top face, notched round the wedge
  const at = ([x, z], y = T) => [x, y, z];
  b.poly([at(ka), at(kb), at(kc), at(p1), [31, T, 14], [-31, T, 14], at(p2), at(kd)], uvTop, up);
  // top wedge
  b.poly([[34.5, TH, 30.8], [29.8, TH, 16], [-29.8, TH, 16], [-34.5, TH, 30.8]], uvTop, up);
  b.poly([[36, T, 30.8], [31, T, 14], [29.8, TH, 16], [34.5, TH, 30.8]], uvTop, [1, 1, 0]);
  b.poly([[31, T, 14], [-31, T, 14], [-29.8, TH, 16], [29.8, TH, 16]], uvTop, [0, 1, -1]);
  b.poly([[-31, T, 14], [-36, T, 30.8], [-34.5, TH, 30.8], [-29.8, TH, 16]], uvTop, [-1, 1, 0]);
  // chamfer along the wedge's front edge
  const lip = TH - 1;
  b.poly([[-34.5, lip, 32], [34.5, lip, 32], [34.5, TH, 30.8], [-34.5, TH, 30.8]], uvTop, [0, 1, 1]);
  for (const s of [-1, 1]) {
    b.poly([[36 * s, c, 32], [34.5 * s, lip, 32], [34.5 * s, TH, 30.8], [36 * s, T, 30.8]], uvTop, [s, 1, 1]);
  }
  // front face: the open tape edge
  b.poly([[-36, -T, 32], [-34.5, -TH, 32], [34.5, -TH, 32], [36, -T, 32], [36, c, 32], [34.5, lip, 32], [-34.5, lip, 32], [-36, c, 32]], uvFront, [0, 0, 1]);

  // underside: flat, then swelling into the wedge
  const bottom = O.map(([x, z]) => [x, -T, z]);
  bottom.splice(6, 0, [31, -T, 14], [-31, -T, 14]);
  b.poly(bottom, uvBot, down);
  b.poly([[34.5, -TH, 32], [31, -T, 14], [-31, -T, 14], [-34.5, -TH, 32]], uvBot, down);
  for (const s of [-1, 1]) b.poly([[36 * s, -T, 32], [31 * s, -T, 14], [34.5 * s, -TH, 32]], uvBot, [s, -1, 0]);
  return b.geometry();
}

// the two toothed hubs, sunk below their holes
function hubGeometry() {
  const b = new Builder();
  const [hx, hy, hw] = R_HUB;
  for (const [cx, turn] of [[-HUB_X, 0.2], [HUB_X, 0.75]]) {
    const r = 8, y = T - 1.7;
    const co = Math.cos(turn), si = Math.sin(turn);
    const uvHub = ([x, , z]) => {
      const dx = x - cx, dz = z - HUB_Z;
      const lx = dx * co + dz * si, lz = -dx * si + dz * co;
      return uvPx(hx + hw / 2 + lx / (2 * r) * hw, hy + hw / 2 + lz / (2 * r) * hw);
    };
    // corners turned with the picture, so it never runs past its region
    const pts = [[-r, -r], [-r, r], [r, r], [r, -r]].map(([x, z]) => [cx + x * co - z * si, y, HUB_Z + x * si + z * co]);
    b.poly(pts, uvHub, [0, 1, 0]);
  }
  return b.geometry();
}

// the curled corner of the label
function flapGeometry() {
  const rows = [
    [[-42, T + 0.08, 2], [-31, T + 0.08, 11.5]],
    [[-40.6, T + 0.9, 5.4], [-34.2, T + 0.8, 10.8]],
    [[-38, T + 2.4, 5.8], [-34.8, T + 2.2, 8.6]],
  ];
  const [fx, fy, fw, fh] = R_FLAP;
  const pos = [], uv = [], index = [];
  rows.forEach((row, i) => row.forEach((p, j) => {
    pos.push(...p);
    uv.push(...uvPx(fx + 2 + j * (fw - 4), fy + fh - 2 - i * (fh - 4) / 2));
  }));
  for (let i = 0; i < 2; i++) {
    const a = i * 2;
    index.push(a, a + 1, a + 3, a, a + 3, a + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g.toNonIndexed();
}

// loose tape, 3.8 wide, limp on the ground in soft curls
function tapeGeometry(exitY) {
  const half = 1.9, SEGMENTS = 30;
  // [x, z, lean from upright in degrees, height of its middle if not resting]
  const path = [
    [-17.5, 30.5, 0, exitY],
    [-18.5, 35.5, 8, 5.0],
    [-24, 40, 55],
    [-33, 43.5, 72],
    [-38.5, 49.5, 60],
    [-35.5, 55, 64],
    [-29, 54.5, 68],
    [-25, 49, 66],
    [-22.5, 42.5, 76, 1.8],
    [-17, 38.5, 72, 2.0],   // rides over its own lead
    [-7, 39, 55],
    [4, 44.5, 62],
    [14, 51.5, 58],
    [22.5, 51, 62],
    [26, 45, 64],
    [23, 39, 46],
    [18.3, 34.5, 10, 5.5],
    [17.5, 30.5, 0, exitY],
  ];
  const rest = (a) => half * Math.cos(a) + 0.08;
  const points = [], leans = [];
  for (const [x, z, lean, y] of path) {
    const a = THREE.MathUtils.degToRad(lean);
    points.push(new THREE.Vector3(x, y ?? rest(a), z));
    leans.push(a);
  }
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
  const leanAt = (t) => {
    const f = t * (points.length - 1), i = Math.min(Math.floor(f), points.length - 2);
    return THREE.MathUtils.lerp(leans[i], leans[i + 1], f - i);
  };
  // spend the segments where it bends: equal shares of turning (and a little of length)
  const N = 600, dense = [], cost = [0];
  for (let i = 0; i <= N; i++) dense.push(curve.getPoint(i / N));
  for (let i = 1; i <= N; i++) {
    const a = dense[i].clone().sub(dense[i - 1]);
    const turn = i > 1 ? a.angleTo(dense[i - 1].clone().sub(dense[i - 2])) : 0;
    cost.push(cost[i - 1] + turn + a.length() * 0.022);
  }
  const ts = [0];
  for (let s = 1, i = 0; s < SEGMENTS; s++) {
    const want = cost[N] * s / SEGMENTS;
    while (cost[i] < want) i++;
    ts.push(i / N);
  }
  ts.push(1);

  const P = ts.map((t) => {
    const p = curve.getPoint(t), a = leanAt(t);
    p.y = Math.max(p.y, rest(a));
    return { p, a, t };
  });
  const [tx, ty, tw, th] = R_TAPE;
  const pos = [], uv = [], index = [];
  const up = new THREE.Vector3(0, 1, 0);
  let length = 0, total = 0;
  for (let i = 1; i < P.length; i++) total += P[i].p.distanceTo(P[i - 1].p);
  P.forEach(({ p, a, t }, i) => {
    const dir = curve.getTangent(t);
    dir.y = 0; dir.normalize();
    const side = new THREE.Vector3().crossVectors(up, dir);
    const w = up.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)).multiplyScalar(half);
    if (i) length += p.distanceTo(P[i - 1].p);
    const u = tx + 1 + (length / total) * (tw - 2);
    pos.push(p.x - w.x, p.y - w.y, p.z - w.z, p.x + w.x, p.y + w.y, p.z + w.z);
    uv.push(...uvPx(u, ty + th - 0.5), ...uvPx(u, ty + 0.5));
    if (i) {
      const k = (i - 1) * 2;
      index.push(k, k + 2, k + 3, k, k + 3, k + 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g.toNonIndexed();
}

export default function make() {
  const map = makeTexture();
  const base = { map, metalness: 0, alphaTest: 0.5 };
  const shell = new THREE.MeshStandardMaterial({ ...base, roughness: 0.62 });
  const paper = new THREE.MeshStandardMaterial({ ...base, roughness: 0.85, side: THREE.DoubleSide });
  const film = new THREE.MeshStandardMaterial({ ...base, roughness: 0.48, side: THREE.DoubleSide });
  shell.name = "shell"; paper.name = "paper"; film.name = "tape_film";

  // It rests on its far edge and the front of the wedge, so the tape edge sits a touch high.
  const tilt = -Math.atan2(TH - T, 64);
  const body = caseGeometry();
  const lay = new THREE.Matrix4().makeRotationX(tilt);
  body.applyMatrix4(lay);
  body.computeBoundingBox();
  const drop = new THREE.Matrix4().makeTranslation(0, -body.boundingBox.min.y, 0);
  body.applyMatrix4(drop);
  lay.premultiply(drop);

  const hubs = hubGeometry().applyMatrix4(lay);
  const flap = flapGeometry().applyMatrix4(lay);
  const exit = new THREE.Vector3(0, 0, 32).applyMatrix4(lay);

  const group = new THREE.Group();
  group.name = "cassette_tape";
  for (const [name, geometry, material] of [
    ["case", body, shell],
    ["hubs", hubs, paper],
    ["label_corner", flap, paper],
    ["tape", tapeGeometry(exit.y), film],
  ]) {
    geometry.scale(MM, MM, MM);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
