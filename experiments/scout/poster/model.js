import * as THREE from "three";

// A travelling-fair poster, 460 x 610 mm, fallen and half rolled up again.
// Sheet coordinates in mm: x from the left, s from the top (-Z) to the bottom (+Z).

const W = 460, H = 610;      // the sheet
const FLAT = 445;            // length lying flat; the rest is the roll
const TEX = 1024, FW = 680, BX = 684, BW = 340;
const TEAR = { x0: 0, s0: 205, x1: 168, s1: 240 };

/* ---------- noise ---------- */
const hash = (x, y) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const noise = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 17, y * 2.1 + 5) * 0.3 + noise(x * 4.3 + 3, y * 4.3 + 29) * 0.15;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- the print (ink only, on clear) ---------- */
const RED = "#7c2218", BLUE = "#121a30";
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Arial Narrow", "Helvetica Neue", Arial, sans-serif';

function drawPrint() {
  const cv = document.createElement("canvas");
  cv.width = FW; cv.height = TEX;
  const g = cv.getContext("2d", { willReadFrequently: true });
  g.setTransform(FW / W, 0, 0, TEX / H, 0, 0);

  const text = (str, y, size, maxW, color, font = SERIF, weight = "bold", space = 0, cx = W / 2) => {
    g.save();
    g.font = `${weight} ${size}px ${font}`;
    g.fillStyle = color; g.textBaseline = "alphabetic"; g.textAlign = "left";
    const widths = [...str].map(c => g.measureText(c).width + space);
    const total = widths.reduce((a, b) => a + b, 0) - space;
    const k = Math.min(1, maxW / total);
    g.translate(cx - total * k / 2, y); g.scale(k, 1);
    let x = 0;
    [...str].forEach((c, i) => { g.fillText(c, x, 0); x += widths[i]; });
    g.restore();
  };
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const frame = (i, lw, c) => { g.strokeStyle = c; g.lineWidth = lw; g.strokeRect(i, i, W - 2 * i, H - 2 * i); };
  const poly = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill(); };
  const line = (x0, y0, x1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const ring = (x, y, r, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
  const star = (x, y, r, c) => poly(Array.from({ length: 10 }, (_, i) => {
    const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.42 : r;
    return [x + Math.cos(a) * q, y + Math.sin(a) * q];
  }), c);

  // border rules
  frame(17, 5, BLUE); frame(24.5, 1.4, BLUE);

  // heading
  text("FOR SEVEN NIGHTS ONLY", 52, 19, 300, BLUE, SANS, "bold", 4);
  star(52, 45, 9, RED); star(W - 52, 45, 9, RED);
  text("BRIMLOW’S", 126, 90, 400, RED, SERIF, "bold", 2);
  rect(40, 134, W - 80, 2.6, BLUE);
  text("TRAVELLING FAIR", 168, 37, 390, BLUE, SERIF, "bold", 2);
  rect(40, 175, W - 80, 1.2, BLUE);

  // sunburst behind the wheel
  const cx = 230, cy = 281, R = 93;
  g.save();
  g.beginPath(); g.rect(30, 180, W - 60, 214); g.clip();
  g.fillStyle = "rgba(124,34,24,0.4)";
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2;
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 300, a, a + Math.PI / 18); g.closePath(); g.fill();
  }
  g.restore();
  // clear sky inside the wheel so the spokes read
  g.save(); g.globalCompositeOperation = "destination-out"; disc(cx, cy, R + 4, "rgba(0,0,0,0.75)"); g.restore();

  // the big wheel
  ring(cx, cy, R, 6, BLUE);
  ring(cx, cy, R - 13, 2.6, BLUE);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + Math.PI / 12;
    line(cx, cy, cx + Math.cos(a) * R, cy + Math.sin(a) * R, 2.8, BLUE);
    const b = a + Math.PI / 12;
    line(cx + Math.cos(a) * R, cy + Math.sin(a) * R, cx + Math.cos(b) * (R - 13), cy + Math.sin(b) * (R - 13), 1.2, BLUE);
  }
  // legs
  poly([[cx - 6, cy], [cx + 4, cy], [cx - 55, 394], [cx - 71, 394]], BLUE);
  poly([[cx - 4, cy], [cx + 6, cy], [cx + 71, 394], [cx + 55, 394]], BLUE);
  line(cx - 40, 350, cx + 40, 350, 4, BLUE);
  // gondolas
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + Math.PI / 12;
    const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
    line(x, y, x, y + 7, 1.8, BLUE);
    poly([[x - 12, y + 10], [x, y + 3], [x + 12, y + 10]], BLUE);
    poly([[x - 11, y + 12], [x + 11, y + 12], [x + 7, y + 22], [x - 7, y + 22]], RED);
    disc(x, y, 3.4, BLUE);
  }
  disc(cx, cy, 16, RED); ring(cx, cy, 16, 3.5, BLUE); disc(cx, cy, 5, BLUE);

  // tents and flags at the foot
  const tent = (x, w, h) => {
    const top = 394 - h, eave = 394 - h * 0.48;
    poly([[x - w / 2, eave], [x, top], [x + w / 2, eave]], RED);
    for (let i = 0; i < 5; i++) {
      const a = x - w / 2 + i * w / 5;
      if (i % 2 === 0) rect(a, eave + 2, w / 5, 394 - eave - 2, RED);
      poly([[a + 0.5, eave], [a + w / 10, eave + 7], [a + w / 5 - 0.5, eave]], BLUE);
    }
    line(x, top, x, top - 17, 2, BLUE);
    poly([[x, top - 17], [x + 18, top - 13], [x, top - 8]], BLUE);
  };
  tent(77, 72, 62); tent(383, 72, 62);
  tent(128, 36, 36); tent(332, 36, 36);
  rect(30, 394, W - 60, 3, BLUE);

  // red band
  rect(30, 402, W - 60, 38, RED);
  g.save(); g.globalCompositeOperation = "destination-out";
  text("THE GREAT WHEEL", 431, 29, 340, "#000", SERIF, "bold", 3);
  star(52, 421, 8, "#000"); star(W - 52, 421, 8, "#000");
  g.restore();

  // foot of the bill (mostly inside the roll)
  text("OXLEY MEADOW", 484, 42, 380, BLUE, SERIF, "bold", 3);
  text("WHIT MONDAY to SATURDAY", 511, 20, 360, RED, SERIF, "bold", 1);
  rect(110, 522, 240, 1.4, BLUE);
  text("SWINGBOATS · GALLOPERS · COCONUT SHIES", 543, 17, 380, BLUE, SANS, "bold", 1);
  text("ADMISSION 6d    CHILDREN 3d", 564, 16, 300, BLUE, SANS, "bold", 1);
  g.fillStyle = "rgba(32,38,58,0.55)";
  let x = 90;
  for (let i = 0; x < 366; i++) { const w = 6 + hash(i, 7) * 18; g.fillRect(x, 578, Math.min(w, 370 - x), 2.6); x += w + 4; }
  return cv;
}

/* ---------- what is cut away: torn corners, soft corners, the long tear ---------- */
// returns signed distance in mm to the torn or cut edge; negative = gone
function edgeDist(x, s) {
  let d = 99;
  const n = (fbm(x * 0.11, s * 0.11) - 0.5) * 13 + (noise(x * 0.5, s * 0.5) - 0.5) * 3;
  const corner = (dx, dy, a, b, notch) => {
    const k = Math.hypot(1 / a, 1 / b);
    d = Math.min(d, (dx / a + dy / b - 1) / k + n);
    // the pin hole, half torn through
    if (notch) d = Math.min(d, Math.hypot(dx - a * 0.62, dy - b * 0.55) - 5.5 + n * 0.35);
  };
  corner(x, s, 58, 46, true);
  corner(W - x, s, 27, 31, false);
  corner(x, H - s, 32, 28, false);
  corner(W - x, H - s, 24, 34, false);
  // soft, rounded corners and a slightly worn edge
  const ex = Math.min(x, W - x), ey = Math.min(s, H - s), r = 11;
  if (ex < r && ey < r) d = Math.min(d, r - Math.hypot(r - ex, r - ey));
  d = Math.min(d, Math.min(ex, ey) - noise(x * 0.16 + 40, s * 0.16) * 1.8 + 0.3);
  // the long tear: wide at the left edge, thinning to nothing
  const vx = TEAR.x1 - TEAR.x0, vy = TEAR.s1 - TEAR.s0, L = Math.hypot(vx, vy);
  const t = ((x - TEAR.x0) * vx + (s - TEAR.s0) * vy) / (L * L);
  if (t > -0.1 && t < 1) {
    const q = ((s - TEAR.s0) * vx - (x - TEAR.x0) * vy) / L;
    const hw = 9.5 * Math.pow(clamp(1 - t), 1.1) + 0.5;
    const off = (fbm(t * 16, 3.3) - 0.5) * 1.5 * hw;
    d = Math.min(d, Math.abs(q - off) - hw * (0.75 + 0.5 * noise(t * 40, 9)));
  }
  return d;
}

/* ---------- paper, fading and wear, pixel by pixel ---------- */
const mix = (c, to, k) => { c[0] += (to[0] - c[0]) * k; c[1] += (to[1] - c[1]) * k; c[2] += (to[2] - c[2]) * k; };

function stainAt(x, s) {
  // came in from the right side
  const dx = (x - 486) / 180, dy = (s - 318) / 128;
  const d = Math.hypot(dx, dy) - 1 + (fbm(x * 0.016, s * 0.016) - 0.5) * 0.5 + (noise(x * 0.09, s * 0.09) - 0.5) * 0.07;
  const mm = d * 120;
  const inside = 1 - smooth(-3, 2.5, mm);
  const rim = Math.exp(-Math.pow((mm + 2) / (mm < -2 ? 13 : 2.8), 2));
  return { inside: inside * (0.65 + 0.6 * fbm(x * 0.022 + 9, s * 0.022)), rim: rim * (0.2 + 0.95 * fbm(x * 0.03, s * 0.03 + 7)) };
}

function foldAt(x, s) {
  let crack = 0, shade = 0;
  const one = (across, along, seed) => {
    const wob = (noise(along * 0.045, seed) - 0.5) * 3 + (noise(along * 0.3, seed + 3) - 0.5) * 1.4;
    const q = across + wob;
    if (Math.abs(q) > 14) return;
    const str = smooth(0.18, 0.75, fbm(along * 0.03, seed + 11));
    const w = 0.7 + 3.4 * str * noise(along * 0.11, seed + 5);
    const flake = smooth(0.42, 0.75, fbm(x * 0.32, s * 0.32));
    crack = Math.max(crack, (1 - smooth(w * 0.3, w, Math.abs(q))) * (0.35 + 0.65 * str));
    crack = Math.max(crack, flake * (1 - smooth(1, 4 + 6 * str, Math.abs(q))) * str);
    shade = Math.max(shade, Math.exp(-Math.pow((q - 5) / 4, 2)));
  };
  one(x - 230, s, 1.7);
  one(s - 305, x, 8.2);
  return { crack, shade };
}

function makeTexture() {
  const print = drawPrint().getContext("2d").getImageData(0, 0, FW, TEX).data;
  const data = new Uint8Array(TEX * TEX * 4);
  const paper = [172, 148, 102], bleach = [188, 176, 142], brown = [110, 76, 38], deep = [84, 55, 28], fibre = [198, 187, 156];

  const put = (px, py, c, a) => {
    const i = (py * TEX + px) * 4;
    data[i] = clamp(c[0], 0, 255); data[i + 1] = clamp(c[1], 0, 255); data[i + 2] = clamp(c[2], 0, 255); data[i + 3] = a;
  };

  for (let py = 0; py < TEX; py++) {
    const s = (py + 0.5) / TEX * H;
    for (let px = 0; px < TEX; px++) {
      const back = px >= BX - 2;
      // sheet coordinates of this texel, as seen from the front
      const x = back ? W - clamp((px + 0.5 - BX) / BW) * W : (px + 0.5) / FW * W;
      const d = edgeDist(x, s);
      const c = paper.slice();
      if (back) mix(c, [150, 128, 88], 0.35);

      // slow unevenness
      const soft = (fbm(x * 0.014 + (back ? 31 : 0), s * 0.014) - 0.5);
      c[0] += soft * 26; c[1] += soft * 25; c[2] += soft * 21;

      // sun bleach, upper half of the printed face
      const bl = back ? 0 : 1 - smooth(210, 350, s + (fbm(x * 0.012, s * 0.012 + 4) - 0.5) * 120);
      mix(c, bleach, bl * 0.78);

      const fold = foldAt(x, s);
      // ink
      const ix = back ? Math.floor(x / W * FW) : px;
      const k = (py * FW + clamp(ix, 0, FW - 1)) * 4;
      let a = print[k + 3] / 255;
      if (a > 0) {
        const ink = [print[k], print[k + 1], print[k + 2]];
        if (back) a *= 0.075;  // show-through
        else {
          a *= 0.93 - 0.3 * smooth(0.45, 0.85, fbm(x * 0.03 + 50, s * 0.03));
          a *= 1 - 0.33 * bl;
          a *= 0.93 + 0.07 * noise(px * 0.6, py * 0.6);
          mix(ink, bleach, bl * 0.16);
        }
        mix(c, ink, a);
      }

      // yellowed and browned in from the edges
      const ex = Math.min(x, W - x), ey = Math.min(s, H - s);
      const e = Math.min(ex, ey) + (fbm(x * 0.035, s * 0.035) - 0.5) * 36;
      mix(c, [126, 90, 45], 0.55 * (1 - smooth(-4, 42, e)));

      // water stain
      const st = stainAt(x, s);
      mix(c, brown, st.inside * (back ? 0.34 : 0.36));
      mix(c, deep, clamp(st.rim * (back ? 0.45 : 0.55)));

      // folds rubbed white
      mix(c, [96, 76, 46], fold.shade * 0.14);
      mix(c, fibre, fold.crack * (back ? 0.45 : 0.88) * (1 - st.inside * 0.35));

      // fibres along torn edges, broken up
      if (d < 6 && d > -2) mix(c, fibre, (1 - smooth(0, 1.5 + 4 * noise(x * 0.09, s * 0.09), d)) * 0.55);

      // pin rust beside the torn corners
      for (const [cx, cs] of [[40, 29], [W - 16, 24], [21, H - 20], [W - 15, H - 23]]) {
        const r = Math.hypot(x - cx, s - cs) + (fbm(x * 0.2, s * 0.2) - 0.5) * 9;
        if (r < 14) mix(c, [112, 72, 42], (1 - smooth(3, 13, r)) * 0.6);
      }

      // fine grain
      const gr = (noise(px * 0.6, py * 0.6) - 0.5) * 17 + (hash(px, py) - 0.5) * 7;
      c[0] += gr; c[1] += gr; c[2] += gr * 0.9;

      put(px, py, c, Math.round(clamp(d / 1.2 + 0.5) * 255));
    }
  }

  // a pencil note on the back, on what is now the outside of the roll
  const note = document.createElement("canvas");
  note.width = BW; note.height = TEX;
  const g = note.getContext("2d", { willReadFrequently: true });
  g.setTransform(BW / W, 0, 0, TEX / H, 0, 0);
  g.translate(318, 528); g.rotate(-0.05);
  g.fillStyle = "#4a443c"; g.textAlign = "center";
  g.font = 'italic 21px "Bradley Hand", "Segoe Print", cursive';
  g.fillText("Mill Lane gate", 0, 0);
  g.font = 'italic 17px "Bradley Hand", "Segoe Print", cursive';
  g.fillText("put up Friday", 10, 22);
  const nd = g.getImageData(0, 0, BW, TEX).data;
  for (let py = 0; py < TEX; py++) for (let px = 0; px < BW; px++) {
    const a = nd[(py * BW + px) * 4 + 3] / 255 * 0.6;
    if (!a) continue;
    const i = (py * TEX + BX + px) * 4;
    for (let j = 0; j < 3; j++) data[i + j] += (nd[(py * BW + px) * 4 + j] - data[i + j]) * a;
  }

  const tex = new THREE.DataTexture(data, TEX, TEX, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/* ---------- the sheet ---------- */
function buildSheet() {
  const up = new THREE.Vector3(0, 1, 0);
  // v(x, s, height in mm, where it sits on the sheet if it has moved)
  const v = (x, s, y = 0, at) => ({
    u: at ? at[0] : x, t: at ? at[1] : s,
    p: new THREE.Vector3((x - W / 2) / 1000, y / 1000, (s - 240) / 1000),
    off: up, n: null,
  });
  const tris = [];                       // [a, b, c, smoothing group]
  const tri = (a, b, c, group = null) => tris.push([a, b, c, group]);
  const quad = (a, b, c, d, group) => { tri(a, b, c, group); tri(a, c, d, group); };

  // fold lines: down the middle (x = 230) and across (s = 305)
  const tl = v(0, 0), tm = v(230, 0, 4);
  const ml = v(0, 305, 4), mm = v(230, 305, 8), mr = v(W, 305, 2.5);
  const bl = v(0, FLAT), bm = v(230, FLAT), br = v(W, FLAT);

  // top left, split along the long tear: the lower lip has lifted
  const lipA = v(TEAR.x0, TEAR.s0, 0.5);
  const lipB = v(TEAR.x0 + 3, TEAR.s0 + 2, 17, [TEAR.x0, TEAR.s0]);
  const tip = v(TEAR.x1, TEAR.s1, 3.5);
  tri(tl, tm, tip); tri(tl, tip, lipA); tri(tm, mm, tip);
  tri(mm, ml, tip); tri(ml, lipB, tip);

  // top right: the corner has lifted
  const a = v(300, 0, 1.5), b = v(W, 180, 1);
  const a2 = v(379, 2, 15, [382, 0]), b2 = v(457, 89, 15, [W, 88]);
  const cor = v(443, 17, 62, [W, 0]);
  tri(tm, a, mm); tri(a, b, mm); tri(b, mr, mm);
  quad(a, a2, b2, b, "corner"); tri(a2, cor, b2, "corner");

  // lower flat half
  quad(ml, mm, bm, bl); quad(mm, mr, br, bm);

  // the roll: a loose spiral, radius 37 easing to 28 mm
  const N = 13, END = H - FLAT;
  const r0 = 36.5, r1 = 28;
  const thMax = END / ((r0 + r1) / 2);
  const rows = [];
  let z = FLAT, y = 0, th = 0;
  for (let i = 1; i <= N; i++) {
    for (let j = 0; j < 20; j++) {
      const dt = thMax / N / 20, mid = th + dt / 2, r = r0 + (r1 - r0) * (mid / thMax);
      z += r * Math.cos(mid) * dt; y += r * Math.sin(mid) * dt; th += dt;
    }
    const s = FLAT + END * i / N;
    const row = [v(0, z, y, [0, s]), v(W, z, y, [W, s])];
    const off = new THREE.Vector3(0, Math.cos(th), -Math.sin(th));
    row.forEach(q => { q.off = off; q.n = off; });
    rows.push(row);
  }
  [bl, bm, br].forEach(q => { q.rollN = up; });
  tri(bl, bm, rows[0][0], "roll"); tri(bm, rows[0][1], rows[0][0], "roll"); tri(bm, br, rows[0][1], "roll");
  for (let i = 0; i < N - 1; i++) quad(rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0], "roll");

  // both faces: the printed side, and the plain back a hair below it
  const pos = [], nor = [], uv = [];
  const faceN = (p, q, r) => new THREE.Vector3().subVectors(q.p, p.p).cross(new THREE.Vector3().subVectors(r.p, p.p));
  // wind every triangle so the printed side faces up where the sheet lies flat
  tris.forEach(T => {
    const [p, q, r] = T;
    if ((q.u - p.u) * (r.t - p.t) - (q.t - p.t) * (r.u - p.u) > 0) { T[1] = r; T[2] = q; }
  });
  const cornerN = new Map();
  tris.filter(T => T[3] === "corner").forEach(([p, q, r]) => {
    const n = faceN(p, q, r);
    [p, q, r].forEach(k => cornerN.set(k, (cornerN.get(k) || new THREE.Vector3()).add(n)));
  });
  for (const [p, q, r, group] of tris) {
    const flat = faceN(p, q, r).normalize();
    const nOf = k => group === "corner" ? cornerN.get(k).clone().normalize()
      : group === "roll" ? (k.n || k.rollN) : flat;
    for (const front of [true, false]) {
      for (const k of front ? [p, q, r] : [p, r, q]) {
        const P = k.p.clone(); if (front) P.addScaledVector(k.off, 0.00025);
        pos.push(P.x, P.y, P.z);
        const n = nOf(k); const sg = front ? 1 : -1;
        nor.push(n.x * sg, n.y * sg, n.z * sg);
        const px = front ? k.u / W * FW : BX + (W - k.u) / W * BW;
        uv.push(px / TEX, k.t / H);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), alphaTest: 0.5, roughness: 0.92, metalness: 0 });
  mat.name = "poster paper";
  const mesh = new THREE.Mesh(buildSheet(), mat);
  mesh.name = "poster";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "poster";
  group.add(mesh);
  return group;
}
