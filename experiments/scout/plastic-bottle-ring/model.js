import * as THREE from "three";

// Tamper-evident ring left on a bottle neck after the cap was twisted off.
// ~30 mm across, 10 mm tall, torn open with a curled pull strip. Lies flat.

function makeTexture() {
  const S = 128;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  // seeded noise
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // base: faded cap blue
  g.fillStyle = "#3f78a8";
  g.fillRect(0, 0, S, S);
  // wall region rows 0..110 ; edge strip rows 112..128 (slightly lighter, cut plastic)
  // vertical ribs
  for (let x = 0; x < S; x += 4) {
    g.fillStyle = x % 8 === 0 ? "rgba(255,255,255,0.10)" : "rgba(0,0,30,0.12)";
    g.fillRect(x, 0, 2, 108);
  }
  // perforation dashes near the top of the band
  g.fillStyle = "#1c3e5c";
  for (let x = 0; x < S; x += 8) g.fillRect(x + 1, 22, 5, 5);
  // thin moulded ridge lines
  g.fillStyle = "rgba(255,255,255,0.28)";
  g.fillRect(0, 12, S, 3);
  g.fillStyle = "rgba(0,0,0,0.25)";
  g.fillRect(0, 96, S, 4);
  // grime: dark blotches heavier toward the bottom, dirt specks
  for (let i = 0; i < 70; i++) {
    const x = rnd() * S, y = rnd() * 108, r = 2 + rnd() * 7;
    const a = 0.06 + rnd() * 0.14;
    g.fillStyle = `rgba(60,45,25,${a})`;
    g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill();
  }
  const gr = g.createLinearGradient(0, 40, 0, 108);
  gr.addColorStop(0, "rgba(70,55,30,0)");
  gr.addColorStop(1, "rgba(70,55,30,0.38)");
  g.fillStyle = gr; g.fillRect(0, 40, S, 68);
  // scuffs
  g.strokeStyle = "rgba(220,230,235,0.35)"; g.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    const x = rnd() * S, y = rnd() * 100;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + rnd() * 10, y + rnd() * 4 - 2); g.stroke();
  }
  // cut edge strip: pale, stressed plastic
  g.fillStyle = "#8fb3cf"; g.fillRect(0, 112, S, 16);
  g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(0, 118, S, 3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export default function make() {
  const group = new THREE.Group();
  const pos = [], nor = [], uv = [], idx = [];
  const vert = (x, y, z, nx, ny, nz, u, v) => {
    pos.push(x, y, z); nor.push(nx, ny, nz); uv.push(u, v);
    return pos.length / 3 - 1;
  };

  // Band profile (r, y): outer-bottom, outer-top, inner-top, inner-bottom
  const P = [
    [0.0162, 0.0],
    [0.0150, 0.0105],
    [0.0140, 0.0105],
    [0.0149, 0.0012],
  ];
  // edges between consecutive points (closed), with 2D normals (nr, ny), uv v-range
  const E = [
    { a: 0, b: 1, n: [0.99, 0.12], v0: 0.02, v1: 0.84 },   // outer wall
    { a: 1, b: 2, n: [0, 1], v0: 0.93, v1: 0.97 },          // top edge
    { a: 2, b: 3, n: [-0.99, -0.12], v0: 0.84, v1: 0.02 },  // inner wall
    { a: 3, b: 0, n: [0.3, -0.95], v0: 0.93, v1: 0.97 },    // under-lip
  ];
  const a0 = 0.35, a1 = a0 + Math.PI * 2 * 0.84, N = 8;
  const rows = [];
  for (let k = 0; k <= N; k++) {
    const a = a0 + (a1 - a0) * k / N, ca = Math.cos(a), sa = Math.sin(a);
    const u = k / N;
    rows.push(E.map((e) => {
      const pa = P[e.a], pb = P[e.b];
      const nl = Math.hypot(e.n[0], e.n[1]);
      const nr = e.n[0] / nl, ny = e.n[1] / nl;
      return [
        vert(pa[0] * ca, pa[1], pa[0] * sa, nr * ca, ny, nr * sa, u, e.v0),
        vert(pb[0] * ca, pb[1], pb[0] * sa, nr * ca, ny, nr * sa, u, e.v1),
      ];
    }));
  }
  for (let k = 0; k < N; k++) {
    for (let e = 0; e < 4; e++) {
      const [a, b] = rows[k][e], [c, d] = rows[k + 1][e];
      idx.push(a, c, b, b, c, d);
    }
  }
  // end caps (torn faces): flat quads over the profile (profile is a quad)
  const cap = (a, flip) => {
    const ca = Math.cos(a), sa = Math.sin(a);
    const nx = -sa * (flip ? -1 : 1), nz = ca * (flip ? -1 : 1);
    const ids = P.map((p) => vert(p[0] * ca, p[1], p[0] * sa, nx, 0, nz, 0.5, 0.97));
    if (flip) idx.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
    else idx.push(ids[0], ids[2], ids[1], ids[0], ids[3], ids[2]);
  };
  cap(a0, false);

  // Pull strip: the torn tail, curling on round the band and lifting away
  {
    const rowsT = [
      [0.00, 0.0150, 0.0012, 0.0105],
      [0.20, 0.0158, 0.0020, 0.0100],
      [0.42, 0.0170, 0.0034, 0.0090],
      [0.62, 0.0186, 0.0052, 0.0072],
    ];
    const ring = rowsT.map((r, i) => {
      const a = a1 + r[0], ca = Math.cos(a), sa = Math.sin(a);
      const u = 0.55 + i * 0.1;
      return [
        vert(r[1] * ca, r[2], r[1] * sa, ca, 0, sa, u, 0.1),
        vert(r[1] * ca, r[3], r[1] * sa, ca, 0, sa, u, 0.8),
      ];
    });
    for (let i = 0; i < 3; i++) {
      const [a, b] = ring[i], [c, d] = ring[i + 1];
      idx.push(a, c, b, b, c, d);
    }
  }

  // Broken bridges: little stubs standing on the top edge
  [1.0, 2.6, 4.3].forEach((a, i) => {
    const r = 0.0145, h = 0.0022 + i * 0.0004;
    const ca = Math.cos(a), sa = Math.sin(a), tx = -sa, tz = ca;
    const w = 0.0022;
    const base1 = [r * ca - tx * w, 0.0104, r * sa - tz * w];
    const base2 = [r * ca + tx * w, 0.0104, r * sa + tz * w];
    const tip = [(r - 0.0004) * ca, 0.0104 + h, (r - 0.0004) * sa];
    const back = [(r + 0.0004) * ca, 0.0104, (r + 0.0004) * sa];
    const mk = (A, B, C) => {
      const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2];
      const vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const o = [A, B, C].map((p) => vert(p[0], p[1], p[2], nx, ny, nz, 0.5, 0.97));
      idx.push(o[0], o[1], o[2]);
    };
    mk(base1, tip, base2);
    mk(base2, tip, back);
    mk(back, tip, base1);
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), roughness: 0.5, metalness: 0.0, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "plastic-bottle-ring";
  group.add(mesh);
  return group;
}
