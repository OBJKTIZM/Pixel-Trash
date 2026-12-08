import * as THREE from "three";

// A perished rubber band lying on the ground in a figure-eight kink, one strand over the other.
// Real size: about 77 mm long, 58 mm across, 5 mm wide strap, 1.8 mm thick at the ridge.
export default function make() {
  const N = 24;            // segments round the loop
  const W = 0.005;         // strap width
  const T = 0.0018;        // strap thickness at the ridge
  const LX = 0.0365, LZ = 0.058;

  // texture ---------------------------------------------------------------
  const S = 128;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.fillStyle = "#9c3520";
  g.fillRect(0, 0, S, S);
  // darker rubber towards both edges, lighter along the ridge (v = 0.5)
  const grad = g.createLinearGradient(0, 0, 0, S);
  grad.addColorStop(0, "rgba(60,15,8,0.45)");
  grad.addColorStop(0.28, "rgba(60,15,8,0)");
  grad.addColorStop(0.5, "rgba(255,150,110,0.14)");
  grad.addColorStop(0.72, "rgba(60,15,8,0)");
  grad.addColorStop(1, "rgba(60,15,8,0.45)");
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  // faded, chalky bloom patches where the surface has perished
  for (let i = 0; i < 16; i++) {
    g.fillStyle = "rgba(200,150,120,0.16)";
    g.beginPath();
    g.ellipse(rnd() * S, 20 + rnd() * 88, 6 + rnd() * 16, 12 + rnd() * 26, 0, 0, 7);
    g.fill();
  }
  // dirt smudges
  for (let i = 0; i < 10; i++) {
    g.fillStyle = "rgba(35,20,15,0.28)";
    g.beginPath();
    g.ellipse(rnd() * S, rnd() * S, 4 + rnd() * 9, 10 + rnd() * 24, 0, 0, 7);
    g.fill();
  }
  // short pale crazing cracks across the strap, where it has dried and split
  for (let i = 0; i < 24; i++) {
    const x = rnd() * S, y = 14 + rnd() * 80, l = 10 + rnd() * 34;
    g.strokeStyle = i % 3 ? "rgba(225,190,160,0.6)" : "rgba(30,10,6,0.7)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rnd() - 0.5) * 5, y + l);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;

  // path ------------------------------------------------------------------
  const pts = [];
  for (let k = 0; k < N; k++) {
    const a = Math.PI / 2 + (2 * Math.PI * k) / N;
    const lobe = Math.cos(a) > 0 ? 1.07 : 0.93;
    const x = LX * Math.cos(a) * lobe;
    const z = LZ * Math.sin(a) * Math.cos(a) * (1 + 0.1 * Math.sin(a * 2 + 1));
    // one strand rides over the other at the crossing
    let lift = 0;
    const d = Math.min(k, N - k);
    if (d === 0) lift = T * 0.95;
    else if (d === 1) lift = T * 0.6;
    else if (d === 2) lift = T * 0.15;
    // the far tip of the small lobe curls up a little
    const curl = Math.cos(a) < -0.8 ? 0.0009 * (Math.abs(Math.cos(a)) - 0.8) / 0.2 : 0;
    pts.push(new THREE.Vector3(x, lift + curl, z));
  }

  const up = new THREE.Vector3(0, 1, 0);
  const pos = [], uv = [], idx = [];
  const arcs = [0];
  for (let k = 1; k <= N; k++) arcs.push(arcs[k - 1] + pts[k % N].distanceTo(pts[k - 1]));
  const total = arcs[N];

  // three verts per ring: left edge, ridge, right edge. A ring at k=N repeats ring 0 for clean UVs.
  for (let k = 0; k <= N; k++) {
    const p = pts[k % N];
    const t = pts[(k + 1) % N].clone().sub(pts[(k + N - 1) % N]);
    t.y = 0; t.normalize();
    const s = new THREE.Vector3().crossVectors(up, t).normalize();
    const u = (arcs[k] / total) * 2;
    const L = p.clone().addScaledVector(s, -W / 2);
    const R = p.clone().addScaledVector(s, W / 2);
    const M = p.clone(); M.y += T;
    [L, M, R].forEach((v, j) => { pos.push(v.x, v.y, v.z); uv.push(u, j / 2); });
  }
  for (let k = 0; k < N; k++) {
    const a = k * 3, b = (k + 1) * 3;
    idx.push(a, b, b + 1, a, b + 1, a + 1);
    idx.push(a + 1, b + 1, b + 2, a + 1, b + 2, a + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // close the seam: ring N and ring 0 share a place, so give them the same normals
  const nrm = geo.attributes.normal;
  for (let j = 0; j < 3; j++) {
    const a = j, b = N * 3 + j;
    const v = new THREE.Vector3().fromBufferAttribute(nrm, a).add(new THREE.Vector3().fromBufferAttribute(nrm, b)).normalize();
    nrm.setXYZ(a, v.x, v.y, v.z);
    nrm.setXYZ(b, v.x, v.y, v.z);
  }

  const mat = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.5, metalness: 0, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "rubber band";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
