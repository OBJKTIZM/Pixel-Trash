import * as THREE from "three";

// Junk smartphone, lying face up, top toward -Z, ports toward +Z.
// Built in millimetres in the phone's own frame, bowed, levelled, then scaled to metres.

const HX = 35.5, HZ = 73, R = 10, T = 8;   // half width, half length, corner radius, thickness
const BOW = 4;                             // the middle stands this much above the ends
const GONE = 1.3;                          // depth of the opening where the glass is gone

// Cross-section stations; the bow is straight between them, so no face floats off another.
const ST = [-73, -71.66, -68, -63, -22, 22, 63, 68, 71.66, 73];
const curve = z => BOW * (1 - (z / HZ) ** 2);
function bend(z) {
  for (let i = 0; i < ST.length - 1; i++) {
    if (z <= ST[i + 1] + 1e-6) {
      const t = (z - ST[i]) / (ST[i + 1] - ST[i]);
      return curve(ST[i]) * (1 - t) + curve(ST[i + 1]) * t;
    }
  }
  return 0;
}
const slope = z => -2 * BOW * z / (HZ * HZ);

// Broken corner (+X, +Z): jagged glass edge from PK on the side to PM on the bottom.
const PK = [35.5, 40], J1 = [27.5, 46.5], J2 = [24, 57.5], J3 = [16, 61.5], PM = [13.5, 73];

/* ---------------- texture ---------------- */

const S = 3;                               // px per mm on the two big faces
const FR = [2, 2], BK = [220, 2];          // front and back tiles
const CAM = [437, 2, 72, 77];              // camera face
const PIT = [437, 90, 72, 110];            // inside of the opening
const EDGE = [437, 210, 72, 20];           // broken glass edge
const BUMPSIDE = [437, 240, 72, 20];
const STRIP = [[4, 448], [4, 482]];        // two halves of the metal rim
const SSX = 2.4, SSY = 3.5, SLEN = 2 * HX - 2 * R + 2 * HZ - 2 * R + Math.PI * R;

const CAMX = 18.5, CAMZ = -54, CAMH = 14, CAMV = 15; // camera bump centre and half size

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1 + 3) * 0.3 + noise(x * 4.3 + 1, y * 4.3 + 9) * 0.15;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const g = cv.getContext("2d");
  const rand = rng(41);
  g.fillStyle = "#1b1e20";
  g.fillRect(0, 0, 512, 512);

  const rrect = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  // a soft ragged patch of grime made of faint dabs
  const dirt = (x, y, rx, ry, n, alpha = 0.22, size = 1.2) => {
    for (let i = 0; i < n; i++) {
      const a = rand() * 6.283, d = Math.sqrt(rand());
      const c = rand();
      g.fillStyle = c < 0.5 ? `rgba(96,76,52,${alpha})` : c < 0.82 ? `rgba(70,56,40,${alpha})` : `rgba(128,108,78,${alpha})`;
      g.beginPath();
      g.arc(x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry, size * (0.4 + rand()), 0, 6.283);
      g.fill();
    }
  };
  // walk the rounded outline of a face tile, `inset` mm inside
  const ringPoint = (s, inset) => {
    const w = HX - R, l = HZ - R, r = R - inset, q = Math.PI / 2 * R;
    const parts = [2 * w, q, 2 * l, q, 2 * w, q, 2 * l, q];
    let i = 0;
    while (s > parts[i]) { s -= parts[i]; i = (i + 1) % 8; }
    const arc = (cx, cz, a0) => { const a = a0 + s / R; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; };
    switch (i) {
      case 0: return [-w + s, -HZ + inset];
      case 1: return arc(w, -l, -Math.PI / 2);
      case 2: return [HX - inset, -l + s];
      case 3: return arc(w, l, 0);
      case 4: return [w - s, HZ - inset];
      case 5: return arc(-w, l, Math.PI / 2);
      case 6: return [-HX + inset, l - s];
      default: return arc(-w, -l, Math.PI);
    }
  };

  /* front glass */
  const fx = X => FR[0] + (X + HX) * S, fz = Z => FR[1] + (Z + HZ) * S;
  g.fillStyle = "#08090a";                       // thin dark rim around the screen
  g.fillRect(FR[0] - 2, FR[1] - 2, 2 * HX * S + 4, 2 * HZ * S + 4);
  g.fillStyle = "#131a1c";                       // dead screen, faintly blue-green
  rrect(fx(-32.8), fz(-64.5), 65.6 * S, 129 * S, 6 * S); g.fill();

  // earpiece and front camera
  g.fillStyle = "#060707"; rrect(fx(-7), fz(-69.6), 14 * S, 1.9 * S, 3); g.fill();
  g.fillStyle = "#3d4345"; for (let x = -6; x <= 6; x += 1.5) g.fillRect(fx(x), fz(-69), 2, 2);
  g.fillStyle = "#535a5c"; g.fillRect(fx(-6.5), fz(-67.6), 13 * S, 1);
  g.fillStyle = "#050606"; g.beginPath(); g.arc(fx(13), fz(-68.6), 1.9 * S, 0, 6.283); g.fill();
  g.strokeStyle = "#394043"; g.lineWidth = 1.2; g.stroke();
  g.fillStyle = "#1d3038"; g.beginPath(); g.arc(fx(13), fz(-68.6), 0.9 * S, 0, 6.283); g.fill();

  // grain, slow unevenness, dust haze and the dried brown film, pixel by pixel
  const fw = Math.round(2 * HX * S), fh = Math.round(2 * HZ * S);
  const img = g.getImageData(FR[0], FR[1], fw, fh), d = img.data;
  for (let j = 0; j < fh; j++) {
    for (let i = 0; i < fw; i++) {
      const k = (j * fw + i) * 4, X = i / S - HX, Z = j / S - HZ;
      const un = (fbm(X / 22 + 3, Z / 22) - 0.5) * 9 + (noise(i / 1.7, j / 1.7) - 0.5) * 6;
      let r = d[k] + un, gg = d[k + 1] + un, b = d[k + 2] + un;
      const haze = 0.02 + 0.15 * smooth(20, 73, Z) * (0.6 + 0.8 * fbm(X / 11, Z / 11));
      r += (104 - r) * haze; gg += (110 - gg) * haze; b += (105 - b) * haze;

      const edge = 27 + (fbm(X / 17 + 11, 0.5) - 0.5) * 24 + (fbm(X / 6, Z / 6) - 0.5) * 15;
      let a = smooth(edge - 3, edge + 9, Z);
      if (a > 0) {
        const thick = fbm(X / 9 + 5, Z / 13 + 2);
        a *= Math.min(0.94, 0.52 + 0.85 * (thick - 0.3) + 0.3 * smooth(48, 73, Z));
        // thinner wiped streaks, soft ended
        const wipe = smooth(0.56, 0.74, fbm((X + Z * 0.8) / 26 + 2, (Z - X * 0.8) / 5));
        a *= 1 - 0.55 * wipe * (1 - smooth(60, 73, Z));
        const tone = smooth(0.3, 0.72, fbm(X / 5 + 9, Z / 5 + 4));
        const sp = (noise(i / 2.2 + 31, j / 2.2) - 0.5) * 14;
        const cr = 72 + 34 * tone + sp, cg = 58 + 29 * tone + sp, cb = 41 + 23 * tone + sp * 0.8;
        r += (cr - r) * a; gg += (cg - gg) * a; b += (cb - b) * a;
      }
      d[k] = r; d[k + 1] = gg; d[k + 2] = b;
    }
  }
  g.putImageData(img, FR[0], FR[1]);

  // hairline cracks fanning from the broken corner, thinning to nothing
  const crack = (pts, w0, a0) => {
    const path = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], len = Math.hypot(x1 - x0, z1 - z0);
      const n = Math.max(2, Math.round(len / 4));
      for (let k = 0; k < n; k++) {
        const t = k / n, j = k ? (rand() - 0.5) * 0.9 : 0;
        path.push([x0 + (x1 - x0) * t - (z1 - z0) / len * j, z0 + (z1 - z0) * t + (x1 - x0) / len * j]);
      }
    }
    path.push(pts[pts.length - 1]);
    const shape = (o, rgb, w, a) => {
      const L = [], Rt = [];
      path.forEach((p, i) => {
        const u = path[Math.max(0, i - 1)], v = path[Math.min(path.length - 1, i + 1)];
        const len = Math.hypot(v[0] - u[0], v[1] - u[1]), nx = -(v[1] - u[1]) / len, nz = (v[0] - u[0]) / len;
        const h = w * (1 - 0.9 * i / (path.length - 1)) / 2;
        L.push([fx(p[0]) + nx * h + o, fz(p[1]) + nz * h + o]);
        Rt.push([fx(p[0]) - nx * h + o, fz(p[1]) - nz * h + o]);
      });
      const end = path[path.length - 1];
      const grad = g.createLinearGradient(fx(path[0][0]), fz(path[0][1]), fx(end[0]), fz(end[1]));
      grad.addColorStop(0, `rgba(${rgb},${a})`); grad.addColorStop(0.6, `rgba(${rgb},${a * 0.8})`); grad.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = grad; g.beginPath();
      L.concat(Rt.reverse()).forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
      g.fill();
    };
    shape(1, "4,5,5", w0, a0 * 0.8);
    shape(0, "164,176,176", w0, a0);
  };
  crack([J2, [10, 42], [-4, 27], [-13, 8], [-17, -9]], 2.2, 0.92);
  crack([J1, [24, 30], [19, 14], [18, 1]], 1.9, 0.85);
  crack([J3, [2, 59], [-13, 60], [-27, 55]], 1.8, 0.75);
  crack([[10, 42], [-8, 40], [-20, 34]], 1.3, 0.65);
  crack([PK, [33, 27], [33.5, 18]], 1.4, 0.7);

  g.lineCap = "butt";
  [PK, J1, J2, J3, PM].forEach((p, i, all) => {
    if (!i) return;
    g.strokeStyle = "rgba(150,166,162,0.65)"; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(fx(all[i - 1][0]), fz(all[i - 1][1])); g.lineTo(fx(p[0]), fz(p[1])); g.stroke();
  });

  // metal rim seen from above, then grime packed in the seam inside it
  g.save();
  g.translate(FR[0], FR[1]);
  g.scale(S, S); g.translate(HX, HZ);
  g.strokeStyle = "#6b6e6f"; g.lineWidth = 1.5;
  g.beginPath(); g.roundRect(-HX + 0.4, -HZ + 0.4, 2 * HX - 0.8, 2 * HZ - 0.8, R - 0.4); g.stroke();
  g.strokeStyle = "rgba(3,4,4,0.85)"; g.lineWidth = 0.55;
  g.beginPath(); g.roundRect(-HX + 1.35, -HZ + 1.35, 2 * HX - 2.7, 2 * HZ - 2.7, R - 1.35); g.stroke();
  g.restore();
  const per = 2 * SLEN;
  for (let s = 0; s < per; s += 0.7) {
    const [X, Z] = ringPoint(s, 1.3);
    const amt = smooth(0.4, 0.75, fbm(s / 13, 2.5)) + 0.8 * smooth(30, 70, Z);
    if (amt > 0.15) dirt(fx(X), fz(Z), 2.4, 2.4, Math.round(amt * 3), 0.3, 0.9);
  }
  dirt(fx(0), fz(-68.8), 7 * S, 1.3 * S, 45, 0.2, 0.8);

  /* back glass */
  const bx = X => BK[0] + (HX - X) * S;           // seen from behind
  const bw = Math.round(2 * HX * S);
  g.fillStyle = "#1e2224";
  g.fillRect(BK[0] - 2, BK[1] - 2, bw + 4, fh + 4);
  const bimg = g.getImageData(BK[0], BK[1], bw, fh), bd = bimg.data;
  for (let j = 0; j < fh; j++) {
    for (let i = 0; i < bw; i++) {
      const k = (j * bw + i) * 4;
      const un = (fbm(i / 60 + 20, j / 60) - 0.5) * 12 + (noise(i / 1.8 + 50, j / 1.8) - 0.5) * 7;
      bd[k] += un; bd[k + 1] += un; bd[k + 2] += un;
    }
  }
  g.putImageData(bimg, BK[0], BK[1]);
  g.save();
  g.translate(BK[0], BK[1]); g.scale(S, S); g.translate(HX, HZ);
  g.strokeStyle = "#63666a"; g.lineWidth = 1.5;
  g.beginPath(); g.roundRect(-HX + 0.5, -HZ + 0.5, 2 * HX - 1, 2 * HZ - 1, R - 0.5); g.stroke();
  g.restore();
  for (let s = 0; s < per; s += 0.8) {
    const [X, Z] = ringPoint(s, 1.6);
    const amt = smooth(0.42, 0.75, fbm(s / 15 + 30, 4.5));
    if (amt > 0.1) dirt(bx(X), fz(Z), 2.8, 2.8, Math.round(amt * 4), 0.28, 1);
  }
  dirt(bx(CAMX), fz(CAMZ + CAMV + 0.6), CAMH * S, 3.5, 130, 0.28, 1);
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#7d8182";
  g.font = "600 17px Helvetica, Arial, sans-serif";
  g.letterSpacing = "4px";
  g.fillText("ORVANE", bx(0) + 2, fz(-4));
  g.letterSpacing = "1px";
  g.font = "8px Helvetica, Arial, sans-serif";
  g.fillStyle = "#666a6b";
  g.fillText("MODEL V-3   64 GB", bx(0), fz(48));
  g.fillText("ORVANE MOBILE CO.", bx(0), fz(53));
  g.letterSpacing = "0px";

  /* camera face, seen from behind */
  const [cx0, cy0, cw, ch] = CAM, cs = cw / (2 * CAMH);
  g.save();
  g.translate(cx0 + cw / 2, cy0 + ch / 2); g.scale(cs, cs);
  g.fillStyle = "#2b2f31"; g.fillRect(-CAMH - 1, -CAMV - 1, 2 * CAMH + 2, 2 * CAMV + 2);
  g.strokeStyle = "#696d6f"; g.lineWidth = 0.9;
  const oct = (h, v, c) => {
    g.beginPath();
    [[-h + c, -v], [h - c, -v], [h, -v + c], [h, v - c], [h - c, v], [-h + c, v], [-h, v - c], [-h, -v + c]]
      .forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
    g.closePath(); g.stroke();
  };
  oct(CAMH - 1.5, CAMV - 1.5, 5);
  const lens = (x, y, r) => {
    const disc = (rr, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, rr, 0, 6.283); g.fill(); };
    disc(r + 0.7, "#0b0c0c"); disc(r, "#777b7d"); disc(r * 0.77, "#090a0b");
    disc(r * 0.5, "#17282f"); disc(r * 0.2, "#050607");
    g.strokeStyle = "rgba(190,200,200,0.55)"; g.lineWidth = 0.6;
    g.beginPath(); g.arc(x, y, r - 0.3, 3.5, 5.2); g.stroke();
  };
  lens(-5, -6, 6); lens(-5, 7.2, 6);
  g.fillStyle = "#101112"; g.beginPath(); g.arc(7.2, -6, 2.9, 0, 6.283); g.fill();
  g.fillStyle = "#a39a7c"; g.beginPath(); g.arc(7.2, -6, 2.2, 0, 6.283); g.fill();
  g.fillStyle = "#050606"; g.beginPath(); g.arc(7.2, 5, 0.9, 0, 6.283); g.fill();
  g.restore();
  for (const [x, y] of [[-5, -6], [-5, 7.2]]) {
    for (let a = 0; a < 3.3; a += 0.25) {
      dirt(cx0 + cw / 2 + (x + Math.cos(a) * 6.3) * cs, cy0 + ch / 2 + (y + Math.sin(a) * 6.3) * cs, 2, 2, 3, 0.35, 0.8);
    }
  }

  /* inside of the opening: dim, dusty panel inside the bent frame */
  const [px0, py0, pw, ph] = PIT;
  const X0 = 13, X1 = 36, Z0 = 39, Z1 = 74;
  const px = X => px0 + (X - X0) / (X1 - X0) * pw, pz = Z => py0 + (Z - Z0) / (Z1 - Z0) * ph;
  const pimg = g.createImageData(pw, ph);
  for (let j = 0; j < ph; j++) {
    for (let i = 0; i < pw; i++) {
      const k = (j * pw + i) * 4;
      const n = fbm(i / 16, j / 16), m = smooth(0.4, 0.7, fbm(i / 11 + 8, j / 11)), s = (noise(i / 1.6, j / 1.6) - 0.5) * 16;
      pimg.data[k] = 38 + 16 * n + 34 * m + s;
      pimg.data[k + 1] = 40 + 15 * n + 25 * m + s;
      pimg.data[k + 2] = 39 + 13 * n + 12 * m + s;
      pimg.data[k + 3] = 255;
    }
  }
  g.putImageData(pimg, px0, py0);
  g.save();
  g.beginPath(); g.rect(px0, py0, pw, ph); g.clip();
  // a shield plate and a flex ribbon, dull under dust
  g.fillStyle = "rgba(96,101,100,0.7)"; g.fillRect(px(25), pz(47), 30, 34);
  g.fillStyle = "rgba(8,9,9,0.7)"; g.fillRect(px(25), pz(47) + 34, 30, 3);
  g.strokeStyle = "rgba(104,78,48,0.6)"; g.lineWidth = 5;
  g.beginPath(); g.moveTo(px(19), pz(72)); g.lineTo(px(26), pz(65)); g.lineTo(px(33), pz(63)); g.stroke();
  // the glass edge throws a soft shadow into the opening
  for (const [w, a] of [[16, 0.22], [10, 0.28], [5, 0.35]]) {
    g.strokeStyle = `rgba(4,5,5,${a})`; g.lineWidth = w; g.lineJoin = "round";
    g.beginPath();
    [PK, J1, J2, J3, PM].forEach((p, i) => (i ? g.lineTo(px(p[0]), pz(p[1])) : g.moveTo(px(p[0]), pz(p[1]))));
    g.stroke();
  }
  // the metal frame along the outline
  g.strokeStyle = "#7b7e7d"; g.lineWidth = 7;
  g.beginPath(); g.moveTo(px(HX), pz(30)); g.lineTo(px(HX), pz(HZ - R));
  g.arc(px(HX - R), pz(HZ - R), px(HX) - px(HX - R), 0, Math.PI / 2);
  g.lineTo(px(5), pz(HZ)); g.stroke();
  dirt(px(29), pz(68), 22, 22, 70, 0.22, 1.6);
  g.restore();

  /* pale broken glass edge and the camera bump's metal flank */
  const flank = (rect, rgb, v) => {
    const [x, y, w, h] = rect;
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) {
      const n = (noise(i / 2 + y, j / 2) - 0.5) * v + (noise(i / 11, j / 9 + y) - 0.5) * v;
      g.fillStyle = `rgb(${rgb[0] + n},${rgb[1] + n},${rgb[2] + n})`;
      g.fillRect(x + i, y + j, 1, 1);
    }
  };
  flank(EDGE, [146, 160, 155], 34);
  g.fillStyle = "rgba(20,24,24,0.55)"; g.fillRect(EDGE[0], EDGE[1] + 13, EDGE[2], 7);
  flank(BUMPSIDE, [104, 107, 110], 14);
  dirt(BUMPSIDE[0] + 36, BUMPSIDE[1] + 1, 36, 3, 70, 0.25, 1);

  /* metal rim strips, drawn in millimetres: u along the edge, v from glass to back */
  const q = Math.PI / 2 * R;
  STRIP.forEach(([x0, y0], side) => {
    flank([x0 - 2, y0 - 2, Math.round(SLEN * SSX) + 4, T * SSY + 4], [106, 108, 110], 13);
    g.save();
    g.translate(x0, y0); g.scale(SSX, SSY);
    const slot = (u, w, v, h, fill) => {
      g.fillStyle = "#b0b3b4"; g.beginPath(); g.roundRect(u - w / 2, v - h / 2 - 0.45, w, h, h / 2); g.fill();
      g.fillStyle = "#24262a"; g.beginPath(); g.roundRect(u - w / 2, v - h / 2 + 0.45, w, h, h / 2); g.fill();
      g.fillStyle = fill; g.beginPath(); g.roundRect(u - w / 2 + 0.3, v - h / 2 + 0.15, w - 0.6, h - 0.3, h / 2); g.fill();
    };
    const hole = (u, r) => {
      g.fillStyle = "#a9acad"; g.beginPath(); g.arc(u, 4.35, r, 0, 6.283); g.fill();
      g.fillStyle = "#141416"; g.beginPath(); g.arc(u, 3.9, r, 0, 6.283); g.fill();
    };
    const grime = [];
    // antenna breaks
    for (const u of [q + 46, SLEN - q - 46]) {
      g.fillStyle = "#4b4d4e"; g.fillRect(u - 0.8, 0, 1.6, T);
    }
    const bottomLen = 2 * (HX - R), sideStart = bottomLen + q;
    if (side === 0) {
      const at = z => sideStart + (z + HZ - R);
      slot(at(-20), 17, 4, 3.6, "#72757a"); grime.push([at(-28.5), 4, 2], [at(-11.5), 4, 2], [at(-20), 6, 5]);
      slot(at(16), 14, 4, 3, "#66696b"); hole(at(25), 0.8); grime.push([at(16), 5.6, 6]);
      hole(HX - R - 8, 0.8); grime.push([HX - R - 8, 4, 1.5]);
    } else {
      const at = z => sideStart + (HZ - R - z);
      for (const z of [-32, -17]) { slot(at(z), 12, 4, 3.6, "#72757a"); grime.push([at(z) - 6, 4, 2], [at(z) + 6, 4, 2], [at(z), 6, 3]); }
      slot(at(-47), 6, 4, 2.6, "#4d5052"); grime.push([at(-47), 4.5, 3]);
      const c = HX - R;                          // middle of the bottom edge
      slot(c, 10, 4, 3.8, "#0e0d0c");
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) hole(c + s * (10 + i * 2.5), 0.9);
      for (const s of [-1, 1]) hole(c + s * 7, 0.7);
      grime.push([c, 4.7, 4], [c - 2.5, 4, 3], [c + 12, 4.5, 3], [c - 17, 4.5, 3], [c + 17, 4.6, 3]);
    }
    g.restore();
    const U = u => x0 + u * SSX, V = v => y0 + v * SSY;
    for (const [u, v, w] of grime) dirt(U(u), V(v), w * SSX, 1.5 * SSY, Math.round(w * 11), 0.3, 1);
    // packed seams against the glass, front and back
    for (let u = 0; u < SLEN; u += 0.9) {
      for (const [v, seed] of [[0.55, 1], [7.45, 2]]) {
        const amt = smooth(0.38, 0.72, fbm(u / 11 + side * 40, seed * 9));
        g.fillStyle = "rgba(34,29,23,0.75)"; g.fillRect(U(u), V(v) - 1, 2.4, 2);
        if (amt > 0.1) dirt(U(u), V(v), 2, 2.5, Math.round(amt * 4), 0.32, 1);
      }
    }
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------------- geometry ---------------- */

export default function make() {
  const groups = [[], []];                  // 0 glass, 1 metal and broken stuff
  const uvPx = (x, y) => [x / 512, 1 - y / 512];

  // add a triangle, wound so that it faces `out`
  function tri(m, a, b, c, out) {
    const e1 = new THREE.Vector3(...b.p).sub(new THREE.Vector3(...a.p));
    const e2 = new THREE.Vector3(...c.p).sub(new THREE.Vector3(...a.p));
    if (e1.cross(e2).dot(new THREE.Vector3(...out)) < 0) [b, c] = [c, b];
    groups[m].push(a, b, c);
  }
  const unit = v => new THREE.Vector3(...v).normalize().toArray();

  const front = ([x, z]) => ({
    p: [x, T + bend(z), z], n: unit([0, 1, -slope(z)]),
    uv: uvPx(FR[0] + (x + HX) * S, FR[1] + (z + HZ) * S),
  });
  const back = ([x, z]) => ({
    p: [x, bend(z), z], n: unit([0, -1, slope(z)]),
    uv: uvPx(BK[0] + (HX - x) * S, FR[1] + (z + HZ) * S),
  });

  // front glass: straight strips down to z 22, then around the broken corner
  const half = [25.5, 30.5, 34.16, 35.5, 35.5, 35.5];
  for (let i = 0; i < 5; i++) {
    const a = [-half[i], ST[i]], b = [half[i], ST[i]], c = [half[i + 1], ST[i + 1]], d = [-half[i + 1], ST[i + 1]];
    tri(0, front(a), front(b), front(c), [0, 1, 0]);
    tri(0, front(a), front(c), front(d), [0, 1, 0]);
  }
  const L22 = [-35.5, 22], R22 = [35.5, 22], L63 = [-35.5, 63], L68 = [-34.16, 68], L71 = [-30.5, 71.66], L73 = [-25.5, 73];
  for (const t of [[L22, R22, PK], [L22, PK, J1], [L22, J1, L63], [L63, J1, J2], [L63, J2, J3],
                   [L63, J3, L68], [L68, J3, PM], [L68, PM, L71], [L71, PM, L73]]) {
    tri(0, ...t.map(front), [0, 1, 0]);
  }

  // back glass
  const bh = [25.5, 30.5, 34.16, 35.5, 35.5, 35.5, 35.5, 34.16, 30.5, 25.5];
  for (let i = 0; i < 9; i++) {
    const a = [-bh[i], ST[i]], b = [bh[i], ST[i]], c = [bh[i + 1], ST[i + 1]], d = [-bh[i + 1], ST[i + 1]];
    let list;
    if (i === 5) list = [[a, b, PK], [PK, a, d], [PK, d, c]];          // PK sits on the right edge
    else if (i === 8) list = [[b, c, PM], [b, PM, a], [a, PM, d]];     // PM sits on the bottom edge
    else list = [[a, b, c], [a, c, d]];
    for (const t of list) tri(0, ...t.map(back), [0, -1, 0]);
  }

  // metal rim: one band, its normals rolled toward both faces so it reads as rounded
  const c = HX - R, l = HZ - R;
  const ring = (cx, cz, deg) => {
    const a = deg * Math.PI / 180, o = [Math.cos(a), Math.sin(a)];
    return { x: cx + R * o[0], z: cz + R * o[1], o };
  };
  const flat = (x, z, ox, oz) => ({ x, z, o: [ox, oz] });
  // strip A: top, right side; strip B: bottom, left side
  const halves = [
    [ring(-c, -l, 270), ring(c, -l, 270), ring(c, -l, 300), ring(c, -l, 330), ring(c, -l, 360),
     flat(HX, -22, 1, 0), flat(HX, 22, 1, 0), flat(...PK, 1, 0), ring(c, l, 0), ring(c, l, 30), ring(c, l, 60), ring(c, l, 90)],
    [ring(c, l, 90), flat(...PM, 0, 1), ring(-c, l, 90), ring(-c, l, 120), ring(-c, l, 150), ring(-c, l, 180),
     flat(-HX, 22, -1, 0), flat(-HX, -22, -1, 0), ring(-c, -l, 180), ring(-c, -l, 210), ring(-c, -l, 240), ring(-c, -l, 270)],
  ];
  const isLow = v => v.x > 14 && v.z > 41;   // rim knocked down where the glass is gone
  halves.forEach((pts, h) => {
    let s = 0;
    const verts = pts.map((v, i) => {
      if (i) {
        const u = pts[i - 1];
        const chord = Math.hypot(v.x - u.x, v.z - u.z);
        s += chord > 4 && chord < 5.5 ? R * Math.PI / 6 : chord;
      }
      const sag = isLow(v) ? GONE : 0;
      const U = STRIP[h][0] + s * SSX;
      return {
        top: { p: [v.x, T + bend(v.z) - sag, v.z], n: unit([v.o[0], 0.95, v.o[1]]), uv: uvPx(U, STRIP[h][1] + sag * SSY) },
        bot: { p: [v.x, bend(v.z), v.z], n: unit([v.o[0], -0.8, v.o[1]]), uv: uvPx(U, STRIP[h][1] + T * SSY) },
        o: v.o,
      };
    });
    for (let i = 0; i < verts.length - 1; i++) {
      const a = verts[i], b = verts[i + 1], out = [a.o[0] + b.o[0], 0, a.o[1] + b.o[1]];
      tri(1, a.top, a.bot, b.bot, out);
      tri(1, a.top, b.bot, b.top, out);
    }
  });

  // the opening: a sunk floor and the pale broken edge of the glass
  const floorY = ([x, z]) => T + bend(z) - (z === PK[1] && x === PK[0] ? 0 : x === PM[0] && z === PM[1] ? 0 : GONE);
  const pit = q => ({
    p: [q[0], floorY(q), q[1]], n: unit([0, 1, -slope(q[1])]),
    uv: uvPx(PIT[0] + (q[0] - 13) / 23 * PIT[2], PIT[1] + (q[1] - 39) / 35 * PIT[3]),
  });
  const P63 = [35.5, 63], P68 = [34.16, 68], P71 = [30.5, 71.66], P73 = [25.5, 73];
  const poly = [PK, P63, P68, P71, P73, PM, J3, J2, J1];
  for (const f of THREE.ShapeUtils.triangulateShape(poly.map(q => new THREE.Vector2(...q)), [])) {
    tri(1, ...f.map(i => pit(poly[i])), [0, 1, 0]);
  }
  const jag = [PK, J1, J2, J3, PM];
  let along = 0;
  for (let i = 0; i < jag.length - 1; i++) {
    const a = jag[i], b = jag[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let n = [-(b[1] - a[1]) / len, 0, (b[0] - a[0]) / len];
    if (n[0] * (30 - (a[0] + b[0]) / 2) + n[2] * (66 - (a[1] + b[1]) / 2) < 0) n = [-n[0], 0, -n[2]];
    const u0 = EDGE[0] + along * 1.6, u1 = EDGE[0] + (along + len) * 1.6;
    along += len;
    const v = (q, top, u) => ({ p: [q[0], top ? T + bend(q[1]) : floorY(q), q[1]], n, uv: uvPx(u, EDGE[1] + (top ? 1 : 17)) });
    const at = v(a, true, u0), bt = v(b, true, u1), ab = v(a, false, u0), bb = v(b, false, u1);
    if (i === 0) tri(1, at, bt, bb, n);
    else if (i === jag.length - 2) tri(1, at, bt, ab, n);
    else { tri(1, at, bt, bb, n); tri(1, at, bb, ab, n); }
  }

  // camera bump on the back: chamfered square, slightly tapered
  const octPts = (h, v, k) => [[-h + k, -v], [h - k, -v], [h, -v + k], [h, v - k], [h - k, v], [-h + k, v], [-h, v - k], [-h, -v + k]]
    .map(([x, z]) => [CAMX + x, CAMZ + z]);
  const base = octPts(CAMH, CAMV, 6), face = octPts(CAMH - 1.2, CAMV - 1.2, 5.5), H = 1.8;
  const camV = ([x, z]) => ({
    p: [x, bend(z) - H, z], n: unit([0, -1, slope(z)]),
    uv: uvPx(CAM[0] + CAM[2] / 2 - (x - CAMX) * CAM[2] / (2 * CAMH), CAM[1] + CAM[3] / 2 + (z - CAMZ) * CAM[2] / (2 * CAMH)),
  });
  for (let i = 1; i < 7; i++) tri(0, camV(face[0]), camV(face[i]), camV(face[i + 1]), [0, -1, 0]);
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const out = [(base[i][0] + base[j][0]) / 2 - CAMX, 0, (base[i][1] + base[j][1]) / 2 - CAMZ];
    const len = Math.hypot(out[0], out[2]);
    const n = unit([out[0] / len, -0.7, out[2] / len]);
    const u0 = BUMPSIDE[0] + i * 9, u1 = u0 + 9;
    const v = (q, y, u, vv) => ({ p: [q[0], y, q[1]], n, uv: uvPx(u, vv) });
    const a = v(base[i], bend(base[i][1]), u0, BUMPSIDE[1] + 1), b = v(base[j], bend(base[j][1]), u1, BUMPSIDE[1] + 1);
    const cc = v(face[j], bend(face[j][1]) - H, u1, BUMPSIDE[1] + 18), d = v(face[i], bend(face[i][1]) - H, u0, BUMPSIDE[1] + 18);
    tri(1, a, b, cc, out);
    tri(1, a, cc, d, out);
  }

  const all = groups[0].concat(groups[1]);
  const geo = new THREE.BufferGeometry();
  const attr = (key, size) => geo.setAttribute(key, new THREE.Float32BufferAttribute(all.flatMap(v => v[{ position: "p", normal: "n", uv: "uv" }[key]]), size));
  attr("position", 3); attr("normal", 3); attr("uv", 2);
  geo.addGroup(0, groups[0].length, 0);
  geo.addGroup(groups[0].length, groups[1].length, 1);

  // settle it: find the line under the profile that passes beneath the middle and touch down on it
  const pts = all.map(v => [v.p[2], v.p[1]]);
  let tilt = 0;
  search: for (const a of pts) {
    if (a[0] >= 0) continue;
    for (const b of pts) {
      if (b[0] <= 0) continue;
      const k = (b[1] - a[1]) / (b[0] - a[0]);
      if (pts.every(p => p[1] - (a[1] + k * (p[0] - a[0])) > -1e-4)) { tilt = k; break search; }
    }
  }
  geo.rotateX(Math.atan(tilt));
  geo.scale(0.001, 0.001, 0.001);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);

  const map = paint();
  const glass = new THREE.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.0 });
  const metal = new THREE.MeshStandardMaterial({ map, roughness: 0.52, metalness: 0.4 });
  const mesh = new THREE.Mesh(geo, [glass, metal]);
  mesh.name = "smartphone";
  const group = new THREE.Group();
  group.name = "smartphone";
  group.add(mesh);
  return group;
}
