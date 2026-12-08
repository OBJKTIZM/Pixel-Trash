import * as THREE from "three";

// Opened bean can: steel body, paper label, ribs, rolled rims, lid cut and bent back.
export default function make() {
  const N = 14;          // sides
  const H = 0.11;        // body height used for the texture mapping

  // ---------- texture ----------
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = S; cv.height = S;
  const g = cv.getContext("2d");
  let seed = 7;
  const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd();

  const speckle = (x0, y0, w, h, n, alpha) => {
    for (let i = 0; i < n; i++) {
      const v = rnd() < 0.5 ? 0 : 255;
      g.fillStyle = `rgba(${v},${v},${v},${rr(0.02, alpha)})`;
      g.fillRect(x0 + rnd() * w, y0 + rnd() * h, rr(1, 3), rr(1, 3));
    }
  };
  const blob = (x, y, r, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col.replace("A", a));
    gr.addColorStop(1, col.replace("A", 0));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
  };

  // whole sheet: steel
  g.fillStyle = "#8a8d92"; g.fillRect(0, 0, S, S);

  // --- body strip, drawn in "metre-true" space: x 512 (circumference), y 240 (height) ---
  g.save();
  g.beginPath(); g.rect(0, 0, S, 384); g.clip();
  g.scale(1, 1.6);
  const gr0 = g.createLinearGradient(0, 0, 0, 240);
  gr0.addColorStop(0, "#9a9da1"); gr0.addColorStop(0.5, "#85888d"); gr0.addColorStop(1, "#6f7176");
  g.fillStyle = gr0; g.fillRect(0, 0, S, 240);
  speckle(0, 0, S, 240, 2500, 0.12);
  // rust: heavy at both rims and grooves
  for (let i = 0; i < 26; i++) blob(rnd() * S, rr(0, 36), rr(8, 24), "rgba(120,58,24,A)", 0.55);
  for (let i = 0; i < 30; i++) blob(rnd() * S, rr(206, 240), rr(8, 26), "rgba(104,48,20,A)", 0.7);
  // grooves (rib lines) and rim edges
  const groove = (y) => {
    g.fillStyle = "rgba(25,20,18,0.55)"; g.fillRect(0, y - 2, S, 4);
    g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(0, y - 5, S, 2);
    g.fillStyle = "rgba(20,15,12,0.25)"; g.fillRect(0, y + 2, S, 4);
  };
  groove(217); groove(36);
  g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(0, 17, S, 3);   // rolled top seam
  g.fillStyle = "rgba(30,25,20,0.4)"; g.fillRect(0, 232, S, 8);      // bottom edge
  g.fillStyle = "rgba(30,25,20,0.35)"; g.fillRect(0, 0, S, 6);

  // --- paper label ---
  const LT = 47, LB = 206;
  const lg = g.createLinearGradient(0, LT, 0, LB);
  lg.addColorStop(0, "#d8c79a"); lg.addColorStop(0.7, "#cdb98a"); lg.addColorStop(1, "#b39a68");
  g.fillStyle = lg; g.fillRect(0, LT, S, LB - LT);
  speckle(0, LT, S, LB - LT, 1800, 0.1);
  // red bands
  g.fillStyle = "#8c2a1c"; g.fillRect(0, LT, S, 11); g.fillRect(0, LB - 11, S, 11);
  g.fillStyle = "#d9b24a"; g.fillRect(0, LT + 13, S, 2); g.fillRect(0, LB - 15, S, 2);

  const text = (s, x, y, font, fill, stroke, lw) => {
    g.font = font; g.textAlign = "center"; g.textBaseline = "alphabetic";
    if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.lineJoin = "round"; g.strokeText(s, x, y); }
    g.fillStyle = fill; g.fillText(s, x, y);
  };
  // front panel (centre x = 256)
  g.fillStyle = "rgba(140,42,28,0.12)"; g.beginPath(); g.ellipse(256, 126, 118, 60, 0, 0, 6.2832); g.fill();
  text("MARLOW FARMS", 256, 82, "bold 15px Arial, sans-serif", "#4e2412");
  text("BEANS", 256, 129, "900 54px Impact, 'Arial Black', sans-serif", "#b42f1c", "#f3e6c0", 7);
  text("BEANS", 256, 129, "900 54px Impact, 'Arial Black', sans-serif", "#b42f1c", "#3d1409", 1.5);
  text("in tomato sauce", 256, 148, "italic bold 15px Georgia, serif", "#4e2412");
  // bowl of beans
  g.fillStyle = "#6a4a2a"; g.beginPath(); g.ellipse(256, 168, 38, 8, 0, 0, Math.PI); g.fill();
  g.fillStyle = "#a8381c"; g.beginPath(); g.ellipse(256, 167, 38, 9, 0, 0, 6.2832); g.fill();
  for (let i = 0; i < 26; i++) { g.fillStyle = rnd() < 0.5 ? "#7a3c1a" : "#9a5a28"; g.beginPath(); g.ellipse(256 + rr(-30, 30), 166 + rr(-5, 4), 4, 2.5, rr(0, 3), 0, 6.2832); g.fill(); }
  // side panels
  const panel = (cx) => {
    g.strokeStyle = "#6a3a20"; g.lineWidth = 1.5; g.strokeRect(cx - 52, 74, 104, 90);
    text("NO SALT ADDED", cx, 92, "bold 11px Arial, sans-serif", "#4e2412");
    for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(70,40,24,0.55)"; g.fillRect(cx - 44, 102 + i * 9, rr(50, 88), 3); }
  };
  panel(88); panel(424);
  // barcode and net weight near the glue seam (back)
  g.fillStyle = "#e6d9b4"; g.fillRect(470, 80, 42, 60); g.fillRect(0, 80, 34, 60);
  for (let i = 0; i < 20; i++) { g.fillStyle = "#2a1f18"; g.fillRect(472 + i * 2, 86, rnd() < 0.5 ? 1 : 2, 40); }
  text("15 OZ", 6, 152, "bold 11px Arial, sans-serif", "#3a2418");
  // glue seam
  g.fillStyle = "rgba(60,40,20,0.35)"; g.fillRect(0, LT, 2, LB - LT);
  g.fillRect(S - 2, LT, 2, LB - LT);

  // label damage: water drips, grime, scuffs
  for (let i = 0; i < 9; i++) {
    const x = rnd() * S, w = rr(3, 9), l = rr(30, 100);
    const dg = g.createLinearGradient(0, LT, 0, LT + l);
    dg.addColorStop(0, "rgba(90,55,25,0.45)"); dg.addColorStop(1, "rgba(90,55,25,0)");
    g.fillStyle = dg; g.fillRect(x, LT, w, l);
  }
  for (let i = 0; i < 14; i++) blob(rnd() * S, rr(LT, LB), rr(10, 28), "rgba(50,35,20,A)", 0.22);
  const dirt = g.createLinearGradient(0, LB - 60, 0, LB);
  dirt.addColorStop(0, "rgba(40,28,16,0)"); dirt.addColorStop(1, "rgba(40,28,16,0.4)");
  g.fillStyle = dirt; g.fillRect(0, LB - 60, S, 60);
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = rnd() < 0.5 ? "rgba(255,245,220,0.35)" : "rgba(30,20,12,0.35)";
    g.lineWidth = 1; g.beginPath(); const x = rnd() * S, y = rr(LT, LB);
    g.moveTo(x, y); g.lineTo(x + rr(-12, 12), y + rr(-8, 8)); g.stroke();
  }
  // torn corner, front left: bare rusty steel shows
  const tear = (pts, base) => {
    g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
    g.fillStyle = base; g.fill();
    g.strokeStyle = "rgba(240,230,200,0.8)"; g.lineWidth = 1.5; g.stroke();
  };
  tear([[168, 206], [168, 188], [178, 184], [184, 176], [193, 180], [199, 168], [210, 176], [216, 172], [222, 186], [232, 190], [236, 206]], "#7b4a2c");
  blob(200, 195, 22, "rgba(60,28,10,A)", 0.5);
  // peeled top edge, right
  tear([[330, LT + 12], [338, LT + 28], [350, LT + 24], [356, LT + 36], [372, LT + 30], [380, LT + 12]], "#87858a");
  blob(354, LT + 22, 14, "rgba(110,52,22,A)", 0.5);
  g.restore();

  // --- patches (canvas pixels): food interior, bottom, lid ---
  g.fillStyle = "#4a2a18"; g.fillRect(0, 384, S, 128);
  // food
  g.save(); g.beginPath(); g.arc(90, 448, 62, 0, 6.2832); g.clip();
  g.fillStyle = "#7a2e14"; g.fillRect(20, 380, 140, 140);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = ["#7a3d1c", "#5e2b13", "#93501f", "#a65d28", "#4b2210", "#6d2a14"][(rnd() * 6) | 0];
    g.beginPath(); g.ellipse(90 + rr(-66, 66), 448 + rr(-66, 66), rr(5, 8), rr(3, 5), rr(0, 3), 0, 6.2832); g.fill();
  }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(255,230,190,0.25)"; g.fillRect(90 + rr(-60, 60), 448 + rr(-60, 60), 3, 2); }
  g.restore();
  const ao = g.createRadialGradient(90, 448, 40, 90, 448, 63);
  ao.addColorStop(0, "rgba(10,5,2,0)"); ao.addColorStop(1, "rgba(10,5,2,0.75)");
  g.fillStyle = ao; g.beginPath(); g.arc(90, 448, 63, 0, 6.2832); g.fill();
  // bottom
  g.fillStyle = "#6c6e73"; g.beginPath(); g.arc(250, 448, 62, 0, 6.2832); g.fill();
  g.strokeStyle = "rgba(20,15,12,0.5)"; g.lineWidth = 3;
  [18, 36, 52].forEach(r => { g.beginPath(); g.arc(250, 448, r, 0, 6.2832); g.stroke(); });
  for (let i = 0; i < 6; i++) blob(250 + rr(-45, 45), 448 + rr(-45, 45), rr(8, 20), "rgba(110,52,22,A)", 0.7);
  // lid (inside face is the one seen from the front)
  g.fillStyle = "#7d8085"; g.beginPath(); g.arc(420, 448, 62, 0, 6.2832); g.fill();
  speckle(360, 386, 120, 124, 400, 0.12);
  g.strokeStyle = "rgba(40,35,30,0.45)"; g.lineWidth = 3; g.beginPath(); g.arc(420, 448, 46, 0, 6.2832); g.stroke();
  g.strokeStyle = "rgba(255,255,255,0.25)"; g.lineWidth = 2; g.beginPath(); g.arc(420, 448, 50, 0, 6.2832); g.stroke();
  blob(420, 448, 40, "rgba(110,40,16,A)", 0.7); blob(400, 470, 26, "rgba(90,30,12,A)", 0.8);
  for (let i = 0; i < 7; i++) blob(420 + rr(-50, 50), 448 + rr(-50, 50), rr(6, 16), "rgba(115,55,22,A)", 0.7);
  const rim = g.createRadialGradient(420, 448, 48, 420, 448, 62);
  rim.addColorStop(0, "rgba(60,25,10,0)"); rim.addColorStop(1, "rgba(60,25,10,0.5)");
  g.fillStyle = rim; g.beginPath(); g.arc(420, 448, 62, 0, 6.2832); g.fill();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // ---------- geometry ----------
  // profile rows, bottom centre up the outside, over the rim, down the inside to the food
  const P = [
    { r: 0,      y: 0.0025, h: 1 },   // 0 bottom centre
    { r: 0.0340, y: 0.0,    h: 1 },   // 1 foot
    { r: 0.0381, y: 0.0050, h: 0 },   // 2 rolled bottom rim
    { r: 0.0350, y: 0.0105, h: 1 },   // 3 lower rib
    { r: 0.0373, y: 0.0155, h: 1 },   // 4 label bottom
    { r: 0.0373, y: 0.0885, h: 1 },   // 5 label top
    { r: 0.0350, y: 0.0935, h: 1 },   // 6 upper rib
    { r: 0.0382, y: 0.0990, h: 1 },   // 7 top seam start
    { r: 0.0388, y: 0.1060, h: 0 },   // 8 top seam
    { r: 0.0362, y: 0.1090, h: 1 },   // 9 cut lip
    { r: 0.0352, y: 0.1000, h: 1 },   // 10 inner wall
    { r: 0,      y: 0.1000, h: 1 },   // 11 food centre
  ];
  const hash = (a, b) => { const s = Math.sin(a * 91.7 + b * 17.3) * 43758.5; return s - Math.floor(s); };
  const pos = (k, i) => {          // position of profile row k at side i
    const q = P[k]; let r = q.r, y = q.y; const ii = i % N;
    if (k === 9 || k === 10) { y += (hash(k, ii) - 0.5) * 0.0014; r -= hash(k + 3, ii) * 0.0007; }
    // dent in the rim, front left
    const dent = ii === 5 ? 1 : (ii === 4 || ii === 6) ? 0.45 : 0;
    if (dent && (k === 8 || k === 9 || k === 10)) { y -= 0.0042 * dent; r -= 0.0022 * dent; }
    if (dent && k === 7) { r -= 0.0008 * dent; }
    const th = (i / N - 0.5) * Math.PI * 2;
    return [r * Math.sin(th), y, r * Math.cos(th), th, r, y];
  };
  const segN = [];
  for (let k = 0; k < P.length - 1; k++) {
    const dr = P[k + 1].r - P[k].r, dy = P[k + 1].y - P[k].y, l = Math.hypot(dr, dy);
    segN.push([dy / l, -dr / l]);
  }
  const avg = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
  const rowN = (k, band) => {
    if (P[k].h || k === 0 || k === P.length - 1) return segN[band];
    return avg(segN[k - 1], segN[k]);
  };
  const patchUV = (cx, cy, rad, frac, th) => [(cx + Math.sin(th) * rad * frac) / S, 1 - (cy - Math.cos(th) * rad * frac) / S];

  const pos_ = [], nor_ = [], uv_ = [], idx = [];
  const add = (x, y, z, nx, ny, nz, u, v) => { pos_.push(x, y, z); nor_.push(nx, ny, nz); uv_.push(u, v); return pos_.length / 3 - 1; };

  for (let k = 0; k < P.length - 1; k++) {
    const A = [], B = [];
    for (let i = 0; i <= N; i++) {
      const pa = pos(k, i), pb = pos(k + 1, i);
      const na = rowN(k, k), nb = (P[k + 1].h || k + 1 === P.length - 1) ? segN[k] : avg(segN[k], segN[k + 1]);
      const th = pa[3], s = Math.sin(th), c = Math.cos(th);
      const mk = (p, n, row) => {
        let uv;
        if (k === 0) uv = row === k ? patchUV(250, 448, 60, 0, th) : patchUV(250, 448, 60, p[4] / 0.034, th);
        else if (k === P.length - 2) uv = row === k ? patchUV(90, 448, 60, p[4] / 0.0352, th) : patchUV(90, 448, 60, 0, th);
        else uv = [i / N, 0.25 + 0.75 * p[5] / H];
        return add(p[0], p[1], p[2], n[0] * s, n[1], n[0] * c, uv[0], uv[1]);
      };
      A.push(mk(pa, na, k)); B.push(mk(pb, nb, k + 1));
    }
    for (let i = 0; i < N; i++) {
      const fanBottom = P[k].r === 0, fanTop = P[k + 1].r === 0;
      if (fanBottom) idx.push(A[i + 1], B[i + 1], B[i]);
      else if (fanTop) idx.push(A[i], A[i + 1], B[i]);
      else { idx.push(A[i], A[i + 1], B[i]); idx.push(A[i + 1], B[i + 1], B[i]); }
    }
  }

  // ---------- bent-back lid (8-gon, flat shaded, domed a little) ----------
  const th0 = Math.PI + 0.35, alpha = 132 * Math.PI / 180, Rl = 0.0335, HR = 0.0360, HY = 0.1083;
  const Hp = new THREE.Vector3(HR * Math.sin(th0), HY, HR * Math.cos(th0));
  const d = new THREE.Vector3(-Math.sin(th0), 0, -Math.cos(th0));
  const t = new THREE.Vector3(Math.cos(th0), 0, -Math.sin(th0));
  const up = new THREE.Vector3(0, 1, 0);
  const dd = d.clone().multiplyScalar(Math.cos(alpha)).add(up.clone().multiplyScalar(Math.sin(alpha)));
  const lidPt = (a, b, lift = 0) => {
    const nrm = new THREE.Vector3().crossVectors(dd, t).normalize();
    return Hp.clone().addScaledVector(dd, a).addScaledVector(t, b).addScaledVector(nrm, lift);
  };
  const M = 8, lp = [lidPt(Rl, 0, 0.0035)];
  for (let j = 0; j < M; j++) { const a = j / M * Math.PI * 2; lp.push(lidPt(Rl + Rl * Math.cos(a), Rl * Math.sin(a) * (j % 2 ? 0.97 : 1))); }
  const luv = (p) => { const a = lidLocal(p); return [(420 + a[0] / Rl * 58) / S, 1 - (448 + a[1] / Rl * 58) / S]; };
  const lidLocal = (p) => { const q = p.clone().sub(Hp); return [q.dot(dd) - Rl, q.dot(t)]; };
  for (let j = 0; j < M; j++) {
    const a = lp[0], b = lp[1 + j], c = lp[1 + (j + 1) % M];
    const n = new THREE.Vector3().crossVectors(c.clone().sub(a), b.clone().sub(a)).normalize();
    for (const p of [a, c, b]) { const uv = luv(p); add(p.x, p.y, p.z, n.x, n.y, n.z, uv[0], uv[1]); }
    const o = pos_.length / 3; idx.push(o - 3, o - 2, o - 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos_, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor_, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv_, 2));
  geo.setIndex(idx);

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.25, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "food-can";
  mesh.castShadow = true; mesh.receiveShadow = true;
  const grp = new THREE.Group();
  grp.name = "food can";
  grp.add(mesh);
  return grp;
}
