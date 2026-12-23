import * as THREE from "three";

// A torn top-left corner of a printed page, crumpled once and half flattened.
// Sheet coordinates are millimetres on the flat page: u to the right, v down the page.
const W = 120, H = 85;

// [u, v, height]
const P = [
  [0, 0, 10],      // 0  the square corner, lifted
  [40, 0, 14],     // 1  a fold meets the top edge
  [74, 0, 1],      // 2
  [97, 0, 12],     // 3
  [120, 0, 3],     // 4  torn edge starts
  [108, 17, 6],    // 5
  [101, 19, 7],    // 6  nick
  [89, 36, 13],    // 7
  [69, 46, 2],     // 8
  [59.6, 52.2, 8.5],// 9  mouth of the tear, one lip lifted
  [47, 37, 9],     // 10 tip of the tear
  [57, 54, 3.5],   // 11 other lip, down
  [40, 67, 8],     // 12
  [34, 65, 8.5],   // 13 nick
  [21, 77, 1],     // 14
  [0, 85, 8],      // 15 torn edge ends
  [0, 57, 4],      // 16
  [0, 31, 0],      // 17
  [31, 23, 21.5],  // 18 peak of the crumple
  [70, 22, 2],     // 19 hollow
  [20, 52, 13],    // 20
  [15, 17, 9.5],   // 21 small cross-crease by the corner
  [88, 15, 10],    // 22 and one near the far end
];
const TRIS = [
  [0, 1, 21], [1, 18, 21], [18, 17, 21], [17, 0, 21], [17, 18, 20], [17, 20, 16], [16, 20, 15], [15, 20, 14],
  [14, 20, 13], [13, 20, 12], [12, 20, 11], [11, 20, 10], [18, 10, 20],
  [1, 19, 18], [1, 2, 19], [18, 19, 10], [10, 19, 9], [9, 19, 8], [19, 7, 8],
  [2, 3, 22], [2, 22, 19], [19, 22, 7], [22, 3, 7], [3, 6, 7], [3, 5, 6], [3, 4, 5],
];
const TORN = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
// folds that have picked up dirt: [from, to, strength]
const FOLDS = [
  [1, 18, 1], [18, 20, 1], [20, 16, 0.8], [18, 17, 0.6], [2, 19, 0.9],
  [19, 8, 0.8], [3, 7, 0.9], [18, 10, 0.6], [19, 18, 0.45], [21, 18, 0.5], [22, 7, 0.55], [2, 22, 0.4],
];

// ---------- noise ----------
const hash = (x, y) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const vnoise = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
};
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.13 + 7, y * 2.13 + 3) * 0.3 + vnoise(x * 4.7 + 19, y * 4.7 + 11) * 0.15;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function inside(u, v) {
  const poly = [0, 1, 2, 3, ...TORN, 16, 17];
  let inPoly = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = P[poly[i]], [bx, by] = P[poly[j]];
    if ((ay > v) !== (by > v) && u < ((bx - ax) * (v - ay)) / (by - ay) + ax) inPoly = !inPoly;
  }
  return inPoly;
}

function tornDistance(u, v) {
  let best = 1e9;
  for (let i = 0; i < TORN.length - 1; i++) {
    const [ax, ay] = P[TORN[i]], [bx, by] = P[TORN[i + 1]];
    const dx = bx - ax, dy = by - ay;
    const t = Math.min(1, Math.max(0, ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(u - ax - dx * t, v - ay - dy * t));
  }
  return best;
}

// ---------- texture ----------
function paint() {
  const cw = 512, ch = Math.round((512 * H) / W), k = cw / W;
  const canvas = document.createElement("canvas");
  canvas.width = cw; canvas.height = ch;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  const rand = rng(41);

  // yellowed paper: slow unevenness and a fine grain
  const img = g.createImageData(cw, ch);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const u = x / k, v = y / k, i = (y * cw + x) * 4;
      const slow = fbm(u * 0.045 + 3, v * 0.045 + 9) - 0.5;
      const grain = (vnoise(x / 1.6, y / 1.6) - 0.5) * 11 + (hash(x, y) - 0.5) * 6;
      const age = smooth(0.42, 0.75, fbm(u * 0.028 + 31, v * 0.028 + 5));
      img.data[i] = 204 + slow * 18 + grain - age * 6;
      img.data[i + 1] = 195 + slow * 19 + grain - age * 10;
      img.data[i + 2] = 168 + slow * 20 + grain - age * 18;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);

  // invented print, built from letters that still look right seen from the back
  g.save();
  g.scale(k, k);
  g.textBaseline = "alphabetic";
  g.fillStyle = "rgba(42,38,34,0.92)";
  g.font = "bold 10px Georgia, 'Times New Roman', serif";
  g.fillText("MOTH AWAY TOW AT", 13, 22);
  g.fillStyle = "rgba(52,47,41,0.7)";
  g.fillRect(13, 25, 108, 0.45);

  const bits = ["o", "vi", "mo", "tu", "om", "in", "un", "wo", "no", "xi", "lo", "mu", "ti", "it", "ow", "li", "vo", "nu"];
  const word = () => {
    let s = "";
    const n = 1 + Math.floor(rand() * 3.2);
    for (let i = 0; i < n; i++) s += bits[Math.floor(rand() * bits.length)];
    return s;
  };
  g.font = "3.15px Georgia, 'Times New Roman', serif";
  const column = (x0, wide, y0, seed) => {
    let y = y0, left = 3 + (seed % 3);
    while (y < H + 2) {
      const last = left === 0;
      const indent = left === 6 ? 2.4 : 0;
      const limit = last ? wide * (0.35 + rand() * 0.3) : wide - indent;
      let line = word();
      for (;;) {
        const next = line + " " + word();
        if (g.measureText(next).width > limit) break;
        line = next;
      }
      g.fillStyle = `rgba(45,42,38,${0.74 + rand() * 0.2})`;
      const full = g.measureText(line).width;
      g.save();
      g.translate(x0 + indent, y);
      if (!last) g.scale(Math.min(1.12, limit / full), 1);
      g.fillText(line, 0, 0);
      g.restore();
      y += 3.5;
      if (last) { left = 6; y += 0.6; } else left--;
    }
  };
  g.font = "bold 3.8px Georgia, 'Times New Roman', serif";
  g.fillStyle = "rgba(45,40,36,0.9)";
  g.fillText("Without mown oil", 13, 30.5);
  g.font = "3.15px Georgia, 'Times New Roman', serif";
  column(13, 42, 35, 1);
  column(61, 42, 30.5, 2);
  g.restore();

  const d = g.getImageData(0, 0, cw, ch);
  const px = d.data;
  const mix = (i, c, a) => {
    px[i] += (c[0] - px[i]) * a;
    px[i + 1] += (c[1] - px[i + 1]) * a;
    px[i + 2] += (c[2] - px[i + 2]) * a;
  };

  // tea stain over the left side, darker where it dried at the rim
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const u = x / k, v = y / k, i = (y * cw + x) * 4;
      const r = Math.hypot((u - 4) * 0.98, (v - 64) * 1.04)
        + (fbm(u * 0.07 + 11, v * 0.07 + 2) - 0.5) * 20
        + (fbm(u * 0.35, v * 0.35) - 0.5) * 3.2;
      const R = 36;
      if (r > R + 2) continue;
      const body = 1 - smooth(R - 0.6, R + 0.9, r);
      const blot = fbm(u * 0.11 + 4, v * 0.11 + 8);
      mix(i, [150, 106, 56], body * (0.34 + blot * 0.3));
      const edge = Math.exp(-(((R - 0.9 - r) / (r < R - 0.9 ? 2.6 : 0.9)) ** 2));
      const weight = 0.4 + smooth(0.25, 0.75, fbm(u * 0.09 + 40, v * 0.09 + 17)) * 0.55;
      mix(i, [112, 73, 36], edge * weight);
      // a second, older tide line inside
      const inner = Math.exp(-(((r - 23 - (blot - 0.5) * 7) / 1.3) ** 2));
      mix(i, [128, 88, 46], inner * smooth(0.4, 0.7, fbm(u * 0.08, v * 0.08 + 60)) * 0.3);
    }
  }
  g.putImageData(d, 0, 0);

  // dirt gathered in the folds: many faint dabs, thick in places and thin in others
  const dab = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const gauss = () => (rand() + rand() + rand() - 1.5) * 1.15;
  FOLDS.forEach(([a, b, s], n) => {
    const [ax, ay] = P[a], [bx, by] = P[b];
    const len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len, ny = (bx - ax) / len;
    for (let i = 0; i < len * 13; i++) {
      const t = rand();
      const thick = fbm(t * len * 0.09 + n * 13, n * 5);
      const off = gauss() * (0.5 + thick * 2.4);
      const u = ax + (bx - ax) * t + nx * off, v = ay + (by - ay) * t + ny * off;
      dab(u * k, v * k, (0.3 + rand() * 1.2) * k, "100,80,54", 0.17 * s * (0.3 + thick));
    }
    // the worn top of the fold catches the light beside the dirt
    for (let i = 0; i < len * 2; i++) {
      const t = rand();
      const u = ax + (bx - ax) * t + nx * (1.3 + gauss() * 0.5), v = ay + (by - ay) * t + ny * (1.3 + gauss() * 0.5);
      dab(u * k, v * k, (0.4 + rand() * 0.8) * k, "240,233,210", 0.12 * s);
    }
  });
  // handling grime where the corner and lower points rubbed the ground
  for (const [cu, cv, rad, n] of [[2, 2, 9, 70], [116, 3, 7, 40], [72, 22, 10, 60]]) {
    for (let i = 0; i < n; i++) dab((cu + gauss() * rad * 0.6) * k, (cv + gauss() * rad * 0.6) * k, (0.8 + rand() * 2.4) * k, "104,86,62", 0.06);
  }

  // torn edge: pale raw fibre, a ragged rim cut through with alpha
  const e = g.getImageData(0, 0, cw, ch);
  const q = e.data;
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const u = (x + 0.5) / k, v = (y + 0.5) / k, i = (y * cw + x) * 4;
      const dist = tornDistance(u, v);
      if (dist > 7) continue;
      const cut = (Math.max(0, fbm(u * 0.5 + 8, v * 0.5 + 1) - 0.3) * 2.6 + (vnoise(u * 2.2, v * 2.2) - 0.4) * 0.7)
        * (1 - 0.7 * (1 - smooth(6, 12, Math.hypot(u - 53, v - 46))));
      // the face layer peeled further in along some runs than others
      const slit = 1 - smooth(6, 12, Math.hypot(u - 53, v - 46)); // the small tear stays fine
      const band = (1 - slit * 0.55) * (1.0 + smooth(0.3, 0.75, fbm(u * 0.11 + 5, v * 0.11 + 23)) * 3.2 + (fbm(u * 0.8, v * 0.8) - 0.5) * 1.8);
      const fine = 0.2 + 0.8 * smooth(1, 9, Math.hypot(u - P[10][0], v - P[10][1])); // tapers into the tip
      const t = 1 - smooth(cut + band * fine - 0.35, cut + band * fine + 0.35, dist);
      if (t > 0) {
        const f = (vnoise(u * 2.6, v * 2.6) - 0.5) * 18 + (hash(x, y) - 0.5) * 9;
        const tea = 1 - smooth(32, 39, Math.hypot(u - 4, v - 64));
        q[i] += (225 + f - tea * 40 - q[i]) * t * 0.92;
        q[i + 1] += (218 + f - tea * 54 - q[i + 1]) * t * 0.92;
        q[i + 2] += (198 + f - tea * 68 - q[i + 2]) * t * 0.92;
      }
      // the thin shadow where the printed face stops
      const lip = Math.exp(-(((dist - cut - band * fine - 0.5) / 0.4) ** 2));
      q[i] -= lip * 20; q[i + 1] -= lip * 22; q[i + 2] -= lip * 24;
      if (dist < cut * smooth(2, 7, Math.hypot(u - P[10][0], v - P[10][1])) || !inside(u, v)) q[i + 3] = 0;
    }
  }
  g.putImageData(e, 0, 0);

  // loose fibres standing off the tear
  g.lineCap = "round";
  for (let s = 0; s < TORN.length - 1; s++) {
    const [ax, ay] = P[TORN[s]], [bx, by] = P[TORN[s + 1]];
    const len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len, ny = (bx - ax) / len;
    // normal pointing into the sheet
    const sign = inside((ax + bx) / 2 + nx * 0.6, (ay + by) / 2 + ny * 0.6) ? 1 : -1;
    for (let i = 0; i < len * 1.1; i++) {
      const t = rand(), u = ax + (bx - ax) * t, v = ay + (by - ay) * t;
      if (Math.hypot(u - 53, v - 46) < 10) continue;
      const inx = nx * sign, iny = ny * sign, lean = (rand() - 0.5) * 1.6, l = 0.7 + rand() * 1.4;
      g.strokeStyle = `rgba(214,205,180,${0.65 + rand() * 0.3})`;
      g.lineWidth = 0.9 + rand() * 0.9;
      g.beginPath();
      g.moveTo((u + inx * 1.6) * k, (v + iny * 1.6) * k);
      g.lineTo((u + inx * (1.6 - l) - iny * lean) * k, (v + iny * (1.6 - l) + inx * lean) * k);
      g.stroke();
    }
  }
  return canvas;
}

export default function make() {
  const tex = new THREE.CanvasTexture(paint());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const shrink = 0.975; // the crumple draws the outline in a little
  const pos = [], uv = [];
  const at = (i) => new THREE.Vector3(
    (P[i][0] - W / 2) * shrink / 1000,
    (P[i][2] + 0.3) / 1000,
    (P[i][1] - H / 2) * shrink / 1000,
  );
  for (const tri of TRIS) {
    let [a, b, c] = tri;
    const n = new THREE.Vector3().subVectors(at(b), at(a)).cross(new THREE.Vector3().subVectors(at(c), at(a)));
    if (n.y < 0) [b, c] = [c, b];
    for (const i of [a, b, c]) {
      pos.push(...at(i).toArray());
      uv.push(P[i][0] / W, 1 - P[i][1] / H);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals(); // unshared corners: every fold stays sharp

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.93, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 });
  const sheet = new THREE.Mesh(geo, mat);
  sheet.name = "paper-scrap";
  sheet.castShadow = sheet.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "paper scrap";
  group.add(sheet);
  return group;
}
