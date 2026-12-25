import * as THREE from "three";

// A left-hand baseball glove, palm up and half open.
// It is laid out flat first, in millimetres: u across (thumb at minus), v from
// the wrist to the fingertips, h up out of the palm. bend() then cups it.

const TURN = 10 * Math.PI / 180;
const SIZE = 512;

// ---------------------------------------------------------------- the bend
const TILT = [[-10, -6], [70, -8], [122, -4], [150, 10], [200, 33], [240, 44], [350, 54]];
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function tilt(v) {
  for (let i = 1; i < TILT.length; i++) {
    if (v <= TILT[i][0] || i === TILT.length - 1) {
      const [a, p] = TILT[i - 1], [b, q] = TILT[i];
      return lerp(p, q, clamp((v - a) / (b - a))) * Math.PI / 180;
    }
  }
}
const spine = [];
for (let v = -10, y = 0, z = 10; v <= 360; v++) {
  spine.push([y, z]);
  y += Math.sin(tilt(v)); z -= Math.cos(tilt(v));
}
const MID = 15;
function bend(u, v, h) {
  const f = clamp(v + 10, 0, 369), i = Math.min(368, Math.floor(f));
  const y = lerp(spine[i][0], spine[i + 1][0], f - i), z = lerp(spine[i][1], spine[i + 1][1], f - i);
  const t = tilt(v), k = lerp(1 / 320, u < MID ? 1 / 126 : 1 / 152, smooth(0, 120, v));
  const a = (u - MID) * k;
  const x = Math.sin(a) / k - Math.sin(a) * h, up = (1 - Math.cos(a)) / k + Math.cos(a) * h;
  return new THREE.Vector3(x, y + Math.cos(t) * up, z + Math.sin(t) * up);
}

// ---------------------------------------------------------------- the layout
const BASE = [[-40, 140], [0, 152], [40, 153], [80, 146], [118, 130]];
const HALF = [[-54, 225], [-5, 238], [43, 239], [90, 231], [131, 204]];
const TIPS = [[-34, 314], [17, 335], [69, 326], [118, 290]];
const THUMB = { l: [-104, 84], r: [-50, 108], mid: [-108, 166], tip: [-134, 244] };

const norm = ([x, y]) => { const l = Math.hypot(x, y); return [x / l, y / l]; };
const stalls = [];
function addStall(bl, br, ml, mr, tip, w) {
  const m = [(ml[0] + mr[0]) / 2, (ml[1] + mr[1]) / 2];
  const ax = norm([tip[0] - m[0], tip[1] - m[1]]), px = [ax[1], -ax[0]];
  const at = (d, s) => [tip[0] - ax[0] * d + px[0] * s, tip[1] - ax[1] * d + px[1] * s];
  stalls.push({ bl, br, ml, mr, tip, w, ax, px, at, nl: at(21, -w), nr: at(21, w), el: at(3, -w * .62), er: at(3, w * .62) });
}
for (let i = 0; i < 4; i++) addStall(BASE[i], BASE[i + 1], HALF[i], HALF[i + 1], TIPS[i], [23.6, 24, 23.6, 21.6][i]);
{
  const ax = norm([THUMB.tip[0] - THUMB.mid[0], THUMB.tip[1] - THUMB.mid[1]]), px = [ax[1], -ax[0]];
  const s = (d) => [THUMB.mid[0] + px[0] * d, THUMB.mid[1] + px[1] * d];
  addStall(THUMB.l, THUMB.r, s(-26), s(26), THUMB.tip, 25);
}

[42, 57, 51, 23, 42].forEach((d, i) => { stalls[i].lace = d; }); // how far below each tip the lace runs

// ---------------------------------------------------------------- the atlas
const topPx = (u, v) => [(u + 156) * 1.17, 8 + (352 - v) * 1.17];
const botPx = (u, v) => [351 + (u + 156) * .54, 4 + (352 - v) * .54];
const WEB = [358, 214, 148, 118], LINER = [358, 346, 148, 52], RIM = [358, 410, 148, 18], CORD = [8, 456, 240, 10], TUFT = [272, 456, 36, 36];
const inBox = (b, s, t) => [b[0] + b[2] * s, b[1] + b[3] * (1 - t)];

function noise2(seed) {
  const g = new Float32Array(65536);
  let s = seed;
  for (let i = 0; i < 65536; i++) { s = (s * 1664525 + 1013904223) >>> 0; g[i] = s / 4294967296; }
  const at = (x, y) => g[((y & 255) << 8) | (x & 255)];
  const one = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j;
    a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
    return lerp(lerp(at(i, j), at(i + 1, j), a), lerp(at(i, j + 1), at(i + 1, j + 1), a), b);
  };
  return (x, y, o = 4) => { let r = 0, w = .5, t = 0; for (let i = 0; i < o; i++) { r += one(x, y) * w; t += w; w *= .55; x = x * 2.03 + 17; y = y * 2.03 + 9; } return r / t; };
}
function segDist(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
}
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; };

function paint() {
  const make = () => { const c = document.createElement("canvas"); c.width = c.height = SIZE; return c; };
  const colour = make(), height = make();
  const g = colour.getContext("2d", { willReadFrequently: true }), k = height.getContext("2d", { willReadFrequently: true });
  const n = noise2(77), m = noise2(4242), grain = noise2(901);
  const img = g.createImageData(SIZE, SIZE), hgt = k.createImageData(SIZE, SIZE);
  const PALE = [146, 128, 106], MOULD = [104, 102, 90], DIRT = [62, 51, 42];
  // the folds at the wrist where the mould sits
  const FOLDS = [[[-34, 12], [-6, 20], [28, 18], [60, 10]], [[-58, 44], [-20, 52], [22, 50]], [[88, 46], [60, 56], [30, 52]]];

  for (let py = 0; py < SIZE; py++) for (let px = 0; px < SIZE; px++) {
    const c = [86, 66, 52];
    const top = px < 349 && py < 440, bot = px >= 350 && py < 207;
    const sc = top ? 1.2 : .55;
    const u = top ? px / 1.17 - 156 : (px - 351) / .54 - 156, v = top ? 352 - (py - 8) / 1.17 : 352 - (py - 4) / .54;
    const slow = n(px / 46, py / 46) - .5, fine = grain(px / 1.7, py / 1.7, 2) - .5;
    let light = 1 + slow * .26 + fine * .15, bump = 128 + fine * 26 + slow * 10;
    if (top || bot) {
      const wob = m(u / 13, v / 13) - .5, ragged = m(u / 4 + 40, v / 4, 3) - .5;
      // hollows between the stalls
      let d = 99;
      for (const s of stalls) d = Math.min(d, segDist(u, v, s.bl, s.ml), segDist(u, v, s.br, s.mr), segDist(u, v, s.ml, s.nl), segDist(u, v, s.mr, s.nr));
      light *= 1 - .46 * Math.exp(-d / 3.2);
      // fingertips, dry and pale round their edges
      for (const s of stalls) {
        const x = (u - s.tip[0]) * s.px[0] + (v - s.tip[1]) * s.px[1], y = -(u - s.tip[0]) * s.ax[0] - (v - s.tip[1]) * s.ax[1];
        if (Math.abs(x) > s.w + 6 || y > 60) continue;
        const e = Math.max(1 - (y + 2) / 27, (Math.abs(x) / s.w - .72) * 2.6 * clamp(1 - (y - 10) / 40));
        mix(c, PALE, .85 * smooth(.02, .95, e + wob * .9 + ragged * .55));
      }
      if (top) {
        // the pocket, dark and smooth, running up towards the web
        const a = -.35, x = (u - 6) * Math.cos(a) - (v - 104) * Math.sin(a), y = (u - 6) * Math.sin(a) + (v - 104) * Math.cos(a);
        const r = Math.hypot(x / 60, y / 43) + wob * .34 + ragged * .1, p = smooth(1.12, .5, r);
        light = lerp(light, .63 + slow * .16 + fine * .05, p); bump = lerp(bump, 128 + fine * 8, p);
      } else {
        mix(c, DIRT, .5 * smooth(.45, .75, m(u / 30 + 9, v / 30)));
        if (v < 36) light *= .92;
      }
      // mould film in the wrist folds
      let f = 99;
      for (const l of FOLDS) for (let i = 1; i < l.length; i++) f = Math.min(f, segDist(u, v, l[i - 1], l[i]));
      mix(c, MOULD, .74 * smooth(.1, 1.15, 1.1 - f / 15 + wob * 1.1 + ragged * .7));
    } else if (py > 340 && py < 404) {
      const t = (py - 346) / 52; // lining: dim, darker further in
      const q = smooth(.86, 1, t) * 26; c[0] = lerp(24, 50, t) + q; c[1] = lerp(19, 39, t) + q * .8; c[2] = lerp(15, 31, t) + q * .62;
    } else if (py >= 404 && px > 350) { light *= .9; mix(c, MOULD, .35 * smooth(.45, .7, m(px / 14, py / 9))); }
    else if (py > 446 && px < 262) { c[0] = 50; c[1] = 37; c[2] = 28; }
    else if (py > 446 && px < 320) { const q = m(px / 5, py / 5) - .5; c[0] = 92 + q * 90; c[1] = 88 + q * 90; c[2] = 80 + q * 84; bump += q * 90; }
    const i = (py * SIZE + px) * 4;
    img.data[i] = c[0] * light; img.data[i + 1] = c[1] * light; img.data[i + 2] = c[2] * light; img.data[i + 3] = 255;
    hgt.data[i] = hgt.data[i + 1] = hgt.data[i + 2] = bump; hgt.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); k.putImageData(hgt, 0, 0);

  // ---- drawn details, in layout millimetres through a region's own scale
  const line = (ctx, pts, w, style, dash = [], dy = 0) => {
    ctx.beginPath(); ctx.lineWidth = w; ctx.strokeStyle = style; ctx.setLineDash(dash); ctx.lineCap = dash.length ? "butt" : "round"; ctx.lineJoin = "round";
    ctx.moveTo(pts[0][0], pts[0][1] + dy);
    for (let i = 1; i < pts.length - 1; i++) ctx.quadraticCurveTo(pts[i][0], pts[i][1] + dy, (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2 + dy);
    const e = pts[pts.length - 1]; ctx.lineTo(e[0], e[1] + dy); ctx.stroke(); ctx.setLineDash([]);
  };
  const to = (map, pts) => pts.map(([u, v]) => map(u, v));
  const groove = (pts, s = 1, w = 1) => {
    line(g, pts, 5 * w, `rgba(28,18,12,${.13 * s})`); line(g, pts, 2.6 * w, `rgba(24,15,10,${.26 * s})`); line(g, pts, 1.1, `rgba(20,12,8,${.4 * s})`);
    line(g, pts, 1.2, `rgba(172,146,118,${.2 * s})`, [], 2 * w);
    line(k, pts, 4 * w, `rgba(0,0,0,${.22 * s})`); line(k, pts, 1.6 * w, `rgba(0,0,0,${.4 * s})`);
  };
  const stitch = (pts, s = 1) => {
    line(g, pts, 3, `rgba(26,17,12,${.24 * s})`);
    line(g, pts, 1.5, `rgba(158,136,108,${.6 * s})`, [3.4, 2.1]);
    line(k, pts, 3, "rgba(0,0,0,.25)"); line(k, pts, 1.5, "rgba(255,255,255,.35)", [3.4, 2.1]);
  };
  const lace = (pts, w = 5.4) => {
    line(g, pts, w + 3.4, "rgba(22,14,9,.28)"); line(g, pts, w + 1.2, "rgba(22,14,9,.5)"); line(g, pts, w, "#392a20");
    line(g, pts, 1.2, "rgba(140,116,92,.34)", [], -w * .24);
    line(k, pts, w + 2, "rgba(20,20,20,.5)"); line(k, pts, w - 1, "rgba(225,225,225,.8)");
  };
  const hole = (x, y, r = 2.6) => { g.fillStyle = "rgba(18,12,8,.75)"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

  // palm: folds, seams, laces
  groove(to(topPx, [[108, 104], [84, 112], [58, 108], [40, 96]]), .28, 1.4);
  groove(to(topPx, [[-72, 84], [-50, 80], [-30, 66], [-16, 44], [-10, 22]]), .34, 1.5);
  groove(to(topPx, [[60, 24], [44, 48], [26, 60], [8, 60]]), .28, 1.4);
  groove(to(topPx, [[-36, 14], [-8, 21], [26, 19], [58, 12]]), .5, 1.1);
  stitch(to(topPx, [[-72, 50], [-52, 62], [-34, 54], [-24, 34], [-24, 12]]), .85);
  stitch(to(topPx, [[90, 58], [70, 66], [50, 58], [40, 38], [40, 14]]), .85);
  stitch(to(topPx, [[-46, 7], [0, 8], [68, 7]]), .8);
  for (const s of stalls) { // a welt seam just inside each edge, and the lace through every tip
    const inn = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
    stitch(to(topPx, [inn(s.bl, s.br, .17), inn(s.ml, s.mr, .15), s.at(24, -s.w * .72)]), .3);
    stitch(to(topPx, [inn(s.br, s.bl, .17), inn(s.mr, s.ml, .15), s.at(24, s.w * .72)]), .3);
    stitch(to(topPx, [s.at(20, -s.w * .74), s.at(6, -s.w * .5), s.at(4, 0), s.at(6, s.w * .5), s.at(20, s.w * .74)]), .55);
    const a = topPx(...s.at(s.lace, -s.w * .5)), b = topPx(...s.at(s.lace, s.w * .5));
    hole(...a, 3.6); hole(...b, 3.6); lace([a, b]);
    const c = botPx(...s.at(s.lace, -s.w * .9)), d = botPx(...s.at(s.lace, s.w * .9));
    lace([c, d], 2.6);
    groove(to(botPx, [inn(s.bl, s.br, .5), inn(s.ml, s.mr, .5), s.at(8, 0)]), .55, .7);
  }
  for (let i = 0; i < 4; i++) { // heel lacing: in and out of the edge
    const u = [-30, -4, 20, 46][i], a = topPx(u, 3), b = topPx(u + 13, 4);
    hole(...a, 3); hole(...b, 3); lace([a, b], 4.6);
  }
  // fine dry cracks, only along the big folds
  let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 42; i++) {
    const F = [[-50, 80], [-30, 66], [-16, 44], [44, 48], [26, 60], [84, 112], [58, 108]][i % 7];
    const [x, y] = topPx(F[0] + (rnd() - .5) * 22, F[1] + (rnd() - .5) * 12), a = -.6 + rnd() * 1.2, l = 3 + rnd() * 7;
    line(g, [[x, y], [x + Math.cos(a) * l * .5, y + Math.sin(a) * l * .5 + rnd() - .5], [x + Math.cos(a) * l, y + Math.sin(a) * l]], .7, `rgba(24,15,10,${.22 + rnd() * .22})`);
  }
  // gym number, in old marker on the little-finger heel pad
  g.save(); g.translate(...topPx(66, 33)); g.rotate(-.1); g.font = "bold 17px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "rgba(24,18,16,.62)"; g.fillText("14", 0, 0); g.restore();
  // the open seam on the ring finger
  { const t = stalls[2], p = [t.at(17, -15), t.at(11, -7), t.at(10, 3), t.at(12, 13)].map(([u, v]) => topPx(u, v));
    line(g, p, 9, "rgba(24,16,11,.3)"); line(g, p, 5.5, "rgba(22,15,11,.8)"); line(k, p, 7, "rgba(0,0,0,.6)"); }

  // back: strap edges, stitches and a buckle-free lace
  groove(to(botPx, [[-78, 35], [12, 35], [94, 40]]), 1, .8);
  stitch(to(botPx, [[-52, 5], [12, 4], [76, 5]]), .8); stitch(to(botPx, [[-72, 30], [12, 30], [88, 34]]), .8);
  stitch(to(botPx, [[-84, 82], [-38, 79], [12, 81], [64, 79], [106, 90]]), .8);
  groove(to(botPx, [[-34, 134], [3, 142], [38, 143], [74, 136], [108, 122]]), .8, .8);

  // web: woven strips with slots cut between them, a binding along the top, laces at both sides
  {
    const [X, Y, W, H] = WEB, nx = 4, ny = 3, y0 = Y + 20, cw = (W - 26) / nx, ch = (H - 24) / ny, x0 = X + 13;
    const dark = (x, y, w, h, a) => { g.fillStyle = `rgba(22,14,9,${a})`; g.fillRect(x, y, w, h); };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * cw, y = y0 + j * ch, over = (i + j) % 2;
      // the strip that dives under gets dark ends
      for (let q = 0; q < 6; q++) {
        const a = .16 - q * .024;
        if (over) { dark(x + 2, y + q, cw - 4, 1, a * 4); dark(x + 2, y + ch - 1 - q, cw - 4, 1, a * 4); }
        else { dark(x + q, y + 2, 1, ch - 4, a * 4); dark(x + cw - 1 - q, y + 2, 1, ch - 4, a * 4); }
      }
      g.fillStyle = "rgba(158,142,120,.16)"; g.fillRect(x + 5, y + 5, cw - 10, ch - 10);
      k.fillStyle = "rgba(255,255,255,.3)"; k.fillRect(x + 4, y + 4, cw - 8, ch - 8);
    }
    for (let j = 0; j < ny; j++) for (let i = 1; i < nx; i++) { // slots at the crossings
      const x = x0 + i * cw, y = y0 + j * ch, r = 4.2;
      for (let q = 4; q > 0; q--) dark(x - r * 1.5 - q, y - r - q, 3 * r + 2 * q, 2 * (r + q), .13);
      g.globalCompositeOperation = "destination-out"; g.beginPath(); g.roundRect(x - r * 1.5, y - r, 3 * r, 2 * r, 2.6); g.fillStyle = "#000"; g.fill(); g.globalCompositeOperation = "source-over";
    }
    line(k, [[X, Y + 8], [X + W, Y + 8]], 11, "rgba(255,255,255,.35)");
    stitch([[X + 2, Y + 4], [X + W - 2, Y + 4]], .9); stitch([[X + 2, Y + 12], [X + W - 2, Y + 12]], .7);
    for (const e of [X + 5, X + W - 5]) for (let q = 0; q < 6; q++) lace([[e - 4, y0 + 2 + q * 15.5], [e + 4, y0 + 8 + q * 15.5]], 4);
  }
  // rim: two leathers with a seam between them
  groove([[RIM[0], RIM[1] + 11], [RIM[0] + 74, RIM[1] + 11], [RIM[0] + RIM[2], RIM[1] + 11]], .9);
  // cord: a lit upper edge
  line(g, [[0, 459], [256, 459]], 2, "rgba(140,116,92,.28)");

  // normal map from the height picture
  const hd = k.getImageData(0, 0, SIZE, SIZE).data, nc = make(), nx = nc.getContext("2d"), no = nx.createImageData(SIZE, SIZE);
  const at = (x, y) => hd[(clamp(y, 0, 511) * SIZE + clamp(x, 0, 511)) * 4];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const a = (at(x - 1, y) - at(x + 1, y)) / 105, b = (at(x, y + 1) - at(x, y - 1)) / 105, l = Math.hypot(a, b, 1), i = (y * SIZE + x) * 4;
    no.data[i] = 128 + 127 * a / l; no.data[i + 1] = 128 + 127 * b / l; no.data[i + 2] = 128 + 127 / l; no.data[i + 3] = 255;
  }
  nx.putImageData(no, 0, 0);
  const map = new THREE.CanvasTexture(colour), normalMap = new THREE.CanvasTexture(nc);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = normalMap.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ name: "old leather", map, normalMap, roughness: .88, metalness: 0, alphaTest: .5, side: THREE.DoubleSide });
}

// ---------------------------------------------------------------- the mesh
export default function make() {
  const tris = [], parts = {};
  const P = (u, v, h) => ({ u, v, p: bend(u, v, h) });
  const Q = (a, h) => P(a[0], a[1], h);
  // way: the direction the face must look
  const face = (part, group, a, b, c, uv, way) => {
    const n = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    if (n.length() < 1e-3) return;
    const q = [[a, uv[0]], [b, uv[1]], [c, uv[2]]];
    if (n.dot(way) < 0) { q.reverse(); n.negate(); }
    tris.push({ q, n, group }); parts[part] = (parts[part] || 0) + 1;
  };
  const upAt = (a) => bend(a.u, a.v, 1).sub(bend(a.u, a.v, 0));
  const skin = (part, side, a, b, c) => {
    const w = upAt(a).add(upAt(b)).add(upAt(c)).multiplyScalar(side), f = side > 0 ? topPx : botPx;
    face(part, "skin", a, b, c, [a, b, c].map((x) => f(x.u, x.v)), w);
  };
  // joins two rows of points, always stepping to the nearer next one
  const stitchRows = (part, side, A, B) => {
    let i = 0, j = 0;
    while (i < A.length - 1 || j < B.length - 1) {
      if (j === B.length - 1 || (i < A.length - 1 && A[i + 1].u <= B[j + 1].u)) { if (A[i] !== B[j] && A[i + 1] !== B[j]) skin(part, side, A[i], A[i + 1], B[j]); i++; }
      else { if (A[i] !== B[j] && A[i] !== B[j + 1]) skin(part, side, A[i], B[j], B[j + 1]); j++; }
    }
  };

  // stalls: rings of left edge, two palm points, right edge, two back points
  const edge = new Map();
  const E = (a, h = 0) => { const id = a.join(); if (!edge.has(id)) edge.set(id, Q(a, h)); return edge.get(id); };
  const rings = stalls.map((s, n) => {
    const thumb = n === 4;
    const ring = (l, r, ht, hb, el, er, f = .25) => {
      const at = (t, h) => P(lerp(l[0], r[0], t), lerp(l[1], r[1], t), h);
      return [el, at(f, ht), at(1 - f, ht), er, at(1 - f, hb), at(f, hb)];
    };
    const R = [
      ring(s.bl, s.br, thumb ? 17 : 14, -15, E(s.bl, thumb || n === 0 ? 0 : 6), E(s.br, thumb || n === 3 ? 0 : 6)),
      ring(s.ml, s.mr, 18, -16, E(s.ml, thumb || n === 0 ? 0 : 5), E(s.mr, thumb || n === 3 ? 0 : 5)),
      ring(s.nl, s.nr, 17, -16, E(s.nl), E(s.nr)),
      ring(s.el, s.er, 9, -9, E(s.el), E(s.er), .22),
    ];
    const name = thumb ? "thumb" : "fingers";
    for (let i = 0; i < 3; i++) {
      const a = R[i], b = R[i + 1];
      for (const [x, y, d] of [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, -1], [4, 5, -1], [5, 0, -1]]) {
        const f = x === 2 || x === 5; // mirror the diagonals so both sides match
        if (f) { skin(name, d, a[x], a[y], b[x]); skin(name, d, a[y], b[y], b[x]); }
        else { skin(name, d, a[x], a[y], b[y]); skin(name, d, a[x], b[y], b[x]); }
      }
    }
    const e = R[3], way = bend(s.tip[0], s.tip[1], 0).sub(bend(...s.at(12, 0), 0));
    for (const [f, a, b] of [[topPx, 1, 2], [botPx, 5, 4]]) { // round end, its paint carried on past the tip
      const L = f(...s.at(-5, -s.w * .5)), T = f(...s.at(-5, s.w * .5)), A = f(e[a].u, e[a].v), B = f(e[b].u, e[b].v);
      face(name, "skin", e[0], e[a], e[b], [L, A, B], way); face(name, "skin", e[0], e[b], e[3], [L, B, T], way);
    }
    return R;
  });

  // palm and back
  const [f0, f1, f2, f3, th] = rings.map((r) => r[0]);
  const topEnd = [th[0], th[1], th[2], th[3]], botEnd = [th[0], th[5], th[4], th[3]];
  for (const f of [f0, f1, f2, f3]) { topEnd.push(f[0], f[1], f[2]); botEnd.push(f[0], f[5], f[4]); }
  topEnd.push(f3[3]); botEnd.push(f3[3]);
  const l0 = P(-56, 1, -12), r0 = P(82, 1, -12), l1 = P(-84, 38, -4), r1 = P(103, 44, -4), e2 = P(119, 90, -2);
  const t = [l0, P(-38, -2, 5), P(13, 2, 4), P(64, -2, 5), r0];
  const pad = [l1, P(-62, 35, 18), P(-14, 34, 10), P(36, 34, 10), P(80, 38, 17), r1];
  const pocket = [th[0], P(-68, 84, 9), P(-16, 96, -8), P(34, 98, -8), P(94, 92, 9), e2];
  stitchRows("palm", 1, t, pad); stitchRows("palm", 1, pad, pocket); stitchRows("palm", 1, pocket, topEnd);
  const b = [l0, P(-28, 0, -32), P(13, -2, -36), P(54, 0, -32), r0];
  const s = [l1, P(-32, 34, -33), P(13, 34, -37), P(58, 34, -33), r1];
  const kn = [th[0], P(-44, 74, -27), P(13, 76, -30), P(70, 74, -27), e2];
  stitchRows("back and strap", -1, b, s);
  stitchRows("back and strap", -1, s.slice(0, 2), kn.slice(0, 2)); stitchRows("back and strap", -1, s.slice(3), kn.slice(3));
  stitchRows("back and strap", -1, kn, botEnd);

  // the slot: the heel's thick edge, the lining, the strap's lip
  const front = new THREE.Vector3(0, 0, 1), down = new THREE.Vector3(0, -1, 0);
  const li = [l0, P(-36, 2, -7), P(13, 5, -9), P(62, 2, -7), r0];
  const lip = [l1, P(-31, 33, -29), P(13, 33, -33), P(57, 33, -29), r1];
  const deep = [lip[1], P(-34, 68, -8), P(13, 72, -15), P(60, 68, -8), lip[3]];
  for (let i = 0; i < 4; i++) {
    const a = i / 4, c = (i + 1) / 4, R = (x, y) => inBox(RIM, x, y), L = (x, y) => inBox(LINER, x, y);
    face("slot", "rim", t[i], t[i + 1], li[i + 1], [R(a, 1), R(c, 1), R(c, 0)], front); face("slot", "rim", t[i], li[i + 1], li[i], [R(a, 1), R(c, 0), R(a, 0)], front);
    face("slot", "in", li[i], li[i + 1], deep[i + 1], [L(a, 0), L(c, 0), L(c, .8)], down); face("slot", "in", li[i], deep[i + 1], deep[i], [L(a, 0), L(c, .8), L(a, .8)], down);
  }
  for (const [x, y, z] of [[lip[1], deep[1], kn[1]], [deep[1], kn[2], kn[1]], [deep[1], deep[2], kn[2]], [deep[2], deep[3], kn[2]], [deep[3], kn[3], kn[2]], [deep[3], lip[3], kn[3]]])
    face("slot", "in", x, y, z, [inBox(LINER, .2, .8), inBox(LINER, .5, .8), inBox(LINER, .4, 1)], front);
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 4; i++) { // the strap's own lining
    const L = (x, y) => inBox(LINER, x / 4, y);
    if (i < 3) face("slot", "lip", b[i], b[i + 1], lip[i + 1], [L(i, 0), L(i + 1, 0), L(i + 1, .7)], up);
    else face("slot", "lip", b[3], b[4], lip[3], [L(3, 0), L(4, 0), L(3, .7)], up);
    if (i === 1 || i === 2) face("slot", "lip", b[i], lip[i + 1], lip[i], [L(i, 0), L(i + 1, .7), L(i, .7)], up);
  }
  for (let i = 1; i < 3; i++) { // the open back above the strap: the dim lining, seen from below
    const L = (x, y) => inBox(LINER, x / 4, y);
    face("slot", "window", s[i], s[i + 1], kn[i + 1], [L(i, .9), L(i + 1, .9), L(i + 1, .35)], down); face("slot", "window", s[i], kn[i + 1], kn[i], [L(i, .9), L(i + 1, .35), L(i, .35)], down);
  }

  // the web, sagging back between thumb and first finger
  const I = rings[0], T = rings[4], web = [0, 1, 2].map((r) => [0, 1, 2, 3].map((q) => {
    const a = T[r][3], c = I[r][0]; if (q === 0) return a; if (q === 3) return c;
    return P(lerp(a.u, c.u, q / 3) - r * 2, lerp(a.v, c.v, q / 3) + r * 4, [0, -13, -14][r]);
  }));
  for (let r = 0; r < 2; r++) for (let q = 0; q < 3; q++) {
    const w = (i, j) => inBox(WEB, j / 3, [0, .5, 1][i]), way = upAt(web[r][q]);
    face("web", "web", web[r][q], web[r][q + 1], web[r + 1][q + 1], [w(r, q), w(r, q + 1), w(r + 1, q + 1)], way);
    face("web", "web", web[r][q], web[r + 1][q + 1], web[r + 1][q], [w(r, q), w(r + 1, q + 1), w(r + 1, q)], way);
  }

  // laces that cross the gaps between the stalls
  for (let i = 0; i < 3; i++) {
    const A = stalls[i], B = stalls[i + 1], C = (x, y) => inBox(CORD, x, y), h = 17.8;
    const a = A.at(A.lace, A.w * .44), c = B.at(B.lace, -B.w * .44), d = norm([c[0] - a[0], c[1] - a[1]]), o = [-d[1] * 2.3, d[0] * 2.3];
    const q = [P(a[0] - o[0], a[1] - o[1], h), P(c[0] - o[0], c[1] - o[1], h), P(c[0] + o[0], c[1] + o[1], h), P(a[0] + o[0], a[1] + o[1], h)];
    face("small laces", "tie" + i, q[0], q[1], q[2], [C(.1, 0), C(.2, 0), C(.2, 1)], upAt(q[0])); face("small laces", "tie" + i, q[0], q[2], q[3], [C(.1, 0), C(.2, 1), C(.1, 1)], upAt(q[0]));
  }

  // grey padding pushing out of the open seam
  {
    const st = stalls[2], z = (d, x, h) => P(...st.at(d, x), h);
    const o = [z(16.5, -13, 12), z(9, -7, 11), z(7, 5, 10.5), z(11.5, 13, 11), z(16, 4, 13.5)], c = z(11.5, -1, 16.8);
    for (let i = 0; i < 5; i++) { const w = (j) => inBox(TUFT, .5 + .48 * Math.cos(j * 1.257), .5 + .48 * Math.sin(j * 1.257)); face("padding", "tuft", o[i], o[(i + 1) % 5], c, [w(i), w(i + 1), inBox(TUFT, .5, .5)], upAt(c)); }
  }

  // set it on the ground, then lay the snapped lace beside it
  let low = 1e9; for (const f of tris) for (const [v] of f.q) low = Math.min(low, v.p.y);
  {
    const a = bend(64, -1, 0), y = low + 2.4, v = (x, h, z) => new THREE.Vector3(a.x + x, h, a.z + z);
    const pts = [v(-1, a.y, -4), v(3, lerp(y, a.y, .55), 7), v(8, y + .4, 16), v(21, y, 29), v(41, y, 37), v(64, y, 36)];
    const rows = pts.map((p, i) => {
      const d = pts[Math.min(i + 1, 5)].clone().sub(pts[Math.max(i - 1, 0)]).normalize(), x = new THREE.Vector3(0, 1, 0).cross(d).normalize(), n = d.clone().cross(x);
      return [90, 210, 330].map((g) => ({ p: p.clone().addScaledVector(x, Math.cos(g * Math.PI / 180) * 2.9).addScaledVector(n, Math.sin(g * Math.PI / 180) * (g === 90 ? 2.6 : 4.8)) }));
    });
    const C = (x, q) => inBox(CORD, .25 + x * .13, q / 3);
    for (let i = 0; i < 5; i++) for (let q = 0; q < 3; q++) {
      const r = (q + 1) % 3, A = rows[i], B = rows[i + 1], way = A[q].p.clone().add(A[r].p).multiplyScalar(.5).sub(pts[i]);
      face("snapped lace", "cord", A[q], A[r], B[r], [C(i, q), C(i, q + 1), C(i + 1, q + 1)], way); face("snapped lace", "cord", A[q], B[r], B[q], [C(i, q), C(i + 1, q + 1), C(i + 1, q)], way);
    }
    face("snapped lace", "end", ...rows[5], [C(5, 0), C(5, 1), C(5, 2)], pts[5].clone().sub(pts[4]));
  }

  // normals: smooth across soft turns, sharp in the hollows between stalls
  const near = new Map(), id = (v) => `${v.p.x.toFixed(2)},${v.p.y.toFixed(2)},${v.p.z.toFixed(2)}`;
  for (const f of tris) for (const [v] of f.q) { const key = f.group + id(v); if (!near.has(key)) near.set(key, []); near.get(key).push(f); }
  const limit = Math.cos(80 * Math.PI / 180), pos = [], nor = [], uvs = [];
  for (const f of tris) for (const [v, [x, y]] of f.q) {
    const n = new THREE.Vector3(), own = f.n.clone().normalize();
    for (const o of near.get(f.group + id(v))) if (o.n.clone().normalize().dot(own) > limit) n.add(o.n);
    n.normalize();
    pos.push(v.p.x / 1000, (v.p.y - low) / 1000, v.p.z / 1000); nor.push(n.x, n.y, n.z); uvs.push(x / SIZE, 1 - y / SIZE);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.translate(0, 0, .14);
  geo.computeBoundingBox();
  const size = geo.boundingBox.getSize(new THREE.Vector3());
  geo.rotateY(TURN);
  geo.computeBoundingBox();
  const mid = geo.boundingBox.getCenter(new THREE.Vector3());
  geo.translate(-mid.x, 0, -mid.z);
  const mesh = new THREE.Mesh(geo, paint());
  mesh.name = "glove";
  mesh.userData = { triangles: parts, unturnedSize: size.toArray().map((x) => +x.toFixed(3)) };
  const group = new THREE.Group();
  group.name = "baseball glove";
  group.add(mesh);
  return group;
}
