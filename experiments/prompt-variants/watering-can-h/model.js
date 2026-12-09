import * as THREE from "three";

// Rusty galvanised watering can, ~0.52 m long, 0.36 m tall. Spout points to +Z.
function makeTexture() {
  const S = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // base: dull galvanised grey-green paint
  g.fillStyle = "#55684a";
  g.fillRect(0, 0, S, S);
  // paint mottling
  for (let i = 0; i < 900; i++) {
    const v = 80 + rnd() * 50;
    g.fillStyle = `rgba(${v - 10},${v + 10},${v},0.10)`;
    const r = 6 + rnd() * 40;
    g.beginPath(); g.arc(rnd() * S, rnd() * S, r, 0, 7); g.fill();
  }
  // vertical drips / grime streaks
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(30,24,16,${0.05 + rnd() * 0.1})`;
    g.fillRect(rnd() * S, rnd() * S * 0.7, 2 + rnd() * 5, 40 + rnd() * 260);
  }
  // rust: soft overlapping blooms, denser toward the bottom, with a few bare flecks
  for (let i = 0; i < 260; i++) {
    const x = rnd() * S, y = S * (1 - Math.pow(rnd(), 1.6)), r = 14 + rnd() * 46;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    const a = 0.22 + rnd() * 0.34;
    rg.addColorStop(0, `rgba(${110 + rnd() * 40},${48 + rnd() * 22},18,${a})`);
    rg.addColorStop(1, "rgba(110,48,18,0)");
    g.fillStyle = rg;
    g.beginPath(); g.ellipse(x, y, r, r * (0.5 + rnd() * 0.6), rnd() * 3, 0, 7); g.fill();
  }
  for (let i = 0; i < 260; i++) {
    const x = rnd() * S, y = rnd() * S, r = 1.5 + rnd() * 5;
    g.fillStyle = rnd() < 0.6 ? "rgba(110,98,86,0.7)" : "rgba(92,40,16,0.8)";
    g.beginPath(); g.ellipse(x, y, r * 1.6, r, rnd() * 3, 0, 7); g.fill();
  }
  // heavy rust band at the bottom (v near 0 is bottom of lathe -> canvas bottom)
  const bg = g.createLinearGradient(0, S, 0, S * 0.72);
  bg.addColorStop(0, "rgba(100,44,18,0.95)");
  bg.addColorStop(1, "rgba(100,44,18,0)");
  g.fillStyle = bg; g.fillRect(0, S * 0.7, S, S * 0.3);
  // speckle
  for (let i = 0; i < 5000; i++) {
    const v = rnd() < 0.5 ? 20 : 200;
    g.fillStyle = `rgba(${v},${v * 0.85},${v * 0.7},0.12)`;
    g.fillRect(rnd() * S, rnd() * S, 2, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function tube(points, r0, r1, seg, rad, mat) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, seg, 1, rad, false);
  // taper radius along the length
  const pos = geo.attributes.position;
  const ring = rad + 1;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, r = r0 + (r1 - r0) * t;
    const c = curve.getPointAt(t);
    for (let j = 0; j < ring; j++) {
      const k = i * ring + j;
      const x = pos.getX(k) - c.x, y = pos.getY(k) - c.y, z = pos.getZ(k) - c.z;
      pos.setXYZ(k, c.x + x * r, c.y + y * r, c.z + z * r);
    }
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

export default function make() {
  const group = new THREE.Group();
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0.45 });

  // Body: lathe profile (radius, height)
  const prof = [
    [0.0, 0.0], [0.100, 0.0], [0.112, 0.012], [0.112, 0.07],   // bottom rolled rim
    [0.104, 0.078], [0.104, 0.116], [0.113, 0.124], // swaged rib
    [0.104, 0.132], [0.100, 0.22],
    [0.094, 0.232], [0.062, 0.252],      // shoulder sloping to filler
    [0.062, 0.272], [0.052, 0.272], [0.050, 0.245], // filler neck, open throat
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const lathe = new THREE.LatheGeometry(prof, 16);
  // dent: pushed in on the +X side, low
  const lp = lathe.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const x = lp.getX(i), y = lp.getY(i), z = lp.getZ(i);
    const d = Math.hypot(x - 0.11, (y - 0.17) * 1.2, z + 0.02);
    if (y > 0.13 && y < 0.23 && x > 0) {
      const f = Math.max(0, 1 - d / 0.07);
      lp.setX(i, x - 0.02 * f * f);
    }
  }
  lathe.computeVertexNormals();
  const body = new THREE.Mesh(lathe, mat);
  group.add(body);

  // Spout: leaves low on the front, rises forward. Rose is missing; end is crushed.
  const spoutPts = [[0, 0.05, 0.06], [0, 0.10, 0.17], [0, 0.17, 0.27], [0, 0.25, 0.36], [0.004, 0.31, 0.42]];
  const spout = tube(spoutPts, 0.048, 0.024, 8, 8, mat);
  group.add(spout);
  // crushed, bent-back lip at the broken tip (rose torn off) + dark mouth
  const lip = new THREE.Mesh(new THREE.ConeGeometry(0.030, 0.035, 8, 1, true), mat);
  lip.position.set(0.006, 0.322, 0.440);
  lip.rotation.x = Math.PI / 2 - 0.75;
  lip.rotation.z = 0.25;
  group.add(lip);
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.022, 8),
    new THREE.MeshStandardMaterial({ color: 0x120e0a, roughness: 1, side: THREE.DoubleSide }));
  mouth.position.set(0.004, 0.318, 0.430);
  mouth.rotation.x = -0.6;
  group.add(mouth);

  // Rear handle: D-loop on the back, vertical
  const rear = tube([[0, 0.205, -0.098], [0, 0.275, -0.15], [0, 0.31, -0.20], [0, 0.20, -0.235], [0, 0.10, -0.17], [0, 0.06, -0.108]],
    0.02, 0.02, 12, 6, mat);
  group.add(rear);

  // Top carry handle: arch over the filler, from rear-top to front-top, a bit off-centre bent
  const top = tube([[0, 0.215, -0.092], [0, 0.31, -0.07], [0, 0.375, 0.0], [0, 0.36, 0.07], [0, 0.285, 0.115], [0, 0.20, 0.100]],
    0.018, 0.018, 12, 6, mat);
  group.add(top);

  // Rivet / bracket blocks where handles meet the body
  const bracketGeo = new THREE.BoxGeometry(0.05, 0.03, 0.02);
  for (const [y, z, rx] of [[0.215, -0.098, -0.2], [0.06, -0.108, 0.1], [0.20, 0.103, 0.2]]) {
    const b = new THREE.Mesh(bracketGeo, mat);
    b.position.set(0, y, z); b.rotation.x = rx;
    group.add(b);
  }

  // Dark lid-less interior disc in the filler throat
  const inner = new THREE.Mesh(new THREE.CircleGeometry(0.05, 12),
    new THREE.MeshStandardMaterial({ color: 0x15110d, roughness: 1 }));
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = 0.236;
  group.add(inner);

  // lean: it lies slightly off true because the bottom is dented in
  group.rotation.y = 0;
  return group;
}
