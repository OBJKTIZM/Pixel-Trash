import * as THREE from "three";

// Perfume bottle, as found: a 50 ml faceted glass bottle, 60 x 35 mm, 90 mm tall
// with its spray pump, cap gone. Clear scuffed glass, a little dried scent in the bottom.
// Units: metres. Y up, origin on the ground under the middle, front is +Z.

const S = 512;
// Atlas regions in canvas pixels [x0, y0, x1, y1]
const R_GLASS = [0, 0, 512, 224]; // strip around the body, 173.6 mm wide, 75 mm high
const R_RESIDUE = [0, 224, 256, 368];
const R_METAL = [256, 224, 512, 368];
const R_PLASTIC = [0, 368, 256, 512];
const R_THICK = [256, 368, 512, 512];

const GLASS_H = 0.075;
// body outline: chamfered rectangle, 8 corners from front-left, going round
const BODY = { hw: 0.03, hd: 0.0175, c: 0.007 };

function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

function drawAtlas() {
  const cv = makeCanvas(S, S);
  const g = cv.getContext("2d");
  let seed = 90210;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

  // ---- glass strip ----
  const [gx0, gy0, gx1, gy1] = R_GLASS;
  const GH = gy1 - gy0;
  g.fillStyle = "rgba(208,230,226,0.24)";
  g.fillRect(gx0, gy0, gx1 - gx0, GH);

  // facet positions along the strip, from the body outline
  const { hw, hd, c } = BODY;
  const e = [2 * (hw - c), c * Math.SQRT2, 2 * (hd - c), c * Math.SQRT2];
  const edges = [e[0], e[1], e[2], e[3], e[0], e[1], e[2], e[3]];
  const per = edges.reduce((a, b) => a + b, 0);
  const cum = [0];
  edges.forEach((l, i) => cum.push(cum[i] + l / per));
  // chamfer faces a little darker (thick glass at the corners)
  for (const i of [1, 3, 5, 7]) {
    const x0 = cum[i] * S, x1 = cum[i + 1] * S;
    g.fillStyle = "rgba(120,170,160,0.22)";
    g.fillRect(x0, 0, x1 - x0, GH);
  }
  // bright edge lines between facets
  for (let i = 0; i < 8; i++) {
    const x = cum[i] * S;
    g.fillStyle = "rgba(255,255,255,0.55)";
    g.fillRect(x - 1, 0, 2, GH);
  }
  // bevels: bottom thick glass, shoulder
  let grd = g.createLinearGradient(0, GH, 0, GH - 46);
  grd.addColorStop(0, "rgba(150,195,185,0.55)");
  grd.addColorStop(1, "rgba(150,195,185,0.0)");
  g.fillStyle = grd;
  g.fillRect(0, GH - 46, S, 46);
  g.fillStyle = "rgba(255,255,255,0.5)";
  g.fillRect(0, GH - 9, S, 2); // bottom bevel line
  g.fillRect(0, GH - 0.0585 * (GH / GLASS_H) - 1, S, 2); // shoulder line
  g.fillStyle = "rgba(255,255,255,0.4)";
  g.fillRect(0, GH - 0.0620 * (GH / GLASS_H) - 1, S, 2);

  // dried scent film high on the glass, with a tide line
  g.save();
  g.beginPath();
  g.moveTo(0, GH);
  const tide = GH - 27;
  for (let x = 0; x <= S; x += 8) {
    g.lineTo(x, tide + Math.sin(x * 0.05) * 3 + (rnd() - 0.5) * 2);
  }
  g.lineTo(S, GH);
  g.closePath();
  g.fillStyle = "rgba(120,78,30,0.34)";
  g.fill();
  g.strokeStyle = "rgba(95,60,20,0.5)";
  g.lineWidth = 1.5;
  g.stroke();
  g.restore();

  // scuffs: fine pale scratches, mostly sideways, more at the corners and base
  for (let i = 0; i < 110; i++) {
    const x = rnd() * S;
    const y = GH * (0.15 + 0.85 * Math.pow(rnd(), 0.7));
    const len = 3 + rnd() * 15;
    const a = (rnd() - 0.5) * 1.1 + (rnd() < 0.3 ? Math.PI / 2 : 0);
    g.strokeStyle = `rgba(255,255,255,${0.2 + rnd() * 0.35})`;
    g.lineWidth = 0.6 + rnd() * 0.6;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    g.stroke();
  }
  // hazy worn patches and grime
  for (let i = 0; i < 26; i++) {
    const x = rnd() * S, y = rnd() * GH, r = 6 + rnd() * 18;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    const dirty = rnd() < 0.4;
    rg.addColorStop(0, dirty ? "rgba(90,70,40,0.22)" : "rgba(240,248,246,0.28)");
    rg.addColorStop(1, "rgba(240,248,246,0)");
    g.fillStyle = rg;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  // printed label on the front face, scuffed
  const pc = makeCanvas(150, 224);
  const p = pc.getContext("2d");
  const fw = cum[1] * S; // front face width in px
  const cx = fw / 2, cy = GH - 0.032 * (GH / GLASS_H);
  p.strokeStyle = "rgba(246,244,236,0.92)";
  p.lineWidth = 1.5;
  p.strokeRect(cx - 50, cy - 36, 100, 72);
  p.strokeRect(cx - 46, cy - 32, 92, 64);
  p.fillStyle = "rgba(246,244,236,0.95)";
  p.textAlign = "center";
  p.font = "bold 19px Georgia, 'Times New Roman', serif";
  p.fillText("VESPER", cx, cy - 6);
  p.font = "8px Georgia, serif";
  p.fillText("EAU DE PARFUM", cx, cy + 9);
  p.fillRect(cx - 20, cy + 14, 40, 1);
  p.font = "9px Georgia, serif";
  p.fillText("50 ml", cx, cy + 26);
  // scuff the print away in streaks and flecks
  p.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 70; i++) {
    const x = rnd() * 150, y = cy - 40 + rnd() * 80, len = 3 + rnd() * 16;
    p.strokeStyle = `rgba(0,0,0,${0.5 + rnd() * 0.5})`;
    p.lineWidth = 0.8 + rnd() * 1.8;
    const a = (rnd() - 0.5) * 1.4;
    p.beginPath();
    p.moveTo(x, y);
    p.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    p.stroke();
  }
  g.drawImage(pc, 0, 0);

  // ---- dried scent residue ----
  let [x0, y0, x1, y1] = R_RESIDUE;
  g.fillStyle = "rgb(112,70,28)";
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let i = 0; i < 60; i++) {
    const x = x0 + rnd() * 256, y = y0 + rnd() * 144, r = 6 + rnd() * 20;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    const dark = rnd() < 0.5;
    rg.addColorStop(0, dark ? "rgba(60,32,10,0.5)" : "rgba(175,125,60,0.45)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rg;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  g.strokeStyle = "rgba(40,20,5,0.7)";
  g.lineWidth = 1.2;
  for (let i = 0; i < 40; i++) {
    let x = x0 + rnd() * 256, y = y0 + rnd() * 144;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      x += (rnd() - 0.5) * 24;
      y += (rnd() - 0.5) * 24;
      g.lineTo(x, y);
    }
    g.stroke();
  }

  // ---- metal ferrule ----
  [x0, y0, x1, y1] = R_METAL;
  g.fillStyle = "rgb(176,176,172)";
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let i = 0; i < 90; i++) {
    const y = y0 + rnd() * 144;
    g.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.18)" : "rgba(60,60,60,0.18)";
    g.fillRect(x0, y, 256, 1 + rnd() * 2);
  }
  for (let i = 0; i < 30; i++) {
    const x = x0 + rnd() * 256, y = y0 + rnd() * 144, r = 5 + rnd() * 14;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, "rgba(70,60,40,0.45)");
    rg.addColorStop(1, "rgba(70,60,40,0)");
    g.fillStyle = rg;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  // ---- black plastic head ----
  [x0, y0, x1, y1] = R_PLASTIC;
  g.fillStyle = "rgb(34,34,36)";
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let i = 0; i < 90; i++) {
    const x = x0 + rnd() * 256, y = y0 + rnd() * 144, len = 3 + rnd() * 14;
    const a = rnd() * Math.PI;
    g.strokeStyle = `rgba(150,150,150,${0.15 + rnd() * 0.3})`;
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    g.stroke();
  }

  // ---- thick glass (base slab, dip tube) ----
  [x0, y0, x1, y1] = R_THICK;
  g.fillStyle = "rgba(170,205,195,0.5)";
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let i = 0; i < 60; i++) {
    const x = x0 + rnd() * 256, y = y0 + rnd() * 144, len = 4 + rnd() * 20;
    g.strokeStyle = `rgba(255,255,255,${0.2 + rnd() * 0.4})`;
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + len, y + (rnd() - 0.5) * 6);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// map local (lu, lv in 0..1, lv up) to atlas uv
function uvIn(region, lu, lv) {
  const [x0, y0, x1, y1] = region;
  const ix = 2, iy = 2;
  const px = x0 + ix + lu * (x1 - x0 - 2 * ix);
  const py = y0 + iy + (1 - lv) * (y1 - y0 - 2 * iy);
  return [px / S, 1 - py / S];
}

class Mesh {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.uv = [];
    this.idx = [];
  }
  vert(p, n, uv) {
    this.pos.push(p[0], p[1], p[2]);
    this.nor.push(n[0], n[1], n[2]);
    this.uv.push(uv[0], uv[1]);
    return this.pos.length / 3 - 1;
  }
  // flat quad a,b,c,d counter-clockwise seen from outside
  quad(a, b, c, d, uvs) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), C = new THREE.Vector3(...c);
    const n = B.clone().sub(A).cross(C.clone().sub(A)).normalize().toArray();
    const i = this.vert(a, n, uvs[0]);
    this.vert(b, n, uvs[1]);
    this.vert(c, n, uvs[2]);
    this.vert(d, n, uvs[3]);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  tri(a, b, c, uvs) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), C = new THREE.Vector3(...c);
    const n = B.clone().sub(A).cross(C.clone().sub(A)).normalize().toArray();
    const i = this.vert(a, n, uvs[0]);
    this.vert(b, n, uvs[1]);
    this.vert(c, n, uvs[2]);
    this.idx.push(i, i + 1, i + 2);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    return g;
  }
}

function outline(hw, hd, c) {
  return [
    [-(hw - c), hd],
    [hw - c, hd],
    [hw, hd - c],
    [hw, -(hd - c)],
    [hw - c, -hd],
    [-(hw - c), -hd],
    [-hw, -(hd - c)],
    [-hw, hd - c],
  ];
}

// loft of chamfered-rectangle rings; u runs round the body, v up the glass strip
function loft(m, rings, region, vScale, capTop, capBottom, uFrac) {
  const pts = rings.map((r) => outline(r.hw, r.hd, r.c).map((p) => [p[0], r.y, p[1]]));
  for (let k = 0; k < rings.length - 1; k++) {
    const va = rings[k].y / vScale, vb = rings[k + 1].y / vScale;
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      const u0 = uFrac[i], u1 = uFrac[i + 1];
      m.quad(
        pts[k][i], pts[k][j], pts[k + 1][j], pts[k + 1][i],
        [uvIn(region, u0, va), uvIn(region, u1, va), uvIn(region, u1, vb), uvIn(region, u0, vb)]
      );
    }
  }
  const fan = (ring, up, y) => {
    const t = pts[ring];
    for (let i = 1; i < 7; i++) {
      const uv = (p) => uvIn(region, 0.5 + p[0] / 0.08, 0.5 + p[2] / 0.08);
      if (up) m.tri(t[0], t[i], t[i + 1], [uv(t[0]), uv(t[i]), uv(t[i + 1])]);
      else m.tri(t[0], t[i + 1], t[i], [uv(t[0]), uv(t[i + 1]), uv(t[i])]);
    }
  };
  if (capTop) fan(rings.length - 1, true);
  if (capBottom) fan(0, false);
}

// smooth lathe from a profile of [radius, y]; a radius of 0 closes the top as a fan
function lathe(profile, n, region) {
  const m = new Mesh();
  const nrm = [];
  // profile normals (outward, in the r-y plane)
  for (let i = 0; i < profile.length; i++) {
    const a = profile[Math.max(0, i - 1)], b = profile[Math.min(profile.length - 1, i + 1)];
    const dr = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dr, dy) || 1;
    nrm.push([dy / l, -dr / l]);
  }
  const rowIdx = [];
  for (let i = 0; i < profile.length; i++) {
    const row = [];
    for (let k = 0; k <= n; k++) {
      const t = (k / n) * Math.PI * 2;
      const ct = Math.cos(t), st = Math.sin(t);
      const r = profile[i][0];
      row.push(
        m.vert(
          [r * st, profile[i][1], r * ct],
          [nrm[i][0] * st, nrm[i][1], nrm[i][0] * ct],
          uvIn(region, k / n, i / (profile.length - 1))
        )
      );
    }
    rowIdx.push(row);
  }
  for (let i = 0; i < profile.length - 1; i++) {
    for (let k = 0; k < n; k++) {
      const a = rowIdx[i][k], b = rowIdx[i][k + 1], c = rowIdx[i + 1][k + 1], d = rowIdx[i + 1][k];
      // angle runs from +Z toward +X; going up the profile this winding faces outward
      if (profile[i][0] > 0 && profile[i + 1][0] > 0) m.idx.push(a, b, c, a, c, d);
      else if (profile[i + 1][0] === 0) m.idx.push(a, b, d);
      else m.idx.push(a, d, c);
    }
  }
  return m.geometry();
}

function tube(m, p0, p1, r0, r1, n, region) {
  const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1);
  const d = b.clone().sub(a).normalize();
  const u = new THREE.Vector3(0, 0, 1).cross(d).normalize();
  const v = d.clone().cross(u);
  const ring = (c, r, k) => {
    const t = (k / n) * Math.PI * 2;
    return c.clone().addScaledVector(u, Math.cos(t) * r).addScaledVector(v, Math.sin(t) * r);
  };
  for (let k = 0; k < n; k++) {
    const A = ring(a, r0, k), B = ring(a, r0, k + 1), C = ring(b, r1, k + 1), D = ring(b, r1, k);
    const f = (lu, lv) => uvIn(region, lu, lv);
    m.quad(A.toArray(), B.toArray(), C.toArray(), D.toArray(), [f(0.1, 0.1), f(0.2, 0.1), f(0.2, 0.9), f(0.1, 0.9)]);
  }
}

export default function make() {
  const tex = drawAtlas();
  const group = new THREE.Group();
  group.name = "perfume-bottle";

  const glassMat = new THREE.MeshStandardMaterial({
    map: tex, color: 0xffffff, roughness: 0.08, metalness: 0.0,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const thickMat = new THREE.MeshStandardMaterial({
    map: tex, color: 0xffffff, roughness: 0.1, metalness: 0.0,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const residueMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.0 });
  const metalMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.38, metalness: 0.55 });
  const plasticMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.0 });

  // u fractions round the body outline
  const { hw, hd, c } = BODY;
  const e = [2 * (hw - c), c * Math.SQRT2, 2 * (hd - c), c * Math.SQRT2];
  const edges = [...e, ...e];
  const per = edges.reduce((a, b) => a + b, 0);
  const uFrac = [0];
  edges.forEach((l, i) => uFrac.push(uFrac[i] + l / per));
  uFrac[8] = 1;

  // ---- glass shell ----
  const shell = new Mesh();
  loft(
    shell,
    [
      { y: 0.0, hw: 0.0285, hd: 0.016, c: 0.0065 },
      { y: 0.003, hw: 0.03, hd: 0.0175, c: 0.007 },
      { y: 0.056, hw: 0.03, hd: 0.0175, c: 0.007 },
      { y: 0.0585, hw: 0.0285, hd: 0.0165, c: 0.0065 },
      { y: 0.062, hw: 0.015, hd: 0.01, c: 0.004 },
      { y: 0.064, hw: 0.0095, hd: 0.0095, c: 0.003 },
      { y: 0.0705, hw: 0.0095, hd: 0.0095, c: 0.003 },
    ],
    R_GLASS, GLASS_H, false, true, uFrac
  );
  const shellMesh = new THREE.Mesh(shell.geometry(), glassMat);
  shellMesh.name = "glass";
  shellMesh.renderOrder = 3;
  group.add(shellMesh);

  // ---- thick glass base slab inside ----
  const slab = new Mesh();
  loft(
    slab,
    [
      { y: 0.0035, hw: 0.0262, hd: 0.0137, c: 0.0055 },
      { y: 0.0135, hw: 0.0262, hd: 0.0137, c: 0.0055 },
    ],
    R_THICK, 0.0135, true, false, uFrac
  );
  const slabMesh = new THREE.Mesh(slab.geometry(), thickMat);
  slabMesh.name = "glass-base";
  slabMesh.renderOrder = 2;
  group.add(slabMesh);

  // ---- dried scent on the slab ----
  const res = new Mesh();
  const N = 12;
  const blob = (y, sx, sz, k) => {
    const out = [];
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2;
      const w = 1 + 0.16 * Math.sin(t * 3 + k) + 0.1 * Math.sin(t * 5 + 2 * k);
      out.push([Math.sin(t) * sx * w + 0.002, y, Math.cos(t) * sz * w - 0.001]);
    }
    return out;
  };
  const r0 = blob(0.0134, 0.0215, 0.0105, 0.4);
  const r1 = blob(0.0152, 0.0185, 0.0085, 0.4);
  const ruv = (p) => uvIn(R_RESIDUE, 0.5 + p[0] / 0.05, 0.5 + p[2] / 0.03);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    res.quad(r0[j], r0[i], r1[i], r1[j], [ruv(r0[j]), ruv(r0[i]), ruv(r1[i]), ruv(r1[j])]);
    res.tri([0.002, 0.0152, -0.001], r1[j], r1[i], [ruv([0.002, 0, -0.001]), ruv(r1[j]), ruv(r1[i])]);
  }
  const resMesh = new THREE.Mesh(res.geometry(), residueMat);
  resMesh.name = "dried-scent";
  group.add(resMesh);

  // ---- dip tube ----
  const dip = new Mesh();
  tube(dip, [0, 0.069, 0], [0.0075, 0.0158, -0.0035], 0.0012, 0.0011, 6, R_THICK);
  const dipMesh = new THREE.Mesh(dip.geometry(), thickMat);
  dipMesh.name = "dip-tube";
  dipMesh.renderOrder = 2;
  group.add(dipMesh);

  // ---- crimped metal ferrule ----
  const ferrule = lathe(
    [
      [0.0102, 0.067],
      [0.0102, 0.0702],
      [0.009, 0.0702],
      [0.009, 0.0785],
      [0.0078, 0.0795],
      [0.004, 0.0795],
    ],
    12, R_METAL
  );
  const ferruleMesh = new THREE.Mesh(ferrule.clone(), metalMat);
  ferruleMesh.name = "ferrule";
  group.add(ferruleMesh);

  // ---- stem and plastic spray head ----
  const stem = lathe([[0.003, 0.0795], [0.003, 0.0816]], 8, R_METAL);
  const stemMesh = new THREE.Mesh(stem, metalMat);
  stemMesh.name = "stem";
  group.add(stemMesh);

  const head = lathe(
    [
      [0.006, 0.0812],
      [0.0069, 0.0832],
      [0.0069, 0.0886],
      [0.0056, 0.09],
      [0, 0.09],
    ],
    10, R_PLASTIC
  );
  const headMesh = new THREE.Mesh(head, plasticMat);
  headMesh.name = "spray-head";
  group.add(headMesh);

  // nozzle block on the front of the head, facing +Z
  const nz = new Mesh();
  const f = (lu, lv) => uvIn(R_PLASTIC, lu, lv);
  const bx = 0.0022, y0 = 0.0846, y1 = 0.0874, z0 = 0.0058, z1 = 0.0086;
  const q = (a, b, cc, d) => nz.quad(a, b, cc, d, [f(0.1, 0.1), f(0.3, 0.1), f(0.3, 0.3), f(0.1, 0.3)]);
  q([-bx, y0, z1], [bx, y0, z1], [bx, y1, z1], [-bx, y1, z1]); // front
  q([bx, y0, z1], [bx, y0, z0], [bx, y1, z0], [bx, y1, z1]); // right
  q([-bx, y0, z0], [-bx, y0, z1], [-bx, y1, z1], [-bx, y1, z0]); // left
  q([-bx, y1, z1], [bx, y1, z1], [bx, y1, z0], [-bx, y1, z0]); // top
  q([-bx, y0, z0], [bx, y0, z0], [bx, y0, z1], [-bx, y0, z1]); // bottom
  const nozzleMesh = new THREE.Mesh(nz.geometry(), plasticMat);
  nozzleMesh.name = "nozzle";
  group.add(nozzleMesh);

  return group;
}
