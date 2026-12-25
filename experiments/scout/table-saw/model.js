import * as THREE from "three";

// Jobsite table saw, abandoned. Metres, Y up, front (the operator's side) +Z.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TEX = 1024;

// ---------------------------------------------------------------- dimensions
const TOP = 0.845;                       // table surface
const TB = { hw: 0.34, hd: 0.29, r: 0.022, y0: 0.8 };
const CAB = { r: 0.045, ref: [0.276, 0.236], y0: 0.545, y1: 0.8 };
const WHEEL = { x: 0.058, y: 0.674, r: 0.078 };
const BLADE = { R: 0.127, cy: TOP + 0.07 - 0.127 };

// ---------------------------------------------------------------- atlas areas [x, y, w, h]
const A = {
  top: [0, 0, 640, 546],
  blade: [652, 4, 360, 120],
  steel: [652, 132, 228, 128],
  blue: [886, 132, 130, 64],
  dim: [886, 204, 62, 56],
  hole: [954, 204, 62, 56],
  alu: [652, 268, 364, 152],
  dark: [652, 428, 178, 72],
  black: [836, 428, 180, 72],
  brick: [652, 508, 78, 44],
  ochre: [738, 508, 78, 44],
  paper: [824, 508, 78, 44],
  cab1: [0, 560, 1024, 200],             // front and right side
  cab2: [0, 768, 1024, 200],             // back and left side
  rail: [0, 976, 1024, 44],
};
const uvp = (px, py) => [px / TEX, 1 - py / TEX];

// ---------------------------------------------------------------- cabinet outline
function ring(hw, hd, r, segs = 2) {
  const a = hw - r, b = hd - r, out = [];
  const corners = [[-a, b, -90], [a, b, 0], [a, -b, 90], [-a, -b, 180]];
  for (const [cx, cz, t0] of corners) {
    for (let i = 0; i <= segs; i++) {
      const t = THREE.MathUtils.degToRad(t0 + (90 * i) / segs);
      const nx = Math.sin(t), nz = Math.cos(t);
      out.push({ x: cx + nx * r, z: cz + nz * r, nx, nz });
    }
  }
  return out;
}

// where each of the 12 wall segments sits in the two cabinet rows
const CABSEG = (() => {
  const p = ring(CAB.ref[0], CAB.ref[1], CAB.r);
  const len = (i) => Math.hypot(p[(i + 1) % 12].x - p[i].x, p[(i + 1) % 12].z - p[i].z);
  const rows = [[0, 1, 2, 3, 4, 5], [6, 7, 8, 9, 10, 11]];
  const seg = [];
  rows.forEach((list, row) => {
    const total = list.reduce((s, i) => s + len(i), 0);
    let s = 0;
    for (const i of list) {
      seg[i] = { row, u0: 4 + (s / total) * 1016, u1: 4 + ((s + len(i)) / total) * 1016 };
      s += len(i);
    }
    seg.scale = 1016 / total;
  });
  return seg;
})();
const cabY = (row, y) => (row ? A.cab2[1] : A.cab1[1]) + ((CAB.y1 - y) / (CAB.y1 - CAB.y0)) * 200;
// front face: x (m) -> canvas px
const frontX = (x) => {
  const a = CAB.ref[0] - CAB.r;
  return CABSEG[2].u0 + ((x + a) / (2 * a)) * (CABSEG[2].u1 - CABSEG[2].u0);
};

// ---------------------------------------------------------------- texture
function hash(x, y) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.3 + 17, y * 2.3 + 5) * 0.3 + vnoise(x * 5.1 + 3, y * 5.1 + 29) * 0.15;
const smooth = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const COL = {
  alu: hex("#7b7a74"), blue: hex("#4a5967"), dark: hex("#363533"), black: hex("#2f2f2d"),
  steel: hex("#6c6a64"), dim: hex("#4a4741"), hole: hex("#2c2a27"), brick: hex("#6f3a33"),
  ochre: hex("#7d6b48"), paper: hex("#9d9784"), rust: hex("#573b2a"), rust2: hex("#6a4a33"),
  dust: hex("#847e6f"),
};

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#55544f";
  g.fillRect(0, 0, TEX, TEX);

  // fine grain and slow unevenness, then any local wear
  function field([x0, y0, w, h], base, wear, pad = 3, seed = 0) {
    const X = Math.max(0, x0 - pad), Y = Math.max(0, y0 - pad);
    const W = Math.min(TEX, x0 + w + pad) - X, H = Math.min(TEX, y0 + h + pad) - Y;
    const img = g.createImageData(W, H);
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const px = X + i, py = Y + j;
        const grain = (vnoise(px / 1.7, py / 1.7) - 0.5) * 0.085 + (hash(px, py) - 0.5) * 0.035;
        const slow = (fbm(px / 85 + seed, py / 85) - 0.5) * 0.16;
        const k = 1 + grain + slow;
        let c = [base[0] * k, base[1] * k, base[2] * k];
        if (wear) c = wear(px, py, c, k);
        const o = (j * W + i) * 4;
        img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
      }
    }
    g.putImageData(img, X, Y);
  }

  const rustTone = (px, py, k) => {
    const c = mix(COL.rust, COL.rust2, smooth(0.35, 0.7, fbm(px / 19 + 40, py / 19)));
    const pit = smooth(0.7, 0.9, vnoise(px / 2.6 + 11, py / 2.6)) * 0.2;
    const q = (1 + (k - 1) * 2.2) * (1 - pit);
    return [c[0] * q, c[1] * q, c[2] * q];
  };

  // table top: rust creeping out from the blade slot
  const mm = 640 / 680;
  const tx = (x) => (x + 340) * mm, tz = (z) => (z + 290) * mm;
  field(A.top, COL.alu, (px, py, c, k) => {
    const x = px / mm - 340, z = py / mm - 290;
    const dx = Math.max(0, Math.abs(x) - 8), dz = Math.max(0, Math.abs(z + 8) - 138);
    const d = Math.hypot(dx, dz);
    const reach = 36 + fbm(x / 46 + 2, z / 46) * 112 + (vnoise(x / 11, z / 11) - 0.5) * 24;
    let a = smooth(reach, reach * 0.3, d) * 0.93;
    a *= 0.84 + 0.32 * fbm(x / 14 + 9, z / 14);
    // faint outer stain
    const s = smooth(reach * 1.7, reach * 0.6, d) * 0.3;
    c = mix(c, COL.rust2, s);
    return mix(c, rustTone(px, py, k), Math.min(0.95, a));
  }, 0);

  const line = (x0, y0, x1, y1, w, style) => {
    g.strokeStyle = style; g.lineWidth = w; g.lineCap = "round";
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };
  // a groove: soft dark wall, soft light wall
  const groove = (x, z0, z1, wide, depth) => {
    g.fillStyle = `rgba(25,22,18,${depth})`;
    g.fillRect(tx(x - wide / 2), tz(z0), wide * mm, (z1 - z0) * mm);
    line(tx(x - wide / 2), tz(z0), tx(x - wide / 2), tz(z1), 2.6, "rgba(20,18,15,0.45)");
    line(tx(x + wide / 2), tz(z0), tx(x + wide / 2), tz(z1), 2.4, "rgba(214,210,198,0.42)");
  };
  // ribs
  for (const x of [-303, -268, -233, -198, -112, -77, 77, 112, 250, 285, 320]) groove(x, -274, 274, 11, 0.13);
  // mitre slots
  for (const x of [-155, 150]) groove(x, -289, 289, 20, 0.42);
  // throat plate and blade slot
  g.strokeStyle = "rgba(22,18,14,0.6)"; g.lineWidth = 2.6;
  g.beginPath(); g.roundRect(tx(-44), tz(-188), 88 * mm, 358 * mm, 30 * mm); g.stroke();
  g.strokeStyle = "rgba(205,190,170,0.28)"; g.lineWidth = 1.6;
  g.beginPath(); g.roundRect(tx(-41), tz(-185), 82 * mm, 352 * mm, 27 * mm); g.stroke();
  g.fillStyle = "#26221e";
  g.beginPath(); g.roundRect(tx(-8), tz(-176), 16 * mm, 306 * mm, 7 * mm); g.fill();
  line(tx(9.5), tz(-170), tx(9.5), tz(124), 1.8, "rgba(190,160,130,0.4)");
  for (const [x, z] of [[-26, -158], [24, 148], [-300, -268], [300, -268], [-300, 268], [215, 268]]) {
    g.fillStyle = "rgba(32,28,24,0.75)";
    g.beginPath(); g.arc(tx(x), tz(z), 6, 0, 7); g.fill();
    line(tx(x) - 3.5, tz(z) + 1.5, tx(x) + 3.5, tz(z) - 1.5, 1.6, "rgba(170,164,150,0.6)");
  }

  // blade: planar picture, z to the right, table at the bottom
  const [bx, by, bw, bh] = A.blade;
  field(A.blade, COL.steel, (px, py, c, k) => {
    const up = by + bh - py;           // px above the table
    const x = (px - bx) / 1.5;
    const reach = 20 + fbm(px / 38 + 7, py / 38) * 70 + (vnoise(px / 8, py / 8) - 0.5) * 18;
    let a = smooth(reach, reach * 0.35, up) * 0.95;
    a = Math.max(a, 0.28 + 0.3 * smooth(0.35, 0.75, fbm(x / 20 + 3, py / 26)));
    return mix(c, rustTone(px, py, k), a);
  }, 4);
  {
    // arbor sits 57 mm under the table: rings, expansion slots and a stamp
    const s = 1.5, cx = bx + bw / 2, cy = by + bh + (TOP - BLADE.cy) * 1000 * s;
    g.strokeStyle = "rgba(25,20,16,0.4)"; g.lineWidth = 2;
    g.beginPath(); g.arc(cx, cy, 96 * s, 0, 7); g.stroke();
    for (const t of [-124, -92, -58]) {
      const a = THREE.MathUtils.degToRad(t);
      line(cx + Math.cos(a) * 99 * s, cy + Math.sin(a) * 99 * s,
        cx + Math.cos(a + 0.05) * 113 * s, cy + Math.sin(a + 0.05) * 113 * s, 3, "rgba(20,17,14,0.75)");
    }
    g.fillStyle = "rgba(196,188,170,0.5)";
    g.font = "bold 17px sans-serif"; g.textAlign = "center";
    g.fillText("254 × 30T", cx, cy - 78 * s);
  }

  field(A.steel, COL.steel, null, 4, 9);
  field(A.blue, COL.blue, null, 3, 2);
  field(A.dim, COL.dim, null, 3, 5);
  field(A.hole, COL.hole, null, 3, 6);
  field(A.alu, COL.alu, null, 3, 3);
  field(A.dark, COL.dark, null, 3, 8);
  field(A.black, COL.black, null, 3, 12);
  field(A.brick, COL.brick, null, 3, 13);
  field(A.ochre, COL.ochre, null, 3, 14);
  field(A.paper, COL.paper, null, 3, 15);
  // dust port mouth: rim round a dim throat
  g.strokeStyle = "#4a4a47"; g.lineWidth = 5;
  g.beginPath(); g.arc(A.hole[0] + 31, A.hole[1] + 28, 23, 0, 7); g.stroke();
  // knife: two holes
  g.fillStyle = "rgba(25,22,19,0.75)";
  g.beginPath(); g.arc(A.steel[0] + 122, A.steel[1] + 40, 7, 0, 7); g.fill();

  // cabinet: sawdust haze on the lower ledge
  for (const row of [0, 1]) {
    const area = row ? A.cab2 : A.cab1;
    field(area, COL.blue, (px, py, c, k) => {
      const y = CAB.y1 - ((py - area[1]) / 200) * (CAB.y1 - CAB.y0);
      const n = fbm(px / 55 + row * 31, py / 55), m = vnoise(px / 13, py / 13);
      const edge = 0.59 + n * n * 0.045 + (m - 0.5) * 0.012;
      const lip = 0.26 + 0.48 * smooth(0.554, 0.582, y);        // thinner down the outer lip
      let a = smooth(edge + 0.014, edge - 0.016, y) * lip * (0.5 + n);
      a += smooth(0.016, 0.002, Math.abs(y - 0.587)) * 0.22;   // thicker in the crease
      a *= 0.55 + 0.9 * vnoise(px / 2.2, py / 2.2);
      a = Math.min(0.74, a);
      return mix(c, [COL.dust[0] * k, COL.dust[1] * k, COL.dust[2] * k], a);
    }, 2, 20 + row * 7);
  }

  // cabinet details
  const k0 = CABSEG.scale / 1000, kv = 200 / ((CAB.y1 - CAB.y0) * 1000);
  const screw = (px, py) => {
    g.fillStyle = "rgba(190,196,196,0.3)";
    g.beginPath(); g.arc(px, py + 1.2, 5.5, 0, 7); g.fill();
    g.fillStyle = "#373b3d";
    g.beginPath(); g.arc(px, py, 4.6, 0, 7); g.fill();
    line(px - 2.5, py - 2, px + 2.5, py + 2, 1.4, "#777a77");
  };
  const seam = (x0, y0, x1, y1) => {
    line(x0, y0, x1, y1, 2.6, "rgba(16,20,26,0.5)");
    line(x0 + 1.8, y0 + 1.8, x1 + 1.8, y1 + 1.8, 1.6, "rgba(176,188,198,0.3)");
  };
  // front: tilt track and degree scale round the wheel
  {
    const cx = frontX(WHEEL.x), cy = cabY(0, WHEEL.y);
    const arc = (rmm, t0, t1, w, style, off = 0) => {
      g.strokeStyle = style; g.lineWidth = w; g.lineCap = "round";
      g.beginPath(); g.ellipse(cx, cy + off, rmm * k0, rmm * kv, 0, t0, t1); g.stroke();
    };
    const r = 100;
    arc(r, Math.PI * 0.74, Math.PI * 1.26, 8, "rgba(20,23,28,0.85)");
    arc(r, Math.PI * 0.74, Math.PI * 1.26, 2, "rgba(176,188,198,0.35)", 5);
    g.fillStyle = "#b5ae98"; g.font = "bold 13px sans-serif"; g.textAlign = "right"; g.textBaseline = "middle";
    [["0", 1.24], ["15", 1.08], ["30", 0.92], ["45", 0.76]].forEach(([s, f]) => {
      const a = Math.PI * f;
      line(cx + Math.cos(a) * 107 * k0, cy + Math.sin(a) * 107 * kv,
        cx + Math.cos(a) * 116 * k0, cy + Math.sin(a) * 116 * kv, 2.2, "#b5ae98");
      g.fillText(s, cx + Math.cos(a) * 119 * k0, cy + Math.sin(a) * 119 * kv);
    });
  }
  const plate = (x, y, w, h, bg) => {
    const px = frontX(x), py = cabY(0, y), pw = w * 1000 * k0, ph = h * 1000 * kv;
    g.fillStyle = "rgba(14,16,20,0.45)"; g.fillRect(px - pw / 2 + 1, py - ph / 2 + 2, pw, ph);
    g.fillStyle = bg; g.fillRect(px - pw / 2, py - ph / 2, pw, ph);
    return [px, py, pw, ph];
  };
  g.textAlign = "center"; g.textBaseline = "middle";
  {
    const [px, py, pw, ph] = plate(0.184, 0.645, 0.084, 0.07, "#a19b87");
    g.fillStyle = "#2c2b28";
    g.font = "bold 22px sans-serif"; g.fillText("254 mm", px, py - 16, pw - 8);
    g.font = "bold 14px sans-serif"; g.fillText("1800 W", px, py + 5, pw - 8);
    g.fillText("4800 r/min", px, py + 22, pw - 8);
    screw(px - pw / 2 - 7, py - ph / 2); screw(px + pw / 2 + 7, py + ph / 2);
  }
  {
    const [px, py, pw] = plate(-0.162, 0.636, 0.13, 0.034, "#8c7748");
    g.fillStyle = "#24221d"; g.font = "bold 13px sans-serif";
    g.fillText("KEEP GUARD ON", px + 8, py + 1, pw - 26);
    g.beginPath(); g.moveTo(px - pw / 2 + 5, py + 9); g.lineTo(px - pw / 2 + 13, py - 9); g.lineTo(px - pw / 2 + 21, py + 9); g.fill();
  }
  screw(frontX(-0.235), cabY(0, 0.778)); screw(frontX(0.235), cabY(0, 0.778));
  screw(frontX(-0.235), cabY(0, 0.61)); screw(frontX(0.235), cabY(0, 0.61));
  seam(CABSEG[0].u0, cabY(0, 0.783), 1020, cabY(0, 0.783));
  seam(4, cabY(1, 0.783), 1020, cabY(1, 0.783));
  // side vents and panels
  const vents = (s, row) => {
    const mid = (CABSEG[s].u0 + CABSEG[s].u1) / 2;
    for (let i = -4; i <= 4; i++) {
      const x = mid + i * 24;
      line(x, cabY(row, 0.735), x, cabY(row, 0.655), 7, "rgba(14,17,22,0.82)");
      line(x + 5.5, cabY(row, 0.735), x + 5.5, cabY(row, 0.655), 2, "rgba(176,188,198,0.35)");
    }
    screw(mid - 150, cabY(row, 0.755)); screw(mid + 150, cabY(row, 0.755));
    screw(mid - 150, cabY(row, 0.625)); screw(mid + 150, cabY(row, 0.625));
  };
  vents(5, 0); vents(11, 1);
  {
    const l = CABSEG[8].u0 + 70, r = CABSEG[8].u1 - 70, t = cabY(1, 0.755), b = cabY(1, 0.615);
    seam(l, t, r, t); seam(l, b, r, b); seam(l, t, l, b); seam(r, t, r, b);
    for (const [x, y] of [[l + 14, t + 14], [r - 14, t + 14], [l + 14, b - 14], [r - 14, b - 14]]) screw(x, y);
  }

  // front rail with its rip scale
  field(A.rail, COL.alu, null, 4, 30);
  {
    const [rx, ry, rw, rh] = A.rail;
    const X = (x) => rx + ((x + 0.36) / 0.72) * rw;
    g.fillStyle = "rgba(168,161,138,0.8)";
    g.fillRect(X(-0.32), ry + 6, X(0.32) - X(-0.32), rh - 14);
    g.fillStyle = "#23221f"; g.font = "bold 17px sans-serif"; g.textAlign = "center"; g.textBaseline = "alphabetic";
    for (let c = -30; c <= 30; c++) {
      const x = X(c / 100);
      line(x, ry + 7, x, ry + (c % 5 ? 13 : 17), 1.6, "#2a2925");
      if (c % 10 === 0) g.fillText(String(Math.abs(c)), x, ry + rh - 11);
    }
    line(rx, ry + 3, rx + rw, ry + 3, 2.4, "rgba(215,212,200,0.4)");
    line(rx, ry + rh - 3, rx + rw, ry + rh - 3, 3, "rgba(20,18,15,0.4)");
  }

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------------------------------------------------------- geometry
class Geo {
  constructor() { this.p = []; this.n = []; this.t = []; }
  // one triangle; wound so that it faces the way of `out`
  tri(pts, uvs, out, normals) {
    const fn = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
    let order = [0, 1, 2];
    if (fn.dot(out) < 0) { order = [0, 2, 1]; fn.negate(); }
    for (const i of order) {
      const n = normals ? normals[i] : fn;
      this.p.push(pts[i].x, pts[i].y, pts[i].z);
      this.n.push(n.x, n.y, n.z);
      this.t.push(uvs[i][0], uvs[i][1]);
    }
  }
  quad(p, uv, out, nm) {
    this.tri([p[0], p[1], p[2]], [uv[0], uv[1], uv[2]], out, nm && [nm[0], nm[1], nm[2]]);
    this.tri([p[0], p[2], p[3]], [uv[0], uv[2], uv[3]], out, nm && [nm[0], nm[2], nm[3]]);
  }
  mesh(name, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// flat-projected uvs inside a swatch area
function swatch(area, pts, n) {
  const [x, y, w, h] = area;
  const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
  const q = pts.map((p) => (ax >= ay && ax >= az ? [p.z, p.y] : ay >= az ? [p.x, p.z] : [p.x, p.y]));
  const us = q.map((a) => a[0]), vs = q.map((a) => a[1]);
  const du = Math.max(...us) - Math.min(...us), dv = Math.max(...vs) - Math.min(...vs);
  const s = Math.min(1100, (w - 8) / (du || 1), (h - 8) / (dv || 1));
  const u0 = Math.min(...us), v0 = Math.min(...vs);
  return q.map(([a, b]) => uvp(x + 4 + (a - u0) * s, y + h - 4 - (b - v0) * s));
}
function face(geo, area, pts, out) {
  const uv = swatch(area, pts, out);
  if (pts.length === 3) geo.tri(pts, uv, out);
  else geo.quad(pts, uv, out);
}

// box from 8 corners, chosen faces left out ("x+", "x-", "y+", "y-", "z+", "z-")
function box(geo, area, cx, cy, cz, w, h, d, skip = [], m = null) {
  const P = (sx, sy, sz) => {
    const v = V((sx * w) / 2, (sy * h) / 2, (sz * d) / 2);
    if (m) v.applyMatrix4(m);
    return v.add(V(cx, cy, cz));
  };
  const faces = {
    "x+": [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1], V(1, 0, 0)],
    "x-": [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1], V(-1, 0, 0)],
    "y+": [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1], V(0, 1, 0)],
    "y-": [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], V(0, -1, 0)],
    "z+": [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], V(0, 0, 1)],
    "z-": [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1], V(0, 0, -1)],
  };
  for (const [key, f] of Object.entries(faces)) {
    if (skip.includes(key)) continue;
    const out = f[4].clone();
    if (m) out.applyMatrix4(m);
    face(geo, area, f.slice(0, 4).map((s) => P(...s)), out);
  }
}

// tube along a path, smooth round, mitred at the bends
function tube(geo, area, path, r, sides, caps = [false, false], squash = []) {
  const [x, y, w, h] = area;
  const dirs = [];
  for (let i = 0; i < path.length - 1; i++) dirs.push(path[i + 1].clone().sub(path[i]).normalize());
  let ref = Math.abs(dirs[0].x) < 0.9 ? V(1, 0, 0) : V(0, 0, 1);
  const rings = path.map((p, i) => {
    const a = dirs[Math.max(0, i - 1)], b = dirs[Math.min(dirs.length - 1, i)];
    const t = a.clone().add(b).normalize();
    ref = ref.clone().addScaledVector(t, -ref.dot(t)).normalize();
    const s = ref.clone(), q = t.clone().cross(s);
    const out = [];
    for (let k = 0; k < sides; k++) {
      const ang = (k / sides) * Math.PI * 2 + Math.PI / sides;
      const n = s.clone().multiplyScalar(Math.cos(ang)).addScaledVector(q, Math.sin(ang));
      const off = n.clone().multiplyScalar(r * (squash[i] || 1));
      out.push({ p: p.clone().add(off), n });
    }
    return out;
  });
  const lens = [0];
  for (let i = 1; i < path.length; i++) lens.push(lens[i - 1] + path[i].distanceTo(path[i - 1]));
  const L = lens[lens.length - 1];
  const U = (i, k) => uvp(x + 4 + (lens[i] / L) * (w - 8), y + 4 + (k / sides) * (h - 8));
  for (let i = 0; i < path.length - 1; i++) {
    for (let k = 0; k < sides; k++) {
      const k1 = (k + 1) % sides;
      const a = rings[i][k], b = rings[i][k1], c = rings[i + 1][k1], d = rings[i + 1][k];
      const out = a.n.clone().add(b.n);
      geo.quad([a.p, b.p, c.p, d.p], [U(i, k), U(i, k + 1), U(i + 1, k + 1), U(i + 1, k)], out, [a.n, b.n, c.n, d.n]);
    }
  }
  [[0, dirs[0].clone().negate()], [path.length - 1, dirs[dirs.length - 1].clone()]].forEach(([i, out], e) => {
    if (!caps[e]) return;
    const pts = rings[i].map((v) => v.p);
    for (let k = 1; k < sides - 1; k++) face(geo, area, [pts[0], pts[k], pts[k + 1]], out);
  });
}

// plate with real thickness along X, outline given as [z, y]
function plate(geo, area, outline, x0, thick, planar, skipEdge) {
  const pts2 = outline.map(([z, y]) => new THREE.Vector2(z, y));
  const tris = THREE.ShapeUtils.triangulateShape(pts2, []);
  const ccw = !THREE.ShapeUtils.isClockWise(pts2);
  for (const side of [1, -1]) {
    const x = x0 + (side * thick) / 2;
    for (const t of tris) {
      const pts = t.map((i) => V(x, outline[i][1], outline[i][0]));
      const uvs = t.map((i) => planar(outline[i][0], outline[i][1], side));
      geo.tri(pts, uvs, V(side, 0, 0));
    }
  }
  for (let i = 0; i < outline.length; i++) {
    const [z0, y0] = outline[i], [z1, y1] = outline[(i + 1) % outline.length];
    if (skipEdge && skipEdge(y0, y1)) continue;
    const dz = z1 - z0, dy = y1 - y0;
    const out = ccw ? V(0, -dz, dy) : V(0, dz, -dy);
    const p = [V(x0 - thick / 2, y0, z0), V(x0 + thick / 2, y0, z0), V(x0 + thick / 2, y1, z1), V(x0 - thick / 2, y1, z1)];
    const uvs = [planar(z0, y0, 1), planar(z0, y0, 1), planar(z1, y1, 1), planar(z1, y1, 1)];
    uvs[1] = [uvs[1][0] + 0.002, uvs[1][1]];
    uvs[2] = [uvs[2][0] + 0.002, uvs[2][1]];
    geo.quad(p, uvs, out.normalize());
  }
}

// ---------------------------------------------------------------- parts
function buildTable(geo) {
  const rings = [[TB.y0, TB.hw, TB.hd], [TOP - 0.006, TB.hw, TB.hd], [TOP, TB.hw - 0.006, TB.hd - 0.006]]
    .map(([y, hw, hd]) => ({ y, hw, pts: ring(hw, hd, TB.r - (TB.hw - hw)) }));
  const topUV = (p) => uvp(((p.x + 0.34) / 0.68) * 640, ((p.z + 0.29) / 0.58) * 546);
  for (let k = 0; k < 2; k++) {
    const a = rings[k], b = rings[k + 1];
    const dy = b.y - a.y, dr = b.hw - a.hw;
    for (let i = 0; i < 12; i++) {
      const j = (i + 1) % 12;
      const q = [a.pts[i], a.pts[j], b.pts[j], b.pts[i]];
      const p = q.map((v, n) => V(v.x, n < 2 ? a.y : b.y, v.z));
      const nm = q.map((v) => V(v.nx * dy, -dr, v.nz * dy).normalize());
      const out = V(q[0].nx + q[1].nx, -dr, q[0].nz + q[1].nz);
      const uv = k === 1 ? p.map(topUV) : swatch(A.alu, p, out);
      geo.quad(p, uv, out, nm);
    }
  }
  for (let i = 1; i < 11; i++) {
    const t = rings[2].pts, b = rings[0].pts;
    const pt = [t[0], t[i], t[i + 1]].map((v) => V(v.x, TOP, v.z));
    geo.tri(pt, pt.map(topUV), V(0, 1, 0));
    const pb = [b[0], b[i], b[i + 1]].map((v) => V(v.x, TB.y0, v.z));
    const uvb = pb.map((p) => uvp(A.alu[0] + 4 + ((p.x + 0.34) / 0.68) * 356, A.alu[1] + 4 + ((p.z + 0.29) / 0.58) * 144));
    geo.tri(pb, uvb, V(0, -1, 0));
  }
  // rails: front one carries the scale
  box(geo, A.alu, 0, 0.826, 0.305, 0.72, 0.032, 0.03, ["z+"]);
  const fr = [V(-0.36, 0.81, 0.32), V(0.36, 0.81, 0.32), V(0.36, 0.842, 0.32), V(-0.36, 0.842, 0.32)];
  const [rx, ry, rw, rh] = A.rail;
  geo.quad(fr, [uvp(rx, ry + rh), uvp(rx + rw, ry + rh), uvp(rx + rw, ry), uvp(rx, ry)], V(0, 0, 1));
  box(geo, A.alu, 0, 0.826, -0.305, 0.72, 0.032, 0.03);
}

function buildCabinet(geo) {
  const prof = [[0.545, 0.286], [0.578, 0.289], [0.592, 0.268], [0.8, 0.283]];
  const rings = prof.map(([y, hw]) => ({ y, hw, pts: ring(hw, hw - 0.04, CAB.r - (0.29 - hw) * 0.5) }));
  for (let k = 0; k < rings.length - 1; k++) {
    const a = rings[k], b = rings[k + 1];
    const dy = b.y - a.y, dr = b.hw - a.hw;
    for (let i = 0; i < 12; i++) {
      const j = (i + 1) % 12, s = CABSEG[i];
      const q = [a.pts[i], a.pts[j], b.pts[j], b.pts[i]];
      const p = q.map((v, n) => V(v.x, n < 2 ? a.y : b.y, v.z));
      const nm = q.map((v) => V(v.nx * dy, -dr, v.nz * dy).normalize());
      const uv = [uvp(s.u0, cabY(s.row, a.y)), uvp(s.u1, cabY(s.row, a.y)), uvp(s.u1, cabY(s.row, b.y)), uvp(s.u0, cabY(s.row, b.y))];
      geo.quad(p, uv, V(q[0].nx + q[1].nx, -dr / dy, q[0].nz + q[1].nz), nm);
    }
  }
  const b = rings[0].pts;
  for (let i = 1; i < 11; i++) {
    face(geo, A.blue, [b[0], b[i], b[i + 1]].map((v) => V(v.x, CAB.y0, v.z)), V(0, -1, 0));
  }
  // dust port at the back
  const n = 10, z0 = -0.228, z1 = -0.288, cx = 0.09, cy = 0.665;
  const pt = (i, z, r) => V(cx + Math.cos((i / n) * Math.PI * 2) * r, cy + Math.sin((i / n) * Math.PI * 2) * r, z);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const p = [pt(i, z0, 0.042), pt(j, z0, 0.042), pt(j, z1, 0.04), pt(i, z1, 0.04)];
    const nm = [i, j, j, i].map((m) => V(Math.cos((m / n) * Math.PI * 2), Math.sin((m / n) * Math.PI * 2), 0));
    geo.quad(p, swatch(A.black, p, nm[0]), nm[0].clone().add(nm[1]), nm);
  }
  // open mouth: rim and dim throat are painted
  const [hx, hy, hw, hh] = A.hole;
  const huv = (i) => uvp(hx + hw / 2 + Math.cos((i / n) * Math.PI * 2) * 25, hy + hh / 2 - Math.sin((i / n) * Math.PI * 2) * 25);
  for (let i = 1; i < n - 1; i++) geo.tri([pt(0, z1, 0.04), pt(i, z1, 0.04), pt(i + 1, z1, 0.04)], [huv(0), huv(i), huv(i + 1)], V(0, 0, -1));
}

function bladeOutline() {
  const { R, cy } = BLADE;
  const pts = [], step = 12, missing = new Set([7, 8, 4]);
  const P = (r, deg) => {
    const a = THREE.MathUtils.degToRad(deg);
    return [r * Math.cos(a), cy + r * Math.sin(a)];
  };
  for (let i = 0; i < 30; i++) {
    const a = i * step + 3;
    pts.push(P(R - 0.022, a));
    if (missing.has(i)) {
      pts.push(P(R - 0.02, a + 3));
    } else {
      pts.push(P(R, a - 1));
      pts.push(P(R - 0.004, a + 5));
    }
  }
  // keep what stands above the table
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const ina = a[1] >= TOP, inb = b[1] >= TOP;
    if (ina) out.push(a);
    if (ina !== inb) {
      const t = (TOP - a[1]) / (b[1] - a[1]);
      out.push([a[0] + (b[0] - a[0]) * t, TOP]);
    }
  }
  return out;
}

function buildBlade(geo) {
  const [bx, by, bw, bh] = A.blade;
  const planar = (z, y, side) => uvp(bx + bw / 2 - side * z * 1000 * 1.5, by + bh - (y - TOP) * 1000 * 1.5);
  plate(geo, A.blade, bladeOutline(), 0, 0.0045, planar, (y0, y1) => y0 <= TOP + 1e-5 && y1 <= TOP + 1e-5);
}

function buildKnife(geo) {
  const { cy } = BLADE, r = 0.138, outline = [];
  for (const deg of [156, 142, 128, 114]) {
    const a = THREE.MathUtils.degToRad(deg);
    outline.push([r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  outline.push([-0.064, 0.927], [-0.092, 0.933], [-0.126, 0.921], [-0.156, 0.892], [-0.176, TOP]);
  const [x, y, w, h] = A.steel;
  const planar = (z, yy, side) => uvp(x + w / 2 - side * (z + 0.11) * 1300, y + h - 6 - (yy - TOP) * 1300);
  plate(geo, A.steel, outline, 0, 0.0055, planar, (a, b) => a <= TOP + 1e-5 && b <= TOP + 1e-5);
}

function buildFence(geo) {
  const x = 0.24, z0 = -0.318, z1 = 0.29;
  const sec = [[-0.024, TOP + 0.0015], [0.024, TOP + 0.0015], [0.024, 0.884], [0.016, 0.892], [-0.016, 0.892], [-0.024, 0.884]];
  const nrm = [[0, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
  for (let i = 0; i < 6; i++) {
    const a = sec[i], b = sec[(i + 1) % 6];
    const out = V(nrm[i][0], nrm[i][1], 0).normalize();
    face(geo, A.alu, [V(x + a[0], a[1], z0), V(x + b[0], b[1], z0), V(x + b[0], b[1], z1), V(x + a[0], a[1], z1)], out);
  }
  for (const [z, d] of [[z0, -1], [z1, 1]]) {
    for (let i = 1; i < 5; i++) face(geo, A.black, [0, i, i + 1].map((k) => V(x + sec[k][0], sec[k][1], z)), V(0, 0, d));
  }
  // clamp head over the front rail, with its locking lever
  const hx = 0.031, prof = [[0.286, 0.894], [0.320, 0.888], [0.337, 0.866], [0.337, 0.802], [0.286, 0.802]];
  for (let i = 0; i < prof.length; i++) {
    const a = prof[i], b = prof[(i + 1) % prof.length];
    face(geo, A.black, [V(x - hx, a[1], a[0]), V(x + hx, a[1], a[0]), V(x + hx, b[1], b[0]), V(x - hx, b[1], b[0])],
      V(0, -(b[0] - a[0]), b[1] - a[1]).negate().normalize());
  }
  for (const s of [-1, 1]) {
    for (let i = 1; i < prof.length - 1; i++) {
      face(geo, A.black, [0, i, i + 1].map((k) => V(x + s * hx, prof[k][1], prof[k][0])), V(s, 0, 0));
    }
  }
  const m = new THREE.Matrix4().makeRotationX(-0.5);
  box(geo, A.brick, x, 0.785, 0.341, 0.024, 0.056, 0.012, [], m);
}

function buildWheel(geo) {
  const { x, y, r } = WHEEL, zr = 0.272, n = 18;
  const sec = [[0.011, -0.004], [0, 0.012], [-0.011, -0.004]];   // [radial, z]
  const at = (i, k) => {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const [dr, dz] = sec[k % 3];
    return {
      p: V(x + c * (r - 0.01 + dr), y + s * (r - 0.01 + dr), zr + dz),
      n: V(c * dr, s * dr, dz).normalize(),
    };
  };
  const [bx, by, bw, bh] = A.black;
  const U = (i, k) => uvp(bx + 4 + (i / n) * (bw - 8), by + 4 + (k / 3) * (bh - 8));
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      const a = at(i, k), b = at(i + 1, k), c = at(i + 1, k + 1), d = at(i, k + 1);
      geo.quad([a.p, b.p, c.p, d.p], [U(i, k), U(i + 1, k), U(i + 1, k + 1), U(i, k + 1)],
        a.n.clone().add(c.n), [a.n, b.n, c.n, d.n]);
    }
  }
  for (const deg of [90, 210, 330]) {
    const a = THREE.MathUtils.degToRad(deg);
    const m = new THREE.Matrix4().makeRotationZ(a);
    box(geo, A.black, x + Math.cos(a) * 0.04, y + Math.sin(a) * 0.04, zr - 0.002, 0.05, 0.018, 0.01, ["x+", "x-"], m);
  }
  // hub and knob: lathe along Z
  const lathe = (cx, cy, rings, sides, area) => {
    for (let j = 0; j < rings.length - 1; j++) {
      const [z0, r0] = rings[j], [z1, r1] = rings[j + 1];
      for (let i = 0; i < sides; i++) {
        const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2;
        const P = (a, z, rr) => V(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, z);
        const N = (a) => V(Math.cos(a) * (z1 - z0), Math.sin(a) * (z1 - z0), r0 - r1).normalize();
        const p = [P(a0, z0, r0), P(a1, z0, r0), P(a1, z1, r1), P(a0, z1, r1)];
        geo.quad(p, swatch(area, p, N((a0 + a1) / 2)), N((a0 + a1) / 2), [N(a0), N(a1), N(a1), N(a0)]);
      }
    }
    const [z, rr] = rings[rings.length - 1];
    const cap = [...Array(sides).keys()].map((i) => V(cx + Math.cos((i / sides) * Math.PI * 2) * rr, cy + Math.sin((i / sides) * Math.PI * 2) * rr, z));
    for (let i = 1; i < sides - 1; i++) face(geo, A.steel, [cap[0], cap[i], cap[i + 1]], V(0, 0, 1));
  };
  lathe(x, y, [[0.228, 0.024], [0.286, 0.02]], 10, A.black);
  const ka = THREE.MathUtils.degToRad(-32);
  lathe(x + Math.cos(ka) * (r - 0.01), y + Math.sin(ka) * (r - 0.01), [[0.274, 0.012], [0.316, 0.015]], 10, A.steel);
}

function buildSwitch(geo) {
  const cx = -0.178, cy = 0.724, w = 0.094, h = 0.112, z0 = 0.228, z1 = 0.28, zi = 0.268;
  const rect = (hw, hh, z) => [V(cx - hw, cy - hh, z), V(cx + hw, cy - hh, z), V(cx + hw, cy + hh, z), V(cx - hw, cy + hh, z)];
  const back = rect(w / 2 + 0.004, h / 2 + 0.004, z0), outer = rect(w / 2, h / 2, z1);
  const inner = rect(w / 2 - 0.012, h / 2 - 0.014, z1), floor = rect(w / 2 - 0.012, h / 2 - 0.014, zi);
  const outs = [V(0, -1, 0), V(1, 0, 0), V(0, 1, 0), V(-1, 0, 0)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    face(geo, A.black, [back[i], back[j], outer[j], outer[i]], outs[i]);
    face(geo, A.black, [outer[i], outer[j], inner[j], inner[i]], V(0, 0, 1));
    face(geo, A.dim, [inner[i], inner[j], floor[j], floor[i]], outs[i].clone().negate());
  }
  face(geo, A.dim, floor, V(0, 0, 1));
  // what the lost cover leaves: the switch block, its plunger and two terminals
  box(geo, A.paper, cx, cy + 0.004, zi + 0.006, 0.04, 0.05, 0.012, ["z-"]);
  box(geo, A.brick, cx, cy + 0.012, zi + 0.017, 0.018, 0.018, 0.012, ["z-"]);
  box(geo, A.ochre, cx - 0.018, cy - 0.032, zi + 0.004, 0.012, 0.012, 0.008, ["z-"]);
  tube(geo, A.black, [V(cx - 0.018, cy - 0.032, zi + 0.008), V(cx - 0.026, cy - 0.012, zi + 0.016), V(cx - 0.008, cy + 0.0, zi + 0.012)], 0.0032, 3);
}

function buildStand(geo, feetGeo, tilt) {
  const legs = {};
  for (const [key, sx, sz] of [["fl", -1, 1], ["fr", 1, 1], ["bl", -1, -1], ["br", 1, -1]]) {
    const head = V(sx * 0.232, 0.572, sz * 0.19).applyMatrix4(tilt);
    const foot = V(sx * 0.335, 0.022, sz * 0.288);
    let path = [head, foot];
    let squash = [];
    if (key === "fl") {
      foot.set(-0.34, 0.022, 0.29);
      const k1 = head.clone().lerp(foot, 0.46).add(V(0.002, 0.004, -0.002));
      const k2 = head.clone().lerp(foot, 0.64).add(V(-0.052, 0.012, 0.036));
      path = [head, k1, k2, foot];
      squash = [1, 0.8, 0.8, 1];
    }
    legs[key] = path;
    tube(geo, A.dark, path, 0.018, 5, [false, false], squash);
    box(feetGeo, A.black, foot.x, 0.017, foot.z, 0.052, 0.034, 0.052);
  }
  const atY = (path, y) => {
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1];
      if (y <= a.y && y >= b.y) return a.clone().lerp(b, (a.y - y) / (a.y - b.y));
    }
    return path[path.length - 1].clone();
  };
  // crossed braces on both sides, one rung front and back
  for (const [f, b, s] of [["fl", "bl", -1], ["fr", "br", 1]]) {
    const hiF = atY(legs[f], 0.45), loF = atY(legs[f], 0.13), hiB = atY(legs[b], 0.45), loB = atY(legs[b], 0.13);
    const off = V(s * 0.01, 0, 0);
    tube(geo, A.dark, [hiF.add(off), loB.add(off)], 0.011, 3);
    tube(geo, A.dark, [loF.sub(off), hiB.sub(off)], 0.011, 3);
  }
  tube(geo, A.dark, [atY(legs.bl, 0.2), atY(legs.br, 0.2)], 0.011, 4);
  tube(geo, A.dark, [atY(legs.fl, 0.13), atY(legs.fr, 0.13)], 0.011, 4);
}

export default function make() {
  const map = paint();
  const painted = new THREE.MeshStandardMaterial({ map, roughness: 0.74, metalness: 0.08 });
  const metal = new THREE.MeshStandardMaterial({ map, roughness: 0.64, metalness: 0.3 });

  const root = new THREE.Group();
  root.name = "table_saw";
  const yaw = new THREE.Group();
  yaw.rotation.y = THREE.MathUtils.degToRad(-15);
  root.add(yaw);

  // the head leans a few degrees towards the buckled front-left leg
  const q = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 1).normalize(), THREE.MathUtils.degToRad(3.8));
  const pivot = V(0, 0.56, 0);
  const tilt = new THREE.Matrix4().compose(pivot.clone().sub(pivot.clone().applyQuaternion(q)), q, V(1, 1, 1));
  const head = new THREE.Group();
  head.name = "head";
  head.quaternion.copy(q);
  head.position.copy(pivot.clone().sub(pivot.clone().applyQuaternion(q)));
  yaw.add(head);

  const add = (parent, name, mat, build) => {
    const g = new Geo();
    build(g);
    parent.add(g.mesh(name, mat));
  };
  add(head, "table", metal, buildTable);
  add(head, "cabinet", painted, buildCabinet);
  add(head, "blade", metal, buildBlade);
  add(head, "guard_plate", metal, buildKnife);
  add(head, "fence", metal, buildFence);
  add(head, "handwheel", painted, buildWheel);
  add(head, "switch_box", painted, buildSwitch);
  // cut-off stub of the power cord
  add(head, "cord", painted, (g) => {
    const inv = q.clone().invert();
    const a = V(-0.17, 0.66, -0.232);
    const down = (d, back) => a.clone().add(V(0, -d, -back).applyQuaternion(inv));
    tube(g, A.black, [a, down(0.016, 0.038), down(0.07, 0.048), down(0.25, 0.046)], 0.0085, 3, [false, true]);
  });

  const legs = new Geo(), feet = new Geo();
  buildStand(legs, feet, tilt);
  yaw.add(legs.mesh("stand", painted));
  yaw.add(feet.mesh("feet", painted));
  return root;
}
