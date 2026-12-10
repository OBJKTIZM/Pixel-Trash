import * as THREE from "three";

// Pizza slice, found as junk: crust end left (-X), bitten end right (+X), front +Z.
// One lofted wedge (crust bead -> drooping body -> ragged bite), a curled pepperoni,
// three mould bumps, and one 512 px atlas painted in code.

export default function make() {
  // ---------- seeded random ----------
  let seed = 20261210;
  const R = () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const rr = (a, b) => a + (b - a) * R();
  const pick = (a) => a[Math.floor(R() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------- plan of the slice ----------
  const S = 1.58; // px per mm in the atlas
  const stX = [-100, -97, -91, -82, -70, -45, -10, 30, 56, 78, 100];
  const hwS = [38, 58, 69.5, 69, 66, 59.75, 51, 41, 34.5, 29, 23.5];
  const ytS = [16, 21, 25, 23, 12, 10, 9.4, 8.8, 8.2, 7.8, 7.5];
  const dropL = [3, 3.5, 3.5, 3.5, 5, 6, 5.5, 5, 4.4, 3.6, 3.0];
  const dropR = [3, 3.5, 3.5, 3.5, 5, 4.5, 5.2, 4.2, 4.0, 3.0, 2.4];
  const curlL = [0, 0, 0, 0, 0, 0, 0, 0.3, 1.2, 2.8, 4.5];
  const curlR = [0, 0, 0, 0, 0, 0, 0, 0, 0.4, 1.0, 1.8];
  const ybS = [5, 1.5, 0, 0, 0, 0.3, 0.9, 0.8, 0.3, 0, 0];
  const dL = [0, 0, 0, 0.8, 1.0, 3.0, 1.2, 3.8, 1.5, 2.5, 1.0];
  const dR = [0, 0, 0, 0.6, 1.5, 1.0, 3.5, 1.0, 3.2, 1.2, 2.0];
  const wrL = [0, 0, 0, 0.3, 0.9, -0.8, 1.1, -0.9, 0.7, 0.3, 0.9];
  const wrC = [0, 0, 0, 0, 0.2, 0.6, 1.4, -0.7, 0.9, 0.3, 0.8];
  const wrR = [0, 0, 0, 0.4, -0.7, 0.9, -1.0, 1.0, -0.6, 0.8, -0.4];
  const biteX = [102, 106, 108, 94, 101, 88, 98, 99, 101];
  const NS = stX.length;

  const cAt = (x) => (x <= -60 ? 0 : 11 * Math.pow((x + 60) / 160, 1.6));
  const hwAt = (x) => {
    if (x <= stX[0]) return hwS[0];
    for (let i = 0; i < NS - 1; i++) {
      if (x <= stX[i + 1]) return lerp(hwS[i], hwS[i + 1], (x - stX[i]) / (stX[i + 1] - stX[i]));
    }
    return hwS[NS - 1];
  };

  // ---------- station rings ----------
  // ring order: 0 BL, 1 OL, 2 ETL, 3 TLM, 4 TC, 5 TRM, 6 ETR, 7 OR, 8 BR
  const ST = [];
  for (let i = 0; i < NS; i++) {
    const x = stX[i], hw = hwS[i], c = cAt(x), yb = ybS[i];
    const yt = ytS[i];
    const EL = yt - dropL[i] + curlL[i];
    const ER = yt - dropR[i] + curlR[i];
    ST.push({
      x, c,
      ring: [
        { z: c - 0.8 * hw, y: yb },
        { z: c - (hw + dL[i]), y: Math.max(yb + 0.4 * (EL - yb) - 0.4 * dL[i], yb + 0.3) },
        { z: c - 0.93 * hw, y: EL },
        { z: c - 0.46 * hw, y: (yt + EL) / 2 + 0.4 + wrL[i] },
        { z: c, y: yt + wrC[i] },
        { z: c + 0.46 * hw, y: (yt + ER) / 2 + 0.4 + wrR[i] },
        { z: c + 0.93 * hw, y: ER },
        { z: c + (hw + dR[i]), y: Math.max(yb + 0.4 * (ER - yb) - 0.4 * dR[i], yb + 0.3) },
        { z: c + 0.8 * hw, y: yb },
      ],
    });
  }

  // surface height of the topping at (x,z)
  function topY(x, z) {
    let i = 0;
    while (i < NS - 2 && x > stX[i + 1]) i++;
    const t = clamp((x - stX[i]) / (stX[i + 1] - stX[i]), 0, 1);
    const f = (s) => {
      const p = [2, 3, 4, 5, 6].map((k) => ST[s].ring[k]);
      if (z <= p[0].z) return p[0].y;
      for (let k = 0; k < 4; k++) {
        if (z <= p[k + 1].z) return lerp(p[k].y, p[k + 1].y, (z - p[k].z) / (p[k + 1].z - p[k].z));
      }
      return p[4].y;
    };
    return lerp(f(i), f(i + 1), t);
  }

  // ---------- face builder ----------
  const F = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const vert = (p, uv) => ({ p, uv });
  function tri(mesh, grp, a, b, c, hint) {
    let n = cross(sub(b.p, a.p), sub(c.p, a.p));
    if (dot(n, n) < 1e-9) return;
    const cen = [(a.p[0] + b.p[0] + c.p[0]) / 3, (a.p[1] + b.p[1] + c.p[1]) / 3, (a.p[2] + b.p[2] + c.p[2]) / 3];
    if (hint && dot(n, sub(cen, hint)) < 0) { const t = b; b = c; c = t; n = [-n[0], -n[1], -n[2]]; }
    F.push({ mesh, grp, v: [a, b, c], n });
  }

  const uvTop = (x, z) => [(x + 102) * S, (z + 76) * S];
  const uvBot = (x, z) => [(x + 102) * S, 256 + (z + 76) * S * 0.5];
  const uvSide = (x, y, side) => [(x + 102) * S, (side === 0 ? 384 : 448) + (1 - Math.min(y, 26) / 26) * 63];
  const SEG = ["s0", "s0", "top", "top", "top", "top", "s1", "s1", "bot"];

  const P = (i, k) => {
    const r = ST[i].ring[k];
    const xs = i === 1 ? [0, -2.5, -1.5, 0, 0, 0, -1.5, -2.5, 0] : i === 2 ? [0, -1, 0, 0, 0, 0, 0, -1, 0] : [0, 0, 0, 0, 0, 0, 0, 0, 0];
    return [i === NS - 1 ? biteX[k] : ST[i].x + xs[k], r.y, r.z];
  };
  const uvOf = (type, p) =>
    type === "top" ? uvTop(p[0], p[2]) :
    type === "bot" ? uvBot(p[0], p[2]) :
    uvSide(p[0], p[1], type === "s0" ? 0 : 1);

  for (let i = 0; i < NS - 1; i++) {
    const cen = [0, 0, 0];
    for (let k = 0; k < 9; k++) { const p = P(i, k); cen[0] += p[0] / 9; cen[1] += p[1] / 9; cen[2] += p[2] / 9; }
    for (let k = 0; k < 9; k++) {
      const k2 = (k + 1) % 9, type = SEG[k];
      const a = P(i, k), b = P(i, k2), c = P(i + 1, k2), d = P(i + 1, k);
      const A = vert(a, uvOf(type, a)), B = vert(b, uvOf(type, b)), C = vert(c, uvOf(type, c)), D = vert(d, uvOf(type, d));
      tri("main", "loft", A, B, C, cen);
      tri("main", "loft", A, C, D, cen);
    }
  }
  // crust end cap (smooth with the loft)
  {
    const cc = [-102.5, (ytS[0] + ybS[0]) / 2 + 0.5, ST[0].c];
    const hint = [cc[0] + 30, cc[1], cc[2]];
    const C0 = vert(cc, uvTop(cc[0], cc[2]));
    for (let k = 0; k < 9; k++) {
      const a = P(0, k), b = P(0, (k + 1) % 9);
      tri("main", "loft", C0, vert(a, uvTop(a[0], a[2])), vert(b, uvTop(b[0], b[2])), hint);
    }
  }
  // bite face (hard edged)
  {
    const zc = ST[NS - 1].c;
    const uvB = (p) => [384 + ((p[2] - zc) / 60 + 0.5) * 128, (1 - clamp(p[1], 0, 10) / 10) * 128];
    const cc = [96, 3.8, zc];
    const hint = [cc[0] - 30, cc[1], cc[2]];
    const C0 = vert(cc, uvB(cc));
    for (let k = 0; k < 9; k++) {
      const a = P(NS - 1, k), b = P(NS - 1, (k + 1) % 9);
      tri("main", "bite", C0, vert(a, uvB(a)), vert(b, uvB(b)), hint);
    }
  }

  // mould bumps on the topping near the bite
  const domes = [
    { x: 78, dz: -9, r: 6.2, h: 3.6 },
    { x: 82, dz: 6, r: 5.2, h: 3.0 },
    { x: 62, dz: 9, r: 4.4, h: 2.4 },
  ];
  for (const d of domes) {
    const cz = cAt(d.x) + d.dz;
    const by = topY(d.x, cz) - 0.5;
    const rimPts = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.3;
      const rad = d.r * rr(0.85, 1.1);
      rimPts.push([d.x + Math.cos(a) * rad, topY(d.x + Math.cos(a) * rad, cz + Math.sin(a) * rad) - 0.4, cz + Math.sin(a) * rad, a]);
    }
    const apex = [d.x + rr(-0.6, 0.6), by + d.h + 0.5, cz + rr(-0.6, 0.6)];
    const hint = [d.x, by - 3, cz];
    const uvM = (a, r) => [448 + Math.cos(a) * r, 320 + Math.sin(a) * r];
    const AV = vert(apex, [448, 320]);
    for (let k = 0; k < 6; k++) {
      const p = rimPts[k], q = rimPts[(k + 1) % 6];
      tri("main", "dome", AV, vert([p[0], p[1], p[2]], uvM(p[3], 50)), vert([q[0], q[1], q[2]], uvM(q[3], 50)), hint);
    }
  }

  // curled pepperoni
  {
    const cx = -30, cz = cAt(-30) + 24, rad = 13.5;
    const y0 = topY(cx, cz);
    const th0 = -Math.PI * 0.62, PN = 10;
    const topC = [cx, y0 + 1.8, cz], botC = [cx, y0 - 0.3, cz];
    const rimT = [], rimB = [];
    for (let k = 0; k < PN; k++) {
      const a = (k / PN) * Math.PI * 2;
      const lift = 12.5 * Math.pow(Math.max(0, Math.cos(a - th0)), 1.15);
      const r = rad * (1 - 0.2 * lift / 12.5) * (1 + 0.05 * Math.sin(k * 2.3));
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      const y = lift > 0.1 ? y0 + 2.4 + lift : topY(x, z) + 2.2;
      rimT.push({ p: [x, y, z], a });
      rimB.push({ p: [x, y - 2.0, z], a });
    }
    const hintTop = [cx, y0 - 6, cz];
    const cT = vert(topC, [448, 192]);
    const cB = vert(botC, [448, 448]);
    for (let k = 0; k < PN; k++) {
      const k2 = (k + 1) % PN, a = rimT[k], b = rimT[k2];
      const uvr = (q, r) => [448 + Math.cos(q.a) * r, 192 + Math.sin(q.a) * r];
      tri("pep", "pep", cT, vert(a.p, uvr(a, 50)), vert(b.p, uvr(b, 50)), hintTop);
      // rim band
      const a2 = rimB[k], b2 = rimB[k2];
      const mid = [(topC[0] + botC[0]) / 2, y0 + 1.3, cz];
      const bandA = vert(a.p, uvr(a, 60)), bandB = vert(b.p, uvr(b, 60));
      const bandA2 = vert(a2.p, uvr(a, 61)), bandB2 = vert(b2.p, uvr(b, 61));
      tri("pep", "pep", bandA, bandB, bandB2, mid);
      tri("pep", "pep", bandA, bandB2, bandA2, mid);
      // underside
      const ub = (q) => [448 + Math.cos(q.a) * 50, 448 + Math.sin(q.a) * 50];
      tri("pep", "pep", cB, vert(a2.p, ub(a)), vert(b2.p, ub(b)), [cx, y0 + 9, cz]);
    }
  }

  // ---------- smooth normals, build geometries ----------
  const nmap = new Map();
  const key = (grp, p) => grp + "|" + Math.round(p[0] * 200) + "," + Math.round(p[1] * 200) + "," + Math.round(p[2] * 200);
  for (const f of F) {
    for (const v of f.v) {
      const k = key(f.grp, v.p);
      const e = nmap.get(k) || [0, 0, 0];
      e[0] += f.n[0]; e[1] += f.n[1]; e[2] += f.n[2];
      nmap.set(k, e);
    }
  }
  function build(meshName) {
    const pos = [], uv = [], nor = [];
    for (const f of F) {
      if (f.mesh !== meshName) continue;
      for (const v of f.v) {
        const n = nmap.get(key(f.grp, v.p));
        const l = Math.hypot(n[0], n[1], n[2]) || 1;
        pos.push(v.p[0], v.p[1], v.p[2]);
        nor.push(n[0] / l, n[1] / l, n[2] / l);
        uv.push(v.uv[0] / 512, 1 - v.uv[1] / 512);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }
  const gMain = build("main");
  const gPep = build("pep");

  // centre on x/z, rest on the ground
  const box = new THREE.Box3();
  gMain.computeBoundingBox(); gPep.computeBoundingBox();
  box.union(gMain.boundingBox).union(gPep.boundingBox);
  const off = [-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2];
  gMain.translate(off[0], off[1], off[2]);
  gPep.translate(off[0], off[1], off[2]);
  // the shape above is drawn in millimetres; the model is in metres
  gMain.scale(0.001, 0.001, 0.001);
  gPep.scale(0.001, 0.001, 0.001);

  // ---------- the texture ----------
  const cv = typeof document !== "undefined" ? document.createElement("canvas") : new OffscreenCanvas(512, 512);
  cv.width = 512; cv.height = 512;
  const c = cv.getContext("2d");
  paint(c);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const matDry = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 1.2, roughness: 0.9, metalness: 0 });
  const matWet = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.8, roughness: 0.5, metalness: 0, side: THREE.DoubleSide });

  const group = new THREE.Group();
  group.name = "pizza slice";
  const m1 = new THREE.Mesh(gMain, matDry); m1.name = "slice";
  const m2 = new THREE.Mesh(gPep, matWet); m2.name = "curled pepperoni";
  group.add(m1, m2);
  return group;

  // ======================= painting =======================
  function paint(c) {
    const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
    const rgba = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };
    const blob = (x, y, r, h, a) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgba(h, a)); g.addColorStop(1, rgba(h, 0));
      c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    };
    const dot = (x, y, r, h, a) => { c.fillStyle = rgba(h, a); c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); };
    const grain = (x0, y0, w, h, n, cols, rmin, rmax, a0, a1) => {
      for (let i = 0; i < n; i++) dot(x0 + R() * w, y0 + R() * h, rr(rmin, rmax), pick(cols), rr(a0, a1));
    };
    const crack = (x, y, ang, len, col, depth) => {
      c.strokeStyle = col; c.lineWidth = rr(0.8, 1.7); c.beginPath(); c.moveTo(x, y);
      let px = x, py = y;
      for (let i = 0; i < len / 4; i++) {
        ang += rr(-0.55, 0.55); px += Math.cos(ang) * 4; py += Math.sin(ang) * 4; c.lineTo(px, py);
        if (depth < 1 && R() < 0.035) { c.stroke(); crack(px, py, ang + rr(-1.2, 1.2), len * 0.4, col, depth + 1); c.strokeStyle = col; c.beginPath(); c.moveTo(px, py); }
      }
      c.stroke();
    };
    const MOULD = ["#5d7a70", "#46665d", "#8a9b8a", "#72866f", "#c4c8ba", "#4f6e64", "#7c8c76"];
    const mould = (x, y, spread, n, dense) => {
      blob(x, y, spread * 1.2, "#8a9c88", 0.16);
      for (let i = 0; i < n; i++) {
        const a = R() * 6.28, d = Math.pow(R(), 0.8) * spread;
        blob(x + Math.cos(a) * d, y + Math.sin(a) * d, rr(1.4, 4.2), pick(MOULD), rr(0.45, 0.95));
      }
      for (let i = 0; i < n * 0.25; i++) {
        const a = R() * 6.28, d = Math.pow(R(), 1.2) * spread * 0.8;
        dot(x + Math.cos(a) * d, y + Math.sin(a) * d, rr(0.6, 1.4), dense ? "#1f2622" : "#2c3a34", 0.85);
      }
      for (let i = 0; i < n * 0.5; i++) {
        const a = R() * 6.28, d = Math.pow(R(), 0.9) * spread;
        dot(x + Math.cos(a) * d, y + Math.sin(a) * d, rr(0.4, 1), "#dfe2d6", rr(0.4, 0.8));
      }
    };
    const clipRect = (x, y, w, h) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); };

    const TX = (x) => (x + 102) * S, TZ = (z) => (z + 76) * S;
    const outline = (side, step) => {
      const pts = [];
      for (let x = -100; x <= 104; x += step) {
        const cz = cAt(x), hw = hwAt(x);
        pts.push([TX(x), TZ(cz + side * hw)]);
      }
      return pts;
    };

    // ---- pepperoni painter ----
    const pepperoni = (cx, cy, r, wet) => {
      blob(cx, cy, r * 1.7, "#b5762c", wet ? 0.3 : 0.38);
      const pts = [];
      for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.2832; const rad = r * (1 + 0.09 * Math.sin(i * 2.1 + cx) + 0.05 * Math.sin(i * 5.3 + cy) + rr(-0.04, 0.04)); pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]); }
      c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
      c.fillStyle = "#681a10"; c.fill();
      c.save(); c.clip();
      for (let i = 0; i < 16; i++) blob(cx + rr(-r, r), cy + rr(-r, r), r * rr(0.25, 0.5), pick(["#7c2414", "#561208", "#6a1c10", "#400e08", "#8a4024"]), rr(0.3, 0.6));
      for (let i = 0; i < r * 2.2; i++) dot(cx + rr(-r, r), cy + rr(-r, r), rr(0.6, 1.7), "#c58a5a", rr(0.35, 0.7));
      for (let i = 0; i < r * 1.6; i++) dot(cx + rr(-r, r), cy + rr(-r, r), rr(0.7, 2.2), "#2a100b", rr(0.5, 0.85));
      // shrivel wrinkles
      c.strokeStyle = rgba("#2a100b", 0.5); c.lineWidth = 1;
      for (let i = 0; i < 4; i++) { const a = rr(0, 6.28); c.beginPath(); c.arc(cx + Math.cos(a) * r * 0.3, cy + Math.sin(a) * r * 0.3, r * rr(0.3, 0.6), a, a + rr(0.8, 1.8)); c.stroke(); }
      c.restore();
      c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
      c.strokeStyle = rgba("#2f120c", 0.55); c.lineWidth = Math.max(1.2, r * 0.08); c.stroke();
      for (let i = 0; i < 3; i++) { const a = rr(0, 6.28); c.strokeStyle = rgba("#8a5a38", 0.45); c.lineWidth = 1.3; c.beginPath(); c.arc(cx, cy, r * 0.93, a, a + rr(0.5, 1.1)); c.stroke(); }
      grain(cx - r, cy - r, 2 * r, 2 * r, 0, ["#000000"], 1, 1, 0, 0);
      c.strokeStyle = rgba("#a3523a", 0.35); c.lineWidth = 1; c.beginPath(); c.arc(cx - r * 0.1, cy - r * 0.1, r * 0.78, 3.4, 5.2); c.stroke();
      if (wet) blob(cx - r * 0.3, cy - r * 0.3, r * 0.35, "#e0a070", 0.3);
    };

    // ================= TOP (0,0 - 384,256) =================
    clipRect(0, 0, 384, 256);
    c.fillStyle = "#9a6e22"; c.fillRect(0, 0, 384, 256);
    const CHEESE_B = ["#86591a", "#b88a32", "#6e4814", "#c89c40", "#9a6a1e", "#5a3a10"];
    for (let i = 0; i < 200; i++) blob(rr(0, 384), rr(0, 256), rr(7, 34), pick(CHEESE_B), rr(0.25, 0.55));
    for (let i = 0; i < 12; i++) blob(rr(50, 384), rr(0, 256), rr(18, 36), "#33240f", rr(0.2, 0.35)); // dark wet stains
    // bigger bruises and leathery sheen, so close up is never flat
    for (let i = 0; i < 46; i++) blob(rr(50, 384), rr(0, 256), rr(12, 30), "#3a2812", rr(0.18, 0.38));
    for (let i = 0; i < 40; i++) blob(rr(50, 384), rr(0, 256), rr(8, 20), "#d0a448", rr(0.16, 0.32));
    for (let i = 0; i < 60; i++) { const x = rr(50, 384), y = rr(0, 256), r = rr(5, 11); blob(x, y, r, "#2c1d0c", 0.3); blob(x - r * 0.25, y - r * 0.25, r * 0.7, "#c49a3c", 0.3); }
    // cheese pores and grain
    grain(0, 0, 384, 256, 5200, ["#44290c", "#6a4412", "#3a2208", "#d2a848", "#b88a30"], 0.6, 2.0, 0.25, 0.6);
    // oily patches
    for (let i = 0; i < 18; i++) blob(rr(60, 380), rr(10, 250), rr(8, 18), "#c8841c", rr(0.12, 0.24));
    // scorched blisters
    for (let i = 0; i < 30; i++) {
      const x = rr(52, 380), y = rr(10, 250), r = rr(2.5, 8);
      dot(x, y, r, "#3a2511", 0.6); dot(x - r * 0.2, y - r * 0.2, r * 0.6, "#7a4a18", 0.55);
      dot(x + r * 0.3, y + r * 0.3, r * 0.3, "#2a1a0c", 0.5);
    }
    // crust
    const bx = TX(-73.5);
    c.fillStyle = "#c09a58";
    c.beginPath(); c.moveTo(0, 0); c.lineTo(bx, 0);
    for (let y = 0; y <= 256; y += 6) c.lineTo(bx + Math.sin(y * 0.11) * 2.2 + rr(-1.2, 1.2), y);
    c.lineTo(0, 256); c.closePath(); c.fill();
    const CRUST_B = ["#b08840", "#d8b878", "#946a2c", "#c8a460", "#7e5a24", "#a0845a"];
    for (let i = 0; i < 90; i++) blob(rr(0, bx), rr(0, 256), rr(5, 18), pick(CRUST_B), rr(0.25, 0.5));
    for (let i = 0; i < 26; i++) blob(rr(8, bx - 4), rr(0, 256), rr(6, 12), "#8a6a38", rr(0.2, 0.35)); // bake patches
    grain(0, 0, bx, 256, 1800, ["#ecd49a", "#8a5f26", "#b08a48", "#6a4418", "#e0c88a"], 0.5, 1.6, 0.25, 0.6);
    // crust shadow where it meets the cheese + sauce line
    c.fillStyle = rgba("#4e2818", 0.5); c.fillRect(bx - 2, 0, 5, 256);
    for (let y = 0; y < 256; y += 3) { c.fillStyle = rgba(pick(["#2c1a0e", "#7a4a2a", "#3a2412", "#5a3a20"]), rr(0.3, 0.7)); c.fillRect(bx - 3 + rr(-1, 1), y, rr(2, 6), rr(1, 3)); }
    grain(bx - 6, 0, 16, 256, 220, ["#1d1208", "#a77b4a", "#c8b184"], 0.5, 1.3, 0.4, 0.8);
    blob(bx + 2, 128, 130, "#3a2412", 0.0);
    c.strokeStyle = rgba("#2e1d0e", 0.35); c.lineWidth = 6;
    c.beginPath(); c.moveTo(bx + 5, 0); c.lineTo(bx + 5, 256); c.stroke();
    // crust cracks
    for (let i = 0; i < 6; i++) crack(rr(4, bx - 6), rr(10, 240), rr(-0.4, 0.4) + (R() < 0.5 ? 0 : 3.14), rr(18, 40), rgba("#3a2a14", 0.9), 1);
    // pepperoni, painted ones
    const PEPS = [[-57, -24, 13], [-60, 30, 12.5], [-14, -10, 12], [10, 16, 11.5], [40, -6, 10.5], [72, 8, 9], [97, -2, 10]];
    for (const [px, pz, pr] of PEPS) pepperoni(TX(px), TZ(cAt(px) + pz), pr * S, false);
    // ghost of the curled pepperoni
    {
      const gx = TX(-30), gy = TZ(cAt(-30) + 24);
      blob(gx, gy, 26, "#c6a35a", 0.5);
      c.strokeStyle = rgba("#6b4a1c", 0.5); c.lineWidth = 2; c.beginPath(); c.arc(gx, gy, 19, 0, 6.28); c.stroke();
      blob(gx, gy, 18, "#d4b06a", 0.3);
      grain(gx - 18, gy - 18, 36, 36, 60, ["#7a5a28", "#e0c888"], 0.5, 1.3, 0.3, 0.6);
    }
    // edge drying and browning along the outline
    for (const [w, a] of [[28, 0.12], [18, 0.16], [10, 0.24], [5, 0.34]]) {
      for (const side of [-1, 1]) {
        const pts = outline(side, 3);
        c.strokeStyle = rgba("#3f2a12", a); c.lineWidth = w; c.lineJoin = "round";
        c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
      }
    }
    // browning around the bite
    for (let i = 0; i < 26; i++) blob(TX(rr(86, 104)), TZ(cAt(96) + rr(-24, 24)), rr(10, 24), pick(["#4a3015", "#3b260f", "#5e4020"]), rr(0.25, 0.45));
    // cheese cracks (dried, leathery), light lip alongside
    for (let i = 0; i < 34; i++) {
      const x0 = rr(60, 366), y0 = rr(14, 240);
      blob(x0, y0, rr(8, 14), "#2a1b0a", 0.28);
      const ang = rr(0, 6.28), len = rr(10, 34);
      c.save(); c.translate(1.4, 1.2); crack(x0, y0, ang, len, rgba("#b89a5e", 0.35), 2); c.restore();
      crack(x0, y0, ang, len, rgba("#1d1208", 0.95), 0);
    }
    // grease shine flecks (wet parts a little glossy)
    grain(52, 0, 330, 256, 90, ["#e0c07a"], 0.8, 2.2, 0.15, 0.35);
    // tooth scallops at the bite
    for (let i = 0; i < 9; i++) {
      const x = TX(rr(95, 104)), y = TZ(cAt(98) + rr(-23, 23)), r = rr(3.5, 6);
      c.strokeStyle = rgba("#2b1b0a", 0.6); c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r, 1.4, 4.7); c.stroke();
      c.strokeStyle = rgba("#d8bd7a", 0.35); c.lineWidth = 1; c.beginPath(); c.arc(x + 1, y, r - 1.5, 1.6, 4.5); c.stroke();
    }
    // mould, spreading out from the bite and from the damp edges
    mould(TX(78), TZ(cAt(78) - 9), 15, 70, true);
    mould(TX(82), TZ(cAt(82) + 6), 13, 62, true);
    mould(TX(62), TZ(cAt(62) + 9), 13, 50, false);
    mould(TX(94), TZ(cAt(94) + 1), 11, 44, true);
    mould(TX(40), TZ(cAt(40) - 14), 10, 36, false);
    mould(TX(20), TZ(cAt(20) + 24), 8, 26, false);
    mould(TX(98), TZ(cAt(98) - 14), 11, 34, false);
    mould(TX(100), TZ(cAt(100) + 14), 9, 26, false);
    mould(TX(48), TZ(cAt(48) - 24), 7, 18, false);
    mould(TX(-5), TZ(cAt(-5) + 40), 6, 14, false);
    mould(TX(-86), TZ(-52), 6, 14, false);
    for (let i = 0; i < 12; i++) mould(rr(100, 360), rr(30, 235), rr(2, 3.5), 5, false);
    // dust and grit
    grain(0, 0, 384, 256, 260, ["#4a3f31", "#6d6350", "#8b8068", "#2c261c"], 0.5, 1.3, 0.3, 0.6);
    c.restore();

    // ================= BOTTOM (0,256 - 384,384), drawn at half height =================
    clipRect(0, 256, 384, 128);
    c.save(); c.translate(0, 256); c.scale(1, 0.5);
    c.fillStyle = "#b08848"; c.fillRect(0, 0, 384, 256);
    for (let i = 0; i < 120; i++) blob(rr(0, 384), rr(0, 256), rr(8, 28), pick(["#a8803a", "#d4b070", "#86602a", "#b89040"]), rr(0.2, 0.4));
    grain(0, 0, 384, 256, 2200, ["#5a3d1f", "#7a5a2e", "#d2c1a0", "#3a2814"], 0.6, 2.0, 0.25, 0.65);
    for (let i = 0; i < 30; i++) blob(rr(0, 384), rr(0, 256), rr(6, 14), "#4c3318", rr(0.2, 0.4)); // scorched stone marks
    for (let i = 0; i < 16; i++) blob(rr(40, 380), rr(10, 250), rr(10, 22), "#7a5320", rr(0.2, 0.35)); // grease
    for (const side of [-1, 1]) {
      const pts = outline(side, 3);
      for (const [w, a] of [[12, 0.12], [6, 0.25], [3, 0.35]]) {
        c.strokeStyle = rgba("#241a0f", a); c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
      }
    }
    for (let i = 0; i < 10; i++) crack(rr(40, 380), rr(10, 240), rr(0, 6.28), rr(18, 40), rgba("#4a3418", 0.8), 1);
    mould(TX(80), TZ(cAt(80)), 20, 60, false);
    mould(TX(10), TZ(cAt(10) + 12), 14, 40, false);
    mould(TX(-60), TZ(-30), 10, 28, false);
    for (let i = 0; i < 14; i++) mould(rr(30, 360), rr(20, 230), rr(3, 7), 10, false);
    grain(0, 0, 384, 256, 550, ["#3c3226", "#5f5442", "#8c826c", "#1f1a12"], 0.6, 1.6, 0.3, 0.7);
    c.restore(); c.restore();

    // ================= SIDES (0,384 - 384,512): two strips, 64 px tall each =================
    for (let s = 0; s < 2; s++) {
      const y0 = 384 + s * 64;
      clipRect(0, y0, 384, 64);
      c.save(); c.translate(0, y0);
      const cb = TX(-72);
      // dough edge, cooked tan
      c.fillStyle = "#b08a4a"; c.fillRect(0, 0, 384, 64);
      // cheese-edge band (y 3..9 mm -> rows 42..53)
      const grd = c.createLinearGradient(0, 38, 0, 53);
      grd.addColorStop(0, rgba("#6f5028", 0)); grd.addColorStop(0.4, rgba("#8d6a30", 1)); grd.addColorStop(1, rgba("#7a5a2c", 1));
      c.fillStyle = grd; c.fillRect(cb, 38, 384 - cb, 16);
      // cheese drips running down the dough edge
      for (let i = 0; i < 26; i++) {
        const x = rr(cb + 4, 380), len = rr(5, 15), w = rr(2, 5);
        c.fillStyle = rgba(pick(["#a8843f", "#8d6a30", "#b99552"]), 0.9);
        c.beginPath(); c.moveTo(x - w / 2, 44); c.lineTo(x + w / 2, 44); c.lineTo(x + w * 0.2, 50 + len); c.lineTo(x - w * 0.2, 50 + len); c.closePath(); c.fill();
        dot(x, 50 + len, w * 0.45, "#7a5a2c", 0.9);
      }
      // crust (full height), pale and hard
      c.fillStyle = "#c09a58"; c.fillRect(0, 0, cb, 64);
      for (let i = 0; i < 70; i++) blob(rr(0, cb), rr(0, 64), rr(4, 12), pick(CRUST_B), rr(0.25, 0.5));
      // crust gets browner where it curves over at the top
      const g2 = c.createLinearGradient(0, 0, 0, 22); g2.addColorStop(0, rgba("#8a6a38", 0.55)); g2.addColorStop(1, rgba("#8a6a38", 0));
      c.fillStyle = g2; c.fillRect(0, 0, cb, 22);
      c.fillStyle = rgba("#4a2c18", 0.45); c.fillRect(cb - 2, 20, 5, 44);
      // dough crumb pores and char specks
      grain(0, 0, 384, 64, 1700, ["#5a3d1f", "#6f5028", "#d9c9a2", "#8a6b3a", "#3a2814"], 0.5, 1.5, 0.25, 0.6);
      // browning from the cut edges, cracks
      for (let i = 0; i < 40; i++) blob(rr(0, 384), rr(30, 64), rr(5, 12), "#4f3519", rr(0.12, 0.3));
      for (let i = 0; i < 12; i++) crack(rr(4, 380), rr(24, 60), rr(-0.4, 0.4) + (R() < 0.5 ? 0 : 3.14), rr(10, 26), rgba("#3b2812", 0.8), 1);
      // dark wet line and dirt along the underside
      const g3 = c.createLinearGradient(0, 52, 0, 64); g3.addColorStop(0, rgba("#2b2014", 0)); g3.addColorStop(1, rgba("#2b2014", 0.75));
      c.fillStyle = g3; c.fillRect(0, 52, 384, 12);
      grain(0, 50, 384, 14, 420, ["#2f261b", "#6a5f4b", "#9a9078", "#1a150e"], 0.5, 1.6, 0.4, 0.85);
      // mould along the damp bite end and low edge
      mould(TX(86), 54, 16, 40, false);
      mould(TX(92), 46, 8, 16, true);
      mould(TX(40), 58, 10, 20, false);
      mould(TX(-40), 58, 8, 14, false);
      mould(TX(-90), 50, 8, 14, false);
      for (let i = 0; i < 10; i++) mould(rr(20, 380), rr(44, 62), rr(2, 4), 6, false);
      c.restore(); c.restore();
    }

    // ================= BITE FACE (384,0 - 512,128) =================
    clipRect(384, 0, 128, 128);
    c.save(); c.translate(384, 0);
    c.fillStyle = "#c8aa6c"; c.fillRect(0, 0, 128, 128);
    c.fillStyle = "#6d4f26"; c.fillRect(0, 0, 128, 26);                 // above the surface
    const gc = c.createLinearGradient(0, 24, 0, 52); gc.addColorStop(0, "#8a6220"); gc.addColorStop(1, "#b08430");
    c.fillStyle = gc; c.fillRect(0, 24, 128, 28);                         // cheese
    c.fillStyle = "#8a3418"; c.fillRect(0, 51, 128, 11);                  // sauce, dried
    for (let i = 0; i < 40; i++) blob(rr(0, 128), rr(60, 114), rr(6, 16), pick(["#a8977a", "#d6c7a0", "#b9a47a", "#9a8764"]), rr(0.25, 0.45)); // stale crumb
    c.fillStyle = "#8a5a20"; c.fillRect(0, 113, 128, 15);                 // baked underside
    grain(0, 62, 128, 51, 260, ["#7d6a4a", "#5c4a30"], 0.8, 2.6, 0.4, 0.7); // air holes
    for (let i = 0; i < 60; i++) {
      const x = rr(0, 128), y = rr(62, 112);
      c.strokeStyle = rgba("#9c8a66", 0.5); c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + rr(-8, 8), y + rr(-2, 2)); c.stroke();
    }
    grain(0, 24, 128, 28, 220, ["#5a4020", "#caa86a", "#3a2810"], 0.6, 1.5, 0.3, 0.6);
    // every cut browns: dried rind round the outer edge
    for (const [w, a] of [[14, 0.12], [8, 0.2], [4, 0.3]]) {
      c.strokeStyle = rgba("#4b3318", a); c.lineWidth = w * 2; c.strokeRect(0, 20, 128, 108);
    }
    blob(20, 40, 18, "#3a2810", 0.35); blob(110, 90, 20, "#3a2810", 0.3);
    mould(20, 70, 16, 40, true); mould(104, 40, 14, 30, false); mould(70, 118, 12, 26, false);
    c.restore(); c.restore();

    // ================= PEPPERONI TOP (384,128 - 512,256), the curled one =================
    clipRect(384, 128, 128, 128);
    c.fillStyle = "#2a100b"; c.fillRect(384, 128, 128, 128);
    pepperoni(448, 192, 52, true);
    c.strokeStyle = rgba("#2f120c", 0.95); c.lineWidth = 12; c.beginPath(); c.arc(448, 192, 58, 0, 6.2832); c.stroke();
    c.fillStyle = rgba("#2f120c", 0.9); c.beginPath(); c.arc(448, 192, 66, 0, 6.2832); c.arc(448, 192, 56, 0, 6.2832, true); c.fill();
    mould(430, 175, 8, 16, false);
    c.restore();

    // ================= MOULD DOME (384,256 - 512,384) =================
    clipRect(384, 256, 128, 128);
    c.fillStyle = "#6f8470"; c.fillRect(384, 256, 128, 128);
    blob(448, 320, 60, "#46665d", 0.9); blob(448, 320, 40, "#385a52", 0.9);
    for (let i = 0; i < 200; i++) {
      const a = R() * 6.28, d = Math.pow(R(), 0.7) * 60;
      blob(448 + Math.cos(a) * d, 320 + Math.sin(a) * d, rr(2, 6), pick(MOULD), rr(0.4, 0.9));
    }
    for (let i = 0; i < 40; i++) dot(448 + rr(-45, 45), 320 + rr(-45, 45), rr(0.8, 2), "#1f2622", 0.8);
    for (let i = 0; i < 120; i++) dot(448 + rr(-55, 55), 320 + rr(-55, 55), rr(0.5, 1.2), "#d8dbcf", rr(0.4, 0.8));
    c.restore();

    // ================= PEPPERONI UNDERSIDE (384,384 - 512,512) =================
    clipRect(384, 384, 128, 128);
    c.fillStyle = "#5e2014"; c.fillRect(384, 384, 128, 128);
    for (let i = 0; i < 40; i++) blob(384 + rr(0, 128), 384 + rr(0, 128), rr(6, 18), pick(["#6a3220", "#2e150d", "#5a2a1a"]), rr(0.3, 0.55));
    grain(384, 384, 128, 128, 220, ["#1f0b07", "#a96a3b", "#c58a5a"], 0.7, 2.2, 0.3, 0.7);
    mould(430, 470, 10, 18, false); mould(480, 420, 8, 12, false);
    c.restore();
  }
}
