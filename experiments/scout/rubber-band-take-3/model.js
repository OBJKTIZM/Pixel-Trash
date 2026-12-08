import * as THREE from "three";

// A plain rubber band dropped on the ground, as the real ones lie: a closed ring of tan
// strap, 5 mm wide, 178 mm round (89 mm laid flat), sitting in a slightly uneven oval with
// its wall leaning in places, one stretch slumped flat outward and one kinked. Old: faded,
// dusty, perished cracks across the strap and two small bites out of its edge (cut out by
// the texture's alpha). One mesh, a single strip, no twist, no figure-eight.
export default function make() {
  const N = 46;        // segments round the ring
  const W = 0.005;     // strap width
  const mm = 0.001;

  // texture: u along the strap, v across it (v = 1 is the top edge) ---------
  const S = 128;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.fillStyle = "#c79a62";
  g.fillRect(0, 0, S, S);
  // faded, uneven patches: pale sun-bleached and darker stained stretches
  for (let i = 0; i < 14; i++) {
    g.fillStyle = i % 2 ? "rgba(235,205,150,0.22)" : "rgba(120,75,35,0.20)";
    g.beginPath();
    g.ellipse(rnd() * S, rnd() * S, 8 + rnd() * 22, 30 + rnd() * 60, 0, 0, 7);
    g.fill();
  }
  // dust and grit
  for (let i = 0; i < 160; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(90,60,35,0.35)" : "rgba(240,225,190,0.35)";
    g.fillRect(rnd() * S, rnd() * S, 1, 1 + rnd() * 3);
  }
  // darker rolled edges, a soft ridge between
  const grad = g.createLinearGradient(0, 0, 0, S);
  grad.addColorStop(0, "rgba(70,40,15,0.75)");
  grad.addColorStop(0.14, "rgba(70,40,15,0.10)");
  grad.addColorStop(0.5, "rgba(255,230,180,0.10)");
  grad.addColorStop(0.86, "rgba(70,40,15,0.10)");
  grad.addColorStop(1, "rgba(70,40,15,0.75)");
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  // perished cracks across the strap, each a short dark slash
  for (let i = 0; i < 26; i++) {
    const x = rnd() * S, y = rnd() * S * 0.8, l = 30 + rnd() * 70;
    g.strokeStyle = i % 3 ? "rgba(60,30,10,0.55)" : "rgba(235,215,170,0.5)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rnd() - 0.5) * 3, y + l);
    g.stroke();
  }
  // bites out of the edge: cut clear, then the torn rim darkened
  const bite = (x, edgeTop, w, h) => {
    const y0 = edgeTop ? 0 : S;
    g.save();
    g.globalCompositeOperation = "destination-out";
    g.beginPath();
    g.moveTo(x - w, y0);
    g.lineTo(x - w * 0.3, y0 + (edgeTop ? h : -h));
    g.lineTo(x + w * 0.5, y0 + (edgeTop ? h * 0.6 : -h * 0.6));
    g.lineTo(x + w, y0);
    g.closePath();
    g.fill();
    g.restore();
  };
  bite(38, true, 7, 52);
  bite(97, false, 5, 40);
  bite(8, true, 3, 24);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;

  // outline on the ground, in mm: a slightly uneven oval (one flatter side, one dent) -----
  const outline = (t) => {
    const x = 36 * Math.cos(t) * (1 + 0.07 * Math.sin(t) + 0.03 * Math.cos(2 * t));
    const z = 17 * Math.sin(t) * (1 + 0.10 * Math.cos(t) - 0.06 * Math.exp(-Math.pow(t - 4.5, 2) * 3));
    return [x, z];
  };
  // scale so the strap is 178 mm round
  let per = 0, prev = outline(0);
  for (let i = 1; i <= 720; i++) {
    const q = outline((i / 720) * Math.PI * 2);
    per += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
    prev = q;
  }
  const sc = 178 / per;

  // lean of the wall, radians, positive = top edge outward ---------------
  const gauss = (t, c, w) => {
    let d = t - c;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    return Math.exp(-Math.pow(d / w, 2));
  };
  const lean = (t) =>
    0.5 + 0.16 * Math.sin(2 * t + 1)
    + 1.2 * gauss(t, 2.3, 0.45)        // slumped flat outward on the far-left side
    - 0.45 * gauss(t, 5.3, 0.4)         // leaning in on the near side
    + 0.45 * gauss(t, 0.6, 0.12);      // a kink: a short crease where it flips out

  const pos = [], uv = [], nor = [], idx = [];
  const out = new THREE.Vector3(), tan = new THREE.Vector3();
  for (let k = 0; k <= N; k++) {
    const t = (k % N) / N * Math.PI * 2;
    const e = 0.001;
    const a = outline(t - e), b = outline(t + e), c = outline(t);
    tan.set((b[0] - a[0]) * sc, 0, (b[1] - a[1]) * sc).normalize();
    out.set(tan.z, 0, -tan.x);
    if (out.x * c[0] + out.z * c[1] < 0) out.negate();
    const l = lean(t);
    const dir = new THREE.Vector3().copy(out).multiplyScalar(Math.sin(l)).setY(Math.cos(l));
    const B = new THREE.Vector3(c[0] * sc * mm, 0.0004, c[1] * sc * mm);
    const T = B.clone().addScaledVector(dir, W);
    // keep the slumped stretch resting on the ground
    if (T.y < 0.0004) T.y = 0.0004;
    pos.push(B.x, B.y, B.z, T.x, T.y, T.z);
    const n = new THREE.Vector3().crossVectors(tan, dir).normalize();
    if (n.dot(out) < 0) n.negate();
    nor.push(n.x, n.y, n.z, n.x, n.y, n.z);
    uv.push(k / N, 0, k / N, 1);
  }
  for (let k = 0; k < N; k++) {
    const a = k * 2, b = (k + 1) * 2;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, 0, -(bb.min.z + bb.max.z) / 2);

  const mat = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.65, metalness: 0, side: THREE.DoubleSide,
    alphaTest: 0.5,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "rubber band";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
