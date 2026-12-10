import * as THREE from "three";

// Parts bin: 280 deep (Z, front +Z), 150 wide (X), 130 tall (Y). Sides slope down from a tall back to a low front that sweeps out into a scoop lip.
const T = 512;
const R = {
  outer: { x: 0, y: 0, w: 512, h: 192 },
  inner: { x: 0, y: 192, w: 512, h: 192 },
  scoop: { x: 0, y: 384, w: 256, h: 128 },
  label: { x: 256, y: 384, w: 128, h: 48 },
};
function uvOf(r, s, t) {
  return [(r.x + 2 + s * (r.w - 4)) / T, 1 - (r.y + r.h - 2 - t * (r.h - 4)) / T];
}

function rnd(seed) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = T;
  const g = c.getContext("2d");
  const rand = rnd(7);
  g.fillStyle = "#4d6a86";
  g.fillRect(0, 0, T, T);

  function dabs(r, n, cols, size, alpha) {
    g.save();
    g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
    for (let i = 0; i < n; i++) {
      g.globalAlpha = alpha * (0.4 + rand() * 0.6);
      g.fillStyle = cols[(rand() * cols.length) | 0];
      const s = size * (0.3 + rand());
      g.fillRect(r.x + rand() * r.w, r.y + rand() * r.h, s * (1 + rand() * 3), s);
    }
    g.restore();
  }
  function fade(r, a, b) { // vertical gradient
    const gr = g.createLinearGradient(0, r.y, 0, r.y + r.h);
    gr.addColorStop(0, a); gr.addColorStop(1, b);
    g.fillStyle = gr; g.fillRect(r.x, r.y, r.w, r.h);
  }
  function edgeWear(r, col) {
    g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
    g.strokeStyle = col; g.globalAlpha = 0.5; g.lineWidth = 6;
    g.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    g.restore();
  }

  // outside: sun-faded blue plastic
  fade(R.outer, "#6e8aa3", "#4a6682");
  dabs(R.outer, 700, ["#8aa1b5", "#3c566f", "#a7b8c6", "#56728c"], 3, 0.22);
  dabs(R.outer, 40, ["#d5dde3"], 2, 0.5); // scuffs
  edgeWear(R.outer, "#b9c7d2");
  // inside: darker, grimy, heavier at the bottom
  fade(R.inner, "#3f566d", "#2a3a4a");
  dabs(R.inner, 700, ["#2a3a49", "#4e667c", "#32465a"], 3, 0.25);
  g.save(); g.beginPath(); g.rect(R.inner.x, R.inner.y, R.inner.w, R.inner.h); g.clip();
  // settled dust and grit: soft grey-brown, heaviest along the bottom edge and the corners
  const soft = (x, y, r, col, al) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.globalAlpha = al; g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  const ib = R.inner.y + R.inner.h;
  for (let i = 0; i < 90; i++) soft(R.inner.x + rand() * R.inner.w, ib - rand() * rand() * 70, 30 + rand() * 40, i % 2 ? "#6f685c" : "#5a5448", 0.16);
  for (let i = 0; i < 14; i++) soft(R.inner.x + (i % 2 ? rand() * 30 : R.inner.w - rand() * 30), ib - rand() * 90, 40, "#625b4f", 0.14);
  const g2 = g.createLinearGradient(0, ib - 40, 0, ib);
  g2.addColorStop(0, "rgba(98,90,76,0)"); g2.addColorStop(1, "rgba(98,90,76,0.35)");
  g.globalAlpha = 1; g.fillStyle = g2; g.fillRect(R.inner.x, ib - 40, R.inner.w, 40);
  for (let i = 0; i < 500; i++) { // grit
    g.globalAlpha = 0.25; g.fillStyle = i % 2 ? "#8a8272" : "#3a352c";
    g.fillRect(R.inner.x + rand() * R.inner.w, ib - rand() * rand() * 80, 1 + rand() * 2, 1 + rand() * 2);
  }
  g.restore();
  // scoop outside, with the cracked lip near the top of its strip
  fade(R.scoop, "#4a6682", "#6e8aa3");
  dabs(R.scoop, 500, ["#8aa1b5", "#3c566f", "#a7b8c6"], 3, 0.22);
  dabs(R.scoop, 30, ["#d5dde3"], 2, 0.5);
  edgeWear(R.scoop, "#b9c7d2");
  g.save(); g.beginPath(); g.rect(R.scoop.x, R.scoop.y, R.scoop.w, R.scoop.h); g.clip();
  g.strokeStyle = "#141d27"; g.lineWidth = 4; g.globalAlpha = 0.95;
  g.beginPath();
  let cx = R.scoop.x + 190, cy = R.scoop.y + 1;
  g.moveTo(cx, cy);
  for (let i = 0; i < 9; i++) { cx += (rand() - 0.5) * 7; cy += 5 + rand() * 3; g.lineTo(cx, cy); }
  g.stroke();
  g.strokeStyle = "#d8e1e8"; g.globalAlpha = 0.7; g.lineWidth = 2;
  g.translate(4, 0); g.stroke();
  g.restore();
  // empty label holder: pale rim, dark empty slot
  g.fillStyle = "#7e97ab"; g.fillRect(R.label.x, R.label.y, R.label.w, R.label.h);
  g.fillStyle = "#a9bac7"; g.fillRect(R.label.x + 3, R.label.y + 3, R.label.w - 6, R.label.h - 6);
  g.fillStyle = "#2b3947"; g.fillRect(R.label.x + 9, R.label.y + 9, R.label.w - 18, R.label.h - 18);
  g.fillStyle = "#1f2b36"; g.fillRect(R.label.x + 9, R.label.y + 9, R.label.w - 18, 5);
  dabs(R.label, 80, ["#6b665a"], 2, 0.25);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const pos = [], uv = [];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
  // add a triangle, flipped if it faces against the hint
  function tri(p, q, r, uvp, uvq, uvr, hint) {
    A.copy(q).sub(p); B.copy(r).sub(p); N.crossVectors(A, B);
    if (N.dot(hint) < 0) { [q, r] = [r, q]; [uvq, uvr] = [uvr, uvq]; }
    for (const [v, u] of [[p, uvp], [q, uvq], [r, uvr]]) { pos.push(v.x, v.y, v.z); uv.push(u[0], u[1]); }
  }
  function quad(p0, p1, p2, p3, u0, u1, u2, u3, hint) {
    tri(p0, p1, p2, u0, u1, u2, hint);
    tri(p0, p2, p3, u0, u2, u3, hint);
  }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // extrude a (z,y) polygon along x from x0 to x1; outerSign says which face is the outside
  function extrude(poly, x0, x1, outerSign, rOut, rIn, mapOut, mapIn) {
    const idx = THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(p[0], p[1])), []);
    const mk = (x, p) => V(x, p[1], p[0]);
    for (const [x, sgn, r, mp] of [[x0, -1, null, null], [x1, 1, null, null]]) {
      const isOuter = sgn === outerSign;
      const rr = isOuter ? rOut : rIn, mf = isOuter ? mapOut : mapIn;
      for (const t of idx) {
        const ps = t.map(i => mk(x, poly[i]));
        const us = t.map(i => mf(poly[i][0], poly[i][1], rr));
        tri(ps[0], ps[1], ps[2], us[0], us[1], us[2], V(sgn, 0, 0));
      }
    }
    let cz = 0, cy = 0;
    poly.forEach(p => { cz += p[0]; cy += p[1]; });
    cz /= poly.length; cy /= poly.length;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const u = mapOut(a[0], a[1], rOut), w = mapOut(b[0], b[1], rOut);
      quad(mk(x0, a), mk(x0, b), mk(x1, b), mk(x1, a), u, w, w, u,
        V(0, (a[1] + b[1]) / 2 - cy, (a[0] + b[0]) / 2 - cz));
    }
  }
  const mapSide = (z, y, r) => uvOf(r, (z + 0.13) / 0.27, y / 0.13);

  // --- side walls: top edge slopes down from the tall back to the low front; bottom follows the scoop curve ---
  const side = [
    [-0.130, 0], [0.060, 0], [0.100, 0.008], [0.125, 0.022], [0.135, 0.040], [0.140, 0.060],
    [0.126, 0.066], [0.070, 0.074], [0.000, 0.098], [-0.070, 0.118], [-0.130, 0.126],
  ];
  const XW = 0.075, TW = 0.003;
  extrude(side, XW - TW, XW, 1, R.outer, R.inner, mapSide, mapSide);
  extrude(side, -XW, -XW + TW, -1, R.outer, R.inner, mapSide, mapSide);

  // --- back wall (tall) ---
  const bx = XW - TW;
  const zb0 = -0.130, zb1 = -0.127, hb = 0.126;
  const corners = (z) => [V(-bx, 0, z), V(bx, 0, z), V(bx, hb, z), V(-bx, hb, z)];
  const co = corners(zb0), ci = corners(zb1);
  const uvq = (r) => [uvOf(r, 0, 0), uvOf(r, 1, 0), uvOf(r, 1, 1), uvOf(r, 0, 1)];
  quad(...co, ...uvq(R.outer), V(0, 0, -1));
  quad(...ci, ...uvq(R.inner), V(0, 0, 1));
  quad(co[3], co[2], ci[2], ci[3], uvOf(R.outer, 0, 0.98), uvOf(R.outer, 1, 0.98), uvOf(R.outer, 1, 1), uvOf(R.outer, 0, 1), V(0, 1, 0));

  // --- floor and scoop: one ribbon from the back, along the floor, up the sweep to the lip ---
  const outer = [[-0.130, 0], [0.060, 0], [0.100, 0.008], [0.125, 0.022], [0.135, 0.040], [0.140, 0.060]];
  const inner = [[-0.127, 0.003], [0.060, 0.003], [0.097, 0.011], [0.120, 0.025], [0.129, 0.041], [0.133, 0.060]];
  const len = [0];
  for (let i = 1; i < outer.length; i++) len.push(len[i - 1] + Math.hypot(outer[i][0] - outer[i - 1][0], outer[i][1] - outer[i - 1][1]));
  const L = len[len.length - 1];
  const xs = [-bx, bx];
  const fs = len[2]; // the front (scoop) part of the ribbon starts here
  for (let i = 0; i < outer.length - 1; i++) {
    const o0 = outer[i], o1 = outer[i + 1], i0 = inner[i], i1 = inner[i + 1];
    const front = i >= 2;
    const ra = front ? R.scoop : R.outer;
    const ta = front ? (len[i] - fs) / (L - fs) : len[i] / fs * 0.1;
    const tb = front ? (len[i + 1] - fs) / (L - fs) : len[i + 1] / fs * 0.1;
    quad(V(xs[0], o0[1], o0[0]), V(xs[1], o0[1], o0[0]), V(xs[1], o1[1], o1[0]), V(xs[0], o1[1], o1[0]),
      uvOf(ra, 0, ta), uvOf(ra, 1, ta), uvOf(ra, 1, tb), uvOf(ra, 0, tb), V(0, -0.04, 0.07));
    const t0 = len[i] / L * 0.4, t1 = len[i + 1] / L * 0.4;
    quad(V(xs[0], i0[1], i0[0]), V(xs[1], i0[1], i0[0]), V(xs[1], i1[1], i1[0]), V(xs[0], i1[1], i1[0]),
      uvOf(R.inner, 0, t0), uvOf(R.inner, 1, t0), uvOf(R.inner, 1, t1), uvOf(R.inner, 0, t1), V(0, 0.04, -0.07));
  }
  // lip's rolled top edge
  const eo = outer[5], ei = inner[5];
  quad(V(xs[0], eo[1], eo[0]), V(xs[1], eo[1], eo[0]), V(xs[1], ei[1], ei[0]), V(xs[0], ei[1], ei[0]),
    uvOf(R.scoop, 0, 0.97), uvOf(R.scoop, 1, 0.97), uvOf(R.scoop, 1, 1), uvOf(R.scoop, 0, 1), V(0, 1, 0.2));

  // --- label holder: a slightly proud plate on the front wall, empty ---
  {
    const d = outer[3], e = outer[5];
    const ty = V(0, e[1] - d[1], e[0] - d[0]).normalize();
    const nz = V(0, -ty.z, ty.y); // outward normal
    const mid = V(0, (d[1] + e[1]) / 2, (d[0] + e[0]) / 2).addScaledVector(nz, 0.0015).addScaledVector(ty, -0.002);
    const hw = 0.030, hh = 0.016, th = 0.0015;
    const P = (sx, sy, s) => mid.clone().add(V(sx * hw, 0, 0)).addScaledVector(ty, sy * hh).addScaledVector(nz, s * th);
    const f = [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)];
    const b = [P(-1, -1, -1), P(1, -1, -1), P(1, 1, -1), P(-1, 1, -1)];
    quad(...f, ...uvq(R.label), nz);
    const edge = [uvOf(R.outer, 0.1, 0.1), uvOf(R.outer, 0.2, 0.1), uvOf(R.outer, 0.2, 0.2), uvOf(R.outer, 0.1, 0.2)];
    quad(b[0], b[1], f[1], f[0], ...edge, ty.clone().multiplyScalar(-1));
    quad(b[3], b[2], f[2], f[3], ...edge, ty);
    quad(b[0], b[3], f[3], f[0], ...edge, V(-1, 0, 0));
    quad(b[1], b[2], f[2], f[1], ...edge, V(1, 0, 0));
  }

  // --- hanging hook on top of the back: a plate over the top, then a tab down behind ---
  const hook = [[-0.127, 0.126], [-0.127, 0.130], [-0.140, 0.130], [-0.140, 0.102], [-0.135, 0.102], [-0.135, 0.126]];
  extrude(hook, -0.04, 0.04, 1, R.outer, R.outer, mapSide, mapSide);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.7, metalness: 0.0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "parts bin";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
