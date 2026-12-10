import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Worn lever-type nail clippers, closed, lying on its lower arm. Length ~6.7 cm.

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const N = 512;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d");
  const r = rng(7);
  // brushed, dull chrome base
  const grd = g.createLinearGradient(0, 0, N, N);
  grd.addColorStop(0, "#9ea1a2");
  grd.addColorStop(0.5, "#848789");
  grd.addColorStop(1, "#93979a");
  g.fillStyle = grd;
  g.fillRect(0, 0, N, N);
  // fine brushing streaks
  for (let i = 0; i < 1400; i++) {
    const y = r() * N, x = r() * N, l = 20 + r() * 90;
    g.strokeStyle = r() < 0.5 ? "rgba(255,255,255,0.07)" : "rgba(40,40,45,0.08)";
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (r() - 0.5) * 2); g.stroke();
  }
  // grime / tarnish clouds
  for (let i = 0; i < 70; i++) {
    const x = r() * N, y = r() * N, rad = 15 + r() * 55;
    const gg = g.createRadialGradient(x, y, 0, x, y, rad);
    gg.addColorStop(0, "rgba(60,55,45,0.28)");
    gg.addColorStop(1, "rgba(60,55,45,0)");
    g.fillStyle = gg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // rust blooms
  for (let i = 0; i < 46; i++) {
    const x = r() * N, y = r() * N, rad = 10 + r() * 48;
    const gg = g.createRadialGradient(x, y, 0, x, y, rad);
    const hot = r() < 0.5;
    gg.addColorStop(0, hot ? "rgba(128,58,22,0.95)" : "rgba(98,48,24,0.9)");
    gg.addColorStop(0.55, "rgba(140,72,30,0.55)");
    gg.addColorStop(1, "rgba(140,72,30,0)");
    g.fillStyle = gg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // rust pitting specks
  for (let i = 0; i < 1800; i++) {
    const x = r() * N, y = r() * N, s = 0.6 + r() * 1.6;
    g.fillStyle = r() < 0.7 ? "rgba(110,52,22,0.75)" : "rgba(40,32,26,0.55)";
    g.beginPath(); g.arc(x, y, s, 0, 6.3); g.fill();
  }
  // bright worn scratches
  for (let i = 0; i < 160; i++) {
    const x = r() * N, y = r() * N, l = 10 + r() * 70, a = (r() - 0.5) * 0.6;
    g.strokeStyle = "rgba(235,235,230,0.35)";
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Extrude a side profile (z forward, y up) across X.
function sideProfile(pts, thick, xc = 0) {
  const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false, curveSegments: 1 });
  geo.translate(0, 0, -thick / 2);
  geo.rotateY(-Math.PI / 2); // shape x -> world z, extrusion -> x
  geo.translate(xc, 0, 0);
  return geo;
}

function box(w, h, d, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
}

function xCyl(r, len, y, z, seg = 6) {
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1);
  g.rotateZ(Math.PI / 2);
  g.translate(0, y, z);
  return g;
}

export default function make() {
  const parts = [];

  // lower arm (flat plate, nose bends up into the lower jaw)
  parts.push(sideProfile([
    [-0.034, 0], [0.020, 0], [0.027, 0.0020], [0.0310, 0.0052], [0.0308, 0.0076],
    [0.0282, 0.0076], [0.0262, 0.0048], [0.0215, 0.0022], [-0.034, 0.0022],
  ], 0.0105));

  // lever (arched top plate with the upper jaw hooking down at the front)
  parts.push(sideProfile([
    [0.0312, 0.0080], [0.0312, 0.0099], [0.0262, 0.0114], [0.0180, 0.0136],
    [0.0000, 0.0152], [-0.0200, 0.0152], [-0.0370, 0.0136], [-0.0370, 0.0118],
    [-0.0200, 0.0134], [0.0000, 0.0134], [0.0180, 0.0118], [0.0262, 0.0098], [0.0288, 0.0080],
  ], 0.0118));

  // hinge block + cross pins (poking out the sides)
  parts.push(box(0.0044, 0.0108, 0.0085, 0, 0.0070, 0.0135));
  parts.push(xCyl(0.0016, 0.0138, 0.0088, 0.0140));
  parts.push(box(0.0044, 0.0100, 0.0050, 0, 0.0072, -0.0300));
  parts.push(xCyl(0.0017, 0.0146, 0.0078, -0.0300));

  // nail file swung out of the back rod, drooping a little, pointed tip
  {
    const sh = new THREE.Shape([
      new THREE.Vector2(-0.0033, -0.0030), new THREE.Vector2(0.0033, -0.0030),
      new THREE.Vector2(0.0036, 0.0190), new THREE.Vector2(0.0000, 0.0280),
      new THREE.Vector2(-0.0036, 0.0190),
    ]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.0009, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(Math.PI / 2);      // shape y -> world +z
    g.rotateY(Math.PI);          // point it backwards (-z)
    g.translate(0, 0.0003, 0);
    g.rotateX(-0.13);            // droop about the rod
    g.translate(0, 0.0078, -0.0300);
    parts.push(g);
  }

  // ribs on the lever tail (thumb grip)
  for (const z of [-0.0245, -0.0285, -0.0325]) {
    const top = 0.0152 - (z < -0.020 ? (-0.020 - z) / 0.017 * 0.0016 : 0);
    parts.push(box(0.0094, 0.0009, 0.0011, 0, top + 0.0001, z));
  }

  // merge, then planar-project UVs per dominant normal
  const flat = parts.map((p) => {
    const q = p.index ? p.toNonIndexed() : p;
    q.deleteAttribute("uv");
    if (q.getAttribute("normal") === undefined) q.computeVertexNormals();
    return q;
  });
  const geo = mergeGeometries(flat, false);
  geo.computeVertexNormals();
  const pos = geo.getAttribute("position");
  const uv = new Float32Array(pos.count * 2);
  const S = 1 / 0.07;
  for (let i = 0; i < pos.count; i += 3) {
    const a = new THREE.Vector3().fromBufferAttribute(pos, i);
    const b = new THREE.Vector3().fromBufferAttribute(pos, i + 1);
    const c = new THREE.Vector3().fromBufferAttribute(pos, i + 2);
    const n = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a));
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    for (let k = 0; k < 3; k++) {
      const p = [a, b, c][k];
      let u, v;
      if (ay >= ax && ay >= az) { u = p.z * S + 0.5; v = p.x * S * 1.4; }
      else if (ax >= az) { u = p.z * S + 0.5; v = p.y * S * 3 + 0.3; }
      else { u = p.x * S * 3 + 0.2; v = p.y * S * 3; }
      uv[(i + k) * 2] = u; uv[(i + k) * 2 + 1] = v;
    }
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), color: 0xffffff, metalness: 0.55, roughness: 0.5,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "nail-clippers";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
