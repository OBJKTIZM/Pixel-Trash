import * as THREE from "three";

// A used wooden toothpick, lying on the ground along X.
// One end is still a clean point, the other end is chewed flat and frayed.
export default function make() {
  const L = 0.065; // length in metres
  const N = 8; // sides
  const R = 0.00105; // full radius (about 2.1 mm across)

  // seeded noise so the model is the same every time
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  // rings from the sharp tip (u=0) to the chewed end (u=1)
  // [position along length 0..1, radius factor, sideways bend (m), chew flatten 0..1]
  const rings = [
    [0.0, 0.07, 0.0000, 0],
    [0.045, 0.32, 0.0000, 0],
    [0.12, 0.62, 0.0000, 0],
    [0.22, 0.86, 0.0001, 0],
    [0.34, 0.99, 0.0002, 0],
    [0.5, 1.03, 0.0003, 0],
    [0.64, 1.0, 0.0002, 0],
    [0.76, 0.96, 0.0000, 0.1],
    [0.85, 0.9, -0.0002, 0.5],
    [0.92, 0.84, -0.0004, 0.9],
    [0.97, 0.78, -0.0005, 1.0],
    [1.0, 0.64, -0.0006, 1.0],
  ];

  const pos = [];
  const uv = [];
  const idx = [];
  const ringStart = [];

  rings.forEach(([t, rf, bend, flat], ri) => {
    ringStart.push(pos.length / 3);
    const x = (t - 0.5) * L;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2 + Math.PI / N;
      const k = i % N;
      // small per-side wobble (kept the same at the seam), more at the chewed end
      const wob = 1 + (Math.sin(k * 2.3 + ri * 1.7) * 0.05 + (rnd() - 0.5) * 0.06 * (1 + flat * 2)) * (ri === 0 ? 0 : 1);
      const r = R * rf * wob;
      // chewed end gets squashed flat: wide in Z, thin in Y
      const sy = 1 - 0.38 * flat;
      const sz = 1 + 0.3 * flat;
      let y = Math.sin(a) * r * sy;
      let z = Math.cos(a) * r * sz;
      // a slight natural bow upward in the middle
      y += 0.0003 * Math.sin(t * Math.PI);
      pos.push(x, y, z + bend);
      uv.push(t, i / N);
    }
  });

  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < N; i++) {
      const a = ringStart[r] + i;
      const b = ringStart[r + 1] + i;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }

  // chewed end cap, a ragged fan
  const last = ringStart[rings.length - 1];
  const cIdx = pos.length / 3;
  pos.push((1 - 0.5) * L + 0.0003, 0.0001, -0.0006);
  uv.push(1, 0.5);
  for (let i = 0; i < N; i++) idx.push(cIdx, last + i, last + i + 1);

  // splinters: thin slivers of wood sticking out of the chewed end
  const endX = 0.5 * L;
  const splinters = [
    [0.0005, 0.0003, 0.0022, 0.0008, 0.0012, 0.0004],
    [0.0001, -0.0003, 0.0028, 0.0002, 0.0007, -0.0004],
    [0.0003, 0.0004, 0.0019, -0.0007, -0.0007, 0.0004],
    [-0.0002, -0.0004, 0.0024, -0.0004, 0.0005, -0.0010],
  ];
  splinters.forEach(([oy, oz, len, ty, tz, wz]) => {
    const base = pos.length / 3;
    const bx = endX - 0.0002;
    pos.push(bx, oy, oz - 0.0006 + wz * 0.5);
    uv.push(0.96, 0.0);
    pos.push(bx, oy + 0.0001, oz - 0.0006 - wz * 0.5);
    uv.push(0.96, 0.15);
    pos.push(bx + len, oy + ty * 0.5, oz - 0.0006 + tz * 0.5);
    uv.push(1.0, 0.07);
    idx.push(base, base + 1, base + 2);
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // drop onto the ground
  geo.computeBoundingBox();
  geo.translate(0, -geo.boundingBox.min.y, 0);

  // texture: wood grain along the length (u across the canvas), grime, stained chewed end
  const W = 512;
  const H = 128;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d");
  g.fillStyle = "#d8b982";
  g.fillRect(0, 0, W, H);
  // long grain lines
  for (let i = 0; i < 70; i++) {
    const y = rnd() * H;
    const dark = rnd() < 0.7;
    g.strokeStyle = dark ? `rgba(120,80,40,${0.12 + rnd() * 0.25})` : `rgba(240,220,170,${0.15 + rnd() * 0.2})`;
    g.lineWidth = 0.8 + rnd() * 2.2;
    g.beginPath();
    const x0 = rnd() * W * 0.5;
    g.moveTo(x0, y);
    g.lineTo(x0 + 120 + rnd() * 380, y + (rnd() - 0.5) * 5);
    g.stroke();
  }
  // grime blotches
  for (let i = 0; i < 28; i++) {
    g.fillStyle = `rgba(70,55,40,${0.08 + rnd() * 0.18})`;
    g.beginPath();
    g.ellipse(rnd() * W, rnd() * H, 8 + rnd() * 30, 3 + rnd() * 10, 0, 0, 7);
    g.fill();
  }
  // sharp tip: a little scorch/dirt
  let gr = g.createLinearGradient(0, 0, W * 0.16, 0);
  gr.addColorStop(0, "rgba(60,40,25,0.75)");
  gr.addColorStop(1, "rgba(60,40,25,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, W * 0.16, H);
  // chewed end: wet-dark brown stain with teeth marks
  gr = g.createLinearGradient(W * 0.68, 0, W, 0);
  gr.addColorStop(0, "rgba(90,55,30,0)");
  gr.addColorStop(0.5, "rgba(90,55,30,0.55)");
  gr.addColorStop(1, "rgba(55,32,18,0.9)");
  g.fillStyle = gr;
  g.fillRect(W * 0.68, 0, W * 0.32, H);
  g.strokeStyle = "rgba(40,22,10,0.7)";
  g.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const x = W * 0.8 + rnd() * W * 0.17;
    const y = rnd() * H;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 3, y + 14 + rnd() * 10);
    g.stroke();
  }
  // faint red cocktail-dye ring near the chewed end, faded
  g.fillStyle = "rgba(150,40,35,0.35)";
  g.fillRect(W * 0.6, 0, 9, H);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.85,
    metalness: 0,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "toothpick";
  const group = new THREE.Group();
  group.name = "toothpick";
  group.add(mesh);
  return group;
}
