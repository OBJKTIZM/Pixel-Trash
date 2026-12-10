import * as THREE from "three";

// Worn paddle hairbrush lying on its back, bristles up. Length along Z, head toward +Z.
export default function make() {
  let s = 7;
  const rnd = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // ---------- texture (512 atlas) ----------
  // left 282px: body seen from above (planar x,z). right-top: rubber pad. right-bottom: bristle gradient.
  const S = 512, BW = 282;
  const cv = document.createElement("canvas"); cv.width = cv.height = S;
  const g = cv.getContext("2d");
  g.fillStyle = "#222"; g.fillRect(0, 0, S, S);

  // station table: z, half width, height, top flat factor
  const st = [
    [-0.115, 0.009, 0.016, 0.5],
    [-0.105, 0.014, 0.020, 0.65],
    [-0.070, 0.0165, 0.022, 0.65],
    [-0.030, 0.0125, 0.020, 0.65],
    [-0.005, 0.018, 0.019, 0.7],
    [0.015, 0.028, 0.018, 0.8],
    [0.040, 0.035, 0.018, 0.8],
    [0.080, 0.033, 0.018, 0.8],
    [0.108, 0.022, 0.018, 0.8],
    [0.120, 0.008, 0.016, 0.6],
  ];

  g.save();
  g.setTransform(BW / 0.08, 0, 0, -S / 0.24, BW / 2, S / 2);
  const poly = (f, col) => {
    g.beginPath();
    st.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[1] * f(p), p[0]));
    for (let i = st.length - 1; i >= 0; i--) g.lineTo(-st[i][1] * f(st[i]), st[i][0]);
    g.closePath(); g.fillStyle = col; g.fill();
  };
  poly(() => 1.0, "#1f3f3c");               // side walls: dark, grimy teal
  poly(p => p[3], "#2f7a74");               // painted top
  // faded lighter paint toward handle centre, grime blotches
  for (let i = 0; i < 90; i++) {
    const x = (rnd() - 0.5) * 0.07, z = (rnd() - 0.5) * 0.24, r = 0.002 + rnd() * 0.007;
    g.fillStyle = rnd() < 0.5 ? "rgba(20,35,30,0.20)" : "rgba(120,180,165,0.12)";
    g.beginPath(); g.ellipse(x, z, r, r * 1.6, 0, 0, 7); g.fill();
  }
  // gold bands at neck and handle, with a badge
  g.fillStyle = "#b8923c";
  g.fillRect(-0.012, -0.036, 0.024, 0.0035);
  g.fillRect(-0.012, -0.044, 0.024, 0.0018);
  g.fillRect(-0.013, -0.098, 0.026, 0.0025);
  g.fillStyle = "#e6d9b0";
  g.beginPath(); g.ellipse(0, -0.068, 0.008, 0.016, 0, 0, 7); g.fill();
  g.fillStyle = "#1f3f3c";
  g.beginPath(); g.ellipse(0, -0.068, 0.0065, 0.0135, 0, 0, 7); g.fill();
  g.save(); g.translate(0, -0.068); g.scale(1, -1); g.rotate(Math.PI / 2);
  g.fillStyle = "#e6d9b0"; g.scale(0.001, 0.001); g.font = "bold 7px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("VELA", 0, 0); g.restore();
  // paint chips down to pale plastic, mostly near edges and handle end
  for (let i = 0; i < 220; i++) {
    const z = -0.12 + rnd() * 0.24, hw = 0.016 + 0.018 * Math.max(0, (z + 0.02) / 0.12);
    const side = rnd() < 0.5 ? -1 : 1, x = side * (hw * 0.6 * (0.55 + rnd() * 0.42));
    const r = 0.0005 + rnd() * 0.0013;
    g.fillStyle = rnd() < 0.6 ? "#a9a48c" : "#4a4a3c";
    g.beginPath(); g.ellipse(x, z, r, r * (1 + rnd()), rnd() * 3, 0, 7); g.fill();
  }
  // scratches
  g.lineWidth = 0.0003; g.strokeStyle = "rgba(210,215,200,0.45)";
  for (let i = 0; i < 40; i++) {
    const x = (rnd() - 0.5) * 0.05, z = (rnd() - 0.5) * 0.22, a = rnd() * 3.14, l = 0.004 + rnd() * 0.012;
    g.beginPath(); g.moveTo(x, z); g.lineTo(x + Math.cos(a) * l, z + Math.sin(a) * l); g.stroke();
  }
  // heavy dirt wash: darker towards the handle end and in the rim, streaky brown film
  for (let i = 0; i < 70; i++) {
    const x = (rnd() - 0.5) * 0.06, z = (rnd() - 0.5) * 0.24, r = 0.003 + rnd() * 0.008;
    g.fillStyle = `rgba(${40 + rnd() * 30},${28 + rnd() * 20},12,${0.10 + rnd() * 0.18})`;
    g.beginPath(); g.ellipse(x, z, r * 0.6, r * 2.2, 0, 0, 7); g.fill();
  }
  // dark grime ring around the head rim and the neck
  g.strokeStyle = "rgba(25,18,10,0.55)"; g.lineWidth = 0.0035;
  g.beginPath(); g.ellipse(0, 0.062, 0.0285, 0.054, 0, 0, 7); g.stroke();
  g.fillStyle = "rgba(30,22,12,0.5)";
  g.beginPath(); g.ellipse(0, -0.026, 0.014, 0.006, 0, 0, 7); g.fill();
  g.restore();

  // pad rubber (px 310..500, py 10..250)
  g.fillStyle = "#2a2522"; g.fillRect(310, 10, 192, 240);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${90 + rnd() * 60},${80 + rnd() * 50},${70 + rnd() * 40},${0.12 + rnd() * 0.15})`;
    g.fillRect(310 + rnd() * 192, 10 + rnd() * 240, 1 + rnd() * 3, 1 + rnd() * 2);
  }
  g.strokeStyle = "rgba(150,140,125,0.55)"; g.lineWidth = 1.2;
  for (let i = 0; i < 9; i++) { // perished cracks
    let x = 320 + rnd() * 170, y = 20 + rnd() * 220; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 22; y += (rnd() - 0.3) * 16; g.lineTo(x, y); }
    g.stroke();
  }
  // bristles (px 310..500, py 270..505): dark grimy base up to pale tan tips
  const gr = g.createLinearGradient(0, 505, 0, 270);
  gr.addColorStop(0, "#14110e"); gr.addColorStop(0.4, "#2e2822"); gr.addColorStop(0.8, "#5e5444"); gr.addColorStop(1, "#8a7d62");
  g.fillStyle = gr; g.fillRect(310, 268, 192, 240);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(15,12,8,0.22)" : "rgba(215,200,165,0.14)";
    g.fillRect(310 + rnd() * 192, 268, 1 + rnd() * 2, 240);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.0 });
  const uvPx = (px, py) => [px / S, 1 - py / S];

  const group = new THREE.Group();

  // ---------- body: loft of 6-point rounded sections ----------
  {
    const pos = [], uv = [], idx = [];
    st.forEach(([z, w, h, tf]) => {
      const ring = [[-0.7 * w, 0], [0.7 * w, 0], [w, 0.5 * h], [tf * w, h], [-tf * w, h], [-w, 0.5 * h]];
      ring.forEach(([x, y]) => {
        pos.push(x, y, z);
        uv.push((x + 0.04) / 0.08 * BW / S, 1 - (S - (z + 0.12) / 0.24 * S) / S);
      });
    });
    const n = 6;
    for (let i = 0; i < st.length - 1; i++) for (let k = 0; k < n; k++) {
      const a = i * n + k, b = i * n + (k + 1) % n, a2 = a + n, b2 = b + n;
      idx.push(a, b, b2, a, b2, a2);
    }
    const c0 = pos.length / 3; pos.push(0, st[0][2] / 2, st[0][0]); uv.push(...uvPx(120, 500));
    const c1 = c0 + 1; const L = st.length - 1; pos.push(0, st[L][2] / 2, st[L][0]); uv.push(...uvPx(140, 20));
    for (let k = 0; k < n; k++) {
      idx.push(c0, (k + 1) % n, k);
      idx.push(c1, L * n + k, L * n + (k + 1) % n);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.name = "body"; group.add(m);
  }

  // ---------- cushion pad: two 12-point oval rings ----------
  const zc = 0.062;
  {
    const pos = [], uv = [], idx = [], N = 12;
    const rings = [[0.015, 0.0265, 0.0495], [0.0255, 0.0235, 0.046]];
    rings.forEach(([y, rx, rz]) => {
      for (let k = 0; k < N; k++) {
        const a = k / N * Math.PI * 2, x = Math.cos(a) * rx, z = zc + Math.sin(a) * rz;
        pos.push(x, y, z);
        uv.push(...uvPx(310 + (x + 0.04) / 0.08 * 192, 10 + (1 - z / 0.12) * 240));
      }
    });
    for (let k = 0; k < N; k++) { const a = k, b = (k + 1) % N; idx.push(b, a, a + N, b, a + N, b + N); }
    const c = pos.length / 3; pos.push(0, 0.0255, zc); uv.push(...uvPx(405, 130));
    for (let k = 0; k < N; k++) idx.push(c, N + (k + 1) % N, N + k);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.name = "pad"; group.add(m);
  }

  // ---------- bristle tufts: 3-sided pyramids on a staggered grid ----------
  {
    const pos = [], uv = [];
    const dx = 0.0105, dz = 0.0096;
    let count = 0;
    for (let r = -4; r <= 4; r++) for (let i = -3; i <= 3; i++) {
      const x = (i + (r & 1 ? 0.5 : 0)) * dx, z = zc + r * dz;
      if ((x / 0.0235) ** 2 + ((z - zc) / 0.0455) ** 2 > 1) continue;
      count++;
      if (count === 7 || count === 19 || count === 26) continue; // missing tufts
      const rot = rnd() * 2;
      let h = 0.017 + rnd() * 0.005, lx = (rnd() - 0.5) * 0.004, lz = (rnd() - 0.5) * 0.004;
      if (count % 9 === 4) { h *= 0.55; lx = (rnd() - 0.5) * 0.014; lz = (rnd() - 0.5) * 0.014; } // snapped / bent
      if (count % 11 === 3) { h *= 0.8; lx *= 3; lz *= 3; }
      const R = 0.0056, y0 = 0.0245;
      const ps = [0, 1, 2].map(k => { const a = rot + k * 2.0944; return [x + Math.cos(a) * R, y0, z + Math.sin(a) * R]; });
      const ap = [x + lx, y0 + h, z + lz];
      const u0 = 316 + rnd() * 160;
      const vb = uvPx(u0, 500), vt = uvPx(u0 + 8, 280);
      [[1, 0], [2, 1], [0, 2]].forEach(([a, b]) => {
        pos.push(...ps[a], ...ps[b], ...ap);
        uv.push(vb[0], vb[1], vb[0] + 0.01, vb[1], vt[0], vt[1]);
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.name = "bristles"; group.add(m);
  }

  return group;
}
