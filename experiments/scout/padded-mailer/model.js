import * as THREE from "three";

// Padded mailer, lying flat, torn open across the top (far edge, -Z).
// One atlas 512: top face (left), back face (right), bubble lining (bottom-left).
const W = 0.23, L = 0.29, HW = W / 2, HL = L / 2;
const FACE_W = 256, FACE_H = 322; // face region in the atlas, ratio 230:290

function rnd(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function paintKraft(g, ox, oy, r, isFront) {
  g.save();
  g.beginPath(); g.rect(ox, oy, FACE_W, FACE_H); g.clip();
  g.fillStyle = "#b08850"; g.fillRect(ox, oy, FACE_W, FACE_H);
  // fibre speckle
  for (let i = 0; i < 2600; i++) {
    const x = ox + r() * FACE_W, y = oy + r() * FACE_H;
    g.fillStyle = r() < 0.5 ? "rgba(90,60,30,0.10)" : "rgba(220,190,140,0.10)";
    g.fillRect(x, y, 1 + r() * 3, 1);
  }
  // yellowing toward edges
  const grd = g.createRadialGradient(ox + 128, oy + 170, 40, ox + 128, oy + 170, 220);
  grd.addColorStop(0, "rgba(0,0,0,0)"); grd.addColorStop(1, "rgba(120,80,20,0.30)");
  g.fillStyle = grd; g.fillRect(ox, oy, FACE_W, FACE_H);
  // water stains: soft blotch with darker ring
  for (let k = 0; k < 3; k++) {
    const cx = ox + 30 + r() * 196, cy = oy + 90 + r() * 220, rad = 30 + r() * 45;
    const sg = g.createRadialGradient(cx, cy, rad * 0.3, cx, cy, rad);
    sg.addColorStop(0, "rgba(120,85,45,0.18)");
    sg.addColorStop(0.85, "rgba(105,70,35,0.22)");
    sg.addColorStop(1, "rgba(70,45,20,0.42)");
    g.fillStyle = sg; g.beginPath();
    for (let a = 0; a < 6.3; a += 0.3) {
      const rr = rad * (0.85 + r() * 0.3);
      g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.8);
    }
    g.fill();
  }
  // mildew flecks near the bottom
  for (let i = 0; i < 140; i++) {
    const x = ox + r() * FACE_W, y = oy + FACE_H - r() * r() * 110;
    g.fillStyle = "rgba(50,55,35,0.22)"; g.beginPath(); g.arc(x, y, 0.8 + r() * 2.2, 0, 7); g.fill();
  }
  // crimped seams: ridged strips at the edges (u 0.02 -> sides, 0.02 bottom)
  const sx = FACE_W * 0.08, sy = FACE_H * 0.07;
  g.fillStyle = "rgba(60,40,20,0.22)";
  g.fillRect(ox, oy, sx, FACE_H); g.fillRect(ox + FACE_W - sx, oy, sx, FACE_H);
  g.fillRect(ox, oy + FACE_H - sy, FACE_W, sy);
  g.strokeStyle = "rgba(235,210,160,0.2)"; g.lineWidth = 1;
  for (let i = 0; i < 40; i++) {
    const y = oy + i * (FACE_H / 40);
    g.beginPath(); g.moveTo(ox, y); g.lineTo(ox + sx, y + 3);
    g.moveTo(ox + FACE_W - sx, y + 3); g.lineTo(ox + FACE_W, y); g.stroke();
  }
  for (let i = 0; i < 28; i++) {
    const x = ox + i * (FACE_W / 28);
    g.beginPath(); g.moveTo(x, oy + FACE_H - sy); g.lineTo(x + 3, oy + FACE_H); g.stroke();
  }
  // faint quilted puff lines
  g.strokeStyle = "rgba(70,45,20,0.12)"; g.lineWidth = 2;
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(ox + sx, oy + i * 80); g.lineTo(ox + FACE_W - sx, oy + i * 80 + 4); g.stroke(); }

  if (isFront) {
    // dull red print band, invented
    g.fillStyle = "rgba(140,50,40,0.75)"; g.fillRect(ox + 20, oy + 74, 216, 20);
    g.fillStyle = "#c9a37a"; g.font = "bold 15px sans-serif"; g.textBaseline = "middle";
    g.fillText("HANDLE WITH CARE", ox + 38, oy + 85);
    g.fillStyle = "rgba(140,50,40,0.6)"; g.fillRect(ox + 20, oy + 98, 216, 3);
    // address label, half peeled
    const lx = ox + 34, ly = oy + 128, lw = 188, lh = 118;
    g.fillStyle = "#c9bfa6"; g.beginPath();
    g.moveTo(lx, ly); g.lineTo(lx + lw, ly); g.lineTo(lx + lw, ly + 40);
    g.lineTo(lx + 120, ly + 78); g.lineTo(lx + 90, ly + lh); g.lineTo(lx, ly + lh); g.closePath(); g.fill();
    g.fillStyle = "rgba(120,90,40,0.25)"; g.fillRect(lx, ly, lw, 8);
    g.fillStyle = "#4a4640";
    for (let i = 0; i < 6; i++) g.fillRect(lx + 10, ly + 16 + i * 13, 70 + ((i * 53) % 70), 5);
    g.fillRect(lx + 10, ly + 98, 60, 4);
    // curled-back flap shadow & glue patch where peeled
    g.fillStyle = "rgba(150,115,60,0.7)";
    g.beginPath(); g.moveTo(lx + lw, ly + 40); g.lineTo(lx + 120, ly + 78); g.lineTo(lx + 90, ly + lh);
    g.lineTo(lx + lw, ly + lh); g.closePath(); g.fill();
    g.fillStyle = "rgba(60,40,20,0.35)";
    g.beginPath(); g.moveTo(lx + lw, ly + 40); g.lineTo(lx + 120, ly + 78); g.lineTo(lx + 90, ly + lh); g.lineTo(lx + 98, ly + lh - 2); g.lineTo(lx + 126, ly + 80); g.lineTo(lx + lw, ly + 46); g.fill();
    g.fillStyle = "#b5ab92";
    g.beginPath(); g.moveTo(lx + 120, ly + 78); g.lineTo(lx + 90, ly + lh); g.lineTo(lx + 150, ly + 96); g.closePath(); g.fill();
  } else {
    g.fillStyle = "rgba(110,50,40,0.5)"; g.font = "bold 12px sans-serif";
    g.fillText("OPEN HERE", ox + 70, oy + 30);
    g.fillStyle = "rgba(60,45,30,0.5)"; g.fillRect(ox + 60, oy + 250, 110, 3); g.fillRect(ox + 60, oy + 258, 70, 3);
  }
  // torn edge: pale fibrous fringe along the top of the face
  if (isFront) {
    const fg = g.createLinearGradient(0, oy + 8, 0, oy + 56);
    fg.addColorStop(0, "rgba(225,205,165,0.85)"); fg.addColorStop(1, "rgba(225,205,165,0)");
    g.fillStyle = fg; g.fillRect(ox, oy, FACE_W, 56);
  }
  g.restore();
}

function paintBubbles(g, ox, oy, w, h, r) {
  g.fillStyle = "#a9aa9a"; g.fillRect(ox, oy, w, h);
  const step = 14;
  for (let y = 0; y < h + step; y += step) for (let x = -step; x < w + step; x += step) {
    const cx = ox + x + ((y / step) % 2 ? step / 2 : 0), cy = oy + y;
    const bg = g.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, step * 0.55);
    bg.addColorStop(0, "rgba(225,225,210,0.8)"); bg.addColorStop(0.6, "rgba(215,218,205,0.5)"); bg.addColorStop(1, "rgba(120,120,105,0.55)");
    g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, step * 0.5, 0, 7); g.fill();
  }
  for (let i = 0; i < 400; i++) { g.fillStyle = "rgba(120,100,60,0.08)"; g.fillRect(ox + r() * w, oy + r() * h, 3, 2); }
  g.fillStyle = "rgba(130,100,50,0.25)"; g.fillRect(ox, oy, w, 10); // grime on the edge
}

function makeTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#8a6a40"; g.fillRect(0, 0, 512, 512);
  const r = rnd(7);
  paintKraft(g, 0, 0, r, true);
  paintKraft(g, 256, 0, r, false);
  paintBubbles(g, 0, 330, 256, 182, r);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// region of the atlas -> UV
const uvFace = (back) => (x, z) => {
  const u = (x + HW) / W, v = (z + HL) / L; // v 0 at top (-Z)
  return [(back * 256 + u * FACE_W) / 512, 1 - (v * FACE_H) / 512];
};
const uvBubble = (u, v) => [u * 256 / 512, 1 - (330 + v * 182) / 512];

function grid(xs, zs, pos, uvf, up) {
  const nx = xs.length, nz = zs.length;
  const P = [], U = [], I = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const p = pos(i, j, xs[i], zs[j]); P.push(...p); U.push(...uvf(p[0], p[2], i, j, nx, nz));
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    // top view: +x right, +z toward viewer; (a,c,b) is counter-clockwise from above
    if (up) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  geo.setIndex(I); geo.computeVertexNormals();
  return geo;
}

export default function make() {
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0, side: THREE.DoubleSide });
  const group = new THREE.Group();

  const xs = [-HW, -0.1, -0.06, 0, 0.06, 0.1, HW];
  const zsL = [HL, 0.128, 0.09, 0.045, 0, -0.045, -0.09, -0.128, -HL];
  const zsU = [HL, 0.128, 0.09, 0.045, 0, -0.045, -0.085, 0]; // last row is the tear
  const tear = [-0.108, -0.122, -0.098, -0.12, -0.093, -0.114, -0.104];

  const puff = (x, z, topSeam) => {
    const dx = HW - Math.abs(x), dz = Math.min(HL - z, topSeam ? z + HL : 1);
    let p = sstep(0.0, 0.032, dx) * sstep(0.0, 0.032, dz);
    p *= 1 + 0.07 * Math.sin(x * 70) * Math.sin(z * 55 + 1);
    return Math.min(1, p);
  };

  const lower = new THREE.Mesh(grid(xs, zsL,
    (i, j, x, z) => [x, 0.001 + 0.0015 * puff(x, z, true), z], uvFace(1), false), mat);
  const upper = new THREE.Mesh(grid(xs, zsU,
    (i, j, x, z) => {
      if (j === zsU.length - 1) { // torn edge: ragged, lifted, sagging in the middle
        const lift = 0.010 + 0.004 * Math.cos(x * 20);
        return [x * 0.97, 0.0028 + lift * 0.8, tear[i]];
      }
      return [x, 0.0016 + 0.0124 * puff(x, z, false) + 0.0008, z];
    }, uvFace(0), true), mat);

  // the bubble lining: a strip pulled out of the rip, curling out and down
  const zb = [-0.07, -0.115, -0.15, -0.165], yb = [0.007, 0.0115, 0.020, 0.012];
  const xb = [-0.095, -0.06, -0.02, 0.02, 0.06, 0.095, 0.10].map((x, i) => x);
  const lining = new THREE.Mesh(grid(xb, zb,
    (i, j, x, z) => {
      const rag = j === 3 ? 0.008 * Math.sin(i * 2.7) : 0;
      return [x * (1 + 0.04 * j), yb[j] + (j >= 2 ? 0.004 * Math.sin(x * 40) : 0), z + rag];
    }, (x, z, i, j, nx, nz) => uvBubble(i / (nx - 1), j / (nz - 1)), true), mat);

  group.add(lower, upper, lining);
  return group;
}
