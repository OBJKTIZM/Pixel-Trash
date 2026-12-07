import * as THREE from "three";

// A cotton work glove, back of the hand up, fingers toward +Z, lying relaxed on the ground.

function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

export default function make() {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const pos = [];
  const idx = [];
  const dark = []; // 1 = vertex belongs to the dark inside of the cuff
  const digits = []; // drawing data for the texture

  const addVert = (v, d = 0) => {
    pos.push(v.x, v.y, v.z);
    dark.push(d);
    return pos.length / 3 - 1;
  };

  // A ring of n vertices around centre c, in the plane across direction d.
  function ring(c, d, rx, ry, n, off, d_flag = 0) {
    const side = new THREE.Vector3().crossVectors(V(0, 1, 0), d).normalize();
    const up = new THREE.Vector3().crossVectors(d, side).normalize();
    const out = [];
    for (let k = 0; k < n; k++) {
      const a = off + (k / n) * Math.PI * 2;
      const p = c.clone()
        .addScaledVector(side, rx * Math.cos(a))
        .addScaledVector(up, ry * Math.sin(a));
      out.push(addVert(p, d_flag));
    }
    return out;
  }
  // Skin between two rings. Faces point away from the axis when r1 lies ahead of r0.
  function connect(r0, r1) {
    const n = r0.length;
    for (let k = 0; k < n; k++) {
      const a = r0[k], b = r0[(k + 1) % n], c = r1[(k + 1) % n], d = r1[k];
      idx.push(a, b, c, a, c, d);
    }
  }
  function fan(r, apex, flip = false) {
    const n = r.length;
    for (let k = 0; k < n; k++) {
      const a = r[k], b = r[(k + 1) % n];
      if (flip) idx.push(b, a, apex);
      else idx.push(a, b, apex);
    }
  }

  // ---------- the hand body: cuff, wrist, palm ----------
  const N8 = 8, OFF8 = Math.PI / 8, FLAT8 = Math.cos(Math.PI / 8); // flat bottom on the ground
  const D = V(0, 0, 1);
  const bodyDefs = [
    // z, rx, ry
    [-0.140, 0.040, 0.017], // A cuff edge
    [-0.095, 0.044, 0.021], // B cuff, gathered and puffed
    [-0.068, 0.038, 0.018], // C wrist
    [-0.010, 0.051, 0.019], // D palm
    [0.030, 0.052, 0.015], // E knuckles
  ];
  const bodyRings = bodyDefs.map(([z, rx, ry]) => ring(V(0, FLAT8 * ry, z), D, rx, ry, N8, OFF8));
  for (let i = 0; i < bodyRings.length - 1; i++) connect(bodyRings[i], bodyRings[i + 1]);
  // knuckle end, mostly hidden by the fingers
  fan(bodyRings[4], addVert(V(0, FLAT8 * 0.015, 0.042)));
  // cuff opening: the lip, a dark sleeve, the dark bottom
  const inset = ring(V(0, FLAT8 * 0.017, -0.122), D, 0.032, 0.0115, N8, OFF8, 1);
  connect(inset, bodyRings[0]); // runs backward, so the faces look inward
  fan(inset, addVert(V(0, FLAT8 * 0.017, -0.06), 1), true);

  // ---------- fingers and thumb ----------
  function digit(o) {
    const { x, y, z, yaw, L, curl, rx, ry, segs = [0.45, 0.4, 0.15], tip = 0.8 } = o;
    const dir = (p) => V(Math.sin(yaw) * Math.cos(p), Math.sin(p), Math.cos(yaw) * Math.cos(p));
    const s1 = dir(curl[0]), s2 = dir(curl[1]), s3 = dir(curl[2]);
    const P0 = V(x, y, z);
    const P1 = P0.clone().addScaledVector(s1, L * segs[0]);
    const P2 = P1.clone().addScaledVector(s2, L * segs[1]);
    const P3 = P2.clone().addScaledVector(s3, L * segs[2]);
    const d1 = s1.clone().add(s2).normalize();
    const d2 = s2.clone().add(s3).normalize();
    const r0 = ring(P0, s1, rx, ry, 6, 0);
    const r1 = ring(P1, d1, rx * 0.96, ry * 0.96, 6, 0);
    const r2 = ring(P2, d2, rx * tip, ry * tip, 6, 0);
    connect(r0, r1);
    connect(r1, r2);
    fan(r2, addVert(P3));
    digits.push({ pts: [P0, P1, P2, P3], r: [rx, rx * 0.96, rx * tip, rx * 0.4] });
  }
  const FZ = 0.018, FY = 0.0095;
  digit({ x: 0.036, y: FY, z: FZ, yaw: 0.07, L: 0.098, curl: [0.04, 0.22, 0.45], rx: 0.0108, ry: 0.0095 }); // index
  digit({ x: 0.012, y: FY, z: FZ, yaw: 0.0, L: 0.108, curl: [0.06, 0.3, 0.58], rx: 0.0112, ry: 0.0098 }); // middle
  digit({ x: -0.012, y: FY, z: FZ, yaw: -0.05, L: 0.1, curl: [0.08, 0.38, 0.72], rx: 0.0108, ry: 0.0095 }); // ring
  digit({ x: -0.036, y: FY - 0.0005, z: FZ, yaw: -0.14, L: 0.08, curl: [0.1, 0.42, 0.75], rx: 0.0098, ry: 0.0088, tip: 0.78 }); // little
  digit({ x: 0.034, y: 0.0125, z: -0.055, yaw: 0.9, L: 0.092, curl: [0.05, 0.2, 0.36], rx: 0.0165, ry: 0.0132, segs: [0.42, 0.4, 0.18], tip: 0.82 }); // thumb

  // ---------- assemble, centre, put on the ground ----------
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const sx = -(bb.min.x + bb.max.x) / 2, sy = -bb.min.y, sz = -(bb.min.z + bb.max.z) / 2;
  geo.translate(sx, sy, sz);
  for (const dg of digits) for (const p of dg.pts) p.add(V(sx, sy, sz));
  geo.computeBoundingBox();
  const b2 = geo.boundingBox;
  const PAD = 0.014;
  const X0 = b2.min.x - PAD, X1 = b2.max.x + PAD, Z0 = b2.min.z - PAD, Z1 = b2.max.z + PAD;

  const p = geo.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    if (dark[i]) { uv[i * 2] = 0.012; uv[i * 2 + 1] = 0.988; continue; }
    uv[i * 2] = (p.getX(i) - X0) / (X1 - X0);
    uv[i * 2 + 1] = (p.getZ(i) - Z0) / (Z1 - Z0);
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.computeVertexNormals();

  // ---------- texture, drawn from above in the same plan as the UVs ----------
  const W = 512, H = 512;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  const R = rng(7);
  const TX = (x) => ((x - X0) / (X1 - X0)) * W;
  const TY = (z) => (1 - (z - Z0) / (Z1 - Z0)) * H;
  const SX = W / (X1 - X0); // pixels per metre across
  const BX = (x) => TX(x + sx); // raw (unshifted) hand coordinates
  const BZ = (z) => TY(z + sz);
  const bodyZ = bodyDefs.map((b) => b[0] + sz);
  const bodyHW = bodyDefs.map((b) => b[1] * FLAT8);
  const line = (pts, w, col, cap = "round") => {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = cap; g.lineJoin = "round";
    g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke();
  };

  const FAB = "#a98a43", FAB_D = "#6d5526", EDGE = "#5b4721", CUFF = "#7d3329", CUFF_D = "#4f1d18", LEATH = "#5a3d22";
  g.fillStyle = "#14110b"; g.fillRect(0, 0, W, H);

  const bodyPoly = () => {
    g.beginPath();
    for (let i = 0; i < bodyZ.length; i++) g[i ? "lineTo" : "moveTo"](BX(-bodyHW[i]), TY(bodyZ[i]));
    g.lineTo(BX(0), TY(bodyZ[4] + 0.012));
    for (let i = bodyZ.length - 1; i >= 0; i--) g.lineTo(BX(bodyHW[i]), TY(bodyZ[i]));
    g.closePath();
  };
  // digits, dark edge first then lighter fabric inside (baked edge shading)
  const digitPts = (dg, upto = 4) => dg.pts.slice(0, upto).map((q) => [TX(q.x), TY(q.z)]);
  for (const dg of digits) {
    for (let s = 0; s < 3; s++) {
      const a = dg.pts[s], b = dg.pts[s + 1];
      line([[TX(a.x), TY(a.z)], [TX(b.x), TY(b.z)]], 2 * dg.r[s] * SX, EDGE, "round");
    }
  }
  bodyPoly(); g.fillStyle = EDGE; g.fill();
  for (const dg of digits) {
    for (let s = 0; s < 3; s++) {
      const a = dg.pts[s], b = dg.pts[s + 1];
      line([[TX(a.x), TY(a.z)], [TX(b.x), TY(b.z)]], 2 * dg.r[s] * SX * 0.72, FAB, "round");
    }
  }
  // body fabric, inset
  g.save();
  bodyPoly(); g.clip();
  g.fillStyle = FAB; g.fillRect(0, 0, W, H);
  g.restore();
  // body edge shading: a dark band along both sides
  for (const sgn of [-1, 1]) {
    const pts = bodyZ.map((z, i) => [BX(sgn * bodyHW[i] * 0.97), TY(z)]);
    line(pts, 7, "rgba(40,30,12,0.55)", "butt");
  }
  const bodyClip = () => { g.save(); bodyPoly(); g.clip(); };

  // weave over everything
  g.globalAlpha = 0.07; g.fillStyle = "#000";
  for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);
  for (let x = 0; x < W; x += 3) g.fillRect(x, 0, 1, H);
  g.globalAlpha = 1;
  for (let i = 0; i < 4500; i++) {
    g.fillStyle = R() < 0.5 ? "rgba(255,235,170,0.10)" : "rgba(30,20,5,0.14)";
    g.fillRect(R() * W, R() * H, 1 + R() * 2, 1 + R() * 2);
  }

  // knit cuff, ribbed along its length, with cream stripes at the edge
  bodyClip();
  const cz0 = TY(bodyZ[0]), cz1 = TY(bodyZ[1] + 0.012);
  g.fillStyle = CUFF; g.fillRect(0, cz1, W, cz0 - cz1);
  for (let x = Math.floor(BX(-0.05)); x < BX(0.05); x += 5) {
    g.fillStyle = "rgba(30,8,5,0.45)"; g.fillRect(x, cz1, 2, cz0 - cz1);
    g.fillStyle = "rgba(255,150,120,0.12)"; g.fillRect(x + 2, cz1, 1, cz0 - cz1);
  }
  g.fillStyle = "#cdbd8f";
  g.fillRect(0, TY(bodyZ[0] + 0.008), W, 5); g.fillRect(0, TY(bodyZ[0] + 0.016), W, 5);
  // gathering seam where the cuff meets the glove
  const gz = TY(bodyZ[1] + 0.014);
  g.fillStyle = CUFF_D; g.fillRect(0, gz, W, 3);
  g.strokeStyle = "#3c2c14"; g.lineWidth = 1.4; g.setLineDash([3, 2.5]);
  g.beginPath(); g.moveTo(0, gz + 6); g.lineTo(W, gz + 6); g.stroke();
  g.setLineDash([]);
  g.restore();

  // knuckle seam and stitched finger lines on the back
  g.setLineDash([4, 3]);
  line([[BX(-0.052), TY(bodyZ[4] - 0.005)], [BX(0.052), TY(bodyZ[4] - 0.005)]], 1.6, "#4a3818", "butt");
  line([[BX(-0.05), TY(bodyZ[4] - 0.012)], [BX(0.05), TY(bodyZ[4] - 0.012)]], 1.3, "#4a3818", "butt");
  for (let i = 0; i < 4; i++) {
    const dg = digits[i];
    line([[TX(dg.pts[0].x), TY(dg.pts[0].z + 0.012)], [TX(dg.pts[1].x), TY(dg.pts[1].z)], [TX(dg.pts[2].x), TY(dg.pts[2].z)]], 1.5, "#4a3818", "butt");
  }
  // three raised ribs on the back of the hand, as in cheap gloves
  for (const dx of [-0.026, 0, 0.026]) {
    line([[BX(dx), TY(bodyZ[3] + 0.005)], [BX(dx), TY(bodyZ[4] - 0.016)]], 1.5, "#4a3818", "butt");
  }
  line([[BX(0.03), BZ(-0.046)], [BX(0.045), BZ(-0.03)]], 1.4, "#4a3818", "butt");
  g.setLineDash([]);

  // leather tips
  for (const dg of digits) {
    const a = dg.pts[1].clone().lerp(dg.pts[2], 0.55), b = dg.pts[3];
    line([[TX(a.x), TY(a.z)], [TX(dg.pts[2].x), TY(dg.pts[2].z)], [TX(b.x), TY(b.z)]], 2 * dg.r[2] * SX * 0.72, LEATH, "round");
    // stitch where the leather starts
    g.setLineDash([2, 2]);
    line([[TX(a.x) - dg.r[1] * SX * 0.6, TY(a.z)], [TX(a.x) + dg.r[1] * SX * 0.6, TY(a.z)]], 1.2, "#cbb27a", "butt");
    g.setLineDash([]);
  }

  // a torn fingertip: the leather has worn through on the index finger
  {
    const t = digits[0].pts[2].clone().lerp(digits[0].pts[3], 0.45);
    const cx = TX(t.x), cy = TY(t.z);
    g.fillStyle = "#1a120a";
    g.beginPath();
    g.moveTo(cx - 6, cy - 7); g.lineTo(cx + 1, cy - 11); g.lineTo(cx + 6, cy - 5); g.lineTo(cx + 4, cy + 4);
    g.lineTo(cx - 2, cy + 8); g.lineTo(cx - 7, cy + 2); g.closePath(); g.fill();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      line([[cx + Math.cos(a) * 6, cy + Math.sin(a) * 8], [cx + Math.cos(a) * (10 + R() * 4), cy + Math.sin(a) * (12 + R() * 4)]], 1, "#c8b78a");
    }
  }

  // grime: darker toward the tips, the cuff and the edges; oil, rust and mud stains
  const blot = (x, y, rx, ry, col, a) => {
    g.save(); g.translate(x, y); g.scale(1, ry / rx);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, col.replace("A", a)); gr.addColorStop(1, col.replace("A", 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore();
  };
  for (const dg of digits) blot(TX(dg.pts[3].x), TY(dg.pts[3].z), 26, 26, "rgba(30,20,8,A)", 0.55);
  blot(BX(-0.01), BZ(-0.02), 55, 40, "rgba(25,18,10,A)", 0.5);
  blot(BX(0.03), BZ(0.01), 22, 30, "rgba(110,50,20,A)", 0.4); // rust
  blot(BX(-0.03), BZ(-0.1), 30, 18, "rgba(20,14,8,A)", 0.5);
  blot(BX(0.0), BZ(-0.115), 45, 14, "rgba(80,70,50,A)", 0.4);
  for (let i = 0; i < 140; i++) {
    g.fillStyle = `rgba(35,26,14,${0.08 + R() * 0.2})`;
    g.beginPath(); g.arc(BX(-0.05 + R() * 0.17), BZ(-0.14 + R() * 0.26), 1 + R() * 3.5, 0, 7); g.fill();
  }
  // pale dust on the top of the hand
  blot(BX(0.0), BZ(-0.005), 60, 45, "rgba(210,200,170,A)", 0.16);

  // the dark inside of the cuff lives in the top-left corner
  g.fillStyle = "#0d0a07"; g.fillRect(0, 0, 14, 14);

  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "work-glove";
  const group = new THREE.Group();
  group.name = "work-glove";
  group.add(mesh);
  return group;
}
