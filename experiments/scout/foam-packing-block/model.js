import * as THREE from "three";

const H = 0.15;

function makeTexture() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  let seed = 7;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  g.fillStyle = "#ece6d6";
  g.fillRect(0, 0, S, S);
  const wrap = (fn) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy); };
  // soft yellowed blotches
  for (let i = 0; i < 26; i++) {
    const x = r() * S, y = r() * S, rad = 40 + r() * 90;
    wrap((dx, dy) => {
      const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad);
      gr.addColorStop(0, "rgba(190,160,80,0.16)");
      gr.addColorStop(1, "rgba(190,160,80,0)");
      g.fillStyle = gr; g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2);
    });
  }
  // moulded bead structure
  for (let i = 0; i < 7000; i++) {
    const x = r() * S, y = r() * S, rad = 1.4 + r() * 2.6;
    const dark = r() < 0.55;
    wrap((dx, dy) => {
      g.beginPath(); g.arc(x + dx, y + dy, rad, 0, 7);
      g.fillStyle = dark ? "rgba(120,105,70,0.07)" : "rgba(255,252,240,0.16)";
      g.fill();
      g.strokeStyle = "rgba(110,95,60,0.18)"; g.lineWidth = 0.8; g.stroke();
    });
  }
  // fine pits
  for (let i = 0; i < 3000; i++) {
    g.fillStyle = `rgba(90,75,45,${0.10 + r() * 0.2})`;
    g.fillRect(r() * S, r() * S, 1.5, 1.5);
  }
  // water stain: tide-line ring
  g.strokeStyle = "rgba(150,115,55,0.22)"; g.lineWidth = 5;
  g.beginPath(); g.ellipse(340, 180, 90, 60, 0.4, 0, 7); g.stroke();
  g.fillStyle = "rgba(170,135,70,0.10)"; g.fill();
  // grime flecks
  for (let i = 0; i < 700; i++) {
    g.fillStyle = `rgba(60,55,45,${0.05 + r() * 0.12})`;
    g.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function make() {
  const pos = [], uv = [], col = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  function tri(a, b, c, hint, ca, cb, cc) {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (n.dot(hint) < 0) { [b, c] = [c, b]; [cb, cc] = [cc, cb]; n.negate(); }
    n.normalize();
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    for (const [p, k] of [[a, ca], [b, cb], [c, cc]]) {
      pos.push(p.x, p.y, p.z);
      let u, v;
      if (ay >= ax && ay >= az) { u = p.x; v = p.z; }
      else if (ax >= az) { u = p.z; v = p.y; }
      else { u = p.x; v = p.y; }
      uv.push(u * 3.2, v * 3.2);
      col.push(k[0], k[1], k[2]);
    }
  }
  const shade = (s, tint = [0, 0, 0]) => [Math.min(1, s + tint[0]), Math.min(1, s + tint[1]), Math.min(1, s + tint[2])];
  const quad = (a, b, c, d, hint, ka, kb, kc, kd) => {
    tri(a, b, c, hint, ka, kb, kc);
    tri(a, c, d, hint, ka, kc, kd);
  };

  // wall colour: grime toward the bottom
  const wallK = (y, base = 0.97) => shade(base * (0.58 + 0.42 * Math.min(1, y / 0.11)));

  // outline (x, z, top y)
  const O = [
    [-0.15, -0.10, 0.15],
    [0.14, -0.10, 0.15],
    [0.15, -0.09, 0.145],
    [0.15, -0.045, 0.15],
    [-0.02, -0.045, 0.15],
    [-0.02, 0.03, 0.15],
    [-0.095, 0.03, 0.15],
    [-0.095, 0.092, 0.135],
    [-0.108, 0.099, 0.147],
    [-0.122, 0.091, 0.122],
    [-0.136, 0.098, 0.148],
    [-0.15, 0.092, 0.138],
  ];
  const BRK0 = 7, BRK1 = 11; // broken-end verts 7..11
  const n = O.length;
  const cx = -0.02, cz = 0.0; // roughly the body centre for outward hints
  const grime = [0.0, 0.0, 0.0];

  // outer walls
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const [x0, z0, y0] = O[i], [x1, z1, y1] = O[j];
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const ex = x1 - x0, ez = z1 - z0;
    let hint = V(ez, 0, -ex);
    // outward test against the outline: choose side away from the body interior
    const probe = V(mx + hint.x * 0.0001 / (hint.length() || 1), 0, mz + hint.z * 0.0001 / (hint.length() || 1));
    if (!inside(probe.x, probe.z)) { /* ok outward */ } else hint.negate();
    const broken = i >= BRK0 && i < BRK1;
    if (broken) {
      // rough crumbled face: split in two bands, middle pushed about
      const ym = 0.5;
      const pm = [
        (x0 + x1) / 2 + (i % 2 ? 0.002 : -0.001),
        (z0 + z1) / 2 + (i % 2 ? 0.003 : 0.006),
      ];
      const hm = Math.min(y0, y1) * 0.6 + 0.045;
      const A0 = V(x0, 0, z0), A1 = V(x1, 0, z1);
      const T0 = V(x0, y0, z0), T1 = V(x1, y1, z1);
      const M = V(pm[0], hm, pm[1]);
      const kb = shade(0.6, [0.0, -0.02, -0.06]);
      const kt = shade(0.9, [-0.02, -0.04, -0.10]);
      const km = shade(0.78, [-0.02, -0.04, -0.10]);
      tri(A0, A1, M, hint, kb, kb, km);
      tri(T0, A0, M, hint, kt, kb, km);
      tri(T1, T0, M, hint, kt, kt, km);
      tri(A1, T1, M, hint, kb, kt, km);
    } else {
      quad(V(x0, 0, z0), V(x1, 0, z1), V(x1, y1, z1), V(x0, y0, z0), hint,
        wallK(0), wallK(0), wallK(y1), wallK(y0));
    }
  }
  function inside(x, z) {
    let c = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [xi, zi] = O[i], [xj, zj] = O[j];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
    }
    return c;
  }

  // pockets
  const S1 = { x0: -0.13, x1: -0.045, z0: -0.08, z1: 0.005, y: 0.125 };
  const S2 = { x0: -0.115, x1: -0.06, z0: -0.065, z1: -0.01, y: 0.05 };
  const DNT = { cx: 0.085, cz: -0.072, h: 0.011, d: 0.012 };
  const rectPts = (s) => [[s.x0, s.z0], [s.x1, s.z0], [s.x1, s.z1], [s.x0, s.z1]];

  // top cap with pocket hole and dent hole
  {
    const contour = O.map(([x, z]) => new THREE.Vector2(x, z));
    const h1 = rectPts(S1).map(([x, z]) => new THREE.Vector2(x, z));
    const h2 = [[DNT.cx - DNT.h, DNT.cz - DNT.h], [DNT.cx + DNT.h, DNT.cz - DNT.h],
      [DNT.cx + DNT.h, DNT.cz + DNT.h], [DNT.cx - DNT.h, DNT.cz + DNT.h]].map(([x, z]) => new THREE.Vector2(x, z));
    const faces = THREE.ShapeUtils.triangulateShape(contour, [h1, h2]);
    const pts = [
      ...O.map(([x, z, y]) => V(x, y, z)),
      ...h1.map((p) => V(p.x, H, p.y)),
      ...h2.map((p) => V(p.x, H, p.y)),
    ];
    const kc = (p) => shade(p.y > 0.14 ? 1.0 : 0.95);
    for (const f of faces) tri(pts[f[0]], pts[f[1]], pts[f[2]], V(0, 1, 0), kc(pts[f[0]]), kc(pts[f[1]]), kc(pts[f[2]]));
    // dent pyramid
    const apex = V(DNT.cx + 0.002, H - DNT.d, DNT.cz - 0.001);
    const ring = pts.slice(n + 4);
    const dk = shade(0.8);
    for (let i = 0; i < 4; i++) {
      tri(ring[i], ring[(i + 1) % 4], apex, V(0, 1, 0), shade(0.95), shade(0.95), dk);
    }
  }
  // bottom cap
  {
    const contour = O.map(([x, z]) => new THREE.Vector2(x, z));
    const faces = THREE.ShapeUtils.triangulateShape(contour, []);
    for (const f of faces) {
      const p = f.map((i) => V(O[i][0], 0, O[i][1]));
      tri(p[0], p[1], p[2], V(0, -1, 0), shade(0.5), shade(0.5), shade(0.5));
    }
  }
  // pocket walls and ledge
  function pocketWalls(s, yTop, yBot, kTop, kBot) {
    const p = rectPts(s);
    const mid = V((s.x0 + s.x1) / 2, 0, (s.z0 + s.z1) / 2);
    for (let i = 0; i < 4; i++) {
      const a = p[i], b = p[(i + 1) % 4];
      const hint = V(mid.x - (a[0] + b[0]) / 2, 0, mid.z - (a[1] + b[1]) / 2); // into the pocket
      quad(V(a[0], yTop, a[1]), V(b[0], yTop, b[1]), V(b[0], yBot, b[1]), V(a[0], yBot, a[1]), hint,
        shade(kTop), shade(kTop), shade(kBot), shade(kBot));
    }
  }
  pocketWalls(S1, H, S1.y, 0.85, 0.6);
  pocketWalls(S2, S1.y, S2.y, 0.6, 0.38);
  {
    const c = rectPts(S1).map(([x, z]) => new THREE.Vector2(x, z));
    const h = rectPts(S2).map(([x, z]) => new THREE.Vector2(x, z));
    const faces = THREE.ShapeUtils.triangulateShape(c, [h]);
    const pts = [...rectPts(S1), ...rectPts(S2)].map(([x, z]) => V(x, S1.y, z));
    for (const f of faces) tri(pts[f[0]], pts[f[1]], pts[f[2]], V(0, 1, 0), shade(0.62), shade(0.62), shade(0.62));
    const q = rectPts(S2);
    quad(V(q[0][0], S2.y, q[0][1]), V(q[1][0], S2.y, q[1][1]), V(q[2][0], S2.y, q[2][1]), V(q[3][0], S2.y, q[3][1]),
      V(0, 1, 0), shade(0.4), shade(0.4), shade(0.4), shade(0.4));
  }

  // ribs on the outside faces
  function rib(axis, at, outDir, along, y0, y1, w, d) {
    // axis 'z': rib on the back face (z = at), runs along x; axis 'x': on the left face
    const mk = (a, off, y) => (axis === "z" ? V(a, y, at + off) : V(at + off, y, a));
    const hw = w / 2, tw = w * 0.32; // front is narrower (tapered)
    const o = outDir * d;
    const hint = (axis === "z") ? V(0, 0, outDir) : V(outDir, 0, 0);
    const hSide = (s) => (axis === "z" ? V(s, 0, 0) : V(0, 0, s));
    const gk = (y) => wallK(y, 0.92);
    const b0 = mk(along - hw, 0, y0), b1 = mk(along + hw, 0, y0), t0 = mk(along - hw, 0, y1), t1 = mk(along + hw, 0, y1);
    const f0 = mk(along - tw, o, y0 + 0.005), f1 = mk(along + tw, o, y0 + 0.005);
    const g0 = mk(along - tw, o, y1 - 0.005), g1 = mk(along + tw, o, y1 - 0.005);
    quad(f0, f1, g1, g0, hint, gk(y0), gk(y0), gk(y1), gk(y1));
    quad(b0, f0, g0, t0, hSide(-1), wallK(y0, 0.7), wallK(y0, 0.7), wallK(y1, 0.7), wallK(y1, 0.7));
    quad(b1, f1, g1, t1, hSide(1), wallK(y0, 0.7), wallK(y0, 0.7), wallK(y1, 0.7), wallK(y1, 0.7));
    quad(t0, t1, g1, g0, V(0, 1, 0), shade(0.95), shade(0.95), shade(0.95), shade(0.95));
  }
  for (const x of [-0.09, -0.03, 0.03, 0.09]) rib("z", -0.10, -1, x, 0.0, 0.15, 0.016, 0.004);
  for (const z of [-0.06, -0.01, 0.04]) rib("x", -0.15, -1, z, 0.0, 0.15, 0.016, 0.004);

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), vertexColors: true, roughness: 0.95, metalness: 0,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = "foam packing block";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
