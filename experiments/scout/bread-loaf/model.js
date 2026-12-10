import * as THREE from "three";

// Last half of a sliced loaf, stale and mouldy. Long axis along Z, cut face toward +Z.
// 0.110 wide, 0.110 tall, 0.150 long.

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Slice outline seen from the front, 16 points, counter-clockwise, bottom centre first.
const BASE = [
  [0, 0], [0.040, 0], [0.050, 0.006], [0.052, 0.035], [0.050, 0.065], [0.055, 0.080],
  [0.046, 0.097], [0.025, 0.107], [0, 0.110], [-0.025, 0.106], [-0.046, 0.095],
  [-0.055, 0.078], [-0.050, 0.063], [-0.052, 0.035], [-0.050, 0.006], [-0.040, 0],
];
const P = BASE.length;
// Rings from the cut face back to the heel's rounded end.
const RINGS = [
  { z: 0.075, s: 1 }, { z: 0.030, s: 1 }, { z: 0.0, s: 1 },
  { z: -0.035, s: 0.91 }, { z: -0.056, s: 0.74 }, { z: -0.069, s: 0.42 },
];
const CAP_Z = -0.0745;
const CAP_Y = 0.050;
const YC = 0.05;

export default function make() {
  const grng = mulberry32(2024);
  const gr = (a, b) => a + (b - a) * grng();

  // ---------- profile arc length -> u ----------
  const cum = [0];
  for (let i = 1; i <= P; i++) {
    const a = BASE[i - 1], b = BASE[i % P];
    cum.push(cum[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1]));
  }
  const U = cum.map((c) => c / cum[P]); // length P+1, U[P] = 1
  const uAtIdx = (f) => {
    const i = Math.floor(f), t = f - i;
    return U[i] + (U[i + 1] - U[i]) * t;
  };

  // ---------- rings ----------
  const bitePts = [9, 10, 11, 12, 13];
  const biteD = [0.005, 0.021, 0.016, 0.025, 0.006];
  const biteF = [1, 0.8, 0.5, 0.2, 0, 0];
  const grooveK = [1, 2];
  const ringPos = [];
  for (let k = 0; k < RINGS.length; k++) {
    const { z, s } = RINGS[k];
    const ring = [];
    for (let i = 0; i < P; i++) {
      let x = BASE[i][0], y = BASE[i][1];
      const bottom = y < 0.001;
      // lumpy crust
      const amp = k === 0 ? 0.0008 : k <= 3 ? 0.0014 : 0.0005;
      let dx = x, dy = y - YC;
      const L = Math.hypot(dx, dy) || 1;
      if (!bottom) {
        const nz = (grng() - 0.5) * 2 * amp;
        x += (dx / L) * nz; y += (dy / L) * nz;
        if (grooveK.includes(k)) { x -= (dx / L) * 0.0006; y -= (dy / L) * 0.0006; }
      }
      let px = x * s;
      let py = y * s + (1 - s) * 0.010;
      let pz = z;
      // the gnawed corner
      const bi = bitePts.indexOf(i);
      if (bi >= 0 && biteF[k] > 0) {
        const cx = 0, cy = YC * s + (1 - s) * 0.010;
        const vx = cx - px, vy = cy - py, vl = Math.hypot(vx, vy);
        const d = biteD[bi] * biteF[k];
        px += (vx / vl) * d; py += (vy / vl) * d;
        if (k === 0) pz -= 0.3 * d;
      }
      ring.push([px, py, pz]);
    }
    ringPos.push(ring);
  }

  // distance along the loaf, for the crust strip's v
  const sK = [0];
  for (let k = 1; k < RINGS.length; k++) {
    const a = ringPos[k - 1][8], b = ringPos[k][8];
    sK.push(sK[k - 1] + Math.hypot(a[1] - b[1], a[2] - b[2]));
  }
  const S_CAP = sK[sK.length - 1] + 0.022;
  const STRIP_Y0 = 256, STRIP_H = 256;
  const pyOfS = (s) => STRIP_Y0 + 3 + (STRIP_H - 6) * (s / S_CAP);

  // ---------- geometry buffers ----------
  const pos = [], uv = [], idx = [];
  const addV = (x, y, z, px, py) => {
    pos.push(x, y, z); uv.push(px / 512, 1 - py / 512);
    return pos.length / 3 - 1;
  };

  // cut face
  const FS = 2000;
  const fx = (x) => 8 + (x + 0.06) * FS;
  const fy = (y) => 248 - (y + 0.004) * FS;
  const faceC = addV(0.002, 0.050, 0.071, fx(0.002), fy(0.050));
  const faceV = [];
  for (let i = 0; i < P; i++) {
    const [x, y, z] = ringPos[0][i];
    faceV.push(addV(x, y, z, fx(x), fy(y)));
  }
  for (let i = 0; i < P; i++) idx.push(faceC, faceV[i], faceV[(i + 1) % P]);
  const facePoly = ringPos[0].map((p) => [fx(p[0]), fy(p[1])]);
  const faceZ = (x, y) => {
    const f = Math.min(1, Math.hypot((x - 0.002) / 0.055, (y - 0.05) / 0.058));
    return 0.071 + 0.004 * f;
  };

  // crust
  const crustV = [];
  for (let k = 0; k < RINGS.length; k++) {
    const row = [];
    for (let i = 0; i <= P; i++) {
      const [x, y, z] = ringPos[k][i % P];
      row.push(addV(x, y, z, U[i] * 512, pyOfS(sK[k])));
    }
    crustV.push(row);
  }
  for (let k = 0; k < RINGS.length - 1; k++) {
    for (let i = 0; i < P; i++) {
      const a = crustV[k][i], b = crustV[k][i + 1], c = crustV[k + 1][i], d = crustV[k + 1][i + 1];
      idx.push(a, c, b, b, c, d);
    }
  }
  // heel cap
  const capStart = pos.length / 3;
  const lastK = RINGS.length - 1;
  const capIdx = [];
  for (let i = 0; i < P; i++) {
    const e = addV(0, CAP_Y, CAP_Z, (U[i] + U[i + 1]) * 256, pyOfS(S_CAP));
    capIdx.push(e);
    idx.push(crustV[lastK][i], e, crustV[lastK][i + 1]);
  }

  // mould blooms as real bumps. kind: 'face' or 'top'
  const bumps = [
    { kind: "face", x: 0.022, y: 0.060, R: 0.011, h: 0.0055 },
    { kind: "face", x: -0.012, y: 0.019, R: 0.007, h: 0.0035 },
    { kind: "top", x: 0.020, z: 0.040, R: 0.010, h: 0.0050 },
  ];
  const topPts = [5, 6, 7, 8, 9, 10, 11];
  const topY = (x) => {
    for (let j = 0; j < topPts.length - 1; j++) {
      const a = BASE[topPts[j]], b = BASE[topPts[j + 1]];
      if (x <= a[0] && x >= b[0]) { const t = (a[0] - x) / (a[0] - b[0] || 1); return a[1] + (b[1] - a[1]) * t; }
    }
    return 0.1;
  };
  const topU = (x) => {
    for (let j = 0; j < topPts.length - 1; j++) {
      const a = BASE[topPts[j]], b = BASE[topPts[j + 1]];
      if (x <= a[0] && x >= b[0]) { const t = (a[0] - x) / (a[0] - b[0] || 1); return uAtIdx(topPts[j] + t); }
    }
    return 0.5;
  };
  for (const b of bumps) {
    const rings = [{ r: 1, h: -0.0008 }, { r: 0.55, h: 0.6 * b.h }];
    const base = pos.length / 3;
    const N = 8;
    let cpos, nrm, t1, t2, uvf;
    if (b.kind === "face") {
      const z0 = faceZ(b.x, b.y);
      cpos = [b.x, b.y, z0]; nrm = [0, 0, 1]; t1 = [1, 0, 0]; t2 = [0, 1, 0];
      uvf = (x, y) => [fx(x), fy(y)];
      b.px = fx(b.x); b.py = fy(b.y); b.pr = b.R * FS;
    } else {
      const y0 = topY(b.x);
      const slope = (topY(b.x + 0.002) - topY(b.x - 0.002)) / 0.004;
      cpos = [b.x, y0, b.z]; nrm = [-slope, 1, 0];
      const nl = Math.hypot(nrm[0], nrm[1]); nrm = [nrm[0] / nl, nrm[1] / nl, 0];
      t1 = [nrm[1], -nrm[0], 0]; t2 = [0, 0, 1];
      uvf = (x, z) => [topU(x) * 512, pyOfS(0.075 - z)];
      b.px = topU(b.x) * 512; b.py = pyOfS(0.075 - b.z); b.pr = b.R * 1350;
    }
    const mk = (ox, oy, hh) => {
      const p = [cpos[0] + t1[0] * ox + t2[0] * oy + nrm[0] * hh,
                 cpos[1] + t1[1] * ox + t2[1] * oy + nrm[1] * hh,
                 cpos[2] + t1[2] * ox + t2[2] * oy + nrm[2] * hh];
      // uv from the tangent-plane position
      const u = b.kind === "face" ? uvf(cpos[0] + ox, cpos[1] + oy) : uvf(cpos[0] + t1[0] * ox, cpos[2] + oy);
      return addV(p[0], p[1], p[2], u[0], u[1]);
    };
    const ringIdx = rings.map((rg, ri) => {
      const arr = [];
      for (let j = 0; j < N; j++) {
        const a = (j / N) * Math.PI * 2 + ri * 0.4 + gr(-0.15, 0.15);
        const rr = b.R * rg.r * gr(0.85, 1.1);
        arr.push(mk(Math.cos(a) * rr, Math.sin(a) * rr, rg.h));
      }
      return arr;
    });
    const top = mk(gr(-1, 1) * 0.0008, gr(-1, 1) * 0.0008, b.h);
    const tris = [];
    for (let j = 0; j < N; j++) {
      const j2 = (j + 1) % N;
      tris.push([ringIdx[0][j], ringIdx[0][j2], ringIdx[1][j]]);
      tris.push([ringIdx[0][j2], ringIdx[1][j2], ringIdx[1][j]]);
      tris.push([ringIdx[1][j], ringIdx[1][j2], top]);
    }
    for (const t of tris) {
      const A = new THREE.Vector3(pos[t[0] * 3], pos[t[0] * 3 + 1], pos[t[0] * 3 + 2]);
      const B = new THREE.Vector3(pos[t[1] * 3], pos[t[1] * 3 + 1], pos[t[1] * 3 + 2]);
      const C = new THREE.Vector3(pos[t[2] * 3], pos[t[2] * 3 + 1], pos[t[2] * 3 + 2]);
      const n = B.clone().sub(A).cross(C.clone().sub(A));
      if (n.dot(new THREE.Vector3(nrm[0], nrm[1], nrm[2])) < 0) idx.push(t[0], t[2], t[1]);
      else idx.push(t[0], t[1], t[2]);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // the heel cap's centre points straight back
  const nA = geo.getAttribute("normal");
  for (const e of capIdx) nA.setXYZ(e, 0, 0.12, -0.99);

  // ================= texture =================
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const rnd = mulberry32(99);
  const R = (a, b) => a + (b - a) * rnd();

  const dab = (x, y, r, col, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${col},${a})`);
    g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const speck = (x, y, r, col, a) => {
    ctx.fillStyle = `rgba(${col},${a})`;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * R(0.5, 1), R(0, 3.14), 0, 6.283); ctx.fill();
  };
  const sub = (x, y, r) => {
    const n = Math.max(6, Math.floor(r * 1.6));
    const sc = 0.6 + r / 14;
    dab(x, y, r * 1.5, "58,48,34", 0.2); // damp stain around
    for (let i = 0; i < n * 1.4; i++) {
      const a = R(0, 6.283), rr = r * R(0.82, 1.08);
      dab(x + Math.cos(a) * rr, y + Math.sin(a) * rr, R(1.3, 3.0) * sc, "232,230,218", 0.5);
    }
    const body = ["92,134,104", "70,120,110", "112,142,104", "74,108,120", "136,156,128"];
    for (let i = 0; i < n * 3; i++) {
      const a = R(0, 6.283), rr = r * 0.88 * Math.sqrt(rnd());
      dab(x + Math.cos(a) * rr, y + Math.sin(a) * rr, R(1.2, 3.0) * sc, body[(rnd() * 5) | 0], 0.5);
    }
    for (let i = 0; i < n * 0.8; i++) {
      const a = R(0, 6.283), rr = r * 0.5 * Math.sqrt(rnd());
      dab(x + Math.cos(a) * rr, y + Math.sin(a) * rr, R(1.0, 2.2), "28,32,28", 0.6);
    }
    for (let i = 0; i < n * 1.6; i++) {
      const a = R(0, 6.283), rr = r * 0.85 * Math.sqrt(rnd());
      dab(x + Math.cos(a) * rr, y + Math.sin(a) * rr, R(1.0, 2.4) * sc, "226,230,222", 0.42);
    }
  };
  const colony = (x, y, r) => {
    // a bloom is a few overlapping round colonies, not one neat disc
    sub(x, y, r * 0.8);
    const m = r > 8 ? 3 : 2;
    for (let i = 0; i < m; i++) {
      const a = R(0, 6.283), d = r * R(0.45, 0.8);
      sub(x + Math.cos(a) * d, y + Math.sin(a) * d, r * R(0.35, 0.6));
    }
  };

  // ---------- cut face (top-left 256 x 256) ----------
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, 256, 256); ctx.clip();
  ctx.fillStyle = "#b99d6e"; // dry warm cream-tan crumb
  ctx.fillRect(0, 0, 256, 256);
  // large tonal drift
  for (let i = 0; i < 40; i++) {
    const c = ["204,176,118", "168,138,92", "190,160,104", "140,106,66"][(rnd() * 4) | 0];
    dab(R(0, 256), R(0, 256), R(18, 46), c, R(0.10, 0.22));
  }
  // pores and crumb grain
  for (let i = 0; i < 1100; i++) speck(R(0, 256), R(0, 256), R(0.5, 2.3), "96,74,46", R(0.3, 0.7));
  for (let i = 0; i < 600; i++) speck(R(0, 256), R(0, 256), R(0.5, 1.8), "232,212,166", R(0.35, 0.7));
  for (let i = 0; i < 90; i++) speck(R(0, 256), R(0, 256), R(2.2, 4.2), "60,52,40", R(0.25, 0.45)); // big holes
  // knife drag marks
  ctx.lineWidth = 1;
  for (let i = 0; i < 70; i++) {
    const x = R(0, 256), y = R(0, 256), l = R(14, 48);
    ctx.strokeStyle = `rgba(${rnd() < 0.5 ? "70,62,48" : "200,192,168"},${R(0.1, 0.25)})`;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + R(-2, 2), y + l); ctx.stroke();
  }
  // outline clip
  ctx.save();
  ctx.beginPath();
  facePoly.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  ctx.clip();
  const strokeEdges = (from, to, w, col) => {
    ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath();
    for (let i = from; i <= to; i++) {
      const p = facePoly[i % P];
      i === from ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]);
    }
    ctx.stroke();
  };
  // toasted gradient inward from the crust
  strokeEdges(0, P, 90, "rgba(120,88,52,0.14)");
  strokeEdges(0, P, 60, "rgba(114,80,44,0.20)");
  strokeEdges(0, P, 38, "rgba(104,70,36,0.28)");
  strokeEdges(0, P, 24, "rgba(92,60,30,0.40)");
  // crust band
  strokeEdges(0, P, 15, "rgba(86,56,28,1)");
  // gnawed edges: crumb shows, dry and darkened, no crust
  strokeEdges(9, 13, 18, "rgba(122,98,66,1)");
  strokeEdges(9, 13, 9, "rgba(96,72,46,0.9)");
  ctx.restore();
  // browning grows from the bite and the cut edges
  ctx.globalCompositeOperation = "multiply";
  for (let i = 0; i < 26; i++) {
    const a = facePoly[9 + ((rnd() * 5) | 0)];
    dab(a[0] + R(-8, 22), a[1] + R(-6, 22), R(9, 20), "176,140,98", 0.5);
  }
  for (let i = 0; i < 22; i++) dab(R(10, 246), R(8, 240), R(10, 26), "200,150,84", 0.32);
  for (let i = 0; i < 12; i++) { const a = facePoly[(rnd() * P) | 0]; dab(a[0] * 0.85 + 19, a[1] * 0.85 + 19, R(14, 28), "168,112,56", 0.45); }
  ctx.globalCompositeOperation = "source-over";
  // fine grain over the browned area
  for (let i = 0; i < 500; i++) speck(R(0, 256), R(0, 256), R(0.5, 1.5), "70,52,34", R(0.2, 0.5));
  // mould colonies
  const faceCol = [
    [0.022, 0.060, 0.011], [-0.012, 0.019, 0.007], [0.040, 0.030, 0.006], [-0.036, 0.046, 0.005],
    [0.006, 0.094, 0.004], [-0.022, 0.071, 0.006], [0.028, 0.012, 0.0045], [-0.040, 0.014, 0.004],
  ];
  ctx.globalCompositeOperation = "multiply";
  for (const [x, y, r] of faceCol) dab(fx(x), fy(y), r * FS * 2.6, "176,164,112", 0.4);
  for (let i = 0; i < 6; i++) dab(R(20, 236), R(150, 244), R(16, 30), "120,98,72", 0.45);
  ctx.globalCompositeOperation = "source-over";
  for (const [x, y, r] of faceCol) colony(fx(x), fy(y), r * FS);
  for (let i = 0; i < 14; i++) colony(R(24, 232), R(24, 236), R(2.5, 4.5));
  // scattered spores
  for (let i = 0; i < 160; i++) {
    const a = faceCol[(rnd() * faceCol.length) | 0];
    const ang = R(0, 6.283), rr = a[2] * FS * R(1.1, 2.4);
    speck(fx(a[0]) + Math.cos(ang) * rr, fy(a[1]) + Math.sin(ang) * rr, R(0.5, 1.2), rnd() < 0.5 ? "225,230,220" : "70,96,88", 0.6);
  }
  // drying: cracks in the dry crumb near the crust
  ctx.strokeStyle = "rgba(48,38,26,0.7)"; ctx.lineWidth = 1.2;
  for (let i = 0; i < 10; i++) {
    const p = facePoly[(rnd() * P) | 0];
    let x = p[0] * 0.92 + 128 * 0.08, y = p[1] * 0.92 + 128 * 0.08;
    let a = Math.atan2(128 - y, 128 - x);
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let j = 0; j < 6; j++) { a += R(-0.7, 0.7); x += Math.cos(a) * R(3, 7); y += Math.sin(a) * R(3, 7); ctx.lineTo(x, y); }
    ctx.stroke();
  }
  // dirt: the bottom edge lay on the ground
  ctx.globalCompositeOperation = "multiply";
  const gb = ctx.createLinearGradient(0, fy(0.045), 0, fy(-0.004));
  gb.addColorStop(0, "rgba(255,255,255,0)");
  gb.addColorStop(0.6, "rgba(120,100,76,0.45)");
  gb.addColorStop(1, "rgba(52,40,30,0.85)");
  ctx.fillStyle = gb; ctx.fillRect(0, fy(0.045), 256, fy(-0.004) - fy(0.045));
  ctx.globalCompositeOperation = "source-over";
  for (let i = 0; i < 320; i++) {
    const y = fy(R(-0.002, 0.032) ** 1.0), x = R(fx(-0.05), fx(0.05));
    speck(x, y, R(0.5, 1.6), rnd() < 0.7 ? "46,38,30" : "172,160,132", R(0.5, 0.85));
  }
  ctx.restore();

  // ---------- crust strip (bottom 512 x 256) ----------
  ctx.save();
  ctx.beginPath(); ctx.rect(0, STRIP_Y0, 512, STRIP_H); ctx.clip();
  const sg = ctx.createLinearGradient(0, 0, 512, 0);
  const stops = [[0, "#5a3d20"], [2, "#6e4825"], [3.5, "#7c5128"], [5, "#8c5f2e"], [7, "#9c7036"], [8, "#a1763a"], [9, "#9c7036"], [11, "#865b2c"], [12.5, "#7c5128"], [14, "#6e4825"], [15.99, "#5a3d20"]];
  for (const [i, c] of stops) sg.addColorStop(Math.min(1, uAtIdx(i)), c);
  sg.addColorStop(1, "#5a4126");
  ctx.fillStyle = sg; ctx.fillRect(0, STRIP_Y0, 512, STRIP_H);
  // blotchy baking variation, dull dust and flour
  for (let i = 0; i < 70; i++) {
    const c = ["60,34,14", "190,146,78", "150,112,64", "110,64,28", "206,172,108", "132,92,50"][(rnd() * 6) | 0];
    dab(R(0, 512), R(STRIP_Y0, 512), R(14, 40), c, R(0.12, 0.28));
  }
  for (let i = 0; i < 26; i++) dab(U[5 + ((rnd() * 7) | 0)] * 512 + R(-20, 20), R(STRIP_Y0, 512), R(8, 22), "206,170,102", R(0.2, 0.34));
  // grain: pores and flecks
  for (let i = 0; i < 1800; i++) speck(R(0, 512), R(STRIP_Y0, 512), R(0.5, 2.2), "44,28,14", R(0.25, 0.6));
  for (let i = 0; i < 1100; i++) speck(R(0, 512), R(STRIP_Y0, 512), R(0.5, 1.8), "214,176,104", R(0.25, 0.55));
  for (let i = 0; i < 160; i++) speck(R(0, 512), R(STRIP_Y0, 512), R(1.5, 3.2), "160,146,118", R(0.15, 0.3)); // flour pits

  // slice lines, broken and wavering, across the sliced part
  for (let k = 1; k <= 6; k++) {
    const s = 0.015 * k, y0 = pyOfS(s);
    let x = 0;
    while (x < 512) {
      const seg = R(30, 120), gap = R(0, 1) < 0.25 ? R(6, 20) : 0;
      ctx.lineCap = "round";
      ctx.strokeStyle = `rgba(30,20,10,${R(0.4, 0.7)})`; ctx.lineWidth = R(1.2, 2.2);
      ctx.beginPath(); ctx.moveTo(x, y0 + R(-1, 1));
      for (let t = 0; t <= seg; t += 8) ctx.lineTo(x + t, y0 + R(-1.2, 1.2));
      ctx.stroke();
      ctx.strokeStyle = "rgba(176,146,98,0.35)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, y0 + 2.2); ctx.lineTo(x + seg, y0 + 2.2); ctx.stroke();
      x += seg + gap;
    }
  }

  // cracks in the dull crust, mostly over the dome
  const crack = (x, y, a, len, w) => {
    const pts = [[x, y]];
    for (let t = 0; t < len; t += R(5, 10)) { a += R(-0.6, 0.6); x += Math.cos(a) * R(5, 10); y += Math.sin(a) * R(5, 10); pts.push([x, y]); }
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(28,18,10,0.62)"; ctx.lineWidth = w;
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
    ctx.strokeStyle = "rgba(168,142,98,0.55)"; ctx.lineWidth = w * 0.35;
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0] + 1, p[1] + 1) : ctx.moveTo(p[0] + 1, p[1] + 1))); ctx.stroke();
    return pts;
  };
  for (let i = 0; i < 9; i++) {
    const x = U[6] * 512 + R(0, (U[11] - U[6]) * 512), y = pyOfS(R(0.01, 0.17));
    const pts = crack(x, y, R(0, 6.28), R(26, 70), R(1.2, 2.2));
    if (rnd() < 0.5) { const q = pts[(rnd() * pts.length) | 0]; crack(q[0], q[1], R(0, 6.28), R(14, 40), 1.4); }
  }
  for (let i = 0; i < 5; i++) crack(R(0, 512), pyOfS(R(0.01, 0.15)), R(0, 6.28), R(20, 50), 1.5);

  // browning and drying: darker, flaking crust near the front edge and the bite
  ctx.globalCompositeOperation = "multiply";
  for (let i = 0; i < 30; i++) dab(R(0, 512), pyOfS(R(0, 0.014)), R(10, 22), "150,118,80", 0.35);
  ctx.globalCompositeOperation = "source-over";

  // the bite: crumb shows, torn, dry, dark at its edge
  {
    const x0 = uAtIdx(9.0) * 512, x1 = uAtIdx(13.0) * 512, y1 = pyOfS(sK[2] * 0.55);
    ctx.fillStyle = "rgb(138,114,80)";
    ctx.beginPath(); ctx.moveTo(x0, STRIP_Y0);
    for (let x = x0; x <= x1; x += 6) ctx.lineTo(x, pyOfS(R(0.020, 0.036)) + (Math.sin((x - x0) * 0.35) * 3.5));
    ctx.lineTo(x1, STRIP_Y0); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 160; i++) speck(R(x0, x1), R(STRIP_Y0, y1), R(0.5, 1.6), "72,56,38", R(0.3, 0.6));
    for (let i = 0; i < 90; i++) speck(R(x0, x1), R(STRIP_Y0, y1), R(0.5, 1.4), "196,180,146", R(0.3, 0.6));
    ctx.strokeStyle = "rgba(58,40,24,0.8)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x0, pyOfS(0.026));
    for (let x = x0; x <= x1; x += 6) ctx.lineTo(x, pyOfS(R(0.022, 0.036)) + Math.sin((x - x0) * 0.35) * 3.5);
    ctx.stroke();
    // tooth marks
    ctx.strokeStyle = "rgba(60,44,28,0.7)"; ctx.lineWidth = 1.3;
    for (let i = 0; i < 7; i++) { const x = R(x0, x1); ctx.beginPath(); ctx.arc(x, STRIP_Y0 + R(4, 12), R(3, 6), 0.2, 2.9); ctx.stroke(); }
  }

  // mould colonies on the crust: [point index, s, radius px]
  const crustCol = [
    [8.0 + 1.3, 0.040, 0.010 * 1350], [7.1, 0.095, 0.010 * 1350], [9.6, 0.140, 0.009 * 1350],
    [3.6, 0.050, 0.007 * 1350], [4.5, 0.110, 0.005 * 1350], [13.2, 0.075, 0.006 * 1350],
    [12.4, 0.135, 0.005 * 1350], [10.4, 0.045, 0.006 * 1350], [2.2, 0.060, 0.005 * 1350], [14.4, 0.052, 0.005 * 1350],
    [6.2, 0.165, 0.006 * 1350], [11.6, 0.170, 0.005 * 1350],
  ];
  // the top bump takes its position from the geometry
  const tb = bumps[2];
  crustCol[0] = [null, null, tb.pr, tb.px, tb.py];
  for (const c of crustCol) {
    const x = c[3] !== undefined ? c[3] : uAtIdx(c[0]) * 512;
    const y = c[4] !== undefined ? c[4] : pyOfS(c[1]);
    colony(x, y, c[2]);
  }
  for (let i = 0; i < 220; i++) {
    const a = crustCol[(rnd() * crustCol.length) | 0];
    const x0 = a[3] !== undefined ? a[3] : uAtIdx(a[0]) * 512, y0 = a[4] !== undefined ? a[4] : pyOfS(a[1]);
    const ang = R(0, 6.283), rr = a[2] * R(1.1, 2.3);
    speck(x0 + Math.cos(ang) * rr, y0 + Math.sin(ang) * rr, R(0.5, 1.3), rnd() < 0.55 ? "226,230,218" : "66,94,86", 0.6);
  }

  // dirt: the underside and low edges, a dark wet line where it lay
  ctx.globalCompositeOperation = "multiply";
  const bandEdges = (cx, dir) => {
    const g = ctx.createLinearGradient(cx, 0, cx + dir * 96, 0);
    g.addColorStop(0, "rgba(54,34,20,0.9)");
    g.addColorStop(0.55, "rgba(88,58,34,0.6)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(dir > 0 ? cx : cx - 96, STRIP_Y0, 96, STRIP_H);
  };
  bandEdges(0, 1); bandEdges(512, -1);
  ctx.globalCompositeOperation = "source-over";
  for (let i = 0; i < 500; i++) {
    const side = rnd() < 0.5;
    const x = side ? R(0, 100) ** 1 : 512 - R(0, 100);
    speck(x, R(STRIP_Y0, 512), R(0.5, 1.8), rnd() < 0.7 ? "34,26,20" : "170,156,126", R(0.5, 0.85));
  }
  // wet line along the lower side edges
  ctx.strokeStyle = "rgba(24,18,14,0.5)"; ctx.lineWidth = 4;
  for (const xx of [uAtIdx(2.2) * 512, uAtIdx(13.8) * 512]) {
    ctx.beginPath(); ctx.moveTo(xx, STRIP_Y0);
    for (let y = STRIP_Y0; y <= 512; y += 8) ctx.lineTo(xx + R(-3, 3), y);
    ctx.stroke();
  }
  // the heel's cap: soften the dirt wedge so the dome closes in one tone
  {
    const y0 = pyOfS(sK[sK.length - 1]) - 2;
    const gc = ctx.createLinearGradient(0, y0, 0, 512);
    gc.addColorStop(0, "rgba(110,76,42,0)"); gc.addColorStop(0.35, "rgba(110,76,42,0.8)"); gc.addColorStop(1, "rgba(110,76,42,1)");
    ctx.fillStyle = gc; ctx.fillRect(0, y0, 512, 512 - y0);
    for (let i = 0; i < 160; i++) speck(R(0, 512), R(y0 + 6, 512), R(0.5, 1.8), rnd() < 0.6 ? "44,30,18" : "176,160,128", R(0.3, 0.6));
    for (let i = 0; i < 6; i++) dab(R(0, 512), R(y0 + 6, 512), R(14, 26), "40,28,18", 0.25);
  }
  // fine dust all over, dulling it
  ctx.globalCompositeOperation = "source-over";
  for (let i = 0; i < 700; i++) speck(R(0, 512), R(STRIP_Y0, 512), R(0.4, 1.1), "206,180,128", R(0.15, 0.3));
  ctx.restore();

  // unused top-right quadrant: neutral crumb so any stray lookup is not a hole
  ctx.fillStyle = "#6e5636"; ctx.fillRect(256, 0, 256, 256);
  for (let i = 0; i < 600; i++) speck(R(256, 512), R(0, 256), R(0.5, 2), "44,28,14", 0.4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  const g = new THREE.Group();
  g.add(mesh);
  return g;
}
