import * as THREE from "three";

// Cardboard sheet: a flattened box lying on the ground, 1.2 x 0.8 m, edges curled up to ~80 mm,
// one end (+X) soft and torn. One board: heightfield top, matching underside, thin edge skirt.

const L = 1.2, W = 0.8, T = 0.004;
const CREASES = [-0.55, -0.25, -0.05, 0.25, 0.45]; // fold lines across the length
const FLAP_Z = 0.2;                                 // body/flap folds at z = +-0.2

function hash(x, y) {
  let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const s = (t) => t * t * (3 - 2 * t);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  const u = s(xf), v = s(yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, o = 4) {
  let s = 0, a = 0.5;
  for (let i = 0; i < o; i++) { s += a * vnoise(x, y); x = x * 2 + 17.3; y = y * 2 + 9.1; a *= 0.5; }
  return s;
}
// how far the torn end is eaten back at height z (metres); 0 at one spot so the box stays 1.2 long
function jag(z) {
  const n = fbm(z * 5 + 3.3, 1.7, 3);
  const bite = Math.max(0, Math.sin(z * 9 + 0.6)) * 0.05 + Math.max(0, Math.sin(z * 23 + 2)) * 0.02;
  const j = 0.02 + 0.11 * n + bite - 0.05;
  return Math.max(0, Math.min(0.14, j)) * (0.4 + 0.6 * Math.min(1, Math.abs(z + 0.25) * 4));
}

function height(x0, z, u) {
  // x0: nominal x in [-0.6,0.6]; z in [-0.4,0.4]
  const w = 0.17;
  const wob = (k) => 0.75 + 0.5 * vnoise(k, 0);
  const dl = x0 + L / 2, dr = (L / 2 - x0) + jag(z) * 0.5;
  const dt = z + W / 2, db = W / 2 - z;
  const c = (d, a) => d < w ? a * (1 - d / w) * (1 - d / w) : 0;
  let h = 0;
  h += c(dl, 0.06 * wob(z * 4 + 1));
  h += c(dr, 0.035 * wob(z * 3 + 7));
  h += c(dt, 0.07 * wob(x0 * 3 + 11));
  h += c(db, 0.045 * wob(x0 * 3 + 21));
  h = 0.08 * Math.tanh(h / 0.08);
  // folds: alternate valley / mountain, broad enough to show on the grid
  CREASES.forEach((cx, i) => { const d = (x0 - cx) / 0.045; h += (i % 2 ? 1 : -1) * 0.004 * Math.exp(-d * d) + 0.0; });
  [-FLAP_Z, FLAP_Z].forEach((cz, i) => { const d = (z - cz) / 0.045; h += (i ? 1 : -1) * 0.003 * Math.exp(-d * d); });
  // slow warp of the panels, wet board never lies quite flat
  h += 0.012 * (fbm(x0 * 2.2 + 5, z * 2.2 + 2, 3) - 0.35) * (1 - Math.exp(-Math.min(dl, dr, dt, db) * 20));
  return Math.max(0, h);
}

const TOP_PXM = 1024 / L; // pixels per metre on the top face
const TOPH = W * TOP_PXM; // 683 px
const X = (m) => (m + L / 2) * TOP_PXM;
const Y = (m) => (m + W / 2) * TOP_PXM;

function makeTexture() {
  const S = 1024;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const img = g.createImageData(S, S);
  const d = img.data;
  const stains = [
    [0.1, 0.0, 0.2], [-0.35, -0.2, 0.13], [0.42, 0.12, 0.2], [0.0, 0.33, 0.09], [-0.5, 0.25, 0.07],
  ];
  for (let py = 0; py < S; py++) {
    for (let px = 0; px < S; px++) {
      const i = (py * S + px) * 4;
      let r, gg, b;
      const inTop = py < TOPH;
      const mx = px / TOP_PXM - L / 2, mz = py / TOP_PXM - W / 2;
      const fib = fbm(px * 0.02, py * 0.12, 3) * 0.5 + fbm(px * 0.5, py * 0.5, 2) * 0.12;
      const blotch = fbm(px * 0.006 + 40, py * 0.006, 4);
      let k = 0.82 + 0.3 * fib + 0.28 * (blotch - 0.5);
      if (inTop || (px < 512 && py > 690)) {
        // kraft
        r = 168 * k; gg = 126 * k; b = 82 * k;
        // water stains: tide-mark rings
        const sx = inTop ? mx : (px / 512 - 0.5) * L, sz = inTop ? mz : ((py - 690) / 330 - 0.5) * W;
        let dark = 0;
        for (const [cx, cz, rad] of stains) {
          const dx = sx - cx, dz = sz - cz;
          const dist = Math.sqrt(dx * dx + dz * dz);
          const rr = rad * (0.75 + 0.5 * fbm(dx * 6 + cx * 9, dz * 6 + cz * 7, 3));
          const s = rr - dist;
          if (s > 0) dark = Math.max(dark, 0.14 + 0.1 * Math.min(1, s / rr));
          dark = Math.max(dark, 0.3 * Math.exp(-Math.pow(s / 0.008, 2)));
        }
        r *= 1 - dark * 0.9; gg *= 1 - dark; b *= 1 - dark * 1.15;
        // wet, soft end gets dark and grey toward +x
        const wet = Math.max(0, (sx - 0.18) / 0.42);
        const wk = wet * (0.35 + 0.65 * fbm(px * 0.02 + 3, py * 0.02, 3));
        r = r * (1 - 0.45 * wk) + 70 * 0.1 * wk; gg = gg * (1 - 0.42 * wk); b = b * (1 - 0.36 * wk);
        // grime near the edges
        const edge = Math.min(sx + L / 2, L / 2 - sx, sz + W / 2, W / 2 - sz);
        const gr = Math.max(0, 1 - edge / 0.1) * (0.2 + 0.5 * fbm(px * 0.03, py * 0.03 + 8, 3));
        r *= 1 - 0.5 * gr; gg *= 1 - 0.5 * gr; b *= 1 - 0.45 * gr;
        // mildew: greyish green freckles on the wet end
        const mil = fbm(px * 0.05 + 80, py * 0.05, 3);
        if (wet > 0.1 && mil > 0.6) {
          const m = Math.min(1, (mil - 0.6) * 5) * Math.min(1, wet * 1.5) * 0.55;
          r = r * (1 - m) + 70 * m; gg = gg * (1 - m) + 78 * m; b = b * (1 - m) + 62 * m;
        }
      } else if (py >= 690 && px >= 512) {
        // corrugated edge strip (v band y 768..973)
        const ey = py;
        r = 120; gg = 86; b = 52;
        if (ey >= 768 && ey < 973) {
          const t = (ey - 768) / 205;
          if (t < 0.12 || t > 0.88) { r = 176; gg = 134; b = 88; } // liners
          else {
            const ph = (px / 10) * Math.PI * 2;
            const wave = 0.5 + 0.5 * Math.sin(ph);
            const fy = 0.12 + (0.5 - 0.5 * Math.cos(ph + (t > 0.5 ? 0 : 0))) * 0.76; // flute crest
            const inside = Math.abs(t - (0.12 + 0.76 * wave)) < 0.07;
            if (inside) { r = 190; gg = 148; b = 98; } else { r = 96; gg = 66; b = 40; }
          }
        }
        const nz = 0.9 + 0.2 * vnoise(px * 0.3, py * 0.3);
        r *= nz; gg *= nz; b *= nz;
      } else { r = 140; gg = 100; b = 64; }
      d[i] = Math.max(0, Math.min(255, r));
      d[i + 1] = Math.max(0, Math.min(255, gg));
      d[i + 2] = Math.max(0, Math.min(255, b));
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);

  // ----- top face details -----
  g.save();
  g.beginPath(); g.rect(0, 0, S, TOPH); g.clip();

  // flap slits
  g.fillStyle = "rgba(40,25,14,0.85)";
  [-0.55, -0.25, -0.05, 0.25].forEach((cx) => {
    g.fillRect(X(cx) - 3, Y(-W / 2), 6, (W / 2 - FLAP_Z) * TOP_PXM);
    g.fillRect(X(cx) - 3, Y(FLAP_Z), 6, (W / 2 - FLAP_Z) * TOP_PXM);
  });
  // creases: dark line with a pale lip beside it
  const crease = (x0, y0, x1, y1, i) => {
    g.lineCap = "round";
    g.strokeStyle = "rgba(255,225,170,0.28)"; g.lineWidth = 5;
    g.beginPath(); g.moveTo(x0 + (x1 === x0 ? 4 : 0), y0 + (y1 === y0 ? 4 : 0)); g.lineTo(x1 + (x1 === x0 ? 4 : 0), y1 + (y1 === y0 ? 4 : 0)); g.stroke();
    g.strokeStyle = "rgba(45,28,14,0.75)"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };
  CREASES.forEach((cx, i) => crease(X(cx), 0, X(cx), TOPH, i));
  crease(0, Y(-FLAP_Z), S, Y(-FLAP_Z));
  crease(0, Y(FLAP_Z), S, Y(FLAP_Z));
  // glue flap: a stripe of old dry glue
  g.fillStyle = "rgba(200,170,110,0.35)";
  g.fillRect(X(-0.6), Y(-FLAP_Z), X(-0.55) - X(-0.6), (2 * FLAP_Z) * TOP_PXM);

  // printed arrows and words in one dull blue-grey
  const ink = "rgba(48,62,82,0.78)";
  const arrow = (cx, cz, h, wd) => {
    g.fillStyle = ink;
    g.beginPath();
    g.moveTo(X(cx), Y(cz - h / 2));
    g.lineTo(X(cx + wd / 2), Y(cz - h / 2 + wd * 0.9));
    g.lineTo(X(cx + wd * 0.2), Y(cz - h / 2 + wd * 0.9));
    g.lineTo(X(cx + wd * 0.2), Y(cz + h / 2));
    g.lineTo(X(cx - wd * 0.2), Y(cz + h / 2));
    g.lineTo(X(cx - wd * 0.2), Y(cz - h / 2 + wd * 0.9));
    g.lineTo(X(cx - wd / 2), Y(cz - h / 2 + wd * 0.9));
    g.closePath(); g.fill();
  };
  arrow(-0.185, 0.0, 0.28, 0.07);
  arrow(-0.115, 0.0, 0.28, 0.07);
  // two small cups mark, then a word block
  g.fillStyle = ink;
  g.font = "bold 46px Arial, Helvetica, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("THIS SIDE UP", X(-0.15), Y(-0.155), 150);
  g.fillText("THIS SIDE UP", X(-0.15), Y(0.155), 150);
  g.save();
  g.translate(X(0.1), Y(0));
  g.font = "bold 64px Arial, Helvetica, sans-serif";
  g.fillText("HARROWGATE", 0, -26, 230);
  g.font = "bold 34px Arial, Helvetica, sans-serif";
  g.fillText("FREIGHT & SUPPLY", 0, 14, 230);
  g.font = "26px Arial, Helvetica, sans-serif";
  g.fillText("HANDLE WITH CARE", 0, 48, 230);
  g.restore();
  // fragile glass icon, boxed
  g.strokeStyle = ink; g.lineWidth = 4;
  g.strokeRect(X(0.35) - 30, Y(-0.05) - 30, 60, 60);
  g.beginPath(); g.moveTo(X(0.35) - 12, Y(-0.05) - 20); g.lineTo(X(0.35) + 12, Y(-0.05) - 20); g.lineTo(X(0.35) + 3, Y(-0.05) + 2);
  g.lineTo(X(0.35) + 3, Y(-0.05) + 18); g.lineTo(X(0.35) + 10, Y(-0.05) + 18); g.lineTo(X(0.35) - 10, Y(-0.05) + 18); g.lineTo(X(0.35) - 3, Y(-0.05) + 18);
  g.lineTo(X(0.35) - 3, Y(-0.05) + 2); g.closePath(); g.stroke();
  // lot code stamped in small
  g.font = "20px monospace"; g.fillStyle = "rgba(48,62,82,0.6)";
  g.fillText("LOT 40-117 / B2", X(-0.4), Y(0.25), 160);

  // fade the print: nibble holes in it with kraft-coloured specks, more where wet
  for (let n = 0; n < 5000; n++) {
    const px = Math.random() * S, py = Math.random() * TOPH;
    const m = fbm(px * 0.015, py * 0.015, 3);
    if (m > 0.45) {
      g.fillStyle = `rgba(150,110,70,${0.25 + 0.5 * m})`;
      g.fillRect(px, py, 1 + Math.random() * 4, 1 + Math.random() * 3);
    }
  }
  // old tape remnant and a boot scuff
  g.fillStyle = "rgba(205,180,120,0.35)"; g.fillRect(X(0.12), Y(-0.38), 70, 17);
  g.strokeStyle = "rgba(90,70,40,0.3)"; g.lineWidth = 1; g.strokeRect(X(0.12), Y(-0.38), 70, 17);
  g.globalAlpha = 0.16; g.fillStyle = "#2a1c10";
  for (let n = 0; n < 14; n++) { g.beginPath(); g.ellipse(X(-0.32) + n * 22, Y(0.04) + Math.sin(n) * 12, 14, 5, 0.5, 0, 7); g.fill(); }
  g.globalAlpha = 1;

  // torn end: fibrous pale band, crumbled and dark behind it, along u=1 (nominal x 0.6)
  for (let py = 0; py < TOPH; py += 1) {
    const w = 8 + 22 * vnoise(py * 0.1, 3);
    const grd = g.createLinearGradient(S - w, 0, S, 0);
    grd.addColorStop(0, "rgba(205,170,115,0)"); grd.addColorStop(0.5, "rgba(205,170,115,0.7)"); grd.addColorStop(1, "rgba(225,198,150,0.95)");
    g.fillStyle = grd; g.fillRect(S - w, py, w, 1);
  }
  g.restore();
  // dark dirty fibres on the torn end skirt-strip not needed

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const NX = 18, NY = 14;
  const cos = (i, n) => 0.5 - 0.5 * Math.cos(Math.PI * i / n);
  const pos = [], uvT = [], uvB = [];
  const idx = (i, j) => j * (NX + 1) + i;
  const tp = [], bp = [];
  for (let j = 0; j <= NY; j++) {
    for (let i = 0; i <= NX; i++) {
      const u = cos(i, NX), v = cos(j, NY);
      const z = -W / 2 + v * W;
      const x0 = -L / 2 + u * L;
      const x = -L / 2 + u * (L - jag(z));
      const h = height(x0, z, u);
      tp.push([x, h + T, z]);
      bp.push([x, h, z]);
      uvT.push([u, 1 - (v * TOPH) / 1024]);
      uvB.push([0.02 + 0.46 * u, 1 - (700 + v * 300) / 1024]);
    }
  }
  const mk = (pts, uvs, top) => {
    const p = [], t = [], ind = [];
    pts.forEach((q, n) => { p.push(...q); t.push(...uvs[n]); });
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const a = idx(i, j), b = idx(i + 1, j), c = idx(i, j + 1), d = idx(i + 1, j + 1);
      if (top) ind.push(a, c, b, b, c, d); else ind.push(a, b, c, b, d, c);
    }
    const gm = new THREE.BufferGeometry();
    gm.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    gm.setAttribute("uv", new THREE.Float32BufferAttribute(t, 2));
    gm.setIndex(ind);
    gm.computeVertexNormals();
    return gm;
  };
  // edge skirt
  const loop = [];
  for (let i = 0; i < NX; i++) loop.push(idx(i, 0));
  for (let j = 0; j < NY; j++) loop.push(idx(NX, j));
  for (let i = NX; i > 0; i--) loop.push(idx(i, NY));
  for (let j = NY; j > 0; j--) loop.push(idx(0, j));
  const sp = [], st = [];
  let s = 0;
  for (let n = 0; n < loop.length; n++) {
    const a = loop[n], b = loop[(n + 1) % loop.length];
    const A = tp[a], B = tp[b], A2 = bp[a], B2 = bp[b];
    const len = Math.hypot(A[0] - B[0], A[2] - B[2]);
    const u0 = 0.52, u1 = 0.52 + Math.min(1, len / 0.4) * 0.46;
    const vT = 1 - 790 / 1024, vB = 1 - 950 / 1024;
    sp.push(...A, ...A2, ...B, ...B, ...A2, ...B2);
    st.push(u0, vT, u0, vB, u1, vT, u1, vT, u0, vB, u1, vB);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  sg.setAttribute("uv", new THREE.Float32BufferAttribute(st, 2));
  sg.computeVertexNormals();

  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.93, metalness: 0, side: THREE.DoubleSide });
  const grp = new THREE.Group();
  grp.name = "cardboard sheet";
  const top = new THREE.Mesh(mk(tp, uvT, true), mat);
  const bot = new THREE.Mesh(mk(bp, uvB, false), mat);
  const edge = new THREE.Mesh(sg, mat);
  top.name = "top"; bot.name = "underside"; edge.name = "edge";
  grp.add(top, bot, edge);
  grp.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return grp;
}
