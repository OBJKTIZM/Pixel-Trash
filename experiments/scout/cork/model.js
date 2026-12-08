import * as THREE from "three";

// Used wine cork lying on its side, one end wine-soaked and squashed, one end chewed.
export default function make() {
  const W = 128, H = 128;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // --- body strip: rows 0..95 run along the cork, from the clean end (top) to the wine end (bottom)
  g.fillStyle = "#c79f66"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { // pale and dark patches
    g.fillStyle = rnd() < 0.5 ? "rgba(230,196,140,0.35)" : "rgba(150,108,60,0.3)";
    g.beginPath(); g.ellipse(rnd() * W, rnd() * 96, 3 + rnd() * 9, 2 + rnd() * 4, 0, 0, 6.3); g.fill();
  }
  for (let i = 0; i < 260; i++) { // pores and lenticel dashes
    g.fillStyle = rnd() < 0.7 ? "rgba(84,52,26,0.75)" : "rgba(60,36,18,0.9)";
    g.fillRect(rnd() * W, rnd() * 96, 1 + rnd() * 2, 1);
  }
  // faint ink brand band near the clean end
  g.fillStyle = "rgba(92,38,40,0.8)";
  g.fillRect(0, 12, W, 2); g.fillRect(0, 26, W, 2);
  for (let i = 0; i < 9; i++) g.fillRect(i * 15 + 4, 17, 5 + (i % 3), 6); // stamp marks
  // wine stain climbing from the used end, ragged edge
  for (let x = 0; x < W; x++) {
    const top = 52 + Math.sin(x * 0.31) * 6 + rnd() * 10;
    const grd = g.createLinearGradient(0, top, 0, 96);
    grd.addColorStop(0, "rgba(96,30,48,0)");
    grd.addColorStop(0.35, "rgba(96,30,48,0.6)");
    grd.addColorStop(1, "rgba(52,12,28,0.92)");
    g.fillStyle = grd; g.fillRect(x, top, 1, 96 - top);
  }
  // --- caps (two discs in the bottom strip)
  const cap = (cx, cy, stained) => {
    g.fillStyle = stained ? "#6a2c3a" : "#d6b27c";
    g.beginPath(); g.arc(cx, cy, 16, 0, 6.3); g.fill();
    for (let i = 0; i < 70; i++) {
      const a = rnd() * 6.3, r = Math.sqrt(rnd()) * 15;
      g.fillStyle = stained ? "rgba(30,6,16,0.8)" : "rgba(92,58,28,0.85)";
      g.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    if (!stained) { // a bit of wine creeping in the rim
      g.strokeStyle = "rgba(110,40,56,0.5)"; g.lineWidth = 3;
      g.beginPath(); g.arc(cx, cy, 14, 0.3, 1.9); g.stroke();
    }
  };
  cap(32, 112, false);
  cap(96, 112, true);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false; // canvas row 0 = v 0
  tex.anisotropy = 4;

  // --- geometry: 10 sided, three bands, fan caps
  const N = 10;
  const rings = [ // x, radius, canvas row
    [-0.0225, 0.0104, 0],
    [-0.0200, 0.0123, 6],
    [0.0120, 0.0120, 70],
    [0.0225, 0.0097, 94],
  ];
  const pos = [], uv = [], idx = [];
  const jit = [ // little irregularities on the upper side only
    [0, 0, 0, 0.0006, -0.0003, 0.0004, 0, 0, 0, 0],
    [0, 0.0003, 0, -0.0002, 0.0003, 0, 0, 0, 0, 0],
    [0, 0, 0.0004, 0, -0.0003, 0, 0, 0, 0, 0],
    [0, -0.0005, 0, 0.0004, -0.0001, 0, 0, 0, 0, 0],
  ];
  const ringV = [];
  rings.forEach(([x, r, row], k) => {
    for (let i = 0; i <= N; i++) {
      const a = (i % N) / N * Math.PI * 2;
      const rr = r + jit[k][i % N];
      pos.push(x, Math.sin(a) * rr, Math.cos(a) * rr);
      uv.push(i / N, row / H);
    }
    ringV.push(k * (N + 1));
  });
  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < N; i++) {
      const a = ringV[k] + i, b = ringV[k + 1] + i;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  // caps: own vertices, UV disc inside the cap circles
  const addCap = (k, cx, cy, dir, dome) => {
    const [x, r] = rings[k];
    const c = pos.length / 3;
    pos.push(x + dir * dome, 0, 0); uv.push(cx / W, cy / H);
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2;
      const rr = r + jit[k][i];
      pos.push(x, Math.sin(a) * rr, Math.cos(a) * rr);
      uv.push((cx + Math.cos(a) * 14.5) / W, (cy + Math.sin(a) * 14.5) / H);
    }
    for (let i = 0; i < N; i++) {
      const p = c + 1 + i, q = c + 1 + (i + 1) % N;
      if (dir < 0) idx.push(c, p, q); else idx.push(c, q, p);
    }
  };
  addCap(0, 32, 112, -1, 0.0006);
  addCap(3, 96, 112, 1, -0.0012); // wine end is squashed in a little

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.translate(0, -geo.boundingBox.min.y, 0);

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.y = -0.35; // lying a little askew
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
