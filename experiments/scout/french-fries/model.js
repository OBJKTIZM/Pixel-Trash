import * as THREE from "three";

// A clump of nine cold fries, stuck together, on the ground. Sizes in mm, scaled to metres at the end.

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// node paths (mm): centre line of each fry. burnt: 0..1, wet: glossy grease, mould: 0..1
const FRIES = [
  { p: [[-52, 4.2, -22], [-18, 4.4, -25], [16, 4.2, -19], [50, 5.5, -27]], roll: 0.05, burnt: 0.0, wet: false, mould: 0.0, low: 1 },
  { p: [[-49, 4.2, -9], [-15, 4.4, -6], [20, 4.3, -11], [53, 4.6, -9]], roll: -0.1, burnt: 0.0, wet: true, mould: 0.0, low: 1 },
  { p: [[-41, 4.2, 8], [-6, 4.3, 13], [27, 4.4, 5], [56, 5.0, 15]], roll: 0.15, burnt: 0.9, wet: false, mould: 0.0, low: 1 },
  { p: [[-51, 4.2, 24], [-22, 4.3, 21], [8, 4.3, 29], [38, 4.8, 31]], roll: -0.05, burnt: 0.0, wet: false, mould: 0.9, low: 1 },
  { p: [[-45, 12.4, -14], [-12, 13.2, -3], [21, 13.4, 9], [50, 10.5, 25]], roll: 0.25, burnt: 0.0, wet: true, mould: 0.0, low: 0 },
  { p: [[-33, 12.6, 20], [-8, 13.4, 7], [25, 13.4, -7], [47, 9.0, -21]], roll: -0.2, burnt: 0.0, wet: false, mould: 1.0, low: 0 },
  { p: [[-53, 11.8, 2], [-22, 13.2, 0], [12, 14.0, 3], [36, 12.0, 0]], roll: 0.3, burnt: 0.0, wet: false, mould: 0.0, low: 0, snapped: true },
  { p: [[-30, 20.6, -11], [-4, 22.6, 0], [26, 22.4, -4], [46, 15.5, 7]], roll: -0.15, burnt: 0.0, wet: true, mould: 0.5, low: 0 },
  { p: [[-39, 20.4, 11], [-12, 22.6, 14], [10, 26.5, 8], [32, 27.0, 11]], roll: 0.2, burnt: 0.75, wet: false, mould: 0.0, low: 0 },
];

const CW = 256, CH = 102, BAND = 24, N = 3;
const W = 9.2, H = 8.2;

function cellOrigin(k) { return [(k % 2) * CW, Math.floor(k / 2) * CH]; }

function paintCell(ctx, k, f, r) {
  const [cx, cy] = cellOrigin(k);
  const base = [[184, 148, 68], [176, 142, 66], [190, 152, 72], [172, 138, 64]][k % 4];
  const faceTone = [1.0, 0.92, 0.84, 0.94];
  ctx.save();
  ctx.beginPath(); ctx.rect(cx, cy, CW, CH); ctx.clip();
  for (let b = 0; b < 4; b++) {
    const y0 = cy + b * BAND, t = faceTone[b];
    // base with tone drifting along the fry
    const g = ctx.createLinearGradient(cx, 0, cx + CW, 0);
    const c0 = base.map(v => v * t * (0.9 + r() * 0.12)), c1 = base.map(v => v * t * (0.9 + r() * 0.12));
    const cm = base.map(v => v * t * 1.04);
    g.addColorStop(0, `rgb(${c0.map(Math.round)})`);
    g.addColorStop(0.5, `rgb(${cm.map(Math.round)})`);
    g.addColorStop(1, `rgb(${c1.map(Math.round)})`);
    ctx.fillStyle = g; ctx.fillRect(cx, y0, CW, BAND);
    // lengthwise potato streaks
    for (let i = 0; i < 40; i++) {
      const x = cx + r() * CW, y = y0 + r() * BAND, l = 15 + r() * 70;
      ctx.fillStyle = r() < 0.5 ? `rgba(130,76,20,${0.08 + r() * 0.12})` : `rgba(240,205,110,${0.08 + r() * 0.14})`;
      ctx.fillRect(x, y, l, 1 + r() * 1.5);
    }
    // browning from the crisp ends and creeping along
    for (const side of [0, 1]) {
      const bx = side ? cx + CW : cx;
      const gr = ctx.createLinearGradient(bx, 0, bx + (side ? -1 : 1) * (30 + 50 * f.burnt), 0);
      gr.addColorStop(0, `rgba(120,66,18,${0.55 + 0.4 * f.burnt})`);
      gr.addColorStop(1, "rgba(120,66,18,0)");
      ctx.fillStyle = gr; ctx.fillRect(cx, y0, CW, BAND);
    }
    // soft brown blotches
    const nb = 5 + Math.round(f.burnt * 14);
    for (let i = 0; i < nb; i++) {
      const x = cx + r() * CW, y = y0 + r() * BAND, rad = 6 + r() * 20;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, rad);
      const dark = f.burnt > 0.5 ? [74, 36, 10] : [150, 88, 26];
      gr.addColorStop(0, `rgba(${dark},${0.35 + 0.4 * f.burnt})`);
      gr.addColorStop(1, `rgba(${dark},0)`);
      ctx.fillStyle = gr; ctx.fillRect(cx, y0, CW, BAND);
    }
    // greasy dull skin: darker semi patches
    for (let i = 0; i < 6; i++) {
      const x = cx + r() * CW, y = y0 + r() * BAND, rad = 8 + r() * 24;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, "rgba(170,108,28,0.34)");
      gr.addColorStop(1, "rgba(170,108,28,0)");
      ctx.fillStyle = gr; ctx.fillRect(cx, y0, CW, BAND);
    }
    // grime: dark smeared blotches and a dried grease skin
    for (let i = 0; i < 7; i++) {
      const x = cx + r() * CW, y = y0 + r() * BAND, rad = 8 + r() * 26;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, `rgba(62,40,16,${0.2 + r() * 0.22})`);
      gr.addColorStop(1, "rgba(62,40,16,0)");
      ctx.fillStyle = gr; ctx.fillRect(cx, y0, CW, BAND);
    }
    // fine grain, 1 to 3 px
    for (let i = 0; i < 900; i++) {
      const x = cx + r() * CW, y = y0 + r() * BAND, s = 1 + r() * 1.6;
      const q = r();
      ctx.fillStyle = q < 0.5 ? `rgba(84,50,16,${0.12 + r() * 0.2})` : q < 0.93 ? `rgba(228,190,100,${0.10 + r() * 0.2})` : `rgba(240,226,180,${0.22 + r() * 0.26})`;
      ctx.fillRect(x, y, s, s * (0.6 + r() * 0.8));
    }
    // seam edges: the arrises of the fry browned
    ctx.fillStyle = "rgba(110,62,16,0.45)"; ctx.fillRect(cx, y0, CW, 2); ctx.fillRect(cx, y0 + BAND - 2, CW, 2);
    ctx.fillStyle = "rgba(70,48,20,0.25)"; ctx.fillRect(cx, y0 + 2, CW, 2); ctx.fillRect(cx, y0 + BAND - 4, CW, 2);
    // dirt, wet line and grit on the lower fries and underside
    if (b === 2 || f.low) {
      const amt = b === 2 ? 1 : 0.55;
      ctx.fillStyle = `rgba(60,40,18,${0.26 * amt})`; ctx.fillRect(cx, y0, CW, BAND);
      for (let i = 0; i < 200 * amt; i++) {
        const x = cx + r() * CW, y = y0 + r() * BAND, s = 1 + r() * 2.5;
        ctx.fillStyle = r() < 0.6 ? `rgba(40,30,20,${0.5 + r() * 0.4})` : `rgba(150,130,105,${0.4 + r() * 0.4})`;
        ctx.fillRect(x, y, s, s);
      }
    }
    if (f.low && (b === 1 || b === 3)) {
      ctx.fillStyle = "rgba(40,26,10,0.4)"; ctx.fillRect(cx, y0 + BAND - 7, CW, 7);
    }
  }
  // dirt crusted on the free ends of the dirtier fries
  // mould dabs in clusters
  if (f.mould > 0) {
    for (let c = 0; c < 3 + Math.round(f.mould * 4); c++) {
      const b = r() < 0.7 ? (r() < 0.5 ? 1 : 2) : 0;
      const mx = cx + 20 + r() * (CW - 40), my = cy + b * BAND + 6 + r() * 12;
      const n = 16 + Math.round(26 * f.mould);
      for (let i = 0; i < n; i++) {
        const x = mx + (r() - 0.5) * 32, y = my + (r() - 0.5) * 11;
        const rad = 1.5 + r() * 3.2;
        const q = r();
        const col = q < 0.4 ? "182,188,170" : q < 0.7 ? "108,128,100" : q < 0.9 ? "70,104,100" : "26,26,22";
        const gr = ctx.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, `rgba(${col},0.85)`);
        gr.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = gr; ctx.fillRect(x - rad, Math.max(y - rad, cy + b * BAND), rad * 2, rad * 2);
      }
    }
  }
  // glossy wet look: a few faint light streaks
  if (f.wet) {
    for (let i = 0; i < 14; i++) {
      const b = Math.floor(r() * 4), x = cx + r() * CW, y = cy + b * BAND + 4 + r() * 16, l = 10 + r() * 30;
      ctx.fillStyle = "rgba(235,215,140,0.28)"; ctx.fillRect(x, y, l, 1.5);
    }
  }
  // end patch: the cut end, paler inside, dried brown rim
  ctx.fillStyle = f.burnt > 0.5 ? "rgb(82,44,14)" : "rgb(210,170,80)";
  ctx.fillRect(cx, cy + 96, 12, 6);
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = `rgba(90,60,28,${0.3 + r() * 0.4})`;
    ctx.fillRect(cx + r() * 12, cy + 96 + r() * 6, 1.5, 1.5);
  }
  ctx.restore();
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = 512; cv.height = 512;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "rgb(170,132,64)"; ctx.fillRect(0, 0, 512, 512);
  const r = rng(77);
  FRIES.forEach((f, k) => paintCell(ctx, k, f, r));
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildFry(f, k, r) {
  const pts = f.p.map(a => new THREE.Vector3(a[0], a[1], a[2]));
  const n = pts.length - 1;
  const rings = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= n; i++) {
    const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, n)];
    const T = b.clone().sub(a).normalize();
    let S = new THREE.Vector3().crossVectors(up, T);
    if (S.lengthSq() < 1e-4) S.set(1, 0, 0);
    S.normalize();
    let U = new THREE.Vector3().crossVectors(T, S).normalize();
    // roll about T, growing along the fry so it twists a little
    const ang = f.roll * (1 + i * 0.5);
    const S2 = S.clone().multiplyScalar(Math.cos(ang)).addScaledVector(U, Math.sin(ang));
    const U2 = U.clone().multiplyScalar(Math.cos(ang)).addScaledVector(S, -Math.sin(ang));
    const squash = (i === 0 || i === n) ? 0.92 : 1;
    const hw = (W / 2) * squash * (0.94 + r() * 0.12), hh = (H / 2) * squash * (0.94 + r() * 0.12);
    const cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sy]) => {
      const c = pts[i].clone().addScaledVector(S2, sx * hw).addScaledVector(U2, sy * hh);
      c.x += (r() - 0.5) * 0.9; c.y += (r() - 0.5) * 0.9; c.z += (r() - 0.5) * 0.9;
      return c;
    });
    rings.push({ c: pts[i], cs });
  }
  // the snapped fry: its far end cut on a slant
  if (f.snapped) {
    const e = rings[n].cs;
    e[0].addScaledVector(new THREE.Vector3(-1, 0, 0), 3.2);
    e[3].addScaledVector(new THREE.Vector3(-1, 0, 0), 3.2);
    e[1].addScaledVector(new THREE.Vector3(1, 0, 0), 1.2);
  }
  const [cx, cy] = cellOrigin(k);
  const pos = [], uv = [];
  const P = (v, px, py) => { pos.push(v.x, v.y, v.z); uv.push(px / 512, 1 - py / 512); };
  const tri = (a, b, c, ua, ub, uc, ctr) => {
    const nrm = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a));
    const mid = a.clone().add(b).add(c).multiplyScalar(1 / 3).sub(ctr);
    if (nrm.dot(mid) < 0) { P(a, ...ua); P(c, ...uc); P(b, ...ub); }
    else { P(a, ...ua); P(b, ...ub); P(c, ...uc); }
  };
  for (let i = 0; i < n; i++) {
    const A = rings[i], B = rings[i + 1];
    const ctr = A.c.clone().add(B.c).multiplyScalar(0.5);
    const u0 = cx + (i / n) * CW, u1 = cx + ((i + 1) / n) * CW;
    for (let j = 0; j < 4; j++) {
      const j2 = (j + 1) % 4;
      const v0 = cy + j * BAND, v1 = v0 + BAND;
      tri(A.cs[j], A.cs[j2], B.cs[j], [u0, v0], [u0, v1], [u1, v0], ctr);
      tri(A.cs[j2], B.cs[j2], B.cs[j], [u0, v1], [u1, v1], [u1, v0], ctr);
    }
  }
  const cap = (ring, other) => {
    const e = ring.cs, q = [cx + 6, cy + 99];
    tri(e[0], e[1], e[2], q, q, q, other.c);
    tri(e[0], e[2], e[3], q, q, q, other.c);
  };
  cap(rings[0], rings[1]); cap(rings[n], rings[n - 1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export default function make() {
  const tex = makeTexture();
  const r = rng(11);
  const matDry = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0 });
  const matWet = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0 });
  const group = new THREE.Group();
  const geos = { dry: [], wet: [] };
  FRIES.forEach((f, k) => {
    const g = buildFry(f, k, r);
    (f.wet ? geos.wet : geos.dry).push(g);
  });
  // combine, drop to ground, centre, to metres
  const parts = [];
  for (const [key, list] of Object.entries(geos)) {
    if (!list.length) continue;
    let total = 0; list.forEach(g => total += g.attributes.position.count);
    const pos = new Float32Array(total * 3), uv = new Float32Array(total * 2);
    let o = 0;
    for (const g of list) {
      pos.set(g.attributes.position.array, o * 3); uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    parts.push([key, g]);
  }
  const box = new THREE.Box3();
  parts.forEach(([, g]) => { g.computeBoundingBox(); box.union(g.boundingBox); });
  const cxm = (box.min.x + box.max.x) / 2, czm = (box.min.z + box.max.z) / 2;
  for (const [key, g] of parts) {
    g.translate(-cxm, -box.min.y, -czm);
    g.scale(0.001, 0.001, 0.0009);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, key === "wet" ? matWet : matDry);
    m.name = "fries-" + key;
    group.add(m);
  }
  group.name = "french-fries";
  return group;
}
