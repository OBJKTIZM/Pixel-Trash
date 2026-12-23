// Concert ticket stub, 125 x 62 mm, bowed 8 mm, one crease, torn along its perforation.
import * as THREE from "three";

const L = 0.125, D = 0.062;            // length (X) and depth (Z) in metres
const NOTCH = 0.011;                   // radius of the notched round corner
const TW = 512, TH = 256;              // one half of the texture: front above, back below
const PX = TW / 125, PY = TH / 62;     // pixels per millimetre

// Profile of the bow, in mm: [x along the top edge, x along the bottom edge, height].
// The fifth column is the crease: it runs a little askew and keeps a hard edge.
const COLS = [
  [-62.5, -62.5, 0], [-51.5, -51.5, 2.1], [-32, -32, 5.0], [-10, -10, 6.9],
  [10, 17, 8.1], [39, 41, 4.5], [62.5, 62.5, 0],
];
const CREASE = 4;

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- texture ---------- */

const INK = (a) => `rgba(46,31,22,${a})`;

// one soft round dab
function dab(g, x, y, r, rgb, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

// big words, fitted to an exact width
function words(g, text, x, y, size, width, align = "left", a = 0.88) {
  g.font = `${size}px Impact, "Arial Narrow", "Helvetica Neue", sans-serif`;
  g.fillStyle = INK(a);
  const w = g.measureText(text).width;
  const k = width ? width / w : 1;
  g.save();
  g.translate(align === "center" ? x - (w * k) / 2 : x, y);
  g.scale(k, 1);
  g.fillText(text, 0, 0);
  g.restore();
}

function small(g, text, x, y, size, a = 0.72) {
  g.font = `bold ${size}px "Arial Narrow", Arial, sans-serif`;
  g.fillStyle = INK(a);
  g.fillText(text, x, y);
}

// fine print: broken uneven strokes, like words too small to read
function fineLine(g, R, x, y, width, a) {
  let at = x;
  while (at < x + width - 4) {
    const w = Math.min(4 + R() * 16, x + width - at);
    g.fillStyle = INK(a * (0.7 + R() * 0.5));
    for (let i = 0; i < w; i += 2) g.fillRect(at + i, y - R() * 1.6, 1.4, 2.2 + R() * 1.2);
    at += w + 3 + R() * 2;
  }
}

function front(g, R) {
  // serial number up the plain end
  g.save();
  g.translate(37, 226);
  g.rotate(-Math.PI / 2);
  small(g, "No", 0, 0, 17);
  words(g, "048217", 25, 1, 27, 118);
  g.restore();
  g.fillStyle = INK(0.55);
  g.fillRect(52, 16, 2, 222);

  words(g, "THE BRASS OTTERS", 74, 59, 40, 392);
  small(g, "THE LONG WAY HOME TOUR  \u00b7  HARBOUR HALL", 75, 80, 14);
  g.fillStyle = INK(0.75);
  g.fillRect(74, 90, 392, 3);

  words(g, "ADMIT ONE", 270, 161, 62, 350, "center", 0.93);

  g.fillStyle = INK(0.6);
  g.fillRect(74, 180, 392, 2);
  g.fillRect(264, 189, 2, 48);
  g.fillRect(372, 189, 2, 48);
  small(g, "DATE", 74, 199, 13);
  words(g, "SAT 17 JUNE", 73, 232, 31, 172);
  small(g, "ROW", 282, 199, 13);
  words(g, "F", 296, 233, 34, 0);
  small(g, "SEAT", 390, 199, 13);
  words(g, "27", 404, 233, 34, 0);
}

function back(g, R) {
  words(g, "CONDITIONS OF ENTRY", 36, 45, 21, 232, "left", 0.66);
  g.fillStyle = INK(0.45);
  g.fillRect(36, 54, 440, 2);
  for (let i = 0; i < 6; i++) fineLine(g, R, 36, 72 + i * 11, i === 5 ? 120 : 208, 0.46);
  for (let i = 0; i < 4; i++) fineLine(g, R, 268, 72 + i * 11, i === 3 ? 90 : 208, 0.46);
  // bar code and its number
  let x = 302;
  while (x < 462) {
    const w = 1.5 + Math.floor(R() * 3) * 1.3;
    g.fillStyle = INK(0.72);
    g.fillRect(x, 172, w, 46);
    x += w + 2 + Math.floor(R() * 2) * 1.6;
  }
  small(g, "0 4 8 2 1 7", 350, 234, 14);
  small(g, "NO REFUNDS  \u00b7  KEEP THIS PORTION", 36, 228, 14, 0.62);
}

// wear shared by both sides; mx turns a front x into this side's x
function wear(g, R, mx, strength) {
  // rubbed pale at the middle from a pocket: broad, soft and mottled
  for (let i = 0; i < 420; i++) {
    const a = R() * Math.PI * 2, d = Math.sqrt(R());
    const x = 228 + Math.cos(a) * d * 128 * (1 + 0.2 * Math.sin(a * 3 + 1));
    const y = 132 + Math.sin(a) * d * 76 * (1 + 0.18 * Math.sin(a * 2));
    dab(g, mx(x), y, 10 + R() * 18, "204,182,154", 0.074 * strength);
  }
  for (let i = 0; i < 900; i++) {
    const a = R() * Math.PI * 2, d = Math.sqrt(R());
    const x = 228 + Math.cos(a) * d * 108, y = 132 + Math.sin(a) * d * 62;
    dab(g, mx(x), y, 0.9 + R() * 1.8, "206,184,156", 0.22 * strength);
  }
  // the crease: a shaded side, and the ridge rubbed to the pale card core
  const x0 = (10 + 62.5) * PX, x1 = (17 + 62.5) * PX;
  for (let y = 0; y <= TH; y += 1.2) {
    const t = y / TH;
    const x = x0 + (x1 - x0) * t + Math.sin(t * 9 + 2) * 0.6 + (R() - 0.5) * 1.0;
    const ends = Math.pow(Math.abs(t - 0.5) * 2, 3);        // worst at the edges
    const patch = Math.max(0, 0.5 + 0.5 * Math.sin(t * 19 + 1) * Math.sin(t * 7 + 1) + (R() - 0.5) * 0.5);
    dab(g, mx(x + 3.5), y, 5.5, "84,54,34", 0.09);
    dab(g, mx(x), y, 1.1 + patch * 1.3 + ends * 2.6, "214,193,166", (0.1 + 0.36 * patch + 0.24 * ends) * strength);
    if (R() < 0.18) dab(g, mx(x + (R() - 0.5) * 10), y, 0.9 + R() * 1.7, "210,190,164", 0.36 * strength);
  }
}

// slow unevenness, fine grain and the faint yellow-brown of the edges
function card(g, R, y0, base) {
  const img = g.getImageData(0, y0, TW, TH), p = img.data;
  const lattice = (cell) => {
    const nx = Math.ceil(TW / cell) + 2, ny = Math.ceil(TH / cell) + 2;
    const v = Array.from({ length: nx * ny }, () => R() * 2 - 1);
    return (x, y) => {
      const fx = x / cell, fy = y / cell, i = Math.floor(fx), j = Math.floor(fy);
      const s = (t) => t * t * (3 - 2 * t), u = s(fx - i), w = s(fy - j);
      const at = (a, b) => v[b * nx + a];
      return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - w) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * w;
    };
  };
  const big = lattice(74), mid = lattice(27), fine = lattice(2), edge = lattice(15);
  for (let y = 0; y < TH; y++) {
    for (let x = 0; x < TW; x++) {
      const k = (y * TW + x) * 4;
      const soft = big(x, y) * 0.04 + mid(x, y) * 0.022;
      const grain = fine(x, y) * 0.036 + (R() - 0.5) * 0.035;
      const d = Math.min(x, y, TW - 1 - x, TH - 1 - y);
      const e = Math.max(0, 1 - d / (17 + edge(x, y) * 9));
      const m = 1 + soft + grain;
      p[k] = Math.min(255, p[k] * m * (1 - e * e * 0.13));
      p[k + 1] = Math.min(255, p[k + 1] * m * (1 - e * e * 0.19));
      p[k + 2] = Math.min(255, p[k + 2] * (m + soft * 0.3) * (1 - e * e * 0.26));
    }
  }
  g.putImageData(img, 0, y0);
}

// cut the outline: perforation, rounded corners, the notch
function cut(g, mx) {
  const R = rng(91);                       // same cut on both sides
  g.save();
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = "#000";
  const poly = (pts) => {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(mx(x), y) : g.moveTo(mx(x), y)));
    g.closePath();
    g.fill();
  };
  // the torn end: a ragged line a little inside the sheet, with the half holes on it
  const line = (y) => TW - 4.6 + Math.sin(y / 41) * 1.2 - (y > 196 && y < 222 ? Math.sin(((y - 196) / 26) * Math.PI) * 5 : 0);
  const rag = [[TW + 4, -4]];
  for (let y = -4; y <= TH + 4; y += 3) rag.push([line(y) + (R() - 0.4) * 1.7, y]);
  rag.push([TW + 4, TH + 4]);
  poly(rag);
  for (let y = 9; y < TH - 4; y += 15.4) {
    g.beginPath();
    g.arc(mx(line(y) - 0.6 + R() * 0.8), y + (R() - 0.5) * 1.6, 5.1 + R() * 0.6, 0, Math.PI * 2);
    g.fill();
  }
  // soft corners
  const corner = (cx, cy, sx, sy, r) => {
    const pts = [[cx - sx * 3, cy - sy * 3], [cx + sx * r, cy - sy * 3]];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * (Math.PI / 2);
      pts.push([cx + sx * r * (1 - Math.sin(a)), cy + sy * r * (1 - Math.cos(a))]);
    }
    pts.push([cx - sx * 3, cy + sy * r]);
    poly(pts);
  };
  corner(0, TH, 1, -1, 12);
  corner(TW - 5, 0, -1, 1, 9);
  corner(TW - 5, TH, -1, -1, 9);
  // notch
  g.beginPath();
  g.arc(mx(0), 0, NOTCH * 1000 * PX, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = TW;
  canvas.height = TH * 2;
  const out = canvas.getContext("2d");

  for (const side of [0, 1]) {
    const R = rng(7 + side);
    const layer = document.createElement("canvas");
    layer.width = TW;
    layer.height = TH;
    const g = layer.getContext("2d", { willReadFrequently: true });
    const mx = side ? (x) => TW - x : (x) => x;
    g.fillStyle = side ? "#a68664" : "#a67750";
    g.fillRect(0, 0, TW, TH);
    (side ? back : front)(g, R);
    // ink has faded unevenly
    for (let i = 0; i < 1100; i++) dab(g, R() * TW, R() * TH, 1 + R() * 2.4, side ? "166,134,100" : "166,119,80", 0.3);
    wear(g, rng(23), mx, side ? 0.75 : 1);
    // pale torn fibres
    for (let i = 0; i < 260; i++) dab(g, mx(TW - 6 - R() * R() * 8), R() * TH, 1.2 + R() * 2.2, "206,184,154", 0.4);
    card(g, R, 0);
    cut(g, mx);
    out.drawImage(layer, 0, side * TH);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------- geometry ---------- */

function makeGeometry() {
  const pos = [], nor = [], uv = [];
  const HL = L * 500, HD = D * 500;          // half sizes in mm
  const slope = (i) => (COLS[i + 1][2] - COLS[i][2]) /
    ((COLS[i + 1][0] + COLS[i + 1][1]) / 2 - (COLS[i][0] + COLS[i][1]) / 2);
  // slope used for the normal of column i as seen from section s
  const nSlope = (i, s) => {
    if (i === 0) return slope(0);
    if (i === COLS.length - 1) return slope(i - 1);
    if (i === CREASE) return slope(s) * 0.85 + slope(s === i ? i - 1 : i) * 0.15;
    return (slope(i - 1) + slope(i)) / 2;
  };

  for (let s = 0; s < COLS.length - 1; s++) {
    const a = COLS[s], b = COLS[s + 1];
    // section outline: [x, z-up v, column index it takes its normal from, t across the section]
    let pts = [[a[1], -HD, 0], [b[1], -HD, 1], [b[0], HD, 1], [a[0], HD, 0]];
    if (s === 0) {
      const r = NOTCH * 1000;
      const arc = [];
      for (let i = 3; i >= 1; i--) {
        const t = (i / 4) * (Math.PI / 2);     // from the top edge round to the left edge
        arc.push([-HL + r * Math.sin(t), HD - r * Math.cos(t), (r * Math.sin(t)) / (b[0] - a[0])]);
      }
      // the arc's first point is on the top edge, level with the next column
      pts = [[a[1], -HD, 0], [b[1], -HD, 1], [b[0], HD, 1], ...arc, [a[0], HD - r, 0]];
    }
    const faces = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], p[1])), []);

    for (const top of [true, false]) {
      for (const f of faces) {
        // make each triangle face the right way
        const [p, q, r] = f.map((i) => pts[i]);
        const ccw = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0;
        const order = ccw === top ? [p, q, r] : [p, r, q];
        for (const [x, v, t] of order) {
          const h = a[2] + (b[2] - a[2]) * t;
          pos.push(x / 1000, (h + (top ? 0.06 : 0)) / 1000, -v / 1000);
          const m = nSlope(s, s) * (1 - t) + nSlope(s + 1, s) * t;
          const n = new THREE.Vector3(-m, 1, 0).normalize();
          if (!top) n.negate();
          nor.push(n.x, n.y, n.z);
          const u = (top ? x + HL : HL - x) / (2 * HL);
          const w = (v + HD) / (2 * HD);       // 0 at the near edge, 1 at the far edge
          uv.push(u, (top ? 0.5 : 0) + w * 0.5);
        }
      }
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({
    map: makeTexture(), roughness: 0.82, metalness: 0, alphaTest: 0.7,
  });
  const ticket = new THREE.Mesh(makeGeometry(), material);
  ticket.name = "ticket";
  ticket.castShadow = ticket.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "event ticket";
  group.add(ticket);
  return group;
}
