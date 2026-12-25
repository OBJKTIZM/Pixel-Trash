import * as THREE from "three";

// A rusted car snow chain, heaped on the ground: the baseline.
// Links are cutouts on crossed thin strips (one flat, one upright, as alternate links lie).
// Joints only where a loop turns or climbs. Hook and ring are bent wire with two of three sides.
// The painting and the layout are the detailed model's own.

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TEX = 1024, COLW = 152, SOLID_X = 912, SOLID_W = 112;

// ---------------------------------------------------------------- texture
function weather(g, x, w, R, mult) {
  const rx = () => x + R() * w, ry = () => R() * TEX;
  const dab = (px, py, r, col, a) => {
    g.globalAlpha = a; g.fillStyle = col;
    g.beginPath(); g.arc(px, py, r, 0, 6.2832); g.fill();
  };
  // 1 broad fade and dirt blotches
  for (let i = 0; i < 70 * mult; i++) dab(rx(), ry(), 14 + R() * 40, R() < 0.5 ? "#8a6a50" : "#22140d", 0.05 + R() * 0.07);
  // 5 rust patches grown from seeds, dark heart, orange edge
  for (let p = 0; p < 90 * mult; p++) {
    const cx = rx(), cy = ry();
    for (let i = 0; i < 22; i++) {
      const a = R() * 6.28, d = Math.pow(R(), 1.6) * 20;
      const col = d < 8 ? (R() < 0.5 ? "#3a1e10" : "#5a2a14") : (R() < 0.7 ? "#7a3b1c" : "#8f4a22");
      dab(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.5 + R() * 5, col, 0.1 + R() * 0.25);
    }
  }
  for (let i = 0; i < 300 * mult; i++) dab(rx(), ry(), 1 + R() * 1.4, "#b5602a", 0.35 + R() * 0.3);
  // 3 grime at the joints
  for (let m = 0; m < 8; m++) for (let i = 0; i < 24 * mult; i++) dab(x + w / 2 + (R() - 0.5) * 90, m * 128 + (R() - 0.5) * 34, 3 + R() * 9, "#120a06", 0.1 + R() * 0.12);
  // runs, thin, some long
  for (let i = 0; i < 90 * mult; i++) {
    const sx = rx(), sy = ry(), len = 20 + R() * 110;
    g.globalAlpha = 0.14 + R() * 0.2; g.strokeStyle = R() < 0.6 ? "#7a3b1c" : "#2a150c"; g.lineWidth = 1 + R() * 1.5;
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (R() - 0.5) * 3, sy + len); g.stroke();
  }
  // 4 worn edges: bare steel in broken bands
  for (let i = 0; i < 380 * mult; i++) {
    const px = rx(), py = ry(), s = 1 + R() * 3;
    g.globalAlpha = 0.25 + R() * 0.35; g.fillStyle = R() < 0.5 ? "#8c8680" : "#6d6862";
    g.fillRect(px, py, s * (1 + R()), s);
  }
  // 6 scratches
  for (let i = 0; i < 160 * mult; i++) {
    const px = rx(), py = ry(), a = R() * 6.28, l = 5 + R() * 14;
    g.globalAlpha = 0.3 + R() * 0.3; g.strokeStyle = R() < 0.5 ? "#9a9288" : "#0d0806"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke();
  }
  // 2 fine specks, 1 to 4 px
  for (let i = 0; i < 5200 * mult; i++) {
    const s = 1 + Math.floor(R() * 3.5);
    g.globalAlpha = 0.18 + R() * 0.2; g.fillStyle = R() < 0.5 ? "#a07658" : "#1a0e08";
    g.fillRect(rx(), ry(), s, s);
  }
  // pits
  for (let i = 0; i < 420 * mult; i++) dab(rx(), ry(), 0.8 + R() * 1.2, "#0a0503", 0.45);
  g.globalAlpha = 1;
}

function paintStrip(g, x0, typeA, R) {
  g.save();
  g.beginPath(); g.rect(x0, 0, COLW, TEX); g.clip();
  g.translate(x0 + COLW / 2, 0);
  const palette = ["#5c301d", "#6e3a22", "#4a2a1c", "#7d4a2c", "#3e3430", "#5a3322"];
  const draw = (cy, face, col) => {
    g.lineCap = "round";
    const stroke = (w, c, a, dx, dy) => {
      g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w;
      g.beginPath();
      if (face) g.ellipse(dx, cy + dy, 45, 85, 0, 0, 6.2832);
      else { g.moveTo(dx, cy - 85 + dy); g.lineTo(dx, cy + 85 + dy); }
      g.stroke();
    };
    stroke(28, "#150c08", 1, 0, 0);
    stroke(21, col, 1, 0, 0);
    stroke(6, "#0c0604", 0.5, face ? 5 : 6, face ? 5 : 0);
    stroke(7, "#a8683e", 0.5, face ? -4 : -4, face ? -4 : 0);
    stroke(2.5, "#b9b2a8", 0.28, face ? -5 : -5, face ? -5 : 0);
  };
  const links = [];
  for (let j = 0; j < 8; j++) {
    const cy = 64 + 128 * j, face = (j % 2 === 0) === typeA;
    links.push({ cy, face, col: palette[Math.floor(R() * palette.length)] });
  }
  for (const pass of [false, true]) {
    for (const l of links) {
      if (l.face !== pass) continue;
      draw(l.cy, l.face, l.col);
      if (l.cy < 110) draw(l.cy + TEX, l.face, l.col);
      if (l.cy > TEX - 110) draw(l.cy - TEX, l.face, l.col);
    }
  }
  g.globalCompositeOperation = "source-atop";
  weather(g, -COLW / 2, COLW, R, 1);
  g.globalCompositeOperation = "source-over";
  g.restore();
}

function paintSolid(g, R) {
  const grad = g.createLinearGradient(0, 0, 0, TEX);
  grad.addColorStop(0, "#4a2b1b"); grad.addColorStop(0.5, "#3c2418"); grad.addColorStop(1, "#52301e");
  g.fillStyle = grad; g.fillRect(SOLID_X, 0, SOLID_W, TEX);
  g.save();
  g.beginPath(); g.rect(SOLID_X, 0, SOLID_W, TEX); g.clip();
  weather(g, SOLID_X, SOLID_W, R, 1.4);
  g.restore();
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const R = rng(4177);
  for (let k = 0; k < 6; k++) paintStrip(g, k * COLW, k % 2 === 0, R);
  paintSolid(g, R);
  const img = g.getImageData(0, 0, TEX, TEX), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue;
    const n = (R() - 0.5) * 24;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n * 0.8));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n * 0.6));
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- layout (millimetres)
const HALF_PX = 64;        // half a strip in texture pixels; the links reach 59
const MM_PER_PX = 38 / COLW;
const HALF = HALF_PX * MM_PER_PX;
const LADDER = 150;        // distance between the side chains
const SPACING = 66;        // station spacing along the ladder
const MM_PER_V = 202;      // chain length per texture repeat

function buildPath(R) {
  const pts = [[0, 0]];
  let x = 0, z = 0, h = 0;
  const segs = [
    ["s", 50], ["a", 235, 120], ["s", 100], ["a", -235, 120], ["s", 80], ["a", 90, 120], ["s", 40],
  ];
  for (const sg of segs) {
    const len = sg[0] === "s" ? sg[1] : Math.abs(sg[1]) * Math.PI / 180 * sg[2];
    const n = Math.max(1, Math.ceil(len / 4)), ds = len / n;
    const dh = sg[0] === "s" ? 0 : (sg[1] * Math.PI / 180) / n;
    for (let i = 0; i < n; i++) {
      h += dh / 2; x += Math.cos(h) * ds; z += Math.sin(h) * ds; h += dh / 2;
      pts.push([x, z]);
    }
  }
  // resample evenly
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum[cum.length - 1], N = Math.floor(total / SPACING) + 1, out = [];
  let k = 0;
  for (let i = 0; i < N; i++) {
    const s = i * SPACING;
    while (k < cum.length - 2 && cum[k + 1] < s) k++;
    const f = (s - cum[k]) / (cum[k + 1] - cum[k] || 1);
    out.push([pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f]);
  }
  return out;
}

function layout(R) {
  const C = buildPath(R), N = C.length;
  const T = [], Lp = [], Rp = [];
  for (let i = 0; i < N; i++) {
    const a = C[Math.max(0, i - 1)], b = C[Math.min(N - 1, i + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    T.push(new THREE.Vector3(tx, 0, tz));
    const sx = -tz, sz = tx;
    Lp.push(new THREE.Vector3(C[i][0] + sx * LADDER / 2, 0, C[i][1] + sz * LADDER / 2));
    Rp.push(new THREE.Vector3(C[i][0] - sx * LADDER / 2, 0, C[i][1] - sz * LADDER / 2));
  }
  // drop the ladder on itself, station by station
  const field = [];
  const Y0 = 12, STEP = 12, RR = 46;
  const query = (x, z, i) => {
    let y = Y0;
    for (const q of field) {
      if (Math.abs(q.i - i) <= 4) continue;
      const d = Math.hypot(q.x - x, q.z - z);
      if (d < RR) y = Math.max(y, q.y + STEP * Math.sqrt(1 - (d / RR) * (d / RR)));
    }
    return y;
  };
  const push = (x, z, y, i) => field.push({ x, z, y, i });
  const lift0 = Math.floor(N * 0.62), lift1 = Math.floor(N * 0.78);
  const rungs = [];
  for (let i = 0; i < N; i++) {
    let bump = 0;
    if (i >= lift0 && i <= lift1) bump = 52 * Math.pow(Math.sin(Math.PI * (i - lift0) / (lift1 - lift0)), 1.3);
    Lp[i].y = query(Lp[i].x, Lp[i].z, i) + bump;
    Rp[i].y = query(Rp[i].x, Rp[i].z, i);
    for (const P of [Lp, Rp]) {
      if (i > 0) {
        const a = P[i - 1], b = P[i], n = 3;
        for (let k = 1; k <= n; k++) push(a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n, a.y + (b.y - a.y) * k / n, i);
      } else push(P[i].x, P[i].z, P[i].y, i);
    }
    if (i % 2 === 0) {
      const l = Lp[i], r = Rp[i];
      const mx = (l.x + r.x) / 2, mz = (l.z + r.z) / 2;
      const my = Math.max((l.y + r.y) / 2 + 1, query(mx, mz, i) + 2);
      const mid = new THREE.Vector3(mx, my, mz);
      rungs.push({ i, l: l.clone(), m: mid, r: r.clone() });
      for (const f of [0.25, 0.5, 0.75]) {
        const p = f < 0.5 ? l.clone().lerp(mid, f * 2) : (f === 0.5 ? mid.clone() : mid.clone().lerp(r, (f - 0.5) * 2));
        push(p.x, p.z, p.y, i);
      }
    }
  }
  return { N, T, Lp, Rp, rungs };
}

// ---------------------------------------------------------------- geometry
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Builder = () => ({ pos: [], nor: [], uv: [], col: [], idx: [] });
const put = (B, p, n, u, v, s) => {
  B.pos.push(p.x, p.y, p.z); B.nor.push(n.x, n.y, n.z); B.uv.push(u, v); B.col.push(s, s * 0.97, s * 0.93);
  return B.pos.length / 3 - 1;
};

// The detailed model's brightness, darker lower down.
const shadeAt = (y, tint, R) =>
  Math.max(0.5, Math.min(1, 0.6 + 0.4 * Math.max(0, Math.min(1, (y - 8) / 60)) + (R() - 0.5) * 0.14)) * tint;

// One strip. Each stretch carries its links unstretched; where the strip turns in its own plane,
// the two stretches meet on a slanted cut and look up their own place in the texture.
function addStrip(B, pts, side, shades, strip, v0) {
  const n = pts.length, uc = (strip + 0.5) * COLW;
  const dir = [];
  for (let i = 0; i < n - 1; i++) dir.push(pts[i + 1].clone().sub(pts[i]).normalize());
  const joint = pts.map((p, i) => {
    const d0 = dir[Math.max(0, i - 1)], d1 = dir[Math.min(n - 2, i)];
    const t = d0.clone().add(d1).normalize();
    const w = side(i, t);
    const across = w.clone().addScaledVector(d1, -w.dot(d1)).length();   // keeps the width through the cut
    return { p, w, nor: V(0, 0, 0).crossVectors(w, t).normalize(), h: HALF / Math.max(0.8, across) };
  });
  let arc = 0, last = null;
  for (let i = 0; i < n - 1; i++) {
    const len = pts[i].distanceTo(pts[i + 1]);
    const ends = [i, i + 1].map((j, e) => {
      const J = joint[j], slant = J.w.dot(dir[i]) * J.h, bent = Math.abs(slant) > 1.4;
      if (e === 0 && last && !bent) return last;
      return [-1, 1].map((s) => put(B, J.p.clone().addScaledVector(J.w, s * J.h), J.nor,
        (uc + s * HALF_PX) / TEX, v0 + (arc + e * len + (bent ? s * slant : 0)) / MM_PER_V, shades[j]));
    });
    const [[a, b], [c, d]] = ends;
    B.idx.push(a, b, c, b, d, c);
    last = ends[1];
    arc += len;
  }
}

// Bent wire: a ridge along the top and the two sides under it, drawn from both faces, no underside.
function addWire(B, pts, radii, closed, vBase, bright) {
  const n = pts.length, up = V(0, 1, 0);
  const rows = pts.map((p, j) => {
    const a = closed && j === 0 ? pts[n - 2] : pts[Math.max(0, j - 1)];
    const b = closed && j === n - 1 ? pts[1] : pts[Math.min(n - 1, j + 1)];
    const d0 = p.clone().sub(a), d1 = b.clone().sub(p);
    if (d0.lengthSq() < 1e-6) d0.copy(d1); if (d1.lengthSq() < 1e-6) d1.copy(d0);
    d0.normalize(); d1.normalize();
    const t = d0.clone().add(d1).normalize();
    const w = V(0, 0, 0).crossVectors(t, up).normalize(), r = radii[j], wide = r / Math.max(0.75, t.dot(d1));
    const v = vBase + (j / (n - 1)) * 0.4;
    return [-1, 0, 1].map((s) => put(B,
      p.clone().addScaledVector(w, s * wide).addScaledVector(up, s ? -r * 0.8 : r),
      s ? w.clone().multiplyScalar(s).addScaledVector(up, 0.25).normalize() : up,
      (SOLID_X + SOLID_W / 2 + s * 40) / TEX, v, bright));
  });
  for (let j = 0; j < n - 1; j++) for (let k = 0; k < 2; k++) {
    const a = rows[j][k], b = rows[j][k + 1], c = rows[j + 1][k], d = rows[j + 1][k + 1];
    B.idx.push(a, b, c, b, d, c);
  }
}

// The fewest joints that keep within `tol` mm of the detailed run: tries each station and the points between.
function thin(P, tol) {
  const S = 4, D = [];
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < S; k++) D.push(P[i].clone().lerp(P[i + 1], k / S));
  D.push(P[P.length - 1].clone());
  const off = (a, b) => {
    const seg = new THREE.Line3(D[a], D[b]), q = V(0, 0, 0); let m = 0;
    for (let k = a + 1; k < b; k++) m = Math.max(m, seg.closestPointToPoint(D[k], true, q).distanceTo(D[k]));
    return m;
  };
  const best = [{ c: 0, from: -1 }];
  for (let b = 1; b < D.length; b++) {
    best[b] = { c: Infinity, from: -1 };
    for (let a = Math.max(0, b - 30); a < b; a++) {
      const e = off(a, b); if (e > tol) continue;
      const c = best[a].c + 1 + e * e * 0.002;
      if (c < best[b].c) best[b] = { c, from: a };
    }
  }
  const out = [];
  for (let k = D.length - 1; k >= 0; k = best[k].from) { out.unshift({ p: D[k], s: k / S }); if (k === 0) break; }
  return out;
}

// ---------------------------------------------------------------- model
const CENTRE = [-77.32, 168.2];      // the detailed model's own centre
const LINK_END = 99 / TEX, NEXT_LINK = 29 / TEX;   // from a link's middle to its end, and to where the next begins

export default function make(step) {
  if (step) return null;
  const R = rng(9021);
  const { N, T, Lp, Rp, rungs } = layout(R);
  const side = Builder(), cross = Builder(), hook = Builder(), ring = Builder();

  const sideChain = (P, strip, tint) => {
    const sa = P.map((p) => shadeAt(p.y, tint, R)), sb = P.map((p) => shadeAt(p.y, tint, R));
    P[0].y += 6;                                   // up to meet the hook and the ring
    const J = thin(P, 4), pts = J.map((j) => j.p);
    const pick = (a) => J.map(({ s }) => { const i = Math.min(N - 2, Math.floor(s)); return a[i] + (a[i + 1] - a[i]) * (s - i); });
    // start and end on a whole link, lying flat: its middle sits at an odd eighth of the texture
    const mid = 1.5 / 8, d0 = pts[1].clone().sub(pts[0]).normalize();
    pts[0].addScaledVector(d0, -6);
    const v0 = mid - LINK_END;
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += pts[i].distanceTo(pts[i - 1]);
    const vEnd = v0 + len / MM_PER_V, links = Math.round((vEnd - LINK_END - mid) * 4);
    const extra = (mid + links / 4 + LINK_END - vEnd) * MM_PER_V;
    const n = pts.length, d1 = pts[n - 1].clone().sub(pts[n - 2]).normalize();
    pts[n - 1].addScaledVector(d1, extra);
    const flat = (i, t) => V(-t.z, 0, t.x).normalize();
    const upright = (i, t) => V(0, 0, 0).crossVectors(flat(i, t), t).normalize();
    addStrip(side, pts, flat, pick(sa), strip, v0);
    const cut = (LINK_END - NEXT_LINK) * MM_PER_V, q = pts.map((p) => p.clone());
    q[0].addScaledVector(d0, cut); q[n - 1].addScaledVector(d1, -cut);
    addStrip(side, q, upright, pick(sb), strip + 1, v0 + cut / MM_PER_V);
  };
  const hookAt = Lp[0].clone(), ringAt = Rp[0].clone();
  sideChain(Lp, 0, 1.0);
  sideChain(Rp, 2, 0.95);

  // cross chains, one of them snapped
  const brokenIdx = Math.floor(rungs.length * 0.3);
  rungs.forEach((rg, k) => {
    const tl = T[rg.i];
    let parts = [[rg.l, rg.m, rg.r]];
    if (k === brokenIdx) {
      const stumpL = [rg.l.clone(), rg.l.clone().lerp(rg.r, 0.4)];
      stumpL[1].y = rg.l.y + 2;
      const stumpR = [rg.r.clone(), rg.r.clone().lerp(rg.l, 0.42)];
      stumpR[1].y = rg.r.y + 30; stumpR[1].addScaledVector(tl, 18);
      parts = [stumpL, stumpR];
    }
    for (let pts of parts) {
      const tint = 0.9 + R() * 0.1, v0 = R();
      let sa = pts.map((p) => shadeAt(p.y, tint, R)), sb = pts.map((p) => shadeAt(p.y, tint, R));
      // the detailed model's middle joint lifts a run by only 1 to 2 mm: one straight stretch
      if (pts.length === 3) { pts = [pts[0], pts[2]]; sa = [sa[0], sa[2]]; sb = [sb[0], sb[2]]; }
      const flat = (i, t) => tl.clone().addScaledVector(t, -tl.dot(t)).normalize();
      const upright = (i, t) => { const b = V(0, 0, 0).crossVectors(t, flat(i, t)).normalize(); return b.y < 0 ? b.negate() : b; };
      addStrip(cross, pts, flat, sa, 4, v0);
      addStrip(cross, pts, upright, sb, 5, v0);
    }
  });

  // hook on the left side chain's first end, bent open; ring on the right
  const t0 = T[0].clone(), s0 = V(-t0.z, 0, t0.x);
  const hp = [[0, 0, 6], [62, 0, 12], [78, 7, 12], [86, 24, 12], [78, 42, 12], [60, 49, 12], [40, 46, 15], [16, 68, 21]];
  addWire(hook, hp.map(([u, w, h]) => hookAt.clone().addScaledVector(t0, -u).addScaledVector(s0, w).add(V(0, h, 0))),
    hp.map((_, i) => (i === hp.length - 1 ? 0.5 : 4.6)), false, 0, 0.95);
  const rp = [];
  for (let k = 0; k <= 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    rp.push(ringAt.clone().addScaledVector(t0, Math.cos(a) * 24 - 22).addScaledVector(s0, Math.sin(a) * 20).add(V(0, 9 + Math.cos(a) * 4, 0)));
  }
  addWire(ring, rp, rp.map(() => 4.2), true, 0.5, 0.9);

  const mat = new THREE.MeshStandardMaterial({
    map: typeof document !== "undefined" ? makeTexture() : null,
    alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true,
    roughness: 0.92, metalness: 0.15,
  });
  const group = new THREE.Group();
  group.name = "tire chain";
  const parts = { "side chains": side, "cross chains": cross, hook, ring };
  let floor = Infinity;
  for (const B of Object.values(parts)) for (let i = 1; i < B.pos.length; i += 3) floor = Math.min(floor, B.pos[i]);
  for (const [name, B] of Object.entries(parts)) {
    const pos = B.pos.map((c, i) => (c - (i % 3 === 0 ? CENTRE[0] : i % 3 === 1 ? floor : CENTRE[1])) / 1000);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(B.nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(B.uv, 2));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(B.col, 3));
    geo.setIndex(B.idx);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    group.add(mesh);
  }
  return group;
}
