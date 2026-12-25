import * as THREE from "three";

// Engine timing light, lying on its side. Built in its own frame (mm):
// u = along the barrel (+ to the lens), v = the tool's "up", w = across it.
const S = 512, MM = 0.001;
const V = (u, v, w) => new THREE.Vector3(u, v, w);

function rng(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

// ---------------------------------------------------------------- shapes
const SIDES = 16, HOOD_SIDES = 20;
const PROFILE = [ // [u, radius]
  [-105, 19], [-99, 27.5], [28, 30], [44, 25], [66, 27], [94, 35], [105, 35], [105, 31.5], [95, 30.5],
];
const ARC = [0];
for (let i = 1; i < PROFILE.length; i++) ARC.push(ARC[i - 1] + Math.hypot(PROFILE[i][0] - PROFILE[i - 1][0], PROFILE[i][1] - PROFILE[i - 1][1]));
const KX = 512 / ARC[ARC.length - 1];     // barrel strip px per mm along
const BH = 256;                            // barrel strip height
const KY = BH / (2 * Math.PI * 29);
const arcAt = (u) => { // strip x (mm of arc) for a u on the outer skin
  for (let i = 1; i < 7; i++) {
    const [a] = PROFILE[i - 1], [b] = PROFILE[i];
    if (u <= b) return ARC[i - 1] + ((u - a) / (b - a)) * (ARC[i] - ARC[i - 1]);
  }
  return ARC[6];
};
const phiY = (deg) => ((180 - deg) / 360) * BH;

// handle: [u, v, half-depth, half-width]
const GRIP = [
  [-7, -20, 24, 17.5], [-14, -47, 18.5, 15.5], [-28, -82, 21.5, 18],
  [-43, -113, 19, 17], [-52, -132, 23.5, 19.5], [-55, -139, 20.5, 16.5],
];
const GA = [0];
for (let i = 1; i < GRIP.length; i++) GA.push(GA[i - 1] + Math.hypot(GRIP[i][0] - GRIP[i - 1][0], GRIP[i][1] - GRIP[i - 1][1]));
const GRIP_X = 300 / GA[GA.length - 1], GRIP_Y0 = 256, GRIP_H = 156;

// ---------------------------------------------------------------- texture
function noiseField(seed, cell) {
  const r = rng(seed), n = Math.ceil(S / cell) + 2, g = [];
  for (let i = 0; i < n * n; i++) g.push(r() * 2 - 1);
  return (x, y) => {
    const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0;
    let tx = fx - ix, ty = fy - iy;
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    const a = g[iy * n + ix], b = g[iy * n + ix + 1], c = g[(iy + 1) * n + ix], d = g[(iy + 1) * n + ix + 1];
    return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
  };
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d");
  const R = rng(91);

  const fill = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const dab = (x, y, rx, ry, rgb, a) => {
    c.save(); c.translate(x, y); c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
  };

  const GREY = "#434342", RED = "#6f3a33";

  // barrel strip
  fill(0, 0, 512, BH, GREY);
  const hx = ARC[4] * KX, lipx = ARC[7] * KX;
  fill(hx, 0, lipx - hx, BH, RED);
  const fade = c.createLinearGradient(hx, 0, lipx, 0); // palest at the lip
  fade.addColorStop(0, "rgba(170,132,118,0)"); fade.addColorStop(0.45, "rgba(170,132,118,0.04)"); fade.addColorStop(1, "rgba(170,132,118,0.24)");
  fill(hx, 0, lipx - hx, BH, fade);
  fill(lipx, 0, 512 - lipx, BH, "#2c2c2d");
  // handle strip and small pieces
  fill(0, GRIP_Y0, 300, GRIP_H, GREY);

  // ---- moulded detail on the barrel
  const groove = (x0, y0, x1, y1, wide = 1.6, a = 0.55) => {
    c.lineCap = "round";
    c.strokeStyle = `rgba(14,14,15,${a})`; c.lineWidth = wide;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy);
    let nx = -dy / l, ny = dx / l; if (ny < 0 || (ny === 0 && nx < 0)) { nx = -nx; ny = -ny; }
    c.strokeStyle = `rgba(163,163,160,${a * 0.6})`; c.lineWidth = 1.1;
    c.beginPath(); c.moveTo(x0 + nx * wide * 0.8, y0 + ny * wide * 0.8); c.lineTo(x1 + nx * wide * 0.8, y1 + ny * wide * 0.8); c.stroke();
  };
  // vents behind: slots on each flat
  const vx0 = arcAt(-91) * KX, vx1 = arcAt(-67) * KX;
  for (let j = -8; j < 8; j++) {
    const y = phiY(j * 22.5 + 11.25);
    if (Math.abs(j * 22.5 + 11.25) > 80 && Math.abs(j * 22.5 + 11.25) < 100) continue; // the seam
    groove(vx0, y, vx1, y, 4.6, 0.95);
  }
  // collars
  for (const u of [-59, 38]) { const x = arcAt(u) * KX; groove(x, 0, x, BH, 2, 0.6); }
  // parting seam, top and underside of the profile
  for (const p of [90, -90]) groove(ARC[1] * KX, phiY(p), hx, phiY(p), 1.3, 0.45);
  groove(hx, 0, hx, BH, 2.2, 0.6);
  // screws on the naming side
  const screw = (x, y, rx, ry) => {
    dab(x, y + 1.5, rx * 1.5, ry * 1.5, "170,170,172", 0.25);
    c.fillStyle = "#1d1d1f"; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill();
    c.fillStyle = "#66655f"; c.beginPath(); c.ellipse(x, y, rx * 0.6, ry * 0.6, 0, 0, 7); c.fill();
    c.strokeStyle = "#262625"; c.lineWidth = 1.3;
    c.beginPath(); c.moveTo(x - rx * 0.5, y + ry * 0.2); c.lineTo(x + rx * 0.5, y - ry * 0.2); c.stroke();
  };
  screw(arcAt(-50) * KX, phiY(-40), 4.4 * KX * 0.9, 4.4 * KY * 0.9);
  screw(arcAt(20) * KX, phiY(-40), 4.4 * KX * 0.9, 4.4 * KY * 0.9);

  // print: a pale pad-printed name on the side that faces up
  c.save();
  c.translate(arcAt(-15) * KX, phiY(3)); c.scale(KX, KY);
  c.textAlign = "center"; c.textBaseline = "middle";
  c.fillStyle = "#bdb6a2";
  c.font = "bold 10px Arial, sans-serif";
  const word = (t, y, wide) => {
    const m = c.measureText(t).width;
    c.save(); c.translate(0, y); c.scale(Math.min(1.15, wide / m), 1); c.fillText(t, 0, 0); c.restore();
  };
  word("TIMING LIGHT", -1, 72);
  c.fillRect(-36, 7, 72, 1);
  c.font = "bold 6.5px Arial, sans-serif";
  word("12 V   INDUCTIVE", 13.5, 62);
  c.restore();
  for (let i = 0; i < 260; i++) { // print worn thin, not gone
    const x = arcAt(-52) * KX + R() * 74 * KX, y = phiY(3) - 14 + R() * 40;
    dab(x, y, 1 + R() * 2.5, 1 + R() * 2, "67,67,66", 0.35);
  }

  // ---- handle: seams, grip panel, screw
  const gy = (deg) => GRIP_Y0 + ((180 - deg) / 360) * GRIP_H;
  for (const p of [90, -90]) groove(4, gy(p), 298, gy(p), 1.4, 0.55);
  const panel = (yc) => {
    const x0 = 58, x1 = 238, h = 21;
    c.lineWidth = 2;
    c.strokeStyle = "rgba(15,15,16,0.55)"; c.beginPath(); c.roundRect(x0, yc - h, x1 - x0, h * 2, 14); c.stroke();
    c.strokeStyle = "rgba(160,162,165,0.28)"; c.lineWidth = 1.2; c.beginPath(); c.roundRect(x0 + 1.5, yc - h + 2, x1 - x0, h * 2, 14); c.stroke();
  };
  panel(gy(0));
  screw(266, gy(0), 7, 6);

  // ---- the crack along the seam, from the rear edge, thinning away
  const crack = (pts, w0) => {
    const fine = [];
    for (let i = 1; i < pts.length; i++) for (let k = 0; k < 5; k++) {
      const t = k / 5;
      fine.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t + (R() - 0.5) * 1.6]);
    }
    fine.push(pts[pts.length - 1]);
    for (const [off, style, k] of [[2.2, "rgba(172,170,166,0.75)", 0.55], [0, "#0e0d0c", 1]]) {
      c.strokeStyle = style; c.lineCap = "round";
      for (let i = 1; i < fine.length; i++) {
        const f = 1 - i / fine.length;
        c.lineWidth = Math.max(0.35, w0 * f * k);
        c.beginPath(); c.moveTo(fine[i - 1][0], fine[i - 1][1] + off * (0.4 + f * 0.6)); c.lineTo(fine[i][0], fine[i][1] + off * (0.4 + f * 0.6)); c.stroke();
      }
    }
  };
  const cy = phiY(-84);
  crack([[0, cy + 5], [22, cy + 1], [44, cy + 4], [52, cy - 2], [86, cy], [112, cy - 3], [146, cy - 1], [172, cy]], 6);
  crack([[0, phiY(92)], [30, phiY(90)], [58, phiY(93)], [84, phiY(90)]], 4);

  // ---- lens: dull grey glass (square 304..400 x 260..356)
  const LX = 352, LY = 308, LR = 47;
  fill(302, 258, 100, 100, "#8b9395");
  let g = c.createLinearGradient(LX - LR, LY - LR, LX + LR, LY + LR);
  g.addColorStop(0, "rgba(212,224,226,0.5)"); g.addColorStop(0.45, "rgba(120,126,126,0)"); g.addColorStop(1, "rgba(40,44,46,0.3)");
  fill(302, 258, 100, 100, g);
  for (const [r, col, w] of [[34, "rgba(45,50,52,0.45)", 2], [31.5, "rgba(200,206,204,0.3)", 1.2], [17, "rgba(45,50,52,0.3)", 1.5]]) {
    c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(LX, LY, r, 0, 7); c.stroke();
  }
  c.strokeStyle = "rgba(225,230,228,0.4)"; c.lineWidth = 4;
  c.beginPath(); c.arc(LX, LY, 39, Math.PI * 1.05, Math.PI * 1.4); c.stroke();
  c.beginPath(); c.arc(LX, LY, 39, Math.PI * 0.1, Math.PI * 0.32); c.stroke();
  // dust lying in the lens's low corner (canvas bottom = the ground side)
  for (let i = 0; i < 700; i++) {
    const a = Math.PI / 2 + (R() + R() - 1) * 1.45, r = LR - Math.pow(R(), 2.2) * 24;
    dab(LX + Math.cos(a) * r, LY + Math.sin(a) * r, 2 + R() * 5, 2 + R() * 4, "180,167,136", 0.13);
  }

  // ---- reflector (square 404..500): dim, round
  const DX = 454, DY = 308;
  fill(404, 258, 100, 100, "#66665f");
  g = c.createRadialGradient(DX - 8, DY - 8, 4, DX, DY, 50);
  g.addColorStop(0, "#2f2d28"); g.addColorStop(0.22, "#6e6a5c"); g.addColorStop(0.5, "#5b584d"); g.addColorStop(1, "#24231f");
  fill(404, 258, 100, 100, g);
  for (const r of [42, 34, 25, 15]) {
    c.strokeStyle = "rgba(196,188,160,0.45)"; c.lineWidth = 1.6; c.beginPath(); c.arc(DX, DY, r, 0, 7); c.stroke();
    c.strokeStyle = "rgba(14,13,11,0.55)"; c.beginPath(); c.arc(DX, DY, r - 2, 0, 7); c.stroke();
  }
  fill(504, 258, 8, 20, "#7d786a"); // bulb glass
  fill(504, 280, 8, 24, "#868e8f"); // broken glass edge

  // ---- rear cap (304..368 x 360..424)
  fill(302, 358, 68, 68, GREY);
  c.strokeStyle = "rgba(14,14,15,0.6)"; c.lineWidth = 2; c.beginPath(); c.arc(336, 392, 25, 0, 7); c.stroke();
  for (const dy of [-13, -5, 5, 13]) {
    const hw = Math.sqrt(21 * 21 - dy * dy) - 3;
    groove(336 - hw, 392 + dy, 336 + hw, 392 + dy, 3.4, 0.9);
  }
  // canvas y = v-axis here (see uv): crack continues in from the underside edge
  c.strokeStyle = "#0e0d0c"; c.lineCap = "round";
  [[336, 423, 334, 416, 2.8], [334, 416, 336, 409, 1.8], [336, 409, 335, 402, 0.9]].forEach(([a, b, d, e, w]) => {
    c.lineWidth = w; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke();
  });

  // ---- trigger (0..96 x 416..512) and cable (112..400 x 432..496)
  fill(0, 414, 98, 98, RED);
  fill(108, 430, 292, 68, "#31302f");
  for (let x = 116; x < 160; x += 9) groove(x, 432, x, 496, 2.4, 0.7); // strain-relief ribs
  fill(408, 430, 40, 40, "#2b2a29");
  dab(428, 450, 12, 12, "150,110,78", 0.95); // torn copper

  // ---- grain and slow unevenness over everything
  const img = c.getImageData(0, 0, S, S), d = img.data;
  const slow = noiseField(5, 46), mid = noiseField(17, 17), fine = noiseField(29, 2);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    // grease film on the handle: one soft, even, dull film where the hand held it
    if (x < 300 && y >= GRIP_Y0 && y < GRIP_Y0 + GRIP_H) {
      const e = x + slow(x, y) * 14 + mid(x, y) * 4;
      const a = 0.58 * THREE.MathUtils.smoothstep(e, 24, 82) * (1 - THREE.MathUtils.smoothstep(e, 196, 258));
      d[i] += (29 - d[i]) * a; d[i + 1] += (21 - d[i + 1]) * a; d[i + 2] += (11 - d[i + 2]) * a;
    }
    const k = 1 + slow(x, y) * 0.07 + mid(x, y) * 0.035 + fine(x, y) * 0.065;
    d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
  }
  c.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- mesh builder
function builder() {
  const P = [], N = [], T = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  return {
    // each corner: { p, n, uv:[canvas x, canvas y] }
    tri(q, r, s) {
      a.subVectors(r.p, q.p); b.subVectors(s.p, q.p); a.cross(b);
      n.copy(q.n).add(r.n).add(s.n);
      const list = a.dot(n) < 0 ? [q, s, r] : [q, r, s];
      for (const k of list) {
        P.push(k.p.x, k.p.y, k.p.z); N.push(k.n.x, k.n.y, k.n.z);
        T.push(k.uv[0] / S, 1 - k.uv[1] / S);
      }
    },
    quad(q, r, s, t) { this.tri(q, r, s); this.tri(q, s, t); },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(T, 2));
      return g;
    },
  };
}

const rad = THREE.MathUtils.degToRad;
// join two closed rings that may have different counts; corners carry .deg
function stitch(B, a, b) {
  let i = 0, j = 0;
  while (i < a.length - 1 || j < b.length - 1) {
    if (j >= b.length - 1 || (i < a.length - 1 && a[i + 1].deg <= b[j + 1].deg)) B.tri(a[i], a[++i], b[j]);
    else B.tri(a[i], b[j + 1], b[j++]);
  }
}
const ringPt = (u, r, deg) => V(u, r * Math.sin(rad(deg)), r * Math.cos(rad(deg)));

function barrel(B) {
  const segN = [];
  for (let i = 1; i < PROFILE.length; i++) {
    const du = PROFILE[i][0] - PROFILE[i - 1][0], dr = PROFILE[i][1] - PROFILE[i - 1][1], l = Math.hypot(du, dr);
    segN.push([-dr / l, du / l]);
  }
  // soft joins along the flare and the long body; everything else is a real fold
  const soft = new Set([3, 4]);
  const nAt = (seg, pt) => {
    let [x, y] = segN[seg];
    if (soft.has(pt)) { x = segN[pt - 1][0] + segN[pt][0]; y = segN[pt - 1][1] + segN[pt][1]; const l = Math.hypot(x, y); x /= l; y /= l; }
    return [x, y];
  };
  const sidesAt = (pt) => (pt <= 3 ? SIDES : HOOD_SIDES);
  for (let i = 0; i < PROFILE.length - 1; i++) {
    const ring = (pt) => {
      const n = sidesAt(pt), out = [];
      for (let k = 0; k <= n; k++) {
        const deg = -180 + (k * 360) / n, [nu, nr] = nAt(i, pt);
        out.push({
          deg,
          p: ringPt(PROFILE[pt][0], PROFILE[pt][1], deg),
          n: V(nu, nr * Math.sin(rad(deg)), nr * Math.cos(rad(deg))),
          uv: [Math.min(511.5, Math.max(0.5, ARC[pt] * KX)), Math.min(BH - 0.5, Math.max(0.5, phiY(deg)))],
        });
      }
      return out;
    };
    const a = ring(i), b = ring(i + 1);
    if (a.length === b.length) for (let k = 0; k < a.length - 1; k++) B.quad(a[k], b[k], b[k + 1], a[k + 1]);
    else stitch(B, a, b);
  }
  const cap = [];
  for (let j = 0; j < SIDES; j++) {
    const p = ringPt(-105, 19, j * 22.5);
    cap.push({ p, n: V(-1, 0, 0), uv: [336 + (p.z / 19) * 31, 392 - (p.y / 19) * 31] });
  }
  for (let j = 1; j < SIDES - 1; j++) B.tri(cap[0], cap[j], cap[j + 1]);
}

function grip(B) {
  const rings = GRIP.map(([u, v, a, b], i) => {
    const p0 = GRIP[Math.max(0, i - 1)], p1 = GRIP[Math.min(GRIP.length - 1, i + 1)];
    const tu = p1[0] - p0[0], tv = p1[1] - p0[1], l = Math.hypot(tu, tv);
    const e = V(-tv / l, tu / l, 0); // forward, square to the handle
    const pts = [];
    for (let j = 0; j <= 8; j++) {
      const deg = -180 + 22.5 + j * 45, c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
      // a little squarer than an ellipse
      const sq = (x) => Math.sign(x) * Math.pow(Math.abs(x), 0.85);
      pts.push({
        p: V(u, v, 0).addScaledVector(e, a * sq(s)).add(V(0, 0, b * sq(c))),
        n: e.clone().multiplyScalar(s / a).add(V(0, 0, c / b)).normalize(),
        uv: [2 + GA[i] * GRIP_X * 0.985, GRIP_Y0 + ((180 - deg) / 360) * GRIP_H],
      });
    }
    return pts;
  });
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < 8; j++)
    B.quad(rings[i][j], rings[i + 1][j], rings[i + 1][j + 1], rings[i][j + 1]);
  // heel
  const last = rings[rings.length - 1].slice(0, 8);
  const down = V(-0.4, -0.92, 0).normalize();
  const heel = last.map((k) => ({ p: k.p, n: down, uv: [292 + (k.p.x + 55) * 0.2, GRIP_Y0 + 78 + k.p.z * 1.2] }));
  for (let j = 1; j < 7; j++) B.tri(heel[0], heel[j], heel[j + 1]);
}

function trigger(B) {
  const out = [[2, -26], [19, -29], [13.5, -44], [13, -56], [19, -69], [8, -68], [0, -48]];
  const uv = (u, v) => [20 + u * 2.6, 512 - (v + 74) * 1.85];
  const tris = THREE.ShapeUtils.triangulateShape(out.map(([u, v]) => new THREE.Vector2(u, v)), []);
  for (const w of [5.5, -5.5]) for (const t of tris) {
    const k = t.map((i) => ({ p: V(out[i][0], out[i][1], w), n: V(0, 0, Math.sign(w)), uv: uv(...out[i]) }));
    B.tri(...k);
  }
  const area = THREE.ShapeUtils.area(out.map(([u, v]) => new THREE.Vector2(u, v)));
  out.forEach((p, i) => {
    const q = out[(i + 1) % out.length];
    const n = V(q[1] - p[1], p[0] - q[0], 0).normalize().multiplyScalar(area > 0 ? 1 : -1);
    const k = (pt, w, x) => ({ p: V(pt[0], pt[1], w), n, uv: [x, 440 + w * 2] });
    B.quad(k(p, 5.5, 30), k(q, 5.5, 60), k(q, -5.5, 60), k(p, -5.5, 30));
  });
}

// lens, with a third broken out toward the upper front
const LENS_U = 101.5, LENS_R = 31.3;
function lensParts(glass, B) {
  // canvas: x follows the viewer's right (v), bottom is the ground side (-w)
  const map = (p) => [352 + (p.y / LENS_R) * 47, 308 - (p.z / LENS_R) * 47];
  const pts = [];
  for (let d = 18; d <= 252; d += 18) pts.push(ringPt(LENS_U, LENS_R, d));
  const a = pts[pts.length - 1], b = pts[0];
  const jag = [[-17, -10], [-4, 0], [-6, 9], [4, 17]].map(([v, w]) => V(LENS_U, v, w)); // break line from a to b
  const all = pts.concat(jag);
  const tris = THREE.ShapeUtils.triangulateShape(all.map((p) => new THREE.Vector2(p.y, p.z)), []);
  for (const t of tris) glass.tri(...t.map((i) => ({ p: all[i], n: V(1, 0, 0), uv: map(all[i]) })));
  // the broken wall of the glass
  const line = [a, ...jag, b];
  for (let i = 0; i < line.length - 1; i++) {
    const p = line[i], q = line[i + 1];
    const n = V(0, q.z - p.z, -(q.y - p.y)).normalize();
    if (n.z + n.y * -1 < 0) n.negate(); // into the hole (+w, -v)
    const k = (pt, du, x) => ({ p: V(pt.x - du, pt.y, pt.z), n, uv: [x, 283 + i * 3] });
    glass.quad(k(p, 0, 505), k(q, 0, 511), k(q, 1.5, 511), k(p, 1.5, 505));
  }
  // dim reflector dish behind, and its bulb
  const rmap = (p) => [454 + (p.y / 31) * 47, 308 - (p.z / 31) * 47];
  const toAxis = (p, r) => V(1, -(p.y / r) * 0.7, -(p.z / r) * 0.7).normalize();
  const outer = [], inner = [];
  for (let j = 0; j <= HOOD_SIDES; j++) {
    const deg = (j * 360) / HOOD_SIDES, p = ringPt(95, 30.5, deg);
    outer.push({ deg, p, n: toAxis(p, 30.5), uv: rmap(p) });
  }
  for (let j = 0; j <= 6; j++) { const p = ringPt(76, 14, j * 60); inner.push({ deg: j * 60, p, n: toAxis(p, 30), uv: rmap(p) }); }
  stitch(B, outer, inner);
  for (let j = 1; j < 5; j++) B.tri(inner[0], inner[j], inner[j + 1]);
  const tip = V(85, 0, 0), base = [];
  for (let j = 0; j < 5; j++) base.push(ringPt(76, 5, j * 72));
  for (let j = 0; j < 5; j++) {
    const p = base[j], q = base[(j + 1) % 5];
    const n = p.clone().add(q).multiplyScalar(0.5).setX(0).normalize().add(V(0.4, 0, 0)).normalize();
    B.tri({ p, n, uv: [505, 276] }, { p: q, n, uv: [511, 276] }, { p: tip, n, uv: [508, 260] });
  }
}

function cable(B, floor) {
  // limp stub: out of the heel, down to the ground, then slack along it
  const path = [
    [-53, -136, 0, 8], [-59, -147, 0.45, 5.8], [-67, -155, 1, 4.8],
    [-80, -159.5, 1, 4.8], [-94, -159.5, 1, 4.8], [-108, -162, 1, 4.8],
  ].map(([u, v, drop, r]) => ({ c: V(u, v, (floor(u, v) + r * 0.71) * drop), r }));
  const xs = [112, 160, 220, 280, 340, 398];
  const rings = path.map((s, i) => {
    const t = path[Math.min(path.length - 1, i + 1)].c.clone().sub(path[Math.max(0, i - 1)].c).normalize();
    const e1 = new THREE.Vector3(0, 0, 1).cross(t).normalize(), e2 = t.clone().cross(e1).normalize();
    const out = [];
    for (let j = 0; j <= 4; j++) {
      const a = rad(j * 90 + 45);
      const n = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a));
      out.push({ p: s.c.clone().addScaledVector(n, s.r), n, uv: [xs[i], 434 + j * 15] });
    }
    return { out, t };
  });
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < 4; j++)
    B.quad(rings[i].out[j], rings[i + 1].out[j], rings[i + 1].out[j + 1], rings[i].out[j + 1]);
  const end = rings[rings.length - 1];
  const cap = end.out.slice(0, 4).map((k, j) => ({
    p: k.p, n: end.t, uv: [428 + 17 * Math.cos(rad(j * 90)), 450 + 17 * Math.sin(rad(j * 90))],
  }));
  for (let j = 1; j < 3; j++) B.tri(cap[0], cap[j], cap[j + 1]);
}

// ---------------------------------------------------------------- resting pose
// lay it w-up, then rock it until the middle of its weight is as low as it goes
function settle(points, com) {
  const base = new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, -1), V(0, 1, 0));
  const flat = points.map((p) => p.clone().applyMatrix4(base));
  const cm = com.clone().applyMatrix4(base);
  const q = new THREE.Vector3(), e = new THREE.Euler();
  const height = (x, z) => {
    e.set(x, 0, z);
    let low = Infinity;
    for (const p of flat) low = Math.min(low, q.copy(p).applyEuler(e).y);
    return q.copy(cm).applyEuler(e).y - low;
  };
  let x = 0, z = 0, best = height(0, 0);
  for (let step = 0.05; step > 0.00005; step *= 0.7) {
    for (let moved = true; moved;) {
      moved = false;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const h = height(x + dx * step, z + dz * step);
        if (h < best - 1e-6) { best = h; x += dx * step; z += dz * step; moved = true; break; }
      }
    }
  }
  const tilt = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, 0, z));
  const m = tilt.multiply(base);
  let low = Infinity;
  for (const p of points) low = Math.min(low, q.copy(p).applyMatrix4(m).y);
  return { m, low };
}

export default function make() {
  const tex = paint();
  const plastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.02 });
  const glassMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, metalness: 0.1 });

  const body = builder(), trig = builder(), glass = builder(), cord = builder();
  barrel(body);
  grip(body);
  trigger(trig);
  lensParts(glass, body);

  const bodyGeo = body.geo(), trigGeo = trig.geo(), lensGeo = glass.geo();
  const points = [];
  for (const g of [bodyGeo, trigGeo, lensGeo]) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) points.push(new THREE.Vector3().fromBufferAttribute(p, i));
  }
  const { m, low } = settle(points, V(-8, -28, 0));
  // w of the ground under (u, v)
  const el = m.elements;
  const floor = (u, v) => (low - el[1] * u - el[5] * v) / el[9];
  cable(cord, floor);
  const cordGeo = cord.geo();

  const parts = [
    ["body", bodyGeo, plastic], ["trigger", trigGeo, plastic],
    ["lens", lensGeo, glassMat], ["cable", cordGeo, plastic],
  ];
  const pose = new THREE.Matrix4().makeScale(MM, MM, MM)
    .multiply(new THREE.Matrix4().makeRotationY(rad(-15)))
    .multiply(new THREE.Matrix4().makeTranslation(0, -low, 0))
    .multiply(m);
  const box = new THREE.Box3();
  for (const [, g] of parts) { g.applyMatrix4(pose); g.computeBoundingBox(); box.union(g.boundingBox); }
  const mid = box.getCenter(new THREE.Vector3());

  const group = new THREE.Group();
  group.name = "timing light";
  for (const [name, g, mat] of parts) {
    g.translate(-mid.x, -box.min.y, -mid.z);
    g.normalizeNormals();
    const mesh = new THREE.Mesh(g, mat);
    mesh.name = name;
    group.add(mesh);
  }
  return group;
}
