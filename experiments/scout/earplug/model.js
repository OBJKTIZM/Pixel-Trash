import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Discarded foam earplug with a snapped cord, lying on its side. Units: metres.
function makeTexture() {
  const S = 128, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // foam region: left 96 px, orange-yellow
  g.fillStyle = "#e8932c"; g.fillRect(0, 0, 96, S);
  // cord region: faded teal
  g.fillStyle = "#4e8f8a"; g.fillRect(96, 0, 32, S);
  // foam pores
  for (let i = 0; i < 420; i++) {
    const x = rnd() * 96, y = rnd() * S, r = 0.6 + rnd() * 1.4;
    g.fillStyle = rnd() < 0.6 ? "rgba(120,60,10,0.35)" : "rgba(255,210,120,0.4)";
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // grime: dirty grey-brown toward the small tip (high v) and a smudge
  const gr = g.createLinearGradient(0, 0, 0, S);
  gr.addColorStop(0, "rgba(60,45,30,0)"); gr.addColorStop(0.55, "rgba(60,45,30,0.1)");
  gr.addColorStop(1, "rgba(50,40,30,0.75)");
  g.fillStyle = gr; g.fillRect(0, 0, 96, S);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = "rgba(45,35,25,0.28)";
    g.beginPath(); g.ellipse(rnd() * 96, rnd() * S, 4 + rnd() * 9, 3 + rnd() * 5, rnd() * 3, 0, 7); g.fill();
  }
  // cord grime and fine bands
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(30,30,25,0.18)"; g.fillRect(96, rnd() * S, 32, 1 + rnd() * 3); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function lathe(profile, sides, uMax, vOf) {
  // profile: [x, r] along X axis; flat-ish caps via first/last r=0
  const pos = [], uv = [], idx = [];
  profile.forEach(([x, r], i) => {
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      const wob = r > 0 ? 1 + 0.05 * Math.sin(a * 2 + i * 1.7) : 1;
      pos.push(x, Math.cos(a) * r * wob * 0.92, Math.sin(a) * r * wob);
      uv.push((s / sides) * uMax, vOf(i, profile.length));
    }
  });
  const n = profile.length;
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < sides; s++) {
    const a = i * sides + s, b = i * sides + (s + 1) % sides;
    const c = (i + 1) * sides + s, d = (i + 1) * sides + (s + 1) % sides;
    if (i === 0) idx.push(a, c, d); // cap fan (ring 0 is a point repeated)
    else if (i === n - 2) idx.push(a, c, b);
    else idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

export default function make() {
  // foam bullet: wide end at -x, tip at +x
  const L = 0.0125;
  const plugProfile = [[-L, 0], [-0.0113, 0.0050], [-0.0055, 0.0068], [0.003, 0.0060], [0.0098, 0.0041], [L, 0]];
  const plug = lathe(plugProfile, 8, 0.7, (i, n) => 0.1 + 0.85 * (i / (n - 1)));
  plug.computeVertexNormals();

  // cord: leaves the wide end, curls up and away, snapped off
  const pts = [
    new THREE.Vector3(-0.0105, -0.0015, 0),
    new THREE.Vector3(-0.0225, -0.0045, 0.002),
    new THREE.Vector3(-0.0335, -0.0045, 0.011),
    new THREE.Vector3(-0.0325, -0.0045, 0.0235),
  ];
  const cr = 0.0016, cs = 4, cp = [], cu = [], ci = [];
  pts.forEach((p, i) => {
    const q = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    const side = new THREE.Vector3(0, 1, 0).cross(q).normalize();
    const up = q.clone().cross(side).normalize();
    for (let s = 0; s < cs; s++) {
      const a = (s / cs) * Math.PI * 2 + Math.PI / 4;
      const v = p.clone().addScaledVector(side, Math.cos(a) * cr).addScaledVector(up, Math.sin(a) * cr);
      cp.push(v.x, v.y, v.z);
      cu.push(0.78 + (s / cs) * 0.2, i / (pts.length - 1));
    }
  });
  for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < cs; s++) {
    const a = i * cs + s, b = i * cs + (s + 1) % cs, c = (i + 1) * cs + s, d = (i + 1) * cs + (s + 1) % cs;
    ci.push(a, c, b, b, c, d);
  }
  { const e = (pts.length - 1) * cs; ci.push(e, e + 1, e + 2, e, e + 2, e + 3); }
  const cord = new THREE.BufferGeometry();
  cord.setAttribute("position", new THREE.Float32BufferAttribute(cp, 3));
  cord.setAttribute("uv", new THREE.Float32BufferAttribute(cu, 2));
  cord.setIndex(ci);
  cord.computeVertexNormals();

  const geo = mergeGeometries([plug, cord]);
  geo.rotateY(0.5);
  geo.translate(0.006, 0.0059, -0.008);

  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.95, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "earplug";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
