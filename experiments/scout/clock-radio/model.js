import * as THREE from "three";

// Bedside clock radio, 210 x 65 x 130 mm. Everything below is laid out in mm.
const MM = 0.001, S = 512;
const HX = 102, C = 3;              // half width of the body, end rounding
const DECK = 60;                    // height of the wooden top

// side profile [z, y], convex: lip, sloped window, rounded front edge, top, rounded back, back, bottom
const P = [[65, 0], [65, 12], [47, 54], [42, 58.6], [36, DECK], [-57, DECK], [-62.6, 57.6], [-65, 52], [-65, 0]];

// atlas regions: origin, px per mm; "turn" lays the region on its side
const R = {
  top:    { x: 0,   y: 0,   s: 2.0 },          // u = x+102, v from the back edge forward
  front:  { x: 0,   y: 228, s: 2.0 },          // u = x+102, v from the deck down to the ground
  endL:   { x: 418, y: 0,   s: 1.3, turn: true },
  endR:   { x: 418, y: 172, s: 1.3, turn: true },
  back:   { x: 0,   y: 374, s: 1.7 },          // u = 102-x, v from y=52 down
  bottom: { x: 356, y: 374, s: 0.75 },
  bay:    { x: 0,   y: 466, s: 1.5 },          // floor of the battery bay, 60 x 30
  wall:   { x: 96,  y: 466, s: 1.5 },          // bay walls, v = depth from the opening
  snooze: { x: 192, y: 466, s: 1.5 },          // 110 x 24
  cap:    { x: 362, y: 466, s: 1.15 },         // wheel face 38 x 38
  knurl:  { x: 410, y: 450, s: 1.0 },          // wheel rim, 100 x 10
  keys:   { x: 410, y: 466, s: 1.5 },          // button faces
  film:   { x: 420, y: 344, s: 1.0 },          // the lifted corner, 34 x 29
};

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(x, y, k) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(k, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, k) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy);
  const l = (p, q, t) => p + (q - p) * t;
  return l(l(hash(xi, yi, k), hash(xi + 1, yi, k), a), l(hash(xi, yi + 1, k), hash(xi + 1, yi + 1, k), a), b);
}

// arc length down the front, measured from the deck edge
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const frontV = [0, 0, 0, 0, 0];
for (let i = 3; i >= 0; i--) frontV[i] = frontV[i + 1] + len(P[i], P[i + 1]);
// arc length forward over the top, measured from the back face
const topV = {};
topV[7] = 0;
for (let i = 6; i >= 4; i--) topV[i] = topV[i + 1] + len(P[i], P[i + 1]);
const vz = z => topV[5] + (z + 57);      // top region v for a z on the flat deck

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const rand = rng(41);
  const use = name => {
    const r = R[name];
    if (r.turn) g.setTransform(0, r.s, -r.s, 0, r.x + 66 * r.s, r.y);  // u down the canvas, v leftward
    else g.setTransform(r.s, 0, 0, r.s, r.x, r.y);
  };
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const dab = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  // soft ragged patch: many faint dabs scattered about a centre
  const cloud = (x, y, sx, sy, n, r, rgb, a) => {
    for (let i = 0; i < n; i++) {
      const t = rand() * Math.PI * 2, d = Math.sqrt(rand());
      dab(x + Math.cos(t) * d * sx, y + Math.sin(t) * d * sy, r * (0.4 + rand()), rgb, a * (0.5 + rand() * 0.8));
    }
  };
  const text = (s, x, y, h, c, align = "center", track = 0) => {
    g.font = `600 ${h}px "Helvetica Neue", Arial, sans-serif`;
    g.letterSpacing = `${track}px`;
    g.textAlign = align; g.textBaseline = "middle"; g.fillStyle = c; g.fillText(s, x, y);
    g.letterSpacing = "0px";
  };
  const line = (x0, y0, x1, y1, w, c) => {
    g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round";
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };

  // base colours
  g.setTransform(1, 0, 0, 1, 0, 0);
  rect(0, 0, S, S, "#2b2a28");
  use("top"); rect(0, 0, 204, 111, "#70553d");

  // grain: wood streaks on the top, fine moulded grain and slow unevenness everywhere
  g.setTransform(1, 0, 0, 1, 0, 0);
  const img = g.getImageData(0, 0, S, S), d = img.data;
  const woodW = 408, woodH = Math.round(topV[4] * 2);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    let k = 1 + (noise(x / 1.6, y / 1.6, 1) - 0.5) * 0.09 + (noise(x / 55, y / 40, 2) - 0.5) * 0.14;
    if (x < woodW && y < woodH) {
      const warp = (noise(x / 130, y / 30, 3) - 0.5) * 13;
      const a = noise(x / 90, (y + warp) / 3.2, 4) - 0.5;
      const b = noise(x / 34, (y + warp) / 1.5, 5) - 0.5;
      const c = noise(x / 170, (y + warp) / 11, 6) - 0.5;
      k += a * 0.26 + b * 0.13 + c * 0.24;
    }
    d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
  }
  g.putImageData(img, 0, 0);

  // ---------- top ----------
  use("top");
  const dust = "164,160,152", grime = "36,29,22";
  // dust: a thin grey haze, thickest toward the back left
  cloud(36, 24, 46, 26, 230, 9, dust, 0.06);
  cloud(16, 12, 18, 12, 70, 7, dust, 0.07);
  cloud(105, 8, 84, 8, 120, 6, dust, 0.065);
  cloud(182, 24, 18, 20, 55, 7, dust, 0.055);
  for (let i = 0; i < 70; i++) dab(4 + rand() * 90, 2 + Math.pow(rand(), 2) * 46, 0.55, "186,182,172", 0.2);
  // grime round the snooze bar (x -56..56, z 6..32)
  const sz0 = vz(6), sz1 = vz(32);
  for (let i = 0; i < 520; i++) {
    const t = rand();
    let x, y;
    if (t < 0.34) { x = 46 + rand() * 112; y = sz1 + (rand() - 0.35) * 5; }
    else if (t < 0.58) { x = 46 + rand() * 112; y = sz0 - (rand() - 0.35) * 5; }
    else if (t < 0.79) { x = 46 - (rand() - 0.3) * 8; y = sz0 + rand() * 26; }
    else { x = 158 + (rand() - 0.3) * 8; y = sz0 + rand() * 26; }
    dab(x, y, 1.2 + rand() * 3.6, grime, 0.19);
  }
  cloud(132, sz1 + 1, 24, 6, 80, 4, grime, 0.17);
  cloud(48, sz0 + 4, 9, 12, 60, 4, grime, 0.17);
  // printed key names, in front of the keys
  ["TIME", "ALARM", "HOUR", "MIN"].forEach((s, i) => text(s, 102 - 36 + i * 24, vz(1), 4.4, "rgba(226,216,192,0.78)", "center", 0.4));
  // shade where the keys sit
  for (let i = 0; i < 4; i++) cloud(66 + i * 24, vz(-10), 10, 7, 14, 4, grime, 0.1);
  // where the film has lifted at the front right corner: dull backing and old glue
  const flapA = [102 + 68, vz(36)], flapB = [102 + 99, vz(10)];
  g.fillStyle = "#86785f";
  g.beginPath(); g.moveTo(flapA[0], flapA[1] + 1);
  g.lineTo(176, vz(33)); g.lineTo(180, vz(29)); g.lineTo(189, vz(21)); g.lineTo(flapB[0], flapB[1]);
  g.lineTo(204, vz(9)); g.lineTo(204, vz(36) + 1); g.closePath(); g.fill();
  g.save(); g.clip();
  cloud(190, vz(29), 17, 11, 90, 2.4, "70,54,36", 0.24);
  cloud(194, vz(31), 9, 6, 30, 2, "168,156,134", 0.2);
  cloud(183, vz(24), 14, 5, 80, 3, "24,16,9", 0.3);            // under the curl
  g.restore();
  line(flapA[0], flapA[1], flapB[0], flapB[1], 1.5, "rgba(30,20,12,0.55)");
  line(flapA[0] - 1, flapA[1] - 1, flapB[0] - 1, flapB[1] - 1, 0.6, "rgba(196,170,134,0.5)");
  // scratches in the film, all near that corner
  const scratch = (x0, y0, x1, y1, a) => {
    const n = 14;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      line(x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0, x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1,
        0.25 + 0.65 * Math.sin(Math.PI * (t0 + t1) / 2), `rgba(198,176,142,${a * (0.5 + rand() * 0.4)})`);
    }
  };
  // long thin ones in roughly one direction, a few short ones off them
  scratch(150, vz(-9), 188, vz(8), 0.62); scratch(160, vz(-13), 184, vz(-4), 0.42);
  scratch(166, vz(1), 190, vz(13), 0.52); scratch(178, vz(-10), 196, vz(1), 0.38);
  scratch(157, vz(27), 170, vz(31), 0.42); scratch(181, vz(2), 185, vz(10), 0.36);
  scratch(172, vz(-2), 176, vz(6), 0.3);
  cloud(186, vz(8), 16, 13, 40, 3, "170,150,120", 0.07);
  // seam where the wood film meets the black front, and the back
  rect(0, topV[4] * 1 - 1.4, flapA[0], 0.8, "rgba(20,14,8,0.6)");
  rect(0, topV[4] * 1 - 2.2, flapA[0], 0.6, "rgba(206,180,140,0.3)");

  // ---------- front ----------
  use("front");
  const v0 = frontV[3] + 3.5, v1 = frontV[1] - 4;     // window on the slope
  const x0 = 12, x1 = 192, h = v1 - v0;
  // bezel: dark below, light lip
  rect(x0 - 2.2, v0 - 2.2, x1 - x0 + 4.4, h + 4.4, "#121211");
  rect(x0 - 2.2, v1 + 1.6, x1 - x0 + 4.4, 0.9, "rgba(176,172,162,0.55)");
  const glass = g.createLinearGradient(0, v0, 0, v1);
  glass.addColorStop(0, "#111a19"); glass.addColorStop(1, "#202a28");
  rect(x0, v0, x1 - x0, h, glass);
  // dead number segments, leaning as they do
  const seg = (ox, oy, w, ht, t) => {
    const q = (ax, ay, len_, horiz) => {
      g.beginPath();
      const k = t / 2;
      const pts = horiz
        ? [[ax, ay], [ax + k, ay - k], [ax + len_ - k, ay - k], [ax + len_, ay], [ax + len_ - k, ay + k], [ax + k, ay + k]]
        : [[ax, ay], [ax + k, ay + k], [ax + k, ay + len_ - k], [ax, ay + len_], [ax - k, ay + len_ - k], [ax - k, ay + k]];
      pts.forEach(([px, py], i) => {
        const sx = px + (oy + ht / 2 - py) * 0.12;
        i ? g.lineTo(sx, py) : g.moveTo(sx, py);
      });
      g.closePath(); g.fill();
    };
    const gap = 0.45;
    q(ox + gap, oy, w - gap * 2, true); q(ox + gap, oy + ht / 2, w - gap * 2, true); q(ox + gap, oy + ht, w - gap * 2, true);
    for (const x of [ox, ox + w]) { q(x, oy + gap, ht / 2 - gap * 2, false); q(x, oy + ht / 2 + gap, ht / 2 - gap * 2, false); }
  };
  g.fillStyle = "rgba(128,150,138,0.36)";
  const dy = v0 + h / 2 - 12.5;
  [30, 49, 77, 96].forEach(x => seg(x, dy, 12.5, 25, 3.4));
  for (const y of [dy + 7, dy + 18]) { g.beginPath(); g.arc(69.5 + (12.5 - (y - dy)) * 0.12, y, 1.8, 0, 7); g.fill(); }
  text("PM", 22, dy + 20, 4.2, "rgba(128,150,138,0.5)");
  // tuning scale behind the same window
  const ink = "rgba(186,182,160,0.62)";
  rect(122, v0 + 4, 0.6, h - 8, "rgba(186,182,160,0.3)");
  text("FM", 129, v0 + 9, 4.6, ink); text("AM", 129, v1 - 9, 4.6, ink);
  ["88", "94", "100", "108"].forEach((s, i) => text(s, 141 + i * 13.6, v0 + 8, 4.8, ink));
  ["54", "70", "100", "160"].forEach((s, i) => text(s, 141 + i * 13.6, v1 - 8, 4.8, ink));
  for (let i = 0; i <= 24; i++) rect(137 + i * 2.05, v0 + h / 2 - (i % 4 ? 1.4 : 2.8), 0.55, i % 4 ? 2.8 : 5.6, ink);
  rect(162.5, v0 + 3, 0.9, h - 6, "rgba(150,82,62,0.75)");
  // dust on the glass, thicker along the bottom
  g.save(); g.beginPath(); g.rect(x0, v0, x1 - x0, h); g.clip();
  const haze = g.createLinearGradient(0, v0, 0, v1);
  haze.addColorStop(0, "rgba(150,150,142,0.02)"); haze.addColorStop(0.7, "rgba(150,150,142,0.06)"); haze.addColorStop(1, "rgba(156,154,144,0.24)");
  rect(x0, v0, x1 - x0, h, haze);
  cloud(x0 + 90, v1, 90, 5, 190, 3.5, "160,157,146", 0.07);
  cloud(x1, v1, 22, 14, 50, 5, "160,157,146", 0.07);
  // crack: hairlines from the knocked lower left corner, thinning to nothing
  const crack = (pts, w) => {
    const all = [];
    for (let i = 0; i + 1 < pts.length; i++) for (let j = 0; j < 6; j++) {
      const t = j / 6, [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      all.push([ax + (bx - ax) * t + (rand() - 0.5) * 0.7, ay + (by - ay) * t + (rand() - 0.5) * 0.7]);
    }
    all.push(pts[pts.length - 1]);
    for (let i = 0; i + 1 < all.length; i++) {
      const f = 1 - i / all.length;
      const [ax, ay] = all[i], [bx, by] = all[i + 1];
      line(ax, ay + 0.7, bx, by + 0.7, w * f, `rgba(2,5,5,${0.7 * f + 0.1})`);
      line(ax, ay, bx, by, w * f * 0.85 + 0.1, `rgba(178,196,190,${0.75 * f + 0.08})`);
    }
  };
  crack([[x0, v1 - 6], [27, v1 - 12], [39, v1 - 14], [56, v1 - 23], [75, v1 - 25], [101, v1 - 31]], 1.35);
  crack([[x0, v1 - 6], [30, v1 - 6], [46, v1 - 3], [68, v1 - 4]], 1.0);
  crack([[39, v1 - 14], [43, v1 - 24], [53, v0 + 1]], 0.8);
  dab(x0 + 1, v1 - 6, 4, "190,200,194", 0.35);
  g.restore();
  // shallow seam at the foot of the slope, then the maker's name on the lip
  rect(0, frontV[1] - 0.5, 204, 0.8, "rgba(5,5,5,0.7)");
  rect(0, frontV[1] + 0.4, 204, 0.7, "rgba(170,166,156,0.35)");
  const lipv = frontV[1] + 6.2;
  text("HALDEN", 40, lipv, 6.2, "rgba(196,192,180,0.8)", "center", 1.2);
  text("FM · AM  CLOCK RADIO", 157, lipv, 4.3, "rgba(182,178,166,0.65)", "center", 0.3);
  cloud(102, frontV[0], 100, 3, 90, 3, dust, 0.05);
  // the rounded edge catches light
  rect(0, frontV[3] - 2.2, flapA[0], 1.2, "rgba(150,146,138,0.14)");

  // ---------- ends (u runs from z=+65 to -65 on the right, the reverse on the left) ----------
  for (const name of ["endL", "endR"]) {
    use(name);
    cloud(65, 66, 66, 8, 90, 6, dust, 0.06);       // v: 0 at y=62, 62 at the ground
    for (let i = 0; i < 70; i++) dab(rand() * 130, 1 + rand() * 4, 2 + rand() * 2, dust, 0.07);
  }
  use("endL");  // speaker slots; on the left end u = 0 is the back
  for (let i = 0; i < 11; i++) {
    const x = 34 + i * 6.2;
    rect(x, 16, 2.6, 32, "#0b0b0a");
    rect(x + 2.6, 16.5, 0.8, 31.5, "rgba(160,156,146,0.4)");
    rect(x, 15.2, 2.6, 0.8, "rgba(0,0,0,0.6)");
  }
  use("endR");  // here u = 0 is the front; wheel centre at u = 53, v = 32
  g.strokeStyle = "rgba(4,4,4,0.75)"; g.lineWidth = 2.4;
  g.beginPath(); g.arc(53, 32, 20, 0, 7); g.stroke();
  cloud(53, 46, 20, 9, 45, 4, "96,88,74", 0.09);
  text("TUNING", 92, 32, 5.6, "rgba(196,192,180,0.75)", "center", 0.6);
  for (let i = 0; i < 6; i++) rect(80 + i * 4.8, 39, 0.8, 2 + i * 0.8, "rgba(196,192,180,0.55)");

  // ---------- back (u = 102 - x, v = 52 - y) ----------
  use("back");
  // bay opening: x 12..72, y 10..40
  const bu0 = 102 - 72, bu1 = 102 - 12, bv0 = 52 - 40, bv1 = 52 - 10;
  cloud(102, 52, 100, 6, 100, 5, dust, 0.06);
  // cut cord's grommet and rating plate
  g.fillStyle = "#0a0a09"; g.beginPath(); g.arc(178, 36, 4.2, 0, 7); g.fill();
  g.strokeStyle = "rgba(150,146,136,0.5)"; g.lineWidth = 1.2;
  g.beginPath(); g.arc(178, 36, 5.2, 0.2, Math.PI - 0.2); g.stroke();
  rect(110, 15, 52, 24, "#57554e");
  text("HALDEN  CR-40", 136, 21, 5, "#1d1c1a");
  text("230 V  50 Hz  5 W", 136, 28, 4, "#23221f");
  text("BACKUP 9 V", 136, 34, 4, "#23221f");
  // green-white crust round the bay
  const crust = (x, y, r) => {
    dab(x, y, r * 1.7, "104,132,108", 0.34);
    dab(x + (rand() - 0.5) * r, y + (rand() - 0.5) * r, r, "170,188,160", 0.6);
    if (rand() < 0.5) dab(x + (rand() - 0.5) * r, y + (rand() - 0.5) * r, r * 0.55, "214,219,200", 0.8);
  };
  // heaped low on the side nearest the label, running off thin and broken along the other edges
  for (let i = 0; i < 150; i++) {
    const t = Math.pow(rand(), 1.8);
    crust(bu1 - 2 - t * 50 + rand() * 5, bv1 + rand() * rand() * 9 * (1 - t) + 0.5, 0.5 + (1 - t) * 2.2 * rand() + 0.3);
  }
  for (let i = 0; i < 90; i++) {
    const t = Math.pow(rand(), 1.7);
    crust(bu1 + 0.5 + rand() * rand() * 9 * (1 - t), bv1 + 1 - t * 30, 0.5 + (1 - t) * 2 * rand() + 0.3);
  }
  for (const [x, y, n] of [[bu0 - 1, bv0 + 7, 9], [bu0 + 19, bv0 - 1, 7], [bu0 + 2, bv1, 8]])
    for (let i = 0; i < n; i++) crust(x + (rand() - 0.5) * 6, y + (rand() - 0.5) * 3, 0.5 + rand() * 1.1);
  cloud(bu1 + 2, bv1 + 1, 11, 9, 46, 2.6, "188,201,174", 0.3);
  g.strokeStyle = "rgba(150,148,138,0.5)"; g.lineWidth = 1;
  g.strokeRect(bu0 - 0.4, bv0 - 0.4, 60.8, 30.8);
  rect(bu0 + 24, bv0 - 4.2, 12, 2, "#0b0b0a"); rect(bu0 + 24, bv0 - 2.2, 12, 0.7, "rgba(160,156,146,0.45)");  // latch slot

  // ---------- bay ----------
  use("bay");
  rect(0, 0, 60, 30, "#2a2a25");
  cloud(30, 24, 30, 8, 70, 4, "132,128,112", 0.09);
  // the snap lead, left behind
  line(6, 5, 20, 9, 1.6, "#6b2f27"); line(20, 9, 31, 7, 1.6, "#6b2f27");
  line(6, 9, 18, 17, 1.6, "#0a0a0a"); line(18, 17, 32, 19, 1.6, "#0a0a0a");
  rect(31, 4, 13, 18, "#3c3b35"); g.fillStyle = "#8c897b";
  for (const y of [9, 17]) { g.beginPath(); g.arc(37.5, y, 3.2, 0, 7); g.fill(); }
  cloud(41, 17, 15, 11, 70, 2.6, "160,180,152", 0.3);
  cloud(43, 18, 8, 6, 26, 1.8, "214,219,200", 0.45);
  use("wall");
  const wg = g.createLinearGradient(0, 0, 0, 18);
  wg.addColorStop(0, "#6e6c63"); wg.addColorStop(0.14, "#5c5a52"); wg.addColorStop(0.18, "#262622"); wg.addColorStop(1, "#151513");
  rect(0, 0, 60, 18, wg);
  for (let i = 0; i < 60; i++) { const x = rand() * 60, y = rand() * rand() * 10; dab(x, y, 1 + rand() * 2.4, "160,178,148", 0.4); }

  // ---------- snooze bar ----------
  use("snooze");
  rect(0, 0, 110, 24, "#31302d");
  cloud(55, 12, 40, 9, 60, 7, "96,94,88", 0.07);      // rubbed by the hand
  cloud(4, 12, 7, 12, 40, 3.5, grime, 0.22); cloud(106, 12, 7, 12, 40, 3.5, grime, 0.22);
  cloud(55, 1, 55, 3, 70, 2.5, dust, 0.1);
  text("SNOOZE", 55, 12.6, 7, "rgba(202,198,186,0.72)", "center", 2);
  rect(0, 22.6, 110, 1.4, "rgba(10,10,9,0.6)"); rect(0, 0, 110, 1.2, "rgba(170,166,156,0.3)");

  // ---------- keys ----------
  use("keys");
  rect(0, 0, 40, 26, "#2e2d2a");
  cloud(8, 20, 12, 8, 24, 3, grime, 0.18); cloud(26, 6, 14, 6, 26, 3, dust, 0.11);

  // ---------- wheel ----------
  use("cap");
  rect(0, 0, 40, 40, "#2d2c29");
  const ring = (r, w, c, a0 = 0, a1 = 7) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(19, 19, r, a0, a1); g.stroke(); };
  ring(17.6, 1.6, "rgba(160,156,146,0.4)"); ring(12, 1.8, "rgba(6,6,5,0.8)");
  ring(10.8, 1, "rgba(170,166,154,0.4)");
  cloud(19, 29, 14, 7, 34, 4, dust, 0.09);
  g.fillStyle = "#b9b3a0"; g.fillRect(18.2, 2.4, 1.8, 6.6);
  use("knurl");
  rect(0, 0, 100, 10, "#2a2926");
  for (let i = 0; i < 42; i++) { rect(i * 2.4, 0, 1.1, 10, "#0e0e0d"); rect(i * 2.4 + 1.1, 0, 0.6, 10, "rgba(160,156,146,0.45)"); }
  cloud(50, 5, 50, 6, 50, 4, "92,84,70", 0.1);

  // ---------- the lifted film: plain wood with a pale torn edge ----------
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(cv, 290, 44, 34, 29, R.film.x, R.film.y, 34, 29);
  use("film");
  const F = ([x, z]) => [x - 67, 37 - z];
  const edge = (a, b, w, c) => line(...F(a), ...F(b), w, c);
  edge([68, 35.6], [81, 35.6], 1.6, "rgba(204,182,146,0.7)");
  edge([81, 35.6], [97, 34], 2.2, "rgba(204,182,146,0.85)");
  edge([97, 34], [98.6, 20], 2.2, "rgba(204,182,146,0.85)");
  edge([98.6, 20], [98.6, 10], 1.6, "rgba(204,182,146,0.7)");

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// collects triangles; each is wound to agree with its vertex normals
function builder() {
  const pos = [], nor = [], uv = [];
  const uvOf = (name, u, v) => {
    const r = R[name];
    const px = r.turn ? r.x + (66 - v) * r.s : r.x + u * r.s;
    const py = r.turn ? r.y + u * r.s : r.y + v * r.s;
    return [px / S, 1 - py / S];
  };
  const tri = (a, b, c) => {
    const e1 = new THREE.Vector3().subVectors(b.p, a.p), e2 = new THREE.Vector3().subVectors(c.p, a.p);
    const n = e1.cross(e2);
    const m = new THREE.Vector3().add(a.n || n).add(b.n || n).add(c.n || n);
    if (n.dot(m) < 0) [b, c] = [c, b];
    const flat = n.normalize();
    for (const q of [a, b, c]) {
      pos.push(q.p.x * MM, q.p.y * MM, q.p.z * MM);
      const nn = q.n || flat; nor.push(nn.x, nn.y, nn.z);
      uv.push(q.uv[0], q.uv[1]);
    }
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  // flat quad facing "out"
  const face = (pts, name, uvs, out) => {
    const v = pts.map((p, i) => ({ p: new THREE.Vector3(...p), n: null, uv: uvOf(name, ...uvs[i]) }));
    const a = v[0].p, n = new THREE.Vector3().subVectors(v[1].p, a).cross(new THREE.Vector3().subVectors(v[2].p, a)).normalize();
    if (n.dot(new THREE.Vector3(...out)) < 0) n.negate();
    v.forEach(q => (q.n = n));
    quad(...v);
  };
  const geo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  };
  return { tri, quad, face, uvOf, geo };
}

export default function make() {
  const tex = paint();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68, metalness: 0 });
  const group = new THREE.Group();
  group.name = "clock radio";
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const add = (b, name, m = mat) => {
    const mesh = new THREE.Mesh(b.geo(), m);
    mesh.name = name; mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };

  // ---------- body ----------
  const b = builder();
  const N = P.length;
  const segN = i => {
    const [z0, y0] = P[i], [z1, y1] = P[(i + 1) % N];
    const l = Math.hypot(z1 - z0, y1 - y0);
    return V(0, -(z1 - z0) / l, (y1 - y0) / l);
  };
  // end loop, stepped inward by the rounding
  const inset = P.map((p, i) => {
    const n1 = segN((i + N - 1) % N), n2 = segN(i);
    const k = C / (1 + n1.dot(n2));
    return [p[0] - (n1.z + n2.z) * k, p[1] - (n1.y + n2.y) * k];
  });
  // vertex normals: smooth round the two rounded edges, hard elsewhere
  const mid = (i, j) => segN(i).add(segN(j)).normalize();
  const ends = [
    [segN(0), segN(0)], [segN(1), segN(1)], [segN(1), mid(2, 3)], [mid(2, 3), segN(4)],
    [segN(4), segN(4)], [segN(4), mid(5, 6)], [mid(5, 6), segN(7)], [segN(7), segN(7)], [segN(8), segN(8)],
  ];
  const region = (i, k, x) => {       // uv of profile point k as used by segment i
    if (i < 4) return b.uvOf("front", x + HX, frontV[k]);
    if (i < 7) return b.uvOf("top", x + HX, topV[k]);
    if (i === 7) return b.uvOf("back", HX - x, 52 - P[k][1]);
    return b.uvOf("bottom", x + HX, P[k][0] + 65);
  };
  const X = HX - C;
  const vert = (i, end, x, inner) => {
    const k = (i + end) % N;
    const [z, y] = inner ? inset[k] : P[k];
    return { p: V(x, y, z), n: inner ? V(Math.sign(x), 0, 0) : ends[i][end], uv: region(i, k, x) };
  };
  for (let i = 0; i < N; i++) {
    if (i !== 7) b.quad(vert(i, 0, -X), vert(i, 0, X), vert(i, 1, X), vert(i, 1, -X));
    for (const s of [-1, 1]) b.quad(vert(i, 0, s * X), vert(i, 0, s * HX, true), vert(i, 1, s * HX, true), vert(i, 1, s * X));
  }
  for (const s of [-1, 1]) {
    const cap = inset.map(([z, y]) => ({
      p: V(s * HX, y, z), n: V(s, 0, 0),
      uv: b.uvOf(s > 0 ? "endR" : "endL", s > 0 ? 65 - z : z + 65, 62 - y),
    }));
    for (let k = 1; k + 1 < N; k++) b.tri(cap[0], cap[k], cap[k + 1]);
  }
  // back face, with the open battery bay
  const back = V(0, 0, -1);
  const bk = (x, y) => ({ p: V(x, y, -65), n: back, uv: b.uvOf("back", HX - x, 52 - y) });
  const O = [bk(-X, 0), bk(X, 0), bk(X, 52), bk(-X, 52)];
  const H = [[12, 10], [72, 10], [72, 40], [12, 40]];
  const I = H.map(([x, y]) => bk(x, y));
  for (let i = 0; i < 4; i++) b.quad(O[i], O[(i + 1) % 4], I[(i + 1) % 4], I[i]);
  const D = -48;
  b.face(H.map(([x, y]) => [x, y, D]), "bay", [[60, 30], [0, 30], [0, 0], [60, 0]], [0, 0, -1]);
  const inward = [[0, 1, 0], [-1, 0, 0], [0, -1, 0], [1, 0, 0]];
  for (let i = 0; i < 4; i++) {
    const a = H[i], c = H[(i + 1) % 4], w = i % 2 ? 30 : 60;
    b.face([[a[0], a[1], -65], [c[0], c[1], -65], [c[0], c[1], D], [a[0], a[1], D]], "wall",
      [[0, 0], [w, 0], [w, 17], [0, 17]], inward[i]);
  }
  add(b, "body");

  // ---------- snooze bar and keys: low blocks with sloped sides, no hidden base ----------
  const block = (name, x, z, w, d, h, topName, tw, td, sideName, sw, sh) => {
    const q = builder();
    const lo = [[x - w / 2, DECK, z + d / 2], [x + w / 2, DECK, z + d / 2], [x + w / 2, DECK, z - d / 2], [x - w / 2, DECK, z - d / 2]];
    const t = 1.6;
    const hi = [[x - w / 2 + t, DECK + h, z + d / 2 - t], [x + w / 2 - t, DECK + h, z + d / 2 - t],
                [x + w / 2 - t, DECK + h, z - d / 2 + t], [x - w / 2 + t, DECK + h, z - d / 2 + t]];
    q.face(hi, topName, [[0, td], [tw, td], [tw, 0], [0, 0]], [0, 1, 0]);
    const outs = [[0, 0.3, 1], [1, 0.3, 0], [0, 0.3, -1], [-1, 0.3, 0]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, l = Math.min(sw, i % 2 ? d : w);
      q.face([lo[i], lo[j], hi[j], hi[i]], sideName, [[0, sh], [l, sh], [l, 0], [0, 0]], outs[i]);
    }
    add(q, name);
  };
  block("snooze_bar", 0, 19, 112, 26, 5, "snooze", 110, 24, "keys", 40, 6);
  ["time", "alarm", "hour", "minute"].forEach((n, i) =>
    block("button_" + n, -36 + i * 24, -10, 17, 11, 3.6, "keys", 16, 10, "keys", 16, 4));

  // ---------- tuning wheel ----------
  const w = builder();
  const n = 14, rad = 19, cy = 30, cz = 12, x0 = HX, x1 = HX + 9;
  const at = (k, x, normal, uv) => {
    const a = (k / n) * Math.PI * 2;
    return { p: V(x, cy + Math.cos(a) * rad, cz + Math.sin(a) * rad), n: normal || V(0, Math.cos(a), Math.sin(a)), uv };
  };
  const faceUV = k => {
    const a = (k / n) * Math.PI * 2;
    return w.uvOf("cap", 19 - Math.sin(a) * 19, 19 - Math.cos(a) * 19);
  };
  for (let k = 0; k < n; k++) {
    const u0 = (k / n) * 100, u1 = ((k + 1) / n) * 100;
    w.quad(at(k, x0, null, w.uvOf("knurl", u0, 10)), at(k + 1, x0, null, w.uvOf("knurl", u1, 10)),
           at(k + 1, x1, null, w.uvOf("knurl", u1, 0)), at(k, x1, null, w.uvOf("knurl", u0, 0)));
  }
  for (let k = 1; k + 1 < n; k++)
    w.tri(at(0, x1, V(1, 0, 0), faceUV(0)), at(k, x1, V(1, 0, 0), faceUV(k)), at(k + 1, x1, V(1, 0, 0), faceUV(k + 1)));
  add(w, "tuning_wheel");

  // ---------- the lifted corner of wood film, one thin sheet seen from both sides ----------
  const f = builder();
  const sheet = mat.clone();
  sheet.side = THREE.DoubleSide;
  sheet.name = "film";
  // fold line on the deck, then curling up toward where the corner used to be
  // uv takes each point where it lay before it lifted, so the grain is not stretched
  const fp = (x, y, z, u = x, v = z) => ({ p: V(x, y, z), n: null, uv: f.uvOf("film", u - 67, 37 - v) });
  const A = fp(68, DECK + 0.15, 36), B = fp(99, DECK + 0.15, 10);
  const A1 = fp(78, DECK + 3.4, 32, 81, 36), B1 = fp(95, DECK + 3.4, 18, 99, 20);
  const T = fp(88, DECK + 8, 25.5, 97, 34);
  f.tri(A, B, B1); f.tri(A, B1, A1); f.tri(A1, B1, T);
  add(f, "film_flap", sheet);

  return group;
}
