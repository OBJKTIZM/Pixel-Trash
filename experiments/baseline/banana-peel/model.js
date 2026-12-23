import * as THREE from "three";

// Banana peel, baseline: the detailed model's four strips and stalk with far fewer corners.
// Built in millimetres, scaled to metres at the end. The first two thirds of this file (shape and painting)
// are copied from the detailed model, which the baseline samples for its corners, normals and texture places.

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const TEX = 512;

// ---------- atlas layout (pixels) ----------
const CELL_W = 120, CELL_H = 196;
const outerCell = (k) => ({ x: 2 + k * 124, y: 2, w: CELL_W, h: CELL_H });
const innerCell = (k) => ({ x: 2 + k * 124, y: 202, w: CELL_W, h: CELL_H });
const STALK = { x: 2, y: 404, w: 300, h: 104 };
const CAP = { x: 312, y: 404, w: 90, h: 90 };
const uvOf = (cell, s, t) => [(cell.x + s * cell.w) / TEX, 1 - (cell.y + t * cell.h) / TEX];

// ---------- strips ----------
const STRIPS = [
  { a: -32, L: 122, wr: 14, wm: 27, wv: 0.14, wph: 0.5, flip: true, curl: 9, curlLat: -8, bow: -7, wig: 6, roll: 0.35, rootH: 15, tg: 0.36, depth: 9,
    rings: [0, 0.2, 0.45, 0.7, 0.9, 0.98], bumps: [{ i: 2, j: 1, h: 2.4 }], seed: 11 },
  { a: -9, L: 176, wr: 15, wm: 30, wv: 0.16, wph: 2.1, curl: 9, curlLat: 7, bow: 6, wig: -8, roll: -0.3, hump: 3, rootH: 17, tg: 0.30, depth: 10,
    rings: [0, 0.18, 0.42, 0.68, 0.9, 0.98], bumps: [{ i: 1, j: 2, h: 2.0 }, { i: 3, j: 1, h: 1.8 }], seed: 23 },
  { a: 14, L: 150, wr: 14, wm: 24, wv: 0.2, wph: 4.0, flip: true, curl: 10, curlLat: 5, bow: -6, wig: 7, roll: 0.3, rootH: 16, tg: 0.34, depth: 9.5,
    rings: [0, 0.2, 0.45, 0.7, 0.9, 0.98], bumps: [{ i: 2, j: 2, h: 2.2 }], seed: 37 },
  { a: 33, L: 104, wr: 13, wm: 22, wv: 0.12, wph: 1.2, curl: 6, curlLat: 4, bow: 6, wig: -5, roll: 0.25, rootH: 14, tg: 0.38, depth: 8.5, ragged: true,
    rings: [0, 0.25, 0.55, 0.82, 1.0], bumps: [{ i: 1, j: 1, h: 2.0 }], seed: 49 },
];
const U = [-1, -0.5, 0.5, 1];

function spineAt(c, t) {
  const rad = 7 + c.L * t;
  const h = (c.hump || 0) * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.2) / 0.6))) + c.rootH * Math.pow(Math.max(0, 1 - t / c.tg), 2) + c.curl * Math.pow(Math.max(0, (t - 0.55) / 0.45), 2);
  const lat = c.bow * Math.sin(Math.PI * Math.min(1, t)) + (c.wig || 0) * Math.sin(2 * Math.PI * t * 0.9) + c.curlLat * Math.pow(Math.max(0, (t - 0.55) / 0.45), 2);
  const ar = (c.a * Math.PI) / 180;
  const D = new THREE.Vector3(Math.cos(ar), 0, Math.sin(ar));
  const S0 = new THREE.Vector3(-Math.sin(ar), 0, Math.cos(ar));
  return new THREE.Vector3().addScaledVector(D, rad).addScaledVector(S0, lat).setY(h);
}
const widthAt = (c, t) => {
  const base = lerp(c.wr, c.wm, sm(0, 0.5, t)) * (1 + c.wv * Math.sin(5 * t + c.wph));
  if (c.ragged) return base * (1 - 0.15 * sm(0.6, 1, t));
  const x = Math.max(0, (t - 0.6) / 0.4);
  return base * Math.sqrt(Math.max(0.02, 1 - x * x));
};
const depthAt = (c, t) => c.depth * (1 - 0.4 * sm(0, 0.5, t)) + 4 * sm(0.7, 1, t);

// ---------- geometry ----------
function buildDetailed() {
  const pos = [], uv = [];
  const grids = []; // per strip: rows of corner numbers on each skin, the tip, and each ring's frame
  const idxOuter = [], idxDry = [];
  const V = (x, y, z, uvp) => { pos.push(x, y, z); uv.push(uvp[0], uvp[1]); return pos.length / 3 - 1; };
  const bumpSpots = []; // for painting: {strip, s, t}

  STRIPS.forEach((c, k) => {
    const r = mulberry32(c.seed);
    const frames = [];
    const outer = [], inner = [];
    c.rings.forEach((t, i) => {
      const P = spineAt(c, t);
      const T = spineAt(c, Math.min(1, t + 0.01)).sub(spineAt(c, Math.max(0, t - 0.01))).normalize();
      const S = new THREE.Vector3(-T.z, 0, T.x).normalize();
      const N = new THREE.Vector3().crossVectors(S, T).normalize();
      { // roll: the trough twists a little along the strip
        const ang = (c.roll || 0) * Math.sin(Math.PI * t * 0.9) + (c.roll || 0) * 0.6 * t;
        const S2 = S.clone().multiplyScalar(Math.cos(ang)).addScaledVector(N, Math.sin(ang));
        const N2 = N.clone().multiplyScalar(Math.cos(ang)).addScaledVector(S, -Math.sin(ang));
        S.copy(S2); N.copy(N2);
      }
      if (c.flip) { S.negate(); N.negate(); }
      const w = widthAt(c, t), d = depthAt(c, t);
      const thk = 1.5 - 0.7 * t;
      const rowO = [], rowI = [];
      U.forEach((u, j) => {
        const jit = (i === 0) ? 0 : 0.7;
        let tOff = 0;
        if (c.ragged && i === c.rings.length - 1) tOff = [-9, 5, -3, 8][j];
        const lateral = u * w / 2 + (r() - 0.5) * jit * 2;
        const up = (c.flip ? d * u * u - d : d * u * u) + (r() - 0.5) * jit * 2 + (Math.abs(u) === 1 && i > 1 ? (r() - 0.3) * 3.2 : 0);
        const o = P.clone().addScaledVector(S, lateral).addScaledVector(N, up).addScaledVector(T, tOff);
        const tn = Math.min(1, t + tOff / c.L);
        const sN = 0.04 + 0.92 * (u + 1) / 2;
        let lift = 0;
        const b = (c.bumps || []).find((q) => q.i === i && q.j === j);
        if (b) { lift = b.h; bumpSpots.push({ k, s: sN, t: tn }); }
        const ip = o.clone().addScaledVector(N, thk + lift);
        rowO.push(V(o.x, o.y, o.z, uvOf(outerCell(k), sN, tn)));
        rowI.push(V(ip.x, ip.y, ip.z, uvOf(innerCell(k), sN, tn)));
      });
      outer.push(rowO); inner.push(rowI);
      frames.push({ P, T, N, S, t });
    });
    // quads
    for (let i = 0; i < c.rings.length - 1; i++) {
      for (let j = 0; j < U.length - 1; j++) {
        const a = outer[i][j], b = outer[i][j + 1], cc = outer[i + 1][j], d = outer[i + 1][j + 1];
        idxOuter.push(a, cc, b, b, cc, d);
        const ia = inner[i][j], ib = inner[i][j + 1], ic = inner[i + 1][j], id = inner[i + 1][j + 1];
        idxDry.push(ia, ib, ic, ib, id, ic);
      }
    }
    const grid = { outer, inner, frames };
    grids.push(grid);
    // rounded tip
    if (!c.ragged) {
      const f = frames[frames.length - 1];
      const tip = spineAt(c, 1);
      tip.addScaledVector(f.N, 2.5);
      const to = V(tip.x, tip.y, tip.z, uvOf(outerCell(k), 0.5, 1));
      const ti = V(tip.x + f.N.x * 0.9, tip.y + f.N.y * 0.9, tip.z + f.N.z * 0.9, uvOf(innerCell(k), 0.5, 1));
      grid.tipO = to; grid.tipI = ti;
      const last = c.rings.length - 1;
      for (let j = 0; j < U.length - 1; j++) {
        idxOuter.push(outer[last][j], to, outer[last][j + 1]);
        idxDry.push(inner[last][j], inner[last][j + 1], ti);
      }
    }
  });

  // stalk: five-sided, leaning back, broken top
  const rings = [{ y: 3, r: 11.5 }, { y: 15, r: 8.8 }, { y: 34, r: 6.2 }];
  const topY = [34, 31.5, 35, 32, 33.5];
  const sr = mulberry32(5);
  const stalk = rings.map((rg, i) => {
    const row = [];
    for (let k = 0; k <= 5; k++) {
      const th = (2 * Math.PI * (k % 5)) / 5 + 0.3;
      const lean = -6 * (rg.y - 3) / 31;
      const y = i === 2 ? topY[k % 5] : rg.y;
      row.push(V(lean + Math.cos(th) * rg.r * (1 + (sr() - 0.5) * 0.02), y, Math.sin(th) * rg.r,
        [(STALK.x + (k / 5) * STALK.w) / TEX, 1 - (STALK.y + (1 - i / 2) * STALK.h) / TEX]));
    }
    return row;
  });
  const flipIfNeeded = (arr, a, b, c, hint) => {
    const pa = new THREE.Vector3(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]);
    const pb = new THREE.Vector3(pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]);
    const pc = new THREE.Vector3(pos[c * 3], pos[c * 3 + 1], pos[c * 3 + 2]);
    const n = new THREE.Vector3().crossVectors(pb.clone().sub(pa), pc.clone().sub(pa));
    const h = typeof hint === "function" ? hint(pa.add(pb).add(pc).multiplyScalar(1 / 3)) : hint;
    if (n.dot(h) < 0) arr.push(a, c, b); else arr.push(a, b, c);
  };
  for (let i = 0; i < 2; i++) for (let k = 0; k < 5; k++) {
    const a = stalk[i][k], b = stalk[i][k + 1], c = stalk[i + 1][k], d = stalk[i + 1][k + 1];
    const out = (p) => new THREE.Vector3(p.x - (-6 * (p.y - 3) / 31), 0, p.z);
    flipIfNeeded(idxDry, a, b, c, out); flipIfNeeded(idxDry, b, d, c, out);
  }
  // top cap (own corner vertices with cap uvs) and bottom cap
  const capV = [];
  for (let k = 0; k < 5; k++) {
    const th = (2 * Math.PI * k) / 5 + 0.3;
    const lean = -6;
    capV.push(V(lean + Math.cos(th) * 6.2, topY[k], Math.sin(th) * 6.2,
      [(CAP.x + (0.5 + 0.45 * Math.cos(th)) * CAP.w) / TEX, 1 - (CAP.y + (0.5 + 0.45 * Math.sin(th)) * CAP.h) / TEX]));
  }
  [[0, 1, 2], [0, 2, 3], [0, 3, 4]].forEach(([a, b, c]) => flipIfNeeded(idxDry, capV[a], capV[b], capV[c], new THREE.Vector3(0, 1, 0)));
  const botV = [];
  for (let k = 0; k < 5; k++) {
    const th = (2 * Math.PI * k) / 5 + 0.3;
    botV.push(V(Math.cos(th) * 11.5, 3, Math.sin(th) * 11.5, [(STALK.x + 150) / TEX, 1 - (STALK.y + STALK.h - 4) / TEX]));
  }
  [[0, 1, 2], [0, 2, 3], [0, 3, 4]].forEach(([a, b, c]) => flipIfNeeded(idxDry, botV[a], botV[b], botV[c], new THREE.Vector3(0, -1, 0)));

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex([...idxOuter, ...idxDry]);
  g.addGroup(0, idxOuter.length, 0);
  g.addGroup(idxOuter.length, idxDry.length, 1);
  g.computeVertexNormals();
  g.computeBoundingBox();
  const bb = g.boundingBox;
  const move = new THREE.Vector3(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  return { pos, uv, nor: g.attributes.normal.array, move, bumpSpots, grids, stalk, capV, botV };
}

// ---------- painting ----------
function makeCanvas(n) {
  if (typeof document !== "undefined") { const c = document.createElement("canvas"); c.width = n; c.height = n; return c; }
  return new OffscreenCanvas(n, n);
}
const rr = (r, a, b) => a + (b - a) * r();
const gauss = (r) => (r() + r() + r() - 1.5) / 1.5;

function dab(ctx, x, y, rad, rgb, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(0.55, `rgba(${rgb},${alpha * 0.45})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
}
const MOULD = ["232,236,226", "196,208,186", "140,152,128", "92,116,104", "16,16,14", "156,166,122"];
function mouldCluster(ctx, r, cx, cy, spread, count, big) {
  dab(ctx, cx, cy, spread * 1.1, "150,165,140", 0.1);
  for (let i = 0; i < count; i++) {
    const x = cx + gauss(r) * spread, y = cy + gauss(r) * spread;
    const col = MOULD[Math.floor(r() * MOULD.length)];
    dab(ctx, x, y, rr(r, 1.5, big ? 6 : 4), col, rr(r, 0.3, 0.65));
    if (r() < 0.4) dab(ctx, x + rr(r, -2, 2), y + rr(r, -2, 2), rr(r, 1, 2.2), "240,244,236", 0.7);
  }
}
function fibre(ctx, r, x, y, len, rgba, lw) {
  ctx.strokeStyle = rgba; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.moveTo(x, y);
  const steps = Math.max(2, Math.floor(len / 8));
  let cx = x;
  for (let i = 1; i <= steps; i++) { cx += (r() - 0.5) * 2.2; ctx.lineTo(cx, y + (len * i) / steps); }
  ctx.stroke();
}
function clipCell(ctx, c) { ctx.save(); ctx.beginPath(); ctx.rect(c.x, c.y, c.w, c.h); ctx.clip(); }

function shortFibre(ctx, r, x, y, len, rgba, lw) {
  const a = (r() - 0.5) * 1.2;
  ctx.strokeStyle = rgba; ctx.lineWidth = lw; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + Math.sin(a) * len * 0.5 + (r() - 0.5) * 4, y + len * 0.5, x + Math.sin(a) * len, y + Math.cos(a) * len);
  ctx.stroke();
}
function dot(ctx, r, x, y, s, rgba) { ctx.fillStyle = rgba; ctx.beginPath(); ctx.arc(x, y, s, 0, 6.3); ctx.fill(); }

function paintOuter(ctx, c, k) {
  const r = mulberry32(100 + k * 7);
  clipCell(ctx, c);
  let g = ctx.createLinearGradient(c.x, 0, c.x + c.w, 0);
  g.addColorStop(0, "#26140a"); g.addColorStop(0.5, "#42270f"); g.addColorStop(1, "#26140a");
  ctx.fillStyle = g; ctx.fillRect(c.x, c.y, c.w, c.h);
  // warm and dark soft clouds
  for (let i = 0; i < 55; i++) dab(ctx, c.x + r() * c.w, c.y + r() * c.h, rr(r, 8, 26), r() < 0.55 ? "110,68,24" : "10,6,3", 0.45);
  // yellow-brown survives only along the ridges: soft blotches, strongest toward the stalk
  [0.14, 0.5, 0.86].forEach((ridge) => {
    for (let n = 0; n < 38; n++) {
      const tt = Math.pow(r(), 1.3);
      const x = c.x + (ridge + gauss(r) * 0.06) * c.w, y = c.y + tt * c.h * 0.95;
      const a = 0.3 + 0.6 * (1 - tt * 0.7) * r();
      dab(ctx, x, y, rr(r, 4, 11), r() < 0.65 ? "224,172,44" : "168,114,30", a);
    }
  });
  for (let i = 0; i < 7; i++) dab(ctx, c.x + r() * c.w, c.y + r() * c.h * 0.8, rr(r, 9, 18), "196,146,36", 0.32); // ochre patches
  // fine grain: round pores and freckles, no direction
  for (let i = 0; i < 2200; i++) {
    const x = c.x + r() * c.w, y = c.y + r() * c.h, v = r();
    dot(ctx, r, x, y, rr(r, 0.5, 1.3), v < 0.45 ? `rgba(4,2,1,${rr(r, 0.3, 0.7)})` : v < 0.8 ? `rgba(128,80,28,${rr(r, 0.25, 0.55)})` : `rgba(204,156,48,${rr(r, 0.18, 0.45)})`);
  }
  for (let i = 0; i < 150; i++) dab(ctx, c.x + r() * c.w, c.y + r() * c.h, rr(r, 1.5, 3.4), "5,3,1", 0.8);
  // bruising
  for (let i = 0; i < 9; i++) dab(ctx, c.x + r() * c.w, c.y + r() * c.h, rr(r, 14, 34), "5,3,1", 0.5);
  // dark wet patches where it lay
  for (let i = 0; i < 14; i++) dab(ctx, c.x + c.w * rr(r, 0.2, 0.8), c.y + c.h * rr(r, 0.35, 0.95), rr(r, 8, 18), "3,2,1", 0.5);
  // dirt: grit on the lying part
  for (let i = 0; i < 700; i++) {
    const t = 0.35 + 0.65 * Math.pow(r(), 0.7);
    const col = r() < 0.5 ? "128,96,56" : r() < 0.7 ? "172,142,96" : "58,42,26";
    dot(ctx, r, c.x + r() * c.w, c.y + t * c.h, rr(r, 0.5, 1.4), `rgba(${col},${rr(r, 0.3, 0.8)})`);
  }
  for (let i = 0; i < 6; i++) dab(ctx, c.x + r() * c.w, c.y + c.h * rr(r, 0.4, 1), rr(r, 12, 26), "146,110,64", 0.14);
  mouldCluster(ctx, r, c.x + c.w * rr(r, 0.3, 0.7), c.y + c.h * rr(r, 0.5, 0.75), 12, 22);
  mouldCluster(ctx, r, c.x + c.w * rr(r, 0.2, 0.8), c.y + c.h * rr(r, 0.1, 0.4), 8, 11);
  // drying: edges and the tip shrivel darker
  g = ctx.createLinearGradient(c.x, 0, c.x + c.w, 0);
  g.addColorStop(0, "rgba(4,2,1,0.85)"); g.addColorStop(0.1, "rgba(4,2,1,0)"); g.addColorStop(0.9, "rgba(4,2,1,0)"); g.addColorStop(1, "rgba(4,2,1,0.85)");
  ctx.fillStyle = g; ctx.fillRect(c.x, c.y, c.w, c.h);
  g = ctx.createLinearGradient(0, c.y + c.h * 0.8, 0, c.y + c.h);
  g.addColorStop(0, "rgba(4,2,1,0)"); g.addColorStop(1, "rgba(4,2,1,0.8)");
  ctx.fillStyle = g; ctx.fillRect(c.x, c.y + c.h * 0.8, c.w, c.h * 0.2);
  for (let i = 0; i < 16; i++) { // short wrinkles
    const x = c.x + r() * c.w, y = c.y + r() * c.h;
    ctx.strokeStyle = r() < 0.6 ? "rgba(2,1,1,0.45)" : "rgba(200,150,50,0.25)"; ctx.lineWidth = rr(r, 0.8, 1.5);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + rr(r, -8, 8), y + rr(r, 3, 8), x + rr(r, -14, 14), y + rr(r, 4, 14)); ctx.stroke();
  }
  for (let i = 0; i < 40; i++) { // wet highlights
    ctx.fillStyle = `rgba(190,180,160,${rr(r, 0.08, 0.24)})`;
    ctx.fillRect(c.x + r() * c.w, c.y + (0.3 + 0.7 * r()) * c.h, rr(r, 2, 6), rr(r, 1, 2));
  }
  ctx.restore();
}

function paintInner(ctx, c, k, blooms) {
  const r = mulberry32(300 + k * 13);
  clipCell(ctx, c);
  let g = ctx.createLinearGradient(0, c.y, 0, c.y + c.h);
  g.addColorStop(0, "#c8ae72"); g.addColorStop(0.3, "#a98c55"); g.addColorStop(0.7, "#7c5e36"); g.addColorStop(1, "#4e381d");
  ctx.fillStyle = g; ctx.fillRect(c.x, c.y, c.w, c.h);
  for (let i = 0; i < 50; i++) dab(ctx, c.x + r() * c.w, c.y + r() * c.h, rr(r, 8, 22), r() < 0.5 ? "238,214,148" : "120,88,44", 0.3);
  // soft mushy brown patches
  for (let i = 0; i < 24; i++) dab(ctx, c.x + r() * c.w, c.y + r() * c.h, rr(r, 10, 30), r() < 0.7 ? "120,72,28" : "50,32,14", 0.5);
  // short soft stringy fibres
  for (let i = 0; i < 700; i++) {
    const x = c.x + r() * c.w, y = c.y + r() * c.h, v = r();
    shortFibre(ctx, r, x, y, rr(r, 5, 18), v < 0.55 ? `rgba(240,222,170,${rr(r, 0.12, 0.3)})` : v < 0.9 ? `rgba(104,64,26,${rr(r, 0.15, 0.4)})` : "rgba(190,160,100,0.3)", rr(r, 0.8, 1.8));
  }
  for (let i = 0; i < 1400; i++) {
    dot(ctx, r, c.x + r() * c.w, c.y + r() * c.h, rr(r, 0.5, 1.3), r() < 0.5 ? `rgba(66,40,16,${rr(r, 0.2, 0.5)})` : `rgba(240,222,166,${rr(r, 0.15, 0.35)})`);
  }
  // dark ragged skin rim at both edges
  for (const side of [0, 1]) {
    for (let y = 0; y < c.h; y += 2) {
      const wdt = rr(r, 2, 6) * (1 + 0.5 * (y / c.h));
      ctx.fillStyle = `rgba(26,17,10,${rr(r, 0.55, 0.9)})`;
      ctx.fillRect(side ? c.x + c.w - wdt : c.x, c.y + y, wdt, 2);
    }
  }
  mouldCluster(ctx, r, c.x + c.w * 0.5, c.y + c.h * 0.1, 14, 24);
  mouldCluster(ctx, r, c.x + c.w * rr(r, 0.25, 0.75), c.y + c.h * rr(r, 0.4, 0.7), 10, 16);
  mouldCluster(ctx, r, c.x + c.w * 0.2, c.y + c.h * rr(r, 0.7, 0.9), 7, 9);
  blooms.forEach((b) => { mouldCluster(ctx, r, c.x + b.s * c.w, c.y + b.t * c.h, 9, 40, true); });
  for (let i = 0; i < 520; i++) { // grit, thicker toward the lower edges
    const s = r() < 0.5 ? Math.pow(r(), 2) * 0.5 : 1 - Math.pow(r(), 2) * 0.5, t = r();
    const col = r() < 0.5 ? "124,92,54" : r() < 0.7 ? "44,30,16" : "180,150,102";
    dot(ctx, r, c.x + s * c.w, c.y + t * c.h, rr(r, 0.5, 1.5), `rgba(${col},${rr(r, 0.35, 0.85)})`);
  }
  g = ctx.createLinearGradient(0, c.y + c.h * 0.8, 0, c.y + c.h);
  g.addColorStop(0, "rgba(40,24,10,0)"); g.addColorStop(1, "rgba(40,24,10,0.65)");
  ctx.fillStyle = g; ctx.fillRect(c.x, c.y + c.h * 0.8, c.w, c.h * 0.2);
  ctx.restore();
}

function paintStalk(ctx) {
  const r = mulberry32(900);
  const c = STALK;
  clipCell(ctx, c);
  let g = ctx.createLinearGradient(0, c.y, 0, c.y + c.h);
  g.addColorStop(0, "#5a4818"); g.addColorStop(0.5, "#3a2a0f"); g.addColorStop(1, "#1e150a");
  ctx.fillStyle = g; ctx.fillRect(c.x, c.y, c.w, c.h);
  for (let i = 0; i < 60; i++) dab(ctx, c.x + r() * c.w, c.y + r() * c.h, rr(r, 8, 22), r() < 0.5 ? "122,98,30" : "12,8,4", 0.4);
  for (let i = 0; i < 160; i++) {
    const x = c.x + r() * c.w, y = c.y + r() * c.h * 0.7;
    fibre(ctx, r, x, y, rr(r, 14, 60), r() < 0.6 ? `rgba(180,146,40,${rr(r, 0.15, 0.45)})` : `rgba(8,6,3,${rr(r, 0.3, 0.6)})`, rr(r, 1, 3));
  }
  for (let k = 0; k <= 5; k++) fibre(ctx, r, c.x + (k / 5) * c.w, c.y, c.h, "rgba(4,3,2,0.55)", 2);
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = r() < 0.5 ? `rgba(4,3,2,${rr(r, 0.3, 0.7)})` : `rgba(190,150,52,${rr(r, 0.2, 0.45)})`;
    ctx.fillRect(c.x + r() * c.w, c.y + r() * c.h, rr(r, 1, 2.2), rr(r, 1, 4));
  }
  for (let i = 0; i < 300; i++) { // grit toward the base
    const t = 0.5 + 0.5 * r();
    ctx.fillStyle = `rgba(${r() < 0.5 ? "100,86,64" : "56,48,36"},${rr(r, 0.35, 0.8)})`;
    ctx.fillRect(c.x + r() * c.w, c.y + t * c.h, rr(r, 1, 2.6), rr(r, 1, 2.6));
  }
  mouldCluster(ctx, r, c.x + 70, c.y + c.h * 0.7, 10, 18);
  mouldCluster(ctx, r, c.x + 210, c.y + c.h * 0.55, 8, 12);
  ctx.restore();
  // broken top: pale dried fibrous cut
  const p = CAP;
  clipCell(ctx, p);
  ctx.fillStyle = "#a88f56"; ctx.fillRect(p.x, p.y, p.w, p.h);
  for (let i = 0; i < 40; i++) dab(ctx, p.x + r() * p.w, p.y + r() * p.h, rr(r, 5, 14), r() < 0.5 ? "60,44,24" : "180,160,116", 0.4);
  for (let i = 0; i < 160; i++) {
    const a = r() * Math.PI * 2, d0 = rr(r, 4, 20), d1 = d0 + rr(r, 8, 24);
    ctx.strokeStyle = r() < 0.5 ? `rgba(40,28,14,${rr(r, 0.3, 0.6)})` : `rgba(210,192,146,${rr(r, 0.3, 0.6)})`; ctx.lineWidth = rr(r, 0.7, 1.4);
    ctx.beginPath(); ctx.moveTo(p.x + p.w / 2 + Math.cos(a) * d0, p.y + p.h / 2 + Math.sin(a) * d0);
    ctx.lineTo(p.x + p.w / 2 + Math.cos(a) * d1, p.y + p.h / 2 + Math.sin(a) * d1); ctx.stroke();
  }
  for (let i = 0; i < 20; i++) dab(ctx, p.x + p.w / 2 + gauss(r) * 14, p.y + p.h / 2 + gauss(r) * 14, rr(r, 1.5, 3.5), "30,20,10", 0.7);
  for (let i = 0; i < 80; i++) { ctx.fillStyle = `rgba(20,14,8,${rr(r, 0.3, 0.7)})`; ctx.fillRect(p.x + r() * p.w, p.y + r() * p.h, 1.5, 1.5); }
  mouldCluster(ctx, r, p.x + 60, p.y + 66, 8, 12);
  ctx.restore();
}

function makeTexture(bumpSpots) {
  const canvas = makeCanvas(TEX);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#2a2115"; ctx.fillRect(0, 0, TEX, TEX);
  STRIPS.forEach((_, k) => {
    paintOuter(ctx, outerCell(k), k);
    paintInner(ctx, innerCell(k), k, bumpSpots.filter((b) => b.k === k));
  });
  paintStalk(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}


// ---------- the baseline ----------
// Each strip is a V across (two edges and a keel) instead of the detailed trough's four corners, with a few
// rows along it placed where it turns. The two skins meet at the edges, so there is no slit to see through.
// rows: where the corners sit along the strip, 0 at the stalk, 1 at the tip.
// Every whole strip also ends in the detailed strip's last ring and tip, which make its curl.
// root: how many corners where a strip leaves the stalk. Three keeps the V's height there; two is enough
// where the neighbours hide it.
const PLANS = {
  baseline: [
    { rows: [0.2, 0.48, 0.84], root: 2 },
    { rows: [0.2, 0.68, 0.9], root: 3 },
    { rows: [0.24, 0.68, 0.9], root: 3 },
    { rows: [0.28, 0.74], root: 2 },
  ],
  // one step too far: a row fewer along each whole strip, the curled ends kept
  under: [
    { rows: [0.3, 0.84], root: 2 },
    { rows: [0.22, 0.9], root: 3 },
    { rows: [0.24, 0.9], root: 3 },
    { rows: [0.28, 0.74], root: 2 },
  ],
};
const PULL = 5; // PULL: how far the strips' roots are drawn into the stalk, mm
const KEEL = 0.08, EDGE = 0.95, ROOT = 0.5; // heights of the keel and edges, as shares of the trough's depth
const NAMES = ["strip back", "strip long", "strip front", "strip torn"];
const V3 = THREE.Vector3;

function sampler(D, k) {
  const c = STRIPS[k], G = D.grids[k];
  const P = (i) => new V3(D.pos[i * 3], D.pos[i * 3 + 1], D.pos[i * 3 + 2]);
  const Nm = (i) => new V3(D.nor[i * 3], D.nor[i * 3 + 1], D.nor[i * 3 + 2]);
  const T = (i) => new THREE.Vector2(D.uv[i * 2], D.uv[i * 2 + 1]);
  const corner = (i) => ({ p: P(i), n: Nm(i), uv: T(i) });
  const mix = (a, b, f) => ({ p: a.p.clone().lerp(b.p, f), n: a.n.clone().lerp(b.n, f).normalize(), uv: a.uv.clone().lerp(b.uv, f) });
  // A point of one skin of the detailed strip, at t along and u across.
  const on = (skin, t, u) => {
    let i = 0; while (i < c.rings.length - 2 && t > c.rings[i + 1]) i++;
    const f = Math.min(1, Math.max(0, (t - c.rings[i]) / (c.rings[i + 1] - c.rings[i])));
    let j = 0; while (j < U.length - 2 && u > U[j + 1]) j++;
    const g = (u - U[j]) / (U[j + 1] - U[j]);
    const rows = G[skin];
    const out = mix(mix(corner(rows[i][j]), corner(rows[i][j + 1]), g), mix(corner(rows[i + 1][j]), corner(rows[i + 1][j + 1]), g), f);
    out.N = G.frames[i].N.clone().lerp(G.frames[i + 1].N, f).normalize();
    out.depth = depthAt(c, t);
    return out;
  };
  return { c, G, corner, mix, on };
}

// A corner of the baseline: both skins' places, normals and texture places.
function pair(S, t, u, root) {
  const o = S.on("outer", t, u), i = S.on("inner", t, u);
  // A root without a keel sits at the trough's middle height.
  const lift = u === 0 ? KEEL - 0.25 : t === 0 && root === 2 ? ROOT - 1 : EDGE - 1;
  for (const q of [o, i]) q.p.addScaledVector(o.N, o.depth * lift);
  if (Math.abs(u) === 1) { const m = o.p.clone().lerp(i.p, 0.5); o.p.copy(m); i.p.copy(m); }
  return { o, i, u };
}

function rowsFor(S, plan) {
  const { c, G } = S;
  const rows = [(plan.root === 2 ? [-1, 1] : [-1, 0, 1]).map((u) => pair(S, 0, u, plan.root))];
  // In the detailed model the strips start a few millimetres clear of the stalk. Here they start inside it.
  const away = (c.a * Math.PI) / 180;
  for (const q of rows[0]) for (const side of [q.o, q.i]) {
    const lean = (-6 * (side.p.y - 3)) / 31;
    side.p.x += lean - PULL * Math.cos(away);
    side.p.z -= PULL * Math.sin(away);
  }
  for (const t of plan.rows) rows.push([pair(S, t, -1), pair(S, t, 0), pair(S, t, 1)]);
  if (c.ragged) { // the torn end keeps all four of its points
    const last = c.rings.length - 1;
    rows.push(U.map((u, j) => {
      const o = S.corner(G.outer[last][j]), i = S.corner(G.inner[last][j]);
      if (Math.abs(u) === 1) { const m = o.p.clone().lerp(i.p, 0.5); o.p.copy(m); i.p.copy(m); }
      return { o, i, u };
    }));
  } else {
    // The curled end: the detailed strip's own last ring, where it is deepest, and then its tip. The keel
    // corner is the middle of the flat floor, at that floor's height.
    const last = c.rings.length - 1;
    const closed = (o, i) => { const m = o.p.clone().lerp(i.p, 0.5); o.p.copy(m); i.p.copy(m); };
    rows.push([-1, 0, 1].map((u) => {
      const at = (ring) => u === 0 ? S.mix(S.corner(ring[last][1]), S.corner(ring[last][2]), 0.5) : S.corner(ring[last][U.indexOf(u)]);
      const o = at(G.outer), i = at(G.inner);
      if (Math.abs(u) === 1) closed(o, i);
      return { o, i, u };
    }));
    const o = S.corner(G.tipO), i = S.corner(G.tipI);
    closed(o, i);
    rows.push([{ o, i, u: 0 }]);
  }
  return rows;
}

// Join two rows of corners, A nearer the stalk. Between two rows of three, each square is split the way that
// stays closest to the detailed strip.
function join(S, A, B, tA, tB) {
  const tris = [];
  if (A.length === 3 && B.length === 3) {
    for (let j = 0; j < 2; j++) {
      const a = A[j], b = A[j + 1], c = B[j], d = B[j + 1];
      const um = (a.u + b.u) / 2, tm = (tA + tB) / 2;
      const want = S.on("outer", tm, um).p;
      const off = (p, q) => p.o.p.clone().lerp(q.o.p, 0.5).distanceTo(want);
      if (off(b, c) <= off(a, d)) tris.push([a, c, b], [b, c, d]);
      else tris.push([a, c, d], [a, d, b]);
    }
    return tris;
  }
  let a = 0, b = 0;
  while (a < A.length - 1 || b < B.length - 1) {
    const nextA = a < A.length - 1 ? (A[a].u + A[a + 1].u) / 2 : Infinity;
    const nextB = b < B.length - 1 ? (B[b].u + B[b + 1].u) / 2 : Infinity;
    if (nextB < nextA) { tris.push([A[a], B[b], B[b + 1]]); b++; }
    else { tris.push([A[a], B[b], A[a + 1]]); a++; }
  }
  return tris;
}

function meshFrom(name, groups, move, mats) {
  const pos = [], nor = [], uv = [], g = new THREE.BufferGeometry();
  let start = 0;
  for (const { corners, mat } of groups) {
    for (const q of corners) {
      pos.push(...q.p.clone().add(move).multiplyScalar(0.001).toArray());
      nor.push(...q.n.toArray()); uv.push(q.uv.x, q.uv.y);
    }
    g.addGroup(start, corners.length, mat); start += corners.length;
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  // share the corners that match
  const seen = new Map(), index = [], keep = [];
  for (let i = 0; i < pos.length / 3; i++) {
    const key = [...pos.slice(i * 3, i * 3 + 3), ...nor.slice(i * 3, i * 3 + 3), ...uv.slice(i * 2, i * 2 + 2)].map((v) => v.toFixed(5)).join();
    if (!seen.has(key)) { seen.set(key, keep.length); keep.push(i); }
    index.push(seen.get(key));
  }
  for (const [n, size] of [["position", 3], ["normal", 3], ["uv", 2]]) {
    const from = g.getAttribute(n).array, to = new Float32Array(keep.length * size);
    keep.forEach((i, k) => to.set(from.subarray(i * size, i * size + size), k * size));
    g.setAttribute(n, new THREE.BufferAttribute(to, size));
  }
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, mats);
  mesh.name = name;
  return mesh;
}

function stripMesh(D, k, plan, mats) {
  const S = sampler(D, k), rows = rowsFor(S, plan);
  const ts = [0, ...plan.rows, S.c.rings.at(-1), 1];
  const outer = [], inner = [];
  for (let r = 0; r < rows.length - 1; r++) {
    for (const [a, b, c] of join(S, rows[r], rows[r + 1], ts[r], ts[r + 1])) {
      outer.push(a.o, b.o, c.o);
      inner.push(a.i, c.i, b.i);
    }
  }
  return meshFrom(NAMES[k], [{ corners: outer, mat: 0 }, { corners: inner, mat: 1 }], D.move, mats);
}

// The stalk: five sides from its foot to the broken top. The middle ring stepped in by under 2 px.
function stalkMesh(D, mats) {
  const S = sampler(D, 0);
  const foot = D.stalk[0].map(S.corner), top = D.stalk[2].map(S.corner);
  for (const row of [foot, top]) { // one shading across the texture seam
    const n = row[0].n.clone().add(row[5].n).normalize();
    row[0].n.copy(n); row[5].n.copy(n);
  }
  const out = [];
  const face = (a, b, c, hint) => {
    const n = new V3().subVectors(b.p, a.p).cross(new V3().subVectors(c.p, a.p));
    if (n.dot(hint) < 0) out.push(a, c, b); else out.push(a, b, c);
  };
  for (let k = 0; k < 5; k++) {
    const a = foot[k], b = foot[k + 1], c = top[k], d = top[k + 1];
    const mid = a.p.clone().add(b.p).multiplyScalar(0.5), hint = new V3(mid.x, 0, mid.z);
    face(a, b, c, hint); face(b, d, c, hint);
  }
  const cap = D.capV.map(S.corner), bot = D.botV.map(S.corner);
  for (const [a, b, c] of [[0, 1, 2], [0, 2, 3], [0, 3, 4]]) {
    face(cap[a], cap[b], cap[c], new V3(0, 1, 0));
    face(bot[a], bot[b], bot[c], new V3(0, -1, 0));
  }
  return meshFrom("stalk", [{ corners: out, mat: 1 }], D.move, mats);
}

export default function make(step) {
  const D = buildDetailed();
  const map = makeTexture(D.bumpSpots);
  const wet = new THREE.MeshStandardMaterial({ map, roughness: 0.6, metalness: 0 });
  const dry = new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0 });
  const plan = PLANS[step === "under" ? "under" : "baseline"];
  const group = new THREE.Group();
  group.name = "banana-peel";
  group.add(stalkMesh(D, [wet, dry]));
  plan.forEach((p, k) => group.add(stripMesh(D, k, p, [wet, dry])));
  return group;
}
