import * as THREE from "three";

// Tamper ring a screw cap leaves on a bottle neck. ~31 mm across, 5 mm tall,
// thin wall, cut open at one tear with a pulled-out tail. Small flaps angle in
// from the inside bottom edge. Lies flat on its bottom edge.

function makeTexture() {
  const S = 128;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const Y = (v) => (1 - v) * S; // v 0 bottom .. 1 top
  // base: faded cap blue
  g.fillStyle = "#4f8fc4";
  g.fillRect(0, 0, S, S);
  // outer wall v 0.02..0.52 : vertical grip ribs
  for (let x = 0; x < S; x += 4) {
    g.fillStyle = x % 8 === 0 ? "rgba(255,255,255,0.16)" : "rgba(0,20,60,0.16)";
    g.fillRect(x, Y(0.52), 2, Y(0.02) - Y(0.52));
  }
  // moulded groove near the bottom edge
  g.fillStyle = "rgba(0,20,60,0.35)"; g.fillRect(0, Y(0.16), S, 3);
  g.fillStyle = "rgba(255,255,255,0.3)"; g.fillRect(0, Y(0.12), S, 2);
  // top rim v 0.54..0.62 : pale cut edge with dark broken-bridge scars
  g.fillStyle = "#cfe3f1"; g.fillRect(0, Y(0.62), S, Y(0.54) - Y(0.62));
  g.fillStyle = "#6a90ad";
  for (let x = 5; x < S; x += 16) g.fillRect(x, Y(0.62), 6, Y(0.54) - Y(0.62));
  // inner wall v 0.64..0.9 : lighter, plain, shadowed
  g.fillStyle = "#7db0da"; g.fillRect(0, Y(0.9), S, Y(0.64) - Y(0.9));
  g.fillStyle = "rgba(0,20,60,0.22)"; g.fillRect(0, Y(0.9), S, Y(0.78) - Y(0.9));
  // flaps & tail: v 0.92..1 pale stressed plastic
  g.fillStyle = "#8fbbdc"; g.fillRect(0, 0, S, Y(0.92));
  g.fillStyle = "rgba(255,255,255,0.3)";
  for (let i = 0; i < 6; i++) g.fillRect(rnd() * S, 0, 2, 8);
  // grime & scuffs on the outside
  for (let i = 0; i < 60; i++) {
    const x = rnd() * S, y = Y(0.02) - rnd() * (Y(0.02) - Y(0.52)), r = 2 + rnd() * 6;
    g.fillStyle = `rgba(70,55,30,${0.05 + rnd() * 0.14})`;
    g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill();
  }
  const gr = g.createLinearGradient(0, Y(0.52), 0, Y(0.02));
  gr.addColorStop(0, "rgba(70,55,30,0)"); gr.addColorStop(1, "rgba(70,55,30,0.35)");
  g.fillStyle = gr; g.fillRect(0, Y(0.52), S, Y(0.02) - Y(0.52));
  g.strokeStyle = "rgba(235,245,250,0.4)"; g.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const x = rnd() * S, y = Y(0.05) - rnd() * 40;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5 + rnd() * 9, y + rnd() * 4 - 2); g.stroke();
  }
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

  const RO = 0.0158, RI = 0.0149, H = 0.0052;   // outer r, inner r (0.9 mm wall), height
  const gap = 0.42;
  const a0 = Math.PI / 2 + gap, a1 = Math.PI / 2 + Math.PI * 2 - gap;
  const N = 12;
  // slight out-of-round: ring squashed a little
  const rad = (r, a) => r * (1 + 0.025 * Math.cos(2 * a - 0.6));

  const rows = [];
  for (let k = 0; k <= N; k++) {
    const a = a0 + (a1 - a0) * (k / N), ca = Math.cos(a), sa = Math.sin(a), u = k / N;
    const ro = rad(RO, a), ri = rad(RI, a);
    rows.push({
      ob: vert(ro * ca, 0, ro * sa, ca, 0, sa, u, 0.02),
      ot: vert(ro * ca, H, ro * sa, ca, 0, sa, u, 0.52),
      tO: vert(ro * ca, H, ro * sa, 0, 1, 0, u, 0.54),
      tI: vert(ri * ca, H, ri * sa, 0, 1, 0, u, 0.62),
      it: vert(ri * ca, H, ri * sa, -ca, 0, -sa, u, 0.9),
      ib: vert(ri * ca, 0.0006, ri * sa, -ca, 0, -sa, u, 0.64),
    });
  }
  for (let k = 0; k < N; k++) {
    const A = rows[k], B = rows[k + 1];
    idx.push(A.ob, B.ob, A.ot, A.ot, B.ob, B.ot);      // outer wall
    idx.push(A.tO, B.tO, A.tI, A.tI, B.tO, B.tI);       // top rim
    idx.push(A.it, B.it, A.ib, A.ib, B.it, B.ib);       // inner wall
  }

  // torn end faces
  const endCap = (a, flip) => {
    const ca = Math.cos(a), sa = Math.sin(a);
    const nx = -sa * (flip ? -1 : 1), nz = ca * (flip ? -1 : 1);
    const ro = rad(RO, a), ri = rad(RI, a);
    const q = [[ro, 0], [ro, H], [ri, H], [ri, 0.0006]].map(([r, y]) =>
      vert(r * ca, y, r * sa, nx, 0, nz, 0.5, 0.95));
    if (flip) idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    else idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  };
  endCap(a0, false);
  endCap(a1, true);

  // flaps: small tongues hinged low on the inside, angled in and up; one snapped short
  const tri = (A, B, C) => {
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2];
    const vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const o = [A, B, C].map((p, i) => vert(p[0], p[1], p[2], nx, ny, nz, 0.2 + i * 0.3, 0.97));
    idx.push(o[0], o[1], o[2]);
  };
  const flapAngles = [0.25, 0.8, 1.35, 1.9, 2.45, 3.0, 3.55, 4.1, 4.6]; // relative to a0 .. a1 span
  const span = a1 - a0;
  flapAngles.forEach((f, i) => {
    const a = a0 + span * (f / 4.85);
    const len = i === 4 ? 0.0016 : 0.0034 - (i % 2) * 0.0006;
    const w = 0.0024;
    const ca = Math.cos(a), sa = Math.sin(a), tx = -sa, tz = ca;
    const r = RI - 0.0002;
    const b1 = [r * ca - tx * w, 0.0012, r * sa - tz * w];
    const b2 = [r * ca + tx * w, 0.0012, r * sa + tz * w];
    const tip = [(r - len) * ca, 0.0012 + len * 0.45, (r - len) * sa];
    tri(b1, b2, tip);
  });

  // pulled tail: the strip's end peels outward and up from the tear, narrowing to a torn point
  {
    const ca = Math.cos(a1), sa = Math.sin(a1);
    const dx = -sa, dz = ca;                 // tangent, running on into the gap
    const ro = rad(RO, a1);
    const at = (d, out, y) => [(ro + out) * ca + dx * d, y, (ro + out) * sa + dz * d];
    const o0 = at(0, 0, 0.0), o1 = at(0, 0, H);
    const m0 = at(0.0048, 0.0012, 0.0016), m1 = at(0.0048, 0.0012, 0.0050);
    const t0 = at(0.0085, 0.0034, 0.0066);
    tri(o0, m0, o1); tri(o1, m0, m1); tri(m1, m0, t0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), roughness: 0.45, metalness: 0.0, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "plastic-bottle-ring";
  group.add(mesh);
  return group;
}
