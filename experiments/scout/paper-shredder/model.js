import * as THREE from "three";

// Paper shredder on its waste bin, found as junk. 330 x 420 x 200 mm.

const S = 1024;
const RIM = 0.300;                       // top of the bin
const BIN = { hw0: 0.135, hw1: 0.1525, hd0: 0.078, hd1: 0.089, r: 0.022 };
const HEAD = { hw: 0.163, hd: 0.095, r: 0.028, h: 0.086 };
const WPX = 1.12;                        // bin wall texture, pixels per mm

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const rr = (a, b) => a + (b - a) * rnd();

// 12-point rounded rectangle, counter-clockwise from above, starting back-left.
function ring(hw, hd, r) {
  const c = r * (1 - Math.SQRT1_2), d = Math.SQRT1_2;
  return [
    [-hw + r, -hd, 0, -1], [-hw + c, -hd + c, -d, -d], [-hw, -hd + r, -1, 0],
    [-hw, hd - r, -1, 0], [-hw + c, hd - c, -d, d], [-hw + r, hd, 0, 1],
    [hw - r, hd, 0, 1], [hw - c, hd - c, d, d], [hw, hd - r, 1, 0],
    [hw, -hd + r, 1, 0], [hw - c, -hd + c, d, -d], [hw - r, -hd, 0, -1],
  ];
}
const perimeter = (pts) => {
  const u = [0];
  for (let i = 1; i <= 12; i++) {
    const a = pts[i - 1], b = pts[i % 12];
    u.push(u[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return u;
};

/* ---------------- texture ---------------- */

function paint() {
  seed = 41;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");

  const clip = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };
  const dab = (x, y, r, col, a, sx = 1) => {
    g.save(); g.translate(x, y); g.scale(sx, 1);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
  };
  // base colour, slow unevenness, fine grain
  const plain = (x, y, w, h, col, soft = 1) => clip(x, y, w, h, () => {
    g.fillStyle = col; g.fillRect(x, y, w, h);
    for (let i = 0; i < w * h / 2200; i++)
      dab(rr(x, x + w), rr(y, y + h), rr(20, 60), rnd() < 0.5 ? "0,0,0" : "255,252,245", rr(0.02, 0.055) * soft);
    for (let i = 0; i < w * h / 14; i++) {
      g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${rr(0.04, 0.12)})` : `rgba(255,255,255,${rr(0.02, 0.055)})`;
      g.fillRect(rr(x, x + w), rr(y, y + h), rr(1, 2.4), rr(1, 2.4));
    }
  });
  const round = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  // recessed line: dark, with a soft light edge under it
  const groove = (x, y, w, h) => {
    g.fillStyle = "rgba(0,0,0,0.6)"; round(x, y, w, h, Math.min(w, h) / 2); g.fill();
    g.fillStyle = "rgba(235,235,230,0.17)"; g.fillRect(x + 1, y + h, w - 2, 2);
  };
  const text = (s, x, y, size, col = "rgba(190,188,180,0.8)", weight = 700, align = "center") => {
    g.fillStyle = col; g.font = `${weight} ${size}px Arial, sans-serif`;
    g.textAlign = align; g.textBaseline = "middle"; g.fillText(s, x, y);
  };
  // one shredded strip: a soft curling ribbon with faint print on it
  const strip = (x, y, len, ang, w, col) => {
    const c = Math.cos(ang), s = Math.sin(ang), bend = rr(-0.35, 0.35) * len;
    const path = (dx, dy) => {
      g.beginPath(); g.moveTo(x - c * len / 2 + dx, y - s * len / 2 + dy);
      g.quadraticCurveTo(x - s * bend + dx, y + c * bend + dy, x + c * len / 2 + dx, y + s * len / 2 + dy);
    };
    g.lineCap = "butt"; g.lineWidth = w;
    g.strokeStyle = "rgba(20,14,8,0.45)"; path(1.5, 3); g.stroke();
    g.strokeStyle = col; path(0, 0); g.stroke();
    g.setLineDash([rr(3, 9), rr(3, 12)]); g.lineWidth = w * 0.3;
    g.strokeStyle = "rgba(60,60,66,0.3)"; path(0, 0); g.stroke(); g.setLineDash([]);
  };
  const pale = () => ["#d9d5c8", "#cfcbbf", "#c4c2b9", "#d3ccba", "#bfbdb4"][(rnd() * 5) | 0];
  const damp = () => ["#8d7452", "#9c845f", "#776045", "#a8926c", "#85704f"][(rnd() * 5) | 0];
  const crumbs = (x, y, w, h, n, col) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = col(); g.save();
      g.translate(rr(x, x + w), y + h - Math.pow(rnd(), 2) * h); g.rotate(rr(0, 3));
      g.fillRect(-3, -2, rr(3, 8), rr(2.5, 5)); g.restore();
    }
  };

  /* head top, 2 px per mm, canvas top = back */
  plain(0, 0, 660, 400, "#29292b", 0.45);
  const X = (mm) => 330 + mm * 2, Z = (mm) => 200 + mm * 2;
  clip(0, 0, 660, 400, () => {
    // thin pale dust: a haze off the back edge and left corner, fading to clean
    const haze = g.createLinearGradient(0, 0, 90, 330);
    haze.addColorStop(0, "rgba(170,169,163,0.34)"); haze.addColorStop(0.45, "rgba(170,169,163,0.17)");
    haze.addColorStop(1, "rgba(170,169,163,0)");
    g.fillStyle = haze; g.fillRect(0, 0, 660, 400);
    dab(30, 60, 170, "172,170,162", 0.2); dab(20, 330, 120, "172,170,162", 0.16);
    for (let i = 0; i < 700; i++)
      dab(rr(0, 660), Math.pow(rnd(), 1.8) * 330, rr(5, 14), "172,170,162", rr(0.02, 0.06));
    for (let i = 0; i < 4200; i++) {
      g.fillStyle = `rgba(190,188,180,${rr(0.1, 0.34)})`;
      g.fillRect(rr(0, 660) * (rnd() < 0.5 ? 0.55 : 1), Math.pow(rnd(), 1.6) * 400, 1.6, 1.6);
    }
    // a swipe where something brushed the dust away
    for (let i = 0; i < 26; i++) dab(150 + i * 4.5, 340 - i * 2.2 + rr(-3, 3), rr(13, 19), "35,35,37", 0.2);
  });
  // slot with its lip and feed marks
  g.fillStyle = "rgba(210,210,205,0.20)"; round(X(-134), Z(-9), 464, 36, 18); g.fill();
  g.fillStyle = "#1b1b1d"; round(X(-131), Z(-7), 452, 28, 14); g.fill();
  g.fillStyle = "#050505"; round(X(-126), Z(-3.5), 432, 14, 5); g.fill();
  g.fillStyle = "rgba(220,220,214,0.28)"; g.fillRect(X(-124), Z(3.8), 424, 2.5);
  for (const sx of [-112, 86]) {
    g.fillStyle = "rgba(200,198,190,0.75)"; g.beginPath();
    g.moveTo(X(sx - 6), Z(-22)); g.lineTo(X(sx + 6), Z(-22)); g.lineTo(X(sx), Z(-14)); g.fill();
  }
  text("FEED PAPER HERE  ·  MAX 6 SHEETS", X(-13), Z(-19), 17);
  text("strip cut  S6", X(-118), Z(57), 24, "rgba(190,188,180,0.75)", 700, "left");
  text("KEEP FINGERS AND CLIPS OUT", X(36), Z(58), 15, "rgba(190,188,180,0.65)", 400);
  // switch well
  groove(X(119), Z(-30), 40, 108);
  text("AUTO", X(129), Z(-39), 17); text("OFF", X(110), Z(-3), 14, undefined, 700, "right");
  text("REV", X(129), Z(30), 17);

  /* head sides: one strip round the head */
  plain(0, 408, 1024, 104, "#252527", 0.45);
  const hu = perimeter(ring(HEAD.hw, HEAD.hd, HEAD.r)), hk = 1024 / hu[12];
  const hx = (i, j, f) => (hu[i] + (hu[j] - hu[i]) * f) * hk;
  const sy = (mm) => 512 - (mm / 86) * 104;
  g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(0, sy(30), 1024, 3);      // shell seam
  g.fillStyle = "rgba(230,230,225,0.15)"; g.fillRect(0, sy(30) + 3, 1024, 2);
  g.fillStyle = "rgba(230,230,225,0.14)"; g.fillRect(0, sy(72) - 1, 1024, 2.5);
  clip(0, 408, 1024, 104, () => {                                        // dust on the top bevel
    g.fillStyle = "rgba(170,169,163,0.13)"; g.fillRect(0, 408, 1024, sy(71) - 408);
    for (let i = 0; i < 500; i++)
      dab(rr(0, 1024), sy(86) + Math.pow(rnd(), 2) * 18, rr(3, 8), "172,170,162", rr(0.04, 0.09), 2);
  });
  text("HOLLIN", hx(5, 6, 0.2), sy(50), 21, "rgba(195,193,185,0.8)", 800);
  for (let k = 0; k < 7; k++) groove(hx(8, 9, 0.22) + k * 13, sy(62), 5, 26);
  for (let k = 0; k < 7; k++) groove(hx(2, 3, 0.3) + k * 13, sy(62), 5, 26);
  const lx = hx(11, 11, 0) + 30;                                        // rating label, back
  g.fillStyle = "#a5a398"; round(lx, sy(68), 96, 36, 3); g.fill();
  text("HOLLIN  S6", lx + 48, sy(68) + 9, 11, "#33332f", 800);
  text("230 V  50 Hz  1.4 A", lx + 48, sy(68) + 21, 8, "#44443f", 400);
  text("No. 40817", lx + 48, sy(68) + 30, 8, "#44443f", 400);

  /* bin wall */
  plain(0, 520, 1024, 344, "#505256");
  const bu = perimeter(ring(BIN.hw1, BIN.hd1, BIN.r));
  const by = (y) => 520 + (RIM - y) * 1000 * WPX;
  const mid = (bu[5] + bu[6]) / 2 * 1000 * WPX;
  g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(0, by(0.291), 1024, 4);   // rim band
  g.fillStyle = "rgba(235,235,230,0.13)"; g.fillRect(0, by(0.291) + 4, 1024, 2.5);
  g.fillStyle = "rgba(235,235,230,0.11)"; g.fillRect(0, by(0.020), 1024, 2.5);
  g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(0, by(0.020) + 2.5, 1024, 3);
  // window, with the shreds behind it
  const wx = mid - 108, ww = 180, wy = by(0.238), wh = by(0.052) - wy;
  g.fillStyle = "rgba(0,0,0,0.5)"; round(wx - 8, wy - 8, ww + 16, wh + 14, 30); g.fill();
  g.fillStyle = "rgba(235,235,228,0.25)"; round(wx - 4, wy - 2, ww + 8, wh + 12, 27); g.fill();
  g.save(); round(wx, wy, ww, wh, 24); g.clip();
  g.fillStyle = "#232927"; g.fillRect(wx, wy, ww, wh);
  const heap = (t) => wy + wh * (0.27 + 0.13 * t);                       // uneven top of the pile
  for (let i = 0; i < 260; i++) {
    const x = rr(wx, wx + ww), top = heap(Math.sin((x - wx) * 0.045) * 0.8);
    dab(x, rr(top + 12, wy + wh), rr(12, 24), "96,84,66", 0.5);
  }
  for (let i = 0; i < 125; i++) {
    const t = i / 125, y = wy + wh * (0.98 - 0.63 * t) + rr(-9, 9);
    const brown = y + rr(-14, 14) > wy + wh * 0.72;
    strip(wx + rr(-10, ww + 10), y, rr(40, 90), rr(-0.7, 0.7) + (rnd() < 0.2 ? 1.5 : 0), rr(6, 9.5), brown ? damp() : pale());
  }
  for (let i = 0; i < 90; i++) dab(rr(wx, wx + ww), wy + wh - Math.pow(rnd(), 1.5) * wh * 0.28, rr(10, 24), "92,62,30", rr(0.1, 0.24));
  crumbs(wx, wy + wh * 0.74, ww, wh * 0.26, 110, () => (rnd() < 0.55 ? damp() : "#c6c0ae"));
  g.fillStyle = "rgba(30,44,40,0.14)"; g.fillRect(wx, wy, ww, wh);        // smoky pane
  for (let i = 0; i < 90; i++) dab(rr(wx, wx + ww), wy + wh - Math.pow(rnd(), 3) * 40, rr(8, 18), "168,166,156", 0.075);
  const sh = g.createLinearGradient(0, wy, 0, wy + 22);
  sh.addColorStop(0, "rgba(0,0,0,0.6)"); sh.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = sh; g.fillRect(wx, wy, ww, 22);
  g.restore();
  // moulded print
  text("EMPTY WHEN FULL", wx + ww / 2, by(0.262), 15, "rgba(200,200,194,0.6)");
  // the hairline carries on below the split corner
  const cx = (bu[7]) * 1000 * WPX;
  g.lineCap = "round";
  let px = cx, py = by(0.085);
  for (let i = 0; i < 9; i++) {
    const nx = cx - i * 0.5 + (i % 3 === 1 ? 1.4 : 0), ny = py + 4.6;
    g.lineWidth = 3.2 * (1 - i / 9) + 0.4; g.strokeStyle = "rgba(12,12,12,0.85)";
    g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); px = nx; py = ny;
  }

  /* loose strip paper: printed pages cut lengthways */
  plain(668, 0, 356, 300, "#d2cec1");
  clip(668, 0, 356, 300, () => {
    for (let x = 672; x < 1024; x += 9)
      for (let y = rr(0, 20); y < 300; y += rr(8, 22)) {
        g.fillStyle = `rgba(62,62,70,${rr(0.2, 0.5)})`; g.fillRect(x + rr(0, 4), y, rr(2, 5), rr(2, 6));
      }
    for (let i = 0; i < 260; i++) dab(rr(668, 1024), 300 - Math.pow(rnd(), 2) * 130, rr(8, 22), "118,84,44", rr(0.1, 0.28));
  });

  /* dim inside of the bin */
  const dim = (x, y, w, h, n, veil) => clip(x, y, w, h, () => {
    g.fillStyle = "#3b352c"; g.fillRect(x, y, w, h);
    for (let i = 0; i < n; i++)
      strip(rr(x, x + w), rr(y, y + h), rr(30, 80), rr(0, 3.14), rr(5, 9), rnd() < 0.55 ? damp() : pale());
    crumbs(x, y, w, h, n, () => (rnd() < 0.5 ? damp() : "#c6c0ae"));
    g.fillStyle = `rgba(18,16,14,${veil})`; g.fillRect(x, y, w, h);
  });
  dim(668, 304, 356, 100, 80, 0.55);
  dim(308, 940, 204, 84, 34, 0.45);
  dim(600, 872, 424, 152, 190, 0.3);

  /* small parts */
  plain(0, 872, 300, 152, "#343538");                                   // underside, bottom
  for (const [x, y] of [[30, 895], [270, 895], [30, 1000], [270, 1000]]) {
    g.fillStyle = "rgba(0,0,0,0.5)"; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill();
    g.strokeStyle = "rgba(230,230,225,0.18)"; g.lineWidth = 2; g.stroke();
  }
  plain(308, 872, 100, 60, "#96989a");                                  // broken wall edge
  plain(416, 872, 60, 60, "#161617");                                   // cord
  g.fillStyle = "#8a6a4c"; g.fillRect(480, 872, 30, 30);                // cut copper
  plain(520, 872, 70, 110, "#4b4c4e");                                  // switch
  for (let y = 896; y < 960; y += 11) { g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(524, y, 62, 4); g.fillStyle = "rgba(255,255,255,0.16)"; g.fillRect(524, y + 4, 62, 2); }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------------- geometry ---------------- */

function builder() {
  const P = [], N = [], U = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), f = new THREE.Vector3();
  // v = { p, uv (canvas pixels), n? }; hint = the way the face should look
  const tri = (v0, v1, v2, hint) => {
    a.fromArray(v0.p); b.fromArray(v1.p).sub(a); c.fromArray(v2.p).sub(a);
    f.crossVectors(b, c).normalize();
    let list = [v0, v1, v2];
    if (hint && f.dot(a.fromArray(hint)) < 0) { list = [v0, v2, v1]; f.negate(); }
    for (const v of list) {
      P.push(...v.p); N.push(...(v.n || f.toArray()));
      U.push(v.uv[0] / S, 1 - v.uv[1] / S);
    }
  };
  const quad = (v0, v1, v2, v3, hint) => { tri(v0, v1, v2, hint); tri(v0, v2, v3, hint); };
  const geo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    return g;
  };
  return { tri, quad, geo };
}
const V = (p, uv, n) => ({ p, uv, n });
const unit = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// flat fan cap over a 12-point ring
function cap(B, pts, y, up, uvOf) {
  for (let i = 1; i < 11; i++) {
    const t = [pts[0], pts[i], pts[i + 1]].map((q) => V([q[0], y, q[1]], uvOf(q[0], q[1])));
    B.tri(t[0], t[1], t[2], [0, up, 0]);
  }
}

function headGeometry(paper) {
  const B = builder();
  const { hw, hd, r, h } = HEAD;
  const prof = [[0, 0.004], [0.070, 0], [h, 0.013]];             // [y, inset]
  const rings = prof.map(([, i]) => ring(hw - i, hd - i, r - i * 0.7));
  const u = perimeter(ring(hw, hd, r)), k = S / u[12];
  const sv = (y) => 512 - (y / h) * 104;
  for (let j = 0; j < 2; j++) {
    const [y0, i0] = prof[j], [y1, i1] = prof[j + 1], dy = y1 - y0, di = i1 - i0;
    for (let s = 0; s < 12; s++) {
      const t = (s + 1) % 12;
      const v = (rg, y, q, uu) => V([rg[q][0], y, rg[q][1]], [uu * k, sv(y)], unit(rg[q][2] * dy, di, rg[q][3] * dy));
      B.quad(v(rings[j], y0, s, u[s]), v(rings[j], y0, t, u[s + 1]), v(rings[j + 1], y1, t, u[s + 1]), v(rings[j + 1], y1, s, u[s]),
        [rings[j][s][2] + rings[j][t][2], 0.1, rings[j][s][3] + rings[j][t][3]]);
    }
  }
  const top = (x, z) => [330 + x * 2000, 200 + z * 2000];
  cap(B, rings[2], h, 1, top);
  cap(B, rings[0], 0, -1, (x, z) => [150 + x * 850, 948 + z * 700]);

  // low raised deck round the slot
  const x0 = -0.140, x1 = 0.107, z0 = -0.027, z1 = 0.033, dh = 0.007, e = 0.009;
  const lo = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(([x, z]) => V([x, h, z], top(x, z)));
  const hi = [[x0 + e, z1 - e], [x1 - e, z1 - e], [x1 - e, z0 + e], [x0 + e, z0 + e]].map(([x, z]) => V([x, h + dh, z], top(x, z)));
  B.quad(hi[0], hi[1], hi[2], hi[3], [0, 1, 0]);
  const out = [[0, 1, 1], [1, 1, 0], [0, 1, -1], [-1, 1, 0]];
  for (let s = 0; s < 4; s++) { const t = (s + 1) % 4; B.quad(lo[s], lo[t], hi[t], hi[s], out[s]); }

  // cut-off cord at the back, with a copper end
  const path = [[0.085, 0.030, -0.092], [0.088, 0.024, -0.112], [0.094, 0.000, -0.116]];
  const rc = 0.0055;
  const sec = path.map((p, i) => [0, 1, 2].map((q) => {
    const an = q * Math.PI * 2 / 3, c = Math.cos(an), s = Math.sin(an);
    const off = i === 2 ? [c * rc, 0, s * rc] : [c * rc, s * rc, i === 1 ? s * rc * 0.5 : 0];
    return V([p[0] + off[0], p[1] + off[1], p[2] + off[2]], [426 + q * 14, 884 + i * 14]);
  }));
  for (let i = 0; i < 2; i++) for (let q = 0; q < 3; q++) {
    const t = (q + 1) % 3, c = lerp(path[i], path[i + 1], 0.5);
    const m = lerp(lerp(sec[i][q].p, sec[i][t].p, 0.5), lerp(sec[i + 1][q].p, sec[i + 1][t].p, 0.5), 0.5);
    B.quad(sec[i][q], sec[i][t], sec[i + 1][t], sec[i + 1][q], [m[0] - c[0], m[1] - c[1], m[2] - c[2]]);
  }
  B.tri(...sec[2].map((v) => V(v.p, [495, 887])), [0, -1, 0]);

  // strips left standing in the slot: [x, lean x, height, flop z, width]
  for (const [x, lx, ht, fz, w] of [
    [-0.078, -0.014, 0.026, 0.022, 0.013], [-0.060, 0.008, 0.035, -0.012, 0.010],     [0.010, -0.022, 0.021, -0.028, 0.012], [0.030, 0.024, 0.029, 0.016, 0.010],
  ]) {
    const y = h + dh - 0.001, z = 0.003;
    ribbon(paper, [[x, y, z], [x + lx * 0.4, y + ht, z + fz * 0.25], [x + lx, y + ht * 0.72, z + fz]], [1, 0, 0], w);
  }
  return B.geo();
}

// a paper ribbon through the given points, width along `side`
function ribbon(B, pts, side, w) {
  const u = 690 + rnd() * 300, v = 30 + rnd() * 110;
  const s = unit(...side);
  const rows = pts.map((p, i) => [-0.5, 0.5].map((k) =>
    V([p[0] + s[0] * w * k, p[1] + s[1] * w * k, p[2] + s[2] * w * k], [u + k * 16, v + i * 46])));
  for (let i = 0; i < pts.length - 1; i++) B.quad(rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0]);
}

function binGeometry(paper) {
  const B = builder();
  const { hw0, hw1, hd0, hd1, r } = BIN;
  const at = (y, inset = 0) => ring(hw0 + (hw1 - hw0) * y / RIM - inset, hd0 + (hd1 - hd0) * y / RIM - inset, r - inset * 0.6);
  const lo = at(0), hi = at(RIM);
  const u = perimeter(hi).map((v) => v * 1000 * WPX);
  const by = (y) => 520 + (RIM - y) * 1000 * WPX;
  const nrm = (q) => unit(q[2], -(q[2] * q[2] * (hw1 - hw0) + q[3] * q[3] * (hd1 - hd0)) / RIM, q[3]);
  const wv = (i, y, uu = u[i]) => { const q = at(y)[i % 12]; return V([q[0], y, q[1]], [uu, by(y)], nrm(q)); };

  // rows up the split corner: [height, left edge, right edge, push out]
  const rows = [[0.085, 1.00, 1.00, 0], [0.142, 0.48, 0.80, 0.006], [0.196, 0.64, 0.24, 0.013], [0.252, 0.10, 0.44, 0.010], [RIM, 0.22, 0.08, 0.008]];
  const ys = [0, ...rows.map((q) => q[0])];

  for (let s = 0; s < 12; s++) {
    if (s === 6 || s === 7) continue;
    const t = (s + 1) % 12, hint = [hi[s][2] + hi[t][2], 0, hi[s][3] + hi[t][3]];
    if (s === 5) {                 // front face: stitched to the split corner's left side
      for (let i = 0; i < ys.length - 1; i++) B.tri(wv(5, 0), wv(6, ys[i]), wv(6, ys[i + 1]), hint);
      B.tri(wv(5, 0), wv(6, RIM), wv(5, RIM), hint);
    } else if (s === 8) {          // right face: stitched to its right side
      for (let i = 0; i < ys.length - 1; i++) B.tri(wv(9, 0, u[9]), wv(8, ys[i + 1]), wv(8, ys[i]), hint);
      B.tri(wv(9, 0, u[9]), wv(9, RIM, u[9]), wv(8, RIM), hint);
    } else {
      B.quad(wv(s, 0), wv(t, 0, u[s + 1]), wv(t, RIM, u[s + 1]), wv(s, RIM), hint);
    }
  }

  // the split corner itself
  const d = [Math.SQRT1_2, 0, Math.SQRT1_2];
  const lip = (side, i) => {
    const [y, l, rt, push] = rows[i], q = at(y), e = side ? 8 : 6, k = side ? rt : l;
    const x = q[e][0] + (q[7][0] - q[e][0]) * k + d[0] * push, z = q[e][1] + (q[7][1] - q[e][1]) * k + d[2] * push;
    return V([x, y, z], [u[e] + (u[7] - u[e]) * k, by(y)], nrm(q[side ? 8 : 6].map((v, n) => (n > 1 ? (v + q[7][n]) / 2 : v))));
  };
  for (const side of [0, 1]) {
    const e = side ? 8 : 6;
    B.tri(wv(6 + side * 2, 0), wv(7, 0, u[7]), lip(side, 0), d);   // below the split
    for (let i = 0; i < rows.length - 1; i++) {
      const a = wv(e, rows[i][0]), b = wv(e, rows[i + 1][0]), c = lip(side, i + 1), m = lip(side, i);
      B.tri(a, m, c, d); B.tri(a, c, b, d);
    }
    B.tri(wv(e, 0), lip(side, 0), wv(e, rows[0][0]), d);
  }

  // pale thickness of the broken wall
  for (const side of [0, 1]) for (let i = 0; i < rows.length - 1; i++) {
    const a = lip(side, i).p, b = lip(side, i + 1).p;
    const inw = (p, y) => [p[0] - d[0] * 0.0045, y, p[2] - d[2] * 0.0045];
    B.quad(V(a, [312, 876]), V(b, [400, 876]), V(inw(b, b[1]), [400, 926]), V(inw(a, a[1]), [312, 926]),
      side ? [-1, 0.2, 1] : [1, 0.2, -1]);
  }

  // dim inside seen through the split
  const deep = (y) => { const q = at(y); return [q[7][0] - 0.022, y, q[7][1] - 0.022]; };
  for (const [e, sgn] of [[6, 0], [8, 1]]) {
    const edge = (y) => { const q = at(y, 0.004); return [q[e][0], y, q[e][1]]; };
    const ev = sgn ? 1020 : 944;
    B.quad(V(edge(0.07), [312, ev]), V(deep(0.07), [312, 982]), V(deep(RIM), [508, 982]), V(edge(RIM), [508, ev]), d);
  }

  // inside wall down to the shreds, and the top of the pile
  const fy = 0.262, inner = at(fy, 0.007);
  for (let s = 0; s < 12; s++) {
    if (s === 6 || s === 7) continue;
    const t = (s + 1) % 12, hint = [-(hi[s][2] + hi[t][2]), 0.2, -(hi[s][3] + hi[t][3])];
    const half = s < 6 ? 0 : 8, x0 = 672 + (u[s] - u[half]) * 0.72, x1 = 672 + (u[s + 1] - u[half]) * 0.72;
    const top = half ? 352 : 308, base = top + 32;
    B.quad(V([inner[s][0], fy, inner[s][1]], [x0, base]), V([inner[t][0], fy, inner[t][1]], [x1, base]),
      V([hi[t][0], RIM, hi[t][1]], [x1, top]), V([hi[s][0], RIM, hi[s][1]], [x0, top]), hint);
  }
  const pile = inner.map((q) => q.slice());
  const c7 = deep(fy); pile[7] = [c7[0], c7[2], 0, 0];
  cap(B, pile, fy, 1, (x, z) => [812 + x * 1300, 948 + z * 800]);
  cap(B, lo, 0, -1, (x, z) => [150 + x * 950, 948 + z * 800]);

  // limp strips pushing out of the split: [height, sideways, reach, fall, width]
  const side = [d[0], 0, -d[2]];
  for (const [y, off, out, fall, w] of [
    [0.228, -0.004, 0.030, 0.062, 0.010], [0.205, 0.006, 0.040, 0.090, 0.009],
    [0.170, -0.006, 0.024, 0.058, 0.011],
    [0.245, 0.010, 0.023, 0.034, 0.012],
  ]) {
    const q = at(y)[7];
    const p = (o, dy, sw) => [q[0] + d[0] * o + side[0] * (off + sw), y + dy, q[1] + d[2] * o + side[2] * (off + sw)];
    ribbon(paper, [p(-0.016, -0.004, 0), p(out * 0.55, 0.003, off * 0.4), p(out, -fall * 0.4, off), p(out * 0.9, -fall, off * 1.7)], side, w);
  }
  // two more hanging over the rim under the lifted head
  for (const [z, len, w, k] of [[0.026, 0.055, 0.012, 0.010], [-0.020, 0.036, 0.010, -0.008]]) {
    ribbon(paper, [[hw1 - 0.022, 0.263, z - k], [hw1 + 0.003, RIM + 0.004, z], [hw1 + 0.009, RIM - len, z + k]], [0, 0, 1], w);
  }
  return B.geo();
}

function switchGeometry() {
  const B = builder();
  const x = 0.129, z = -0.004, y = HEAD.h, w = 0.0075, l = 0.015, h = 0.010, e = 0.002;
  const lo = [[-w, l], [w, l], [w, -l], [-w, -l]].map(([a, b]) => [x + a, y, z + b]);
  const hi = [[-w + e, l - e], [w - e, l - e], [w - e, -l + e], [-w + e, -l + e]].map(([a, b]) => [x + a, y + h, z + b]);
  const uv = [[524, 966], [586, 966], [586, 888], [524, 888]];
  B.quad(...hi.map((p, i) => V(p, uv[i])), [0, 1, 0]);
  const out = [[0, 0.2, 1], [1, 0.2, 0], [0, 0.2, -1], [-1, 0.2, 0]];
  for (let s = 0; s < 4; s++) {
    const t = (s + 1) % 4;
    B.quad(V(lo[s], [524, 888]), V(lo[t], [586, 888]), V(hi[t], [586, 894]), V(hi[s], [524, 894]), out[s]);
  }
  return B.geo();
}

export default function make() {
  const map = paint();
  seed = 99;
  const plastic = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0 });
  const paperMat = new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
  const mesh = (name, geo, mat) => { const m = new THREE.Mesh(geo, mat); m.name = name; return m; };

  const group = new THREE.Group();
  group.name = "paper shredder";

  const binPaper = builder();
  group.add(mesh("bin", binGeometry(binPaper), plastic));
  group.add(mesh("shreds", binPaper.geo(), paperMat));

  // the head: turned a little, and riding up on one side
  const head = new THREE.Group();
  head.name = "head";
  const headPaper = builder();
  head.add(mesh("head shell", headGeometry(headPaper), plastic));
  head.add(mesh("slot shreds", headPaper.geo(), paperMat));
  head.add(mesh("switch", switchGeometry(), plastic));
  const pivot = -0.147;
  const m = new THREE.Matrix4().makeTranslation(pivot, RIM, 0)
    .multiply(new THREE.Matrix4().makeRotationZ(THREE.MathUtils.degToRad(5)))
    .multiply(new THREE.Matrix4().makeTranslation(-pivot, 0, 0.002))
    .multiply(new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(-3.5)));
  m.decompose(head.position, head.quaternion, head.scale);
  group.add(head);
  return group;
}
