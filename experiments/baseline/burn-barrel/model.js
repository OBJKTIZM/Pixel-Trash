import * as THREE from "three";

// Baseline of the burn barrel: the same jagged mouth (all 24 of its columns, heights and bent tabs), two hoops,
// rolled foot, dent and burnt painting, on a 14-sided wall. The inner wall is one band from the mouth to the floor.

// the detailed model's outer profile, for reading its shading
const PROF = [0.0, 0.008, 0.025, 0.045, 0.06, 0.14, 0.255, 0.265, 0.28, 0.29, 0.42, 0.55, 0.59, 0.598, 0.612, 0.62, 0.70, 0.78];
const PROF_R = [-0.012, 0.002, 0.012, 0.004, -0.004, -0.002, 0, 0.0115, 0.0115, 0, 0, 0, 0, 0.0115, 0.0115, 0, 0, 0];
const INNER_Y = [0.78, 0.6, 0.4, 0.2, 0.06];
const DENT_A = 2.2, DENT_Y = 0.46;

export default function make(step) {
  let seed = 7;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const N = 24, H = 0.88, R = 0.28;

  // ---------- texture (one 1024 atlas) ----------
  // rows 0..560 outer wall (full circumference x full height), 570..900 inner wall, 910..1024 rim/underside
  const W = 1024, cv = document.createElement("canvas");
  cv.width = cv.height = W;
  const g = cv.getContext("2d");
  const OUT_H = 560;
  const rowOf = (h) => (1 - h / H) * OUT_H; // outer row for height
  const dab = (x0, y0, x1, y1, n, rmin, rmax, cols, a0, a1) => {
    for (let i = 0; i < n * 1.8; i++) {
      g.globalAlpha = a0*0.8 + rnd() * (a1 - a0);
      g.fillStyle = cols[(rnd() * cols.length) | 0];
      const r = (rmin + rnd() * (rmax - rmin)) * 0.5 * (rnd() < 0.08 ? 1.6 : 0.7);
      const cx = x0 + rnd() * (x1 - x0), cy = y0 + rnd() * (y1 - y0), k = 4 + ((rnd() * 3) | 0), rot = rnd() * 6.28, sx = 1 + rnd() * 1.2;
      g.beginPath();
      for (let q = 0; q < k; q++) {
        const an = rot + q / k * 6.28 + (rnd() - 0.5) * 0.9, rr = r * (0.5 + rnd() * 0.8);
        g.lineTo(cx + Math.cos(an) * rr * sx, cy + Math.sin(an) * rr);
      }
      g.closePath();
      g.fill();
    }
    g.globalAlpha = 1;
  };
  const grain = (y0, y1, n) => {
    for (let i = 0; i < n; i++) {
      g.globalAlpha = 0.12 + rnd() * 0.2;
      g.fillStyle = rnd() < 0.5 ? "#000" : "#a99a85";
      const s = 1 + rnd() * 3;
      g.fillRect(rnd() * W, y0 + rnd() * (y1 - y0), s, s);
    }
    g.globalAlpha = 1;
  };
  // base: burnt scale
  g.fillStyle = "#2a2623"; g.fillRect(0, 0, W, W);
  { // continuous mottled black-brown from layered value noise
    const gs = 64, gr = []; for (let i = 0; i < gs * gs; i++) gr.push(rnd());
    const vn = (x, y, f) => { const X = x * f, Y = y * f, xi = Math.floor(X), yi = Math.floor(Y), fx = X - xi, fy = Y - yi;
      const h = (a, b) => gr[((a % gs) + gs) % gs + (((b % gs) + gs) % gs) * gs];
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      return (h(xi, yi) * (1 - sx) + h(xi + 1, yi) * sx) * (1 - sy) + (h(xi, yi + 1) * (1 - sx) + h(xi + 1, yi + 1) * sx) * sy; };
    const im = g.getImageData(0, 0, W, OUT_H), d = im.data;
    for (let y = 0; y < OUT_H; y++) for (let x = 0; x < W; x++) {
      const n = vn(x, y, 0.02) * 0.4 + vn(x, y, 0.07) * 0.3 + vn(x, y, 0.22) * 0.2 + rnd() * 0.1;
      const t = Math.max(0, Math.min(1, (n - 0.3) * 2.2)), o = (y * W + x) * 4;
      const wr = 0.8 + 0.4 * (1 - y / OUT_H * 0.3);
      d[o] = (22 + t * 78) * wr; d[o + 1] = (19 + t * 62) * wr; d[o + 2] = (16 + t * 52) * wr;
    }
    g.putImageData(im, 0, 0);
  }
  // angular crusted flakes, clustered, with a pale lifted edge and shadow on a few
  for (let c = 0; c < 70; c++) {
    const cx = rnd() * W, cy = rnd() * rowOf(0.35);
    dab(cx - 50, cy - 30, cx + 50, cy + 30, 22, 3, 14, ["#3a322a", "#54463a", "#6a5a49", "#241f1a", "#4b3a2b"], 0.2, 0.6);
  }
  for (let i = 0; i < 35; i++) {
    const x = rnd() * W, y = rnd() * rowOf(0.4), r = 8 + rnd() * 14;
    g.fillStyle = "#0a0908"; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(x + 2, y + 3); g.lineTo(x + r + 3, y + 1); g.lineTo(x + r * 0.6 + 2, y + r * 0.8 + 4); g.lineTo(x + 3, y + r * 0.6 + 3); g.fill();
    g.fillStyle = "#6c5d4d"; g.globalAlpha = 0.75; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r, y - 1); g.lineTo(x + r * 0.6, y + r * 0.8); g.lineTo(x + 1, y + r * 0.6); g.fill();
    g.fillStyle = "#2a241e"; g.globalAlpha = 0.9; g.beginPath(); g.moveTo(x + 2, y + 2); g.lineTo(x + r - 2, y + 1); g.lineTo(x + r * 0.6, y + r * 0.7); g.lineTo(x + 2, y + r * 0.5); g.fill();
    g.globalAlpha = 1;
  }
  // soot: long soft vertical streaks rising from the air holes and the cut top
  const sootStreak = (x, yStart, len, up, w) => {
    for (let k = 0; k < len; k += 4) {
      g.globalAlpha = 0.07 * (1 - k / len);
      g.fillStyle = "#050403";
      g.fillRect(x - w / 2 * (1 + k / len) + (rnd() - 0.5) * 2, up ? yStart - k : yStart + k, w * (1 + k / len), 5);
    }
    g.globalAlpha = 1;
  };
  for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) sootStreak((i + 0.5) / 12 * W + (rnd() - 0.5) * 24, rowOf(0.075), 150 + rnd() * 250, true, 6 + rnd() * 10);
  for (let i = 0; i < 40; i++) sootStreak(rnd() * W, 6, 100 + rnd() * 200, false, 5 + rnd() * 9);
  // blue paint band, low, broken
  const bTop = rowOf(0.42), bBot = rowOf(0.1);
  for (let x = 0; x < W; x += 3) {
    const jag = 28 * Math.sin(x * 0.021) + 18 * Math.sin(x * 0.07 + 2) + 10 * Math.sin(x * 0.19 + 1) + 8 * Math.sin(x * 0.43);
    const t = bTop + jag, b = bBot - 10 * Math.sin(x * 0.033 + 1) + rnd() * 10;
    const gr2 = g.createLinearGradient(0, t, 0, b);
    gr2.addColorStop(0, "#1f3550"); gr2.addColorStop(0.12, "#2b4f77"); gr2.addColorStop(1, "#2a4a6c");
    g.fillStyle = gr2; g.fillRect(x, t, 4, b - t);
  }
  dab(0, bTop, W, bBot, 500, 2, 9, ["#3d6590", "#223f60", "#5b7c98", "#1c3552"], 0.12, 0.35);
  // scale and soot creep over the torn top edge of the band
  dab(0, bTop - 8, W, bTop + 40, 300, 2, 8, ["#15120f", "#2a2420", "#4a3d31"], 0.3, 0.7);
  // fire-licked soot up into the blue
  dab(0, bTop, W, bTop + 120, 350, 5, 30, ["#15120f", "#2a2420"], 0.2, 0.6);
  // grime low
  dab(0, rowOf(0.3), W, OUT_H, 500, 8, 40, ["#2b2218", "#3a2a1a", "#1e1a14"], 0.15, 0.45);
  // hoops: bare steel worn + rust
  for (const hh of [0.27, 0.6]) {
    const r0 = rowOf(hh) - 14, r1 = rowOf(hh) + 14;
    dab(0, r0, W, r1, 300, 3, 14, ["#7a5a3e", "#5a3a22", "#8d8579", "#3b2a1c", "#a0501f"], 0.3, 0.8);
  }
  // chime and foot: mostly rust
  const f0 = rowOf(0.075);
  dab(0, f0, W, OUT_H, 1100, 4, 28, ["#5a2f16", "#7a4020", "#3a2013", "#9a5424", "#2a1a10"], 0.35, 0.85);
  dab(0, f0, W, OUT_H, 300, 1, 4, ["#b9692f", "#8d5226"], 0.3, 0.6);
  // top rim: rust and bare metal
  dab(0, 0, W, 34, 500, 3, 18, ["#6b3d1f", "#8a5a38", "#4a2a16", "#9b8f80", "#a0501f"], 0.35, 0.85);
  // rust runs downward from rim, hoops, chime
  const runs = (rowStart, count, lenMin, lenMax) => {
    for (let i = 0; i < count; i++) {
      const x = rnd() * W, len = lenMin + rnd() * (lenMax - lenMin), w0 = 2 + rnd() * 6;
      for (let k = 0; k < len; k += 3) {
        g.globalAlpha = 0.5 * (1 - k / len);
        g.fillStyle = rnd() < 0.8 ? "#5a3018" : "#8a4a22";
        const w = w0 * (1 - 0.6 * k / len);
        g.fillRect(x + (rnd() - 0.5) * 2, rowStart + k, w, 4);
      }
    }
    g.globalAlpha = 1;
  };
  runs(0, 60, 40, 220);
  runs(rowOf(0.6), 40, 30, 130);
  runs(rowOf(0.27), 40, 30, 120);
  runs(rowOf(0.075), 25, 20, 70);
  // chips on blue
  dab(0, bTop, W, bBot, 260, 3, 14, ["#6a3a1c", "#3a2a1e", "#a05a2a", "#1e1a16"], 0.5, 0.9);
  dab(0, bTop, W, bBot, 120, 2, 6, ["#9db0c4"], 0.3, 0.6);
  // air holes ring (u positions known): 12 holes at height 0.065
  const holeRow = rowOf(0.065);
  for (let i = 0; i < 12; i++) {
    const x = (i + 0.5) / 12 * W;
    g.fillStyle = "#6a3a1c"; g.beginPath(); g.ellipse(x, holeRow, 19, 16, 0, 0, 7); g.fill();
    g.fillStyle = "#0a0807"; g.beginPath(); g.ellipse(x, holeRow, 13, 11, 0, 0, 7); g.fill();
    g.fillStyle = "#9b8f80"; g.globalAlpha = 0.6; g.beginPath(); g.ellipse(x - 3, holeRow - 9, 8, 2.5, 0, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  // rusted-through holes near foot (irregular)
  for (const [xf, hh, s] of [[0.12, 0.13, 20], [0.4, 0.15, 26], [0.71, 0.12, 18], [0.9, 0.14, 22]]) {
    const x = xf * W, y = rowOf(hh);
    g.fillStyle = "#4a2410"; g.beginPath();
    for (let a = 0; a < 7; a++) { const rr = s * (1.4 + rnd() * 0.5); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8); }
    g.fill();
    g.fillStyle = "#050404"; g.beginPath();
    for (let a = 0; a < 7; a++) { const rr = s * (0.6 + rnd() * 0.5); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8); }
    g.fill();
  }
  grain(0, OUT_H, 9000);
  // scratches
  for (let i = 0; i < 160; i++) {
    const low = rnd() < 0.7;
    const y = low ? OUT_H * (0.45 + rnd() * 0.55) : rnd() * OUT_H, x = rnd() * W;
    g.strokeStyle = y > bTop && y < bBot ? "#9aa5ad" : "#a09585";
    g.globalAlpha = 0.25 + rnd() * 0.4; g.lineWidth = 1 + rnd();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + rnd() * 40, y + (rnd() - 0.5) * 10); g.stroke();
  }
  g.globalAlpha = 1;

  // inner wall: black, flaking
  const iY0 = 570, iY1 = 900;
  g.fillStyle = "#0e0c0b"; g.fillRect(0, iY0, W, iY1 - iY0);
  dab(0, iY0, W, iY1, 900, 5, 40, ["#1a1612", "#2b2119", "#050404", "#3a2a1c", "#222020"], 0.3, 0.7);
  dab(0, iY0, W, iY1, 250, 3, 16, ["#6a3d20", "#4a2a16", "#7a5a40"], 0.3, 0.7);
  dab(0, iY0, W, iY0 + 60, 200, 3, 14, ["#6a3d20", "#8a5a38"], 0.4, 0.8);
  runs(iY0, 40, 40, 200);
  grain(iY0, iY1, 5000);
  // rim thickness, floor, underside
  g.fillStyle = "#4a2d1a"; g.fillRect(0, 910, W, 114);
  dab(0, 910, W, 1024, 800, 3, 22, ["#7a4a2a", "#9b8f80", "#2a1a10", "#a0501f", "#5a3a22", "#1a1410"], 0.3, 0.8);
  grain(910, 1024, 2500);

  // The top of the inner wall keeps the look it has now. The detailed model's picture jumps there from the rim's rows
  // to the 0.78 ring's, so the whole lower atlas is squeezed into the top few centimetres. With no ring at 0.78 any
  // more, the same squeeze is drawn into the inner wall's own rows.
  const bakeLip = (topH) => {
    const innerRow = (y) => 580 + (1 - y / H) * 310, r1 = innerRow(0.78), src = document.createElement("canvas");
    src.width = src.height = W; src.getContext("2d").drawImage(cv, 0, 0);
    for (let x = 0; x < W; x++) {
      const f = ((x + 0.5) / W) * N, i = Math.floor(f), h = topH[i % N] * (1 - f + i) + topH[(i + 1) % N] * (f - i);
      const r0 = innerRow(h);
      if (r0 > r1 - 1) continue;
      g.save(); g.translate(x, r1); g.scale(1, -(r1 - r0) / (960 - r1));
      g.drawImage(src, x, r1, 1, 960 - r1 + 2, 0, 0, 1, 960 - r1 + 2);
      g.restore();
    }
  };
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.35, side: THREE.DoubleSide });

  // ragged cut edge: per-segment height, some notches and bent-in tabs
  const topH = [], topIn = [];
  for (let i = 0; i < N; i++) {
    let h = H - rnd() * 0.035;
    let inw = 0;
    if (i === 3 || i === 4) { h = H - 0.075 - rnd() * 0.02; }
    if (i === 10) { h = H - 0.055; inw = 0.02; }
    if (i >= 15 && i <= 17) { h = H - 0.04 - (i === 16 ? 0.045 : 0); inw = 0.045 + (i === 16 ? 0.03 : 0); }
    if (i === 21) { h = H; }
    if (i === 0 || i === 12) h = H;
    topH.push(h); topIn.push(inw);
  }
  const dent = (a, y) => { // dent in outer wall near mid height, one side
    const da = Math.atan2(Math.sin(a - 2.2), Math.cos(a - 2.2));
    return 0.026 * Math.exp(-(da * da) / 0.12 - ((y - 0.46) * (y - 0.46)) / 0.012);
  };

  bakeLip(topH);
  // ---------- the detailed shell again, only to read its smooth shading ----------
  const T = 0.0045;
  const detail = (() => {
    const pos = [], idx = [], rows = [];
    const ring = (fn) => {
      const base = pos.length / 3; rows.push(base);
      for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2 + 0.001, [r, y] = fn(a, i % N); pos.push(Math.cos(a) * r, y, Math.sin(a) * r); }
      return base;
    };
    const join = (p, q, flip) => {
      for (let i = 0; i < N; i++) {
        const a0 = p + i, a1 = a0 + 1, b0 = q + i, b1 = b0 + 1;
        if (!flip) idx.push(a0, b0, a1, a1, b0, b1); else idx.push(a0, a1, b0, a1, b1, b0);
      }
    };
    const outer = PROF.map((y, k) => ring((a) => [R + PROF_R[k] - (y > 0.1 ? dent(a, y) : 0), y]));
    outer.push(ring((a, i) => [R - dent(a, 0.8) - topIn[i], topH[i]]));
    for (let k = 0; k < outer.length - 1; k++) join(outer[k], outer[k + 1], false);
    const bot = pos.length / 3; pos.push(0, 0.004, 0);
    for (let i = 0; i < N; i++) idx.push(bot, outer[0] + i + 1, outer[0] + i);
    const inner = [ring((a, i) => [R - T - dent(a, 0.8) - topIn[i], topH[i] - 0.001])];
    join(outer[outer.length - 1], inner[0], false);
    for (const y of INNER_Y) inner.push(ring((a) => [R - T - (y > 0.4 ? dent(a, y) : 0), y]));
    for (let k = 0; k < inner.length - 1; k++) join(inner[k], inner[k + 1], true);
    const fc = pos.length / 3; pos.push(0, 0.045, 0);
    for (let i = 0; i < N; i++) idx.push(fc, inner[inner.length - 1] + i, inner[inner.length - 1] + i + 1);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    const n = geo.attributes.normal, get = (i) => new THREE.Vector3().fromBufferAttribute(n, i);
    // the seam is joined: the detailed shell shades it as a crease
    const table = (bases) => bases.map((b) => Array.from({ length: N }, (_, i) => (i ? get(b + i) : get(b).add(get(b + N))).normalize()));
    return { outer: table(outer), inner: table(inner) };
  })();
  const around = (row, a) => {
    const f = ((((a - 0.001) / (Math.PI * 2)) % 1) + 1) % 1 * N, i = Math.floor(f + 1e-6), t = Math.max(0, f - i);
    return row[i % N].clone().lerp(row[(i + 1) % N], t);
  };
  const byHeight = (rows, ys, y, a) => {
    let k = 0; while (k < ys.length - 2 && y > ys[k + 1]) k++;
    const t = Math.min(1, Math.max(0, (y - ys[k]) / (ys[k + 1] - ys[k])));
    return around(rows[k], a).lerp(around(rows[k + 1], a), t).normalize();
  };

  // ---------- the baseline ----------
  const under = step === "under";
  const NB = under ? 10 : 12, NF = 20; // wall columns, and columns at the foot
  const widen = (n) => (N * Math.sin(Math.PI / N)) / (n * Math.sin(Math.PI / n)); // keeps the average width
  const TAU = Math.PI * 2;
  const pos = [], nor = [], uv = [], idx = [], seen = new Map();
  const add = (v) => {
    const k = [...v.p, ...v.n, ...v.t].map((x) => x.toFixed(5)).join(",");
    if (!seen.has(k)) { seen.set(k, pos.length / 3); pos.push(...v.p); nor.push(...v.n); uv.push(...v.t); }
    return seen.get(k);
  };
  const tri = (a, b, c) => idx.push(add(a), add(b), add(c));
  const point = (a, r, y, n, row) => ({ a, p: [Math.cos(a) * r, y, Math.sin(a) * r], n, t: [a / TAU, 1 - row / W] });
  const outer = (a, y, off, k = 1) =>
    point(a, (R + off) * k - (y > 0.1 ? dent(a, y) : 0), y, byHeight(detail.outer, PROF, y, a).toArray(), (1 - y / H) * OUT_H);
  const columns = (n, from) => Array.from({ length: n }, (_, k) => (((from + (k / n) * TAU) % TAU) + TAU) % TAU).sort((p, q) => p - q);
  const wallA = columns(NB, DENT_A), footA = columns(NF, 0.001), topA = columns(N, 0.001);
  const wall = (y, off) => wallA.map((a) => outer(a, y, off, widen(NB)));
  const foot = (y, off) => footA.map((a) => outer(a, y, off, widen(NF)));

  const turned = (v, turns) => ({ ...v, a: v.a + turns * TAU, t: [v.t[0] + turns, v.t[1]] });
  const get = (ring, k) => turned(ring[((k % ring.length) + ring.length) % ring.length], Math.floor(k / ring.length));
  // joins two rings of any counts; "inward" turns the faces round
  const band = (lo, hi, inward) => {
    const face = (p, q, r) => (inward ? tri(p, r, q) : tri(p, q, r));
    let s = 0;
    for (let k = -hi.length; k < hi.length; k++) if (Math.abs(get(hi, k).a - lo[0].a) < Math.abs(get(hi, s).a - lo[0].a)) s = k;
    for (let i = 0, j = 0; i < lo.length || j < hi.length; ) {
      const l = get(lo, i), h = get(hi, s + j);
      if (j >= hi.length || (i < lo.length && get(lo, i + 1).a <= get(hi, s + j + 1).a)) { face(l, h, get(lo, i + 1)); i++; }
      else { face(l, h, get(hi, s + j + 1)); j++; }
    }
  };

  // outside: foot, the two hoops (one crown ring each) and the wall
  const bottom = foot(0, -0.012), bead = foot(0.025, 0.012), neck = wall(0.06, -0.004);
  const hoop = (y0, y1) => [wall(y0, 0), wall((y0 + y1) / 2, 0.0122), wall(y1, 0)];
  const h1 = hoop(0.255, 0.29), h2 = hoop(0.59, 0.62);
  band(bottom, bead); band(bead, neck); band(neck, h1[0]);
  band(h1[0], h1[1]); band(h1[1], h1[2]);
  // between the hoops, with one corner for the bottom of the dent
  {
    const lo = h1[2], hi = h2[0], d = wallA.findIndex((a) => Math.abs(a - DENT_A) < 1e-4);
    // a little shallower than the round dent, so the flat faces give the same outline
    const mid = outer(wallA[d], DENT_Y, 0, widen(NB)), back = 0.2 * dent(wallA[d], DENT_Y);
    mid.p = [mid.p[0] + Math.cos(wallA[d]) * back, mid.p[1], mid.p[2] + Math.sin(wallA[d]) * back];
    for (let k = 0; k < NB; k++) {
      const l0 = get(lo, k), l1 = get(lo, k + 1), u0 = get(hi, k), u1 = get(hi, k + 1);
      if (k === d) { tri(l0, mid, l1); tri(mid, u1, l1); tri(mid, u0, u1); }
      else if ((k + 1) % NB === d) { const m = turned(mid, Math.floor((k + 1) / NB)); tri(l0, m, l1); tri(l0, u0, m); tri(m, u0, u1); }
      else { tri(l0, u0, l1); tri(l1, u0, u1); }
    }
  }
  band(h2[0], h2[1]); band(h2[1], h2[2]);

  // the mouth: all 24 columns. A bent tab also needs the corner where it starts to bend, at 0.78.
  const tabs = topA.map((a, i) => topIn[i] > 0);
  const lip = (inner) => topA.map((a, i) => {
    const r = (inner ? R - T : R) - dent(a, 0.8) - topIn[i], y = inner ? topH[i] - 0.001 : topH[i];
    const n = around((inner ? detail.inner : detail.outer)[inner ? 0 : PROF.length], a).normalize().toArray();
    return point(a, r, y, n, inner ? 960 : (1 - y / H) * OUT_H);
  });
  const shoulder = (inner) => topA.map((a, i) => {
    const y = tabs[i] ? 0.78 : inner ? topH[i] - 0.001 : topH[i], r = (inner ? R - T : R) - dent(a, 0.8) - (tabs[i] ? 0 : topIn[i]);
    const n = tabs[i] ? (inner ? byHeight(detail.inner.slice(1, 3).reverse(), [0.6, 0.78], 0.78, a) : around(detail.outer[PROF.length - 1], a).normalize())
      : around((inner ? detail.inner : detail.outer)[inner ? 0 : PROF.length], a).normalize();
    return point(a, r, y, n.toArray(), inner ? 580 + (1 - y / H) * 310 : (1 - y / H) * OUT_H);
  });
  // the flaps above the shoulder
  const flaps = (lo, hi, inward) => {
    const face = (p, q, r) => (inward ? tri(p, r, q) : tri(p, q, r));
    for (let k = 0; k < N; k++) {
      const j = (k + 1) % N;
      if (tabs[k]) face(get(lo, k), get(hi, k), get(lo, k + 1));
      if (tabs[j]) face(get(lo, k + 1), get(hi, k), get(hi, k + 1));
    }
  };
  const sh = shoulder(false), top = lip(false), rim = lip(true), shIn = shoulder(true);
  band(h2[2], sh);
  flaps(sh, top, false);
  // the steel's thickness
  for (let k = 0; k < N; k++) {
    tri(get(top, k), get(rim, k), get(top, k + 1));
    tri(get(top, k + 1), get(rim, k), get(rim, k + 1));
  }
  // inside: the bent flaps sit where the detailed model has them in the picture; the band below takes the baked rows.
  // The detailed model's inner wall is wound inside out and only shows because the material has two sides, so every
  // normal read from it is turned round here.
  const inRow = (y) => 580 + (1 - y / H) * 310, turn = (v) => ({ ...v, n: v.n.map((x) => -x) });
  const rimIn = rim.map(turn), shInner = shIn.map((v, i) => (tabs[i] ? turn(v) : rimIn[i]));
  flaps(shInner, rimIn, true);
  const inUpper = shInner.map((v) => ({ ...v, t: [v.t[0], 1 - inRow(v.p[1] + (v.p[1] < 0.781 ? 0 : 0.001)) / W] }));
  // drawn in at the foot, and further under the dent, so the one band stays inside the wall outside
  const floorRing = wallA.map((a) => {
    const da = Math.atan2(Math.sin(a - DENT_A), Math.cos(a - DENT_A));
    return turn(point(a, 0.254 - 0.034 * Math.exp(-(da * da) / 0.16), 0.06, around(detail.inner[INNER_Y.length], a).normalize().toArray(), inRow(0.06)));
  });
  band(floorRing, inUpper, true);
  // floor and underside, each a fan so the old round picture still fits
  const fan = (ring, y, row, ny, flip) => {
    for (let k = 0; k < ring.length; k++) {
      const c = { p: [0, y, 0], n: [0, ny, 0], t: [0.5, 1 - row / W] };
      const p = get(ring, k), q = get(ring, k + 1);
      if (flip) tri(c, q, p); else tri(c, p, q);
    }
  };
  fan(floorRing, 0.045, 880, 1, true);
  fan(bottom.map((v) => ({ ...v, n: [0, -1, 0] })), 0.004, 970, -1, false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "burn barrel";
  const group = new THREE.Group();
  group.add(mesh);
  group.name = "burn barrel";
  return group;
}
