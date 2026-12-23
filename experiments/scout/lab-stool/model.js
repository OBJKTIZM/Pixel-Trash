import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// A school lab stool, as found. Metres, Y up, front +Z.
const MM = 0.001, TAU = Math.PI * 2, T = 1024;
const SEAT_Y = 635, SPLIT = THREE.MathUtils.degToRad(62); // split direction on the seat (from +X towards +Z)
const LEGS = [45, 135, 225, 315].map(THREE.MathUtils.degToRad);
const BARE = 1; // the front-left leg has lost its rubber foot
const PATH = [[90, 634], [94, 603], [105, 576], [240, 22]]; // leg centre line: [distance from axis, height]
const RING_Y = 235;
// Atlas regions [x, y, w, h]
const R = {
  top: [0, 0, 512, 512], bottom: [516, 0, 296, 296], plate: [820, 0, 200, 200],
  rubber: [820, 208, 204, 96], end: [820, 312, 96, 96], wall: [516, 304, 296, 80],
  edge: [0, 520, 1024, 100], legs: [0, 628, 1024, 76], ring: [0, 946, 1024, 66],
};

let seed = 7;
const rnd = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647;
  return a + (seed / 2147483647) * (b - a);
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y);
  const fx = smooth(0, 1, x - i), fy = smooth(0, 1, y - j);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3 + 17, y * 2.3 + 5) * 0.29 + noise(x * 5.7 + 3, y * 5.7 + 41) * 0.16;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ---------------------------------------------------------------- texture
function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = T;
  const g = canvas.getContext("2d");

  const region = ([x, y, w, h], fn) => {
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    fn(x, y, w, h);
    g.restore();
  };
  const pixels = ([x, y, w, h], fn) => {
    const img = g.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const c = fn(i, j), k = (j * w + i) * 4;
      img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
    }
    g.putImageData(img, x, y);
  };
  const dot = (x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  // a soft ragged patch made of many faint dabs
  const patch = (x, y, rx, ry, rgb, alpha, n, size) => {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), d = Math.pow(rnd(), 0.7);
      dot(x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry, rnd(0.4, 1) * size, `rgba(${rgb},${alpha})`);
    }
  };
  const line = (pts, color, width) => {
    g.strokeStyle = color; g.lineWidth = width; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
  };
  const scratches = (x, y, w, h, n, color, len = 16, width = 1) => {
    for (let i = 0; i < n; i++) {
      const px = x + rnd(0, w), py = y + rnd(0, h), a = rnd(-0.7, 0.7) + (rnd() < 0.3 ? 1.5 : 0), l = rnd(3, len);
      line([[px, py], [px + Math.cos(a) * l, py + Math.sin(a) * l]], color, rnd(0.6, width));
    }
  };
  const specks = (x, y, w, h, n) => {
    for (let i = 0; i < n; i++) {
      const dark = rnd() < 0.6;
      g.fillStyle = dark ? `rgba(30,18,8,${rnd(0.12, 0.45)})` : `rgba(235,222,190,${rnd(0.1, 0.35)})`;
      const s = rnd(1, 2.6);
      g.fillRect(x + rnd(0, w), y + rnd(0, h), s, s * rnd(0.7, 1.4));
    }
  };

  g.fillStyle = "#6e4a2c"; g.fillRect(0, 0, T, T);

  // ----- seat top: glued boards, grain running along the split
  const S = 250 / 150; // px per mm
  const cs = Math.cos(SPLIT), sn = Math.sin(SPLIT);
  const wet = THREE.MathUtils.degToRad(135);
  pixels(R.top, (i, j) => {
    const x = (i - 256) / S, z = (j - 256) / S;
    const u = x * cs + z * sn, v = -x * sn + z * cs;
    const r = Math.hypot(x, z), a = Math.atan2(z, x);
    const board = Math.floor((v + 200 + 31) / 66);
    const wob = fbm(u * 0.012 + board * 9, v * 0.02) * 16;
    const ring = Math.sin((v + wob + hash(board, 3) * 40) * 0.62);
    let c = mix([172, 119, 66], [142, 92, 49], hash(board, 1));
    c = mix(c, [96, 58, 30], smooth(0.45, 1, ring) * (0.45 + 0.4 * noise(u * 0.02, v * 0.2)));
    const fine = noise(u * 0.05 + board * 31, v * 0.75);
    c = mix(c, fine > 0.5 ? [196, 147, 92] : [92, 58, 34], Math.abs(fine - 0.5) * 0.7);
    // varnish worn to pale raw wood where people sat
    const worn = smooth(0.42, 0.7, fbm(x * 0.024 + 4, z * 0.024 + 9)) * (1 - smooth(55, 125, Math.hypot(x + 8, z - 14)));
    c = mix(c, [194, 166, 122], worn * 0.75);
    c = mix(c, [112, 82, 56], smooth(0.5, 0.78, fbm(x * 0.017 + 40, z * 0.017)) * 0.6);
    // board joints
    const jd = Math.abs(((v + 200 + 31 + fbm(u * 0.05, board) * 2) % 66) - 1.2);
    if (jd < 1.5) c = mix(c, [42, 26, 16], 0.75 * (1 - jd / 1.5) + 0.15);
    // black damp creeping in from the rim, worst on the low side
    const side = 0.5 + 0.5 * Math.cos(a - wet);
    const edge = r + (fbm(x * 0.035, z * 0.035) - 0.5) * 78 + (noise(x * 0.14, z * 0.14) - 0.5) * 14;
    const damp = smooth(132 - side * 30, 158 - side * 12, edge);
    c = mix(c, [86, 66, 47], smooth(105 - side * 25, 150, edge) * 0.55);
    c = mix(c, mix([36, 28, 22], [62, 54, 38], noise(x * 0.09, z * 0.09)), damp * 0.93);
    const gr = (hash(i, j) - 0.5) * 24;
    return [c[0] + gr, c[1] + gr, c[2] + gr];
  });
  region(R.top, () => {
    const P = (x, z) => [256 + x * S, 256 + z * S];
    specks(0, 0, 512, 512, 4200);
    // mould freckles in the damp
    for (let i = 0; i < 260; i++) {
      const a = rnd(0, TAU), r = rnd(110, 150);
      dot(...P(Math.cos(a) * r, Math.sin(a) * r), rnd(0.8, 2.2), rnd() < 0.5 ? "rgba(150,148,112,0.4)" : "rgba(12,10,8,0.6)");
    }
    // chemical burns and a beaker's ring
    patch(...P(58, -52), 34, 27, "46,22,44", 0.09, 150, 9);
    patch(...P(64, -46), 14, 12, "20,10,20", 0.14, 70, 6);
    patch(...P(-78, 30), 24, 20, "44,86,108", 0.07, 90, 8);
    for (let i = 0; i < 300; i++) {
      const a = rnd(0, 5.4), r = rnd(43, 47);
      dot(...P(-32 + Math.cos(a) * r, -48 + Math.sin(a) * r), rnd(1, 2.6), "rgba(226,206,166,0.2)");
    }
    // carvings: a shadowed groove with a pale lower lip
    const carve = (pts) => {
      const q = pts.map((p) => P(...p));
      line(q.map(([x, y]) => [x + 2, y + 2]), "rgba(232,200,150,0.8)", 3.6);
      line(q, "rgba(38,20,8,0.95)", 3.8);
    };
    // J M
    carve([[-86, -4], [-66, -4]]); carve([[-73, -4], [-73, 26], [-80, 33], [-87, 27]]);
    carve([[-58, 33], [-58, -4], [-47, 14], [-36, -4], [-36, 33]]);
    // 9C
    carve([[68, 50], [57, 46], [57, 37], [65, 33], [74, 38], [73, 52], [66, 68]]);
    carve([[101, 36], [91, 31], [81, 40], [80, 54], [87, 64], [99, 60]]);
    // star and tally
    const star = [];
    for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * (TAU / 10), r = i % 2 ? 11 : 27; star.push([14 + Math.cos(a) * r, -82 + Math.sin(a) * r]); }
    carve(star);
    for (let i = 0; i < 4; i++) carve([[-34 + i * 9, 74], [-37 + i * 9, 98]]);
    carve([[-44, 92], [-2, 78]]);
    scratches(30, 30, 450, 450, 110, "rgba(228,204,160,0.45)", 26, 1.3);
    scratches(30, 30, 450, 450, 60, "rgba(38,22,10,0.5)", 30, 1.3);
    // chipped, worn rim: raw wood in a broken band
    for (let k = 0; k < 74; k++) {
      const a = rnd(0, TAU);
      patch(...P(Math.cos(a) * 147, Math.sin(a) * 147), rnd(5, 15), rnd(3, 8), rnd() < 0.6 ? "184,150,108" : "126,96,66", 0.28, 30, 2.8);
    }
    // the split and its hairlines
    const along = (r, o) => P(cs * r - sn * o, sn * r + cs * o);
    const crack = (r0, r1, o0, width) => {
      const pts = [];
      let o = o0;
      for (let r = r0; r <= r1; r += 11) { o += rnd(-3, 3); pts.push(along(r, o)); }
      line(pts.map(([x, y]) => [x + 2.2, y - 1]), "rgba(214,180,130,0.6)", width * 0.7);
      line(pts, "rgba(20,11,6,0.92)", width);
    };
    patch(...along(128, 0), 26, 26, "30,20,12", 0.08, 120, 7);
    crack(-52, 2, -3, 1.6); crack(0, 94, 3, 3.2); crack(92, 150, 3, 5.5);
    crack(70, 122, 15, 1.4); crack(100, 150, -13, 1.6); crack(-120, -70, 40, 1.2);
  });

  // ----- seat underside
  pixels(R.bottom, (i, j) => {
    const x = (i - 148) * 1.17, z = (j - 148) * 1.17;
    const u = x * cs + z * sn, v = -x * sn + z * cs;
    let c = mix([138, 100, 64], [88, 62, 40], smooth(0.2, 1, Math.sin((v + fbm(u * 0.012, v * 0.02) * 18) * 0.55)) * 0.7);
    c = mix(c, [42, 32, 24], smooth(0.4, 0.72, fbm(x * 0.02 + 8, z * 0.02)) * 0.8);
    c = mix(c, [38, 30, 22], smooth(112, 168, Math.hypot(x, z) + (fbm(x * 0.05, z * 0.05) - 0.5) * 50));
    const gr = (hash(i, j) - 0.5) * 26;
    return [c[0] + gr, c[1] + gr, c[2] + gr];
  });
  region(R.bottom, (x, y, w, h) => specks(x, y, w, h, 1100));

  // ----- seat edge: u round the seat, v from the underside (bottom of strip) to the top round-over
  pixels(R.edge, (i, j) => {
    const a = SPLIT + (i / 1024) * TAU, X = Math.cos(a) * 165, Z = Math.sin(a) * 165;
    const h = 1 - j / 100;
    let c = mix([148, 99, 54], [112, 72, 40], smooth(0.1, 1, Math.sin(j * 0.34 + fbm(X * 0.02, Z * 0.02) * 9)));
    const fine = noise(i * 0.06, j * 0.6);
    c = mix(c, fine > 0.5 ? [182, 134, 84] : [70, 45, 28], Math.abs(fine - 0.5) * 0.8);
    const side = 0.5 + 0.5 * Math.cos(a - wet);
    const n = fbm(i * 0.022, j * 0.045);
    const damp = smooth(0.32, 0.62, n + (0.5 - h) * 0.5 + side * 0.2 - 0.06);
    c = mix(c, mix([30, 24, 19], [64, 56, 40], noise(i * 0.12, j * 0.12)), damp * 0.92);
    // worn round-over: raw wood in a broken band
    const band = 1 - Math.abs(h - 0.82 + (fbm(i * 0.03, 4) - 0.5) * 0.3) / 0.2;
    const w = smooth(0, 0.55, band) * smooth(0.38, 0.58, fbm(i * 0.035 + 50, j * 0.06));
    c = mix(c, mix([196, 164, 118], [140, 108, 76], noise(i * 0.2, j * 0.3)), w * 0.9);
    const gr = (hash(i, j + 500) - 0.5) * 24;
    return [c[0] + gr, c[1] + gr, c[2] + gr];
  });
  region(R.edge, (x, y, w, h) => {
    specks(x, y, w, h, 2200);
    scratches(x, y + 8, w, h - 16, 130, "rgba(222,194,150,0.45)", 16, 1.2);
    scratches(x, y + 8, w, h - 16, 90, "rgba(20,12,6,0.6)", 14, 1.6);
    for (let k = 0; k < 30; k++) { // end checks
      const px = rnd(0, 1024), py = y + rnd(10, 70);
      line([[px, py], [px + rnd(-4, 4), py + rnd(10, 28)]], "rgba(18,10,5,0.75)", rnd(1, 2));
    }
    for (const px of [2, 1022]) line([[px, y], [px, y + h]], "rgba(20,11,6,0.9)", 4);
  });

  // ----- the split's two faces
  pixels(R.wall, (i, j) => {
    let c = mix([104, 72, 44], [44, 29, 18], smooth(0.3, 0.7, fbm(i * 0.03, j * 0.25)));
    c = mix(c, [168, 130, 86], smooth(0.62, 0.8, fbm(i * 0.02 + 9, j * 0.3)) * 0.7);
    const gr = (hash(i, j) - 0.5) * 30;
    return [c[0] + gr, c[1] + gr, c[2] + gr];
  });

  // ----- painted steel: tan paint chipped to rust
  // need(i, j) -> how strongly rust wants to be there (0..1)
  const steel = (rect, key, need, bare) => {
    pixels(rect, (i, j) => {
      const [, , w] = rect;
      let c = mix([190, 164, 112], [160, 130, 84], i / w);
      c = mix(c, [205, 183, 135], smooth(0.5, 0.75, fbm(i * 0.018 + key, j * 0.04)) * 0.7);
      c = mix(c, [112, 90, 60], smooth(0.48, 0.75, fbm(i * 0.03 + key * 3, j * 0.06 + 7)) * 0.65);
      const n = fbm(i * 0.027 + key * 11, j * 0.052 + key) + (noise(i * 0.22, j * 0.22 + key) - 0.5) * 0.2;
      const m = n + need(i, j) * 0.52 - 0.035;
      if (m > 0.73) {
        const deep = smooth(0.73, 0.9, m);
        c = mix([142, 78, 36], [70, 40, 24], deep);
        const f = noise(i * 0.22 + key, j * 0.22);
        if (f > 0.7) c = mix(c, [182, 100, 38], (f - 0.7) * 2.6);
        if (f < 0.3) c = mix(c, [38, 24, 17], (0.3 - f) * 3);
      } else if (m > 0.705) c = [222, 204, 160]; // lifted lip of the chip
      else if (m > 0.62) c = mix(c, [150, 98, 52], (m - 0.62) * 6);
      if (bare) {
        const b = bare(i, j);
        if (b > 0) c = mix(c, mix([128, 122, 112], [96, 70, 48], smooth(0.38, 0.66, fbm(i * 0.05, j * 0.1 + 33))), b);
      }
      const gr = (hash(i + key * 97, j) - 0.5) * 28;
      return [c[0] + gr, c[1] + gr, c[2] + gr];
    });
  };

  // legs: x runs from the seat (left) down to the floor (right)
  const len = 640, atRing = (634 - RING_Y) / (634 - 22);
  for (let k = 0; k < 4; k++) {
    const [x, y0, w, h] = R.legs, y = y0 + k * 78, rect = [x, y, w, h];
    steel(rect, k + 1, (i) => {
      const t = i / w;
      return Math.max(1 - smooth(0.03, 0.17, t), smooth(0.72, 0.97, t) * 1.05, (1 - smooth(0.01, 0.07, Math.abs(t - atRing))) * 0.9, smooth(0.4, 1, t) * 0.3);
    });
    region(rect, () => {
      specks(x, y, w, h, 900);
      patch(x + w * 0.84, y + h / 2, w * 0.18, h / 2, "70,52,34", 0.08, 200, 8); // floor grime
      for (let n = 0; n < 48; n++) { // runs, downhill to the right
        const sx = rnd() < 0.35 ? rnd(20, 90) : rnd() < 0.35 ? atRing * w + rnd(0, 14) : rnd(60, 900);
        const sy = y + rnd(2, h - 2), l = rnd(35, 210), wd = rnd(1.6, 4);
        const gradient = g.createLinearGradient(sx, 0, sx + l, 0);
        gradient.addColorStop(0, "rgba(94,46,18,0.9)"); gradient.addColorStop(0.5, "rgba(122,66,26,0.55)"); gradient.addColorStop(1, "rgba(140,82,34,0)");
        g.fillStyle = gradient;
        const bend = rnd(-2.5, 2.5);
        g.beginPath(); g.moveTo(sx, sy - wd / 2); g.quadraticCurveTo(sx + l * 0.5, sy + bend, sx + l, sy + bend * 0.4); g.quadraticCurveTo(sx + l * 0.5, sy + bend + wd * 0.6, sx, sy + wd / 2); g.fill();
        patch(sx, sy, wd * 2.2, wd * 1.4, "92,48,22", 0.4, 14, wd * 0.8);
      }
      patch(x + w - 40, y + h / 2, 90, h / 2, "58,40,26", 0.1, 170, 6);
      patch(x + 14, y + h / 2, 30, h / 2, "34,24,18", 0.14, 90, 6);
      scratches(x, y, w, h, 40, "rgba(236,222,186,0.55)", 16, 1.3);
      scratches(x + w * 0.55, y, w * 0.45, h, 45, "rgba(196,190,176,0.55)", 12, 1.2);
      scratches(x + w * 0.4, y, w * 0.6, h, 30, "rgba(40,26,16,0.55)", 14, 1.2);
    });
  }

  // foot ring: x round the ring, the middle of the strip is its top where shoes rest
  {
    const [x, y, w, h] = R.ring;
    steel(R.ring, 9,
      (i, j) => Math.max(smooth(0.2, 0.5, Math.abs(j / h - 0.5)) * 0.55, ...[0, 0.25, 0.5, 0.75, 1].map((q) => (1 - smooth(0.008, 0.045, Math.abs(i / w - q - 0.125))) * 0.9)),
      (i, j) => {
        const band = 1 - Math.abs(j / h - 0.5 + (fbm(i * 0.02, 1) - 0.5) * 0.25) / 0.24;
        return smooth(0, 0.4, band) * smooth(0.3, 0.5, fbm(i * 0.012 + 70, j * 0.04));
      });
    region(R.ring, () => {
      specks(x, y, w, h, 900);
      scratches(x, y + 16, w, h - 32, 150, "rgba(204,198,182,0.65)", 13, 1.2);
      scratches(x, y, w, h, 60, "rgba(40,24,14,0.6)", 12, 1.3);
      for (let n = 0; n < 55; n++) {
        const px = rnd(0, w), py = y + h * rnd(0.55, 0.7);
        line([[px, py], [px + rnd(-2, 2), py + rnd(8, 24)]], "rgba(110,58,24,0.55)", rnd(1, 2.4));
      }
    });
  }

  // seat plate under the wood: rusty steel with screws
  steel(R.plate, 5, (i, j) => 0.55 + smooth(55, 98, Math.hypot(i - 100, j - 100)) * 0.45);
  region(R.plate, (x, y, w, h) => {
    specks(x, y, w, h, 600);
    patch(x + 100, y + 100, 100, 100, "40,30,22", 0.1, 260, 9);
    for (const a of LEGS) {
      const px = x + 100 + Math.cos(a + 0.6) * 58, py = y + 100 + Math.sin(a + 0.6) * 58;
      patch(px, py, 15, 15, "100,50,20", 0.2, 50, 4);
      dot(px, py, 8, "#2c1c12"); dot(px - 1, py - 1, 6, "#80614a");
      line([[px - 5, py - 3], [px + 4, py + 2]], "#24160d", 2.4);
    }
  });

  // perished rubber
  pixels(R.rubber, (i, j) => {
    let c = mix([70, 68, 64], [42, 40, 37], smooth(0.35, 0.7, fbm(i * 0.05, j * 0.05)));
    c = mix(c, [118, 108, 92], smooth(0.45, 0.75, fbm(i * 0.04 + 5, j * 0.06)) * smooth(0.3, 1, j / 96) * 0.85);
    c = mix(c, [128, 122, 112], (1 - smooth(4, 18, j)) * smooth(0.35, 0.6, noise(i * 0.12, j * 0.12)));
    const gr = (hash(i, j + 9) - 0.5) * 26;
    return [c[0] + gr, c[1] + gr, c[2] + gr];
  });
  region(R.rubber, (x, y, w, h) => {
    specks(x, y, w, h, 450);
    for (let n = 0; n < 90; n++) {
      const px = x + rnd(0, w), py = y + rnd(0, h);
      line([[px, py], [px + rnd(-3, 3), py + rnd(3, 9)], [px + rnd(-5, 5), py + rnd(9, 15)]], "rgba(14,12,10,0.8)", 1.1);
      if (n % 3 === 0) line([[px + 2, py], [px + 3, py + 7]], "rgba(160,152,138,0.5)", 1);
    }
  });

  // open end of the bare leg
  region(R.end, (x, y) => {
    g.fillStyle = "#6a3a1e"; g.fillRect(x, y, 96, 96);
    patch(x + 48, y + 48, 46, 46, "160,92,40", 0.25, 120, 6);
    patch(x + 48, y + 48, 46, 46, "50,28,16", 0.25, 100, 6);
    dot(x + 48, y + 48, 33, "#130c08");
    patch(x + 48, y + 62, 26, 16, "112,82,52", 0.18, 70, 5);
    specks(x, y, 96, 96, 160);
  });
  return canvas;
}

// ---------------------------------------------------------------- geometry
class Part {
  constructor() { this.p = []; this.n = []; this.uv = []; this.index = []; }
  v(pos, normal, px, py) {
    this.p.push(pos.x * MM, pos.y * MM, pos.z * MM);
    const n = normal.clone().normalize();
    this.n.push(n.x, n.y, n.z);
    this.uv.push(px / T, 1 - py / T);
    return this.p.length / 3 - 1;
  }
  // wind so the face points the way its vertex normals do
  tri(a, b, c) {
    const at = (arr, i) => new THREE.Vector3().fromArray(arr, i * 3);
    const A = at(this.p, a), face = at(this.p, b).sub(A).cross(at(this.p, c).sub(A));
    const n = at(this.n, a).add(at(this.n, b)).add(at(this.n, c));
    if (face.dot(n) >= 0) this.index.push(a, b, c);
    else this.index.push(a, c, b);
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  geometry() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    geo.setIndex(this.index);
    return geo;
  }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const radial = (a) => V(Math.cos(a), 0, Math.sin(a));

function seat() {
  const part = new Part(), SIDES = 20;
  // edge profile, underside to top: [radius, height above the underside, normal out, normal up]
  const prof = [[145, 0, 0.3, -1], [162, 8, 0.85, -0.5], [166, 24, 1, 0], [161, 39, 0.85, 0.55], [150, 45, 0.35, 1]];
  const arc = [0, 0.2, 0.48, 0.76, 1];
  const cs = Math.cos(SPLIT), sn = Math.sin(SPLIT);
  const across = V(-sn, 0, cs); // towards increasing angle
  const end = (i) => (i === 0 ? 1 : i === SIDES ? -1 : 0);
  // position of column i, ring of radius r at height y; the two end columns are the split's lips
  const at = (i, r, y) => {
    const a = SPLIT + (i / SIDES) * TAU, side = end(i);
    const p = radial(a).multiplyScalar(r);
    let h = SEAT_Y + y;
    // one corner of the split has lifted and a chunk of rim is gone
    if (side) p.addScaledVector(across, side * 8 * (r / 166));
    if (side === 1 && r > 100) { p.multiplyScalar(0.93); h += 4; }
    if (i === 1) p.multiplyScalar(0.99);
    p.y = h;
    return p;
  };
  const rows = prof.map((q, k) => {
    const row = [];
    for (let i = 0; i <= SIDES; i++) {
      const a = SPLIT + (i / SIDES) * TAU;
      const n = radial(a).multiplyScalar(q[2]); n.y = q[3];
      const [x, y, w, h] = R.edge;
      row.push(part.v(at(i, q[0], q[1]), n, x + 2 + (i / SIDES) * (w - 4), y + h - 2 - arc[k] * (h - 4)));
    }
    return row;
  });
  for (let k = 0; k < prof.length - 1; k++)
    for (let i = 0; i < SIDES; i++) part.quad(rows[k][i], rows[k][i + 1], rows[k + 1][i + 1], rows[k + 1][i]);

  // the two faces, flat planar art, with a jagged point half way along the split
  const mids = [];
  const face = (ringIndex, centreY, up) => {
    const q = prof[ringIndex];
    const uvOf = (p) => up > 0
      ? [256 + p.x * (250 / 150), 256 + p.z * (250 / 150)]
      : [R.bottom[0] + 148 + p.x / 1.17, 148 + p.z / 1.17];
    const vert = (p, n = V(0, up, 0)) => part.v(p, n, ...uvOf(p));
    const centre = V(0, SEAT_Y + centreY, 0);
    const c = vert(centre);
    const rim = [];
    for (let i = 0; i <= SIDES; i++) {
      const n = radial(SPLIT + (i / SIDES) * TAU).multiplyScalar(up > 0 ? 0.3 : 0); n.y = up;
      rim.push(vert(at(i, q[0], q[1]), n));
    }
    for (let i = 1; i < SIDES - 1; i++) part.tri(c, rim[i], rim[i + 1]);
    const lips = [1, -1].map((side) => {
      const p = radial(SPLIT).multiplyScalar(86).addScaledVector(across, 7 + side * 3.2);
      p.y = SEAT_Y + (centreY + q[1]) / 2;
      return { p, v: vert(p) };
    });
    part.tri(c, lips[0].v, rim[1]); part.tri(lips[0].v, rim[0], rim[1]);
    part.tri(c, rim[SIDES - 1], lips[1].v); part.tri(lips[1].v, rim[SIDES - 1], rim[SIDES]);
    mids.push({ centre, lips: lips.map((l) => l.p) });
  };
  face(4, 42.5, 1);
  face(0, 0, -1);

  // walls of the split
  const [top, bottom] = mids;
  [0, SIDES].forEach((col, s) => {
    const loop = [bottom.centre, bottom.lips[s], ...prof.map((q) => at(col, q[0], q[1])), top.lips[s], top.centre];
    const n = across.clone().multiplyScalar(s === 0 ? -1 : 1);
    const flat = loop.map((p) => new THREE.Vector2(p.x * cs + p.z * sn, p.y - SEAT_Y));
    const [x, y, w, h] = R.wall;
    const ids = loop.map((p, k) => part.v(p, n, x + 2 + clamp(flat[k].x / 170) * (w - 4), y + h - 2 - clamp(flat[k].y / 50) * (h - 4)));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(flat, [])) part.tri(ids[a], ids[b], ids[c]);
  });
  return part.geometry();
}

// a tube along a path; up(i) gives the direction that the strip's middle faces
function tube(part, pts, radius, sides, rect, refs, closed = false) {
  const [x, y, w, h] = rect;
  const n = pts.length, lengths = [0];
  const count = closed ? n + 1 : n;
  for (let i = 1; i < count; i++) lengths.push(lengths[i - 1] + pts[i % n].distanceTo(pts[i - 1]));
  const total = lengths[count - 1];
  const rows = [];
  for (let i = 0; i < count; i++) {
    const k = i % n;
    const prev = closed ? pts[(k + n - 1) % n] : pts[Math.max(0, k - 1)];
    const next = closed ? pts[(k + 1) % n] : pts[Math.min(n - 1, k + 1)];
    const dir = next.clone().sub(prev).normalize();
    const e1 = refs(k).clone().addScaledVector(dir, -refs(k).dot(dir)).normalize();
    const e2 = dir.clone().cross(e1);
    const row = [];
    for (let s = 0; s <= sides; s++) {
      const f = (s / sides) * TAU - Math.PI;
      const nn = e1.clone().multiplyScalar(Math.cos(f)).addScaledVector(e2, Math.sin(f));
      row.push(part.v(pts[k].clone().addScaledVector(nn, radius), nn, x + (lengths[i] / total) * w, y + 1 + (s / sides) * (h - 2)));
    }
    rows.push(row);
  }
  for (let i = 0; i < count - 1; i++)
    for (let s = 0; s < sides; s++) part.quad(rows[i][s], rows[i][s + 1], rows[i + 1][s + 1], rows[i + 1][s]);
}

const legPoint = (a, r, y) => radial(a).multiplyScalar(r).setY(y);
function legAt(a, y) { // on the straight lower run
  const [r0, y0] = PATH[2], [r1, y1] = PATH[3];
  return legPoint(a, r0 + ((y0 - y) / (y0 - y1)) * (r1 - r0), y);
}

function steelParts() {
  const part = new Part(), [lx, ly, lw, lh] = R.legs;
  LEGS.forEach((a, k) => {
    const pts = PATH.map(([r, y]) => legPoint(a, r, y));
    if (k === BARE) pts[3] = legAt(a, 24);
    tube(part, pts, 13, 8, [lx, ly + k * 78, lw, lh], () => radial(a));
    if (k === BARE) { // open, rusty end
      const dir = pts[3].clone().sub(pts[2]).normalize();
      const e1 = radial(a).addScaledVector(dir, -radial(a).dot(dir)).normalize(), e2 = dir.clone().cross(e1);
      const [x, y] = R.end;
      const ids = [];
      for (let s = 0; s < 8; s++) {
        const f = (s / 8) * TAU - Math.PI;
        const p = pts[3].clone().addScaledVector(e1, Math.cos(f) * 13).addScaledVector(e2, Math.sin(f) * 13);
        ids.push(part.v(p, dir, x + 48 + Math.cos(f) * 46, y + 48 + Math.sin(f) * 46));
      }
      for (let s = 1; s < 7; s++) part.tri(ids[0], ids[s], ids[s + 1]);
    }
  });

  // foot ring, outside all four legs; the front span has been kicked in and down
  const legR = legAt(0, RING_Y).x;
  const ringR = legR + 13 + 6.5;
  const pts = [], out = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    const d = i >= 3 && i <= 9 ? [0, 0.16, 0.55, 1, 0.5, 0.1, 0][i - 3] : 0;
    pts.push(radial(a).multiplyScalar(ringR - d * 58).setY(RING_Y - d * 82));
    out.push(radial(a));
  }
  // section: the strip's middle faces up
  const ringPart = new Part();
  tube(ringPart, pts, 8.5, 5, R.ring, () => V(0, 1, 0), true);

  // mounting plate under the seat
  const [px, py] = R.plate;
  const disc = (y, ny) => {
    const ids = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.39;
      ids.push(part.v(radial(a).multiplyScalar(118).setY(y), V(0, ny, 0), px + 100 + Math.cos(a) * 98, py + 100 + Math.sin(a) * 98));
    }
    for (let i = 1; i < 7; i++) part.tri(ids[0], ids[i], ids[i + 1]);
  };
  disc(628, -1);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.39, b = ((i + 1) / 8) * TAU + 0.39, n = radial((a + b) / 2);
    const q = [[a, 628], [b, 628], [b, SEAT_Y + 0.5], [a, SEAT_Y + 0.5]].map(([t, y], j) =>
      part.v(radial(t).multiplyScalar(118).setY(y), n, px + 8 + (j === 1 || j === 2 ? 60 : 0), py + 8 + (j > 1 ? 0 : 14)));
    part.quad(...q);
  }
  return mergeGeometries([part.geometry(), ringPart.geometry()]);
}

function feet() {
  const part = new Part(), [x, y, w, h] = R.rubber;
  LEGS.forEach((a, k) => {
    if (k === BARE) return;
    const ring = (height, r, v, ny) => {
      const c = legAt(a, height), row = [];
      for (let s = 0; s <= 8; s++) {
        const f = (s / 8) * TAU, n = radial(f); n.y = ny;
        const u = ((s / 8) * 0.7 + k * 0.1) % 1.001;
        row.push(part.v(c.clone().addScaledVector(radial(f), r), n, x + u * w, y + v * h));
      }
      return row;
    };
    const band = (p, q) => { for (let s = 0; s < 8; s++) part.quad(p[s], p[s + 1], q[s + 1], q[s]); };
    // lip round the leg, then the flared wall
    band(ring(50, 13, 0.02, 4), ring(47, 18, 0.2, 1.2));
    band(ring(47, 18, 0.2, 0.2), ring(0, 20.5, 0.98, 0.05));
    const sole = ring(0, 20.5, 0.9, -50);
    for (let s = 1; s < 7; s++) part.tri(sole[0], sole[s], sole[s + 1]);
  });
  return part.geometry();
}

export default function make() {
  seed = 7;
  const map = new THREE.CanvasTexture(paint());
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const matte = new THREE.MeshStandardMaterial({ map, roughness: 0.82, metalness: 0 });
  const metal = new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.22 });

  const wood = seat(), rubber = feet(), steel = steelParts();
  const soft = mergeGeometries([wood, rubber]);

  // one foot short: rock about the line through its two neighbours until the bare end touches
  const low = legAt(LEGS[BARE], 24).y - 13 * 0.23;
  const reach = legAt(LEGS[BARE], 0).setY(0).length();
  const axis = radial(LEGS[BARE] + Math.PI / 2);
  let angle = Math.atan(low / reach);
  if (radial(LEGS[BARE]).applyAxisAngle(axis, angle).y > 0) angle = -angle;
  const tilt = new THREE.Matrix4().makeRotationAxis(axis, angle);
  const geos = [soft, steel];
  const box = new THREE.Box3();
  for (const geo of geos) {
    geo.applyMatrix4(tilt);
    geo.computeBoundingBox();
    box.union(geo.boundingBox);
  }
  const c = box.getCenter(new THREE.Vector3());
  for (const geo of geos) geo.translate(-c.x, -box.min.y, -c.z);

  const group = new THREE.Group();
  group.name = "lab stool";
  const a = new THREE.Mesh(soft, matte); a.name = "seat-and-feet";
  const b = new THREE.Mesh(steel, metal); b.name = "frame";
  group.add(a, b);
  return group;
}
