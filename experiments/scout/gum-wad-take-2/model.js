import * as THREE from "three";

// Gum wad stepped flat on pavement. About 22 x 18 x 3.4 mm, plus a short pulled smear.
export default function make() {
  const g = new THREE.Group();
  g.name = "gum wad";

  // ---- texture (128 px): top-down planar map; one pixel is 0.3 mm ----
  const S = 128, WORLD = 0.040; // texture covers 40 mm
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d");
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  c.fillStyle = "#c98f9c"; c.fillRect(0, 0, S, S);
  // paler fresh gum at the edges, grey-brown dirt toward the middle where it was trodden
  const rg = c.createRadialGradient(S / 2, S / 2, 6, S / 2, S / 2, 40);
  rg.addColorStop(0, "rgba(104,84,84,0.62)");
  rg.addColorStop(0.6, "rgba(150,112,118,0.3)");
  rg.addColorStop(1, "rgba(235,170,185,0)");
  c.fillStyle = rg; c.fillRect(0, 0, S, S);
  // dirt mottling
  for (let i = 0; i < 45; i++) {
    const v = rnd();
    c.fillStyle = v < 0.5 ? "rgba(90,78,76,0.2)" : v < 0.8 ? "rgba(236,176,190,0.22)" : "rgba(60,50,48,0.2)";
    c.beginPath(); c.arc(44 + rnd() * 40, 46 + rnd() * 36, 3 + rnd() * 7, 0, 7); c.fill();
  }
  // pavement grain pressed in: fine dark and pale pits, kept inside the top so the sides stay clean
  for (let i = 0; i < 260; i++) {
    const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 25;
    const x = S / 2 + Math.cos(a) * r * 1.2, y = S / 2 + Math.sin(a) * r * 0.98;
    c.fillStyle = rnd() < 0.7 ? "rgba(58,48,46,0.55)" : "rgba(214,196,186,0.5)";
    const s = 0.7 + rnd() * 1.1; c.fillRect(x, y, s, s);
  }
  // chew creases / folds: a few dark curved lines
  c.strokeStyle = "rgba(92,48,62,0.6)"; c.lineWidth = 1.6; c.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    const x = 46 + rnd() * 36, y = 48 + rnd() * 32, a = rnd() * 6.28, l = 7 + rnd() * 10;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a + 1.2) * l * .6, y + Math.sin(a + 1.2) * l * .6, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  // shoe-tread ridges across the middle: short parallel grooves, dark with a pale lip
  for (let k = 0; k < 4; k++) {
    const x = 50 + k * 8;
    c.strokeStyle = "rgba(60,48,48,0.45)"; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(x + 4, 50); c.lineTo(x - 2, 80); c.stroke();
    c.strokeStyle = "rgba(240,200,210,0.35)"; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x + 6.2, 50); c.lineTo(x + 0.2, 80); c.stroke();
  }
  // bright wet-looking spot of fresh pink where the dome is highest, off-centre
  c.fillStyle = "rgba(246,190,206,0.45)";
  c.beginPath(); c.ellipse(S / 2 - 14, S / 2 - 10, 8, 5, -0.5, 0, 7); c.fill();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // ---- body: 12-sided irregular disc, 3 bands, flared foot, rolled rim, dished top ----
  const N = 12;
  const RX = 0.0112, RZ = 0.0092;
  // outline irregularity: scalloped, with one deeper bite and one bulge
  const lump = [1.0, 0.95, 1.08, 0.84, 0.97, 1.08, 1.02, 0.93, 1.07, 1.1, 0.95, 1.02];
  // [radius scale, height]
  const rings = [[1.04, 0.0000], [1.0, 0.0017], [0.92, 0.0030], [0.62, 0.0032]];
  const pos = [], uv = [];
  const put = (x, y, z) => { pos.push(x, y, z); uv.push(0.5 + x / WORLD, 0.5 + z / WORLD); };
  rings.forEach(([rs, h], ri) => {
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + 0.2;
      const k = rs * (ri === 3 ? 0.85 + 0.25 * lump[(i + 4) % N] : lump[i]);
      const hh = h + (ri === 2 ? 0.0004 * (lump[(i + 6) % N] - 1) * 5 : 0) + (ri === 3 ? 0.0006 * (lump[(i + 2) % N] - 1) * 4 : 0);
      put(Math.cos(a) * RX * k, Math.max(0, hh), Math.sin(a) * RZ * k);
    }
  });
  // centre: a shallow dimple, off to one side (pressed by a heel), lower than the top ring
  put(0.0008, 0.0023, 0.0004);
  const centre = rings.length * N;
  const idx = [];
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, a = r * N + i, b = r * N + j, c2 = (r + 1) * N + i, d = (r + 1) * N + j;
      idx.push(a, c2, b, b, c2, d);
    }
  }
  for (let i = 0; i < N; i++) idx.push((rings.length - 1) * N + i, centre, (rings.length - 1) * N + (i + 1) % N);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.0 });
  const body = new THREE.Mesh(geo, mat);
  body.name = "wad";
  g.add(body);

  // ---- smear: a thin tongue of gum pulled out and flattened on the ground, thinning to a thread ----
  // rows of (x, z-centre, half-width, height)
  const rows = [[0.0098, -0.0032, 0.0034, 0.0014], [0.0140, -0.0048, 0.0022, 0.0009], [0.0176, -0.0058, 0.0011, 0.0005], [0.0200, -0.0062, 0.0004, 0.0003]];
  const sp = [], su = [], si = [];
  rows.forEach(([x, z, w, h]) => {
    sp.push(x, 0, z - w, x, h, z, x, 0, z + w);
    for (let k = 0; k < 3; k++) su.push(0.5 + x / WORLD, 0.5 + (z + (k - 1) * w) / WORLD);
  });
  for (let i = 0; i < rows.length - 1; i++) {
    const a = i * 3, b = (i + 1) * 3;
    si.push(a, b + 1, b, a, a + 1, b + 1, a + 1, b + 2, b + 1, a + 1, a + 2, b + 2);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  sg.setAttribute("uv", new THREE.Float32BufferAttribute(su, 2));
  sg.setIndex(si);
  sg.computeVertexNormals();
  const smear = new THREE.Mesh(sg, mat);
  smear.name = "smear";
  g.add(smear);

  return g;
}
