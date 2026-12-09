import * as THREE from "three";

// Stir stick: birch, 140 x 5 x 1.5 mm, lying flat along X, stained brown at the +X end.
const L = 0.140, W = 0.005, T = 0.0015, C = 0.0004; // length, width, thickness, edge chamfer
const R = W / 2;

function makeTexture() {
  const w = 512, h = 128;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  // pale birch base
  g.fillStyle = "#d9bd8a"; g.fillRect(0, 0, w, h);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // long grain streaks along the length
  for (let i = 0; i < 70; i++) {
    const y = rnd() * h, len = 80 + rnd() * 380, x = rnd() * (w - len);
    g.strokeStyle = `rgba(150,105,55,${0.08 + rnd() * 0.18})`;
    g.lineWidth = 0.6 + rnd() * 2.2;
    g.beginPath(); g.moveTo(x, y);
    g.bezierCurveTo(x + len * 0.3, y + (rnd() - 0.5) * 3, x + len * 0.7, y + (rnd() - 0.5) * 3, x + len, y + (rnd() - 0.5) * 2);
    g.stroke();
  }
  // brown stain from the +X end, soaked in, ragged edge, wicking along the grain
  const sx = w * 0.70;
  const grad = g.createLinearGradient(sx, 0, w * 0.86, 0);
  grad.addColorStop(0, "rgba(70,42,22,0)");
  grad.addColorStop(1, "rgba(62,36,18,0.92)");
  g.fillStyle = grad; g.fillRect(sx, 0, w - sx, h);
  for (let y = 0; y < h; y += 4) {
    const ext = rnd() * 70;
    g.fillStyle = `rgba(80,48,24,${0.25 + rnd() * 0.3})`;
    g.fillRect(sx - ext * 0.6, y, ext + 30, 3 + rnd() * 3);
  }
  // darkest at the very tip
  const tip = g.createLinearGradient(w * 0.94, 0, w, 0);
  tip.addColorStop(0, "rgba(30,16,8,0)"); tip.addColorStop(1, "rgba(30,16,8,0.7)");
  g.fillStyle = tip; g.fillRect(w * 0.94, 0, w * 0.06, h);
  // a small split near the pale end, and one dark fleck
  g.strokeStyle = "rgba(90,55,28,0.8)"; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(12, h * 0.46); g.lineTo(70, h * 0.5); g.lineTo(104, h * 0.49); g.stroke();
  g.fillStyle = "rgba(100,65,35,0.6)"; g.beginPath(); g.ellipse(230, h * 0.3, 7, 3, 0, 0, 7); g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  // distances from the left tip (m): rounded-end stations, then the body
  const d = [0.0003, 0.001, R, 0.02, 0.045, 0.07, 0.095, 0.12];
  const ds = [...d, ...d.slice().reverse().map(v => L - v)].filter((v, i, a) => i === 0 || v > a[i - 1] + 1e-9);
  const hwAt = x => {
    const e = Math.min(x, L - x);
    return e >= R ? R : Math.sqrt(Math.max(R * R - (R - e) * (R - e), 0));
  };
  const bow = x => 0.0008 * Math.sin(Math.PI * x / L);           // sideways warp in z
  const lift = x => 0.0006 * Math.max(0, (x / L - 0.8) / 0.2) ** 2; // stained end curls up a little

  const pos = [], uv = [], idx = [];
  const P = 8;
  ds.forEach(x => {
    const hw = hwAt(x), c = Math.min(C, hw * 0.5);
    const prof = [
      [-hw + c, T], [hw - c, T], [hw, T - c], [hw, c],
      [hw - c, 0], [-hw + c, 0], [-hw, c], [-hw, T - c],
    ];
    prof.forEach(([z, y]) => {
      pos.push(x - L / 2, y + lift(x), z + bow(x));
      uv.push(x / L, 0.5 + z / W);
    });
  });
  for (let i = 0; i < ds.length - 1; i++) {
    for (let k = 0; k < P; k++) {
      const a = i * P + k, b = i * P + (k + 1) % P, c2 = (i + 1) * P + k, d2 = (i + 1) * P + (k + 1) % P;
      idx.push(a, b, c2, b, d2, c2);
    }
  }
  // end caps (fans of the profile ring)
  const capFan = (i, flip) => {
    const base = pos.length / 3;
    const cx = ds[i] - L / 2, hw = hwAt(ds[i]);
    for (let k = 0; k < P; k++) {
      const j = (i * P + k) * 3;
      pos.push(pos[j], pos[j + 1], pos[j + 2]);
      uv.push(i === 0 ? 0 : 1, 0.5 + (pos[j + 2] - bow(ds[i])) / W);
    }
    for (let k = 1; k < P - 1; k++) flip ? idx.push(base, base + k + 1, base + k) : idx.push(base, base + k, base + k + 1);
  };
  capFan(0, true); capFan(ds.length - 1, false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.82, metalness: 0, flatShading: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "stir stick";
  const g = new THREE.Group();
  g.add(mesh);
  return g;
}
