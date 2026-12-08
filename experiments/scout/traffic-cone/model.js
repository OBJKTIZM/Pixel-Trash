import * as THREE from "three";

// Worn traffic cone, 0.70 m tall, on a square rubber base. Real metres, Y up, front +Z.
// One mesh, one material, one 1024 px canvas texture.

const S = 1024;
const V0 = 0.26, V1 = 0.99; // texture v of the cone's y = 0.03 and y = 0.70
const vOf = (y) => V0 + ((V1 - V0) * (y - 0.03)) / 0.67;
const rowOf = (y) => (1 - vOf(y)) * S;
const DARK_V = 0.12;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(n) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = c.height = n;
    return c;
  }
  return new OffscreenCanvas(n, n);
}

function paint() {
  const rand = rng(7);
  const c = makeCanvas(S);
  const g = c.getContext("2d");

  // cone region: faded orange, paler toward the sun-bleached top
  const coneBottom = rowOf(0.035);
  let grad = g.createLinearGradient(0, 0, 0, coneBottom);
  grad.addColorStop(0, "#e2763a");
  grad.addColorStop(1, "#c8581e");
  g.fillStyle = grad;
  g.fillRect(0, 0, S, coneBottom + 1);

  // base rubber region
  g.fillStyle = "#2a2826";
  g.fillRect(0, coneBottom, S, S - coneBottom);

  // reflective bands
  const bands = [
    [0.3, 0.4],
    [0.45, 0.6],
  ];
  for (const [y0, y1] of bands) {
    const r0 = rowOf(y1) - 1, r1 = rowOf(y0) + 1;
    g.fillStyle = "#cdc7b2";
    g.fillRect(0, r0, S, r1 - r0);
    g.fillStyle = "rgba(150,125,70,0.16)";
    g.fillRect(0, r0, S, r1 - r0);
    // fine horizontal bead lines
    g.fillStyle = "rgba(150,145,130,0.18)";
    for (let y = r0; y < r1; y += 4) g.fillRect(0, y, S, 1);
  }

  const blob = (x, y, r, col) => {
    for (const ox of [-S, 0, S]) {
      const gr = g.createRadialGradient(x + ox, y, 0, x + ox, y, r);
      gr.addColorStop(0, col);
      gr.addColorStop(1, col.replace(/[\d.]+\)$/, "0)"));
      g.fillStyle = gr;
      g.fillRect(x + ox - r, y - r, r * 2, r * 2);
    }
  };

  // dirt blobs, heavier toward the foot
  for (let i = 0; i < 90; i++) {
    const y = coneBottom * Math.pow(rand(), 0.55);
    blob(rand() * S, y, 20 + rand() * 80, `rgba(${60 + rand() * 30},${40 + rand() * 20},${25},${0.07 + rand() * 0.12})`);
  }
  // pale sun-bleached patches
  for (let i = 0; i < 14; i++) blob(rand() * S, rand() * coneBottom * 0.6, 40 + rand() * 90, "rgba(235,170,120,0.10)");

  // drips and streaks
  for (let i = 0; i < 55; i++) {
    const x = rand() * S, y = rand() * coneBottom * 0.8, len = 60 + rand() * 260, w = 1.5 + rand() * 6;
    const gr = g.createLinearGradient(0, y, 0, y + len);
    gr.addColorStop(0, "rgba(55,38,22,0)");
    gr.addColorStop(0.3, `rgba(55,38,22,${0.1 + rand() * 0.14})`);
    gr.addColorStop(1, "rgba(55,38,22,0)");
    g.fillStyle = gr;
    g.fillRect(x, y, w, len);
  }

  // grime gradient from the ground up
  grad = g.createLinearGradient(0, coneBottom * 0.62, 0, coneBottom);
  grad.addColorStop(0, "rgba(45,32,20,0)");
  grad.addColorStop(1, "rgba(45,32,20,0.62)");
  g.fillStyle = grad;
  g.fillRect(0, coneBottom * 0.62, S, coneBottom * 0.38);

  // peeled patches on the white bands: orange and grey showing through
  for (const [y0, y1] of bands) {
    const r0 = rowOf(y1), r1 = rowOf(y0);
    for (let i = 0; i < 7; i++) {
      const x = rand() * S, y = r0 + rand() * (r1 - r0), w = 20 + rand() * 60, h = 8 + rand() * 30;
      g.fillStyle = rand() < 0.5 ? "rgba(190,100,50,0.85)" : "rgba(120,110,95,0.7)";
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + w, y + rand() * 6);
      g.lineTo(x + w * 0.8, y + h);
      g.lineTo(x + rand() * 10, y + h * 0.8);
      g.closePath();
      g.fill();
    }
    // grubby band edges
    g.fillStyle = "rgba(40,30,20,0.35)";
    g.fillRect(0, r0 - 1, S, 3);
    g.fillRect(0, r1 - 1, S, 3);
  }

  // tyre scuff across the front (u about 0.5), diagonal black smears
  g.lineCap = "round";
  g.shadowColor = "rgba(14,12,12,0.6)";
  g.shadowBlur = 10;
  for (let i = 0; i < 9; i++) {
    const x = 450 + rand() * 150, y = 260 + rand() * 260;
    g.strokeStyle = `rgba(20,16,14,${0.14 + rand() * 0.22})`;
    g.lineWidth = 5 + rand() * 20;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 30 + rand() * 40, y - 20 - rand() * 40, x + 60 + rand() * 70, y - 50 - rand() * 60);
    g.stroke();
  }
  g.shadowBlur = 0;
  // scratches
  for (let i = 0; i < 40; i++) {
    const x = rand() * S, y = rand() * coneBottom, l = 15 + rand() * 50, a = rand() * Math.PI;
    g.strokeStyle = rand() < 0.5 ? "rgba(240,205,170,0.4)" : "rgba(40,30,25,0.4)";
    g.lineWidth = 1 + rand() * 1.5;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }

  // base rubber: lighter scuffs and dirt
  for (let i = 0; i < 80; i++) blob(rand() * S, coneBottom + rand() * (S - coneBottom), 8 + rand() * 40, `rgba(${90 + rand() * 40},${85 + rand() * 30},${75},${0.12 + rand() * 0.15})`);
  for (let i = 0; i < 25; i++) blob(rand() * S, coneBottom + rand() * (S - coneBottom), 15 + rand() * 40, "rgba(110,80,50,0.18)");
  // hole stays dark
  g.fillStyle = "#111";
  g.fillRect(0, (1 - DARK_V - 0.02) * S, S, 0.04 * S);

  // pixel grain
  const img = g.getImageData(0, 0, S, S);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * 18;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  return c;
}

export default function make() {
  const P = [], Nn = [], U = [], I = [];
  const addV = (x, y, z, nx, ny, nz, u, v) => {
    P.push(x, y, z);
    Nn.push(nx, ny, nz);
    U.push(u, v);
    return P.length / 3 - 1;
  };
  const slabUV = (x, z) => [0.5 + x * 0.9, DARK_V + z * 0.35];
  const flatTri = (A, B, C) => {
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2];
    const vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const ids = [A, B, C].map((p) => {
      const [u, v] = slabUV(p[0], p[2]);
      return addV(p[0], p[1], p[2], nx, ny, nz, u, v);
    });
    I.push(...ids);
  };

  // ---------- square base with rounded corners, one corner broken off ----------
  const HALF = 0.19, RC = 0.05, CC = HALF - RC;
  const outline = [];
  const corners = [[CC, CC], [CC, -CC], [-CC, -CC], [-CC, CC]];
  corners.forEach(([cx, cz], k) => {
    for (const deg of [0, 45, 90]) {
      const phi = ((90 * k + deg) * Math.PI) / 180;
      outline.push([cx + RC * Math.sin(phi), cz + RC * Math.cos(phi)]);
    }
  });
  // broken back-left corner (index 6,7,8)
  const pull = (i, d) => {
    const [x, z] = outline[i], l = Math.hypot(x, z);
    outline[i] = [x * (1 - d / l), z * (1 - d / l)];
  };
  pull(6, 0.018);
  pull(7, 0.045);
  pull(8, 0.016);
  const inset = (d) => outline.map(([x, z]) => {
    const l = Math.hypot(x, z);
    return [x * (1 - d / l), z * (1 - d / l)];
  });
  const levels = [
    [0.0, inset(0.008)],
    [0.008, inset(0)],
    [0.028, inset(0)],
    [0.035, inset(0.008)],
  ];
  const n12 = outline.length;
  for (let k = 0; k < levels.length - 1; k++) {
    const [ya, oa] = levels[k], [yb, ob] = levels[k + 1];
    for (let j = 0; j < n12; j++) {
      const j2 = (j + 1) % n12;
      const a = [oa[j][0], ya, oa[j][1]], b = [oa[j2][0], ya, oa[j2][1]];
      const c = [ob[j][0], yb, ob[j][1]], d = [ob[j2][0], yb, ob[j2][1]];
      flatTri(a, b, c);
      flatTri(b, d, c);
    }
  }
  // top face with a round hole where the cone sits
  {
    const [ytop, otop] = levels[3];
    const shape = new THREE.Shape(otop.map(([x, z]) => new THREE.Vector2(x, -z)));
    const hole = new THREE.Path();
    const HR = 0.15, HN = 20;
    for (let i = 0; i < HN; i++) {
      const t = (i / HN) * Math.PI * 2;
      const p = new THREE.Vector2(HR * Math.cos(t), -HR * Math.sin(t));
      if (i === 0) hole.moveTo(p.x, p.y); else hole.lineTo(p.x, p.y);
    }
    shape.holes.push(hole);
    const sg = new THREE.ShapeGeometry(shape);
    const sp = sg.attributes.position, si = sg.index.array;
    const base = P.length / 3;
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i), z = -sp.getY(i), [u, v] = slabUV(x, z);
      addV(x, ytop, z, 0, 1, 0, u, v);
    }
    for (const idx of si) I.push(base + idx);
    // underside
    const bottom = levels[0][1];
    const sb = new THREE.ShapeGeometry(new THREE.Shape(bottom.map(([x, z]) => new THREE.Vector2(x, z))));
    const bp = sb.attributes.position, bi = sb.index.array;
    const base2 = P.length / 3;
    for (let i = 0; i < bp.count; i++) {
      const x = bp.getX(i), z = bp.getY(i), [u, v] = slabUV(x, z);
      addV(x, 0, z, 0, -1, 0, u, v);
    }
    for (const idx of bi) I.push(base2 + idx);
  }

  // ---------- the cone: a lathe with raised reflective bands ----------
  const R = (y) => 0.135 - 0.15 * (y - 0.035);
  const W = 0.003;
  const pts = [
    { r: 0.15, y: 0.035 },
    { r: 0.141, y: 0.05 },
    { r: R(0.075), y: 0.075 },
    { r: R(0.19), y: 0.19, dent: true },
    { r: R(0.3), y: 0.3 },
    { r: R(0.3) + W, y: 0.3 },
    { r: R(0.4) + W, y: 0.4 },
    { r: R(0.4), y: 0.4 },
    { r: R(0.45), y: 0.45 },
    { r: R(0.45) + W, y: 0.45 },
    { r: R(0.6) + W, y: 0.6 },
    { r: R(0.6), y: 0.6 },
    { r: R(0.66), y: 0.66 },
    { r: 0.0385, y: 0.685 },
    { r: 0.044, y: 0.69, lip: true },
    { r: 0.0435, y: 0.699, lip: true },
    { r: 0.033, y: 0.705, lip: true },
    { r: 0.024, y: 0.7, lip: true },
    { r: 0.024, y: 0.7, lip: true, dark: true },
    { r: 0.022, y: 0.66, dark: true },
    { r: 0.022, y: 0.62, dark: true },
  ];
  const N = 20;
  const lean = (y) => (y > 0.3 ? 0.14 * (y - 0.3) * (y - 0.3) : 0);
  const chip = (t) => {
    const k = (t - 2.4) / 0.55;
    return Math.max(0, 1 - k * k);
  };
  // profile normals (radial, y) per point, from non-degenerate segments
  const segN = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const dr = pts[k + 1].r - pts[k].r, dy = pts[k + 1].y - pts[k].y, l = Math.hypot(dr, dy);
    segN.push(l < 1e-6 ? null : [dy / l, -dr / l]);
  }
  const ptN = pts.map((_, k) => {
    let rr = 0, yy = 0;
    for (const s of [segN[k - 1], segN[k]]) if (s) { rr += s[0]; yy += s[1]; }
    const l = Math.hypot(rr, yy) || 1;
    return [rr / l, yy / l];
  });
  const rings = pts.map((pt, k) => {
    const ring = [];
    for (let i = 0; i <= N; i++) {
      const t = -Math.PI + (2 * Math.PI * i) / N;
      let r = pt.r, y = pt.y;
      if (pt.dent) r *= 1 - 0.42 * Math.exp(-(((t - 0.5) / 0.65) ** 2));
      if (pt.lip) y -= 0.014 * chip(t);
      const x = r * Math.sin(t) + lean(pt.y), z = r * Math.cos(t);
      const [nr, ny] = ptN[k];
      const nx = nr * Math.sin(t), nz = nr * Math.cos(t);
      ring.push(addV(x, y, z, nx, ny, nz, i / N, pt.dark ? DARK_V : vOf(pt.y)));
    }
    return ring;
  });
  for (let k = 0; k < pts.length - 1; k++) {
    if (!segN[k]) continue;
    for (let i = 0; i < N; i++) {
      const a = rings[k][i], b = rings[k][i + 1], c = rings[k + 1][i], d = rings[k + 1][i + 1];
      I.push(a, b, c, b, d, c);
    }
  }
  // floor of the top hole
  {
    const last = pts[pts.length - 1];
    const center = addV(lean(last.y), last.y, 0, 0, 1, 0, 0.5, DARK_V);
    const rl = rings[rings.length - 1];
    for (let i = 0; i < N; i++) I.push(center, rl[i], rl[i + 1]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(Nn, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  geo.setIndex(I);

  const tex = new THREE.CanvasTexture(paint());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0 });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "traffic-cone";
  const group = new THREE.Group();
  group.name = "traffic-cone";
  group.add(mesh);
  return group;
}
