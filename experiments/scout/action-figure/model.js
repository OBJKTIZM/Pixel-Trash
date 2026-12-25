// A jointed toy diver-explorer, lying on its back with one knee and one arm raised.
// Built in a standing "body" frame in mm (x = its left, y = up it, z = its front),
// then laid down on its back.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const G = 17; // the back of the torso: in the body frame the ground is z = -G
const rad = Math.PI / 180;

/* ---------------- shared measures ---------------- */
// limbs: [distance from the upper joint, radius]; radius 0 is a rounded end
const LIMB = {
  thigh: { L: 29, p: [[-4.5, 0], [1, 10.4], [10, 11], [28.5, 7.6], [34, 0]] },
  shin: { L: 29, p: [[-5, 0], [0.5, 7.6], [15, 11.8], [29, 9]] },
  upper: { L: 27, p: [[-6, 0], [0, 9.4], [11, 8.9], [26.5, 6.6], [31.5, 0]] },
  fore: { L: 23, p: [[-5, 0], [0.5, 6.4], [8, 7.3], [23, 5.2]] },
};
const span = (k) => [LIMB[k].p[0][0], LIMB[k].p[LIMB[k].p.length - 1][0]];

/* ---------------- texture ---------------- */
const TILE = {
  head: [0, 0, 384, 160], torso: [0, 160, 384, 176],
  thigh: [0, 336, 128, 176], shin: [128, 336, 128, 176], upper: [256, 336, 128, 176], fore: [384, 336, 128, 176],
  boot: [384, 0, 128, 96], collar: [384, 96, 128, 64],
  hand: [384, 160, 96, 128], nose: [480, 160, 32, 64], end: [480, 224, 32, 64], peg: [384, 288, 32, 32],
};
const OCHRE = "#8f805c", GREY = "#4b4a47", SKIN = "#958d84", HAIR = "#514940";

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const g = cv.getContext("2d");
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const box = (t, c) => { g.fillStyle = c; g.fillRect(...TILE[t]); };
  const inTile = (t, fn) => {
    const [x, y, w, h] = TILE[t];
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h); g.restore();
  };
  // a soft patch made of many faint dabs
  const dabs = (cx, cy, rx, ry, col, a, n, r = 3) => {
    for (let i = 0; i < n; i++) {
      const t = rnd() * 6.283, d = Math.sqrt(rnd());
      const x = cx + Math.cos(t) * d * rx, y = cy + Math.sin(t) * d * ry, s = r * (0.5 + rnd());
      const gr = g.createRadialGradient(x, y, 0, x, y, s);
      gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2);
    }
  };
  const DIRT = "62,58,50", DUST = "166,165,160", WORN = "163,151,119";
  // a moulded groove: dark line with a light edge under it
  const groove = (pts, dark = 0.34, light = 0.22, w = 2) => {
    const line = (dy, style) => {
      g.strokeStyle = style; g.lineWidth = w; g.lineCap = "round"; g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y + dy) : g.moveTo(x, y + dy))); g.stroke();
    };
    line(0, `rgba(44,38,28,${dark})`); line(w, `rgba(222,214,190,${light})`);
  };
  const band = (y, h, w, a = 0.1, n = 260, r = 4) => {
    for (let i = 0; i < n; i++) dabs(rnd() * w, y + (rnd() - 0.5) * h, 2, 2, DIRT, a, 1, r);
  };

  g.fillStyle = OCHRE; g.fillRect(0, 0, 512, 512);
  box("boot", GREY); box("collar", "#55544f"); box("hand", "#8d857d"); box("nose", SKIN); box("head", SKIN);
  box("end", "#615842"); box("peg", "#8c8264");

  /* head: u = round (face in the middle), v = height; 5.16 px per mm up */
  inTile("head", (W, H) => {
    const X = (deg) => (deg / 360 + 0.5) * W, Y = (mm) => H - (mm / 31) * H;
    // hair: high at the front, down at the temples, low at the back
    const hairline = (deg) => {
      const a = Math.abs(deg);
      const key = [[0, 25.8], [35, 25.4], [58, 23], [75, 18.5], [90, 21], [112, 16], [140, 9.5], [180, 8]];
      for (let i = 1; i < key.length; i++) if (a <= key[i][0]) {
        const f = (a - key[i - 1][0]) / (key[i][0] - key[i - 1][0]);
        return key[i - 1][1] + f * (key[i][1] - key[i - 1][1]);
      }
      return 8;
    };
    g.fillStyle = HAIR; g.beginPath(); g.moveTo(0, 0);
    for (let x = 0; x <= W; x += 4) g.lineTo(x, Y(hairline((x / W - 0.5) * 360) + (rnd() - 0.5) * 0.6));
    g.lineTo(W, 0); g.fill();
    // beard, sideburns and moustache
    g.beginPath();
    g.moveTo(X(-92), Y(21)); g.lineTo(X(-76), Y(21));
    g.quadraticCurveTo(X(-66), Y(10.5), X(-34), Y(10));
    g.quadraticCurveTo(X(-14), Y(13), X(0), Y(12.4));
    g.quadraticCurveTo(X(14), Y(13), X(34), Y(10));
    g.quadraticCurveTo(X(66), Y(10.5), X(76), Y(21));
    g.lineTo(X(92), Y(21)); g.lineTo(X(98), Y(7));
    g.lineTo(X(72), Y(0)); g.lineTo(X(-72), Y(0)); g.lineTo(X(-98), Y(7)); g.fill();
    // moulded strands
    for (let i = 0; i < 1600; i++) {
      const x = rnd() * W, y = rnd() * H, p = g.getImageData(TILE.head[0] + x, TILE.head[1] + y, 1, 1).data;
      if (p[0] > 115) continue;
      g.strokeStyle = rnd() < 0.5 ? "rgba(150,140,126,0.3)" : "rgba(28,22,16,0.28)";
      g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y + 3 + rnd() * 3); g.stroke();
    }
    // mouth: a calm short line with a lower lip
    g.fillStyle = "#86706a"; g.beginPath(); g.ellipse(X(0), Y(8.2), 13, 4, 0, 0, 7); g.fill();
    groove([[X(-13), Y(8.6)], [X(0), Y(8.4)], [X(13), Y(8.6)]], 0.75, 0, 2.2);
    groove([[X(-30), Y(8.4)], [X(-15), Y(10.6)], [X(-3), Y(11)]], 0.35, 0.12, 2);
    groove([[X(30), Y(8.4)], [X(15), Y(10.6)], [X(3), Y(11)]], 0.35, 0.12, 2);
    // cheeks, and the shade beside the nose
    for (const s of [-1, 1]) {
      dabs(X(s * 44), Y(13), 18, 10, "170,150,140", 0.08, 40, 7);
      dabs(X(s * 10), Y(15.5), 6, 18, "70,56,48", 0.09, 40, 4);
    }
    // eyes, small, level and calm, under heavy brows
    for (const s of [-1, 1]) {
      const cx = X(s * 27), cy = Y(17.2);
      dabs(cx, cy - 2, 17, 10, "82,66,58", 0.13, 50, 5);
      g.fillStyle = "#bcb7aa"; g.beginPath(); g.ellipse(cx, cy, 10.5, 5, 0, 0, 7); g.fill();
      g.fillStyle = "#2f2c28"; g.beginPath(); g.arc(cx - s * 0.6, cy + 0.4, 4.8, 0, 7); g.fill();
      g.strokeStyle = "rgba(44,34,28,0.95)"; g.lineWidth = 2.8; g.lineCap = "round"; g.beginPath();
      g.moveTo(cx - 11.5, cy - 0.5); g.quadraticCurveTo(cx, cy - 8, cx + 11.5, cy - 0.5); g.stroke();
      g.strokeStyle = "rgba(70,56,48,0.45)"; g.lineWidth = 1.6; g.beginPath();
      g.moveTo(cx - 9, cy + 4.6); g.quadraticCurveTo(cx, cy + 7, cx + 9, cy + 4.6); g.stroke();
      g.strokeStyle = HAIR; g.lineWidth = 6; g.beginPath();
      g.moveTo(X(s * 9), Y(20.5)); g.quadraticCurveTo(X(s * 27), Y(21.3), X(s * 45), Y(20.4)); g.stroke();
    }
    band(H - 2, 8, W, 0.16, 300);
  });
  inTile("nose", (W, H) => {
    dabs(W / 2, H * 0.32, 12, 17, "178,172,164", 0.12, 90, 5);
    band(H - 6, 14, W, 0.12, 90);
  });

  /* torso: u = round (front in the middle), v from y=60.5 (bottom) to y=116.5 */
  inTile("torso", (W, H) => {
    const Y = (mm) => H - ((mm - 60.5) / 56) * H, X = (u) => u * W;
    // front closing flap, side seams, the padded chest and hips
    groove([[X(0.53), Y(116)], [X(0.53), Y(81)]], 0.45, 0.1, 2.2);
    for (const u of [0.25, 0.75]) groove([[X(u), Y(116)], [X(u), Y(81)]], 0.28, 0.12, 1.8);
    groove([[0, Y(92)], [W, Y(92)]], 0.36, 0.24, 2.6);
    band(Y(91.4), 5, W, 0.09, 220, 3);
    groove([[X(0.5), Y(72)], [X(0.5), Y(61)]], 0.35, 0.1, 2);
    // chest valve
    const vx = X(0.385), vy = Y(100.5);
    g.fillStyle = "#57564f"; g.beginPath(); g.arc(vx, vy, 13, 0, 7); g.fill();
    groove([[vx - 9, vy - 8], [vx, vy - 12], [vx + 9, vy - 8]], 0.25, 0.4, 2);
    g.fillStyle = "#383733"; g.beginPath(); g.arc(vx, vy, 6, 0, 7); g.fill();
    dabs(vx, vy + 14, 12, 8, DIRT, 0.14, 30, 4);
    // belt and buckle
    g.fillStyle = GREY; g.fillRect(0, Y(81), W, Y(71.5) - Y(81));
    g.fillStyle = "rgba(204,200,188,0.24)"; g.fillRect(0, Y(81), W, 2);
    g.fillStyle = "rgba(18,16,12,0.5)"; g.fillRect(0, Y(71.5) - 2, W, 3);
    g.fillStyle = "#7a776e"; g.fillRect(X(0.445), Y(82), W * 0.11, Y(70.5) - Y(82));
    g.fillStyle = "#44433d"; g.fillRect(X(0.475), Y(79.3), W * 0.05, Y(73.2) - Y(79.3));
    groove([[X(0.445), Y(82)], [X(0.555), Y(82)]], 0.2, 0.45, 2);
    groove([[X(0.445), Y(70.5)], [X(0.555), Y(70.5)]], 0.5, 0.15, 2);
    // grey dirt where the cloth folds
    band(Y(82.5), 9, W, 0.16, 380);
    band(Y(70), 9, W, 0.16, 380);
    band(Y(61), 14, W, 0.14, 300, 6);
    band(Y(115), 12, W, 0.14, 260, 5);
    for (const u of [0.24, 0.76]) dabs(X(u), Y(99), 24, 28, DIRT, 0.1, 130, 6); // under the arms
    for (const u of [0.02, 0.98]) dabs(X(u), Y(97), 50, 60, DUST, 0.06, 160, 9);
  });

  /* the limbs: v runs down from the upper joint, u = .5 is the front */
  const limb = (key, fn) => inTile(key, (W, H) => {
    const [s0, s1] = span(key), Y = (s) => ((s - s0) / (s1 - s0)) * H;
    fn(W, H, Y, s1 - s0);
  });
  // a plain pin head on both sides of a joint, with grime round it (rings would smear on the taper)
  const pin = (W, H, len, y, r) => {
    for (const u of [0.25, 0.75]) {
      const x = u * W, rx = (3.3 / (6.283 * r)) * W, ry = (3.3 / len) * H;
      const oval = (k, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx * k, ry * k, 0, 0, 7); g.fill(); };
      dabs(x, y, rx * 1.8, ry * 1.8, DIRT, 0.14, 46, 4);
      oval(0.68, "rgba(70,62,46,0.66)");
    }
  };
  limb("thigh", (W, H, Y, len) => {
    groove([[0, Y(14)], [W, Y(14)]], 0.3, 0.2, 2.2);
    band(Y(1.5), 22, W, 0.17, 280, 5);
    band(Y(29.5), 26, W, 0.17, 300, 5);
    dabs(W * 0.5, Y(29), 17, 17, WORN, 0.2, 100, 5); // knee
    pin(W, H, len, Y(2.5), 10.4);
    pin(W, H, len, Y(29), 7.6);
  });
  limb("shin", (W, H, Y, len) => {
    g.fillStyle = GREY; g.fillRect(0, Y(15), W, H - Y(15));
    band(Y(0), 24, W, 0.17, 300, 5);
    band(Y(13.6), 12, W, 0.14, 260, 4);
    dabs(W * 0.5, Y(1.5), 17, 17, WORN, 0.2, 100, 5); // knee
    pin(W, H, len, Y(0.5), 7.8);
    g.fillStyle = "rgba(208,202,188,0.24)"; g.fillRect(0, Y(15) + 1, W, 3);
    groove([[0, Y(18.5)], [W, Y(18.5)]], 0.5, 0.16, 2);
    band(Y(29), 22, W, 0.16, 220, 5);
  });
  limb("upper", (W, H, Y, len) => {
    groove([[0, Y(8)], [W, Y(8)]], 0.3, 0.2, 2.2);
    band(Y(1), 20, W, 0.11, 200, 5);
    band(Y(27.5), 24, W, 0.17, 300, 5);
    pin(W, H, len, Y(27), 6.6);
  });
  limb("fore", (W, H, Y, len) => {
    band(Y(0), 24, W, 0.17, 260, 5);
    g.fillStyle = GREY; g.fillRect(0, Y(17.5), W, H - Y(17.5));
    g.fillStyle = "rgba(208,202,188,0.24)"; g.fillRect(0, Y(17.5), W, 3);
    band(Y(16.6), 8, W, 0.14, 120, 3);
    pin(W, H, len, Y(0.5), 6.4);
  });

  /* boot foot: five faces round the top and sides, the sixth is the sole */
  inTile("boot", (W, H) => {
    g.fillStyle = "#383733"; g.fillRect((W * 5) / 6, 0, W / 6, H);
    for (const u of [0.03, 0.8]) { g.fillStyle = "rgba(200,196,182,0.18)"; g.fillRect(W * u, 0, 3, H); }
    for (let y = 12; y < H - 8; y += 14) groove([[W * 0.85, y], [W * 0.98, y]], 0.6, 0.12, 3);
    groove([[0, H * 0.55], [(W * 5) / 6, H * 0.55]], 0.4, 0.14, 2);
    band(H - 5, 24, W, 0.14, 200, 7);
    dabs(W * 0.45, 12, 46, 12, DUST, 0.07, 80, 7);
  });
  /* the collar ring, painted as old dull metal */
  inTile("collar", (W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, "rgba(200,200,196,0.12)"); gr.addColorStop(0.3, "rgba(225,225,218,0.42)");
    gr.addColorStop(0.45, "rgba(30,30,28,0.1)"); gr.addColorStop(0.75, "rgba(20,20,18,0.34)"); gr.addColorStop(1, "rgba(20,20,18,0.15)");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 8; i++) {
      const x = (i + 0.5) * (W / 8), y = H * 0.54;
      g.fillStyle = "#34332f"; g.beginPath(); g.arc(x, y + 1, 2.8, 0, 7); g.fill();
      g.fillStyle = "#86847c"; g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill();
    }
    band(H - 2, 10, W, 0.16, 120);
    band(2, 8, W, 0.16, 100);
  });
  inTile("hand", (W, H) => {
    groove([[0, H * 0.62], [W, H * 0.62]], 0.3, 0.1, 1.4); // finger joints
    band(H - 3, 26, W, 0.16, 160, 5);
    dabs(W * 0.5, H * 0.5, W * 0.5, 9, "176,171,162", 0.12, 110, 4); // knuckles
  });
  inTile("end", (W, H) => { dabs(W / 2, H / 2, 16, 30, DIRT, 0.14, 60, 5); dabs(W / 2, H / 2, 12, 20, DUST, 0.07, 30, 5); });
  inTile("peg", (W, H) => { band(H - 3, 10, W, 0.2, 30); dabs(W / 2, H / 3, 12, 8, DUST, 0.08, 20, 4); });

  // fine grain and slow unevenness over everything
  const img = g.getImageData(0, 0, 512, 512), d = img.data;
  const lat = Array.from({ length: 34 * 34 }, rnd);
  const soft = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    const L = (a, b) => lat[((b % 33) * 34 + (a % 33))];
    const s = fx * fx * (3 - 2 * fx), t = fy * fy * (3 - 2 * fy);
    return (L(i, j) * (1 - s) + L(i + 1, j) * s) * (1 - t) + (L(i, j + 1) * (1 - s) + L(i + 1, j + 1) * s) * t;
  };
  const grain = Array.from({ length: 256 * 256 }, rnd);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const k = (y * 512 + x) * 4;
    const m = 1 + (grain[(y >> 1) * 256 + (x >> 1)] - 0.5) * 0.075 + (soft(x / 22, y / 22) - 0.5) * 0.11 + (soft(x / 61 + 3, y / 61) - 0.5) * 0.07;
    d[k] *= m; d[k + 1] *= m; d[k + 2] *= m;
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------------- geometry ---------------- */
const uvIn = (tile, u, v) => {
  const [x, y, w, h] = TILE[tile];
  return [(x + 1 + u * (w - 2)) / 512, 1 - (y + 1 + (1 - v) * (h - 2)) / 512];
};

class Part {
  constructor() { this.tris = []; this.group = 0; }
  tri(p, uv, group, crease) { this.tris.push({ p, uv, group, crease }); }
  // rings: arrays of points, ordered counter-clockwise about the direction they advance in;
  // a ring shrunk to one point closes the end
  loft(rings, vs, tile, crease = 55) {
    const id = ++this.group, n = rings[0].length;
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
      const a = rings[j][i], b = rings[j][(i + 1) % n], c = rings[j + 1][(i + 1) % n], d = rings[j + 1][i];
      const u0 = i / n, u1 = (i + 1) / n;
      const A = uvIn(tile, u0, vs[j]), B = uvIn(tile, u1, vs[j]), C = uvIn(tile, u1, vs[j + 1]), D = uvIn(tile, u0, vs[j + 1]);
      if (b.distanceTo(a) > 1e-4) this.tri([a, b, c], [A, B, C], id, crease);
      if (c.distanceTo(d) > 1e-4) this.tri([a, c, d], [A, C, D], id, crease);
    }
  }
  // a flat end, fanned from one corner; flip = it faces back down the loft
  cap(ring, tile, flip, [cu, cv, cr] = [0.5, 0.5, 0.42]) {
    const id = ++this.group, n = ring.length;
    const uv = (i) => uvIn(tile, cu + cr * Math.cos((i / n) * 6.283), cv + cr * Math.sin((i / n) * 6.283));
    for (let i = 1; i < n - 1; i++) {
      const k = flip ? [0, i + 1, i] : [0, i, i + 1];
      this.tri(k.map((m) => ring[m]), k.map(uv), id, 1);
    }
  }
}

const perp = (hint, d) => hint.clone().addScaledVector(d, -hint.dot(d)).normalize();
// a ring round direction d; angle 0 looks toward "front", and sits at u = 0.5
function circle(c, d, front, r, n) {
  const a = perp(front, d), b = d.clone().cross(a);
  return Array.from({ length: n }, (_, i) => {
    const t = -Math.PI + (i / n) * Math.PI * 2;
    return c.clone().addScaledVector(a, Math.cos(t) * r).addScaledVector(b, Math.sin(t) * r);
  });
}
// one limb piece from its upper joint O along d; "stop" leaves off the lower rounding
function limbPiece(part, kind, O, d, front, stop) {
  const [s0, s1] = span(kind);
  const pts = stop ? stop : LIMB[kind].p;
  const rings = pts.map(([s, r]) => circle(O.clone().addScaledVector(d, s), d, front, r, 8));
  part.loft(rings, pts.map(([s]) => 1 - (s - s0) / (s1 - s0)), kind, 62);
  return rings;
}

// foot: "o" is the point of the sole under the ankle, T to the toe, U up from the sole
function foot(part, o, T, U) {
  const S = T.clone().cross(U);
  const sec = [[-11, 9, 12], [3, 11.8, 15.8], [22, 7.4, 6.6]];
  const rings = sec.map(([t, w, h]) => [[-w * 0.88, 0], [-w, h * 0.45], [-w * 0.55, h], [w * 0.55, h], [w, h * 0.45], [w * 0.88, 0]]
    .map(([s, up]) => o.clone().addScaledVector(T, t).addScaledVector(S, s).addScaledVector(U, up)));
  part.loft(rings, [0, 0.44, 1], "boot", 55);
  part.cap(rings[0], "boot", true, [0.4, 0.75, 0.18]);
  part.cap(rings[rings.length - 1], "boot", false, [0.4, 0.75, 0.18]);
}

function leg(part, hip, knee, ankle, footO, T, U) {
  const d1 = knee.clone().sub(hip).normalize(), d2 = ankle.clone().sub(knee).normalize();
  limbPiece(part, "thigh", hip, d1, perp(V(0, 0, 1), d1));
  limbPiece(part, "shin", knee, d2, perp(V(0, 0, 1), d2));
  foot(part, footO, T, U);
}

function buildParts() {
  const parts = { body: new Part(), head: new Part(), arm_left: new Part(), arm_right: new Part(), leg_left: new Part(), leg_right: new Part() };

  /* torso: hips, a drawn-in waist, a barrel chest, shoulders sloping to the neck */
  const B = parts.body, N = 12;
  const oval = (y, rx, zf, zb, zc = 0, p = 0.85) => Array.from({ length: N }, (_, i) => {
    const t = -Math.PI + (i / N) * Math.PI * 2, s = Math.sin(t), c = Math.cos(t);
    const q = (v) => Math.sign(v) * Math.pow(Math.abs(v) < 1e-9 ? 0 : Math.abs(v), p);
    return V(q(s) * rx, y, zc + q(c) * (c > 0 ? zf : zb));
  });
  const ys = [60.5, 68, 76.5, 97, 109, 116.5];
  const torso = [oval(ys[0], 11, 7, 8.5), oval(ys[1], 21, 13, 13.5), oval(ys[2], 16.5, 12, 12),
    oval(ys[3], 27, 19, 17), oval(ys[4], 26.5, 15.5, 15.5), oval(ys[5], 13, 10, 11)];
  B.loft(torso, ys.map((y) => (y - 60.5) / 56), "torso", 62);
  B.cap(torso[0], "end", true);
  // collar ring, a round band
  const col = [oval(110.5, 19, 13.2, 13.2, 0, 1), oval(114.5, 19, 16, 15.4, -0.3, 1),
    oval(119.6, 16.6, 14.4, 14, -0.8, 1), oval(121, 11.5, 11.5, 11.5, -1.8, 1)];
  B.loft(col, [0, 0.36, 0.72, 1], "collar", 55);

  /* head: rings of [height, then x,z at 0, 30 ... 180 degrees from the face] */
  const H = parts.head, HY = 118.5, HZ = -1.8;
  const turn = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 12 * rad)
    .multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -56 * rad));
  const hp = (x, y, z) => V(x, y, z).applyQuaternion(turn).add(V(0, HY, HZ));
  const R = 11.8, c3 = 0.866;
  const skull = [
    [0, [[0, R], [R * 0.5, R * c3], [R * c3, R * 0.5], [R, 0], [R * c3, -R * 0.5], [R * 0.5, -R * c3], [0, -R]]],
    // jaw and beard
    [4, [[0, 16], [6.8, 14.4], [11.4, 8], [12.6, -0.5], [11, -7], [6.2, -10.8], [0, -12]]],
    // mouth and cheeks
    [10, [[0, 13.8], [8, 13.4], [13.4, 8], [14, 0], [12.8, -7.6], [7.4, -12.8], [0, -14.4]]],
    // eyes, set back
    [17, [[0, 12.8], [6.8, 11.2], [12.6, 7.4], [14.8, 0], [13.4, -8], [7.8, -13.8], [0, -15.6]]],
    // brow
    [21.5, [[0, 14.4], [7.6, 13.6], [13.2, 8], [15, 0], [13.4, -8], [7.8, -13.8], [0, -15.6]]],
    // crown
    [27.5, [[0, 11.6], [6, 10.6], [10.4, 6], [12, -0.5], [10.4, -7], [6, -11.2], [0, -12.8]]],
  ];
  const head = skull.map(([y, h]) => Array.from({ length: 12 }, (_, i) => {
    const k = i - 6, [x, z] = h[Math.abs(k)];
    return hp(Math.sign(k) * x, y, z);
  }));
  head.push(Array.from({ length: 12 }, () => hp(0, 31.2, -0.8)));
  H.loft(head, [0, 4, 10, 17, 21.5, 27.5, 31.2].map((y) => y / 31.2), "head", 70);
  // nose
  const br = hp(0, 20.6, 14), tip = hp(0, 13.8, 17.6), nl = hp(-3.6, 12.4, 13.4), nr = hp(3.6, 12.4, 13.4);
  const nu = (u, v) => uvIn("nose", u, v), id = 100;
  H.tri([br, nl, tip], [nu(0.5, 1), nu(0.05, 0.1), nu(0.5, 0.7)], id, 45);
  H.tri([br, tip, nr], [nu(0.5, 1), nu(0.5, 0.7), nu(0.95, 0.1)], id, 45);
  H.tri([nl, nr, tip], [nu(0.1, 0.05), nu(0.9, 0.05), nu(0.5, 0.6)], id + 1, 1);
  // ears
  for (const s of [-1, 1]) {
    const top = hp(s * 14.4, 20, -0.5), low = hp(s * 13.8, 12, 0.5), rear = hp(s * 14, 16, -4.4), out = hp(s * 15.9, 16.4, -2);
    for (const p of [[top, low, out], [low, rear, out], [rear, top, out]]) {
      // wind every face outward
      const nrm = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
      const mid = p[0].clone().add(p[1]).add(p[2]).divideScalar(3).sub(hp(s * 12.5, 16, -1.5));
      H.tri(nrm.dot(mid) < 0 ? [p[0], p[2], p[1]] : p, [nu(0.1, 0.02), nu(0.9, 0.02), nu(0.5, 0.2)], 110 + s, 50);
    }
  }

  /* arms */
  const shoulder = (s) => V(s * 30, 103.5, -1);
  const fwd = V(0, 0, 1);
  // left arm raised, hand open
  {
    const A = parts.arm_left, S = shoulder(1);
    const d1 = V(0.24, -0.52, 0.82).normalize(), E = S.clone().addScaledVector(d1, LIMB.upper.L);
    const d2 = V(0.03, -0.02, 1).normalize(), W = E.clone().addScaledVector(d2, LIMB.fore.L);
    const hinge = d1.clone().cross(d2).normalize(); // the elbow pin lies along this
    limbPiece(A, "upper", S, d1, hinge.clone().cross(d1));
    const fore = limbPiece(A, "fore", E, d2, hinge.clone().cross(d2));
    A.cap(fore[3], "end", false);
    // hand: d along the fingers, n out of the back of the hand (palm to the viewer)
    const d = V(0.03, 0.03, 1).normalize(), n = perp(V(0.85, 0.52, 0), d), side = d.clone().cross(n);
    const at = (t, s, k) => W.clone().addScaledVector(d, t).addScaledVector(side, s).addScaledVector(n, k);
    const palm = [[-1.5, 5.4, 4.2], [10.5, 9.2, 3.5]].map(([t, w, th]) =>
      [[-w, 0], [-w * 0.6, th], [w * 0.6, th], [w, 0], [w * 0.6, -th], [-w * 0.6, -th]].map(([s, k]) => at(t, s, k)));
    A.loft(palm, [0, 0.5], "hand", 62);
    A.cap(palm[1], "hand", false);
    // three thick fingers, curling
    for (const [s, len] of [[-6, 0.9], [0, 1], [6, 0.94]]) {
      const f = [[9.5, 0, 2.9, 2.9], [10.5 + 6.5 * len, -2, 2.7, 2.7], [10.5 + 9.8 * len, -6.6, 1.7, 1.7]]
        .map(([t, curl, w, h]) => [[h, -w], [h, w], [-h, w], [-h, -w]].map(([k, o]) => at(t, s + o, curl + k)));
      A.loft(f, [0.4, 0.7, 1], "hand", 100);
      A.cap(f[2], "hand", false);
    }
    // thumb, on the side toward the head
    const ts = side.y > 0 ? 1 : -1;
    const t0 = at(3, ts * 5, -0.5), t1 = at(12, ts * 14, -3.5);
    const td = t1.clone().sub(t0).normalize();
    const th = [circle(t0, td, n, 3.8, 4), circle(t1, td, n, 2.5, 4)];
    A.loft(th, [0.2, 0.75], "hand", 100);
    A.cap(th[1], "hand", false);
  }
  // right arm on the ground, forearm gone, the peg left
  {
    const A = parts.arm_right, S = shoulder(-1);
    const L = LIMB.upper.L, dz = (-G + 7 - S.z) / L, dx = -0.42; // the elbow rests on the ground
    const d1 = V(dx, -Math.sqrt(1 - dx * dx - dz * dz), dz), E = S.clone().addScaledVector(d1, L);
    const up = limbPiece(A, "upper", S, d1, perp(fwd, d1), [...LIMB.upper.p.slice(0, 3), [L, 6.8]]);
    A.cap(up[3], "end", false);
    const peg = [circle(E, d1, fwd, 3.3, 6), circle(E.clone().addScaledVector(d1, 8), d1, fwd, 2.9, 6)];
    A.loft(peg, [0, 1], "peg", 70);
    A.cap(peg[1], "peg", false);
  }

  /* legs */
  // left leg out straight: let it down until the heel meets the ground
  {
    const hip = V(11.5, 63, -1);
    const build = (a) => {
      const P = new Part();
      const d = V(0.11, -Math.cos(a), -Math.sin(a)).normalize();
      const knee = hip.clone().addScaledVector(d, LIMB.thigh.L), ankle = knee.clone().addScaledVector(d, LIMB.shin.L - 1);
      const U = d.clone().negate(), T = perp(V(0.3, 0, 1), U);
      leg(P, hip, knee, ankle, ankle.clone().addScaledVector(d, 9), T, U);
      return P;
    };
    let lo = 0, hi = 0.5;
    for (let k = 0; k < 30; k++) {
      const mid = (lo + hi) / 2;
      const low = Math.min(...build(mid).tris.flatMap((t) => t.p.map((p) => p.z)));
      if (low > -G) lo = mid; else hi = mid;
    }
    parts.leg_left = build(lo);
  }
  // right leg with the knee up and the sole flat on the ground
  {
    const hip = V(-11.5, 63, -1), a = 49 * rad;
    const d1 = V(-0.12, -Math.cos(a), Math.sin(a)).normalize();
    const knee = hip.clone().addScaledVector(d1, LIMB.thigh.L);
    const az = -G + 9, dz = Math.max(-0.995, (az - knee.z) / LIMB.shin.L), dx = -0.04;
    const d2 = V(dx, -Math.sqrt(Math.max(0, 1 - dz * dz - dx * dx)), dz).normalize();
    const ankle = knee.clone().addScaledVector(d2, LIMB.shin.L);
    leg(parts.leg_right, hip, knee, ankle, V(ankle.x, ankle.y, -G), V(-0.2, -1, 0).normalize(), V(0, 0, 1));
  }
  return parts;
}

/* ---------------- assembly ---------------- */
export default function make() {
  const parts = buildParts();
  const mat = new THREE.MeshStandardMaterial({ map: paint(), vertexColors: true, roughness: 0.68, metalness: 0 });

  // lay it on its back, head to the left and a little toward the viewer
  const lay = new THREE.Matrix4().makeBasis(V(0, 0, -1), V(-1, 0, 0), V(0, 1, 0));
  lay.premultiply(new THREE.Matrix4().makeRotationY(17 * rad));
  const all = new THREE.Box3();
  for (const part of Object.values(parts)) for (const t of part.tris) {
    t.p = t.p.map((p) => p.clone().applyMatrix4(lay).multiplyScalar(0.001));
    t.p.forEach((p) => all.expandByPoint(p));
  }
  const shift = V(-(all.min.x + all.max.x) / 2, -all.min.y, -(all.min.z + all.max.z) / 2);

  const root = new THREE.Group();
  root.name = "action figure";
  for (const [name, part] of Object.entries(parts)) {
    const key = (p, g) => `${g}|${p.x.toFixed(6)}|${p.y.toFixed(6)}|${p.z.toFixed(6)}`;
    const faces = new Map();
    for (const t of part.tris) {
      t.n = t.p[1].clone().sub(t.p[0]).cross(t.p[2].clone().sub(t.p[0])).normalize();
      t.p.forEach((p, i) => {
        const k = key(p, t.group);
        const e1 = t.p[(i + 1) % 3].clone().sub(p), e2 = t.p[(i + 2) % 3].clone().sub(p);
        if (!faces.has(k)) faces.set(k, []);
        faces.get(k).push({ n: t.n, w: e1.angleTo(e2) });
      });
    }
    const pos = [], nor = [], uv = [], colr = [];
    for (const t of part.tris) {
      const limit = Math.cos(t.crease * rad);
      t.p.forEach((p, i) => {
        const n = V(0, 0, 0);
        for (const f of faces.get(key(p, t.group))) if (f.n.dot(t.n) >= limit) n.addScaledVector(f.n, f.w);
        if (n.lengthSq() < 1e-12) n.copy(t.n);
        n.normalize();
        const q = p.clone().add(shift);
        pos.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); uv.push(...t.uv[i]);
        // faded and dusty on top, grimy underneath and against the ground
        const sky = THREE.MathUtils.smoothstep(n.y, -0.7, 0.9);
        const floor = THREE.MathUtils.smoothstep(q.y, 0, 0.014);
        const k = (0.74 + 0.26 * sky) * (0.84 + 0.16 * floor);
        colr.push(k, k * (0.985 + 0.015 * sky), k * (0.955 + 0.045 * sky));
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colr, 3));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
  return root;
}
