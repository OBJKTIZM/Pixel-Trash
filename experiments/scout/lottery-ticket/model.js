import * as THREE from "three";

// A scratch-off ticket, "MAGPIE GOLD". Paper coordinates are millimetres:
// x from the left edge, y down from the top edge, as seen from the printed side.
const W = 102, H = 152;
const CREASE = 92;                 // the fold across the card
const TIP = 59;                    // where the tear along the fold dies out
const EAR = { bx: 27, ly: 129 };   // bent bottom-left corner: its fold meets bottom and left edges

const TW = 256, TH = 512;          // one face in the atlas: front left, back right
const GOLD = "#b39a58", GREEN = "#4c6350", DEEP = "#34463a", CREAM = "#cfc4a0";
const PALEGOLD = "#cdb877", SILVER = "#999b97", STOCK = "#bbb194";

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

function text(g, str, x, y, size, o = {}) {
  g.save();
  g.translate(x, y);
  g.scale(size / 100, size / 100);
  g.font = `${o.weight || "bold"} 100px ${o.font || "Arial, Helvetica, sans-serif"}`;
  g.textAlign = o.align || "center";
  g.textBaseline = "middle";
  const max = o.width ? (o.width * 100) / size : undefined;
  if (o.shadow) { g.fillStyle = o.shadow; g.fillText(str, 4, 5, max); }
  g.fillStyle = o.color || DEEP;
  g.fillText(str, 0, 0, max);
  g.restore();
}

function box(g, x, y, w, h, fill, r = 0) {
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

// small print: a line of word-like bars
function greek(g, R, x, y, w, h = 0.9, color = "rgba(52,62,48,0.55)") {
  g.fillStyle = color;
  let at = x;
  while (at < x + w - 1.5) {
    const len = Math.min(1.4 + R() * 5, x + w - at);
    g.fillRect(at, y + (R() - 0.5) * 0.15, len, h * (0.8 + R() * 0.35));
    at += len + 0.9;
  }
}

function barcode(g, R, x, y, w, h) {
  g.fillStyle = "#2d3128";
  let at = x;
  while (at < x + w) {
    const bar = 0.45 + Math.floor(R() * 3) * 0.4;
    g.fillRect(at, y, Math.min(bar, x + w - at), h);
    at += bar + 0.55 + (R() < 0.3 ? 0.45 : 0);
  }
}

function dab(g, x, y, r, rgb, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

function symbol(g, kind, x, y) {
  g.save();
  g.translate(x, y);
  g.fillStyle = kind === "bell" || kind === "horseshoe" ? "#7c4a35" : DEEP;
  g.strokeStyle = g.fillStyle;
  g.beginPath();
  if (kind === "clover") {
    for (const [dx, dy] of [[-2.6, -2.2], [2.6, -2.2], [-2.6, 2.2], [2.6, 2.2]]) {
      g.moveTo(dx + 2.7, dy);
      g.arc(dx, dy, 2.7, 0, 7);
    }
    g.fill();
    g.fillRect(-0.7, 2, 1.4, 4.6);
  } else if (kind === "star") {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 2.6 : 6;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r + 0.4);
    }
    g.fill();
  } else if (kind === "bell") {
    g.moveTo(-5.6, 3.4);
    g.quadraticCurveTo(-3.4, 2, -3.4, -1.4);
    g.quadraticCurveTo(-3.2, -5.4, 0, -5.4);
    g.quadraticCurveTo(3.2, -5.4, 3.4, -1.4);
    g.quadraticCurveTo(3.4, 2, 5.6, 3.4);
    g.fill();
    g.beginPath();
    g.arc(0, 4.8, 1.4, 0, 7);
    g.fill();
  } else if (kind === "horseshoe") {
    g.lineWidth = 2.6;
    g.arc(0, -0.4, 4, Math.PI * 0.8, Math.PI * 2.2);
    g.stroke();
  } else if (kind === "coin") {
    g.arc(0, 0, 5.4, 0, 7);
    g.fillStyle = "#8d7535";
    g.fill();
    text(g, "M", 0, 0.3, 6.6, { color: CREAM });
  }
  g.restore();
}

// one scratch panel; "left" is how it was scratched: full, half or none
function panel(g, R, x, y, w, h, kind, prize, left) {
  box(g, x, y, w, h, CREAM, 1.2);
  symbol(g, kind, x + w / 2, y + h * 0.42);
  text(g, prize, x + w / 2, y + h - 2.6, 3.6);

  const k = 6;
  const c = canvas(w * k, h * k), s = c.getContext("2d");
  s.scale(k, k);
  box(s, 0, 0, w, h, SILVER, 1.2);
  s.save();
  s.beginPath(); s.rect(0, 0, w, h); s.clip();
  for (let i = -h; i < w; i += 3.2) {   // printed security stripes on the coating
    s.strokeStyle = "rgba(92,96,88,0.28)";
    s.lineWidth = 1;
    s.beginPath(); s.moveTo(i, h); s.lineTo(i + h, 0); s.stroke();
  }
  s.restore();
  text(s, "SCRATCH", w / 2, h / 2, 3.4, { color: "rgba(62,68,60,0.75)" });

  if (left !== "none") {
    s.globalCompositeOperation = "destination-out";
    s.fillStyle = "#000";
    const reach = left === "half" ? 0.52 : 1;
    const x0 = 3.6, x1 = w * reach - 3.6;
    // coin strokes: a zigzag of round dabs, ragged where they stop
    const passes = 6;
    const slant = (R() - 0.5) * 3;
    for (let p = 0; p < passes; p++) {
      const yy = 3.4 + ((h - 6.8) * p) / (passes - 1);
      const a = x0 + (R() - 0.5) * 2.4, b = x1 + (R() - 0.5) * (left === "half" ? 6 : 2.4);
      for (let t = 0; t <= 1; t += 0.04) {
        s.beginPath();
        s.arc(a + (b - a) * t, yy + (t - 0.5) * slant + (R() - 0.5) * 1.1, 1.55 + R() * 0.75, 0, 7);
        s.fill();
      }
    }
    s.globalCompositeOperation = "source-atop";
    for (let i = 0; i < 90; i++) {       // dull, smeared coating that is left
      s.fillStyle = R() < 0.5 ? "rgba(80,80,74,0.25)" : "rgba(205,204,196,0.2)";
      s.fillRect(R() * w, R() * h, 0.5 + R() * 1.6, 0.4 + R() * 0.5);
    }
  }
  g.drawImage(c, x, y, w, h);

  // grey crumbs rubbed into the panel and caught along its lower edge
  const n = left === "none" ? 14 : 75;
  for (let i = 0; i < n; i++) {
    const low = R() < 0.65;
    const px = x + R() * w, py = low ? y + h - 1.6 + R() * 2.6 : y + R() * h;
    if (!low && left === "full" && Math.abs(px - x - w / 2) < 6) continue;
    g.save();
    g.translate(px, py);
    g.rotate(-0.4 + R() * 0.8);
    g.fillStyle = `rgba(${R() < 0.6 ? "72,72,68" : "122,122,114"},${0.55 + R() * 0.45})`;
    g.beginPath();
    g.ellipse(0, 0, 0.35 + R() * R() * 1.3, 0.28 + R() * 0.38, 0, 0, 7);
    g.fill();
    g.restore();
  }
  for (let i = 0; i < (left === "none" ? 1 : 5); i++)
    dab(g, x + R() * w, y + h - R() * 4, 2 + R() * 3, "78,78,72", 0.22);
}

function front(g, R) {
  g.fillStyle = GOLD;
  g.fillRect(0, 0, W, H);

  // heading
  box(g, 5, 5, 92, 37, GREEN, 2);
  g.strokeStyle = PALEGOLD;
  g.lineWidth = 0.7;
  g.strokeRect(7, 7, 88, 33);
  text(g, "MAGPIE", 41, 16.5, 15, { color: PALEGOLD, width: 62, shadow: DEEP });
  text(g, "GOLD", 41, 31, 18, { color: PALEGOLD, width: 62, shadow: DEEP });
  g.fillStyle = PALEGOLD;
  g.beginPath(); g.arc(83, 23.5, 10, 0, 7); g.fill();
  g.strokeStyle = DEEP;
  g.lineWidth = 0.6;
  g.beginPath(); g.arc(83, 23.5, 8.3, 0, 7); g.stroke();
  text(g, "$2", 83, 24, 11, { color: DEEP });

  text(g, "WIN UP TO $7,000", W / 2, 47, 7, { width: 90 });

  // play field: three rows of three
  box(g, 6, 52, 90, 66.5, GREEN, 2);
  const rows = [55, 73.5, 98.5];
  const play = [
    [["clover", "$5", "full"], ["bell", "$20", "full"], ["coin", "$2", "full"]],
    [["star", "$100", "full"], ["clover", "$5", "full"], ["bell", "$500", "none"]],
    [["horseshoe", "$2", "full"], ["clover", "$5", "half"], ["star", "$10", "none"]],
  ];
  play.forEach((row, j) =>
    row.forEach(([kind, prize, left], i) =>
      panel(g, R, 8.5 + i * 29, rows[j], 27, 17.5, kind, prize, left)));

  text(g, "MATCH 3 LIKE SYMBOLS, WIN THAT PRIZE", W / 2, 123, 4, { width: 90 });
  g.fillStyle = "rgba(52,70,58,0.7)";
  g.fillRect(6, 127.5, 90, 0.6);

  box(g, 49, 132, 46, 13, CREAM, 0.8);
  barcode(g, R, 51.5, 133.5, 41, 7.5);
  text(g, "0417  226905  038", 72, 143, 2.8, { weight: "normal" });
  greek(g, R, 8, 133, 33);
  greek(g, R, 8, 136.6, 35);
  greek(g, R, 8, 140.2, 24);
  text(g, "GAME No. 58", 8, 145.5, 3, { align: "left" });
}

function back(g, R) {
  g.fillStyle = STOCK;
  g.fillRect(0, 0, W, H);
  box(g, 0, 7, W, 14, GREEN);
  text(g, "MAGPIE GOLD", W / 2, 14.3, 8.4, { color: PALEGOLD, width: 90 });
  text(g, "HOW TO PLAY", 8, 29, 5.2, { align: "left" });
  g.fillStyle = DEEP;
  g.fillRect(8, 33.5, 86, 0.6);
  [86, 82, 85, 58].forEach((w, i) => greek(g, R, 8, 37 + i * 3.6, w));
  [84, 86, 40].forEach((w, i) => greek(g, R, 8, 55 + i * 3.6, w));

  text(g, "PRIZES AND ODDS", 8, 72, 4.4, { align: "left" });
  g.strokeStyle = "rgba(52,70,58,0.75)";
  g.lineWidth = 0.5;
  g.strokeRect(8, 76, 86, 24);
  g.beginPath(); g.moveTo(51, 76); g.lineTo(51, 100);
  for (let y = 82; y < 100; y += 6) { g.moveTo(8, y); g.lineTo(94, y); }
  g.stroke();
  ["$7,000", "$500", "$20", "$2"].forEach((p, i) => {
    text(g, p, 12, 79.2 + i * 6, 3.4, { align: "left" });
    text(g, ["1 in 240,000", "1 in 4,800", "1 in 60", "1 in 9"][i], 90, 79.2 + i * 6, 3.2,
      { align: "right", weight: "normal" });
  });

  [86, 80, 50].forEach((w, i) => greek(g, R, 8, 105 + i * 3.4, w, 0.75));
  g.fillStyle = DEEP;
  g.fillRect(8, 127, 52, 0.5);
  text(g, "SIGN HERE", 8, 130.5, 2.8, { align: "left" });
  barcode(g, R, 8, 135, 44, 9);
  text(g, "58-0417-226905", 8, 147, 2.8, { align: "left", weight: "normal" });
}

// faded ink, yellowed edges, grime along the fold, paper grain
function age(g, R, mirrored) {
  g.fillStyle = "rgba(188,170,128,0.09)";
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 420; i++) {
    const t = R() * 2 * (W + H);
    const [x, y] = t < W ? [t, 0] : t < W + H ? [W, t - W] : t < 2 * W + H ? [t - W - H, H] : [0, t - 2 * W - H];
    dab(g, x, y, 2 + R() * 6, "122,92,44", 0.09);
  }
  const tipX = mirrored ? W - TIP : TIP, tornX = mirrored ? 0 : W;
  // dirt along the fold: a soft ragged band, heavier at both ends and by the tear
  for (let i = 0; i < 1100; i++) {
    const x = R() * W;
    const nearTear = Math.abs(x - tornX) < Math.abs(tipX - tornX);
    const edge = Math.pow(Math.abs(x / W - 0.5) * 2, 2);
    const clump = 0.5 + 0.5 * Math.sin(x * 0.11 + 1.7) * Math.sin(x * 0.29);
    const spread = 1.6 + 3.2 * clump + (nearTear ? 1.4 : 0) + edge * 2;
    const y = CREASE + (R() + R() + R() - 1.5) * spread * (mirrored ? 0.75 : 1);
    dab(g, x, y, 0.5 + R() * 2.3, R() < 0.7 ? "78,60,36" : "52,46,34",
      (0.07 + 0.11 * clump + 0.05 * edge) * (mirrored ? 0.7 : 1));
  }
  // the bent corner's crease, rubbed pale with a little grime under it
  for (let t = 0; t <= 1; t += 0.025) {
    const x = mirrored ? W - EAR.bx * t : EAR.bx * t, y = EAR.ly + (H - EAR.ly) * t;
    dab(g, x, y, 1.2 + R() * 1.6, "88,68,40", 0.16);
    g.fillStyle = `rgba(232,224,198,${0.25 + R() * 0.45})`;
    g.fillRect(x - 0.5, y - 0.9, 1.1, 0.75);
  }
  // the crease itself: a dark hair with the print rubbed pale beside it
  for (let x = 0; x < W; x += 0.8) {
    g.fillStyle = `rgba(62,48,30,${0.25 + R() * 0.3})`;
    g.fillRect(x, CREASE - 0.25 + (R() - 0.5) * 0.3, 0.9, 0.55);
    if (Math.sin(x * 0.23) + Math.sin(x * 0.61 + 2) + R() > 0.4) {
      g.fillStyle = `rgba(226,218,192,${0.3 + R() * 0.4})`;
      g.fillRect(x, CREASE - 1.05 + (R() - 0.5) * 0.4, 0.9, 0.6);
    }
  }
}

// how far the torn lips have lost paper, at x on the printed side
function tearBite(R) {
  const up = [], down = [];
  for (let x = TIP; x <= W + 1; x += 1.3) {
    const k = Math.min(1, (x - TIP) / 30);
    up.push([x, CREASE - k * (0.2 + R() * 1.7)]);
    down.push([x, CREASE + k * (0.2 + R() * 1.7)]);
  }
  return [...up, ...down.reverse()];
}

// pale card core showing at the torn lips
function tornFibres(g, R, poly, mirrored) {
  for (const [x, y] of poly) {
    g.fillStyle = `rgba(214,200,164,${0.25 + R() * 0.55})`;
    const px = mirrored ? W - x : x;
    const out = y < CREASE ? -1 : 1;
    const k = Math.min(1, (x - TIP) / 14);
    g.beginPath();
    g.ellipse(px, y + out * 0.35, 0.9, (0.2 + R() * 0.4) * k + 0.05, (R() - 0.5) * 0.5, 0, 7);
    g.fill();
  }
}

function cut(g, poly, mirrored) {
  g.save();
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = "#000";
  g.beginPath();
  poly.forEach(([x, y]) => g.lineTo(mirrored ? W - x : x, y));
  g.fill();
  // soft rounded corners
  const r = 4.5;
  for (const [cx, cy, sx, sy] of [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]]) {
    g.beginPath();
    g.moveTo(cx - sx, cy - sy);
    g.lineTo(cx + sx * r, cy - sy);
    g.lineTo(cx + sx * r, cy);
    g.quadraticCurveTo(cx, cy, cx, cy + sy * r);
    g.lineTo(cx - sx, cy + sy * r);
    g.fill();
  }
  g.restore();
}

function grain(c, R) {
  const g = c.getContext("2d");
  const img = g.getImageData(0, 0, c.width, c.height), d = img.data;
  const lattice = (cell) => {
    const n = Math.ceil(512 / cell) + 2;
    const v = Array.from({ length: n * n }, () => R() * 2 - 1);
    return (x, y) => {
      const i = Math.floor(x / cell), j = Math.floor(y / cell);
      let u = x / cell - i, w = y / cell - j;
      u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w);
      const a = v[j * n + i] * (1 - u) + v[j * n + i + 1] * u;
      const b = v[(j + 1) * n + i] * (1 - u) + v[(j + 1) * n + i + 1] * u;
      return a * (1 - w) + b * w;
    };
  };
  const slow = lattice(58), mid = lattice(19), fine = lattice(2);
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      const p = (y * c.width + x) * 4;
      const k = 1 + 0.05 * slow(x, y) + 0.028 * mid(x, y) + 0.045 * fine(x, y) + 0.018 * (R() * 2 - 1);
      d[p] *= k; d[p + 1] *= k; d[p + 2] *= k;
    }
  g.putImageData(img, 0, 0);
}

function paint() {
  const R = rng(58);
  const bite = tearBite(rng(7));
  const atlas = canvas(TW * 2, TH);
  const out = atlas.getContext("2d");
  [front, back].forEach((draw, side) => {
    const face = canvas(TW, TH), g = face.getContext("2d");
    g.scale(TW / W, TH / H);
    draw(g, R);
    age(g, R, side === 1);
    tornFibres(g, R, bite, side === 1);
    grain(face, R);
    cut(g, bite, side === 1);
    out.drawImage(face, side * TW, 0);
  });
  const tex = new THREE.CanvasTexture(atlas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// height of the card's middle surface: two halves meeting in a ridge at the fold
const HEIGHT = { 0: 0, 46: 2.4, [CREASE]: 10, 122: 3.3, [H]: 0 };

function sheet() {
  const P = (x, y, o = {}) => ({
    x, y,                                       // where it is on the paper
    X: x - W / 2 + (o.dx || 0),                 // where it is in the world, mm
    Y: o.h ?? HEIGHT[y],
    Z: y - H / 2 + (o.dz || 0),
  });

  // upper half, from the top edge down to the fold
  const upper = [
    P(0, 0), P(TIP, 0), P(W, 0, { h: 0.6 }),
    P(0, 46), P(TIP, 46, { h: 2.7 }), P(W, 46, { h: 3.4 }),
    P(0, CREASE, { h: 9 }), P(TIP, CREASE), P(W, CREASE, { h: 11.2, dz: -1.1 }),
  ];
  const upperF = [];
  for (const r of [0, 3])
    for (const c of [0, 1]) {
      const a = r + c;
      upperF.push([a, a + 3, a + 4], [a, a + 4, a + 1]);
    }

  // lower half, with the corner cut off along its own fold
  const earA = P(0, EAR.ly, { h: 2.6 });
  const earB = P(EAR.bx, H);
  const lower = [
    P(0, CREASE, { h: 9 }), P(TIP, CREASE), P(W, CREASE, { h: 8.2, dz: 1.2 }),
    P(0, 122), P(TIP, 122), P(W, 122, { h: 2.9 }),
    P(TIP, H), P(W, H),
    earA, earB,
  ];
  const lowerF = [
    [0, 3, 4], [0, 4, 1], [1, 4, 5], [1, 5, 2],
    [3, 8, 4], [8, 9, 4], [9, 6, 4],
    [4, 6, 7], [4, 7, 5],
  ];

  // the bent corner, turned up about the line earA-earB
  const corner = P(0, H);
  const a = new THREE.Vector3(earA.X, earA.Y, earA.Z);
  const axis = new THREE.Vector3(earB.X, earB.Y, earB.Z).sub(a).normalize();
  const v = new THREE.Vector3(corner.X, corner.Y, corner.Z).sub(a);
  v.applyAxisAngle(axis, THREE.MathUtils.degToRad(148));
  if (v.y < 0) v.applyAxisAngle(axis, THREE.MathUtils.degToRad(-296));
  v.add(a);
  const ear = [{ ...earA }, { ...corner, X: v.x, Y: v.y, Z: v.z }, { ...earB }];
  const earF = [[0, 1, 2]];

  return [[upper, upperF], [lower, lowerF], [ear, earF]];
}

function geometry() {
  const pos = [], nor = [], uv = [], index = [];
  const THICK = 0.08;
  for (const [pts, faces] of sheet()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flatMap((p) => [p.X, p.Y, p.Z]), 3));
    g.setIndex(faces.flat());
    g.computeVertexNormals();
    const n = g.getAttribute("normal");
    for (const side of [0, 1]) {
      const base = pos.length / 3;
      pts.forEach((p, i) => {
        const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
        const off = side ? -THICK : 0;
        pos.push((p.X + nx * off) / 1000, (p.Y + ny * off) / 1000, (p.Z + nz * off) / 1000);
        const s = side ? -1 : 1;
        nor.push(nx * s, ny * s, nz * s);
        const u = p.x / W;
        uv.push(side ? 0.5 + (1 - u) * 0.5 : u * 0.5, 1 - p.y / H);
      });
      for (const [i, j, k] of faces)
        index.push(...(side ? [i, k, j] : [i, j, k]).map((q) => q + base));
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(index);
  out.computeBoundingBox();
  out.translate(0, -out.boundingBox.min.y, 0);
  return out;
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({
    map: paint(), roughness: 0.72, metalness: 0, alphaTest: 0.5,
  });
  const mesh = new THREE.Mesh(geometry(), material);
  mesh.name = "ticket";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "lottery ticket";
  group.add(mesh);
  return group;
}
