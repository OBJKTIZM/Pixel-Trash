import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

// Caulk cartridge, lying along X, nozzle to +X. Metres.
const R = 0.025;                       // tube radius
const CY = R * Math.cos(Math.PI / 12); // rests on a flat of the 12-gon
const X0 = -0.145, X1 = 0.070;         // back and front of the cardboard
const TEX = 512, BH = 370;             // atlas; height of the tube wrap
const DEG = Math.PI / 180;
const START = -105;                    // angle of the wrap seam (a vertex, underneath)

// ---------- geometry ----------
const ringPoint = (x, r, deg) => [x, CY + r * Math.sin(deg * DEG), r * Math.cos(deg * DEG)];

class Builder {
  constructor() { this.tris = []; }
  tri(group, a, b, c) { this.tris.push({ group, v: [a, b, c] }); } // corner = {p, uv:[px,py]}
  strip(group, A, B) {
    for (let k = 0; k < A.length - 1; k++) {
      this.tri(group, A[k], B[k], B[k + 1]);
      this.tri(group, A[k], B[k + 1], A[k + 1]);
    }
  }
  geometry() {
    const key = (g, p) => g + "|" + p.map((n) => n.toFixed(6)).join(",");
    const sums = new Map();
    const u = new THREE.Vector3(), w = new THREE.Vector3();
    for (const t of this.tris) {
      const [a, b, c] = t.v.map((q) => new THREE.Vector3(...q.p));
      const n = u.subVectors(b, a).cross(w.subVectors(c, a)).clone();
      for (const q of t.v) {
        const k = key(t.group, q.p);
        if (!sums.has(k)) sums.set(k, new THREE.Vector3());
        sums.get(k).add(n);
      }
    }
    const pos = [], nor = [], uv = [];
    for (const t of this.tris) for (const q of t.v) {
      pos.push(...q.p);
      const n = sums.get(key(t.group, q.p)).clone().normalize();
      nor.push(n.x, n.y, n.z);
      uv.push(q.uv[0] / TEX, 1 - q.uv[1] / TEX);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return mergeVertices(g, 1e-6);
  }
}

// atlas places
const BACK = { x: 66, y: 443, r: 62 };
const FRONT = { x: 198, y: 443, r: 62 };
const NOZ = { x0: 268, x1: 510, y0: 378, y1: 510 };
const NA = 0.0730, NB = 0.146;          // nozzle strip runs over this stretch of X
const CAPR = 20;                        // cut face, drawn in the hidden middle of the front disc
const nozUV = (x, j) => [NOZ.x0 + ((x - NA) / (NB - NA)) * (NOZ.x1 - NOZ.x0), NOZ.y1 - (j / 6) * (NOZ.y1 - NOZ.y0)];

function buildParts() {
  const body = new Builder(), nozzle = new Builder();

  // cardboard tube: round at the ends, pressed a little flat past the middle
  const ring12 = (x, dent) => Array.from({ length: 13 }, (_, k) => {
    const deg = START + 30 * k;
    const p = ringPoint(x, R, deg);
    if (dent) {
      const s = Math.sin(deg * DEG), c = Math.cos(deg * DEG);
      if (s > 0) p[1] = CY + R * s * (c > 0 ? 0.73 : 0.82);
      p[2] = p[2] * 1.08 - 0.0025;
    }
    return { p, uv: [((x - X0) / (X1 - X0)) * TEX, BH * (1 - k / 12)] };
  });
  const rBack = ring12(X0), rMid = ring12(X0 + 0.114, true), rFront = ring12(X1);
  body.strip("tube", rBack, rMid);
  body.strip("tube", rMid, rFront);

  // back: metal end pushed in
  const disc = (p, c, mirror) => ({ p, uv: [c.x + mirror * (p[2] / R) * c.r, c.y - ((p[1] - CY) / R) * c.r] });
  const hub = disc([X0 + 0.0085, CY, 0], BACK, 1);
  for (let k = 0; k < 12; k++)
    body.tri("back", hub, disc(rBack[k].p, BACK, 1), disc(rBack[k + 1].p, BACK, 1));

  // front: cap face stepping up to a six-sided collar (12 to 6 sides)
  const hex = (x, r) => Array.from({ length: 7 }, (_, j) => ringPoint(x, r, START + 60 * j));
  const inner = hex(X1 + 0.0035, 0.0142);
  const outer = rFront.map((q) => disc(q.p, FRONT, -1));
  const inn = inner.map((p) => disc(p, FRONT, -1));
  for (let j = 0; j < 6; j++) {
    const k = 2 * j;
    body.tri("face", outer[k], inn[j], outer[k + 1]);
    body.tri("face", outer[k + 1], inn[j + 1], outer[k + 2]);
    body.tri("face", outer[k + 1], inn[j], inn[j + 1]);
  }
  const wrap = (pts, x) => pts.map((p, j) => ({ p, uv: nozUV(x ?? p[0], j) }));
  const collarTop = hex(X1 + 0.0135, 0.0133);
  body.strip("collar", wrap(inner), wrap(collarTop));

  // nozzle: shoulder, long cone leaning a few degrees, slanted cut
  const base = hex(X1 + 0.0155, 0.0094);
  nozzle.strip("shoulder", wrap(collarTop), wrap(base));
  const TIPX = 0.1392, RT = 0.0043, LEANY = 0.0022, LEANZ = 0.0062;
  const cut = [0.55, 0.835];
  const tip = hex(TIPX, RT).map((p, j) => {
    const a = (START + 60 * j) * DEG;
    const d = Math.sin(a) * cut[0] + Math.cos(a) * cut[1];
    return [TIPX - 0.0058 * d, p[1] + LEANY, p[2] + LEANZ];
  });
  nozzle.strip("cone", wrap(base), wrap(tip));
  const capV = tip.slice(0, 6).map((p) => ({
    p,
    uv: [FRONT.x - ((p[2] - LEANZ) / RT) * CAPR, FRONT.y - ((p[1] - CY - LEANY) / RT) * CAPR],
  }));
  for (let i = 1; i < 5; i++) nozzle.tri("cut", capV[0], capV[i + 1], capV[i]);

  return { body: body.geometry(), nozzle: nozzle.geometry() };
}

// ---------- paint ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; };
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440670441);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function noise(x, y, z = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const xf = f(x - xi), yf = f(y - yi), zf = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return l(l(l(c(0,0,0), c(1,0,0), xf), l(c(0,1,0), c(1,1,0), xf), yf),
           l(l(c(0,0,1), c(1,0,1), xf), l(c(0,1,1), c(1,1,1), xf), yf), zf);
}
const fbm = (x, y, z = 0) => noise(x, y, z) * 0.6 + noise(x * 2.7, y * 2.7, z * 2.7) * 0.28 + noise(x * 7, y * 7, z * 7) * 0.12;

const WHITE = [204, 201, 189], BLUE = [74, 106, 134], METAL = [143, 141, 132];
const PLASTIC = [182, 181, 171], CAULK = [134, 134, 128], CAULK_LIT = [180, 179, 170], BROWN = [134, 107, 72], DEEP = [88, 68, 46];

function labelLayer() {
  const c = document.createElement("canvas");
  c.width = TEX; c.height = BH;
  const g = c.getContext("2d");
  const hex = (v) => `rgb(${v.join(",")})`;
  const ink = "rgb(214,211,198)";
  // the one faded blue band
  g.fillStyle = hex(BLUE); g.fillRect(148, 0, 236, BH);
  g.fillStyle = "rgb(52,76,100)"; g.fillRect(360, 0, 11, BH);
  g.fillStyle = ink;
  g.textBaseline = "middle"; g.textAlign = "left";
  const line = (text, y, size, weight = "bold", width = 190) => {
    g.font = `${weight} ${size}px "Arial Narrow", Arial, sans-serif`;
    g.fillText(text, 158, y, width);
  };
  // front of the tube
  line("BRENNOX", 205, 43, "900", 194);
  g.fillRect(158, 229, 194, 3);
  line("PAINTER'S CAULK", 248, 23);
  line("acrylic latex  •  white", 270, 17, "normal");
  line("300 mL  (10 fl oz)", 291, 14, "normal");
  // back of the tube: directions and a code, turned to read upright from behind
  g.save();
  g.translate(360, 93); g.rotate(Math.PI); g.translate(-176, -93);
  line("DIRECTIONS", 46, 14);
  g.globalAlpha = 0.75;
  ["Cut nozzle at 45 degrees. Pierce seal.", "Apply to clean, dry joints.", "Tool within 5 minutes.",
   "Paint after 30 minutes.", "Store above freezing."].forEach((t, i) => line(t, 62 + i * 12, 11, "normal"));
  g.globalAlpha = 1;
  g.fillRect(270, 108, 80, 42);
  g.fillStyle = "rgb(44,46,48)";
  let x = 276;
  for (let i = 0; x < 342; i++) { const w = 1 + Math.floor(hash(i, 3, 9) * 3); g.fillRect(x, 112, w, 28); x += w + 1 + Math.floor(hash(i, 5, 2) * 2); }
  g.font = "9px Arial"; g.fillText("0 48213 7706", 282, 145);
  g.restore();
  return g.getImageData(0, 0, TEX, BH).data;
}

// three finger smears of dried caulk, dragged back along the tube from the nozzle end
const mmOfDeg = (deg) => (deg - START) * DEG * 25;
const SMEARS = [
  // head x, tail x (mm), head and tail height (deg), half width (mm)
  [212, 146, 40, 31, 8.5],
  [207, 158, -7, -13, 6.0],
  [202, 120, 84, 96, 6.5],
];
function smear(x, s) {
  const hit = { a: 0, v: 0, i: 0 };                     // strength, place across (-1 lower .. 1 upper)
  SMEARS.forEach(([x0, x1, d0, d1, w], i) => {
    const t = (x0 - x) / (x0 - x1) + (fbm(x / 7, s / 2.5, i + 3) - 0.5) * 0.16; // ragged, feathered ends
    if (t <= 0 || t >= 1) return;
    const mid = mmOfDeg(d0 + (d1 - d0) * t) + (noise(x / 16, i, 4) - 0.5) * 2.5;
    const v = (s - mid + (fbm(x / 6, s / 6, i + 8) - 0.5) * 1.6) / (w * (0.45 + 0.55 * smooth(0, 0.25, t)) * (1 - 0.55 * smooth(0.45, 1, t)));
    let a = (1 - smooth(0.65, 1.15, Math.abs(v))) * smooth(0, 0.1, t) * (1 - smooth(0.6, 1, t));
    a *= 1 - 0.45 * smooth(0.6, 1, t) * smooth(0.4, 0.65, noise(v * 3.5, x / 30, i + 20)); // drags apart
    if (a > hit.a) { hit.a = a; hit.v = v; hit.i = i; }
  });
  return hit;
}
// the dried caulk's own colour: pale grey, rounding up to off-white, with finger streaks
function caulkColour(v, along, seed) {
  const c = CAULK.slice();
  mix(c, CAULK_LIT, smooth(-0.3, 0.75, v));
  const streak = noise(v * 2.6 + noise(along / 22, seed, 1) * 0.5, along / 50, seed + 40);
  mix(c, [118, 116, 108], 0.3 * smooth(0.55, 0.85, streak));
  mix(c, [204, 202, 191], 0.35 * (1 - smooth(0.15, 0.45, streak)));
  return c;
}

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d");
  const img = g.createImageData(TEX, TEX);
  const label = labelLayer();

  const finish = (px, py, col, n3) => {
    const grain = (noise(px / 1.7, py / 1.7, 17) - 0.5) * 0.1 + (hash(px, py, 4) - 0.5) * 0.025;
    const k = 1 + grain + (n3 - 0.5) * 0.11;
    const i = (py * TEX + px) * 4;
    img.data[i] = col[0] * k; img.data[i + 1] = col[1] * k; img.data[i + 2] = col[2] * k; img.data[i + 3] = 255;
  };

  // tube wrap (rows past BH repeat the seam as a gutter)
  for (let py = 0; py < BH + 4; py++) for (let px = 0; px < TEX; px++) {
    const row = py % BH;
    const t = 1 - (row + 0.5) / BH;
    const deg = START + 360 * t;
    const x = ((px + 0.5) / TEX) * 215;                 // mm from the back end
    const s = t * 2 * Math.PI * 25;                     // mm around
    const cy = 25 * Math.cos(deg * DEG), sy = 25 * Math.sin(deg * DEG);
    const n3 = fbm(x / 34, cy / 28, sy / 28);
    const col = WHITE.slice();

    const li = (row * TEX + px) * 4;
    if (label[li + 3] > 0) {
      const fade = 0.07 + 0.34 * smooth(0.42, 0.75, fbm(x / 22 + 9, cy / 18, sy / 18))
        + 0.12 * smooth(0.3, 1, sy / 25);               // the top has seen the sun
      mix(col, [label[li], label[li + 1], label[li + 2]], (label[li + 3] / 255) * (1 - fade));
    }

    // damp, browned paper at the back end, deeper underneath
    const reach = 30 + 46 * (fbm(x / 70, cy / 17 + 4, sy / 17) - 0.35) + 16 * clamp(0.5 - sy / 50);
    const jag = (fbm(x / 5, cy / 4, sy / 4) - 0.5) * 11;
    const d = reach - x + jag;                          // positive inside the stain
    if (d > -5) {
      const inside = smooth(-5, 4, d);
      const blot = fbm(x / 9 + 2, cy / 7, sy / 7);
      mix(col, BROWN, inside * (0.34 + 0.45 * smooth(0.35, 0.75, blot)));
      mix(col, DEEP, 0.42 * Math.exp(-((d - 2.5) ** 2) / 9) * smooth(0.25, 0.65, noise(x / 8, cy / 8, sy / 8 + 7)));
      mix(col, DEEP, 0.6 * (1 - smooth(4, 20, x + jag)));
    }

    // crimped metal at both ends, with a soft light and dark edge
    for (const [e, side] of [[x, 1], [215 - x, -1]]) {
      if (e < 7.5) {
        const m = METAL.slice();
        mix(m, [188, 186, 176], Math.exp(-((e - 1.6) ** 2) / 1.2));
        mix(m, [88, 86, 80], Math.exp(-((e - 4.2) ** 2) / 0.8) * 0.8);
        if (side === 1) mix(m, BROWN, 0.35 * smooth(0.4, 0.75, fbm(cy / 6, sy / 6, 2)));
        mix(col, m, 1 - smooth(4.8, 5.6, e));
        mix(col, [70, 62, 50], 0.35 * Math.exp(-((e - 6) ** 2) / 0.9)); // paper's shadow line
      }
    }

    // dried caulk, smeared on: no outline, a little brown dirt on the lower edge only
    const h = smear(x, s);
    if (h.a > 0) {
      mix(col, caulkColour(h.v, x, h.i), Math.min(1, h.a * 1.3) * 0.98);
      const dirt = Math.exp(-(((h.v + 0.8) / 0.28) ** 2)) * smooth(0.3, 0.65, fbm(x / 8, s / 4, 51));
      mix(col, BROWN, 0.38 * dirt * smooth(0.05, 0.5, h.a));
    }
    finish(px, py, col, n3);
  }

  // the two ends
  for (let py = BH + 8; py < TEX; py++) for (let px = 0; px < 264; px++) {
    const back = px < 132;
    const c = back ? BACK : FRONT;
    const dx = (px + 0.5 - c.x) / c.r, dy = (py + 0.5 - c.y) / c.r;
    const r = Math.hypot(dx, dy);
    const lit = r > 0 ? -dy / r : 0;
    const n3 = fbm(px / 40, py / 40, 6);
    const ring = (at, w) => Math.exp(-(((r - at) / w) ** 2));
    let col;
    if (back) {
      col = METAL.slice();
      mix(col, [120, 118, 111], 1 - smooth(0.66, 0.70, r));
      mix(col, [186, 184, 173], ring(0.86, 0.04) * (0.6 + 0.3 * lit));
      mix(col, [66, 63, 56], ring(0.73, 0.04) * 0.85);
      mix(col, [178, 176, 165], ring(0.66, 0.03) * clamp(0.5 - 0.5 * lit));
      mix(col, [84, 82, 75], ring(0.36, 0.035) * 0.55);
      mix(col, [170, 168, 158], ring(0.31, 0.03) * 0.5);
      const damp = smooth(0.4, 0.75, fbm(px / 17, py / 17, 3) + 0.14 * dy);
      mix(col, BROWN, damp * (0.25 + 0.3 * ring(0.75, 0.14)));
      const paper = WHITE.slice(); mix(paper, DEEP, 0.55 + 0.3 * fbm(px / 9, py / 9, 1));
      mix(col, paper, smooth(0.91, 0.95, r));
    } else {
      col = PLASTIC.slice();
      mix(col, METAL, smooth(0.78, 0.82, r));
      mix(col, [186, 184, 174], ring(0.9, 0.035) * (0.5 + 0.3 * lit));
      mix(col, [78, 76, 70], ring(0.79, 0.03) * 0.7);
      mix(col, [214, 212, 200], ring(0.73, 0.03) * 0.6);
      mix(col, [126, 122, 110], ring(0.56, 0.045) * 0.45);
    }
    finish(px, py, col, n3);
  }

  // cut face: the dried caulk fills it
  for (let y = -26; y <= 26; y++) for (let x = -26; x <= 26; x++) {
    const px = FRONT.x + x, py = FRONT.y + y;
    const col = caulkColour(-y / CAPR, x, 5);
    mix(col, PLASTIC, smooth(0.85, 1.05, Math.hypot(x, y) / CAPR + (fbm(px / 4, py / 4, 2) - 0.5) * 0.3));
    finish(px, py, col, 0.5);
  }

  // collar and nozzle
  const W = NOZ.x1 - NOZ.x0, H = NOZ.y1 - NOZ.y0;
  for (let py = NOZ.y0 - 4; py < TEX; py++) for (let px = NOZ.x0 - 4; px < TEX; px++) {
    const u = clamp((px + 0.5 - NOZ.x0) / W), v = clamp((NOZ.y1 - py - 0.5) / H);
    const x = (NA + u * (NB - NA) - X1) * 1000;          // mm past the tube
    const deg = START + 360 * v;
    const cz = 9 * Math.cos(deg * DEG), sz = 9 * Math.sin(deg * DEG);
    const col = PLASTIC.slice();
    const line = (at, w) => Math.exp(-(((x - at) / w) ** 2));
    // grooves on the collar, the step, and three cut guides on the cone
    for (const [at, k] of [[6.6, 0.8], [10, 0.8], [15.6, 0.9], [34, 0.6], [46, 0.55], [55.5, 0.5]]) {
      mix(col, [108, 105, 95], line(at, 0.55) * k);
      mix(col, [220, 218, 206], line(at + 1.1, 0.55) * k * 0.8);
    }
    mix(col, [216, 214, 202], line(13.2, 0.7) * 0.6);
    mix(col, [142, 134, 112], 0.3 * (1 - smooth(3, 9, x)) * smooth(0.3, 0.7, fbm(cz / 4, sz / 4, x / 4)));

    // a small blob of dried caulk round the cut tip, dirty underneath
    const front = Math.max(0, Math.cos((deg - 25) * DEG));
    const from = 57 + (fbm(x / 9 + 1, cz / 5, sz / 5) - 0.5) * 14 - 7 * front ** 4;
    const past = x - from + (noise(x / 2.5, cz / 2.5, sz / 2.5) - 0.5) * 2.5;
    const k = smooth(-2.5, 2.5, past);
    if (k > 0) {
      const c = caulkColour(Math.sin(deg * DEG) * 0.7, x * 2, 9);
      mix(c, CAULK, 0.55 * (1 - smooth(1, 7, past)));         // the thick lip of the blob
      mix(c, [206, 204, 193], 0.7 * Math.exp(-(((past - 4.5) / 2) ** 2))); // and its rounded shine
      mix(col, c, k * 0.98);
    }
    const under = clamp(0.35 - Math.sin((deg - 25) * DEG));
    mix(col, BROWN, 0.85 * under * Math.exp(-(((past - 0.5) / 2.8) ** 2)) * smooth(0.25, 0.6, fbm(cz / 3, sz / 3, x / 5)));
    finish(px, py, col, fbm(x / 20, cz / 12, sz / 12));
  }

  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.72, metalness: 0 });
  const parts = buildParts();
  const group = new THREE.Group();
  group.name = "caulk tube";
  const body = new THREE.Mesh(parts.body, material); body.name = "tube";
  const nozzle = new THREE.Mesh(parts.nozzle, material); nozzle.name = "nozzle";
  for (const m of [body, nozzle]) { m.castShadow = m.receiveShadow = true; group.add(m); }
  return group;
}
