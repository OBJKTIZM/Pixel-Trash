import * as THREE from "three";

// One-quart motor oil bottle, emptied and left out. Metres, front +Z.
const W = 0.105, D = 0.060, R = 0.014;      // body width, depth, corner radius
const NECK_X = -0.024;                       // neck sits toward one end
const TEX = 512, S = 1673, BASE = 372;       // texture size, px per metre, wall strip foot
const TOP = { x: 92, y: 33, sx: 1700, sz: 1050 };   // the shoulders' patch
const PERIM = 2 * (W - 2 * R) + 2 * (D - 2 * R) + 2 * Math.PI * R;

// ---------- outline: 12 points, anticlockwise from the front right ----------
function outline() {
  const cx = W / 2 - R, cz = D / 2 - R;
  const corners = [[cx, cz, 0], [cx, -cz, 90], [-cx, -cz, 180], [-cx, cz, 270]];
  const pts = [];
  for (const [x, z, a0] of corners)
    for (let k = 0; k < 3; k++) {
      const a = (a0 + k * 45) * Math.PI / 180;
      pts.push({ x: x + R * Math.sin(a), z: z + R * Math.cos(a) });
    }
  // distance round the body, from the front end of the left side
  let s = 0;
  for (let n = 0; n < 12; n++) {
    const i = (9 + n) % 12, p = pts[i], q = pts[(i + 1) % 12];
    p.s = s;
    s += (i % 3 === 2) ? Math.hypot(q.x - p.x, q.z - p.z) : R * Math.PI / 4;
  }
  return pts;
}

// ---------- mesh builder: triangles with creased, area-weighted normals ----------
function build(tris, crease = 66) {
  const faces = tris.map(t => {
    const [a, b, c] = t.p;
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    return { area: n, dir: n.clone().normalize(), g: t.g };
  });
  const key = v => `${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)}`;
  const at = new Map();
  tris.forEach((t, f) => t.p.forEach(v => {
    const k = key(v);
    if (!at.has(k)) at.set(k, []);
    at.get(k).push(f);
  }));
  const lim = Math.cos(crease * Math.PI / 180);
  const pos = [], nor = [], uv = [];
  tris.forEach((t, f) => t.p.forEach((v, i) => {
    const n = new THREE.Vector3();
    for (const o of at.get(key(v)))
      if (faces[o].g === faces[f].g && faces[o].dir.dot(faces[f].dir) > lim) n.add(faces[o].area);
    n.normalize();
    pos.push(v.x, v.y, v.z);
    nor.push(n.x, n.y, n.z);
    uv.push(t.uv[i][0] / TEX, 1 - t.uv[i][1] / TEX);
  }));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function bodyTris() {
  const O = outline(), tris = [];
  const tri = (a, b, c, g = "body") => tris.push({ p: [a.v, b.v, c.v], uv: [a.t, b.t, c.t], g });
  const quad = (a, b, c, d, g) => { tri(a, b, c, g); tri(a, c, d, g); };
  const vert = (x, y, z, s, yv) => ({ v: V(x, y, z), t: [s * S, BASE - yv * S] });

  // rings A (foot), B, C (grip), D, E (where the shoulders start)
  const ring = (y, level) => O.map((p, i) => {
    let { x, z } = p;
    const side = [2, 3, 8, 9].includes(i), diag = [1, 4, 7, 10].includes(i);
    if (level === "C") {                      // pinched grip on both sides
      const k = side ? 0.0070 : diag ? 0.0050 : 0.0006;
      x -= Math.sign(x) * k;
    }
    // sucked in: the front right of the emptied bottle has pulled back
    const suck = { B: 0.0018, C: 0.0062, D: 0.0028 }[level] || 0;
    if (i === 0 || i === 1) z -= suck;
    if (i === 2) { x -= suck * 0.6; z -= suck * 0.4; }
    const yy = y === null ? 0.1715 - (p.x / (W / 2)) * 0.0115 : y;
    return vert(x, yy, z, p.s, yy);
  });
  const A = ring(0, "A"), B = ring(0.056, "B"), C = ring(0.092, "C"), Dr = ring(0.142, "D"), E = ring(null, "E");

  // middle of the front face, hollowed
  const mid = (y, dent) => {
    const x = 0.006, sFront = O[11].s + (x - O[11].x);
    return vert(x, y, D / 2 - dent, sFront, y);
  };
  const BM = mid(0.056, 0.0062), CM = mid(0.092, 0.0140), DM = mid(0.140, 0.0078);

  // the u of point j, unwrapped past the seam when the edge i -> j crosses it
  const next = (ringPts, i) => {
    const j = (i + 1) % 12, p = ringPts[j];
    return j === 9 ? { v: p.v, t: [p.t[0] + PERIM * S, p.t[1]] } : p;
  };
  const walls = [[A, B], [B, C], [C, Dr], [Dr, E]];
  walls.forEach(([lo, hi], b) => {
    for (let i = 0; i < 12; i++) {
      if (i === 11) continue;
      quad(lo[i], next(lo, i), next(hi, i), hi[i]);
    }
    if (b === 0) { tri(A[11], A[0], BM); tri(A[0], B[0], BM); tri(A[11], BM, B[11]); }
    if (b === 1) { quad(B[11], BM, CM, C[11]); quad(BM, B[0], C[0], CM); }
    if (b === 2) { quad(C[11], CM, DM, Dr[11]); quad(CM, C[0], Dr[0], DM); }
    if (b === 3) { tri(Dr[11], DM, E[11]); tri(DM, E[0], E[11]); tri(DM, Dr[0], E[0]); }
  });

  // shoulders into an 8-sided neck, painted as seen from above
  const angle = k => (22.5 + 45 * k) * Math.PI / 180;
  const neckPt = (k, y, r) => V(NECK_X + r * Math.sin(angle(k)), y, r * Math.cos(angle(k)));
  const plan = v => ({ v, t: [TOP.x + v.x * TOP.sx, TOP.y + v.z * TOP.sz] });
  const Es = E.map(p => plan(p.v)), Ns = [...Array(8).keys()].map(k => plan(neckPt(k, 0.199, 0.0172)));
  for (let c = 0; c < 4; c++) {
    const i = 3 * c, E0 = Es[i], E1 = Es[i + 1], E2 = Es[i + 2], E3 = Es[(i + 3) % 12];
    const Na = Ns[2 * c], Nb = Ns[2 * c + 1], Nc = Ns[(2 * c + 2) % 8];
    tri(E0, E1, Na); tri(E1, E2, Nb); tri(E1, Nb, Na);
    quad(E2, E3, Nc, Nb);
  }

  // neck band (own patch) and the mouth under the cap
  for (let k = 0; k < 8; k++) {
    const u0 = 262 + k * 21, u1 = u0 + 21;
    quad({ v: neckPt(k, 0.199, 0.0172), t: [u0, 406] }, { v: neckPt(k + 1, 0.199, 0.0172), t: [u1, 406] },
         { v: neckPt(k + 1, 0.213, 0.0164), t: [u1, 382] }, { v: neckPt(k, 0.213, 0.0164), t: [u0, 382] }, "neck");
  }
  const mouth = [...Array(8).keys()].map(k => ({
    v: neckPt(k, 0.213, 0.0164), t: [470 + 16 * Math.sin(angle(k)), 462 + 16 * Math.cos(angle(k))] }));
  for (let k = 1; k < 7; k++) tri(mouth[0], mouth[k], mouth[k + 1], "mouth");

  // the foot it stands on
  const foot = A.map(p => ({ v: p.v, t: [100 + p.v.x * 1500, 466 + p.v.z * 1300] }));
  for (let i = 1; i < 11; i++) tri(foot[0], foot[i + 1], foot[i], "foot");
  return tris;
}

// the label's top right corner, come unstuck and folded back on itself:
// pale backing outward, hinged along a line across the corner
function flapTris(body) {
  const probe = new THREE.Mesh(body, new THREE.MeshBasicMaterial());
  const ray = new THREE.Raycaster();
  const on = (x, y, lift = 0.0004) => {
    ray.set(V(x, y, 0.2), V(0, 0, -1));
    const hit = ray.intersectObject(probe)[0];
    return V(x, y, (hit ? hit.point.z : D / 2) + lift);
  };
  const a = on(LAB.x1 - FLAP.w, LAB.y1), b = on(LAB.x1, LAB.y1 - FLAP.h);
  const tip = on(LAB.x1 - 0.0132, LAB.y1 - 0.0118, 0.0075);
  return [
    { p: [a, tip, b], uv: [[442, 386], [468, 404], [446, 426]], g: "back" },
    { p: [a, b, tip], uv: [[484, 390], [506, 420], [486, 420]], g: "face" },
  ];
}
const FLAP = { w: 0.0135, h: 0.018 };
const LAB = { x0: -0.035, x1: 0.035, y0: 0.030, y1: 0.140 };

function capGeometry() {
  const tris = [], N = 12, H = 0.0235, R0 = 0.0208, R1 = 0.0198;
  const p = (k, y, r) => V(r * Math.sin(k / N * Math.PI * 2), y, r * Math.cos(k / N * Math.PI * 2));
  for (let k = 0; k < N; k++) {
    const u0 = k * 256 / N, u1 = (k + 1) * 256 / N;
    const a = p(k, 0, R0), b = p(k + 1, 0, R0), c = p(k + 1, H, R1), d = p(k, H, R1);
    tris.push({ p: [a, b, c], uv: [[u0, 420], [u1, 420], [u1, 380]], g: "side" });
    tris.push({ p: [a, c, d], uv: [[u0, 420], [u1, 380], [u0, 380]], g: "side" });
  }
  const disc = (k, r, cx, cy) => [cx + r * Math.sin(k / N * Math.PI * 2), cy + r * Math.cos(k / N * Math.PI * 2)];
  for (let k = 1; k < N - 1; k++) {
    tris.push({ p: [p(0, H, R1), p(k, H, R1), p(k + 1, H, R1)],
      uv: [disc(0, 33, 301, 466), disc(k, 33, 301, 466), disc(k + 1, 33, 301, 466)], g: "top" });
    tris.push({ p: [p(0, 0, R0), p(k + 1, 0, R0), p(k, 0, R0)],
      uv: [disc(0, 28, 385, 466), disc(k + 1, 28, 385, 466), disc(k, 28, 385, 466)], g: "under" });
  }
  return build(tris, 40);
}

// ---------- paint ----------
function rng(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// value noise that wraps every 512 px across
function noise(x, y, cell, seed) {
  const nx = Math.round(512 / cell), cw = 512 / nx;
  const h = (i, j) => {
    let n = Math.imul(((i % nx) + nx) % nx, 374761393) ^ Math.imul(j + 1000, 668265263) ^ Math.imul(seed + 1, 2147483629);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const fx = x / cw, fy = y / cell, i = Math.floor(fx), j = Math.floor(fy);
  const a = fx - i, b = fy - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
}
const fbm = (x, y, cell, seed) =>
  noise(x, y, cell, seed) * 0.55 + noise(x, y, cell / 2.6, seed + 7) * 0.3 + noise(x, y, cell / 6, seed + 13) * 0.15;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const CHAR = "#383634", OCHRE = "#9b7c3b", INK = "#2a2723", CREAM = "#c4b693";

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d"), r = rng(41);
  g.fillStyle = CHAR; g.fillRect(0, 0, TEX, TEX);
  const Y = y => BASE - y * S;                 // metres up -> canvas row
  const fill = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  // moulding: a part line down each end, and ridges in the grip
  for (const cx of [229, 485]) {
    fill("#4a4744", cx - 1, Y(0.158), 1, 0.152 * S);
    fill("#232220", cx, Y(0.158), 1, 0.152 * S);
    for (let k = 0; k < 4; k++) {
      const y = Y(0.108 - k * 0.0105), w = 34 - Math.abs(k - 1.5) * 4;
      fill("#272624", cx - w / 2, y, w, 3);
      fill("#4f4c48", cx - w / 2, y + 3, w, 2);
    }
  }
  // a raised line round the foot
  fill("#55514c", 0, Y(0.0105), 512, 2); fill("#222120", 0, Y(0.0105) + 2, 512, 2);

  // ----- labels -----
  const front = 101, back = 356, lw = 0.070 * S, top = Y(LAB.y1), h = Y(LAB.y0) - top;
  const text = (s, x, y, size, c, maxW, weight = "900") => {
    g.fillStyle = c; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `${weight} ${size}px "Arial Narrow", Arial, sans-serif`;
    g.fillText(s, x, y, maxW);
  };
  for (const cx of [front, back]) fill(OCHRE, cx - lw / 2, top, lw, h);
  // front
  let x0 = front - lw / 2;
  fill(INK, x0, top + 9, lw, 38);
  text("TORVEK", front - 8, top + 29, 29, "#b59548", 82);
  text("HEAVY DUTY", front, top + 59, 14, INK, lw - 14);
  text("10W-30", front, top + 90, 39, INK, lw - 8);
  fill(CREAM, x0, top + 113, lw, 30);
  text("MOTOR OIL", front, top + 129, 21, INK, lw - 10);
  fill(INK, x0, top + 148, lw, 4);
  text("1 US QT · 946 mL", front, top + 166, 12, INK, lw - 14, "700");
  // back
  x0 = back - lw / 2;
  fill(INK, x0, top + 9, lw, 22);
  text("TORVEK 10W-30", back, top + 20, 15, "#b59548", lw - 10);
  const lines = ["For petrol engines", "and light trucks.", "Change every", "5 000 km.", "", "Do not pour used", "oil on ground", "or into drains."];
  lines.forEach((s, i) => text(s, back, top + 43 + i * 11.5, 11, INK, lw - 14, "700"));
  fill(CREAM, back - 36, top + 137, 72, 29);
  for (let x = back - 32; x < back + 32; ) {
    const w = 1 + Math.floor(r() * 3);
    fill(INK, x, top + 140, w, 19); x += w + 1 + Math.floor(r() * 2);
  }
  text("0 48213 55109", back, top + 163, 8, INK, 60, "700");

  // ----- per pixel: fade, grime, shoulders, oil and dust -----
  const img = g.getImageData(0, 0, TEX, TEX), d = img.data;
  const mix = (o, c, a) => { for (let k = 0; k < 3; k++) d[o + k] += (c[k] - d[o + k]) * a; };
  const wrap = (x, c) => ((x - c + 768) % 512) - 256;
  for (let py = 0; py < TEX; py++) for (let px = 0; px < TEX; px++) {
    const o = (py * TEX + px) * 4;
    const shoulder = py < 66 && px < 188;
    const wall = py < 376 && !shoulder, yv = (BASE - py) / S;
    const n1 = fbm(px, py, 22, 3), n2 = fbm(px, py, 9, 11), n3 = noise(px, py, 2.2, 29);

    // oil film: dark, with dust stuck in it
    const oiled = oil => {
      if (oil <= 0) return;
      mix(o, [34, 24, 12], oil * (0.70 + 0.25 * n2));
      const dust = smooth(0.46, 0.74, fbm(px, py, 11, 71)) * smooth(0.15, 0.8, oil);
      mix(o, [122, 104, 72], dust * (0.45 + 0.45 * n3));
      // grit caught along the edge of the film
      mix(o, [122, 106, 76], oil * (1 - oil) * 4 * smooth(0.40, 0.75, n2) * 0.6);
    };

    if (shoulder) {
      const x = (px - TOP.x) / TOP.sx, z = (py - TOP.y) / TOP.sz;
      // greyed, meeting the walls' colour at the outer edge
      const edge = Math.min(W / 2 - Math.abs(x), D / 2 - Math.abs(z));
      const lip = smooth(0.148, 0.172, 0.1715 - (x / (W / 2)) * 0.0115 + (n1 - 0.5) * 0.030);
      const sh = lip + (1 - lip) * smooth(0.0, 0.012, edge);
      mix(o, [112, 108, 99], sh * (0.50 + 0.55 * (n2 - 0.35)));
      const far = Math.hypot(x - NECK_X, z) + (n1 - 0.5) * 0.022 + (n2 - 0.5) * 0.008;
      const ring = smooth(0.038, 0.019, far);
      const side = smooth(-0.027, -0.047, x + (n1 - 0.5) * 0.02);
      oiled(Math.max(ring, side * 0.95));
    } else if (wall) {
      // label scuffed through at its edges, down to pale backing and black plastic
      for (const cx of [front, back]) {
        const dx = lw / 2 - Math.abs(px - cx), dy = Math.min(py - top, top + h - py);
        const e = Math.min(dx, dy);
        if (e >= -0.5) {
          mix(o, [146, 134, 108], 0.16);                       // sun faded
          const bite = e - (fbm(px, py, 21, 51 + cx) - 0.47) * 24;
          if (bite < 4) mix(o, [118, 102, 72], smooth(4, 0.5, bite) * 0.75 * smooth(0.3, 0.7, n2));
          if (bite < 0.8) mix(o, [58, 55, 50], smooth(0.8, -1.2, bite));
        }
      }
      // greyed plastic on the shoulders
      const sh = smooth(0.148, 0.172, yv + (n1 - 0.5) * 0.030);
      if (sh > 0) mix(o, [112, 108, 99], sh * (0.50 + 0.55 * (n2 - 0.35)));
      // dust settled low down
      mix(o, [112, 96, 70], smooth(0.020, 0.0, yv + (n2 - 0.5) * 0.028) * 0.62);

      // oil film: round the neck, and run down the neck end
      const ring = smooth(0.180, 0.205, yv + (n1 - 0.5) * 0.036);
      const t = smooth(0.030, 0.19, yv);                       // 0 low on the body, 1 up top
      const centre = 492 + (noise(0, py, 40, 5) - 0.5) * 16 + (1 - t) * -4;
      const half = 8 + 34 * t * t + (n1 - 0.5) * 30;
      let run = smooth(half + 7, half - 9, Math.abs(wrap(px, centre))) * smooth(0.028, 0.075, yv + (n2 - 0.5) * 0.05);
      const thin = smooth(15, 3, Math.abs(wrap(px, 20 + (noise(0, py, 33, 8) - 0.5) * 13)) + (n2 - 0.5) * 11)
                 * smooth(0.060, 0.125, yv + (n1 - 0.5) * 0.02);
      oiled(Math.max(ring, run, thin * 0.85));
    } else {
      mix(o, [110, 98, 76], smooth(0.52, 0.80, n1) * 0.35);
    }
    // fine grain and slow unevenness everywhere
    const k = 1 + (n3 - 0.5) * 0.11 + (noise(px, py, 46, 90) - 0.5) * 0.13 + (noise(px, py, 4, 91) - 0.5) * 0.04;
    for (let c = 0; c < 3; c++) d[o + c] *= k;
  }
  g.putImageData(img, 0, 0);

  const dab = (x, y, rad, c, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };

  // where the loose corner came away: old glue and dirty backing
  const cx1 = front + LAB.x1 * S, cy1 = Y(LAB.y1);
  g.save(); g.beginPath();
  g.moveTo(cx1 + 1, cy1 - 1); g.lineTo(cx1 - FLAP.w * S, cy1 - 1); g.lineTo(cx1 + 1, cy1 + FLAP.h * S); g.clip();
  fill("#3e382e", cx1 - 32, cy1 - 2, 34, 40);
  for (let i = 0; i < 90; i++) dab(cx1 - r() * 30, cy1 + r() * 36, 1.5 + r() * 3, r() < 0.5 ? "128,114,86" : "40,36,30", 0.45);
  g.restore();
  for (let i = 0; i < 40; i++) {
    const k = r();
    dab(cx1 - FLAP.w * S * (1 - k) - 4 - r() * 6, cy1 + FLAP.h * S * k + 3 + r() * 6, 3 + r() * 4, "20,16,10", 0.22);
  }
  fill("#8a7038", 480, 384, 30, 40);

  // cap: ochre, ribbed, oily round the foot
  fill("#8e7136", 0, 378, 258, 46);
  for (let x = 0; x < 256; x += 8) {
    fill("rgba(48,34,12,0.60)", x, 386, 3, 34);
    fill("rgba(232,208,142,0.42)", x + 3, 386, 2, 34);
  }
  fill("rgba(236,214,150,0.45)", 0, 381, 256, 2); fill("rgba(50,36,14,0.5)", 0, 384, 256, 2);
  for (let i = 0; i < 520; i++) {
    const x = r() * 256, heavy = Math.exp(-(((x - 196) / 46) ** 2));
    dab(x, 421 - r() * r() * (10 + 22 * heavy), 2 + r() * 4, r() < 0.75 ? "46,32,14" : "128,108,72", 0.34);
  }
  // cap top and underside
  g.fillStyle = "#8e7136"; g.fillRect(264, 428, 74, 76);
  g.lineWidth = 3;
  g.strokeStyle = "rgba(60,42,14,0.55)"; g.beginPath(); g.arc(301, 466, 24, 0, 7); g.stroke();
  g.strokeStyle = "rgba(232,208,142,0.40)"; g.beginPath(); g.arc(301, 466, 21, 0, 7); g.stroke();
  for (let i = 0; i < 260; i++) {
    const a = r() * 7, q = 12 + 21 * Math.sqrt(r());
    dab(301 + Math.cos(a) * q, 466 + Math.sin(a) * q, 2 + r() * 4, r() < 0.6 ? "84,66,36" : "134,118,86", 0.22);
  }
  fill("#584620", 354, 434, 62, 66);
  // neck: a collar ledge, soaked
  fill(CHAR, 260, 378, 176, 32);
  fill("#5d5850", 260, 394, 176, 3); fill("#1b1a18", 260, 397, 176, 3);
  for (let i = 0; i < 260; i++)
    dab(262 + r() * 168, 380 + r() * 28, 2 + r() * 4, r() < 0.55 ? "36,25,11" : "122,103,70", 0.45);
  // loose corner, seen from behind
  fill("#b7ab8c", 438, 382, 34, 48);
  for (let i = 0; i < 70; i++) dab(442 + r() * 26, 388 + r() * 36, 2 + r() * 4, "92,76,48", 0.3);
  // dark down the neck
  fill("#0d0c0a", 450, 442, 40, 40);

  // grain over the small patches too
  const low = g.getImageData(0, 376, TEX, TEX - 376), l = low.data;
  for (let py = 0; py < TEX - 376; py++) for (let px = 0; px < TEX; px++) {
    const k = 1 + (noise(px, py, 2.2, 33) - 0.5) * 0.10 + (noise(px, py, 19, 34) - 0.5) * 0.14;
    for (let c = 0; c < 3; c++) l[(py * TEX + px) * 4 + c] *= k;
  }
  g.putImageData(low, 0, 376);

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.55, metalness: 0 });
  const tris = bodyTris();
  tris.push(...flapTris(build(tris)));
  const bottle = new THREE.Mesh(build(tris), material);
  bottle.name = "bottle";

  const lid = new THREE.Mesh(capGeometry(), material);
  lid.name = "lid";
  lid.position.set(NECK_X + 0.0006, 0.2052, 0);
  lid.rotation.set(0.035, 0.5, -0.105);        // screwed on crooked

  const group = new THREE.Group();
  group.name = "motor oil bottle";
  group.add(bottle, lid);
  return group;
}
