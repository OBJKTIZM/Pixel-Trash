import * as THREE from "three";

// Plastic fork, baseline. 165 mm long, head 25 mm wide, four tines (one snapped).
// Units: millimetres in the tables, scaled to metres at the end.
// Lies flat, handle toward -Z, tines toward +Z. Same origin and texture as the detailed model.

const LEN = 165, HALF = LEN / 2;
const U_W = 41; // texture covers x -20.5..20.5 mm

function makeTexture() {
  const W = 512, H = 128; // 3 px per mm both ways
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const px = (z) => ((z + HALF) / LEN) * W;
  const py = (x) => (1 - (x + U_W / 2) / U_W) * H;

  // base: slightly dingy white plastic
  g.fillStyle = "#e6e4dc";
  g.fillRect(0, 0, W, H);
  // broad tonal drift
  for (let i = 0; i < 40; i++) {
    const x = rnd() * W, y = rnd() * H, r = 20 + rnd() * 50;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const dark = rnd() < 0.5;
    gr.addColorStop(0, dark ? "rgba(150,140,115,0.16)" : "rgba(255,255,250,0.2)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // grime stain across the handle end and one old brown smear
  let gr = g.createLinearGradient(0, 0, 90, 0);
  gr.addColorStop(0, "rgba(110,95,70,0.42)"); gr.addColorStop(1, "rgba(110,95,70,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 90, H);
  gr = g.createRadialGradient(px(-52), py(-1), 0, px(-52), py(-1), 34);
  gr.addColorStop(0, "rgba(120,92,55,0.5)"); gr.addColorStop(1, "rgba(120,92,55,0)");
  g.fillStyle = gr; g.fillRect(px(-52) - 40, 0, 80, H);
  // ground-in dirt: tines' tips and the gaps between them
  gr = g.createLinearGradient(px(62), 0, W, 0);
  gr.addColorStop(0, "rgba(70,62,48,0)"); gr.addColorStop(1, "rgba(70,62,48,0.45)");
  g.fillStyle = gr; g.fillRect(px(62), 0, W - px(62), H);
  // dark crotch (food residue where tines meet the head)
  gr = g.createRadialGradient(px(40), py(0), 0, px(40), py(0), 22);
  gr.addColorStop(0, "rgba(95,75,45,0.45)"); gr.addColorStop(1, "rgba(95,75,45,0)");
  g.fillStyle = gr; g.fillRect(px(40) - 25, 0, 50, H);
  // moulding seam: thin line down both edges of the handle
  g.strokeStyle = "rgba(120,115,100,0.35)"; g.lineWidth = 1;
  for (const x of [-4.6, 4.6]) { g.beginPath(); g.moveTo(px(-80), py(x)); g.lineTo(px(-34), py(x)); g.stroke(); }
  // rib line, a hair darker where the edges catch grime
  g.strokeStyle = "rgba(110,105,90,0.45)"; g.lineWidth = 1.5;
  for (const x of [-1.9, 1.9]) { g.beginPath(); g.moveTo(px(-79), py(x)); g.lineTo(px(-20), py(x)); g.stroke(); }
  // scratches
  for (let i = 0; i < 70; i++) {
    const x0 = rnd() * W, y0 = rnd() * H, a = (rnd() - 0.5) * 1.2, l = 6 + rnd() * 30;
    g.strokeStyle = rnd() < 0.5 ? "rgba(90,85,75,0.28)" : "rgba(255,255,255,0.45)";
    g.lineWidth = 0.7;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a) * l, y0 + Math.sin(a) * l); g.stroke();
  }
  // fine speckle
  for (let i = 0; i < 2200; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(80,72,60,0.12)" : "rgba(255,255,255,0.12)";
    g.fillRect(rnd() * W, rnd() * H, 1 + rnd(), 1 + rnd());
  }
  // stress whitening around the snapped tine's break
  gr = g.createRadialGradient(px(52), py(-10.5), 0, px(52), py(-10.5), 22);
  gr.addColorStop(0, "rgba(255,255,255,0.8)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(px(52) - 25, py(-10.5) - 25, 50, 50);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---- geometry. Vertices are [x, y, z] in mm.
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Orients every face away from the middle of its piece.
function piece(out, faces) {
  const pts = [...new Set(faces.flat())];
  const mid = pts.reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(pts.length);
  for (const [a, b, c] of faces) {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    const d = a.clone().add(b).add(c).divideScalar(3).sub(mid);
    n.dot(d) >= 0 ? out.push(a, b, c) : out.push(a, c, b);
  }
}
// Side faces between two rings. Ring corners go: bottom left, bottom right, then up and back over the top.
const sides = (A, B) => A.flatMap((_, i) => {
  const j = (i + 1) % A.length;
  return [[A[i], A[j], B[j]], [A[i], B[j], B[i]]];
});
const cap = (R) => R.slice(2).map((p, i) => [R[0], R[i + 1], p]);

// Handle: five sides. Flat bottom, two thin side walls, and a ridge on top that is the raised rib.
const handleRing = (z, w, y, wall, rib) => [V(-w, y, z), V(w, y, z), V(w, y + wall, z), V(0, y + wall + rib, z), V(-w, y + wall, z)];
// Head: four sides, flat.
const headRing = (z, w, y, t) => [V(-w, y, z), V(w, y, z), V(w, y + t, z), V(-w, y + t, z)];

function handleAndHead(step) {
  const out = [];
  const handle = [handleRing(-82.5, 3.6, 0, 1.5, 1.2), handleRing(-79, 4.8, 0, 1.5, 1.7), handleRing(-48, 5, 0, 1.5, 1.7), handleRing(-24, 3.5, 1.5, 1.5, 1.6)];
  if (step === "under") handle.splice(0, 2, handleRing(-82.5, 4.6, 0, 1.5, 1.6));
  for (let k = 0; k < handle.length - 1; k++) piece(out, [...sides(handle[k], handle[k + 1]), ...(k ? [] : cap(handle[0]))]);

  // neck to head: the ridge dies out into the flat top
  const [BL, BR, ER, A, EL] = handle[handle.length - 1];
  const mid = headRing(11, 11.5, 2.85, 1.4), end = headRing(44.5, 12.5, 2.3, 1.3);
  const [bl, br, tr, tl] = mid;
  piece(out, [[BL, BR, br], [BL, br, bl], [BR, ER, tr], [BR, tr, br], [ER, A, tr], [A, tl, tr], [A, EL, tl], [EL, BL, bl], [EL, bl, tl]]);
  piece(out, [...sides(mid, end), ...cap(end)]); // the end face shows through the gaps between the tines

  // Corners of the two faces where the ridge dies out that are shaded as flat top, so the fade has no hard slant.
  out.fade = [{ face: [ER, A, tr], flat: [A, tr] }, { face: [A, EL, tl], flat: [A, tl] }];
  return out;
}

// A whole tine: four sides from the head's end face to a blunt tip. 10 triangles.
function tine(out, c0, c1) {
  const A = headRing(44.5, 2, 2.3, 1.3), B = headRing(82.5, 1.15, 1.3, 0.9);
  A.forEach((p) => (p.x += c0));
  B.forEach((p) => (p.x += c1));
  piece(out, [...sides(A, B), ...cap(B)]);
}

// The snapped tine: the same, ending in a slanted break.
function snapped(out) {
  const A = headRing(44.5, 2, 2.3, 1.3);
  A.forEach((p) => (p.x -= 10.5));
  const B = [V(-11.96, 1.9, 59.5), V(-8.16, 1.9, 55.5), V(-8.16, 3.2, 62), V(-11.96, 3.2, 57)];
  piece(out, [...sides(A, B), ...cap(B)]);
}

function meshOf(name, tris, mat) {
  // flat faces; texture laid on from above, as on the detailed model
  const pos = new Float32Array(tris.length * 3), uv = new Float32Array(tris.length * 2);
  tris.forEach((p, i) => {
    pos.set([p.x * 0.001, p.y * 0.001, p.z * 0.001], i * 3);
    uv.set([(p.z + HALF) / LEN, (p.x + U_W / 2) / U_W], i * 2);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  for (const { face, flat } of tris.fade || []) {
    for (let i = 0; i < tris.length; i += 3) {
      if (!face.every((p) => tris.slice(i, i + 3).includes(p))) continue;
      tris.slice(i, i + 3).forEach((p, k) => { if (flat.includes(p)) geo.attributes.normal.setXYZ(i + k, 0, 1, 0); });
    }
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  return mesh;
}

export default function make(step) {
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.5, metalness: 0 });
  const group = new THREE.Group();
  group.name = "plastic fork";
  const whole = [];
  for (const [c0, c1] of [[-3.5, -3.3], [3.5, 3.3], [10.5, 9.4]]) tine(whole, c0, c1);
  const broken = [];
  snapped(broken);
  group.add(meshOf("handle and head", handleAndHead(step), mat), meshOf("tines", whole, mat), meshOf("snapped tine", broken, mat));
  return group;
}
