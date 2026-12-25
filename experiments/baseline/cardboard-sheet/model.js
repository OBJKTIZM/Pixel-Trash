import * as THREE from "three";

// Cardboard sheet, baseline: the same flattened box with far fewer corners.
// Rim corners sit where the curl and the torn end turn; inner ones on the fold lines.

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
const SQUEEZE = (L - 0.04) / L; // the detailed picture is drawn in by the torn end

function makeTexture(edgeX) {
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
      const mz = py / TOP_PXM - W / 2;
      let qx = px; // place along the sheet as the detailed model painted it
      if (inTop) qx = Math.min(S - 1, px * L / (edgeX(mz) + L / 2));
      const mx = qx / TOP_PXM - L / 2;
      const fib = fbm(qx * 0.02, py * 0.12, 3) * 0.5 + fbm(qx * 0.5, py * 0.5, 2) * 0.12;
      const blotch = fbm(qx * 0.006 + 40, py * 0.006, 4);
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
        const wk = wet * (0.35 + 0.65 * fbm(qx * 0.02 + 3, py * 0.02, 3));
        r = r * (1 - 0.45 * wk) + 70 * 0.1 * wk; gg = gg * (1 - 0.42 * wk); b = b * (1 - 0.36 * wk);
        // grime near the edges
        const edge = Math.min(sx + L / 2, L / 2 - sx, sz + W / 2, W / 2 - sz);
        const gr = Math.max(0, 1 - edge / 0.1) * (0.2 + 0.5 * fbm(qx * 0.03, py * 0.03 + 8, 3));
        r *= 1 - 0.5 * gr; gg *= 1 - 0.5 * gr; b *= 1 - 0.45 * gr;
        // mildew: greyish green freckles on the wet end
        const mil = fbm(qx * 0.05 + 80, py * 0.05, 3);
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
  g.scale(SQUEEZE, 1); // print and creases keep their places, straight across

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
  crease(0, Y(-FLAP_Z), S / SQUEEZE, Y(-FLAP_Z));
  crease(0, Y(FLAP_Z), S / SQUEEZE, Y(FLAP_Z));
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
    const px = hash(n, 1) * S, py = hash(n, 2) * TOPH;
    const m = fbm(px * 0.015, py * 0.015, 3);
    if (m > 0.45) {
      g.fillStyle = `rgba(150,110,70,${0.25 + 0.5 * m})`;
      g.fillRect(px, py, 1 + hash(n, 3) * 4, 1 + hash(n, 4) * 3);
    }
  }
  // old tape remnant and a boot scuff
  g.fillStyle = "rgba(205,180,120,0.35)"; g.fillRect(X(0.12), Y(-0.38), 70, 17);
  g.strokeStyle = "rgba(90,70,40,0.3)"; g.lineWidth = 1; g.strokeRect(X(0.12), Y(-0.38), 70, 17);
  g.globalAlpha = 0.16; g.fillStyle = "#2a1c10";
  for (let n = 0; n < 14; n++) { g.beginPath(); g.ellipse(X(-0.32) + n * 22, Y(0.04) + Math.sin(n) * 12, 14, 5, 0.5, 0, 7); g.fill(); }
  g.globalAlpha = 1;

  g.restore();
  // torn end: pale fibres along the real edge
  g.save();
  g.beginPath(); g.rect(0, 0, S, TOPH); g.clip();
  for (let py = 0; py < TOPH; py += 1) {
    const end = X(edgeX(py / TOP_PXM - W / 2));
    const w = (8 + 22 * vnoise(py * 0.1, 3)) * SQUEEZE;
    const grd = g.createLinearGradient(end - w, 0, end, 0);
    grd.addColorStop(0, "rgba(205,170,115,0)"); grd.addColorStop(0.5, "rgba(205,170,115,0.7)"); grd.addColorStop(1, "rgba(225,198,150,0.95)");
    g.fillStyle = grd; g.fillRect(end - w, py, w + 6, 1);
  }
  g.restore();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// rim corners, as places round the detailed model's 64-corner rim
const RIM = [0,3,5,9,14,18,21,22,23,24,25,26,27,28,29,32,36,38,41,43,46,47,50,54,59,60];
// inner corners of the top [x, z], and its triangles (rim corners first)
const TOP_IN = [[-0.445,-0.2],[-0.445,0.2],[-0.262,-0.2],[-0.262,0.2],[0.222,-0.2],[0.222,0.2],[0.415,-0.2],[0.415,0.2],[-0.06,0.31],[0.105,-0.305],[-0.525,0.25],[0.435,-0.305],[-0.465,0.31],[-0.465,-0.305],[0.42,0.31],[-0.525,-0.245],[0.45,-0.245],[-0.465,0.25]];
const TOP_TRI = [[5,6,37],[15,16,40],[0,1,39],[22,23,36],[36,23,24],[43,36,41],[43,27,29],[38,36,43],[34,38,43],[38,20,21],[1,2,39],[39,2,35],[39,26,41],[26,27,43],[41,25,0],[40,14,15],[17,18,34],[34,18,19],[43,29,31],[24,25,41],[43,41,26],[22,36,38],[42,7,8],[42,32,30],[42,37,6],[42,30,28],[37,4,5],[6,7,42],[26,37,42],[3,4,37],[37,35,3],[26,28,29],[34,20,38],[38,21,22],[34,19,20],[17,34,40],[2,3,35],[11,12,13],[43,31,33],[29,28,30],[43,33,40],[29,27,26],[41,36,24],[0,39,41],[31,30,32],[40,33,13],[40,16,17],[40,34,43],[29,30,31],[8,9,10],[42,8,10],[42,10,11],[42,28,26],[42,11,13],[26,35,37],[42,13,33],[35,26,39],[33,32,42],[13,14,40],[31,32,33]];
// inner corners of the underside [x, y, z]: few, and set low so it never comes through the top
const UNDER_IN = [[-0.465,0.004,0.25],[0.45,0.0008,-0.245],[-0.525,0.0123,-0.245],[0.42,0.0071,0.31],[0.435,0.0127,-0.305],[-0.465,0.013,0.31],[-0.445,0.0008,-0.2],[-0.465,0.0148,-0.305],[-0.525,0.0186,0.25]];
const UNDER_TRI = [[6,27,30],[15,16,29],[0,1,33],[22,23,34],[34,23,24],[34,26,31],[1,2,33],[29,14,15],[16,17,31],[31,22,34],[34,24,28],[24,25,28],[19,20,31],[31,26,29],[20,21,31],[31,21,22],[6,7,27],[30,5,6],[30,27,32],[3,4,30],[30,4,5],[18,19,31],[17,18,31],[29,13,14],[29,16,31],[29,26,27],[2,3,30],[27,7,8],[27,26,32],[26,28,32],[32,28,33],[28,26,34],[28,25,0],[11,12,13],[27,13,29],[33,28,0],[2,30,33],[33,30,32],[27,11,13],[8,9,10],[27,8,10],[27,10,11]];

// the detailed model's own surface, used for heights and shading
function detailed() {
  const NX = 18, NY = 14;
  const cos = (i, n) => 0.5 - 0.5 * Math.cos(Math.PI * i / n);
  const tp = [], bp = [], ind = [], indB = [];
  const idx = (i, j) => j * (NX + 1) + i;
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const u = cos(i, NX), z = -W / 2 + cos(j, NY) * W, x0 = -L / 2 + u * L;
    const x = -L / 2 + u * (L - jag(z)), h = height(x0, z, u);
    tp.push([x, h + T, z]); bp.push([x, h, z]);
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = idx(i, j), b = idx(i + 1, j), c = idx(i, j + 1), d = idx(i + 1, j + 1);
    ind.push(a, c, b, b, c, d); indB.push(a, b, c, b, d, c);
  }
  const normals = (pts, index) => {
    const gm = new THREE.BufferGeometry();
    gm.setAttribute("position", new THREE.Float32BufferAttribute(pts.flat(), 3));
    gm.setIndex(index);
    gm.computeVertexNormals();
    const a = gm.attributes.normal;
    return pts.map((_, i) => [a.getX(i), a.getY(i), a.getZ(i)]);
  };
  const loop = [];
  for (let i = 0; i < NX; i++) loop.push(idx(i, 0));
  for (let j = 0; j < NY; j++) loop.push(idx(NX, j));
  for (let i = NX; i > 0; i--) loop.push(idx(i, NY));
  for (let j = NY; j > 0; j--) loop.push(idx(0, j));
  return { tp, ind, loop, nt: normals(tp, ind), nb: normals(bp, indB) };
}

// height and both normals of the detailed surface above a point
function probe(D, x, z) {
  for (let n = 0; n < D.ind.length; n += 3) {
    const t = [D.ind[n], D.ind[n + 1], D.ind[n + 2]];
    const [a, b, c] = t.map((i) => D.tp[i]);
    const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    const l1 = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d;
    const l2 = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
    const l = [l1, l2, 1 - l1 - l2];
    if (Math.min(...l) < -1e-4) continue;
    const mix = (list, k) => l[0] * list[t[0]][k] + l[1] * list[t[1]][k] + l[2] * list[t[2]][k];
    const norm = (list) => new THREE.Vector3(mix(list, 0), mix(list, 1), mix(list, 2)).normalize().toArray();
    return { y: mix(D.tp, 1), nt: norm(D.nt), nb: norm(D.nb) };
  }
  throw new Error("off the sheet " + x + " " + z);
}

export default function make(step) {
  if (step === "under") return null;
  const D = detailed();
  const rim = RIM.map((k) => D.loop[k]);
  const rimP = rim.map((k) => D.tp[k]);

  // x of the torn edge at height z, along the rim's own corners
  const torn = rimP.filter((p) => p[0] > 0.45).sort((a, b) => a[2] - b[2]);
  const edgeX = (z) => {
    let i = 1;
    while (i < torn.length - 1 && torn[i][2] < z) i++;
    const a = torn[i - 1], b = torn[i];
    const f = Math.max(0, Math.min(1, (z - a[2]) / (b[2] - a[2])));
    return a[0] + (b[0] - a[0]) * f;
  };

  const tex = makeTexture(edgeX);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.93, metalness: 0, side: THREE.DoubleSide });

  const mesh = (name, pos, nor, uv, index) => {
    const gm = new THREE.BufferGeometry();
    gm.setAttribute("position", new THREE.Float32BufferAttribute(pos.flat(), 3));
    gm.setAttribute("uv", new THREE.Float32BufferAttribute(uv.flat(), 2));
    if (nor) gm.setAttribute("normal", new THREE.Float32BufferAttribute(nor.flat(), 3));
    if (index) gm.setIndex(index);
    if (!nor) gm.computeVertexNormals();
    const m = new THREE.Mesh(gm, mat);
    m.name = name; m.castShadow = true; m.receiveShadow = true;
    return m;
  };

  // top: the picture laid flat from above, so nothing bends at the triangles
  const tPos = rimP.slice(), tNor = rim.map((k) => D.nt[k]);
  for (const [x, z] of TOP_IN) {
    const s = probe(D, x, z);
    tPos.push([x, s.y, z]); tNor.push(s.nt);
  }
  const tUv = tPos.map(([x, , z]) => [X(x) / 1024, 1 - Y(z) / 1024]);
  const top = mesh("top", tPos, tNor, tUv, TOP_TRI.flatMap(([a, b, c]) => [a, c, b]));

  // underside
  const bPos = rimP.map(([x, y, z]) => [x, y - T, z]), bNor = rim.map((k) => D.nb[k]);
  for (const [x, y, z] of UNDER_IN) { bPos.push([x, y, z]); bNor.push(probe(D, x, z).nb); }
  const bUv = bPos.map(([x, , z]) => {
    const u = Math.min(1, (x + L / 2) / (edgeX(z) + L / 2));
    return [0.02 + 0.46 * u, 1 - (700 + ((z + W / 2) / W) * 300) / 1024];
  });
  const bot = mesh("underside", bPos, bNor, bUv, UNDER_TRI.flat());

  // edge strip: the board's thickness all round
  const sp = [], st = [];
  const vT = 1 - 790 / 1024, vB = 1 - 950 / 1024;
  for (let n = 0; n < rimP.length; n++) {
    const A = rimP[n], B = rimP[(n + 1) % rimP.length];
    const A2 = [A[0], A[1] - T, A[2]], B2 = [B[0], B[1] - T, B[2]];
    const u0 = 0.52, u1 = 0.52 + Math.min(1, Math.hypot(A[0] - B[0], A[2] - B[2]) / 0.4) * 0.46;
    sp.push(A, B, A2, B, B2, A2);
    st.push([u0, vT], [u1, vT], [u0, vB], [u1, vT], [u1, vB], [u0, vB]);
  }
  const edge = mesh("edge", sp, null, st, null);

  const grp = new THREE.Group();
  grp.name = "cardboard sheet";
  grp.add(top, bot, edge);
  return grp;
}
