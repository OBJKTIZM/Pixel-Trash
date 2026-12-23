import * as THREE from "three";

// A janitor's wheeled mop bucket with a side-press wringer: lever snapped,
// one castor gone, resting tipped onto that corner.

const TS = 1024;

/* ---------------- shapes ---------------- */

// rounded oblong: n segments per corner, running back -> left end -> front -> right end
function ring(y, hx, hz, r, n, cx = 0) {
  const pts = [];
  const corners = [
    [-(hx - r), -(hz - r), 270],
    [-(hx - r), hz - r, 180],
    [hx - r, hz - r, 90],
    [hx - r, -(hz - r), 360],
  ];
  for (const [ox, oz, a0] of corners) {
    for (let i = 0; i <= n; i++) {
      const a = ((a0 - (90 * i) / n) * Math.PI) / 180;
      const nx = Math.cos(a), nz = Math.sin(a);
      pts.push({ x: cx + ox + nx * r, y, z: oz + nz * r, nx, nz });
    }
  }
  pts.push({ ...pts[0] });
  return pts;
}

function lengths(pts) {
  const s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  return s;
}

class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; }
  // v: [pos[3], normal[3] | null, [px, py] in canvas pixels]
  tri(a, b, c, facing) {
    const A = new THREE.Vector3(...a[0]), B = new THREE.Vector3(...b[0]), C = new THREE.Vector3(...c[0]);
    const f = B.clone().sub(A).cross(C.clone().sub(A));
    if (f.lengthSq() < 1e-14) return;
    const ref = facing ? new THREE.Vector3(...facing)
      : new THREE.Vector3(...a[1]).add(new THREE.Vector3(...b[1])).add(new THREE.Vector3(...c[1]));
    if (f.dot(ref) < 0) [b, c] = [c, b];
    f.normalize();
    if (f.dot(ref) < 0) f.negate();
    for (const v of [a, b, c]) {
      this.p.push(...v[0]);
      this.n.push(...(v[1] || f.toArray()));
      this.u.push(v[2][0] / TS, 1 - v[2][1] / TS);
    }
  }
  quad(a, b, c, d, facing) { this.tri(a, b, c, facing); this.tri(a, c, d, facing); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    return g;
  }
}

// A lofted profile. One path up the outside, over the rim and down the inside: the face
// is always to the right of the walk, so side stays +1.
// Each band has its own vertices, so folds stay hard and the round corners smooth.
function loft(b, rings, row0, row1, side) {
  const dist = [0];
  for (let k = 1; k < rings.length; k++) {
    const a = rings[k - 1][0], c = rings[k][0];
    dist.push(dist[k - 1] + Math.hypot((c.x - a.x) * a.nx + (c.z - a.z) * a.nz, c.y - a.y));
  }
  const total = dist[dist.length - 1];
  const ref = rings.reduce((m, r) => (lengths(r).at(-1) > lengths(m).at(-1) ? r : m));
  const s = lengths(ref), S = s.at(-1);
  const py = (k) => row0 + (row1 - row0) * (dist[k] / total);
  for (let k = 0; k < rings.length - 1; k++) {
    const A = rings[k], B = rings[k + 1];
    const nrm = (i) => {
      const p = A[i], q = B[i];
      const dr = (q.x - p.x) * p.nx + (q.z - p.z) * p.nz, dy = q.y - p.y;
      const l = Math.hypot(dr, dy) || 1;
      return [(p.nx * dy * side) / l, (-dr * side) / l, (p.nz * dy * side) / l];
    };
    for (let i = 0; i < A.length - 1; i++) {
      const v = (R, j, row) => [[R[j].x, R[j].y, R[j].z], nrm(j), [(s[j] / S) * TS, row]];
      b.quad(v(A, i, py(k)), v(A, i + 1, py(k)), v(B, i + 1, py(k + 1)), v(B, i, py(k + 1)));
    }
  }
  return { dist, total, py, s, S };
}

function cap(b, r, up, cx, cy, sx, sy) {
  const pts = r.slice(0, -1).filter((p, i, a) => i === 0 || Math.hypot(p.x - a[i - 1].x, p.z - a[i - 1].z) > 1e-5);
  const v = (p) => [[p.x, p.y, p.z], [0, up, 0], [cx + p.x * sx, cy + p.z * sy]];
  for (let i = 1; i < pts.length - 1; i++) b.tri(v(pts[0]), v(pts[i]), v(pts[i + 1]), [0, up, 0]);
}

// round prism between two points; returns the two rings
function tubeRings(p0, p1, r, sides, phase = 0) {
  const a = new THREE.Vector3(...p0), c = new THREE.Vector3(...p1);
  const d = c.clone().sub(a).normalize();
  const e1 = new THREE.Vector3(0, 0, 1).cross(d);
  if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0);
  e1.normalize();
  const e2 = d.clone().cross(e1);
  const R = [[], []], N = [];
  for (let i = 0; i <= sides; i++) {
    const t = phase + (i / sides) * Math.PI * 2;
    const n = e1.clone().multiplyScalar(Math.cos(t)).addScaledVector(e2, Math.sin(t));
    N.push(n.toArray());
    R[0].push(a.clone().addScaledVector(n, r).toArray());
    R[1].push(c.clone().addScaledVector(n, r).toArray());
  }
  return { R, N, d };
}

/* ---------------- paint ---------------- */

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paint(L) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TS;
  const g = cv.getContext("2d");
  const R = rng(41);
  const rand = (a, b) => a + (b - a) * R();

  const dab = (x, y, rx, ry, col, a) => {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${col},${a})`);
    gr.addColorStop(0.55, `rgba(${col},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  const region = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };
  const fill = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const uneven = (x, y, w, h, n, size) => {
    for (let i = 0; i < n; i++) {
      const dark = R() < 0.55;
      const px = x + R() * w, py = y + R() * h, rx = rand(0.5, 1.4) * size, ry = rand(0.4, 1.0) * size;
      for (const o of [-w, 0, w]) dab(px + o, py, rx, ry, dark ? "120,90,30" : "240,230,190", rand(0.04, 0.1));
    }
  };

  const YELLOW = "#bd9d42", GREY = "#777a76";
  const GRIME = "66,54,34", GRIME2 = "48,40,28";

  /* bucket outer: rows 0..340 (bottom edge at 340) */
  region(0, 0, TS, 342, () => {
    fill(0, 0, TS, 342, YELLOW);
    uneven(0, 0, TS, 340, 150, 75);
    // chalky fade on the upper part, brown-yellow age lower down
    const gr = g.createLinearGradient(0, 0, 0, 340);
    gr.addColorStop(0, "rgba(222,212,170,0.34)");
    gr.addColorStop(0.45, "rgba(222,212,170,0.04)");
    gr.addColorStop(1, "rgba(140,96,28,0.20)");
    fill(0, 0, TS, 340, gr);

    const Y = L.outerRow; // metres of height -> canvas row
    // lip: shadow beneath, soft highlight on its edge
    let y = Y(0.416);
    const sh = g.createLinearGradient(0, y, 0, y + 22);
    sh.addColorStop(0, "rgba(70,48,10,0.55)");
    sh.addColorStop(1, "rgba(70,48,10,0)");
    fill(0, y, TS, 22, sh);
    fill(0, Y(0.440), TS, 3, "rgba(250,238,190,0.45)");
    // moulded step below the lip
    y = Y(0.372);
    fill(0, y - 4, TS, 4, "rgba(250,236,180,0.42)");
    fill(0, y, TS, 5, "rgba(90,62,12,0.38)");
    fill(0, y + 5, TS, 4, "rgba(90,62,12,0.14)");

    // hand grip recess on the left end
    const gx = L.uEnd * TS, gy = Y(0.333);
    g.fillStyle = "rgba(84,58,14,0.62)";
    g.beginPath(); g.roundRect(gx - 46, gy - 13, 92, 26, 13); g.fill();
    dab(gx, gy - 7, 44, 9, "40,28,8", 0.5);
    g.strokeStyle = "rgba(250,236,180,0.45)"; g.lineWidth = 4;
    g.beginPath(); g.moveTo(gx - 34, gy + 15); g.lineTo(gx + 34, gy + 15); g.stroke();

    /* the warning panel, rubbed blank */
    const x0 = L.uFront(-0.16) * TS, x1 = L.uFront(0.015) * TS;
    const y0 = Y(0.318), y1 = Y(0.19);
    const w = x1 - x0, h = y1 - y0;
    // moulded seat around the label
    fill(x0 - 4, y0 - 4, w + 8, 3, "rgba(90,62,12,0.3)");
    fill(x0 - 4, y1 + 2, w + 8, 3, "rgba(252,240,190,0.38)");
    g.fillStyle = "rgb(190,182,152)";
    g.beginPath();
    g.moveTo(x0 + 6, y0); g.lineTo(x1 - 5, y0); g.quadraticCurveTo(x1, y0, x1, y0 + 6);
    g.lineTo(x1, y1 - 22); g.lineTo(x1 - 9, y1 - 14); g.lineTo(x1 - 13, y1 - 6); g.lineTo(x1 - 25, y1);
    g.lineTo(x0 + 6, y1); g.quadraticCurveTo(x0, y1, x0, y1 - 6);
    g.lineTo(x0, y0 + 6); g.quadraticCurveTo(x0, y0, x0 + 6, y0);
    g.fill();
    region(x0, y0, w, h, () => {
      // ghost of the header band and print
      fill(x0, y0, w, h * 0.24, "rgba(146,78,44,0.46)");
      for (let i = 0; i < 4; i++) fill(x0 + w * 0.42, y0 + h * (0.4 + i * 0.13), w * rand(0.3, 0.5), 5, "rgba(70,60,44,0.2)");
      // rubbed away
      for (let i = 0; i < 120; i++) {
        const cx = x0 + w * (0.68 + (R() - R()) * 0.45), cy = y0 + h * (0.55 + (R() - R()) * 0.55);
        dab(cx, cy, rand(5, 20), rand(2, 7), "198,190,158", rand(0.18, 0.42));
      }
      g.fillStyle = "rgba(62,52,36,0.4)";
      const tx = x0 + w * 0.21, ty = y0 + h * 0.36;
      g.beginPath(); g.moveTo(tx, ty - h * 0.04); g.lineTo(tx + h * 0.31, ty + h * 0.5); g.lineTo(tx - h * 0.31, ty + h * 0.5); g.closePath(); g.fill();
      fill(tx - 3.5, ty + h * 0.11, 7, h * 0.2, "rgb(196,188,158)");
      fill(tx - 3.5, ty + h * 0.36, 7, 7, "rgb(196,188,158)");
      for (let i = 0; i < 14; i++) dab(tx + rand(-6, 24), ty + h * rand(0.2, 0.55), rand(5, 12), rand(3, 6), "198,190,158", rand(0.2, 0.45));
      for (let i = 0; i < 40; i++) dab(x0 + R() * w, y0 + R() * h, rand(5, 14), rand(3, 9), "176,142,66", rand(0.15, 0.35));
      for (let i = 0; i < 50; i++) dab(x0 + R() * w, R() < 0.5 ? y0 : y1, rand(5, 16), rand(3, 7), "100,78,36", 0.22);
    });

    /* grime round the foot, ragged and soft */
    const base = Y(0.084);
    const foot = g.createLinearGradient(0, base, 0, Y(0.205));
    foot.addColorStop(0, `rgba(${GRIME},0.9)`);
    foot.addColorStop(0.45, `rgba(${GRIME},0.46)`);
    foot.addColorStop(1, `rgba(${GRIME},0)`);
    fill(0, Y(0.205), TS, base - Y(0.205) + 4, foot);
    // ragged upper edge: clumps higher at the corners, where splashes and castors are
    for (let i = 0; i < 2100; i++) {
      const x = R() * TS;
      let lift = 0.5;
      for (const c of L.uCorners) {
        const d = Math.min(Math.abs(x / TS - c), 1 - Math.abs(x / TS - c));
        lift += 0.9 * Math.exp(-((d / 0.035) ** 2));
      }
      lift *= 0.75 + 0.35 * Math.sin(x * 0.021 + 1.3) + 0.2 * Math.sin(x * 0.057);
      const up = Math.abs(R() - R()) * 90 * Math.max(0.3, lift);
      for (const o of [-TS, 0, TS]) dab(x + o, base - up, rand(3, 13), rand(3, 10), R() < 0.6 ? GRIME : GRIME2, rand(0.1, 0.26));
    }
    for (const c of L.uCorners) {
      for (let i = 0; i < 60; i++) dab(c * TS + (R() - R()) * 42, base - Math.abs(R() - R()) * 105, rand(5, 17), rand(5, 14), GRIME2, rand(0.1, 0.24));
    }
  });

  /* bucket inside: rows 344..560 (lip top at 344, floor at 560) */
  region(0, 342, TS, 220, () => {
    fill(0, 342, TS, 220, "#ae9040");
    uneven(0, 344, TS, 216, 80, 60);
    const I = L.innerRow;
    // lip top, chalky
    fill(0, 344, TS, I(0.4419) - 344 + 1, "rgba(226,216,172,0.34)");
    const sh = g.createLinearGradient(0, I(0.442), 0, 560);
    sh.addColorStop(0, "rgba(60,42,8,0.04)");
    sh.addColorStop(1, "rgba(60,42,8,0.24)");
    fill(0, I(0.442), TS, 560 - I(0.442), sh);
    // the scum line: a third of the way up
    const line = I(0.103 + (0.442 - 0.103) / 3);
    const under = g.createLinearGradient(0, line, 0, 560);
    under.addColorStop(0, "rgba(100,99,88,0.66)");
    under.addColorStop(0.3, "rgba(108,106,90,0.36)");
    under.addColorStop(1, "rgba(96,92,76,0.42)");
    fill(0, line + 2, TS, 560 - line, under);
    for (let i = 0; i < 1300; i++) {
      const x = R() * TS;
      const wob = 3 * Math.sin(x * 0.017) + 1.6 * Math.sin(x * 0.049 + 2);
      const y = line + wob + (R() - 0.3) * 9;
      for (const o of [-TS, 0, TS]) dab(x + o, y, rand(4, 13), rand(2, 6), R() < 0.7 ? "84,84,76" : "154,152,136", rand(0.14, 0.34));
    }
  });

  /* wringer outside: rows 564..800 */
  region(0, 562, TS, 240, () => {
    fill(0, 562, TS, 240, GREY);
    for (let i = 0; i < 90; i++) {
      dab(R() * TS, 564 + R() * 236, rand(30, 90), rand(20, 60), R() < 0.5 ? "60,60,54" : "190,192,182", rand(0.05, 0.11));
    }
    const W = L.wrRow;
    const top = W.upperTop, bot = W.upperBot;
    // flange edges
    fill(0, W.flTop, TS, 3, "rgba(225,228,220,0.4)");
    fill(0, W.flBot - 4, TS, 4, "rgba(30,30,28,0.35)");
    const s = g.createLinearGradient(0, bot - 14, 0, bot);
    s.addColorStop(0, "rgba(30,30,28,0)");
    s.addColorStop(1, "rgba(30,30,28,0.4)");
    fill(0, bot - 14, TS, 14, s);
    fill(0, top, TS, 3, "rgba(225,228,220,0.45)");
    fill(0, top + 11, TS, 4, "rgba(30,30,28,0.3)");
    fill(0, top + 15, TS, 3, "rgba(225,228,220,0.22)");
    // drain slots on the three outer faces and the basket below
    for (const [c, half] of L.wrFaces) {
      const n = half > 75 ? 6 : 4;
      for (let i = 0; i < n; i++) {
        const x = c * TS + ((i - (n - 1) / 2) * half * 1.55) / n;
        for (const [y0, y1] of [[top + (bot - top) * 0.34, top + (bot - top) * 0.8], [W.hopTop + 16, W.hopBot - 12]]) {
          fill(x - 3, y0 + 2, 11, y1 - y0, "rgba(228,230,222,0.36)");
          g.fillStyle = "rgba(30,31,29,0.82)";
          g.beginPath(); g.roundRect(x - 6, y0, 11, y1 - y0, 5.5); g.fill();
        }
      }
    }
  });

  /* wringer rim and inside: rows 804..900 */
  region(0, 802, TS, 100, () => {
    fill(0, 802, TS, 100, "#686b67");
    for (let i = 0; i < 50; i++) dab(R() * TS, 804 + R() * 96, rand(30, 80), rand(15, 40), R() < 0.5 ? "50,50,44" : "170,172,162", rand(0.06, 0.12));
    const r = L.wrIn;
    fill(0, 804, TS, r - 804, "rgba(215,218,208,0.24)");
    fill(0, r, TS, 3, "rgba(30,30,28,0.35)");
    const s = g.createLinearGradient(0, r, 0, 900);
    s.addColorStop(0, "rgba(20,20,18,0.05)");
    s.addColorStop(1, "rgba(20,20,18,0.45)");
    fill(0, r, TS, 900 - r, s);
    for (let x = 18; x < TS; x += 40) {
      fill(x - 3, r + 24, 11, 900 - r - 36, "rgba(210,212,204,0.3)");
      g.fillStyle = "rgba(24,25,23,0.82)";
      g.beginPath(); g.roundRect(x - 6, r + 22, 11, 900 - r - 36, 5.5); g.fill();
    }
  });

  /* small parts: rows 904..1024 */
  // bucket floor and underside (planar)
  region(0, 902, 200, 122, () => {
    fill(0, 902, 200, 122, "#8d7c48");
    uneven(0, 904, 200, 120, 20, 30);
    for (let i = 0; i < 160; i++) dab(R() * 200, 904 + R() * 120, rand(6, 22), rand(5, 16), R() < 0.6 ? "98,96,82" : GRIME, rand(0.08, 0.2));
  });
  // wheel face: tyre, hub, axle
  region(200, 902, 122, 122, () => {
    fill(200, 902, 122, 122, "#34332f");
    const c = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(260, 962, r, 0, 7); g.fill(); };
    c(38, "#22211f"); c(35, "#77776f"); c(30, "#6a6a63"); c(13, "#4a4943"); c(7, "#96958b");
    for (let i = 0; i < 110; i++) dab(260 + rand(-52, 52), 962 + rand(-20, 56), rand(4, 14), rand(4, 12), GRIME, rand(0.12, 0.3));
  });
  // tyre tread
  region(322, 902, 140, 122, () => {
    fill(322, 902, 140, 122, "#3a3934");
    for (let i = 0; i < 160; i++) dab(322 + R() * 140, 902 + R() * 120, rand(3, 14), rand(3, 10), R() < 0.55 ? "112,96,66" : "20,20,18", rand(0.15, 0.35));
  });
  // castor fork: dull zinc under grime
  region(462, 902, 100, 122, () => {
    fill(462, 902, 100, 122, "#77756a");
    for (let i = 0; i < 130; i++) dab(462 + R() * 100, 902 + R() * 120, rand(4, 18), rand(4, 14), R() < 0.7 ? GRIME : "170,168,152", rand(0.14, 0.34));
  });
  // lever steel
  region(562, 902, 250, 122, () => {
    fill(562, 902, 250, 122, "#5b5d5f");
    for (let i = 0; i < 90; i++) dab(562 + R() * 250, 902 + R() * 120, rand(12, 50), rand(3, 9), R() < 0.5 ? "40,38,32" : "150,152,150", rand(0.08, 0.18));
  });
  // snapped end: dull torn metal, dark bore
  fill(812, 902, 60, 60, "#a2a098");
  for (let i = 0; i < 40; i++) dab(812 + R() * 60, 902 + R() * 60, rand(3, 9), rand(3, 9), R() < 0.6 ? "92,70,46" : "60,60,56", 0.35);
  fill(812, 962, 60, 62, "#1d1c19");
  // press plate with holes
  region(874, 902, 150, 122, () => {
    fill(874, 902, 150, 122, "#70736f");
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
      const x = 892 + i * 23 + (j % 2) * 6, y = 922 + j * 27;
      g.fillStyle = "rgba(215,218,208,0.4)"; g.beginPath(); g.arc(x + 1, y + 2, 7, 0, 7); g.fill();
      g.fillStyle = "#262724"; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill();
    }
  });

  // fine grain everywhere, 2 px, a few percent
  const img = g.getImageData(0, 0, TS, TS), d = img.data, G = rng(7);
  for (let y = 0; y < TS; y += 2) {
    for (let x = 0; x < TS; x += 2) {
      const k = 1 + (G() - G()) * 0.085;
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
        const o = ((y + j) * TS + x + i) * 4;
        d[o] *= k; d[o + 1] *= k; d[o + 2] *= k;
      }
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------------- model ---------------- */

export default function make() {
  const bucketOuter = [
    ring(0.084, 0.212, 0.142, 0.046, 3),
    ring(0.102, 0.228, 0.157, 0.056, 3),
    ring(0.416, 0.261, 0.186, 0.064, 3),
    ring(0.418, 0.275, 0.200, 0.070, 3),
    ring(0.442, 0.275, 0.200, 0.070, 3),
  ];
  const bucketInner = [
    ring(0.442, 0.275, 0.200, 0.070, 3),
    ring(0.442, 0.256, 0.181, 0.058, 3),
    ring(0.103, 0.214, 0.144, 0.046, 3),
  ];

  const WX = 0.15; // wringer centre
  const w = (y, hx, hz, r) => ring(y, hx, hz, r, 1, WX);
  const wrOuter = [
    w(0.325, 0.080, 0.122, 0.026),
    w(0.443, 0.103, 0.162, 0.026),
    w(0.443, 0.135, 0.196, 0.032),
    w(0.474, 0.135, 0.196, 0.032),
    w(0.474, 0.116, 0.166, 0.024),
    w(0.620, 0.130, 0.180, 0.028),
  ];
  const wrInner = [
    w(0.620, 0.130, 0.180, 0.028),
    w(0.620, 0.110, 0.160, 0.020),
    w(0.455, 0.090, 0.136, 0.018),
  ];

  // texture layout, worked out from the shapes
  const layout = (rings, row0, row1) => {
    const d = [0];
    for (let k = 1; k < rings.length; k++) {
      const a = rings[k - 1][0], c = rings[k][0];
      d.push(d[k - 1] + Math.hypot((c.x - a.x) * a.nx + (c.z - a.z) * a.nz, c.y - a.y));
    }
    return { d, row: (k) => row0 + (row1 - row0) * (d[k] / d.at(-1)) };
  };
  const byHeight = (rings, L) => (y) => {
    for (let k = 1; k < rings.length; k++) {
      const a = rings[k - 1][0].y, c = rings[k][0].y;
      if (a !== c && (y - a) * (y - c) <= 0) return L.row(k - 1) + (L.row(k) - L.row(k - 1)) * ((y - a) / (c - a));
    }
    return L.row(y > rings[0][0].y ? rings.length - 1 : 0);
  };
  const LO = layout(bucketOuter, 340, 2), LI = layout(bucketInner, 344, 560);
  const LW = layout(wrOuter, 800, 564), LWI = layout(wrInner, 804, 900);

  const ref = bucketOuter[4], s = lengths(ref), S = s.at(-1);
  // indices: 0-3 back-left, 4-7 front-left, 8-11 front-right, 12-15 back-right, 16 = 0
  const uFront = (x) => (s[7] + (x - ref[7].x)) / S;
  const wref = wrOuter[2], ws = lengths(wref), WS = ws.at(-1);
  // 8-point ring: edges 1-2 left, 3-4 front, 5-6 right, 7-8 back
  const face = (i) => [(ws[i] + ws[i + 1]) / 2 / WS, ((ws[i + 1] - ws[i]) / WS) * TS / 2];

  const tex = paint({
    outerRow: byHeight(bucketOuter, LO),
    innerRow: byHeight(bucketInner, LI),
    uFront,
    uEnd: (s[3] + s[4]) / 2 / S,
    uCorners: [(s[1] + s[2]) / 2 / S, (s[5] + s[6]) / 2 / S, (s[9] + s[10]) / 2 / S, (s[13] + s[14]) / 2 / S],
    wrRow: { hopBot: LW.row(0), hopTop: LW.row(1), flBot: LW.row(2), flTop: LW.row(3), upperBot: LW.row(4), upperTop: LW.row(5) },
    wrFaces: [face(3), face(5), face(7)],
    wrIn: LWI.row(1),
  });

  const plastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68, metalness: 0 });
  const thin = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.15, side: THREE.DoubleSide });
  const steel = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.48, metalness: 0.45 });
  const mesh = (b, m, name) => {
    const o = new THREE.Mesh(b.geo(), m);
    o.name = name;
    o.castShadow = o.receiveShadow = true;
    return o;
  };

  /* bucket */
  const bk = new Builder();
  loft(bk, bucketOuter, 340, 2, 1);
  loft(bk, bucketInner, 344, 560, 1);
  cap(bk, bucketOuter[0], -1, 100, 964, 420, 380);
  cap(bk, bucketInner[2], 1, 100, 964, 420, 380);

  // the empty socket where a castor was
  const CX = 0.176, CZ = 0.112;
  {
    const { R, N } = tubeRings([CX, 0.086, CZ], [CX, 0.058, CZ], 0.017, 6);
    const uv = (i, k) => [470 + i * 14, 910 + k * 30];
    for (let i = 0; i < 6; i++) {
      bk.quad([R[0][i], N[i], uv(i, 0)], [R[0][i + 1], N[i + 1], uv(i + 1, 0)], [R[1][i + 1], N[i + 1], uv(i + 1, 1)], [R[1][i], N[i], uv(i, 1)]);
    }
    for (let i = 1; i < 5; i++) {
      const v = (j) => [R[1][j], [0, -1, 0], [842 + Math.cos(j) * 20, 992 + Math.sin(j) * 20]];
      bk.tri(v(0), v(i), v(i + 1), [0, -1, 0]);
    }
  }

  /* wringer */
  const wr = new Builder();
  loft(wr, wrOuter, 800, 564, 1);
  loft(wr, wrInner, 804, 900, 1);
  cap(wr, wrOuter[0], -1, 940 - WX * 300, 962, 300, 300);
  cap(wr, wrInner[2], 1, 949 - WX * 700, 963, 700, 400);

  /* press plate, leaning in the basket */
  const pl = new Builder();
  pl.quad(
    [[WX - 0.03, 0.455, -0.128], null, [878, 1020]], [[WX - 0.03, 0.455, 0.128], null, [1020, 1020]],
    [[WX + 0.035, 0.598, 0.152], null, [1020, 906]], [[WX + 0.035, 0.598, -0.152], null, [878, 906]], [-1, 0.5, 0]);

  /* lever: pivot boss on the front face, then the snapped arm */
  const PIV = [0.222, 0.555, 0.0];
  const faceZ = 0.174;
  const boss = new Builder();
  {
    const { R, N } = tubeRings([PIV[0], PIV[1], faceZ], [PIV[0], PIV[1], faceZ + 0.02], 0.033, 10);
    for (let i = 0; i < 10; i++) {
      const uv = (j, k) => [640 + j * 8, 920 + k * 20];
      boss.quad([R[0][i], N[i], uv(i, 0)], [R[0][i + 1], N[i + 1], uv(i + 1, 0)], [R[1][i + 1], N[i + 1], uv(i + 1, 1)], [R[1][i], N[i], uv(i, 1)]);
    }
    for (let i = 1; i < 9; i++) {
      const v = (j) => [R[1][j], [0, 0, 1], [700 + Math.cos((j / 10) * 6.283) * 34, 970 + Math.sin((j / 10) * 6.283) * 34]];
      boss.tri(v(0), v(i), v(i + 1), [0, 0, 1]);
    }
  }
  const lv = new Builder();
  {
    const a = (27 * Math.PI) / 180;
    const dir = new THREE.Vector3(Math.sin(a), Math.cos(a), 0);
    const p0 = new THREE.Vector3(0, 0, 0).addScaledVector(dir, -0.028);
    const p1 = new THREE.Vector3(0, 0, 0).addScaledVector(dir, 0.26);
    const { R, N } = tubeRings(p0.toArray(), p1.toArray(), 0.018, 6);
    // torn end: one long tongue, the rest broken short
    const jag = [0.034, 0.012, -0.012, -0.004, -0.018, 0.006];
    const tip = R[1].map((p, i) => new THREE.Vector3(...p).addScaledVector(dir, jag[i % 6]).toArray());
    const bore = R[1].map((p) => new THREE.Vector3(...p).sub(p1).multiplyScalar(0.3).add(p1).addScaledVector(dir, -0.024).toArray());
    for (let i = 0; i < 6; i++) {
      const u = (j) => 570 + j * 38;
      lv.quad([R[0][i], N[i], [u(i), 1018]], [R[0][i + 1], N[i + 1], [u(i + 1), 1018]], [tip[i + 1], N[i + 1], [u(i + 1), 908]], [tip[i], N[i], [u(i), 908]]);
      // inside of the broken mouth, seen from above
      const mid = (j) => N[j].map((n) => -n);
      const f = new THREE.Vector3(...mid(i)).add(new THREE.Vector3(...mid(i + 1))).addScaledVector(dir, 1.4).normalize().toArray();
      lv.quad([tip[i], null, [815 + i * 8, 910]], [tip[i + 1], null, [823 + i * 8, 910]], [bore[i + 1], null, [823 + i * 8, 990]], [bore[i], null, [815 + i * 8, 990]], f);
    }
    for (let i = 1; i < 5; i++) {
      const v = (R_, j, n, px, py) => [R_[j], n, [px + Math.cos(j) * 14, py + Math.sin(j) * 14]];
      const up = dir.toArray(), down = dir.clone().negate().toArray();
      lv.tri(v(bore, 0, up, 842, 995), v(bore, i, up, 842, 995), v(bore, i + 1, up, 842, 995), up);
      lv.tri(v(R[0], 0, down, 600, 940), v(R[0], i, down, 600, 940), v(R[0], i + 1, down, 600, 940), down);
    }
  }

  /* castors: swivel plate, two cheeks, a wheel. Origin at the swivel, on the bucket's underside */
  function castor(name, x, z, turn) {
    const b = new Builder();
    const H = 0.084, r = 0.037, hw = 0.016, off = -0.018, N = 10;
    const ay = r - H; // axle height relative to the swivel
    const zz = (j, k) => [470 + j * 80, 910 + k * 100];
    b.quad([[-0.034, -0.001, -0.025], null, zz(0, 0)], [[0.034, -0.001, -0.025], null, zz(1, 0)],
      [[0.034, -0.001, 0.025], null, zz(1, 1)], [[-0.034, -0.001, 0.025], null, zz(0, 1)], [0, -1, 0]);
    for (const sz of [-1, 1]) {
      const c = sz * (hw + 0.003);
      const pts = [[-0.032, -0.001], [0.025, -0.001], [off + 0.01, ay - 0.008], [off - 0.012, ay - 0.007], [-0.037, ay + 0.022]];
      const v = (i) => [[pts[i][0], pts[i][1], c], null, [480 + (pts[i][0] + 0.035) * 1000, 912 - pts[i][1] * 1200]];
      for (let i = 1; i < 4; i++) b.tri(v(0), v(i), v(i + 1), [0, 0, sz]);
    }
    const P = (i, sz) => {
      const t = -Math.PI / 2 + (i / N) * Math.PI * 2;
      return [off + Math.cos(t) * r, ay + Math.sin(t) * r, sz * hw];
    };
    const n = (i) => {
      const t = -Math.PI / 2 + (i / N) * Math.PI * 2;
      return [Math.cos(t), Math.sin(t), 0];
    };
    for (let i = 0; i < N; i++) {
      const u = (j) => 326 + j * 13;
      b.quad([P(i, -1), n(i), [u(i), 916]], [P(i + 1, -1), n(i + 1), [u(i + 1), 916]], [P(i + 1, 1), n(i + 1), [u(i + 1), 1010]], [P(i, 1), n(i), [u(i), 1010]]);
    }
    for (const sz of [-1, 1]) {
      const v = (i) => [P(i, sz), [0, 0, sz], [260 + n(i)[0] * 39, 962 - n(i)[1] * 39]];
      for (let i = 1; i < N - 1; i++) b.tri(v(0), v(i), v(i + 1), [0, 0, sz]);
    }
    const o = mesh(b, thin, name);
    o.position.set(x, H, z);
    o.rotation.y = turn;
    return o;
  }

  const inner = new THREE.Group();
  const bucket = mesh(bk, plastic, "bucket");
  const wringer = mesh(wr, plastic, "wringer");
  const plate = mesh(pl, thin, "plate");
  const pivot = mesh(boss, steel, "pivot");
  const lever = mesh(lv, steel, "lever");
  lever.position.set(PIV[0], PIV[1], faceZ + 0.02 + 0.014);
  const cFront = castor("castor_front", -CX, CZ, 0.55);
  const cBack = castor("castor_back", CX, -CZ, -0.7);
  const cLoose = castor("castor_end", -CX, -CZ, 2.3);
  inner.add(bucket, wringer, plate, pivot, lever, cFront, cBack, cLoose);

  /* settle it: the two diagonal wheels and the bare corner all touch the ground */
  inner.updateMatrixWorld(true);
  const verts = (list) => list.flatMap((o) => {
    const a = o.geometry.attributes.position, out = [];
    for (let i = 0; i < a.count; i++) out.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld));
    return out;
  });
  // the third wheel is left out: the wringer's weight tips the bucket past it and lifts it
  const sets = [verts([cFront]), verts([cBack]), verts([bucket, wringer, lever])];
  const q = new THREE.Quaternion(), e = new THREE.Euler(), t = new THREE.Vector3();
  const low = (set, a, c) => {
    q.setFromEuler(e.set(a, 0, c));
    let m = Infinity;
    for (const v of set) m = Math.min(m, t.copy(v).applyQuaternion(q).y);
    return m;
  };
  const err = (a, c) => {
    const k = low(sets[2], a, c);
    return [low(sets[0], a, c) - k, low(sets[1], a, c) - k];
  };
  let a = 0, c = 0;
  for (let it = 0; it < 60; it++) {
    const f = err(a, c), h = 1e-4;
    if (Math.hypot(...f) < 1e-6) break;
    const fa = err(a + h, c), fc = err(a, c + h);
    const j11 = (fa[0] - f[0]) / h, j12 = (fc[0] - f[0]) / h, j21 = (fa[1] - f[1]) / h, j22 = (fc[1] - f[1]) / h;
    const det = j11 * j22 - j12 * j21;
    if (Math.abs(det) < 1e-9) break;
    a -= (0.7 * (j22 * f[0] - j12 * f[1])) / det;
    c -= (0.7 * (j11 * f[1] - j21 * f[0])) / det;
  }
  inner.rotation.set(a, 0, c);
  const ground = Math.min(...sets.map((set) => low(set, a, c)));
  const mid = new THREE.Vector3(0, 0.3, 0).applyEuler(inner.rotation);
  inner.position.set(-mid.x, -ground, -mid.z);

  // bake the lean into the vertices, so every part's own box is true and only its position is left
  inner.updateMatrixWorld(true);
  const group = new THREE.Group();
  group.name = "mop_bucket";
  for (const o of [...inner.children]) {
    const at = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
    o.geometry.applyMatrix4(o.matrixWorld);
    o.geometry.translate(-at.x, -at.y, -at.z);
    o.position.copy(at);
    o.rotation.set(0, 0, 0);
    group.add(o);
  }
  return group;
}
