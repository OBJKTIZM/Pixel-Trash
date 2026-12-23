import * as THREE from "three";

// A business card, 89 x 51 mm, found as junk. Lengths below are in millimetres.
const W = 89, H = 51, THICK = 0.06, MM = 0.001;
const TW = 512, TH = 256;          // each face takes half of the 512 px texture

// Card coordinates: X from the left, Y from the top, as the front is read.
const CREASE_TOP = 24.5, CREASE_BOT = 31.5;   // the crease, slightly askew
const EAR_A = 73, EAR_B = 36.5;                 // dog-ear fold: X on bottom edge, Y on right edge

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------- texture ---------------- */

// draw in tenths of a millimetre on one face (top = front, bottom = back)
function onFace(g, face, fn) {
  g.save();
  g.beginPath();
  g.rect(0, face * TH, TW, TH);
  g.clip();
  g.setTransform(TW / W / 10, 0, 0, TH / H / 10, 0, face * TH);
  fn();
  g.restore();
}

function blot(g, x, y, rx, ry, rgb, a) {
  g.save();
  g.translate(x * 10, y * 10);
  g.scale(rx * 10, ry * 10);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(0.55, `rgba(${rgb},${a * 0.6})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}

function text(g, str, x, y, size, font, colour, spacing = 0) {
  g.font = font.replace("#", `${size * 10}px`);
  g.fillStyle = colour;
  g.textBaseline = "alphabetic";
  g.letterSpacing = `${spacing * 10}px`;
  g.fillText(str, x * 10, y * 10);
  g.letterSpacing = "0px";
}

function line(g, x0, y0, x1, y1, w, colour) {
  g.strokeStyle = colour;
  g.lineWidth = w * 10;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(x0 * 10, y0 * 10);
  g.lineTo(x1 * 10, y1 * 10);
  g.stroke();
}

// yellowing that creeps in from the edges, ragged and soft
function yellowEdges(g, r) {
  for (let i = 0; i < 520; i++) {
    const s = r() * 2 * (W + H);
    let x, y;
    if (s < W) { x = s; y = 0; }
    else if (s < W + H) { x = W; y = s - W; }
    else if (s < 2 * W + H) { x = s - W - H; y = H; }
    else { x = 0; y = s - 2 * W - H; }
    const R = 1.2 + r() * r() * 4.5;
    blot(g, x, y, R, R, "146,108,52", 0.035 + r() * 0.05);
  }
  for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H]]) blot(g, x, y, 10, 9, "128,92,44", 0.3);
}

// a rubbed fold line: pale where the surface wore off, a soft shade beside it
function foldMark(g, r, x0, y0, x1, y1, strength) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const nx = (y1 - y0) / len, ny = -(x1 - x0) / len;
  for (let i = 0; i < len * 14; i++) {
    const t = i / (len * 14), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    const end = 0.6 + 1.1 * Math.pow(Math.abs(t - 0.5) * 2, 3);   // worn more at the ends
    const j = (r() - 0.5) * 0.3;
    blot(g, x + nx * (0.75 + j), y + ny * (0.75 + j), 0.8, 0.8, "88,66,36", 0.055 * strength);
    blot(g, x + nx * j, y + ny * j, 0.3 + r() * 0.3 * end, 0.3 + r() * 0.3 * end, "250,245,228", 0.16 * strength);
    if (r() < 0.06) blot(g, x + nx * j * 3, y + ny * j * 3, 0.3 + r() * 0.5, 0.3 + r() * 0.5, "96,72,42", 0.3 * strength);
  }
}

function paintFront(g) {
  const r = rng(11);
  const green = "#2f4a36", ink = "#2b2a25", soft = "#5d594c";

  // the mark: a water drop in a dark green disc, over two level bars
  g.fillStyle = green;
  g.beginPath(); g.arc(140, 138, 85, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#d3c8a8";
  g.beginPath();
  g.moveTo(140, 66);
  g.bezierCurveTo(158, 97, 172, 112, 172, 131);
  g.bezierCurveTo(172, 173, 108, 173, 108, 131);
  g.bezierCurveTo(108, 112, 122, 97, 140, 66);
  g.fill();
  g.fillRect(93, 171, 94, 9);
  g.fillRect(109, 191, 62, 9);

  g.textAlign = "left";
  text(g, "Edda Varnholt", 26, 13.6, 7.3, `bold # Georgia, "Times New Roman", serif`, ink);
  text(g, "WELLS & PUMPS", 26.3, 20.4, 3.9, `bold # "Helvetica Neue", Arial, sans-serif`, green, 0.45);
  line(g, 6, 27.5, W - 6, 27.5, 0.45, "rgba(47,74,54,0.85)");

  text(g, "Dug, cased and mended", 6, 33.5, 3.3, `italic # Georgia, "Times New Roman", serif`, soft);
  text(g, "555-0147", 6, 44.6, 7, `bold # Georgia, "Times New Roman", serif`, ink, 0.15);

  // small address lines, set right, as fine uneven grey type
  for (const [y, w] of [[32.4, 25], [35.8, 19], [39.2, 22]]) {
    let x = W - 6 - w;
    while (x < W - 6.5) {
      const word = Math.min(1.6 + r() * 4.5, W - 6 - x);
      for (let k = 0; k < word; k += 0.65) {
        const tall = 0.8 + r() * 0.5 + (r() < 0.15 ? 0.6 : 0);
        line(g, x + k, y, x + k + r() * 0.25, y - tall, 0.3, "rgba(78,74,62,0.75)");
      }
      line(g, x, y - 0.1, x + word - 0.4, y - 0.1, 0.25, "rgba(78,74,62,0.55)");
      x += word + 1.1;
    }
  }

  // faded ink: pale patches laid back over the print
  for (let i = 0; i < 160; i++)
    blot(g, r() * W, r() * H, 0.6 + r() * 2.2, 0.5 + r() * 1.6, "206,193,158", 0.14 + r() * 0.16);

  yellowEdges(g, r);

  // grubby thumb smudge on the near edge, dragged a little as the card was let go
  const cx = 55, cy = 48;
  blot(g, cx, cy, 14, 13, "92,70,44", 0.34);
  blot(g, cx - 1, cy + 1, 8, 10.5, "72,55,36", 0.42);
  blot(g, cx - 6, cy - 4, 9, 5, "86,66,42", 0.2);
  for (let i = 0; i < 900; i++) {
    const a = r() * Math.PI * 2, d = Math.pow(r(), 0.7);
    const x = cx + Math.cos(a) * d * 9 - (r() < 0.2 ? r() * 6 : 0), y = cy + Math.sin(a) * d * 11;
    blot(g, x, y, 0.3 + r() * 1.3, 0.3 + r() * 1.0, "62,48,32", 0.11 * (1.2 - d));
  }
  // the print of the skin: only broken patches of the ridges took
  let rad = 1.1;
  while (rad < 7.5) {
    for (let k = 0; k < 3; k++) {
      const from = r() * 6.3, span = 0.6 + r() * 1.3;
      for (let a = from; a < from + span; a += 0.22 / rad) {
        const ex = Math.cos(a) * rad * 0.75, ey = Math.sin(a) * rad * 1.3;
        const x = cx - 0.6 + ex * 0.82 - ey * 0.57 + (r() - 0.5) * 0.35;
        const y = cy - 1.5 + ex * 0.57 + ey * 0.82 + (r() - 0.5) * 0.35;
        blot(g, x, y, 0.45, 0.45, "56,42,28", 0.095 * Math.sin(((a - from) / span) * Math.PI));
      }
    }
    rad += 0.8 + r() * 0.35;
  }

  foldMark(g, r, CREASE_TOP, 0, CREASE_BOT, H, 1);
  foldMark(g, r, EAR_A, H, W, EAR_B, 0.9);
}

function paintBack(g) {
  const r = rng(29);
  yellowEdges(g, r);

  // pencil note, written by hand
  const lead = "rgba(62,62,66,0.86)";
  const hand = `# "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive`;
  g.textAlign = "left";
  const note = (s, x, y, size, turn) => {
    g.save();
    g.translate(x * 10, y * 10);
    g.rotate(turn);
    text(g, s, 0, 0, size, "bold " + hand, lead);
    g.restore();
  };
  note("ask at the mill", 19, 17, 7.2, -0.04);
  note("Tues. - bring rope", 22, 28, 6.4, -0.025);
  note("2 tins owed", 17, 41, 6.4, -0.06);
  line(g, 17.5, 43.6, 49, 41.6, 0.35, "rgba(62,62,66,0.7)");
  // a tally in the corner, caught up in the dog-ear
  for (let i = 0; i < 4; i++) line(g, 2.8 + i * 1.5, 44.2 + i * 0.15, 2.4 + i * 1.5, 49, 0.45, lead);
  line(g, 1.2, 48, 8.6, 45.2, 0.45, lead);
  // graphite sits unevenly on the card
  for (let i = 0; i < 420; i++)
    blot(g, 14 + r() * 62, 9 + r() * 36, 0.25 + r() * 0.7, 0.25 + r() * 0.5, "206,193,158", 0.3);

  // the same thumb, round the back of the same edge
  blot(g, W - 56, H + 1, 9, 9, "80,62,40", 0.3);
  for (let i = 0; i < 200; i++)
    blot(g, W - 56 + (r() - 0.5) * 12, H - r() * r() * 9, 0.4 + r(), 0.4 + r(), "62,48,32", 0.07);

  foldMark(g, r, W - CREASE_TOP, 0, W - CREASE_BOT, H, 0.9);
  foldMark(g, r, W - EAR_A, H, 0, EAR_B, 0.9);
}

// rounded, softened corners, two of them split, cut out of the sheet
function cutCorners(g, face) {
  const r = rng(5);                       // same cuts on both faces, mirrored
  const corners = [
    { x: 0, y: 0, rad: 3.4, split: 5.2, dx: 1, dy: 0.8 },
    { x: W, y: 0, rad: 2.4, split: 0 },
    { x: W, y: H, rad: 2.8, split: 0 },
    { x: 0, y: H, rad: 3.8, split: 4.4, dx: 0.75, dy: 1 },
  ];
  for (const c of corners) {
    const x = face ? W - c.x : c.x, y = c.y;
    const sx = x === 0 ? 1 : -1, sy = y === 0 ? 1 : -1;
    // worn pale fibres along the rounded edge
    for (let i = 0; i < 70; i++) {
      const a = r() * Math.PI / 2;
      const px = x + sx * c.rad * (1 - Math.cos(a)), py = y + sy * c.rad * (1 - Math.sin(a));
      blot(g, px, py, 0.4 + r() * 0.8, 0.4 + r() * 0.8, r() < 0.55 ? "244,236,212" : "112,84,48", 0.5);
    }
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#000";
    g.beginPath();
    g.moveTo((x - sx) * 10, (y - sy) * 10);
    g.lineTo((x + sx * c.rad) * 10, (y - sy) * 10);
    g.lineTo((x + sx * c.rad) * 10, y * 10);
    for (let i = 1; i <= 10; i++) {
      const a = (i / 10) * Math.PI / 2, k = c.rad * (1 + (i < 10 ? (r() - 0.5) * 0.14 : 0));
      g.lineTo((x + sx * (c.rad - k * Math.sin(a))) * 10, (y + sy * (c.rad - k * Math.cos(a))) * 10);
    }
    g.lineTo((x - sx) * 10, (y + sy * c.rad) * 10);
    g.closePath();
    g.fill();
    g.globalCompositeOperation = "source-over";

    if (c.split) {
      const tx = x + sx * c.dx * c.split, ty = y + sy * c.dy * c.split;
      const mx = x + sx * c.dx * c.split * 0.55 + 0.35, my = y + sy * c.dy * c.split * 0.55 - 0.35;
      // the dirt inside the split, thinning to nothing
      line(g, x + sx, y + sy, mx, my, 0.8, "rgba(96,70,40,0.7)");
      line(g, mx, my, tx, ty, 0.4, "rgba(96,70,40,0.65)");
      line(g, x + sx + 0.7, y + sy, mx + 0.6, my, 0.45, "rgba(248,242,222,0.8)");
      g.globalCompositeOperation = "destination-out";
      g.beginPath();
      g.moveTo((x + sx * 2.4) * 10, y * 10);
      g.lineTo(mx * 10, my * 10);
      g.lineTo(x * 10, (y + sy * 2.4 * 0.8) * 10);
      g.lineTo((x - sx) * 10, (y - sy) * 10);
      g.fill();
      g.globalCompositeOperation = "source-over";
    }
  }
}

// fine grain and a slow unevenness over everything that is left of the sheet
function grain(g) {
  const r = rng(73);
  const img = g.getImageData(0, 0, TW, TH * 2), d = img.data;
  const lattice = (cell) => {
    const n = Math.ceil(TW / cell) + 2, m = Math.ceil((TH * 2) / cell) + 2;
    const v = Array.from({ length: n * m }, () => r() * 2 - 1);
    return (x, y) => {
      const gx = x / cell, gy = y / cell, i = gx | 0, j = gy | 0;
      let fx = gx - i, fy = gy - j;
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      const a = v[j * n + i], b = v[j * n + i + 1], c = v[(j + 1) * n + i], e = v[(j + 1) * n + i + 1];
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + e) * fx * fy;
    };
  };
  const slow = lattice(58), mid = lattice(17), fine = lattice(2.2);
  for (let y = 0; y < TH * 2; y++)
    for (let x = 0; x < TW; x++) {
      const i = (y * TW + x) * 4;
      const k = 1 + slow(x, y) * 0.04 + mid(x, y) * 0.018 + fine(x, y) * 0.04 + (r() - 0.5) * 0.028;
      d[i] *= k; d[i + 1] *= k; d[i + 2] *= k * 0.995;
    }
  g.putImageData(img, 0, 0);
}

function cardTexture() {
  const c = document.createElement("canvas");
  c.width = TW; c.height = TH * 2;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#cec19e";
  g.fillRect(0, 0, TW, TH);
  g.fillStyle = "#c8bb97";
  g.fillRect(0, TH, TW, TH);
  onFace(g, 0, () => paintFront(g));
  onFace(g, 1, () => paintBack(g));
  grain(g);
  onFace(g, 0, () => cutCorners(g, 0));
  onFace(g, 1, () => cutCorners(g, 1));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------------- shape ---------------- */

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// a vertex of the sheet: where it is in space, and where it is on the card
const vert = (X, Y, h) => ({ p: V(X - W / 2, h, Y - H / 2), X, Y });

function sheetGeometry() {
  // columns across the card, each a pair [top edge, bottom edge].
  // Left of the crease the card lifts and curves; the middle rests on the ground;
  // the right end bows up more gently.
  const lift = (d) => 0.11 * d + 0.0021 * d * d;
  const cols = [
    [vert(0, 0, lift(CREASE_TOP)), vert(0, H, lift(CREASE_BOT))],
    [vert(CREASE_TOP / 2, 0, lift(CREASE_TOP / 2)), vert(CREASE_BOT / 2, H, lift(CREASE_BOT / 2))],
    [vert(CREASE_TOP, 0, 0), vert(CREASE_BOT, H, 0)],
    [vert(58, 0, 0), vert(58, H, 0)],
    [vert(EAR_A, 0, 1.1), vert(EAR_A, H, 1.1)],
    [vert(W, 0, 3.7), vert(W, EAR_B, 3.7)],     // short side: the corner is folded off
  ];
  const smooth = [false, true, false, true, true, false];

  const faceN = (a, b, c) => b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)).normalize();
  const strips = [];
  for (let i = 0; i < cols.length - 1; i++) {
    const [at, ab] = cols[i], [bt, bb] = cols[i + 1];
    const tris = [[at, ab, bb], [at, bb, bt]];
    const n = faceN(...tris[0]).add(faceN(...tris[1])).normalize();
    strips.push({ tris, n });
  }
  const normalAt = (strip, col) => {
    if (!smooth[col]) return strips[strip].n;
    return strips[col - 1].n.clone().add(strips[col].n).normalize();
  };

  const pos = [], nor = [], uv = [];
  const push = (v, n, back) => {
    const p = back ? v.p.clone().addScaledVector(n, -THICK) : v.p;
    pos.push(p.x * MM, p.y * MM, p.z * MM);
    const nn = back ? n.clone().negate() : n;
    nor.push(nn.x, nn.y, nn.z);
    const px = back ? (W - v.X) / W : v.X / W;
    const py = (v.Y / H) * 0.5 + (back ? 0.5 : 0);
    uv.push(px, 1 - py);
  };
  const tri = (vs, ns) => {
    for (const i of [0, 1, 2]) push(vs[i], ns[i], false);
    for (const i of [0, 2, 1]) push(vs[i], ns[i], true);
  };

  strips.forEach((s, i) => {
    for (const t of s.tris) tri(t, t.map((v) => normalAt(i, cols[i].includes(v) ? i : i + 1)));
  });

  // the dog-ear: the corner turned over the fold and left standing part open
  const A = cols[4][1], B = cols[5][1];
  const C = vert(W, H, 3.7);
  const axis = B.p.clone().sub(A.p).normalize();
  const foot = A.p.clone().addScaledVector(axis, C.p.clone().sub(A.p).dot(axis));
  const out = C.p.clone().sub(foot);
  const up = strips[strips.length - 1].n;
  const open = THREE.MathUtils.degToRad(34);
  const tip = foot.clone()
    .addScaledVector(out, -Math.cos(open))
    .addScaledVector(up, out.length() * Math.sin(open));
  const flap = [A, { p: tip, X: C.X, Y: C.Y }, B];
  const n = faceN(...flap);             // the front of the flap now faces down
  tri(flap, [n, n, n]);

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeBoundingBox();
  g.translate(0, -g.boundingBox.min.y, 0);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({
    map: cardTexture(),
    roughness: 0.86,
    metalness: 0,
    alphaTest: 0.5,
  });
  const card = new THREE.Mesh(sheetGeometry(), material);
  card.name = "card";
  card.castShadow = card.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "business card";
  group.add(card);
  return group;
}
