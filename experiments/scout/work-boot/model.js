import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const N = 12;            // points around every ring
const TEX = 512;

/* ---------- texture (one 512 atlas) ----------
   x 0..320   : leather upper (one column per ring point, one row per ring)
   x 324..512 : y 0..70 sole walls, y 76..150 tread, y 156..400 lace plate,
                right-hand strip: lace colour, webbing, dark lining          */
function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rr = (a, b) => a + (b - a) * rnd();
  const clip = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };
  const blot = (x0, y0, w, h, n, rmin, rmax, dark, light) => {
    for (let i = 0; i < n; i++) {
      const x = rr(x0, x0 + w), y = rr(y0, y0 + h), r = rr(rmin, rmax);
      g.fillStyle = rnd() < 0.55 ? dark : light;
      g.beginPath(); g.ellipse(x, y, r, r * rr(0.5, 1), rnd() * 3, 0, 6.3); g.fill();
    }
  };
  const stitch = (pts, col = "rgba(214,198,150,0.85)") => {
    g.strokeStyle = col; g.lineWidth = 2; g.setLineDash([5, 4]);
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
    g.setLineDash([]);
  };

  g.fillStyle = "#2a2018"; g.fillRect(0, 0, TEX, TEX);

  /* ---- upper ---- */
  clip(0, 0, 320, 512, () => {
    g.fillStyle = "#6a4528"; g.fillRect(0, 0, 320, 512);
    blot(0, 0, 320, 512, 700, 5, 30, "rgba(35,20,10,0.07)", "rgba(170,120,75,0.06)");
    // collar band (padded)
    g.fillStyle = "#3a281c"; g.fillRect(0, 96, 320, 70);
    g.fillStyle = "rgba(255,220,170,0.10)"; g.fillRect(0, 112, 320, 8);
    stitch([[0, 106], [320, 106]]); stitch([[0, 158], [320, 158]]);
    // quarter panel seams
    stitch([[100, 170], [100, 330], [112, 430]]);
    stitch([[220, 170], [220, 330], [208, 430]]);
    // heel counter and back seam
    stitch([[0, 300], [30, 330], [44, 455]]); stitch([[320, 300], [290, 330], [276, 455]]);
    stitch([[3, 170], [3, 455]]); stitch([[317, 170], [317, 455]], "rgba(214,198,150,0.85)");
    // flex creases over the ball and ankle
    g.strokeStyle = "rgba(25,12,6,0.55)"; g.lineWidth = 3;
    for (const yy of [335, 348, 362]) {
      g.beginPath(); g.moveTo(70, yy); for (let x = 70; x <= 250; x += 18) g.lineTo(x, yy + rr(-5, 5)); g.stroke();
    }
    g.lineWidth = 2;
    for (const yy of [215, 226]) {
      g.beginPath(); g.moveTo(40, yy); for (let x = 40; x <= 280; x += 20) g.lineTo(x, yy + rr(-4, 4)); g.stroke();
    }
    // toe cap
    g.fillStyle = "#4a2e1a";
    g.beginPath(); g.moveTo(50, 458); g.quadraticCurveTo(70, 380, 160, 372); g.quadraticCurveTo(250, 380, 270, 458); g.closePath(); g.fill();
    stitch([[56, 452], [76, 392], [160, 382], [244, 392], [264, 452]]);
    // dark rand / welt guard band
    g.fillStyle = "#2c1f16"; g.fillRect(0, 456, 320, 56);
    stitch([[0, 470], [320, 470]], "rgba(190,175,130,0.7)");
    // steel toe showing through
    const sg = g.createRadialGradient(160, 438, 4, 160, 438, 34);
    sg.addColorStop(0, "#9ea0a0"); sg.addColorStop(0.6, "#74777a"); sg.addColorStop(1, "rgba(110,70,40,0)");
    g.fillStyle = sg; g.beginPath(); g.ellipse(160, 436, 36, 24, 0, 0, 6.3); g.fill();
    g.strokeStyle = "rgba(230,230,230,0.7)"; g.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) { const x = rr(135, 185), y = rr(424, 450); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(6, 16), y + rr(-4, 4)); g.stroke(); }
    g.fillStyle = "rgba(150,70,25,0.5)"; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(rr(130, 190), rr(420, 456), rr(1.5, 4), 0, 6.3); g.fill(); }
    // scuffs
    g.strokeStyle = "rgba(200,160,110,0.30)"; g.lineWidth = 2;
    for (let i = 0; i < 70; i++) { const x = rr(0, 320), y = rr(180, 460); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-18, 18), y + rr(-8, 8)); g.stroke(); }
    // mud
    const mg = g.createLinearGradient(0, 512, 0, 300);
    mg.addColorStop(0, "rgba(58,48,36,0.85)"); mg.addColorStop(0.5, "rgba(70,58,42,0.45)"); mg.addColorStop(1, "rgba(70,58,42,0)");
    g.fillStyle = mg; g.fillRect(0, 300, 320, 212);
    blot(0, 380, 320, 130, 120, 2, 9, "rgba(40,32,22,0.35)", "rgba(110,95,70,0.25)");
    // dust on top
    const dg = g.createLinearGradient(0, 90, 0, 220);
    dg.addColorStop(0, "rgba(150,135,110,0.30)"); dg.addColorStop(1, "rgba(150,135,110,0)");
    g.fillStyle = dg; g.fillRect(0, 90, 320, 130);
    // wear tear on collar (matches torn vertex)
    g.fillStyle = "rgba(20,12,8,0.6)"; g.beginPath(); g.ellipse(80, 130, 22, 10, 0.3, 0, 6.3); g.fill();
  });

  /* ---- sole walls ---- */
  clip(324, 0, 188, 76, () => {
    g.fillStyle = "#1d1a18"; g.fillRect(324, 0, 188, 40);
    g.fillStyle = "#2a2724";
    for (let i = 0; i < 36; i++) g.fillRect(324 + i * 5.2, 0, 2.6, 40);
    g.fillStyle = "#8c7b5c"; g.fillRect(324, 40, 188, 36);       // welt / midsole
    blot(324, 40, 188, 36, 60, 2, 8, "rgba(60,45,30,0.35)", "rgba(190,170,130,0.3)");
    stitch([[324, 54], [512, 54]], "rgba(60,45,30,0.9)");
    g.fillStyle = "rgba(50,40,30,0.5)"; g.fillRect(324, 0, 188, 8);
    blot(324, 0, 188, 40, 60, 2, 7, "rgba(95,80,60,0.4)", "rgba(10,8,6,0.3)");
  });

  /* ---- tread ---- */
  clip(324, 76, 188, 74, () => {
    g.fillStyle = "#1a1816"; g.fillRect(324, 76, 188, 74);
    g.fillStyle = "#34302c";
    for (let x = 330; x < 500; x += 11) {
      g.beginPath(); g.moveTo(x, 80); g.lineTo(x + 7, 80); g.lineTo(x + 3, 146); g.lineTo(x - 4, 146); g.closePath(); g.fill();
    }
    g.fillStyle = "#1a1816"; g.fillRect(360, 76, 18, 74);         // smooth arch gap
    blot(324, 76, 188, 74, 90, 2, 7, "rgba(95,80,60,0.4)", "rgba(10,8,6,0.4)");
    g.fillStyle = "rgba(120,100,70,0.35)"; g.beginPath(); g.ellipse(490, 112, 18, 22, 0, 0, 6.3); g.fill();
  });

  /* ---- lace plate / tongue ---- */
  clip(324, 156, 108, 246, () => {
    g.fillStyle = "#3b2a1d"; g.fillRect(324, 156, 108, 246);
    blot(324, 156, 108, 246, 160, 3, 10, "rgba(20,10,5,0.12)", "rgba(150,110,70,0.1)");
    g.fillStyle = "rgba(255,255,255,0.0)";
    // eyelet rows (plate bottom is at y=400, top at y=260, flap above)
    const ys = [384, 358, 332, 306, 280];
    for (const y of ys) for (const x of [338, 418]) {
      g.fillStyle = "#8d8a82"; g.beginPath(); g.arc(x, y, 6, 0, 6.3); g.fill();
      g.fillStyle = "#0f0b08"; g.beginPath(); g.arc(x, y, 3.2, 0, 6.3); g.fill();
    }
    // laces: bottom two rungs gone; upper three crossed
    g.strokeStyle = "#8f8466"; g.lineWidth = 6; g.lineCap = "round";
    const L = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    L(338, 332, 418, 306); L(418, 332, 338, 306);
    L(338, 306, 418, 280); L(418, 306, 338, 280);
    L(338, 280, 418, 280);
    g.strokeStyle = "rgba(40,30,20,0.35)"; g.lineWidth = 2;
    L(338, 334, 418, 308); L(418, 334, 338, 308);
    // flap
    g.fillStyle = "#4a2f1d"; g.fillRect(324, 156, 108, 70);
    stitch([[330, 210], [426, 210]]);
    g.fillStyle = "rgba(20,12,6,0.4)"; g.fillRect(324, 380, 108, 22);
  });
  clip(436, 156, 76, 100, () => {
    g.fillStyle = "#8f8466"; g.fillRect(436, 156, 36, 40);         // lace tails
    blot(436, 156, 36, 40, 40, 1, 4, "rgba(60,45,30,0.4)", "rgba(220,205,170,0.3)");
    g.fillStyle = "#6a5e46"; g.fillRect(476, 156, 36, 40);         // webbing pull loop
    g.fillStyle = "rgba(0,0,0,0.25)"; for (let x = 480; x < 510; x += 6) g.fillRect(x, 156, 2, 40);
    g.fillStyle = "#1a120c"; g.fillRect(436, 204, 76, 40);         // dark lining
    blot(436, 204, 76, 40, 30, 2, 6, "rgba(90,60,40,0.3)", "rgba(10,5,2,0.3)");
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const uv = (px, py) => [px / TEX, 1 - py / TEX];

/* ---------- geometry helpers ---------- */
const sgnp = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
// ring of N+1 points (last repeats first). Column 0 = back centre, column 6 = toe, +x = inner side.
function ring(p, y) {
  const pts = [];
  const e = 0.72;
  for (let i = 0; i <= N; i++) {
    const th = Math.PI + (i / N) * Math.PI * 2;
    const s = Math.sin(th), c = Math.cos(th);
    const a = p.a * (c < 0 ? 1 + 0.17 * c : 1);
    const x = a * sgnp(s, e) + (p.sh || 0) * Math.max(c, 0);
    const z = p.zc + (c >= 0 ? p.bf : p.bb) * sgnp(c, e);
    pts.push(new THREE.Vector3(x, y, z));
  }
  return pts;
}
function build(pos, uvs, idx, seam) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (seam) { // average normals across the wrap seam
    const n = g.attributes.normal, w = N + 1;
    for (let k = 0; k < seam; k++) {
      const a = k * w, b = k * w + N;
      const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b);
      const l = Math.hypot(x, y, z) || 1;
      n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l);
    }
  }
  return g;
}
// wall between ring rows; uvRows gives [uStart,uEnd,v] pixel mapping per row
function wall(rows, uPx, vPx) {
  const pos = [], uvs = [], idx = [];
  rows.forEach((r, k) => r.forEach((p, i) => {
    pos.push(p.x, p.y, p.z);
    uvs.push(...uv(uPx[0] + (i / N) * (uPx[1] - uPx[0]), vPx[k]));
  }));
  const w = N + 1;
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < N; i++) {
    const a = k * w + i, b = a + 1, c = a + w, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  return build(pos, uvs, idx, rows.length);
}
function fan(pts, center, up, uvf) {
  const pos = [center.x, center.y, center.z], uvs = [...uvf(center)], idx = [];
  for (let i = 0; i < N; i++) { pos.push(pts[i].x, pts[i].y, pts[i].z); uvs.push(...uvf(pts[i])); }
  for (let i = 0; i < N; i++) {
    const a = 1 + i, b = 1 + ((i + 1) % N);
    if (up) idx.push(0, a, b); else idx.push(0, b, a);
  }
  return build(pos, uvs, idx, 0);
}
function quad(p0, p1, p2, p3, u0, u1) { // p0,p1 bottom edge; p2,p3 top edge; planar-ish
  const pos = [...p0, ...p1, ...p2, ...p3];
  const uvs = [...uv(u0[0], u0[1]), ...uv(u1[0], u0[1]), ...uv(u0[0], u1[1]), ...uv(u1[0], u1[1])];
  return build(pos, uvs, [0, 1, 2, 1, 3, 2], 0);
}

export default function make() {
  const parts = [];
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---- sole ---- */
  const O = { zc: 0.005, a: 0.055, bf: 0.152, bb: 0.147, sh: 0.006 };
  const M = { ...O, a: O.a + 0.003, bf: O.bf + 0.003, bb: O.bb + 0.003 };
  const yb = [0, 0, 0, 0.018, 0, 0.004, 0.012, 0.004, 0, 0.022, 0, 0, 0];
  const outB = ring(O, 0).map((p, i) => { p.y = yb[i % N]; return p; });
  const outT = ring(O, 0.028);
  const midB = ring(M, 0.028), midT = ring(M, 0.040);
  parts.push(wall([outB, outT], [324, 512], [38, 4]));
  parts.push(wall([midB, midT], [324, 512], [74, 42]));
  const treadUV = (p) => uv(324 + (p.z + 0.15) / 0.315 * 188, 76 + (p.x + 0.06) / 0.12 * 74);
  parts.push(fan(outB, new THREE.Vector3(0.002, 0.004, 0.0), false, treadUV));
  parts.push(fan(midT, new THREE.Vector3(0.002, 0.040, 0.0), true, () => uv(400, 58)));

  /* ---- upper ---- */
  const defs = [
    { y: 0.040, zc: 0.005, a: 0.050, bf: 0.147, bb: 0.142, sh: 0.006, py: 505 },
    { y: 0.072, zc: -0.004, a: 0.051, bf: 0.128, bb: 0.134, sh: 0.006, py: 455 },
    { y: 0.108, zc: -0.040, a: 0.047, bf: 0.070, bb: 0.098, sh: 0.004, py: 350 },
    { y: 0.155, zc: -0.068, a: 0.0445, bf: 0.063, bb: 0.064, sh: 0.001, py: 255 },
    { y: 0.200, zc: -0.074, a: 0.046, bf: 0.054, bb: 0.052, sh: 0, py: 165 },
    { y: 0.228, zc: -0.075, a: 0.049, bf: 0.057, bb: 0.055, sh: 0, py: 100 },
  ];
  let js = 5;
  const jr = () => ((js = (js * 16807) % 2147483647) / 2147483647 - 0.5) * 0.005;
  const rings = defs.map((d, k) => {
    const r = ring(d, d.y);
    if (k >= 2) for (let i = 0; i < N; i++) { r[i].x += jr(); r[i].z += jr(); }
    r[N].copy(r[0]);
    return r;
  });
  // torn, sagging collar on the outer side
  rings[5][3].y -= 0.034; rings[5][3].x -= 0.004;
  rings[5][2].y -= 0.012; rings[5][4].y -= 0.016;
  rings[5][N].copy(rings[5][0]);
  parts.push(wall(rings, [0, 320], defs.map(d => d.py)));

  // dark lining floor inside the shaft
  const inner = rings[3].slice(0, N).map(p => new THREE.Vector3(p.x * 0.9, 0.142, lerp(p.z, -0.07, 0.1)));
  parts.push(fan(inner, new THREE.Vector3(0.0, 0.142, -0.068), true, () => uv(474, 224)));

  /* ---- lace plate on the front, tongue flap above ---- */
  const st = [2, 3, 4, 5].map(k => rings[k]);
  const plateRows = st.map(r => [
    r[5].clone().add(new THREE.Vector3(-0.001, 0.0015, 0.0035)),
    r[6].clone().add(new THREE.Vector3(0, 0.0015, 0.0045)),
    r[7].clone().add(new THREE.Vector3(0.001, 0.0015, 0.0035)),
  ]);
  const top = plateRows[3];
  plateRows.push([
    top[0].clone().add(new THREE.Vector3(-0.003, 0.03, 0.022)),
    top[1].clone().add(new THREE.Vector3(0, 0.032, 0.026)),
    top[2].clone().add(new THREE.Vector3(0.003, 0.03, 0.022)),
  ]);
  // plate looks drooped to one side (floppy tongue)
  plateRows[4].forEach(p => { p.x += 0.004; p.y -= 0.004; p.z += 0.006; });
  {
    const pos = [], uvs = [], idx = [];
    const pys = [400, 330, 262, 226, 158], pxs = [328, 378, 428];
    plateRows.forEach((r, k) => r.forEach((p, i) => { pos.push(p.x, p.y, p.z); uvs.push(...uv(pxs[i], pys[k])); }));
    for (let k = 0; k < 4; k++) for (let i = 0; i < 2; i++) {
      const a = k * 3 + i, b = a + 1, c = a + 3, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
    parts.push(build(pos, uvs, idx, 0));
  }

  /* ---- loose lace tails ---- */
  const ribbon = (a, b, w, u0, u1) => {
    const dir = new THREE.Vector3().subVectors(b, a).normalize();
    const nrm = new THREE.Vector3(0.2, 0.4, 1).normalize();
    const side = new THREE.Vector3().crossVectors(dir, nrm).normalize().multiplyScalar(w / 2);
    const p = (v, s) => v.clone().addScaledVector(side, s).toArray();
    return quad(p(a, -1), p(a, 1), p(b, -1), p(b, 1), u0, u1);
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const mid = (p, q) => p.clone().lerp(q, 0.5);
  const s1 = mid(plateRows[1][2], plateRows[2][2]).add(V(0.003, 0, 0.002));
  const t1a = rings[3][8].clone().add(V(0.004, 0.003, 0.003));
  const t1b = rings[2][8].clone().add(V(0.004, 0.003, 0.003));
  const s2 = mid(plateRows[1][0], plateRows[2][0]).add(V(-0.003, 0, 0.002));
  const t2a = rings[2][4].clone().add(V(-0.004, 0.003, 0.003));
  parts.push(ribbon(s1, t1a, 0.0055, [440, 158], [466, 192]));
  parts.push(ribbon(t1a, t1b, 0.0055, [440, 158], [466, 192]));
  parts.push(ribbon(s2, t2a, 0.0055, [440, 158], [466, 192]));

  /* ---- pull loop at the back ---- */
  const bk = rings[5][0];
  parts.push(quad([-0.011, 0.186, bk.z - 0.004], [0.011, 0.186, bk.z - 0.004],
                  [-0.011, 0.250, bk.z - 0.002], [0.011, 0.250, bk.z - 0.002], [480, 158], [506, 192]));

  /* ---- merge ---- */
  const geo = mergeGeometries(parts, false);
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), roughness: 0.88, metalness: 0.0, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "work-boot";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
