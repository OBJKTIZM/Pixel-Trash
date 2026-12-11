import * as THREE from "three";

// A car's inner tube for a 15 inch tire, found half flat: a limp torus lying on the ground,
// full on one side, slumped and wrinkled on the other, two red patches, a short valve stalk
// standing up from the inside of the ring. Units are metres' worth of millimetres scaled at the end.

const N = 24; // sides round the ring
const M = 12; // sides round the section
const TWO_PI = Math.PI * 2;
const PHI_FULL = (270 * Math.PI) / 180; // the fat half is at the back (-Z), the limp half in front
// Column angles from the middle of the fat half, in degrees. Dense across the two short
// changeovers (about 74 to 100 degrees either side) and sparse on the long fat and flat runs.
const D = [-162, -142, -124, -110, -100, -92, -84, -74, -62, -44, -22, 0, 22, 44, 62, 74, 84, 92, 100, 110, 124, 142, 162, 180];
const VALVE_I = 12; // ring column the valve sits on (22 degrees round, on the fat side)
const VALVE_J = 9; // section row: the inner wall

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (n) => {
  const s = Math.sin(n * 127.1 + 13.7) * 43758.5453;
  return s - Math.floor(s);
};
const wrap180 = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
const sstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// 1 on the fat half, 0 on the limp half, changing over a short stretch
const fullAt = (d) => 1 - sstep(74, 100, Math.abs(wrap180(d)));
// creases across the limp half, by column: how far the crown is pinched, and a kink in the outline
const PINCH = { 0: 0.8, 1: 0.5, 2: 0.85, 19: 0.85, 20: 0.45, 21: 0.8, 22: 0.62, 23: 0.85 };
const KINK = { 1: -9, 20: 8, 22: -7, 21: 3 };

/* ------------------------------------------------------------------ geometry */

function buildTube() {
  const pos = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= N; i++) {
    const ii = i % N;
    const d = ii === i ? D[ii] : D[0] + 360;
    const phi = PHI_FULL + (d * Math.PI) / 180;
    const f = fullAt(d);
    const flat = 1 - f;
    const w1 = hash(ii * 3.1 + 1);
    const w2 = hash(ii * 5.7 + 9);
    const w3 = hash(ii * 7.3 + 4);
    const bFlat = 9 + 3 * w1; // two layers of rubber, 18 to 24 mm
    const b = bFlat + (42 - bFlat) * f;
    const a = 68 + 24 * flat; // the limp half spreads wider than the fat half
    const e = 0.5 + 0.35 * f; // boxy when flat, round when full
    const pinch = PINCH[ii] ?? 1;
    const outer =
      310 + 8 * flat + 7 * Math.sin(2 * phi + 0.8) + 4 * flat * Math.sin(3 * phi + 2.1) + (KINK[ii] ?? 0);
    const rho = outer - a;
    for (let j = 0; j <= M; j++) {
      const t = -Math.PI / 2 + (TWO_PI * j) / M;
      const c = Math.cos(t);
      const s = Math.sin(t);
      let xs = a * Math.sign(c) * Math.pow(Math.abs(c), e);
      let ys = b + b * Math.sign(s) * Math.pow(Math.abs(s), e);
      const topw = Math.max(0, s);
      if (s > 0) {
        ys = b + (ys - b) * pinch;
        ys += flat * (w1 - 0.5) * 7 * Math.pow(topw, 0.8);
        xs += flat * 5 * topw;
      }
      if (c < -0.3) xs += (w2 - 0.5) * flat * 10 * -c; // inner edge wanders
      if (c > 0.3) xs += (w3 - 0.5) * flat * 8 * c; // outer edge flops unevenly
      if (ys < 0) ys = 0;
      const r = rho + xs;
      pos.push(r * Math.cos(phi), ys, r * Math.sin(phi));
      uv.push(i === N ? 1 : (D[ii] - D[0]) / 360, 1 - 0.8 * (j / M));
    }
  }
  const P = (i, j) => i * (M + 1) + j;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) {
      const a = P(i, j);
      const b = P(i + 1, j);
      const c = P(i + 1, j + 1);
      const dd = P(i, j + 1);
      idx.push(a, dd, b, b, dd, c);
    }
  }
  // make sure the winding faces outward
  let vol = 0;
  for (let k = 0; k < idx.length; k += 3) {
    const p = [0, 1, 2].map((q) => new THREE.Vector3(pos[idx[k + q] * 3], pos[idx[k + q] * 3 + 1], pos[idx[k + q] * 3 + 2]));
    vol += p[0].dot(new THREE.Vector3().crossVectors(p[1], p[2]));
  }
  if (vol < 0) for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]];

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // one smooth skin across the texture seams
  const n = g.attributes.normal;
  const avg = (p, q) => {
    const v = new THREE.Vector3(n.getX(p) + n.getX(q), n.getY(p) + n.getY(q), n.getZ(p) + n.getZ(q)).normalize();
    n.setXYZ(p, v.x, v.y, v.z);
    n.setXYZ(q, v.x, v.y, v.z);
  };
  for (let j = 0; j <= M; j++) avg(P(0, j), P(N, j));
  for (let i = 0; i <= N; i++) avg(P(i, 0), P(i, M));
  return g;
}

function buildValve(tube) {
  const k = VALVE_I * (M + 1) + VALVE_J;
  const base = new THREE.Vector3().fromBufferAttribute(tube.attributes.position, k);
  const nrm = new THREE.Vector3().fromBufferAttribute(tube.attributes.normal, k);
  const d = nrm.clone().addScaledVector(new THREE.Vector3(0, 1, 0), 1.2).normalize();
  const phi = PHI_FULL + (D[VALVE_I] * Math.PI) / 180;
  const T = new THREE.Vector3(-Math.sin(phi), 0, Math.cos(phi));
  const u1 = new THREE.Vector3().crossVectors(d, T).normalize();
  const u2 = new THREE.Vector3().crossVectors(d, u1).normalize();
  // [axial mm, radius mm, texture row]: boot flaring into the tube, rubber stalk, a rusty nut, a brass tip
  const rings = [
    [-6, 26, 828],
    [6, 15, 850],
    [14, 11, 866],
    [30, 11, 906],
    [32, 14, 912],
    [37, 14, 944],
    [39, 7.5, 952],
    [56, 7, 1018],
  ];
  const S = 8;
  const pos = [];
  const uv = [];
  const idx = [];
  for (const [z, r, row] of rings) {
    for (let m = 0; m <= S; m++) {
      const th = (TWO_PI * (m % S)) / S;
      const p = base.clone().addScaledVector(d, z).addScaledVector(u1, Math.cos(th) * r).addScaledVector(u2, Math.sin(th) * r);
      pos.push(p.x, p.y, p.z);
      uv.push(0.5 * (m / S), 1 - row / 1024);
    }
  }
  const V = (kk, m) => kk * (S + 1) + m;
  const tri = (a, b, c, out) => {
    const pa = new THREE.Vector3(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]);
    const pb = new THREE.Vector3(pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]);
    const pc = new THREE.Vector3(pos[c * 3], pos[c * 3 + 1], pos[c * 3 + 2]);
    const fn = new THREE.Vector3().crossVectors(pb.clone().sub(pa), pc.clone().sub(pa));
    if (fn.dot(out) < 0) idx.push(a, c, b);
    else idx.push(a, b, c);
  };
  for (let kk = 0; kk < rings.length - 1; kk++) {
    for (let m = 0; m < S; m++) {
      const a = V(kk, m);
      const b = V(kk, m + 1);
      const c = V(kk + 1, m + 1);
      const dd = V(kk + 1, m);
      const th = (TWO_PI * (m + 0.5)) / S;
      const out = u1.clone().multiplyScalar(Math.cos(th)).addScaledVector(u2, Math.sin(th));
      tri(a, b, c, out);
      tri(a, c, dd, out);
    }
  }
  // cap
  const tipRing = rings.length - 1;
  const cIdx = pos.length / 3;
  const tip = base.clone().addScaledVector(d, rings[tipRing][0] + 0.5);
  pos.push(tip.x, tip.y, tip.z);
  uv.push(0.25, 1 - 1022 / 1024);
  for (let m = 0; m < S; m++) tri(V(tipRing, m), V(tipRing, m + 1), cIdx, d);

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let kk = 0; kk < rings.length; kk++) {
    const p = V(kk, 0);
    const q = V(kk, S);
    const v = new THREE.Vector3(n.getX(p) + n.getX(q), n.getY(p) + n.getY(q), n.getZ(p) + n.getZ(q)).normalize();
    n.setXYZ(p, v.x, v.y, v.z);
    n.setXYZ(q, v.x, v.y, v.z);
  }
  return g;
}

/* ------------------------------------------------------------------ texture */

function paint() {
  const W = 1024;
  const H = 1024;
  const TH = 819; // rows for the tube; the valve has the rest
  const MMX = 1.44; // millimetres per pixel round the ring (about 2.8 px a degree at the tube's middle)
  const MMY = 360 / TH; // millimetres per pixel round the section
  const ASP = MMX / MMY; // how much taller than wide a round thing is in pixels
  const R = rng(20261211);

  const mk = () => {
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    return cv;
  };
  const cvC = mk();
  const cvH = mk();
  const c = cvC.getContext("2d");
  const h = cvH.getContext("2d");
  c.fillStyle = "#0b0a09";
  c.fillRect(0, 0, W, H);
  h.fillStyle = "rgb(128,128,128)";
  h.fillRect(0, 0, W, H);

  // texture x runs with the angle: x = 0 is column 0, 1024 is a full turn
  const xOf = (d) => ((((d - D[0]) / 360) % 1) + 1) % 1 * W;
  const dOf = (x) => D[0] + (x / W) * 360;
  const flatAt = (x) => 1 - fullAt(dOf(x));
  const wrapped = (fn) => {
    for (const dx of [-W, 0, W]) {
      c.save();
      h.save();
      c.translate(dx, 0);
      h.translate(dx, 0);
      fn();
      c.restore();
      h.restore();
    }
  };
  const blob = (ctx, x, y, rx, col, alpha, stretch = 1) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(stretch, ASP);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, `rgba(${col},${alpha})`);
    g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.restore();
  };

  /* 1. base: smooth black butyl, a little paler where the sun lands on the crown */
  const grad = c.createLinearGradient(0, 0, 0, TH);
  grad.addColorStop(0, "#090908");
  grad.addColorStop(0.08, "#0e0d0c");
  grad.addColorStop(0.25, "#131211");
  grad.addColorStop(0.4, "#181614");
  grad.addColorStop(0.5, "#1a1816");
  grad.addColorStop(0.62, "#141312");
  grad.addColorStop(0.8, "#0e0d0c");
  grad.addColorStop(0.93, "#0b0a09");
  grad.addColorStop(1, "#090908");
  c.fillStyle = grad;
  c.fillRect(0, 0, W, TH);
  c.fillStyle = "#090908";
  c.fillRect(0, TH, W, 7);

  // broad soft blotches of fade and dirt
  const blots = [];
  for (let k = 0; k < 120; k++) {
    const light = R() < 0.5;
    const y = light ? 230 + R() * 320 : R() * TH;
    blots.push({ x: R() * W, y, rx: 30 + R() * 110, light, a: 0.03 + R() * 0.05 });
  }
  // grey dust that has settled on the top face, thicker on the limp half where it lies open
  for (let k = 0; k < 150; k++) {
    const x = R() * W;
    if (R() > 0.35 + flatAt(x) * 0.65) continue;
    blots.push({ x, y: 300 + R() * 200, rx: 20 + R() * 60, light: true, a: 0.03 + R() * 0.045, grey: true });
  }
  wrapped(() => {
    for (const b of blots) blob(c, b.x, b.y, b.rx, b.grey ? "110,110,106" : b.light ? "84,80,74" : "0,0,0", b.light ? b.a : b.a * 2.2);
  });
  // mud low down, on the lower flank and under
  const mud = [];
  for (let k = 0; k < 60; k++) {
    const low = R() < 0.5;
    mud.push({ x: R() * W, y: low ? R() * 170 : 640 + R() * 179, rx: 20 + R() * 70, a: 0.08 + R() * 0.16 });
  }
  wrapped(() => {
    for (const b of mud) blob(c, b.x, b.y, b.rx, "70,58,44", b.a);
  });

  /* 2. fine grain: neutral specks, light and dark, so no patch is flat */
  for (let k = 0; k < 30000; k++) {
    const x = R() * W;
    const y = R() * TH;
    const w = 1 + Math.floor(R() * 2);
    const hh = Math.max(1, Math.round(w * (1 + R() * 2)));
    c.fillStyle = R() < 0.45 ? `rgba(120,118,112,${0.03 + R() * 0.06})` : `rgba(0,0,0,${0.12 + R() * 0.2})`;
    c.fillRect(x, y, w, hh);
  }
  // dust specks on the crown
  for (let k = 0; k < 9000; k++) {
    const x = R() * W;
    const y = 280 + R() * 260;
    c.fillStyle = `rgba(120,118,112,${0.02 + R() * 0.05})`;
    c.fillRect(x, y, 1 + R() * 1.5, 1 + R() * 2.5);
  }

  /* 3. soft creases: where the limp half folds across, broad and rounded, not thin lines */
  const creaseD = [-142, 124, 162];
  const creases = [];
  for (const d of creaseD) {
    const x0 = xOf(d);
    for (let k = 0; k < 3; k++) {
      const pts = [];
      const off = (k - 1) * 7 + (R() - 0.5) * 4;
      const y0 = 150 + R() * 40;
      const y1 = 640 - R() * 40;
      for (let y = y0; y <= y1; y += 14) pts.push([x0 + off + Math.sin(y * 0.03 + k) * 3 + (R() - 0.5) * 2, y]);
      creases.push({ pts, wid: k === 1 ? 11 : 6, deep: k === 1 });
    }
  }
  // a few soft wrinkles on the limp half's top layer
  for (let k = 0; k < 40; k++) {
    const x = R() * W;
    if (R() > 0.05 + flatAt(x) * 0.9) continue;
    const pts = [];
    const y0 = 260 + R() * 220;
    const len = 36 + R() * 60;
    const tilt = (R() - 0.5) * 0.5;
    for (let q = 0; q <= 5; q++) pts.push([x + tilt * (len * q) / 5 + (R() - 0.5) * 3, y0 + (len * q) / 5]);
    creases.push({ pts, wid: 5 + R() * 4, deep: false });
  }
  const strokePath = (ctx, pts, ox) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0] + ox, pts[0][1]);
    for (let q = 1; q < pts.length; q++) ctx.lineTo(pts[q][0] + ox, pts[q][1]);
    ctx.stroke();
  };
  wrapped(() => {
    for (const s of creases) {
      h.lineCap = "round";
      h.lineJoin = "round";
      h.lineWidth = s.wid;
      h.strokeStyle = s.deep ? "rgba(0,0,0,0.38)" : "rgba(0,0,0,0.22)";
      strokePath(h, s.pts, 0);
      h.lineWidth = s.wid * 0.9;
      h.strokeStyle = "rgba(255,255,255,0.14)";
      strokePath(h, s.pts, s.wid * 1.1);
      c.lineCap = "round";
      c.lineWidth = s.wid * 1.4;
      c.strokeStyle = s.deep ? "rgba(0,0,0,0.4)" : "rgba(0,0,0,0.2)";
      strokePath(c, s.pts, 0);
    }
  });

  /* 4. short fine crazing, only where the rubber bends: at the creases, along the hard folds of the
        limp half's two edges, and across the changeovers. Pale-edged, a few pixels each, never long */
  const bendSpots = [];
  for (const d of creaseD) for (let k = 0; k < 40; k++) bendSpots.push([xOf(d) + (R() - 0.5) * 36, 170 + R() * 480]);
  for (let k = 0; k < 170; k++) {
    const x = R() * W;
    if (R() > flatAt(x) * 0.9 + 0.12) continue;
    const row = R() < 0.5 ? 205 : 614; // outer and inner fold lines
    bendSpots.push([x, row + (R() - 0.5) * 34]);
  }
  for (const d of [-87, 87]) for (let k = 0; k < 40; k++) bendSpots.push([xOf(d) + (R() - 0.5) * 50, 150 + R() * 520]);
  const cracks = [];
  for (const [x, y] of bendSpots) {
    const segs = [];
    let cx = x;
    let cy = y;
    let ang = R() * Math.PI;
    const n = 2 + Math.floor(R() * 3);
    for (let s = 0; s < n; s++) {
      ang += (R() - 0.5) * 1.4;
      const st = 1.5 + R() * 3;
      const nx = cx + Math.cos(ang) * st;
      const ny = cy + Math.sin(ang) * st * 2.2;
      segs.push([cx, cy, nx, ny]);
      cx = nx;
      cy = ny;
    }
    cracks.push(segs);
  }
  wrapped(() => {
    c.lineWidth = 1;
    for (const segs of cracks) {
      c.strokeStyle = "rgba(0,0,0,0.6)";
      c.beginPath();
      for (const [x0, y0, x1, y1] of segs) {
        c.moveTo(x0, y0);
        c.lineTo(x1, y1);
      }
      c.stroke();
      c.strokeStyle = "rgba(120,118,112,0.1)";
      c.beginPath();
      for (const [x0, y0, x1, y1] of segs) {
        c.moveTo(x0 + 1, y0);
        c.lineTo(x1 + 1, y1);
      }
      c.stroke();
    }
  });

  /* 5. moulded seam round the outer equator, a faint flash, worn a little pale in places */
  const seamY = 0.25 * TH;
  const seam = [];
  for (let x = 0; x <= W; x += 6) seam.push([x, seamY + Math.sin(x * 0.05) * 0.8 + (R() - 0.5) * 1.2]);
  h.strokeStyle = "rgba(255,255,255,0.4)";
  h.lineWidth = 3;
  strokePath(h, seam, 0);
  c.strokeStyle = "rgba(0,0,0,0.4)";
  c.lineWidth = 4;
  strokePath(c, seam, 0);
  for (let x = 0; x < W; ) {
    const len = 6 + R() * 30;
    if (R() < 0.4) {
      c.strokeStyle = `rgba(120,118,110,${0.1 + R() * 0.12})`;
      c.lineWidth = 1 + R();
      c.beginPath();
      c.moveTo(x, seamY + (R() - 0.5) * 1.5);
      c.lineTo(x + len, seamY + (R() - 0.5) * 1.5);
      c.stroke();
    }
    x += len + R() * 40;
  }

  /* 6. splice joint across the section, on the fat half */
  const sx = xOf(-47);
  const sp = [];
  for (let y = 0; y <= TH; y += 8) sp.push([sx + Math.sin(y * 0.07) * 1.5 + (R() - 0.5) * 1.5, y]);
  h.strokeStyle = "rgba(255,255,255,0.3)";
  h.lineWidth = 4;
  strokePath(h, sp, 3);
  h.strokeStyle = "rgba(0,0,0,0.45)";
  h.lineWidth = 2;
  strokePath(h, sp, -1);
  c.strokeStyle = "rgba(0,0,0,0.45)";
  c.lineWidth = 2;
  strokePath(c, sp, -1);

  /* 7. patches: buffed rough zone, red rubber disc with a feathered edge, glue ooze */
  const patches = [
    { x: xOf(-30), y: 385, rx: 15, ry: 50, rot: 0.05, peel: false }, // round, on the fat half
    { x: xOf(-130), y: 318, rx: 22, ry: 40, rot: -0.3, peel: true }, // oval, lifting, by a crease
  ];
  const patchWrapped = (p) => {
    for (const dx of [-W, 0, W]) {
      const x = p.x + dx;
      const buff = [];
      for (let k = 0; k < 90; k++) {
        const a = R() * TWO_PI;
        const rr = Math.sqrt(R()) * 1.55;
        buff.push([Math.cos(a) * rr * p.rx, Math.sin(a) * rr * p.ry, R() * Math.PI, 2 + R() * 4, R() < 0.5]);
      }
      c.save();
      h.save();
      for (const ctx of [c, h]) {
        ctx.translate(x, p.y);
        ctx.rotate(p.rot);
      }
      c.fillStyle = "rgba(90,88,82,0.16)";
      c.beginPath();
      c.ellipse(0, 0, p.rx * 1.55, p.ry * 1.55, 0, 0, TWO_PI);
      c.fill();
      for (const [bx, by, ba, bl, lite] of buff) {
        c.strokeStyle = lite ? "rgba(130,126,118,0.2)" : "rgba(0,0,0,0.25)";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(bx, by);
        c.lineTo(bx + Math.cos(ba) * bl * 0.5, by + Math.sin(ba) * bl * 1.5);
        c.stroke();
      }
      c.strokeStyle = "rgba(60,46,32,0.5)";
      c.lineWidth = 4;
      c.beginPath();
      c.ellipse(0, 0, p.rx * 1.12, p.ry * 1.12, 0, 0, TWO_PI);
      c.stroke();
      const g = c.createRadialGradient(0, 0, 0, 0, 0, Math.max(p.rx, p.ry));
      g.addColorStop(0, "#7a231a");
      g.addColorStop(0.75, "#681e17");
      g.addColorStop(1, "#4c150f");
      c.save();
      c.beginPath();
      c.ellipse(0, 0, p.rx, p.ry, 0, 0, TWO_PI);
      c.clip();
      c.fillStyle = g;
      c.fillRect(-p.rx - 2, -p.ry - 2, p.rx * 2 + 4, p.ry * 2 + 4);
      c.fillStyle = "rgba(170,140,120,0.12)";
      c.fillRect(-p.rx, -p.ry, p.rx * 2, p.ry * 0.9);
      c.fillStyle = "rgba(20,12,8,0.3)";
      c.fillRect(-p.rx, p.ry * 0.3, p.rx * 2, p.ry);
      for (let k = 0; k < 140; k++) {
        c.fillStyle = R() < 0.5 ? `rgba(0,0,0,${0.15 + R() * 0.2})` : `rgba(200,180,165,${0.06 + R() * 0.1})`;
        c.fillRect((R() * 2 - 1) * p.rx, (R() * 2 - 1) * p.ry, 1 + R() * 2, 1 + R() * 3);
      }
      c.restore();
      c.lineWidth = 1.6;
      for (let a = 0; a < TWO_PI; a += 0.18) {
        if (R() < 0.5) continue;
        c.strokeStyle = `rgba(190,175,160,${0.2 + R() * 0.25})`;
        c.beginPath();
        c.ellipse(0, 0, p.rx, p.ry, 0, a, a + 0.16);
        c.stroke();
      }
      if (p.peel) {
        c.fillStyle = "rgba(8,6,5,0.75)";
        c.beginPath();
        c.ellipse(0, 0, p.rx * 0.98, p.ry * 0.98, 0, 0.2, 1.3);
        c.ellipse(0, 0, p.rx * 0.8, p.ry * 0.8, 0, 1.3, 0.2, true);
        c.fill();
      }
      h.fillStyle = "rgba(255,255,255,0.2)";
      h.beginPath();
      h.ellipse(0, 0, p.rx, p.ry, 0, 0, TWO_PI);
      h.fill();
      h.strokeStyle = "rgba(255,255,255,0.35)";
      h.lineWidth = 2;
      h.beginPath();
      h.ellipse(0, 0, p.rx, p.ry, 0, 0, TWO_PI);
      h.stroke();
      h.strokeStyle = "rgba(0,0,0,0.3)";
      h.beginPath();
      h.ellipse(0, 0, p.rx * 1.1, p.ry * 1.1, 0, 0, TWO_PI);
      h.stroke();
      c.restore();
      h.restore();
    }
  };
  for (const p of patches) patchWrapped(p);

  /* 8. moulded lettering, 1 mm raised, the rubber's own colour, at real proportions */
  const moulded = (txt, x, y, size) => {
    for (const dx of [-W, 0, W]) {
      for (const [ctx, mode] of [[h, "h"], [c, "c"]]) {
        ctx.save();
        ctx.translate(x + dx, y);
        ctx.scale(1 / ASP, 1);
        ctx.font = `bold ${size}px Arial, Helvetica, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (mode === "h") {
          ctx.fillStyle = "rgba(255,255,255,0.5)";
          ctx.fillText(txt, 0, 0);
        } else {
          ctx.lineWidth = 3;
          ctx.strokeStyle = "rgba(112,110,104,0.28)";
          ctx.strokeText(txt, 0, 0);
          ctx.fillStyle = "rgba(20,19,18,0.9)";
          ctx.fillText(txt, 0, 0);
        }
        ctx.restore();
      }
    }
  };
  moulded("NORVEK  6.15-15  TUBE", xOf(0), 350, 26);
  moulded("BUTYL  MOULD 04", xOf(0), 515, 22);

  /* 9. talc-white smudges: soft finger-smears of powder, most in the creases and near the patches */
  const smears = [];
  const smearAt = (x, y, n) => {
    const ang = (R() - 0.5) * 0.6;
    for (let q = 0; q < n; q++) smears.push({ x: x + q * (9 + R() * 6) * Math.cos(ang), y: y + q * 6 * Math.sin(ang) * ASP * 0.4, rx: 9 + R() * 12, a: 0.05 + R() * 0.09 });
  };
  for (const d of creaseD) for (let k = 0; k < 3; k++) smearAt(xOf(d) + (R() - 0.5) * 50, 260 + R() * 220, 2 + Math.floor(R() * 3));
  for (const p of patches) smearAt(p.x + (R() - 0.5) * 30, p.y + (R() - 0.5) * 80, 3);
  for (let k = 0; k < 10; k++) smearAt(R() * W, 200 + R() * 360, 2 + Math.floor(R() * 3));
  smearAt(xOf(22) - 14, 560, 3); // by the valve's foot
  wrapped(() => {
    for (const s of smears) blob(c, s.x, s.y, s.rx, "214,212,204", s.a, 1.8);
  });

  /* 10. scuffs: short, low, pale on the rubber; a few dark */
  for (let k = 0; k < 90; k++) {
    const lowish = R() < 0.65;
    const x = R() * W;
    const y = lowish ? (R() < 0.5 ? R() * 260 : 640 + R() * 179) : R() * TH;
    const len = 3 + R() * 12;
    const ang = (R() - 0.5) * 1.6;
    const lite = R() < 0.7;
    c.strokeStyle = lite ? `rgba(130,126,118,${0.1 + R() * 0.2})` : `rgba(0,0,0,${0.3 + R() * 0.3})`;
    c.lineWidth = 1 + R();
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len * 0.5);
    c.stroke();
  }
  for (let k = 0; k < 14; k++) blob(c, R() * W, 30 + R() * 50, 30 + R() * 40, "120,116,108", 0.06);

  /* the valve band, rows below the tube */
  const V0 = 826;
  c.fillStyle = "#121110";
  c.fillRect(0, V0, W, 912 - V0);
  c.fillStyle = "#34281f";
  c.fillRect(0, 912, W, 40);
  c.fillStyle = "#9a8638";
  c.fillRect(0, 952, W, H - 952);
  h.fillStyle = "rgb(128,128,128)";
  h.fillRect(0, V0, W, H - V0);
  for (let k = 0; k < 7000; k++) {
    const x = R() * W;
    const y = V0 + R() * (912 - V0);
    const lowness = 1 - (y - V0) / (912 - V0);
    c.fillStyle = R() < 0.5 ? `rgba(130,126,118,${0.04 + R() * 0.1})` : `rgba(0,0,0,${0.15 + R() * 0.25})`;
    c.fillRect(x, y, 1 + R() * 2, 1 + R() * 3);
    if (R() < lowness * 0.5) {
      c.fillStyle = `rgba(80,66,50,${0.1 + R() * 0.2})`;
      c.fillRect(x, y, 1 + R() * 3, 1 + R() * 3);
    }
  }
  for (let k = 0; k < 90; k++) {
    const x = R() * 512;
    const len = 12 + R() * 42;
    const g = c.createLinearGradient(0, 912, 0, 912 - len);
    g.addColorStop(0, `rgba(112,54,22,${0.25 + R() * 0.3})`);
    g.addColorStop(1, "rgba(112,54,22,0)");
    c.fillStyle = g;
    c.fillRect(x, 912 - len, 1 + R() * 3, len);
  }
  for (const [y, w, a] of [[858, 3, 0.4], [878, 2, 0.3], [896, 2, 0.3]]) {
    h.fillStyle = `rgba(255,255,255,${a})`;
    h.fillRect(0, y, W, w);
    c.fillStyle = "rgba(0,0,0,0.3)";
    c.fillRect(0, y + w, W, 1.5);
  }
  // nut: rusted steel, bare at the edges
  for (let k = 0; k < 5200; k++) {
    const x = R() * W;
    const y = 912 + R() * 40;
    const r = R();
    c.fillStyle =
      r < 0.4 ? `rgba(78,40,18,${0.2 + R() * 0.35})` : r < 0.7 ? `rgba(122,66,28,${0.15 + R() * 0.3})` : r < 0.9 ? `rgba(20,14,10,${0.2 + R() * 0.3})` : `rgba(176,96,36,${0.15 + R() * 0.25})`;
    c.fillRect(x, y, 1 + R() * 3, 1 + R() * 3);
  }
  c.fillStyle = "rgba(150,142,126,0.55)";
  for (let x = 0; x < W; x += 6 + R() * 22) c.fillRect(x, 913, 8 + R() * 20, 2);
  for (let x = 0; x < W; x += 6 + R() * 22) c.fillRect(x, 949, 8 + R() * 20, 2);
  for (const y of [926, 934, 942]) {
    h.fillStyle = "rgba(0,0,0,0.3)";
    h.fillRect(0, y, W, 2);
  }
  // brass tip: bright where it is rubbed bare, patina and grime in the threads, a bright band that catches light
  for (let k = 0; k < 3600; k++) {
    const x = R() * W;
    const y = 952 + R() * 72;
    const r = R();
    c.fillStyle =
      r < 0.25 ? `rgba(70,100,80,${0.12 + R() * 0.22})` : r < 0.55 ? `rgba(226,200,110,${0.1 + R() * 0.25})` : r < 0.8 ? `rgba(24,20,14,${0.15 + R() * 0.25})` : `rgba(118,60,26,${0.12 + R() * 0.2})`;
    c.fillRect(x, y, 1 + R() * 3, 1 + R() * 3);
  }
  for (let x = 0; x < 512; x += 64) {
    const g = c.createLinearGradient(x, 0, x + 40, 0);
    g.addColorStop(0, "rgba(255,236,150,0)");
    g.addColorStop(0.5, "rgba(255,236,150,0.45)");
    g.addColorStop(1, "rgba(255,236,150,0)");
    c.fillStyle = g;
    c.fillRect(x, 952, 40, 66);
  }
  for (let y = 962; y < 1016; y += 4) {
    h.fillStyle = "rgba(255,255,255,0.35)";
    h.fillRect(0, y, W, 2);
    c.fillStyle = "rgba(20,16,10,0.3)";
    c.fillRect(0, y + 2, W, 1.5);
  }
  c.fillStyle = "#050403";
  c.fillRect(0, 1019, W, 5);

  /* dust where it collects: the broad hollows of the relief only, never a thin line */
  const hd = h.getImageData(0, 0, W, H);
  const hh = new Float32Array(W * H);
  const R2 = rng(99);
  for (let p = 0; p < W * H; p++) hh[p] = hd.data[p * 4] + (R2() - 0.5) * 5;
  const blur = (src, rx, ry) => {
    const tmp = new Float32Array(W * H);
    const out = new Float32Array(W * H);
    for (let y = 0; y < H; y++) {
      let acc = 0;
      for (let x = -rx; x <= rx; x++) acc += src[y * W + ((x + W) % W)];
      for (let x = 0; x < W; x++) {
        tmp[y * W + x] = acc / (2 * rx + 1);
        acc += src[y * W + ((x + rx + 1) % W)] - src[y * W + ((x - rx + W) % W)];
      }
    }
    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) {
        let acc = 0;
        for (let k = -ry; k <= ry; k++) acc += tmp[Math.min(H - 1, Math.max(0, y + k)) * W + x];
        out[y * W + x] = acc / (2 * ry + 1);
      }
    }
    return out;
  };
  const bl = blur(hh, 7, 14);
  const cd = c.getImageData(0, 0, W, H);
  for (let y = 0; y < TH; y++) {
    const top = Math.max(0, 1 - Math.abs(y - 400) / 260);
    for (let x = 0; x < W; x++) {
      const p = y * W + x;
      const cav = bl[p] - hh[p];
      if (cav > 6) {
        const t = Math.min(1, (cav - 6) / 30) * (0.4 + 0.3 * top);
        const o = p * 4;
        cd.data[o] += (72 - cd.data[o]) * t;
        cd.data[o + 1] += (71 - cd.data[o + 1]) * t;
        cd.data[o + 2] += (67 - cd.data[o + 2]) * t;
      }
    }
  }
  c.putImageData(cd, 0, 0);

  /* normal map from the same relief */
  const RELIEF = 3.0; // mm for 255 levels
  const nCv = mk();
  const nc = nCv.getContext("2d");
  const nd = nc.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const yu = Math.max(0, y - 1);
    const yd = Math.min(H - 1, y + 1);
    const my = y >= V0 ? 0.35 : MMY;
    for (let x = 0; x < W; x++) {
      const xl = (x - 1 + W) % W;
      const xr = (x + 1) % W;
      const gx = ((hh[y * W + xr] - hh[y * W + xl]) / 255 * RELIEF) / (2 * MMX);
      const gy = ((hh[yd * W + x] - hh[yu * W + x]) / 255 * RELIEF) / (2 * my);
      let nx = -gx;
      let ny = gy;
      let nz = 1;
      const l = Math.hypot(nx, ny, nz);
      nx /= l;
      ny /= l;
      nz /= l;
      const o = (y * W + x) * 4;
      nd.data[o] = (nx * 0.5 + 0.5) * 255;
      nd.data[o + 1] = (ny * 0.5 + 0.5) * 255;
      nd.data[o + 2] = (nz * 0.5 + 0.5) * 255;
      nd.data[o + 3] = 255;
    }
  }
  nc.putImageData(nd, 0, 0);
  return { color: cvC, normal: nCv };
}

/* ------------------------------------------------------------------ model */

export default function make() {
  const { color, normal } = paint();
  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.wrapS = THREE.RepeatWrapping;
  const normalMap = new THREE.CanvasTexture(normal);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = 8;
  normalMap.wrapS = THREE.RepeatWrapping;

  // smooth, slightly satin butyl; the valve shares the texture but is a touch glossier for its brass
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(1, 1), roughness: 0.62, metalness: 0.0 });
  const valveMat = new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(1, 1), roughness: 0.42, metalness: 0.3 });

  const tubeGeo = buildTube();
  const valveGeo = buildValve(tubeGeo);
  const tube = new THREE.Mesh(tubeGeo, mat);
  tube.name = "tube";
  const valve = new THREE.Mesh(valveGeo, valveMat);
  valve.name = "valve";

  const group = new THREE.Group();
  group.name = "inner-tube";
  group.add(tube, valve);
  group.scale.setScalar(0.001); // built in millimetres
  return group;
}
