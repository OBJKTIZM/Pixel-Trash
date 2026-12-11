import * as THREE from "three";

// A rusted car snow chain, heaped on the ground.
// Links are cutouts on crossed thin strips (one flat, one upright, as alternate links lie);
// the strips follow the loops. Hook and ring are real tube geometry.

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
const WIDTH = 38;          // strip width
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

// ---------------------------------------------------------------- geometry builders
function Builder() {
  return { pos: [], uv: [], col: [], idx: [] };
}

function addRibbon(B, pts, wdirs, strip, vOff, tint, R) {
  const base = B.pos.length / 3;
  const u0 = (strip * COLW) / TEX, u1 = ((strip + 1) * COLW) / TEX;
  let arc = 0;
  for (let i = 0; i < pts.length; i++) {
    if (i > 0) arc += pts[i].distanceTo(pts[i - 1]);
    const v = vOff + arc / MM_PER_V;
    const w = wdirs[i];
    const a = pts[i].clone().addScaledVector(w, -WIDTH / 2), b = pts[i].clone().addScaledVector(w, WIDTH / 2);
    const shade = Math.max(0.5, Math.min(1, 0.6 + 0.4 * Math.max(0, Math.min(1, (pts[i].y - 8) / 60)) + (R() - 0.5) * 0.14)) * tint;
    for (const [p, u] of [[a, u0], [b, u1]]) {
      B.pos.push(p.x, p.y, p.z); B.uv.push(u, v);
      B.col.push(shade, shade * 0.97, shade * 0.93);
    }
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = base + i * 2;
    B.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
}

function addTube(B, pts, radii, sides, vBase, bright) {
  const base = B.pos.length / 3, n = pts.length;
  const tang = pts.map((p, i) => pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize());
  let nrm = new THREE.Vector3(0, 1, 0);
  if (Math.abs(tang[0].y) > 0.9) nrm.set(1, 0, 0);
  nrm.addScaledVector(tang[0], -nrm.dot(tang[0])).normalize();
  for (let j = 0; j < n; j++) {
    nrm.addScaledVector(tang[j], -nrm.dot(tang[j])).normalize();
    const bin = new THREE.Vector3().crossVectors(tang[j], nrm).normalize();
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      const p = pts[j].clone().addScaledVector(nrm, Math.cos(a) * radii[j]).addScaledVector(bin, Math.sin(a) * radii[j]);
      B.pos.push(p.x, p.y, p.z);
      B.uv.push((SOLID_X + 8 + (k / sides) * (SOLID_W - 16)) / TEX, vBase + j / (n - 1) * 0.4);
      B.col.push(bright, bright * 0.97, bright * 0.93);
    }
  }
  for (let j = 0; j < n - 1; j++) for (let k = 0; k < sides; k++) {
    const a = base + j * (sides + 1) + k, b = a + sides + 1;
    B.idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
}

// ---------------------------------------------------------------- model
export default function make() {
  const R = rng(9021);
  const { N, T, Lp, Rp, rungs } = layout(R);
  const B = Builder();
  const up = new THREE.Vector3(0, 1, 0);

  // side chains: a flat strip and an upright strip each
  const sideChain = (P, Q, stripA, tint, vOff) => {
    const wa = [], wb = [];
    for (let i = 0; i < N; i++) {
      const t = P[Math.min(N - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize();
      const s = Q[i].clone().sub(P[i]).normalize();
      if (P === Rp) s.negate();
      const a = s.clone().addScaledVector(t, -s.dot(t)).normalize();
      const b = new THREE.Vector3().crossVectors(t, a).normalize();
      if (b.y < 0 && Math.abs(b.y) > 0.01) b.negate();
      wa.push(a); wb.push(b);
    }
    addRibbon(B, P, wa, stripA, vOff, tint, R);
    addRibbon(B, P, wb, stripA + 1, vOff + 0.0, tint, R);
  };
  sideChain(Lp, Rp, 0, 1.0, 0.13);
  sideChain(Rp, Lp, 2, 0.95, 0.61);

  // cross chains
  const brokenIdx = Math.floor(rungs.length * 0.3);
  rungs.forEach((rg, k) => {
    const tl = T[rg.i];
    const ptsFull = [rg.l, rg.m, rg.r];
    let parts = [ptsFull];
    if (k === brokenIdx) {
      // snapped in the middle: one stump lies, the other is cocked up
      const stumpL = [rg.l.clone(), rg.l.clone().lerp(rg.r, 0.4)];
      stumpL[1].y = rg.l.y + 2;
      const stumpR = [rg.r.clone(), rg.r.clone().lerp(rg.l, 0.42)];
      stumpR[1].y = rg.r.y + 30; stumpR[1].addScaledVector(tl, 18);
      parts = [stumpL, stumpR];
    }
    for (const pts of parts) {
      const wa = [], wb = [];
      for (let i = 0; i < pts.length; i++) {
        const d = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
        const a = tl.clone().addScaledVector(d, -tl.dot(d)).normalize();
        const b = new THREE.Vector3().crossVectors(d, a).normalize();
        if (b.y < 0) b.negate();
        wa.push(a); wb.push(b);
      }
      const tint = 0.9 + R() * 0.1, vOff = R();
      addRibbon(B, pts, wa, 4, vOff, tint, R);
      addRibbon(B, pts, wb, 5, vOff, tint, R);
    }
  });

  // hook on the left side chain's first end, bent open; ring on the right
  {
    const t0 = T[0].clone(), s0 = new THREE.Vector3(-t0.z, 0, t0.x);
    const o = Lp[0].clone();
    const loc = (u, w, h) => o.clone().addScaledVector(t0, -u).addScaledVector(s0, w).add(new THREE.Vector3(0, h, 0));
    const hp = [[0, 0], [30, 0], [62, 0], [78, 7], [86, 24], [78, 42], [60, 49], [40, 46], [28, 54], [16, 68]];
    const pts = hp.map(([u, w], i) => loc(u, w, 12 + (i > 6 ? (i - 6) * 3 : 0)));
    const rad = hp.map((_, i) => (i === hp.length - 1 ? 0.5 : 4.6));
    addTube(B, pts, rad, 5, 0.0, 0.95);
    const ro = Rp[0].clone().addScaledVector(t0, -22);
    const rp = [];
    for (let k = 0; k <= 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      rp.push(ro.clone().addScaledVector(t0, Math.cos(a) * 24).addScaledVector(s0, Math.sin(a) * 20).add(new THREE.Vector3(0, 12 + Math.cos(a) * 5, 0)));
    }
    addTube(B, rp, rp.map(() => 4.2), 5, 0.5, 0.9);
  }

  // centre on the ground, convert to metres
  const pos = B.pos;
  let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9, miny = 1e9;
  for (let i = 0; i < pos.length; i += 3) {
    minx = Math.min(minx, pos[i]); maxx = Math.max(maxx, pos[i]);
    miny = Math.min(miny, pos[i + 1]);
    minz = Math.min(minz, pos[i + 2]); maxz = Math.max(maxz, pos[i + 2]);
  }
  const cx = (minx + maxx) / 2, cz = (minz + maxz) / 2;
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] = (pos[i] - cx) / 1000; pos[i + 1] = (pos[i + 1] - miny) / 1000; pos[i + 2] = (pos[i + 2] - cz) / 1000;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(B.pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(B.uv, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(B.col, 3));
  geo.setIndex(B.idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: typeof document !== "undefined" ? makeTexture() : null,
    alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true,
    roughness: 0.92, metalness: 0.15,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "tire chain";
  const group = new THREE.Group();
  group.name = "tire chain";
  group.add(mesh);
  return group;
}
