// Bathtub water bladder baseline: the half-full bladder from experiments/scout/bathtub-water-bladder-take-2, in as few
// triangles as look the same at 2 m. make() is the baseline, make("under") one step too far.
// Metres, Y up, front +Z. The skin's corners below are in millimetres.
import * as THREE from "three";

const L = 0.7;          // half length
const WM = 0.3;         // half width
const HP = 0.165;       // pillow height
const TEX = 1024;
const PX = TEX / (2 * L);       // texture pixels per metre on the skin
const BODY_W = 1024, BODY_H = 512, ZOFF = 0.33;

// The skin: one surface from the full end to the flap's free edge, tucked in under it, and one from that edge over the
// roll to the empty end. lip: the free edge's corners. tuck: the corners hidden under it.
const SKINS = {
  baseline: { // 172 triangles
    points: [[-680,3,-130],[-702,3,0],[-680,31,-124],[-680,60,-89],[-678,66,81],[-680,3,131],[-673,52,125],[-658,3,-165],[-642,84,-152],[-654,43,-161],[-643,102,-90],[-658,63,148],[-627,111,105],[-656,3,170],[-619,3,-203],[-613,58,-196],[-548,69,-228],[-554,3,-237],[-588,135,-131],[-610,60,197],[-610,3,208],[-575,112,-186],[-565,137,135],[-554,153,-65],[-612,100,164],[-550,117,194],[-560,3,234],[-552,69,226],[-418,140,-222],[-417,86,-258],[-449,167,161],[-455,136,216],[-446,84,254],[-474,3,263],[-383,168,-170],[-481,171,79],[-451,3,-266],[-338,178,-99],[-100,81,276],[-232,130,238],[-298,3,285],[-376,163,157],[-320,180,59],[-314,3,-284],[-283,168,172],[-285,130,-231],[-145,80,-275],[-256,158,-168],[-238,169,-52],[-192,140,-231],[-175,172,-158],[-198,159,162],[158,3,292],[-140,3,-287],[-122,176,83],[-56,167,170],[-1,158,114],[7,120,-226],[15,135,222],[-158,126,-251],[15,100,-252],[-126,186,-114],[-19,171,92],[-68,179,-99],[12,155,191],[-43,183,193],[6,119,262],[-86,132,257],[-126,169,-194],[-6,157,-182],[-20,180,-99],[2,163,-39],[146,3,-270],[32,153,-108],[135,46,264],[137,34,-249],[164,45,-40],[195,14,278],[221,24,46],[260,28,-39],[289,14,268],[438,3,277],[220,14,-243],[362,3,-240],[312,50,-230],[378,50,262],[378,71,181],[352,97,17],[388,18,-74],[477,33,-177],[506,54,-114],[443,24,-59],[545,3,-200],[618,31,17],[574,57,74],[547,15,208],[565,3,254],[629,3,-150],[627,76,146],[672,3,-102],[656,51,46],[624,3,216],[682,3,156],[696,44,24],[703,3,24]],
    faces: [[0,1,2],[2,1,3],[3,1,4],[1,5,6],[0,2,7],[2,8,9],[2,9,7],[2,3,8],[3,10,8],[3,4,10],[11,4,6],[11,12,4],[6,5,11],[1,6,4],[5,13,11],[14,9,15],[15,16,17],[9,8,15],[14,7,9],[4,12,10],[10,18,8],[10,12,18],[11,13,19],[13,20,19],[15,21,16],[8,21,15],[8,18,21],[12,22,23],[22,24,25],[22,12,24],[12,11,24],[24,19,25],[11,19,24],[20,26,27],[15,17,14],[28,29,16],[21,18,28],[12,23,18],[25,30,22],[31,27,32],[19,27,25],[27,33,32],[20,27,19],[18,34,28],[18,23,34],[22,35,23],[22,30,35],[25,31,30],[31,25,27],[27,26,33],[36,16,29],[36,17,16],[23,35,34],[34,30,37],[32,38,39],[32,40,38],[32,33,40],[34,35,30],[30,41,37],[31,41,30],[28,16,21],[37,41,42],[36,29,43],[41,44,42],[44,31,39],[45,46,29],[28,34,45],[34,47,45],[34,37,47],[37,48,47],[37,42,48],[44,41,31],[32,39,31],[49,47,50],[42,51,48],[42,44,51],[44,39,51],[40,52,38],[43,46,53],[45,49,46],[49,45,47],[50,47,48],[48,54,50],[43,29,46],[45,29,28],[48,51,54],[51,55,54],[51,39,55],[50,54,56],[50,56,57],[54,55,56],[49,57,46],[49,50,57],[55,58,56],[55,39,58],[39,38,58],[46,59,60],[61,62,63],[62,64,71],[62,65,64],[65,66,64],[65,67,66],[66,38,52],[66,67,38],[68,63,69],[68,61,63],[63,70,69],[63,71,70],[63,62,71],[46,72,53],[59,69,60],[59,68,69],[73,69,70],[70,71,73],[71,64,73],[66,74,64],[66,52,74],[69,75,60],[69,73,75],[76,64,74],[76,73,64],[52,77,74],[73,76,75],[77,76,74],[72,46,60],[60,75,72],[75,76,78],[76,77,78],[79,77,80],[77,52,80],[52,81,80],[72,75,82],[75,78,82],[78,79,82],[79,78,77],[72,82,83],[82,79,84],[79,85,86],[79,80,85],[84,79,87],[79,86,87],[84,88,83],[84,87,88],[87,81,88],[87,86,81],[86,85,81],[83,88,89],[88,90,89],[88,81,91],[83,89,92],[92,90,93],[91,90,88],[91,94,90],[92,89,90],[90,94,93],[91,81,95],[81,96,95],[92,93,97],[95,94,91],[96,98,95],[93,99,97],[94,100,93],[94,95,98],[98,96,101],[94,98,100],[93,100,99],[100,98,102],[100,102,103],[98,101,102],[99,103,104],[99,100,103],[103,102,104]],
    lip: [38, 46, 59, 61, 62, 65, 67, 68], tuck: [56, 57, 58] },
  under: { // 92 triangles
    points: [[-680,3,-130],[-702,3,0],[-680,31,-124],[-673,74,-83],[-679,65,80],[-658,3,-165],[-648,73,-157],[-599,130,-132],[-620,118,104],[-660,66,143],[-680,3,130],[-652,3,176],[-579,85,-209],[-559,3,-236],[-629,3,-196],[-579,66,216],[-584,3,225],[-580,114,178],[-438,3,273],[-437,142,-213],[-440,85,-255],[-549,155,-59],[-467,170,142],[-388,173,-139],[-448,134,223],[-452,3,-266],[-149,85,275],[-290,3,285],[-12,171,128],[-278,3,-288],[-128,116,-260],[148,3,292],[88,3,-278],[15,133,226],[-20,143,-193],[-126,188,-110],[-18,167,79],[5,170,-137],[18,151,176],[-44,184,197],[-23,127,262],[177,15,282],[-6,120,-242],[137,32,-254],[182,32,-41],[289,17,263],[437,3,278],[225,19,-234],[363,3,-240],[314,47,-232],[377,56,258],[357,96,36],[393,17,-71],[495,46,-150],[550,3,-200],[628,68,154],[559,3,258],[664,3,-118],[677,3,170],[697,38,16],[703,3,17]],
    faces: [[0,1,2],[2,1,3],[3,1,4],[0,2,5],[2,6,5],[2,3,6],[3,7,6],[3,8,7],[9,4,10],[9,8,4],[1,10,4],[10,11,9],[12,13,14],[14,5,6],[3,4,8],[9,11,15],[11,16,15],[6,7,12],[8,9,17],[9,15,17],[16,18,15],[6,12,14],[19,20,12],[12,7,19],[7,8,21],[17,22,8],[7,23,19],[7,21,23],[8,22,21],[17,24,22],[24,17,15],[24,15,18],[20,25,13],[20,13,12],[21,22,23],[26,18,27],[26,24,18],[22,28,23],[25,20,29],[19,30,20],[27,31,26],[29,30,32],[29,20,30],[33,28,22],[23,28,34],[19,34,30],[23,34,19],[28,33,34],[33,22,24],[24,26,33],[35,36,37],[36,38,37],[36,39,38],[39,40,41],[39,26,40],[26,41,40],[37,30,35],[42,30,37],[39,41,38],[26,31,41],[37,43,42],[44,38,41],[44,37,38],[37,44,43],[32,30,42],[42,43,32],[43,44,45],[44,41,45],[41,31,45],[31,46,45],[32,43,47],[43,45,47],[32,47,48],[47,45,50],[49,47,51],[47,50,51],[49,52,48],[49,51,52],[51,46,52],[51,50,46],[52,53,48],[54,53,55],[52,55,53],[54,48,53],[46,56,52],[56,55,52],[55,57,54],[55,58,59],[55,56,58],[57,59,60],[57,55,59],[59,58,60]],
    lip: [26, 30, 35, 36, 39], tuck: [33, 34] },
};

// The flange's outer edge, [x, z] in millimetres: the corners of the detailed ragged edge that matter most.
const FLANGE = {
  baseline: [[619,244],[518,285],[188,313],[-322,302],[-521,272],[-619,228],[-674,178],[-699,135],[-718,0],[-701,-135],[-648,-205],[-555,-260],[-364,-297],[-94,-307],[280,-275],[520,-229],[588,-199],[676,-132],[697,-90],[716,35],[702,157]],
  under: [[-701,-135],[-618,-225],[-446,-289],[-94,-307],[407,-255],[588,-199],[676,-132],[716,35],[702,157],[554,278],[188,313],[-406,295],[-619,228],[-699,135]],
};

// Sides of the neck, the cap and the spout's base, and where along the pump tube its joints are.
const PARTS = {
  baseline: { neck: 7, cap: 10, base: 10, tube: [0, 0.24, 0.5, 1] },
  under: { neck: 5, cap: 6, base: 6, tube: [0, 0.5, 1] },
};

// ---------- helpers ----------
const hash = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function vn(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
function fbm(x, y, oct) {
  let s = 0, amp = 0.5, tot = 0, f = 1;
  for (let o = 0; o < oct; o++) { s += amp * vn(x * f, y * f); tot += amp; amp *= 0.5; f *= 2; }
  return s / tot;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => a + (b - a) * k;

// ---------- shape ----------
function zc(x) { const t = clamp((x + L) / (2 * L)); return 0.035 * Math.pow(sstep(0.3, 1, t), 1.2); }
function edgeW(x, side) {
  const xc = clamp(x, -L, L);
  const q = Math.abs(xc) / L, t = (xc + L) / (2 * L);
  let w = WM * Math.pow(Math.max(0, 1 - q * q * q), 1 / 3) * (1 - 0.1 * t);
  w *= 1 + 0.07 * sstep(0.55, 0.85, t) * (vn(xc * 9 + side * 7, 2.5) * 2 - 1);
  return w;
}
const FOLDS = [[-0.52, 0.010, 0.05], [-0.33, 0.012, 0.055], [-0.13, 0.010, 0.05]];
function pillowW(x) { return (1 - sstep(-0.03, 0.22, x)) * Math.sqrt(1 - Math.pow(1 - clamp((x + L) / 0.3), 2)); }
// all fold additions (big soft folds on the pillow, crumples on the flat end)
function foldF(x, z, zn) {
  const az = Math.abs(zn);
  const wz = Math.pow(Math.max(0, 1 - az * az * az), 0.6);
  let f = 0;
  const pw = pillowW(x);
  for (const [c, a, s] of FOLDS) {
    const xc = c + 0.09 * zn + 0.025 * Math.sin(zn * 3.1 + c * 11);
    const d = (x - xc) / s, d2 = (x - xc - 1.9 * s) / (s * 1.1);
    f += a * Math.exp(-d * d) - a * 0.45 * Math.exp(-d2 * d2);
  }
  f *= pw * wz;
  const tw = sstep(0.12, 0.3, x);
  const rr = 1 - Math.abs(2 * fbm(x * 7 + 3, z * 11, 3) - 1);
  f += 0.014 * tw * rr * rr * (1 - az * az);
  const w6 = 1 - Math.pow(az, 6);
  const x1 = 0.56 + 0.1 * zn, x2 = 0.665 - 0.07 * zn;
  f += 0.042 * Math.exp(-(((x - x1) / 0.05) ** 2)) * w6;
  f += 0.026 * Math.exp(-(((x - x2) / 0.04) ** 2)) * w6;
  // small gathers toward the corners
  f += 0.004 * (1 - Math.abs(2 * fbm(x * 16, z * 30, 2) - 1)) * sstep(0.5, 0.95, az) * (1 - az);
  return f;
}
function topAt(x, z) {
  const c = zc(x), zq = z - c, side = zq > 0 ? 1 : -1, W = edgeW(x, side);
  const zn = W > 1e-4 ? clamp(zq / W, -1, 1) : 1;
  return topZN(x, z, zn);
}
function topZN(x, z, zn) {
  const az = Math.abs(zn);
  if (az >= 0.9999) return 0.004;
  const sec = Math.pow(Math.max(0, 1 - Math.pow(az, 4.5)), 0.5);
  const tailBase = 0.006 * sstep(0, 0.25, x) * (1 - az * az);
  return 0.004 + HP * pillowW(x) * sec + tailBase + foldF(x, z, zn);
}
const toX = (px) => px / PX - L;
const toZ = (py) => py / PX - ZOFF;
const uvOf = (x, z) => [(x + L) * PX / TEX, 1 - (z + ZOFF) * PX / TEX];

// The detailed model's own two surfaces, used only for the shading: a function from a place on the plan to its normal.
function softNormals() {
  const NX = 38, NZ = 10, NS = 10, NW = 8;
  const grid = (rows, cols, at) => {
    const pos = [], idx = [];
    for (let a = 0; a <= rows; a++) for (let b = 0; b <= cols; b++) pos.push(...at(a, b));
    for (let a = 0; a < rows; a++) for (let b = 0; b < cols; b++) {
      const p = a * (cols + 1) + b, q = p + cols + 1;
      idx.push(p, p + 1, q, p + 1, q + 1, q);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal.array, s = Math.sign(n[(Math.floor(rows / 2) * (cols + 1) + cols / 2) * 3 + 1]);
    return (a, b) => {   // a, b: fractions of the grid's rows and columns
      a = clamp(a, 0, rows - 0.001); b = clamp(b, 0, cols - 0.001);
      const i = Math.floor(a), j = Math.floor(b), fa = a - i, fb = b - j, o = [0, 0, 0];
      for (const [di, dj, w] of [[0, 0, (1 - fa) * (1 - fb)], [0, 1, (1 - fa) * fb], [1, 0, fa * (1 - fb)], [1, 1, fa * fb]])
        for (let k = 0; k < 3; k++) o[k] += s * w * n[((i + di) * (cols + 1) + j + dj) * 3 + k];
      const l = Math.hypot(...o) || 1;
      return [o[0] / l, o[1] / l, o[2] / l];
    };
  };
  const rowX = (i) => { const s = i / NX; return -L + 2 * L * (0.25 * (1 - Math.cos(Math.PI * s)) + 0.5 * s); };
  const body = grid(NX, NZ, (i, j) => {
    const x = rowX(i), zn = -Math.cos((Math.PI * j) / NZ), z = zc(x) + zn * edgeW(x, zn > 0 ? 1 : -1);
    return [x, topZN(x, z, zn), z];
  });
  const fold = (w) => 0.40 + 0.035 * w;
  const edge = (w) => -0.09 + 0.05 * Math.sin(w * 2.4 + 0.6) + 0.025 * (vn(Math.acos(clamp(-w, -1, 1)) / Math.PI * NW * 3.1, 4) * 2 - 1);
  const flap = grid(NS, NW, (a, b) => {
    const s = a / NS, w = -Math.cos((Math.PI * b) / NW), x = mix(fold(w), edge(w), s);
    const z = zc(x) + w * 0.95 * edgeW(x, w > 0 ? 1 : -1);
    let y = topAt(x, z);
    if (a > 0) y += 0.008;
    y += 0.07 * Math.pow(Math.sin(Math.PI * clamp(s / 0.22)), 0.8) * (1 - 0.5 * Math.abs(w));
    y += 0.006 * Math.sin(w * 5 + s * 4) * sstep(0.2, 0.6, s);
    if (a === NS) y += 0.006;
    return [x, y, z];
  });
  return (x, z, onFlap) => {
    x = clamp(x, -0.995 * L, 0.995 * L);
    const zq = z - zc(x), zn = clamp(zq / edgeW(x, zq > 0 ? 1 : -1), -1, 1), w = zn / 0.95;
    if (onFlap && Math.abs(w) <= 1 && x < fold(w)) return flap(NS * clamp((x - fold(w)) / (edge(w) - fold(w))), Math.acos(-w) / Math.PI * NW);
    let lo = 0, hi = NX;
    while (hi - lo > 0.01) { const m = (lo + hi) / 2; if (rowX(m) < x) lo = m; else hi = m; }
    return body(lo, Math.acos(-zn) / Math.PI * NZ);
  };
}

// ---------- texture ----------
// The skin fills y 0..512, seen from straight above. Below it a strip with the spout, the tube and the tube's dark end;
// then the flat sheet the skin rests on, which is the welded flange outside the skin and the underside inside it.
const PATCH = { x: 205, y: 329, h: 42 };
const STRIP = { cap: [0, 518, 256, 594], disc: [720, 518, 796, 594], tube: [300, 518, 556, 594], end: [600, 518, 700, 594] };
const SHEET = { x: 10, y: 600, k: 680, x0: -0.722, z0: -0.312, w: 990, h: 424 };   // k: pixels per metre
const sheetUV = (x, z) => [(SHEET.x + (x - SHEET.x0) * SHEET.k) / TEX, 1 - (SHEET.y + (z - SHEET.z0) * SHEET.k) / TEX];

function paintTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const ctx = cv.getContext("2d");
  const R = rng(11);
  ctx.fillStyle = "#4a463c";
  ctx.fillRect(0, 0, TEX, TEX);

  const img = ctx.createImageData(BODY_W, BODY_H);
  const d = img.data;
  for (let py = 0; py < BODY_H; py++) {
    const z = toZ(py);
    for (let px = 0; px < BODY_W; px++) {
      const x = clamp(toX(px), -0.99 * L, 0.99 * L);
      const zq = z - zc(x), side = zq > 0 ? 1 : -1, W = edgeW(x, side);
      const zn = clamp(zq / W, -1, 1), az = Math.abs(zn);   // past the outline the side's colour carries on
      const o = (py * BODY_W + px) * 4;
      const gn = (hash(px, py) - 0.5) * 26;
      const n1 = fbm(x * 3.5, z * 3.5 + 10, 4), n2 = fbm(x * 11 + 3, z * 11, 3);
      const sd = sstep(0.55, 1, az);
      let r = 62, g = 106, b = 148;
      r *= 1 - 0.3 * sd; g *= 1 - 0.25 * sd; b *= 1 - 0.2 * sd;
      // cloudy haze and sun chalk, strongest on top
      const k = clamp(0.12 + 0.55 * n1 + 0.18 * (n2 - 0.5) - 0.45 * sd, 0, 0.7);
      r = mix(r, 150, k); g = mix(g, 172, k); b = mix(b, 184, k);
      const blot = 0.84 + 0.32 * n2;
      r *= blot; g *= blot; b *= blot;
      const fv = foldF(x, z, clamp(zn, -1, 1));
      // dust in the valleys, pale scuffs on the crests
      const dust = clamp(-fv * 85) * (0.5 + n2) * 0.75 + clamp((0.012 - fv) * 4) * 0.0;
      r = mix(r, 152, clamp(dust)); g = mix(g, 138, clamp(dust)); b = mix(b, 108, clamp(dust));
      const pk = clamp(fv * 80 - 0.25) * (0.4 + n2);
      r = mix(r, 200, pk * 0.45); g = mix(g, 212, pk * 0.45); b = mix(b, 214, pk * 0.45);
      // fine wrinkles as soft pairs of light and shadow, gathering toward the corners
      const cw = sstep(0.35, 1, az), tl = sstep(0.1, 0.3, x);
      const amp = 0.18 + 0.55 * cw + 0.4 * tl;
      const ang = (zn > 0 ? 1 : -1) * 0.8 * cw * (x < -0.1 ? 1 : -1) + (vn(x * 3, z * 3) - 0.5) * 0.8 * tl + 0.5 * tl;
      const cs = Math.cos(ang), sn = Math.sin(ang);
      const u1 = x * cs + z * sn, v1 = -x * sn + z * cs;
      const A = fbm(u1 * 9, v1 * 85 + 4, 3), B = fbm(u1 * 9, (v1 + 0.0045) * 85 + 4, 3);
      const e = (B - A) * amp * 85;
      r += e; g += e; b += e;
      // welded edge band, pale and scuffed; grime beside it
      const ds = 1 - az;
      const sw = (1 - sstep(0.015, 0.05, ds)) * (0.35 + 0.65 * vn(x * 70, z * 70));
      r = mix(r, 178, sw * 0.7); g = mix(g, 188, sw * 0.7); b = mix(b, 188, sw * 0.7);
      const sg = clamp(1 - ds / 0.14) * (0.35 + 0.9 * n2) * 0.55;
      r = mix(r, 84, sg); g = mix(g, 78, sg); b = mix(b, 62, sg);
      // mud low on the sides
      if (az > 0.8 && n1 > 0.5) {
        const m = clamp((n1 - 0.5) * 4) * 0.5 * sstep(0.8, 1, az);
        r = mix(r, 100, m); g = mix(g, 84, m); b = mix(b, 60, m);
      }
      d[o] = clamp(r + gn, 0, 255); d[o + 1] = clamp(g + gn, 0, 255);
      d[o + 2] = clamp(b + gn, 0, 255); d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // specks 1-4 px
  for (let i = 0; i < 9000; i++) {
    const x = R() * BODY_W, y = R() * BODY_H, s = 1 + Math.floor(R() * 3.5);
    ctx.fillStyle = R() < 0.5 ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.13)";
    ctx.fillRect(x, y, s, s);
  }
  for (let i = 0; i < 420; i++) {
    const x = R() * BODY_W, y = R() * BODY_H, rr = 3 + R() * 9;
    ctx.fillStyle = `rgba(150,135,105,${0.03 + R() * 0.05})`;
    ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill();
  }

  // printed label on the full end, faded, chipped and cracked
  const pc = document.createElement("canvas");
  pc.width = BODY_W; pc.height = BODY_H;
  const p = pc.getContext("2d");
  p.save(); p.translate(165, 215); p.rotate(-0.03);
  p.fillStyle = "rgba(232,236,232,0.75)";
  p.textBaseline = "middle";
  p.font = "bold 50px sans-serif"; p.fillText("AQUA-SAC", -125, -50);
  p.font = "bold 26px sans-serif"; p.fillText("TUB RESERVE  150 L", -123, -8);
  p.fillRect(-125, 14, 250, 4);
  p.font = "15px sans-serif"; p.fillText("FILL TO LINE  -  DO NOT DRINK", -123, 34);
  p.strokeStyle = "rgba(232,236,232,0.75)"; p.lineWidth = 5;
  p.strokeRect(70, 52, 52, 52);
  p.beginPath(); p.moveTo(80, 96); p.lineTo(96, 66); p.lineTo(112, 96); p.stroke();
  p.restore();
  p.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 900; i++) {
    const x = 20 + R() * 300, y = 120 + R() * 190, s = 1 + R() * 4;
    p.fillStyle = `rgba(0,0,0,${0.4 + R() * 0.6})`;
    p.fillRect(x, y, s * (1 + R()), s);
  }
  p.lineWidth = 1.2; p.strokeStyle = "rgba(0,0,0,0.9)";
  for (let i = 0; i < 40; i++) {   // crazing: short branching cracks
    let x = 30 + R() * 280, y = 130 + R() * 170;
    p.beginPath(); p.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (R() - 0.5) * 22; y += (R() - 0.5) * 22; p.lineTo(x, y); }
    p.stroke();
  }
  p.fillStyle = "rgba(0,0,0,0.3)"; p.fillRect(150, 120, 90, 190);
  ctx.drawImage(pc, 0, 0);

  // glued repair patch: a pale scuffed square of film, edges catching light and shadow
  const { x: qx, y: qy, h: ph } = PATCH;
  ctx.save();
  ctx.fillStyle = "rgba(150,120,50,0.45)";           // glue squeezed out
  ctx.fillRect(qx - ph - 4, qy - ph - 4, ph * 2 + 8, ph * 2 + 8);
  ctx.fillStyle = "#c9d2d2"; ctx.fillRect(qx - ph, qy - ph, ph * 2, ph * 2);
  const pd = ctx.getImageData(qx - ph, qy - ph, ph * 2, ph * 2);
  for (let j = 0; j < ph * 2; j++) for (let i = 0; i < ph * 2; i++) {
    const o = (j * ph * 2 + i) * 4, n = fbm(i / 16, j / 16, 2), gg = (hash(i + 7, j + 3) - 0.5) * 10;
    const edge = Math.min(i, j, ph * 2 - 1 - i, ph * 2 - 1 - j);
    let sh = 0;
    if (j < 3 || i < 3) sh = 22; if (j > ph * 2 - 4 || i > ph * 2 - 4) sh = -28;
    const dirt = clamp((0.55 - n) * 2) * 0.5 + clamp(1 - edge / 10) * 0.25;
    pd.data[o] = clamp(mix(201, 120, dirt) + gg + sh, 0, 255);
    pd.data[o + 1] = clamp(mix(210, 108, dirt) + gg + sh, 0, 255);
    pd.data[o + 2] = clamp(mix(210, 84, dirt) + gg + sh, 0, 255);
  }
  ctx.putImageData(pd, qx - ph, qy - ph);
  // where the corner lifts: dirty glue and shadow underneath
  ctx.fillStyle = "rgba(70,56,30,0.85)";
  ctx.beginPath(); ctx.moveTo(qx + ph, qy + ph - 36); ctx.lineTo(qx + ph - 36, qy + ph); ctx.lineTo(qx + ph, qy + ph); ctx.fill();
  ctx.restore();

  // scratches and scuffs, mostly on the crests and the dragged side
  for (let i = 0; i < 260; i++) {
    const x = R() * BODY_W, y = BODY_H * (R() < 0.6 ? 0.45 + 0.5 * R() : R());
    const len = 8 + R() * 40, a2 = (R() - 0.5) * 0.6;
    ctx.strokeStyle = R() < 0.7 ? `rgba(225,235,238,${0.15 + R() * 0.25})` : `rgba(20,25,28,${0.10 + R() * 0.15})`;
    ctx.lineWidth = 1 + R() * 1.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a2) * len, y + Math.sin(a2) * len); ctx.stroke();
  }

  // the sheet: a pale welded flange outside the skin's foot, dull dirty film inside it
  {
    const im = ctx.createImageData(SHEET.w, SHEET.h), d = im.data;
    for (let py = 0; py < SHEET.h; py++) for (let px = 0; px < SHEET.w; px++) {
      const x = px / SHEET.k + SHEET.x0, z = py / SHEET.k + SHEET.z0, xc = clamp(x, -0.985 * L, 0.985 * L);
      const zq = z - zc(xc), W = edgeW(xc, zq > 0 ? 1 : -1);
      // millimetres inside the foot, near enough: the outline is steep at the two ends
      const slope = (edgeW(clamp(xc + 0.01, -L, L), zq > 0 ? 1 : -1) - edgeW(clamp(xc - 0.01, -L, L), zq > 0 ? 1 : -1)) / 0.02;
      const inside = ((W - Math.abs(zq)) / Math.hypot(1, slope) - Math.abs(x - xc) * 0.8) * 1000;
      const o = (py * SHEET.w + px) * 4, gn = (hash(px + 3, py + 600) - 0.5) * 26;
      const n = fbm((x + z) * 18, (z - x) * 18 + 7, 3), n2 = fbm(x * 9, z * 9 + 20, 4);
      // the flange, as the detailed model has it
      const gm = clamp((n - 0.4) * 2) * 0.5;
      let r = mix(mix(156, 96, gm), 60, clamp(1 - Math.abs(inside) / 5) * 0.35), g = mix(mix(171, 90, gm), 56, clamp(1 - Math.abs(inside) / 5) * 0.35), b = mix(mix(176, 76, gm), 48, clamp(1 - Math.abs(inside) / 5) * 0.35);
      const k = sstep(3, 9, inside);
      if (k > 0) {   // the underside: blue film, wet dirt in clouds, a pale weld line round the edge
        const m = clamp((n2 - 0.32) * 2) * 0.6, e = clamp(1 - Math.abs(inside - 14) / 5) * 0.5;
        let r2 = mix(62, 108, m), g2 = mix(100, 104, m), b2 = mix(134, 92, m);
        const q = sstep(0.18, 0.27, x) * (1 - sstep(0.41, 0.5, x)) * (1 - sstep(50, 130, inside));   // seen through the roll's open ends: clean blue film
        r2 = mix(r2, 50, q); g2 = mix(g2, 86, q); b2 = mix(b2, 124, q);
        r2 = mix(r2, 160, e); g2 = mix(g2, 172, e); b2 = mix(b2, 174, e);
        const A = fbm(x * 9, z * 70, 3) - fbm(x * 9, z * 70 + 0.35, 3);
        r = mix(r, r2 + A * 28, k); g = mix(g, g2 + A * 28, k); b = mix(b, b2 + A * 28, k);
      }
      d[o] = clamp(r + gn, 0, 255); d[o + 1] = clamp(g + gn, 0, 255); d[o + 2] = clamp(b + gn, 0, 255); d[o + 3] = 255;
    }
    ctx.putImageData(im, SHEET.x, SHEET.y);
  }

  // cap and spout: yellowed white plastic with painted ribs. The drawing runs up the spout: cap on top, neck below.
  const plain = (r, g, b) => `rgb(${clamp(r, 0, 255) | 0},${clamp(g, 0, 255) | 0},${clamp(b, 0, 255) | 0})`;
  for (const [x0, y0, x1, y1] of [STRIP.cap, STRIP.disc]) {
    for (let py = y0; py < y1; py++) for (let px = x0; px < x1; px++) {
      const sy = 570 + (py - y0) * 170 / (y1 - y0);
      const n = fbm(px / 30, sy / 30, 3), n2 = fbm(px / 7, sy / 7, 2);
      let r = 178, g = 174, b = 146;
      const gm = clamp((0.55 - n) * 2) * 0.55;
      r = mix(r, 104, gm); g = mix(g, 94, gm); b = mix(b, 70, gm);
      const rib = Math.sin(px * 2 * Math.PI / 8) * (x0 ? 5 : 14), bl = 0.85 + 0.3 * n2, gn = (hash(px, py) - 0.5) * 22 + rib;
      ctx.fillStyle = plain(r * bl + gn, g * bl + gn, b * bl + gn);
      ctx.fillRect(px, py, 1, 1);
    }
    // the gap between the cap and the thread collar below it, and the shade under the cap
    if (x0) {   // the top of the cap and the base: a soft dark edge
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, g = ctx.createRadialGradient(cx, cy, 28, cx, cy, 39);
      g.addColorStop(0, "rgba(70,60,38,0)"); g.addColorStop(1, "rgba(70,60,38,0.45)");
      ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      continue;
    }
    ctx.fillStyle = "rgba(60,52,34,0.28)"; ctx.fillRect(x0, y0 + 30, x1, 2);
    ctx.fillStyle = "rgba(60,52,34,0.30)"; ctx.fillRect(x0, y0 + 40, x1, 8);
  }
  // pump tube: dull cloudy vinyl, and its dark open end
  {
    const [x0, y0, x1, y1] = STRIP.tube;
    for (let py = y0; py < y1; py++) for (let px = x0; px < x1; px++) {
      const n = fbm(px / 25, py / 10, 3);
      const gm = clamp((0.5 - n) * 2) * 0.5, gn = (hash(px, py) - 0.5) * 22;
      ctx.fillStyle = plain(mix(176, 96, gm) + gn, mix(172, 88, gm) + gn, mix(150, 70, gm) + gn);
      ctx.fillRect(px, py, 1, 1);
    }
    const [ex, ey, fx, fy] = STRIP.end;
    ctx.fillStyle = "#2c2a26"; ctx.fillRect(ex, ey, fx - ex, fy - ey);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- the skin ----------

// Which faces belong to the flap's side: everything joined to the free edge without crossing a tucked corner's faces
function flapFaces(skin) {
  const tuck = new Set(skin.tuck), lipX = skin.lip.map((i) => skin.points[i]).sort((a, b) => a[2] - b[2]);
  const edgeAt = (z) => {
    let k = 0; while (k < lipX.length - 2 && z > lipX[k + 1][2]) k++;
    return mix(lipX[k][0], lipX[k + 1][0], clamp((z - lipX[k][2]) / (lipX[k + 1][2] - lipX[k][2])));
  };
  return skin.faces.map((f) => {
    if (f.some((i) => tuck.has(i))) return false;
    const c = [0, 2].map((k) => f.reduce((s, i) => s + skin.points[i][k], 0) / 3);
    return c[0] > edgeAt(c[1]);
  });
}

function skinMesh(skin, normals, NT) {
  const onFlap = flapFaces(skin), pos = [], nor = [], uv = [], idx = [], ids = new Map();
  const add = (i, f) => {
    const key = i * 2 + (f ? 1 : 0);
    if (!ids.has(key)) {
      const [x, y, z] = skin.points[i].map((v) => v / 1000);
      ids.set(key, pos.length / 3);
      pos.push(x, y, z); uv.push(...uvOf(x, z)); nor.push(...normals(x, z, f));
    }
    return ids.get(key);
  };
  skin.faces.forEach((t, k) => idx.push(...t.map((i) => add(i, onFlap[k]))));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);

  // The normal map: at every texel, the turn from the skin's own smooth normal to the detailed surface's.
  const cv = document.createElement("canvas"); cv.width = cv.height = NT;
  const ctx = cv.getContext("2d"), im = ctx.createImageData(NT, NT), d = im.data, done = new Uint8Array(NT * NT);
  for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = 128; d[i + 2] = d[i + 3] = 255; }
  const V = (a, i) => new THREE.Vector3().fromArray(a, i * 3);
  const order = skin.faces.map((_, k) => k).sort((a, b) => onFlap[a] - onFlap[b]);   // the flap last, over the tucked part
  for (const pass of [2.5, 0]) for (const k of order) {   // first a little past each face's edges, then the faces themselves
    const [a, b, c] = idx.slice(k * 3, k * 3 + 3), P = [a, b, c].map((i) => V(pos, i)), N = [a, b, c].map((i) => V(nor, i));
    const U = [a, b, c].map((i) => [uv[i * 2] * NT, (1 - uv[i * 2 + 1]) * NT]);
    const e1 = P[1].clone().sub(P[0]), e2 = P[2].clone().sub(P[0]);
    const du1 = U[1][0] - U[0][0], dv1 = -(U[1][1] - U[0][1]), du2 = U[2][0] - U[0][0], dv2 = -(U[2][1] - U[0][1]);
    const det = (U[1][0] - U[0][0]) * (U[2][1] - U[0][1]) - (U[2][0] - U[0][0]) * (U[1][1] - U[0][1]);
    if (Math.abs(det) < 1e-6) continue;
    const longest = Math.max(...[0, 1, 2].map((i) => Math.hypot(U[i][0] - U[(i + 1) % 3][0], U[i][1] - U[(i + 1) % 3][1]))), slack = pass * longest / Math.abs(det);
    const lo = [0, 1].map((q) => Math.max(0, Math.floor(Math.min(...U.map((u) => u[q])) - pass))), hi = [0, 1].map((q) => Math.min(NT - 1, Math.ceil(Math.max(...U.map((u) => u[q])) + pass)));
    for (let y = lo[1]; y <= hi[1]; y++) for (let x = lo[0]; x <= hi[0]; x++) {
      const qx = x + 0.5 - U[0][0], qy = y + 0.5 - U[0][1];
      const w1 = (qx * (U[2][1] - U[0][1]) - (U[2][0] - U[0][0]) * qy) / det, w2 = ((U[1][0] - U[0][0]) * qy - qx * (U[1][1] - U[0][1])) / det;
      if (w1 < -slack || w2 < -slack || 1 - w1 - w2 < -slack) continue;
      const n = N[0].clone().multiplyScalar(1 - w1 - w2).addScaledVector(N[1], w1).addScaledVector(N[2], w2).normalize();
      // the same frame three.js builds from the picture's direction across the face
      const p1 = e2.clone().cross(n), p0 = n.clone().cross(e1);
      const T = p1.clone().multiplyScalar(du1).addScaledVector(p0, du2), B = p1.clone().multiplyScalar(dv1).addScaledVector(p0, dv2);
      const s = 1 / Math.sqrt(Math.max(T.dot(T), B.dot(B))) * Math.sign(-det || 1);
      T.multiplyScalar(s); B.multiplyScalar(s);
      const want = new THREE.Vector3(...normals((x + 0.5) / NT * TEX / PX - L, (y + 0.5) / NT * TEX / PX - ZOFF, onFlap[k]));
      const m = new THREE.Matrix3().set(T.x, B.x, n.x, T.y, B.y, n.y, T.z, B.z, n.z).invert();
      want.applyMatrix3(m); want.z = Math.max(want.z, 0.15); want.normalize();
      const o = (y * NT + x) * 4;
      d[o] = (want.x * 0.5 + 0.5) * 255; d[o + 1] = (want.y * 0.5 + 0.5) * 255; d[o + 2] = (want.z * 0.5 + 0.5) * 255;
    }
  }
  ctx.putImageData(im, 0, 0);
  const normalMap = new THREE.CanvasTexture(cv); normalMap.colorSpace = THREE.NoColorSpace; normalMap.anisotropy = 4;
  return { geometry: g, normalMap };
}

// The height of the skin at a place on the plan, for the things that sit on it
function skinTop(skin) {
  const P = skin.points;
  return (x, z) => {
    x *= 1000; z *= 1000;
    let best = 0;
    for (const f of skin.faces) {
      const [a, b, c] = f.map((i) => P[i]), d = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
      const w1 = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / d, w2 = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / d;
      if (w1 >= -1e-6 && w2 >= -1e-6 && w1 + w2 <= 1 + 1e-6) best = Math.max(best, a[1] + w1 * (b[1] - a[1]) + w2 * (c[1] - a[1]));
    }
    return best / 1000;
  };
}

// ---------- small parts ----------

function geometry(pos, nor, uvs, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  if (nor) g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals();
  return g;
}
const inStrip = ([x0, y0, x1, y1], u, v) => [mix(x0, x1, u) / TEX, 1 - mix(y1, y0, v) / TEX];

export default function make(step) {
  const which = step === "under" ? "under" : "baseline", skin = SKINS[which], parts = PARTS[which];
  const group = new THREE.Group(); group.name = "bathtub water bladder";
  const { geometry: skinGeo, normalMap } = skinMesh(skin, softNormals(), 1024);
  const mat = new THREE.MeshStandardMaterial({ map: paintTexture(), normalMap, roughness: 0.55, metalness: 0, side: THREE.DoubleSide, name: "vinyl" });
  const put = (name, geo, parent = group) => { const m = new THREE.Mesh(geo, mat); m.name = name; parent.add(m); return m; };
  const top = skinTop(skin);

  put("skin and flap", skinGeo);

  // ---- the welded flange and the underside: one flat sheet the skin stands on ----
  {
    const out = FLANGE[which].map(([x, z]) => [x / 1000, z / 1000]);
    const shape = THREE.ShapeUtils.triangulateShape(out.map(([x, z]) => new THREE.Vector2(x, z)), []);
    const idx = [];
    for (const [a, b, c] of shape) { const s = (out[b][1] - out[a][1]) * (out[c][0] - out[a][0]) - (out[b][0] - out[a][0]) * (out[c][1] - out[a][1]); idx.push(...(s > 0 ? [a, b, c] : [a, c, b])); }
    put("flange and underside", geometry(out.flatMap(([x, z]) => [x, 0.003, z]), out.flatMap(() => [0, 1, 0]), out.flatMap(([x, z]) => sheetUV(x, z)), idx));
  }

  // ---- the patch's lifted corner ----
  {
    const { x: qx, y: qy, h: ph } = PATCH, pos = [], uvs = [];
    for (const [px, py, lift] of [[qx + ph, qy + ph - 36, 0.0025], [qx + ph - 36, qy + ph, 0.0025], [qx + ph - 4, qy + ph - 4, 0.014]]) {
      pos.push(toX(px), top(toX(px), toZ(py)) + lift, toZ(py)); uvs.push((px - 5) / TEX, 1 - (py - 5) / TEX);
    }
    put("patch corner", geometry(pos, null, uvs, [0, 1, 2]));
  }

  // ---- the spout: a low cone for the welded base, then neck, flare and cap in one ----
  const cx = -0.2, cz = -0.04, cy = topAt(cx, cz) - 0.002, dd = 0.02;
  const spout = new THREE.Group(); spout.name = "spout";
  spout.position.set(cx, cy, cz);
  spout.rotation.z = Math.atan((topAt(cx + dd, cz) - topAt(cx - dd, cz)) / (2 * dd));
  spout.rotation.x = -Math.atan((topAt(cx, cz + dd) - topAt(cx, cz - dd)) / (2 * dd));
  group.add(spout);
  {
    // radius, height, sides, up the picture, the normal's rise. Corners stand a little out, so the width stays the same.
    const { neck, cap } = parts, wide = (n) => 1.01 * (1 + 0.16 * (1 - Math.cos(Math.PI / n)));
    const rings = [[0.0315, 0.008, neck, 0, 0.1], [0.0275, 0.040, neck, 0.42, 0.1], [0.0355, 0.0425, cap, 0.5, -0.5], [0.036, 0.078, cap, 1, 0.15]];
    const pos = [], nor = [], uvs = [], idx = [], starts = [];
    for (const [r, y, n, v, up] of rings) {
      starts.push(pos.length / 3);
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * 2 * Math.PI, m = new THREE.Vector3(Math.sin(a), up, Math.cos(a)).normalize(), w = r * wide(n);
        pos.push(Math.sin(a) * w, y, Math.cos(a) * w); nor.push(m.x, m.y, m.z); uvs.push(...inStrip(STRIP.cap, i / n, v));
      }
    }
    for (let j = 0; j < rings.length - 1; j++) {   // walk up both rings together, always stepping the one that lags
      const n = rings[j][2], m = rings[j + 1][2], A = starts[j], B = starts[j + 1];
      for (let i = 0, k = 0; i < n || k < m;) {
        if (k === m || (i < n && (i + 0.5) / n <= (k + 0.5) / m)) { idx.push(A + i, A + i + 1, B + k); i++; }
        else { idx.push(A + i, B + k + 1, B + k); k++; }
      }
    }
    const first = pos.length / 3;   // the cap's flat top
    for (let i = 0; i < cap; i++) { const a = (i / cap) * 2 * Math.PI, w = 0.036 * wide(cap); pos.push(Math.sin(a) * w, 0.078, Math.cos(a) * w); nor.push(0, 1, 0); uvs.push(...inStrip(STRIP.disc, 0.5 + 0.5 * Math.sin(a), 0.5 + 0.5 * Math.cos(a))); }
    for (let i = 1; i < cap - 1; i++) idx.push(first, first + i, first + i + 1);
    put("neck and cap", geometry(pos, nor, uvs, idx), spout);
  }
  {
    const n = parts.base, pos = [0, 0.016, 0], nor = [0, 1, 0], uvs = [...inStrip(STRIP.disc, 0.5, 0.5)], idx = [];
    const tilt = new THREE.Matrix4().makeRotationFromEuler(spout.rotation).setPosition(spout.position), back = tilt.clone().invert();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI, p = new THREE.Vector3(Math.sin(a) * 0.058, 0, Math.cos(a) * 0.058).applyMatrix4(tilt);
      p.y = Math.max(p.y + 0.003, top(p.x, p.z) + 0.002); p.applyMatrix4(back);
      const m = new THREE.Vector3(Math.sin(a), 1.6, Math.cos(a)).normalize();
      pos.push(p.x, p.y, p.z); nor.push(m.x, m.y, m.z); uvs.push(...inStrip(STRIP.disc, 0.5 + 0.5 * Math.sin(a), 0.5 + 0.5 * Math.cos(a)));
      idx.push(0, 1 + i, 1 + (i + 1) % n);
    }
    put("spout base", geometry(pos, nor, uvs, idx), spout);
  }

  // ---- the pump tube, cut short: three-sided, and no underside where it lies on the pillow ----
  {
    const path = [], N = 40;
    for (let k = 0; k <= N; k++) {
      const s = k / N, x = cx - 0.03 - 0.12 * s, z = cz + 0.025 + 0.09 * s + 0.015 * Math.sin(s * 5);
      path.push(new THREE.Vector3(x, mix(cy + 0.045, topAt(x, z) + 0.009, sstep(0, 0.5, s)), z));
    }
    const at = parts.tube, pts = at.map((s) => path[Math.round(s * N)]);
    const pos = [], nor = [], uvs = [], idx = [], r = 0.0108;
    pts.forEach((p, i) => {
      const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
      const right = new THREE.Vector3(0, 1, 0).cross(t).normalize(), up = t.clone().cross(right);
      for (let k = 0; k < 3; k++) {   // one lower edge, the ridge, the other lower edge
        const a = -Math.PI / 6 + (k * 2 * Math.PI) / 3, m = right.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)), q = p.clone().addScaledVector(m, r).addScaledVector(up, -0.002);
        pos.push(q.x, q.y, q.z); nor.push(m.x, m.y, m.z); uvs.push(...inStrip(STRIP.tube, at[i], k / 2));
      }
      if (i) for (let k = 0; k < 2; k++) { const b = i * 3 + k, a = b - 3; idx.push(a, a + 1, b, a + 1, b + 1, b); }
      if (i && at[i] <= 0.5) { const b = i * 3, a = b - 3; idx.push(a + 2, a, b + 2, a, b, b + 2); }   // the underside, where the tube hangs clear
    });
    const e = pos.length / 3, j = (pts.length - 1) * 3, t = pts.at(-1).clone().sub(pts.at(-2)).normalize();
    for (let k = 0; k < 3; k++) { pos.push(...pos.slice((j + k) * 3, (j + k) * 3 + 3)); nor.push(t.x, t.y, t.z); uvs.push(...inStrip(STRIP.end, k / 2, k % 2)); }
    idx.push(e, e + 1, e + 2);
    put("pump tube", geometry(pos, nor, uvs, idx));
  }
  return group;
}
