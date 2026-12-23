import * as THREE from "three";

// Work boot, baseline. Origin, size, pose, colours and wear follow experiments/scout/work-boot/model.js.
// "Column" is the detailed model's place round the boot, 0 to 12: 0 back, 3 outer side (-x), 6 toe, 9 inner side.
// The upper's picture still runs by column, but its seam sits on the heel's corner (column 1), not the back centre.

const TEX = 512;

/* ---------- texture (one 512 atlas) ----------
   x 0..320   : leather upper, by column from 1 round to 13
   x 324..512 : y 0..150 sole wall and welt (one half, mirrored at the toe), y 156..402 lace plate and flap,
                y 404..512 tread; right-hand strip: lace, webbing, and the welt's top with the insole */
function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d", { willReadFrequently: true });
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


  // the lace plate is part of the leather now: a soft dark edge stands in for its step
  clip(0, 96, 320, 256, () => {
    for (const [x, s] of [[133, -1], [187, 1]]) {
      const eg = g.createLinearGradient(x, 0, x + s * 7, 0);
      eg.addColorStop(0, "rgba(14,7,3,0.75)"); eg.addColorStop(1, "rgba(14,7,3,0)");
      g.fillStyle = eg; g.fillRect(Math.min(x, x + s * 7), 96, 7, 256);
    }
  });
  // turn the picture so its seam falls on column 1
  {
    const t = document.createElement("canvas"); t.width = 320; t.height = 512;
    t.getContext("2d").drawImage(c, 0, 0, 320, 512, 0, 0, 320, 512);
    clip(0, 0, 320, 512, () => { g.drawImage(t, -320 / 12, 0); g.drawImage(t, 320 - 320 / 12, 0); });
  }

  /* ---- sole wall: 150 px for 40 mm, 188 px for heel corner to toe ---- */
  clip(324, 0, 188, 150, () => {
    g.fillStyle = "#1d1a18"; g.fillRect(324, 0, 188, 150);
    g.fillStyle = "#2a2724";
    for (let i = 0; i < 18; i++) g.fillRect(324 + i * 10.4, 45, 5.2, 105);
    const blots = (y, h, n, dark, light) => { for (let i = 0; i < n; i++) {
      g.fillStyle = rnd() < 0.55 ? dark : light; g.beginPath();
      g.ellipse(rr(324, 512), rr(y, y + h), rr(4, 14), rr(2, 7), 0, 0, 6.3); g.fill(); } };
    blots(45, 105, 45, "rgba(10,8,6,0.3)", "rgba(95,80,60,0.4)");
    const bg = g.createLinearGradient(0, 150, 0, 118);
    bg.addColorStop(0, "rgba(50,40,30,0.6)"); bg.addColorStop(1, "rgba(50,40,30,0)");
    g.fillStyle = bg; g.fillRect(324, 118, 188, 32);
    // the welt, with the shadow of its overhang under it
    g.fillStyle = "#8c7b5c"; g.fillRect(324, 0, 188, 45);
    clip(324, 0, 188, 45, () => blots(0, 45, 40, "rgba(60,45,30,0.32)", "rgba(190,170,130,0.3)"));
    g.strokeStyle = "rgba(60,45,30,0.9)"; g.lineWidth = 3; g.setLineDash([10, 8]);
    g.beginPath(); g.moveTo(324, 18); g.lineTo(512, 18); g.stroke(); g.setLineDash([]);
    g.fillStyle = "rgba(205,185,140,0.35)"; g.fillRect(324, 0, 188, 4);
    const wg = g.createLinearGradient(0, 45, 0, 66);
    wg.addColorStop(0, "rgba(4,3,2,0.95)"); wg.addColorStop(1, "rgba(4,3,2,0)");
    g.fillStyle = wg; g.fillRect(324, 45, 188, 21);
  });

  /* ---- tread ---- */
  clip(324, 404, 188, 108, () => {
    g.fillStyle = "#1a1816"; g.fillRect(324, 404, 188, 108);
    g.fillStyle = "#34302c";
    for (let x = 330; x < 512; x += 11) {
      g.beginPath(); g.moveTo(x, 409); g.lineTo(x + 7, 409); g.lineTo(x + 3, 507); g.lineTo(x - 4, 507); g.closePath(); g.fill();
    }
    g.fillStyle = "#1a1816"; g.fillRect(360, 404, 18, 108);        // smooth arch gap
    blot(324, 404, 188, 108, 110, 2, 8, "rgba(95,80,60,0.4)", "rgba(10,8,6,0.4)");
    g.fillStyle = "rgba(120,100,70,0.35)"; g.beginPath(); g.ellipse(490, 456, 18, 30, 0, 0, 6.3); g.fill();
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

  clip(436, 156, 76, 44, () => {
    g.fillStyle = "#8f8466"; g.fillRect(436, 156, 36, 40);         // lace tails
    blot(436, 156, 36, 40, 40, 1, 4, "rgba(60,45,30,0.4)", "rgba(220,205,170,0.3)");
    g.fillStyle = "#6a5e46"; g.fillRect(476, 156, 36, 40);         // webbing pull loop
    g.fillStyle = "rgba(0,0,0,0.25)"; for (let x = 480; x < 510; x += 6) g.fillRect(x, 156, 2, 40);
  });
  /* ---- top of the welt, and the dark insole you see down the shaft ---- */
  clip(436, 232, 76, 168, () => {
    g.fillStyle = "#8c7b5c"; g.fillRect(436, 232, 76, 168);
    blot(436, 232, 76, 168, 90, 2, 6, "rgba(60,45,30,0.3)", "rgba(190,170,130,0.3)");
    g.fillStyle = "#1a120c"; g.beginPath();
    BASE.forEach((q, k) => { const [x, y] = capPx(q[1] * 0.92, q[2] * 0.97); k ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.closePath(); g.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
const capPx = (x, z) => [474 + (x / 0.128) * 76, 316 + (z - 0.006) / 0.32 * 168];

/* ---------- corners: [column, x, z, y] ---------- */
// welt's top edge, then the leather's foot inside it
const WELT = [[1, -.028, -.133], [2.3, -.054, -.066], [3.6, -.0575, .066], [5, -.032, .143], [6, .006, .160],
  [7, .042, .143], [8.4, .0625, .066], [9.7, .054, -.066], [11, .028, -.133], [12, 0, -.145]];
const BASE = [[1, -.024, -.126], [2.3, -.0465, -.063], [3.6, -.049, .063], [5, -.0265, .136], [6, .006, .152],
  [7, .0365, .136], [8.4, .054, .063], [9.7, .0465, -.063], [11, .024, -.126], [12, 0, -.137]];
const SOLE = [[1, -.0285, -.127, 0], [2, -.0455, -.084, 0], [3, -.055, .005, .018], [4, -.0465, .097, 0], [5, -.028, .142, .004],
  [6, .006, .157, .012], [7, .0385, .142, .004], [8, .0525, .097, 0], [9, .055, .005, .022], [10, .0455, -.084, 0],
  [11, .0285, -.127, 0], [12, 0, -.142, 0]];

const px = (x, y) => [x / TEX, 1 - y / TEX];
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- a small mesh builder: corners are {p, uv}, normals are shared inside a smooth group ---------- */
class Mesh {
  constructor() { this.tris = []; }
  tri(a, b, c, group) {
    const n = V().subVectors(b.p, a.p).cross(V().subVectors(c.p, a.p));
    if (n.length() < 1e-9) return;
    this.tris.push({ v: [a, b, c], n: n.normalize(), group });
  }
  // joins two chains of corners running the same way, counts free to differ, by the shortest set of cross edges;
  // `upright` picks edges that stay on their column instead, as short cuts across a rounded corner would cave it in
  join(lo, hi, group, upright = false) {
    const L = lo.length, H = hi.length, best = Array.from({ length: L }, () => Array(H).fill(null));
    for (let i = 0; i < L; i++) for (let j = 0; j < H; j++) {
      const d = lo[i].p.distanceTo(hi[j].p) * (upright ? 0.05 : 1) + (upright ? Math.abs(lo[i].i - hi[j].i) : 0);
      if (!i && !j) { best[i][j] = [d, 0]; continue; }
      const a = i ? best[i - 1][j][0] : Infinity, b = j ? best[i][j - 1][0] : Infinity;
      best[i][j] = a < b ? [a + d, 1] : [b + d, 2];
    }
    for (let i = L - 1, j = H - 1; i || j;) {
      if (best[i][j][1] === 1) { this.tri(lo[i - 1], lo[i], hi[j], group); i--; } else { this.tri(lo[i], hi[j], hi[j - 1], group); j--; }
    }
  }
  // a flat outline as a strip of rungs from side to side
  rungs(pairs, up, group) {
    for (let k = 0; k + 1 < pairs.length; k++) {
      const [a, b] = pairs[k], [c, d] = pairs[k + 1];   // a, c on -x; b, d on +x; running to +z
      if (up) { this.tri(a, d, b, group); this.tri(a, c, d, group); } else { this.tri(a, b, d, group); this.tri(a, d, c, group); }
    }
  }
  geometry() {
    const key = (p) => `${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`, sum = new Map();
    for (const t of this.tris) t.v.forEach((v, i) => {
      const e = V().subVectors(t.v[(i + 1) % 3].p, v.p).normalize(), f = V().subVectors(t.v[(i + 2) % 3].p, v.p).normalize();
      const k = t.group + key(v.p); if (!sum.has(k)) sum.set(k, V());
      sum.get(k).addScaledVector(t.n, Math.acos(Math.min(1, Math.max(-1, e.dot(f)))));
    });
    const seen = new Map(), pos = [], nor = [], uvs = [], idx = [];
    for (const t of this.tris) for (const v of t.v) {
      const k = `${t.group}${key(v.p)}|${v.uv.map((x) => x.toFixed(5))}`;
      if (!seen.has(k)) {
        seen.set(k, pos.length / 3);
        pos.push(...v.p.toArray()); uvs.push(...v.uv); nor.push(...sum.get(t.group + key(v.p)).clone().normalize().toArray());
      }
      idx.push(seen.get(k));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    return g;
  }
}

export default function make(step) {
  const under = step === "under", m = new Mesh();

  /* ---- sole and welt: one wall, the tread, and one flat top the leather stands on ---- */
  // the wall's picture runs from the heel to the toe on each side, by true distance
  const run = (ring, y) => {
    const half = (from) => { let s = 0; const out = []; from.forEach((q, k) => {
      if (k) s += Math.hypot(q[1] - from[k - 1][1], q[2] - from[k - 1][2]); out.push([q, s]); }); return out.map(([q, s2]) => [q, s2 / s]); };
    const toe = ring.findIndex((q) => q[0] === 6), last = ring.length - 1, back = ring[last];
    const mk = ([q, t]) => { const yy = q[3] ?? y; return { p: V(q[1], yy, q[2]), uv: px(326 + t * 184, 149 - yy / 0.04 * 147) }; };
    const left = half([back, ...ring.slice(0, toe + 1)]).map(mk);
    const right = half([back, ...ring.slice(toe, last).reverse()]).map(mk).reverse();
    return [left, right];
  };
  const [soleL, soleR] = run(SOLE), [weltL, weltR] = run(WELT, 0.04);
  m.join(soleL, weltL, "wall"); m.join(soleR, weltR, "wall");

  const by = (ring, i) => ring.find((q) => q[0] === i);
  const tr = (i) => { const q = by(SOLE, i); return { p: V(q[1], q[3], q[2]), uv: px(324 + (q[2] + 0.15) / 0.315 * 188, 404 + (q[1] + 0.06) / 0.12 * 108) }; };
  m.rungs([[12, 12], [1, 11], [2, 10], [3, 9], [4, 8], [5, 7], [6, 6]].map(([a, b]) => [tr(a), tr(b)]), false, "tread");
  const ct = (i) => { const q = by(WELT, i); return { p: V(q[1], 0.04, q[2]), uv: px(...capPx(q[1], q[2])) }; };
  m.rungs([[12, 12], [1, 11], [2.3, 9.7], [3.6, 8.4], [5, 7], [6, 6]].map(([a, b]) => [ct(a), ct(b)]), true, "top");

  /* ---- upper ---- */
  // a corner of the leather: column, position, row of the picture
  const U = (i, x, y, z, row) => ({ p: V(x, y, z), i, uv: px(0.5 + (i - 1) / 12 * 319, row) });
  const again = (v) => ({ ...v, i: v.i + 12, uv: [v.uv[0] + 319 / TEX, v.uv[1]] });   // same corner across the picture's seam
  const foot = BASE.map(([i, x, z]) => U(i, x, 0.0395, z, 505));
  const toe = [U(5, -.026, .073, .110, 455), U(6, .006, .074, .1245, 455), U(7, .0365, .073, .110, 455)];
  const ankle = [U(3.6, -.046, .112, -.016, 341), U(5, -.0265, .1075, .029, 350), U(7, .0335, .1075, .029, 350), U(8.4, .047, .112, -.016, 341)];
  // the collar sags to a torn dip on the outer side; its back edge is one straight piece behind the pull loop
  const rim = under
    ? [U(1, -.031, .226, -.1245, 100), U(3.2, -.053, .195, -.071, 140), U(5, -.031, .2295, -.017, 100),
      U(7, .031, .2295, -.017, 100), U(8.6, .0485, .228, -.054, 100), U(11, .031, .228, -.1245, 100)]
    : [U(1, -.0254, .226, -.1275, 100), U(2, -.0405, .216, -.108, 116), U(3.2, -.053, .195, -.071, 140), U(5, -.031, .2295, -.017, 100),
      U(7, .031, .2295, -.017, 100), U(8.6, .0485, .228, -.054, 100), U(10, .0415, .228, -.108, 100), U(11, .0254, .228, -.1275, 100)];
  const bend = [U(5, -.0275, .168, -.011, 230), U(7, .0285, .168, -.011, 230)];
  const at = (ring, i) => ring.find((v) => v.i === i);
  const span = (ring, a, b) => ring.filter((v) => v.i >= a && v.i <= b);

  // toe band: foot to toe row
  const A3 = at(ankle, 3.6), A8 = at(ankle, 8.4), T5 = at(toe, 5), T7 = at(toe, 7), seam = (ring) => ({ ...again(ring[0]) });
  m.join(span(foot, 3.6, 8.4), [at(foot, 3.6), ...toe, at(foot, 8.4)], "upper");
  // instep: toe row to ankle, its corner edges running from T5 and T7 back to the sides so the stitching isn't pinched
  const A5 = at(ankle, 5), A7 = at(ankle, 7);
  m.join([T5], [A3, A5], "upper"); m.join(toe.slice(0, 2), [A5], "upper"); m.join([toe[1]], [A5, A7], "upper");
  m.join(toe.slice(1), [A7], "upper"); m.join([T7], [A7, A8], "upper");
  // sides and back: no ankle row behind A3 and A8, straight from foot to rim
  m.join([at(foot, 2.3), at(foot, 3.6), T5], [A3], "upper"); m.join([T7, at(foot, 8.4), at(foot, 9.7)], [A8], "upper");
  const R3 = at(rim, 3.2), R8 = at(rim, 8.6), side = span(foot, 1, 2.3), back = [...span(foot, 9.7, 12), seam(foot)];
  m.join([...side, A3], span(rim, 1, 3.2), "upper", true); m.join([A8, ...back], [...span(rim, 8.6, 12), seam(rim)], "upper", true);
  // round the bend's corners to the collar
  m.join([A3, A5], [bend[0]], "upper"); m.join([A3, bend[0], at(rim, 5)], [R3], "upper");
  m.join([A7, A8], [bend[1]], "upper"); m.join([at(rim, 7), bend[1], A8], [R8], "upper");
  // lace plate: the same leather, on the sharper part of the picture
  const plate = (row, vs) => vs.map((v) => ({ p: v.p, uv: px(328 + (v.i - 5) * 50, row) }));
  const low = plate(400, span(ankle, 5, 7)), mid = plate(311, bend), high = plate(226, span(rim, 5, 7));
  m.join(low, mid, "upper"); m.join(mid, high, "upper");

  // lining behind the plate, on the part of the leather's picture the plate left free, so the laces' print doesn't show through from inside
  {
    const [a, b] = [at(rim, 5).p, at(rim, 7).p], c = V(.027, .125, -.012), d = V(-.027, .125, -.012);
    const q = [[a, 5, 100], [b, 7, 100], [c, 7, 315], [d, 5, 315]].map(([p, i, row]) => ({ p, uv: U(i, 0, 0, 0, row).uv }));
    m.tri(q[1], q[0], q[3], "lining"); m.tri(q[1], q[3], q[2], "lining");
  }

  /* ---- tongue flopping forward ---- */
  m.join(high, [{ p: V(-.030, .2575, .0125), uv: px(328, 158) }, { p: V(.0380, .2575, .0125), uv: px(428, 158) }], "flap");

  /* ---- loose lace tails, from the edge of the plate ---- */
  const strip = (pts, w, face, u) => {
    const len = pts.length - 1, rows = pts.map((p, k) => {
      const dir = V().subVectors(pts[Math.min(k + 1, len)], pts[Math.max(k - 1, 0)]).normalize(), side = V().crossVectors(dir, face).normalize().multiplyScalar(w / 2);
      const y = 158 + k / len * 34;
      return [{ p: p.clone().sub(side), uv: px(u[0], y) }, { p: p.clone().add(side), uv: px(u[1], y) }];
    });
    for (let k = 0; k < len; k++) { const [a, b] = rows[k], [c, d] = rows[k + 1]; m.tri(a, b, d, "lace" + pts[0].x); m.tri(a, d, c, "lace" + pts[0].x); }
  };
  strip([V(-.0290, .178, -.0100), V(-.0475, .111, .0095)], .0055, V(.2, .4, 1), [440, 466]);
  strip([V(.0300, .180, -.0100), V(.049, .163, -.0155), V(.052, .111, .013)], .0055, V(.7, .2, .8), [440, 466]);

  /* ---- pull loop at the back ---- */
  strip([V(0, .250, -.132), V(0, .186, -.1345)], .022, V(0, 0, -1), [480, 506]);

  const mesh = new THREE.Mesh(m.geometry(), new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.88, metalness: 0, side: THREE.DoubleSide }));
  mesh.name = "work-boot";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
