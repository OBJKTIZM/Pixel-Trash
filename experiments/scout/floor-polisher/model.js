import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Floor polisher, as found: pad worn to its backing, dented dome chipped to rust, one grip taped.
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
const rand = rng(7);
const gauss = () => (rand() + rand() + rand() - 1.5) * (2 / 1.5);

// region position helpers: (u,v) with v=0 at the bottom of the region
const px = (r, u) => r.x + u * r.w;
const py = (r, v) => r.y + (1 - v) * r.h;

function remap(geo, r) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, (r.x + u * r.w) / S, (S - r.y - r.h + v * r.h) / S);
  }
  return geo;
}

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
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- geometry helpers
const Y = new THREE.Vector3(0, 1, 0);
function between(geo, a, b) {
  const d = new THREE.Vector3().subVectors(b, a);
  const q = new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize());
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
  return geo.applyMatrix4(m);
}
function tube(a, b, r, sides, r2 = r) {
  const len = a.distanceTo(b);
  return between(new THREE.CylinderGeometry(r2, r, len, sides, 1, true), a, b);
}
function grip(a, b, r, bulge = 0) {
  const len = a.distanceTo(b), h = len / 2;
  const pts = [
    [0.0, -h], [r * 0.85, -h], [r * 1.12, -h + 0.008], [r + bulge, -h + 0.02], [r + bulge, h - 0.02],
    [r * 1.0, h - 0.006], [r * 0.8, h], [0.0, h],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return between(new THREE.LatheGeometry(pts, 8), a, b);
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export default function make() {
  const tex = makeTexture();
  const plastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.0 });
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.55 });
  const rubber = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0.0 });

  const gp = [], gm = [], gr = [];

  // --- motor dome and disc skirt, one lathe
  const prof = [
    [0.200, 0.012], [0.213, 0.014], [0.216, 0.024], [0.216, 0.040], [0.212, 0.047],
    [0.200, 0.050], [0.184, 0.056], [0.168, 0.068], [0.152, 0.084], [0.143, 0.100],
    [0.145, 0.108], [0.138, 0.114], [0.132, 0.130], [0.126, 0.148], [0.116, 0.168],
    [0.100, 0.186], [0.078, 0.200], [0.045, 0.208], [0.000, 0.211],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const dome = new THREE.LatheGeometry(prof, 16);
  dome.rotateY(Math.PI); // seam to the back
  {
    const p = dome.attributes.position;
    const phi0 = Math.PI / 180 * 62, y0 = 0.150;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const rr = Math.hypot(x, z);
      if (rr < 0.05) continue;
      let dphi = Math.atan2(x, z) - phi0;
      dphi = Math.atan2(Math.sin(dphi), Math.cos(dphi));
      const d = Math.exp(-(dphi * dphi) / (0.38 * 0.38) - ((y - y0) * (y - y0)) / (0.032 * 0.032));
      const k = 1 - 0.2 * d;
      p.setXYZ(i, x * k, y, z * k);
    }
    dome.computeVertexNormals();
  }
  remap(dome, R.dome);
  gp.push(dome);

  // --- top knob
  gp.push(remap(new THREE.CylinderGeometry(0.03, 0.036, 0.018, 12).translate(0, 0.217, 0), R.dark));

  // --- backing plate and the worn rim of pad
  const padSide = remap(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 16, 1, true).translate(0, 0.006, 0), R.edge);
  gr.push(padSide);
  const padBottom = new THREE.CircleGeometry(0.2, 16).rotateX(Math.PI / 2).translate(0, 0.0, 0);
  gr.push(remap(padBottom, R.pad));

  // --- yoke at the back of the dome
  const P = V(0, 0.13, -0.15);
  const lean = (24 * Math.PI) / 180;
  const dir = V(0, Math.cos(lean), -Math.sin(lean));
  const L = (1.13 - P.y) / Math.cos(lean);
  const T = P.clone().addScaledVector(dir, L);
  gp.push(remap(new THREE.BoxGeometry(0.1, 0.07, 0.05).translate(0, 0.125, -0.125), R.dark));
  for (const s of [-1, 1]) gp.push(remap(new THREE.BoxGeometry(0.014, 0.085, 0.07).translate(s * 0.048, 0.13, -0.15), R.dark));
  const barrel = new THREE.CylinderGeometry(0.02, 0.02, 0.125, 8).rotateZ(Math.PI / 2).translate(0, P.y, P.z);
  gm.push(remap(barrel, R.tube));
  // rubber boot at the foot of the tube
  gr.push(remap(between(new THREE.CylinderGeometry(0.016, 0.027, 0.13, 8, 1, true), P, P.clone().addScaledVector(dir, 0.13)), R.dark));

  // --- tube
  gm.push(remap(tube(P.clone().addScaledVector(dir, 0.05), T, 0.0125, 8), R.tube));

  // --- T bar and grips, swept back toward the operator
  const barY = T.y, barZ = T.z;
  gm.push(remap(tube(V(-0.105, barY, barZ), V(0.105, barY, barZ), 0.0125, 8), R.tube));
  gp.push(remap(new THREE.BoxGeometry(0.05, 0.034, 0.04).translate(0, barY - 0.012, barZ), R.dark)); // clamp block
  gr.push(remap(grip(V(-0.105, barY, barZ), V(-0.235, barY - 0.004, barZ - 0.04), 0.0185), R.rubber));
  gr.push(remap(grip(V(0.105, barY, barZ), V(0.235, barY - 0.004, barZ - 0.04), 0.0185, 0.003), R.tape)); // taped one

  // --- cord, cut short: a stub from the dome's back
  const pts = [V(-0.07, 0.1, -0.128), V(-0.095, 0.095, -0.19), V(-0.115, 0.07, -0.245), V(-0.12, 0.04, -0.285)];
  for (let i = 0; i < pts.length - 1; i++) gr.push(remap(tube(pts[i], pts[i + 1], 0.0075, 6), R.rubber));
  gr.push(remap(between(new THREE.CylinderGeometry(0.0085, 0.015, 0.035, 6, 1, true), pts[1], pts[0]), R.dark));

  const group = new THREE.Group();
  group.name = "floor polisher";
  const add = (geos, mat, name) => {
    const m = new THREE.Mesh(mergeGeometries(geos, false), mat);
    m.name = name;
    group.add(m);
  };
  add(gp, plastic, "shell");
  add(gm, metal, "metal");
  add(gr, rubber, "rubber");
  return group;
}
