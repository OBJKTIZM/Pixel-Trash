import * as THREE from "three";

// A soft film pack of diapers, torn open along the top, slack, a few diapers left inside.
// 280 x 130 mm footprint, 220 mm tall. Y up, origin under the middle, front faces +Z.

const HX = 0.14; // half length
const HZ = 0.058; // half depth
const H = 0.22;

// Ring of 10 points (counter-clockwise seen from above), base positions.
const RING = [
  [-0.105, HZ], // 0 front left
  [0, HZ], // 1 front middle
  [0.105, HZ], // 2 front right
  [HX, 0.04], // 3 right front
  [HX, -0.04], // 4 right back
  [0.105, -HZ], // 5 back right
  [0, -HZ], // 6 back middle
  [-0.105, -HZ], // 7 back left
  [-HX, -0.04], // 8 left back
  [-HX, 0.04], // 9 left front
];
const N = RING.length;

// Levels from the bottom up: y, x scale, z scale. The z scale swings to make the rows of stacked diapers.
const LEVELS = [
  [0.0, 0.84, 0.72],
  [0.022, 0.99, 0.98], // row 1
  [0.044, 1.0, 0.85],
  [0.066, 1.0, 1.0], // row 2
  [0.088, 1.0, 0.85],
  [0.11, 1.0, 1.0], // row 3
  [0.132, 1.0, 0.85],
  [0.154, 0.99, 0.97], // row 4
  [0.172, 0.97, 0.86],
  [0.205, 0.96, 0.85], // the torn rim, heights set per point below
];
// The torn rim: every point a different height, the front torn lower.
const RIM_Y = [0.2, 0.184, 0.204, 0.214, 0.22, 0.211, 0.22, 0.205, 0.217, 0.208];
const RIM_ZS = [0.92, 0.92, 0.92, 0.85, 0.8, 0.8, 0.8, 0.8, 0.8, 0.85];

// ---- texture atlas, 512 x 512 ----
// front 0..320 x 0..250, back 0..320 x 256..506, right side 326..418, left side 420..512 (top 250 rows),
// plain film below the sides (also the fin's crimp).
const FRONT = { x: 0, y: 0, w: 320, h: 250 };
const BACK = { x: 0, y: 256, w: 320, h: 250 };
const RSIDE = { x: 326, y: 0, w: 92, h: 250 };
const LSIDE = { x: 420, y: 0, w: 92, h: 250 };

function drawBear(g, cx, cy, r) {
  g.fillStyle = "#c39a6b";
  for (const sx of [-1, 1]) {
    g.beginPath();
    g.arc(cx + sx * r * 0.72, cy - r * 0.72, r * 0.34, 0, 7);
    g.fill();
  }
  g.fillStyle = "#e6c79c";
  for (const sx of [-1, 1]) {
    g.beginPath();
    g.arc(cx + sx * r * 0.72, cy - r * 0.72, r * 0.18, 0, 7);
    g.fill();
  }
  g.fillStyle = "#c39a6b";
  g.beginPath();
  g.arc(cx, cy, r, 0, 7);
  g.fill();
  g.fillStyle = "#ecd2aa";
  g.beginPath();
  g.ellipse(cx, cy + r * 0.3, r * 0.5, r * 0.4, 0, 0, 7);
  g.fill();
  g.fillStyle = "#4a3426";
  for (const sx of [-1, 1]) {
    g.beginPath();
    g.arc(cx + sx * r * 0.36, cy - r * 0.15, r * 0.09, 0, 7);
    g.fill();
  }
  g.beginPath();
  g.ellipse(cx, cy + r * 0.12, r * 0.15, r * 0.1, 0, 0, 7);
  g.fill();
  g.strokeStyle = "#4a3426";
  g.lineWidth = r * 0.05;
  g.beginPath();
  g.arc(cx, cy + r * 0.22, r * 0.2, 0.2, Math.PI - 0.2);
  g.stroke();
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  // base film
  g.fillStyle = "#9cc7da";
  g.fillRect(0, 0, 512, 512);

  // ---- front ----
  g.save();
  g.translate(FRONT.x, FRONT.y);
  g.beginPath();
  g.rect(0, 0, FRONT.w, FRONT.h);
  g.clip();
  let gr = g.createLinearGradient(0, 0, 0, 250);
  gr.addColorStop(0, "#6fa9c8");
  gr.addColorStop(1, "#b5d8e4");
  g.fillStyle = gr;
  g.fillRect(0, 0, 320, 250);
  // creases between the rows of diapers
  for (const py of [199, 150, 101, 56]) {
    const cg = g.createLinearGradient(0, py - 7, 0, py + 7);
    cg.addColorStop(0, "rgba(20,50,80,0)");
    cg.addColorStop(0.5, "rgba(20,50,80,0.30)");
    cg.addColorStop(1, "rgba(20,50,80,0)");
    g.fillStyle = cg;
    g.fillRect(0, py - 7, 320, 14);
  }
  // wave swoosh
  g.fillStyle = "#eef4f4";
  g.beginPath();
  g.moveTo(0, 190);
  g.bezierCurveTo(90, 160, 200, 225, 320, 175);
  g.lineTo(320, 250);
  g.lineTo(0, 250);
  g.fill();
  g.fillStyle = "#e8cf6b";
  g.beginPath();
  g.moveTo(0, 205);
  g.bezierCurveTo(90, 178, 200, 240, 320, 192);
  g.lineTo(320, 198);
  g.bezierCurveTo(200, 246, 90, 184, 0, 211);
  g.fill();
  // brand
  g.textAlign = "center";
  g.font = "italic bold 50px Trebuchet MS, Verdana, sans-serif";
  g.fillStyle = "rgba(30,60,90,0.45)";
  g.fillText("Dewdrop", 163, 58);
  g.fillStyle = "#fbfdfd";
  g.fillText("Dewdrop", 160, 55);
  g.font = "bold 15px Verdana, sans-serif";
  g.fillStyle = "#ffffff";
  g.fillText("EXTRA SOFT  •  DRY-LOCK", 160, 78);
  // badge + bear
  g.fillStyle = "#f2d570";
  g.beginPath();
  g.arc(92, 138, 56, 0, 7);
  g.fill();
  g.strokeStyle = "#fff";
  g.lineWidth = 4;
  g.stroke();
  drawBear(g, 92, 140, 40);
  // size badge
  g.fillStyle = "#4f9c72";
  g.beginPath();
  g.arc(240, 128, 42, 0, 7);
  g.fill();
  g.strokeStyle = "#fff";
  g.stroke();
  g.fillStyle = "#fff";
  g.font = "bold 14px Verdana, sans-serif";
  g.fillText("SIZE", 240, 108);
  g.font = "bold 50px Verdana, sans-serif";
  g.fillText("4", 240, 150);
  g.fillStyle = "#2a5a78";
  g.font = "bold 17px Verdana, sans-serif";
  g.fillText("38 DIAPERS  •  9-14 kg", 160, 232);
  g.restore();

  // ---- back ----
  g.save();
  g.translate(BACK.x, BACK.y);
  g.beginPath();
  g.rect(0, 0, BACK.w, BACK.h);
  g.clip();
  g.fillStyle = "#c9e0ea";
  g.fillRect(0, 0, 320, 250);
  g.fillStyle = "#6fa9c8";
  g.fillRect(0, 0, 320, 44);
  g.fillStyle = "#fff";
  g.textAlign = "left";
  g.font = "italic bold 30px Trebuchet MS, Verdana, sans-serif";
  g.fillText("Dewdrop", 14, 33);
  g.font = "bold 13px Verdana, sans-serif";
  g.fillStyle = "#2a5a78";
  const lines = ["• 12 hours of dry-lock", "• soft stretchy sides", "• wetness window", "• gentle on tiny skin"];
  lines.forEach((t, i) => g.fillText(t, 18, 72 + i * 22));
  g.fillStyle = "#4f9c72";
  g.beginPath();
  g.arc(256, 100, 34, 0, 7);
  g.fill();
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.font = "bold 12px Verdana, sans-serif";
  g.fillText("SIZE", 256, 90);
  g.font = "bold 34px Verdana, sans-serif";
  g.fillText("4", 256, 120);
  // size table
  g.strokeStyle = "#5f8aa3";
  g.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    g.strokeRect(18, 172 + i * 14, 150, 14);
  }
  g.fillStyle = "#5f8aa3";
  g.fillRect(18, 172, 150, 14);
  // barcode
  g.fillStyle = "#f5f8f8";
  g.fillRect(200, 168, 100, 56);
  g.fillStyle = "#222";
  let bx = 206;
  let seed = 7;
  while (bx < 294) {
    seed = (seed * 37 + 11) % 17;
    const w = 1 + (seed % 3);
    g.fillRect(bx, 173, w, 40);
    bx += w + 1 + (seed % 2);
  }
  g.restore();

  // ---- sides ----
  for (const s of [RSIDE, LSIDE]) {
    g.save();
    g.translate(s.x, s.y);
    g.beginPath();
    g.rect(0, 0, s.w, s.h);
    g.clip();
    g.fillStyle = "#6fa9c8";
    g.fillRect(0, 0, s.w, s.h);
    g.fillStyle = "#eef4f4";
    g.fillRect(0, 175, s.w, 75);
    g.fillStyle = "#e8cf6b";
    g.fillRect(0, 168, s.w, 7);
    drawBear(g, 46, 70, 26);
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.font = "bold 16px Verdana, sans-serif";
    g.fillText("SIZE 4", 46, 135);
    g.fillStyle = "#2a5a78";
    g.font = "bold 13px Verdana, sans-serif";
    g.fillText("38 PCS", 46, 205);
    g.restore();
  }

  // ---- plain film strip below the sides; crimp lines for the fin ----
  g.fillStyle = "#a8cddc";
  g.fillRect(326, 256, 186, 256);
  g.strokeStyle = "rgba(40,80,110,0.35)";
  g.lineWidth = 1.5;
  for (let y = 262; y < 510; y += 4) {
    g.beginPath();
    g.moveTo(430, y);
    g.lineTo(500, y);
    g.stroke();
  }

  // ---- as found: grime, damp stains, scuffs, fading ----
  const blotch = (x, y, r, col) => {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, col);
    rg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rg;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  for (const R of [FRONT, BACK]) {
    g.save();
    g.beginPath();
    g.rect(R.x, R.y, R.w, R.h);
    g.clip();
    blotch(R.x + 40, R.y + 230, 90, "rgba(95,75,45,0.40)");
    blotch(R.x + 285, R.y + 215, 70, "rgba(90,80,60,0.35)");
    blotch(R.x + 190, R.y + 20, 60, "rgba(120,100,70,0.22)");
    blotch(R.x + 120, R.y + 120, 40, "rgba(255,255,255,0.12)");
    // dirty drips
    g.strokeStyle = "rgba(90,70,45,0.22)";
    g.lineWidth = 3;
    for (const dx of [60, 150, 255]) {
      g.beginPath();
      g.moveTo(R.x + dx, R.y + 150);
      g.lineTo(R.x + dx + 3, R.y + 250);
      g.stroke();
    }
    // scuffs
    g.strokeStyle = "rgba(255,255,255,0.4)";
    g.lineWidth = 1.5;
    for (let i = 0; i < 16; i++) {
      const x = R.x + ((i * 83) % 300) + 10;
      const y = R.y + ((i * 47) % 220) + 10;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 14 + (i % 4) * 6, y + 5 - (i % 3) * 5);
      g.stroke();
    }
    g.restore();
  }
  for (const R of [RSIDE, LSIDE]) {
    blotch(R.x + 46, R.y + 235, 60, "rgba(95,75,45,0.4)");
  }
  // overall fade
  g.fillStyle = "rgba(225,225,215,0.14)";
  g.fillRect(0, 0, 512, 512);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function atlasUV(R, u, v) {
  // u, v in 0..1 over rect R (v up); inset 2 px
  const px = R.x + 2 + THREE.MathUtils.clamp(u, 0, 1) * (R.w - 4);
  const py = R.y + 2 + (1 - THREE.MathUtils.clamp(v, 0, 1)) * (R.h - 4);
  return [px / 512, 1 - py / 512];
}

function panelUV(group, x, y, z) {
  const v = y / H;
  switch (group) {
    case "front":
      return atlasUV(FRONT, (x + HX) / (2 * HX), v);
    case "back":
      return atlasUV(BACK, (HX - x) / (2 * HX), v);
    case "right":
      return atlasUV(RSIDE, (0.04 - z) / 0.08, v);
    default:
      return atlasUV(LSIDE, (z + 0.04) / 0.08, v);
  }
}

const EDGE_GROUP = ["front", "front", "front", "right", "back", "back", "back", "back", "left", "front"];

export default function make() {
  const root = new THREE.Group();

  // ---- ring grid ----
  const G = LEVELS.map(([y, sx, sz], k) =>
    RING.map(([x, z], i) => {
      let zs = sz;
      let yy = y;
      if (k === LEVELS.length - 1) {
        zs = RIM_ZS[i];
        yy = RIM_Y[i];
      }
      // the middle of each long face pushes out a little more: the stack's bulge
      const mid = i === 1 || i === 6 ? (k === 0 ? 1 : 1.03) : 1;
      return new THREE.Vector3(x * sx, yy, z * zs * mid);
    })
  );
  const K = LEVELS.length;
  // smooth vertex normals over the welded grid
  const nrm = G.map((row) => row.map(() => new THREE.Vector3()));
  const quadN = (k, i) => {
    const a = G[k][i];
    const b = G[k][(i + 1) % N];
    const c = G[k + 1][(i + 1) % N];
    return new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
  };
  for (let k = 0; k < K - 1; k++) {
    for (let i = 0; i < N; i++) {
      const n = quadN(k, i);
      for (const [kk, ii] of [
        [k, i],
        [k, (i + 1) % N],
        [k + 1, (i + 1) % N],
        [k + 1, i],
      ]) {
        nrm[kk][ii].add(n);
      }
    }
  }
  nrm.forEach((row) => row.forEach((n) => n.normalize()));

  const pos = [];
  const nor = [];
  const uvs = [];
  const vert = (p, n, uv) => {
    pos.push(p.x, p.y, p.z);
    nor.push(n.x, n.y, n.z);
    uvs.push(uv[0], uv[1]);
  };
  for (let k = 0; k < K - 1; k++) {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const grp = EDGE_GROUP[i];
      const A = [k, i], B = [k, j], C = [k + 1, j], D = [k + 1, i];
      for (const tri of [
        [A, B, C],
        [A, C, D],
      ]) {
        for (const [kk, ii] of tri) {
          const p = G[kk][ii];
          vert(p, nrm[kk][ii], panelUV(grp, p.x, p.y, p.z));
        }
      }
    }
  }

  // bottom (faces down) and the top of the diapers still inside (faces up)
  const down = new THREE.Vector3(0, -1, 0);
  const up = new THREE.Vector3(0, 1, 0);
  const plain = atlasUV({ x: 336, y: 270, w: 60, h: 60 }, 0.5, 0.5);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    vert(new THREE.Vector3(0, 0.0005, 0), down, plain);
    vert(G[0][j], down, plain);
    vert(G[0][i], down, plain);
  }
  const filmGeo = new THREE.BufferGeometry();

  // torn tab folded out over the front, carrying the front's print
  const A = G[K - 1][2];
  const B = G[K - 1][3];
  const out = new THREE.Vector3(0.6, 0, 0.8).multiplyScalar(0.016);
  const T1 = new THREE.Vector3(A.x - 0.004, 0.158, A.z).add(out);
  const M = new THREE.Vector3((A.x + B.x) / 2, 0.14, (A.z + B.z) / 2).add(out.clone().multiplyScalar(1.2));
  const T2 = new THREE.Vector3(B.x, 0.152, B.z).add(out);
  const tabRef = new THREE.Vector3(0.6, 0.3, 0.8).normalize();
  for (const t of [
    [A, B, T2],
    [A, T2, M],
    [A, M, T1],
  ]) {
    const n = new THREE.Vector3().subVectors(t[1], t[0]).cross(new THREE.Vector3().subVectors(t[2], t[0])).normalize();
    if (n.dot(tabRef) < 0) {
      t.reverse();
      n.negate();
    }
    for (const p of t) vert(p, n, panelUV("front", p.x, p.y, p.z));
  }

  // fin seal down the back
  const fin = [1, 3, 5];
  for (let a = 0; a < fin.length - 1; a++) {
    const p0 = G[fin[a]][6];
    const p1 = G[fin[a + 1]][6];
    const q0 = new THREE.Vector3(p0.x, p0.y, p0.z - 0.007);
    const q1 = new THREE.Vector3(p1.x, p1.y, p1.z - 0.007);
    const finN = new THREE.Vector3(0, 0, -1);
    const fu = (x, y) => atlasUV({ x: 430, y: 270, w: 70, h: 230 }, x, y);
    const v0 = 1 - p0.y / 0.2;
    const v1 = 1 - p1.y / 0.2;
    vert(p0, finN, fu(0, v0));
    vert(q0, finN, fu(1, v0));
    vert(q1, finN, fu(1, v1));
    vert(p0, finN, fu(0, v0));
    vert(q1, finN, fu(1, v1));
    vert(p1, finN, fu(0, v1));
  }

  // top of the stack inside
  {
    const y = 0.14;
    const ring = RING.map(([x, z]) => new THREE.Vector3(x * 0.93, y, z * 0.8));
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      vert(new THREE.Vector3(0, y, 0), up, plain);
      vert(ring[j], up, plain);
      vert(ring[i], up, plain);
    }
  }

  filmGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  filmGeo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  filmGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  const filmMat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.55,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const film = new THREE.Mesh(filmGeo, filmMat);
  film.name = "film";
  root.add(film);

  // ---- the diapers left inside: three folded ones standing in the opening ----
  const diaperMat = new THREE.MeshStandardMaterial({ color: 0xd3d9d9, roughness: 0.9, metalness: 0 });
  const slabs = [
    { z: -0.022, tilt: -0.08, top: 0.19, w: 0.19 },
    { z: 0.0, tilt: 0.02, top: 0.2, w: 0.2 },
    { z: 0.022, tilt: 0.09, top: 0.186, w: 0.19 },
  ];
  for (const s of slabs) {
    const hgt = s.top - 0.1;
    const geo = new THREE.BoxGeometry(s.w, hgt, 0.009);
    // drop the bottom face (hidden inside the pack)
    const idx = geo.index.array;
    const keep = [];
    for (let f = 0; f < idx.length; f += 3) {
      const face = Math.floor(f / 6);
      if (face === 3) continue; // -Y face
      keep.push(idx[f], idx[f + 1], idx[f + 2]);
    }
    geo.setIndex(keep);
    geo.translate(0, hgt / 2, 0);
    const m = new THREE.Mesh(geo, diaperMat);
    m.position.set(0, 0.1, s.z);
    m.rotation.x = s.tilt;
    m.name = "diaper";
    root.add(m);
  }

  return root;
}
