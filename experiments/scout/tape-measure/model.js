import * as THREE from "three";

// A pocket tape measure, left standing with 150 mm of blade pulled out.
// Built in millimetres, then turned and scaled to metres at the end.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- texture ---------- */
let seed = 71;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const range = (a, b) => a + rnd() * (b - a);

// swatches in the atlas: [x, y, w, h] in pixels
const R = {
  front: [0, 0, 256, 256], back: [256, 0, 256, 256],
  rim: [0, 256, 512, 80], tape: [0, 336, 512, 68],
  coilCap: [0, 408, 104, 104], coilSide: [104, 408, 104, 52], dim: [104, 460, 104, 52],
  hook: [208, 408, 64, 104], clip: [272, 408, 64, 104],
  lock: [336, 408, 80, 52], mouthSide: [336, 460, 80, 52],
  mouth: [416, 408, 96, 62], edgeOchre: [416, 470, 48, 42], edgeRubber: [464, 470, 48, 42],
};
const uv = (r, s, t) => [(r[0] + s * r[2]) / 512, 1 - (r[1] + t * r[3]) / 512];
const uvPx = (x, y) => [x / 512, 1 - y / 512];
const FS = 256 / 76; // side faces: pixels per mm
const facePx = (x, y) => [(x + 38) * FS, (75 - y) * FS];

function paint(outlineInset, tapeLen, crease, crackPts) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const fill = (r, col) => { g.fillStyle = col; g.fillRect(r[0], r[1], r[2], r[3]); };
  const dab = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.55, `rgba(${rgb},${a * 0.7})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const clip = (r, fn) => { g.save(); g.beginPath(); g.rect(r[0], r[1], r[2], r[3]); g.clip(); fn(); g.restore(); };

  const OCHRE = "#97834f", RUBBER = "#3a3937";
  const GRIME = "62,48,32", DUST = "128,116,94", RUST = "92,66,48", RUST2 = "112,80,58";

  // ---- side faces
  fill(R.front, OCHRE);
  fill(R.back, OCHRE);
  for (const [r, mirror] of [[R.front, false], [R.back, true]]) {
    clip(r, () => {
      const pts = outlineInset.map((p) => {
        const [px, py] = facePx(mirror ? -p.x : p.x, p.y);
        return [px + r[0], py];
      });
      // grime banked against the rubber's edge, thicker low down
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let s = 0; s < len; s += 1.3) {
          const t = s / len, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t);
          const heavy = Math.max(0.2, 0.4 + 0.75 * Math.pow(y / 256, 2) + 0.55 * Math.sin(s * 0.09 + i * 2.1) * Math.sin(s * 0.031 + i));
          dab(x + range(-2, 2), y + range(-2, 2), range(3, 9) * heavy, GRIME, 0.2);
          if (rnd() < 0.25) dab(x + range(-7, 7), y + range(-7, 7), range(2, 6) * heavy, GRIME, 0.14);
        }
      }
    });
  }

  // round label on the front
  {
    const [cx, cy] = facePx(6, 32);
    const rad = 21 * FS;
    const disc = (r, col, dx = 0, dy = 0) => { g.fillStyle = col; g.beginPath(); g.arc(cx + dx, cy + dy, r, 0, 7); g.fill(); };
    disc(rad + 1, "#62512f", 0.8, 1.6);   // shadow side of the label's recess
    disc(rad + 1, "#ab955e", -0.8, -1.4); // lit side
    disc(rad, "#9d947d");
    g.strokeStyle = "#4a463d"; g.lineWidth = 4.5;
    g.beginPath(); g.arc(cx, cy, rad - 7, 0, 7); g.stroke();
    g.fillStyle = "#35322b";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 13px Arial, Helvetica, sans-serif";
    g.fillText("STEEL TAPE", cx, cy - 31);
    g.font = "bold 50px Arial, Helvetica, sans-serif";
    g.fillText("5 m", cx, cy + 1);
    g.font = "bold 15px Arial, Helvetica, sans-serif";
    g.fillText("19 mm", cx, cy + 35);
    // print rubbed away through the middle
    for (let i = 0; i < 300; i++) {
      const a = rnd() * 7, d = Math.pow(rnd(), 0.8);
      dab(cx - 7 + Math.cos(a) * d * 36, cy + 9 + Math.sin(a) * d * 19, range(3, 9), "157,148,125", 0.19);
    }
    for (let i = 0; i < 70; i++) dab(cx + range(-rad, rad) * 0.7, cy + range(-rad, rad) * 0.7, range(6, 14), DUST, 0.08);
    // a little grime round the label's foot
    for (let i = 0; i < 110; i++) {
      const a = range(0.3, 2.8);
      dab(cx + Math.cos(a) * (rad - range(0, 4)), cy + Math.sin(a) * (rad - range(0, 4)), range(2, 5), GRIME, 0.13);
    }
  }

  // hairline running on from the break
  {
    const last = crackPts;
    let [x, y] = facePx(last.x, last.y);
    let w = 2.4;
    g.strokeStyle = "rgba(54,42,26,0.8)"; g.lineCap = "round";
    for (const [dx, dy] of [[3, 7], [1, 8], [5, 6], [1, 7], [3, 5]]) {
      g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke();
      x += dx; y += dy; w *= 0.72;
    }
  }

  // one screw head in the middle of the back
  {
    const [sx0, sy] = facePx(0, 34), sx = sx0 + 256;
    g.fillStyle = "#6a5835"; g.beginPath(); g.arc(sx, sy, 12, 0, 7); g.fill();
    g.fillStyle = "#5c5a55"; g.beginPath(); g.arc(sx, sy + 1, 8.5, 0, 7); g.fill();
    g.strokeStyle = "#302e2a"; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(sx - 5, sy - 3); g.lineTo(sx + 5, sy + 5); g.moveTo(sx + 4, sy - 3); g.lineTo(sx - 4, sy + 5); g.stroke();
  }

  // ---- rubber round the rim: u runs round the case, v across it
  fill(R.rim, RUBBER);
  clip(R.rim, () => {
    const [x0, y0, w, h] = R.rim;
    // two moulded ribs
    for (const t of [0.3, 0.7]) {
      const y = y0 + t * h;
      g.fillStyle = "rgba(20,19,17,0.55)"; g.fillRect(x0, y - 2.5, w, 2.5);
      g.fillStyle = "rgba(140,134,120,0.32)"; g.fillRect(x0, y, w, 2);
    }
    for (let x = 0; x < w; x += 1.4) {
      const k = 0.7 + 0.5 * Math.sin(x * 0.047) * Math.sin(x * 0.019 + 2);
      dab(x, y0 + range(0, 4), range(3, 8) * k, DUST, 0.22);
      dab(x, y0 + h - range(0, 4), range(3, 8) * k, DUST, 0.22);
      if (rnd() < 0.3) dab(x, y0 + range(4, 13), range(2, 5), DUST, 0.12);
      if (rnd() < 0.3) dab(x, y0 + h - range(4, 13), range(2, 5), DUST, 0.12);
    }
  });

  // ---- the blade: ticks and centimetres counted from the hook
  fill(R.tape, "#aba17f");
  clip(R.tape, () => {
    const [x0, y0, w, h] = R.tape;
    const k = w / tapeLen;
    g.fillStyle = "#2f2a20";
    for (let mm = 1; mm < tapeLen; mm++) {
      const x = Math.round(x0 + w - mm * k);
      const big = mm % 10 === 0, mid = mm % 5 === 0;
      g.globalAlpha = big || mid ? 1 : 0.85;
      g.fillRect(x - (big ? 1 : 0), y0 + 2, big ? 2.4 : 1.2, big ? 30 : mid ? 21 : 13);
      g.fillRect(x - (big ? 1 : 0), y0 + h - (big ? 11 : 7), big ? 2.4 : 1.2, big ? 9 : 5);
    }
    g.globalAlpha = 1;
    g.textAlign = "center"; g.textBaseline = "alphabetic";
    g.font = "bold 25px 'Arial Narrow', Arial, Helvetica, sans-serif";
    for (let cm = 1; cm * 10 < tapeLen - 4; cm++) g.fillText(String(cm), x0 + w - cm * 10 * k, y0 + 57);
    // print worn off in the middle stretch
    const mid = x0 + w * 0.46;
    for (let i = 0; i < 520; i++) {
      const dx = (rnd() + rnd() - 1) * 66;
      dab(mid + dx, y0 + h * 0.5 + (rnd() + rnd() - 1) * 38, range(3, 10), "171,161,127", 0.19 * (1 - Math.abs(dx) / 80));
    }
    // the crease: a lit ridge with a dull side
    const cx = x0 + (crease / tapeLen) * w;
    for (let y = y0; y < y0 + h; y += 1.5) {
      dab(cx - 3, y, 4, "198,190,164", 0.32);
      dab(cx + 3, y, 4.5, "80,60,38", 0.3);
    }
    // rust creeping back from the hook
    for (let i = 0; i < 900; i++) {
      const d = Math.pow(rnd(), 1.9);
      const y = y0 + rnd() * h;
      const reach = 92 + 16 * Math.sin(y * 0.21) + 9 * Math.sin(y * 0.57);
      const edge = Math.abs(y - y0 - h / 2) / (h / 2);
      dab(x0 + w - d * reach * (0.7 + 0.45 * edge), y, range(1.6, 5), rnd() < 0.6 ? RUST : RUST2, 0.45 * (1 - d * 0.65));
    }
    for (let i = 0; i < 90; i++) dab(x0 + w - rnd() * 40, y0 + rnd() * h, range(0.7, 1.4), "62,44,32", 0.45);
    // thin grime along both edges
    for (let x = x0; x < x0 + w; x += 2) {
      dab(x, y0 + range(-1, 1), range(2, 4.5), GRIME, 0.24);
      dab(x, y0 + h + range(-1, 1), range(2, 4.5), GRIME, 0.24);
    }
  });

  // ---- the coil seen through the break
  fill(R.coilCap, "#8f8566");
  clip(R.coilCap, () => {
    const cx = 52, cy = 460;
    for (let r = 14; r < 52; r += 3.2) {
      g.strokeStyle = "rgba(24,20,13,0.78)"; g.lineWidth = 1.8; g.beginPath(); g.arc(cx + range(-0.5, 0.5), cy, r, 0, 7); g.stroke();
      g.strokeStyle = "rgba(182,174,142,0.55)"; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r + 1.4, 0, 7); g.stroke();
    }
    g.fillStyle = "#28241c"; g.beginPath(); g.arc(cx, cy, 13, 0, 7); g.fill();
  });
  fill(R.coilSide, "#8b8263");
  clip(R.coilSide, () => { for (let i = 0; i < 70; i++) dab(range(104, 208), range(408, 460), range(3, 10), "40,32,20", 0.16); });
  fill(R.dim, "#332e25");
  clip(R.dim, () => { for (let i = 0; i < 50; i++) dab(range(104, 208), range(460, 512), range(4, 12), DUST, 0.08); });

  // ---- steel parts
  for (const r of [R.hook, R.clip]) {
    fill(r, "#706d67");
    clip(r, () => {
      const [x0, y0, w, h] = r;
      const n = r === R.hook ? 420 : 150;
      for (let i = 0; i < n; i++) {
        const d = Math.pow(rnd(), 1.7);
        dab(x0 + rnd() * w, y0 + h - d * h * (r === R.hook ? 0.85 : 0.4), range(2, 7), rnd() < 0.6 ? RUST : RUST2, 0.24);
      }
    });
  }
  // rivets on the hook's strap, a pressed rib down the clip
  for (const x of [222, 258]) {
    g.fillStyle = "#8a877f"; g.beginPath(); g.arc(x, 422, 6, 0, 7); g.fill();
    g.fillStyle = "rgba(30,28,24,0.55)"; g.beginPath(); g.arc(x + 1, 423.5, 3, 0, 7); g.fill();
  }
  g.fillStyle = "rgba(28,26,22,0.5)"; g.fillRect(292, 434, 4, 62);
  g.fillStyle = "rgba(150,146,136,0.45)"; g.fillRect(296, 434, 4, 62);
  g.fillStyle = "#4b4944"; g.beginPath(); g.arc(304, 420, 6, 0, 7); g.fill();

  // ---- thumb lock, ribbed across
  fill(R.lock, "#464541");
  for (const x of [346, 352, 358]) {
    g.fillStyle = "rgba(18,17,15,0.8)"; g.fillRect(x, 408, 2.6, 52);
    g.fillStyle = "rgba(140,136,124,0.6)"; g.fillRect(x + 2.6, 408, 1.8, 52);
  }
  clip(R.lock, () => { for (let i = 0; i < 70; i++) dab(range(336, 416), rnd() < 0.5 ? range(408, 418) : range(450, 460), range(3, 8), DUST, 0.18); });

  // ---- mouth: a grey plate with the slot the blade leaves by
  fill(R.mouth, "#5a5751");
  clip(R.mouth, () => {
    g.fillStyle = "#1e1c19"; g.fillRect(424, 431, 80, 13);
    g.fillStyle = "rgba(150,144,130,0.5)"; g.fillRect(424, 444, 80, 3);
    for (let i = 0; i < 80; i++) dab(range(416, 512), range(454, 472), range(3, 9), GRIME, 0.18);
  });
  fill(R.mouthSide, "#4d4b46");
  fill(R.edgeOchre, "#948258");
  fill(R.edgeRubber, "#514e48");

  // ---- old material everywhere: fine grain and a slow unevenness
  const img = g.getImageData(0, 0, 512, 512), p = img.data;
  const lattice = (n) => Array.from({ length: n * n }, () => rnd() * 2 - 1);
  const noise = (L, n, x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const at = (i, j) => L[(j % n) * n + (i % n)];
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return lerp(lerp(at(ix, iy), at(ix + 1, iy), sx), lerp(at(ix, iy + 1), at(ix + 1, iy + 1), sx), sy);
  };
  const A = lattice(256), B = lattice(64);
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const i = (y * 512 + x) * 4;
      const k = 1 + noise(A, 256, x / 2, y / 2) * 0.06 + (rnd() - 0.5) * 0.045 +
        noise(B, 64, x / 30, y / 30) * 0.075 + noise(B, 64, x / 11 + 9, y / 11 + 5) * 0.03;
      p[i] *= k; p[i + 1] *= k; p[i + 2] *= k;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------- geometry ---------- */
class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; }
  // v: three points, t: three uvs, n: an outward hint or three normals
  tri(v, t, n) {
    const face = V().subVectors(v[1], v[0]).cross(V().subVectors(v[2], v[0]));
    const smooth = Array.isArray(n);
    const hint = smooth ? V().add(n[0]).add(n[1]).add(n[2]) : n;
    const flip = face.dot(hint) < 0;
    if (flip) face.negate();
    face.normalize();
    for (const i of flip ? [0, 2, 1] : [0, 1, 2]) {
      this.p.push(v[i].x, v[i].y, v[i].z);
      const nn = smooth ? n[i] : face;
      this.n.push(nn.x, nn.y, nn.z);
      this.u.push(t[i][0], t[i][1]);
    }
  }
  quad(v, t, n) {
    const pick = (a, i) => [a[i[0]], a[i[1]], a[i[2]]];
    for (const i of [[0, 1, 2], [0, 2, 3]]) this.tri(pick(v, i), pick(t, i), Array.isArray(n) ? pick(n, i) : n);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    return g;
  }
}

// a flat-profile bar: points (a, b) swept from -w to w along the third axis
function prism(B, pts, w, at, rect, skip = [], ribbed = false) {
  const contour = pts.map((p) => new THREE.Vector2(p[0], p[1]));
  const ccw = !THREE.ShapeUtils.isClockWise(contour);
  const min = [0, 1].map((i) => Math.min(...pts.map((p) => p[i])));
  const max = [0, 1].map((i) => Math.max(...pts.map((p) => p[i])));
  const nx = (p, i) => (p[i] - min[i]) / (max[i] - min[i] || 1);
  const lens = pts.map((a, i) => Math.hypot(pts[(i + 1) % pts.length][0] - a[0], pts[(i + 1) % pts.length][1] - a[1]));
  const total = lens.reduce((s, l) => s + l, 0);
  let s = 0;
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length];
    if (!skip.includes(i)) {
      const d = [b[0] - a[0], b[1] - a[1]];
      const o = ccw ? [d[1], -d[0]] : [-d[1], d[0]];
      const hint = at(a[0] + o[0], a[1] + o[1], 0).sub(at(a[0], a[1], 0));
      const s0 = s / total, s1 = (s + lens[i]) / total;
      B.quad([at(a[0], a[1], -w), at(b[0], b[1], -w), at(b[0], b[1], w), at(a[0], a[1], w)],
        ribbed ? [uv(rect, s0, 0.06), uv(rect, s1, 0.06), uv(rect, s1, 0.94), uv(rect, s0, 0.94)]
          : [uv(rect, 0.04, s0), uv(rect, 0.04, s1), uv(rect, 0.96, s1), uv(rect, 0.96, s0)], hint);
    }
    s += lens[i];
  });
  for (const f of THREE.ShapeUtils.triangulateShape(contour, [])) {
    for (const side of [-w, w]) {
      const hint = at(0, 0, side).sub(at(0, 0, 0));
      B.tri(f.map((i) => at(pts[i][0], pts[i][1], side)), f.map((i) => ribbed ? uv(rect, 0.7 + 0.25 * nx(pts[i], 0), 1 - nx(pts[i], 1)) : uv(rect, nx(pts[i], 0), 1 - nx(pts[i], 1))), hint);
    }
  }
}

export default function make() {
  seed = 71;
  // the D, anticlockwise seen from the front, x towards the mouth
  const O = [
    [-20, 0.6], [33, 0.6], [37.4, 5], [37.4, 50], [35.3, 60], [30, 67.2], [21, 71.8], [9, 73.4],
    [-4, 72.4], [-16, 68.3], [-26.5, 60.5], [-33.8, 50], [-37.2, 38], [-37, 26], [-33.8, 15], [-28.5, 6.5],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const N = O.length;
  const edgeN = (i) => { const d = O[(i + 1) % N].clone().sub(O[i]); return new THREE.Vector2(d.y, -d.x).normalize(); };
  const offset = (o) => O.map((p, i) => {
    const a = edgeN((i + N - 1) % N), b = edgeN(i);
    return p.clone().addScaledVector(a.clone().add(b), o / (1 + a.dot(b)));
  });
  const smoothN = O.map((p, i) => {
    const a = (i + N - 1) % N, la = O[a].distanceTo(p), lb = O[(i + 1) % N].distanceTo(p);
    return edgeN(a).multiplyScalar(la).add(edgeN(i).multiplyScalar(lb)).normalize();
  });
  const face = offset(-4), rimO = offset(0.6), inner = offset(-2.6);
  const ZF = 17.5, ZR = 13.5, ZB = -14.5;

  // the break: rear top corner of the front half
  const A = 8, Bk = 12;
  const zTop = O.map(() => ZR);
  zTop[9] = -7; zTop[10] = -2; zTop[11] = 5;
  const jag = { 8: 5, 9: -11, 10: 6, 11: 4 };
  const broken = (i) => i >= A && i < Bk;
  const crack = [[-7.5, 63], [-4, 56.5], [-12.5, 55], [-12, 49], [-20.5, 46.5], [-23, 39.5], [-28.5, 41.5]].map(([x, y]) => new THREE.Vector2(x, y));

  // blade stations: x, centre height, depth of its curve, sideways drift
  const S = [
    [39, 4.9, 2.2, 0], [53, 2.0, 2.4, 0], [68, 0, 2.4, 0], [111, 0, 2.2, 0],
    [121, 5.6, 0.5, 0], [132, 0.2, 2.0, 0.9], [165, 1.1, 2.2, 4.2], [188, 5.2, 0.8, 6.5],
  ];
  const arc = [0];
  for (let i = 1; i < S.length; i++) arc.push(arc[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1], S[i][3] - S[i - 1][3]));
  const L = arc[arc.length - 1];

  const tex = paint(face, L, arc[4], crack[5]);
  const plastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0 });
  const steel = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.35 });
  const blade = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.66, metalness: 0.12, side: THREE.DoubleSide });

  const caseB = new Builder();
  const at3 = (p, z) => V(p.x, p.y, z);

  // side faces
  const faceUV = (p, back) => { const [px, py] = facePx(back ? -p.x : p.x, p.y); return uvPx(px + (back ? 256 : 0), py); };
  const addFace = (pts, z, back) => {
    for (const f of THREE.ShapeUtils.triangulateShape(pts, []))
      caseB.tri(f.map((i) => at3(pts[i], z)), f.map((i) => faceUV(pts[i], back)), V(0, 0, back ? -1 : 1));
  };
  const frontPoly = [...face.slice(0, A + 1), ...crack, ...face.slice(Bk)];
  addFace(frontPoly, ZF, false);
  addFace(face, -ZF, true);

  // rubber: a soft shoulder each side and the rim between
  let total = 0;
  const run = O.map((p, i) => { const r = total; total += p.distanceTo(O[(i + 1) % N]); return r; });
  const prof = ZF - ZR, W = Math.hypot(4.6, prof), H = 2 * W + 2 * ZR;
  const rimUV = (s, t) => uv(R.rim, s / total, t / H);
  const nAt = (xy, xyk, z) => V(xy.x * xyk, xy.y * xyk, z).normalize();
  const vAt = (z) => W + (ZR - z); // distance across the profile
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const s0 = run[i], s1 = run[i] + O[i].distanceTo(O[j]);
    const sn0 = smoothN[i], sn1 = smoothN[j];
    const rimN = (n, z) => nAt(n, 0.87, 0.49 * (z / ZR));
    for (const side of [1, -1]) {
      if (side === 1 && broken(i)) continue;
      caseB.quad(
        [at3(face[i], side * ZF), at3(face[j], side * ZF), at3(rimO[j], side * ZR), at3(rimO[i], side * ZR)],
        side === 1 ? [rimUV(s0, 0), rimUV(s1, 0), rimUV(s1, W), rimUV(s0, W)] : [rimUV(s0, H), rimUV(s1, H), rimUV(s1, H - W), rimUV(s0, H - W)],
        [nAt(sn0, 0.66, side * 0.75), nAt(sn1, 0.66, side * 0.75), rimN(sn1, side * ZR), rimN(sn0, side * ZR)]);
    }
    const t0 = zTop[i], t1 = zTop[j];
    const b0 = { v: at3(rimO[i], -ZR), t: rimUV(s0, vAt(-ZR)), n: rimN(sn0, -ZR) };
    const b1 = { v: at3(rimO[j], -ZR), t: rimUV(s1, vAt(-ZR)), n: rimN(sn1, -ZR) };
    const a0 = { v: at3(rimO[i], t0), t: rimUV(s0, vAt(t0)), n: rimN(sn0, t0) };
    const a1 = { v: at3(rimO[j], t1), t: rimUV(s1, vAt(t1)), n: rimN(sn1, t1) };
    const put = (...q) => caseB.tri(q.map((k) => k.v), q.map((k) => k.t), q.map((k) => k.n));
    if (broken(i)) {
      const zm = jag[i];
      const m = { v: at3(rimO[i].clone().lerp(rimO[j], 0.5), zm), t: rimUV((s0 + s1) / 2, vAt(zm)), n: rimN(sn0.clone().add(sn1).normalize(), zm) };
      put(b0, b1, m); put(b0, m, a0); put(b1, a1, m);
    } else {
      put(b0, b1, a1); put(b0, a1, a0);
    }
  }

  // the broken wall: outer lip of the hole, and the same line a wall's thickness in
  const loop = [];
  loop.push({ o: at3(face[A], ZF), i: at3(face[A], ZF - 2.4), k: R.edgeOchre });
  for (const c of crack) loop.push({ o: at3(c, ZF), i: at3(c, ZF - 2.4), k: R.edgeOchre });
  loop.push({ o: at3(face[Bk], ZF), i: at3(face[Bk], ZF - 2.4), k: R.edgeOchre });
  loop.push({ o: at3(rimO[Bk], ZR), i: at3(inner[Bk], ZR), k: R.edgeRubber });
  for (let i = Bk - 1; i >= A; i--) {
    loop.push({ o: at3(rimO[i].clone().lerp(rimO[i + 1], 0.5), jag[i]), i: at3(inner[i].clone().lerp(inner[i + 1], 0.5), jag[i]), k: R.edgeRubber });
    loop.push({ o: at3(rimO[i], zTop[i]), i: at3(inner[i], zTop[i]), k: R.edgeRubber });
  }
  const holeMid = V(-21, 55, 9);
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i], b = loop[(i + 1) % loop.length];
    const mid = a.o.clone().add(b.o).multiplyScalar(0.5);
    // the wall's cut face looks into the hole
    const hint = holeMid.clone().sub(mid);
    caseB.quad([a.o, b.o, b.i, a.i], [uv(a.k, 0.1, 0.1), uv(a.k, 0.9, 0.1), uv(a.k, 0.9, 0.9), uv(a.k, 0.1, 0.9)], hint);
  }

  // dim inside: far wall and the upper shell seen from within
  const dimUV = (p) => uv(R.dim, (p.x + 38) / 76, 1 - p.y / 75);
  for (const f of THREE.ShapeUtils.triangulateShape(inner, []))
    caseB.tri(f.map((i) => at3(inner[i], ZB)), f.map((i) => dimUV(inner[i])), V(0, 0, 1));
  for (let i = 4; i < 14; i++) {
    const j = i + 1;
    const top = (k) => (zTop[k] < ZR ? zTop[k] : ZR);
    const inward = (k) => V(-smoothN[k].x, -smoothN[k].y, 0);
    caseB.quad([at3(inner[i], ZB), at3(inner[j], ZB), at3(inner[j], top(j)), at3(inner[i], top(i))],
      [uv(R.dim, 0, 0), uv(R.dim, 1, 0), uv(R.dim, 1, 1), uv(R.dim, 0, 1)], [inward(i), inward(j), inward(j), inward(i)]);
  }

  // the front half's inside, seen through the broken rim from behind
  for (const f of THREE.ShapeUtils.triangulateShape(frontPoly, []))
    caseB.tri(f.map((i) => at3(frontPoly[i], ZF - 2.4)), f.map((i) => dimUV(frontPoly[i])), V(0, 0, -1));

  // the coiled blade, only the part the break can show
  const C = new THREE.Vector2(1, 36), CR = 31.5, CZ = 12.4;
  const segs = 8, a0 = 0.22 * Math.PI, a1 = 1.22 * Math.PI;
  const ring = [];
  for (let k = 0; k <= segs; k++) { const a = lerp(a0, a1, k / segs); ring.push(new THREE.Vector2(Math.cos(a), Math.sin(a))); }
  const rp = (d) => C.clone().addScaledVector(d, CR);
  const capUV = (d, r) => uvPx(52 + d.x * 50 * r, 460 - d.y * 50 * r);
  for (let k = 0; k < segs; k++) {
    const d = ring[k], e = ring[k + 1];
    caseB.tri([at3(C, CZ), at3(rp(d), CZ), at3(rp(e), CZ)], [capUV(d, 0), capUV(d, 1), capUV(e, 1)], V(0, 0, 1));
    const nd = V(d.x, d.y, 0), ne = V(e.x, e.y, 0);
    caseB.quad([at3(rp(d), ZB), at3(rp(e), ZB), at3(rp(e), CZ), at3(rp(d), CZ)],
      [uv(R.coilSide, k / segs, 1), uv(R.coilSide, (k + 1) / segs, 1), uv(R.coilSide, (k + 1) / segs, 0), uv(R.coilSide, k / segs, 0)], [nd, ne, ne, nd]);
  }

  // mouth at the foot of the flat front
  const mouth = new Builder();
  {
    const x0 = 37.2, x1 = 41;
    const back = [[0.5, -13], [0.5, 13], [15, 13], [15, -13]];
    const front = [[1.3, -11.8], [1.3, 11.8], [13.6, 11.8], [13.6, -11.8]];
    const b = back.map(([y, z]) => V(x0, y, z)), f = front.map(([y, z]) => V(x1, y, z));
    // slot sits at blade height
    mouth.quad(f, [uv(R.mouth, 0, 0.94), uv(R.mouth, 1, 0.94), uv(R.mouth, 1, 0.02), uv(R.mouth, 0, 0.02)], V(1, 0, 0));
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const mid = b[i].clone().add(b[j]).multiplyScalar(0.5);
      mouth.quad([b[i], b[j], f[j], f[i]], [uv(R.mouthSide, 0, 0), uv(R.mouthSide, 1, 0), uv(R.mouthSide, 1, 1), uv(R.mouthSide, 0, 1)],
        V(0, mid.y - 7.7, mid.z / 2));
    }
  }

  // thumb lock on the front shoulder
  const lock = new Builder();
  {
    const c = rimO[5].clone().add(rimO[6]).multiplyScalar(0.5);
    const t = rimO[5].clone().sub(rimO[6]).normalize();
    const n = new THREE.Vector2(-t.y, t.x);
    const at = (a, h, z) => V(c.x + t.x * a + n.x * h, c.y + t.y * a + n.y * h, z);
    prism(lock, [[-10, -1.5], [-8.6, 2.8], [2, 2.4], [6.6, 5], [9.4, 4.2], [10, -1.5]], 7.5, at, R.lock, [5], true);
  }

  // belt clip on the back
  const clipB = new Builder();
  {
    const at = (y, out, x) => V(x - 2, y, -ZF - out);
    prism(clipB, [[60, 0], [58, 3.6], [22, 2.7], [13, 4.2], [13, 2.8], [21, 1.3], [52, 2], [52, 0]], 7, at, R.clip, [7]);
  }

  // blade, in two runs so the crease stays sharp
  const tape = new Builder();
  {
    const across = [[-9.5, 1], [-5.4, 0.32], [0, 0], [5.4, 0.32], [9.5, 1]];
    const pt = (i, k) => V(S[i][0], S[i][1] + S[i][2] * across[k][1], S[i][3] + across[k][0]);
    const tuv = (i, k) => uv(R.tape, arc[i] / L, (across[k][0] + 9.5) / 19);
    for (const [from, to] of [[0, 4], [4, 7]]) {
      const nrm = (i, k) => {
        const i0 = Math.max(from, i - 1), i1 = Math.min(to, i + 1);
        const along = V(S[i1][0] - S[i0][0], S[i1][1] - S[i0][1], 0).normalize();
        const k0 = Math.max(0, k - 1), k1 = Math.min(4, k + 1);
        const side = pt(i, k1).sub(pt(i, k0)).normalize();
        return side.cross(along).normalize();
      };
      for (let i = from; i < to; i++)
        for (let k = 0; k < 4; k++) {
          const q = [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]];
          tape.quad(q.map((v) => pt(...v)), q.map((v) => tuv(...v)), q.map((v) => nrm(...v)));
        }
    }
  }

  // end hook: a strap on top and the lip bent down, which the end rests on
  const hook = new Builder();
  {
    const at = (x, y, z) => V(x, y, S[7][3] + z);
    prism(hook, [[187.6, 0], [189.6, 0], [189.6, 7.3], [180.5, 5.7], [180.5, 4.4], [187.6, 5.8]], 10.2, at, R.hook);
  }

  const group = new THREE.Group();
  const parts = [
    ["case", caseB, plastic], ["mouth", mouth, plastic], ["thumb lock", lock, plastic],
    ["belt clip", clipB, steel], ["tape", tape, blade], ["hook", hook, steel],
  ].map(([name, b, m]) => {
    const mesh = new THREE.Mesh(b.geo(), m);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  });

  // turn the working end a little forward, then stand the middle over the origin
  const turn = new THREE.Matrix4().makeRotationY(-15 * Math.PI / 180);
  turn.premultiply(new THREE.Matrix4().makeScale(0.001, 0.001, 0.001));
  const box = new THREE.Box3();
  for (const m of parts) {
    m.geometry.applyMatrix4(turn);
    m.geometry.computeBoundingBox();
    box.union(m.geometry.boundingBox);
  }
  const mid = box.getCenter(V());
  for (const m of parts) {
    m.geometry.translate(-mid.x, -box.min.y, -mid.z);
    m.geometry.computeBoundingBox();
    m.geometry.computeBoundingSphere();
  }
  return group;
}
