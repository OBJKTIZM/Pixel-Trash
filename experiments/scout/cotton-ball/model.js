import * as THREE from "three";

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const N = 128;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d");
  const r = rng(7);
  // aged off-white base, a touch yellowed
  g.fillStyle = "#cfc7b2";
  g.fillRect(0, 0, N, N);
  // soft tonal mottling
  for (let i = 0; i < 160; i++) {
    const x = r() * N, y = r() * N, rad = 4 + r() * 12;
    const t = r();
    g.fillStyle = t < 0.5 ? "rgba(247,243,232,0.22)" : "rgba(150,138,112,0.16)";
    g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  // grime: grey-brown dirty patches, heavier toward the lower part (v near 1 = bottom)
  for (let i = 0; i < 40; i++) {
    const x = r() * N, y = N * (0.35 + r() * 0.65), rad = 6 + r() * 16;
    g.fillStyle = `rgba(${90 + r() * 25},${80 + r() * 20},${62 + r() * 15},${0.14 + r() * 0.16})`;
    g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  // a rusty-brown stain (old blood/iodine) on the front
  const grad = g.createRadialGradient(40, 60, 2, 40, 60, 18);
  grad.addColorStop(0, "rgba(125,80,45,0.45)");
  grad.addColorStop(0.6, "rgba(135,100,60,0.24)");
  grad.addColorStop(1, "rgba(135,95,55,0)");
  g.fillStyle = grad; g.fillRect(0, 0, N, N);
  // fibre streaks, light and dark, short curved strokes
  g.lineWidth = 1.4;
  for (let i = 0; i < 800; i++) {
    const x = r() * N, y = r() * N, a = r() * 6.28, l = 2 + r() * 5;
    g.strokeStyle = r() < 0.55 ? "rgba(255,252,242,0.35)" : "rgba(110,100,82,0.16)";
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 4, y + Math.sin(a) * l * 0.5 + (r() - 0.5) * 4, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

const PEAK1 = new THREE.Vector3(0.62, 0.5, 0.6).normalize();
const PEAK2 = new THREE.Vector3(-0.8, 0.35, -0.5).normalize();
const DENT = new THREE.Vector3(0.1, 0.9, -0.4).normalize();

export default function make() {
  const group = new THREE.Group();

  // Body: 80-triangle icosphere, lumpy, squashed, flattened underneath
  const base = new THREE.IcosahedronGeometry(1, 1).toNonIndexed();
  const pos = base.attributes.position;
  const rx = 0.0185, ry = 0.0150, rz = 0.0175;
  const lump = (x, y, z) =>
    1 + 0.07 * Math.sin(x * 5.1 + z * 3.3) + 0.06 * Math.sin(y * 4.3 - x * 3.1 + 1.7) +
    0.045 * Math.sin(z * 6.7 + y * 2.9 + 0.6);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    let k = lump(x, y, z);
    const dir = new THREE.Vector3(x, y, z).normalize();
    // pulled-out fluff peaks (tugged fibres) and one pinched dent
    k += 0.42 * Math.pow(Math.max(0, dir.dot(PEAK1)), 14);
    k += 0.30 * Math.pow(Math.max(0, dir.dot(PEAK2)), 14);
    k -= 0.18 * Math.pow(Math.max(0, dir.dot(DENT)), 6);
    x *= k; y *= k; z *= k;
    if (y < -0.5) y = -0.5 - (-0.5 - y) * 0.35; // squashed resting side
    pos.setXYZ(i, x * rx, y * ry, z * rz);
  }
  // smooth normals via shared positions
  const acc = new Map();
  const key = (i) => `${pos.getX(i).toFixed(6)},${pos.getY(i).toFixed(6)},${pos.getZ(i).toFixed(6)}`;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    n.crossVectors(b.clone().sub(a), c.clone().sub(a));
    for (let j = 0; j < 3; j++) {
      const kk = key(i + j);
      if (!acc.has(kk)) acc.set(kk, new THREE.Vector3());
      acc.get(kk).add(n);
    }
  }
  const nor = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const v = acc.get(key(i)).clone().normalize();
    nor.set([v.x, v.y, v.z], i * 3);
  }
  base.setAttribute("normal", new THREE.BufferAttribute(nor, 3));

  // drop to ground
  base.computeBoundingBox();
  base.translate(0, -base.boundingBox.min.y, 0);

  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 1, metalness: 0 });
  group.add(new THREE.Mesh(base, mat));

  return group;
}
