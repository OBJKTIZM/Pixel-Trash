import * as THREE from "three";

// Wall telephone terminal box, 230 x 330 x 90 mm, lying on its back.
// The mounted bottom (cable entry) points to +Z; the door has swung off to -X.

const TS = 1024;
const W = 0.23, L = 0.33, H = 0.09, C = 0.012, RIM = 0.007, FLOOR = 0.040;
const X = W / 2, Z = L / 2;
const S = 1.75 / 0.001;              // px per metre, top-down map of the box
const POSTS = [];
for (const z of [-0.104, -0.052, 0.0, 0.052]) for (const x of [-0.056, 0.056]) POSTS.push([x, z]);

// atlas regions, in px
const BOARD = { x: 0, y: 0, w: W * S, h: L * S };
const DIN = { x: 410, y: 0, w: 400, h: 580 };
const DOUT = { x: 818, y: 0, w: 200, h: 290 };
const PTOP = { x: 818, y: 298, w: 96, h: 96 };
const PSIDE = { x: 920, y: 298, w: 96, h: 96 };
const WIRE = { x: 818, y: 404, w: 200, h: 20 };   // six strips, 20 px each
const CAB = { x: 818, y: 530, w: 100, h: 50 };
const CUT = { x: 924, y: 530, w: 50, h: 50 };
const HNG = { x: 978, y: 530, w: 40, h: 50 };
const STRIP_A = { x: 0, y: 590, w: 1024, h: 167 };
const STRIP_B = { x: 0, y: 766, w: 1024, h: 167 };
const INW = { x: 0, y: 942, w: 1024, h: 80 };

/* ---------- paint ---------- */
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const rr = (a, b) => a + rnd() * (b - a);

function hash(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function vnoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// plain ground: soft slow unevenness plus a fine grain
function ground(g, r, col, slow = 0.07, grain = 0.05) {
  const w = Math.ceil(r.w), h = Math.ceil(r.h);
  const img = g.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const n = (vnoise((i + r.x) / 70, (j + r.y) / 70) - 0.5) * 2 * slow
      + (vnoise((i + r.x) / 23, (j + r.y) / 23) - 0.5) * slow
      + (vnoise((i + r.x) / 1.7, (j + r.y) / 1.7) - 0.5) * 2 * grain;
    const k = (j * w + i) * 4;
    img.data[k] = col[0] * (1 + n);
    img.data[k + 1] = col[1] * (1 + n);
    img.data[k + 2] = col[2] * (1 + n);
    img.data[k + 3] = 255;
  }
  g.putImageData(img, Math.floor(r.x), Math.floor(r.y));
}

function dab(g, x, y, r, c, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${a})`);
  gr.addColorStop(0.55, `rgba(${c[0]},${c[1]},${c[2]},${a * 0.7})`);
  gr.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

const RUSTS = [[104, 68, 44], [88, 56, 38], [122, 82, 50], [72, 48, 36], [112, 74, 46]];
const rc = () => RUSTS[(rnd() * RUSTS.length) | 0];

// one continuous ragged band from (x0,y0) to (x1,y1), spreading toward (nx,ny)
function band(g, x0, y0, x1, y1, nx, ny, depth, fade = 0) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const off = rr(0, 100);
  for (let d = 0; d <= len; d += 2.2) {
    const t = d / len;
    const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    let k = 0.25 + 1.5 * Math.pow(vnoise(d / 34 + off, off), 1.6) + 0.5 * (vnoise(d / 9, off + 3) - 0.5);
    if (fade > 0) k *= Math.min(1, 0.25 + Math.min(t, 1 - t) / fade);
    const reach = depth * Math.max(0.15, k);
    // solid core
    dab(g, x + nx * reach * 0.12, y + ny * reach * 0.12, 3 + reach * 0.3, rc(), 0.5);
    for (let i = 0; i < 6; i++) {
      const u = Math.pow(rnd(), 1.5) * reach;
      dab(g, x + nx * u + rr(-4, 4), y + ny * u + rr(-4, 4), rr(2, 4) + (reach - u) * 0.16, rc(), rr(0.2, 0.5));
    }
    // faint tan halo and tiny pits
    if (rnd() < 0.35) dab(g, x + nx * reach * rr(0.75, 1.1), y + ny * reach * rr(0.75, 1.1), rr(6, 12), [126, 100, 64], 0.12);
    for (let i = 0; i < 3; i++) {
      const u = rnd() * reach * 0.6;
      g.fillStyle = `rgba(56,34,24,${rr(0.2, 0.45)})`;
      g.fillRect(x + nx * u + rr(-2, 2), y + ny * u + rr(-2, 2), 1.5, 1.5);
    }
  }
}

// a dried weep: soft, tapering, no outline; runs from (x,y) along (dx,dy)
function weep(g, x, y, dx, dy, len, wid, a = 0.2) {
  const off = rr(0, 50);
  for (let d = 0; d < len; d += 1.5) {
    const t = d / len;
    const wob = (vnoise(d / 26 + off, off) - 0.5) * wid * 0.9;
    const r = wid * (1 - 0.65 * t) * (0.8 + 0.45 * vnoise(d / 11, off + 9));
    const c = t < 0.4 ? [96, 62, 40] : [124, 94, 56];
    dab(g, x + dx * d - dy * wob, y + dy * d + dx * wob, r, c, a * (1 - t * t));
  }
  dab(g, x, y, wid * 1.8, [86, 54, 36], 0.5);
}

function wireLine(g, pts, col, width) {
  const path = () => {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++)
      g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    g.lineTo(pts.at(-1)[0], pts.at(-1)[1]);
  };
  g.lineCap = "round";
  g.save(); g.translate(3, 4); path(); g.strokeStyle = "rgba(20,14,10,0.35)"; g.lineWidth = width + 1; g.stroke(); g.restore();
  path(); g.strokeStyle = `rgb(${col})`; g.lineWidth = width; g.stroke();
  g.save(); g.translate(-0.8, -1); path(); g.strokeStyle = "rgba(235,225,200,0.25)"; g.lineWidth = width * 0.3; g.stroke(); g.restore();
}

const WIRES = [[142, 76, 62], [166, 136, 72], [94, 114, 134], [178, 168, 146], [102, 124, 88], [52, 48, 46]];
const BASE = [111, 124, 108];

function paint() {
  seed = 7;
  const cv = document.createElement("canvas");
  cv.width = cv.height = TS;
  const g = cv.getContext("2d");
  ground(g, { x: 0, y: 0, w: TS, h: TS }, BASE);

  /* --- top-down map: rim, floor and terminal board --- */
  const P = (x, z) => [(x + X) * S, (z + Z) * S];
  // floor of the box in shade, a shade darker than the outside
  g.fillStyle = "rgba(20,24,18,0.22)";
  g.fillRect(RIM * S, RIM * S, (W - 2 * RIM) * S, (L - 2 * RIM) * S);
  // the board
  const [bx0, by0] = P(-0.087, -0.138), [bx1, by1] = P(0.087, 0.118);
  g.fillStyle = "rgba(10,10,8,0.45)"; g.fillRect(bx0 + 4, by0 + 6, bx1 - bx0, by1 - by0);
  ground(g, { x: bx0, y: by0, w: bx1 - bx0, h: by1 - by0 }, [92, 76, 58], 0.08, 0.05);
  g.fillStyle = "rgba(220,200,165,0.28)"; g.fillRect(bx0, by0, bx1 - bx0, 2); g.fillRect(bx0, by0, 2, by1 - by0);
  g.fillStyle = "rgba(20,12,8,0.5)"; g.fillRect(bx0, by1 - 2, bx1 - bx0, 2); g.fillRect(bx1 - 2, by0, 2, by1 - by0);
  // board screws
  for (const [sx, sz] of [[-0.077, -0.127], [0.077, -0.127], [-0.077, 0.107], [0.077, 0.107]]) {
    const [px, py] = P(sx, sz);
    dab(g, px + 2, py + 3, 11, [15, 10, 8], 0.6);
    g.fillStyle = "rgb(84,80,70)"; g.beginPath(); g.arc(px, py, 7, 0, 7); g.fill();
    g.strokeStyle = "rgb(38,32,26)"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(px - 5, py - 3); g.lineTo(px + 5, py + 3); g.stroke();
    dab(g, px, py, 10, [100, 64, 40], 0.35);
  }
  // stamped numbers beside each post
  g.fillStyle = "rgba(196,184,152,0.75)"; g.font = "bold 17px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  POSTS.forEach(([x, z], i) => { const [px, py] = P(x + Math.sign(x) * 0.021, z); g.fillText(String(i + 1), px, py); });
  g.font = "bold 16px Arial, sans-serif";
  g.fillText("LINE", ...P(-0.045, -0.128)); g.fillText("SET", ...P(0.045, -0.128));
  // washers under the posts and the tail left under each nut
  POSTS.forEach(([x, z], i) => {
    const [px, py] = P(x, z), s = Math.sign(x);
    dab(g, px + 3, py + 5, 25, [14, 10, 6], 0.65);
    g.fillStyle = "rgb(128,108,62)"; g.beginPath(); g.arc(px, py, 18, 0, 7); g.fill();
    dab(g, px + rr(-8, 8), py + rr(4, 14), 13, [92, 134, 108], 0.65);
    wireLine(g, [[px - s * 2, py + 12], [px - s * 14, py + 19], [px - s * rr(22, 30), py + rr(16, 24)]], WIRES[i % 6], 4.5);
  });
  // the laced trunk up the middle, its wires peeling off to each row
  const trunkX = P(0, 0)[0];
  POSTS.forEach(([x, z], i) => {
    const s = Math.sign(x), o = s * (3 + (3 - (i >> 1)) * 3.2);
    const [, py] = P(x, z);
    wireLine(g, [[trunkX + o * 0.6, L * S - 16], [trunkX + o, P(0, 0.11)[1]], [trunkX + o, py + 46], [trunkX + o, py + 24], [trunkX + o + s * 26, py + 20]], WIRES[i % 6], 4.5);
  });
  // lacing ties
  for (const z of [0.105, 0.076, 0.028, -0.026]) {
    const [, py] = P(0, z);
    g.fillStyle = "rgba(15,10,8,0.4)"; g.fillRect(trunkX - 15, py + 3, 34, 6);
    g.fillStyle = "rgb(150,136,104)"; g.fillRect(trunkX - 16, py - 3, 32, 6);
  }
  // green bloom round the posts
  for (const [x, z] of POSTS) {
    const [px, py] = P(x, z);
    for (let i = 0; i < 14; i++) dab(g, px + rr(-16, 16), py + rr(-4, 22), rr(3, 8), [88, 132, 108], rr(0.12, 0.3));
  }
  // dust settled low on the board, rust and damp at the bottom end
  for (let i = 0; i < 500; i++) dab(g, rr(10, BOARD.w - 10), L * S - 10 - Math.pow(rnd(), 2) * 70, rr(5, 16), [128, 114, 88], 0.07);
  band(g, 8, L * S - RIM * S - 2, BOARD.w - 8, L * S - RIM * S - 2, 0, -1, 30, 0.1);
  // rim: a lit inner edge, rust along the bottom and by the hinges
  g.strokeStyle = "rgba(215,225,200,0.28)"; g.lineWidth = 2;
  g.strokeRect(2.5, 2.5, BOARD.w - 5, BOARD.h - 5);
  g.strokeStyle = "rgba(20,24,18,0.45)"; g.strokeRect(RIM * S - 1, RIM * S - 1, BOARD.w - 2 * RIM * S + 2, BOARD.h - 2 * RIM * S + 2);
  band(g, 2, BOARD.h, BOARD.w - 2, BOARD.h, 0, -1, 17);
  for (const z of [-0.112, 0.11]) {
    const [, py] = P(0, z);
    band(g, 0, py - 45, 0, py + 55, 1, 0, 15, 0.3);
  }
  // torn leaf of the broken hinge
  { const [, py] = P(0, 0.11); g.fillStyle = "rgb(66,46,34)"; g.fillRect(0, py - 24, 9, 48); }

  /* --- inside walls --- */
  g.save(); g.beginPath(); g.rect(INW.x, INW.y, INW.w, INW.h); g.clip();
  g.fillStyle = "rgba(20,24,18,0.25)"; g.fillRect(INW.x, INW.y, INW.w, INW.h);
  const inPer = 2 * (W - 2 * RIM) + 2 * (L - 2 * RIM);
  const iu = (d) => INW.x + (d / inPer) * INW.w;
  const sh = g.createLinearGradient(0, INW.y, 0, INW.y + INW.h);
  sh.addColorStop(0, "rgba(10,12,8,0)"); sh.addColorStop(1, "rgba(10,12,8,0.3)");
  g.fillStyle = sh; g.fillRect(INW.x, INW.y, INW.w, INW.h);
  band(g, iu(0), INW.y + INW.h, iu(W - 2 * RIM), INW.y + INW.h, 0, -1, 24);
  band(g, iu(W - 2 * RIM), INW.y + INW.h, iu(W + 0.05), INW.y + INW.h, 0, -1, 18, 0.3);
  band(g, iu(inPer - 0.06), INW.y + INW.h, iu(inPer), INW.y + INW.h, 0, -1, 18, 0.3);
  // grommet where the cable comes in
  { const cx = iu((W - 2 * RIM) / 2), cy = INW.y + INW.h - 13;
    g.fillStyle = "rgb(44,38,34)"; g.beginPath(); g.ellipse(cx, cy, 12, 11, 0, 0, 7); g.fill();
    g.strokeStyle = "rgba(200,196,170,0.35)"; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 12, 3.5, 5.9); g.stroke();
    g.fillStyle = "rgb(70,66,60)"; g.beginPath(); g.arc(cx, cy, 7, 0, 7); g.fill();
    g.fillRect(cx - 7, cy, 14, 16); }
  g.restore();

  /* --- outer walls, unrolled round the box --- */
  const seg = perimeter();
  const total = seg.at(-1).d1;
  const half = total / 2;
  const strip = document.createElement("canvas");
  strip.width = 2048; strip.height = 167;
  const s2 = strip.getContext("2d");
  const su = (d) => (d / total) * 2048;
  ground(s2, { x: 0, y: 0, w: 2048, h: 167 }, BASE);
  s2.fillStyle = "rgba(225,235,210,0.25)"; s2.fillRect(0, 1, 2048, 3);
  s2.fillStyle = "rgba(20,26,18,0.25)"; s2.fillRect(0, 5, 2048, 2);
  // bottom end (+Z): the first wall of the run
  const bEnd = su(seg[0].d1), bot = 167;
  band(s2, 0, bot, bEnd, bot, 0, -1, 50);
  band(s2, 0, 0, bEnd, 0, 0, 1, 18);
  for (let i = 0; i < 6; i++) weep(s2, rr(20, bEnd - 20), rr(8, 22), 0, 1, rr(45, 100), rr(5, 10), 0.18);
  // round the two bottom corners and a little way up the sides
  band(s2, bEnd, bot, bEnd + 190, bot, 0, -1, 44, 0.02);
  band(s2, bEnd, 0, bEnd + 90, 0, 0, 1, 20);
  band(s2, 2048 - 190, bot, 2048, bot, 0, -1, 44, 0.02);
  band(s2, 2048 - 90, 0, 2048, 0, 0, 1, 20);
  // hinge side (-X, the last wall): rust under both hinges
  const left = seg.at(-2);   // runs from -Z to +Z
  for (const z of [-0.112, 0.11]) {
    const c = su(left.d0 + (z + Z - C));
    band(s2, c - 48, 0, c + 48, 0, 0, 1, 30, 0.35);
    weep(s2, c - 14, 14, 0.12, 1, 90, 9, 0.22);
    weep(s2, c + 18, 14, 0.08, 1, 55, 6, 0.2);
  }
  // cable grommet on the bottom face, y = 34 mm
  { const cx = su(seg[0].d1 / 2), cy = 167 * (1 - 0.048 / H);
    dab(s2, cx, cy + 4, 32, [52, 34, 24], 0.7);
    s2.fillStyle = "rgb(56,48,42)"; s2.beginPath(); s2.arc(cx, cy, 19, 0, 7); s2.fill();
    s2.strokeStyle = "rgba(215,205,180,0.45)"; s2.lineWidth = 3; s2.beginPath(); s2.arc(cx, cy, 18, 3.4, 6.0); s2.stroke(); }
  // a small maker's plate on the +X side
  { const sg = seg[2], cx = su((sg.d0 + sg.d1) / 2 - 0.03), cy = 72;
    s2.fillStyle = "rgb(132,132,116)"; s2.fillRect(cx - 62, cy - 27, 124, 54);
    s2.fillStyle = "rgba(235,235,215,0.4)"; s2.fillRect(cx - 62, cy - 27, 124, 2);
    s2.fillStyle = "rgba(20,24,16,0.45)"; s2.fillRect(cx - 62, cy + 26, 124, 3);
    s2.fillStyle = "rgb(46,48,40)"; s2.textAlign = "center"; s2.textBaseline = "middle";
    s2.font = "bold 20px Arial, sans-serif"; s2.fillText("NORVELL", cx, cy - 9);
    s2.font = "14px Arial, sans-serif"; s2.fillText("TERMINAL BOX  8", cx, cy + 12);
    for (const sx of [-55, 55]) { s2.beginPath(); s2.arc(cx + sx, cy - 18, 2.5, 0, 7); s2.fill(); }
    dab(s2, cx + 52, cy + 20, 18, [112, 92, 62], 0.3); }
  g.drawImage(strip, 0, 0, 1024, 167, STRIP_A.x, STRIP_A.y, STRIP_A.w, STRIP_A.h);
  g.drawImage(strip, 1024, 0, 1024, 167, STRIP_B.x, STRIP_B.y, STRIP_B.w, STRIP_B.h);

  /* --- door, inside face: left = free edge, top = mounted top --- */
  for (const r of [DIN, DOUT]) {
    g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
    g.translate(r.x, r.y); g.scale(r.w / 400, r.h / 580);
    if (r === DIN) {
      g.strokeStyle = "rgba(20,26,18,0.35)"; g.lineWidth = 3; g.strokeRect(18, 18, 364, 544);
      g.strokeStyle = "rgba(225,235,210,0.2)"; g.lineWidth = 2; g.strokeRect(21, 21, 364, 544);
      // yellowed line record card
      g.save(); g.translate(204, 300); g.rotate(0.035); g.scale(0.9, 0.9); g.translate(-200, -294);
      g.fillStyle = "rgba(20,20,14,0.35)"; g.fillRect(86, 150, 236, 300);
            g.fillStyle = "rgb(164,153,120)"; g.fillRect(82, 144, 236, 300);
      for (let i = 0; i < 260; i++) dab(g, rr(90, 310), rr(152, 436), rr(5, 18), [142, 118, 76], 0.07);
      for (let i = 0; i < 90; i++) dab(g, rr(84, 316), 444 - Math.pow(rnd(), 2) * 60, rr(5, 14), [116, 82, 50], 0.14);
      g.fillStyle = "rgb(52,46,36)"; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = "bold 24px Arial, sans-serif"; g.fillText("NORVELL", 200, 172);
      g.font = "bold 17px Arial, sans-serif"; g.fillText("LINE RECORD", 200, 196);
      g.strokeStyle = "rgba(70,60,44,0.75)"; g.lineWidth = 1.6;
      for (let y = 214; y <= 424; y += 30) { g.beginPath(); g.moveTo(98, y); g.lineTo(302, y); g.stroke(); }
      for (const x of [98, 150, 230, 302]) { g.beginPath(); g.moveTo(x, 214); g.lineTo(x, 424); g.stroke(); }
      g.font = "bold 14px Arial, sans-serif";
      g.fillText("PAIR", 124, 230); g.fillText("ROOM", 190, 230); g.fillText("TEL.", 266, 230);
      g.font = "italic 17px Georgia, serif"; g.fillStyle = "rgba(48,52,72,0.8)";
      [["1", "HALL", "214"], ["2", "OFFICE", "215"], ["3", "STORE", "218"], ["4", "FRONT", "220"], ["5", "BACK", "—"]]
        .forEach((row, i) => { const y = 260 + i * 30; g.fillText(row[0], 124, y); g.fillText(row[1], 190, y); g.fillText(row[2], 266, y); });
      for (const [px, py] of [[94, 156], [306, 156]]) { dab(g, px, py, 13, [104, 68, 44], 0.6); g.fillStyle = "rgb(84,70,54)"; g.beginPath(); g.arc(px, py, 4, 0, 7); g.fill(); }
      g.restore();
    }
    // rust along the lip, and weeping from it toward the mounted bottom
    band(g, 0, 580, 400, 580, 0, -1, 48);
    band(g, 0, 0, 400, 0, 0, 1, 20);
    band(g, 400, 0, 400, 580, -1, 0, 20);
    band(g, 0, 330, 0, 580, 1, 0, 20, 0.05);
    for (const [x, len, wd] of [[44, 190, 12], [70, 100, 8], [236, 112, 9], [334, 230, 13], [358, 120, 7], [150, 60, 8]])
      weep(g, x, 12, 0, 1, len, wd, 0.2);
    g.restore();
  }

  /* --- brass posts --- */
  for (const r of [PTOP, PSIDE]) {
    g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
    ground(g, r, [176, 142, 72], 0.1, 0.06);
    const cx = r.x + 48, cy = r.y + 48;
    if (r === PTOP) {
      g.strokeStyle = "rgba(60,44,18,0.6)"; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, 26, 0, 7); g.stroke();
      g.strokeStyle = "rgba(230,208,150,0.6)"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 21, 0, 7); g.stroke();
      g.strokeStyle = "rgb(58,46,26)"; g.lineWidth = 8; g.beginPath(); g.moveTo(cx - 18, cy - 9); g.lineTo(cx + 18, cy + 9); g.stroke();
      for (let i = 0; i < 95; i++) { const a = rr(0.1, 3.6); dab(g, cx + Math.cos(a) * rr(20, 46), cy + Math.sin(a) * rr(20, 46), rr(4, 11), [86, 136, 112], rr(0.2, 0.5)); }
    } else {
      for (let i = 0; i < 80; i++) dab(g, rr(r.x, r.x + 96), r.y + 96 - Math.pow(rnd(), 1.6) * 74, rr(5, 13), [84, 130, 106], rr(0.2, 0.55));
      g.fillStyle = "rgba(235,215,160,0.4)"; g.fillRect(r.x, r.y, 96, 7);
    }
    g.restore();
  }

  /* --- wires, cable, cut end, hinge --- */
  WIRES.forEach((c, i) => {
    const y = WIRE.y + i * 20;
    ground(g, { x: WIRE.x, y, w: WIRE.w, h: 20 }, c, 0.08, 0.04);
    const gr = g.createLinearGradient(0, y, 0, y + 20);
    gr.addColorStop(0, "rgba(15,10,8,0.45)"); gr.addColorStop(0.42, "rgba(240,230,205,0.25)"); gr.addColorStop(1, "rgba(15,10,8,0.5)");
    g.fillStyle = gr; g.fillRect(WIRE.x, y, WIRE.w, 20);
    // bare copper at the cut tip (right-hand end)
    g.fillStyle = "rgb(178,118,74)"; g.fillRect(WIRE.x + 172, y, 28, 20);
    dab(g, WIRE.x + 184, y + 5, 7, [96, 132, 104], 0.45);
  });
  ground(g, CAB, [76, 72, 66], 0.1, 0.05);
  for (let i = 0; i < 40; i++) dab(g, rr(CAB.x, CAB.x + CAB.w), rr(CAB.y, CAB.y + CAB.h), rr(3, 9), [122, 108, 84], 0.12);
  ground(g, CUT, [58, 52, 46], 0.05, 0.05);
  for (const [a, b] of [[17, 18], [32, 20], [24, 33]]) { g.fillStyle = "rgb(164,110,68)"; g.beginPath(); g.arc(CUT.x + a, CUT.y + b, 6, 0, 7); g.fill(); }
  g.save(); g.beginPath(); g.rect(HNG.x, HNG.y, HNG.w, HNG.h); g.clip();
  ground(g, HNG, [100, 70, 48], 0.15, 0.08);
  for (let i = 0; i < 50; i++) dab(g, rr(HNG.x, HNG.x + HNG.w), rr(HNG.y, HNG.y + HNG.h), rr(3, 8), rc(), 0.4);
  for (let i = 0; i < 6; i++) dab(g, rr(HNG.x, HNG.x + HNG.w), rr(HNG.y, HNG.y + HNG.h), rr(5, 10), BASE, 0.45);
  g.restore();
  return cv;
}

/* ---------- geometry ---------- */
// outer octagon, counter-clockwise seen from above, starting on the +Z wall
function perimeter() {
  const p = [
    [-X + C, Z], [X - C, Z], [X, Z - C], [X, -Z + C], [X - C, -Z], [-X + C, -Z], [-X, -Z + C], [-X, Z - C],
  ];
  let d = 0;
  return p.map((a, i) => {
    const b = p[(i + 1) % p.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const o = { a, b, d0: d, d1: d + len };
    d += len;
    return o;
  });
}

class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; }
  // pts: [x,y,z], uvs: [px,py], out: rough outward direction, ns: optional smooth normals
  tri(pts, uvs, out, ns) {
    const v = pts.map((q) => new THREE.Vector3(...q));
    const fn = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();
    let order = [0, 1, 2];
    if (fn.dot(new THREE.Vector3(...out)) < 0) { order = [0, 2, 1]; fn.negate(); }
    for (const i of order) {
      this.p.push(...pts[i]);
      if (ns) this.n.push(...ns[i]); else this.n.push(fn.x, fn.y, fn.z);
      this.u.push(uvs[i][0] / TS, 1 - uvs[i][1] / TS);
    }
  }
  quad(p, uv, out, ns) {
    const pick = (a, ids) => a && ids.map((i) => a[i]);
    for (const ids of [[0, 1, 2], [0, 2, 3]]) this.tri(pick(p, ids), pick(uv, ids), out, pick(ns, ids));
  }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// tube of n sides along points, with radius list
function tube(b, pts, radii, n, rect, caps = [true, true], capRect = rect, phase = 0) {
  const P = pts.map((q) => new THREE.Vector3(...q));
  const rings = P.map((c, i) => {
    const t = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize();
    const ref = Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const a = ref.clone().cross(t).normalize(), c2 = t.clone().cross(a).normalize();
    return Array.from({ length: n }, (_, k) => {
      const an = (k / n) * Math.PI * 2 + phase;
      const d = a.clone().multiplyScalar(Math.cos(an)).add(c2.clone().multiplyScalar(Math.sin(an)));
      return { p: c.clone().addScaledVector(d, radii[i]).toArray(), n: d.toArray() };
    });
  });
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) {
    const q = [rings[i][k], rings[i][(k + 1) % n], rings[i + 1][(k + 1) % n], rings[i + 1][k]];
    const u0 = rect.x + 2 + (k / n) * (rect.w - 4), u1 = rect.x + 2 + ((k + 1) / n) * (rect.w - 4);
    const v0 = rect.y + rect.h - 2 - (i / (P.length - 1)) * (rect.h - 4);
    const v1 = rect.y + rect.h - 2 - ((i + 1) / (P.length - 1)) * (rect.h - 4);
    const out = q[0].n.map((v, j) => v + q[1].n[j]);
    b.quad(q.map((r) => r.p), [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], out, q.map((r) => r.n));
  }
  [0, P.length - 1].forEach((i, e) => {
    if (!caps[e]) return;
    const out = P[i].clone().sub(P[i === 0 ? 1 : i - 1]).toArray();
    const uv = (k) => [capRect.x + capRect.w / 2 + Math.cos((k / n) * 6.2832) * capRect.w * 0.46,
      capRect.y + capRect.h / 2 + Math.sin((k / n) * 6.2832) * capRect.h * 0.46];
    for (let k = 1; k < n - 1; k++) b.tri([rings[i][0].p, rings[i][k].p, rings[i][k + 1].p], [uv(0), uv(k), uv(k + 1)], out);
  });
}

function buildBox(paintB, brassB) {
  const seg = perimeter(), total = seg.at(-1).d1;
  // outer walls: the run splits exactly in half between the two strips
  seg.forEach((s) => {
    const { a, b } = s;
    const second = s.d0 > total / 2 - 1e-6;
    const r = second ? STRIP_B : STRIP_A;
    const uv = (d, y) => [r.x + Math.min(1023, Math.max(1, (d / total) * 2048 - (second ? 1024 : 0))), r.y + 1 + (1 - y / H) * (r.h - 2)];
    paintB.quad([[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], H, b[1]], [a[0], H, a[1]]],
      [uv(s.d0, 0), uv(s.d1, 0), uv(s.d1, H), uv(s.d0, H)], [a[0] + b[0], 0, a[1] + b[1]]);
  });
  // back face, the one it rests on
  const flat = seg.map((s) => s.a);
  const top = (x, z) => [(x + X) * S, (z + Z) * S];
  const plain = (x, z) => [DOUT.x + 40 + (x + X) * 500, DOUT.y + 40 + (z + Z) * 600];
  for (let k = 1; k < 7; k++) {
    const t = [flat[0], flat[k], flat[k + 1]];
    paintB.tri(t.map(([x, z]) => [x, 0, z]), t.map(([x, z]) => plain(x, z)), [0, -1, 0]);
  }
  // rim: octagon outside, rectangle inside
  const xi = X - RIM, zi = Z - RIM;
  const I = [[-xi, zi], [xi, zi], [xi, -zi], [-xi, -zi]];
  const rimTri = (a, b, c) => paintB.tri([a, b, c].map(([x, z]) => [x, H, z]), [a, b, c].map(([x, z]) => top(x, z)), [0, 1, 0]);
  const O = flat;
  rimTri(O[0], O[1], I[1]); rimTri(O[0], I[1], I[0]);
  rimTri(O[1], O[2], I[1]);
  rimTri(O[2], O[3], I[2]); rimTri(O[2], I[2], I[1]);
  rimTri(O[3], O[4], I[2]);
  rimTri(O[4], O[5], I[3]); rimTri(O[4], I[3], I[2]);
  rimTri(O[5], O[6], I[3]);
  rimTri(O[6], O[7], I[0]); rimTri(O[6], I[0], I[3]);
  rimTri(O[7], O[0], I[0]);
  // inner walls
  const inPer = 4 * (xi + zi);
  let d = 0;
  for (let k = 0; k < 4; k++) {
    const a = I[k], b = I[(k + 1) % 4];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const u0 = INW.x + (d / inPer) * INW.w, u1 = INW.x + ((d + len) / inPer) * INW.w;
    paintB.quad([[a[0], FLOOR, a[1]], [b[0], FLOOR, b[1]], [b[0], H, b[1]], [a[0], H, a[1]]],
      [[u0, INW.y + INW.h - 1], [u1, INW.y + INW.h - 1], [u1, INW.y + 1], [u0, INW.y + 1]],
      [-(a[0] + b[0]), 0, -(a[1] + b[1])]);
    d += len;
  }
  // floor, with the board painted on it
  paintB.quad(I.map(([x, z]) => [x, FLOOR, z]), I.map(([x, z]) => top(x, z)), [0, 1, 0]);

  // brass screw posts: hex nuts, one or two bent over a little
  POSTS.forEach(([x, z], i) => {
    const lean = [[0, 0], [0.0015, 0], [0, 0], [-0.001, 0.001], [0, 0], [0, 0], [0.002, 0.001], [0, 0]][i];
    const h = 0.0155 + (i % 3) * 0.0008;
    tube(brassB, [[x, FLOOR, z], [x + lean[0], FLOOR + h, z + lean[1]]], [0.0096, 0.0076], 6, PSIDE, [false, true], PTOP, i * 0.37);
  });

  // hinge knuckles on the left wall: top one holds, bottom one is torn
  const hx = -X - 0.003;
  tube(paintB, [[hx, H - 0.003, -0.134], [hx, H - 0.003, -0.088]], [0.0058, 0.0058], 5, HNG);
  tube(paintB, [[hx, H - 0.004, 0.096], [hx - 0.001, H - 0.005, 0.122]], [0.0058, 0.0054], 5, HNG);

  // cable stub out of the bottom face
  tube(paintB, [[0, 0.048, Z - 0.001], [0.004, 0.042, Z + 0.030], [0.013, 0.010, Z + 0.046]],
    [0.0065, 0.0065, 0.0065], 4, CAB, [false, true], CUT, Math.PI / 4);
}

// cut wires sprung up off the board: flat ribbons from the trunk toward each post
function buildWires(b) {
  seed = 91;
  const F = FLOOR + 0.0012;
  const list = [
    // [row z, side, reach, lift, sideways kink, colour, cut]
    [-0.104, -1, 0.024, 0.030, 0.014, 3, true],
    [-0.104, 1, 0.043, 0.001, 0.000, 1, false],
    [-0.052, -1, 0.034, 0.012, -0.016, 2, true],
    [-0.052, 1, 0.022, 0.036, 0.016, 0, true],
    [0.000, -1, 0.020, 0.040, 0.018, 4, true],
    [0.000, 1, 0.034, 0.014, -0.018, 3, true],
    [0.052, -1, 0.036, 0.020, 0.022, 1, true],
    [0.052, 1, 0.028, 0.028, -0.014, 0, true],
  ];
  for (const [z, s, reach, lift, kink, c, cut] of list) {
    const z0 = z + 0.02;
    const pts = [
      [s * 0.006, F, z0],
      [s * (0.006 + reach * 0.5), F + 0.004 + lift * 0.55, z0 - 0.007 + kink * 0.3],
      cut ? [s * (0.006 + reach), F + lift, z0 - 0.006 + kink] : [s * 0.050, F + 0.006, z + 0.006],
    ];
    const half = 0.0028;
    const side = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], n = pts[Math.min(pts.length - 1, i + 1)];
      const dx = n[0] - a[0], dz = n[2] - a[2], l = Math.hypot(dx, dz);
      return [[p[0] - (dz / l) * half, p[1], p[2] + (dx / l) * half], [p[0] + (dz / l) * half, p[1], p[2] - (dx / l) * half]];
    });
    const y0 = WIRE.y + c * 20;
    const u = [WIRE.x + 4, WIRE.x + 100, cut ? WIRE.x + 196 : WIRE.x + 170];
    for (let i = 0; i < 2; i++)
      b.quad([side[i][0], side[i + 1][0], side[i + 1][1], side[i][1]],
        [[u[i], y0 + 2], [u[i + 1], y0 + 2], [u[i + 1], y0 + 18], [u[i], y0 + 18]], [0, 1, 0]);
    if (cut) {
      // two stray copper strands splayed from the end
      const e = pts[2], p = pts[1];
      const d = new THREE.Vector3(e[0] - p[0], e[1] - p[1], e[2] - p[2]).normalize();
      const q = new THREE.Vector3(-d.z, 0, d.x).normalize();
      for (const k of [-1, 1]) {
        const tip = new THREE.Vector3(...e).addScaledVector(d, rr(0.005, 0.009)).addScaledVector(q, k * rr(0.003, 0.007));
        tip.y += rr(-0.002, 0.006);
        const r0 = new THREE.Vector3(...e).addScaledVector(q, -k * 0.0002);
        const r1 = new THREE.Vector3(...e).addScaledVector(q, k * 0.0028);
        b.tri([r0.toArray(), r1.toArray(), tip.toArray()],
          [[WIRE.x + 180, y0 + 6], [WIRE.x + 180, y0 + 14], [WIRE.x + 198, y0 + 10]], [0, 1, 0]);
      }
    }
  }
}

// door: a shallow tray of steel, bent, twisted and hanging from the top hinge
function buildDoor(b) {
  const hx = -X, hy = H;
  // rows: top, middle, bottom. columns: hinge, centre, free edge
  const G = [
    [[hx - 0.005, hy - 0.003, -0.162], [hx - 0.117, hy - 0.027, -0.165], [hx - 0.204, hy - 0.008, -0.150]],
    [[hx - 0.007, hy - 0.012, 0.004], [hx - 0.120, hy - 0.045, 0.010], [hx - 0.222, hy - 0.066, 0.014]],
    [[hx - 0.016, hy - 0.036, 0.158], [hx - 0.125, hy - 0.066, 0.170], [hx - 0.224, 0.0, 0.180]],
  ];
  // the free bottom corner is what meets the ground
  G[2][2][1] = 0.0002;
  G[2][1][1] = 0.016;
  G[1][2][1] = 0.016;
  const V = G.map((r) => r.map((p) => new THREE.Vector3(...p)));
  const N = V.map((r, j) => r.map((_, i) => {
    const across = V[j][Math.min(2, i + 1)].clone().sub(V[j][Math.max(0, i - 1)]);
    const down = V[Math.min(2, j + 1)][i].clone().sub(V[Math.max(0, j - 1)][i]);
    const n = down.cross(across).normalize();
    if (n.y < 0) n.negate();
    return n;
  }));
  const at = (j, i, h) => V[j][i].clone().addScaledVector(N[j][i], h).toArray();
  const uvIn = (j, i) => [DIN.x + (1 - i / 2) * DIN.w, DIN.y + (j / 2) * DIN.h];
  const uvOut = (j, i) => [DOUT.x + (i / 2) * DOUT.w, DOUT.y + (j / 2) * DOUT.h];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const c = [[j, i], [j, i + 1], [j + 1, i + 1], [j + 1, i]];
    b.quad(c.map(([y, x]) => at(y, x, 0.0022)), c.map(([y, x]) => uvIn(y, x)), N[j][i].toArray(), c.map(([y, x]) => N[y][x].toArray()));
    b.quad(c.map(([y, x]) => at(y, x, 0)), c.map(([y, x]) => uvOut(y, x)), N[j][i].clone().negate().toArray(), c.map(([y, x]) => N[y][x].clone().negate().toArray()));
  }
  // the turned lip, rusty on its edge
  const ring = [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [2, 0], [1, 0]];
  const mid = V[1][1];
  ring.forEach(([j, i], k) => {
    const [j2, i2] = ring[(k + 1) % 8];
    const out = V[j][i].clone().add(V[j2][i2]).multiplyScalar(0.5).sub(mid);
    out.y = 0;
    // lip takes its paint from the rusty band along the door's lower edge
    const u0 = DIN.x + 20 + (k % 4) * 90, u1 = u0 + 90;
    const v0 = DIN.y + DIN.h - 4, v1 = DIN.y + DIN.h - 62;
    b.quad([at(j, i, 0), at(j2, i2, 0), at(j2, i2, 0.011), at(j, i, 0.011)], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], out.toArray());
  });
}

export default function make() {
  const tex = new THREE.CanvasTexture(paint());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const steel = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68, metalness: 0.12, side: THREE.DoubleSide });
  const brass = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.4 });
  steel.name = "painted steel";
  brass.name = "brass";

  const box = new Builder(), nuts = new Builder(), wires = new Builder(), door = new Builder();
  buildBox(box, nuts);
  buildWires(wires);
  buildDoor(door);

  const group = new THREE.Group();
  group.name = "telephone terminal box";
  group.add(box.mesh(steel, "box"), nuts.mesh(brass, "posts"), wires.mesh(steel, "wires"), door.mesh(steel, "door"));

  // origin on the ground under the middle
  const bb = new THREE.Box3().setFromObject(group);
  const c = bb.getCenter(new THREE.Vector3());
  for (const m of group.children) m.geometry.translate(-c.x, -bb.min.y, -c.z);
  return group;
}
