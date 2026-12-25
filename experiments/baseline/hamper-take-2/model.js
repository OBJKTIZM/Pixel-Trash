import * as THREE from "three";

// Hamper, baseline. A wicker basket and its lid, one material, one 1024 px texture.
const N = 1024, H = 0.50, FOOT = 0.024;
const B = { hx: 0.19, hz: 0.14, r: 0.032 }, T = { hx: 0.208, hz: 0.158, r: 0.038 }, L = { hx: 0.216, hz: 0.168, r: 0.04 };
// texture regions in pixels. The first three run the whole way across, so they close on themselves.
const OUT = { x: 0, y: 0, w: N, h: 376 }, INN = { x: 0, y: 382, w: N, h: 256 }, ROPE = { x: 0, y: 644, w: N, h: 64 };
// flat faces, drawn from above: s is pixels per metre
const LID = { x: 0, y: 714, w: 390, h: 310, s: 880 }, UNDER = { x: 396, y: 714, w: 304, h: 310, s: 680 }, FLOOR = { x: 706, y: 714, w: 318, h: 310, s: 740 };
const TURNS = 192, SLANT = 40 / (2 * N); // rope strands round a rim, and how far one leans across the roll

function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function weave(g, R, o) {
  const r = rng(o.seed);
  g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
  g.fillStyle = "#17110b"; g.fillRect(R.x, R.y, R.w, R.h);
  const sp = o.sp, wp = o.wp, rows = Math.ceil(R.h / wp), cols = o.cols || Math.ceil(R.w / sp) + 1;
  // upright stakes, continuous
  for (let i = 0; i < cols; i++) {
    const x = R.x + i * sp, l = 44 + r() * 10;
    const gr = g.createLinearGradient(x, 0, x + sp, 0);
    gr.addColorStop(0, `hsl(34,8%,${l - 22}%)`); gr.addColorStop(.3, `hsl(36,9%,${l + 4}%)`);
    gr.addColorStop(.7, `hsl(36,9%,${l}%)`); gr.addColorStop(1, `hsl(34,8%,${l - 24}%)`);
    g.fillStyle = gr; g.fillRect(x + 1, R.y, sp - 2, R.h);
  }
  // weavers over and under: over three stakes, under one, stepping along (a twill)
  for (let j = 0; j < rows; j++) {
    const y = R.y + j * wp;
    const l = 50 + r() * 11, hue = 33 + r() * 6, tone = Array.from({ length: cols }, () => (r() - .5) * 6);
    let i = -4 + ((j % 4) + 4) % 4; // from one gap to the next, past both ends, so the seam closes
    while (i < cols + 4) {
      const under = (((i - j) % 4) + 4) % 4 === 0;
      if (under) { i++; continue; }
      let k = i; while (!((((k - j) % 4) + 4) % 4 === 0)) k++;
      const x0 = R.x + i * sp - 1, x1 = R.x + k * sp + 1;
      const ll = l + tone[((i % cols) + cols) % cols];
      const gr = g.createLinearGradient(0, y, 0, y + wp);
      gr.addColorStop(0, `hsl(${hue},9%,${ll - 26}%)`); gr.addColorStop(.25, `hsl(${hue},10%,${ll + 4}%)`);
      gr.addColorStop(.5, `hsl(${hue},9%,${ll + 9}%)`); gr.addColorStop(.8, `hsl(${hue},9%,${ll - 4}%)`);
      gr.addColorStop(1, `hsl(${hue},8%,${ll - 28}%)`);
      g.shadowColor = "rgba(0,0,0,.65)"; g.shadowBlur = 3; g.shadowOffsetY = 1.5;
      g.fillStyle = gr; g.beginPath(); g.roundRect(x0, y + 0.5, x1 - x0, wp - 1, 3); g.fill();
      g.shadowColor = "transparent"; g.shadowBlur = 0; g.shadowOffsetY = 0;
      // grain along the strand
      for (let n = 0; n < (x1 - x0) / 5; n++) {
        const yy = y + 1.5 + r() * (wp - 3), xx = x0 + r() * (x1 - x0);
        g.strokeStyle = r() < .5 ? `rgba(30,22,14,${.15 + r() * .15})` : `rgba(225,215,195,${.12 + r() * .14})`;
        g.lineWidth = 1; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + 5 + r() * 14, yy + (r() - .5) * 1.2); g.stroke();
      }
      i = k;
    }
  }
  // grain on stakes
  for (let n = 0; n < R.w * R.h / 60; n++) {
    g.strokeStyle = r() < .5 ? `rgba(30,22,14,${.08 + r() * .1})` : `rgba(225,215,195,${.06 + r() * .1})`;
    const xx = R.x + r() * R.w, yy = R.y + r() * R.h; g.lineWidth = 1; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + (r() - .5), yy + 3 + r() * 6); g.stroke();
  }
  // soft tone blotches: sun-bleached, dry
  for (let n = 0; n < 60; n++) {
    const bx = R.x + r() * R.w, by = R.y + r() * R.h, br = 20 + r() * 60;
    const gr = g.createRadialGradient(bx, by, 0, bx, by, br);
    const c = r() < .5 ? "230,225,210" : "50,40,28";
    gr.addColorStop(0, `rgba(${c},${.05 + r() * .07})`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(bx - br, by - br, br * 2, br * 2);
  }
  if (o.dark) { g.fillStyle = `rgba(14,10,6,${o.dark})`; g.fillRect(R.x, R.y, R.w, R.h); }
  if (o.grime) { // dirt gathers toward the bottom of the band
    const gr = g.createLinearGradient(0, R.y + R.h * .45, 0, R.y + R.h);
    gr.addColorStop(0, "rgba(34,28,20,0)"); gr.addColorStop(1, "rgba(34,28,20,.55)");
    g.fillStyle = gr; g.fillRect(R.x, R.y, R.w, R.h);
  }
  g.restore();
}

function paintHole(g, R, hx, hy, rx, ry, seed) {
  const r = rng(seed);
  g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
  const cx = R.x + hx, cy = R.y + hy;
  // dark worn halo first, then the see-through hole
  const gr = g.createRadialGradient(cx, cy, ry * .6, cx, cy, ry * 2.1);
  gr.addColorStop(0, "rgba(20,14,8,.7)"); gr.addColorStop(1, "rgba(20,14,8,0)");
  g.fillStyle = gr; g.fillRect(cx - rx * 2.4, cy - ry * 2.4, rx * 4.8, ry * 4.8);
  g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000"; g.beginPath();
  const M = 26;
  for (let a = 0; a < M; a++) {
    const ang = a / M * 6.2832, k = .72 + r() * .38;
    const px = cx + Math.cos(ang) * rx * k, py = cy + Math.sin(ang) * ry * k;
    a ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.fill(); g.globalCompositeOperation = "source-over";
  // snapped strand ends around the edge
  for (let a = 0; a < 18; a++) {
    const ang = a / 18 * 6.2832 + r() * .3, d = 1.02 + r() * .25;
    const px = cx + Math.cos(ang) * rx * d, py = cy + Math.sin(ang) * ry * d;
    g.strokeStyle = `rgba(${r() < .5 ? "190,178,150" : "70,56,40"},.8)`; g.lineWidth = 2;
    g.beginPath(); g.moveTo(px, py); g.lineTo(px - Math.cos(ang) * (4 + r() * 8), py - Math.sin(ang) * (3 + r() * 6)); g.stroke();
  }
  g.restore();
}

// how light the rolled rope is across its width: 0 at the wall below, 0.33 at its widest, 0.66 on top, 1 inside
const ropeTone = (v) => { const K = [[0, 20], [.2, 35], [.4, 46], [.62, 56], [.82, 48], [1, 24]]; let i = 0; while (i < K.length - 2 && v > K[i + 1][0]) i++;
  return K[i][1] + (K[i + 1][1] - K[i][1]) * (v - K[i][0]) / (K[i + 1][0] - K[i][0]); };

function rope(g, R, seed) {
  const r = rng(seed);
  g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
  for (let y = 0; y < R.h; y++) { g.fillStyle = `hsl(35,9%,${ropeTone(y / R.h)}%)`; g.fillRect(R.x, R.y + y, R.w, 1); }
  const n = TURNS / 2, p = R.w / n, lean = SLANT * 2 * N, tone = Array.from({ length: n }, () => r());
  const line = (x, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, R.y); g.lineTo(x + lean, R.y + R.h); g.stroke(); };
  for (let i = -5; i <= n; i++) {
    const t = tone[(i + n) % n], x = R.x + i * p;
    line(x, 2.8, `rgba(25,18,10,${.34 + t * .22})`); line(x + .5, 1.2, "rgba(20,14,8,.25)");
    line(x + p * .5, 3, `rgba(230,220,200,${.07 + t * .13})`);
  }
  for (let i = 0; i < 40; i++) {
    const bx = R.x + r() * R.w, by = R.y + r() * R.h, br = 18 + r() * 40;
    const gg = g.createRadialGradient(bx, by, 0, bx, by, br);
    gg.addColorStop(0, `rgba(40,32,22,${.1 + r() * .12})`); gg.addColorStop(1, "rgba(40,32,22,0)");
    g.fillStyle = gg; g.fillRect(bx - br, by - br, br * 2, br * 2);
  }
  g.restore();
}

// a point on a rounded rectangle, f of the way round from the back right, moved out by o
function at({ hx, hz, r }, f, o) {
  const a = hx - r, b = hz - r, q = Math.PI / 2 * r, total = 4 * (a + b) + 4 * q; let s = (((f % 1) + 1) % 1) * total;
  const C = [[a, -b, -90, 2 * b], [a, b, 0, 2 * a], [-a, b, 90, 2 * b], [-a, -b, 180, 2 * a]];
  for (const [cx, cz, a0, side] of C) {
    const turn = Math.min(s / q, 1), ang = (a0 + turn * 90) * Math.PI / 180, nx = Math.cos(ang), nz = Math.sin(ang);
    if (s <= q + side) { const d = Math.max(0, s - q); return [cx + nx * (r + o) - nz * d, cz + nz * (r + o) + nx * d]; }
    s -= q + side;
  }
  return [a, -hz - o];
}

// the inner half of a rolled rim, painted flat on a face: from o0 (v0) in to o1 (v1)
function ropeRing(g, R, P, o0, o1, v0, v1) {
  const px = ([x, z]) => [R.x + R.w / 2 + x * R.s, R.y + R.h / 2 + z * R.s];
  const loop = (o) => { g.beginPath(); for (let i = 0; i <= 240; i++) g.lineTo(...px(at(P, i / 240, o))); };
  g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip(); g.lineCap = "butt";
  g.lineWidth = 5; g.strokeStyle = "rgba(14,10,6,.35)"; loop(o1 - .001); g.stroke(); // the shadow at its foot
  const n = Math.ceil(Math.abs(o0 - o1) * R.s);
  for (let i = 0; i <= n; i++) { g.lineWidth = i ? 1.6 : 14; g.strokeStyle = `hsl(35,9%,${ropeTone(v0 + (v1 - v0) * i / n)}%)`; loop(o0 + (o1 - o0) * i / n + (i ? 0 : 6 / R.s)); g.stroke(); }
  const r = rng(9);
  for (let i = 0; i < TURNS; i++) for (const [d, w, c] of [[0, 1.8, `rgba(25,18,10,${.38 + r() * .22})`], [.5, 1.8, `rgba(230,220,200,${.07 + r() * .13})`]]) {
    g.strokeStyle = c; g.lineWidth = w; g.beginPath();
    g.moveTo(...px(at(P, (i + d) / TURNS + SLANT * v0, o0))); g.lineTo(...px(at(P, (i + d) / TURNS + SLANT * v1, o1))); g.stroke();
  }
  g.restore();
}

function atlas() {
  const c = document.createElement("canvas"); c.width = c.height = N;
  const g = c.getContext("2d");
  g.fillStyle = "#17110b"; g.fillRect(0, 0, N, N);
  const round = { sp: N / 72, wp: 9, cols: 72, grime: true }, hx = 488; // 72 stakes, so the twill meets itself at the seam
  weave(g, OUT, { ...round, seed: 11 });
  paintHole(g, OUT, hx, 300, 52, 36, 31);
  // the inside, painted at full height and then squeezed: it is dark
  const c2 = document.createElement("canvas"); c2.width = N; c2.height = OUT.h;
  const g2 = c2.getContext("2d");
  weave(g2, OUT, { ...round, seed: 5, dark: .62 }); paintHole(g2, OUT, hx, 300, 52, 36, 31);
  g.clearRect(INN.x, INN.y, INN.w, INN.h); g.drawImage(c2, INN.x, INN.y, INN.w, INN.h);
  rope(g, ROPE, 3);
  weave(g, LID, { seed: 21, sp: 16.6, wp: 10.4 }); ropeRing(g, LID, L, .006, -.013, .6, .92);
  weave(g, UNDER, { seed: 8, sp: 13, wp: 8, dark: .55 }); ropeRing(g, UNDER, L, .006, -.012, .12, 0);
  weave(g, FLOOR, { seed: 8, sp: 14, wp: 8.7, dark: .55 }); ropeRing(g, FLOOR, B, .006, -.009, .12, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping;
  return t;
}

const uvOf = (R, fu, fv) => [(R.x + fu * R.w) / N, 1 - (R.y + fv * R.h) / N];

class Mesh {
  constructor() { this.P = []; this.M = []; this.U = []; this.I = []; }
  v(p, n, uv) { const l = Math.hypot(...n); this.P.push(...p); this.M.push(n[0] / l, n[1] / l, n[2] / l); this.U.push(...uv); return this.P.length / 3 - 1; }
  tri(a, b, c) { // turned to face the way its corners' normals point
    const p = (i) => new THREE.Vector3().fromArray(this.P, i * 3), n = (i) => new THREE.Vector3().fromArray(this.M, i * 3);
    const f = p(b).sub(p(a)).cross(p(c).sub(p(a)));
    f.dot(n(a).add(n(b)).add(n(c))) < 0 ? this.I.push(a, c, b) : this.I.push(a, b, c);
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.M, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.U, 2));
    g.setIndex(this.I); return g;
  }
}

// One ring of 12 corners, three to each rounded corner, starting at the back right. The middle one of each three stands
// out a little, so two flat pieces keep the round corner's width. The first corner comes again at the end, for the seam.
// n = [outward, up] is the normal; tex(f, x, z) gives the place in the texture.
function ring(m, P, o, y, n, tex, step = 1) {
  const { hx, hz, r } = P, a = hx - r, b = hz - r, q = Math.PI / 2 * r, total = 4 * (a + b) + 4 * q, row = []; let s = 0;
  for (const [cx, cz, a0, side] of [[a, -b, -90, 2 * b], [a, b, 0, 2 * a], [-a, b, 90, 2 * b], [-a, -b, 180, 2 * a]]) {
    for (let k = 0; k < 3; k++) {
      if (k === 1 && step === 2) continue;
      const g = (a0 + k * 45) * Math.PI / 180, c = Math.cos(g), d = Math.sin(g), R = (r + o) * (k === 1 ? 1.035 : 1), x = cx + c * R, z = cz + d * R;
      row.push([x, z, c, d, (s + q * k / 2) / total]);
    }
    s += q + side;
  }
  row.push([...row[0].slice(0, 4), 1]);
  return row.map(([x, z, c, d, f]) => m.v([x, y, z], [c * n[0], n[1], d * n[0]], tex(f, x, z)));
}
const band = (m, a, b) => { for (let i = 0; i < a.length - 1; i++) m.quad(a[i], b[i], b[i + 1], a[i + 1]); };
const flat = (R) => (f, x, z) => uvOf(R, .5 + x * R.s / R.w, .5 + z * R.s / R.h);
const roll = (v) => (f) => uvOf(ROPE, f * 2, v);
const face = (m, row) => { const p = row.slice(0, -1); let i = 0, j = p.length - 1; // zigzag across, no centre point
  while (j - i > 1) { m.tri(p[i], p[i + 1], p[j]); i++; if (j - i > 1) { m.tri(p[i], p[j - 1], p[j]); j--; } } };

// a snapped strand: one thin triangle, or bent once
function strand(m, from, dir, len, bend, w, bent) {
  const D = new THREE.Vector3(...dir).normalize(), K = new THREE.Vector3(...bend).normalize(), F = new THREE.Vector3(...from);
  const pt = (t) => F.clone().addScaledVector(D, len * t).addScaledVector(K, len * t * t), side = new THREE.Vector3().crossVectors(D, K).normalize(), n = side.clone().cross(D).toArray();
  const pair = (t, k) => [-1, 1].map((e) => m.v(pt(t).addScaledVector(side, e * w / 2 * k).toArray(), n, uvOf(ROPE, .3411, .6 + e * .02)));
  const a = pair(0, 1), tip = m.v(pt(1).toArray(), n, uvOf(ROPE, .3411, .6));
  if (!bent) return m.tri(a[0], a[1], tip);
  const b = pair(.5, .75); m.quad(a[0], a[1], b[1], b[0]); m.tri(b[0], b[1], tip);
}

export default function make(step) {
  if (step === "under") return null;
  const mat = new THREE.MeshStandardMaterial({ map: atlas(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.95, metalness: 0 });

  const b = new Mesh(), M = (y) => { const t = y / H; return { hx: B.hx + (T.hx - B.hx) * t, hz: B.hz + (T.hz - B.hz) * t, r: B.r + (T.r - B.r) * t }; };
  // walls: straight from the rim to the foot, the print placed by height
  const side = (R, y) => (f) => uvOf(R, f, 1 - y / H), rim0 = H - .015, in0 = H + .002;
  band(b, ring(b, M(rim0), 0, rim0, [1, -.036], side(OUT, rim0)), ring(b, M(FOOT), 0, FOOT, [1, -.036], side(OUT, FOOT)));
  // inside: 12 corners at the top, 8 at the floor
  const top = ring(b, T, -.015, in0, [-1, .036], side(INN, H - .001)), low = ring(b, B, -.012, .02, [-1, .036], side(INN, 0), 2);
  for (let c = 0; c < 4; c++) {
    const t = top.slice(c * 3, c * 3 + 4), l = low.slice(c * 2, c * 2 + 3);
    b.tri(t[0], l[0], t[1]); b.tri(t[1], l[0], l[1]); b.tri(t[1], l[1], t[2]); b.quad(t[2], l[1], l[2], t[3]);
  }
  face(b, ring(b, B, -.012, .02, [0, 1], flat(FLOOR), 2));
  // rolled rim: under and out, up to the crest, and back in to the inside wall
  const r = [ring(b, M(rim0), 0, rim0, [.35, -1], roll(0)), ring(b, T, .0185, H - .001, [1, 0], roll(.33)), ring(b, T, .008, H + .0155, [.3, 1], roll(.66)), ring(b, T, -.015, in0, [-1, .15], roll(1))];
  for (let i = 0; i < 3; i++) band(b, r[i], r[i + 1]);
  // rolled foot, closed underneath by one flat face
  const f = [ring(b, M(FOOT), 0, FOOT, [.5, 1], roll(.92)), ring(b, B, .013, .012, [1, .05], roll(.45)), ring(b, B, .006, 0, [.45, -1], roll(.08))];
  band(b, f[0], f[1]); band(b, f[1], f[2]);
  face(b, ring(b, B, .006, 0, [0, -1], flat(FLOOR)));
  // loose strands
  strand(b, [.2, H + .01, .16], [.5, .8, .3], .06, [.4, -.1, .5], .008, true);
  strand(b, [-.1, H + .012, .163], [-.1, .8, .5], .05, [0, -.3, .7], .007);
  strand(b, [-.204, H - .06, .05], [-.8, .5, .1], .032, [-.3, -.5, 0], .007);
  strand(b, [-.19, .09, .1], [-.5, .3, .8], .045, [0, -.6, .5], .007, true);
  strand(b, [-.176, .132, .139], [-.2, -.3, .9], .04, [-.3, -.5, .3], .007);
  strand(b, [.196, .2, 0], [.9, .3, .1], .034, [.2, -.7, 0], .007, true);
  const basket = new THREE.Mesh(b.geometry(), mat); basket.name = "basket";

  const l = new Mesh();
  // lid: two faces with the inner half of the rim painted on, and the rim's outer half as two bands
  face(l, ring(l, L, .006, .0235, [0, 1], flat(LID)));
  face(l, ring(l, L, .006, .001, [0, -1], flat(UNDER)));
  const e = [ring(l, L, .006, .001, [.35, -1], roll(.12)), ring(l, L, .013, .012, [1, 0], roll(.33)), ring(l, L, .006, .0235, [.35, 1], roll(.6))];
  band(l, e[0], e[1]); band(l, e[1], e[2]);
  // loop: a 3-sided rope, a flat side outward, its ends sunk in the lid
  const curve = new THREE.CatmullRomCurve3([[-.057, .016], [-.052, .047], [0, .0645], [.052, .047], [.057, .016]].map(([x, y]) => new THREE.Vector3(x, y, 0))), J = 6, rows = [];
  for (let i = 0; i <= J; i++) {
    const p = curve.getPoint(i / J), t = curve.getTangent(i / J), out = [-t.y, t.x], row = [];
    for (let k = 0; k <= 3; k++) { const a = (k + .5) / 3 * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), R = .0102, u = k === 1 ? c : c + .35; row.push(l.v([p.x + out[0] * c * R, p.y + out[1] * c * R, s * R], [out[0] * u, out[1] * u, s], uvOf(ROPE, i / J * .3, .3 + k * .2))); }
    rows.push(row);
  }
  for (let i = 0; i < J; i++) for (let k = 0; k < 3; k++) l.quad(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]);
  strand(l, [.15, .02, .17], [.2, .7, .6], .045, [.3, -.5, .5], .008, true);
  const lid = new THREE.Mesh(l.geometry(), mat); lid.name = "lid";
  // askew, a little lower than the detailed model's, so its front right corner rests on the rim instead of hovering
  lid.rotation.set(.05, .09, -.05); lid.position.set(.012, H + .0302, -.004);

  const g = new THREE.Group(); g.add(basket, lid); return g;
}
