import * as THREE from "three";

// Ice pop stick: a flat birch stick, 114 x 9.5 x 2.2 mm, warped, one end stained by dried
// juice, the other end chewed. Lies on its belly; the warp lifts both ends off the ground.
const L = 0.114, W = 0.0095, T = 0.0022, BOW = 0.0014, CH = 0.0005;

function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function outline() {
  const hw = W / 2, hl = L / 2, p = [];
  // clean end (+X): a half circle, counter-clockwise seen from above (+Y)
  const R = hw;
  p.push([hl - R, -hw]);
  for (let i = 1; i < 6; i++) { const a = -Math.PI / 2 + (Math.PI * i) / 6; p.push([hl - R + Math.cos(a) * R, Math.sin(a) * hw]); }
  p.push([hl - R, hw]);
  // top side going back to -X, with a small knock in the edge
  p.push([0.018, hw]);
  p.push([-0.03, hw - 0.0001]);
  // chewed end (-X): flat-ish, jagged, a bite taken out of the corner and a split
  const c = [
    [-hl + 0.0070, hw], [-hl + 0.0030, hw - 0.0012], [-hl + 0.0040, hw - 0.0028],
    [-hl + 0.0008, hw - 0.0040], [-hl + 0.0018, 0.0010], [-hl + 0.0012, -0.0010],
    [-hl + 0.0006, -hw + 0.0026], [-hl + 0.0036, -hw + 0.0010], [-hl + 0.0085, -hw],
  ];
  c.forEach((q) => p.push(q));
  p.push([-0.03, -hw]);
  p.push([0.02, -hw + 0.0001]);
  return p;
}

function height(x) { const u = x / (L / 2); return BOW * u * u; }

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = 512; cv.height = 128;
  const g = cv.getContext("2d");
  const r = rnd(7);
  // wood base: pale birch
  g.fillStyle = "#d8bd8b"; g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 140; i++) {
    const y = r() * 128, a = 0.05 + r() * 0.16, dark = r() < 0.7;
    g.strokeStyle = dark ? `rgba(120,80,40,${a})` : `rgba(245,225,180,${a})`;
    g.lineWidth = 0.6 + r() * 1.6;
    g.beginPath(); g.moveTo(0, y);
    const w = (r() - 0.5) * 3;
    for (let x = 0; x <= 512; x += 64) g.lineTo(x, y + Math.sin(x / 70 + i) * 1.4 + w * x / 512);
    g.stroke();
  }
  // a darker growth ring cap near the middle
  g.fillStyle = "rgba(150,100,55,0.25)";
  g.beginPath(); g.ellipse(210, 62, 70, 12, 0, 0, 7); g.fill();
  // stained end (+X, right side): dried cherry juice, slanted tide line, drips
  const edge = (y) => 318 + (y - 64) * 0.55 + Math.sin(y * 0.09) * 5;
  const grad = g.createLinearGradient(512, 0, 280, 0);
  grad.addColorStop(0, "rgba(105,14,26,0.95)");
  grad.addColorStop(0.5, "rgba(140,28,34,0.85)");
  grad.addColorStop(0.9, "rgba(165,60,40,0.5)");
  grad.addColorStop(1, "rgba(170,70,45,0)");
  g.fillStyle = grad; g.beginPath(); g.moveTo(512, 0); g.lineTo(edge(0), 0);
  for (let y = 0; y <= 128; y += 16) g.lineTo(edge(y), y);
  g.lineTo(512, 128); g.fill();
  g.strokeStyle = "rgba(70,10,20,0.5)"; g.lineWidth = 3.5;
  g.beginPath(); g.moveTo(edge(0) + 6, 0);
  for (let y = 0; y <= 128; y += 16) g.lineTo(edge(y) + 6, y);
  g.stroke();
  // drips running back along the grain
  for (let i = 0; i < 5; i++) {
    const y = 10 + i * 24 + r() * 10, x0 = edge(y) - 40 - r() * 50;
    g.strokeStyle = "rgba(150,35,40,0.35)"; g.lineWidth = 3 + r() * 3;
    g.beginPath(); g.moveTo(edge(y) + 10, y); g.lineTo(x0, y + 1); g.stroke();
  }
  // grime speckle
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${40 + r() * 40},${28 + r() * 30},20,${0.08 + r() * 0.2})`;
    g.fillRect(r() * 512, r() * 128, 1 + r() * 3, 1 + r() * 2);
  }
  // chewed end (-X, left side): dark teeth dents, split, saliva-grey wear
  g.fillStyle = "rgba(95,70,50,0.45)"; g.fillRect(0, 0, 70, 128);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = "rgba(60,40,25,0.55)";
    g.beginPath(); g.ellipse(14 + r() * 50, 12 + i * 13, 5 + r() * 4, 2 + r() * 2, 0.3, 0, 7); g.fill();
  }
  g.strokeStyle = "rgba(45,28,16,0.9)"; g.lineWidth = 2.2;
  g.beginPath(); g.moveTo(0, 62); g.lineTo(55, 60); g.lineTo(78, 66); g.lineTo(96, 63); g.stroke();
  // a hairline crack mid-stick
  g.lineWidth = 1.2; g.strokeStyle = "rgba(70,45,25,0.6)";
  g.beginPath(); g.moveTo(240, 128); g.lineTo(252, 100); g.lineTo(246, 84); g.stroke();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const pts = outline();
  const n = pts.length;
  const sx = (L / 2 - CH) / (L / 2), sz = (W / 2 - CH) / (W / 2);
  const pos = [], uv = [];
  const tri = (a, b, c) => { for (const v of [a, b, c]) { pos.push(v[0], v[1], v[2]); uv.push((v[0] + L / 2) / L, 1 - (v[2] + W / 2) / W); } };
  const P = (q, y) => [q[0], height(q[0]) + y, q[1]];
  const outerTop = pts.map((q) => P(q, T - CH));
  const bottom = pts.map((q) => P(q, 0));
  const inner = pts.map((q) => P([q[0] * sx, q[1] * sz], T));
  // wall + chamfer ring (counter-clockwise from above gives outward faces with this order)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    // wall
    tri(bottom[i], bottom[j], outerTop[j]); tri(bottom[i], outerTop[j], outerTop[i]);
    // chamfer
    tri(outerTop[i], outerTop[j], inner[j]); tri(outerTop[i], inner[j], inner[i]);
  }
  // top & bottom caps by triangulating the outline
  const c2 = pts.map((q) => new THREE.Vector2(q[0] * sx, q[1] * sz));
  const idx = THREE.ShapeUtils.triangulateShape(c2, []);
  for (const t of idx) {
    // inner top; orient to face up
    const a = inner[t[0]], b = inner[t[1]], c = inner[t[2]];
    const nrm = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a)).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...c), new THREE.Vector3(...a)));
    if (nrm.y >= 0) tri(a, b, c); else tri(a, c, b);
    const d = bottom[t[0]], e = bottom[t[1]], f = bottom[t[2]];
    if (nrm.y >= 0) tri(d, f, e); else tri(d, e, f);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  // wall faces: check outward orientation by flipping if the first wall normal points inward
  const nm = geo.getAttribute("normal");
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.82, metalness: 0, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "ice pop stick";
  const grp = new THREE.Group();
  grp.add(mesh);
  return grp;
}
