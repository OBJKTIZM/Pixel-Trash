import * as THREE from "three";

// A damp, sagging cube tissue box, one corner crushed, one tissue sticking up.
export default function make() {
  const H = 0.124;        // box height (sagged a little from 130 mm)
  const h = 0.0565;       // half width at the base
  const PADY = 0.108;     // top of the tissue stack
  const S = 512;

  // ---------- texture atlas (512 x 512) ----------
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");

  const RECT = {
    front: { x: 0, y: 0, w: 226, h: 256 },
    back: { x: 226, y: 0, w: 226, h: 256 },
    right: { x: 0, y: 256, w: 113, h: 128 },
    left: { x: 113, y: 256, w: 113, h: 128 },
    top: { x: 226, y: 256, w: 128, h: 128 },
    kraft: { x: 0, y: 384, w: 64, h: 64 },
    cavity: { x: 64, y: 384, w: 64, h: 64 },
    tissue: { x: 128, y: 384, w: 128, h: 128 },
  };
  const TEAL = "#5f8f96", TEAL2 = "#74a3a8", CREAM = "#e9e0c8";

  const tide = (s) => 0.3 + 0.05 * Math.sin(s * 6.28 * 3) + 0.03 * Math.sin(s * 6.28 * 7 + 1);

  const clip = (r) => { g.restore(); g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip(); };
  g.save();
  function pattern(r, ox) {
    clip(r);
    g.fillStyle = TEAL; g.fillRect(r.x, r.y, r.w, r.h);
    // soft cloud scallops
    g.fillStyle = TEAL2;
    const step = r.w / 4;
    for (let j = 0; j < 7; j++) for (let i = -1; i < 6; i++) {
      const cx = r.x + (i + (j % 2) * 0.5) * step * 0.8 + ox, cy = r.y + j * r.h / 6;
      g.beginPath(); g.arc(cx, cy, step * 0.42, 0, 6.3); g.fill();
    }
    g.fillStyle = "rgba(233,224,200,0.28)";
    for (let j = 0; j < 7; j++) for (let i = -1; i < 6; i++) {
      const cx = r.x + (i + (j % 2) * 0.5) * step * 0.8 + ox, cy = r.y + j * r.h / 6;
      g.beginPath(); g.arc(cx, cy, step * 0.2, 0, 6.3); g.fill();
    }
  }
  function badge(r) {
    const cx = r.x + r.w / 2, cy = r.y + r.h * 0.42;
    g.fillStyle = CREAM;
    g.beginPath(); g.ellipse(cx, cy, r.w * 0.4, r.h * 0.26, 0, 0, 6.3); g.fill();
    g.strokeStyle = "#3f6c74"; g.lineWidth = 3;
    g.beginPath(); g.ellipse(cx, cy, r.w * 0.37, r.h * 0.235, 0, 0, 6.3); g.stroke();
    g.fillStyle = "#2f5b64"; g.textAlign = "center";
    g.font = "bold " + Math.round(r.w * 0.17) + "px Georgia, serif";
    g.fillText("WYNDLE", cx, cy + r.h * 0.015);
    g.font = Math.round(r.w * 0.065) + "px Arial, sans-serif";
    g.fillText("SOFT FACIAL TISSUE", cx, cy + r.h * 0.095);
    g.fillStyle = CREAM;
    g.font = "bold " + Math.round(r.w * 0.075) + "px Arial, sans-serif";
    g.fillText("2-PLY  ·  100 SHEETS", cx, r.y + r.h * 0.77);
  }
  function stains(r, face) {
    // tide mark: darker damp above a wavy line, wet toward the base
    for (let px = 0; px < r.w; px += 2) {
      const s = (face + px / r.w) / 4;
      const y0 = r.y + r.h * (1 - tide(s));
      const grd = g.createLinearGradient(0, y0, 0, r.y + r.h);
      grd.addColorStop(0, "rgba(70,48,22,0.38)");
      grd.addColorStop(0.15, "rgba(88,64,34,0.3)");
      grd.addColorStop(1, "rgba(60,44,28,0.45)");
      g.fillStyle = grd; g.fillRect(r.x + px, y0, 2, r.y + r.h - y0);
      g.fillStyle = "rgba(40,28,12,0.55)"; g.fillRect(r.x + px, y0 - 1, 2, 2);
    }
    // blotches and mould specks
    for (let i = 0; i < 16; i++) {
      const bx = r.x + rnd() * r.w, by = r.y + r.h * (0.45 + rnd() * 0.55), br = 2 + rnd() * 8;
      g.fillStyle = rnd() > 0.5 ? "rgba(30,38,26,0.35)" : "rgba(95,75,40,0.3)";
      g.beginPath(); g.arc(bx, by, br, 0, 6.3); g.fill();
    }
    // general fade and grime
    g.fillStyle = "rgba(200,190,160,0.14)"; g.fillRect(r.x, r.y, r.w, r.h * 0.5);
    // scuffed edges
    g.fillStyle = "rgba(210,200,170,0.5)";
    for (let i = 0; i < 12; i++) g.fillRect(r.x + rnd() * r.w, r.y + (rnd() < 0.5 ? 0 : r.h - 3), 8 + rnd() * 14, 2);
  }
  function pad(r) { // bleed the edge colours outward so seams stay clean
    g.drawImage(cv, r.x, r.y, r.w, 1, r.x, r.y - 3, r.w, 3);
    g.drawImage(cv, r.x, r.y + r.h - 1, r.w, 1, r.x, r.y + r.h, r.w, 3);
  }

  g.fillStyle = "#777"; g.fillRect(0, 0, S, S);
  // front
  pattern(RECT.front, 0); badge(RECT.front); stains(RECT.front, 0);
  // back
  pattern(RECT.back, 11);
  g.fillStyle = CREAM; g.textAlign = "center";
  g.font = "bold 22px Georgia, serif"; g.fillText("WYNDLE", RECT.back.x + 113, RECT.back.y + 55);
  g.font = "13px Arial, sans-serif";
  ["Soft, strong and gentle", "on tender noses.", "Pull one sheet at a time.", "Keep dry. Made for the home."]
    .forEach((t, i) => g.fillText(t, RECT.back.x + 113, RECT.back.y + 82 + i * 18));
  g.fillRect(RECT.back.x + 40, RECT.back.y + 170, 146, 3);
  g.font = "bold 14px Arial, sans-serif"; g.fillText("100 SHEETS  2-PLY", RECT.back.x + 113, RECT.back.y + 192);
  stains(RECT.back, 2);
  // sides
  pattern(RECT.right, 4); g.save(); g.fillStyle = CREAM; g.textAlign = "center"; g.font = "bold 17px Georgia, serif";
  g.fillText("WYNDLE", RECT.right.x + 56, RECT.right.y + 60); g.restore(); stains(RECT.right, 1);
  pattern(RECT.left, 20); g.save(); g.fillStyle = CREAM; g.textAlign = "center"; g.font = "bold 17px Georgia, serif";
  g.fillText("WYNDLE", RECT.left.x + 56, RECT.left.y + 60); g.restore(); stains(RECT.left, 3);
  // top
  const T = RECT.top;
  pattern(T, 2);
  g.fillStyle = CREAM; g.textAlign = "center"; g.font = "bold 11px Arial, sans-serif";
  g.fillText("PULL TISSUE UP", T.x + 64, T.y + 112);
  g.fillStyle = "rgba(200,190,160,0.14)"; g.fillRect(T.x, T.y, T.w, T.h);
  // damp ring and a big blotch near the crushed corner (front left, lower left of the square)
  const bl = g.createRadialGradient(T.x + 10, T.y + 118, 2, T.x + 10, T.y + 118, 52);
  bl.addColorStop(0, "rgba(60,40,20,0.7)"); bl.addColorStop(1, "rgba(60,40,20,0)");
  g.fillStyle = bl; g.fillRect(T.x, T.y, T.w, T.h);
  for (let i = 0; i < 18; i++) {
    g.fillStyle = "rgba(60,50,30,0.25)";
    g.beginPath(); g.arc(T.x + rnd() * T.w, T.y + rnd() * T.h, 1 + rnd() * 4, 0, 6.3); g.fill();
  }
  // patches
  g.restore(); g.save();
  g.fillStyle = "#9a7a52"; g.fillRect(RECT.kraft.x, RECT.kraft.y, 64, 64);
  g.fillStyle = "#4a4236"; g.fillRect(RECT.cavity.x, RECT.cavity.y, 64, 64);
  const t = RECT.tissue;
  g.fillStyle = "#f1ecde"; g.fillRect(t.x, t.y, t.w, t.h);
  for (let i = 0; i < 30; i++) {
    g.strokeStyle = i % 2 ? "rgba(150,135,100,0.28)" : "rgba(255,255,250,0.5)"; g.lineWidth = 1 + rnd() * 2;
    g.beginPath(); const yy = t.y + rnd() * t.h; g.moveTo(t.x, yy);
    g.bezierCurveTo(t.x + 40, yy + rnd() * 24 - 12, t.x + 90, yy + rnd() * 24 - 12, t.x + t.w, yy + rnd() * 16 - 8); g.stroke();
  }
  g.fillStyle = "rgba(140,110,60,0.22)"; g.fillRect(t.x, t.y, t.w, 30);
  g.restore();
  Object.values(RECT).forEach(pad);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // ---------- geometry helpers ----------
  const P = [], UV = [];
  const out = new THREE.Vector3();
  const uvIn = (r, fx, fy) => [(r.x + 2 + fx * (r.w - 4)) / S, 1 - (r.y + 2 + (1 - fy) * (r.h - 4)) / S];
  const tri = (a, b, c, ua, ub, uc) => {
    P.push(...a, ...b, ...c); UV.push(...ua, ...ub, ...uc);
  };
  const quad = (p00, p10, p11, p01, u00, u10, u11, u01) => {
    tri(p00, p10, p11, u00, u10, u11); tri(p00, p11, p01, u00, u11, u01);
  };

  const corners = [[-h, h], [h, h], [h, -h], [-h, -h]]; // FL FR BR BL (counter-clockwise from above)
  const faceRects = [RECT.front, RECT.right, RECT.back, RECT.left];
  const faceN = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const crushC = [-h, H, h];
  const rows = [0, 0.044, 0.088, H];

  // a point on the shell: face f, along u (0..1), height y -> bowed, sagged, crushed
  function shell(f, u, y) {
    const A = corners[f], B = corners[(f + 1) % 4], n = faceN[f];
    let x = A[0] + (B[0] - A[0]) * u, z = A[1] + (B[1] - A[1]) * u;
    const s = y / H, sn = Math.sin(Math.PI * u);
    const bow = 0.0022 * (1 - 2.6 * s) * sn;
    x += n[0] * bow; z += n[1] * bow;
    y -= 0.0045 * sn * s * s;
    // crushed top corner: pushed in and down
    const dx = x - crushC[0], dy = y - crushC[1], dz = z - crushC[2];
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const w = Math.pow(Math.max(0, 1 - d / 0.07), 1.4);
    x += 0.016 * w; z -= 0.016 * w; y -= 0.032 * w;
    return [x, y, z];
  }

  // side walls: 3 columns x 3 rows per face
  for (let f = 0; f < 4; f++) {
    const r = faceRects[f];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const u0 = i / 3, u1 = (i + 1) / 3, y0 = rows[j], y1 = rows[j + 1];
      quad(shell(f, u0, y0), shell(f, u1, y0), shell(f, u1, y1), shell(f, u0, y1),
        uvIn(r, u0, y0 / H), uvIn(r, u1, y0 / H), uvIn(r, u1, y1 / H), uvIn(r, u0, y1 / H));
    }
  }
  // outer rings (12 points) at the top and the base
  const ringTop = [], ringBase = [];
  for (let f = 0; f < 4; f++) for (let m = 0; m < 3; m++) {
    ringTop.push(shell(f, m / 3, H)); ringBase.push(shell(f, m / 3, 0));
  }
  // base
  const kc = RECT.kraft, kuv = [(kc.x + 32) / S, 1 - (kc.y + 32) / S];
  const bc = [0, 0, 0];
  for (let k = 0; k < 12; k++) tri(bc, ringBase[(k + 1) % 12], ringBase[k], kuv, kuv, kuv);

  // top: outer edge -> dished middle ring -> oval opening
  const OA = 0.0415, OB = 0.0185;
  const ring = (cx, cy, a, b, k, y) => {
    const o = ringTop[k]; const th = Math.atan2(-o[2], o[0]);
    return [cx + a * Math.cos(th), y, cy - b * Math.sin(th)];
  };
  const topUV = (p) => uvIn(T, (p[0] + h) / (2 * h), (p[2] + h) / (2 * h) * -1 + 1);
  const mid = [], inn = [], low = [];
  for (let k = 0; k < 12; k++) {
    const o = ringTop[k], i0 = ring(0, 0, OA, OB, k, H - 0.0095);
    inn.push(i0);
    mid.push([(o[0] + i0[0]) / 2, (o[1] + i0[1]) / 2 - 0.0025, (o[2] + i0[2]) / 2]);
    low.push(ring(0, 0, OA * 0.93, OB * 0.9, k, PADY));
  }
  const strip = (A, B) => {
    for (let k = 0; k < 12; k++) {
      const k1 = (k + 1) % 12;
      tri(A[k], A[k1], B[k1], topUV(A[k]), topUV(A[k1]), topUV(B[k1]));
      tri(A[k], B[k1], B[k], topUV(A[k]), topUV(B[k1]), topUV(B[k]));
    }
  };
  strip(ringTop, mid); strip(mid, inn);
  // inside wall of the opening and the stack of tissue below
  const cc = [0.0, 0.0, 0.0].map((_, i) => 0), cuv = [(RECT.cavity.x + 32) / S, 1 - (RECT.cavity.y + 32) / S];
  for (let k = 0; k < 12; k++) {
    const k1 = (k + 1) % 12;
    tri(inn[k], low[k1], low[k], cuv, cuv, cuv);
    tri(inn[k], inn[k1], low[k1], cuv, cuv, cuv);
  }
  const tc = RECT.tissue;
  const tuv = (x, z) => [(tc.x + 4 + ((x + 0.045) / 0.09) * (tc.w - 8)) / S, 1 - (tc.y + 4 + ((z + 0.02) / 0.04) * (tc.h - 8)) / S];
  for (let k = 0; k < 12; k++) {
    const k1 = (k + 1) % 12;
    tri([0, PADY - 0.001, 0], low[k], low[k1], tuv(0, 0), tuv(low[k][0], low[k][2]), tuv(low[k1][0], low[k1][2]));
  }

  const boxGeo = new THREE.BufferGeometry();
  boxGeo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  boxGeo.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2));
  boxGeo.computeVertexNormals();

  const boxMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0 });
  const group = new THREE.Group();
  group.add(new THREE.Mesh(boxGeo, boxMat));

  // ---------- the tissues sticking up ----------
  function sheet(yaw, cx, cz, hgt, wid, lean, phase) {
    const pts = [], uv = [];
    const rowsT = [0, 0.4, 0.75, 1];
    const NX = 3, NY = 3;
    const grid = [];
    for (let j = 0; j <= NY; j++) {
      const t = rowsT[j]; grid.push([]);
      for (let i = 0; i <= NX; i++) {
        const fx = i / NX - 0.5, wv = wid * (0.9 + 0.35 * t);
        let x = fx * wv, y = hgt * t;
        let z = 0.0045 * Math.sin(fx * 7 + phase) * (0.4 + t) + lean * t * t;
        if (j === NY) y -= 0.006 * Math.abs(Math.sin(fx * 9 + phase)); // ragged, drooping top
        const c = Math.cos(yaw), s = Math.sin(yaw);
        grid[j].push([cx + x * c + z * s, PADY - 0.002 + y, cz - x * s + z * c]);
      }
    }
    const uvf = (i, j) => [(tc.x + 6 + (i / NX) * (tc.w - 12)) / S, 1 - (tc.y + 6 + (j / NY) * (tc.h - 12)) / S];
    const p = [], q = [];
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      p.push(...grid[j][i], ...grid[j][i + 1], ...grid[j + 1][i + 1], ...grid[j][i], ...grid[j + 1][i + 1], ...grid[j + 1][i]);
      q.push(...uvf(i, j), ...uvf(i + 1, j), ...uvf(i + 1, j + 1), ...uvf(i, j), ...uvf(i + 1, j + 1), ...uvf(i, j + 1));
    }
    return { p, q };
  }
  const sheets = [
    sheet(0.12, -0.004, 0.002, 0.034, 0.05, 0.012, 0.0),
    sheet(-0.55, 0.012, -0.004, 0.026, 0.04, -0.01, 2.0),
  ];
  const TP = [], TU = [];
  sheets.forEach((s) => { TP.push(...s.p); TU.push(...s.q); });
  const tGeo = new THREE.BufferGeometry();
  tGeo.setAttribute("position", new THREE.Float32BufferAttribute(TP, 3));
  tGeo.setAttribute("uv", new THREE.Float32BufferAttribute(TU, 2));
  tGeo.computeVertexNormals();
  const tMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  group.add(new THREE.Mesh(tGeo, tMat));

  return group;
}
