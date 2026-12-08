import * as THREE from "three";

// Chewed, spat-out gum wad, bubblegum pink. About 19 x 13 x 8 mm, 168 triangles.
// The chewing folds are real valleys and ridges in the shape (smooth-shaded, so they read soft like dough).
export default function make() {
  const g = new THREE.Group();
  g.name = "gum wad";

  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ---- texture (128 px): soft pink mottle only; the folds are in the shape ----
  const S = 128;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d");
  c.fillStyle = "#ee80a8"; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 46; i++) {
    c.fillStyle = rnd() < 0.5 ? "rgba(255,200,218,0.22)" : "rgba(200,92,132,0.2)";
    const x = rnd() * S, y = rnd() * S, r = 7 + rnd() * 16;
    for (const dx of [-S, 0, S]) { c.beginPath(); c.ellipse(x + dx, y, r * 1.6, r, 0, 0, 7); c.fill(); }
  }
  // faint creases and a few specks of grit
  c.lineCap = "round";
  for (let i = 0; i < 18; i++) {
    c.strokeStyle = "rgba(176,66,110,0.25)"; c.lineWidth = 1.5 + rnd() * 2;
    const x = rnd() * S, y = rnd() * S, a = rnd() * 6.28, l = 10 + rnd() * 18;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 4, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  for (let i = 0; i < 26; i++) {
    c.fillStyle = rnd() < 0.6 ? "rgba(80,62,60,0.75)" : "rgba(238,228,218,0.85)";
    const s = 0.8 + rnd() * 1.1; c.fillRect(rnd() * S, rnd() * S, s, s);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;

  // ---- body: lat-long lump, 14 around x 7 rings = 168 triangles ----
  const SEG = 14, RING = 7;
  const SX = 0.0106, SY = 0.0064, SZ = 0.0072;
  // fold = groove; unit-vector centre n, width w, depth d, ridge across a plane offset
  const grooves = [
    // [nx,ny,nz, off, width, depth]: a groove is a band around a plane through the lump
    [0.80, 0.55, 0.20, 0.28, 0.2, 0.38],
    [-0.40, 0.60, 0.69, -0.18, 0.19, 0.38],
    [0.25, 0.55, -0.80, 0.12, 0.2, 0.34],
    [-0.9, 0.25, -0.35, 0.38, 0.18, 0.27],
    [0.0, 0.9, 0.44, 0.52, 0.17, 0.26],
  ];
  const dirOf = (ring, seg) => {
    const lat = Math.PI * ring / RING;           // 0 top pole .. PI bottom pole
    const lon = 2 * Math.PI * seg / SEG;
    return [Math.cos(lat), Math.sin(lat) * Math.cos(lon), Math.sin(lat) * Math.sin(lon)];
  };
  const shape = (x, y, z) => {
    let r = 1 + 0.12 * Math.sin(2.7 * x + 1.3 * z + 0.8) + 0.1 * Math.sin(3.6 * y - 2.1 * x + 2.0) + 0.1 * Math.cos(4.1 * z + 1.4 * y);
    // pinched waist and a bite at the rear left
    r -= 0.2 * Math.exp(-Math.pow((x - 0.1) / 0.3, 2)) * (0.5 + 0.5 * z);
    r -= 0.22 * Math.exp(-(Math.pow(x + 0.75, 2) + Math.pow(z + 0.65, 2)) / 0.25);
    // swollen shoulder and a droopy lobe front right
    r += 0.2 * Math.exp(-(Math.pow(x - 0.45, 2) + Math.pow(y - 0.7, 2) + Math.pow(z + 0.2, 2)) / 0.25);
    r += 0.16 * Math.exp(-(Math.pow(x - 0.6, 2) + Math.pow(z - 0.6, 2)) / 0.2);
    let cav = 0;
    for (const [nx, ny, nz, off, w, d] of grooves) {
      const l = Math.hypot(nx, ny, nz);
      const dd = (x * nx + y * ny + z * nz) / l - off;
      const e = d * Math.exp(-(dd * dd) / (w * w));
      r -= e; cav += e;
    }
    return [Math.max(r, 0.55), cav];
  };
  const posL = [], cavL = [];
  const logical = (ring, seg) => (ring === 0 ? 0 : ring === RING ? 1 : 2 + (ring - 1) * SEG + (((seg % SEG) + SEG) % SEG));
  const nVert = 2 + (RING - 1) * SEG;
  for (let ring = 0; ring <= RING; ring++) {
    const segs = (ring === 0 || ring === RING) ? 1 : SEG;
    for (let seg = 0; seg < segs; seg++) {
      const [x, y, z] = dirOf(ring, seg);
      let [r, cav] = shape(x, y, z);
      // small random wobble so no two bumps match
      r += (rnd() - 0.5) * 0.03;
      let px = x * r * SX, py = y * r * SY + 0.0033, pz = z * r * SZ - 0.0012 * (1 - 1.5 * x * x);
      if (py < 0.0006) { const k = 0.6 + 0.4 * Math.max(0, 1 + y * 1.2); px *= k; pz *= k; py = 0; }
      posL[logical(ring, seg)] = new THREE.Vector3(px, py, pz);
      cavL[logical(ring, seg)] = cav;
    }
  }
  // one soft relaxation pass over the grid, so spikes become rounded dough (the folds stay)
  {
    const nb = Array.from({ length: nVert }, () => []);
    for (let ring = 1; ring < RING; ring++) for (let seg = 0; seg < SEG; seg++) {
      const id = logical(ring, seg);
      nb[id].push(logical(ring, seg + 1), logical(ring, seg - 1), logical(ring - 1, seg), logical(ring + 1, seg));
    }
    nb[0] = Array.from({ length: SEG }, (_, i) => logical(1, i));
    nb[1] = Array.from({ length: SEG }, (_, i) => logical(RING - 1, i));
    const next = posL.map((p, id) => {
      const avg = new THREE.Vector3();
      nb[id].forEach(n => avg.add(posL[n]));
      avg.multiplyScalar(1 / nb[id].length);
      const q = p.clone().lerp(avg, 0.45);
      if (p.y <= 0.0001) q.y = 0;
      return q;
    });
    next.forEach((q, i) => posL[i].copy(q));
  }
  // triangles: (ring, seg) triples
  const tris = [];
  for (let seg = 0; seg < SEG; seg++) {
    tris.push([[0, seg], [1, seg + 1], [1, seg]]);
    for (let ring = 1; ring < RING - 1; ring++) {
      tris.push([[ring, seg], [ring, seg + 1], [ring + 1, seg]]);
      tris.push([[ring, seg + 1], [ring + 1, seg + 1], [ring + 1, seg]]);
    }
    tris.push([[RING - 1, seg], [RING - 1, seg + 1], [RING, seg]]);
  }
  // pick the winding that faces outward (positive signed volume)
  let vol = 0;
  for (const t of tris) {
    const [a, b, d] = [0, 2, 1].map(k => posL[logical(...t[k])]);
    vol += a.dot(b.clone().cross(d));
  }
  const order = vol > 0 ? [0, 2, 1] : [0, 1, 2];
  // smooth normals on the shared logical vertices
  const nrmL = Array.from({ length: nVert }, () => new THREE.Vector3());
  for (const t of tris) {
    const ids = order.map(k => logical(...t[k]));
    const a = posL[ids[0]], b = posL[ids[1]], d = posL[ids[2]];
    const fn = b.clone().sub(a).cross(d.clone().sub(a));
    for (const id of ids) nrmL[id].add(fn);
  }
  nrmL.forEach(n => n.normalize());

  const P = [], N = [], U = [], C = [];
  for (const t of tris) {
    // pole vertices take their u from the segment middle
    const mid = t.reduce((m, [, s]) => m + s, 0) / 3;
    for (const k of order) {
      const [r, s] = t[k];
      const id = logical(r, s);
      P.push(posL[id].x, posL[id].y, posL[id].z);
      N.push(nrmL[id].x, nrmL[id].y, nrmL[id].z);
      const u = (r === 0 || r === RING) ? mid / SEG : s / SEG;
      U.push(u * 1.6, r / RING * 0.9);
      // cavity darkening baked into vertex colour, so valleys read as shaded creases
      const sh = 1 - Math.min(0.5, cavL[id] * 2.2);
      C.push(sh, sh * 0.96, sh * 0.98);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));

  const mat = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.58, metalness: 0.0 });
  const body = new THREE.Mesh(geo, mat);
  body.name = "wad";
  g.add(body);
  return g;
}
