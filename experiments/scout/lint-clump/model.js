import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

// Lint clump: a dryer-trap felt of grey fluff, ~7 cm long, with tufts,
// a red thread loop and a dark hair caught in it.
export default function make() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ---- texture: 128 px atlas. Felt on the left (96 px wide), thread strip on the right
  const S = 128;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  g.fillStyle = "#74716f";
  g.fillRect(0, 0, 96, S);
  for (let i = 0; i < 40; i++) {   // soft dust patches
    const x = rnd() * 96, y = rnd() * S, r = 3 + rnd() * 7;
    const v = 90 + (rnd() * 60) | 0;
    g.fillStyle = `rgba(${v + 5},${v + 2},${v - 3},0.22)`;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  for (let i = 0; i < 900; i++) {  // short curled fibres
    const x = rnd() * 96, y = rnd() * S, a = rnd() * 6.28, l = 3 + rnd() * 8;
    const v = (78 + rnd() * 70) | 0;
    g.strokeStyle = `rgba(${v + 8},${v + 4},${v - 2},0.45)`;
    g.lineWidth = 0.6 + rnd() * 0.6;
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a + 1.3) * l * 0.6, y + Math.sin(a + 1.3) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  const cols = ["#3f5f98", "#9c3a34", "#c4ae84", "#2a2a2e"];
  for (let i = 0; i < 26; i++) {   // coloured laundry fibres
    const x = rnd() * 96, y = rnd() * S, a = rnd() * 6.28, l = 5 + rnd() * 9;
    g.strokeStyle = cols[i % 4]; g.globalAlpha = 0.6; g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a + 1) * l * 0.5, y + Math.sin(a + 1) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  g.globalAlpha = 1;
  // thread strip: red (top), blue, hair (bottom)
  const strip = [["#6e2522", "#8a352f"], ["#35528c", "#5a7cb8"], ["#1d1a1a", "#3b3532"]];
  strip.forEach((c, i) => {
    g.fillStyle = c[0]; g.fillRect(96, i * 42.6, 32, 42.7);
    g.strokeStyle = c[1]; g.lineWidth = 1.5;
    for (let k = -4; k < 12; k++) { g.beginPath(); g.moveTo(96 + k * 4, i * 42.6); g.lineTo(96 + k * 4 + 14, i * 42.6 + 42); g.stroke(); }
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0, side: THREE.DoubleSide });
  const group = new THREE.Group();

  // ---- core: lumpy flattened icosahedron (20 tris), smooth shaded
  const lump = (geo, sx, sy, sz, amt, ox = 0, oy = 0, oz = 0) => {
    geo.deleteAttribute("normal"); geo.deleteAttribute("uv");
    geo = mergeVertices(geo, 1e-4);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 1 + (rnd() * 2 - 1) * amt;   // ragged: each vertex pushed in or out
      p.setXYZ(i, ox + p.getX(i) * sx * k, oy + p.getY(i) * sy * k, oz + p.getZ(i) * sz * k);
    }
    geo.computeVertexNormals();
    geo = geo.toNonIndexed();
    // planar texture projection along each face's dominant axis (no pinched poles)
    const P = geo.attributes.position, N = geo.attributes.normal, uv = [];
    for (let f = 0; f < P.count; f += 3) {
      const n = new THREE.Vector3();
      for (let j = 0; j < 3; j++) n.add(new THREE.Vector3().fromBufferAttribute(N, f + j));
      const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
      for (let j = 0; j < 3; j++) {
        const x = P.getX(f + j), y = P.getY(f + j), z = P.getZ(f + j);
        const [a, b] = ay >= ax && ay >= az ? [x, z] : ax >= az ? [z, y] : [x, y];
        uv.push(0.37 + a * 5, 0.5 + b * 6);
      }
    }
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return geo;
  };
  const core = lump(new THREE.IcosahedronGeometry(1, 0), 0.035, 0.024, 0.031, 0.3, 0, 0.02, 0);
  const lumps = [
    [-0.02, 0.022, 0.012, 0.022, 0.019, 0.38],
    [0.021, 0.024, -0.013, 0.021, 0.02, 0.38],
  ].map(([x, y, z, r, h, k]) => lump(new THREE.IcosahedronGeometry(1, 0), r, h, r * 0.95, k, x, y, z));
  [core, ...lumps].forEach(gm => group.add(new THREE.Mesh(gm, mat)));

  // ---- tufts: short blunt wisps (3 tris each) of loose fluff, bases sunk in the felt, tips drooping
  const tufts = [  // base x,y,z; direction; length; half-width
    [0.03, 0.022, 0.02, 1, 0.3, 0.5, 0.02, 0.013],
    [-0.034, 0.028, -0.016, -1, 0.4, -0.4, 0.022, 0.013],
    [0.0, 0.04, 0.0, 0.2, 1, 0.5, 0.016, 0.012],
    [-0.01, 0.016, 0.032, -0.3, 0.1, 1, 0.02, 0.013],
    [0.036, 0.02, -0.028, 0.7, 0.2, -1, 0.019, 0.012],
    [-0.036, 0.014, 0.022, -1, 0, 0.6, 0.018, 0.012],
  ];
  const pos = [], uvs = [];
  const tri = (a, b, c, ua, ub, uc) => { pos.push(...a, ...b, ...c); uvs.push(...ua, ...ub, ...uc); };
  tufts.forEach(([x, y, z, dx, dy, dz, len, w]) => {
    const d = new THREE.Vector3(dx, dy, dz).normalize();
    const up = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const s = new THREE.Vector3().crossVectors(d, up).normalize();
    const t = new THREE.Vector3().crossVectors(d, s).normalize();
    const base = new THREE.Vector3(x, y, z);
    const b = [0, 1, 2].map(i => {
      const a = i * 2.094 + 0.4;
      return base.clone().addScaledVector(s, Math.cos(a) * w).addScaledVector(t, Math.sin(a) * w * 0.6);
    });
    const tip = base.clone().addScaledVector(d, len).add(new THREE.Vector3(0, -len * 0.25, 0)).addScaledVector(s, w * 0.3);
    const u0 = 0.05 + rnd() * 0.45, v0 = 0.1 + rnd() * 0.7;
    for (let i = 0; i < 3; i++) {
      tri(b[i].toArray(), b[(i + 1) % 3].toArray(), tip.toArray(), [u0, v0], [u0 + 0.2, v0], [u0 + 0.1, v0 + 0.16]);
    }
  });

  // ribbon helper: flat strip along straight segments, width perpendicular to the path and a fixed tilt
  const ribbon = (path, w, u, v0, v1) => {
    for (let i = 0; i < path.length - 1; i++) {
      const a = new THREE.Vector3(...path[i]), b = new THREE.Vector3(...path[i + 1]);
      const t = b.clone().sub(a).normalize();
      const o = new THREE.Vector3().crossVectors(t, new THREE.Vector3(0.3, 1, 0.5)).normalize().multiplyScalar(w);
      const a1 = a.clone().add(o), a2 = a.clone().sub(o), b1 = b.clone().add(o), b2 = b.clone().sub(o);
      tri(a1.toArray(), a2.toArray(), b1.toArray(), [u, v0], [u, v1], [u + 0.1, v0]);
      tri(a2.toArray(), b2.toArray(), b1.toArray(), [u, v1], [u + 0.1, v1], [u + 0.1, v0]);
    }
  };
  // red thread: comes out of the front-right, loops and lies on the ground
  ribbon([[0.026, 0.026, 0.028], [0.044, 0.03, 0.04], [0.05, 0.012, 0.05], [0.036, 0.003, 0.056], [0.02, 0.003, 0.05]], 0.0018, 0.78, 0.72, 0.95);
  // dark hair: lies over the top-left, trails to the ground
  ribbon([[-0.012, 0.048, 0.006], [-0.042, 0.026, -0.014], [-0.058, 0.002, -0.03]], 0.0009, 0.85, 0.05, 0.28);
  const extra = new THREE.BufferGeometry();
  extra.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  extra.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  extra.computeVertexNormals();
  group.add(new THREE.Mesh(extra, mat));

  return group;
}
