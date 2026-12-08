import * as THREE from "three";

// Twist tie: a flat paper-covered wire strip, once wrapped round a bag neck.
// Loop (a rising helix of 1.1 turns, strip standing on its edge), a flat entry tail
// with a torn end showing wire, and a flat exit tail with a crease.

const W = 0.0055;   // strip width (m)
const T = 0.0022;   // strip thickness (m)

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 256;
  const g = c.getContext("2d");
  // paper face rows 0..180
  g.fillStyle = "#3f8a4a"; g.fillRect(0, 0, 512, 184);
  // seeded noise
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // faded streaks along the length
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(${rnd() < 0.5 ? "200,225,180" : "15,50,25"},${0.04 + rnd() * 0.07})`;
    g.fillRect(rnd() * 512, rnd() * 184, 40 + rnd() * 160, 2 + rnd() * 10);
  }
  // paper edges darker (v ends)
  const eg = g.createLinearGradient(0, 0, 0, 184);
  eg.addColorStop(0, "rgba(10,40,20,0.35)");
  eg.addColorStop(0.12, "rgba(10,40,20,0)");
  eg.addColorStop(0.88, "rgba(10,40,20,0)");
  eg.addColorStop(1, "rgba(10,40,20,0.35)");
  g.fillStyle = eg; g.fillRect(0, 0, 512, 184);
  // raised ridge over the wire: lighter centre line, thin dark lines beside it
  g.fillStyle = "rgba(190,235,170,0.22)"; g.fillRect(0, 70, 512, 44);
  g.fillStyle = "rgba(10,40,20,0.40)"; g.fillRect(0, 66, 512, 3); g.fillRect(0, 115, 512, 3);
  // printed dashes
  g.fillStyle = "rgba(240,245,225,0.6)";
  for (let x = 6; x < 512; x += 22) g.fillRect(x, 88, 10, 8);
  // dirt blotches and grime
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(45,35,25,${0.08 + rnd() * 0.18})`;
    g.beginPath(); g.ellipse(rnd() * 512, rnd() * 184, 6 + rnd() * 30, 4 + rnd() * 12, 0, 0, 7); g.fill();
  }
  // crease / wear: pale scuffs where paper cracked, wire grey showing
  for (let i = 0; i < 9; i++) {
    const x = rnd() * 512;
    g.fillStyle = "rgba(210,225,195,0.55)";
    g.fillRect(x, 0, 2 + rnd() * 3, 184);
    g.fillStyle = "rgba(10,40,20,0.4)";
    g.fillRect(x + 3, 0, 1, 184);
  }
  // cream paper edge band rows 184..224
  g.fillStyle = "#2f6e3a"; g.fillRect(0, 184, 512, 40);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(200,215,170,${0.1 + rnd() * 0.25})`;
    g.fillRect(rnd() * 512, 184 + rnd() * 40, 6 + rnd() * 40, 1 + rnd() * 3);
  }
  // metal wire rows 224..256
  g.fillStyle = "#b5b9bd"; g.fillRect(0, 224, 512, 32);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(${rnd() < 0.5 ? "200,200,205" : "70,60,55"},${0.2 + rnd() * 0.3})`;
    g.fillRect(rnd() * 512, 224 + rnd() * 32, 8 + rnd() * 50, 1 + rnd() * 2);
  }
  g.fillStyle = "#dccaa4"; g.fillRect(400, 224, 112, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// canvas y -> v
const V = (y) => 1 - y / 256;
const PAPER_A = V(6), PAPER_B = V(178);
const EDGE_A = V(190), EDGE_B = V(218);
const METAL_V = V(240);

export default function make() {
  const group = new THREE.Group();
  const up = new THREE.Vector3(0, 1, 0);
  const D2R = Math.PI / 180;

  // ---- centreline nodes: [x, y, z, rollDeg] ----
  const nodes = [];
  const Wh = W / 2, flatY = T / 2;
  // entry tail (flat, slight S), roll 0 -> 90 into the loop
  nodes.push([-0.040, flatY, 0.0165, 0]);
  nodes.push([-0.028, flatY + 0.0003, 0.0135, 0]);
  nodes.push([-0.017, 0.0016, 0.0124, 40]);
  nodes.push([-0.007, Wh, 0.0120, 90]);
  // helix loop, clockwise seen from above, 1.1 turns
  const N = 14;
  for (let k = 0; k <= N; k++) {
    const a = (90 - k * 28) * D2R;
    const r = 0.0120 - 0.0018 * (k / N);
    nodes.push([r * Math.cos(a), Wh + 0.0058 * (k / N), r * Math.sin(a), 90]);
  }
  // exit tail: leaves tangentially, drops and rolls flat, creased midway
  const last = nodes[nodes.length - 1];
  let dir = new THREE.Vector3(Math.sin((90 - N * 28) * D2R), 0, -Math.cos((90 - N * 28) * D2R)).normalize();
  let p = new THREE.Vector3(last[0], last[1], last[2]);
  const exitSteps = [
    { d: 0.011, y: 0.0075, roll: 70, turn: 0 },
    { d: 0.010, y: 0.0045, roll: 40, turn: 0 },
    { d: 0.010, y: 0.0022, roll: 10, turn: 32 },   // crease: kinks sideways
    { d: 0.011, y: flatY, roll: 0, turn: 6 },
  ];
  for (const e of exitSteps) {
    dir.applyAxisAngle(up, e.turn * D2R);
    p = p.clone().addScaledVector(dir, e.d);
    nodes.push([p.x, e.y, p.z, e.roll]);
  }

  // ---- frames ----
  const n = nodes.length;
  const P = nodes.map((a) => new THREE.Vector3(a[0], a[1], a[2]));
  const frames = [];
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
    const t = b.clone().sub(a).normalize();
    // flat strip: width horizontal, normal up-ish
    let w0 = new THREE.Vector3().crossVectors(up, t).normalize();
    const nrm0 = new THREE.Vector3().crossVectors(t, w0).normalize();
    // roll about tangent
    const roll = nodes[i][3] * D2R;
    const w = w0.clone().multiplyScalar(Math.cos(roll)).addScaledVector(nrm0, Math.sin(roll)).normalize();
    const nn = new THREE.Vector3().crossVectors(t, w).normalize().multiplyScalar(-1);
    // keep nn on the same side as nrm0 rotated
    const nn2 = nrm0.clone().multiplyScalar(Math.cos(roll)).addScaledVector(w0, -Math.sin(roll)).normalize();
    frames.push({ p: P[i], t, w, n: nn2 });
    void nn;
  }

  // corner offsets in (w,n): 0 (-,+) 1 (+,+) 2 (+,-) 3 (-,-)
  const cs = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  const corner = (f, c, extraT = 0) =>
    f.p.clone()
      .addScaledVector(f.w, cs[c][0] * Wh)
      .addScaledVector(f.n, cs[c][1] * T / 2)
      .addScaledVector(f.t, extraT);

  // cumulative length for u
  const cum = [0];
  for (let i = 1; i < n; i++) cum.push(cum[i - 1] + P[i].distanceTo(P[i - 1]));
  const total = cum[n - 1];

  const pos = [], uv = [];
  const pushTri = (a, b, c, ua, ub, uc) => {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    uv.push(...ua, ...ub, ...uc);
  };
  const quad = (a, b, c, d, ua, ub, uc, ud) => { // a,b,c,d around the quad
    pushTri(a, b, c, ua, ub, uc);
    pushTri(a, c, d, ua, uc, ud);
  };

  // torn end: left side pulled back along the strip
  const tornShift = 0.0045;
  for (let i = 0; i < n - 1; i++) {
    const f0 = frames[i], f1 = frames[i + 1];
    const u0 = cum[i] / total, u1 = cum[i + 1] / total;
    const s0 = i === 0 ? [tornShift, 0, 0, tornShift] : [0, 0, 0, 0]; // per corner extra along t at start
    const c0 = [0, 1, 2, 3].map((c) => corner(f0, c, s0[c]));
    const c1 = [0, 1, 2, 3].map((c) => corner(f1, c));
    // faces: top (0-1), right (1-2), bottom (2-3), left (3-0)
    // top: v across width
    quad(c0[0], c0[1], c1[1], c1[0], [u0, PAPER_A], [u0, PAPER_B], [u1, PAPER_B], [u1, PAPER_A]);
    quad(c0[1], c0[2], c1[2], c1[1], [u0, EDGE_A], [u0, EDGE_B], [u1, EDGE_B], [u1, EDGE_A]);
    quad(c0[2], c0[3], c1[3], c1[2], [u0, PAPER_B], [u0, PAPER_A], [u1, PAPER_A], [u1, PAPER_B]);
    quad(c0[3], c0[0], c1[0], c1[3], [u0, EDGE_A], [u0, EDGE_B], [u1, EDGE_B], [u1, EDGE_A]);
  }
  // end caps (cream paper fibre)
  const cream = [0.9, METAL_V];
  {
    const f = frames[0];
    const c = [0, 1, 2, 3].map((k) => corner(f, k, [tornShift, 0, 0, tornShift][k]));
    quad(c[0], c[3], c[2], c[1], cream, cream, cream, cream);
    const g = frames[n - 1];
    const d = [0, 1, 2, 3].map((k) => corner(g, k));
    quad(d[0], d[1], d[2], d[3], cream, cream, cream, cream);
  }

  // protruding wire at the torn end: thin 3-sided prism, bent slightly up
  {
    const f = frames[0];
    const base = f.p.clone().addScaledVector(f.t, tornShift * 0.5 - 0.0004);
    const wd = f.t.clone().multiplyScalar(-1).addScaledVector(f.n, 0.22).addScaledVector(f.w, 0.12).normalize();
    const len = 0.013;
    const tip = base.clone().addScaledVector(wd, len);
    // slight hook near the tip
    const side = new THREE.Vector3().crossVectors(wd, up).normalize();
    const e1 = side, e2 = new THREE.Vector3().crossVectors(wd, e1).normalize();
    const r = 0.00075;
    const ring = (c, k) => c.clone().addScaledVector(e1, r * Math.cos(k * 2.0944)).addScaledVector(e2, r * Math.sin(k * 2.0944));
    const b = [0, 1, 2].map((k) => ring(base, k));
    const tipc = tip.clone().addScaledVector(side, 0.0012).addScaledVector(up, -0.0005);
    const q = [0, 1, 2].map((k) => ring(tipc, k));
    const m = [METAL_V, METAL_V];
    for (let k = 0; k < 3; k++) {
      const k2 = (k + 1) % 3;
      pushTri(b[k], b[k2], q[k2], [0.2, m[0]], [0.3, m[0]], [0.3, m[1]]);
      pushTri(b[k], q[k2], q[k], [0.2, m[0]], [0.3, m[1]], [0.2, m[1]]);
    }
    pushTri(q[0], q[1], q[2], [0.2, m[0]], [0.3, m[0]], [0.25, m[1]]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.82,
    metalness: 0.0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "twist-tie";

  // centre over the origin, resting on the ground
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  group.add(mesh);
  return group;
}
