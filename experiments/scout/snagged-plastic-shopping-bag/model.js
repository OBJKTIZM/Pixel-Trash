import * as THREE from "three";

// Snagged plastic shopping bag: one handle looped over a wire, the body hanging
// half full of air, the bottom shredded into ribbons. Metres, Y up, front +Z.

const N = 10;          // sides round the body
const H = 0.40;        // height the v coordinate is scaled by
const S = 512;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- geometry
function buildBag(rand) {
  const pos = [], uv = [], mask = [], idx = [];
  const add = (x, y, z, u, v, m) => { pos.push(x, y, z); uv.push(u, v); mask.push(m); return pos.length / 3 - 1; };

  const rings = [
    { y: 0.300, hw: 0.062, hd: 0.011, cx: 0.000 },
    { y: 0.254, hw: 0.120, hd: 0.046, cx: 0.004 },
    { y: 0.212, hw: 0.160, hd: 0.072, cx: 0.012 },
    { y: 0.178, hw: 0.148, hd: 0.062, cx: 0.016 },
    { y: 0.146, hw: 0.118, hd: 0.042, cx: 0.012 },
  ];
  const dv = [0.01, -0.034, 0.016, -0.012, 0.03, -0.026, 0.008, -0.036, 0.02, -0.02];
  const jit = []; for (let j = 0; j < N; j++) jit.push(1 + (rand() - 0.5) * 0.1);
  const maskOfY = (y) => Math.pow(Math.min(1, Math.max(0, (H - y) / (H - 0.146))), 1.4) * 0.45;

  const R = [];
  for (let k = 0; k < rings.length; k++) {
    const r = rings[k]; R.push([]);
    for (let j = 0; j <= N; j++) {
      const u = j / N, jj = j % N;
      const th = Math.PI / 2 - (u - 0.5) * 2 * Math.PI;
      let hd = r.hd * jit[jj], hw = r.hw * jit[jj];
      if (k >= 2) hd *= 1 - 0.38 * Math.exp(-Math.pow((u - 0.46) / 0.09, 2));
      let y = r.y;
      if (k === 0) y -= 0.014 * Math.abs(Math.sin(th));
      if (k === 3) y += 0.6 * dv[jj];
      if (k === 4) hw *= 1 + 0.1 * Math.sin(jj * 2.1);
      if (k === 4) y += dv[jj];
      const x = r.cx + hw * Math.cos(th), z = hd * Math.sin(th);
      R[k].push(add(x, y, z, u, y / H, maskOfY(y)));
    }
  }
  for (let k = 0; k < rings.length - 1; k++)
    for (let j = 0; j < N; j++) {
      const a = R[k][j], b = R[k][j + 1], c = R[k + 1][j], d = R[k + 1][j + 1];
      idx.push(a, c, b, b, c, d);
    }

  // ribbons off the lowest ring
  const lens = [0.15, 0.07, 0.12, 0.04, 0.14, 0.095, 0.055, 0.13, 0.075, 0.11];
  const sway = [0.05, -0.08, 0.1, -0.06, 0.04, -0.1, 0.08, -0.05, 0.1, -0.07];
  const curl = [0.25, -0.3, 0.2, -0.25, 0.3, -0.2, 0.3, -0.28, 0.22, -0.3];
  const twist = [1.4, -0.9, 0.5, 1.8, -1.4, 0.8, -1.6, 0.6, 1.5, -1.0];
  const wr = [1.15, 0.8, 1.3, 0.7, 1.1, 1.25, 0.9, 1.2, 0.75, 1.0];
  const ribs = [];
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  for (let i = 0; i < N; i++) {
    const iL = R[4][i], iR = R[4][i + 1];
    const L = v3(pos[iL * 3], pos[iL * 3 + 1], pos[iL * 3 + 2]);
    const Rr = v3(pos[iR * 3], pos[iR * 3 + 1], pos[iR * 3 + 2]);
    const C = L.clone().add(Rr).multiplyScalar(0.5);
    const o = new THREE.Vector3(C.x - rings[4].cx, 0, C.z).normalize();
    const wT = Rr.clone().sub(L); const h0 = wT.length() / 2; wT.normalize();
    const u0 = i / N, u1 = (i + 1) / N, uc = (u0 + u1) / 2, du = u1 - u0;
    const shr = [1, 0.95 * wr[i], 0.85 * wr[i], 0.7 * wr[i]];
    const m4 = maskOfY(C.y);
    const rows = [{ cx: uc * S, cy: (1 - C.y / H) * S, hw: du / 2 * S }];
    let prevL = iL, prevR = iR;
    let P = C.clone();
    for (let k = 1; k <= 3; k++) {
      const dir = v3(o.x * 0.06 + sway[i] * k * 0.5, -1, o.z * 0.1 + curl[i] * k * 0.6).normalize();
      P = P.clone().addScaledVector(dir, lens[i] / 3);
      let w = wT.clone().addScaledVector(dir, -wT.dot(dir)).normalize();
      const phi = twist[i] * k * 0.5;
      w = w.multiplyScalar(Math.cos(phi)).add(dir.clone().cross(w).multiplyScalar(Math.sin(phi)));
      const h = h0 * shr[k];
      const m = m4 + (1 - m4) * (k / 3);
      const vv = P.y / H;
      const hu = du / 2 * Math.min(1, shr[k]);
      const a = add(P.x - w.x * h, P.y - w.y * h, P.z - w.z * h, uc - hu, vv, m);
      const b = add(P.x + w.x * h, P.y + w.y * h, P.z + w.z * h, uc + hu, vv, m);
      idx.push(prevL, a, prevR, prevR, a, b);
      prevL = a; prevR = b;
      rows.push({ cx: uc * S, cy: (1 - vv) * S, hw: hu * S });
    }
    ribs.push({ rows, u0, u1 });
  }

  // the handle loop, flat in the XY plane, hooked over the wire
  const hp = [[-0.057, 0.292], [-0.053, 0.322], [-0.041, 0.350], [-0.024, 0.374], [0, 0.389], [0.024, 0.374], [0.041, 0.350], [0.053, 0.322], [0.057, 0.292]];
  const len = []; let tot = 0; len.push(0);
  for (let i = 1; i < hp.length; i++) { tot += Math.hypot(hp[i][0] - hp[i - 1][0], hp[i][1] - hp[i - 1][1]); len.push(tot); }
  const hw2 = 0.011;
  const hv = [];
  for (let i = 0; i < hp.length; i++) {
    const a = hp[Math.max(0, i - 1)], b = hp[Math.min(hp.length - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty); tx /= tl; ty /= tl;
    const nx = -ty, ny = tx;
    const s = len[i] / tot, m = 0.1 * Math.max(0, (0.389 - hp[i][1]) / 0.097);
    const zz = 0.003 * Math.sin(s * Math.PI * 2);
    const p = add(hp[i][0] - nx * hw2, hp[i][1] - ny * hw2, zz, 0.04 + s * 0.92, 0.80, m);
    const q = add(hp[i][0] + nx * hw2, hp[i][1] + ny * hw2, zz, 0.04 + s * 0.92, 0.90, m);
    hv.push([p, q]);
  }
  for (let i = 0; i < hv.length - 1; i++) {
    const [a, b] = hv[i], [c, d] = hv[i + 1];
    idx.push(a, c, b, b, c, d);
  }

  // lift so the lowest ribbon tip rests at y = 0
  let minY = Infinity; for (let i = 1; i < pos.length; i += 3) minY = Math.min(minY, pos[i]);
  for (let i = 1; i < pos.length; i += 3) pos[i] -= minY;

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const col = []; for (const m of mask) col.push(m, 0, 0);
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nrm = g.attributes.normal;
  for (let k = 0; k < rings.length; k++) {
    const a = R[k][0], b = R[k][N];
    const nx = nrm.getX(a) + nrm.getX(b), ny = nrm.getY(a) + nrm.getY(b), nz = nrm.getZ(a) + nrm.getZ(b);
    const l = Math.hypot(nx, ny, nz) || 1;
    nrm.setXYZ(a, nx / l, ny / l, nz / l); nrm.setXYZ(b, nx / l, ny / l, nz / l);
  }
  return { geo: g, ribs, minY };
}

// ---------------------------------------------------------------- textures
function canvas() { const c = document.createElement("canvas"); c.width = c.height = S; return c; }

function makeCreases(rand, ribs) {
  const folds = [], crinkles = [];
  for (let i = 0; i < 14; i++) {
    const x = rand() * S, y = 100 + rand() * 400;
    const a = -Math.PI / 2 + (rand() - 0.5) * 1.2, l = 60 + rand() * 110;
    const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l;
    folds.push({ x1: x, y1: y, x2, y2, cx: (x + x2) / 2 + (rand() - 0.5) * 30, cy: (y + y2) / 2 + (rand() - 0.5) * 20, w: 3 + rand() * 3 });
  }
  for (const r of ribs) {
    const a = r.rows[0], b = r.rows[3];
    folds.push({ x1: a.cx, y1: a.cy, x2: b.cx, y2: b.cy, cx: (a.cx + b.cx) / 2 + (rand() - 0.5) * 8, cy: (a.cy + b.cy) / 2, w: 3 });
  }
  for (let i = 0; i < 750; i++) {
    const x = rand() * S, y = rand() * S, a = rand() * Math.PI * 2, l = 5 + rand() * 18;
    crinkles.push({ x1: x, y1: y, x2: x + Math.cos(a) * l, y2: y + Math.sin(a) * l });
  }
  return { folds, crinkles };
}

function blob(g, x, y, r, rgb, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}

function ragged(rand, cx, cy, r, n) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, rr = r * (0.55 + rand() * 0.7);
    pts.push([cx + Math.cos(a) * rr * 1.05, cy + Math.sin(a) * rr]);
  }
  return pts;
}
function poly(g, pts) { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); }

function makeColor(rand, ribs, cr) {
  const c = canvas(), g = c.getContext("2d");
  // 1. base, faded: pale on top where the sun hits, dark and dirty low down
  const gr = g.createLinearGradient(0, 0, 0, S);
  gr.addColorStop(0, "rgb(214,212,203)"); gr.addColorStop(0.25, "rgb(208,206,196)");
  gr.addColorStop(0.55, "rgb(188,185,174)"); gr.addColorStop(0.8, "rgb(154,149,136)"); gr.addColorStop(1, "rgb(116,110,98)");
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  const sun = g.createLinearGradient(0, 0, S, 0);
  sun.addColorStop(0, "rgba(255,255,250,0)"); sun.addColorStop(0.55, "rgba(255,255,250,0)");
  sun.addColorStop(0.75, "rgba(255,255,248,0.22)"); sun.addColorStop(1, "rgba(255,255,250,0)");
  g.fillStyle = sun; g.fillRect(0, 0, S, S);
  const tints = ["244,242,230", "150,135,108", "168,172,168", "216,206,170", "176,188,172", "120,110,92"];
  for (let i = 0; i < 46; i++) blob(g, rand() * S, rand() * S, 40 + rand() * 80, tints[(rand() * tints.length) | 0], 0.1 + rand() * 0.2);

  // 2. fine grain, 1 to 4 px
  for (let i = 0; i < 9000; i++) {
    const l = rand() < 0.5;
    g.fillStyle = l ? `rgba(255,255,248,${0.08 + rand() * 0.18})` : `rgba(70,64,52,${0.08 + rand() * 0.18})`;
    g.fillRect(rand() * S, rand() * S, 1 + rand() * 3, 1 + rand() * 3);
  }
  g.lineWidth = 1;
  for (let i = 0; i < 700; i++) {
    const x = rand() * S, y = rand() * S, a = rand() * 6.28, l = 4 + rand() * 9;
    g.strokeStyle = rand() < 0.5 ? "rgba(255,255,248,0.14)" : "rgba(80,72,58,0.14)";
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }

  // 6. scuffs: film scuffed milky in patches
  g.lineCap = "round";
  for (let i = 0; i < 22; i++) {
    const x = rand() * S, y = rand() * S, a = rand() * 6.28, l = 30 + rand() * 70;
    g.strokeStyle = `rgba(255,255,250,${0.1 + rand() * 0.12})`; g.lineWidth = 5 + rand() * 9;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // stress whitening where the weight pulls: along the top and handle
  for (let i = 0; i < 40; i++) {
    const y = 100 + rand() * 40, x = rand() * S;
    g.strokeStyle = "rgba(255,255,250,0.25)"; g.lineWidth = 1 + rand() * 2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 + rand() * 60, y + (rand() - 0.5) * 4); g.stroke();
  }

  // 7. print: faded, cracked and flaking
  const P = canvas(), p = P.getContext("2d");
  p.fillStyle = "rgb(172,106,100)"; p.strokeStyle = "rgb(172,106,100)";
  p.textAlign = "center"; p.textBaseline = "middle";
  p.font = "bold 50px Arial, Helvetica, sans-serif"; p.fillText("THANK", 256, 262);
  p.font = "bold 50px Arial, Helvetica, sans-serif"; p.fillText("YOU", 256, 312);
  p.lineWidth = 5; p.beginPath(); p.arc(256, 196, 22, 0, 6.28); p.fill();
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; p.beginPath(); p.moveTo(256 + Math.cos(a) * 30, 196 + Math.sin(a) * 30); p.lineTo(256 + Math.cos(a) * 44, 196 + Math.sin(a) * 44); p.stroke(); }
  p.fillRect(0, 150, S, 9); p.fillRect(0, 164, S, 4);
  p.fillRect(190, 350, 132, 6); p.fillRect(190, 362, 132, 3);
  p.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 2200; i++) { p.fillStyle = `rgba(0,0,0,${0.4 + rand() * 0.6})`; p.fillRect(rand() * S, rand() * S, 1 + rand() * 3, 1 + rand() * 3); }
  for (let i = 0; i < 110; i++) blob(p, rand() * S, 140 + rand() * 240, 10 + rand() * 30, "0,0,0", 0.3 + rand() * 0.4);
  p.strokeStyle = "rgba(0,0,0,0.9)"; p.lineWidth = 1;
  for (let i = 0; i < 160; i++) {
    let x = rand() * S, y = 140 + rand() * 240, a = rand() * 6.28; p.beginPath(); p.moveTo(x, y);
    for (let s = 0; s < 6; s++) { a += (rand() - 0.5) * 1.2; x += Math.cos(a) * 4; y += Math.sin(a) * 4; p.lineTo(x, y); }
    p.stroke();
  }
  g.globalAlpha = 0.5; g.drawImage(P, 0, 0); g.globalAlpha = 1;

  // 3. dirt where it collects: low edge, folds and crinkles
  const dg = g.createLinearGradient(0, 330, 0, S);
  dg.addColorStop(0, "rgba(80,68,50,0)"); dg.addColorStop(1, "rgba(64,54,40,0.5)");
  g.fillStyle = dg; g.fillRect(0, 330, S, S - 330);
  g.lineWidth = 1.1;
  for (const k of cr.crinkles) { g.strokeStyle = "rgba(92,84,68,0.22)"; g.beginPath(); g.moveTo(k.x1, k.y1); g.lineTo(k.x2, k.y2); g.stroke(); }
  for (const f of cr.folds) {
    g.lineWidth = f.w; g.strokeStyle = "rgba(96,86,68,0.28)";
    g.beginPath(); g.moveTo(f.x1, f.y1); g.quadraticCurveTo(f.cx, f.cy, f.x2, f.y2); g.stroke();
    g.lineWidth = f.w * 0.7; g.strokeStyle = "rgba(255,255,250,0.2)";
    g.beginPath(); g.moveTo(f.x1 + f.w, f.y1); g.quadraticCurveTo(f.cx + f.w, f.cy, f.x2 + f.w, f.y2); g.stroke();
  }
  // crazing: sun-brittled hairline cracks
  g.lineWidth = 0.8;
  for (let i = 0; i < 120; i++) {
    let x = rand() * S, y = rand() * S, a = rand() * 6.28;
    g.strokeStyle = "rgba(66,60,48,0.3)"; g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 8; s++) { a += (rand() - 0.5) * 1.6; x += Math.cos(a) * 5; y += Math.sin(a) * 5; g.lineTo(x, y); }
    g.stroke();
  }
  // 5. stains: water spots with darker rims, a grease-brown streak
  for (let i = 0; i < 34; i++) {
    const x = rand() * S, y = 150 + rand() * 360, r = 5 + rand() * 18;
    g.fillStyle = "rgba(150,138,110,0.1)"; g.beginPath(); g.arc(x, y, r, 0, 6.28); g.fill();
    g.strokeStyle = "rgba(112,100,76,0.3)"; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, r, 0, 6.28); g.stroke();
  }
  for (let i = 0; i < 5; i++) blob(g, rand() * S, 160 + rand() * 300, 14 + rand() * 20, "120,100,60", 0.3);
  // handle zone: worn thin, yellowed, dirty where it bears on the wire
  g.fillStyle = "rgba(205,190,150,0.25)"; g.fillRect(0, 0, S, 112);
  blob(g, 256, 40, 60, "70,60,44", 0.4);
  for (let i = 0; i < 6; i++) blob(g, rand() * S, 20 + rand() * 80, 20 + rand() * 30, "110,98,76", 0.25);
  // ribbons: tips dirtier and greyer
  for (const r of ribs) {
    const t = r.rows[3], m = r.rows[1];
    blob(g, t.cx, t.cy - 8, 30, "92,86,72", 0.45);
    g.strokeStyle = "rgba(80,72,56,0.35)"; g.lineWidth = 2;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(m.cx + s * m.hw, m.cy); g.lineTo(t.cx + s * t.hw, t.cy); g.stroke(); }
  }

  // 4. broken edges and holes, cut as transparent pixels
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = "#000";
  for (const r of ribs) {
    const t = r.rows[3], m = r.rows[2];
    const xl = t.cx - t.hw - 4, xr = t.cx + t.hw + 4;
    const pts = [[xl, t.cy + 6]];
    for (let x = xl; x <= xr; x += 3 + rand() * 3) pts.push([x, t.cy - (3 + rand() * 12 + (rand() < 0.2 ? 24 : 0))]);
    pts.push([xr, t.cy + 6]); poly(g, pts); g.fill();
    for (let b = 0; b < 6; b++) {
      const side = rand() < 0.5 ? -1 : 1, cy = m.cy + (rand() - 0.5) * (r.rows[0].cy - t.cy) * 0.9;
      const f = (cy - r.rows[0].cy) / (t.cy - r.rows[0].cy), ex = (r.rows[0].cx + (t.cx - r.rows[0].cx) * f) + side * (r.rows[0].hw + (t.hw - r.rows[0].hw) * f);
      g.beginPath(); g.moveTo(ex + side * 3, cy - 5 - rand() * 4); g.lineTo(ex - side * (3 + rand() * 7), cy); g.lineTo(ex + side * 3, cy + 5 + rand() * 4); g.fill();
    }
    if (rand() < 0.6) { g.fillRect(t.cx - 1, t.cy - 28 - rand() * 16, 2, 40); }
  }
  // sun-brittled holes in the belly
  const holes = [[0.7 * S, (1 - 0.56) * S, 11], [0.33 * S, (1 - 0.3) * S, 12], [0.58 * S, (1 - 0.27) * S, 6], [0.27 * S, (1 - 0.6) * S, 6]];
  for (const h of holes) {
    g.globalCompositeOperation = "source-over"; poly(g, ragged(rand, h[0], h[1], h[2] + 5, 9)); g.fillStyle = "rgba(90,80,62,0.45)"; g.fill();
    g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000"; poly(g, ragged(rand, h[0], h[1], h[2], 9)); g.fill();
  }
  // torn top edge where the second handle came off
  const top = [[170, 134]]; for (let x = 170; x <= 350; x += 6) top.push([x, 126 + rand() * 12]); top.push([350, 134]);
  poly(g, top); g.fill();
  // the lower edge between ribbons
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeNormal(rand, ribs, cr) {
  const c = canvas(), g = c.getContext("2d");
  g.fillStyle = "rgb(128,128,128)"; g.fillRect(0, 0, S, S); g.lineCap = "round";
  for (const f of cr.folds) {
    for (const [off, col] of [[0, "rgba(200,200,200,0.55)"], [f.w * 1.5, "rgba(60,60,60,0.55)"]]) {
      g.lineWidth = f.w * 1.6; g.strokeStyle = col;
      g.beginPath(); g.moveTo(f.x1 + off, f.y1); g.quadraticCurveTo(f.cx + off, f.cy, f.x2 + off, f.y2); g.stroke();
    }
  }
  const b = canvas(), bg = b.getContext("2d"); bg.filter = "blur(2px)"; bg.drawImage(c, 0, 0);
  const h = canvas(), hg = h.getContext("2d"); hg.drawImage(b, 0, 0); hg.lineCap = "round";
  for (const k of cr.crinkles) {
    const light = rand() < 0.5;
    hg.lineWidth = 1.3; hg.strokeStyle = light ? "rgba(215,215,215,0.6)" : "rgba(40,40,40,0.6)";
    hg.beginPath(); hg.moveTo(k.x1, k.y1); hg.lineTo(k.x2, k.y2); hg.stroke();
    hg.strokeStyle = light ? "rgba(40,40,40,0.4)" : "rgba(215,215,215,0.4)";
    hg.beginPath(); hg.moveTo(k.x1 + 1.5, k.y1 + 1.5); hg.lineTo(k.x2 + 1.5, k.y2 + 1.5); hg.stroke();
  }
  for (let i = 0; i < 2500; i++) { hg.fillStyle = `rgba(${rand() < 0.5 ? 255 : 0},${0},${0},0)`; }
  const fin = canvas(), fg = fin.getContext("2d"); fg.filter = "blur(0.7px)"; fg.drawImage(h, 0, 0);
  const d = fg.getImageData(0, 0, S, S).data;
  const out = new ImageData(S, S), K = 3.2;
  const H_ = (x, y) => d[(Math.min(S - 1, Math.max(0, y)) * S + ((x + S) % S)) * 4] / 255;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let nx = (H_(x - 1, y) - H_(x + 1, y)) * K, ny = (H_(x, y + 1) - H_(x, y - 1)) * K, nz = 1;
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * S + x) * 4;
    out.data[i] = (nx * 0.5 + 0.5) * 255; out.data[i + 1] = (ny * 0.5 + 0.5) * 255; out.data[i + 2] = (nz * 0.5 + 0.5) * 255; out.data[i + 3] = 255;
  }
  const oc = canvas(); oc.getContext("2d").putImageData(out, 0, 0);
  const tex = new THREE.CanvasTexture(oc); tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

// ---------------------------------------------------------------- model
export default function make() {
  const rand = rng(20261210);
  const { geo, ribs, minY } = buildBag(rand);
  const cr = makeCreases(rand, ribs);
  const mat = new THREE.MeshStandardMaterial({
    map: makeColor(rand, ribs, cr), normalMap: makeNormal(rand, ribs, cr), normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.62, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5,
  });
  const bag = new THREE.Mesh(geo, mat); bag.name = "bag";

  // the snag: a short length of rusty wire through the handle loop
  const wy = 0.374 - minY, r = 0.0045, z0 = -0.055, z1 = 0.055;
  const wp = [], wc = [];
  for (const z of [z0, z1]) for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + Math.PI / 2; wp.push(Math.cos(a) * r, wy + Math.sin(a) * r, z); wc.push(0, 0, 0);
  }
  const wg = new THREE.BufferGeometry();
  wg.setAttribute("position", new THREE.Float32BufferAttribute(wp, 3));
  wg.setAttribute("color", new THREE.Float32BufferAttribute(wc, 3));
  wg.setIndex([0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4, 2, 0, 3, 2, 3, 5, 0, 2, 1, 3, 4, 5]);
  wg.computeVertexNormals();
  const wire = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: 0x6b4a36, roughness: 0.75, metalness: 0.4, flatShading: true, side: THREE.DoubleSide }));
  wire.name = "wire";

  const grp = new THREE.Group(); grp.name = "snagged plastic shopping bag";
  grp.add(bag, wire);
  return grp;
}
