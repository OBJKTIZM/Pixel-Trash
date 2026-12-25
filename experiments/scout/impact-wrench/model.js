import * as THREE from "three";

// Air impact wrench. Built upright in "tool space" in millimetres:
// u = along the drive axis (nose +), v = up the tool (grip goes -v), w = thickness.
// Then laid on its side, tilted until the grip foot touches, and turned 15 degrees.

const TAU = Math.PI * 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- mesh builder
function builder() {
  const pos = [], nor = [], uv = [];
  return {
    // corners: {p, n, t}; winding is set from the normals
    tri(a, b, c, out) {
      const face = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
      const ref = out || a.n.clone().add(b.n).add(c.n);
      if (face.dot(ref) < 0) [b, c] = [c, b];
      const flat = face.normalize();
      if (flat.dot(ref) < 0) flat.negate();
      for (const k of [a, b, c]) {
        pos.push(k.p.x, k.p.y, k.p.z);
        const n = k.n || flat;
        nor.push(n.x, n.y, n.z);
        uv.push(k.t[0] / 512, 1 - k.t[1] / 512);
      }
    },
    quad(a, b, c, d, out) { this.tri(a, b, c, out); this.tri(a, c, d, out); },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return g;
    },
  };
}

// ---------------------------------------------------------------- body profile
const SIDES = 16;
const K = 1.6, BX = 8, BY = 210, RREF = 40;            // body unwrap
const CAP = [[-110, 27], [-99, 36.5, 1], [-82, 36.5]];
const CASE = [[-82, 36.5], [-38, 36.5, 1], [-32, 40, 1], [30, 40], [51, 35], [66, 26, 1], [73, 17, 1], [88, 16]];
const PROFILE = CAP.concat(CASE.slice(1));
const ARC = PROFILE.reduce((a, p, i) => { a.push(i ? a[i - 1] + Math.hypot(p[0] - PROFILE[i - 1][0], p[1] - PROFILE[i - 1][1]) : 0); return a; }, []);
const sOfU = (u) => {
  for (let i = 1; i < PROFILE.length; i++) if (u <= PROFILE[i][0]) {
    const f = (u - PROFILE[i - 1][0]) / (PROFILE[i][0] - PROFILE[i - 1][0]);
    return ARC[i - 1] + f * (ARC[i] - ARC[i - 1]);
  }
  return ARC[ARC.length - 1];
};
const bx = (s) => BX + s * K;
const by = (th) => BY - th * RREF * K;                 // th = 0 on the top side (+w)

// cap rear face and nose face, planar
const CF = { x: 420, y: 258, k: 2.05 };
const NF = { x: 398, y: 362, k: 2.2 };

function revolve(b, prof, sStart) {
  const segN = prof.slice(1).map((p, i) => {
    const du = p[0] - prof[i][0], dr = p[1] - prof[i][1], l = Math.hypot(du, dr);
    return [-dr / l, du / l];
  });
  const nAt = (seg, end) => {
    const j = seg + end, hard = prof[j][2];
    const other = end ? seg + 1 : seg - 1;
    let [a, c] = segN[seg];
    if (!hard && segN[other]) { a += segN[other][0]; c += segN[other][1]; }
    const l = Math.hypot(a, c);
    return [a / l, c / l];
  };
  let s = sStart;
  for (let i = 0; i < prof.length - 1; i++) {
    const len = Math.hypot(prof[i + 1][0] - prof[i][0], prof[i + 1][1] - prof[i][1]);
    for (let j = 0; j < SIDES; j++) {
      const corner = (end, jj) => {
        const th = -Math.PI + (jj / SIDES) * TAU;
        const [u, r] = prof[i + end], n = nAt(i, end);
        return {
          p: V(u, r * Math.sin(th), r * Math.cos(th)),
          n: V(n[0], n[1] * Math.sin(th), n[1] * Math.cos(th)),
          t: [bx(s + end * len), by(th)],
        };
      };
      b.quad(corner(0, j), corner(1, j), corner(1, j + 1), corner(0, j + 1));
    }
    s += len;
  }
}

// flat end of the body: no centre point
function disc(b, u, r, dir, area) {
  const n = V(dir, 0, 0);
  const pt = (j) => {
    const th = -Math.PI + (j / SIDES) * TAU, v = r * Math.sin(th), w = r * Math.cos(th);
    return { p: V(u, v, w), n, t: [area.x + dir * v * area.k, area.y - w * area.k] };
  };
  for (let j = 1; j < SIDES - 1; j++) b.tri(pt(0), pt(j), pt(j + 1));
}

// ---------------------------------------------------------------- grip
const GS = 10;
// centre u, v, half depth (front-back), half thickness
const GRIP = [
  [-47, -28, 27, 19], [-51, -50, 21, 17], [-56.5, -79, 20.5, 18],
  [-64, -107, 23, 19.5], [-72.5, -132, 21.5, 18], [-80.5, -151, 25, 20.5],
];
const GARC = GRIP.reduce((a, p, i) => { a.push(i ? a[i - 1] + Math.hypot(p[0] - GRIP[i - 1][0], p[1] - GRIP[i - 1][1]) : 0); return a; }, []);
const GL = GARC[GARC.length - 1];
const GT = { x: 362, y: 8, w: 144, h: 180 };
const gx = (phi) => GT.x + ((phi + Math.PI / 2) / TAU) * GT.w;   // top side in the middle
const gy = (s) => GT.y + (s / GL) * GT.h;
const PHI = (j) => -Math.PI / 2 + (j / GS) * TAU;

function gripDir(i) {
  const a = GRIP[Math.max(0, i - 1)], c = GRIP[Math.min(GRIP.length - 1, i + 1)];
  return V(c[0] - a[0], c[1] - a[1], 0).normalize();
}
const gripRings = GRIP.map((g, i) => {
  const d = gripDir(i), front = V(-d.y, d.x, 0);        // points to +u
  return Array.from({ length: GS }, (_, j) => {
    const c = Math.cos(PHI(j)), s = Math.sin(PHI(j));
    const sq = (x) => Math.sign(x) * Math.pow(Math.abs(x), 0.85);
    return V(g[0], g[1], 0).addScaledVector(front, g[2] * sq(c)).add(V(0, 0, g[3] * sq(s)));
  });
});
function gripNormals() {
  const n = gripRings.map((r) => r.map(() => V(0, 0, 0)));
  for (let i = 0; i < GRIP.length; i++) for (let j = 0; j < GS; j++) {
    const along = gripRings[Math.min(i + 1, GRIP.length - 1)][j].clone().sub(gripRings[Math.max(i - 1, 0)][j]);
    const around = gripRings[i][(j + 1) % GS].clone().sub(gripRings[i][(j + GS - 1) % GS]);
    n[i][j] = around.cross(along).normalize();
    const out = gripRings[i][j].clone().sub(V(GRIP[i][0], GRIP[i][1], 0));
    if (n[i][j].dot(out) < 0) n[i][j].negate();
  }
  return n;
}

// point on the grip surface at length s, ring corner j
function gripAt(s, j) {
  let i = 0;
  while (i < GRIP.length - 2 && s > GARC[i + 1]) i++;
  const f = (s - GARC[i]) / (GARC[i + 1] - GARC[i]);
  return gripRings[i][j].clone().lerp(gripRings[i + 1][j], f);
}
const PEEL = 101;   // length down the grip where the rubber still holds

// ---------------------------------------------------------------- texture
function hash(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const a = f(x - X), b = f(y - Y), c = f(z - Z);
  const l = (p, q, t) => p + (q - p) * t;
  const h = (i, j, k) => hash(X + i, Y + j, Z + k);
  return l(l(l(h(0, 0, 0), h(1, 0, 0), a), l(h(0, 1, 0), h(1, 1, 0), a), b),
    l(l(h(0, 0, 1), h(1, 0, 1), a), l(h(0, 1, 1), h(1, 1, 1), a), b), c);
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((c, i) => c + (b[i] - c) * t);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

const ALU = hex("#6f6d68"), GREEN = hex("#566250"), RUBBER = hex("#31302e"),
  TRIG = hex("#413f3b"), DSTEEL = hex("#55534e"), GREASE = hex("#2e2a23"), INNER = hex("#43403b");

// grain plus slow unevenness, p in millimetres
function plain(base, p, x, y, amt = 1) {
  const slow = (noise(p[0] / 24 + 7, p[1] / 24, p[2] / 24) - 0.5) * 0.07 + (noise(p[0] / 9, p[1] / 9 + 3, p[2] / 9) - 0.5) * 0.02;
  const grain = (noise(x / 1.7, y / 1.7, 5) - 0.5) * 0.1;
  const k = 1 + (slow + grain) * amt;
  return base.map((c) => c * k);
}
// one soft film at the nose, fading out over about 25 mm
const greaseAmt = (u, p) => smooth(59, 80, u + (noise(p[0] / 9, p[1] / 9, p[2] / 9 + 9) - 0.5) * 5);

function uOfS(s) {
  for (let i = 1; i < PROFILE.length; i++) if (s <= ARC[i] || i === PROFILE.length - 1) {
    const f = clamp((s - ARC[i - 1]) / (ARC[i] - ARC[i - 1]));
    return [PROFILE[i - 1][0] + f * (PROFILE[i][0] - PROFILE[i - 1][0]), PROFILE[i - 1][1] + f * (PROFILE[i][1] - PROFILE[i - 1][1])];
  }
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const g = cv.getContext("2d");

  const fill = (x0, y0, x1, y1, fn) => {
    const img = g.createImageData(x1 - x0, y1 - y0);
    for (let y = y0, i = 0; y < y1; y++) for (let x = x0; x < x1; x++, i += 4) {
      const c = fn(x, y);
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    }
    g.putImageData(img, x0, y0);
  };
  fill(0, 0, 512, 512, () => ALU);

  // body unwrap: cap, motor housing, hammer case, nose
  const bodyW = Math.ceil(bx(ARC[ARC.length - 1])) + 6;
  fill(0, 0, bodyW, 418, (x, y) => {
    const s = (x - BX) / K, th = Math.max(-Math.PI, Math.min(Math.PI, (BY - y) / (RREF * K)));
    const [u, r] = uOfS(Math.max(0, s));
    const p = [u, r * Math.sin(th), r * Math.cos(th)];
    if (u < -82) return plain(GREEN, p, x, y, 1.25);
    let c = plain(ALU, p, x, y, 0.6);
    // one soft, slightly paler band where the widest part has been rubbed
    const e = u + (noise(p[0] / 16 + 4, p[1] / 16, p[2] / 16) - 0.5) * 10;
    const rub = smooth(-8, 8, e) * (1 - smooth(28, 44, e));
    c = c.map((v) => v * (1 + 0.19 * rub));
    const gr = greaseAmt(u, p);
    return mix(c, GREASE, gr * 0.8);
  });

  // soft groove: dark line with a light edge beside it
  const groove = (x0, y0, x1, y1, dx = 1.8, dy = 0, a = 0.55) => {
    g.lineCap = "butt";
    g.lineWidth = 1.8; g.strokeStyle = `rgba(30,28,24,${a})`;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.lineWidth = 1.4; g.strokeStyle = `rgba(190,187,176,${a * 0.5})`;
    g.beginPath(); g.moveTo(x0 + dx, y0 + dy); g.lineTo(x1 + dx, y1 + dy); g.stroke();
  };
  const full = (u, a) => groove(bx(sOfU(u)), by(Math.PI), bx(sOfU(u)), by(-Math.PI), 1.8, 0, a);
  full(-82, 0.8); full(-78, 0.3); full(-38, 0.5); full(-32, 0.3); full(73.3, 0.45);

  // label on the top of the hammer case
  {
    const cx = bx(sOfU(-2)), cy = by(0);
    g.save();
    g.translate(cx, cy);
    g.fillStyle = "rgba(36,35,32,0.9)";
    g.beginPath(); g.roundRect(-42, -25, 84, 50, 4); g.fill();
    g.strokeStyle = "rgba(180,176,160,0.5)"; g.lineWidth = 1;
    g.beginPath(); g.roundRect(-39.5, -22.5, 79, 45, 2); g.stroke();
    g.fillStyle = "#b0a993"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 19px 'Arial Narrow', Arial, sans-serif"; g.fillText("1/2 IN", 0, -10, 72);
    g.font = "bold 11px 'Arial Narrow', Arial, sans-serif"; g.fillText("90 PSI MAX", 0, 6, 72);
    g.font = "8px 'Arial Narrow', Arial, sans-serif"; g.fillText("WEAR EYE GUARDS", 0, 17, 72);
    g.restore();
    // faded unevenly
    for (let i = 0; i < 240; i++) {
      const x = cx - 40 + hash(i, 1, 2) * 80, y = cy - 23 + hash(i, 3, 4) * 46;
      g.fillStyle = `rgba(125,123,116,${0.05 + 0.1 * smooth(cx - 10, cx + 40, x)})`;
      g.beginPath(); g.arc(x, y, 2 + hash(i, 5, 6) * 4, 0, TAU); g.fill();
    }
  }

  // direction valve: a low round button with arrow letters, on the motor housing
  const round = (x, y, rx, ry, fillStyle) => { g.fillStyle = fillStyle; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
  {
    const x = bx(sOfU(-59)), y = by(-0.02);
    round(x + 1, y + 1.5, 13, 14, "rgba(190,187,176,0.45)");
    round(x - 0.6, y - 1, 13, 14, "rgba(30,28,24,0.75)");
    round(x, y, 10, 11, "#55534e");
    g.fillStyle = "#34332f";
    g.fillRect(x - 9, y - 2, 18, 4);
    g.fillStyle = "#38362f"; g.font = "bold 13px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("F", x, y - 23); g.fillText("R", x, y + 24);
  }

  // four screws on the cap chamfer; one is gone
  const screwS = ARC[1] * 0.52;
  for (const th of [Math.PI / 4, -Math.PI / 4, 3 * Math.PI / 4, -3 * Math.PI / 4]) {
    const x = bx(screwS), y = by(th), rx = 8.4, ry = 8.4 * 1.25;
    const gone = th === Math.PI / 4;
    round(x + 1.2, y + 1.4, rx + 1, ry + 1, "rgba(160,170,145,0.55)");
    round(x - 0.5, y - 0.6, rx + 0.6, ry + 0.6, "rgba(24,26,20,0.85)");
    if (gone) {
      round(x, y, rx, ry, "#34332a");
      round(x + 0.8, y + 1, rx - 2.2, ry - 3, "#66624f");       // thread inside the bore
      round(x, y, rx - 3.8, ry - 5, "#1f1e19");
    } else {
      round(x, y, rx - 1.4, ry - 1.8, "#85827a");
      round(x + 0.5, y + 0.6, rx - 2.6, ry - 3.2, "#6d6b66");
      g.fillStyle = "#22211e"; g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = i * TAU / 6 + th;
        g[i ? "lineTo" : "moveTo"](x + 3.3 * Math.cos(a), y + 4 * Math.sin(a));
      }
      g.fill();
    }
  }

  // hairline crack: short pieces, thinning to nothing
  const crack = (pts, w) => {
    const all = [];
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < 7; j++) {
      const f = j / 7;
      all.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f + (hash(i, j, 3) - 0.5) * 2.2,
        pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f + (hash(i, j, 8) - 0.5) * 2.2]);
    }
    all.push(pts[pts.length - 1]);
    g.lineCap = "round";
    for (let i = 0; i < all.length - 1; i++) {
      const t = 1 - i / all.length;
      const line = (off, width, style) => {
        g.strokeStyle = style; g.lineWidth = width; g.beginPath();
        g.moveTo(all[i][0] + off, all[i][1] + off); g.lineTo(all[i + 1][0] + off, all[i + 1][1] + off); g.stroke();
      };
      line(1.6, 0.5 + 1.2 * t, `rgba(165,174,150,${0.75 * t})`);
      line(0, 0.4 + w * t, `rgba(18,20,14,${0.35 + 0.6 * t})`);
    }
  };
  // on the side of the cap, starting at the rear rim
  crack([[bx(0), by(-0.12)], [bx(8), by(-0.24)], [bx(14), by(-0.13)], [bx(23), by(-0.3)], [bx(31), by(-0.27)]], 3.4);

  // grip: cast body at the top, rubber sleeve below, core bare where it peeled
  fill(GT.x - 6, 0, 512, GT.y + GT.h + 6, (x, y) => {
    const phi = ((x - GT.x) / GT.w) * TAU - Math.PI / 2, s = ((y - GT.y) / GT.h) * GL;
    const p = [20 * Math.cos(phi), s, 20 * Math.sin(phi)];
    const edge = GARC[1];
    if (s < edge) return plain(ALU, p, x, y, 0.8);
    let c = plain(RUBBER, p, x, y, 1.3);
    if (s < edge + 2.2) c = c.map((v) => v * 0.6);
    else if (s < edge + 4) c = c.map((v) => v * 1.25);
    // finger grooves on the front
    for (const gs of [52, 71, 90]) {
      const k = 1 - smooth(0.7, 1.1, Math.abs(phi));
      const d = s - gs;
      c = c.map((v) => v * (1 - 0.45 * k * Math.exp(-(d * d) / 3) + 0.4 * k * Math.exp(-((d - 3) ** 2) / 3)));
    }
    // peeled patch at the foot, on the top side
    const rag = (noise(x / 11, y / 11, 2) - 0.5) * 8 + (noise(x / 4, y / 4, 4) - 0.5) * 1.5;
    const off = Math.abs(phi - Math.PI / 2);
    const depth = Math.min(s - PEEL - rag * 0.35, (1.2 - off) * 20 + rag, GL - 4 - s + rag * 0.7);
    if (depth > 0) {
      let a = plain([94, 92, 86], p, x, y, 0.8);                    // dim dark-grey metal
      if (depth < 1.2) return c.map((v) => v * 1.12);               // thin rubber edge
      if (depth < 4) a = mix(a, [40, 38, 34], (4 - depth) / 2.8);   // its shadow on the metal
      return a;
    }
    return c;
  });

  // end cap rear face
  fill(358, 196, 482, 320, (x, y) => plain(GREEN, [(x - CF.x) / CF.k, (y - CF.y) / CF.k, -110], x, y, 1.25));
  const ring = (x, y, r, a) => {
    g.lineWidth = 2; g.strokeStyle = `rgba(30,34,26,${a})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
    g.lineWidth = 1.4; g.strokeStyle = `rgba(165,174,150,${a * 0.6})`; g.beginPath(); g.arc(x + 1, y + 1.4, r, 0, TAU); g.stroke();
  };
  ring(CF.x, CF.y, 34, 0.6); ring(CF.x, CF.y, 14, 0.5);
  {
    // same crack, from the rim across the face
    const rx = CF.x - 27 * Math.sin(0.12) * CF.k, ry = CF.y - 27 * Math.cos(0.12) * CF.k;
    crack([[rx, ry], [rx - 9, ry + 17], [rx - 4, ry + 33], [rx - 17, ry + 52], [rx - 16, ry + 72]], 3.2);
  }

  // nose face: greasy bushing round the drive
  fill(358, 322, 438, 402, (x, y) => {
    const v = (x - NF.x) / NF.k, w = (NF.y - y) / NF.k;
    return mix(plain(ALU, [88, v, w], x, y), GREASE, 0.62 + 0.25 * (1 - smooth(9, 17, Math.hypot(v, w))));
  });
  ring(NF.x, NF.y, 24, 0.7);

  // trigger steel
  fill(440, 322, 512, 402, (x, y) => plain(TRIG, [(x - 440) / 2, (y - 322) / 2, 40], x, y));
  // drive: grease at its root, running out to bare steel (x runs root to tip)
  fill(358, 408, 432, 512, (x, y) => {
    const p = [(x - 364) / 3, (y - 408) / 3, 0];
    const f = 1 - smooth(366, 405, x + (noise(x / 8, y / 8, 1) - 0.5) * 16);
    return mix(plain([118, 115, 108], p, x, y), GREASE, f * 0.82);
  });
  // drive end and air fitting
  fill(438, 408, 512, 512, (x, y) => plain(DSTEEL, [x / 2, y / 2, 80], x, y));
  // detent pin in the drive
  round(415, 432, 4.5, 4.5, "rgba(25,23,20,0.8)"); round(415.5, 432.5, 2.6, 2.6, "#85827a");
  // fitting mouth
  round(478, 478, 15, 15, "#7a776f"); round(478, 478, 9, 9, "#201f1c");

  // flap: inner face (seen) and outer face
  fill(0, 422, 180, 512, (x, y) => plain(INNER, [x / 2, y / 2, 3], x, y, 1.4));
  fill(182, 422, 270, 512, (x, y) => plain(RUBBER, [x / 2, y / 2, 30], x, y, 1.3));
  // grip foot
  fill(272, 422, 354, 512, (x, y) => plain(RUBBER, [x / 2, y / 2, 60], x, y, 1.3));

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------------------------------------------------------- the model
export default function make() {
  const map = paint();
  const metal = new THREE.MeshStandardMaterial({ map, roughness: 0.65, metalness: 0.32 });
  const painted = new THREE.MeshStandardMaterial({ map, roughness: 0.72, metalness: 0.12 });
  const rubber = new THREE.MeshStandardMaterial({ map, roughness: 0.88, metalness: 0 });
  const parts = [];
  const add = (name, b, mat) => { const m = new THREE.Mesh(b.geo(), mat); m.name = name; parts.push(m); return m; };

  // end cap
  let b = builder();
  revolve(b, CAP, 0);
  disc(b, -110, 27, -1, CF);
  add("end_cap", b, painted);

  // case
  b = builder();
  revolve(b, CASE, ARC[CAP.length - 1]);
  disc(b, 88, 16, 1, NF);
  add("case", b, metal);

  // square drive, turned a little, with a lead-in chamfer
  b = builder();
  {
    const rot = 0.34;
    const c = (u, h, i) => {
      const a = rot + Math.PI / 4 + i * Math.PI / 2, r = h * Math.SQRT2;
      return V(u, r * Math.sin(a), r * Math.cos(a));
    };
    for (let i = 0; i < 4; i++) {
      const a = rot + Math.PI / 2 + i * Math.PI / 2;
      const out = V(0, Math.sin(a), Math.cos(a));
      const y0 = i === 3 ? 416 : 452, y1 = y0 + 32;
      b.quad({ p: c(88, 7.6, i), t: [364, y0] }, { p: c(107, 7.6, i), t: [426, y0] },
        { p: c(107, 7.6, i + 1), t: [426, y1] }, { p: c(88, 7.6, i + 1), t: [364, y1] }, out);
      b.quad({ p: c(107, 7.6, i), t: [458, 420] }, { p: c(110, 5.6, i), t: [466, 420] },
        { p: c(110, 5.6, i + 1), t: [466, 436] }, { p: c(107, 7.6, i + 1), t: [458, 436] }, out.clone().add(V(1, 0, 0)));
    }
    const tip = [0, 1, 2, 3].map((i) => ({ p: c(110, 5.6, i), t: [440 + (i === 1 || i === 2 ? 12 : 0), 440 + (i > 1 ? 12 : 0)] }));
    b.quad(...tip, V(1, 0, 0));
  }
  add("drive", b, metal);

  // grip
  b = builder();
  {
    const n = gripNormals();
    const k = (i, j) => ({ p: gripRings[i][j % GS], n: n[i][j % GS], t: [gx(PHI(j)), gy(GARC[i])] });
    for (let i = 0; i < GRIP.length - 1; i++) for (let j = 0; j < GS; j++) b.quad(k(i, j), k(i + 1, j), k(i + 1, j + 1), k(i, j + 1));
    const last = GRIP.length - 1, down = gripDir(last);
    const foot = (j) => ({ p: gripRings[last][j], t: [313 + 30 * Math.cos(PHI(j)), 466 + 30 * Math.sin(PHI(j))] });
    for (let j = 1; j < GS - 1; j++) b.tri(foot(0), foot(j), foot(j + 1), down);
  }
  add("grip", b, rubber);

  // peeled rubber: a thick tongue folded back up the grip, curling away
  b = builder();
  {
    const use = [3, 5, 7];  // ring corners across the top side
    const rows = [
      // back up the grip (mm), lift (mm), width factor, skew
      [0, 0.3, 1.0, 0], [1, 6.5, 0.95, 0], [10, 12, 0.84, 1], [21, 11.5, 0.5, 3.5],
    ];
    const pts = rows.map(([back, lift, wid, skew], r) => use.map((j, c) => {
      const jag = r === 3 ? [2.5, -2, 4][c] : 0;
      const base = gripAt(PEEL - back + jag + (c - 1) * skew * 0.6, j);
      const mid = gripAt(PEEL - back + jag, 5);
      const p = mid.clone().lerp(base, wid);
      return p.add(V(0, 0, lift + (c === 1 ? 0.6 : 0)));
    }));
    const up = V(0, 0, 1);
    const under = pts.map((row, r) => row.map((p, c) => p.clone().add(V(r === 0 ? 0 : 0.3, 0, r === 0 ? -0.6 : -2.6))));
    const inner = (r, c) => ({ p: pts[r][c], t: [20 + c * 40, 430 + r * 22] });
    const outer = (r, c) => ({ p: under[r][c], t: [192 + c * 30, 430 + r * 22] });
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) {
        b.quad(inner(r, c), inner(r + 1, c), inner(r + 1, c + 1), inner(r, c + 1), up);
        b.quad(outer(r, c), outer(r + 1, c), outer(r + 1, c + 1), outer(r, c + 1), up.clone().negate());
      }
      for (const c of [0, 2]) {
        const out = pts[r][c].clone().sub(pts[r][1]);
        out.z = 0;
        b.quad(inner(r, c), inner(r + 1, c), outer(r + 1, c), outer(r, c), out);
      }
    }
    const dir = pts[3][1].clone().sub(pts[2][1]);
    for (let c = 0; c < 2; c++) b.quad(inner(3, c), inner(3, c + 1), outer(3, c + 1), outer(3, c), dir);
  }
  add("grip_flap", b, rubber);

  // trigger: side outline given depth
  b = builder();
  {
    const O = [[-35, -41], [-20, -42], [-21.5, -50], [-25, -59], [-20, -71], [-25, -74], [-40, -70]];
    const H = 5.2;
    const at = (i, w) => V(O[i][0], O[i][1], w);
    const area = THREE.ShapeUtils.triangulateShape(O.map((p) => new THREE.Vector2(p[0], p[1])), []);
    for (const w of [H, -H]) for (const f of area)
      b.tri(...f.map((i) => ({ p: at(i, w), t: [446 + (O[i][0] + 42) * 2, 328 + (-40 - O[i][1]) * 1.8] })), V(0, 0, w));
    for (let i = 0; i < O.length - 1; i++) {
      const out = V(O[i][1] - O[i + 1][1], O[i + 1][0] - O[i][0], 0);
      if (out.dot(V(O[i][0] + 28, O[i][1] + 58, 0)) < 0) out.negate();
      b.quad({ p: at(i, H), t: [450, 330 + i * 10] }, { p: at(i + 1, H), t: [450, 340 + i * 10] },
        { p: at(i + 1, -H), t: [500, 340 + i * 10] }, { p: at(i, -H), t: [500, 330 + i * 10] }, out);
    }
  }
  add("trigger", b, metal);

  // air fitting at the foot: hex, neck, collar
  b = builder();
  {
    const d = gripDir(GRIP.length - 1), a = V(-d.y, d.x, 0), c = V(0, 0, 1);
    const o = V(GRIP[5][0], GRIP[5][1], 0);
    const pt = (len, r, i, n) => {
      const th = (i / n) * TAU;
      return o.clone().addScaledVector(d, len).addScaledVector(a, r * Math.cos(th)).addScaledVector(c, r * Math.sin(th));
    };
    const rad = (i, n) => a.clone().multiplyScalar(Math.cos(i / n * TAU)).addScaledVector(c, Math.sin(i / n * TAU));
    for (let i = 0; i < 6; i++) {
      const out = rad(i + 0.5, 6), x = 440 + (i % 3) * 22;
      b.quad({ p: pt(0, 11.5, i, 6), t: [x, 446] }, { p: pt(7.5, 11.5, i, 6), t: [x, 460] },
        { p: pt(7.5, 11.5, i + 1, 6), t: [x + 18, 460] }, { p: pt(0, 11.5, i + 1, 6), t: [x + 18, 446] }, out);
    }
    for (let i = 1; i < 5; i++)
      b.tri(...[0, i, i + 1].map((j) => ({ p: pt(7.5, 11.5, j, 6), t: [488 + 12 * Math.cos(j), 424 + 12 * Math.sin(j)] })), d);
    const band = (l0, r0, l1, r1, ty) => {
      const slope = (r0 - r1) / Math.max(0.1, Math.hypot(l1 - l0, r1 - r0));
      const flat = Math.abs(l1 - l0) / Math.hypot(l1 - l0, r1 - r0);
      for (let i = 0; i < 8; i++) {
        const k = (l, r, j, y) => ({ p: pt(l, r, j, 8), n: rad(j, 8).multiplyScalar(flat).addScaledVector(d, slope).normalize(), t: [440 + j * 8, y] });
        b.quad(k(l0, r0, i, ty), k(l1, r1, i, ty + 6), k(l1, r1, i + 1, ty + 6), k(l0, r0, i + 1, ty));
      }
    };
    band(7.5, 6.2, 12, 6.2, 494);
    band(12, 6.2, 14, 8.6, 500);
    band(14, 8.6, 19, 7.6, 488);
    for (let i = 1; i < 7; i++)
      b.tri(...[0, i, i + 1].map((j) => ({ p: pt(19, 7.6, j, 8), t: [478 + 15 * Math.cos(j / 8 * TAU), 478 + 15 * Math.sin(j / 8 * TAU)] })), d);
  }
  add("air_fitting", b, metal);

  // ---- lay it on its side and let it settle on the case and the grip foot
  const S = new THREE.Matrix4().makeScale(0.001, 0.001, 0.001);
  const lay = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  for (const m of parts) m.geometry.applyMatrix4(lay.clone().premultiply(S));
  const low = (names, tilt) => {
    let y = Infinity;
    const c = Math.cos(tilt), s = Math.sin(tilt);
    for (const m of parts) if (names.includes(m.name)) {
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) y = Math.min(y, p.getY(i) * c - p.getZ(i) * s);
    }
    return y;
  };
  let lo = 0, hi = 0.4;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (low(["grip", "air_fitting"], mid) > low(["case", "end_cap"], mid)) lo = mid; else hi = mid;
  }
  const turn = new THREE.Matrix4().makeRotationY(-15 * Math.PI / 180).multiply(new THREE.Matrix4().makeRotationX(lo));
  const box = new THREE.Box3();
  for (const m of parts) {
    m.geometry.applyMatrix4(turn);
    m.geometry.computeBoundingBox();
    box.union(m.geometry.boundingBox);
  }
  const c = box.getCenter(V(0, 0, 0));
  const group = new THREE.Group();
  group.name = "impact_wrench";
  for (const m of parts) {
    m.geometry.translate(-c.x, -box.min.y, -c.z);
    m.geometry.computeBoundingBox();
    m.geometry.computeBoundingSphere();
    group.add(m);
  }
  return group;
}
