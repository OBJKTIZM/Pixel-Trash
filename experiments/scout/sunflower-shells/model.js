import * as THREE from "three";

// Sunflower seed shells: a small heap of cracked husks on the ground, real size (~14 cm across).
export default function make() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const rr = (a, b) => a + (b - a) * rnd();

  // ---- texture atlas 512: four cells ----
  const S = 512, H = S / 2;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const speckle = (x0, y0, w, h, n, cols, size) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[(rnd() * cols.length) | 0];
      g.fillRect(x0 + rnd() * w, y0 + rnd() * h, rr(1, size), rr(1, size));
    }
  };
  // cell A (top-left): black and grey striped husk
  const striped = (x0, y0, base, stripe, n) => {
    g.fillStyle = base; g.fillRect(x0, y0, H, H);
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5 + rr(-0.15, 0.15)) * (H / n), w = rr(9, 20);
      g.fillStyle = stripe; g.globalAlpha = rr(0.75, 1);
      g.fillRect(x - w / 2, y0, w, H);
    }
    g.globalAlpha = 1;
    // fine grain lines along the length
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = rnd() < 0.5 ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.12)";
      const x = x0 + rnd() * H; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + rr(-3, 3), y0 + H); g.stroke();
    }
    // darker tips, dirt
    const gr = g.createLinearGradient(0, y0, 0, y0 + H);
    gr.addColorStop(0, "rgba(40,30,20,0.55)"); gr.addColorStop(0.18, "rgba(40,30,20,0)");
    gr.addColorStop(0.82, "rgba(40,30,20,0)"); gr.addColorStop(1, "rgba(40,30,20,0.55)");
    g.fillStyle = gr; g.fillRect(x0, y0, H, H);
    speckle(x0, y0, H, H, 120, ["rgba(70,55,35,0.35)", "rgba(200,190,170,0.3)"], 4);
  };
  striped(0, 0, "#d8d2c2", "#1f1c1a", 5);      // grey-white with black stripes
  striped(H, 0, "#b3a58a", "#3a2f26", 4);      // dusty tan with brown stripes
  // cell C (bottom-left): plain pale split husk, lighter inside
  g.fillStyle = "#b9a98a"; g.fillRect(0, H, H, H);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = rnd() < 0.5 ? "rgba(70,50,30,0.4)" : "rgba(240,225,190,0.3)";
    const x = rnd() * H; g.beginPath(); g.moveTo(x, H); g.lineTo(x + rr(-4, 4), S); g.stroke();
  }
  speckle(0, H, H, H, 160, ["rgba(70,50,30,0.35)", "rgba(230,215,180,0.35)"], 4);
  // cell D (bottom-right): dust / ground
  g.fillStyle = "#5a5043"; g.fillRect(H, H, H, H);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = ["#675c4c", "#4a4136", "#76695a", "#403930", "#85776a"][(rnd() * 5) | 0];
    g.globalAlpha = 0.6; g.beginPath(); g.arc(H + rnd() * H, H + rnd() * H, rr(1, 3.2), 0, 7); g.fill();
  }
  g.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({
    map: tex, vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide,
  });

  // ---- geometry builder ----
  const pos = [], uv = [], col = [], idx = [];
  const cells = [[0, 0.5], [0.5, 0.5], [0, 0], [0.5, 0]]; // u0, v0 of each cell
  const inset = 0.012;
  const uvIn = (c, a, b) => [cells[c][0] + inset + a * (0.5 - 2 * inset), cells[c][1] + inset + b * (0.5 - 2 * inset)];

  const R = 0.06;
  const hAt = (r) => 0.008 * Math.max(0, 1 - (r / R) * (r / R));

  const addMesh = (verts, tris, cell, tint, q, p) => {
    const base = pos.length / 3, v = new THREE.Vector3();
    for (const [x, y, z, a, b] of verts) {
      v.set(x, y, z).applyQuaternion(q).add(p);
      pos.push(v.x, v.y, v.z);
      const [u, w] = uvIn(cell, a, b); uv.push(u, w);
      col.push(tint[0], tint[1], tint[2]);
    }
    for (const t of tris) idx.push(base + t[0], base + t[1], base + t[2]);
  };

  // whole seed shell: blunt end A, pointed end B, 4-ring middle -> 8 tris
  const shell = (L, W, T) => {
    const zm = -L / 2 + 0.4 * L;
    return {
      verts: [
        [0, 0, -L / 2, 0.5, 1], [0, 0, L / 2, 0.5, 0],
        [-W / 2, 0, zm, 0.02, 0.6], [0, T / 2, zm, 0.5, 0.6], [W / 2, 0, zm, 0.98, 0.6], [0, -T / 2, zm, 0.5, 0.6],
      ],
      tris: [[0, 3, 2], [0, 4, 3], [0, 5, 4], [0, 2, 5], [1, 2, 3], [1, 3, 4], [1, 4, 5], [1, 5, 2]],
    };
  };
  // split husk: a shallow open boat, 6 tris
  const half = (L, W, T) => {
    const zm = -L / 2 + 0.42 * L;
    return {
      verts: [
        [0, 0, -L / 2, 0.5, 1], [0, 0, L / 2, 0.5, 0],
        [-W / 2, T * 0.9, zm, 0.02, 0.58], [-W / 5, 0, zm, 0.3, 0.58], [W / 5, 0, zm, 0.7, 0.58], [W / 2, T * 0.9, zm, 0.98, 0.58],
      ],
      tris: [[0, 3, 2], [0, 4, 3], [0, 5, 4], [1, 2, 3], [1, 3, 4], [1, 4, 5]],
    };
  };

  const up = new THREE.Vector3(0, 1, 0);
  const place = (obj, cell, x, z, lift, tilt) => {
    const r = Math.hypot(x, z);
    const dh = (-0.016 * r) / (R * R) * (r < R ? 1 : 0);
    const n = new THREE.Vector3(r > 1e-5 ? (dh * x) / r * -1 : 0, 1, r > 1e-5 ? (dh * z) / r * -1 : 0).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(up, n);
    const yaw = new THREE.Quaternion().setFromAxisAngle(up, rnd() * Math.PI * 2);
    q.multiply(yaw);
    const t = new THREE.Quaternion().setFromEuler(new THREE.Euler(rr(-tilt, tilt), 0, rr(-tilt, tilt)));
    q.multiply(t);
    const k = rr(0.85, 1.05);
    const p = new THREE.Vector3(x, hAt(r) + 0.0028 + lift, z);
    addMesh(obj.verts, obj.tris, cell, [k, k, k], q, p);
  };

  // heap of whole shells
  for (let i = 0; i < 27; i++) {
    const r = R * 1.05 * Math.sqrt((i + 0.5) / 27) * rr(0.9, 1.1), a = i * 2.39996 + rr(-0.3, 0.3);
    const lift = (1 - r / R) * rr(0, 0.008);
    const cell = rnd() < 0.55 ? 0 : rnd() < 0.8 ? 1 : 2;
    place(shell(rr(0.021, 0.027), rr(0.0098, 0.0125), rr(0.0045, 0.0055)), cell,
      Math.cos(a) * r, Math.sin(a) * r, lift, 0.12 + 0.16 * (1 - r / R));
  }
  // split husks in the heap
  for (let i = 0; i < 3; i++) {
    const r = R * 0.9 * Math.sqrt((i + 0.3) / 3), a = i * 2.1 + 0.9;
    place(half(rr(0.02, 0.025), rr(0.01, 0.012), rr(0.003, 0.004)), rnd() < 0.7 ? 2 : 1,
      Math.cos(a) * r, Math.sin(a) * r, (1 - r / R) * rr(0.001, 0.006), 0.14);
  }
  // strays kicked out onto the ground
  for (let i = 0; i < 4; i++) {
    const r = rr(0.068, 0.095), a = rnd() * Math.PI * 2;
    if (i < 3) place(shell(rr(0.021, 0.026), 0.0108, 0.005), i === 0 ? 0 : 1, Math.cos(a) * r, Math.sin(a) * r, 0, 0.12);
    else place(half(0.022, 0.0105, 0.0035), 2, Math.cos(a) * r, Math.sin(a) * r, 0, 0.1);
  }

  // dusty mound under the shells (cone with a flat-ish top) and a ground patch
  const ident = new THREE.Quaternion(), zero = new THREE.Vector3();
  const dark = [0.95, 0.9, 0.8];
  {
    const n = 8, verts = [[0, 0.0004, 0, 0.5, 0.5]], tris = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.2, rad = 0.076 * rr(0.9, 1.08);
      verts.push([Math.cos(a) * rad, 0.0004, Math.sin(a) * rad, 0.5 + Math.cos(a) * 0.48, 0.5 + Math.sin(a) * 0.48]);
    }
    for (let i = 0; i < n; i++) tris.push([0, 1 + ((i + 1) % n), 1 + i]);
    addMesh(verts, tris, 3, [0.62, 0.6, 0.58], ident, zero);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const group = new THREE.Group();
  group.name = "sunflower-shells";
  const mesh = new THREE.Mesh(geo, mat);
  group.add(mesh);
  return group;
}
