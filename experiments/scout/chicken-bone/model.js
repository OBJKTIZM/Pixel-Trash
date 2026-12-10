import * as THREE from "three";

// A picked-over drumstick bone: one lofted shaft (tibia) flaring into a big
// knuckle with dried meat on it and a gnawed-open small knuckle, and a thin
// fibula lying along it, joined at both ends. Lies along X, front is +Z.
export default function make() {
  let seed = 90210;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const rr = (a, b) => a + (b - a) * rnd();
  const gauss = () => rnd() + rnd() + rnd() - 1.5;
  const DEG = Math.PI / 180;
  const W = 512, BODY_H = 430;
  const N = 10;

  // ---------------------------------------------------------------- shaft
  // x, ry, rz, cy, cz, lobe k (two knuckles), all millimetres
  const S = [
    [-60, 7.5, 9.0, 10.5, 0.0, 0.1],
    [-56, 11.0, 11.0, 10.8, -0.2, 0.24],
    [-50, 11.4, 10.9, 10.8, -0.3, 0.22],
    [-44, 8.6, 8.6, 9.6, 0.0, 0.08],
    [-36, 5.6, 5.8, 7.4, 0.3, 0],
    [-22, 4.3, 4.4, 5.8, 0.5, 0],
    [-2, 4.0, 4.1, 5.0, 0.4, 0],
    [20, 4.3, 4.4, 5.4, 0.1, 0],
    [36, 5.4, 5.6, 6.6, -0.2, 0.03],
    [45, 8.2, 8.6, 8.4, -0.3, 0.1],
    [52, 9.4, 9.8, 9.0, -0.3, 0.1],
    [58.8, 8.2, 8.6, 9.0, -0.2, 0.0],
  ];
  const meatAmp = [0, 0.05, 0.12, 0.3, 0.32, 0.1, 0, 0, 0, 0, 0, 0];
  const meatW = { 6: 0.35, 7: 0.8, 8: 1, 9: 0.8, 0: 0.3 };
  const rimDx = [-5, -7, -4.5, -1, 0.5, 1, 0.5, 0, -2, -4.5];
  const rimRs = [0.82, 0.78, 0.9, 1, 1, 1, 1, 1, 0.9, 0.84];
  const ux = (x) => ((x + 60) / 118.8) * 0.955;
  const vOf = (cy) => 1 - cy / 512;

  const posT = [], uvT = [], idxT = [];
  const addT = (x, y, z, u, v) => { posT.push(x, y, z); uvT.push(u, v); return posT.length / 3 - 1; };
  const ring = [];
  for (let i = 0; i < S.length; i++) {
    const [x0, ry, rz, cy, cz, k] = S[i];
    const row = [];
    for (let j = 0; j <= N; j++) {
      const jj = j % N;
      const th = (90 + 36 * jj) * DEG;
      const f = 1 + k * Math.cos(2 * th);
      let m = 1 + meatAmp[i] * (meatW[jj] || 0);
      m *= 1 + (rnd() - 0.5) * (i < 3 ? 0.07 : 0.04);
      let x = x0, rs = 1;
      if (i === S.length - 1) { x += rimDx[jj]; rs = rimRs[jj]; }
      if (j === N) { // seam copy of j = 0: same position
        const p0 = row[0];
        row.push(addT(posT[p0 * 3], posT[p0 * 3 + 1], posT[p0 * 3 + 2], ux(x0), vOf(BODY_H)));
        continue;
      }
      row.push(addT(x, cy + ry * f * m * rs * Math.sin(th), cz + rz * f * m * rs * Math.cos(th), ux(x0), vOf((BODY_H * j) / N)));
    }
    ring.push(row);
  }
  for (let i = 0; i < S.length - 1; i++)
    for (let j = 0; j < N; j++) {
      const a = ring[i][j], b = ring[i][j + 1], c = ring[i + 1][j + 1], d = ring[i + 1][j];
      idxT.push(a, c, b, a, d, c);
    }
  // end faces use planar uv into two little patches of the texture
  const PS = 2.9, CAP = [400, 474], CRA = [470, 474];
  const planar = (vi, cy, cz, patch) => [
    (patch[0] + (posT[vi * 3 + 2] - cz) * PS) / 512,
    1 - (patch[1] - (posT[vi * 3 + 1] - cy) * PS) / 512,
  ];
  const endFace = (ringIdx, cx, cy, cz, patch, flip) => {
    const cv = addT(cx, cy, cz, 0, 0);
    const uvc = planar(cv, cy, cz, patch);
    uvT[cv * 2] = uvc[0]; uvT[cv * 2 + 1] = uvc[1];
    const dup = [];
    for (let j = 0; j < N; j++) {
      const p = ringIdx[j];
      const nv = addT(posT[p * 3], posT[p * 3 + 1], posT[p * 3 + 2], 0, 0);
      const t = planar(nv, cy, cz, patch);
      uvT[nv * 2] = t[0]; uvT[nv * 2 + 1] = t[1];
      dup.push(nv);
    }
    for (let j = 0; j < N; j++) {
      const p = dup[j], q = dup[(j + 1) % N];
      if (flip) idxT.push(cv, q, p); else idxT.push(cv, p, q);
    }
  };
  endFace(ring[0], -56.8, 10.5, 0.0, CAP, false);
  endFace(ring[S.length - 1], 50.5, 9.0, -0.2, CRA, true);

  // --------------------------------------------------------------- fibula
  const F = [
    [-43, 7.6, 5.0, 2.6],
    [-26, 3.6, 6.4, 2.0],
    [-2, 1.9, 6.4, 1.8],
    [22, 2.8, 6.3, 1.9],
    [46, 6.9, 5.4, 2.6],
  ];
  const NF = 5;
  const posF = [], uvF = [], idxF = [];
  const fring = [];
  for (let i = 0; i < F.length; i++) {
    const [x, fy, fz, r] = F[i];
    const row = [];
    for (let j = 0; j <= NF; j++) {
      const th = (90 + 72 * (j % NF)) * DEG;
      const rj = r * (1 + (rnd() - 0.5) * 0.12);
      posF.push(x, fy + rj * Math.sin(th), fz + rj * Math.cos(th));
      uvF.push(((x + 60) / 118.8) * 0.74, 1 - (442 + 66 * (j / NF)) / 512);
      row.push(posF.length / 3 - 1);
    }
    fring.push(row);
  }
  for (let i = 0; i < F.length - 1; i++)
    for (let j = 0; j < NF; j++) {
      const a = fring[i][j], b = fring[i][j + 1], c = fring[i + 1][j + 1], d = fring[i + 1][j];
      idxF.push(a, c, b, a, d, c);
    }

  // centre on the ground, middle at the origin, in metres
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const arr of [posT, posF])
    for (let i = 0; i < arr.length; i += 3)
      for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], arr[i + a]); mx[a] = Math.max(mx[a], arr[i + a]); }
  const off = [-(mn[0] + mx[0]) / 2, -mn[1], -(mn[2] + mx[2]) / 2];
  const bake = (arr) => { const o = new Float32Array(arr.length); for (let i = 0; i < arr.length; i += 3) for (let a = 0; a < 3; a++) o[i + a] = (arr[i + a] + off[a]) * 0.001; return o; };
  const mk = (p, uv, idx, seamRings) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(bake(p), 3));
    g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const nr = g.attributes.normal;
    for (const row of seamRings) {
      const a = row[0], b = row[row.length - 1];
      const n = new THREE.Vector3(nr.getX(a) + nr.getX(b), nr.getY(a) + nr.getY(b), nr.getZ(a) + nr.getZ(b)).normalize();
      nr.setXYZ(a, n.x, n.y, n.z); nr.setXYZ(b, n.x, n.y, n.z);
    }
    return g;
  };

  // -------------------------------------------------------------- texture
  const cv = typeof document !== "undefined" ? document.createElement("canvas") : new OffscreenCanvas(W, W);
  cv.width = cv.height = W;
  const g = cv.getContext("2d");
  const lin = (x0, stops) => { const gr = g.createLinearGradient(x0, 0, W, 0); stops.forEach(([t, c]) => gr.addColorStop(t, c)); return gr; };
  const dab = (x, y, r, col, a, wrap = true) => {
    const one = (yy) => {
      const gr = g.createRadialGradient(x, yy, 0, x, yy, r);
      gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr; g.fillRect(x - r, yy - r, 2 * r, 2 * r);
    };
    one(y);
    if (wrap && y - r < 0) one(y + BODY_H);
    if (wrap && y + r > BODY_H) one(y - BODY_H);
  };
  const ell = (x, y, w, h, col, a, rot = 0) => { g.fillStyle = `rgba(${col},${a})`; g.beginPath(); g.ellipse(x, y, w / 2, h / 2, rot, 0, 6.2832); g.fill(); };
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const crack = (x, y, len, dir, ymin, ymax) => {
    g.lineWidth = 1;
    let px = x, py = y;
    const pts = [[px, py]];
    for (let s = 0; s < len; s += 4) { px += dir * 4; py += (rnd() - 0.5) * 2.2; py = Math.min(ymax, Math.max(ymin, py)); pts.push([px, py]); }
    for (const [col, a, dy] of [["236,226,196", 0.28, 1], ["44,32,22", 0.7, 0]]) {
      g.strokeStyle = `rgba(${col},${a})`; g.beginPath();
      pts.forEach(([a1, b1], i) => (i ? g.lineTo(a1, b1 + dy) : g.moveTo(a1, b1 + dy)));
      g.stroke();
    }
  };

  // base colour, past fresh: yellowed at the ends, greyed along the shaft
  g.fillStyle = lin(0, [[0, "#84693c"], [0.12, "#98804e"], [0.3, "#a09070"], [0.6, "#a29674"], [0.85, "#a28b5a"], [1, "#8c7646"]]);
  g.fillRect(0, 0, W, W);
  g.save(); g.beginPath(); g.rect(0, 0, W, BODY_H); g.clip();
  const mot = ["120,100,70", "224,206,162", "162,150,124", "196,162,100", "108,86,54"];
  for (let k = 0; k < 340; k++) dab(rnd() * W, rnd() * BODY_H, rr(10, 46), pick(mot), rr(0.08, 0.18));
  for (let k = 0; k < 34; k++) dab(rr(60, 440), rnd() * BODY_H, rr(18, 44), pick(["130,92,44", "104,78,48", "150,108,48"]), rr(0.16, 0.28));
  // fine grain along the bone
  for (let k = 0; k < 5000; k++) {
    g.fillStyle = rnd() < 0.55 ? `rgba(70,58,42,${rr(0.04, 0.13)})` : `rgba(235,226,200,${rr(0.04, 0.13)})`;
    g.fillRect(rnd() * W, rnd() * BODY_H, rr(2, 9), 1 + (rnd() < 0.3 ? 1 : 0));
  }
  for (let k = 0; k < 4200; k++) { g.fillStyle = rnd() < 0.5 ? `rgba(60,48,34,${rr(0.15, 0.4)})` : `rgba(230,220,190,${rr(0.15, 0.4)})`; g.fillRect(rnd() * W, rnd() * BODY_H, rr(1, 2.2), rr(1, 2)); }
  for (let k = 0; k < 160; k++) ell(rnd() * 489, rnd() * BODY_H, rr(1.5, 3.5), rr(1.2, 2.5), "62,48,34", rr(0.4, 0.7));
  // stains: yellow staining on the knuckle ends
  for (let k = 0; k < 60; k++) dab(rr(0, 70), rnd() * BODY_H, rr(14, 34), "196,148,72", 0.22);
  for (let k = 0; k < 40; k++) dab(rr(400, 489), rnd() * BODY_H, rr(10, 28), "192,148,74", 0.2);

  // dried meat and gristle on the big knuckle, thickest on the front-upper side
  const meatCols = ["104,50,28", "126,64,34", "80,38,22", "148,84,40", "60,30,18", "116,46,30"];
  for (let k = 0; k < 1400; k++) {
    const yy = 344 + gauss() * 64;
    const px = 175 * Math.pow(rnd(), 1.5);
    if (px > 195 * (1 - Math.abs(yy - 344) / 130)) continue;
    ell(px, yy, rr(10, 42), rr(2.5, 7), pick(meatCols), rr(0.5, 0.85), (rnd() - 0.5) * 0.25);
  }
  for (let k = 0; k < 22; k++) dab(rr(0, 70), rnd() * BODY_H, rr(10, 22), pick(meatCols), 0.45);
  for (let k = 0; k < 150; k++) ell(rr(0, 150), 344 + gauss() * 55, rr(4, 14), rr(1.5, 3), "160,104,62", rr(0.2, 0.4));
  for (let k = 0; k < 120; k++) ell(rr(0, 90), rnd() * BODY_H, rr(3, 9), rr(2, 4), "196,168,100", rr(0.3, 0.55));
  for (let k = 0; k < 60; k++) dab(rr(0, 180), 344 + gauss() * 60, rr(6, 14), "30,18,12", 0.3);
  // gristle band where the knuckle meets the shaft
  for (let k = 0; k < 60; k++) dab(rr(30, 80), rnd() * BODY_H, rr(8, 18), "180,128,62", 0.26);

  // mould, in clusters where it is damp: by the meat and where it lay
  const mould = ["226,224,208", "216,214,196", "200,202,184", "150,160,136", "138,150,126", "120,140,122", "88,124,116", "28,26,22"];
  const clusters = [[40, 320, 30], [74, 366, 34], [112, 330, 28], [30, 394, 22], [132, 374, 26], [20, 288, 22],
    [200, 224, 30], [330, 206, 36], [430, 228, 30], [95, 214, 30], [270, 236, 26], [150, 200, 24], [380, 250, 26],
    [440, 40, 26], [470, 410, 24], [250, 60, 18]];
  for (const [cx0, cy0, sp] of clusters) {
    const n = Math.floor(rr(40, 90));
    for (let k = 0; k < n; k++) {
      const x = cx0 + gauss() * sp * 1.2, y = cy0 + gauss() * sp * 0.8;
      if (x < 0 || x > 489) continue;
      dab(x, y, rr(2.5, 7), pick(mould), rr(0.25, 0.6));
    }
    // a bloom: a pale rim around a soft core
    dab(cx0, cy0, sp * 0.55, "214,214,196", 0.18);
  }

  // drying: cracks at both knuckle ends and along the shaft
  for (let k = 0; k < 14; k++) crack(rr(0, 40), rr(8, 420), rr(25, 90), 1, 2, BODY_H - 2);
  for (let k = 0; k < 9; k++) crack(rr(450, 489), rr(8, 420), rr(25, 90), -1, 2, BODY_H - 2);
  for (let k = 0; k < 5; k++) crack(rr(130, 330), rr(20, 410), rr(70, 150), rnd() < 0.5 ? 1 : -1, 2, BODY_H - 2);
  for (let k = 0; k < 24; k++) { const x = rr(10, 480), y = rr(5, 420); g.strokeStyle = "rgba(50,38,26,.4)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-2, 2), y + rr(4, 14)); g.stroke(); }

  // dirt: grit and dust on the underside, a dark wet line where it lay
  for (let k = 0; k < 70; k++) dab(rnd() * 489, 215 + gauss() * 55, rr(8, 26), "112,94,68", 0.14);
  for (let x = 6; x < 489; x += 3) dab(x, 215 + Math.sin(x * 0.05) * 5 + gauss() * 5, rr(8, 14), "38,28,20", 0.2);
  dab(60, 215, 44, "40,30,22", 0.3); dab(430, 215, 40, "40,30,22", 0.26);
  const grit = ["75,59,43", "122,106,80", "43,36,28", "160,140,105", "92,76,56"];
  for (let k = 0; k < 1500; k++) { const y = 215 + gauss() * 62; ell(rnd() * 489, y, rr(1, 3.2), rr(1, 2.6), pick(grit), rr(0.55, 0.9)); }
  for (let k = 0; k < 40; k++) dab(rnd() * 489, rr(0, 40), rr(8, 18), "110,94,70", 0.08);

  for (let k = 0; k < 26; k++) dab(rnd() * 489, rnd() * BODY_H, rr(8, 22), "48,36,26", rr(0.16, 0.3));
  for (let k = 0; k < 700; k++) ell(rnd() * 489, rnd() * BODY_H, rr(1, 2.6), rr(1, 2.2), pick(grit), rr(0.4, 0.8));
  for (let k = 0; k < 40; k++) dab(rnd() * 489, rnd() * BODY_H, rr(3, 9), "120,126,106", rr(0.1, 0.2));
  // gnawing: tooth tracks and pits round the bitten end and the knuckle
  const gnaw = (x, y) => {
    const n = 2 + Math.floor(rnd() * 3), len = rr(8, 24), ang = (rnd() - 0.5) * 1.4;
    for (let q = 0; q < n; q++) {
      const ox = Math.sin(ang) * q * 3.2, oy = Math.cos(ang) * q * 3.2;
      g.lineWidth = 1;
      g.strokeStyle = "rgba(58,44,30,.62)"; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(ang) * len, y + oy + Math.sin(ang) * len); g.stroke();
      g.strokeStyle = "rgba(226,214,184,.38)"; g.beginPath(); g.moveTo(x + ox, y + oy + 1); g.lineTo(x + ox + Math.cos(ang) * len, y + oy + 1 + Math.sin(ang) * len); g.stroke();
    }
  };
  for (let k = 0; k < 9; k++) gnaw(rr(370, 470), pick([rr(0, 110), rr(360, 428)]));
  for (let k = 0; k < 8; k++) gnaw(rr(190, 340), rr(10, 420));
  for (let k = 0; k < 6; k++) gnaw(rr(10, 100), rr(20, 280));
  for (let k = 0; k < 40; k++) {
    const x = rr(350, 485), y = pick([rr(0, 120), rr(350, 430)]);
    ell(x, y + 1, 4, 3, "226,214,184", 0.35); ell(x, y, 3.4, 2.6, "50,36,24", 0.8);
  }
  // ---- age pass (added after a check): no thumbnail-sized patch is one flat colour
  const hy = () => (rnd() < 0.8 ? rr(250, 430) : rr(0, 80)); // the front-upper side that shows
  const tone = ["126,118,98", "172,136,70", "152,136,102", "218,196,138", "112,98,74", "140,108,54", "82,58,34", "228,208,160"];
  for (let k = 0; k < 240; k++) dab(rr(50, 450), hy(), rr(10, 38), pick(tone), rr(0.16, 0.34));
  for (let k = 0; k < 36; k++) dab(rr(0, 150), rnd() * BODY_H, rr(14, 36), pick(["140,90,36", "116,70,30", "164,112,46"]), rr(0.2, 0.34));
  for (let k = 0; k < 34; k++) dab(rr(380, 489), rnd() * BODY_H, rr(12, 30), pick(["140,94,38", "124,84,38", "106,70,32"]), rr(0.2, 0.34));
  // greasy sheen patches and darker dried edges
  for (let k = 0; k < 24; k++) dab(rr(40, 460), hy(), rr(6, 16), "96,56,24", rr(0.24, 0.4));
  // more strings and scraps of dried meat and gristle along the shaft and neck
  for (let k = 0; k < 60; k++) ell(rr(30, 330), hy(), rr(18, 60), rr(1.5, 3.2), pick(meatCols), rr(0.3, 0.6), (rnd() - 0.5) * 0.12);
  for (let k = 0; k < 22; k++) ell(rr(150, 480), hy(), rr(8, 26), rr(2, 4.2), pick(meatCols), rr(0.4, 0.7), (rnd() - 0.5) * 0.3);
  for (let k = 0; k < 70; k++) ell(rr(30, 480), hy(), rr(3, 9), rr(2, 4), "196,168,100", rr(0.35, 0.6));
  for (let k = 0; k < 24; k++) dab(rr(180, 489), hy(), rr(5, 12), "40,28,18", rr(0.35, 0.55));
  // grime packed into the hollows: the necks behind both knuckles and the lower flanks
  for (let k = 0; k < 50; k++) dab(rr(85, 190), rnd() * BODY_H, rr(8, 22), "38,28,20", rr(0.25, 0.45));
  for (let k = 0; k < 40; k++) dab(rr(330, 420), rnd() * BODY_H, rr(8, 20), "38,28,20", rr(0.25, 0.4));
  for (let k = 0; k < 500; k++) ell(pick([rr(80, 200), rr(330, 430)]), rnd() * BODY_H, rr(1, 3), rr(1, 2.6), pick(["34,26,18", "70,58,42", "28,22,16"]), rr(0.5, 0.85));
  for (const [cx0, cy0, sp] of [[230, 330, 40], [330, 300, 36], [150, 385, 34], [420, 360, 30], [60, 40, 26], [280, 410, 30], [380, 40, 24]]) {
    for (let k = 0; k < 60; k++) { const x = cx0 + gauss() * sp * 1.2, y = cy0 + gauss() * sp * 0.7; if (x > 0 && x < 489) dab(x, y, rr(2.5, 7), pick(mould), rr(0.3, 0.65)); }
  }
  // a wider darker band where it lay, reaching up the visible flank
  for (let x = 4; x < 489; x += 3) dab(x, 238 + Math.sin(x * 0.04) * 7 + gauss() * 8, rr(12, 22), "34,26,18", 0.26);
  for (let x = 4; x < 489; x += 5) dab(x, 270 + gauss() * 12, rr(8, 16), "52,40,28", 0.2);
  // fine cracks and gnaw tracks on the visible side too
  for (let k = 0; k < 26; k++) crack(rr(30, 440), hy(), rr(18, 70), rnd() < 0.5 ? 1 : -1, 2, BODY_H - 2);
  for (let k = 0; k < 40; k++) { const x = rr(20, 480), y = hy(); g.strokeStyle = "rgba(40,30,20,.5)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-3, 3), y + rr(5, 16)); g.stroke(); }
  for (let k = 0; k < 16; k++) gnaw(rr(150, 480), hy());
  for (let k = 0; k < 40; k++) { const x = rr(120, 485), y = hy(); ell(x, y + 1, 4, 3, "226,214,184", 0.35); ell(x, y, 3.6, 2.8, "46,32,22", 0.85); }
  g.restore();

  // fibula strip
  g.save(); g.beginPath(); g.rect(0, 436, 384, 76); g.clip();
  g.fillStyle = lin(0, [[0, "#86693c"], [0.15, "#9c8860"], [0.7, "#a09066"], [1, "#8c7444"]]);
  g.fillRect(0, 436, 384, 76);
  for (let k = 0; k < 140; k++) { const x = rnd() * 384, y = rr(442, 508), r = rr(5, 18); const gr = g.createRadialGradient(x, y, 0, x, y, r); const c = pick(mot); gr.addColorStop(0, `rgba(${c},.14)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let k = 0; k < 1600; k++) { g.fillStyle = rnd() < 0.5 ? `rgba(70,58,42,${rr(0.08, 0.25)})` : `rgba(235,226,200,${rr(0.08, 0.25)})`; g.fillRect(rnd() * 384, rr(440, 510), rr(3, 14), 1); }
  for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(${pick(grit)},${rr(0.5, 0.9)})`; g.fillRect(rnd() * 384, 475 + gauss() * 14, rr(1, 2.6), rr(1, 2)); }
  for (let x = 4; x < 384; x += 4) { const gr = g.createRadialGradient(x, 475, 0, x, 475, 9); gr.addColorStop(0, "rgba(38,28,20,.3)"); gr.addColorStop(1, "rgba(38,28,20,0)"); g.fillStyle = gr; g.fillRect(x - 9, 466, 18, 18); }
  for (const [x0, w] of [[0, 70], [315, 69]]) for (let k = 0; k < 60; k++) { const x = x0 + rnd() * w, y = rr(442, 508), r = rr(6, 14); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(96,62,36,.32)"); gr.addColorStop(1, "rgba(96,62,36,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let k = 0; k < 90; k++) { const x = rr(10, 380), y = rr(442, 508), r = rr(1.2, 3.4); const c = pick(mould); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${c},${rr(0.4, 0.8)})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let k = 0; k < 6; k++) crack(rr(0, 330), rr(446, 504), rr(20, 60), 1, 440, 510);
  for (let k = 0; k < 70; k++) { const x = rnd() * 384, y = rr(442, 508), r = rr(5, 14); const c = pick(["110,66,30", "140,92,38", "176,124,50", "84,54,30"]); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${c},.35)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${pick(meatCols)},.6)`; g.fillRect(rnd() * 100, rr(442, 508), rr(6, 22), rr(1.5, 3)); }
  g.restore();

  // end-face patches: gristle on the big knuckle, marrow in the gnawed one
  const disc = (c, r, fn) => { g.save(); g.beginPath(); g.arc(c[0], c[1], r, 0, 6.2832); g.clip(); fn(); g.restore(); };
  disc(CAP, 34, () => {
    g.fillStyle = "#a47c42"; g.fillRect(CAP[0] - 34, CAP[1] - 34, 68, 68);
    for (let k = 0; k < 90; k++) { const a = rnd() * 6.28, r = rnd() * 32; dab(CAP[0] + Math.cos(a) * r, CAP[1] + Math.sin(a) * r, rr(3, 9), pick(["70,44,26", "184,150,92", "110,76,44", "206,184,130"]), rr(0.25, 0.5), false); }
    g.fillStyle = "rgba(40,26,16,.65)"; g.fillRect(CAP[0] - 1.5, CAP[1] - 34, 3, 68);
    for (let k = 0; k < 10; k++) { const a = rnd() * 6.28; g.strokeStyle = "rgba(44,30,20,.6)"; g.beginPath(); g.moveTo(CAP[0] + Math.cos(a) * 8, CAP[1] + Math.sin(a) * 8); g.lineTo(CAP[0] + Math.cos(a) * 30, CAP[1] + Math.sin(a) * 30); g.stroke(); }
    for (let k = 0; k < 40; k++) ell(CAP[0] + gauss() * 20, CAP[1] + gauss() * 20, rr(1, 2.5), rr(1, 2.5), "30,20,12", 0.7);
    for (let k = 0; k < 60; k++) ell(CAP[0] + gauss() * 24, CAP[1] + gauss() * 24, rr(1, 3), rr(1, 3), pick(["34,26,18", "90,76,56"]), 0.7);
    for (let k = 0; k < 8; k++) dab(CAP[0] + gauss() * 18, CAP[1] + gauss() * 18, rr(2, 4), "210,208,190", 0.6, false);
  });
  disc(CRA, 34, () => {
    const gr = g.createRadialGradient(CRA[0], CRA[1], 0, CRA[0], CRA[1], 34);
    gr.addColorStop(0, "#1c120a"); gr.addColorStop(0.3, "#2a1c10"); gr.addColorStop(0.52, "#4a3626"); gr.addColorStop(0.66, "#a39478"); gr.addColorStop(1, "#b4a688");
    g.fillStyle = gr; g.fillRect(CRA[0] - 34, CRA[1] - 34, 68, 68);
    for (let k = 0; k < 220; k++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 21; ell(CRA[0] + Math.cos(a) * r, CRA[1] + Math.sin(a) * r, rr(1.5, 4), rr(1.5, 3.5), pick(["96,74,50", "18,12,8", "128,100,70", "60,44,30"]), rr(0.4, 0.75)); }
    for (let k = 0; k < 100; k++) { const a = rnd() * 6.28, r = 17 + rnd() * 17; ell(CRA[0] + Math.cos(a) * r, CRA[1] + Math.sin(a) * r, rr(1, 3), rr(1, 3), pick(["70,56,40", "200,190,164", "130,114,86"]), rr(0.3, 0.6)); }
    for (let k = 0; k < 12; k++) dab(CRA[0] + gauss() * 14, CRA[1] + gauss() * 14, rr(2, 4.5), pick(["220,220,204", "150,160,136"]), 0.5, false);
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, metalness: 0 });

  const group = new THREE.Group();
  group.name = "chicken bone";
  const tibia = new THREE.Mesh(mk(posT, uvT, idxT, ring), mat);
  tibia.name = "shaft";
  const fib = new THREE.Mesh(mk(posF, uvF, idxF, fring), mat);
  fib.name = "thin bone";
  group.add(tibia, fib);
  return group;
}
