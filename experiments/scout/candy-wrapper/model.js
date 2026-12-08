import * as THREE from "three";

// A crumpled, opened candy-bar wrapper: twisted fin ends, a splayed middle, curled edges.
function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

function makeTexture() {
  const W = 512, H = 256;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  // red printed film
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#a3231f"); bg.addColorStop(1, "#7d1612");
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // metallic silver ends (fin seals) with crimp lines
  for (const [x0, x1] of [[0, 52], [W - 52, W]]) {
    g.fillStyle = "#b9b6ad"; g.fillRect(x0, 0, x1 - x0, H);
    g.strokeStyle = "#8d8a82"; g.lineWidth = 2;
    for (let x = x0 + 4; x < x1; x += 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  }
  // gold stripe bands
  g.fillStyle = "#e0a52a";
  g.fillRect(52, 22, W - 104, 16); g.fillRect(52, H - 38, W - 104, 16);
  g.fillStyle = "#f4d77a";
  g.fillRect(52, 40, W - 104, 4); g.fillRect(52, H - 44, W - 104, 4);
  // invented logo plate
  g.fillStyle = "#f2e2b8";
  g.beginPath(); g.ellipse(256, 128, 120, 54, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#3b1210"; g.lineWidth = 5; g.stroke();
  g.fillStyle = "#4a1411";
  g.font = "bold 52px Impact, 'Arial Black', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("NUTTO", 256, 108);
  g.fillStyle = "#c2321e";
  g.font = "bold 28px Impact, 'Arial Black', sans-serif";
  g.fillText("CRUNCH BAR", 256, 156);
  // small fine print blocks
  g.fillStyle = "#f2d9b0";
  for (let i = 0; i < 6; i++) g.fillRect(80 + i * 10, 78, 6, 3 + (i % 3) * 2);
  for (let i = 0; i < 12; i++) g.fillRect(380 + (i % 6) * 8, 60 + Math.floor(i / 6) * 8 + 46, 5, 3);
  // wear: scuffs and dirt
  const r = rng(77);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "30,24,18" : "205,198,185"},${0.05 + r() * 0.12})`;
    g.beginPath(); g.ellipse(r() * W, r() * H, 3 + r() * 16, 1 + r() * 4, r() * 3, 0, 6.3); g.fill();
  }
  // crease lines (white stress cracks in the print)
  g.strokeStyle = "rgba(235,225,205,0.45)"; g.lineWidth = 1.5;
  for (let i = 0; i < 18; i++) {
    const x = 60 + r() * (W - 120), y = r() * H;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 60); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export default function make() {
  const nx = 16, nz = 6;
  const r = rng(2024);
  const pos = [], uv = [], idx = [];
  const lenX = 0.108, wid = 0.056;
  // seeded crinkle per vertex
  const jit = [];
  for (let i = 0; i <= nx; i++) { jit[i] = []; for (let j = 0; j <= nz; j++) jit[i][j] = [r() - 0.5, r() - 0.5, r() - 0.5]; }
  for (let j = 0; j <= nz; j++) {
    for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = j / nz;
      const e = Math.abs(u - 0.5) * 2;            // 0 middle .. 1 ends
      const fin = Math.max(0, (e - 0.62) / 0.38);  // gathered fin zone
      const f = jit[i][j];
      const s = v - 0.5;
      // width gathers toward the twisted ends
      const zScale = 1 - 0.62 * fin * fin;
      let x = (u - 0.5) * lenX + f[0] * 0.006 * (1 - fin);
      let z = s * wid * zScale + f[2] * 0.006 * (1 - fin * 0.6);
      // body: loose arch ridge along length plus a diagonal fold
      let y = 0.004
        + 0.006 * Math.cos(u * Math.PI * 1.3 + 0.4) * (1 - e * 0.4) * (1 - Math.abs(s) * 1.2)
        + 0.007 * Math.pow(Math.abs(s) * 2, 2.2) * (1 - fin)   // edges curl up
        + 0.005 * Math.sin(u * 9 + s * 5) * (1 - fin)
        + f[1] * 0.006 * (1 - fin);
      // twisted fin ends: crimped zigzag, lifted and slightly rotated
      if (fin > 0) {
        const zig = (i % 2 === 0 ? 1 : -1) * 0.0035 * fin;
        y += fin * (0.008 + 0.008 * (j % 2)) + zig;
        const tw = fin * (u < 0.5 ? 0.55 : -0.7);
        const cz = z, cy = y - 0.010;
        z = cz * Math.cos(tw) - cy * Math.sin(tw);
        y = cz * Math.sin(tw) + cy * Math.cos(tw) + 0.010;
      }
      pos.push(x, y, z);
      uv.push(u, 1 - v);
    }
  }
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      // alternate the diagonal for a more crinkled facet pattern
      if ((i + j) % 2) idx.push(a, c, b, b, c, d);
      else idx.push(a, c, d, a, d, b);
    }
  }
  // sit on the ground, centred on the origin
  let minY = Infinity;
  for (let k = 1; k < pos.length; k += 3) minY = Math.min(minY, pos[k]);
  for (let k = 1; k < pos.length; k += 3) pos[k] -= minY;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), roughness: 0.38, metalness: 0.45,
    side: THREE.DoubleSide, flatShading: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "candy-wrapper";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
