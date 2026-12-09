import * as THREE from "three";

// Atlas regions (u0,v0,u1,v1), v measured from the top of the canvas.
const R = {
  side: [0, 0, 0.5, 0.5],
  top: [0.5, 0, 1, 0.5],
  chrome: [0, 0.5, 0.5, 1],
  dark: [0.5, 0.5, 1, 1],
};

function makeTexture() {
  const S = 512, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const H = S / 2;
  // side: aged cream plastic, grime toward the bottom, a seam line, dust-pan slot
  let gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "#cbc2a4"); gr.addColorStop(1, "#a39a80");
  g.fillStyle = gr; g.fillRect(0, 0, H, H);
  for (let i = 0; i < 700; i++) {
    g.fillStyle = `rgba(${90 + rnd() * 40},${80 + rnd() * 30},60,${rnd() * 0.07})`;
    g.fillRect(rnd() * H, rnd() * H, 2 + rnd() * 14, 2 + rnd() * 6);
  }
  g.fillStyle = "rgba(60,55,45,0.55)"; g.fillRect(0, H * 0.46, H, 3);
  g.fillStyle = "rgba(40,36,30,0.7)"; g.fillRect(H * 0.12, H * 0.56, H * 0.76, H * 0.09); // pan gap
  g.fillStyle = "rgba(50,45,35,0.25)"; g.fillRect(0, H * 0.8, H, H * 0.2);
  // top: lid with printed band, crack
  g.save(); g.translate(H, 0);
  gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "#d3cab0"); gr.addColorStop(1, "#b5ac90");
  g.fillStyle = gr; g.fillRect(0, 0, H, H);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${80 + rnd() * 50},${75 + rnd() * 30},55,${rnd() * 0.08})`;
    g.fillRect(rnd() * H, rnd() * H, 2 + rnd() * 12, 2 + rnd() * 8);
  }
  g.fillStyle = "#8d8a86"; g.fillRect(H * 0.15, H * 0.42, H * 0.7, H * 0.1); // faded grey label band
  g.fillStyle = "#6e6a66"; g.font = "bold 18px sans-serif"; g.fillText("SWEEPMATE", H * 0.3, H * 0.5);
  g.strokeStyle = "#2c2924"; g.lineWidth = 3; g.beginPath();
  g.moveTo(H * 0.62, H * 0.05); g.lineTo(H * 0.55, H * 0.22); g.lineTo(H * 0.64, H * 0.34);
  g.lineTo(H * 0.5, H * 0.55); g.lineTo(H * 0.58, H * 0.72); g.lineTo(H * 0.5, H * 0.95); g.stroke();
  g.lineWidth = 1.5; g.beginPath(); g.moveTo(H * 0.55, H * 0.22); g.lineTo(H * 0.42, H * 0.28); g.stroke();
  g.fillStyle = "rgba(255,255,240,0.25)"; g.fillRect(H * 0.5, H * 0.04, 2, H * 0.9);
  g.restore();
  // chrome: dull, hazy, a little pitted, brown haze at edges
  g.save(); g.translate(0, H);
  g.fillStyle = "#9a9c9a"; g.fillRect(0, 0, H, H);
  for (let i = 0; i < 20; i++) { g.fillStyle = `rgba(255,255,255,${0.04 + rnd() * 0.05})`; g.fillRect(i * 13, 0, 5, H); }
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(${90 + rnd() * 30},${55 + rnd() * 20},30,${0.05 + rnd() * 0.12})`;
    g.fillRect(rnd() * H, rnd() * H, 1 + rnd() * 3, 1 + rnd() * 3);
  }
  g.restore();
  // dark: grey-black plastic / rubber wheels
  g.save(); g.translate(H, H);
  g.fillStyle = "#4a4845"; g.fillRect(0, 0, H, H);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(160,150,130,${rnd() * 0.08})`; g.fillRect(rnd() * H, rnd() * H, 3, 2); }
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export default function make() {
  const pos = [], uv = [], idx = [];
  const P = (x, y, z, region, u, v) => {
    const r = R[region];
    pos.push(x, y, z);
    uv.push(r[0] + (r[2] - r[0]) * (0.04 + 0.92 * u), 1 - (r[1] + (r[3] - r[1]) * (0.04 + 0.92 * v)));
    return pos.length / 3 - 1;
  };
  const tri = (a, b, c) => idx.push(a, b, c);

  // rounded-rectangle ring, 3 points per corner (12 total)
  const ring = (w, d, r, y) => {
    const pts = [];
    const corners = [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]];
    for (const [sx, sz, a0] of corners) {
      for (let k = 0; k < 3; k++) {
        const a = ((a0 + k * 45) * Math.PI) / 180;
        pts.push([sx * (w / 2 - r) + Math.cos(a) * r * 0 + 0, 0]);
        pts.pop();
        const ca = Math.cos(((a0 + k * 45) * Math.PI) / 180 - 0);
        pts.push([sx * (w / 2 - r) + ca * 0, 0]); pts.pop();
      }
    }
    // build corners directly by angle
    const out = [];
    const cs = [[w / 2 - r, d / 2 - r, 0], [-(w / 2 - r), d / 2 - r, 90], [-(w / 2 - r), -(d / 2 - r), 180], [w / 2 - r, -(d / 2 - r), 270]];
    for (const [cx, cz, a0] of cs)
      for (let k = 0; k < 3; k++) {
        const a = ((a0 + 15 + k * 30) * Math.PI) / 180;
        out.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]);
      }
    return out;
  };

  // body: loft of four rings, front is +Z
  const rings = [
    ring(0.318, 0.228, 0.045, 0.014),
    ring(0.340, 0.250, 0.05, 0.03),
    ring(0.340, 0.250, 0.05, 0.082),
    ring(0.296, 0.206, 0.045, 0.1),
  ];
  const regs = ["side", "side", "side"];
  const ids = rings.map((rg, ri) => rg.map(([x, y, z], i) => {
    // perimeter u around, v by height; top ring uses side map too
    return P(x, y, z, "side", i / 12, 1 - ri / 3);
  }));
  // seam wrap needs duplicate column for u, skipped: uniform paint, seam invisible
  for (let b = 0; b < 3; b++)
    for (let i = 0; i < 12; i++) {
      const j = (i + 1) % 12;
      tri(ids[b][i], ids[b][j], ids[b + 1][j]);
      tri(ids[b][i], ids[b + 1][j], ids[b + 1][i]);
    }
  // lid cap (top ring) with planar uv on the lid region
  const top = rings[3].map(([x, y, z]) => P(x, y, z, "top", (x + 0.15) / 0.3, 0.5 + z / 0.42));
  const tc = P(0, 0.1, 0, "top", 0.5, 0.5);
  for (let i = 0; i < 12; i++) tri(tc, top[(i + 1) % 12], top[i]);
  // bottom cap
  const bot = rings[0].map(([x, y, z]) => P(x, y, z, "dark", 0.5, 0.5));
  const bc = P(0, 0.014, 0, "dark", 0.5, 0.5);
  for (let i = 0; i < 12; i++) tri(bc, bot[i], bot[(i + 1) % 12]);

  // prism helper: n-sided tube along an axis from a to b, radius r (optionally rectangular scale)
  const tube = (a, b, r, n, region, caps) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const dir = B.clone().sub(A).normalize();
    const up = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const u = new THREE.Vector3().crossVectors(dir, up).normalize();
    const v = new THREE.Vector3().crossVectors(dir, u).normalize();
    const ra = [], rb = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      const o = u.clone().multiplyScalar(Math.cos(t) * r).add(v.clone().multiplyScalar(Math.sin(t) * r));
      const pa = A.clone().add(o), pb = B.clone().add(o);
      ra.push(P(pa.x, pa.y, pa.z, region, i / n, 0));
      rb.push(P(pb.x, pb.y, pb.z, region, i / n, 1));
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tri(ra[i], ra[j], rb[j]); tri(ra[i], rb[j], rb[i]);
    }
    if (caps) {
      const ca = P(A.x, A.y, A.z, region, 0.5, 0.5), cb = P(B.x, B.y, B.z, region, 0.5, 0.5);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        if (caps === 2 || caps === "a") tri(ca, rb.length ? ra[j] : 0, ra[i]);
        if (caps === 2 || caps === "b") tri(cb, rb[i], rb[j]);
      }
    }
  };

  // wheels: 6-sided, axis along X, at the four corners, tucked into the body flanks
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const x = sx * 0.158, z = sz * 0.085;
      tube([x - 0.012, 0.022, z], [x + 0.012, 0.022, z], 0.022, 6, "dark", 0);
      // outer face only
      const cx = x + sx * 0.012;
      const c = P(cx, 0.022, z, "dark", 0.5, 0.5);
      const rim = [];
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2;
        rim.push(P(cx, 0.022 + Math.sin(t) * 0.022, z + Math.cos(t) * 0.022, "dark", 0.5, 0.5));
      }
      for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; sx > 0 ? tri(c, rim[j], rim[i]) : tri(c, rim[i], rim[j]); }
    }

  // yoke: a squat housing on the lid's rear half, with the handle socket
  const yz = -0.055, yy = 0.1;
  tube([0, yy, yz], [0, yy + 0.04, yz - 0.012], 0.03, 6, "side", 2);
  // twin fork tubes would cost more; a single socket is enough. Handle tube: steel, leaning back.
  const base = [0, yy + 0.035, yz - 0.01];
  const topPt = [0, 1.15, -0.33];
  tube(base, topPt, 0.0125, 6, "chrome", "a"); // open at the top end, grip gone

  // bent lower rod stub: a short rod from yoke each side (the pivot pins)
  tube([-0.04, yy + 0.02, yz], [0.04, yy + 0.02, yz], 0.007, 4, "chrome", 0);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), roughness: 0.75, metalness: 0.1, side: THREE.DoubleSide,
  });
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "carpet sweeper";
  g.add(mesh);
  return g;
}
