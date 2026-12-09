import * as THREE from "three";

// Toothpaste tube, lying along X: crimped end rolled up at -X, cap at +X.
// Units: metres. Built in millimetres, scaled at the end.

const SZ = 512;
// atlas regions: [x, y, w, h] in canvas pixels
const R = {
  body: [0, 0, 420, 300],
  capTop: [430, 0, 80, 80],
  capSide: [430, 90, 80, 60],
  rollEnd: [430, 160, 80, 80],
  rollSide: [0, 310, 252, 200],
};
// u, v in 0..1 inside a region, v up like the picture
const A = (r, u, v) => [(r[0] + u * r[2]) / SZ, 1 - (r[1] + (1 - v) * r[3]) / SZ];

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function drawTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = SZ;
  const g = cv.getContext("2d");
  const rnd = rng(7);
  g.fillStyle = "#cfc9b6";
  g.fillRect(0, 0, SZ, SZ);

  // ---- body strip: u along the tube, v around it. top face centred on y=225, back on y=75
  {
    const [x0, y0, w, h] = R.body;
    g.save();
    g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    g.fillStyle = "#e4dfcd"; g.fillRect(x0, y0, w, h);
    // front: teal band with the name
    g.fillStyle = "#2f8f94"; g.fillRect(0, 188, 372, 74);
    g.fillStyle = "#c9433a"; g.fillRect(0, 182, 372, 6);
    g.fillStyle = "#1d3b52"; g.fillRect(0, 262, 372, 4);
    g.fillStyle = "#efe9d6";
    g.font = "bold 50px sans-serif"; g.textBaseline = "alphabetic";
    g.fillText("MINTA", 150, 244);
    g.fillStyle = "#1d3b52";
    g.font = "bold 17px sans-serif";
    g.fillText("FRESH MINT  FLUORIDE", 100, 286);
    g.font = "15px sans-serif";
    g.fillStyle = "#4b6b74";
    g.fillText("anticavity toothpaste", 120, 168);
    // small tooth mark
    g.fillStyle = "#efe9d6";
    g.beginPath(); g.arc(110, 225, 17, 0, 6.3); g.fill();
    g.fillStyle = "#2f8f94";
    g.beginPath(); g.arc(110, 225, 11, 0, 6.3); g.fill();
    // back: band, small print, barcode
    g.fillStyle = "#2f8f94"; g.fillRect(0, 100, 372, 22);
    g.fillStyle = "#c9433a"; g.fillRect(0, 122, 372, 4);
    g.fillStyle = "#2b3a42";
    g.font = "bold 20px sans-serif"; g.fillText("MINTA", 30, 88);
    g.font = "11px sans-serif";
    for (let i = 0; i < 4; i++) g.fillText("active: sodium fluoride 0.24%  keep out of reach of", 100, 52 + i * 14);
    g.fillText("net 150 ml  5.1 fl oz", 30, 140 - 0);
    g.fillStyle = "#111";
    for (let i = 0; i < 38; i++) g.fillRect(250 + i * 2.6, 8, 1 + (i * 7 % 3), 30);
    // shoulder: plain moulded plastic
    const sg = g.createLinearGradient(366, 0, 420, 0);
    sg.addColorStop(0, "rgba(214,212,200,0)"); sg.addColorStop(0.25, "#d6d4c8"); sg.addColorStop(1, "#c4c2b4");
    g.fillStyle = sg; g.fillRect(366, 0, 54, 300);
    // dried paste crust at the cap
    g.fillStyle = "#f2efe2";
    g.beginPath(); g.moveTo(396, 200);
    for (let i = 0; i < 9; i++) g.lineTo(396 + 24 * Math.cos(i * 0.7) + 2, 215 + 20 * Math.sin(i * 0.8 + 1) * (i % 2 ? 1 : 0.8));
    g.closePath(); g.fill();
    g.fillStyle = "#d9d3bd"; g.fillRect(404, 212, 10, 5);
    // weathering: fade, edge grime, creases, speckles
    g.fillStyle = "rgba(150,135,105,0.18)"; g.fillRect(x0, y0, w, h);
    for (const ey of [0, 150, 300]) {
      const eg = g.createLinearGradient(0, ey - 28, 0, ey + 28);
      eg.addColorStop(0, "rgba(70,60,40,0)"); eg.addColorStop(0.5, "rgba(70,60,40,0.42)"); eg.addColorStop(1, "rgba(70,60,40,0)");
      g.fillStyle = eg; g.fillRect(0, ey - 28, w, 56);
    }
    // squeeze creases, slanted
    for (let i = 0; i < 10; i++) {
      const cx = 20 + rnd() * 340, cy = 160 + rnd() * 130, len = 40 + rnd() * 70, a = -0.6 + rnd() * 0.5;
      g.strokeStyle = "rgba(60,50,35,0.22)"; g.lineWidth = 1.3;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len); g.stroke();
      g.strokeStyle = "rgba(255,255,245,0.2)"; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(cx + 2, cy - 2); g.lineTo(cx + 2 + Math.cos(a) * len, cy - 2 + Math.sin(a) * len); g.stroke();
    }
    // scuffs and speckles
    for (let i = 0; i < 160; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? "60,50,35" : "235,230,215"},${0.12 + rnd() * 0.3})`;
      g.fillRect(rnd() * 372, rnd() * 300, 1 + rnd() * 4, 1 + rnd() * 2);
    }
    g.restore();
  }

  // ---- cap top: round, light teal, ring
  {
    const [x0, y0, w, h] = R.capTop;
    g.fillStyle = "#58b2b0"; g.fillRect(x0, y0, w, h);
    g.strokeStyle = "#3e8f8e"; g.lineWidth = 3;
    g.beginPath(); g.arc(x0 + 40, y0 + 40, 28, 0, 6.3); g.stroke();
    g.fillStyle = "rgba(90,80,60,0.25)";
    for (let i = 0; i < 14; i++) g.fillRect(x0 + rnd() * 80, y0 + rnd() * 80, 2 + rnd() * 5, 1 + rnd() * 2);
  }
  // ---- cap side: knurl lines, lighter lip
  {
    const [x0, y0, w, h] = R.capSide;
    g.fillStyle = "#58b2b0"; g.fillRect(x0, y0, w, h);
    for (let i = 0; i < 12; i++) {
      g.fillStyle = "#3e8f8e"; g.fillRect(x0 + i * w / 12 + 1, y0 + 10, 2, h - 20);
      g.fillStyle = "#74c4c0"; g.fillRect(x0 + i * w / 12 + 4, y0 + 10, 2, h - 20);
    }
    g.fillStyle = "#3e8f8e"; g.fillRect(x0, y0 + h - 8, w, 8); // lip end (v near 0)
    g.fillStyle = "#4aa09e"; g.fillRect(x0, y0, w, 6);
    g.fillStyle = "rgba(90,80,60,0.25)";
    for (let i = 0; i < 24; i++) g.fillRect(x0 + rnd() * w, y0 + rnd() * h, 2 + rnd() * 4, 1 + rnd() * 2);
    g.fillStyle = "#f0ecdc"; g.fillRect(x0, y0 + h - 5, w, 5); // dried paste at the lip
  }
  // ---- roll end: spiral of layers, crimp in the middle
  {
    const [x0, y0, w, h] = R.rollEnd;
    const cx = x0 + 40, cy = y0 + 40;
    g.fillStyle = "#d8d2be"; g.fillRect(x0, y0, w, h);
    g.strokeStyle = "#7c7666"; g.lineWidth = 1.2;
    g.beginPath();
    for (let t = 0; t < 10 * 6.283; t += 0.1) {
      const r = 3 + t * 0.6;
      const x = cx + Math.cos(t) * r, y = cy + Math.sin(t) * r;
      t === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
    g.strokeStyle = "#2f8f94"; g.lineWidth = 1.5;
    g.beginPath();
    for (let t = 8.3 * 6.283; t < 10 * 6.283; t += 0.1) {
      const r = 3 + t * 0.6;
      const x = cx + Math.cos(t) * r, y = cy + Math.sin(t) * r;
      t === 8.3 * 6.283 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
    g.fillStyle = "#3d392e"; g.fillRect(cx - 2, cy - 7, 4, 14);
    g.fillStyle = "#d8d2be";
    for (let i = 0; i < 4; i++) g.fillRect(cx - 2, cy - 6 + i * 3.4, 4, 1);
  }
  // ---- roll side: the tube's back print wrapped round
  {
    const [x0, y0, w, h] = R.rollSide;
    g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    g.fillStyle = "#dcd6c2"; g.fillRect(x0, y0, w, h);
    g.fillStyle = "#2f8f94"; g.fillRect(x0, y0 + 40, w, 34);
    g.fillStyle = "#c9433a"; g.fillRect(x0, y0 + 74, w, 5);
        for (let i = 0; i < 12; i++) { g.fillStyle = "rgba(60,50,35,0.28)"; g.fillRect(x0 + i * w / 12, y0, 1.5, h); }
    g.fillStyle = "rgba(150,135,105,0.2)"; g.fillRect(x0, y0, w, h);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? "60,50,35" : "235,230,215"},${0.12 + rnd() * 0.3})`;
      g.fillRect(x0 + rnd() * w, y0 + rnd() * h, 1 + rnd() * 4, 1 + rnd() * 2);
    }
    g.restore();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// loft a mesh between rings of equal length (closed rings repeat their first point)
function strip(rings, uvf) {
  const n = rings[0].length;
  const pos = [], uv = [], idx = [];
  rings.forEach((ring, i) => ring.forEach((p, j) => {
    pos.push(p.x, p.y, p.z);
    uv.push(...uvf(i, j, p));
  }));
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j, b = a + 1, c = a + n, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  // flip if the first face points inward
  const cen = new THREE.Vector3();
  rings[0].forEach((p) => cen.add(p)); cen.divideScalar(n);
  const pa = rings[0][0], pc = rings[1][0], pb = rings[0][1];
  const nrm = new THREE.Vector3().subVectors(pc, pa).cross(new THREE.Vector3().subVectors(pb, pa));
  if (nrm.dot(pa.clone().sub(cen)) < 0)
    for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const N = g.attributes.normal;
  for (let i = 0; i < rings.length; i++) {
    const a = i * n, b = i * n + n - 1;
    const v = new THREE.Vector3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
    N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

// flat disc from a ring
function fan(center, ring, outward, uvc, uvf) {
  const pos = [center.x, center.y, center.z], uv = [...uvc], idx = [];
  ring.forEach((p, j) => { pos.push(p.x, p.y, p.z); uv.push(...uvf(j)); });
  for (let j = 0; j < ring.length - 1; j++) idx.push(0, j + 1, j + 2);
  const nrm = new THREE.Vector3().subVectors(ring[0], center).cross(new THREE.Vector3().subVectors(ring[1], center));
  if (nrm.dot(outward) < 0)
    for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export default function make() {
  const S = 0.001;
  const mat = new THREE.MeshStandardMaterial({ map: drawTexture(), roughness: 0.5, metalness: 0.02 });
  const group = new THREE.Group();
  const add = (geo, parent = group) => { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; };

  // ---- body: flattened tube lofted from the roll to the neck. 8 points round.
  const NB = 8;
  const bodyRing = (x, cy, cz, hw, hh) => {
    const pts = [];
    for (let j = 0; j <= NB; j++) {
      const t = (2 * Math.PI * j) / NB;
      pts.push(new THREE.Vector3(x, cy + hh * Math.sin(t), cz + hw * Math.cos(t)));
    }
    return pts;
  };
  // x, hw, hh, centre y, centre z   (mm)
  const sec = [
    [-75, 24.6, 2.4, 2.4, 0.0],
    [-40, 24.8, 2.7, 2.7, 1.2],
    [-5, 24.2, 3.6, 3.6, 0.6],
    [25, 24.4, 5.2, 5.2, -0.6],
    [46, 21.5, 7.4, 7.4, 0.0],
    [55, 15.5, 8.8, 9.6, 0.0],
    [62, 9.2, 9.0, 14.2, 0.0],
    [68, 9.0, 9.0, 15.0, 0.0],
  ];
  const bodyRings = sec.map(([x, hw, hh, cy, cz]) => bodyRing(x * S, cy * S, cz * S, hw * S, hh * S));
  const bx0 = -75, bx1 = 68;
  const body = strip(bodyRings, (i, j, p) => {
    const hw = sec[i][1];
    const z = (p.z - sec[i][4] * S) / S;
    const u = (sec[i][0] - bx0) / (bx1 - bx0);
    const t = (2 * Math.PI * j) / NB;
    const v = Math.sin(t) >= -1e-6 && j <= NB / 2 ? 0.25 - z / (4 * hw) : 0.75 + z / (4 * hw);
    return A(R.body, u, v);
  });
  add(body);

  // ---- roll: the crimped end rolled up, axis along Z, slightly skewed
  const roll = new THREE.Group();
  roll.position.set(-79 * S, 10 * S, 0);
  roll.rotation.y = 0.045;
  const NR = 12, RR = 10 * S, RL = 25 * S;
  const rollRing = (z) => {
    const pts = [];
    for (let j = 0; j <= NR; j++) {
      const t = (2 * Math.PI * j) / NR;
      pts.push(new THREE.Vector3(Math.cos(t) * RR, Math.sin(t) * RR, z));
    }
    return pts;
  };
  const rA = rollRing(-RL), rB = rollRing(RL);
  add(strip([rA, rB], (i, j) => A(R.rollSide, j / NR, i)), roll);
  for (const [ring, z, dir] of [[rA, -RL, -1], [rB, RL, 1]]) {
    add(fan(new THREE.Vector3(0, 0, z), ring, new THREE.Vector3(0, 0, dir), A(R.rollEnd, 0.5, 0.5),
      (j) => { const t = (2 * Math.PI * j) / NR; return A(R.rollEnd, 0.5 + Math.cos(t) * 0.5 * (dir), 0.5 + Math.sin(t) * 0.5); }), roll);
  }
  group.add(roll);

  // ---- cap: flat-topped, 12 sides, along X, resting on the ground
  const NC = 12, capY = 15 * S;
  const capRing = (x, r) => {
    const pts = [];
    for (let j = 0; j <= NC; j++) {
      const t = (2 * Math.PI * j) / NC;
      pts.push(new THREE.Vector3(x * S, capY + Math.sin(t) * r * S, Math.cos(t) * r * S));
    }
    return pts;
  };
  const cp = [[68, 14.2], [69.2, 15.0], [88, 15.0], [90, 12.6]];
  const capRings = cp.map(([x, r]) => capRing(x, r));
  const capVs = [0, 0.05, 0.9, 1];
  for (let i = 0; i < cp.length - 1; i++) {
    add(strip([capRings[i], capRings[i + 1]], (k, j) => A(R.capSide, j / NC, capVs[i + k])));
  }
  const topRing = capRing(90, 12.6);
  add(fan(new THREE.Vector3(90 * S, capY, 0), topRing, new THREE.Vector3(1, 0, 0), A(R.capTop, 0.5, 0.5),
    (j) => { const t = (2 * Math.PI * j) / NC; return A(R.capTop, 0.5 + Math.cos(t) * 0.42, 0.5 + Math.sin(t) * 0.42); }));

  // back of the cap, closing the gap round the neck
  add(fan(new THREE.Vector3(68 * S, capY, 0), capRings[0], new THREE.Vector3(-1, 0, 0), A(R.capTop, 0.1, 0.1),
    () => A(R.capTop, 0.1, 0.1)));

  // centre the box on the origin in X (length is -90..+90 mm already)
  return group;
}
