import * as THREE from "three";

// Half an eggshell, lying on its side, cracked jagged, crushed on the top.
// One cup: an outer skin and an inner skin a hair apart, joined by a thin rim.
// 9 columns. Triangles: outer 45 + inner 27 + rim 18 = 90.

function rngMaker(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

const W = 128;

// Atlas: rows 0..61 outer (pole at 1, rim at 61), rows 62..66 chalky broken edge,
// rows 67..127 inner (rim at 67, pole at 126).
function paintTexture() {
  const cv = makeCanvas(W, W);
  const ctx = cv.getContext("2d");
  const rnd = rngMaker(4417);
  const pick = (a) => a[Math.floor(rnd() * a.length)];

  // Draw something three times so it wraps round the seam.
  const wrap = (fn) => {
    for (const dx of [-W, 0, W]) fn(dx);
  };
  const hexA = (col, a) => {
    const n = parseInt(col.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  };
  const dab = (x, y, r, col, al) => {
    wrap((dx) => {
      if (r < 3.2) {
        // small soft dab: a filled disc with a fainter halo
        ctx.fillStyle = hexA(col, al * 0.35);
        ctx.beginPath();
        ctx.arc(x + dx, y, r + 0.9, 0, 6.283);
        ctx.fill();
        ctx.fillStyle = hexA(col, al);
        ctx.beginPath();
        ctx.arc(x + dx, y, r * 0.75, 0, 6.283);
        ctx.fill();
        return;
      }
      const g = ctx.createRadialGradient(x + dx, y, r * 0.1, x + dx, y, r);
      g.addColorStop(0, hexA(col, al));
      g.addColorStop(0.55, hexA(col, al * 0.7));
      g.addColorStop(1, hexA(col, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x + dx - r, y - r, r * 2, r * 2);
    });
  };
  const dot = (x, y, s, col, al) => {
    wrap((dx) => {
      ctx.globalAlpha = al;
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(x + dx), Math.round(y), s, Math.max(1, s - (rnd() < 0.4 ? 1 : 0)));
    });
    ctx.globalAlpha = 1;
  };
  const walk = (x, y, len, col, al, wdt, bias) => {
    wrap((dx) => {
      ctx.globalAlpha = al;
      ctx.strokeStyle = col;
      ctx.lineWidth = wdt;
      ctx.beginPath();
      let cx = x + dx;
      let cy = y;
      ctx.moveTo(cx, cy);
      let ang = bias + (rnd() - 0.5) * 1.2;
      for (let i = 0; i < len; i++) {
        ang += (rnd() - 0.5) * 1.3;
        cx += Math.cos(ang) * 2;
        cy += Math.sin(ang) * 2;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  };
  const mould = (x, y, n, spread) => {
    const cols = ["#d9dcc9", "#8a9674", "#6c8a7e", "#2a2a24", "#a9b49a", "#6f8f6a"];
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283;
      const d = Math.pow(rnd(), 0.7) * spread;
      const c = pick(cols);
      dab(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, 0.8 + rnd() * 1.8, c, 0.5 + rnd() * 0.35);
    }
  };

  const clipRows = (y0, y1) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y0, W, y1 - y0);
    ctx.clip();
  };

  // ---------- OUTER (rows 0..62) ----------
  clipRows(0, 62);
  ctx.fillStyle = "#b98d52";
  ctx.fillRect(0, 0, W, 62);
  for (let i = 0; i < 16; i++) {
    dab(rnd() * W, rnd() * 62, 10 + rnd() * 14, pick(["#8a5f33", "#c9a062", "#6e4827", "#d3ab6c", "#7f552e", "#aa7a3a"]), 0.55);
  }
  // dust and smears all over: nothing is clean
  for (let i = 0; i < 18; i++) dab(rnd() * W, rnd() * 62, 5 + rnd() * 7, pick(["#4e3926", "#74603f", "#3c2c1c"]), 0.2);
  // fine grain, pores, fibres
  for (let i = 0; i < 650; i++) {
    const light = rnd() < 0.45;
    dot(rnd() * W, rnd() * 62, 1 + (rnd() < 0.2 ? 1 : 0), light ? "#dec28a" : "#6a4a2a", 0.18 + rnd() * 0.25);
  }
  // brown speckles
  for (let i = 0; i < 230; i++) {
    const s = 1 + (rnd() < 0.35 ? 1 : 0) + (rnd() < 0.1 ? 1 : 0);
    dot(rnd() * W, rnd() * 62, s, pick(["#5b4128", "#6a4a2c", "#3a2c1c", "#7a5832"]), 0.6 + rnd() * 0.3);
  }
  // pale chalk bloom spots
  for (let i = 0; i < 22; i++) dot(rnd() * W, rnd() * 62, 1, "#e0c690", 0.45);
  // crazing: fine hairline cracks
  for (let i = 0; i < 22; i++) walk(rnd() * W, 4 + rnd() * 54, 4 + Math.floor(rnd() * 8), "#3e2f1e", 0.32, 0.7, rnd() * 6.28);
  // fracture lines radiating from the dent (u 0.75 -> x 96)
  for (let i = 0; i < 6; i++) {
    walk(94 + (rnd() - 0.5) * 12, 56, 12 + Math.floor(rnd() * 8), "#2b2016", 0.7, 0.9, -1.57);
    walk(94 + (rnd() - 0.5) * 12, 56, 10, "#e0d5b0", 0.35, 0.6, -1.57);
  }
  // dented patch: paler, dry, flaking
  dab(96, 44, 15, "#d8bc84", 0.5);
  for (let i = 0; i < 40; i++) dot(96 + (rnd() - 0.5) * 24, 32 + rnd() * 28, 1, "#d8ccaa", 0.4);
  // brown stain drips from the rim
  for (let i = 0; i < 10; i++) {
    const x = rnd() * W;
    walk(x, 50, 6, "#5a4326", 0.28, 1.6, 1.57);
  }
  // dirt on the side it lies on (u 0.25 -> x 32)
  for (let i = 0; i < 9; i++) dab(32 + (rnd() - 0.5) * 22, 12 + rnd() * 46, 12 + rnd() * 10, "#4a3622", 0.3);
  dab(32, 30, 12, "#2a2118", 0.45);
  // wet dark line where it lay
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = "#231b13";
  ctx.fillRect(28, 6, 8, 52);
  ctx.globalAlpha = 1;
  for (let i = 0; i < 160; i++) {
    const x = 32 + (rnd() + rnd() - 1) * 22;
    dot(x, rnd() * 60, 1 + (rnd() < 0.25 ? 1 : 0), pick(["#2c241a", "#6b5e48", "#4a4033", "#8b7e66"]), 0.65);
  }
  // low edge grime around the rim, grime at the pole
  const eg = ctx.createLinearGradient(0, 40, 0, 62);
  eg.addColorStop(0, "rgba(60,46,30,0)");
  eg.addColorStop(1, "rgba(70,46,24,0.34)");
  ctx.fillStyle = eg;
  ctx.fillRect(0, 40, W, 22);
  const pg = ctx.createLinearGradient(0, 0, 0, 12);
  pg.addColorStop(0, "rgba(40,30,20,0.5)");
  pg.addColorStop(1, "rgba(40,30,20,0)");
  ctx.fillStyle = pg;
  ctx.fillRect(0, 0, W, 12);
  // mould, growing from the dirty side and the pole
  mould(36, 40, 34, 14);
  mould(14, 14, 16, 8);
  mould(52, 22, 12, 6);
  mould(120, 48, 10, 6);
  mould(30, 6, 14, 10);
  ctx.restore();

  // ---------- INNER (rows 62..128) ----------
  clipRows(62, 128);
  ctx.fillStyle = "#d6c496";
  ctx.fillRect(0, 62, W, 66);
  for (let i = 0; i < 16; i++) {
    dab(rnd() * W, 67 + rnd() * 60, 10 + rnd() * 14, pick(["#c2aa72", "#e2d3a8", "#b89c60", "#cfba86", "#a88c54"]), 0.4);
  }
  // dried yolk stain pooled along the bottom (x 32), up from the pole
  dab(32, 108, 26, "#cf9526", 0.62);
  dab(30, 112, 18, "#b2661a", 0.65);
  dab(34, 118, 12, "#7c4812", 0.55);
  dab(34, 94, 14, "#d2a030", 0.45);
  dab(18, 104, 11, "#c88a26", 0.45);
  dab(48, 100, 12, "#c88a26", 0.45);
  // tide line: dark wobbly ring round the stain
  for (let i = 0; i < 7; i++) walk(8 + i * 8, 92 + (rnd() - 0.5) * 6, 6, "#5e4018", 0.45, 1.1, 0);
  for (let i = 0; i < 6; i++) walk(8 + i * 9, 122 + (rnd() - 0.5) * 3, 6, "#4a3212", 0.4, 1, 0);
  // membrane flakes, pale and peeling
  for (let i = 0; i < 16; i++) {
    const x = rnd() * W;
    const y = 70 + rnd() * 56;
    dab(x, y, 4 + rnd() * 6, "#e6d8b0", 0.45);
    walk(x - 4, y, 4, "#6d5a38", 0.35, 0.7, rnd() * 3);
  }
  // fine grain, speckle
  for (let i = 0; i < 650; i++) {
    const light = rnd() < 0.5;
    dot(rnd() * W, 67 + rnd() * 60, 1 + (rnd() < 0.2 ? 1 : 0), light ? "#e0d5b2" : "#7a5a30", 0.2 + rnd() * 0.3);
  }
  for (let i = 0; i < 80; i++) dot(rnd() * W, 67 + rnd() * 60, 1, pick(["#4a3a22", "#6a4a24", "#2e2416"]), 0.6);
  // hairline cracks
  for (let i = 0; i < 18; i++) walk(rnd() * W, 70 + rnd() * 54, 4 + Math.floor(rnd() * 7), "#4a3920", 0.35, 0.7, rnd() * 6.28);
  // dirt near the rim, dust on the far side
  const ig = ctx.createLinearGradient(0, 67, 0, 84);
  ig.addColorStop(0, "rgba(50,38,24,0.5)");
  ig.addColorStop(1, "rgba(50,38,24,0)");
  ctx.fillStyle = ig;
  ctx.fillRect(0, 67, W, 18);
  for (let i = 0; i < 80; i++) {
    dot(rnd() * W, 67 + rnd() * 24, 1 + (rnd() < 0.3 ? 1 : 0), pick(["#3a2f22", "#6b5e48", "#8b7e66"]), 0.6);
  }
  // mould in the stain and by the dirt
  mould(30, 104, 22, 15);
  mould(46, 118, 10, 6);
  mould(96, 76, 12, 7);
  mould(10, 80, 8, 5);
  ctx.restore();

  // ---------- broken edge: chalky band across rows 62..66 ----------
  ctx.fillStyle = "#a48a5e";
  ctx.fillRect(0, 62, W, 5);
  for (let i = 0; i < 90; i++) {
    dot(rnd() * W, 62 + rnd() * 5, 1, pick(["#7a6a48", "#c9bd9a", "#5e5038", "#a89a76"]), 0.7);
  }
  // dirt in the broken edge
  for (let i = 0; i < 30; i++) dot(rnd() * W, 62 + rnd() * 5, 1, "#3a2f22", 0.6);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const N = 9;
  const T = 0.9; // wall: outer and inner skins a hair apart

  // Profile along the shell, pole to rim (y up the axis, radius out), millimetres
  const ys = [0, 7, 19, 36];
  const rs = [0, 13.8, 22.5, 20.5];
  const sS = [0, 0.32, 0.64, 1];
  const sz = 0.97; // slightly squashed across the front

  const lump = [1.0, 0.97, 1.04, 1.0, 0.95, 1.02, 1.0, 0.97, 1.01];
  const rimH = [38, 29, 34, 25, 36.5, 30, 21, 24.5, 33];
  const rimM = [1.0, 0.93, 1.0, 0.9, 0.97, 0.88, 0.8, 0.78, 0.92];
  const jit = [0, 0.14, -0.1, 0.16, -0.12, 0.1, -0.16, 0.12, -0.08]; // column angle jitter, rim

  // crush on the top side (local -z, columns 6 and 7)
  const crush1 = { 5: 0.98, 6: 0.9, 7: 0.9, 8: 0.97 };
  const crush2 = { 5: 0.94, 6: 0.8, 7: 0.78, 8: 0.92 };

  const outer = [];
  for (let i = 1; i <= 3; i++) {
    const row = [];
    for (let j = 0; j < N; j++) {
      let r = rs[i] * lump[j];
      let y = ys[i];
      if (i === 1) r *= crush1[j] ?? 1;
      if (i === 2) {
        r *= crush2[j] ?? 1;
        if (j === 6 || j === 7) y -= 1.4;
      }
      if (i === 3) {
        y = rimH[j];
        r = rs[3] * rimM[j];
      }
      row.push({ y, r, a: ((j + (i === 3 ? jit[j] : 0)) / N) * Math.PI * 2 });
    }
    outer.push(row);
  }
  // inner skin: pole, a mid ring between ring 1 and 2 (bulge), the rim
  const mid = [];
  for (let j = 0; j < N; j++) {
    const a = outer[0][j], b = outer[1][j];
    const t = 0.42;
    mid.push({ y: a.y + (b.y - a.y) * t, r: (a.r + (b.r - a.r) * t) * 1.06, a: a.a });
  }

  const pos = [];
  const uv = [];
  const idx = [];
  const pt = (r, y, a) => [r * Math.cos(a), y, r * sz * Math.sin(a)];
  const vOuter = (s) => 1 - (1 + s * 60) / 128;
  const vInner = (s) => 1 - (126 - s * 59) / 128;
  const push = (p, u, v) => {
    pos.push(p[0], p[1], p[2]);
    uv.push(u, v);
    return pos.length / 3 - 1;
  };
  const ang = (q, j) => (j === N ? q[0].a + Math.PI * 2 : q[j].a);

  // ---- outer skin ----
  const oStart = 0;
  const oPole = [];
  for (let j = 0; j < N; j++) oPole.push(push([0, 0, 0], (j + 0.5) / N, vOuter(0)));
  const oRing = [];
  for (let i = 0; i < 3; i++) {
    const row = [];
    for (let j = 0; j <= N; j++) {
      const q = outer[i][j % N];
      row.push(push(pt(q.r, q.y, ang(outer[i], j)), j / N, vOuter(sS[i + 1])));
    }
    oRing.push(row);
  }
  for (let j = 0; j < N; j++) idx.push(oPole[j], oRing[0][j], oRing[0][j + 1]);
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < N; j++) {
      const A = oRing[i][j], B = oRing[i][j + 1], C = oRing[i + 1][j + 1], D = oRing[i + 1][j];
      if ((i + j) % 2 === 0) idx.push(A, D, C, A, C, B);
      else idx.push(A, D, B, B, D, C);
    }
  }
  const oEnd = pos.length / 3;

  // ---- inner skin, T inside ----
  const iStart = oEnd;
  const iPole = [];
  for (let j = 0; j < N; j++) iPole.push(push([0, T * 1.1, 0], (j + 0.5) / N, vInner(0)));
  const innerRings = [mid, outer[2]];
  const iS = [0.3, 1];
  const iRing = [];
  const innerRim = [];
  for (let i = 0; i < 2; i++) {
    const row = [];
    for (let j = 0; j <= N; j++) {
      const q = innerRings[i][j % N];
      const ri = Math.max(0.5, q.r - T);
      const yi = i === 1 ? q.y : q.y + T * 0.35;
      const a = ang(innerRings[i], j);
      if (i === 1) innerRim.push([ri, yi, a]);
      row.push(push(pt(ri, yi, a), j / N, vInner(iS[i])));
    }
    iRing.push(row);
  }
  for (let j = 0; j < N; j++) idx.push(iPole[j], iRing[0][j + 1], iRing[0][j]);
  for (let j = 0; j < N; j++) {
    const A = iRing[0][j], B = iRing[0][j + 1], C = iRing[1][j + 1], D = iRing[1][j];
    if (j % 2 === 0) idx.push(A, C, D, A, B, C);
    else idx.push(A, B, D, B, C, D);
  }
  const iEnd = pos.length / 3;

  // ---- rim band: the shell's broken edge, its own vertices ----
  const rimV = 1 - 64.5 / 128;
  const rO = [], rI = [];
  for (let j = 0; j <= N; j++) {
    const q = outer[2][j % N];
    rO.push(push(pt(q.r, q.y, ang(outer[2], j)), j / N, rimV));
  }
  for (let j = 0; j <= N; j++) {
    const q = innerRim[j];
    rI.push(push(pt(q[0], q[1], q[2]), j / N, rimV));
  }
  for (let j = 0; j < N; j++) {
    idx.push(rO[j], rI[j + 1], rO[j + 1]);
    idx.push(rO[j], rI[j], rI[j + 1]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  // weld normals at the seam and pole inside each skin, for smooth shading
  const weld = (a, b) => {
    const nrm = geo.attributes.normal;
    const p = geo.attributes.position;
    const q = (v) => String(Math.round(v * 100) / 100 + 0);
    const groups = new Map();
    for (let k = a; k < b; k++) {
      const key = q(p.getX(k)) + "," + q(p.getY(k)) + "," + q(p.getZ(k));
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(k);
    }
    for (const list of groups.values()) {
      const v = new THREE.Vector3();
      for (const k of list) v.add(new THREE.Vector3(nrm.getX(k), nrm.getY(k), nrm.getZ(k)));
      v.normalize();
      for (const k of list) nrm.setXYZ(k, v.x, v.y, v.z);
    }
  };
  weld(oStart, oEnd);
  weld(iStart, iEnd);

  // lie it on its side: the mouth faces front and a little up
  geo.rotateX((76 * Math.PI) / 180);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  geo.scale(0.00104, 0.00104, 0.00104); // modelled in millimetres, delivered in metres
  geo.computeBoundingBox();

  const mat = new THREE.MeshStandardMaterial({
    map: paintTexture(),
    roughness: 1.0,
    metalness: 0,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "eggshell";
  const g = new THREE.Group();
  g.name = "eggshell";
  g.add(mesh);
  return g;
}
