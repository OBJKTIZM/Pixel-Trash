import * as THREE from "three";

// Liquid laundry detergent jug, built in millimetres, scaled to metres at the end.
// Front faces +Z. Body 190 wide (X), handle at the back, box 190 x 120 x 270.

const TEX = 512;
const BODY_H = 232; // strip rows: y 0..232 at 1 px per mm
const CZ = 19; // body centre in Z
const SEG = 12;
const CAPZ = 22; // cap centre in Z

// body cross-section: chamfered rectangle, listed starting at the back right so
// the strip's seam sits on a back corner
const P = [[73, -22], [-73, -22], [-95, 0], [-95, 38], [-73, 60], [73, 60], [95, 38], [95, 0], [73, -22]];
const cum = [0];
for (let i = 1; i < P.length; i++) {
  cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
}
const PERIM = cum[8];
const bpx = (m) => (m / PERIM) * TEX;
const uv = (px, py) => [px / TEX, 1 - py / TEX];

// the slanted top plane: low at the front, high at the back
const topY = (z) => 176 + (60 - z) * 0.56;

function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

/* ---------- texture ---------- */
function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const R = rng(7);
  const ORANGE = "#d9712f";
  const CREAM = "#e9e1c9";
  const NAVY = "#23467f";

  g.fillStyle = ORANGE;
  g.fillRect(0, 0, TEX, TEX);

  // ---- body strip ----
  let gr = g.createLinearGradient(0, 0, 0, BODY_H);
  gr.addColorStop(0, "rgba(245,222,190,0.38)");
  gr.addColorStop(0.45, "rgba(245,222,190,0.10)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, TEX, BODY_H);
  // sun-bleached right side
  g.fillStyle = "rgba(240,215,185,0.22)";
  g.fillRect(bpx(cum[6]), 0, bpx(cum[8]) - bpx(cum[6]), BODY_H);
  // grime near the base
  gr = g.createLinearGradient(0, BODY_H - 40, 0, BODY_H);
  gr.addColorStop(0, "rgba(60,45,30,0)");
  gr.addColorStop(1, "rgba(60,45,30,0.5)");
  g.fillStyle = gr;
  g.fillRect(0, BODY_H - 40, TEX, 40);

  // front label (wraps onto the two chamfers)
  const lx0 = bpx(cum[3]) + 2, lx1 = bpx(cum[6]) - 2;
  const fx0 = bpx(cum[4]), fx1 = bpx(cum[5]);
  const fc = (fx0 + fx1) / 2;
  const yb = (y) => BODY_H - y;
  g.fillStyle = CREAM;
  g.fillRect(lx0, yb(150), lx1 - lx0, 150 - 44);
  // brand bar
  g.fillStyle = NAVY;
  g.fillRect(lx0, yb(150), lx1 - lx0, 28);
  g.fillStyle = CREAM;
  g.font = "italic bold 25px Arial, Helvetica, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("FLURRY", fc, yb(136));
  // wave stripes
  const waves = [["#3a86c8", 98], ["#7cc0e0", 89], ["#e0903a", 80]];
  for (const [col, y0] of waves) {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(lx0, yb(y0));
    for (let x = lx0; x <= lx1; x += 4) g.lineTo(x, yb(y0 + 5 * Math.sin((x - lx0) / 13)));
    for (let x = lx1; x >= lx0; x -= 4) g.lineTo(x, yb(y0 - 8 + 5 * Math.sin((x - lx0) / 13)));
    g.closePath();
    g.fill();
  }
  g.fillStyle = NAVY;
  g.font = "bold 11px Arial, Helvetica, sans-serif";
  g.fillText("LAUNDRY LIQUID", fc, yb(113));
  g.font = "bold 9px Arial, Helvetica, sans-serif";
  g.fillText("FRESH LINEN  *  2.5 L", fc, yb(63));
  g.font = "8px Arial, Helvetica, sans-serif";
  g.fillText("40 WASHES  -  ALL FABRICS", fc, yb(52));
  // badge

  // back label: small print and a barcode
  const bx0 = bpx(cum[0]) + 6, bx1 = bpx(cum[1]) - 6;
  g.fillStyle = CREAM;
  g.fillRect(bx0, yb(120), bx1 - bx0, 70);
  g.fillStyle = "rgba(35,70,127,0.75)";
  for (let i = 0; i < 6; i++) g.fillRect(bx0 + 6, yb(113) + i * 6, (bx1 - bx0 - 12) * (0.55 + 0.4 * R()), 2);
  g.fillStyle = "#222";
  for (let x = bx0 + 8; x < bx0 + 60; x += 2 + Math.floor(R() * 3)) g.fillRect(x, yb(78), 1 + Math.floor(R() * 2), 20);
  g.fillStyle = CREAM;
  g.fillRect(bx0, yb(40), 56, 34);
  g.fillStyle = NAVY;
  g.font = "bold 10px Arial, Helvetica, sans-serif";
  g.textAlign = "left";
  g.fillText("HDPE", bx0 + 6, yb(30));
  g.fillText("2", bx0 + 40, yb(30));
  g.textAlign = "center";

  // side print (rotated brand on each flat side)
  for (const [a, b] of [[cum[2], cum[3]], [cum[6], cum[7]]]) {
    const sx = bpx((a + b) / 2);
    g.save();
    g.translate(sx, yb(95));
    g.rotate(-Math.PI / 2);
    g.fillStyle = NAVY;
    g.font = "italic bold 19px Arial, Helvetica, sans-serif";
    g.fillText("FLURRY", 0, 0);
    g.restore();
    g.fillStyle = "#3a86c8";
    g.fillRect(sx - 16, yb(150), 4, 100);
  }

  // label wear: rubbed and peeled patches
  for (let i = 0; i < 26; i++) {
    const x = lx0 + R() * (lx1 - lx0), y = yb(50 + R() * 100);
    g.fillStyle = R() < 0.5 ? "rgba(217,113,47,0.55)" : "rgba(235,225,200,0.5)";
    g.beginPath();
    g.ellipse(x, y, 2 + R() * 7, 1 + R() * 3, R() * 3, 0, 7);
    g.fill();
  }
  // scuffs across the whole strip
  for (let i = 0; i < 170; i++) {
    const x = R() * TEX, y = 20 + R() * (BODY_H - 20) * (R() < 0.6 ? 1 : 0.45) + (R() < 0.5 ? 30 : 0);
    const l = 5 + R() * 18, a = R() * 0.5 - 0.25;
    g.strokeStyle = R() < 0.65 ? "rgba(250,235,210,0.3)" : "rgba(70,40,20,0.25)";
    g.lineWidth = 0.6 + R() * 1.2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }

  // dried drip: from the spout, down the front shoulder and face
  const dx = fc + 6;
  g.fillStyle = "rgba(110,80,35,0.55)";
  g.beginPath();
  g.moveTo(dx - 6, yb(192)); g.lineTo(dx + 6, yb(192));
  g.lineTo(dx + 3, yb(150)); g.lineTo(dx + 3.5, yb(128)); g.arc(dx, yb(124), 4.5, 0, 7);
  g.lineTo(dx - 2.5, yb(150)); g.closePath(); g.fill();
  g.fillStyle = "#e9dcae";
  g.beginPath();
  g.moveTo(dx - 4, yb(192)); g.lineTo(dx + 4, yb(192));
  g.lineTo(dx + 1.8, yb(150)); g.lineTo(dx + 2.3, yb(129)); g.arc(dx, yb(125), 3.1, 0, 7);
  g.lineTo(dx - 1.6, yb(150)); g.closePath(); g.fill();
  g.fillStyle = "rgba(233,220,174,0.8)"; // a thinner second run
  g.fillRect(dx - 17, yb(188), 2.2, 28);
  g.beginPath(); g.arc(dx - 15.9, yb(159), 2.2, 0, 7); g.fill();

  // ---- roof (plan view) at 6,240 ----
  const RX = (x) => 6 + (x + 95), RY = (z) => 240 + (z + 22);
  g.fillStyle = ORANGE;
  g.fillRect(0, 238, 200, 90);
  g.fillStyle = "rgba(245,225,195,0.35)"; // sun-bleached top
  g.fillRect(0, 238, 200, 90);
  for (let i = 0; i < 60; i++) {
    const x = 6 + R() * 190, y = 240 + R() * 82, l = 3 + R() * 10;
    g.strokeStyle = R() < 0.6 ? "rgba(255,240,215,0.3)" : "rgba(80,50,25,0.22)";
    g.lineWidth = 0.7 + R();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (R() - 0.5) * 5); g.stroke();
  }
  // dried residue around the spout base and onto the front
  g.fillStyle = "rgba(110,80,35,0.5)";
  g.beginPath(); g.ellipse(RX(0), RY(CAPZ + 8), 35, 28, 0, 0, 7); g.fill();
  g.fillStyle = "#e9dcae";
  g.beginPath(); g.ellipse(RX(0), RY(CAPZ + 8), 32, 25, 0, 0, 7); g.fill();
  g.fillStyle = "#e9dcae";
  g.fillRect(RX(6) - 4, RY(CAPZ + 8), 8, RY(60) - RY(CAPZ + 8));
  // the roof's rim is shaded a little dirty
  g.strokeStyle = "rgba(70,55,40,0.25)";
  g.lineWidth = 6;
  g.strokeRect(9, 243, 184, 76);

  // ---- bottom (plan view) at 206,240 ----
  g.fillStyle = "#8a4a24";
  g.fillRect(204, 238, 195, 90);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = "rgba(40,30,20,0.25)";
    g.fillRect(206 + R() * 185, 240 + R() * 82, 3 + R() * 10, 1 + R() * 2);
  }

  // ---- handle projection at 410,240 ----
  g.fillStyle = ORANGE;
  g.fillRect(406, 238, 62, 140);
  gr = g.createLinearGradient(0, 238, 0, 378);
  gr.addColorStop(0, "rgba(245,225,195,0.30)");
  gr.addColorStop(1, "rgba(245,225,195,0.05)");
  g.fillStyle = gr;
  g.fillRect(406, 238, 62, 140);
  for (let i = 0; i < 30; i++) {
    g.strokeStyle = R() < 0.5 ? "rgba(255,240,215,0.45)" : "rgba(80,50,25,0.3)";
    g.lineWidth = 0.8;
    const x = 408 + R() * 56, y = 242 + R() * 128;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 10, y + (R() - 0.5) * 8); g.stroke();
  }

  // ---- cap side strip at 0,340 (232 x 52); u across 0..232 ----
  g.fillStyle = CREAM;
  g.fillRect(0, 338, 236, 58);
  g.fillStyle = "rgba(255,255,255,0.18)";
  g.fillRect(0, 338, 236, 20);
  for (let i = 0; i < 36; i++) {
    g.fillStyle = "rgba(90,80,55,0.28)";
    g.fillRect((i / 36) * 232, 340, 2.2, 50);
  }
  gr = g.createLinearGradient(0, 372, 0, 392);
  gr.addColorStop(0, "rgba(80,65,40,0)");
  gr.addColorStop(1, "rgba(80,65,40,0.45)");
  g.fillStyle = gr;
  g.fillRect(0, 372, 232, 20);
  // dried crust on the front lip of the cap
  g.fillStyle = "#cdb77e";
  g.beginPath();
  g.moveTo(96, 392);
  for (let i = 0; i <= 10; i++) g.lineTo(96 + i * 4.4, 383 - 5 * Math.sin(i * 1.1) * R() - 3);
  g.lineTo(140, 392); g.closePath(); g.fill();
  g.fillRect(114, 383, 3.4, 9);
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = "rgba(60,50,35,0.3)";
    g.lineWidth = 0.7;
    const x = R() * 232, y = 340 + R() * 48;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 8, y + R() * 5); g.stroke();
  }

  // ---- neck strip at 250,400 (176 x 32) ----
  g.fillStyle = ORANGE;
  g.fillRect(248, 398, 182, 38);
  g.fillStyle = "rgba(245,225,195,0.25)";
  g.fillRect(248, 398, 182, 38);
  g.fillStyle = "#e9dcae"; // residue on the front of the neck
  g.fillRect(250 + 88 - 20, 399, 40, 14);
  g.fillRect(250 + 88 - 4, 399, 8, 32);
  g.fillStyle = "rgba(60,45,30,0.4)";
  g.fillRect(250 + 88 - 22, 411, 4, 3);
  for (let i = 0; i < 20; i++) {
    g.strokeStyle = "rgba(255,240,215,0.4)";
    g.lineWidth = 0.8;
    const x = 250 + R() * 176, y = 400 + R() * 30;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y + 1); g.stroke();
  }

  // ---- cap top disc at 0,400 (74 x 74) ----
  g.fillStyle = CREAM;
  g.fillRect(0, 398, 76, 78);
  g.strokeStyle = "rgba(90,80,55,0.45)";
  g.lineWidth = 2;
  g.beginPath(); g.arc(37, 437, 25, 0, 7); g.stroke();
  g.beginPath(); g.arc(37, 437, 14, 0, 7); g.stroke();
  g.fillStyle = "rgba(35,70,127,0.7)";
  for (let i = 0; i < 4; i++) g.fillRect(37 - 11 + i * 7, 428, 2, 5 + (i % 2) * 4);
  g.fillRect(34, 442, 7, 2);
  g.fillStyle = "rgba(80,65,40,0.18)";
  g.beginPath(); g.arc(37, 437, 31, 0.3, 2.2); g.lineTo(37, 437); g.fill();
  for (let i = 0; i < 12; i++) {
    g.strokeStyle = "rgba(60,50,35,0.3)";
    g.lineWidth = 0.8;
    const x = 8 + R() * 60, y = 408 + R() * 58;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y + 2); g.stroke();
  }

  // ---- cap underside at 250,436 (74 x 74) ----
  g.fillStyle = "#8f866c";
  g.fillRect(248, 434, 78, 78);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/* ---------- geometry helpers ---------- */
function build(positions, uvs, index) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

// average the normals of the duplicated seam vertex on each ring
function joinSeam(geo, perRing, rings) {
  const n = geo.attributes.normal;
  for (let j = 0; j < rings; j++) {
    const a = j * perRing, b = a + perRing - 1;
    const v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
}

function strip(rings, perRing) {
  const idx = [];
  for (let j = 0; j < rings - 1; j++) {
    for (let k = 0; k < perRing - 1; k++) {
      const a = j * perRing + k, b = a + 1, c = a + perRing, d = b + perRing;
      idx.push(a, b, c, b, d, c);
    }
  }
  return idx;
}

/* ---------- parts ---------- */
function bodyWalls() {
  // [scale about the body centre, y or a function of z]
  const rings = [
    [0.93, () => 0],
    [1.0, () => 5],
    [0.955, () => 95],
    [1.0, () => 165],
    [0.965, (z) => topY(z) - 6],
  ];
  const pos = [], uvs = [];
  for (const [s, yf] of rings) {
    P.forEach((p, k) => {
      const x = p[0] * s, z = CZ + (p[1] - CZ) * s, y = yf(z);
      pos.push(x, y, z);
      const [u, v] = uv(bpx(cum[k]), BODY_H - y);
      uvs.push(u, v);
    });
  }
  const geo = build(pos, uvs, strip(rings.length, P.length));
  joinSeam(geo, P.length, rings.length);
  return geo;
}

function ringPts(s, yf) {
  return P.slice(0, 8).map((p) => {
    const x = p[0] * s, z = CZ + (p[1] - CZ) * s;
    return [x, yf(z), z];
  });
}
const roofUV = (x, z) => uv(6 + (x + 95), 240 + (z + 22));

function roof() {
  const A = ringPts(0.965, (z) => topY(z) - 6);
  const B = ringPts(0.62, (z) => topY(z));
  const pos = [], uvs = [], idx = [];
  for (const ring of [A, B]) for (const [x, y, z] of ring) { pos.push(x, y, z); uvs.push(...roofUV(x, z)); }
  for (let k = 0; k < 8; k++) {
    const a = k, b = (k + 1) % 8, c = k + 8, d = b + 8;
    idx.push(a, b, d, a, d, c);
  }
  for (let k = 1; k < 7; k++) idx.push(8, 8 + k, 8 + k + 1);
  return build(pos, uvs, idx);
}

function bottom() {
  const A = ringPts(0.93, () => 0);
  const pos = [], uvs = [], idx = [];
  for (const [x, y, z] of A) { pos.push(x, y, z); uvs.push(...uv(206 + (x + 95), 240 + (z + 22))); }
  for (let k = 1; k < 7; k++) idx.push(0, k + 1, k);
  return build(pos, uvs, idx);
}

// ring of SEG points (+1 seam) around the cap axis; the strip's seam is at the back
function circle(r, y, cx, cz) {
  const pts = [];
  for (let i = 0; i <= SEG; i++) {
    const th = (i / SEG) * Math.PI * 2 + Math.PI;
    pts.push([cx + r * Math.sin(th), y, cz + r * Math.cos(th)]);
  }
  return pts;
}

function lathe(list, px0, pw, pyf) {
  // list of [r, y]
  const pos = [], uvs = [];
  for (const [r, y] of list) {
    circle(r, y, 0, CAPZ).forEach((p, i) => {
      pos.push(...p);
      uvs.push(...uv(px0 + (i / SEG) * pw, pyf(y)));
    });
  }
  const geo = build(pos, uvs, strip(list.length, SEG + 1));
  joinSeam(geo, SEG + 1, list.length);
  return geo;
}

function capTop(r, y, ox, oy) {
  const pos = [], uvs = [], idx = [];
  const pts = circle(r, y, 0, CAPZ).slice(0, SEG);
  pts.forEach(([x, yy, z]) => { pos.push(x, yy, z); uvs.push(...uv(ox + 37 + x, oy + 37 + (z - CAPZ))); });
  pos.push(0, y, CAPZ); uvs.push(...uv(ox + 37, oy + 37));
  for (let i = 0; i < SEG; i++) idx.push(SEG, i, (i + 1) % SEG);
  return build(pos, uvs, idx);
}

function underside(ri, ro, y) {
  const pos = [], uvs = [], idx = [];
  for (const r of [ro, ri]) {
    circle(r, y, 0, CAPZ).slice(0, SEG).forEach(([x, yy, z]) => {
      pos.push(x, yy, z); uvs.push(...uv(250 + 37 + x, 436 + 37 + (z - CAPZ)));
    });
  }
  for (let i = 0; i < SEG; i++) {
    const a = i, b = (i + 1) % SEG, c = i + SEG, d = b + SEG;
    idx.push(a, c, b, b, c, d);
  }
  return build(pos, uvs, idx);
}

function handle() {
  const outer = [[-18, 82], [-50, 98], [-60, 108], [-60, 226], [-52, 241], [-18, 214]];
  const hole = [[-48, 124], [-42, 116], [-20, 116], [-20, 214], [-42, 214], [-48, 208]];
  const shape = new THREE.Shape(outer.map(([z, y]) => new THREE.Vector2(z, y)));
  shape.holes.push(new THREE.Path(hole.map(([z, y]) => new THREE.Vector2(z, y))));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 72, bevelEnabled: false, curveSegments: 1 });
  geo.translate(0, 0, -36);
  geo.rotateY(-Math.PI / 2); // shape x -> world Z, extrusion -> world X
  const p = geo.attributes.position, u = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const [uu, vv] = uv(410 + (p.getZ(i) + 60), 240 + (232 - p.getY(i)));
    u.setXY(i, uu, vv);
  }
  return geo;
}

export default function make() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.52, metalness: 0 });

  const neckR = 28, capR = 37;
  const parts = [
    bodyWalls(),
    roof(),
    bottom(),
    handle(),
    lathe([[neckR, 193], [neckR, 222]], 250, 176, (y) => 400 + (225 - y)),
    underside(neckR, capR, 222),
    lathe([[capR, 222], [36, 264], [31.5, 270]], 0, 232, (y) => 340 + (272 - y)),
    capTop(31.5, 270, 0, 400),
  ];
  for (const geo of parts) {
    geo.scale(0.001, 0.001, 0.001);
    const m = new THREE.Mesh(geo, mat);
    group.add(m);
  }
  return group;
}
