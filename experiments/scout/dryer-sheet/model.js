import * as THREE from "three";

// Dryer sheet: a used, crumpled nonwoven sheet lying on the ground.
// 27 x 24 cm, 12 x 10 grid = 240 triangles, one 512 px texture with alpha (slits, torn corner).
export default function make() {
  const W = 0.27, D = 0.24;
  const NX = 12, NY = 10;

  // deterministic noise
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);

  // ---- texture ----
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  g.fillStyle = "#e4dfd2";
  g.fillRect(0, 0, S, S);
  // fibres
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * S, y = rnd() * S, a = rnd() * Math.PI, l = 8 + rnd() * 22;
    g.strokeStyle = rnd() < 0.5 ? "rgba(255,252,240,0.35)" : "rgba(150,140,120,0.22)";
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // embossed diamond/dot grid
  for (let j = 0; j < 22; j++) for (let i = 0; i < 22; i++) {
    const x = i * 23.5 + (j % 2) * 11.7 + 6, y = j * 23.5 + 8;
    g.fillStyle = "rgba(120,110,90,0.28)";
    g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill();
    g.fillStyle = "rgba(255,255,248,0.45)";
    g.beginPath(); g.arc(x - 1, y - 1, 2, 0, 7); g.fill();
  }
  // stains: grey grime, brown water ring, blue-ish fabric-softener streak
  const blot = (x, y, r, c) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, c); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  blot(150, 340, 130, "rgba(70,62,50,0.55)");
  blot(400, 120, 90, "rgba(60,55,50,0.4)");
  blot(60, 60, 70, "rgba(90,70,40,0.35)");
  g.strokeStyle = "rgba(110,80,40,0.55)"; g.lineWidth = 5;
  g.beginPath(); g.ellipse(330, 330, 60, 48, 0.4, 0.3, 5.6); g.stroke();
  g.strokeStyle = "rgba(90,120,170,0.35)"; g.lineWidth = 14;
  g.beginPath(); g.moveTo(60, 450); g.quadraticCurveTo(200, 400, 300, 470); g.stroke();
  // bootprint-like smudge
  blot(330, 230, 55, "rgba(45,40,34,0.5)");
  blot(370, 260, 40, "rgba(45,40,34,0.35)");
  // edge darkening
  const eg = g.createLinearGradient(0, 0, 0, S);
  g.globalCompositeOperation = "source-over";
  g.strokeStyle = "rgba(80,70,55,0.35)"; g.lineWidth = 10; g.strokeRect(0, 0, S, S);

  // alpha cutouts: rows of slits
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = "#000";
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
    const x = 50 + c * 80 + (r % 2) * 40, y = 70 + r * 100;
    g.beginPath(); g.ellipse(x, y, 20, 4, 0, 0, 7); g.fill();
  }
  // torn, ragged corner (top right in uv)
  g.beginPath();
  g.moveTo(S, 0); g.lineTo(S - 130, 0);
  const pts = [[S - 118, 24], [S - 100, 18], [S - 86, 48], [S - 64, 40], [S - 52, 72], [S - 30, 80], [S - 22, 112], [S, 126]];
  for (const p of pts) g.lineTo(p[0], p[1]);
  g.closePath(); g.fill();
  // small bite on the left edge
  g.beginPath(); g.moveTo(0, 250); g.lineTo(16, 262); g.lineTo(8, 276); g.lineTo(22, 292); g.lineTo(0, 300); g.fill();
  g.globalCompositeOperation = "source-over";

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // ---- geometry: wrinkled grid ----
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const u = i / NX, v = j / NY;
    let x = (u - 0.5) * W, z = (v - 0.5) * D;
    // wrinkles
    let y = 0.003
      + 0.006 * (0.5 + 0.5 * Math.sin(u * 9 + v * 2.5))
      + 0.005 * (0.5 + 0.5 * Math.sin(v * 11 - u * 3 + 1.3))
      + 0.003 * (0.5 + 0.5 * Math.sin((u + v) * 17));
    // diagonal fold crease
    y += 0.006 * Math.max(0, 1 - Math.abs(u - v * 1.1 - 0.05) * 7);
    // curled-up corner (front right) and lifted left-back edge
    const cu = Math.max(0, (u + v - 1.15) / 0.85);
    y += 0.05 * cu * cu;
    const cl = Math.max(0, 0.2 - u) / 0.2 * Math.max(0, 0.45 - v) / 0.45;
    y += 0.016 * cl;
    // pull edge in as it curls and crinkles
    x -= 0.03 * cu * cu * (u - 0.3);
    z -= 0.02 * cu * cu;
    x += (rnd() - 0.5) * 0.004; z += (rnd() - 0.5) * 0.004;
    pos.push(x, y, z);
    uv.push(u, 1 - v);
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
    if ((i + j) % 2) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.95, metalness: 0, side: THREE.DoubleSide,
    alphaTest: 0.5, transparent: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "dryer-sheet";
  mesh.castShadow = true; // no self-shadow: a sheet this thin only gets shadow acne
  const grp = new THREE.Group();
  grp.add(mesh);
  return grp;
}
