import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Worn teddy bear, sitting slumped, legs forward. About 0.40 m tall.
// One mesh, one 1024 px canvas atlas, one MeshStandardMaterial.

const SIZE = 1024;
// Atlas cells, in pixels [x, y, w, h], y from the top of the canvas.
const R = {
  fur: [0, 0, 512, 512],
  torso: [512, 0, 512, 512],
  muzzle: [0, 512, 256, 256],
  fabric: [256, 512, 256, 256],
  dark: [512, 512, 128, 128],
  stuff: [640, 512, 128, 128],
  patch: [768, 512, 256, 256],
  ribbon: [512, 640, 256, 128],
};

function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clipCell(ctx, c) {
  ctx.beginPath();
  ctx.rect(c[0], c[1], c[2], c[3]);
  ctx.clip();
}

function fur(ctx, c, base, light, dark, rnd, n) {
  const [x, y, w, h] = c;
  ctx.save();
  clipCell(ctx, c);
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  ctx.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const px = x + rnd() * w;
    const py = y + rnd() * h;
    const a = Math.PI / 2 + (rnd() - 0.5) * 1.3;
    const l = 5 + rnd() * 10;
    ctx.strokeStyle = rnd() < 0.5 ? light : dark;
    ctx.globalAlpha = 0.1 + rnd() * 0.2;
    ctx.lineWidth = 1 + rnd() * 1.4;
    for (const ox of [-w, 0, w]) {
      ctx.beginPath();
      ctx.moveTo(px + ox, py);
      ctx.lineTo(px + ox + Math.cos(a) * l, py + Math.sin(a) * l);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// soft blot, wrapped sideways so the sphere seam stays clean
function blot(ctx, c, fx, fy, rad, rgb, alpha, sx = 1, sy = 1) {
  const [x, y, w, h] = c;
  ctx.save();
  clipCell(ctx, c);
  for (const ox of [-w, 0, w]) {
    const cx = x + fx * w + ox;
    const cy = y + fy * h;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
    g.addColorStop(0, `rgba(${rgb},${alpha})`);
    g.addColorStop(0.6, `rgba(${rgb},${alpha * 0.55})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(-rad, -rad, rad * 2, rad * 2);
    ctx.restore();
  }
  ctx.restore();
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = SIZE;
  const ctx = cv.getContext("2d");
  const rnd = rng(1971);
  ctx.fillStyle = "#6a4a30";
  ctx.fillRect(0, 0, SIZE, SIZE);

  // general fur (head, arms, legs, ears): tan, matted, grimy toward the bottom
  fur(ctx, R.fur, "#a57a4a", "#caa271", "#6f4e2e", rnd, 9000);
  blot(ctx, R.fur, 0.5, 0.95, 260, "40,30,20", 0.8, 2.2, 0.9);
  blot(ctx, R.fur, 0.3, 0.5, 90, "50,38,26", 0.5, 1.5, 1);
  blot(ctx, R.fur, 0.8, 0.45, 70, "50,38,26", 0.45);
  blot(ctx, R.fur, 0.1, 0.35, 70, "58,44,30", 0.45);
  blot(ctx, R.fur, 0.62, 0.2, 55, "92,98,78", 0.35); // mildew grey-green
  blot(ctx, R.fur, 0.85, 0.6, 90, "205,185,150", 0.28); // sun-faded
  blot(ctx, R.fur, 0.25, 0.7, 40, "40,30,22", 0.4);

  // torso: faded belly, long water stain, front seam
  fur(ctx, R.torso, "#a07446", "#c79e6c", "#6a492b", rnd, 9000);
  const [tx, ty, tw, th] = R.torso;
  blot(ctx, R.torso, 0.25, 0.52, 120, "206,176,128", 0.5, 0.8, 1.3);
  blot(ctx, R.torso, 0.5, 1.0, 300, "36,26,18", 0.85, 2.4, 0.9);
  blot(ctx, R.torso, 0.25, 0.1, 80, "50,38,26", 0.5, 2, 0.8);
  blot(ctx, R.torso, 0.4, 0.8, 70, "44,30,20", 0.5, 1, 1.6);
  blot(ctx, R.torso, 0.31, 0.64, 62, "70,48,28", 0.55);
  blot(ctx, R.torso, 0.18, 0.4, 36, "60,42,26", 0.4, 0.7, 2.2);
  blot(ctx, R.torso, 0.7, 0.3, 60, "90,98,76", 0.35);
  blot(ctx, R.torso, 0.75, 0.62, 70, "34,26,20", 0.4);
  ctx.save();
  clipCell(ctx, R.torso);
  ctx.strokeStyle = "rgba(48,32,20,0.75)";
  ctx.lineWidth = 2;
  const sx = tx + 0.25 * tw;
  ctx.beginPath();
  ctx.moveTo(sx, ty + th * 0.3);
  ctx.lineTo(sx + 1, ty + th * 0.78);
  ctx.stroke();
  for (let i = 0; i < 14; i++) {
    const yy = ty + th * (0.31 + i * 0.034);
    ctx.beginPath();
    ctx.moveTo(sx - 7, yy - 3);
    ctx.lineTo(sx + 7, yy + 3);
    ctx.stroke();
  }
  ctx.restore();

  // muzzle: lighter fur, thread mouth under the nose
  fur(ctx, R.muzzle, "#c9a272", "#e0c196", "#8a6640", rnd, 3000);
  blot(ctx, R.muzzle, 0.5, 1.0, 140, "60,46,32", 0.45, 1.8, 0.6);
  blot(ctx, R.muzzle, 0.25, 0.3, 45, "225,205,170", 0.35, 1, 0.7);
  {
    const [mx, my, mw, mh] = R.muzzle;
    const cx = mx + 0.25 * mw;
    const cy = my + 0.5 * mh;
    ctx.save();
    clipCell(ctx, R.muzzle);
    ctx.strokeStyle = "#2a1a12";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx, cy + 6);
    ctx.lineTo(cx, cy + 40);
    ctx.moveTo(cx, cy + 40);
    ctx.quadraticCurveTo(cx - 14, cy + 56, cx - 26, cy + 38);
    ctx.moveTo(cx, cy + 40);
    ctx.quadraticCurveTo(cx + 14, cy + 56, cx + 26, cy + 38);
    ctx.stroke();
    ctx.restore();
  }

  // fabric: ear linings and foot pads, worn felt
  {
    const [fx, fy, fw, fh] = R.fabric;
    ctx.fillStyle = "#86594a";
    ctx.fillRect(fx, fy, fw, fh);
    ctx.save();
    clipCell(ctx, R.fabric);
    ctx.globalAlpha = 0.16;
    for (let i = 0; i < fw; i += 4) {
      ctx.fillStyle = i % 8 === 0 ? "#b88a74" : "#4a2e24";
      ctx.fillRect(fx + i, fy, 2, fh);
    }
    for (let i = 0; i < fh; i += 4) {
      ctx.fillStyle = i % 8 === 0 ? "#b88a74" : "#4a2e24";
      ctx.fillRect(fx, fy + i, fw, 2);
    }
    ctx.restore();
    blot(ctx, R.fabric, 0.5, 0.5, 150, "42,30,24", 0.55, 1, 1);
    blot(ctx, R.fabric, 0.2, 0.2, 60, "190,160,140", 0.3);
  }

  // dark: nose and eye, scuffed black with a dusty highlight
  {
    const [dx, dy, dw, dh] = R.dark;
    ctx.fillStyle = "#17100d";
    ctx.fillRect(dx, dy, dw, dh);
    blot(ctx, R.dark, 0.25, 0.3, 22, "150,140,130", 0.65);
    ctx.save();
    clipCell(ctx, R.dark);
    ctx.strokeStyle = "rgba(120,105,92,0.6)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(dx + 0.12 * dw, dy + 0.62 * dh);
    ctx.lineTo(dx + 0.36 * dw, dy + 0.5 * dh);
    ctx.stroke();
    ctx.restore();
  }

  // stuffing: grubby cotton
  {
    const [sx2, sy2, sw, sh] = R.stuff;
    ctx.fillStyle = "#d6cfbd";
    ctx.fillRect(sx2, sy2, sw, sh);
    ctx.save();
    clipCell(ctx, R.stuff);
    for (let i = 0; i < 260; i++) {
      ctx.strokeStyle = rnd() < 0.5 ? "rgba(255,252,240,0.5)" : "rgba(120,108,92,0.35)";
      ctx.lineWidth = 1;
      const px = sx2 + rnd() * sw;
      const py = sy2 + rnd() * sh;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + (rnd() - 0.5) * 14, py + (rnd() - 0.5) * 14);
      ctx.stroke();
    }
    ctx.restore();
    blot(ctx, R.stuff, 0.5, 0.7, 50, "90,72,52", 0.35);
  }

  // patch: plaid cloth, stitched round the edge (planar mapped, circle in the middle)
  {
    const [px, py, pw, ph] = R.patch;
    ctx.fillStyle = "#4e6670";
    ctx.fillRect(px, py, pw, ph);
    ctx.save();
    clipCell(ctx, R.patch);
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < pw; i += 32) {
      ctx.fillStyle = "#c3b48a";
      ctx.fillRect(px + i + 10, py, 5, ph);
      ctx.fillRect(px, py + i + 10, pw, 5);
      ctx.fillStyle = "#2b3a42";
      ctx.fillRect(px + i + 20, py, 8, ph);
      ctx.fillRect(px, py + i + 20, pw, 8);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#1e1612";
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(px + pw / 2, py + ph / 2, pw * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    blot(ctx, R.patch, 0.5, 0.55, 110, "40,30,22", 0.4);
  }

  // ribbon: faded red, filthy
  {
    const [rx, ry, rw, rh] = R.ribbon;
    ctx.fillStyle = "#8d2f29";
    ctx.fillRect(rx, ry, rw, rh);
    ctx.save();
    clipCell(ctx, R.ribbon);
    ctx.globalAlpha = 0.25;
    for (let i = 0; i < rh; i += 6) {
      ctx.fillStyle = i % 12 === 0 ? "#c0675c" : "#4a1814";
      ctx.fillRect(rx, ry + i, rw, 2);
    }
    ctx.restore();
    blot(ctx, R.ribbon, 0.3, 0.5, 70, "44,32,24", 0.5, 1.5, 1);
    blot(ctx, R.ribbon, 0.8, 0.4, 50, "170,120,100", 0.3);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

// ---------- geometry helpers ----------
const M4 = (p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(...p),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
    new THREE.Vector3(...s)
  );

function toRegion(g, name, inset = 5) {
  const [x, y, w, h] = R[name];
  const u0 = (x + inset) / SIZE;
  const u1 = (x + w - inset) / SIZE;
  const v0 = 1 - (y + h - inset) / SIZE;
  const v1 = 1 - (y + inset) / SIZE;
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  }
}

function toRegionFlat(g, name) {
  // box and strips: squeeze the whole mapping to the middle of a cell
  const [x, y, w, h] = R[name];
  const cu = (x + w / 2) / SIZE;
  const cv = 1 - (y + h / 2) / SIZE;
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, cu + (uv.getX(i) - 0.5) * 0.02, cv + (uv.getY(i) - 0.5) * 0.02);
  }
}

const geos = [];
const ROOT = M4([0, 0, -0.02]); // footprint centred

function ell(o) {
  const { r, p, rot = [0, 0, 0], seg, region, parent, amp = 0.05, capZ, planar, seed = 1 } = o;
  const g = new THREE.SphereGeometry(1, seg[0], seg[1]);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    if (planar) uv.setXY(i, 0.5 + 0.5 * x, 0.5 + 0.5 * y);
    if (capZ !== undefined) z = Math.min(z, capZ);
    const lump =
      Math.sin(x * 4.1 + y * 2.3 + seed) * Math.sin(y * 3.7 + z * 2.9 + seed * 1.7) +
      0.5 * Math.sin(z * 6.3 + x * 5.1 + seed * 2.3);
    const k = 1 + amp * lump;
    pos.setXYZ(i, x * k, y * k, z * k);
  }
  if (planar) toRegion(g, region);
  else toRegion(g, region);
  g.applyMatrix4(ROOT.clone().multiply(parent || new THREE.Matrix4()).multiply(M4(p, rot, r)));
  geos.push(g);
  return g;
}

function box(size, p, rot, region, parent) {
  const g = new THREE.BoxGeometry(...size);
  toRegionFlat(g, region);
  g.applyMatrix4(ROOT.clone().multiply(parent || new THREE.Matrix4()).multiply(M4(p, rot)));
  geos.push(g);
}

function disc(r, seg, p, rot, region, parent) {
  const g = new THREE.CircleGeometry(1, seg);
  toRegion(g, region);
  g.applyMatrix4(ROOT.clone().multiply(parent || new THREE.Matrix4()).multiply(M4(p, rot, [r[0], r[1], 1])));
  geos.push(g);
}

export default function make() {
  const group = new THREE.Group();
  group.name = "teddy-bear";

  // ---- torso and tail ----
  ell({ r: [0.105, 0.12, 0.095], p: [0, 0.125, 0], seg: [12, 7], region: "torso", amp: 0.045, seed: 2 });
  ell({ r: [0.03, 0.028, 0.026], p: [0.004, 0.06, -0.082], seg: [6, 4], region: "fur", amp: 0.05, seed: 3 });

  // ---- legs, splayed forward, with felt pads on flat ends ----
  for (const s of [1, -1]) {
    const rot = [0, s * 0.28, 0];
    const leg = M4([s * 0.078, 0.043, 0.07], rot);
    ell({ r: [0.046, 0.043, 0.072], p: [s * 0.078, 0.043, 0.07], rot, seg: [9, 6], region: "fur", capZ: 0.82, amp: 0.04, seed: 4 + s });
    // pad sits just in front of the flat end (local z = 0.82 * 0.072)
    disc([0.024, 0.022], 10, [s * 0.078 + Math.sin(s * 0.28) * 0.0597, 0.043, 0.07 + Math.cos(0.28) * 0.0597], rot, "fabric");
    void leg;
  }

  // ---- arms ----
  // right arm droops, left arm reaches forward
  ell({ r: [0.033, 0.066, 0.033], p: [0.118, 0.158, 0.03], rot: [-0.3, 0, 0.3], seg: [8, 6], region: "fur", amp: 0.05, seed: 7 });
  ell({ r: [0.033, 0.066, 0.033], p: [-0.116, 0.16, 0.05], rot: [-1.0, 0, -0.35], seg: [8, 6], region: "fur", amp: 0.05, seed: 8 });

  // ---- head (tilted, slumped) ----
  const head = M4([0.004, 0.298, 0.03], [0.16, 0.1, 0.15]);
  ell({ r: [0.085, 0.076, 0.079], p: [0, 0, 0], seg: [12, 9], region: "fur", parent: head, amp: 0.035, seed: 9 });
  ell({ r: [0.04, 0.032, 0.036], p: [0, -0.022, 0.06], seg: [10, 6], region: "muzzle", parent: head, amp: 0.03, seed: 10 });
  ell({ r: [0.017, 0.012, 0.013], p: [0, -0.007, 0.092], seg: [7, 4], region: "dark", parent: head, amp: 0.02, seed: 11 });
  // right eye: a black button, a little crooked
  ell({ r: [0.0115, 0.0115, 0.008], p: [0.032, 0.018, 0.069], rot: [0.1, 0.4, 0], seg: [6, 4], region: "dark", parent: head, amp: 0, seed: 12 });
  // left eye gone: two crossed threads where it was
  box([0.026, 0.0035, 0.0035], [-0.032, 0.018, 0.071], [0, -0.35, 0.75], "dark", head);
  box([0.026, 0.0035, 0.0035], [-0.032, 0.018, 0.071], [0, -0.35, -0.75], "dark", head);
  // ears: right one round, left one smaller and folded over
  ell({ r: [0.034, 0.034, 0.02], p: [0.062, 0.062, -0.006], rot: [0.1, -0.4, -0.2], seg: [8, 5], region: "fur", parent: head, amp: 0.05, seed: 13 });
  ell({ r: [0.022, 0.022, 0.012], p: [0.064, 0.063, 0.008], rot: [0.1, -0.4, -0.2], seg: [6, 4], region: "fabric", parent: head, amp: 0, seed: 14 });
  ell({ r: [0.03, 0.026, 0.02], p: [-0.066, 0.052, -0.004], rot: [0.25, 0.45, 0.85], seg: [8, 5], region: "fur", parent: head, amp: 0.06, seed: 15 });
  ell({ r: [0.018, 0.016, 0.011], p: [-0.066, 0.05, 0.01], rot: [0.25, 0.45, 0.85], seg: [6, 4], region: "fabric", parent: head, amp: 0, seed: 16 });

  // ---- sewn patch on the belly ----
  ell({ r: [0.03, 0.03, 0.009], p: [0.052, 0.088, 0.073], rot: [0.28, 0.52, 0], seg: [8, 4], region: "patch", planar: true, amp: 0 });

  // ---- stuffing leaking at the right shoulder seam ----
  ell({ r: [0.017, 0.013, 0.014], p: [0.125, 0.212, 0.02], rot: [0, 0.4, 0.3], seg: [6, 4], region: "stuff", amp: 0.12, seed: 20 });
  ell({ r: [0.012, 0.011, 0.011], p: [0.139, 0.2, 0.038], seg: [6, 4], region: "stuff", amp: 0.12, seed: 21 });

  // ---- tatty ribbon at the neck ----
  {
    const g = new THREE.TorusGeometry(0.055, 0.0105, 4, 12);
    toRegion(g, "ribbon");
    g.applyMatrix4(ROOT.clone().multiply(M4([0, 0.226, 0.004], [Math.PI / 2 - 0.12, 0, 0], [1, 0.9, 1])));
    geos.push(g);
  }
  ell({ r: [0.015, 0.013, 0.012], p: [0, 0.222, 0.052], seg: [6, 4], region: "ribbon", amp: 0.05, seed: 25 });
  box([0.014, 0.042, 0.004], [0.012, 0.196, 0.066], [-0.4, 0, -0.28], "ribbon");
  box([0.014, 0.034, 0.004], [-0.013, 0.2, 0.066], [-0.4, 0, 0.35], "ribbon");

  const geo = mergeGeometries(geos, false);
  geo.computeBoundingSphere();
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.95,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "teddy";
  group.add(mesh);
  return group;
}
