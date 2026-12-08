import * as THREE from "three";

// Chewed, spat-out gum wad, flattened onto the ground. About 34 x 28 x 11 mm.
export default function make() {
  const g = new THREE.Group();
  g.name = "gum wad";

  // ---- texture (128 px): top-down planar map, dirty pink gum ----
  const S = 128;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  c.fillStyle = "#bf8e96"; c.fillRect(0, 0, S, S);
  // mottled grey-pink patches (old, trodden gum)
  for (let i = 0; i < 70; i++) {
    const v = rnd();
    c.fillStyle = v < 0.5 ? "rgba(125,110,108,0.22)" : v < 0.8 ? "rgba(222,172,182,0.2)" : "rgba(80,66,62,0.2)";
    c.beginPath(); c.arc(rnd() * S, rnd() * S, 8 + rnd() * 18, 0, 7); c.fill();
  }
  // chew creases
  c.strokeStyle = "rgba(110,64,78,0.55)"; c.lineWidth = 2; c.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    const x = 34 + rnd() * 60, y = 34 + rnd() * 60, a = rnd() * 6.28, l = 8 + rnd() * 12;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a + 1) * l * .5, y + Math.sin(a + 1) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  // shoe-tread print: parallel dark grooves pressed into one side
  c.strokeStyle = "rgba(80,66,62,0.32)"; c.lineWidth = 2.5;
  for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(70 + k * 9, 40); c.lineTo(62 + k * 9, 90); c.stroke(); }
  // grit and grime specks
  for (let i = 0; i < 160; i++) {
    c.fillStyle = rnd() < 0.7 ? "rgba(40,36,34,0.7)" : "rgba(190,180,170,0.8)";
    const r = 0.6 + rnd() * 1.6; c.fillRect(rnd() * S, rnd() * S, r, r);
  }
  // pale chewed-through edge
  c.strokeStyle = "rgba(240,205,212,0.35)"; c.lineWidth = 6;
  c.beginPath(); c.arc(S / 2, S / 2, 52, 0, 7); c.stroke();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // ---- body: 9 segments x 4 rings, flat bottom, lumpy dome ----
  const N = 10;
  // [radius scale, height] per ring; stretched in x, squashed in z
  const rings = [[1.0, 0.0005], [1.06, 0.0035], [0.86, 0.0082], [0.52, 0.0108]];
  const lump = [1.0, 0.93, 1.06, 0.97, 1.09, 0.92, 1.04, 0.95, 1.08, 0.96]; // outline irregularity
  const jitter = [0.0, 0.0006, -0.0004, 0.0005, 0.0, -0.0006, 0.0004, 0.0, -0.0003, 0.0004];
  const RX = 0.0170, RZ = 0.0130;
  const pos = [], uv = [];
  rings.forEach(([rs, h], ri) => {
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + 0.15;
      const k = rs * lump[i] * (ri === 3 ? 0.9 + 0.2 * lump[(i + 3) % N] : 1);
      const x = Math.cos(a) * RX * k, z = Math.sin(a) * RZ * k;
      const y = h + (ri >= 2 ? jitter[i] : 0) + (ri === 3 ? 0.0012 * (lump[(i + 5) % N] - 1) : 0);
      pos.push(x, y, z);
      uv.push(0.5 + x / 0.04, 0.5 + z / 0.04);
    }
  });
  // apex, slightly off-centre with a chewed dimple beside it
  pos.push(0.0016, 0.0112, -0.0006); uv.push(0.5 + 0.0016 / 0.04, 0.5 - 0.0006 / 0.04);
  const apex = rings.length * N;
  const idx = [];
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, a = r * N + i, b = r * N + j, c2 = (r + 1) * N + i, d = (r + 1) * N + j;
      idx.push(a, c2, b, b, c2, d);
    }
  }
  for (let i = 0; i < N; i++) idx.push((rings.length - 1) * N + i, apex, (rings.length - 1) * N + (i + 1) % N);
  // flatten the underside normal handling: fine, it sits on the ground
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.0 });
  const body = new THREE.Mesh(geo, mat);
  body.name = "wad";
  g.add(body);

  // ---- stretched strand: a string of gum pulled out and stuck down ----
  const sp = [], su = [], si = [];
  const path = [[0.0120, -0.0040, 0.0046], [0.0200, -0.0078, 0.0032], [0.0275, -0.0100, 0.0022], [0.0345, -0.0105, 0.0016]];
  path.forEach(([x, z, w], i) => {
    const h = [0.0048, 0.0036, 0.0028, 0.0022][i];
    // each path point: left, right at ground, and a raised middle ridge
    sp.push(x, 0.0005, z - w, x, 0.0005, z + w, x, h, z);
    for (let k = 0; k < 3; k++) su.push(0.5 + x / 0.04, 0.5 + (z + (k - 1) * w) / 0.04);
  });
  for (let i = 0; i < path.length - 1; i++) {
    const a = i * 3, b = (i + 1) * 3;
    si.push(a, b + 2, b, a, a + 2, b + 2, a + 2, b + 1, b + 2, a + 2, a + 1, b + 1);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  sg.setAttribute("uv", new THREE.Float32BufferAttribute(su, 2));
  sg.setIndex(si);
  sg.computeVertexNormals();
  const strand = new THREE.Mesh(sg, mat);
  strand.name = "strand";
  g.add(strand);

  return g;
}
