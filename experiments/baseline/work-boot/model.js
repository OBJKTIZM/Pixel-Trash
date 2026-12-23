// Work boot, baseline. make() is the baseline, make("under") is one step too far.
// The painting is the detailed model's (experiments/scout/work-boot/model.js), with the sole and upper
// rows re-spaced so that paint sits at the same height on any triangle.
import * as THREE from "three";

const N = 12;            // points around every ring of the detailed model
const TEX = 512;

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rr = (a, b) => a + (b - a) * rnd();
  const clip = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };
  const blot = (x0, y0, w, h, n, rmin, rmax, dark, light) => {
    for (let i = 0; i < n; i++) {
      const x = rr(x0, x0 + w), y = rr(y0, y0 + h), r = rr(rmin, rmax);
      g.fillStyle = rnd() < 0.55 ? dark : light;
      g.beginPath(); g.ellipse(x, y, r, r * rr(0.5, 1), rnd() * 3, 0, 6.3); g.fill();
    }
  };
  const stitch = (pts, col = "rgba(214,198,150,0.85)") => {
    g.strokeStyle = col; g.lineWidth = 2; g.setLineDash([5, 4]);
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
    g.setLineDash([]);
  };

  g.fillStyle = "#2a2018"; g.fillRect(0, 0, TEX, TEX);

  /* ---- upper ---- */
  clip(0, 0, 320, 512, () => {
    g.fillStyle = "#6a4528"; g.fillRect(0, 0, 320, 512);
    blot(0, 0, 320, 512, 700, 5, 30, "rgba(35,20,10,0.07)", "rgba(170,120,75,0.06)");
    // collar band (padded)
    g.fillStyle = "#3a281c"; g.fillRect(0, 96, 320, 70);
    g.fillStyle = "rgba(255,220,170,0.10)"; g.fillRect(0, 112, 320, 8);
    stitch([[0, 106], [320, 106]]); stitch([[0, 158], [320, 158]]);
    // quarter panel seams
    stitch([[100, 170], [100, 330], [112, 430]]);
    stitch([[220, 170], [220, 330], [208, 430]]);
    // heel counter and back seam
    stitch([[0, 300], [30, 330], [44, 455]]); stitch([[320, 300], [290, 330], [276, 455]]);
    stitch([[3, 170], [3, 455]]); stitch([[317, 170], [317, 455]], "rgba(214,198,150,0.85)");
    // flex creases over the ball and ankle
    g.strokeStyle = "rgba(25,12,6,0.55)"; g.lineWidth = 3;
    for (const yy of [335, 348, 362]) {
      g.beginPath(); g.moveTo(70, yy); for (let x = 70; x <= 250; x += 18) g.lineTo(x, yy + rr(-5, 5)); g.stroke();
    }
    g.lineWidth = 2;
    for (const yy of [215, 226]) {
      g.beginPath(); g.moveTo(40, yy); for (let x = 40; x <= 280; x += 20) g.lineTo(x, yy + rr(-4, 4)); g.stroke();
    }
    // toe cap
    g.fillStyle = "#4a2e1a";
    g.beginPath(); g.moveTo(50, 458); g.quadraticCurveTo(70, 380, 160, 372); g.quadraticCurveTo(250, 380, 270, 458); g.closePath(); g.fill();
    stitch([[56, 452], [76, 392], [160, 382], [244, 392], [264, 452]]);
    // dark rand / welt guard band
    g.fillStyle = "#2c1f16"; g.fillRect(0, 456, 320, 56);
    stitch([[0, 470], [320, 470]], "rgba(190,175,130,0.7)");
    // steel toe showing through
    const sg = g.createRadialGradient(160, 438, 4, 160, 438, 34);
    sg.addColorStop(0, "#9ea0a0"); sg.addColorStop(0.6, "#74777a"); sg.addColorStop(1, "rgba(110,70,40,0)");
    g.fillStyle = sg; g.beginPath(); g.ellipse(160, 436, 36, 24, 0, 0, 6.3); g.fill();
    g.strokeStyle = "rgba(230,230,230,0.7)"; g.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) { const x = rr(135, 185), y = rr(424, 450); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(6, 16), y + rr(-4, 4)); g.stroke(); }
    g.fillStyle = "rgba(150,70,25,0.5)"; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(rr(130, 190), rr(420, 456), rr(1.5, 4), 0, 6.3); g.fill(); }
    // scuffs
    g.strokeStyle = "rgba(200,160,110,0.30)"; g.lineWidth = 2;
    for (let i = 0; i < 70; i++) { const x = rr(0, 320), y = rr(180, 460); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-18, 18), y + rr(-8, 8)); g.stroke(); }
    // mud
    const mg = g.createLinearGradient(0, 512, 0, 300);
    mg.addColorStop(0, "rgba(58,48,36,0.85)"); mg.addColorStop(0.5, "rgba(70,58,42,0.45)"); mg.addColorStop(1, "rgba(70,58,42,0)");
    g.fillStyle = mg; g.fillRect(0, 300, 320, 212);
    blot(0, 380, 320, 130, 120, 2, 9, "rgba(40,32,22,0.35)", "rgba(110,95,70,0.25)");
    // dust on top
    const dg = g.createLinearGradient(0, 90, 0, 220);
    dg.addColorStop(0, "rgba(150,135,110,0.30)"); dg.addColorStop(1, "rgba(150,135,110,0)");
    g.fillStyle = dg; g.fillRect(0, 90, 320, 130);
    // wear tear on collar (matches torn vertex)
    g.fillStyle = "rgba(20,12,8,0.6)"; g.beginPath(); g.ellipse(80, 130, 22, 10, 0.3, 0, 6.3); g.fill();
  });

  /* ---- sole walls ---- */
  clip(324, 0, 188, 76, () => {
    g.fillStyle = "#1d1a18"; g.fillRect(324, 0, 188, 40);
    g.fillStyle = "#2a2724";
    for (let i = 0; i < 36; i++) g.fillRect(324 + i * 5.2, 0, 2.6, 40);
    g.fillStyle = "#8c7b5c"; g.fillRect(324, 40, 188, 36);       // welt / midsole
    blot(324, 40, 188, 36, 60, 2, 8, "rgba(60,45,30,0.35)", "rgba(190,170,130,0.3)");
    stitch([[324, 54], [512, 54]], "rgba(60,45,30,0.9)");
    g.fillStyle = "rgba(50,40,30,0.5)"; g.fillRect(324, 0, 188, 8);
    blot(324, 0, 188, 40, 60, 2, 7, "rgba(95,80,60,0.4)", "rgba(10,8,6,0.3)");
  });

  /* ---- tread ---- */
  clip(324, 76, 188, 74, () => {
    g.fillStyle = "#1a1816"; g.fillRect(324, 76, 188, 74);
    g.fillStyle = "#34302c";
    for (let x = 330; x < 500; x += 11) {
      g.beginPath(); g.moveTo(x, 80); g.lineTo(x + 7, 80); g.lineTo(x + 3, 146); g.lineTo(x - 4, 146); g.closePath(); g.fill();
    }
    g.fillStyle = "#1a1816"; g.fillRect(360, 76, 18, 74);         // smooth arch gap
    blot(324, 76, 188, 74, 90, 2, 7, "rgba(95,80,60,0.4)", "rgba(10,8,6,0.4)");
    g.fillStyle = "rgba(120,100,70,0.35)"; g.beginPath(); g.ellipse(490, 112, 18, 22, 0, 0, 6.3); g.fill();
  });

  /* ---- lace plate / tongue ---- */
  clip(324, 156, 108, 246, () => {
    g.fillStyle = "#3b2a1d"; g.fillRect(324, 156, 108, 246);
    blot(324, 156, 108, 246, 160, 3, 10, "rgba(20,10,5,0.12)", "rgba(150,110,70,0.1)");
    g.fillStyle = "rgba(255,255,255,0.0)";
    // eyelet rows (plate bottom is at y=400, top at y=260, flap above)
    const ys = [384, 358, 332, 306, 280];
    for (const y of ys) for (const x of [338, 418]) {
      g.fillStyle = "#8d8a82"; g.beginPath(); g.arc(x, y, 6, 0, 6.3); g.fill();
      g.fillStyle = "#0f0b08"; g.beginPath(); g.arc(x, y, 3.2, 0, 6.3); g.fill();
    }
    // laces: bottom two rungs gone; upper three crossed
    g.strokeStyle = "#8f8466"; g.lineWidth = 6; g.lineCap = "round";
    const L = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    L(338, 332, 418, 306); L(418, 332, 338, 306);
    L(338, 306, 418, 280); L(418, 306, 338, 280);
    L(338, 280, 418, 280);
    g.strokeStyle = "rgba(40,30,20,0.35)"; g.lineWidth = 2;
    L(338, 334, 418, 308); L(418, 334, 338, 308);
    // flap
    g.fillStyle = "#4a2f1d"; g.fillRect(324, 156, 108, 70);
    stitch([[330, 210], [426, 210]]);
    g.fillStyle = "rgba(20,12,6,0.4)"; g.fillRect(324, 380, 108, 22);
  });
  clip(436, 156, 76, 100, () => {
    g.fillStyle = "#8f8466"; g.fillRect(436, 156, 36, 40);         // lace tails
    blot(436, 156, 36, 40, 40, 1, 4, "rgba(60,45,30,0.4)", "rgba(220,205,170,0.3)");
    g.fillStyle = "#6a5e46"; g.fillRect(476, 156, 36, 40);         // webbing pull loop
    g.fillStyle = "rgba(0,0,0,0.25)"; for (let x = 480; x < 510; x += 6) g.fillRect(x, 156, 2, 40);
    g.fillStyle = "#1a120c"; g.fillRect(436, 204, 76, 40);         // dark lining
    blot(436, 204, 76, 40, 30, 2, 6, "rgba(90,60,40,0.3)", "rgba(10,5,2,0.3)");
  });

  return c;
}

// Which corners are kept. Columns are the detailed model's (0 back, 3 outer side, 6 toe, 9 inner side);
// rings 0 welt, 1 toe box, 2 vamp, 3 waist, a ankle, 5 collar.
const BASE = {
  columns: [
    [0, [0, 5]],
    [1.5, [0, 3, 5]],
    [3, [0, 3, 5]],
    [4, [0, 1, 2, "a", 5]],
    [5, [0, 1, 2, "a", 5]],
    [6, [0, 1, 2, "a", 5]],
    [7, [0, 1, 2, "a", 5]],
    [8, [0, 1, 2, "a", 5]],
    [9, [0, 3, 5]],
    [10.5, [0, 3, 5]],
  ],
  // corners moved off the detailed model's, so fewer of them hold the same curve (mm)
  at: {
    "3:5": [-49, 194, -73.2],      // the torn corner, pulled in: it splits the difference with the fold under it
    "1.5:0": [-35, 40, -115],
    "1.5:3": [-33, 155, -118],
    "1.5:5": [-36.5, 222, -117.5],
    "10.5:0": [35, 40, -115],
    "10.5:3": [31, 155, -118],
    "10.5:5": [37.5, 228, -117.5],
  },
  ankle: [[-28, 175, -15], [-0.4, 175, -10], [30, 175, -14]],
  flap: [[-31.9, 257, 12], [38.7, 257, 13]],
  floor: [1.5, 3, 4, 8, 9, 10.5],
  floorY: 150,
};
// one step too far: the back corners lose their waist, four triangles
const UNDER = {
  columns: BASE.columns.map(([col, rs]) => [col, col === 1.5 || col === 10.5 ? rs.filter((r) => r !== 3) : rs]),
};

// The detailed model's print, with rows moved so that height and texture row go in step:
// a triangle of any size then keeps every band where it was.
function makeTexture() {
  const src = paint();
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  g.drawImage(src, 0, 0);
  // rows of the source (ys metres, pys pixels) redrawn evenly between the first and last
  const even = (x, w, ys, pys) => {
    const n = ys.length - 1;
    const at = (y) => pys[0] + ((y - ys[0]) / (ys[n] - ys[0])) * (pys[n] - pys[0]);
    for (let k = 0; k < n; k++)
      g.drawImage(src, x, pys[k + 1], w, pys[k] - pys[k + 1], x, at(ys[k + 1]), w, at(ys[k]) - at(ys[k + 1]));
  };
  even(0, 320, [0.040, 0.072, 0.108, 0.155, 0.200, 0.228], [505, 455, 350, 255, 165, 100]);
  even(324, 108, [0.1095, 0.1565, 0.2015, 0.2295], [400, 330, 262, 226]);
  // one sole wall: welt on top of the outsole, by height
  g.drawImage(src, 324, 42, 188, 32, 324, 0, 188, 23);
  g.drawImage(src, 324, 4, 188, 34, 324, 23, 188, 53);
  g.fillStyle = "rgba(15,10,6,0.55)"; g.fillRect(324, 23, 188, 4);      // shadow under the welt's lip

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sgnp = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
function ring(p, y) {
  const pts = [];
  for (let i = 0; i < N; i++) {
    const th = Math.PI + (i / N) * Math.PI * 2;
    const s = Math.sin(th), c = Math.cos(th);
    const a = p.a * (c < 0 ? 1 + 0.17 * c : 1);
    pts.push(V(a * sgnp(s, 0.72) + (p.sh || 0) * Math.max(c, 0), y, p.zc + (c >= 0 ? p.bf : p.bb) * sgnp(c, 0.72)));
  }
  return pts;
}

// the detailed model's upper: its six rings, and the smooth normals over them
function sourceUpper() {
  const defs = [
    { y: 0.040, zc: 0.005, a: 0.050, bf: 0.147, bb: 0.142, sh: 0.006 },
    { y: 0.072, zc: -0.004, a: 0.051, bf: 0.128, bb: 0.134, sh: 0.006 },
    { y: 0.108, zc: -0.040, a: 0.047, bf: 0.070, bb: 0.098, sh: 0.004 },
    { y: 0.155, zc: -0.068, a: 0.0445, bf: 0.063, bb: 0.064, sh: 0.001 },
    { y: 0.200, zc: -0.074, a: 0.046, bf: 0.054, bb: 0.052, sh: 0 },
    { y: 0.228, zc: -0.075, a: 0.049, bf: 0.057, bb: 0.055, sh: 0 },
  ];
  let js = 5;
  const jr = () => ((js = (js * 16807) % 2147483647) / 2147483647 - 0.5) * 0.005;
  const rings = defs.map((d, k) => {
    const r = ring(d, d.y);
    if (k >= 2) for (let i = 0; i < N; i++) { r[i].x += jr(); r[i].z += jr(); }
    return r;
  });
  rings[5][3].y -= 0.034; rings[5][3].x -= 0.004;       // torn, sagging collar
  rings[5][2].y -= 0.012; rings[5][4].y -= 0.016;
  const normals = rings.map((r) => r.map(() => V(0, 0, 0)));
  for (let k = 0; k < 5; k++) for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    for (const t of [[[k, i], [k, j], [k + 1, i]], [[k, j], [k + 1, j], [k + 1, i]]]) {
      const [a, b, c] = t.map(([r, q]) => rings[r][q]);
      const n = b.clone().sub(a).cross(c.clone().sub(a));
      for (const [r, q] of t) normals[r][q].add(n);
    }
  }
  normals.forEach((r) => r.forEach((n) => n.normalize()));
  return { rings, normals };
}

function mesher() {
  const pos = [], uvs = [], nor = [], idx = [];
  const vert = (p, px, py, n) => {
    pos.push(p.x, p.y, p.z); uvs.push(px / TEX, 1 - py / TEX);
    const m = n || V(0, 1, 0); nor.push(m.x, m.y, m.z);
    return pos.length / 3 - 1;
  };
  const P = (i) => V(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  const Nn = (i) => V(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]);
  // wound to face the way its corners' normals point
  const tri = (a, b, c) => {
    const f = P(b).sub(P(a)).cross(P(c).sub(P(a)));
    if (f.dot(Nn(a).add(Nn(b)).add(Nn(c))) < 0) idx.push(a, c, b); else idx.push(a, b, c);
  };
  // two columns of corners, bottom to top, which need not hold the same number
  const zip = (A, B) => {
    let i = 0, j = 0;
    while (i < A.length - 1 || j < B.length - 1) {
      const up = j === B.length - 1 || (i < A.length - 1 && P(A[i + 1]).distanceTo(P(B[j])) <= P(A[i]).distanceTo(P(B[j + 1])));
      if (up) { tri(A[i], B[j], A[i + 1]); i++; } else { tri(A[i], B[j], B[j + 1]); j++; }
    }
  };
  // a flat or nearly flat sheet: each corner's normal from the faces on it, faced toward `to`
  const sheet = (pts, uv, faces, to) => {
    const ns = pts.map(() => V(0, 0, 0));
    for (const [a, b, c] of faces) {
      const f = pts[b].clone().sub(pts[a]).cross(pts[c].clone().sub(pts[a]));
      if (f.dot(to) < 0) f.negate();
      for (const i of [a, b, c]) ns[i].add(f);
    }
    const ids = pts.map((p, i) => vert(p, uv[i][0], uv[i][1], ns[i].normalize()));
    for (const [a, b, c] of faces) tri(ids[a], ids[b], ids[c]);
  };
  const geometry = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    return g;
  };
  return { vert, tri, zip, sheet, geometry, P };
}

export default function make(step) {
  const cfg = step === "under" ? { ...BASE, ...UNDER } : BASE;
  const m = mesher();
  const mm = (x, y, z) => V(x / 1000, y / 1000, z / 1000);

  /* ---- sole: one wall from tread to welt top, the welt painted on it ---- */
  const O = { zc: 0.005, a: 0.055, bf: 0.152, bb: 0.147, sh: 0.006 };
  const Mw = { ...O, a: O.a + 0.003, bf: O.bf + 0.003, bb: O.bb + 0.003 };
  const yb = [0, 0, 0, 0.018, 0, 0.004, 0.012, 0.004, 0, 0.022, 0, 0];
  const outB = ring(O, 0).map((p, i) => { p.y = yb[i]; return p; });
  const top = ring(Mw, 0.040);
  const normalAt = (k) => {                                   // outward, level, shared by the faces each side
    const a = top[(k + N - 1) % N], b = top[k], c = top[(k + 1) % N];
    const e = (p, q) => V(q.z - p.z, 0, p.x - q.x).normalize();
    const o = e(a, b).add(e(b, c)).normalize();
    if (o.dot(V(b.x, 0, b.z)) < 0) o.negate();
    return o;
  };
  const cols = [];
  for (let k = 0; k <= N; k++) {
    const i = k % N, u = 324 + (k / N) * 188, nn = normalAt(i);
    cols.push([outB[i], top[i]].map((p) => m.vert(p, u, ((0.040 - p.y) / 0.040) * 76, nn)));
  }
  for (let k = 0; k < N; k++) m.zip(cols[k], cols[k + 1]);
  // tread and welt ledge: each one polygon, cut in strips from heel (corner 0) to toe
  {
    const faces = [];
    let lo = 0, hi = N - 1;                                   // walk the two sides toward the toe
    while (hi - lo > 1) {
      if (outB[lo + 1].z <= outB[hi - 1].z) { faces.push([lo, lo + 1, hi]); lo++; }
      else { faces.push([lo, hi - 1, hi]); hi--; }
    }
    m.sheet(outB, outB.map((p) => [324 + ((p.z + 0.15) / 0.315) * 188, 76 + ((p.x + 0.06) / 0.12) * 74]), faces, V(0, -1, 0));
    const ledge = top.map((p) => m.vert(p, 400, 11.5, V(0, 1, 0)));
    for (const [a, b, c] of faces) m.tri(ledge[a], ledge[b], ledge[c]);
  }

  /* ---- upper: columns of corners, each with only the rings it needs ---- */
  const { rings, normals } = sourceUpper();
  const normalOf = (col, k) => {
    const c0 = Math.floor(col), k0 = Math.min(Math.floor(k), 4), t = col - c0, s = k - k0;
    const a = normals[k0][c0 % N].clone().lerp(normals[k0][(c0 + 1) % N], t);
    const b = normals[k0 + 1][c0 % N].clone().lerp(normals[k0 + 1][(c0 + 1) % N], t);
    return a.lerp(b, s).normalize();
  };
  const rowOf = (y) => 505 - ((y - 0.040) / 0.188) * 405;       // upper print, by height
  const plateRow = (y) => 400 - ((y - 0.1095) / 0.12) * 174;   // lace plate print, by height
  // lace plate: bottom, ankle, top (left edge, middle, right edge)
  const plate = {
    2: [mm(-24, 109.5, 27.1), mm(2.3, 109.5, 32.9), mm(31.8, 109.5, 27.4)],
    a: cfg.ankle.map((p) => mm(...p)),
    5: [mm(-32.9, 229.5, -20.4), mm(-0.8, 229.5, -15.3), mm(31.7, 229.5, -19.5)],
  };
  const level = { 0: 0, 1: 1, 2: 2, 3: 3, a: 3.45, 5: 5 };
  const point = (col, r) => {
    if (col >= 5 && col <= 7 && plate[r]) return plate[r][col - 5];
    if (cfg.at[`${col}:${r}`]) return mm(...cfg.at[`${col}:${r}`]);
    if (r === "a") return rings[3][col].clone().lerp(rings[4][col], 0.45);
    return rings[r][col].clone();
  };
  const corner = (col, r, u) => {
    const p = point(col, r);
    // the torn corner keeps the collar band on its torn edge
    const y = r === 5 ? Math.max(p.y, 0.228) : p.y;
    return m.vert(p, u ?? (col / N) * 320, rowOf(y), normalOf(col % N, level[r]));
  };
  const list = cfg.columns;
  const up = list.map(([col, rs]) => rs.map((r) => corner(col, r)));
  up.push(list[0][1].map((r) => corner(list[0][0], r, 320)));    // the seam at the back
  for (let k = 0; k < list.length; k++) {
    const [col, rs] = list[k], [next, ns] = list[(k + 1) % list.length];
    if (col >= 5 && next <= 7 && next > col) {
      // front: leather up to the lace plate, then the plate
      const cut = (ids, names) => ids.slice(0, names.indexOf(2) + 1);
      m.zip(cut(up[k], rs), cut(up[k + 1], ns));
    } else m.zip(up[k], up[k + 1]);
  }
  // the torn rim: one corner more, so the tear is a sharp V
  {
    const at = (col) => list.findIndex((c) => c[0] === col);
    m.tri(up[at(1.5)].at(-1), corner(2, 5), up[at(3)].at(-1));
  }
  const front = list.filter(([col]) => col >= 5 && col <= 7);
  const pv = front.map(([col, rs]) => rs.slice(rs.indexOf(2)).map((r) => {
    const p = point(col, r);
    return m.vert(p, 328 + (col - 5) * 50, plateRow(p.y), normalOf(col, level[r]));
  }));
  for (let k = 0; k < pv.length - 1; k++) m.zip(pv[k], pv[k + 1]);

  /* ---- tongue flap, folding forward off the top of the plate ---- */
  {
    const tip = cfg.flap.map((p) => mm(...p));
    const base = front.map(([col]) => point(col, 5));
    const uv = [...front.map(([col]) => [328 + (col - 5) * 50, 226]), [328, 158], [428, 158]];
    m.sheet([...base, ...tip], uv, [[0, 1, 3], [1, 4, 3], [1, 2, 4]], V(0, 0.4, 1));
  }

  /* ---- the dark inside of the shaft: a flat floor with its corners on the walls ---- */
  {
    const onWall = cfg.floor.map((col) => {
      const y = cfg.floorY / 1000;
      const rs = list.find((c) => c[0] === col)[1];
      for (let k = 0; k < rs.length - 1; k++) {
        const a = point(col, rs[k]), b = point(col, rs[k + 1]);
        if (a.y <= y && b.y >= y) return a.lerp(b, (y - a.y) / (b.y - a.y));
      }
    });
    const faces = [];
    for (let k = 1; k < onWall.length - 1; k++) faces.push([0, k, k + 1]);
    m.sheet(onWall, onWall.map(() => [474, 224]), faces, V(0, 1, 0));
    // the inside of the front: two triangles of leather in front of the back of the lace plate,
    // which would otherwise show its laces inside the boot
    const [fl, fr] = [onWall[cfg.floor.indexOf(4)], onWall[cfg.floor.indexOf(8)]];
    // set in a few mm from the walls, or its slanted edges poke through them
    const [tl, tr] = [5, 7].map((col) => point(col, 5).add(V(col === 5 ? 0.004 : -0.004, -0.002, -0.007)));
    const inner = [fl.clone().add(V(0.003, 0, -0.002)), fr.clone().add(V(-0.003, 0, -0.002)), tl, tr];
    m.sheet(inner, inner.map((p, i) => [((i % 2 ? (i < 2 ? 8 : 7) : i < 2 ? 4 : 5) / N) * 320, rowOf(p.y)]), [[0, 1, 2], [1, 3, 2]], V(0, 0, -1));
  }

  /* ---- loose lace ends, each one strip from its eyelet ---- */
  const strip = (a, b, w, u0, u1) => {
    const dir = b.clone().sub(a).normalize();
    const side = dir.cross(V(0.2, 0.4, 1).normalize()).normalize().multiplyScalar(w / 2);
    const pts = [a.clone().sub(side), a.clone().add(side), b.clone().sub(side), b.clone().add(side)];
    m.sheet(pts, [[u0[0], u0[1]], [u1[0], u0[1]], [u0[0], u1[1]], [u1[0], u1[1]]], [[0, 1, 2], [1, 3, 2]], V(0.2, 0.4, 1));
    return pts;
  };
  const s1 = mm(35.3, 179, -12), s2 = mm(-30.6, 179, -12.6);
  const t1 = rings[2][8].clone().add(mm(4, 3, 3)), t2 = rings[2][4].clone().add(mm(-4, 3, 3));
  // the inner side's end bends: its hanging half is the strip, and one triangle leads it up to the eyelet
  const elbow = rings[3][8].clone().add(mm(4, 3, 3));
  const half = strip(elbow, t1, 0.0055, [440, 158], [466, 192]);
  m.sheet([s1, half[0], half[1]], [[453, 158], [440, 192], [466, 192]], [[0, 1, 2]], V(0.2, 0.4, 1));
  strip(s2, t2, 0.0055, [440, 158], [466, 192]);

  /* ---- pull loop at the back ---- */
  const bz = rings[5][0].z;
  m.sheet([V(-0.011, 0.186, bz - 0.004), V(0.011, 0.186, bz - 0.004), V(-0.011, 0.250, bz - 0.002), V(0.011, 0.250, bz - 0.002)],
    [[480, 192], [506, 192], [480, 158], [506, 158]], [[0, 1, 2], [1, 3, 2]], V(0, 0, 1));

  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.88, metalness: 0.0, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(m.geometry(), mat);
  mesh.name = "work-boot";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
