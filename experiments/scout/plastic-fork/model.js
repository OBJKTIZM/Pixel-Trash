import * as THREE from "three";

// Plastic fork, found junk: 165 mm long, head 25 mm wide, four tines (one snapped).
// Units: millimetres in the tables, scaled to metres at the end.
// Lies flat, handle toward -Z, tines toward +Z, origin on the ground under the middle.

const LEN = 165, HALF = LEN / 2;
const U_W = 41; // texture covers x -20.5..20.5 mm

function makeTexture() {
  const W = 512, H = 128; // 3 px per mm both ways
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const px = (z) => ((z + HALF) / LEN) * W;
  const py = (x) => (1 - (x + U_W / 2) / U_W) * H;

  // base: slightly dingy white plastic
  g.fillStyle = "#e6e4dc";
  g.fillRect(0, 0, W, H);
  // broad tonal drift
  for (let i = 0; i < 40; i++) {
    const x = rnd() * W, y = rnd() * H, r = 20 + rnd() * 50;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const dark = rnd() < 0.5;
    gr.addColorStop(0, dark ? "rgba(150,140,115,0.16)" : "rgba(255,255,250,0.2)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // grime stain across the handle end and one old brown smear
  let gr = g.createLinearGradient(0, 0, 90, 0);
  gr.addColorStop(0, "rgba(110,95,70,0.42)"); gr.addColorStop(1, "rgba(110,95,70,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 90, H);
  gr = g.createRadialGradient(px(-52), py(-1), 0, px(-52), py(-1), 34);
  gr.addColorStop(0, "rgba(120,92,55,0.5)"); gr.addColorStop(1, "rgba(120,92,55,0)");
  g.fillStyle = gr; g.fillRect(px(-52) - 40, 0, 80, H);
  // ground-in dirt: tines' tips and the gaps between them
  gr = g.createLinearGradient(px(62), 0, W, 0);
  gr.addColorStop(0, "rgba(70,62,48,0)"); gr.addColorStop(1, "rgba(70,62,48,0.45)");
  g.fillStyle = gr; g.fillRect(px(62), 0, W - px(62), H);
  // dark crotch (food residue where tines meet the head)
  gr = g.createRadialGradient(px(40), py(0), 0, px(40), py(0), 22);
  gr.addColorStop(0, "rgba(95,75,45,0.45)"); gr.addColorStop(1, "rgba(95,75,45,0)");
  g.fillStyle = gr; g.fillRect(px(40) - 25, 0, 50, H);
  // moulding seam: thin line down both edges of the handle
  g.strokeStyle = "rgba(120,115,100,0.35)"; g.lineWidth = 1;
  for (const x of [-4.6, 4.6]) { g.beginPath(); g.moveTo(px(-80), py(x)); g.lineTo(px(-34), py(x)); g.stroke(); }
  // rib line, a hair darker where the edges catch grime
  g.strokeStyle = "rgba(110,105,90,0.45)"; g.lineWidth = 1.5;
  for (const x of [-1.9, 1.9]) { g.beginPath(); g.moveTo(px(-79), py(x)); g.lineTo(px(-20), py(x)); g.stroke(); }
  // scratches
  for (let i = 0; i < 70; i++) {
    const x0 = rnd() * W, y0 = rnd() * H, a = (rnd() - 0.5) * 1.2, l = 6 + rnd() * 30;
    g.strokeStyle = rnd() < 0.5 ? "rgba(90,85,75,0.28)" : "rgba(255,255,255,0.45)";
    g.lineWidth = 0.7;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a) * l, y0 + Math.sin(a) * l); g.stroke();
  }
  // fine speckle
  for (let i = 0; i < 2200; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(80,72,60,0.12)" : "rgba(255,255,255,0.12)";
    g.fillRect(rnd() * W, rnd() * H, 1 + rnd(), 1 + rnd());
  }
  // stress whitening around the snapped tine's break
  gr = g.createRadialGradient(px(52), py(-10.5), 0, px(52), py(-10.5), 22);
  gr.addColorStop(0, "rgba(255,255,255,0.8)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(px(52) - 25, py(-10.5) - 25, 50, 50);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---- geometry helpers: rings of 3D points swept into a closed prism (flat-shaded)
function sweep(stations, capStart, capEnd, out) {
  const tri = (a, b, c) => out.push(a, b, c);
  for (let k = 0; k < stations.length - 1; k++) {
    const A = stations[k], B = stations[k + 1], n = A.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tri(A[i], A[j], B[j]);
      tri(A[i], B[j], B[i]);
    }
  }
  const fan = (R, flip) => {
    for (let i = 1; i < R.length - 1; i++) flip ? tri(R[0], R[i + 1], R[i]) : tri(R[0], R[i], R[i + 1]);
  };
  if (capStart) fan(stations[0], true);
  if (capEnd) fan(stations[stations.length - 1], false);
}

export default function make() {
  const tris = [];

  // body: handle, neck, head. [z, halfWidth, thickness, ribHeight, lift]
  const body = [
    [-82.5, 2.8, 1.5, 1.0, 0],
    [-81.5, 4.2, 1.5, 1.6, 0],
    [-79, 4.8, 1.5, 1.7, 0],
    [-72, 5, 1.5, 1.7, 0],
    [-48, 5, 1.5, 1.7, 0],
    [-34, 3.8, 1.5, 1.8, 0.6],
    [-24, 3.5, 1.5, 1.6, 1.5],
    [-10, 6.8, 1.4, 0.9, 2.3],
    [8, 10.8, 1.3, 0.5, 2.9],
    [28, 12.4, 1.3, 0.3, 2.7],
    [44.5, 12.5, 1.3, 0.1, 2.3],
  ];
  const bodyRings = body.map(([z, w, t, rh, l]) => {
    const r = 0.4 * w;
    // CCW seen from +Z: bottom-left, bottom-right, edge-right, rib-right, rib-left, edge-left
    return [
      new THREE.Vector3(-w, l, z), new THREE.Vector3(w, l, z),
      new THREE.Vector3(w, l + t, z), new THREE.Vector3(r, l + t + rh, z),
      new THREE.Vector3(-r, l + t + rh, z), new THREE.Vector3(-w, l + t, z),
    ];
  });
  sweep(bodyRings, true, true, tris);

  // tines: [centre x at base, centre x at tip]
  const crotch = 44.5, tip = 82.5;
  const tines = [[-10.5, -9.4], [-3.5, -3.3], [3.5, 3.3], [10.5, 9.4]];
  const ring = (cx, hw, y0, y1, z) => [
    new THREE.Vector3(cx - hw, y0, z), new THREE.Vector3(cx + hw, y0, z),
    new THREE.Vector3(cx + hw, y1, z), new THREE.Vector3(cx - hw, y1, z),
  ];
  tines.forEach(([c0, c1], i) => {
    const at = (f) => c0 + (c1 - c0) * f; // f 0 at base, 1 at tip
    const lift = (f) => 2.3 - 1.0 * f;
    const mk = (z, f, hw, t) => ring(at(f), hw, lift(f), lift(f) + t, z);
    const st = [
      mk(crotch - 2, 0, 2.0, 1.4),
      mk(crotch + 18, 0.45, 1.85, 1.3),
    ];
    if (i === 0) {
      // snapped: ends in a jagged slanted break
      st.push(mk(crotch + 8, 0.2, 1.95, 1.35));
      const f = 0.4, x = at(f), y0 = lift(f), y1 = y0 + 1.3;
      // replace station 2 with the break ring (each vertex at its own z)
      st[1] = [
        new THREE.Vector3(x - 1.9, y0, crotch + 15),
        new THREE.Vector3(x + 1.9, y0, crotch + 11),
        new THREE.Vector3(x + 1.9, y1, crotch + 17.5),
        new THREE.Vector3(x - 1.9, y1, crotch + 12.5),
      ];
      st.pop();
      st.splice(1, 0, mk(crotch + 6, 0.15, 1.95, 1.35));
      sweep(st, false, true, tris);
    } else {
      st.push(mk(tip - 3, 0.9, 1.5, 1.05));
      st.push(mk(tip, 1, 0.9, 0.9));
      sweep(st, false, true, tris);
    }
  });

  // build indexless geometry in metres with planar UVs (top view)
  const pos = new Float32Array(tris.length * 3), uv = new Float32Array(tris.length * 2);
  tris.forEach((p, i) => {
    pos.set([p.x * 0.001, p.y * 0.001, p.z * 0.001], i * 3);
    uv.set([(p.z + HALF) / LEN, (p.x + U_W / 2) / U_W], i * 2);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), roughness: 0.5, metalness: 0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "plastic fork";
  const group = new THREE.Group();
  group.name = "plastic fork";
  group.add(mesh);
  return group;
}
