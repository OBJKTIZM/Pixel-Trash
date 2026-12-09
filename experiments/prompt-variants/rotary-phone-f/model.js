import * as THREE from "three";

// Rotary phone, found in the rubble. Faded red shell, rusted dial, handset knocked askew,
// cord torn off. One mesh, one 512 px atlas. Metres, Y up, front +Z.

const S = 512, PAD = 1.5;
// atlas rectangles in px: [x, y, w, h]
const R = {
  slope: [0, 0, 256, 130], ridge: [0, 136, 256, 84], back: [0, 226, 256, 92],
  front: [0, 324, 256, 32], step: [0, 360, 256, 26], chamfer: [0, 390, 256, 32], bottom: [0, 426, 256, 30],
  side: [262, 0, 210, 105], dial: [262, 112, 120, 120], dialSide: [388, 112, 64, 24],
  cups: [262, 240, 200, 50], earTop: [262, 296, 60, 60], mouthTop: [328, 296, 60, 60],
  handle: [262, 362, 200, 40], pad: [468, 296, 40, 40], cord: [262, 408, 200, 20],
};
const uvOf = (r, s, t) => [(r[0] + PAD + s * (r[2] - 2 * PAD)) / S, 1 - (r[1] + PAD + t * (r[3] - 2 * PAD)) / S];

const V = (x, y, z) => new THREE.Vector3(x, y, z);

class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; this.count = 0; }
  vert(p, n, uv) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(uv[0], uv[1]); return this.count++; }
  tri(a, b, c) { this.i.push(a, b, c); }
  // flat quad, outward normal chosen against a centre point
  quad(P, UV, centre) {
    const n = new THREE.Vector3().subVectors(P[1], P[0]).cross(new THREE.Vector3().subVectors(P[2], P[0])).normalize();
    const cen = P.reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(0.25);
    if (n.dot(cen.sub(centre)) < 0) n.negate();
    const id = P.map((p, k) => this.vert(p, n, UV[k]));
    this.tri(id[0], id[1], id[2]); this.tri(id[0], id[2], id[3]);
  }
  // oriented box, local axes through matrix M
  box(M, size, rect, noBottom) {
    const [hx, hy, hz] = size.map((v) => v / 2);
    const c = (a, b, d) => V(a * hx, b * hy, d * hz).applyMatrix4(M);
    const centre = V(0, 0, 0).applyMatrix4(M);
    const faces = [
      [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]], [[-1, -1, -1], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1]],
      [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]],
      [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]],
    ];
    if (!noBottom) faces.push([[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]);
    const uvs = [uvOf(rect, 0, 0), uvOf(rect, 1, 0), uvOf(rect, 1, 1), uvOf(rect, 0, 1)];
    for (const f of faces) this.quad(f.map((q) => c(...q)), uvs, centre);
  }
  // cylinder / cone along local +Y, smooth sides, flat top cap, no bottom cap
  cyl(M, rB, rT, h, seg, sideRect, topRect) {
    const nm = new THREE.Matrix3().getNormalMatrix(M);
    const sl = (rB - rT) / h;
    const base = this.count;
    for (let k = 0; k <= seg; k++) {
      const a = (k / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const n = V(c, sl, s).normalize().applyMatrix3(nm).normalize();
      this.vert(V(rB * c, 0, rB * s).applyMatrix4(M), n, uvOf(sideRect, k / seg, 1));
      this.vert(V(rT * c, h, rT * s).applyMatrix4(M), n, uvOf(sideRect, k / seg, 0));
    }
    for (let k = 0; k < seg; k++) {
      const a = base + 2 * k;
      this.tri(a, a + 2, a + 1); this.tri(a + 1, a + 2, a + 3);
    }
    const up = V(0, 1, 0).applyMatrix3(nm).normalize();
    const ctr = this.vert(V(0, h, 0).applyMatrix4(M), up, uvOf(topRect, 0.5, 0.5));
    const ring = [];
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      ring.push(this.vert(V(rT * c, h, rT * s).applyMatrix4(M), up, uvOf(topRect, 0.5 + 0.5 * c, 0.5 + 0.5 * s)));
    }
    for (let k = 0; k < seg; k++) this.tri(ctr, ring[k], ring[(k + 1) % seg]);
  }
  // elliptical tube along a path; ref picks the orientation of the cross-section
  sweep(path, ref, ry, rz, sides, rect, capEnd) {
    const n = path.length, seg = [], T = [];
    for (let i = 0; i < n - 1; i++) seg.push(new THREE.Vector3().subVectors(path[i + 1], path[i]).normalize());
    for (let i = 0; i < n; i++) {
      if (i === 0) T.push(seg[0].clone());
      else if (i === n - 1) T.push(seg[n - 2].clone());
      else T.push(seg[i - 1].clone().add(seg[i]).normalize());
    }
    const lens = [0];
    for (let i = 1; i < n; i++) lens.push(lens[i - 1] + path[i].distanceTo(path[i - 1]));
    const base = this.count, frames = [];
    for (let i = 0; i < n; i++) {
      const N = new THREE.Vector3().crossVectors(ref, T[i]).normalize();
      const B = new THREE.Vector3().crossVectors(T[i], N).normalize();
      const miter = 1 / Math.max(0.6, T[i].dot(seg[Math.min(i, n - 2)]));
      frames.push([N, B]);
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        const p = path[i].clone().addScaledVector(N, ry * c * miter).addScaledVector(B, rz * s);
        const nr = N.clone().multiplyScalar(c / ry).addScaledVector(B, s / rz).normalize();
        this.vert(p, nr, uvOf(rect, lens[i] / lens[n - 1], k / sides));
      }
    }
    const row = sides + 1;
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) {
      const a = base + i * row + k, b = a + row;
      this.tri(a, b, a + 1); this.tri(a + 1, b, b + 1);
    }
    if (capEnd) {
      const last = n - 1, tn = T[last];
      const ctr = this.vert(path[last], tn, uvOf(rect, 1, 0.5));
      const ids = [];
      for (let k = 0; k < sides; k++) ids.push(base + last * row + k);
      const cap = ids.map((id) => this.vert(V(this.p[id * 3], this.p[id * 3 + 1], this.p[id * 3 + 2]), tn, uvOf(rect, 1, 0.5)));
      for (let k = 0; k < sides; k++) this.tri(ctr, cap[k], cap[(k + 1) % sides]);
    }
  }
  build() {
    const g = new THREE.BufferGeometry();
    const idx = this.i.slice();
    const P = this.p, N = this.n;
    for (let t = 0; t < idx.length; t += 3) {
      const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]];
      const pa = V(P[a * 3], P[a * 3 + 1], P[a * 3 + 2]), pb = V(P[b * 3], P[b * 3 + 1], P[b * 3 + 2]), pc = V(P[c * 3], P[c * 3 + 1], P[c * 3 + 2]);
      const fn = pb.sub(pa).cross(pc.sub(pa));
      const vn = V(N[a * 3] + N[b * 3] + N[c * 3], N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1], N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2]);
      if (fn.dot(vn) < 0) { idx[t + 1] = c; idx[t + 2] = b; }
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(idx);
    return g;
  }
}

// ---------- texture ----------
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function makeTexture() {
  const cv = typeof document !== "undefined" ? document.createElement("canvas") : new OffscreenCanvas(S, S);
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const rnd = rng(1974);
  const RED = [146, 38, 30], FADE = [190, 104, 86], DIRT = [40, 30, 23], CHIP = [218, 196, 176], RUST = [150, 72, 28];

  g.fillStyle = css(mix(RED, DIRT, 0.2)); g.fillRect(0, 0, S, S);

  const clip = (r, fn) => { g.save(); g.beginPath(); g.rect(r[0], r[1], r[2], r[3]); g.clip(); fn(r[0], r[1], r[2], r[3]); g.restore(); };
  const grad = (r, top, bot) => clip(r, (x, y, w, h) => {
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, css(top)); gr.addColorStop(1, css(bot));
    g.fillStyle = gr; g.fillRect(x, y, w, h);
  });
  // weathering: sun fade on the upper end, grime on the lower, rain streaks, specks, chipped edges, rust
  const weather = (r, o) => clip(r, (x, y, w, h) => {
    let gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, css(FADE, o.sun || 0)); gr.addColorStop(0.7, css(FADE, 0));
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0.2, css(DIRT, 0)); gr.addColorStop(1, css(DIRT, o.dirt || 0));
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    for (let i = 0; i < (o.streaks || 0); i++) {
      const sx = x + rnd() * w, len = h * (0.3 + rnd() * 0.7), sw = 1 + rnd() * 2.5;
      const sg = g.createLinearGradient(0, y, 0, y + len);
      sg.addColorStop(0, css(DIRT, 0)); sg.addColorStop(0.3, css(DIRT, 0.05 + rnd() * 0.15)); sg.addColorStop(1, css(DIRT, 0));
      g.fillStyle = sg; g.fillRect(sx, y, sw, len);
    }
    for (let i = 0; i < (o.speck || 0); i++) {
      const dark = rnd() < 0.65;
      g.fillStyle = dark ? css(DIRT, 0.1 + rnd() * 0.25) : css(CHIP, 0.06 + rnd() * 0.14);
      const s = 1 + rnd() * 2.2; g.fillRect(x + rnd() * w, y + rnd() * h, s, s * (0.6 + rnd()));
    }
    for (let i = 0; i < (o.rust || 0); i++) {
      const cx = x + rnd() * w, cy = y + rnd() * h, rr = 3 + rnd() * 9;
      const rg = g.createRadialGradient(cx, cy, 0, cx, cy, rr);
      rg.addColorStop(0, css(RUST, 0.4)); rg.addColorStop(1, css(RUST, 0));
      g.fillStyle = rg; g.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
    }
    for (let i = 0; i < (o.chips || 0); i++) {
      const edge = Math.floor(rnd() * 4), a = rnd(), cw = 2 + rnd() * 7, ch = 1 + rnd() * 2.4;
      g.fillStyle = css(CHIP, 0.35 + rnd() * 0.4);
      if (edge === 0) g.fillRect(x + a * w, y, cw, ch);
      else if (edge === 1) g.fillRect(x + a * w, y + h - ch, cw, ch);
      else if (edge === 2) g.fillRect(x, y + a * h, ch, cw);
      else g.fillRect(x + w - ch, y + a * h, ch, cw);
    }
    g.lineWidth = 0.7;
    for (let i = 0; i < (o.scratch || 0); i++) {
      const sx = x + rnd() * w, sy = y + rnd() * h, a = rnd() * Math.PI, l = 5 + rnd() * 20;
      g.strokeStyle = css(CHIP, 0.2 + rnd() * 0.25);
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l); g.stroke();
    }
  });

  // shell strips
  const strip = (r, f1, f2, o) => { grad(r, mix(RED, FADE, f1), mix(RED, FADE, f2)); weather(r, o); };
  strip(R.slope, 0.5, 0.25, { sun: 0.3, dirt: 0.5, streaks: 22, speck: 450, rust: 5, chips: 26, scratch: 24 });
  strip(R.ridge, 0.6, 0.45, { sun: 0.3, dirt: 0.55, streaks: 14, speck: 260, rust: 3, chips: 18, scratch: 12 });
  strip(R.back, 0.25, 0.0, { sun: 0.2, dirt: 0.8, streaks: 30, speck: 320, rust: 4, chips: 16, scratch: 10 });
  strip(R.front, 0.12, 0.05, { sun: 0.1, dirt: 0.7, streaks: 8, speck: 120, rust: 1, chips: 8, scratch: 4 });
  strip(R.step, 0.4, 0.3, { sun: 0.3, dirt: 0.4, streaks: 4, speck: 80, chips: 8 });
  strip(R.chamfer, 0.5, 0.2, { sun: 0.3, dirt: 0.5, streaks: 4, speck: 80, chips: 8 });
  grad(R.bottom, DIRT, mix(DIRT, [20, 16, 12], 0.5)); weather(R.bottom, { speck: 100 });
  strip(R.side, 0.3, 0.0, { sun: 0.25, dirt: 0.9, streaks: 40, speck: 500, rust: 6, chips: 30, scratch: 20 });

  // dial plate on the slope (the finger wheel stands on it, centre of the slope strip)
  {
    const cx = 128, cy = 65;
    let rg = g.createRadialGradient(cx, cy, 38, cx, cy, 53);
    rg.addColorStop(0, "rgba(10,8,6,0.8)"); rg.addColorStop(0.55, "rgba(10,8,6,0.45)"); rg.addColorStop(1, "rgba(10,8,6,0)");
    g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, 53, 0, 7); g.fill();
    g.fillStyle = css([176, 164, 128]); g.beginPath(); g.arc(cx, cy, 50, 0, 7); g.fill();
    g.strokeStyle = css([52, 44, 34], 0.9); g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, 50, 0, 7); g.stroke();
    rg = g.createRadialGradient(cx, cy, 20, cx, cy, 50);
    rg.addColorStop(0, css(DIRT, 0)); rg.addColorStop(1, css(DIRT, 0.55));
    g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, 50, 0, 7); g.fill();
  }

  // finger wheel top (120 px square, circle radius ~57 px = 40 mm)
  clip(R.dial, (x, y) => {
    const cx = x + 60, cy = y + 60;
    g.fillStyle = css([112, 108, 100]); g.fillRect(x, y, 120, 120);
    const sg = g.createConicGradient ? g.createConicGradient(0.6, cx, cy) : null;
    if (sg) { sg.addColorStop(0, "rgba(255,255,255,0.14)"); sg.addColorStop(0.25, "rgba(0,0,0,0.12)"); sg.addColorStop(0.5, "rgba(255,255,255,0.16)"); sg.addColorStop(0.75, "rgba(0,0,0,0.12)"); sg.addColorStop(1, "rgba(255,255,255,0.14)"); g.fillStyle = sg; g.fillRect(x, y, 120, 120); }
    // rust bloom from the rim
    for (let i = 0; i < 60; i++) {
      const a = rnd() * 6.28, d = 30 + rnd() * 28, rr = 2 + rnd() * 7;
      const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d;
      const rg = g.createRadialGradient(px, py, 0, px, py, rr);
      rg.addColorStop(0, css(RUST, 0.55)); rg.addColorStop(1, css(RUST, 0));
      g.fillStyle = rg; g.fillRect(px - rr, py - rr, rr * 2, rr * 2);
    }
    g.strokeStyle = "rgba(235,230,220,0.55)"; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, 55, 0, 7); g.stroke();
    // finger holes, seen through to the numbers on the plate
    g.font = "bold 12px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    for (let k = 1; k <= 10; k++) {
      const a = ((-30 - 30 * (k - 1)) * Math.PI) / 180, hx = cx + Math.cos(a) * 40.5, hy = cy + Math.sin(a) * 40.5;
      g.fillStyle = "rgba(20,14,10,0.85)"; g.beginPath(); g.arc(hx, hy, 11.2, 0, 7); g.fill();
      g.fillStyle = css([182, 168, 128]); g.beginPath(); g.arc(hx, hy, 9.6, 0, 7); g.fill();
      g.fillStyle = css([50, 38, 28]); g.fillText(String(k % 10), hx, hy + 0.5);
      const dg = g.createRadialGradient(hx, hy, 2, hx, hy, 10); dg.addColorStop(0, css(DIRT, 0)); dg.addColorStop(1, css(DIRT, 0.4));
      g.fillStyle = dg; g.beginPath(); g.arc(hx, hy, 9.6, 0, 7); g.fill();
    }
    // centre card, mostly faded away
    g.fillStyle = css([188, 174, 138]); g.beginPath(); g.arc(cx, cy, 19, 0, 7); g.fill();
    g.strokeStyle = css([120, 40, 32], 0.7); g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, 16, 0, 7); g.stroke();
    g.fillStyle = css([70, 54, 40], 0.55); g.fillRect(cx - 9, cy - 6, 18, 1.6); g.fillRect(cx - 7, cy - 1, 14, 1.6); g.fillRect(cx - 10, cy + 4, 20, 1.6);
    const cg = g.createRadialGradient(cx, cy, 4, cx, cy, 19); cg.addColorStop(0, css(DIRT, 0)); cg.addColorStop(1, css(DIRT, 0.45));
    g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, 19, 0, 7); g.fill();
    weather([x, y, 120, 120], { speck: 220, scratch: 26, dirt: 0.15 });
  });
  grad(R.dialSide, [96, 90, 80], [58, 46, 36]); weather(R.dialSide, { speck: 40, rust: 6, chips: 6 });

  // handset: cups
  grad(R.cups, mix(RED, FADE, 0.45), mix(RED, DIRT, 0.4));
  weather(R.cups, { sun: 0.3, dirt: 0.85, streaks: 20, speck: 280, rust: 2, chips: 14, scratch: 10 });
  clip(R.cups, (x, y, w, h) => { g.fillStyle = css(DIRT, 0.55); g.fillRect(x, y + h - 4, w, 4); g.fillStyle = "rgba(230,200,180,0.25)"; g.fillRect(x, y + h - 5, w, 1); });
  const cupTop = (r, rings) => {
    grad(r, mix(RED, FADE, 0.6), mix(RED, FADE, 0.3));
    clip(r, (x, y, w, h) => {
      g.strokeStyle = css(DIRT, 0.5); g.lineWidth = 1.2;
      rings.forEach((q) => { g.beginPath(); g.arc(x + w / 2, y + h / 2, q, 0, 7); g.stroke(); });
    });
    weather(r, { dirt: 0.3, speck: 120, rust: 2, scratch: 6 });
  };
  cupTop(R.earTop, [28, 22, 8]); cupTop(R.mouthTop, [28, 18]);

  // handle: top (t=0 and 1) faded, bottom (t=0.5) grimy, a polished patch where the hand goes
  clip(R.handle, (x, y, w, h) => {
    const gr = g.createLinearGradient(0, y, 0, y + h);
    const top = mix(RED, FADE, 0.55), mid = mix(RED, FADE, 0.15), bot = mix(RED, DIRT, 0.45);
    gr.addColorStop(0, css(top)); gr.addColorStop(0.2, css(mid)); gr.addColorStop(0.5, css(bot)); gr.addColorStop(0.8, css(mid)); gr.addColorStop(1, css(top));
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    const pg = g.createRadialGradient(x + w * 0.5, y + h * 0.12, 4, x + w * 0.5, y + h * 0.12, 60);
    pg.addColorStop(0, "rgba(232,168,150,0.55)"); pg.addColorStop(1, "rgba(232,168,150,0)");
    g.fillStyle = pg; g.fillRect(x, y, w, h);
  });
  weather(R.handle, { speck: 200, rust: 2, chips: 10, scratch: 10 });

  // pads, cord
  grad(R.pad, [92, 78, 68], [60, 48, 40]); weather(R.pad, { speck: 60, rust: 8 });
  grad(R.cord, [34, 32, 30], [14, 13, 12]);
  clip(R.cord, (x, y, w, h) => {
    for (let i = 0; i < 40; i++) { g.fillStyle = css([90, 86, 80], 0.15 + rnd() * 0.2); g.fillRect(x + rnd() * w, y + rnd() * h, 1 + rnd() * 6, 1); }
    g.fillStyle = css([150, 80, 40], 0.35); g.fillRect(x + w * 0.85, y, w * 0.15, h);
  });

  // front badge (invented), faded; cord hole on the back wall with a rust drip
  clip(R.front, (x, y, w, h) => {
    g.fillStyle = css([186, 170, 130], 0.8); g.beginPath(); g.ellipse(x + w / 2, y + h / 2 + 1, 28, 8, 0, 0, 7); g.fill();
    g.strokeStyle = css(DIRT, 0.6); g.lineWidth = 1; g.stroke();
    g.fillStyle = css([60, 46, 34], 0.7); g.font = "bold 8px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("HALCYON", x + w / 2, y + h / 2 + 1.5);
    weather([x + w / 2 - 30, y, 60, h], { speck: 40, dirt: 0.3 });
  });
  clip(R.back, (x, y, w, h) => {
    const cx = 175.6, cy = 283;
    g.fillStyle = "rgba(14,10,8,0.9)"; g.beginPath(); g.arc(cx, cy, 6.5, 0, 7); g.fill();
    const dg = g.createLinearGradient(0, cy, 0, y + h); dg.addColorStop(0, css(RUST, 0.55)); dg.addColorStop(1, css(RUST, 0));
    g.fillStyle = dg; g.fillRect(cx - 4, cy, 8, y + h - cy);
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- geometry ----------
export default function make() {
  const B = new Builder();

  // shell profile in (z, y), front is +Z. Sides lean in: half width 0.125 at the floor, 0.107 at the top.
  const P = [[-0.105, 0], [0.105, 0], [0.099, 0.028], [0, 0.087], [-0.012, 0.105], [-0.085, 0.105], [-0.097, 0.085]];
  const hw = (y) => 0.125 - 0.17 * y;
  const topIsB = [false, true, true, true, true, false, false];
  const rects = [R.bottom, R.front, R.slope, R.step, R.ridge, R.chamfer, R.back];
  const centre = V(0, 0.045, 0);
  for (let e = 0; e < 7; e++) {
    const A = P[e], Bq = P[(e + 1) % 7];
    const wa = hw(A[1]), wb = hw(Bq[1]);
    const ta = topIsB[e] ? 1 : 0, tb = topIsB[e] ? 0 : 1;
    B.quad(
      [V(-wa, A[1], A[0]), V(wa, A[1], A[0]), V(wb, Bq[1], Bq[0]), V(-wb, Bq[1], Bq[0])],
      [uvOf(rects[e], 0, ta), uvOf(rects[e], 1, ta), uvOf(rects[e], 1, tb), uvOf(rects[e], 0, tb)], centre);
  }
  // side walls
  const contour = P.map((q) => new THREE.Vector2(q[0], q[1]));
  const tris = THREE.ShapeUtils.triangulateShape(contour, []);
  for (const sx of [-1, 1]) {
    const nrm = V(sx, 0.17 * 1, 0).normalize();
    const ids = P.map((q) => {
      const s0 = (q[0] + 0.105) / 0.21;
      return B.vert(V(sx * hw(q[1]), q[1], q[0]), nrm, uvOf(R.side, sx < 0 ? s0 : 1 - s0, 1 - q[1] / 0.105));
    });
    for (const t of tris) B.tri(ids[t[0]], ids[t[1]], ids[t[2]]);
  }

  // dial, on the slope: local X = width, Y = slope normal, Z = down the slope toward the front
  const cz = 0.0495, cy = 0.0575;
  const nY = V(0, 0.8613, 0.5082), nZ = V(0, -0.5082, 0.8613);
  const D = new THREE.Matrix4().makeBasis(V(1, 0, 0), nY, nZ).setPosition(0, cy, cz);
  B.cyl(D, 0.0415, 0.040, 0.010, 16, R.dialSide, R.dial);
  const stopA = (30 * Math.PI) / 180;
  const stopM = D.clone().multiply(new THREE.Matrix4().makeTranslation(Math.cos(stopA) * 0.0442, 0.006, Math.sin(stopA) * 0.0442)
    .multiply(new THREE.Matrix4().makeRotationY(-stopA)));
  B.box(stopM, [0.008, 0.012, 0.014], R.dialSide, true);

  // handset, knocked a few degrees off true. Local origin sits on the cradle centre line.
  const H = new THREE.Matrix4().makeTranslation(0, 0, -0.051).multiply(new THREE.Matrix4().makeRotationY(-0.09));
  const padM = (x) => new THREE.Matrix4().makeTranslation(x, 0.108, -0.051);
  B.box(padM(-0.072), [0.05, 0.006, 0.066], R.pad, true);
  B.box(padM(0.072), [0.05, 0.006, 0.066], R.pad, true);
  const cupM = (x) => H.clone().multiply(new THREE.Matrix4().makeTranslation(x, 0.111, 0));
  B.cyl(cupM(-0.072), 0.036, 0.029, 0.036, 12, R.cups, R.earTop);
  B.cyl(cupM(0.072), 0.033, 0.028, 0.036, 12, R.cups, R.mouthTop);
  const hp = [[-0.072, 0.136], [-0.048, 0.150], [0.048, 0.150], [0.072, 0.136]].map(([x, y]) => V(x, y, 0).applyMatrix4(H));
  B.sweep(hp, V(0, 0, 1).transformDirection(H), 0.0125, 0.0175, 6, R.handle, false);

  // torn-off cord
  const cord = [V(0.045, 0.032, -0.097), V(0.045, 0.030, -0.122), V(0.052, 0.018, -0.140), V(0.060, 0.006, -0.158)];
  B.sweep(cord, V(1, 0, 0), 0.0035, 0.0035, 6, R.cord, true);

  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.72, metalness: 0.0 });
  const mesh = new THREE.Mesh(B.build(), mat);
  mesh.name = "rotary-phone";
  const grp = new THREE.Group();
  grp.add(mesh);
  return grp;
}
