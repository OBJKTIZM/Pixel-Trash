import * as THREE from "three";

// Floor polisher, baseline: the same disc, dented dome, yoke, leaning tube, T bar, grips and cut cord.
// Atlas layout (1024 x 1024 px), regions in px {x,y,w,h} from the canvas top-left.
const R = {
  dome: { x: 0, y: 0, w: 512, h: 512 },
  pad: { x: 512, y: 0, w: 512, h: 512 },
  tube: { x: 0, y: 512, w: 128, h: 512 },
  rubber: { x: 128, y: 512, w: 256, h: 256 },
  tape: { x: 384, y: 512, w: 256, h: 256 },
  dark: { x: 640, y: 512, w: 256, h: 256 },
  edge: { x: 128, y: 768, w: 384, h: 128 },
};
const S = 1024;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rand = rng(7);
const gauss = () => (rand() + rand() + rand() - 1.5) * (2 / 1.5);

// region position helpers: (u,v) with v=0 at the bottom of the region
const px = (r, u) => r.x + u * r.w;
const py = (r, v) => r.y + (1 - v) * r.h;


function dab(ctx, x, y, rx, ry, color, alpha) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(rx, 0.4), Math.max(ry, 0.4), 0, 0, Math.PI * 2);
  ctx.fill();
}

// a rust patch that grows from a chip: pale lifted edge, dark heart, broken orange flecks, streaks below
function rustPatch(ctx, r, u, v, w0, h0, wrap = true) {
  const w = w0 * 1.9, h = h0 * 1.9;
  const draw = (cx) => {
    const cy = py(r, v);
    // pale lifted edge
    for (let i = 0; i < 70; i++) {
      const a = rand() * Math.PI * 2;
      const d = 1.0 + rand() * 0.18;
      dab(ctx, cx + Math.cos(a) * w * d * (0.8 + 0.3 * rand()), cy + Math.sin(a) * h * d * (0.8 + 0.3 * rand()),
        1.2 + rand() * 2, 1 + rand() * 1.6, "#ece3c8", 0.35);
    }
    // bare chip: dark underlayer, ragged
    for (let i = 0; i < 420; i++) {
      const k = Math.pow(rand(), 0.9);
      const a = rand() * Math.PI * 2;
      const rr = 2.5 + rand() * 6;
      dab(ctx, cx + Math.cos(a) * w * k * 0.9, cy + Math.sin(a) * h * k * 0.9, rr * (w / h > 1 ? 1 : 0.5), rr * 0.8,
        rand() < 0.55 ? "#3a2415" : "#5c3a22", 0.16);
    }
    for (let i = 0; i < 90; i++) {
      const a = rand() * Math.PI * 2;
      const k = 0.5 + rand() * 0.5;
      dab(ctx, cx + Math.cos(a) * w * k, cy + Math.sin(a) * h * k, 0.8 + rand() * 1.4, 0.8 + rand() * 1.4,
        rand() < 0.5 ? "#9a5a2c" : "#7a4a28", 0.35);
    }
    // streaks running down
    const n = 3 + Math.floor(rand() * 3);
    for (let s = 0; s < n; s++) {
      const sx = cx + gauss() * w * 0.6;
      const len = h * (1.5 + rand() * 3);
      const sw = 0.8 + rand() * 1.4;
      for (let t = 0; t < len; t += 2) {
        dab(ctx, sx + Math.sin(t * 0.07 + s) * 0.8, cy + h * 0.5 + t, sw * (1 - t / len * 0.5) * (w / h > 1 ? 1 : 0.6), 1.6,
          "#5a3320", 0.11 * (1 - t / len));
      }
    }
  };
  const cx = px(r, u);
  draw(cx);
  if (wrap) { draw(cx + r.w); draw(cx - r.w); }
  ctx.globalAlpha = 1;
}

function noiseSpeckle(ctx, r, n, colors, amax, size = 1.5) {
  for (let i = 0; i < n; i++) {
    dab(ctx, r.x + rand() * r.w, r.y + rand() * r.h, size * (0.4 + rand()), size * (0.4 + rand()),
      colors[Math.floor(rand() * colors.length)], rand() * amax);
  }
  ctx.globalAlpha = 1;
}

function clip(ctx, r) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip();
}

function makeTexture() {
  rand = rng(7);
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#777";
  ctx.fillRect(0, 0, S, S);

  // ---- dome and skirt: aged cream, grey rubber bumper band, rust from seams and chips
  {
    const r = R.dome;
    clip(ctx, r);
    const g = ctx.createLinearGradient(0, r.y + r.h, 0, r.y);
    g.addColorStop(0, "#a69a7c"); g.addColorStop(0.5, "#bcb18f"); g.addColorStop(1, "#c4b999");
    ctx.fillStyle = g;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    noiseSpeckle(ctx, r, 2600, ["#a39673", "#e0d6b8", "#8d8062", "#b8aa86"], 0.22, 2);
    // bumper band: rings 0..4 of 18
    const bTop = py(r, 4.5 / 18);
    ctx.fillStyle = "#47474a";
    ctx.fillRect(r.x, bTop, r.w, r.y + r.h - bTop);
    for (let i = 0; i < 160; i++) {
      const y = bTop + rand() * (r.y + r.h - bTop);
      dab(ctx, r.x + rand() * r.w, y, 6 + rand() * 18, 0.6, rand() < 0.6 ? "#6a6a6c" : "#2c2c2e", 0.35);
    }
    // grime: dust gathered on the step, drips below the seam
    for (let i = 0; i < 300; i++) {
      dab(ctx, r.x + rand() * r.w, py(r, (5 + rand() * 2.2) / 18), 3 + rand() * 6, 1 + rand() * 3, "#6f6653", 0.07);
    }
    for (let s = 0; s < 26; s++) {
      const sx = r.x + rand() * r.w;
      const sv = (9 + rand() * 8) / 18;
      const len = 40 + rand() * 120;
      for (let t = 0; t < len; t += 3) dab(ctx, sx, py(r, sv) + t, 1.4, 3, "#7c7254", 0.06 * (1 - t / len));
    }
    // seam line where the dome joins the skirt (ring 10) and the lip
    ctx.fillStyle = "#6e6550"; ctx.globalAlpha = 0.55;
    ctx.fillRect(r.x, py(r, 10 / 18) - 1, r.w, 2);
    ctx.fillStyle = "#ece3c8"; ctx.globalAlpha = 0.35;
    ctx.fillRect(r.x, py(r, 10 / 18) - 3, r.w, 1.5);
    ctx.globalAlpha = 1;
    // top cap: sooty ring round the knob
    for (let i = 0; i < 160; i++) dab(ctx, r.x + rand() * r.w, py(r, 0.985), 8 + rand() * 12, 2 + rand() * 3, "#857a5f", 0.1);

    // rust: from the seam, the step, the dent, the yoke and the top edge
    const u = (deg) => (((deg / 360) + 0.5) % 1 + 1) % 1; // world angle from front, toward +X
    rustPatch(ctx, r, u(62), 13.2 / 18, 30, 30);      // the dent: paint cracked open
    rustPatch(ctx, r, u(48), 12.0 / 18, 14, 11);
    rustPatch(ctx, r, u(70), 15.2 / 18, 9, 8);
    rustPatch(ctx, r, u(40), 10.0 / 18, 17, 8);       // along the seam
    rustPatch(ctx, r, u(-40), 10.0 / 18, 12, 7);
    rustPatch(ctx, r, u(-95), 5.4 / 18, 14, 7);       // step, where water sits
    rustPatch(ctx, r, u(120), 5.2 / 18, 18, 8);
    rustPatch(ctx, r, u(180), 11.5 / 18, 24, 15);     // round the yoke at the back
    rustPatch(ctx, r, u(168), 9.4 / 18, 10, 6);
    rustPatch(ctx, r, u(-100), 16.6 / 18, 10, 6);     // chip near the top
    ctx.restore();
  }

  // ---- pad backing: dark plate, hub, a few scraps of pad left at the rim, concentric wear
  {
    const r = R.pad;
    clip(ctx, r);
    ctx.fillStyle = "#222224";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    const cx = r.x + 256, cy = r.y + 256;
    const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, 256);
    bg.addColorStop(0, "#3c3c3e"); bg.addColorStop(0.7, "#2b2b2d"); bg.addColorStop(1, "#1f1f20");
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(cx, cy, 256, 0, Math.PI * 2); ctx.fill();
    // concentric scuffs
    for (let i = 0; i < 90; i++) {
      ctx.globalAlpha = 0.25; ctx.strokeStyle = rand() < 0.5 ? "#5a5a5c" : "#111";
      ctx.lineWidth = 0.8 + rand() * 1.5;
      const rad = 40 + rand() * 200, a0 = rand() * 6.28;
      ctx.beginPath(); ctx.arc(cx, cy, rad, a0, a0 + 0.4 + rand() * 1.6); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // remaining pad fibre, ragged inner edge
    for (let i = 0; i < 2600; i++) {
      const a = rand() * Math.PI * 2;
      const inner = 175 + 40 * Math.sin(a * 5 + 1) + 25 * Math.sin(a * 11);
      const rad = inner + rand() * (252 - inner);
      if (rad > 254) continue;
      const col = ["#8b836c", "#a39b82", "#6b6553", "#b7ae92"][Math.floor(rand() * 4)];
      dab(ctx, cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 3 + rand() * 4, 1 + rand() * 1.5, col, 0.35);
    }
    // grey dust and grit
    noiseSpeckle(ctx, r, 800, ["#777", "#999", "#555"], 0.18, 1.5);
    // hub plate with three screws
    ctx.fillStyle = "#59595b"; ctx.beginPath(); ctx.arc(cx, cy, 42, 0, 6.28); ctx.fill();
    ctx.fillStyle = "#2a2a2c"; ctx.beginPath(); ctx.arc(cx, cy, 30, 0, 6.28); ctx.fill();
    for (let k = 0; k < 3; k++) {
      const a = k * 2.094 + 0.5;
      dab(ctx, cx + Math.cos(a) * 56, cy + Math.sin(a) * 56, 6, 6, "#8c8c8e", 1);
      dab(ctx, cx + Math.cos(a) * 56, cy + Math.sin(a) * 56, 2.4, 2.4, "#222", 1);
      for (let i = 0; i < 12; i++) dab(ctx, cx + Math.cos(a) * 58 + gauss() * 5, cy + Math.sin(a) * 58 + gauss() * 5 + 2, 1.5, 3, "#6b4326", 0.3);
    }
    ctx.restore();
  }

  // ---- tube: dull chrome with fine pitting and brown haze near the ends
  {
    const r = R.tube;
    clip(ctx, r);
    const g = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0);
    g.addColorStop(0, "#8d8f8b"); g.addColorStop(0.3, "#c7c9c4"); g.addColorStop(0.5, "#aeb0ab"); g.addColorStop(1, "#85878a");
    ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
    for (let i = 0; i < 500; i++) dab(ctx, r.x + rand() * r.w, r.y + rand() * r.h, 0.5 + rand() * 1.0, 1 + rand() * 6, "#fff", 0.12 * rand());
    noiseSpeckle(ctx, r, 900, ["#4a4036", "#6b5a45", "#2f2a26"], 0.28, 1.0);
    for (const v of [0.04, 0.96, 0.5]) {
      const n = v === 0.5 ? 80 : 450;
      for (let i = 0; i < n; i++) {
        const spread = v === 0.5 ? 20 : 60;
        dab(ctx, r.x + rand() * r.w, py(r, v) + gauss() * spread * (rand() < 0.5 ? 0.4 : 1) * (v === 0.96 ? -1 : 1) * (v === 0.04 ? -1 : 1) * 0.6, 3 + rand() * 6, 5 + rand() * 12, "#6a4a2c", 0.05);
      }
    }
    // lower end: rusted collar
    for (let i = 0; i < 160; i++) dab(ctx, r.x + rand() * r.w, py(r, 0.02) - rand() * 36, 3 + rand() * 6, 2 + rand() * 6, rand() < 0.6 ? "#4a2e1a" : "#80492a", 0.18);
    ctx.restore();
  }

  // ---- black rubber grip, worn lighter at the ends
  {
    const r = R.rubber;
    clip(ctx, r);
    ctx.fillStyle = "#1b1b1c"; ctx.fillRect(r.x, r.y, r.w, r.h);
    noiseSpeckle(ctx, r, 1500, ["#333", "#0d0d0d", "#444"], 0.35, 1.5);
    for (let i = 0; i < 18; i++) { ctx.globalAlpha = 0.25; ctx.fillStyle = "#101010"; ctx.fillRect(r.x, r.y + 30 + i * 12, r.w, 3); }
    for (let i = 0; i < 160; i++) dab(ctx, r.x + rand() * r.w, r.y + (rand() < 0.5 ? rand() * 30 : r.h - rand() * 30), 8, 4, "#4a4a4a", 0.12);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // ---- faded blue cloth tape, wound in a spiral, grimy, with a bare gap
  {
    const r = R.tape;
    clip(ctx, r);
    ctx.fillStyle = "#6f838a"; ctx.fillRect(r.x, r.y, r.w, r.h);
    for (let i = -r.h; i < r.w + r.h; i += 26) {
      ctx.globalAlpha = 0.5; ctx.strokeStyle = "#566a72"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(r.x + i, r.y); ctx.lineTo(r.x + i - r.h * 0.35, r.y + r.h); ctx.stroke();
      ctx.globalAlpha = 0.35; ctx.strokeStyle = "#93a4aa"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(r.x + i + 5, r.y); ctx.lineTo(r.x + i + 5 - r.h * 0.35, r.y + r.h); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // weave
    for (let i = 0; i < 40; i++) { ctx.globalAlpha = 0.07; ctx.fillStyle = "#222"; ctx.fillRect(r.x, r.y + i * 6.4, r.w, 1); }
    noiseSpeckle(ctx, r, 1800, ["#3a3a35", "#8a8068", "#2a2a2a"], 0.3, 2);
    // dirty where hands hold it
    for (let i = 0; i < 300; i++) dab(ctx, r.x + rand() * r.w, r.y + r.h * (0.3 + 0.4 * rand()), 12, 8, "#3a3a32", 0.06);
    // peeled gap showing black rubber
    ctx.globalAlpha = 1; ctx.fillStyle = "#1c1c1d";
    ctx.beginPath(); ctx.moveTo(r.x + 190, r.y + 70); ctx.lineTo(r.x + 224, r.y + 66); ctx.lineTo(r.x + 218, r.y + 150); ctx.lineTo(r.x + 186, r.y + 146); ctx.fill();
    ctx.globalAlpha = 0.5; ctx.fillStyle = "#b8c6ca";
    ctx.fillRect(r.x + 186, r.y + 64, 40, 3);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // ---- dark grey plastic: yoke, boot, knob, scuffed
  {
    const r = R.dark;
    clip(ctx, r);
    ctx.fillStyle = "#3a3b3d"; ctx.fillRect(r.x, r.y, r.w, r.h);
    noiseSpeckle(ctx, r, 1500, ["#555", "#222", "#666"], 0.3, 1.5);
    for (let i = 0; i < 40; i++) dab(ctx, r.x + rand() * r.w, r.y + rand() * r.h, 8 + rand() * 14, 0.8, "#777", 0.25);
    ctx.restore();
  }

  // ---- pad edge strip: frayed fibre
  {
    const r = R.edge;
    clip(ctx, r);
    ctx.fillStyle = "#7f7861"; ctx.fillRect(r.x, r.y, r.w, r.h);
    noiseSpeckle(ctx, r, 2000, ["#a39b82", "#5d5847", "#b7ae92", "#3a372e"], 0.5, 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  rewarp(c, ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- the old dome and grip pictures ran by ring number; redraw them to run by true distance
const PROF = [
  [0.200, 0.012], [0.213, 0.014], [0.216, 0.024], [0.216, 0.040], [0.212, 0.047],
  [0.200, 0.050], [0.184, 0.056], [0.168, 0.068], [0.152, 0.084], [0.143, 0.100],
  [0.145, 0.108], [0.138, 0.114], [0.132, 0.130], [0.126, 0.148], [0.116, 0.168],
  [0.100, 0.186], [0.078, 0.200], [0.045, 0.208], [0.000, 0.211],
];
const CUM = [0];
for (let i = 1; i < PROF.length; i++) CUM.push(CUM[i - 1] + Math.hypot(PROF[i][0] - PROF[i - 1][0], PROF[i][1] - PROF[i - 1][1]));
const LEN = CUM[CUM.length - 1];
function atS(s) {
  s = Math.min(Math.max(s, 0), LEN);
  let j = 0;
  while (j < PROF.length - 2 && CUM[j + 1] < s) j++;
  const f = (s - CUM[j]) / (CUM[j + 1] - CUM[j]);
  return [PROF[j][0] + (PROF[j + 1][0] - PROF[j][0]) * f, PROF[j][1] + (PROF[j + 1][1] - PROF[j][1]) * f, (j + f) / (PROF.length - 1)];
}
function sOf(r, y) {
  let best = 1e9, s = 0;
  for (let k = 0; k <= 800; k++) {
    const p = atS((k / 800) * LEN), d = Math.hypot(p[0] - r, p[1] - y);
    if (d < best) { best = d; s = (k / 800) * LEN; }
  }
  return s;
}
const GRIP_H = Math.hypot(0.13, 0.004, 0.04) / 2;
const GRIP_T = [-GRIP_H, -GRIP_H, -GRIP_H + 0.008, -GRIP_H + 0.02, GRIP_H - 0.02, GRIP_H - 0.006, GRIP_H, GRIP_H];
function gripOldV(v) {
  const t = -GRIP_H + v * 2 * GRIP_H;
  for (let i = 1; i < 6; i++) if (t <= GRIP_T[i + 1]) return (i + (t - GRIP_T[i]) / (GRIP_T[i + 1] - GRIP_T[i])) / 7;
  return 6 / 7;
}
function rewarp(c, ctx) {
  const old = document.createElement("canvas");
  old.width = old.height = S;
  old.getContext("2d").drawImage(c, 0, 0);
  const warp = (r, oldV) => {
    for (let row = 0; row < r.h; row++) {
      const v = 1 - (row + 0.5) / r.h;
      const sy = Math.min(Math.max((1 - oldV(v)) * r.h - 0.5, 0), r.h - 1);
      ctx.drawImage(old, r.x, r.y + sy, r.w, 1, r.x, r.y + row, r.w, 1);
    }
  };
  warp(R.dome, (v) => atS(v * LEN)[2]);
  warp(R.rubber, gripOldV);
  warp(R.tape, gripOldV);
  const edge = (from, to, color, alpha) => {
    const y0 = R.dome.y + (1 - sOf(...to) / LEN) * R.dome.h, y1 = R.dome.y + (1 - sOf(...from) / LEN) * R.dome.h;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(R.dome.x, y0, R.dome.w, y1 - y0);
    ctx.globalAlpha = 1;
  };
  edge([0.145, 0.095], [0.143, 0.101], "#6e6550", 0.1);
  edge([0.143, 0.101], [0.1445, 0.107], "#6e6550", 0.28);
  edge([0.144, 0.109], [0.138, 0.116], "#fff6da", 0.06);
}

// ---------- geometry helpers
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Y = V(0, 1, 0);
const bag = () => ({ p: [], n: [], u: [] });
// one triangle: points, normals, uvs in a region's own 0..1
function tri(b, r, p, n, uv) {
  for (let k = 0; k < 3; k++) {
    b.p.push(p[k].x, p[k].y, p[k].z);
    b.n.push(n[k].x, n[k].y, n[k].z);
    b.u.push((r.x + uv[k][0] * r.w) / S, (S - r.y - r.h + uv[k][1] * r.h) / S);
  }
}
function flat(b, r, p, uv) {
  const n = new THREE.Vector3().subVectors(p[1], p[0]).cross(V(0, 0, 0).subVectors(p[2], p[0])).normalize();
  tri(b, r, p, [n, n, n], uv);
}
function fan(b, r, pts, uvs, normal) {
  for (let i = 1; i < pts.length - 1; i++) {
    const p = [pts[0], pts[i], pts[i + 1]], uv = [uvs[0], uvs[i], uvs[i + 1]];
    if (normal) tri(b, r, p, [normal, normal, normal], uv);
    else flat(b, r, p, uv);
  }
}
// a round part from a to b. rings: [distance from the middle, radius]; lean: how far normals go back to the flat face
function round(bg, reg, a, b, rings, n, { capA = null, capB = null, lean = 0, turn = 0 } = {}) {
  const d = V(0, 0, 0).subVectors(b, a), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(Y, d.normalize());
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const world = (v) => v.applyQuaternion(q);
  const ang = (i) => turn + (i / n) * Math.PI * 2;
  const P = (k, i) => world(V(rings[k][1] * Math.sin(ang(i)), rings[k][0], rings[k][1] * Math.cos(ang(i)))).add(mid);
  const slope = rings.map((_, k) => {
    const lo = rings[Math.max(k - 1, 0)], hi = rings[Math.min(k + 1, rings.length - 1)];
    return Math.atan2(lo[1] - hi[1], hi[0] - lo[0]);
  });
  const N = (k, i, face) => {
    const a2 = ang(i) * (1 - lean) + ang(face + 0.5) * lean;
    return world(V(Math.sin(a2) * Math.cos(slope[k]), Math.sin(slope[k]), Math.cos(a2) * Math.cos(slope[k])));
  };
  const v = (k) => rings[k][0] / len + 0.5;
  for (let k = 0; k < rings.length - 1; k++) {
    for (let i = 0; i < n; i++) {
      const c = [[k, i], [k, i + 1], [k + 1, i + 1], [k + 1, i]];
      for (const t of [[0, 1, 2], [0, 2, 3]]) {
        tri(bg, reg, t.map((j) => P(...c[j])), t.map((j) => N(c[j][0], c[j][1], i)), t.map((j) => [c[j][1] / n, v(c[j][0])]));
      }
    }
  }
  const cap = (k, spec, order) => {
    const ids = [...Array(n).keys()];
    if (order < 0) ids.reverse();
    fan(bg, reg, ids.map((i) => P(k, i)), ids.map((i) => spec(ang(i))));
  };
  if (capA) cap(0, capA, -1);
  if (capB) cap(rings.length - 1, capB, 1);
}
const disc = (s) => (a) => [Math.cos(a) * 0.5 + 0.5, s * Math.sin(a) * 0.5 + 0.5];
const spot = (u, v, k = 0.07) => (a) => [u + Math.sin(a) * k, v + Math.cos(a) * k];
// a box, optionally with only some faces (order: +x -x +y -y +z -z)
function box(bg, reg, size, at, faces = [0, 1, 2, 3, 4, 5]) {
  const g = new THREE.BoxGeometry(...size).translate(...at);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, ix = g.index;
  for (const f of faces) {
    for (let t = 0; t < 2; t++) {
      const id = [0, 1, 2].map((k) => ix.getX(f * 6 + t * 3 + k));
      tri(bg, reg, id.map((i) => new THREE.Vector3().fromBufferAttribute(p, i)),
        id.map((i) => new THREE.Vector3().fromBufferAttribute(n, i)), id.map((i) => [uv.getX(i), uv.getY(i)]));
    }
  }
}

// ---------- the disc and dome
const RAD = Math.PI / 180;
function dented(deg, r, y) {
  let d = (deg - 62) * RAD;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  const k = r < 0.05 ? 1 : 1 - 0.2 * Math.exp(-(d * d) / (0.38 * 0.38) - ((y - 0.15) ** 2) / (0.032 * 0.032));
  return V(r * k * Math.sin(deg * RAD), y, r * k * Math.cos(deg * RAD));
}
// the detailed surface's normal at an angle and a distance up the profile
function normalAt(deg, s) {
  const at = (a, t) => { const p = atS(t); return dented(a, p[0], p[1]); };
  const du = at(deg + 7, s).sub(at(deg - 7, s));
  const dv = at(deg, s + 0.008).sub(at(deg, s - 0.008));
  return du.cross(dv).normalize();
}
const angles = (n) => [...Array(n + 1).keys()].map((i) => -180 + (i * 360) / n);
// ring: radius, height, corner angles, and where on the detailed profile its normal is read
function ring(r, y, degs, ns = [r, y], grow = 1) {
  const s = sOf(r, y), sn = sOf(...ns);
  return degs.map((a) => ({ a, p: dented(a, r * grow, y), n: normalAt(a, sn), uv: [(a + 180) / 360, s / LEN] }));
}
function band(bg, reg, A, B) {
  const out = (c) => tri(bg, reg, c.map((q) => q.p), c.map((q) => q.n), c.map((q) => q.uv));
  let i = 0, j = 0;
  while (i < A.length - 1 || j < B.length - 1) {
    const a = i < A.length - 1 ? A[i + 1].a : 1e9, b = j < B.length - 1 ? B[j + 1].a : 1e9;
    // on a tie the diagonal leans in toward the dent
    if (a < b - 0.01 || (Math.abs(a - b) <= 0.01 && a <= 60)) { out([A[i], A[i + 1], B[j]]); i++; }
    else { out([A[i], B[j + 1], B[j]]); j++; }
  }
}

export default function make(step) {
  if (step === "under") return null;
  const tex = makeTexture();
  const plastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.0 });
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.55 });
  const rubber = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0.0 });
  const gp = bag(), gm = bag(), gr = bag();

  // bumper (16 sides, the outline) and dome (12, one column down the dent)
  const c16 = angles(16), c12 = angles(12);
  const dentRing = [...c12, 42, 80].sort((a, b) => a - b);
  const foot = ring(0.216, 0.016, c16, [0.216, 0.022]);
  band(gp, R.dome, foot, ring(0.216, 0.043, c16, [0.216, 0.041]));
  const skirt = ring(0.164, 0.069, c12, [0.167, 0.068], 1.012);
  band(gp, R.dome, ring(0.216, 0.043, c16, [0.200, 0.050]), skirt);
  // the shoulder is a fold: two sets of normals, so the ledge under the dome still shows
  band(gp, R.dome, skirt, ring(0.1435, 0.105, c12, [0.149, 0.088], 1.012));
  const shoulder = ring(0.1435, 0.105, c12, [0.134, 0.124], 1.012);
  const waist = ring(0.128, 0.149, dentRing, [0.127, 0.146], 1.01);
  band(gp, R.dome, shoulder, waist);
  const brow = ring(0.101, 0.188, c12, [0.100, 0.186], 1.012);
  band(gp, R.dome, waist, brow);
  const top = ring(0.046, 0.209, c12, [0.030, 0.210], 1.012);
  band(gp, R.dome, brow, top);
  const cap = top.slice(0, 12);
  for (let i = 1; i < 11; i++) {
    const c = [cap[0], cap[i], cap[i + 1]];
    tri(gp, R.dome, c.map((q) => q.p), c.map((q) => q.n), c.map((q) => [0.09 + q.p.x * 0.6, 0.92 + q.p.z * 0.6]));
  }

  // pad: its edge and its flat underside
  const at = (r, y, a) => V(r * Math.sin(a * RAD), y, r * Math.cos(a * RAD));
  for (let i = 0; i < 16; i++) {
    const a = c16[i], b = c16[i + 1], ua = (a + 180) / 360, ub = (b + 180) / 360;
    flat(gr, R.edge, [at(0.2, 0, a), at(0.2, 0, b), foot[i + 1].p], [[ua, 0], [ub, 0], [ub, 1]]);
    flat(gr, R.edge, [at(0.2, 0, a), foot[i + 1].p, foot[i].p], [[ua, 0], [ub, 1], [ua, 1]]);
  }
  const under = c16.slice(0, 16).reverse().map((a) => at(0.2, 0, a));
  fan(gr, R.pad, under, under.map((p) => [p.x / 0.4 + 0.5, p.z / 0.4 + 0.5]), V(0, -1, 0));

  // knob
  round(gp, R.dark, V(0, 0.208, 0), V(0, 0.226, 0), [[-0.009, 0.0363], [0.009, 0.0303]], 9, { capB: disc(-1) });

  // yoke at the back of the dome, and its pivot
  const P = V(0, 0.13, -0.15);
  const lean = 24 * RAD;
  const dir = V(0, Math.cos(lean), -Math.sin(lean));
  const T = P.clone().addScaledVector(dir, (1.13 - P.y) / Math.cos(lean));
  const along = (t) => P.clone().addScaledVector(dir, t);
  box(gp, R.dark, [0.086, 0.07, 0.05], [0, 0.125, -0.125], [2, 3, 5]);
  for (const s of [-1, 1]) box(gp, R.dark, [0.014, 0.085, 0.07], [s * 0.048, 0.13, -0.15]);
  round(gm, R.tube, V(-0.0625, P.y, P.z), V(0.0625, P.y, P.z), [[-0.0625, 0.0205], [0.0625, 0.0205]], 7,
    { capA: disc(-1), capB: disc(1), lean: 0.2 });
  round(gr, R.dark, P, along(0.13), [[-0.065, 0.0275], [0.065, 0.0165]], 6, { lean: 0.15 });

  // tube and T bar
  const len = along(0.05).distanceTo(T);
  round(gm, R.tube, along(0.05), T, [[-len / 2, 0.0134], [len / 2, 0.0134]], 5, { lean: 0.2 });
  round(gm, R.tube, V(-0.11, T.y, T.z), V(0.11, T.y, T.z), [[-0.11, 0.0134], [0.11, 0.0134]], 5, { lean: 0.2, turn: 0.3 });
  box(gp, R.dark, [0.05, 0.034, 0.04], [0, T.y - 0.012, T.z]);

  // grips: black, and the taped one
  for (const [s, reg, bulge] of [[-1, R.rubber, 0], [1, R.tape, 0.003]]) {
    const h = GRIP_H, r = 0.0187;
    round(gr, reg, V(s * 0.105, T.y, T.z), V(s * 0.235, T.y - 0.004, T.z - 0.04),
      [[-h, r * 0.9], [-h + 0.01, r * 1.12], [h - 0.011, r + bulge], [h, r * 0.78 + bulge]], 7,
      { capA: spot(0.4, 0.12), capB: spot(0.4, 0.9) });
  }

  // cord, cut short: one bent three-sided tube and the collar on it
  const pts = [V(-0.07, 0.1, -0.128), V(-0.095, 0.095, -0.19), V(-0.12, 0.04, -0.285)];
  cord(gr, pts, 0.0092);
  const a = pts[0], b = pts[1], c = a.clone().add(b).multiplyScalar(0.5);
  const e = V(0, 0, 0).subVectors(a, b).normalize();
  round(gr, R.dark, c.clone().addScaledVector(e, -0.0175), c.clone().addScaledVector(e, 0.0175),
    [[-0.0175, 0.0175], [0.0175, 0.0102]], 3, { capA: disc(-1), lean: 0.5 });

  const group = new THREE.Group();
  group.name = "floor polisher";
  for (const [bg, mat, name] of [[gp, plastic, "shell"], [gm, metal, "metal"], [gr, rubber, "rubber"]]) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(bg.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(bg.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(bg.u, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    group.add(m);
  }
  return group;
}

function cord(bg, pts, r) {
  const dirs = pts.slice(1).map((p, i) => p.clone().sub(pts[i]).normalize());
  const q = new THREE.Quaternion().setFromUnitVectors(Y, dirs[0]);
  let off = [0, 1, 2].map((k) => V(Math.sin((k * Math.PI * 2) / 3), 0, Math.cos((k * Math.PI * 2) / 3)).applyQuaternion(q).multiplyScalar(r));
  const rings = [off.map((o) => pts[0].clone().add(o))];
  const offs = [off];
  for (let i = 1; i < pts.length; i++) {
    const d = dirs[i - 1];
    const m = i < dirs.length ? d.clone().add(dirs[i]).normalize() : d;
    // carry each corner along the segment to the slanted cut between the two pieces
    rings.push(off.map((o) => { const s = pts[i].clone().add(o); return s.addScaledVector(d, -o.dot(m) / d.dot(m)); }));
    if (i < dirs.length) off = off.map((o) => o.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(d, dirs[i])));
    offs.push(off);
  }
  for (let s = 0; s < pts.length - 1; s++) {
    for (let k = 0; k < 3; k++) {
      const j = (k + 1) % 3;
      const c = [[s, k], [s, j], [s + 1, j], [s + 1, k]];
      const face = offs[s][k].clone().add(offs[s][j]).normalize();
      for (const t of [[0, 1, 2], [0, 2, 3]]) {
        tri(bg, R.rubber, t.map((x) => rings[c[x][0]][c[x][1]]),
          t.map((x) => offs[s][c[x][1]].clone().normalize().add(face).normalize()),
          t.map((x) => [x === 1 || x === 2 ? (k + 1) / 3 : k / 3, c[x][0] / (pts.length - 1)]));
      }
    }
  }
  flat(bg, R.rubber, rings[rings.length - 1], [[0.3, 0.4], [0.5, 0.6], [0.7, 0.4]]);
}
