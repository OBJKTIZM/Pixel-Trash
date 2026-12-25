import * as THREE from "three";

// Weathervane: cut-steel rooster on an arrow, compass cross, mast with two balls,
// four-leg roof foot. Units are metres; outlines are written in millimetres.

const S = 512;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mm = (pts) => pts.map(([x, y]) => [x / 1000, y / 1000]);

const ROOSTER = [
  [-30, -4], [-10, 16], [-10, 70], [-64, 94], [-134, 112], [-124, 142],
  [-166, 154], [-152, 182], [-180, 202], [-176, 256], [-148, 298], [-102, 314], [-60, 298],
  [-38, 260], [-32, 224], [-62, 246], [-34, 192], [16, 192], [40, 222],
  [48, 274], [60, 312], [68, 334], [77, 322], [86, 342], [97, 338], [100, 322], [115, 322], [108, 299],
  [143, 272], [112, 262], [118, 232], [96, 242], [120, 184], [126, 144],
  [108, 100], [70, 76], [36, 70], [32, 14], [54, -4], [18, -4], [18, 68], [4, 68], [8, -4],
];
const WING = [[-56, 164], [-6, 182], [58, 166], [74, 134], [26, 104], [-32, 116]];
const HEAD = [[215, 50], [310, 0], [215, -50], [238, 0]];
const TAIL = [[0, 8], [-40, 56], [-130, 56], [-94, 0], [-130, -56], [-40, -56], [0, -8]];
const LETTERS = {
  N: [[-26, -35], [-13, -35], [-13, 13], [13, -35], [26, -35], [26, 35], [13, 35], [13, -13], [-13, 35], [-26, 35]],
  E: [[-22, -35], [24, -35], [24, -22], [-9, -22], [-9, -7], [17, -7], [17, 6], [-9, 6], [-9, 22], [24, 22], [24, 35], [-22, 35]],
  S: [[-24, -23], [-13, -35], [13, -35], [25, -23], [25, -5], [12, 6], [-11, 9], [-11, 22], [11, 22],
    [24, 24], [13, 35], [-13, 35], [-24, 23], [-24, 5], [-11, -6], [12, -9], [12, -22], [-11, -22]],
};

// ---------- texture ----------
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

function hash(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// atlas: pixel boxes
const R = { x: 10, y: 8, minX: -176, maxY: 342 };          // rooster, 1 px = 1 mm
const rpx = (x, y) => [R.x + (x - R.minX), R.y + (R.maxY - y)];
const BOX = {
  legs: [342, 8, 428, 244],
  ball: [342, 262, 434, 326],
  edge: [342, 340, 434, 362],
  tail: [10, 372, 150, 500],
  head: [166, 372, 272, 488],
  steel: [288, 372, 432, 504],
  mast: [446, 8, 506, 500],
};
const MAST_Y0 = 0.12, MAST_Y1 = 0.56;
const mastRow = (y) => BOX.mast[3] - 4 - ((y - MAST_Y0) / (MAST_Y1 - MAST_Y0)) * (BOX.mast[3] - BOX.mast[1] - 8);

function makeTexture() {
  seed = 7;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  g.fillStyle = "#4c4a46";
  g.fillRect(0, 0, S, S);

  // soft rust film: many faint small dabs
  const dab = (x, y, rx, ry, col, a) => {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${col},${a})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  const clip = (b, fn) => {
    g.save();
    g.beginPath();
    g.rect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
    g.clip();
    fn();
    g.restore();
  };
  const RUST = ["88,66,52", "82,63,51", "95,70,54", "73,57,47"];
  const rc = () => RUST[(rnd() * RUST.length) | 0];
  // film that starts at row y0 and runs down `len` px
  const film = (b, y0, len, n, a) => clip(b, () => {
    const w = b[2] - b[0];
    for (let i = 0; i < n; i++) {
      const x = b[0] + rnd() * w;
      const reach = len * (0.35 + 0.95 * noise(x / 9, y0 / 7));
      const t = Math.pow(rnd(), 1.5);
      dab(x, y0 + t * reach, 2.5 + rnd() * 4, 4 + rnd() * 10, rc(), a * 2.2 * (1 - t * 0.55));
    }
    for (let i = 0; i < n * 0.5; i++)
      dab(b[0] + rnd() * w, y0 + (rnd() - 0.35) * 7, 3 + rnd() * 4, 2 + rnd() * 4, rc(), a * 2.5);
  });

  // mast joints: top pivot, upper ball, cross, lower ball, foot hub
  film(BOX.mast, mastRow(0.540), 50, 170, 0.34);
  film(BOX.mast, mastRow(0.428), 54, 190, 0.36);
  film(BOX.mast, mastRow(0.318), 36, 130, 0.32);
  film(BOX.mast, mastRow(0.218), 62, 220, 0.36);
  film(BOX.mast, mastRow(0.160), 50, 200, 0.4);
  // balls: film gathered under the equator
  for (let x = BOX.ball[0]; x < BOX.ball[2]; x += 6)
    film([x, BOX.ball[1], x + 6, BOX.ball[3]], BOX.ball[1] + 31 + 13 * noise(x / 13, 3), 22, 22, 0.25);
  // tops of the foot straps, running down from the hub
  film(BOX.legs, BOX.legs[1] + 3, 92, 330, 0.36);

  // ----- rooster paint -----
  const pts = ROOSTER.map(([x, y]) => rpx(x, y));
  const dist = (px, py) => {
    let d = 1e9, inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay] = pts[j], [bx, by] = pts[i];
      const dx = bx - ax, dy = by - ay;
      const t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
      d = Math.min(d, Math.hypot(px - ax - dx * t, py - ay - dy * t));
      if (by > py !== ay > py && px < ax + ((py - ay) / dy) * dx) inside = !inside;
    }
    return inside ? d : -d;
  };
  const W = 338, H = 362;
  const img = g.getImageData(0, 0, W, H);
  // [x, y, reach]: tail, comb and beak tips, and the ends of the wing feathers
  const TIPS = [[-134, 112, 34], [-166, 154, 36], [-180, 202, 34], [-176, 256, 24], [-32, 224, 24],
    [-52, 160, 22], [-46, 141, 22], [-34, 120, 22], [143, 272, 16], [86, 342, 12]].map(([x, y, r]) => [...rpx(x, y), r]);
  const PAINT = [79, 87, 73], BARE = [110, 107, 100];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const d = dist(x + 0.5, y + 0.5);
      const n1 = noise(x / 34, y / 34), n2 = noise(x / 9 + 40, y / 9), n3 = noise(x / 3.5, y / 3.5 + 9);
      const wear = 1 + 12 * smooth(0.3, 0.85, n1) + 6 * (n2 - 0.5) + 3 * (n3 - 0.5);
      const small = y < R.y + 46 ? 0.4 : 1; // comb keeps more of its paint
      let paint = smooth(-3.5, 3.5, d - Math.max(2, wear * small));
      for (const [tx, ty, r] of TIPS)
        paint *= smooth(0.25, 1.05, Math.hypot(x - tx, y - ty) / r + (n2 - 0.5) * 0.7 + (n3 - 0.5) * 0.3);
      // a thin coat: the steel greys it, a little unevenly
      paint *= 0.86 + 0.14 * n1;
      const tone = 1 + (noise(x / 55 + 3, y / 55) - 0.5) * 0.16;
      for (let k = 0; k < 3; k++) img.data[i + k] = (BARE[k] + (PAINT[k] - BARE[k]) * paint) * tone;
    }
  g.putImageData(img, 0, 0);

  // tapered soft stroke along a quadratic curve, in rooster mm
  const stroke = (a, c, b, w, col, al, off = 0) => {
    const [ax, ay] = rpx(...a), [cx, cy] = rpx(...c), [bx, by] = rpx(...b);
    const n = 70;
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      const r = w * (0.25 + 0.75 * Math.sin(Math.PI * t));
      dab(u * u * ax + 2 * u * t * cx + t * t * bx + off * 0.4, u * u * ay + 2 * u * t * cy + t * t * by + off, r, r, col, al);
    }
  };
  const groove = (a, c, b, w = 2.6) => {
    stroke(a, c, b, w, "22,30,24", 0.34);
    stroke(a, c, b, w * 0.8, "150,166,146", 0.17, 2.6);
  };
  // sickle feathers of the tail
  groove([-48, 172], [-112, 128], [-128, 116], 2.4);
  groove([-48, 180], [-140, 160], [-160, 156]);
  groove([-46, 188], [-146, 204], [-174, 204]);
  groove([-46, 196], [-150, 300], [-164, 238], 3);
  groove([-46, 204], [-92, 318], [-52, 270]);
  groove([-58, 208], [-108, 260], [-118, 210], 2.2);
  // neck hackles
  groove([54, 270], [42, 222], [6, 188], 2.2);
  groove([74, 260], [68, 214], [40, 180], 2.2);
  groove([90, 244], [96, 212], [78, 184], 2.2);
  // wing: covert edge and flight feathers
  groove([16, 180], [44, 144], [10, 110]);
  groove([6, 164], [-20, 164], [-48, 160], 2.2);
  groove([10, 148], [-18, 142], [-48, 142], 2.2);
  groove([6, 132], [-14, 122], [-34, 122], 2.2);
  // thigh, comb root, beak, wattle
  groove([-8, 96], [14, 76], [44, 88], 2.2);
  groove([60, 304], [84, 312], [106, 299], 2.2);
  stroke([140, 271], [126, 275], [106, 274], 2.2, "20,24,20", 0.55);
  stroke([111, 259], [103, 248], [100, 233], 2, "22,30,24", 0.38);
  // eye
  {
    const [ex, ey] = rpx(88, 284);
    g.fillStyle = "rgba(150,160,138,0.75)";
    g.beginPath(); g.arc(ex, ey, 8, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#20231f";
    g.beginPath(); g.arc(ex + 0.5, ey, 5, 0, Math.PI * 2); g.fill();
    stroke([78, 289], [88, 298], [99, 288], 2.2, "22,30,24", 0.5);
  }

  // arrow head: a soft middle ridge; tail: quills of the feathering
  const line = (x0, y0, x1, y1, a = 1) => {
    for (const [col, al, off] of [["18,18,16", 0.3, 0], ["170,166,154", 0.17, 2.4]]) {
      for (let i = 0; i <= 50; i++) {
        const t = i / 50, r = 0.7 + 1.6 * Math.sin(Math.PI * t);
        dab(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + off, r, r, col, al * a);
      }
    }
  };
  const tc = [BOX.tail[2] - 4, (BOX.tail[1] + BOX.tail[3]) / 2];
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const x = tc[0] - 14 - i * 24;
      line(x, tc[1] + s * 8, x - 30, tc[1] + s * 51);
    }
  line(BOX.head[0] + 24, (BOX.head[1] + BOX.head[3]) / 2, BOX.head[2] - 12, (BOX.head[1] + BOX.head[3]) / 2);

  // fine grain and slow unevenness over the whole sheet
  const all = g.getImageData(0, 0, S, S);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const k = 1 + (noise(x / 1.6, y / 1.6) - 0.5) * 0.13 + (noise(x / 38 + 11, y / 38 + 5) - 0.5) * 0.13;
      for (let c = 0; c < 3; c++) all.data[i + c] *= k;
    }
  g.putImageData(all, 0, 0);

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- geometry ----------
const uvp = (px, py) => [px / S, 1 - py / S];
const inBox = (b, s, t) => uvp(b[0] + 3 + s * (b[2] - b[0] - 6), b[1] + 3 + t * (b[3] - b[1] - 6));

class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; }
  tri(v, n, u) {
    for (let i = 0; i < 3; i++) {
      this.p.push(v[i].x, v[i].y, v[i].z);
      const m = Array.isArray(n) ? n[i] : n;
      this.n.push(m.x, m.y, m.z);
      this.u.push(u[i][0], u[i][1]);
    }
  }
  flat(a, b, c, ua, ub, uc) {
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    this.tri([a, b, c], n, [ua, ub, uc]);
  }
  quad(a, b, c, d, ua, ub, uc, ud) {
    this.flat(a, b, c, ua, ub, uc);
    this.flat(a, c, d, ua, uc, ud);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    return g;
  }
}

// flat outline (metres) given thickness; z0..z1 in the local frame of matrix m
function plate(B, pts, z0, z1, uvf, m, { back = true, edgeUv } = {}) {
  let c = pts.map(([x, y]) => new THREE.Vector2(x, y));
  if (THREE.ShapeUtils.isClockWise(c)) c = c.reverse();
  const faces = THREE.ShapeUtils.triangulateShape(c, []);
  const at = (p, z) => V3(p.x, p.y, z).applyMatrix4(m);
  const uv = (p) => uvf(p.x, p.y);
  for (const f of faces) {
    let [a, b, d] = f.map((i) => c[i]);
    if ((b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) < 0) [b, d] = [d, b];
    B.flat(at(a, z1), at(b, z1), at(d, z1), uv(a), uv(b), uv(d));
    if (back && z0 !== z1) B.flat(at(a, z0), at(d, z0), at(b, z0), uv(a), uv(d), uv(b));
  }
  if (z0 === z1) return;
  let run = 0;
  for (let i = 0; i < c.length; i++) {
    const a = c[i], b = c[(i + 1) % c.length];
    const next = run + a.distanceTo(b);
    const e = edgeUv || ((s, t) => inBox(BOX.edge, (s * 6) % 0.8, t));
    const s0 = (run % 0.08) / 0.4, s1 = s0 + (next - run) / 0.4;
    const ua = edgeUv ? uv(a) : e(s0 / 6, 0), ub = edgeUv ? uv(b) : e(s0 / 6 + 0.1, 0);
    const uc = edgeUv ? uv(b) : e(s0 / 6 + 0.1, 1), ud = edgeUv ? uv(a) : e(s0 / 6, 1);
    B.quad(at(a, z0), at(b, z0), at(b, z1), at(a, z1), ua, ub, uc, ud);
    run = next;
  }
}

// round rod from a to b, smooth sides
function rod(B, a, b, r, sides, box, t0, t1, { capA = false, capB = false, uOff = 0 } = {}) {
  const d = b.clone().sub(a).normalize();
  const ref = Math.abs(d.y) < 0.9 ? V3(0, 1, 0) : V3(1, 0, 0);
  const e1 = ref.clone().cross(d).normalize(), e2 = d.clone().cross(e1);
  const dir = [];
  for (let i = 0; i <= sides; i++) {
    const q = (i / sides) * Math.PI * 2 + uOff;
    dir.push(e1.clone().multiplyScalar(Math.cos(q)).addScaledVector(e2, Math.sin(q)));
  }
  const P = (end, i) => end.clone().addScaledVector(dir[i], r);
  for (let i = 0; i < sides; i++) {
    const s0 = i / sides, s1 = (i + 1) / sides;
    B.tri([P(a, i), P(a, i + 1), P(b, i + 1)], [dir[i], dir[i + 1], dir[i + 1]],
      [inBox(box, s0, t0), inBox(box, s1, t0), inBox(box, s1, t1)]);
    B.tri([P(a, i), P(b, i + 1), P(b, i)], [dir[i], dir[i + 1], dir[i]],
      [inBox(box, s0, t0), inBox(box, s1, t1), inBox(box, s0, t1)]);
  }
  const cu = (i) => inBox(BOX.steel, 0.5 + 0.06 * Math.cos((i / sides) * 6.283), 0.5 + 0.06 * Math.sin((i / sides) * 6.283));
  for (let i = 1; i < sides - 1; i++) {
    if (capB) B.flat(P(b, 0), P(b, i), P(b, i + 1), cu(0), cu(i), cu(i + 1));
    if (capA) B.flat(P(a, 0), P(a, i + 1), P(a, i), cu(0), cu(i + 1), cu(i));
  }
}

// ball round the mast; open where the mast passes through
function ball(B, y, r, sides) {
  // the end rings sit just inside the mast, so no gap shows
  const end = Math.acos(0.0101 / r) * THREE.MathUtils.RAD2DEG;
  const lat = [-end, -25, 25, end].map(THREE.MathUtils.degToRad);
  const N = (j, i) => {
    const q = (i / sides) * Math.PI * 2;
    return V3(Math.cos(lat[j]) * Math.sin(q), Math.sin(lat[j]), Math.cos(lat[j]) * Math.cos(q));
  };
  const P = (j, i) => N(j, i).multiplyScalar(r).add(V3(0, y, 0));
  const U = (j, i) => inBox(BOX.ball, i / sides, 0.5 - lat[j] / 2.4);
  for (let j = 0; j < lat.length - 1; j++)
    for (let i = 0; i < sides; i++) {
      B.tri([P(j, i), P(j, i + 1), P(j + 1, i + 1)], [N(j, i), N(j, i + 1), N(j + 1, i + 1)], [U(j, i), U(j, i + 1), U(j + 1, i + 1)]);
      B.tri([P(j, i), P(j + 1, i + 1), P(j + 1, i)], [N(j, i), N(j + 1, i + 1), N(j + 1, i)], [U(j, i), U(j + 1, i + 1), U(j + 1, i)]);
    }
}

export default function make() {
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68, metalness: 0.3, side: THREE.DoubleSide });

  const mount = new Builder(), mast = new Builder(), vane = new Builder();
  const PIVOT = 0.145;

  // ----- four-leg roof foot: flat straps with a flat toe -----
  for (let k = 0; k < 4; k++) {
    const q = Math.PI / 4 + (k * Math.PI) / 2 + 0.06;
    const rad = V3(Math.sin(q), 0, Math.cos(q)), side = V3(Math.cos(q), 0, -Math.sin(q));
    const P = (r, y) => rad.clone().multiplyScalar(r).add(V3(0, y, 0));
    // [top, bottom] points of the strap along its run
    const run = [[P(0.012, 0.158), P(0.012, 0.136)], [P(0.150, 0.014), P(0.139, 0.0)], [P(0.204, 0.011), P(0.204, 0.0)]];
    const rows = [0, 0.78, 1];
    const sec = run.map(([t, b], i) => {
      const w = i === 0 ? 0.010 : 0.017;
      return [t.clone().addScaledVector(side, -w), t.clone().addScaledVector(side, w),
        b.clone().addScaledVector(side, w), b.clone().addScaledVector(side, -w)];
    });
    for (let i = 0; i < 2; i++)
      for (let f = 0; f < 4; f++) {
        const g = (f + 1) % 4;
        const u0 = 0.1 + (k % 2) * 0.4, u1 = u0 + 0.4;
        mount.quad(sec[i][g], sec[i][f], sec[i + 1][f], sec[i + 1][g],
          inBox(BOX.legs, u1, rows[i]), inBox(BOX.legs, u0, rows[i]), inBox(BOX.legs, u0, rows[i + 1]), inBox(BOX.legs, u1, rows[i + 1]));
      }
    const e = sec[2];
    mount.quad(e[0], e[1], e[2], e[3], inBox(BOX.legs, 0.1, 0.92), inBox(BOX.legs, 0.5, 0.92), inBox(BOX.legs, 0.5, 1), inBox(BOX.legs, 0.1, 1));
  }
  // hub collar where the straps meet
  const tm = (y) => (mastRow(y) - BOX.mast[1] - 3) / (BOX.mast[3] - BOX.mast[1] - 6);
  rod(mount, V3(0, 0.126, 0), V3(0, 0.170, 0), 0.023, 8, BOX.mast, tm(0.126), tm(0.170), { capA: true, capB: true });

  // ----- mast, balls, compass cross -----
  rod(mast, V3(0, 0.165, 0), V3(0, 0.548, 0), 0.012, 6, BOX.mast, tm(0.165), tm(0.548), { capB: true });
  ball(mast, 0.236, 0.033, 10);
  ball(mast, 0.445, 0.027, 10);

  const CY = 0.335, yaw = 0.96;
  const dirs = { N: V3(0, 0, -1), E: V3(1, 0, 0), S: V3(0, 0, 1), W: V3(-1, 0, 0) };
  for (const [name, d] of Object.entries(dirs)) {
    d.applyAxisAngle(V3(0, 1, 0), yaw);
    const len = name === "W" ? 0.118 : 0.158;
    const tip = d.clone().multiplyScalar(len).add(V3(0, CY, 0));
    rod(mast, V3(0, CY, 0), tip, 0.0068, 3, BOX.steel, 0.05, 0.95, { capB: true });
    if (LETTERS[name]) {
      const m = new THREE.Matrix4().makeTranslation(tip.x, tip.y, tip.z);
      plate(mast, mm(LETTERS[name]), 0, 0, (x, y) => uvp(360 + x * 1000, 437 - y * 1000), m);
    }
  }

  // ----- arrow and rooster -----
  const AY = 0.548;
  const at = new THREE.Matrix4().makeTranslation(0, AY, 0);
  const bend = V3(-0.172, AY, 0), ang = 0.46;
  const tailM = new THREE.Matrix4().makeTranslation(bend.x, bend.y, 0).multiply(new THREE.Matrix4().makeRotationZ(ang));
  rod(vane, bend, V3(0.240, AY, 0), 0.0085, 5, BOX.steel, 0.02, 0.98);
  rod(vane, V3(-0.096, 0, 0).applyMatrix4(tailM), V3(0.002, 0, 0).applyMatrix4(tailM), 0.0085, 5, BOX.steel, 0.3, 0.7, { capA: true });
  const hc = [BOX.head[0] + 8, (BOX.head[1] + BOX.head[3]) / 2];
  plate(vane, mm(HEAD), -0.003, 0.003, (x, y) => uvp(hc[0] + (x * 1000 - 215), hc[1] - y * 1000), at,
    { edgeUv: true });
  const tc = [BOX.tail[2] - 4, (BOX.tail[1] + BOX.tail[3]) / 2];
  plate(vane, mm(TAIL), -0.003, 0.003, (x, y) => uvp(tc[0] + x * 1000, tc[1] - y * 1000), tailM, { edgeUv: true });

  const rm = new THREE.Matrix4().makeTranslation(0, AY + 0.0085, 0);
  const ruv = (x, y) => uvp(...rpx(x * 1000, y * 1000));
  plate(vane, mm(ROOSTER), -0.0028, 0.0028, ruv, rm);
  // raised wing on both faces, sloped edges
  const wc = WING.reduce((a, p) => [a[0] + p[0] / WING.length, a[1] + p[1] / WING.length], [0, 0]);
  const inner = WING.map(([x, y]) => [wc[0] + (x - wc[0]) * 0.84, wc[1] + (y - wc[1]) * 0.76]);
  for (const s of [1, -1]) {
    const z0 = 0.0028 * s, z1 = 0.0068 * s;
    const P = (p, z) => V3(p[0] / 1000, p[1] / 1000, z).applyMatrix4(rm);
    const U = (p) => ruv(p[0] / 1000, p[1] / 1000);
    const flip = (a, b, c) => (s > 0 ? vane.flat(P(...a), P(...b), P(...c), U(a[0]), U(b[0]), U(c[0]))
      : vane.flat(P(...a), P(...c), P(...b), U(a[0]), U(c[0]), U(b[0])));
    let ring = WING.map((p, i) => [p, inner[i]]);
    if (THREE.ShapeUtils.isClockWise(WING.map((p) => new THREE.Vector2(...p)))) ring = ring.reverse();
    for (let i = 0; i < ring.length; i++) {
      const [o0, i0] = ring[i], [o1, i1] = ring[(i + 1) % ring.length];
      flip([o0, z0], [o1, z0], [i1, z1]);
      flip([o0, z0], [i1, z1], [i0, z1]);
    }
    for (let i = 1; i < ring.length - 1; i++) flip([ring[0][1], z1], [ring[i][1], z1], [ring[i + 1][1], z1]);
  }

  // ----- assemble: the whole top leans a few degrees from the foot -----
  const lean = new THREE.Matrix4().makeTranslation(0, PIVOT, 0)
    .multiply(new THREE.Matrix4().makeRotationZ(0.068))
    .multiply(new THREE.Matrix4().makeTranslation(0, -PIVOT, 0));
  const top = mast.geometry().applyMatrix4(lean);
  const base = mount.geometry();
  for (const key of ["position", "normal", "uv"]) {
    const a = base.getAttribute(key), c = top.getAttribute(key);
    const arr = new Float32Array(a.array.length + c.array.length);
    arr.set(a.array);
    arr.set(c.array, a.array.length);
    base.setAttribute(key, new THREE.BufferAttribute(arr, a.itemSize));
  }
  const group = new THREE.Group();
  group.name = "weathervane";
  group.rotation.y = 0.26;
  for (const [name, geo] of [["mount", base], ["vane", vane.geometry().applyMatrix4(lean)]]) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
