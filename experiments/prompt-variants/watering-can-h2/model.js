import * as THREE from "three";

// Rusty galvanised-steel watering can, about 10 litres. Spout points to +Z.

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeTexture() {
  const N = 512;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d");
  const r = rng(7);

  // faded sage-green enamel paint
  g.fillStyle = "#5f7660";
  g.fillRect(0, 0, N, N);
  // large soft mottling
  for (let i = 0; i < 260; i++) {
    const x = r() * N, y = r() * N, rad = 10 + r() * 50;
    const l = 36 + r() * 18;
    g.fillStyle = `hsla(${110 + r() * 25},${14 + r() * 10}%,${l}%,0.12)`;
    g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  // vertical drip streaks (u runs around the can, v along the profile)
  for (let i = 0; i < 70; i++) {
    const x = r() * N, y = r() * N * 0.8, w = 2 + r() * 6, h = 30 + r() * 150;
    g.fillStyle = `rgba(70,45,25,${0.1 + r() * 0.2})`;
    g.fillRect(x, y, w, h);
  }
  // rust blooms: dark orange cores, lighter halos
  for (let i = 0; i < 45; i++) {
    const x = r() * N, y = r() * N, rad = 8 + r() * 36;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, "rgba(120,52,20,0.95)");
    gr.addColorStop(0.55, "rgba(150,76,30,0.6)");
    gr.addColorStop(1, "rgba(150,76,30,0)");
    g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  // bare galvanised flecks where paint chipped
  for (let i = 0; i < 260; i++) {
    const x = r() * N, y = r() * N, s = 1 + r() * 4;
    g.fillStyle = r() < 0.5 ? "rgba(168,172,170,0.85)" : "rgba(90,50,26,0.9)";
    g.fillRect(x, y, s * (1 + r() * 2), s);
  }
  // scratches
  g.lineWidth = 1;
  for (let i = 0; i < 60; i++) {
    const x = r() * N, y = r() * N;
    g.strokeStyle = "rgba(190,190,180,0.35)";
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 50, y + (r() - 0.5) * 50); g.stroke();
  }
  // faint invented stencil on the body (sits at u~0.5 front side of the lathe)
  g.fillStyle = "rgba(235,230,210,0.5)";
  g.fillRect(230, 200, 52, 5);
  g.fillRect(238, 212, 36, 5);
  g.fillRect(250, 184, 12, 13);
  // dark patch used for the rose's face
  g.fillStyle = "#17120e";
  g.fillRect(N - 24, N - 24, 24, 24);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Tube along a curve with an elliptical section (rx across the x axis, ry the other way).
function tube(curve, segs, sides, rxFn, ryFn, uvScale = 1) {
  const pos = [], uv = [], idx = [];
  const pts = curve.getSpacedPoints(segs);
  const up = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const tan = curve.getTangentAt(t).normalize();
    const n = up.clone().sub(tan.clone().multiplyScalar(up.dot(tan))).normalize(); // x-ish
    const b = new THREE.Vector3().crossVectors(tan, n).normalize();
    const rx = rxFn(t), ry = ryFn(t);
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const p = pts[i].clone()
        .addScaledVector(n, Math.cos(a) * rx)
        .addScaledVector(b, Math.sin(a) * ry);
      pos.push(p.x, p.y, p.z);
      uv.push((j / sides) * 0.25 * uvScale + 0.3, t * 0.5 * uvScale + 0.1);
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * (sides + 1) + j, b = a + sides + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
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
  const map = makeTexture();
  const mat = new THREE.MeshStandardMaterial({
    map, roughness: 0.62, metalness: 0.45, side: THREE.DoubleSide,
  });

  // ---- body: one lathe with a rolled top rim, a fill opening and a rolled foot ----
  const prof = [
    [0.0, 0.004],
    [0.108, 0.0],
    [0.122, 0.006],   // foot bead
    [0.122, 0.016],
    [0.119, 0.022],
    [0.113, 0.15],    // wall tapers in a little
    [0.106, 0.232],
    [0.112, 0.240],   // rim bead
    [0.106, 0.2465],
    [0.095, 0.2385],  // shoulder dips toward the fill opening
    [0.088, 0.246],
    [0.075, 0.236],
    [0.070, 0.20],    // inner wall down into the can
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const bodyGeo = new THREE.LatheGeometry(prof, 18);
  // dents: a big soft one on the left flank, a small crease at the back, a squashed rim
  const P = bodyGeo.attributes.position;
  const v = new THREE.Vector3();
  const dents = [
    { c: new THREE.Vector3(-0.115, 0.12, 0.02), r: 0.07, d: 0.016 },
    { c: new THREE.Vector3(0.06, 0.05, -0.10), r: 0.04, d: 0.008 },
    { c: new THREE.Vector3(0.09, 0.24, 0.05), r: 0.05, d: 0.012 },
  ];
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    if (v.y < 0.01 && Math.hypot(v.x, v.z) < 0.1) continue;
    for (const dn of dents) {
      const dist = v.distanceTo(dn.c);
      if (dist < dn.r) {
        const f = Math.pow(1 - dist / dn.r, 2) * dn.d;
        const rr = Math.hypot(v.x, v.z) || 1;
        v.x -= (v.x / rr) * f; v.z -= (v.z / rr) * f;
      }
    }
    P.setXYZ(i, v.x, v.y, v.z);
  }
  bodyGeo.computeVertexNormals();
  group.add(new THREE.Mesh(bodyGeo, mat));

  // ---- spout: long tube from low on the front wall, rising and flaring to a rose ----
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.05, 0.07),
    new THREE.Vector3(0.0, 0.09, 0.18),
    new THREE.Vector3(0.0, 0.16, 0.285),
    new THREE.Vector3(0.0, 0.245, 0.38),
    new THREE.Vector3(0.0, 0.31, 0.45),
  ]);
  const spoutGeo = tube(spoutCurve, 7, 10,
    t => 0.042 - 0.026 * t, t => 0.042 - 0.026 * t, 2);
  group.add(new THREE.Mesh(spoutGeo, mat));

  // rose: flared cone with a dark perforated face, tilted along the spout end (slightly bent)
  const end = spoutCurve.getPoint(1);
  const dir = spoutCurve.getTangent(1).normalize();
  dir.x += 0.05; dir.normalize();
  const roseGeo = new THREE.CylinderGeometry(0.052, 0.02, 0.058, 12, 1, true);
  roseGeo.translate(0, 0.029, 0);
  const rose = new THREE.Mesh(roseGeo, mat);
  rose.position.copy(end).addScaledVector(dir, -0.012);
  rose.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  group.add(rose);
  // dark face
  const faceGeo = new THREE.CircleGeometry(0.048, 12);
  const fuv = faceGeo.attributes.uv;
  for (let i = 0; i < fuv.count; i++) fuv.setXY(i, 0.975, 0.025);
  const face = new THREE.Mesh(faceGeo, mat);
  face.position.copy(rose.position).addScaledVector(dir, 0.058);
  face.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
  group.add(face);
  // raised lip ring at the rose's back, covering the spout joint
  const lipGeo = new THREE.TorusGeometry(0.03, 0.008, 5, 12);
  const lip = new THREE.Mesh(lipGeo, mat);
  lip.position.copy(rose.position).addScaledVector(dir, 0.004);
  lip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
  group.add(lip);

  // ---- rear handle: a flat strap loop from the shoulder down to the lower back ----
  const rear = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.215, -0.105),
    new THREE.Vector3(0, 0.255, -0.15),
    new THREE.Vector3(0, 0.215, -0.205),
    new THREE.Vector3(0, 0.13, -0.225),
    new THREE.Vector3(0, 0.05, -0.185),
    new THREE.Vector3(0, 0.035, -0.105),
  ]);
  group.add(new THREE.Mesh(tube(rear, 14, 6, () => 0.017, () => 0.0065, 2), mat));

  // ---- top bow: round bar arching over the fill opening, bent a little ----
  const bow = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.002, 0.225, -0.108),
    new THREE.Vector3(0.0, 0.32, -0.085),
    new THREE.Vector3(0.012, 0.372, -0.0),
    new THREE.Vector3(0.0, 0.325, 0.085),
    new THREE.Vector3(0.0, 0.232, 0.108),
  ]);
  group.add(new THREE.Mesh(tube(bow, 12, 6, () => 0.0085, () => 0.0085, 2), mat));

  // small riveted tabs where the bow and strap meet the rim
  const tabGeo = new THREE.BoxGeometry(0.04, 0.012, 0.03);
  for (const [z, y, rot] of [[-0.108, 0.22, 0.3], [0.108, 0.226, -0.3]]) {
    const tab = new THREE.Mesh(tabGeo, mat);
    tab.position.set(0, y, z);
    tab.rotation.x = rot;
    group.add(tab);
  }

  return group;
}
