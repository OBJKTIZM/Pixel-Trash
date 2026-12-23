import * as THREE from "three";

// A loose handful of burnt papers: six bent sheet pieces, one atlas, cutout edges.

const TEX = 512;
const PX = 1.6; // texture pixels per millimetre

// ---------- noise ----------
const hash = (x, y, s) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const noise = (x, y, s) => { // -1..1
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const p = hash(i, j, s), q = hash(i + 1, j, s), r = hash(i, j + 1, s), t = hash(i + 1, j + 1, s);
  return ((p + (q - p) * a) * (1 - b) + (r + (t - r) * a) * b) * 2 - 1;
};
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

// ---------- the six pieces ----------
// Sizes in mm. a runs across the page, b down the page. "edge" lists the outline as
// [a, b, factory], where factory = 1 means the segment that STARTS here is a cut paper edge.
// curl: [dirA, dirB, start, radius]: paper beyond a*dirA + b*dirB = start bends upward.
const SHEETS = [
  { // bottom page, flat on the ground
    name: "page", w: 160, d: 125, at: [0, 0], at3: [30, 24], yaw: 0.14,
    cols: [0, 55, 112, 138, 160], rows: [0, 62, 125],
    base: (a, b) => (a === 0 && b === 0 ? 0 : 1.2),
    curls: [[1, 0, 122, 34]],
    edge: [[2, 2, 1], [104, 2, 0], [118, 17, 0], [140, 20, 0], [157, 46, 0], [146, 70, 0], [156, 98, 0],
      [133, 122, 0], [96, 112, 0], [70, 123, 1], [2, 123, 1]],
    holes: [],
  },
  { // right-hand piece with one end curled high
    name: "curl", w: 130, d: 100, at: [260, 0], at3: [44, -28], yaw: -0.30,
    cols: [0, 40, 72, 87, 102, 116, 130], rows: [0, 50, 100],
    base: (a, b) => 6.5 - 3.5 * clamp01((a - 30) / 50),
    curls: [[1, 0, 76, 22]],
    edge: [[6, 14, 0], [30, 3, 1], [118, 3, 0], [129, 17, 0], [117, 36, 0], [128, 55, 0], [121, 75, 0], [112, 84, 0], [103, 97, 0], [72, 88, 0],
      [44, 96, 0], [24, 78, 0], [3, 66, 0], [14, 42, 0]],
    holes: [],
  },
  { // back-left ledger leaf, folded once
    name: "ledger", w: 125, d: 95, at: [0, 204], at3: [-40, -42], yaw: 0.30,
    cols: [0, 50, 88, 125], rows: [0, 12, 24, 56, 95],
    base: (a, b) => 1.0 + 2.2 * clamp01((a - 28) / 60) + 1.4 * clamp01((b - 46) / 49),
    curls: [[0, -1, -26, 23]],
    edge: [[3, 3, 1], [92, 3, 0], [101, 20, 0], [122, 29, 0], [112, 51, 0], [120, 74, 0], [101, 92, 0],
      [70, 82, 0], [48, 93, 1], [3, 93, 1]],
    holes: [],
  },
  { // wholly ash
    name: "ash", w: 105, d: 90, at: [0, 360], at3: [-62, 42], yaw: -0.24, ash: true,
    cols: [0, 35, 70, 105], rows: [0, 30, 60, 90],
    base: (a, b) => {
      const k = [[0.5, 5.0, 3.0, 5.0], [3.0, 7.0, 5.0, 6.0], [1.0, 6.0, 6.0, 4.0], [1.5, 0.3, 3.0, 2.0]];
      const i = Math.min(2, Math.floor(a / 35)), j = Math.min(2, Math.floor(b / 30));
      const u = clamp01(a / 35 - i), v = clamp01(b / 30 - j);
      return (k[j][i] * (1 - u) + k[j][i + 1] * u) * (1 - v) + (k[j + 1][i] * (1 - u) + k[j + 1][i + 1] * u) * v + 0.8;
    },
    curls: [[-0.8, -0.6, -34, 20]],
    edge: [[14, 12, 0], [36, 3, 0], [52, 14, 0], [76, 6, 0], [101, 24, 0], [89, 44, 0], [102, 64, 0],
      [78, 70, 0], [66, 87, 0], [42, 76, 0], [18, 84, 0], [12, 60, 0], [3, 47, 0], [17, 32, 0]],
    holes: [],
  },
  { // top piece, burnt through twice
    name: "holed", w: 135, d: 100, at: [262, 164], at3: [-4, 6], yaw: -0.14,
    cols: [0, 34, 70, 92, 106, 120, 135], rows: [0, 52, 100],
    base: (a, b) => 10 + 3 * clamp01((a - 20) / 70) - 3 * clamp01((b - 52) / 48),
    curls: [[1, 0, 92, 24]],
    edge: [[5, 20, 0], [26, 4, 0], [58, 12, 0], [82, 3, 1], [112, 3, 0], [130, 19, 0], [119, 36, 0], [133, 53, 0], [124, 66, 0], [129, 82, 0], [114, 76, 0],
      [96, 97, 1], [6, 97, 1], [6, 62, 0], [16, 46, 0]],
    holes: [[36, 66, 15, 12.5], [82, 48, 10, 11]],
  },
  { // small scrap rolled up by the heat
    name: "roll", w: 82, d: 56, at: [285, 360], at3: [66, 58], yaw: 0.62,
    cols: [0, 24, 35, 46, 57, 69, 82], rows: [0, 56],
    base: (a, b) => 1.6 + 3.5 * clamp01((30 - a) / 30),
    curls: [[1, 0, 24, 15.5]],
    edge: [[3, 10, 0], [22, 3, 1], [78, 3, 0], [70, 19, 0], [80, 34, 0], [72, 53, 1], [20, 53, 0], [10, 38, 0]],
    holes: [],
  },
];

// ---------- print (invented) ----------
function printSheet(g, s) {
  g.save();
  g.translate(s.at[0], s.at[1]);
  g.scale(PX, PX);
  g.fillStyle = "#000";
  g.strokeStyle = "#000";
  const WORDS = ["the", "of", "water", "north", "road", "ration", "and", "shall", "be", "held", "at", "dusk", "all",
    "ward", "seven", "notice", "stores", "to", "no", "open", "until", "bread", "council", "by", "order", "east"];
  let k = s.w;
  const word = () => WORDS[Math.floor(hash(k++, 7, 91) * WORDS.length)];
  const column = (x, y, width, lines, size, lead) => {
    g.font = `${size}px Georgia, serif`;
    g.textBaseline = "alphabetic";
    for (let l = 0; l < lines; l++) {
      let line = word();
      const max = l % 6 === 5 ? width * 0.55 : width;
      for (;;) {
        const next = line + " " + word();
        if (g.measureText(next).width > max) break;
        line = next;
      }
      g.fillText(line, x, y + l * lead);
    }
  };
  if (s.name === "page") {
    g.globalAlpha = 0.92;
    g.font = "bold 14px Georgia, serif";
    g.fillText("EVENING NOTICE", 13, 27);
    g.fillRect(13, 31, 110, 1.4);
    g.globalAlpha = 0.75;
    column(13, 42, 52, 9, 6, 7.4);
    column(72, 42, 56, 9, 6, 7.4);
  } else if (s.name === "curl") {
    g.globalAlpha = 0.85;
    g.font = "bold 10.5px Georgia, serif";
    g.fillText("STORES LIST", 22, 20);
    g.globalAlpha = 0.72;
    column(20, 32, 60, 8, 6, 7.6);
  } else if (s.name === "ledger") {
    g.globalAlpha = 0.5;
    for (let y = 17; y < 92; y += 9.5) g.fillRect(0, y, s.w, 0.9);
    g.globalAlpha = 0.4;
    g.fillRect(30, 0, 0.9, s.d);
    g.fillRect(82, 0, 0.9, s.d);
    g.globalAlpha = 0.65;
    g.font = "italic 7px Georgia, serif";
    for (let l = 0; l < 6; l++) {
      g.fillText(word() + " " + word(), 34, 24.5 + l * 9.5);
      g.fillText(String(3 + Math.floor(hash(l, 3, 5) * 40)), 87, 24.5 + l * 9.5);
    }
  } else if (s.name === "holed") {
    g.globalAlpha = 0.9;
    g.font = "bold 13px Georgia, serif";
    g.fillText("WARD SEVEN", 18, 24);
    g.globalAlpha = 0.75;
    column(18, 36, 82, 7, 6.4, 8);
  } else if (s.name === "ash") {
    g.globalAlpha = 0.8;
    column(16, 24, 72, 7, 6.5, 8.5);
  } else {
    g.globalAlpha = 0.45;
    for (let y = 14; y < 50; y += 9) g.fillRect(8, y, 62, 1);
  }
  g.restore();
}

// ---------- outline distance ----------
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = clamp01(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy));
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}
function outline(s, a, b) {
  let burnt = 1e9, cut = 1e9, inside = false;
  const e = s.edge;
  for (let i = 0; i < e.length; i++) {
    const [ax, ay, f] = e[i], [bx, by] = e[(i + 1) % e.length];
    const d = segDist(a, b, ax, ay, bx, by);
    if (f) cut = Math.min(cut, d); else burnt = Math.min(burnt, d);
    if ((ay > b) !== (by > b) && a < ax + ((b - ay) / (by - ay)) * (bx - ax)) inside = !inside;
  }
  return { burnt, cut, inside };
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d", { willReadFrequently: true });
  for (const s of SHEETS) printSheet(g, s);
  const ink = g.getImageData(0, 0, TEX, TEX).data.slice();
  g.clearRect(0, 0, TEX, TEX);
  const img = g.createImageData(TEX, TEX);
  const out = img.data;

  SHEETS.forEach((s, n) => {
    const W = Math.ceil(s.w * PX), H = Math.ceil(s.d * PX);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const a = (x + 0.5) / PX, b = (y + 0.5) / PX;
        const X = s.at[0] + x, Y = s.at[1] + y;
        if (X >= TEX || Y >= TEX) continue;
        const o = outline(s, a, b);
        // ragged bites on burnt edges, crisp cut edges
        const bite = 3.2 * noise(a / 13, b / 13, 11 + n) + 1.6 * noise(a / 4.5, b / 4.5, 23 + n) + 0.7 * noise(a / 1.8, b / 1.8, 37);
        const cutSd = o.inside ? o.cut : -o.cut;
        let burnSd = (o.inside ? 1 : -1) * o.burnt + bite;
        if (o.cut < o.burnt) burnSd = o.inside ? Math.max(o.burnt + bite, 0.01) : -1;
        for (const [ha, hb, ra, rb] of s.holes) {
          const q = Math.hypot((a - ha) / ra, (b - hb) / rb);
          burnSd = Math.min(burnSd, (q - 1) * Math.min(ra, rb) + 0.85 * bite);
        }
        const solid = burnSd > 0 && (o.inside || o.burnt < o.cut) && (cutSd > 0 || o.burnt < o.cut);

        const grain = (hash(X >> 1, Y >> 1, 3) - 0.5) * 9 + (hash(X, Y, 4) - 0.5) * 6;
        const slow = 7 * noise(a / 38, b / 38, 51 + n) + 4 * noise(a / 15, b / 15, 61 + n);
        const inkA = ink[(Y * TEX + X) * 4 + 3] / 255;
        let col;
        if (s.ash) {
          col = [50, 47, 45];
          col = mix(col, [33, 30, 28], smooth(-0.1, 0.6, noise(a / 27, b / 27, 71)));
          col = mix(col, [86, 82, 77], smooth(0.1, 0.75, noise(a / 20, b / 20, 72)) * 0.7);
          col = mix(col, [104, 99, 93], inkA * 0.45); // ghost of the print
          const rim = 1 - smooth(1, 9 + 6 * noise(a / 17, b / 17, 73), burnSd);
          col = mix(col, [150, 145, 135], rim * smooth(-0.45, 0.45, noise(a / 14, b / 14, 74) + 0.35 * noise(a / 4, b / 4, 75)));
          col = col.map((v) => v + grain * 0.8 + slow * 0.5);
        } else {
          const tone = [0, -6, -12, 0, 3, -9][n];
          col = [181 + tone, 170 + tone, 141 + tone];
          col = col.map((v, i) => v + grain + slow * (i === 2 ? 1.25 : 1));
          col = mix(col, [52, 41, 31], inkA * 0.92);
          // scorch: tan halo, brown band, thin black edge, all of uneven width
          const wide = Math.max(3.5, 9.5 + 8 * noise(a / 27, b / 27, 81 + n) + 3 * noise(a / 7, b / 7, 82));
          const black = Math.max(1.1, 2.8 + 2.4 * noise(a / 16, b / 16, 83 + n) + 0.8 * noise(a / 3, b / 3, 84));
          const d = burnSd + 1.4 * noise(a / 3.2, b / 3.2, 85);
          col = mix(col, [137, 116, 82], (1 - smooth(black + wide * 0.35, black + wide * 1.25, d)) * 0.85);
          col = mix(col, [92, 68, 46], 1 - smooth(black + wide * 0.1, black + wide * 0.75, d));
          col = mix(col, [49, 35, 25], 1 - smooth(black * 0.8, black + wide * 0.34, d));
          col = mix(col, [27, 23, 20], 1 - smooth(black * 0.6, black + 1.8, d));
          const ashy = smooth(0.15, 0.7, noise(a / 11, b / 11, 86 + n));
          col = mix(col, [104, 98, 90], (1 - smooth(0.4, 2.4, burnSd)) * ashy * 0.75);
        }
        const i = (Y * TEX + X) * 4;
        out[i] = col[0]; out[i + 1] = col[1]; out[i + 2] = col[2];
        out[i + 3] = solid ? 255 : 0;
      }
    }
  });
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- geometry ----------
// Point on a sheet in world millimetres.
function place(s, a, b) {
  let pa = a, pb = b, y = s.base(a, b);
  for (const [dx, dz, start, R] of s.curls) {
    const t = a * dx + b * dz - start;
    if (t <= 0) continue;
    const phi = t / R;
    pa += dx * (R * Math.sin(phi) - t);
    pb += dz * (R * Math.sin(phi) - t);
    y += R * (1 - Math.cos(phi));
  }
  const x = pa - s.w / 2, z = pb - s.d / 2;
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw);
  return [s.at3[0] + x * c + z * n, y, s.at3[1] - x * n + z * c];
}
function sheetGeometry(s) {
  const pos = [], uv = [], idx = [];
  const nc = s.cols.length;
  for (const b of s.rows) {
    for (const a of s.cols) {
      const p = place(s, a, b);
      pos.push(p[0] / 1000, p[1] / 1000, p[2] / 1000);
      uv.push((s.at[0] + a * PX) / TEX, 1 - (s.at[1] + b * PX) / TEX);
    }
  }
  for (let j = 0; j < s.rows.length - 1; j++) {
    for (let i = 0; i < nc - 1; i++) {
      const p = j * nc + i, q = p + 1, r = p + nc, t = r + 1;
      // split along the diagonal that bends least
      const at = (v) => new THREE.Vector3().fromArray(pos, v * 3);
      if (at(p).distanceTo(at(t)) < at(q).distanceTo(at(r))) idx.push(p, r, t, p, t, q);
      else idx.push(p, r, q, q, r, t);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({
    map: makeTexture(), roughness: 0.95, metalness: 0,
    side: THREE.DoubleSide, alphaTest: 0.5,
  });
  const group = new THREE.Group();
  group.name = "charred paper scraps";

  const parts = SHEETS.map(sheetGeometry);
  const pos = [], nor = [], uv = [], idx = [];
  let base = 0;
  for (const g of parts) {
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
    uv.push(...g.attributes.uv.array);
    for (const i of g.index.array) idx.push(i + base);
    base += g.attributes.position.count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = "papers";
  group.add(mesh);
  return group;
}
