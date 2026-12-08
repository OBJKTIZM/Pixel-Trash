import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

// Lint clump, take 2: a ~4.5 cm dryer-trap wad of blue-grey felt. A soft, smooth-shaded
// lumpy body (48 tris) is layered with 8 broad fluff cards (4 tris each) whose ragged,
// fibre-fringed edges come from an alpha-tested patch in the same 128 px texture,
// plus one muted red thread end caught in it.
export default function make() {
  let seed = 23;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ---- texture 128 px: felt tile (left, 80 px wide), fluff patches (right, 2 x 48x48), thread (right bottom)
  const S = 128, F = 80;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  g.fillStyle = "#666a73";
  g.fillRect(0, 0, F, S);
  for (let i = 0; i < 60; i++) {
    const x = rnd() * F, y = rnd() * S, r = 4 + rnd() * 9;
    const v = 100 + (rnd() * 55) | 0;
    g.fillStyle = `rgba(${v},${v + 2},${v + 9},0.15)`;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  const fibre = (x, y, a, l, col, w, alpha) => {
    g.strokeStyle = col; g.lineWidth = w; g.globalAlpha = alpha;
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a + 1.2) * l * 0.5, y + Math.sin(a + 1.2) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  };
  const grey = (lo, hi) => { const v = (lo + rnd() * (hi - lo)) | 0; return `rgb(${v},${v + 2},${v + 9})`; };
  for (let i = 0; i < 900; i++) fibre(rnd() * F, rnd() * S, rnd() * 6.28, 4 + rnd() * 9, grey(95, 185), 0.5 + rnd() * 0.5, 0.35);
  const cols = ["#3d5a96", "#8f3a35", "#c9b48c", "#25262b"];
  for (let i = 0; i < 14; i++) fibre(rnd() * F, rnd() * S, rnd() * 6.28, 5 + rnd() * 7, cols[i % 4], 0.8, 0.5);
  g.globalAlpha = 1;

  // fluff patches: dense core at the base, fibres fanning up and out, ragged fringe
  const patch = (px, py, w, h) => {
    g.save();
    g.beginPath(); g.rect(px, py, w, h); g.clip();
    const bx = px + w / 2, by = py + h;
    g.fillStyle = "#70747d"; g.globalAlpha = 1;
    g.beginPath(); g.ellipse(bx, by - h * 0.28, w * 0.34, h * 0.3, 0, 0, 7); g.fill();
    for (let i = 0; i < 150; i++) {
      const sx = bx + (rnd() - 0.5) * w * 0.7, sy = by - rnd() * h * 0.35;
      const a = -Math.PI / 2 + (rnd() - 0.5) * 2.6;
      const l = h * (0.3 + rnd() * 0.45);
      fibre(sx, sy, a, l, grey(78, 150), 1.0 + rnd() * 0.9, 1);
    }
    g.restore();
  };
  patch(F, 0, 48, 48);
  patch(F, 48, 48, 48);
  g.globalAlpha = 1;
  g.fillStyle = "#561f1e"; g.fillRect(F, 96, 48, 32);   // thread strip
  g.strokeStyle = "#6f302c"; g.lineWidth = 2;
  for (let k = -6; k < 16; k++) { g.beginPath(); g.moveTo(F + k * 4, 96); g.lineTo(F + k * 4 + 16, 128); g.stroke(); }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 });

  // ---- body: 8x3 sphere (32 tris), flat base, ragged, smooth normals
  const rx = 0.0145, ry = 0.0105, rz = 0.0115;
  let geo = new THREE.SphereGeometry(1, 8, 3);
  geo.deleteAttribute("normal"); geo.deleteAttribute("uv");
  geo = mergeVertices(geo, 1e-4);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 1 + (rnd() * 2 - 1) * 0.22;
    const nx = p.getX(i) * rx * k + (rnd() - 0.5) * 0.003;
    let ny = p.getY(i) * ry * (k * 0.5 + 0.5) + ry * 0.55;
    if (p.getY(i) > 0.9) ny = ry * 1.55;
    const nz = p.getZ(i) * rz * k + (rnd() - 0.5) * 0.003;
    if (ny < 0.002) ny = 0.002;
    p.setXYZ(i, nx, ny, nz);
  }
  geo.computeVertexNormals();
  geo = geo.toNonIndexed();
  {
    const P = geo.attributes.position, N = geo.attributes.normal, uv = [];
    for (let f = 0; f < P.count; f += 3) {
      const n = new THREE.Vector3();
      for (let j = 0; j < 3; j++) n.add(new THREE.Vector3().fromBufferAttribute(N, f + j));
      const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
      for (let j = 0; j < 3; j++) {
        const x = P.getX(f + j), y = P.getY(f + j), z = P.getZ(f + j);
        const [a, b] = ay >= ax && ay >= az ? [x, z] : ax >= az ? [z, y] : [x, y];
        uv.push(0.3 + a * 8, 0.5 + b * 8);   // stays inside the felt tile (u 0.13..0.47)
      }
    }
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  }
  const group = new THREE.Group();
  group.add(new THREE.Mesh(geo, mat));

  // ---- fluff cards: bent 2-segment quads lying on the body, edges draping out and down
  const pos = [], uvs = [];
  const tri = (a, b, c, ua, ub, uc) => { pos.push(...a.toArray(), ...b.toArray(), ...c.toArray()); uvs.push(...ua, ...ub, ...uc); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const cy = ry * 0.55;
  const card = (ang, elev, len, w, curl, droop, which) => {
    const ce = Math.cos(elev), se = Math.sin(elev);
    const dir = V(Math.cos(ang), 0, Math.sin(ang));
    const base = V(dir.x * rx * 0.7 * ce, cy + ry * se * 0.9, dir.z * rz * 0.7 * ce);
    const side = V(-dir.z, 0, dir.x);
    // heading: outward along the surface, rolling over the rim as elevation falls
    const t = dir.clone().multiplyScalar(se + 0.25).add(V(0, ce * 0.6, 0));
    if (elev < 0.5) t.set(dir.x * 0.9, 0.1, dir.z * 0.9);
    t.normalize();
    const m = base.clone().addScaledVector(t, len * 0.5).addScaledVector(side, curl * len * 0.3);
    const e = m.clone().addScaledVector(dir, len * 0.55).addScaledVector(side, curl * len * 0.4);
    e.y = Math.max(Math.min(m.y, base.y) - droop, 0.0015);
    m.y = Math.max(m.y, 0.003);
    const hw = w / 2;
    const a0 = base.clone().addScaledVector(side, hw), b0 = base.clone().addScaledVector(side, -hw);
    const a1 = m.clone().addScaledVector(side, hw * 1.15), b1 = m.clone().addScaledVector(side, -hw * 1.15);
    const a2 = e.clone().addScaledVector(side, hw * 0.9), b2 = e.clone().addScaledVector(side, -hw * 0.9);
    const u0 = F / S, u1 = (F + 48) / S;
    const vb = which ? 1 - 96 / S : 1 - 48 / S;           // bottom of patch
    const vt = vb + 48 / S, vm = vb + 24 / S;
    tri(a0, b0, b1, [u0, vb], [u1, vb], [u1, vm]);
    tri(a0, b1, a1, [u0, vb], [u1, vm], [u0, vm]);
    tri(a1, b1, b2, [u0, vm], [u1, vm], [u1, vt]);
    tri(a1, b2, a2, [u0, vm], [u1, vt], [u0, vt]);
  };
  // [angle, elevation, length, width, curl, droop, patch]  low ring, mid ring, top
  card(0.1, 0.2, 0.0145, 0.0115, 0.5, 0.004, 0);
  card(1.1, 0.15, 0.0135, 0.011, -0.6, 0.004, 1);
  card(2.1, 0.2, 0.0145, 0.0115, 0.4, 0.004, 0);
  card(3.1, 0.12, 0.015, 0.012, 0.6, 0.005, 1);
  card(4.1, 0.2, 0.0135, 0.011, -0.4, 0.004, 1);
  card(5.2, 0.15, 0.0145, 0.0115, 0.5, 0.004, 0);
  card(0.6, 0.6, 0.0125, 0.011, 0.5, 0.003, 1);
  card(2.5, 0.65, 0.0125, 0.011, -0.5, 0.003, 0);
  card(3.7, 0.6, 0.0125, 0.011, 0.4, 0.003, 1);
  card(5.6, 0.6, 0.0125, 0.011, -0.4, 0.003, 0);
  card(1.5, 1.15, 0.0105, 0.0105, 0.3, 0.002, 1);
  card(4.5, 1.2, 0.0105, 0.0105, -0.3, 0.002, 0);
  card(3.0, 1.3, 0.009, 0.01, 0.2, 0.002, 0);

  // ---- thread: red end poking out the front, lying over the rim (2 segments, 4 tris)
  const ribbon = (path, w) => {
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1];
      const t = b.clone().sub(a).normalize();
      const o = new THREE.Vector3().crossVectors(t, V(0.2, 1, 0.3)).normalize().multiplyScalar(w);
      const uu = (F + 6) / S, uw = (F + 14) / S, v0 = 1 - 120 / S, v1 = 1 - 104 / S;
      const a1 = a.clone().add(o), a2 = a.clone().sub(o), b1 = b.clone().add(o), b2 = b.clone().sub(o);
      tri(a1, a2, b1, [uu, v0], [uu, v1], [uw, v0]);
      tri(a2, b2, b1, [uu, v1], [uw, v1], [uw, v0]);
    }
  };
  ribbon([V(-0.006, 0.0185, 0.003), V(0.003, 0.0185, 0.01), V(0.013, 0.006, 0.018), V(0.011, 0.0008, 0.027)], 0.0006);

  const extra = new THREE.BufferGeometry();
  extra.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  extra.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  extra.computeVertexNormals();
  group.add(new THREE.Mesh(extra, mat));
  return group;
}
