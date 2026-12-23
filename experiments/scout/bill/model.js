// A household bill, tri-folded and sprung open: one thin sheet, two faces.
import * as THREE from "three";

const W = 215, L = 262;            // the sheet in mm, after the slip came off
const FOLD_A = 93, FOLD_B = 186, CURL = 244;
const TEX = 512, FRONT_H = 332, BACK_Y = 334, BACK_H = 178;
const TEAR = [[164, 0], [171, 8], [176, 11], [183, 20], [190, 24], [198, 33], [206, 37], [215, 46]];

export default function make() {
  const map = new THREE.CanvasTexture(paint());
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.93, metalness: 0, alphaTest: 0.5 });
  const mesh = new THREE.Mesh(build(), mat);
  mesh.name = "bill";
  mesh.castShadow = mesh.receiveShadow = true;
  const g = new THREE.Group();
  g.name = "bill";
  g.add(mesh);
  return g;
}

/* ---------- shape ---------- */

function build() {
  // Panels in page millimetres: [X, Y down the page, height, z]. z runs from
  // the head of the page (back) to the torn foot (front).
  const zA = 82.5, zB = 173, zC = 228.7, zD = 245.5;
  // heights of the raised head (left, right) and of the second fold
  const hL = 43.5, hR = 41, bL = 22.5, bR = 20.5;
  const head = (X, Y) => [X, Y, (hL + (hR - hL) * X / W) * (1 - Y / FOLD_A), zA * Y / FOLD_A];
  const panels = [
    // head: rises toward the back, top right corner torn off along a ragged line
    [head(0, 0), ...TEAR.map(([X, Y]) => head(X, Y)), head(W, FOLD_A), head(0, FOLD_A)],
    // middle: climbs gently to the second fold
    [[0, FOLD_A, 0, zA], [W, FOLD_A, 0, zA], [W, FOLD_B, bR, zB], [0, FOLD_B, bL, zB]],
    // foot: falls back to the ground, its right corner sprung up
    [[0, FOLD_B, bL, zB], [W, FOLD_B, bR, zB], [W, CURL, 7, zC], [0, CURL, 5.5, zC]],
    [[0, CURL, 5.5, zC], [W, CURL, 7, zC], [W, L, 10.5, zD - 1.5], [0, L, 0, zD]],
  ];

  const pos = [], uv = [], nor = [];
  for (const back of [false, true]) {
    for (let p = 0; p < panels.length; p++) {
      const pts = panels[p];
      const v3 = pts.map(([X, , h, z]) => new THREE.Vector3((X - W / 2) / 1000, h / 1000, (z - zD / 2) / 1000));
      const flat = pts.map(([X, Y]) => new THREE.Vector2(X, Y));
      const tris = THREE.ShapeUtils.triangulateShape(flat.slice(), []);
      // wind every triangle so the printed face looks up
      for (const t of tris) {
        const [a, b, c] = t.map(i => flat[i]);
        const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
        if (area > 0) t.reverse();
      }
      // smooth within a panel, hard at the folds
      const vn = v3.map(() => new THREE.Vector3());
      for (const [a, b, c] of tris) {
        const n = new THREE.Vector3().subVectors(v3[b], v3[a]).cross(new THREE.Vector3().subVectors(v3[c], v3[a]));
        vn[a].add(n); vn[b].add(n); vn[c].add(n);
      }
      vn.forEach(n => n.normalize());
      for (const t of tris) {
        const order = back ? [t[0], t[2], t[1]] : t;
        for (const i of order) {
          const [X, Y] = pts[i];
          const q = v3[i].clone();
          if (!back) q.y += 0.00012;
          pos.push(q.x, q.y, q.z);
          const n = back ? vn[i].clone().negate() : vn[i];
          nor.push(n.x, n.y, n.z);
          const cx = (Y / L) * TEX;
          const cy = back ? BACK_Y + (X / W) * BACK_H     // seen from behind: mirrored
                          : (1 - X / W) * FRONT_H;
          uv.push(cx / TEX, 1 - cy / TEX);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

/* ---------- paint ---------- */

let seed = 7;
const rnd = () => {
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const between = (a, b) => a + (b - a) * rnd();

function paint() {
  seed = 7;
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#c2b797";
  g.fillRect(0, 0, TEX, TEX);

  // draw each face in page millimetres, turned a quarter to fill the texture
  const face = (y0, h, draw) => {
    g.save();
    g.beginPath(); g.rect(0, y0 - 1, TEX, h + 2); g.clip();
    const sx = TEX / L, sy = h / W;
    g.setTransform(0, -sy, sx, 0, 0, y0 + h);
    draw();
    g.restore();
  };
  face(0, FRONT_H, () => { paper(g); front(g); folds(g); coffee(g, 132, 130, 37, 1); torn(g, false); });
  face(BACK_Y, BACK_H, () => { paper(g); backSide(g); folds(g); coffee(g, W - 132, 130, 37, 0.3); torn(g, true); });

  finish(cv, g);
  return cv;
}

// soft round dab
function dab(g, x, y, r, rgb, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

function paper(g) {
  // slow unevenness
  for (let i = 0; i < 70; i++)
    dab(g, between(0, W), between(0, L), between(20, 55), rnd() < 0.5 ? "218,212,190" : "154,142,110", between(0.08, 0.18));
  // yellowing that creeps in from the edges
  for (let i = 0; i < 520; i++) {
    const side = i % 4, t = rnd(), d = Math.pow(rnd(), 2) * 9 - 3;
    const x = side < 2 ? t * W : side === 2 ? d : W - d;
    const y = side < 2 ? (side === 0 ? d : L - d) : t * L;
    dab(g, x, y, between(6, 15), "152,116,56", between(0.04, 0.11));
  }
}

function text(g, str, x, y, size, { colour = "rgba(56,52,44,0.9)", weight = 400, align = "left", family = "Helvetica, Arial, sans-serif", spacing = 0 } = {}) {
  g.save();
  g.translate(x, y);
  g.scale(0.1, 0.1);
  g.font = `${weight} ${size * 10}px ${family}`;
  g.letterSpacing = `${spacing * 10}px`;
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  g.fillStyle = colour;
  g.fillText(str, 0, 0);
  g.restore();
}

// small grey print as fine uneven lines of words
function words(g, x, y, width, a = 0.5, h = 1.7) {
  g.fillStyle = `rgba(78,73,62,${a})`;
  let c = x;
  while (c < x + width - 3) {
    const w = Math.min(between(3, 12), x + width - c);
    g.fillRect(c, y, w, h);
    c += w + 1.8;
  }
}

const rule = (g, x, y, w, h = 0.8, a = 0.7) => { g.fillStyle = `rgba(62,66,70,${a})`; g.fillRect(x, y, w, h); };

function front(g) {
  // header band, dull blue
  g.fillStyle = "#526575";
  g.fillRect(0, 9, W, 31);
  for (let i = 0; i < 40; i++) dab(g, between(0, W), between(15, 34), between(5, 11), "150,160,160", between(0.04, 0.12));
  const pale = "#ddd6bd";
  // invented mark: a sun over two hills
  g.fillStyle = pale;
  g.beginPath(); g.arc(22, 22, 6.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#526575"; g.fillRect(14, 23.5, 16, 8);
  g.fillStyle = pale;
  g.beginPath(); g.moveTo(13, 33); g.lineTo(19, 25); g.lineTo(23, 30); g.lineTo(26, 27); g.lineTo(31, 33); g.fill();
  text(g, "HOLLIS VALLEY", 36, 24, 12, { colour: pale, weight: 700 });
  text(g, "WATER & POWER", 36, 34.5, 8, { colour: pale, weight: 400, spacing: 1 });
  text(g, "STATEMENT", 168, 34.5, 6, { colour: pale, weight: 700, align: "right" });

  // address left, account box right
  text(g, "M. R. CALLOWAY", 16, 58, 5, { weight: 700 });
  words(g, 16, 61.5, 52); words(g, 16, 67, 64); words(g, 16, 72.5, 40);
  g.fillStyle = "rgba(86,109,129,0.2)";
  g.fillRect(117, 47, 84, 36);
  const rows = [["ACCOUNT", "40-7719-283"], ["BILL DATE", "03 SEP"], ["DUE DATE", "24 SEP"]];
  rows.forEach(([k, v], i) => {
    const y = 56 + i * 11;
    text(g, k, 121, y, 4.6, { weight: 700 });
    text(g, v, 197, y, 5.4, { align: "right" });
    if (i < 2) rule(g, 120, y + 3, 79, 0.6, 0.4);
  });
  words(g, 16, 83, 76, 0.4, 1.5);

  // table of charges
  text(g, "YOUR CHARGES", 14, 106, 7, { weight: 700, colour: "rgba(66,86,104,0.95)" });
  rule(g, 14, 110, 187, 1.4);
  text(g, "SERVICE", 14, 118, 4.4, { weight: 700 });
  text(g, "USED", 120, 118, 4.4, { weight: 700, align: "right" });
  text(g, "RATE", 157, 118, 4.4, { weight: 700, align: "right" });
  text(g, "AMOUNT", 201, 118, 4.4, { weight: 700, align: "right" });
  rule(g, 14, 121, 187, 0.7);
  const fig = [["1,204", "0.052", "62.61"], ["386", "0.118", "45.55"], ["41", "0.640", "26.24"],
               ["1", "12.00", "12.00"], ["1", "7.85", "7.85"], ["", "", "18.20"], ["", "", "12.15"]];
  fig.forEach((r, i) => {
    const y = 130 + i * 7.6;
    words(g, 14, y - 3, between(34, 66), 0.55, 2.2);
    text(g, r[0], 120, y, 5.2, { align: "right" });
    text(g, r[1], 157, y, 5.2, { align: "right" });
    text(g, r[2], 201, y, 5.2, { align: "right" });
  });
  rule(g, 14, 180, 187, 1);
  rule(g, 165, 122, 0.6, 58, 0.3);

  // foot: the total in its box
  words(g, 14, 196, 70); words(g, 14, 202, 82); words(g, 14, 208, 58);
  g.fillStyle = "rgba(86,109,129,0.17)";
  g.fillRect(104, 193, 97, 31);
  g.strokeStyle = "rgba(48,46,42,0.92)"; g.lineWidth = 1.8;
  g.strokeRect(104, 193, 97, 31);
  text(g, "TOTAL DUE", 109, 202, 5.6, { weight: 700 });
  text(g, "$184.60", 196, 219, 17, { weight: 700, align: "right", colour: "rgba(40,37,32,0.95)" });
  words(g, 118, 229, 83, 0.45);

  stamp(g, 57, 225);

  // the perforation the slip tore along
  text(g, "DETACH HERE AND RETURN SLIP WITH PAYMENT", W / 2, 251, 4, { align: "center", colour: "rgba(70,66,56,0.75)" });
}

function stamp(g, x, y) {
  const c = document.createElement("canvas");
  c.width = 520; c.height = 190;
  const s = c.getContext("2d");
  const ink = "#6d3726";
  s.strokeStyle = s.fillStyle = ink;
  s.lineWidth = 12; s.strokeRect(10, 10, 500, 170);
  s.lineWidth = 4; s.strokeRect(27, 27, 466, 136);
  s.font = "900 72px Helvetica, Arial, sans-serif";
  s.textAlign = "center"; s.textBaseline = "middle";
  s.fillText("FINAL NOTICE", 260, 99, 440);
  // patchy pad: ink worn away in soft bites, mostly to one end
  s.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 420; i++) {
    const px = rnd() * 520, py = rnd() * 190;
    dab(s, px, py, between(4, 17), "0,0,0", between(0.1, 0.55) * (0.45 + px / 620));
  }
  g.save();
  g.translate(x, y);
  g.rotate(-0.17);
  g.globalAlpha = 0.93;
  g.drawImage(c, -51, -18.6, 102, 37.3);
  g.restore();
}

function backSide(g) {
  g.fillStyle = "rgba(86,109,129,0.55)";
  g.fillRect(14, 16, 187, 9);
  text(g, "HOW TO PAY", 18, 23, 6.5, { weight: 700, colour: "#ddd6bd" });
  for (let i = 0; i < 9; i++) words(g, 14, 34 + i * 6, i % 4 === 3 ? 60 : 88, 0.45);
  for (let i = 0; i < 9; i++) words(g, 113, 34 + i * 6, i % 3 === 2 ? 52 : 88, 0.45);
  text(g, "TERMS OF SERVICE", 14, 110, 5.5, { weight: 700 });
  rule(g, 14, 113, 187, 0.8, 0.5);
  for (let i = 0; i < 9; i++) words(g, 14, 120 + i * 6.4, i % 5 === 4 ? 110 : 187, 0.32, 1.5);
  g.strokeStyle = "rgba(56,52,44,0.55)"; g.lineWidth = 0.9;
  g.strokeRect(14, 198, 187, 44);
  text(g, "CHANGE OF ADDRESS", 19, 207, 4.5, { weight: 700 });
  rule(g, 19, 219, 176, 0.5, 0.45); rule(g, 19, 230, 176, 0.5, 0.45);
}

// folds: grime gathered along them, the crest rubbed pale
function folds(g) {
  for (const y of [FOLD_A, FOLD_B]) {
    for (let i = 0; i < 420; i++) {
      const x = rnd() * W;
      const end = Math.pow(Math.abs(x / W - 0.5) * 2, 2);       // dirtiest where fingers go
      dab(g, x, y + (rnd() - rnd()) * (4 + 5 * end), between(1.5, 5), "98,76,46", between(0.07, 0.15) + 0.09 * end);
    }
    const lit = g.createLinearGradient(0, y - 3.5, 0, y + 3.5);
    lit.addColorStop(0, "rgba(90,74,48,0)");
    lit.addColorStop(0.35, "rgba(90,74,48,0.22)");
    lit.addColorStop(0.58, "rgba(226,219,196,0.3)");
    lit.addColorStop(1, "rgba(226,219,196,0)");
    g.fillStyle = lit;
    g.fillRect(0, y - 3.5, W, 7);
    for (let i = 0; i < 90; i++) {
      const x = rnd() * W;
      g.fillStyle = `rgba(221,213,189,${between(0.2, 0.5)})`;
      g.fillRect(x, y + between(-0.6, 0.8), between(1, 6), between(0.5, 1.1));
    }
  }
}

// a mug's ring: many small dabs, heavy on one side, faint and broken on the other
function coffee(g, cx, cy, r, k) {
  dab(g, cx, cy, r * 1.05, "150,104,50", 0.14 * k);
  g.save();
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip();
  for (let i = 0; i < 90; i++) {
    const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r;
    dab(g, cx + Math.cos(a) * d, cy + Math.sin(a) * d, between(5, 12), "146,100,48", between(0.03, 0.08) * k);
  }
  g.restore();
  const weight = a => Math.max(0.05, 0.55 + 0.45 * Math.cos(a - 2.3) + 0.12 * Math.sin(3 * a + 1) + 0.08 * Math.sin(7 * a));
  for (let i = 0; i < 1900; i++) {
    const a = rnd() * 6.283, w = weight(a);
    const d = r - Math.abs(rnd() - rnd()) * (2 + 6 * w) + between(-0.6, 0.6) + Math.sin(2 * a + 0.7) * 0.8;
    dab(g, cx + Math.cos(a) * d, cy + Math.sin(a) * d, between(0.9, 2.4), "112,70,30", between(0.1, 0.3) * w * k);
  }
  // a second, partial set-down of the mug
  for (let i = 0; i < 380; i++) {
    const a = between(-0.5, 1.4), w = Math.sin(((a + 0.5) / 1.9) * Math.PI);
    const d = r + between(-1, 1);
    dab(g, cx + 9 + Math.cos(a) * d, cy + 5 + Math.sin(a) * d, between(1, 2.2), "124,82,38", between(0.08, 0.2) * w * k);
  }
}

// the torn corner: pale lifted fibres just inside the line
function torn(g, back) {
  for (let i = 0; i < TEAR.length - 1; i++) {
    const [ax, ay] = TEAR[i], [bx, by] = TEAR[i + 1];
    for (let k = 0; k < 22; k++) {
      const t = rnd();
      let x = ax + (bx - ax) * t - between(0, 2.6);
      const y = ay + (by - ay) * t + between(0, 2.6);
      if (back) x = W - x;
      dab(g, x, y, between(0.9, 2.2), rnd() < 0.5 ? "214,206,182" : "134,110,72", between(0.2, 0.5));
    }
  }
}

// distance from a point to the torn line
function toTear(x, y) {
  let best = 1e9;
  for (let i = 0; i < TEAR.length - 1; i++) {
    const [ax, ay] = TEAR[i], [bx, by] = TEAR[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return best;
}

// grain over everything, then the outline: soft corners and perforation teeth
function finish(cv, g) {
  const img = g.getImageData(0, 0, TEX, TEX), d = img.data;
  for (let y = 0; y < TEX; y++) {
    const back = y >= BACK_Y - 1;
    const y0 = back ? BACK_Y : 0, h = back ? BACK_H : FRONT_H;
    for (let x = 0; x < TEX; x++) {
      const i = (y * TEX + x) * 4;
      const n = 1 + (rnd() - 0.5) * 0.085;
      d[i] *= n; d[i + 1] *= n; d[i + 2] *= n;
      // page millimetres under this pixel
      const Y = ((x + 0.5) / TEX) * L;
      let X = (1 - (y + 0.5 - y0) / h) * W;
      if (back) X = W - X;
      let cut = false;
      const ex = Math.min(X, W - X), R = 5;
      if (ex < R && Y < R) cut = Math.hypot(R - ex, R - Y) > R;
      // the perforation: small uneven nubs, some snapped short
      const k = Math.floor(X / 4.4), h1 = Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1;
      const nub = Math.abs(X / 4.4 - k - 0.5) < 0.22 + 0.16 * h1;
      const tooth = 0.5 + (nub ? 0 : 1.1 + 1.1 * h1) + 0.6 * Math.sin(X * 0.21) * Math.sin(X * 0.067);
      // ragged fibres along the torn corner
      const fibre = 0.9 + 0.8 * Math.sin(X * 1.3 + Y * 0.4) * Math.sin(Y * 0.9 - X * 0.35);
      if (X > 160 && Y < 50 && toTear(X, Y) < fibre) cut = true;
      if (L - Y < tooth) cut = true;
      // cut pixels keep the paper's colour, so no dark fringe when filtered
      if (cut) d[i + 3] = 80;
    }
  }
  g.putImageData(img, 0, 0);
}
