import * as THREE from "three";

// HARBOUR LIGHTS: an invented board game, left in an abandoned house.
// Lid (own mesh, "lid"), tray, folded board and three paper notes. One 1024 texture.

const S = 1024;
const PPM = 880 / 0.395;                 // texture pixels per metre on the lid
const LW = 0.395, LD = 0.262, LH = 0.020; // lid width, depth, skirt height
const LIFT = 0.027, REST = 0.028;

// atlas rectangles: x, y, w, h
const R = {
  top:   [0, 0, 880, 584],
  lf:    [0, 592, 880, 49], lb: [0, 646, 880, 49],
  ll:    [0, 700, 584, 49], lr: [0, 754, 584, 49],
  tf:    [0, 808, 834, 47], ts: [0, 860, 532, 47],
  edge:  [0, 912, 834, 36], back: [0, 954, 420, 68],
  card:  [600, 700, 270, 98],
  rim:   [440, 954, 380, 30],
  noteA: [892, 4, 128, 140], noteB: [892, 150, 128, 140], noteC: [892, 296, 128, 140],
};

// ---------- noise ----------
function hash(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s) => vnoise(x, y, s) * 0.55 + vnoise(x * 2.3, y * 2.3, s + 1) * 0.3 + vnoise(x * 5.1, y * 5.1, s + 2) * 0.15;
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- paint ----------
const TEAL = "#4a7674", SEA = "#3a5f64", CREAM = "#c6bda3", LAND = "#b7ad8e", SAGE = "#7f876c",
  ROCK = "#69655b", BRICK = "#95574a", OCHRE = "#ad9a68", INK = "#2f3d3e", PAPER = "#b9b09a";

function box(g, r, col) { g.fillStyle = col; g.fillRect(r[0] - 3, r[1] - 3, r[2] + 6, r[3] + 6); }

function title(g, text, cx, cy, width, size, col, shade) {
  g.font = `bold ${size}px Georgia, "Times New Roman", serif`;
  g.textAlign = "center"; g.textBaseline = "middle";
  const k = width / g.measureText(text).width;
  g.save(); g.translate(cx, cy); g.scale(k, 1);
  if (shade) { g.fillStyle = shade; g.fillText(text, 3 / k, 4); }
  g.fillStyle = col; g.fillText(text, 0, 0);
  g.restore();
}

function lidArt(g) {
  const [, , W, H] = R.top;
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();

  // lamp beam, very soft
  const lx = 690, ly = 206;
  const beam = g.createLinearGradient(lx, ly, 120, 200);
  beam.addColorStop(0, "rgba(214,204,164,0.55)"); beam.addColorStop(1, "rgba(214,204,164,0)");
  g.fillStyle = beam;
  g.beginPath(); g.moveTo(lx, ly - 6); g.lineTo(90, 150); g.lineTo(90, 262); g.lineTo(lx, ly + 8); g.fill();

  // far shore and the bay
  g.fillStyle = "#57706a";
  g.beginPath(); g.moveTo(0, 290); g.bezierCurveTo(90, 250, 190, 262, 300, 292); g.lineTo(0, 296); g.fill();
  g.fillStyle = SEA; g.fillRect(0, 292, W, H - 292);
  g.strokeStyle = "rgba(198,189,163,0.42)"; g.lineCap = "round";
  for (const [x, y, l, w] of [[318, 326, 74, 5], [420, 352, 46, 4], [356, 398, 96, 6], [520, 322, 40, 3], [470, 440, 58, 5]]) {
    g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 7, x + l, y); g.stroke();
  }

  // the near shore, cream land sweeping round the bay
  g.fillStyle = LAND;
  g.beginPath();
  g.moveTo(0, 352); g.bezierCurveTo(130, 340, 250, 392, 300, 452);
  g.bezierCurveTo(360, 520, 520, 500, 610, 440);
  g.bezierCurveTo(690, 384, 780, 372, W, 388);
  g.lineTo(W, H); g.lineTo(0, H); g.fill();
  g.fillStyle = SAGE;
  g.beginPath(); g.moveTo(0, 540); g.bezierCurveTo(140, 500, 250, 570, 390, H); g.lineTo(0, H); g.fill();
  g.beginPath(); g.moveTo(W, 462); g.bezierCurveTo(780, 470, 720, 545, 640, H); g.lineTo(W, H); g.fill();

  // rocky headland
  g.fillStyle = ROCK;
  g.beginPath(); g.moveTo(574, 462); g.lineTo(622, 386); g.lineTo(660, 370); g.lineTo(690, 342);
  g.lineTo(748, 346); g.lineTo(778, 374); g.lineTo(822, 384); g.lineTo(852, 420); g.bezierCurveTo(770, 436, 660, 428, 574, 462); g.fill();
  g.fillStyle = "rgba(184,174,145,0.35)";
  g.beginPath(); g.moveTo(622, 386); g.lineTo(660, 370); g.lineTo(690, 342); g.lineTo(700, 388); g.lineTo(640, 430); g.fill();

  // lighthouse
  const tower = () => { g.beginPath(); g.moveTo(691, 224); g.lineTo(737, 224); g.lineTo(752, 352); g.lineTo(676, 352); g.closePath(); };
  tower(); g.fillStyle = CREAM; g.fill();
  g.save(); tower(); g.clip();
  g.fillStyle = BRICK; g.fillRect(660, 250, 110, 28); g.fillRect(660, 310, 110, 28);
  g.fillStyle = "rgba(47,61,62,0.22)"; g.fillRect(724, 224, 40, 130);
  g.restore();
  g.fillStyle = INK;
  g.fillRect(682, 214, 64, 11); g.fillRect(694, 186, 40, 30);
  g.fillRect(706, 334, 16, 18); g.beginPath(); g.arc(714, 334, 8, Math.PI, 0); g.fill();
  g.fillStyle = "#cbb977"; g.fillRect(700, 192, 11, 21); g.fillRect(716, 192, 11, 21);
  g.fillStyle = BRICK; g.beginPath(); g.moveTo(686, 188); g.quadraticCurveTo(714, 150, 742, 188); g.fill();
  g.fillStyle = INK; g.fillRect(712, 156, 4, 14);

  // winding path of squares, from the near corner up to the light
  const curve = new THREE.CubicBezierCurve(new THREE.Vector2(96, 510), new THREE.Vector2(270, 330), new THREE.Vector2(285, 540), new THREE.Vector2(442, 530));
  const curve2 = new THREE.CubicBezierCurve(new THREE.Vector2(442, 530), new THREE.Vector2(610, 520), new THREE.Vector2(575, 395), new THREE.Vector2(694, 376));
  const path = new THREE.CurvePath(); path.add(curve); path.add(curve2);
  const n = 17, cols = [CREAM, CREAM, BRICK, CREAM, OCHRE, CREAM, CREAM, TEAL];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), p = path.getPointAt(t), d = path.getTangentAt(t);
    const s = i === 0 ? 52 : 42 - t * 12;
    g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(d.y, d.x));
    g.fillStyle = "rgba(47,61,62,0.55)"; g.fillRect(-s / 2 - 1, -s / 2 + 1, s + 4, s + 3);
    g.fillStyle = i === 0 ? BRICK : cols[i % cols.length] === CREAM ? "#cdc5ac" : cols[i % cols.length];
    g.fillRect(-s / 2, -s / 2, s, s);
    g.restore();
  }
  title(g, "START", 98, 558, 92, 28, INK);

  // title
  title(g, "HARBOUR LIGHTS", W / 2, 88, 734, 82, "#d0c6a8", "rgba(30,48,50,0.75)");
  g.fillStyle = CREAM; g.fillRect(190, 138, 500, 4);
  title(g, "A GAME FOR 2 TO 4", W / 2 - 150, 172, 250, 26, CREAM);
  g.restore();
}

function noteArt(g, r, col, num) {
  const [x, y, w, h] = r;
  box(g, r, col);
  g.strokeStyle = "rgba(47,61,62,0.6)"; g.lineWidth = 5; g.strokeRect(x + 11, y + 11, w - 22, h - 22);
  title(g, num, x + w / 2, y + h * 0.72, num.length * 26, 52, INK);
  g.fillStyle = "rgba(47,61,62,0.5)"; g.fillRect(x + 28, y + 36, w - 56, 6); g.fillRect(x + 40, y + 52, w - 80, 5);
}

// water stain: a field in lid-top pixel space, so it folds over onto the skirt
function stain(X, Y) {
  const d = Math.hypot(X * 0.92, (Y - R.top[3]) * 1.08);
  const r = d / 228 + (fbm(X / 80, Y / 80, 41) - 0.5) * 0.28 + (vnoise(X / 13, Y / 13, 43) - 0.5) * 0.07;
  if (r > 1.06) return 0;
  const body = 0.27 * (1 - smooth(0.95, 1.06, r)) * (0.65 + 0.7 * fbm(X / 34, Y / 34, 47));
  const tide = smooth(0.8, 0.97, r) * (1 - smooth(0.98, 1.05, r)) * (0.18 + 0.4 * vnoise(X / 40, Y / 40, 53));
  const inner = smooth(0.48, 0.58, r) * (1 - smooth(0.58, 0.64, r)) * 0.3 * smooth(0.4, 0.7, vnoise(X / 50, Y / 50, 59));
  return body + tide + inner + 0.16 * (1 - smooth(0.1, 0.55, r));
}

// an old mug ring, faded and broken
function ring(X, Y) {
  const dx = X - 440, dy = Y - 252, d = Math.hypot(dx, dy);
  if (d > 100) return 0;
  const a = Math.atan2(dy, dx), cx = Math.cos(a), cy = Math.sin(a);
  const rad = 76 + (fbm(X / 30, Y / 30, 61) - 0.5) * 7;
  const wid = 3 + 7 * vnoise(cx * 2.2 + 5, cy * 2.2 + 5, 67);
  const str = smooth(0.22, 0.66, vnoise(cx * 1.6 + 9, cy * 1.6 + 9, 71));
  const band = 1 - smooth(wid * 0.35, wid * 1.25, Math.abs(d - rad));
  return band * str * (0.6 + 0.6 * fbm(X / 7, Y / 7, 73)) + 0.08 * (1 - smooth(rad - 14, rad, d));
}

function mix(px, i, c, a) {
  px[i] += (c[0] - px[i]) * a; px[i + 1] += (c[1] - px[i + 1]) * a; px[i + 2] += (c[2] - px[i + 2]) * a;
}

const CARD = [134, 121, 101], WET = [96, 82, 58], GRIME = [88, 80, 66], HAZE = [166, 165, 157];

// per-pixel ageing of one atlas rectangle. edges: [left, right, top, bottom] rub strengths
function age(px, r, o) {
  const [x0, y0, w, h] = r;
  for (let y = -3; y < h + 3; y++) for (let x = -3; x < w + 3; x++) {
    const ax = x0 + x, ay = y0 + y;
    if (ax < 0 || ay < 0 || ax >= S || ay >= S) continue;
    const i = (ay * S + ax) * 4;
    const k = 1 + (vnoise(ax / 1.7, ay / 1.7, 3) - 0.5) * 0.085 + (fbm(ax / 90, ay / 90, 11) - 0.5) * 0.13;
    px[i] *= k; px[i + 1] *= k; px[i + 2] *= k;
    const U = o.unfold ? o.unfold(x, y) : null;
    if (U) {
      const s = stain(U[0], U[1]);
      if (s > 0) mix(px, i, WET, clamp(s) * 0.92);
      const rg = o.top ? ring(U[0], U[1]) : 0;
      if (rg > 0) mix(px, i, [112, 100, 82], clamp(rg) * 0.55);
    }
    if (o.top) {
      // thin dust haze, more toward the back and in the sag
      const hollow = Math.max(0, 1 - Math.hypot((x - w / 2) / (w * 0.42), (y - h / 2) / (h * 0.45)));
      mix(px, i, HAZE, 0.05 + 0.08 * (1 - smooth(0, h * 0.6, y)) + 0.07 * hollow);
    }
    if (o.dirtLow) mix(px, i, GRIME, o.dirtLow * smooth(h * 0.35, h, y) * (0.5 + fbm(ax / 25, ay / 14, 17)));
    if (o.edges) {
      const [eL, eR, eT, eB] = o.edges;
      const dist = [x, w - 1 - x, y, h - 1 - y], str = [eL, eR, eT, eB];
      const corner = Math.min(Math.hypot(dist[0], dist[2]), Math.hypot(dist[1], dist[2]), Math.hypot(dist[0], dist[3]), Math.hypot(dist[1], dist[3]));
      const boost = o.top ? 14 * (1 - smooth(0, 75, corner)) : 4 * (1 - smooth(0, 40, corner));
      let a = 0;
      for (let e = 0; e < 4; e++) {
        if (!str[e]) continue;
        const along = e < 2 ? ay : ax;
        const reach = str[e] * (3 + 15 * Math.pow(fbm(along / 46, e * 7 + y0 / 50, 23), 2) + boost)
          + (fbm(ax / 6, ay / 6, 29) - 0.5) * 9;
        a = Math.max(a, 1 - smooth(reach * 0.45, reach * 1.25 + 1, dist[e]));
      }
      if (a > 0) {
        const t = (vnoise(ax / 3, ay / 3, 31) - 0.5) * 16;
        mix(px, i, [CARD[0] + t, CARD[1] + t, CARD[2] + t], a * (0.72 + 0.28 * vnoise(ax / 11, ay / 11, 37)));
      }
    }
  }
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d", { willReadFrequently: true });
  g.fillStyle = PAPER; g.fillRect(0, 0, S, S);

  box(g, R.top, TEAL);
  lidArt(g);
  for (const k of ["lf", "lb", "ll", "lr"]) box(g, R[k], TEAL);
  for (const k of ["lf", "lb"]) {
    const [x, y, w, h] = R[k];
    title(g, "HARBOUR LIGHTS", x + w * 0.54, y + h * 0.54, 380, 33, CREAM);
  }
  for (const k of ["ll", "lr"]) {
    const [x, y, w, h] = R[k];
    g.fillStyle = CREAM; g.fillRect(x + 60, y + h * 0.66, w - 120, 4);
  }
  for (const k of ["tf", "ts"]) {
    const [, y, , h] = R[k];
    box(g, R[k], "#908671");
    const shade = g.createLinearGradient(0, y, 0, y + h * 0.7);
    shade.addColorStop(0, "rgba(52,46,38,0.45)"); shade.addColorStop(1, "rgba(52,46,38,0)");
    g.fillStyle = shade; g.fillRect(R[k][0], y - 3, R[k][2] + 3, h);
  }
  box(g, R.rim, "#a89e88");

  // folded board: two bound halves seen from the side
  {
    const [x, y, w, h] = R.edge;
    box(g, R.edge, "#bcb298");
    g.fillStyle = "#74453a"; g.fillRect(x - 3, y - 3, w + 6, 11); g.fillRect(x - 3, y + h - 8, w + 6, 11);
    g.fillStyle = "#3d342b"; g.fillRect(x - 3, y + h / 2 - 2, w + 6, 4);
  }
  box(g, R.back, "#74453a");
  box(g, R.card, "#94866f");
  noteArt(g, R.noteA, "#b38272", "10");
  noteArt(g, R.noteB, "#bdb296", "5");
  noteArt(g, R.noteC, "#8e9a7e", "1");

  const img = g.getImageData(0, 0, S, S), px = img.data;
  const H = R.top[3], W = R.top[2];
  age(px, R.top, { top: true, unfold: (x, y) => [x, y], edges: [1, 1, 1, 1] });
  age(px, R.lf, { unfold: (x, y) => [x, H + y], edges: [0.55, 0.55, 0.75, 0.5], dirtLow: 0.12 });
  age(px, R.lb, { unfold: (x, y) => [W - x, -y], edges: [0.55, 0.55, 0.75, 0.5], dirtLow: 0.12 });
  age(px, R.ll, { unfold: (x, y) => [-y, x], edges: [0.55, 0.55, 0.75, 0.5], dirtLow: 0.12 });
  age(px, R.lr, { unfold: (x, y) => [W + y, H - x], edges: [0.55, 0.55, 0.75, 0.5], dirtLow: 0.12 });
  age(px, R.tf, { edges: [0.35, 0.35, 0, 0.45], dirtLow: 0.3 });
  age(px, R.ts, { edges: [0.35, 0.35, 0, 0.45], dirtLow: 0.3 });
  for (const k of ["rim", "edge", "back", "card", "noteA", "noteB", "noteC"]) age(px, R[k], {});
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- geometry ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UV = (r, s, t) => [(r[0] + s * r[2]) / S, 1 - (r[1] + t * r[3]) / S]; // s right, t down

function builder() {
  const pos = [], nor = [], uv = [];
  const tri = (p, t, n) => {
    const flat = n ? null : new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[2], p[0])).normalize();
    for (let i = 0; i < 3; i++) {
      pos.push(p[i].x, p[i].y, p[i].z);
      const m = n ? n[i] : flat;
      nor.push(m.x, m.y, m.z);
      uv.push(t[i][0], t[i][1]);
    }
  };
  return {
    // corners as seen from outside: top-left, top-right, bottom-right, bottom-left
    quad(p, t, n) {
      tri([p[0], p[3], p[2]], [t[0], t[3], t[2]], n && [n[0], n[3], n[2]]);
      tri([p[0], p[2], p[1]], [t[0], t[2], t[1]], n && [n[0], n[2], n[1]]);
    },
    mesh(name, mat) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      const m = new THREE.Mesh(g, mat);
      m.name = name; m.castShadow = m.receiveShadow = true;
      return m;
    },
  };
}
const rect = (r, s0 = 0, s1 = 1, t0 = 0, t1 = 1) => [UV(r, s0, t0), UV(r, s1, t0), UV(r, s1, t1), UV(r, s0, t1)];

function lid(mat) {
  const b = builder();
  const us = [-1, -0.55, 0, 0.55, 1], ws = [-1, -0.4, 0.4, 1];
  const height = (u, w) => REST + LIFT * (u + w + 2) / 4
    - (0.0045 * (1 - u * u) * w * w + 0.004 * (1 - w * w) * u * u + 0.011 * (1 - u * u) * (1 - w * w));
  const P = (u, w) => V(u * LW / 2, height(u, w), w * LD / 2);
  const N = (u, w) => {
    const e = 0.01;
    const dx = (height(u + e, w) - height(u - e, w)) / (e * LW);
    const dz = (height(u, w + e) - height(u, w - e)) / (e * LD);
    return V(-dx, 1, -dz).normalize();
  };
  const T = (u, w) => UV(R.top, (u + 1) / 2, (w + 1) / 2);
  for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < ws.length - 1; j++) {
    const c = [[us[i], ws[j]], [us[i + 1], ws[j]], [us[i + 1], ws[j + 1]], [us[i], ws[j + 1]]];
    b.quad(c.map((q) => P(...q)), c.map((q) => T(...q)), c.map((q) => N(...q)));
  }

  // the split front-left corner: the front skirt has swung out on its top fold
  const flap = (u) => (u === -1 ? V(-0.005, 0.0055, 0.019) : u === -0.55 ? V(0, 0.0014, 0.0075) : V(0, 0, 0));
  const torn = (u) => (u === -1 ? V(-0.002, -0.0085, 0.008) : u === -0.55 ? V(0, -0.0026, 0.0025) : V(0, 0, 0));
  const high = (u, w) => (w === 1 ? P(u, w).add(torn(u)) : P(u, w));
  const low = (u, w) => { const p = P(u, w); p.y -= LH; if (w === 1) p.add(flap(u)); return p; };
  const foot = (u, w) => (u === -1 && w === 1 ? V(-LW / 2 - 0.004, height(u, w) - LH, LD / 2) : V(u * LW / 2, height(u, w) - LH, w * LD / 2));

  // skirt: list of points running left to right as seen from outside
  const wall = (r, pts, frac) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, c] = [pts[i], pts[i + 1]];
      const side = r === R.ll || r === R.lr; // the end walls stay on the corner when the front one tears away
      b.quad([side ? P(...a) : high(...a), side ? P(...c) : high(...c), side ? foot(...c) : low(...c), side ? foot(...a) : low(...a)], rect(r, frac(a), frac(c)));
    }
  };
  wall(R.lf, us.map((u) => [u, 1]), ([u]) => (u + 1) / 2);
  wall(R.lb, [...us].reverse().map((u) => [u, -1]), ([u]) => (1 - u) / 2);
  wall(R.lr, [...ws].reverse().map((w) => [1, w]), ([, w]) => (1 - w) / 2);
  wall(R.ll, ws.map((w) => [-1, w]), ([, w]) => (w + 1) / 2);

  // the card's thickness and grey inside, only where the split shows it
  const d = V(0.0002, -0.0007, -0.0018);
  const inner = (p) => p.clone().add(d);
  for (let i = 0; i < 2; i++) {
    const a = us[i], c = us[i + 1];
    const tl = high(a, 1), tr = high(c, 1), br = low(c, 1), bl = low(a, 1);
    b.quad([inner(tl), inner(bl), inner(br), inner(tr)], rect(R.card, 0.1, 0.9));
    b.quad([bl, br, inner(br), inner(bl)], rect(R.card, 0, 1, 0, 0.2));
  }
  b.quad([inner(high(-1, 1)), high(-1, 1), low(-1, 1), inner(low(-1, 1))], rect(R.card, 0, 0.1));

  // and the inside of the end wall it tore away from
  const in2 = (p) => p.clone().add(V(0.0016, -0.0005, -0.0003));
  b.quad([in2(P(-1, 0.4)), in2(foot(-1, 0.4)), in2(foot(-1, 1)), in2(P(-1, 1))], rect(R.card, 0.1, 0.9));

  const m = b.mesh("lid", mat);
  m.rotation.y = THREE.MathUtils.degToRad(-3);
  return m;
}

function tray(mat) {
  const b = builder();
  const ox = 0.187, oz = 0.119, ix = 0.183, iz = 0.115, h = 0.021, f = 0.003;
  const ring = (x, z, y) => [V(-x, y, -z), V(x, y, -z), V(x, y, z), V(-x, y, z)]; // bl, br, fr, fl
  const o = ring(ox, oz, h), o0 = ring(ox, oz, 0), i = ring(ix, iz, h), i0 = ring(ix, iz, f);
  const sides = [[3, 2, R.tf], [1, 0, R.tf], [2, 1, R.ts], [0, 3, R.ts]];
  for (const [a, c, r] of sides) {
    b.quad([o[a], o[c], o0[c], o0[a]], rect(r));
    b.quad([o[a], i[a], i[c], o[c]].reverse(), rect(R.rim));
    b.quad([i[c], i[a], i0[a], i0[c]], rect(R.card));
  }
  b.quad([i0[0], i0[1], i0[2], i0[3]], rect(R.card));
  b.quad([o0[3], o0[2], o0[1], o0[0]], rect(R.card));
  return b.mesh("tray", mat);
}

// folded board, askew: its near right corner rides over the rim and props the lid
const BT = 0.012;
const BQ = [[-0.178, -0.113], [0.178, -0.114], [0.189, 0.127], [-0.172, 0.112]]; // bl, br, fr, fl
const boardLow = (x, z) => 0.003 + 0.0185 * ((x + 0.178) / 0.366 + (z + 0.114) / 0.240) / 2;

function board(mat) {
  const b = builder();
  const t = BQ.map(([x, z]) => V(x, boardLow(x, z) + BT, z)), l = BQ.map(([x, z]) => V(x, boardLow(x, z), z));
  b.quad([t[0], t[1], t[2], t[3]], rect(R.back));
  b.quad([l[3], l[2], l[1], l[0]], rect(R.back));
  for (const [a, d, s] of [[3, 2, 1], [1, 0, 1], [2, 1, 0.64], [0, 3, 0.64]])
    b.quad([t[a], t[d], l[d], l[a]], rect(R.edge, 0, s));
  return b.mesh("board", mat);
}

function notes(mat) {
  const b = builder();
  // each strip: three cross-lines [left, right], from inside the box to the hanging end
  const strip = (r, rows) => {
    for (let i = 0; i < 2; i++) {
      const t0 = i === 0 ? 0 : 0.5, t1 = i === 0 ? 0.5 : 1;
      b.quad([rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0]], rect(r, 0, 1, t0, t1));
    }
  };
  const on = (x, z, up = 0.0008) => V(x, boardLow(x, z) + BT + up, z);
  strip(R.noteA, [
    [on(0.062, 0.084), on(0.112, 0.078)],
    [on(0.072, 0.1215), on(0.122, 0.1225)],
    [V(0.089, 0.0125, 0.1340), V(0.133, 0.0195, 0.1336)],
  ]);
  strip(R.noteB, [
    [on(0.108, 0.076, 0.0018), on(0.154, 0.084, 0.0018)],
    [on(0.109, 0.1245, 0.0024), on(0.157, 0.1265, 0.0024)],
    [V(0.106, 0.0215, 0.1366), V(0.150, 0.0140, 0.1385)],
  ]);
  strip(R.noteC, [ // out of the right side
    [on(0.140, 0.066), on(0.147, 0.022)],
    [on(0.1865, 0.062, 0.0012), on(0.1850, 0.018, 0.0012)],
    [V(0.1945, 0.0125, 0.074), V(0.1920, 0.0195, 0.030)],
  ]);
  return b.mesh("notes", mat);
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.86, metalness: 0, side: THREE.DoubleSide });
  const g = new THREE.Group();
  g.name = "board game box";
  g.add(tray(mat), board(mat), notes(mat), lid(mat));
  return g;
}
