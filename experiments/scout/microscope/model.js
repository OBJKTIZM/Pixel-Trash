// A 1960s school microscope, left on a bench under a leaking roof.
// Authored in millimetres, returned in metres. Y up, front +Z.
import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

const TEX = 1024;
// atlas regions: [x, y, w, h] in canvas pixels
const R = {
  footSide: [0, 0, 1024, 72],
  footTop: [0, 76, 300, 420],
  arm: [304, 76, 260, 600],
  brass: [568, 76, 452, 500],
  stage: [0, 500, 200, 284],
  obj0: [568, 580, 300, 40],
  obj1: [568, 624, 300, 40],
  obj2: [568, 668, 300, 40],
  knurl: [568, 712, 452, 64],
  knobFace: [0, 790, 180, 180],
  mirror: [184, 790, 200, 200],
  lens: [388, 790, 200, 200],
  black: [592, 790, 220, 220],
  clip: [816, 790, 200, 100],
};

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

// ---------- the optical axis: tilted 15 degrees back ----------
const TILT = THREE.MathUtils.degToRad(15);
const AXIS = V(0, Math.cos(TILT), -Math.sin(TILT));
const BACK = V(0, -Math.sin(TILT), -Math.cos(TILT));
const STAGE_C = V(0, 118, 12);
const onAxis = (s, back = 0) => STAGE_C.clone().addScaledVector(AXIS, s).addScaledVector(BACK, back);

// ---------- foot and arm plans ----------
// horseshoe outline as [z, x], counter-clockwise seen from above
const FOOT = [
  [92, 38], [104, 48], [103, 66], [90, 75], [-28, 75], [-66, 67], [-91, 50], [-102, 27], [-105, 0],
  [-102, -27], [-91, -50], [-66, -67], [-28, -75], [90, -75], [103, -66], [104, -48], [92, -38],
  [8, -37], [-13, -27], [-22, 0], [-13, 27], [8, 37],
];
// arm path: z, y, width, depth
const ARM = [
  [-62, 26, 46, 50], [-66, 36, 32, 38], [-76, 66, 27, 31], [-88, 122, 24, 28], [-86, 184, 24, 28], [-72, 228, 27, 31], [-57, 243, 27, 30], [-40, 248, 24, 24],
];
const section = (w, d) => {
  const a = w / 2, b = d / 2, c = Math.min(w, d) * 0.27;
  return [[a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c], [-a + c, -b], [a - c, -b]];
};
const SEC_U = (() => {
  const p = section(24, 28), l = [0];
  for (let i = 0; i < 8; i++) l.push(l[i] + Math.hypot(p[(i + 1) % 8][0] - p[i][0], p[(i + 1) % 8][1] - p[i][1]));
  return l.map((v) => v / l[8]);
})();

// ---------- painting ----------
function makeRandom(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t), u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const q = (k) => l(l(hash(xi, yi, zi + k), hash(xi + 1, yi, zi + k), u), l(hash(xi, yi + 1, zi + k), hash(xi + 1, yi + 1, zi + k), u), v);
  return l(q(0), q(1), w);
}
const fbm = (x, y, z, s) => noise(x / s, y / s, z / s) * 0.57 + noise(x / s * 2.1 + 7, y / s * 2.1, z / s * 2.1) * 0.29 + noise(x / s * 4.3, y / s * 4.3 + 3, z / s * 4.3) * 0.14;

// chipped black enamel over rusting iron. p is in mm.
function enamel(p, wear, dust, fade) {
  const [x, y, z] = p;
  const field = fbm(x, y, z, 13) * 0.62 + fbm(x + 40, y, z, 3.2) * 0.38 + wear * 0.36;
  let c = mix([27, 26, 29], [62, 58, 58], clamp((fbm(x, y + 90, z, 26) - 0.3) * 1.9 + fade * 0.35));
  if (field > 0.74) {
    c = mix([96, 58, 34], [50, 31, 22], smooth(0.38, 0.62, fbm(x, y, z + 20, 4.5)));
    if (fbm(x + 9, y, z, 1.6) > 0.64) c = mix(c, [164, 90, 38], 0.75);
    if (noise(x * 1.4, y * 1.4, z * 1.4) > 0.76) c = mix(c, [24, 16, 12], 0.7);
  } else if (field > 0.715) {
    c = [126, 114, 98];
  } else {
    c = mix(c, [86, 56, 36], smooth(0.62, 0.715, field) * 0.6); // stain creeping from the chips
  }
  const d = dust * smooth(0.25, 0.72, fbm(x + 100, y, z, 11));
  c = mix(c, [142, 132, 112], d * 0.72);
  return c;
}

// tarnished brass: brown first, green in the joints, bright where hands rubbed
function brass(p, joint, rub, dust) {
  const [x, y, z] = p;
  let c = mix([146, 110, 54], [94, 66, 34], smooth(0.35, 0.65, fbm(x, y, z, 17)));
  c = mix(c, [60, 45, 30], smooth(0.47, 0.67, fbm(x + 30, y, z, 8)) * 0.85);
  c = mix(c, [200, 164, 84], rub * smooth(0.4, 0.66, fbm(x, y + 50, z, 10)));
  const g = fbm(x, y, z + 60, 9) * 0.65 + fbm(x, y, z, 2.6) * 0.35 + joint * 0.27;
  if (g > 0.71) {
    c = mix([62, 92, 70], [112, 146, 118], smooth(0.42, 0.65, fbm(x, y, z, 3)));
    if (noise(x * 1.2, y * 1.2, z * 1.2) > 0.74) c = [48, 68, 48];
  } else c = mix(c, [78, 84, 48], smooth(0.56, 0.68, g) * 0.75);
  c = mix(c, [146, 134, 112], dust * smooth(0.4, 0.75, fbm(x + 100, y, z, 7)) * 0.65);
  return c;
}

function paintAtlas() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const rnd = makeRandom(1963);
  const img = g.createImageData(TEX, TEX);
  const px = img.data;
  for (let i = 0; i < px.length; i += 4) { px[i] = 38; px[i + 1] = 33; px[i + 2] = 31; px[i + 3] = 255; }
  const paint = (r, fn, grain = 11) => {
    const [x0, y0, w, h] = r;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const c = fn((i + 0.5) / w, 1 - (j + 0.5) / h);
      let n = (rnd() - 0.5) * 2 * grain;
      if (rnd() < 0.012) n += rnd() < 0.5 ? 34 : -28;
      const k = ((y0 + j) * TEX + x0 + i) * 4;
      px[k] = c[0] + n; px[k + 1] = c[1] + n; px[k + 2] = c[2] + n * 0.9;
    }
  };

  // foot side: a strip round the horseshoe; rust from the ground up and on the worn top edge
  let per = 0;
  for (let i = 0; i < FOOT.length; i++) { const a = FOOT[i], b = FOOT[(i + 1) % FOOT.length]; per += Math.hypot(a[0] - b[0], a[1] - b[1]); }
  paint(R.footSide, (a, b) => {
    const wear = Math.max(smooth(0.6, 0.0, b) * 0.85, smooth(0.62, 0.74, b) * smooth(0.95, 0.8, b) * 0.9, 0.2);
    return enamel([a * per, b * 34, 5], wear, smooth(0.8, 1, b) * 0.6, b * 0.3);
  });

  // foot top: planar, worn all round its edge
  const edgeDist = (z, x) => {
    let best = 1e9;
    for (let i = 0; i < FOOT.length; i++) {
      const [az, ax] = FOOT[i], [bz, bx] = FOOT[(i + 1) % FOOT.length];
      const t = clamp(((z - az) * (bz - az) + (x - ax) * (bx - ax)) / ((bz - az) ** 2 + (bx - ax) ** 2));
      best = Math.min(best, Math.hypot(z - az - (bz - az) * t, x - ax - (bx - ax) * t));
    }
    return best;
  };
  paint(R.footTop, (a, b) => {
    const x = a * 150 - 75, z = (1 - b) * 210 - 105;
    const d = edgeDist(z, x);
    const joint = smooth(18, 0, Math.hypot(x * 1.1, z + 62) - 22); // where the arm rises
    const wear = Math.max(smooth(12, 4, d) * 0.85, joint * 0.55, smooth(50, 100, z) * 0.35, 0.08);
    return enamel([x, 0, z], wear, 0.92 - smooth(12, 4, d) * 0.5, 0.5);
  });

  // arm: u round the section, v up the path
  paint(R.arm, (a, b) => {
    let corner = 1;
    for (let i = 0; i <= 8; i++) corner = Math.min(corner, Math.abs(a - SEC_U[i]));
    const ang = a * Math.PI * 2;
    const p = [Math.cos(ang) * 15, b * 290, Math.sin(ang) * 15];
    const wear = Math.max(smooth(0.03, 0.004, corner) * 0.62, smooth(0.22, 0.0, b) * 0.75, smooth(0.93, 1, b) * 0.6, 0.06);
    const upFace = smooth(0.7, 0.95, b) * 0.8 + smooth(0.2, 0.05, b) * 0.6 + 0.12;
    return enamel(p, wear, upFace, b * 0.6);
  });

  // brass tube: b follows the lathe profile from the nose (0) to the eyepiece (1)
  paint(R.brass, (a, b) => {
    const ang = a * Math.PI * 2;
    const p = [Math.cos(ang) * 17, b * 200, Math.sin(ang) * 17];
    let joint = 0;
    for (const j of [0.0, 0.13, 0.71, 0.81, 0.9]) joint = Math.max(joint, smooth(0.04, 0.006, Math.abs(b - j)));
    joint = Math.max(joint, smooth(0.28, 0.05, b) * 0.45);
    const rub = smooth(0.3, 0.45, b) * smooth(0.68, 0.55, b) + smooth(0.9, 0.97, b) * 0.6;
    return brass(p, joint, rub, smooth(0.25, 0.0, Math.abs(a - 0.5) - 0.2) * 0.15 + smooth(0.84, 0.9, b) * 0.4);
  });

  // stage: planar, x -50..50, z -90..52
  paint(R.stage, (a, b) => {
    const x = a * 100 - 50, z = (1 - b) * 142 - 90;
    const d = Math.min(50 - Math.abs(x), 50 - z, z > -44 ? 99 : Math.max(0, (Math.abs(z + 44)) + 99));
    const hole = Math.hypot(x, z);
    const scrape = smooth(14, 4, Math.hypot(x * 0.8, z - 34)); // where slides were dragged on
    let c = enamel([x, 40, z], Math.max(smooth(10, 1, d) * 0.72, scrape * 0.35, smooth(17, 11, hole) * 0.45, 0.02), 0.95 - smooth(8, 2, d) * 0.5, 0.45);
    if (hole < 13.5) c = mix([150, 116, 60], [84, 96, 60], smooth(0.4, 0.62, fbm(x, z, 2, 4)));
    if (hole < 10.5) c = mix([9, 9, 11], [72, 66, 56], smooth(0.55, 0.8, fbm(x, z, 9, 3)) * 0.6);
    // ring a long dried drop left
    const ring = Math.abs(Math.hypot(x - 26, z - 20) - 9 - fbm(x, z, 1, 4) * 4);
    if (ring < 1.1) c = mix(c, [178, 168, 140], 0.55);
    return c;
  });

  // objectives: plated barrels, pitted, brown round the joints, one colour band each
  const bands = [[150, 46, 34], [190, 150, 40], [46, 80, 130]];
  [R.obj0, R.obj1, R.obj2].forEach((r, k) => paint(r, (a, b) => {
    const ang = a * Math.PI * 2;
    const p = [Math.cos(ang) * 9 + k * 40, b * 34, Math.sin(ang) * 9];
    let c = mix([184, 182, 172], [118, 116, 108], smooth(0.35, 0.65, fbm(p[0], p[1], p[2], 8)));
    const haze = Math.max(smooth(0.3, 0, b), smooth(0.12, 0.0, Math.abs(b - 0.62)), smooth(0.85, 1, b));
    c = mix(c, [104, 74, 44], smooth(0.35, 0.68, fbm(p[0], p[1], p[2] + 9, 4)) * (0.25 + haze * 0.75));
    if (b > 0.4 && b < 0.55 && fbm(p[0] + 3, p[1], p[2], 3) < 0.66) c = mix(bands[k], c, 0.15);
    if (b > 0.86) c = mix(c, [40, 34, 28], 0.55);
    if (noise(p[0] * 1.3, p[1] * 1.3, p[2] * 1.3) > 0.78) c = mix(c, [66, 46, 30], 0.75);
    return c;
  }));

  // knob rims: knurling painted as light and shadow
  paint(R.knurl, (a, b) => {
    const tooth = (a * 56) % 1;
    const p = [a * 290, b * 20, 70];
    let c = enamel(p, 0.14 + smooth(0.25, 0, b) * 0.4 + smooth(0.75, 1, b) * 0.4, 0.3, 0.3);
    if (b > 0.12 && b < 0.88) c = mix(c, tooth < 0.45 ? [146, 134, 116] : [6, 5, 6], tooth < 0.45 ? 0.38 * smooth(0.3, 0.55, fbm(p[0], p[1], p[2], 12)) + 0.1 : 0.55);
    return c;
  });
  // knob faces: black, with a brass dished centre
  paint(R.knobFace, (a, b) => {
    const x = a * 48 - 24, y = b * 48 - 24, r = Math.hypot(x, y);
    let c = enamel([x, y, 130], Math.max(smooth(16.5, 20, r) * 0.62, 0.06), smooth(-6, 20, y) * 0.75, 0.4);
    if (r < 10) c = brass([x, y, 8], smooth(7.5, 10, r), smooth(6, 1, r) * 0.7, 0.25);
    if (r > 13.5 && r < 14.6) c = mix(c, [150, 138, 116], 0.45);
    return c;
  });

  // mirror: silvering gone, spotted black at the rim, dust and dried drips
  paint(R.mirror, (a, b) => {
    const x = a * 50 - 25, y = b * 50 - 25, r = Math.hypot(x, y);
    let c = mix([150, 164, 170], [66, 80, 88], clamp((x - y) / 50 + 0.5));
    const rot = fbm(x, y, 3, 6) + smooth(10, 24, r) * 0.3;
    if (rot > 0.72) c = mix([84, 66, 44], [28, 24, 20], smooth(0.72, 0.86, rot));
    else c = mix(c, [142, 120, 82], smooth(0.56, 0.72, rot));
    c = mix(c, [150, 142, 122], smooth(0.4, 0.75, fbm(x, y, 40, 9)) * 0.55);
    if (noise(x * 1.1, y * 1.1, 4) > 0.8) c = mix(c, [40, 32, 24], 0.6);
    return c;
  }, 8);

  // eyepiece lens
  paint(R.lens, (a, b) => {
    const x = a * 2 - 1, y = b * 2 - 1, r = Math.hypot(x, y);
    let c = mix([40, 62, 74], [10, 16, 22], smooth(0.1, 0.9, Math.hypot(x + 0.25, y - 0.3)));
    c = mix(c, [138, 130, 112], smooth(0.45, 0.8, fbm(x * 12, y * 12, 7, 5)) * 0.5 + smooth(0.7, 1, r) * 0.4);
    return c;
  }, 6);

  // plain black casting for small parts
  paint(R.black, (a, b) => {
    const p = [a * 80, b * 80, 210];
    return enamel(p, 0.2, 0.35, b * 0.5);
  });
  // spring steel clips: dull, freckled
  paint(R.clip, (a, b) => {
    let c = mix([164, 160, 148], [112, 108, 98], smooth(0.35, 0.65, fbm(a * 60, b * 16, 5, 9)));
    c = mix(c, [96, 60, 34], smooth(0.5, 0.72, fbm(a * 60, b * 16, 30, 7)));
    return c;
  });
  g.putImageData(img, 0, 0);

  // ---- strokes: rust runs, scratches, labels, crack ----
  const clipTo = (r, fn) => { g.save(); g.beginPath(); g.rect(...r); g.clip(); fn(...r); g.restore(); };
  const runs = (r, n, top, len, col) => clipTo(r, (x0, y0, w, h) => {
    for (let i = 0; i < n; i++) {
      let x = x0 + rnd() * w;
      const y = y0 + h * (top[0] + rnd() * (top[1] - top[0])), l = len[0] + rnd() ** 2 * (len[1] - len[0]);
      const wd = 1.2 + rnd() * 2.4;
      for (let s = 0; s < l; s += 2) {
        x += (rnd() - 0.5) * 0.9;
        g.fillStyle = `rgba(${col},${0.62 * (1 - s / l)})`;
        g.fillRect(x, y + s, wd * (1 - 0.6 * s / l), 2.2);
      }
      g.fillStyle = `rgba(${col},0.7)`; g.beginPath(); g.ellipse(x0 + (x - x0), y, wd, wd * 0.7, 0, 0, 7); g.fill();
    }
  });
  const scratches = (r, n, col, lo = 0) => clipTo(r, (x0, y0, w, h) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + rnd() * w, y = y0 + h * (lo ? 1 - rnd() ** 1.8 : rnd()), a = rnd() * Math.PI, l = 3 + rnd() ** 2 * 18;
      g.strokeStyle = `rgba(${col},${0.2 + rnd() * 0.45})`; g.lineWidth = 0.6 + rnd() * 0.9;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.6); g.stroke();
    }
  });
  runs(R.footSide, 90, [0.1, 0.5], [10, 45], "142,82,38");
  runs(R.arm, 34, [0.0, 0.92], [14, 90], "128,76,40");
  runs(R.brass, 24, [0.08, 0.3], [20, 100], "56,96,74");
  runs(R.brass, 22, [0.28, 0.85], [14, 80], "58,40,24");
  scratches(R.footSide, 140, "172,162,146", 1);
  scratches(R.footTop, 150, "160,150,132");
  scratches(R.arm, 130, "158,148,132", 1);
  scratches(R.brass, 110, "238,212,150");
  scratches(R.brass, 60, "50,34,18");
  scratches(R.stage, 100, "186,176,156");
  scratches(R.black, 60, "160,150,132");

  // inventory sticker on the right prong, foxed and torn
  clipTo(R.footTop, (x0, y0) => {
    g.translate(x0 + (56 + 75) * 2, y0 + (52 + 105) * 2); g.rotate(-0.09);
    g.fillStyle = "#b9a679"; g.beginPath();
    [[-27, -23], [25, -24], [27, 6], [19, 10], [23, 23], [-18, 22], [-20, 15], [-27, 17]].forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
    g.fill();
    g.strokeStyle = "#8e3428"; g.lineWidth = 1.6; g.strokeRect(-23, -19, 45, 37);
    g.fillStyle = "#2c2620"; g.textAlign = "center"; g.font = "bold 11px sans-serif"; g.fillText("ROOM 12", -1, -5);
    g.font = "bold 19px serif"; g.fillText("No 7", -1, 14);
    for (let i = 0; i < 170; i++) {
      const x = (rnd() - 0.5) * 56, y = (rnd() - 0.5) * 48, edge = Math.max(Math.abs(x) / 28, Math.abs(y) / 24);
      g.fillStyle = rnd() < 0.55 ? `rgba(124,82,36,${0.1 + edge * 0.35})` : `rgba(214,204,176,${0.15 + rnd() * 0.3})`;
      g.beginPath(); g.arc(x, y, 0.6 + rnd() * rnd() * 4, 0, 7); g.fill();
    }
  });
  // maker's plate up both flat sides of the arm
  clipTo(R.arm, (x0, y0, w, h) => {
    const mid = [(SEC_U[0] + SEC_U[1]) / 2, (SEC_U[4] + SEC_U[5]) / 2];
    mid.forEach((u, k) => {
      g.save();
      g.translate(x0 + u * w, y0 + h * 0.47); g.rotate(-Math.PI / 2);
      g.fillStyle = "#9c7c3c"; g.fillRect(-62, -14, 124, 28);
      g.strokeStyle = "#2a1f10"; g.lineWidth = 2; g.strokeRect(-58, -10, 116, 20);
      g.fillStyle = "#1e160a"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 17px serif";
      g.fillText("VERRIN OPTIC", 0, 1);
      for (let i = 0; i < 240; i++) {
        const x = (rnd() - 0.5) * 124, y = (rnd() - 0.5) * 28, e = Math.max(Math.abs(x) / 62, Math.abs(y) / 14);
        g.fillStyle = rnd() < 0.3 + e * 0.2 ? `rgba(70,108,82,${0.2 + e * 0.5})` : `rgba(70,46,22,${0.12 + e * 0.35})`;
        g.beginPath(); g.arc(x, y, 0.6 + rnd() * rnd() * 4, 0, 7); g.fill();
      }
      g.restore();
    });
  });
  // magnification marks on the barrels (front is at u = 0.5)
  [[R.obj0, "x10"], [R.obj1, "x40"], [R.obj2, "x4"]].forEach(([r, t]) => clipTo(r, (x0, y0, w, h) => {
    g.fillStyle = "rgba(24,18,12,0.85)"; g.font = "bold 12px sans-serif"; g.textAlign = "center";
    for (const u of [0.25, 0.5, 0.75]) g.fillText(t, x0 + w * u, y0 + h * 0.83);
  }));
  // the crack in the eyepiece lens
  clipTo(R.lens, (x0, y0, w, h) => {
    const lines = [
      [[0.06, 0.3], [0.25, 0.39], [0.36, 0.37], [0.5, 0.52], [0.63, 0.57], [0.74, 0.74], [0.82, 0.9]],
      [[0.5, 0.52], [0.53, 0.68], [0.45, 0.8], [0.46, 0.98]],
      [[0.36, 0.37], [0.46, 0.24], [0.6, 0.2], [0.68, 0.06]],
      [[0.63, 0.57], [0.8, 0.53], [0.97, 0.6]],
    ];
    for (const [dx, col, lw] of [[3, "rgba(2,4,6,0.95)", 3.5], [0, "rgba(214,232,228,0.95)", 2.6]]) {
      g.strokeStyle = col;
      lines.forEach((l, i) => {
        g.lineWidth = i ? lw * 0.7 : lw;
        g.beginPath(); l.forEach((p, j) => g[j ? "lineTo" : "moveTo"](x0 + p[0] * w + dx, y0 + p[1] * h + dx)); g.stroke();
      });
    }
    g.strokeStyle = "rgba(200,220,230,0.45)"; g.lineWidth = 7;
    g.beginPath(); g.arc(x0 + w / 2, y0 + h / 2, w * 0.34, 3.5, 4.6); g.stroke();
  });
  return cv;
}

// ---------- mesh building ----------
class Soup {
  constructor() { this.p = []; this.uv = []; }
  tri(a, b, c, ta, tb, tc) {
    this.p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    this.uv.push(...ta, ...tb, ...tc);
  }
  quad(a, b, c, d, ta, tb, tc, td) { this.tri(a, b, c, ta, tb, tc); this.tri(a, c, d, ta, tc, td); }
  mesh(material, name) {
    let geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(this.p.map((v) => v * 0.001), 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    geo = toCreasedNormals(geo, THREE.MathUtils.degToRad(50));
    const m = new THREE.Mesh(geo, material);
    m.name = name; m.castShadow = m.receiveShadow = true;
    return m;
  }
}
// region coordinates (a across, b up) to uv
const at = (r, a, b) => [(r[0] + 1 + a * (r[2] - 2)) / TEX, 1 - (r[1] + 1 + (1 - b) * (r[3] - 2)) / TEX];

// basis for turning round an axis; angle 0 points along "zero"
function frame(axis, zero) {
  const a = axis.clone().normalize();
  const u = zero.clone().addScaledVector(a, -zero.dot(a)).normalize();
  return [a, u, a.clone().cross(u)];
}
const ringPts = (o, f, s, r, n, phase = 0) => Array.from({ length: n }, (_, j) => {
  const t = ((j + phase) / n) * Math.PI * 2;
  return o.clone().addScaledVector(f[0], s).addScaledVector(f[1], Math.cos(t) * r).addScaledVector(f[2], Math.sin(t) * r);
});
// profile: [s, r] pairs running along the axis
function lathe(soup, o, f, profile, n, region, phase = 0) {
  const len = [0];
  for (let i = 1; i < profile.length; i++) len.push(len[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
  const rings = profile.map(([s, r]) => ringPts(o, f, s, r, n, phase));
  const L = len[len.length - 1];
  for (let i = 0; i < profile.length - 1; i++) for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    soup.quad(rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j],
      at(region, j / n, len[i] / L), at(region, (j + 1) / n, len[i] / L), at(region, (j + 1) / n, len[i + 1] / L), at(region, j / n, len[i + 1] / L));
  }
  return rings;
}
// flat end on a ring; end = 1 faces along the axis, -1 against it
function cap(soup, ring, end, region, scale = 1) {
  const n = ring.length;
  const t = (j) => { const a = (j / n) * Math.PI * 2; return at(region, 0.5 + Math.sin(a) * 0.5 * scale, 0.5 + Math.cos(a) * 0.5 * scale * end); };
  for (let j = 1; j < n - 1; j++) {
    if (end > 0) soup.tri(ring[0], ring[j], ring[j + 1], t(0), t(j), t(j + 1));
    else soup.tri(ring[0], ring[j + 1], ring[j], t(0), t(j + 1), t(j));
  }
}
function box(soup, c, ex, ey, ez, sx, sy, sz, region, hidden = -1) {
  const P = (i, j, k) => c.clone().addScaledVector(ex, (i * sx) / 2).addScaledVector(ey, (j * sy) / 2).addScaledVector(ez, (k * sz) / 2);
  const F = [
    [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]],
    [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]],
    [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]],
  ];
  F.forEach((f, i) => {
    if (i === hidden) return;
    const o = 0.08 * i;
    soup.quad(...f.map((q) => P(...q)), at(region, o, o), at(region, o + 0.4, o), at(region, o + 0.4, o + 0.5), at(region, o, o + 0.5));
  });
}

export default function make() {
  const map = new THREE.CanvasTexture(paintAtlas());
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mat = (o) => new THREE.MeshStandardMaterial({ map, ...o });
  const enamelMat = mat({ roughness: 0.46, metalness: 0.2 });
  const brassMat = mat({ roughness: 0.42, metalness: 0.55 });
  const steelMat = mat({ roughness: 0.36, metalness: 0.6 });
  const glassMat = mat({ roughness: 0.14, metalness: 0.45 });
  const clipMat = mat({ roughness: 0.34, metalness: 0.65, side: THREE.DoubleSide });

  const black = new Soup(), brassS = new Soup(), steel = new Soup(), glass = new Soup(), clips = new Soup();

  // ---- the casting: horseshoe foot and C-shaped arm in one skin ----
  const n = FOOT.length;
  const outline = FOOT.map(([z, x]) => V(x, 0, z));
  // inward offset for the worn chamfer
  const inner = outline.map((p, i) => {
    const e0 = p.clone().sub(outline[(i + n - 1) % n]).normalize(), e1 = outline[(i + 1) % n].clone().sub(p).normalize();
    const n0 = V(-e0.z, 0, e0.x), n1 = V(-e1.z, 0, e1.x); // outward
    const m = n0.clone().add(n1).normalize();
    return p.clone().addScaledVector(m, -5 / Math.max(0.6, m.dot(n0)));
  });
  const lv = [outline.map((p) => p.clone()), outline.map((p) => p.clone().setY(19)), inner.map((p) => p.clone().setY(26))];
  const along = [0];
  for (let i = 0; i < n; i++) along.push(along[i] + outline[i].distanceTo(outline[(i + 1) % n]));
  const vAt = [0, 0.7, 1];
  for (let l = 0; l < 2; l++) for (let i = 0; i < n; i++) {
    const k = (i + 1) % n, a0 = along[i] / along[n], a1 = along[i + 1] / along[n];
    black.quad(lv[l][i], lv[l][k], lv[l + 1][k], lv[l + 1][i], at(R.footSide, a0, vAt[l]), at(R.footSide, a1, vAt[l]), at(R.footSide, a1, vAt[l + 1]), at(R.footSide, a0, vAt[l + 1]));
  }
  const planar = (p) => at(R.footTop, (p.x + 75) / 150, 1 - (p.z + 105) / 210);
  const armRings = ARM.map(([z, y, w, d], i) => {
    let ty = 1, tz = 0;
    if (i > 0) {
      const a = ARM[i - 1], b = ARM[Math.min(i + 1, ARM.length - 1)];
      tz = b[0] - a[0]; ty = b[1] - a[1];
      const l = Math.hypot(ty, tz); ty /= l; tz /= l;
    }
    return section(w, d).map(([u, v]) => V(u, y + v * tz, z - v * ty));
  });
  const triangulate = (contour, holes, y, up, uvFn) => {
    const to2 = (p) => new THREE.Vector2(p.z, p.x);
    const all = contour.concat(...holes);
    for (const t of THREE.ShapeUtils.triangulateShape(contour.map(to2), holes.map((h) => h.map(to2)))) {
      let [a, b, c] = t.map((i) => all[i].clone().setY(y));
      const ny = b.clone().sub(a).cross(c.clone().sub(a)).y;
      if (ny > 0 !== up) [b, c] = [c, b];
      black.tri(a, b, c, uvFn(a), uvFn(b), uvFn(c));
    }
  };
  triangulate(inner, [armRings[0]], 26, true, planar);
  triangulate(outline, [], 0, false, (p) => at(R.black, (p.x + 75) / 150, (p.z + 105) / 210));
  const plen = [0];
  for (let i = 1; i < ARM.length; i++) plen.push(plen[i - 1] + Math.hypot(ARM[i][0] - ARM[i - 1][0], ARM[i][1] - ARM[i - 1][1]));
  for (let i = 0; i < ARM.length - 1; i++) for (let j = 0; j < 8; j++) {
    const k = (j + 1) % 8, b0 = plen[i] / plen[plen.length - 1], b1 = plen[i + 1] / plen[plen.length - 1];
    black.quad(armRings[i][j], armRings[i][k], armRings[i + 1][k], armRings[i + 1][j],
      at(R.arm, SEC_U[j], b0), at(R.arm, SEC_U[j + 1], b0), at(R.arm, SEC_U[j + 1], b1), at(R.arm, SEC_U[j], b1));
  }
  cap(black, armRings[ARM.length - 1], 1, R.black, 0.6);

  // ---- the stage, its tongue running back into the arm ----
  const ex = V(1, 0, 0), ez = ex.clone().cross(AXIS).normalize(); // stage local x, z (towards front)
  const S = (x, y, z) => STAGE_C.clone().addScaledVector(ex, x).addScaledVector(AXIS, y).addScaledVector(ez, z);
  const stageOut = [[48, 48], [-40, 50], [-47, 40], [-48, 14], [-89, 11], [-89, -11], [-48, -14], [-47, -40], [-40, -50], [48, -48]];
  const stageUv = (z, x) => at(R.stage, (x + 50) / 100, 1 - (z + 90) / 142);
  let rim = 0;
  stageOut.forEach(([z, x], i) => {
    const [z1, x1] = stageOut[(i + 1) % stageOut.length];
    const u0 = rim / 620, u1 = (rim += Math.hypot(z1 - z, x1 - x)) / 620;
    black.quad(S(x, -8, z), S(x1, -8, z1), S(x1, 0, z1), S(x, 0, z),
      at(R.footSide, u0, 0.42), at(R.footSide, u1, 0.42), at(R.footSide, u1, 0.72), at(R.footSide, u0, 0.72));
  });
  const flat = stageOut.map(([z, x]) => new THREE.Vector2(z, x));
  for (const t of THREE.ShapeUtils.triangulateShape(flat, [])) {
    for (const [y, up] of [[0, true], [-8, false]]) {
      let q = t.map((i) => stageOut[i]);
      let [a, b, c] = q.map(([z, x]) => S(x, y, z));
      if (b.clone().sub(a).cross(c.clone().sub(a)).dot(AXIS) > 0 !== up) { [b, c] = [c, b]; q = [q[0], q[2], q[1]]; }
      black.tri(a, b, c, ...q.map(([z, x]) => (up ? stageUv(z, x) : at(R.black, (x + 50) / 100, (z + 90) / 142))));
    }
  }

  // ---- stage clips: one flat, one bent up and twisted ----
  const clipUv = (a, b) => at(R.clip, a, b);
  const strip = (pts, sides) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], u0 = i / (pts.length - 1), u1 = (i + 1) / (pts.length - 1);
      clips.quad(a.clone().sub(sides[i]), a.clone().add(sides[i]), b.clone().add(sides[i + 1]), b.clone().sub(sides[i + 1]),
        clipUv(u0, 0), clipUv(u0, 1), clipUv(u1, 1), clipUv(u1, 0));
    }
  };
  const stageF = frame(AXIS, ez);
  for (const side of [-1, 1]) {
    const r = lathe(clips, S(side * 35, 0, -22), stageF, [[-0.5, 4.5], [7, 4]], 4, R.clip);
    cap(clips, r[1], 1, R.clip);
  }
  strip([S(-35, 7.4, -22), S(-30, 6.5, -10), S(-21, 3.5, -3), S(-10, 1.2, 1)],
    [V(2.9, 0, 1.4), V(3, 0, 2), V(2, 0, 2.8), V(1.1, 0, 2.9)]);
  strip([S(35, 7.4, -22), S(33, 8, -4), S(50, 17, 12), S(72, 38, 20)],
    [V(3.6, 0, 0), V(3.8, 0, -0.6), V(2.6, 0.4, -3), V(2.2, -2.4, -2.4)]);

  // ---- brass tube, leaning back, with a dent in its side ----
  const tubeF = frame(AXIS, BACK);
  const tube = [[43, 14], [65, 20.5], [66, 17], [120, 17], [180, 17], [182, 19.5], [194, 19.5], [194, 13], [210, 13], [210, 16], [225, 15.5], [224, 11]];
  const tubeSoup = new Soup();
  const rings = lathe(tubeSoup, STAGE_C, tubeF, tube, 10, R.brass);
  cap(brassS, rings[rings.length - 1], 1, R.lens, 0.98);
  // move the lens fan onto the glass material
  glass.p.push(...brassS.p); glass.uv.push(...brassS.uv); brassS.p = []; brassS.uv = [];
  // dent: push the vertices of one place in towards the axis
  const dentAt = onAxis(120).add(frame(AXIS, BACK)[2].clone().multiplyScalar(17)).add(V(0, 0, 6));
  for (let i = 0; i < tubeSoup.p.length; i += 3) {
    const v = V(tubeSoup.p[i], tubeSoup.p[i + 1], tubeSoup.p[i + 2]);
    const w = smooth(24, 4, v.distanceTo(dentAt));
    if (w <= 0) continue;
    const s = v.clone().sub(STAGE_C).dot(AXIS);
    v.lerp(onAxis(s), w * 0.42);
    tubeSoup.p[i] = v.x; tubeSoup.p[i + 1] = v.y; tubeSoup.p[i + 2] = v.z;
  }
  brassS.p.push(...tubeSoup.p); brassS.uv.push(...tubeSoup.uv);

  // rack on the tube's back, and the slide that carries it on the arm's head
  box(black, onAxis(118, 18.5), ex, AXIS, BACK, 11, 104, 5, R.black, 5); // its front face is inside the tube
  box(black, onAxis(132, 23), ex, AXIS, BACK, 25, 40, 11, R.black);

  // ---- turret with three lenses, set on its own slant ----
  const slant = THREE.MathUtils.degToRad(21);
  const E = AXIS.clone().applyAxisAngle(ex, slant); // turret axis, leaning its top forward
  const M0 = onAxis(42);
  const toBack = V(0, 0, -1).addScaledVector(E, E.z).normalize();
  const hub = M0.clone().addScaledVector(toBack, 13);
  const turretF = frame(E, toBack);
  const tr = lathe(black, hub, turretF, [[-1, 21], [3, 27], [11, 23]], 8, R.black, 0.5);
  cap(black, tr[0], -1, R.black); cap(black, tr[2], 1, R.black);
  const lens = [[31, R.obj0, 8.6], [27, R.obj1, 7.6], [21, R.obj2, 8]];
  lens.forEach(([length, region, rad], i) => {
    const turn = (i * Math.PI * 2) / 3;
    const mount = M0.clone().sub(hub).applyAxisAngle(E, turn).add(hub);
    const dir = AXIS.clone().negate().applyAxisAngle(E, turn);
    const f = frame(dir, BACK.clone().applyAxisAngle(E, turn));
    const r = lathe(steel, mount, f, [[-3, rad], [length * 0.68, rad], [length, rad * 0.5]], 8, region);
    cap(glass, r[2], 1, R.lens, 0.9);
  });

  // ---- a big focus knob each side ----
  for (const side of [-1, 1]) {
    const o = V(0, 214, -79);
    const f = frame(V(side, 0, 0), V(0, 1, 0));
    const r = lathe(black, o, f, [[14, 23], [28, 24], [31, 20]], 10, R.knurl, side < 0 ? 0.5 : 0);
    cap(black, r[0], -1, R.black); cap(brassS, r[2], 1, R.knobFace, 0.98);
    const boss = lathe(brassS, o, f, [[30.5, 7.5], [36, 6]], 6, R.brass);
    cap(brassS, boss[1], 1, R.knobFace, 0.4);
  }

  // ---- the mirror in its fork, knocked a little askew ----
  const M = onAxis(-68);
  const look = V(0.16, 0.72, 0.68).normalize();
  const mf = frame(look, V(0, 1, 0));
  const mr = lathe(brassS, M, mf, [[-4, 24], [3, 27], [2, 23]], 10, R.brass);
  cap(black, mr[0], -1, R.black); cap(glass, mr[2], 1, R.mirror);
  // fork: a flat band bent in a half ring under the glass
  const pivot = mf[1].clone().cross(look).normalize(); // across the mirror
  if (pivot.x < 0) pivot.negate();
  const down = pivot.clone().cross(V(0, 0, 1)).normalize();
  if (down.y > 0) down.negate();
  const fork = [];
  for (let i = 0; i <= 4; i++) {
    const t = (i / 4) * Math.PI;
    fork.push(M.clone().addScaledVector(pivot, Math.cos(t) * 30).addScaledVector(down, Math.sin(t) * 31));
  }
  const fr = fork.map((p, i) => {
    const t = (i / 4) * Math.PI;
    const out = pivot.clone().multiplyScalar(Math.cos(t)).addScaledVector(down, Math.sin(t)).normalize();
    const wide = pivot.clone().cross(down).normalize();
    return [[2, -4], [2, 4], [-1.5, 4], [-1.5, -4]].map(([a, b]) => p.clone().addScaledVector(out, a).addScaledVector(wide, b));
  });
  const flip = pivot.clone().cross(down).dot(V(0, 0, 1)) < 0;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const k = (j + 1) % 4;
    const q = [fr[i][j], fr[i + 1][j], fr[i + 1][k], fr[i][k]];
    if (flip) q.reverse();
    black.quad(...q, at(R.black, i / 5, j / 5), at(R.black, (i + 1) / 5, j / 5), at(R.black, (i + 1) / 5, (j + 1) / 5), at(R.black, i / 5, (j + 1) / 5));
  }
  for (const i of [0, 4]) box(brassS, fork[i], pivot, down, pivot.clone().cross(down), 7, 7, 7, R.brass);
  // stem back to the arm
  const a0 = fork[2], a1 = V(0, 46, -66);
  const stem = lathe(black, a0, frame(a1.clone().sub(a0), V(0, 1, 0)), [[0, 5], [a1.distanceTo(a0), 5]], 6, R.black);

  const group = new THREE.Group();
  group.name = "microscope";
  group.add(black.mesh(enamelMat, "casting"), brassS.mesh(brassMat, "tube"), steel.mesh(steelMat, "objectives"),
    glass.mesh(glassMat, "lenses"), clips.mesh(clipMat, "clips"));
  return group;
}
