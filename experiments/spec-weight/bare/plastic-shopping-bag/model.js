import * as THREE from "three";

// Plastic shopping bag, tied shut at the neck, slumped on the ground.
// Real size ~0.34 w x 0.2 d x 0.46 h (handles reach ~0.62). Front faces +Z.

function hash(i) {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function makeTexture() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");

  // sun-bleached yellow plastic
  g.fillStyle = "#d4b94e";
  g.fillRect(0, 0, S, S);
  // fade patches
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(230,220,170,${0.08 + hash(i) * 0.12})`;
    g.beginPath();
    g.ellipse(hash(i + 50) * S, hash(i + 80) * S, 30 + hash(i + 3) * 60, 20 + hash(i + 9) * 40, hash(i) * 3, 0, 7);
    g.fill();
  }

  // red band near the top, thinner dark band lower
  g.fillStyle = "#b5352b";
  g.fillRect(0, 70, S, 22);

  // front print (front is at u = 0.5 -> x = 256)
  g.textAlign = "center";
  g.fillStyle = "#b5352b";
  g.font = "bold 62px Arial, Helvetica, sans-serif";
  g.fillText("THANK", 256, 205);
  g.fillText("YOU", 256, 265);
  // smiley
  g.beginPath();
  g.arc(256, 345, 46, 0, 7);
  g.fillStyle = "#e8d56a";
  g.fill();
  g.lineWidth = 7;
  g.strokeStyle = "#b5352b";
  g.stroke();
  g.fillStyle = "#b5352b";
  g.fillRect(238, 322, 8, 20);
  g.fillRect(266, 322, 8, 20);
  g.beginPath();
  g.arc(256, 350, 24, 0.15, Math.PI - 0.15);
  g.lineWidth = 6;
  g.stroke();

  // back print: small repeat, at the seam (u = 0 / 1)
  g.font = "bold 40px Arial, Helvetica, sans-serif";
  g.fillStyle = "#b5352b";
  g.textAlign = "left";
  g.fillText("THANK", 12, 230);
  g.fillText("YOU", 12, 275);
  g.textAlign = "right";
  g.fillText("HAVE A", 500, 230);
  g.fillText("NICE DAY", 500, 275);

  // creases: light and dark lines
  for (let i = 0; i < 40; i++) {
    const x = hash(i + 200) * S, y = hash(i + 240) * S;
    const len = 40 + hash(i + 7) * 90, a = (hash(i + 17) - 0.5) * 1.6 + Math.PI / 2;
    g.strokeStyle = i % 2 ? "rgba(255,248,210,0.35)" : "rgba(80,55,10,0.28)";
    g.lineWidth = 2 + hash(i + 33) * 3;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    g.stroke();
  }

  // torn hole showing dark contents, lower left of the front
  g.fillStyle = "#2a2118";
  g.beginPath();
  g.moveTo(300, 380);
  g.lineTo(325, 368);
  g.lineTo(336, 388);
  g.lineTo(362, 384);
  g.lineTo(350, 412);
  g.lineTo(324, 422);
  g.lineTo(310, 406);
  g.closePath();
  g.fill();
  g.strokeStyle = "rgba(255,245,200,0.6)";
  g.lineWidth = 3;
  g.stroke();

  // grime toward the bottom
  const grad = g.createLinearGradient(0, S * 0.55, 0, S);
  grad.addColorStop(0, "rgba(70,50,25,0)");
  grad.addColorStop(1, "rgba(70,50,25,0.65)");
  g.fillStyle = grad;
  g.fillRect(0, S * 0.55, S, S * 0.45);
  for (let i = 0; i < 30; i++) {
    g.fillStyle = `rgba(60,45,25,${0.15 + hash(i + 400) * 0.25})`;
    g.beginPath();
    g.arc(hash(i + 410) * S, 330 + hash(i + 450) * 182, 6 + hash(i + 470) * 22, 0, 7);
    g.fill();
  }
  // drips from the top
  for (let i = 0; i < 8; i++) {
    g.fillStyle = "rgba(80,60,30,0.22)";
    g.fillRect(hash(i + 600) * S, 0, 5 + hash(i + 610) * 8, 100 + hash(i + 620) * 200);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ribbon along a curve (flat handle strap), double sided
function ribbon(points, width, side) {
  const curve = new THREE.CatmullRomCurve3(points);
  const n = 8;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = curve.getPoint(t);
    const w = width * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 5 + 0.2))) * 0.5 + width * 0.25;
    pos.push(p.x - side.x * w, p.y - side.y * w, p.z - side.z * w, p.x + side.x * w, p.y + side.y * w, p.z + side.z * w);
    uv.push(0.05, 0.9, 0.12, 0.9);
    if (i < n) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export default function make() {
  const group = new THREE.Group();
  group.name = "plastic-shopping-bag";

  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.45,
    metalness: 0,
    flatShading: true,
    side: THREE.DoubleSide,
  });

  // ---- body: lofted rings, superellipse cross section ----
  const N = 12; // sides
  // [y, half width, half depth, x offset, z offset]
  const rings = [
    [0.0, 0.15, 0.085, 0, 0],
    [0.06, 0.175, 0.105, 0, 0.005],
    [0.17, 0.185, 0.115, 0.005, 0.01],
    [0.29, 0.17, 0.105, 0.02, 0.0],
    [0.37, 0.12, 0.08, 0.035, -0.01],
    [0.43, 0.04, 0.035, 0.05, -0.02],
  ];
  const pos = [], uv = [], idx = [];
  const exp = 2.0 / 2.8; // squarish
  rings.forEach((r, ri) => {
    const [y, a, b, ox, oz] = r;
    for (let k = 0; k <= N; k++) {
      const th = (k / N) * Math.PI * 2;
      const s = Math.sin(th), c = -Math.cos(th); // front (+z) at k = N/2
      let x = -a * Math.sign(s) * Math.pow(Math.abs(s), exp);
      let z = b * Math.sign(c) * Math.pow(Math.abs(c), exp);
      const j = 0.8 + hash(ri * 31 + (k % N) * 7) * 0.4; // crumple
      const fr = ri === 0 ? 1 : j;
      x = x * fr + ox;
      z = z * fr + oz;
      // a lumpy bulge on the front, where the contents press out
      let yy = y;
      if (ri === 2 || ri === 3) {
        if (k % N === N / 2 + 1) z += 0.02;
        if (k % N === N / 2 - 2) z += 0.015;
      }
      if (ri === 0) yy = 0.002 + hash(k) * 0.004;
      pos.push(x, yy, z);
      uv.push(k / N, ri === 0 ? 0.0 : ri === rings.length - 1 ? 0.92 : (y / 0.43) * 0.92);
    }
  });
  const W = N + 1;
  for (let ri = 0; ri < rings.length - 1; ri++) {
    for (let k = 0; k < N; k++) {
      const a = ri * W + k, b = a + 1, c2 = a + W, d = c2 + 1;
      idx.push(a, c2, b, b, c2, d);
    }
  }
  // bottom cap (fan)
  const bc = pos.length / 3;
  pos.push(0, 0.002, 0);
  uv.push(0.5, 0.02);
  for (let k = 0; k < N; k++) idx.push(bc, k, k + 1);

  // gathered, frilled neck above the knot: zig-zag ring
  const topRing = (rings.length - 1) * W;
  const fr0 = pos.length / 3;
  const nox = 0.05, noz = -0.02;
  for (let k = 0; k <= N; k++) {
    const th = (k / N) * Math.PI * 2;
    const big = k % 2 === 0;
    const rad = big ? 0.062 : 0.04;
    const h = big ? 0.47 + hash(k + 90) * 0.025 : 0.445;
    pos.push(nox + Math.sin(th) * rad, h, noz - Math.cos(th) * rad * 0.8);
    uv.push(k / N, 0.97);
  }
  for (let k = 0; k < N; k++) {
    const a = topRing + k, b = a + 1, c2 = fr0 + k, d = c2 + 1;
    idx.push(a, c2, b, b, c2, d);
  }
  // central dip so the frill doesn't show a hole
  const dip = pos.length / 3;
  pos.push(nox, 0.44, noz);
  uv.push(0.5, 0.95);
  for (let k = 0; k < N; k++) idx.push(dip, fr0 + k + 1, fr0 + k);

  const bodyGeo = new THREE.BufferGeometry();
  bodyGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  bodyGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  bodyGeo.setIndex(idx);
  bodyGeo.computeVertexNormals();
  const body = new THREE.Mesh(bodyGeo, mat);
  body.name = "body";
  group.add(body);

  // ---- knot: small lumpy lump at the neck ----
  const knotGeo = new THREE.IcosahedronGeometry(0.036, 0);
  const kp = knotGeo.attributes.position;
  for (let i = 0; i < kp.count; i++) {
    const f = 0.8 + hash(i * 3 + 5) * 0.45;
    kp.setXYZ(i, kp.getX(i) * f * 1.1, kp.getY(i) * f * 0.85, kp.getZ(i) * f);
  }
  knotGeo.computeVertexNormals();
  const uvk = [];
  for (let i = 0; i < kp.count; i++) uvk.push(0.5 + (i % 3) * 0.02, 0.5 + (i % 5) * 0.01);
  knotGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvk, 2));
  const knot = new THREE.Mesh(knotGeo, mat);
  knot.position.set(0.05, 0.46, -0.02);
  knot.name = "knot";
  group.add(knot);

  // ---- handles ----
  const K = new THREE.Vector3(0.05, 0.47, -0.02);
  // handle A: stands up and leans, flops over to the left
  const hA = ribbon(
    [
      K,
      new THREE.Vector3(0.05, 0.56, -0.02),
      new THREE.Vector3(0.0, 0.64, -0.01),
      new THREE.Vector3(-0.07, 0.64, 0.0),
      new THREE.Vector3(-0.12, 0.57, 0.02),
      new THREE.Vector3(-0.13, 0.5, 0.03),
      new THREE.Vector3(-0.1, 0.43, 0.04),
      new THREE.Vector3(-0.04, 0.42, 0.035),
    ],
    0.045,
    new THREE.Vector3(0, 0, 1)
  );
  const mA = new THREE.Mesh(hA, mat);
  mA.name = "handle-up";
  group.add(mA);
  // handle B: drapes over the right shoulder and rests against the side
  const hB = ribbon(
    [
      K,
      new THREE.Vector3(0.11, 0.5, 0.0),
      new THREE.Vector3(0.18, 0.44, 0.04),
      new THREE.Vector3(0.2, 0.36, 0.09),
      new THREE.Vector3(0.2, 0.28, 0.12),
      new THREE.Vector3(0.18, 0.22, 0.125),
    ],
    0.042,
    new THREE.Vector3(0, 0, 1)
  );
  const mB = new THREE.Mesh(hB, mat);
  mB.name = "handle-drape";
  group.add(mB);

  return group;
}
