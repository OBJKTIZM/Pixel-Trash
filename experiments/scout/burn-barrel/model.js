import * as THREE from "three";

// Burn barrel: open-top steel drum, burnt black above, old blue paint low down.
export default function make() {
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

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.35, side: THREE.DoubleSide });

  // ---------- geometry ----------
  const pos = [], uv = [], idx = [];
  const addRing = (fn) => {
    const base = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const p = fn(i % N, i / N); // [x,y,z,v]
      pos.push(p[0], p[1], p[2]); uv.push(i / N, 1 - p[3] / W);
    }
    return base;
  };
  const join = (a, b, flip) => {
    for (let i = 0; i < N; i++) {
      const a0 = a + i, a1 = a + i + 1, b0 = b + i, b1 = b + i + 1;
      if (!flip) idx.push(a0, b0, a1, a1, b0, b1); else idx.push(a0, a1, b0, a1, b1, b0);
    }
  };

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
  // profile of outer wall: [y, radius]
  const prof = [
    [0.0, R - 0.012], [0.008, R + 0.002], [0.025, R + 0.012], [0.045, R + 0.004], [0.06, R - 0.004],
    [0.14, R - 0.002], [0.255, R], [0.265, R + 0.0115], [0.28, R + 0.0115], [0.29, R],
    [0.42, R], [0.55, R], [0.59, R], [0.598, R + 0.0115], [0.612, R + 0.0115], [0.62, R],
    [0.70, R], [0.78, R],
  ];
  const dent = (a, y) => { // dent in outer wall near mid height, one side
    const da = Math.atan2(Math.sin(a - 2.2), Math.cos(a - 2.2));
    return 0.026 * Math.exp(-(da * da) / 0.12 - ((y - 0.46) * (y - 0.46)) / 0.012);
  };
  const outerRings = [];
  for (const [y, r] of prof) {
    outerRings.push(addRing((i, u) => {
      const a = u * Math.PI * 2 + 0.001;
      const rr = r - (y > 0.1 ? dent(a, y) : 0) + (rnd() - 0.5) * 0.0015;
      return [Math.cos(a) * rr, y, Math.sin(a) * rr, (1 - y / H) * OUT_H];
    }));
  }
  const topOut = addRing((i, u) => {
    const a = u * Math.PI * 2 + 0.001, rr = R - dent(a, 0.8) - topIn[i];
    return [Math.cos(a) * rr, topH[i], Math.sin(a) * rr, (1 - topH[i] / H) * OUT_H];
  });
  outerRings.push(topOut);
  for (let k = 0; k < outerRings.length - 1; k++) join(outerRings[k], outerRings[k + 1], false);
  // underside
  const botEdge = outerRings[0];
  const botC = pos.length / 3; pos.push(0, 0.004, 0); uv.push(0.5, 1 - 970 / W);
  for (let i = 0; i < N; i++) idx.push(botC, botEdge + i + 1, botEdge + i);
  // rim thickness top face
  const T = 0.0045;
  const rimIn = addRing((i, u) => {
    const a = u * Math.PI * 2 + 0.001, rr = R - T - dent(a, 0.8) - topIn[i];
    return [Math.cos(a) * rr, topH[i] - 0.001, Math.sin(a) * rr, 960];
  });
  // fix rim uv rows
  join(topOut, rimIn, false);
  // inner wall from rim down
  const innerYs = [0.78, 0.6, 0.4, 0.2, 0.06];
  const innerRings = [rimIn];
  for (const y of innerYs) {
    innerRings.push(addRing((i, u) => {
      const a = u * Math.PI * 2 + 0.001;
      const rr = R - T - (y > 0.4 ? dent(a, y) * 0.8 : 0);
      return [Math.cos(a) * rr, y, Math.sin(a) * rr, 580 + (1 - y / H) * 310];
    }));
  }
  for (let k = 0; k < innerRings.length - 1; k++) join(innerRings[k], innerRings[k + 1], true);
  // floor
  const fl = innerRings[innerRings.length - 1];
  const fc = pos.length / 3; pos.push(0, 0.045, 0); uv.push(0.5, 1 - 880 / W);
  for (let i = 0; i < N; i++) idx.push(fc, fl + i, fl + i + 1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  const group = new THREE.Group();
  group.add(mesh);
  group.name = "burn barrel";
  return group;
}
