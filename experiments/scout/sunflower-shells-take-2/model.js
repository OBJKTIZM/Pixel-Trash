import * as THREE from "three";

// Sunflower seed shells, take 2: just the shells, loose on the ground, no pad.
// Real size: each shell 17-24 mm long, ~9 mm wide, ~4 mm thick; the scatter is ~13 cm across.
export default function make() {
  let seed = 11;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const rr = (a, b) => a + (b - a) * rnd();

  // ---- one 512 px atlas, four cells, u across the shell, v from blunt end (1) to tip (0) ----
  const S = 512, H = S / 2;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const grain = (x0, y0, a) => {
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = rnd() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
      const x = x0 + rnd() * H; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + rr(-4, 4), y0 + H); g.stroke();
    }
  };
  const dirt = (x0, y0, n) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = rnd() < 0.6 ? "rgba(80,62,40,0.28)" : "rgba(235,225,200,0.25)";
      g.fillRect(x0 + rnd() * H, y0 + rnd() * H, rr(1, 4), rr(1, 6));
    }
  };
  // A: grey-white husk, bold black stripes running along the length
  g.fillStyle = "#d9d5c8"; g.fillRect(0, 0, H, H);
  for (let i = 0; i < 3; i++) {
    const x = H * (0.2 + i * 0.3) + rr(-14, 14), w = rr(12, 30);
    g.fillStyle = "#171514"; g.fillRect(x - w / 2, 0, w, H);
    g.fillStyle = "rgba(60,55,50,0.5)"; g.fillRect(x + w / 2, 0, 6, H);
  }
  grain(0, 0, 0.1);
  const tipg = g.createLinearGradient(0, 0, 0, H);
  tipg.addColorStop(0, "rgba(90,70,45,0.7)"); tipg.addColorStop(0.15, "rgba(90,70,45,0)");
  tipg.addColorStop(0.9, "rgba(90,70,45,0)"); tipg.addColorStop(1, "rgba(90,70,45,0.45)");
  g.fillStyle = tipg; g.fillRect(0, 0, H, H);
  dirt(0, 0, 100);
  // B: plain black husk with a faint grey sheen along the length
  g.fillStyle = "#222020"; g.fillRect(H, 0, H, H);
  for (let i = 0; i < 6; i++) {
    g.fillStyle = "rgba(120,115,110,0.22)"; g.fillRect(H + rnd() * H, 0, rr(3, 9), H);
  }
  grain(H, 0, 0.18);
  g.fillStyle = tipg; g.save(); g.translate(H, 0); g.fillRect(0, 0, H, H); g.restore();
  dirt(H, 0, 60);
  // C: striped, thinner stripes, dusty tan (older)
  g.fillStyle = "#c2b494"; g.fillRect(0, H, H, H);
  for (let i = 0; i < 5; i++) {
    const x = H * (0.1 + i * 0.2) + rr(-5, 5), w = rr(8, 16);
    g.fillStyle = "#3a3029"; g.fillRect(x - w / 2, H, w, H);
  }
  grain(0, H, 0.14);
  dirt(0, H, 160);
  // D: inside of a split husk: pale, papery, with a darker edge line
  g.fillStyle = "#e6dcc3"; g.fillRect(H, H, H, H);
  grain(H, H, 0.12);
  g.fillStyle = "rgba(150,125,90,0.45)"; g.fillRect(H, H, 14, H); g.fillRect(S - 14, H, 14, H);
  dirt(H, H, 90);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({
    map: tex, vertexColors: true, roughness: 0.62, metalness: 0, side: THREE.DoubleSide,
  });

  const cells = [[0, 0.5], [0.5, 0.5], [0, 0], [0.5, 0]];
  const inset = 0.012;
  const uvIn = (c, a, b) => [cells[c][0] + inset + a * (0.5 - 2 * inset), cells[c][1] + inset + b * (0.5 - 2 * inset)];
  const pos = [], uv = [], col = [], idx = [];

  // Local frame: Z = length (blunt end -Z, pointed tip +Z), X = width, Y = thickness.
  // Whole husk: blunt cap, two rings (shoulder, belly), tip. 16 tris.
  const whole = (L, W, T) => {
    const z1 = -L * 0.34, z2 = L * 0.12;
    const ring = (z, w, t, v) => [[-w / 2, 0, z, 0.02, v], [0, t / 2, z, 0.5, v], [w / 2, 0, z, 0.98, v], [0, -t / 2, z, 0.5, v]];
    const verts = [
      [0, 0, -L / 2, 0.5, 1], [0, 0.1 * T, L / 2, 0.5, 0],
      ...ring(z1, W * 0.86, T * 0.9, 0.78), ...ring(z2, W, T, 0.4),
    ];
    const tris = [];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      tris.push([0, 2 + j, 2 + i]);
      tris.push([2 + i, 2 + j, 6 + j], [2 + i, 6 + j, 6 + i]);
      tris.push([1, 6 + i, 6 + j]);
    }
    return { verts, tris };
  };
  // Split half: an open boat, 3-point arcs at two rings. 8 tris.
  const half = (L, W, T) => {
    const z1 = -L * 0.3, z2 = L * 0.12;
    const arc = (z, w, t, v) => [[-w / 2, t, z, 0.02, v], [0, 0, z, 0.5, v], [w / 2, t, z, 0.98, v]];
    const verts = [[0, 0.3 * T, -L / 2, 0.5, 1], [0, 0.4 * T, L / 2, 0.5, 0], ...arc(z1, W * 0.85, T * 0.7, 0.78), ...arc(z2, W, T, 0.4)];
    return { verts, tris: halfTris() };
  };
  function halfTris() {
    const t = [];
    for (let i = 0; i < 2; i++) {
      t.push([0, 3 + i, 2 + i]);
      t.push([2 + i, 3 + i, 6 + i], [2 + i, 6 + i, 5 + i]);
      t.push([1, 5 + i, 6 + i]);
    }
    return t;
  }

  const add = (obj, cell, tint, q, p, flipY) => {
    const base = pos.length / 3, v = new THREE.Vector3(), pts = [];
    let minY = Infinity;
    for (const [x, y, z] of obj.verts) {
      v.set(x, flipY ? -y : y, z).applyQuaternion(q);
      pts.push(v.clone()); minY = Math.min(minY, v.y);
    }
    obj.verts.forEach((vt, i) => {
      pos.push(p.x + pts[i].x, p.y + pts[i].y - minY, p.z + pts[i].z);
      const [u, w] = uvIn(cell, vt[3], vt[4]); uv.push(u, w);
      col.push(tint, tint, tint);
    });
    for (const t of obj.tris) idx.push(base + t[0], base + t[1], base + t[2]);
  };

  const place = (obj, cell, x, z, lift, tilt, flip) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rr(-tilt, tilt), rnd() * Math.PI * 2, rr(-tilt, tilt), "YXZ"));
    add(obj, cell, rr(0.82, 1.05), q, new THREE.Vector3(x, lift, z), flip);
  };

  // ---- scatter: a loose pile ~13 cm across, thicker in the middle, strays at the edge ----
  const placed = [];
  const free = (x, z, d) => placed.every(([px, pz]) => Math.hypot(px - x, pz - z) > d);
  const pickCell = () => { const r = rnd(); return r < 0.45 ? 0 : r < 0.7 ? 1 : 2; };
  // ground layer
  let tries = 0;
  const ground = [];
  while (ground.length < 12 && tries++ < 400) {
    const r = 0.05 * Math.sqrt(rnd()), a = rnd() * 6.283;
    const x = Math.cos(a) * r * 1.15, z = Math.sin(a) * r * 0.9;
    if (!free(x, z, 0.0145)) continue;
    placed.push([x, z]); ground.push([x, z]);
  }
  ground.forEach(([x, z], i) => {
    if (i % 3 === 2) place(half(rr(0.018, 0.022), rr(0.0085, 0.01), rr(0.0035, 0.0045)), i % 2 ? 3 : 0, x, z, 0, 0.12, i % 2 === 0);
    else place(whole(rr(0.018, 0.024), rr(0.0085, 0.01), rr(0.0036, 0.0044)), pickCell(), x, z, 0, 0.14, false);
  });
  // second layer: lying on top of neighbours
  const top = [];
  for (let i = 0; i < ground.length - 1 && top.length < 4; i += 2) {
    const [ax, az] = ground[i], [bx, bz] = ground[i + 1];
    top.push([(ax + bx) / 2 + rr(-0.003, 0.003), (az + bz) / 2 + rr(-0.003, 0.003)]);
  }
  top.forEach(([x, z], i) => place(whole(rr(0.018, 0.023), rr(0.0085, 0.01), 0.004), pickCell(), x, z, 0.0042, 0.2, false));
  // strays and a couple of halves outside
  [[0.07, 0.02], [-0.065, -0.03], [0.02, -0.06], [-0.03, 0.065]].forEach(([x, z], i) => {
    if (i < 2) place(whole(rr(0.019, 0.023), 0.0092, 0.004), i ? 0 : 1, x, z, 0, 0.1, false);
    else place(half(0.02, 0.0095, 0.004), i === 3 ? 2 : 3, x, z, 0, 0.1, i === 3);
  });
  // two halves on the second layer
  [[0.012, 0.01], [-0.02, 0.0]].forEach(([x, z], i) => place(half(0.02, 0.0095, 0.004), i === 1 ? 0 : 3, x, z, 0.0078, 0.2, i === 1));

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // lift everything so the lowest point rests on the ground
  geo.computeBoundingBox();
  geo.translate(0, -geo.boundingBox.min.y, 0);

  const group = new THREE.Group();
  group.name = "sunflower-shells-take-2";
  group.add(new THREE.Mesh(geo, mat));
  return group;
}
