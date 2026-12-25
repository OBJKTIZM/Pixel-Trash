import * as THREE from "three";

// A mechanic's fender cover: a padded vinyl mat, 860 x 560 mm flat, slumped on
// the floor with its +X end turned back over itself. All sheet maths is in flat
// millimetres: s runs along the length (0..860), v across it (+v is the front).

const LEN = 860, HALF = 260, CORNER = 58, THICK = 6;
const FOLD_S = 662, FOLD_K = 0.28;                        // slanted fold line
const LOOP_R = 20, LOOP_X = 28;                           // a fat fold: 40 high, soft
const FOLD_M = Math.hypot(1, FOLD_K), BEND = Math.PI * 23;
const foldAt = (v) => FOLD_S - FOLD_K * v;

// texture: the vinyl face on top, the felt back below it
const TEX = 1024, K = TEX / LEN, VPAD = 280, BACK_Y = 690;
const frontPx = (s, v) => [s * K, (v + VPAD) * K];
const backPx = (d, v) => [(v + VPAD) * K, BACK_Y + d * K];

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const bump = (x, w) => Math.exp(-(x * x) / (w * w));

// the soft broad folds (lines in flat space, shared by shape and paint)
const ridgeA = (v) => 112 - 0.11 * v;                     // near the far end
const ridgeB = (v) => 462 + 0.27 * v;                     // back half only
const ampA = (v) => lerp(72, 24, smooth(-260, 260, v));
const ampB = (v) => 5 + 82 * smooth(60, -250, v);

// height of the vinyl face: the mat's thickness plus its folds
function height(s, v) {
  return THICK
    + ampA(v) * bump(s - ridgeA(v), 82)
    + ampB(v) * bump(s - ridgeB(v), 98)
    + 13 * bump(s - (300 + 0.45 * v), 66)
    + 14 * bump(s - 20, 100) * bump(v + 230, 140)         // one corner kicked up
    + 24 * bump(s - 10, 100) * bump(v - 230, 125)         // the torn corner curls up
    + 1.2 + 1.2 * Math.sin(s * 0.021 + v * 0.013) * Math.cos(v * 0.019 - s * 0.008);
}

function halfWidth(s) {
  const d = Math.max(0, Math.min(CORNER, s, LEN - s));
  return HALF - CORNER + Math.sqrt(CORNER * CORNER - (CORNER - d) * (CORNER - d));
}

/* ------------------------------------------------------------------ mesh */

function buildGeometry() {
  const ROWS = [-1, -0.74, -0.42, -0.05, 0.33, 0.68, 1];
  const main = [0, 18, 58, 108, 158, 210, 275, 345, 395, 445, 495, 540];
  const slant = [0, 0, -0.1, -0.1, -0.1, 0, 0.12, 0.25, 0.25, 0.25, 0.25, 0.1];
  const iF = main.length, NB = 4;                         // the fold column, loop steps
  const nCols = iF + NB + 5;
  // torn front corner at the far end: front half width of the first columns
  const torn = [96, 126, 204, 262];
  const tornJag = [[5, 13], [-4, 9], [7, -8], [0, 3]];

  const column = (i, v) => {
    if (i < iF) return main[i] + slant[i] * (i < 5 ? v : Math.min(0, v));
    const f = foldAt(v), end = f + FOLD_M * BEND;
    if (i <= iF + NB) return f + FOLD_M * BEND * (i - iF) / NB;
    const near = Math.max(end + 4, LEN - CORNER);
    return [(end + near) / 2, near, LEN - 18, LEN][i - iF - NB - 1];
  };

  const last = ROWS.length - 1;
  const flat = [];                                        // [col][row] = [s, v]
  for (let i = 0; i < nCols; i++) {
    flat.push(ROWS.map((n, j) => {
      let v = n * HALF, s = column(i, v);
      for (let it = 0; it < 4; it++) {
        const w = (i < 4 && n > 0) ? torn[i] : halfWidth(column(i, v));
        v = n * w; s = column(i, v);
      }
      if (i < 4 && j >= last - 1) s += tornJag[i][j - last + 1];
      return [s, v];
    }));
  }

  // plan positions of the flat part, keeping length as the sheet rides the folds
  const pos = flat.map((c) => c.map(() => new THREE.Vector3()));
  for (let j = 0; j < ROWS.length; j++) {
    let x = foldAt(flat[iF][j][1]);
    pos[iF][j].set(x, height(...flat[iF][j]), flat[iF][j][1]);
    for (let i = iF - 1; i >= 0; i--) {
      const ds = flat[i + 1][j][0] - flat[i][j][0];
      const dh = height(...flat[i + 1][j]) - height(...flat[i][j]);
      x -= Math.sqrt(Math.max(ds * ds - dh * dh, 0.6 * ds * ds));
      pos[i][j].set(x, height(...flat[i][j]), flat[i][j][1]);
    }
  }
  // the turned-back end: folded about the slanted line, then lying down on the mat
  const depth = flat.map((c) => c.map(([s, v]) => (s - foldAt(v)) / FOLD_M));
  for (let i = iF + 1; i < nCols; i++) {
    for (let j = 0; j < ROWS.length; j++) {
      const [s, v] = flat[i][j];
      const d = depth[i][j], D = depth[nCols - 1][j];
      const qs = s - d / FOLD_M, qv = v - d * FOLD_K / FOLD_M;   // foot on the fold line
      const base = height(qs, qv);
      let off, y;
      if (d <= BEND + 0.01) {
        const a = Math.PI * d / BEND;
        off = LOOP_X * Math.sin(a);
        y = base + LOOP_R * (1 - Math.cos(a));
      } else {
        off = -(d - BEND) * 0.97;
        const t = clamp01((d - BEND) / Math.max(1, D - BEND));
        const under = height(qs + off / FOLD_M, qv + off * FOLD_K / FOLD_M);
        y = lerp(base + 2 * LOOP_R, under + THICK + 5, smooth(-0.25, 0.85, t) * 1.0);
        y = Math.min(y, base + 2 * LOOP_R);
      }
      pos[i][j].set(qs + off / FOLD_M, y, qv + off * FOLD_K / FOLD_M);
    }
  }

  // the tear: from the front edge, one column splits
  const TC = 5;
  const lipL = pos[TC][last].clone().add(new THREE.Vector3(-25, 0, 0));
  const lipR = pos[TC][last].clone().add(new THREE.Vector3(22, 3, -2));
  const uvL = [flat[TC][last][0] - 25, flat[TC][last][1]];
  const uvR = [flat[TC][last][0] + 22, flat[TC][last][1]];

  const P = [], U = [], N = [];
  const vert = (p, px, group) => ({ p, px, group });
  const tris = [];
  const at = (i, j, side) => (i === TC && j === last) ? (side < 0 ? lipL : lipR) : pos[i][j];
  const sheet = (i, j, side, isBack) => {
    const p = at(i, j, side);
    let f = flat[i][j];
    if (i === TC && j === last) f = side < 0 ? uvL : uvR;
    const px = isBack ? backPx(Math.max(0, depth[i][j]), f[1]) : frontPx(f[0], f[1]);
    return vert(p, px, p);
  };
  for (let i = 0; i < nCols - 1; i++) {
    const back = i >= iF;
    for (let j = 0; j < last; j++) {
      const a = sheet(i, j, 1, back), b = sheet(i, j + 1, 1, back);
      const c = sheet(i + 1, j, -1, back), d = sheet(i + 1, j + 1, -1, back);
      // diagonals follow the slant of the folds
      if (j < 3) tris.push([a, b, c], [c, b, d]);
      else tris.push([a, b, d], [a, d, c]);
    }
  }

  // smooth normals over the sheet (shared by position object)
  const nrm = new Map();
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const faceN = (a, b, c) => new THREE.Vector3()
    .crossVectors(e1.subVectors(b, a), e2.subVectors(c, a));
  for (const t of tris) {
    const fn = faceN(t[0].p, t[1].p, t[2].p);
    for (const q of t) {
      if (!nrm.has(q.group)) nrm.set(q.group, new THREE.Vector3());
      nrm.get(q.group).add(fn);
    }
  }
  for (const n of nrm.values()) n.normalize();
  const emit = (q, n) => {
    P.push(q.p.x, q.p.y, q.p.z);
    U.push(q.px[0] / TEX, 1 - q.px[1] / TEX);
    N.push(n.x, n.y, n.z);
  };
  for (const t of tris) for (const q of t) emit(q, nrm.get(q.group));

  const loose = (a, b, c) => {                            // extra piece, its own normal
    const n = faceN(a.p, b.p, c.p).normalize();
    emit(a, n); emit(b, n); emit(c, n);
  };

  // the bound edge: one band round the mat, its normals rolled so it reads round
  const edgePoint = (i, j, side, back) => {
    const p = at(i, j, side), n = nrm.get(p);
    const ii = Math.min(nCols - 2, Math.max(1, i)), jj = Math.min(last - 1, Math.max(1, j));
    const out = p.clone().sub(pos[ii][jj]);
    out.addScaledVector(n, -out.dot(n)).normalize();
    const face = back ? n.clone().negate() : n.clone();   // the side that is seen
    const low = p.clone().addScaledVector(out, 3.5).addScaledVector(face, -THICK);
    return {
      top: p, low,
      nTop: face.clone().addScaledVector(out, 0.45).normalize(),
      nLow: out.clone().addScaledVector(face, -0.35).normalize(),
    };
  };
  let run = 0;
  const band = (i0, j0, i1, j1) => {
    // which lip of the tear this end of the segment reaches
    const a = edgePoint(i0, j0, i0 < i1 ? 1 : -1, i0 > iF);
    const b = edgePoint(i1, j1, i1 < i0 ? 1 : -1, i1 > iF);
    const u0 = 702 + (run++ % 6) * 48, u1 = u0 + 46;
    const q = [[a.top, a.nTop, u0, 836], [b.top, b.nTop, u1, 836],
               [b.low, b.nLow, u1, 866], [a.low, a.nLow, u0, 866]];
    for (const t of [[0, 1, 2], [0, 2, 3]]) {
      let v = t.map((k) => q[k]);
      const want = v.reduce((m, x) => m.add(x[1]), new THREE.Vector3());
      if (faceN(v[0][0], v[1][0], v[2][0]).dot(want) < 0) v = [v[0], v[2], v[1]];
      for (const [p, n, pu, pv] of v) emit(vert(p, [pu, pv]), n);
    }
  };
  for (let i = 0; i < nCols - 1; i++) {
    band(i, 0, i + 1, 0);
    if (i >= 3) band(i, last, i + 1, last);               // none along the torn corner
  }
  for (let j = 0; j < last; j++) {
    if (j < last - 2) band(0, j, 0, j + 1);
    band(nCols - 1, j, nCols - 1, j + 1);
  }

  // thin grey foam, soft and ragged, where the cover was torn
  const foamPx = (k, o) => [712 + k * 30, o ? 712 : 790];
  const lip = (rim, reach, mids) => {
    const out = (p, [dx, dz]) => (dx || dz) ? p.clone().add(new THREE.Vector3(dx, -3, dz)) : p;
    for (let k = 0; k < rim.length - 1; k++) {
      const a = vert(rim[k], foamPx(k, false)), b = vert(rim[k + 1], foamPx(k + 1, false));
      const oa = vert(out(rim[k], reach[k]), foamPx(k, true));
      const ob = vert(out(rim[k + 1], reach[k + 1]), foamPx(k + 1, true));
      const mid = rim[k].clone().add(rim[k + 1]).multiplyScalar(0.5);
      const om = vert(out(mid, mids[k]), foamPx(k + 0.5, true));
      if (oa.p !== a.p) loose(a, oa, om);
      loose(a, om, b);
      if (ob.p !== b.p) loose(b, om, ob);
    }
  };
  lip([pos[0][last - 2], pos[0][last - 1], pos[0][last], pos[1][last], pos[2][last], pos[3][last]],
    [[0, 0], [-15, 6], [-24, 15], [-14, 24], [-8, 17], [0, 0]],
    [[-13, 0], [-11, 8], [-25, 25], [-5, 28], [-3, 17]]);
  const root = pos[TC][last - 1];
  lip([root, lipL], [[0, 0], [5, 2]], [[13, 0]]);
  lip([lipR, root], [[-5, 2], [0, 0]], [[-10, 2]]);

  // the limp flap off the tear: flopped back onto the mat, felt side up
  const hang = (dx, dz, lift) => {
    const fs = flat[TC][last - 1][0] + dx, fv = flat[TC][last - 1][1] + dz;
    return new THREE.Vector3(root.x + dx, height(fs, fv) + lift, root.z + dz);
  };
  const R = vert(root, [790, 850]), E = vert(lipR, [840, 955]);
  const M = vert(hang(50, 46, 5), [885, 900]), T = vert(hang(94, 52, 1.5), [950, 940]);
  const Q = vert(hang(66, 8, 2), [930, 880]);
  const up = new THREE.Vector3(0, 1, 0);
  for (const t of [[R, E, M], [E, T, M], [R, M, Q], [M, T, Q]]) {
    const n = faceN(t[0].p, t[1].p, t[2].p).normalize();
    const soft = up.clone().multiplyScalar(n.y < 0 ? -1 : 1).add(n).normalize();
    for (const q of t) emit(q, soft);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.scale(0.001, 0.001, 0.001);
  return g;
}

/* ----------------------------------------------------------------- paint */

let seed = 41;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

function noise2(cell) {
  const n = Math.ceil(TEX / cell) + 2;
  const g = Float32Array.from({ length: n * n }, () => rnd() * 2 - 1);
  return (x, y) => {
    const gx = x / cell, gy = y / cell, ix = gx | 0, iy = gy | 0;
    let fx = gx - ix, fy = gy - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const i = iy * n + ix;
    return lerp(lerp(g[i], g[i + 1], fx), lerp(g[i + n], g[i + n + 1], fx), fy);
  };
}

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

function dab(x, cx, cy, r, rgb, a) {
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g;
  x.fillRect(cx - r, cy - r, r * 2, r * 2);
}

// a soft cloud of many small faint dabs
function cloud(x, cx, cy, rx, ry, rgb, a, count, size) {
  for (let i = 0; i < count; i++) {
    const t = rnd() * Math.PI * 2, r = Math.pow(rnd(), 0.65);
    dab(x, cx + Math.cos(t) * r * rx, cy + Math.sin(t) * r * ry, size * (0.4 + rnd()), rgb, a * (0.5 + rnd()));
  }
}

// a hairline that wanders a little and thins to nothing
function crack(x, x0, y0, ang, len, wide, rgb, alpha) {
  let px = x0, py = y0, a = ang;
  const steps = Math.max(5, Math.round(len / 7));
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    a += (rnd() - 0.5) * 0.7 + (ang - a) * 0.35;
    const nx = px + Math.cos(a) * len / steps, ny = py + Math.sin(a) * len / steps;
    x.lineCap = "round";
    x.strokeStyle = `rgba(${rgb},${alpha * (1 - t * 0.65)})`;
    x.lineWidth = Math.max(0.5, wide * (1 - t));
    x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke();
    px = nx; py = ny;
  }
}

// stitched seam: a soft pressed groove with a row of short threads in it
function seam(x, pts, thread, lit) {
  const path = (dy) => {
    x.beginPath();
    pts.forEach(([a, b], i) => i ? x.lineTo(a, b + dy) : x.moveTo(a, b + dy));
  };
  x.lineCap = "round"; x.lineJoin = "round";
  x.setLineDash([]);
  path(0); x.lineWidth = 11; x.strokeStyle = "rgba(6,8,12,0.20)"; x.stroke();
  path(0); x.lineWidth = 5; x.strokeStyle = "rgba(6,8,12,0.28)"; x.stroke();
  path(6); x.lineWidth = 3; x.strokeStyle = `rgba(${lit},0.20)`; x.stroke();
  x.setLineDash([9, 8]);
  path(0); x.lineWidth = 3; x.strokeStyle = thread; x.stroke();
  x.setLineDash([]);
}

function roundRect(x0, y0, x1, y1, r) {
  const pts = [];
  const arc = (cx, cy, a0) => {
    for (let i = 0; i <= 8; i++) {
      const a = a0 + i / 8 * Math.PI / 2;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  };
  arc(x1 - r, y0 + r, -Math.PI / 2); arc(x1 - r, y1 - r, 0);
  arc(x0 + r, y1 - r, Math.PI / 2); arc(x0 + r, y0 + r, Math.PI);
  pts.push(pts[0]);
  return pts;
}

function paintTexture() {
  seed = 41;
  const c = makeCanvas(TEX, TEX), x = c.getContext("2d");

  // base: vinyl above, felt below, grain and slow unevenness; fold tops a tenth paler
  const broad = noise2(190), mid = noise2(55), fine = noise2(2.2), fibre = noise2(5);
  const img = x.createImageData(TEX, TEX), D = img.data;
  const SPLIT = BACK_Y - 12;
  for (let j = 0; j < TEX; j++) {
    for (let i = 0; i < TEX; i++) {
      let rgb, m;
      if (j < SPLIT) {
        const s = i / K, v = j / K - VPAD;
        const crest = Math.max(bump(s - ridgeA(v), 46), bump(s - ridgeB(v), 52) * smooth(60, -190, v));
        rgb = [36, 40, 48];
        m = 1 + 0.11 * crest + 0.07 * broad(i, j) + 0.035 * mid(i, j) + 0.06 * fine(i, j);
      } else if (i >= 696 && j >= 696 && j < 806) {       // thin grey foam
        rgb = [100, 99, 94];
        m = 1 + 0.07 * mid(i, j) + 0.14 * fine(i, j) + 0.07 * fibre(i, j);
      } else if (i >= 696 && j >= 830 && j < 872) {       // the binding tape
        const t = clamp01((j - 836) / 30);
        rgb = [lerp(48, 27, t), lerp(52, 30, t), lerp(61, 37, t)];
        m = 1 + 0.06 * mid(i, j) + 0.07 * fine(i, j);
      } else {
        rgb = [106, 100, 85];
        m = 1 + 0.08 * broad(i, j) + 0.05 * mid(i, j) + 0.055 * fine(i, j) + 0.035 * fibre(i, j);
      }
      const o = (j * TEX + i) * 4;
      D[o] = rgb[0] * m; D[o + 1] = rgb[1] * m; D[o + 2] = rgb[2] * m; D[o + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);

  /* ---- vinyl face ---- */
  x.save();
  x.beginPath(); x.rect(0, 0, TEX, SPLIT); x.clip();
  const [ex0, ey0] = frontPx(0, -HALF), [ex1, ey1] = frontPx(LEN, HALF);

  // bound edge and two rows of stitching
  x.lineWidth = 34; x.strokeStyle = "rgba(8,9,12,0.20)";
  const edge = roundRect(ex0, ey0, ex1, ey1, CORNER * K);
  x.beginPath(); edge.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke();
  seam(x, roundRect(ex0 + 26, ey0 + 26, ex1 - 26, ey1 - 26, 44), "rgba(98,100,98,0.75)", "112,118,128");

  // the word, worn evenly
  const word = makeCanvas(TEX, TEX), w = word.getContext("2d");
  const [tx, ty] = frontPx(272, -40);
  w.font = "900 138px Arial, Helvetica, sans-serif";
  w.textAlign = "center"; w.textBaseline = "alphabetic";
  w.fillStyle = "rgb(143,139,128)";
  w.save();
  w.translate(tx, ty + 50);
  w.scale(372 / w.measureText("SERVICE").width, 1.0);
  w.fillText("SERVICE", 0, 0);
  w.restore();
  w.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 3000; i++) dab(w, tx - 205 + rnd() * 410, ty - 60 + rnd() * 120, 1 + rnd() * 3.4, "0,0,0", 0.45);
  x.drawImage(word, 0, 0);

  // two folds: a faint fine network where the vinyl has crazed
  const network = (line, v0, v1) => {
    const nv = Math.round((v1 - v0) / 15), na = 7, pts = [];
    for (let i = 0; i <= nv; i++) {
      pts.push([]);
      for (let k = 0; k < na; k++) {
        const off = (k - 3) * 13 + (rnd() - 0.5) * 11;
        const v = v0 + (v1 - v0) * i / nv + (rnd() - 0.5) * 11;
        pts[i].push([...frontPx(line(v) + off, v), off]);
      }
    }
    const join = (p, q, fade) => {
      if (rnd() < 0.24) return;
      const a = 0.62 * fade * bump((p[2] + q[2]) / 2, 34) * (0.45 + 0.55 * rnd());
      x.strokeStyle = `rgba(96,100,106,${a})`;
      x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke();
    };
    x.lineWidth = 1.25; x.lineCap = "round";
    for (let i = 0; i <= nv; i++) {
      const fade = Math.min(1, 0.2 + Math.min(i, nv - i) / 5);
      for (let k = 0; k < na; k++) {
        if (k + 1 < na) join(pts[i][k], pts[i][k + 1], fade);
        if (i < nv) join(pts[i][k], pts[i + 1][k], fade);
      }
    }
  };
  network(ridgeA, -250, 215);
  network(ridgeB, -250, -55);

  // oil, soaked in near the back edge
  const [ox, oy] = frontPx(318, -176);
  cloud(x, ox, oy, 98, 62, "8,8,8", 0.065, 420, 22);
  cloud(x, ox - 14, oy - 6, 52, 34, "6,6,5", 0.09, 160, 17);
  cloud(x, ox + 92, oy + 30, 30, 22, "8,8,7", 0.075, 60, 12);

  // grime at the torn corner and a thin haze of dust in the lows
  const [gx, gy] = frontPx(60, 190);
  cloud(x, gx, gy, 80, 75, "112,108,96", 0.022, 150, 20);
  for (const [s, v, rx] of [[215, 150, 90], [640, -170, 130], [330, 200, 110]]) {
    const [a, b] = frontPx(s, v);
    cloud(x, a, b, rx, 55, "140,136,124", 0.008, 130, 30);
  }
  // dark under the torn vinyl edge
  const tearLine = [[0, 96], [25, 122], [60, 206], [110, 263]].map((p) => frontPx(...p));
  x.lineWidth = 7; x.strokeStyle = "rgba(10,10,10,0.45)";
  x.beginPath(); tearLine.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke();
  x.restore();

  /* ---- felt back (the turned end) ---- */
  x.save();
  x.beginPath(); x.rect(0, SPLIT, 690, TEX - SPLIT); x.clip();
  const endD = (v) => (LEN - foldAt(v)) / FOLD_M;
  const pts = [];
  for (let v = -236; v <= 236; v += 472 / 12) pts.push(backPx(endD(v) - 24, v));
  seam(x, pts, "rgba(56,54,48,0.85)", "186,180,164");
  for (const v of [-236, 236]) seam(x, [backPx(0, v), backPx(endD(v) - 24, v)], "rgba(56,54,48,0.85)", "186,180,164");
  // scuffed, darkened along the bend and at the lifted edge
  for (let i = 0; i < 520; i++) {
    const v = -270 + rnd() * 540;
    const [a, b] = backPx(30 + (rnd() - 0.5) * 50, v);
    dab(x, a, b, 6 + rnd() * 14, "56,52,42", 0.04);
  }
  const [bx, by] = backPx(endD(190) - 45, 190);
  cloud(x, bx, by, 80, 45, "48,44,34", 0.045, 190, 15);
  x.restore();

  // the torn flap of felt, a little grubby
  cloud(x, 865, 890, 60, 50, "54,50,40", 0.035, 80, 16);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const geo = buildGeometry();
  const mat = new THREE.MeshStandardMaterial({
    map: paintTexture(), roughness: 0.76, metalness: 0, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "fender cover";
  mesh.castShadow = mesh.receiveShadow = true;

  // the folded end comes a little towards the front; origin under the middle
  geo.rotateY(-15 * Math.PI / 180);
  geo.computeBoundingBox();
  const b = geo.boundingBox;
  geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  const group = new THREE.Group();
  group.name = "fender cover";
  group.add(mesh);
  return group;
}
