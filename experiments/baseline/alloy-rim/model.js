import * as THREE from "three";

// Alloy rim, baseline: the detailed scout model with the fewest triangles that still look the same at 2 m.
// 17 x 7 inch five-spoke, lying face up. Built in millimetres, scaled to metres at the end.

const TEX = 1024;
const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const PHI0 = 0;                 // first spoke points at +Z
const CURB = 36 * DEG;          // centre of the bent, scraped flange (front right)
const CRACKED = 4;              // the cracked spoke (front left)

// ---------- small helpers ----------
function rngMaker(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---------- geometry accumulator ----------
const G = { pos: [], nor: [], uv: [], idx: [] };
function V(p, n, u, v) {
  G.pos.push(p[0], p[1], p[2]);
  G.nor.push(n[0], n[1], n[2]);
  G.uv.push(u / TEX, 1 - v / TEX);
  return G.pos.length / 3 - 1;
}
function P3(i) { return [G.pos[i * 3], G.pos[i * 3 + 1], G.pos[i * 3 + 2]]; }
function N3(i) { return [G.nor[i * 3], G.nor[i * 3 + 1], G.nor[i * 3 + 2]]; }
function T(a, b, c) {
  const pa = P3(a), pb = P3(b), pc = P3(c);
  const f = cross(sub(pb, pa), sub(pc, pa));
  if (Math.hypot(f[0], f[1], f[2]) < 1e-9) return;
  const n = add(add(N3(a), N3(b)), N3(c));
  if (dot(f, n) < 0) G.idx.push(a, c, b); else G.idx.push(a, b, c);
}

// ---------- profiles (r, y, damage weight) ----------
// outer skin from the rear flange (on the ground) up to the front lip
const OUT = [
  [226, 0, 0], [235, 8, 0], [230, 20, 0], [217, 32, 0], [195, 64, 0],
  [194, 126, 0], [217, 158, 0.15], [230, 182, 0.6], [235, 194, 1], [230, 205, 1],
];
// inner skin from the front lip back down to the rear flange
const INN = [
  [230, 205, 1], [218, 194, 1], [190, 152, 0.3], [188, 64, 0], [226, 0, 0],
];
function rowsFor(prof, R) {
  const cum = [0];
  for (let i = 1; i < prof.length; i++) cum[i] = cum[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]);
  return cum.map((c) => (c / cum[cum.length - 1]) * R.h);
}

function damaged(r, y, w, a) {
  if (!w) return [r, y];
  let d = Math.atan2(Math.sin(a - CURB), Math.cos(a - CURB));
  const H = 62 * Math.PI / 180;
  if (Math.abs(d) >= H) return [r, y];
  const g = Math.pow(Math.cos((d / H) * Math.PI / 2), 2) * w;
  return [r - 12 * g, y - 8 * g];
}

// ---------- barrel ----------
// Each ring: radius, height, damage weight, sides, texture row. Each band: its two rings with their own normals (r, y).
const FLANGE = 20, WAIST = 15;
const mean = (n) => Math.sin(Math.PI / n) / (Math.PI / n);
function ringPoint(ring, a) {
  const [r0, y0, w, n] = ring;
  const [r, y] = damaged(r0 * mean(20) / mean(n), y0, w, a);
  return [r * Math.sin(a), y, r * Math.cos(a)];
}
function ringRow(ring, nr, ny, R) {
  const n = ring[3], ids = [];
  for (let k = 0; k <= n; k++) {
    const a = (k / n) * TAU, p = ringPoint(ring, k === n ? 0 : a);
    const t = norm(sub(ringPoint(ring, a + 0.15), ringPoint(ring, a - 0.15)));  // the bend tilts the shading too
    let m = norm([nr * Math.sin(a), ny, nr * Math.cos(a)]);
    m = norm(sub(m, mul(t, dot(m, t))));
    ids.push(V(p, m, R.x + (k / n) * R.w, R.y + ring[4]));
  }
  return ids;
}
function band(A, B) {             // joins two rows that may have different side counts
  const n = A.length - 1, m = B.length - 1;
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (j >= m || (i < n && (i + 1) / n <= (j + 1) / m + 1e-9)) { T(A[i], A[i + 1], B[j]); i++; }
    else { T(A[i], B[j + 1], B[j]); j++; }
  }
}
function barrel(RA, RB, ro, ri) {
  const foot = [226, 0, 0, FLANGE, ro[0]], rear = [235, 8, 0, FLANGE, ro[1]];
  const low = [195, 64, 0, WAIST, ro[4]], high = [194, 121, 0, WAIST, ro[5] - 4];
  const front = [235, 194, 1, FLANGE, ro[8]], lip = [230, 205, 1, FLANGE, ro[9]];
  band(ringRow(foot, 8, -9, RA), ringRow(rear, 8, -9, RA));
  const a = ringRow(rear, 0.9, 0.44, RA), b = ringRow(low, 0.95, 0.3, RA);
  const c = ringRow(high, 0.95, -0.3, RA), d = ringRow(front, 0.88, -0.47, RA);
  band(a, b); band(b, c); band(c, d);
  band(ringRow(front, 11, 5, RA), ringRow(lip, 11, 5, RA));
  const e = ringRow([230, 205, 1, FLANGE, ri[0]], -0.72, 0.69, RB), f = ringRow([190, 152, 0.3, WAIST, ri[2]], -0.95, 0.3, RB);
  const g = ringRow([188, 64, 0, FLANGE, ri[3]], -0.96, -0.27, RB), h = ringRow([226, 0, 0, FLANGE, ri[4]], -0.86, -0.51, RB);
  band(e, f); band(f, g); band(g, h);
}

// ---------- spokes ----------
const SPATH = [[226, 201], [192, 198], [150, 191], [105, 178], [64, 165.5]];
const SW = [96, 72, 54, 52, 66];
const SD = [10, 22, 22, 18, 18];
const SCUM = [0];
for (let j = 1; j < SPATH.length; j++) SCUM[j] = SCUM[j - 1] + Math.hypot(SPATH[j][0] - SPATH[j - 1][0], SPATH[j][1] - SPATH[j - 1][1]);
// four corners: top left, top right, bottom right, bottom left (x of the width, z of the depth)
const SECT = [[-0.30, 0], [0.30, 0], [0.49, -0.6], [-0.49, -0.6]];
// faces: corners, their normals (across, up), their place across the painted tile
const FACES = [
  [0, 1, [0, 1], [0, 1], 0.22, 0.58],
  [1, 2, [0.62, 0.78], [0.92, 0.38], 0.58, 0.79],
  [2, 3, [0, -1], [0, -1], 0.80, 1.0],
  [3, 0, [-0.92, 0.38], [-0.62, 0.78], 0.01, 0.22],
];
function spokeRing(phi, rad, crack = 0) {
  const sp = Math.sin(phi), cp = Math.cos(phi), A = [cp, 0, -sp];
  let j = 0; while (j < 3 && rad < SPATH[j + 1][0]) j++;
  const f = (SPATH[j][0] - rad) / (SPATH[j][0] - SPATH[j + 1][0]), mix = (a, b) => a + (b - a) * f;
  const w = mix(SW[j], SW[j + 1]), d = mix(SD[j], SD[j + 1]), y0 = mix(SPATH[j][1], SPATH[j + 1][1]);
  const [r, y] = damaged(rad, y0, clamp((rad - 150) / 76, 0, 1), phi);
  const p = SPATH[f < 0.5 ? Math.max(0, j - 1) : j], q = SPATH[f < 0.5 ? j + 1 : Math.min(4, j + 2)];
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), dr = (q[0] - p[0]) / l, dy = (q[1] - p[1]) / l;
  const Tin = [dr * sp, dy, dr * cp], U = [dy * sp, -dr, dy * cp];
  const pts = SECT.map(([x, z]) => {
    let v = add(add([r * sp, y, r * cp], mul(A, x * w)), mul(U, z * d));
    if (rad === 226 && z < 0) v = add(v, mul(Tin, 6));            // stays inside the flange
    const s = 7 * clamp((x + 0.1) / 0.6, 0, 1);                   // the crack opens towards one edge
    if (crack > 0) v = add(v, add(mul(Tin, -s * 0.5), mul(U, -s * 0.35)));
    if (crack < 0) v = add(v, mul(Tin, s * 0.5));
    return v;
  });
  return { pts, A, U, Tin, crack, t: mix(SCUM[j], SCUM[j + 1]) / SCUM[4] - crack * 0.015 };
}
function spoke(i, tile) {
  const phi = PHI0 + i * TAU / 5, at = (r, c) => spokeRing(phi, r, c);
  const runs = i === CRACKED ? [[at(226), at(150, 1)], [at(150, -1), at(108), at(64)]] : [[at(226), at(182), at(120), at(64)]];
  for (const run of runs) for (const [a, b, na, nb, ua, ub] of FACES) {
    const rows = run.map((R, k) => [[a, na, ua], [b, nb, ub]].map(([c, n, u]) => {
      const e = norm(sub(run[Math.min(k + 1, run.length - 1)].pts[c], run[Math.max(k - 1, 0)].pts[c]));
      let m = add(mul(R.A, n[0]), mul(R.U, n[1]));
      m = norm(sub(m, mul(e, dot(m, e))));
      return V(R.pts[c], m, tile.x + 4 + u * (tile.w - 8), tile.y + 4 + R.t * (tile.h - 8));
    }));
    for (let k = 0; k < rows.length - 1; k++) {
      T(rows[k][0], rows[k][1], rows[k + 1][1]); T(rows[k][0], rows[k + 1][1], rows[k + 1][0]);
    }
  }
  if (runs.length > 1) for (const R of [runs[0][1], runs[1][0]]) {  // the broken faces inside the crack
    const id = R.pts.map((p, m) => V(p, mul(R.Tin, R.crack), 230 + (m % 3) * 40, 930 + (m > 1 ? 30 : 0)));
    T(id[0], id[1], id[2]); T(id[0], id[2], id[3]);
  }
}

// ---------- hub ----------
const HUBR = 76, HUBY = 168, BORE = 28, PCD = 57, LUG = 9.5, HS = 80 / 78;
const HUBT = { x: 4, y: 856, w: 160, h: 160 };
function hub(RE) {
  // the face: one flat plate, its bore and lug holes cut out in the texture
  const angs = [];
  for (let i = 0; i < 5; i++) for (const o of [-14, 14, 36]) angs.push(PHI0 + i * TAU / 5 + o * DEG);
  const at = (a, r, y) => [r * Math.sin(a), y, r * Math.cos(a)];
  const R = HUBR * 1.005;
  const top = angs.map((a) => V(at(a, R, HUBY), [0, 1, 0], HUBT.x + 80 + R * Math.sin(a) * HS, HUBT.y + 80 + R * Math.cos(a) * HS));
  THREE.ShapeUtils.triangulateShape(angs.map((a) => new THREE.Vector2(Math.sin(a), Math.cos(a))), [])
    .forEach((f) => T(top[f[0]], top[f[1]], top[f[2]]));
  // the outer wall, only in the gaps between the spokes
  for (let i = 0; i < 5; i++) {
    const row = [14, 36, 58].map((o) => {
      const a = PHI0 + i * TAU / 5 + o * DEG, n = [Math.sin(a), -0.2, Math.cos(a)], u = RE.x + (i + o / 72) / 5.2 * RE.w;
      return [V(at(a, R, HUBY), n, u, RE.y + RE.h), V(at(a, 72, 150), n, u, RE.y)];
    });
    for (let k = 0; k < 2; k++) { T(row[k][0], row[k + 1][0], row[k + 1][1]); T(row[k][0], row[k + 1][1], row[k][1]); }
  }
  // the bore's wall, its flats just behind the round cut-out
  const n = 8, rb = (BORE + 0.3) / Math.cos(Math.PI / n), rows = [];
  for (let k = 0; k <= n; k++) {
    const a = ((k + 0.5) / n) * TAU, m = [-Math.sin(a), 0, -Math.cos(a)];
    rows.push([V(at(a, rb, HUBY), m, 174 + k / n * 192, 902), V(at(a, rb, 150), m, 174 + k / n * 192, 938)]);
  }
  for (let k = 0; k < n; k++) { T(rows[k][0], rows[k + 1][0], rows[k + 1][1]); T(rows[k][0], rows[k + 1][1], rows[k][1]); }
}

// ---------- painting ----------
function region(ctx, rnd, x, y, w, h, wrap) {
  const R = { x, y, w, h, rnd };
  const draw = (fn) => {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    fn(0); if (wrap) { fn(-w); fn(w); }
    ctx.restore();
  };
  R.fill = (c) => { ctx.fillStyle = rgba(c, 1); ctx.fillRect(x, y, w, h); };
  R.vgrad = (stops) => {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    stops.forEach(([t, c]) => g.addColorStop(t, rgba(c, 1)));
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  };
  R.dab = (u, v, r, c, a) => draw((o) => { ctx.fillStyle = rgba(c, a); ctx.beginPath(); ctx.arc(x + u + o, y + v, r, 0, TAU); ctx.fill(); });
  R.blob = (u, v, r, c, a) => draw((o) => {
    const g = ctx.createRadialGradient(x + u + o, y + v, 0, x + u + o, y + v, r);
    g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + u + o, y + v, r, 0, TAU); ctx.fill();
  });
  R.speck = (u, v, s, c, a) => draw((o) => { ctx.fillStyle = rgba(c, a); ctx.fillRect(x + u + o, y + v, s, s); });
  R.line = (u0, v0, u1, v1, wd, c, a) => draw((o) => {
    ctx.strokeStyle = rgba(c, a); ctx.lineWidth = wd; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x + u0 + o, y + v0); ctx.lineTo(x + u1 + o, y + v1); ctx.stroke();
  });
  R.poly = (pts, fillC, fillA, edgeC, edgeA, lw) => draw((o) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(x + p[0] + o, y + p[1]) : ctx.moveTo(x + p[0] + o, y + p[1])));
    ctx.closePath(); ctx.fillStyle = rgba(fillC, fillA); ctx.fill();
    ctx.lineCap = "round"; ctx.strokeStyle = rgba(edgeC, edgeA); ctx.lineWidth = lw;
    for (let i = 0; i < pts.length; i++) {            // broken crust along the edge
      if (((i * 7 + pts.length) % 5) === 0) continue;
      const a = pts[i], b = pts[(i + 1) % pts.length];
      ctx.beginPath(); ctx.moveTo(x + a[0] + o, y + a[1]); ctx.lineTo(x + b[0] + o, y + b[1]); ctx.stroke();
    }
  });
  R.gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  return R;
}

function grain(R, n, light, dark, amt) {
  const rnd = R.rnd;
  for (let i = 0; i < n; i++) {
    const c = rnd() < 0.5 ? light : dark;
    R.speck(rnd() * R.w, rnd() * R.h, 1 + ((rnd() * 3) | 0), c, amt * (0.3 + rnd() * 0.7));
  }
}
function blotches(R, n, cols, amin, arange, rmin, rrange) {
  const rnd = R.rnd;
  for (let i = 0; i < n; i++) R.blob(rnd() * R.w, rnd() * R.h, rmin + rnd() * rrange, cols[(rnd() * cols.length) | 0], amin + rnd() * arange);
}
function milky(R, n, v0, v1, cols, size = 1) {
  const rnd = R.rnd;
  for (let p = 0; p < n; p++) {
    const cx = rnd() * R.w, cy = v0 + rnd() * (v1 - v0);
    const rx = (24 + rnd() * 70) * size, ry = (8 + rnd() * 22) * size, rot = (rnd() - 0.5) * 0.7;
    const m = 26 + ((rnd() * 10) | 0), pts = [];
    let ph = rnd() * 6, k2 = 2 + ((rnd() * 3) | 0);
    for (let j = 0; j < m; j++) {
      const a = (j / m) * TAU;
      const rr = 0.55 + 0.3 * Math.sin(a * k2 + ph) + (rnd() - 0.5) * 0.22;   // ragged outline
      const px = Math.cos(a) * rx * rr, py = Math.sin(a) * ry * rr;
      pts.push([cx + px * Math.cos(rot) - py * Math.sin(rot), cy + px * Math.sin(rot) + py * Math.cos(rot)]);
    }
    R.poly(pts, cols[0], 0.38, cols[1], 0.5, 0.8 + rnd() * 0.6);
    // dull mottled film inside, fine pits, no round spots
    for (let j = 0; j < 30; j++) {
      const q = pts[(rnd() * m) | 0], q2 = pts[(rnd() * m) | 0];
      const t = rnd();
      const x = cx + (q[0] - cx) * t * 0.9, y = cy + (q[1] - cy) * t * 0.9;
      R.line(x, y, x + (rnd() - 0.5) * 14 * size, y + (rnd() - 0.5) * 4, 0.8 + rnd() * 1.6, rnd() < 0.5 ? cols[0] : cols[2], 0.14 + rnd() * 0.14);
    }
    for (let j = 0; j < 45; j++) {
      const q = pts[(rnd() * m) | 0], t = rnd() * 0.85;
      R.speck(cx + (q[0] - cx) * t, cy + (q[1] - cy) * t, 1 + ((rnd() * 2) | 0), rnd() < 0.6 ? cols[2] : cols[1], 0.3 + rnd() * 0.3);
    }
    for (let j = 0; j < 40; j++) {                  // crust flecks lifting at the edge
      const q = pts[(rnd() * m) | 0];
      R.speck(q[0] + (rnd() - 0.5) * 4, q[1] + (rnd() - 0.5) * 4, 1 + ((rnd() * 2) | 0), cols[1], 0.5 + rnd() * 0.3);
    }
  }
}
function corrosion(R, row, hw, n, c, a, rmax) {
  const rnd = R.rnd;
  for (let i = 0; i < n; i++) R.speck(rnd() * R.w, row + R.gauss() * hw, 1 + ((rnd() * Math.min(2.5, rmax)) | 0), c, a * (0.5 + rnd() * 1.1));
}
function wornEdge(R, row, hw, n, c, dark) {
  const rnd = R.rnd, nz = [];
  for (let i = 0; i < 64; i++) nz.push(rnd());
  const noise = (u) => { const f = (u / R.w) * 64, i = Math.floor(f), t = f - i; return nz[i % 64] * (1 - t) + nz[(i + 1) % 64] * t; };
  for (let i = 0; i < n; i++) {
    const u = rnd() * R.w;
    if (noise(u) < 0.42) continue;
    R.dab(u, row + R.gauss() * hw, 1 + rnd() * 3, c, 0.25 + rnd() * 0.4);
    if (rnd() < 0.3) R.speck(u + 2, row + R.gauss() * hw * 1.4, 1 + ((rnd() * 2) | 0), dark, 0.5);
  }
}
function scratches(R, n, vlo, vhi, long, light, dark) {
  const rnd = R.rnd;
  for (let i = 0; i < n; i++) {
    const u = rnd() * R.w, v = vlo + rnd() * (vhi - vlo), l = 6 + rnd() * long, ang = (rnd() - 0.5) * 0.5;
    R.line(u, v, u + Math.cos(ang) * l, v + Math.sin(ang) * l, 0.6 + rnd() * 1.2, rnd() < 0.6 ? light : dark, 0.25 + rnd() * 0.4);
  }
}

const ALU = [150, 152, 153], MILK = [196, 202, 204], WHITE = [236, 233, 224], BARE = [214, 216, 216];
const DUST = [40, 32, 27], GRIME = [72, 64, 54];

function paintOuter(R, ro, uc) {
  const rnd = R.rnd, W = R.w, H = R.h;
  R.vgrad([[0, [112, 110, 106]], [0.3, [146, 147, 147]], [0.62, [170, 172, 173]], [1, [196, 198, 198]]]);
  blotches(R, 170, [[92, 84, 72], [208, 208, 204], [66, 66, 66], [120, 112, 100], [74, 66, 56]], 0.06, 0.11, 22, 70);
  grain(R, 15000, [214, 216, 216], [46, 46, 46], 0.22);
  milky(R, 20, 0, H, [MILK, [242, 240, 234], [84, 86, 86]]);
  // grime low (rear, on the ground) and in the grooves
  for (let i = 0; i < 500; i++) R.dab(rnd() * W, rnd() * H * 0.32, 1 + rnd() * 5, GRIME, 0.07 + rnd() * 0.08);
  for (const i of [3, 4, 5, 6]) corrosion(R, ro[i], 3, 500, [50, 45, 40], 0.22, 2.6);
  for (let i = 0; i < 200; i++) R.dab(rnd() * W, ro[4] + (ro[5] - ro[4]) * rnd(), 2 + rnd() * 6, [96, 86, 72], 0.07);
  // white powdery corrosion where the coat is broken: flange edges, bead seats, seams
  for (const [i, hw, n] of [[1, 5, 900], [2, 4, 500], [3, 4, 400], [6, 4, 500], [7, 4, 500], [8, 5, 900], [9, 4, 700]]) corrosion(R, ro[i], hw * 1.6, n, WHITE, 0.2, 2.0);
  // worn bright edges
  wornEdge(R, ro[1], 3, 1500, BARE, [70, 68, 64]);
  wornEdge(R, ro[8], 3, 1800, BARE, [70, 68, 64]);
  wornEdge(R, ro[9], 2.5, 1200, BARE, [70, 68, 64]);
  // curb rash: a band of scraped bright metal on the front flange, with dark gouges
  const f0 = ro[6] + (ro[7] - ro[6]) * 0.5, f1 = ro[9];
  for (let i = 0; i < 420; i++) R.dab(uc + R.gauss() * 140, f0 + (f1 - f0) * (0.05 + rnd() * 0.95), 3 + rnd() * 7, [204, 206, 206], 0.22);
  for (let i = 0; i < 520; i++) {
    const u = uc + R.gauss() * 150, v = f0 + (f1 - f0) * rnd(), l = 10 + rnd() * 70;
    const bright = rnd() < 0.62;
    R.line(u, v, u + l, v + (rnd() - 0.5) * 3, 0.7 + rnd() * 2, bright ? [232, 234, 234] : [58, 56, 52], 0.4 + rnd() * 0.4);
  }
  for (let i = 0; i < 60; i++) R.dab(uc + R.gauss() * 140, f0 + (f1 - f0) * rnd(), 1 + rnd() * 2.5, [38, 36, 34], 0.55);
  // runs of dirt and white corrosion down from the front lip
  for (let i = 0; i < 100; i++) {
    const u = rnd() * W, len = 20 + rnd() * 120, c = rnd() < 0.55 ? [86, 78, 66] : WHITE;
    let v = ro[9] - rnd() * 4;
    for (let s = 0; s < 4; s++) {
      R.line(u + (rnd() - 0.5) * 2, v, u + (rnd() - 0.5) * 2, v - len / 4, 1 + rnd() * 1.8, c, (0.2 - s * 0.04) * (0.6 + rnd() * 0.7));
      v -= len / 4;
    }
  }
  scratches(R, 190, 0, H * 0.6, 60, [226, 228, 228], [54, 52, 50]);
  scratches(R, 60, H * 0.6, H, 40, [226, 228, 228], [54, 52, 50]);
  grain(R, 6000, [220, 220, 218], [40, 40, 40], 0.18);
}

function paintInner(R, ri) {
  const rnd = R.rnd, W = R.w, H = R.h;
  R.vgrad([[0, [112, 106, 98]], [0.25, [78, 72, 66]], [1, [44, 40, 36]]]);
  blotches(R, 130, [DUST, [30, 25, 22], [118, 108, 96], [86, 80, 72]], 0.1, 0.28, 18, 60);
  grain(R, 14000, [150, 146, 138], [20, 18, 16], 0.25);
  milky(R, 12, 0, H * 0.45, [[150, 152, 150], [226, 224, 216], [40, 38, 36]]);
  corrosion(R, ri[0] + 6, 8, 1200, WHITE, 0.18, 1.6);
  corrosion(R, ri[1], 8, 500, [200, 196, 186], 0.2, 2.5);
  for (let i = 0; i < 150; i++) {          // brake dust streaks and wipes
    const u = rnd() * W, v = rnd() * H;
    R.line(u, v, u + (rnd() - 0.5) * 40, v + (rnd() - 0.5) * 12, 1 + rnd() * 4, rnd() < 0.7 ? DUST : [130, 118, 104], 0.12 + rnd() * 0.15);
  }
  scratches(R, 110, 0, H, 50, [190, 188, 182], [18, 16, 14]);
  grain(R, 5000, [170, 166, 158], [14, 12, 10], 0.18);
}

function paintSpoke(R, cracked) {
  const rnd = R.rnd, W = R.w, H = R.h;
  R.vgrad([[0, [136, 136, 134]], [0.4, [130, 131, 130]], [0.75, [104, 98, 90]], [1, [72, 64, 56]]]);
  blotches(R, 70, [[205, 205, 200], [96, 88, 76], [60, 60, 60], [132, 122, 106]], 0.08, 0.16, 12, 38);
  grain(R, 5200, [216, 218, 218], [40, 40, 40], 0.3);
  for (let i = 0; i < 90; i++) R.dab(rnd() * W, rnd() * H * 0.6, 1 + rnd() * 4, [74, 66, 54], 0.12);
  milky(R, 5, 0, H * 0.9, [MILK, [242, 240, 234], [84, 86, 86]], 0.5);
  // white corrosion round the rim end and along the chamfer edges
  corrosion(R, 8, 22, 700, WHITE, 0.34, 2);
  for (const f of [0.12, 0.22, 0.58, 0.68, 0.8]) {
    for (let i = 0; i < 40; i++) {
      const u = f * W + (rnd() - 0.5) * 10, v = rnd() * H;
      R.speck(u, v, 1 + ((rnd() * 2) | 0), rnd() < 0.5 ? BARE : WHITE, 0.3 + rnd() * 0.4);
    }
  }
  // baked brake dust towards the hub, heavy on the underside and low faces
  for (let i = 0; i < 120; i++) R.blob(rnd() * W, H * (0.45 + rnd() * 0.55), 10 + rnd() * 26, DUST, 0.12 + rnd() * 0.28 * (0.5 + 0.5 * 1));
  for (let i = 0; i < 400; i++) R.dab(rnd() * W, H * (0.55 + rnd() * 0.45), 1 + rnd() * 3, DUST, 0.18);
  R.blob(W * 0.5, H, 80, [30, 24, 20], 0.7);
  for (let i = 0; i < 160; i++) R.dab(W * (0.8 + rnd() * 0.2), rnd() * H, 2 + rnd() * 5, DUST, 0.14); // underside
  if (cracked) {
    const v = H * 0.5, x1 = W * 0.82, x0 = W * 0.36;
    let x = x1, y = v;
    for (let s = 0; s < 26; s++) {
      const nx = x - (x1 - x0) / 26, ny = v + (rnd() - 0.5) * 7;
      R.line(x, y, nx, ny, 4.5 * (1 - s / 30), [20, 18, 16], 0.9);
      x = nx; y = ny;
    }
    for (let i = 0; i < 90; i++) R.dab(x0 + rnd() * (x1 - x0), v + (rnd() - 0.5) * 20, 1 + rnd() * 2.5, WHITE, 0.35);
    for (let b = 0; b < 3; b++) R.line(W * (0.45 + rnd() * 0.3), v + 2, W * (0.45 + rnd() * 0.3) + 8, v + 22 * (rnd() < 0.5 ? 1 : -1), 1, [24, 22, 20], 0.8);
  }
  scratches(R, 44, 0, H, 40, [226, 228, 228], [46, 44, 42]);
  grain(R, 1500, [220, 220, 218], [38, 38, 38], 0.2);
}

function paintHub(R, ctx) {
  const rnd = R.rnd, s = 80 / 78;
  R.fill([128, 124, 118]);
  // dust gets thicker towards the centre
  const g = ctx.createRadialGradient(R.x + 80, R.y + 80, 10, R.x + 80, R.y + 80, 84);
  g.addColorStop(0, "rgba(34,27,22,0.95)"); g.addColorStop(0.55, "rgba(44,36,30,0.8)"); g.addColorStop(1, "rgba(80,70,60,0.3)");
  ctx.fillStyle = g; ctx.fillRect(R.x, R.y, R.w, R.h);
  blotches(R, 40, [[24, 20, 17], [100, 90, 78], [60, 52, 44]], 0.1, 0.25, 8, 22);
  grain(R, 2800, [170, 164, 154], [14, 12, 10], 0.28);
  // worn bright seats round the bore and each lug hole, broken
  const seat = (cx, cz, r0, r1, n) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, r = (r0 + rnd() * (r1 - r0)) * s;
      if (rnd() < 0.3) continue;
      R.speck(80 + cx * s + Math.sin(a) * r, 80 + cz * s + Math.cos(a) * r, 1 + ((rnd() * 2) | 0), rnd() < 0.5 ? [196, 194, 188] : WHITE, 0.35 + rnd() * 0.4);
    }
  };
  seat(0, 0, BORE, BORE + 5, 200);
  for (let i = 0; i < 5; i++) { const a = PHI0 + i * TAU / 5; seat(PCD * Math.sin(a), PCD * Math.cos(a), LUG, LUG + 6, 170); }
  for (let i = 0; i < 160; i++) { const a = rnd() * TAU, r = (HUBR - 5 + rnd() * 5) * s; R.dab(80 + Math.sin(a) * r, 80 + Math.cos(a) * r, 1 + rnd() * 2, BARE, 0.3); }
  corrosion(R, 50, 30, 500, WHITE, 0.22, 2);
  scratches(R, 40, 0, R.h, 30, [200, 198, 192], [20, 18, 16]);
  grain(R, 900, [190, 184, 174], [12, 10, 8], 0.2);
}

function paintPlain(R, base, light, dark) {
  R.fill(base);
  blotches(R, 12, [dark, light], 0.1, 0.2, 8, 22);
  grain(R, Math.floor(R.w * R.h / 12), light, dark, 0.3);
}

// ---------- the model ----------
export default function make(step) {
  if (step === "under") return null;
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const ctx = cv.getContext("2d");
  const rnd = rngMaker(1707);
  const RA = { x: 0, y: 0, w: 1024, h: 230 };
  const RB = { x: 0, y: 238, w: 1024, h: 200 };
  const RE = { x: 170, y: 856, w: 850, h: 40 };
  const ro = rowsFor(OUT, RA), ri = rowsFor(INN, RB);
  const tiles = [0, 1, 2, 3, 4].map((i) => ({ x: 4 + i * 204, y: 446, w: 196, h: 400 }));

  // texture: the detailed model's own painting
  ctx.fillStyle = "#222"; ctx.fillRect(0, 0, TEX, TEX);
  paintOuter(region(ctx, rnd, RA.x, RA.y, RA.w, RA.h, true), ro, (CURB / TAU) * RA.w);
  paintInner(region(ctx, rnd, RB.x, RB.y, RB.w, RB.h, true), ri);
  tiles.forEach((t, i) => paintSpoke(region(ctx, rnd, t.x, t.y, t.w, t.h, false), i === CRACKED));
  paintHub(region(ctx, rnd, HUBT.x, HUBT.y, HUBT.w, HUBT.h, false), ctx);
  paintPlain(region(ctx, rnd, RE.x, RE.y, RE.w, RE.h, true), [66, 58, 50], [150, 140, 126], [20, 18, 16]);
  paintPlain(region(ctx, rnd, 170, 900, 200, 100, false), [34, 30, 26], [110, 100, 88], [10, 8, 6]);
  // the bore and the five lug holes, cut out of the hub's face
  ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "#000";
  const cut = (x, z, r) => { ctx.beginPath(); ctx.arc(HUBT.x + 80 + x * HS, HUBT.y + 80 + z * HS, r * HS, 0, TAU); ctx.fill(); };
  cut(0, 0, BORE);
  for (let i = 0; i < 5; i++) { const a = PHI0 + i * TAU / 5; cut(PCD * Math.sin(a), PCD * Math.cos(a), LUG); }
  ctx.globalCompositeOperation = "source-over";
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.3, side: THREE.DoubleSide, alphaTest: 0.5 });

  const grp = new THREE.Group();
  grp.name = "alloy rim";
  const part = (name, build) => {
    G.pos = []; G.nor = []; G.uv = []; G.idx = [];
    build();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(G.pos.map((v) => v * 0.001), 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(G.nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(G.uv, 2));
    geo.setIndex(G.idx);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    grp.add(mesh);
  };
  part("barrel", () => barrel(RA, RB, ro, ri));
  part("spokes", () => tiles.forEach((t, i) => spoke(i, t)));
  part("hub", () => hub(RE));
  return grp;
}
