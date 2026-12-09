import * as THREE from "three";

const SEG = 12;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const TEX = 1024;

// texture zones (px): drum wall, lid/head, swatches
const Z = {
  drum: [0, 0, 1024, 384],
  lid: [0, 384, 1024, 256],
  cream: [0, 640, 256, 128],
  grey: [256, 640, 256, 128],
  black: [512, 640, 256, 128],
  rust: [768, 640, 256, 128],
  latch: [0, 768, 256, 128],
  chrome: [256, 768, 256, 128],
};

function dabs(ctx, x, y, w, h, n, cols, rmin, rmax, a) {
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = a * (0.4 + rnd() * 0.6);
    ctx.fillStyle = cols[(rnd() * cols.length) | 0];
    const r = rmin + rnd() * (rmax - rmin);
    ctx.beginPath();
    ctx.arc(x + rnd() * w, y + rnd() * h, r, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function speckle(ctx, z, cols, n, a) {
  dabs(ctx, z[0], z[1], z[2], z[3], n, cols, 0.6, 2.2, a);
}
function rustPatch(ctx, cx, cy, rw, rh, drip) {
  const cols = ["#4a2a18", "#5b3720", "#6e4426", "#3a2216"];
  for (let i = 0; i < rw * rh * 0.05; i++) {
    const a = rnd() * 6.28, d = Math.sqrt(rnd());
    const x = cx + Math.cos(a) * rw * d, y = cy + Math.sin(a) * rh * d;
    ctx.globalAlpha = 0.07 + 0.12 * (1 - d);
    ctx.fillStyle = cols[(rnd() * 4) | 0];
    ctx.beginPath(); ctx.arc(x, y, 0.8 + rnd() * 2.4, 0, 7); ctx.fill();
  }
  for (let i = 0; i < rw * 0.4; i++) {
    ctx.globalAlpha = 0.5; ctx.fillStyle = rnd() < 0.3 ? "#a8622e" : "#2c1a10";
    ctx.fillRect(cx + (rnd() - 0.5) * rw * 1.6, cy + (rnd() - 0.5) * rh * 1.4, 1.3, 1.3);
  }
  for (let k = 0; k < drip; k++) {
    const sx = cx + (rnd() - 0.5) * rw * 1.4, len = rh * (1 + rnd() * 2.2);
    for (let t = 0; t < len; t += 2) {
      ctx.globalAlpha = 0.16 * (1 - t / len);
      ctx.fillStyle = "#5a3a22";
      ctx.fillRect(sx + (rnd() - 0.5) * 1.2, cy + t, 2.4 - 1.2 * t / len, 2.2);
    }
  }
  ctx.globalAlpha = 1;
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const fill = (z, base, noise, n, a = 0.1) => {
    g.fillStyle = base; g.fillRect(z[0], z[1], z[2], z[3]);
    speckle(g, z, noise, n, a);
  };
  fill(Z.drum, "#aaa89b", ["#8d8b80", "#c3c0b0", "#7c7a70"], 9000, 0.09);
  fill(Z.lid, "#cbc4a6", ["#b3ab8a", "#ddd6b8", "#9a9378"], 6000, 0.09);
  fill(Z.cream, "#c9c2a4", ["#b0a888", "#ddd5b6"], 1500);
  fill(Z.grey, "#8e8d86", ["#74736d", "#a5a49c"], 1500);
  fill(Z.black, "#2a2a2a", ["#1a1a1a", "#3c3c3c"], 1500, 0.2);
  fill(Z.latch, "#b9795a", ["#9b6048", "#c99476"], 1500);
  fill(Z.chrome, "#9c9c96", ["#80807a", "#b8b8b0"], 1500);
  fill(Z.rust, "#5a4332", ["#3a261a", "#4e3622", "#6a5038", "#8a5a30"], 3000, 0.25);

  // ---- drum
  const [dx, dy, dw, dh] = Z.drum;
  g.save(); g.beginPath(); g.rect(dx, dy, dw, dh); g.clip();
  // moulded ribs / panel lines
  g.strokeStyle = "rgba(60,58,50,0.45)"; g.lineWidth = 2;
  for (const yy of [dy + 46, dy + 330]) { g.beginPath(); g.moveTo(dx, yy); g.lineTo(dx + dw, yy); g.stroke(); }
  g.strokeStyle = "rgba(230,228,212,0.3)";
  for (const yy of [dy + 49, dy + 333]) { g.beginPath(); g.moveTo(dx, yy); g.lineTo(dx + dw, yy); g.stroke(); }
  // invented label on the front (u = 0.5)
  g.fillStyle = "#6b6a63"; g.font = "bold 34px sans-serif"; g.textAlign = "center";
  g.fillText("AQUAVAC", 512, dy + 150);
  g.font = "bold 20px sans-serif"; g.fillStyle = "#7a5a46";
  g.fillText("WET / DRY  12 GAL", 512, dy + 180);
  g.fillStyle = "#b9795a"; g.fillRect(430, dy + 192, 164, 6);
  g.globalAlpha = 0.5; g.fillStyle = "#aaa89b"; // worn label
  for (let i = 0; i < 160; i++) g.fillRect(420 + rnd() * 190, dy + 120 + rnd() * 80, 2 + rnd() * 6, 1 + rnd() * 2);
  g.globalAlpha = 1;
  // dried muck: streaks from the rim, wide at top, fading down
  for (let i = 0; i < 70; i++) {
    const x = rnd() * dw, len = 50 + rnd() * 240, w = 2 + rnd() * 7;
    const col = rnd() < 0.5 ? "#5b4a34" : "#6f5d44";
    for (let t = 0; t < len; t += 3) {
      g.globalAlpha = 0.34 * (1 - t / len);
      g.fillStyle = col;
      const ww = w * (1 - 0.6 * t / len);
      g.fillRect(x + Math.sin(t * 0.05 + i) * 1.5 - ww / 2, dy + 20 + t, ww, 3.2);
    }
  }
  // grime tide near the bottom
  for (let i = 0; i < 700; i++) {
    const y = dy + dh - 4 - Math.pow(rnd(), 2.2) * 110;
    g.globalAlpha = 0.12; g.fillStyle = rnd() < 0.5 ? "#4c3d2a" : "#6b5a40";
    g.beginPath(); g.arc(rnd() * dw, y, 1 + rnd() * 3.5, 0, 7); g.fill();
  }
  // scuffs
  for (let i = 0; i < 90; i++) {
    g.globalAlpha = 0.35; g.strokeStyle = rnd() < 0.5 ? "#6e6c62" : "#d0cebf";
    g.lineWidth = 1; g.beginPath();
    const x = rnd() * dw, y = dy + 80 + rnd() * 250;
    g.moveTo(x, y); g.lineTo(x + 6 + rnd() * 18, y + (rnd() - 0.5) * 6); g.stroke();
  }
  g.globalAlpha = 1;
  // rust: bottom edge seam and chipped rim; only a few patches
  rustPatch(g, 130, dy + dh - 14, 60, 12, 5);
  rustPatch(g, 610, dy + dh - 12, 50, 10, 4);
  rustPatch(g, 800, dy + 18, 35, 8, 4);
  rustPatch(g, 260, dy + 20, 22, 6, 3);
  g.restore();

  // ---- lid / head
  const [lx, ly, lw, lh] = Z.lid;
  g.save(); g.beginPath(); g.rect(lx, ly, lw, lh); g.clip();
  // vent slots on the dome (y 0.47..0.50 -> from top of zone)
  g.fillStyle = "#3b3a34";
  for (let i = 0; i < 36; i++) {
    const x = lx + 14 + i * (lw / 36);
    g.fillRect(x, ly + 66, 10, 7);
    g.fillRect(x, ly + 78, 10, 7);
  }
  // yellowing and grime
  for (let i = 0; i < 40; i++) {
    const x = rnd() * lw, len = 20 + rnd() * 80;
    for (let t = 0; t < len; t += 3) {
      g.globalAlpha = 0.2 * (1 - t / len); g.fillStyle = "#5d4c34";
      g.fillRect(x + Math.sin(t * 0.07 + i), ly + 140 + t, 3, 3);
    }
  }
  dabs(g, lx, ly + 130, lw, 120, 600, ["#8a7a58", "#6a5a40"], 1, 4, 0.1);
  g.globalAlpha = 1;
  g.strokeStyle = "rgba(60,55,40,0.4)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(lx, ly + 128); g.lineTo(lx + lw, ly + 128); g.stroke();
  // small switch plate and label on the front
  g.fillStyle = "#6f6d64"; g.fillRect(480, ly + 100, 64, 18);
  rustPatch(g, 500, ly + 238, 70, 8, 3);
  g.restore();

  // ---- latch swatch: chipped, with grime
  dabs(g, Z.latch[0], Z.latch[1], Z.latch[2], Z.latch[3], 300, ["#5a4a3a", "#e0c8b0"], 1, 4, 0.2);
  // ---- caster swatch dark rust
  rustPatch(g, 896, 704, 120, 50, 3);
  rustPatch(g, 850, 690, 40, 20, 2);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// map a geometry's 0..1 uv into a texture zone (inset a little)
function inZone(geo, zone) {
  const [x, y, w, h] = Z[zone];
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, (x + 6 + u * (w - 12)) / TEX, 1 - (y + 6 + (1 - v) * (h - 12)) / TEX);
  }
  return geo;
}
function mesh(geo, zone, mat) {
  inZone(geo, zone);
  return new THREE.Mesh(geo, mat);
}

// revolved profile: points [r, y]; uv mapped to a zone by y
function lathe(profile, zone, y0, y1, dent) {
  const n = profile.length, pos = [], uv = [], idx = [];
  const [zx, zy, zw, zh] = Z[zone];
  for (let j = 0; j < n; j++) {
    const [r, y] = profile[j];
    for (let i = 0; i <= SEG; i++) {
      const a = (i / SEG) * Math.PI * 2;
      let rr = r;
      if (dent) rr -= dent(a, y);
      pos.push(rr * Math.sin(a), y, rr * Math.cos(a));
      const u = i / SEG + 0.5;
      const py = zy + (1 - (y - y0) / (y1 - y0)) * zh;
      uv.push(u, 1 - py / TEX);
    }
  }
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < SEG; i++) {
      const a = j * (SEG + 1) + i, b = a + 1, c = a + SEG + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// sweep a cross-section along a path in the YZ plane; section is [x, n] pairs
function sweep(path, section, zone, closeEnds = true) {
  const pos = [], uv = [], idx = [];
  const m = section.length;
  for (let i = 0; i < path.length; i++) {
    const p = path[i];
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    let tz = b[0] - a[0], ty = b[1] - a[1];
    const l = Math.hypot(tz, ty); tz /= l; ty /= l;
    const nz = -ty, ny = tz; // in-plane normal
    for (let k = 0; k <= m; k++) {
      const s = section[k % m];
      pos.push(s[0], p[1] + ny * s[1], p[0] + nz * s[1]);
      uv.push(k / m, i / (path.length - 1));
    }
  }
  for (let i = 0; i < path.length - 1; i++)
    for (let k = 0; k < m; k++) {
      const a = i * (m + 1) + k, b = a + 1, c = a + m + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  if (closeEnds) {
    for (const end of [0, path.length - 1]) {
      const base = pos.length / 3, p = path[end];
      pos.push(0, p[1], p[0]); uv.push(0.5, 0.5);
      for (let k = 0; k < m; k++) {
        const o = (end * (m + 1) + k) * 3;
        pos.push(pos[o], pos[o + 1], pos[o + 2]); uv.push(0.5, 0.5);
      }
      for (let k = 0; k < m; k++) {
        const a = base + 1 + k, b = base + 1 + ((k + 1) % m);
        if (end === 0) idx.push(base, a, b); else idx.push(base, b, a);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return inZone(g, zone);
}

export default function make() {
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.05 });
  const g = new THREE.Group();

  // ---- drum, with two dents
  const dent = (a, y) => {
    const d1 = Math.exp(-(Math.pow(((a - 1.25 + 9.4248) % 6.2832) - 3.1416, 2) * 0)) * 0; // placeholder (no-op)
    const bump = (ca, cy, wa, wy, depth) => {
      let da = Math.abs(a - ca); if (da > Math.PI) da = 2 * Math.PI - da;
      return depth * Math.exp(-(da * da) / (wa * wa) - ((y - cy) * (y - cy)) / (wy * wy));
    };
    return d1 + bump(1.1, 0.27, 0.35, 0.05, 0.016) + bump(4.0, 0.2, 0.3, 0.04, 0.011);
  };
  const drumP = [
    [0, 0.09], [0.13, 0.09], [0.17, 0.098], [0.195, 0.125], [0.2, 0.16],
    [0.2, 0.24], [0.2, 0.32], [0.2, 0.385], [0.208, 0.395], [0.208, 0.425],
  ];
  g.add(mesh(lathe(drumP, "drum", 0.09, 0.425, dent), "drum", mat));
  // ^ mesh() re-zones uv; avoid that: rebuild without re-zoning
  g.remove(g.children[0]);
  g.add(new THREE.Mesh(lathe(drumP, "drum", 0.09, 0.425, dent), mat));

  // ---- lid and motor head dome (one revolved form)
  const lidP = [
    [0.208, 0.425], [0.212, 0.435], [0.21, 0.447], [0.19, 0.455], [0.165, 0.465],
    [0.14, 0.49], [0.118, 0.51], [0.09, 0.522], [0.04, 0.527], [0, 0.528],
  ];
  g.add(new THREE.Mesh(lathe(lidP, "lid", 0.425, 0.528), mat));

  // ---- carry handle moulded across the dome (front to back)
  const hp = [[-0.125, 0.495], [-0.11, 0.535], [-0.06, 0.5545], [0, 0.5575], [0.06, 0.5545], [0.11, 0.535], [0.125, 0.495]];
  const hs = [[-0.028, -0.0125], [0.028, -0.0125], [0.028, 0.0125], [-0.028, 0.0125]];
  g.add(mesh(sweep(hp, hs, "cream"), "cream", mat));
  // fix zone once (sweep already zoned); undo double mapping
  g.remove(g.children[g.children.length - 1]);
  g.add(new THREE.Mesh(sweep(hp, hs, "cream"), mat));

  // ---- inlet collar near the drum's top, facing front, hose gone
  const collar = new THREE.CylinderGeometry(0.04, 0.045, 0.075, 8, 1, true);
  collar.rotateX(Math.PI / 2); collar.translate(0, 0.365, 0.235);
  g.add(mesh(collar, "grey", mat));
  const lip = new THREE.CylinderGeometry(0.047, 0.047, 0.012, 8, 1);
  lip.rotateX(Math.PI / 2); lip.translate(0, 0.365, 0.275);
  g.add(mesh(lip, "grey", mat));
  const hole = new THREE.CircleGeometry(0.034, 8);
  hole.translate(0, 0.365, 0.2); // dark opening seen at the open end
  const mouth = new THREE.CircleGeometry(0.036, 8);
  mouth.translate(0, 0.365, 0.2825);
  g.add(mesh(mouth, "black", mat));

  // ---- latches: two sides. -x closed, +x snapped open
  const latchParts = (open) => {
    const lg = new THREE.Group();
    const strap = mesh(new THREE.BoxGeometry(0.014, 0.1, 0.034), "latch", mat);
    strap.position.set(0, -0.05, 0);
    lg.add(strap);
    const knob = mesh(new THREE.BoxGeometry(0.022, 0.02, 0.04), "latch", mat);
    knob.position.set(0.004, -0.098, 0);
    lg.add(knob);
    return lg;
  };
  // fixed blocks: lid hook and drum catch, on both sides
  for (const s of [-1, 1]) {
    const hook = mesh(new THREE.BoxGeometry(0.03, 0.026, 0.05), "grey", mat);
    hook.position.set(s * 0.215, 0.438, 0);
    g.add(hook);
    const catchB = mesh(new THREE.BoxGeometry(0.026, 0.03, 0.05), "grey", mat);
    catchB.position.set(s * 0.208, 0.376, 0);
    g.add(catchB);
  }
  const lClosed = latchParts(false);
  lClosed.position.set(-0.232, 0.442, 0);
  g.add(lClosed);
  const lOpen = latchParts(true);
  lOpen.position.set(0.232, 0.442, 0);
  lOpen.rotation.z = 0.95; // swung out, snapped open
  g.add(lOpen);

  // ---- caster base star and four rusted casters
  const base = (ang) => {
    const b = mesh(new THREE.BoxGeometry(0.19, 0.016, 0.05), "grey", mat);
    b.position.set(Math.cos(ang) * 0.0, 0.082, 0);
    b.rotation.y = ang; b.position.x = Math.sin(ang) * 0 ;
    return b;
  };
  for (let k = 0; k < 2; k++) {
    const arm = mesh(new THREE.BoxGeometry(0.4, 0.016, 0.05), "grey", mat);
    arm.position.set(0, 0.082, 0);
    arm.rotation.y = Math.PI / 4 + k * Math.PI / 2;
    g.add(arm);
  }
  const swivel = [0.4, -0.3, 0.9, -0.7];
  let ci = 0;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = sx * 0.14, cz = sz * 0.14;
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    cg.rotation.y = swivel[ci++];
    const stem = new THREE.CylinderGeometry(0.012, 0.012, 0.02, 6); stem.translate(0, 0.064, 0);
    cg.add(mesh(stem, "rust", mat));
    const fork = mesh(new THREE.BoxGeometry(0.038, 0.012, 0.03), "rust", mat);
    fork.position.set(0, 0.056, 0.012); cg.add(fork);
    for (const fx of [-0.016, 0.016]) {
      const f = mesh(new THREE.BoxGeometry(0.006, 0.04, 0.026), "rust", mat);
      f.position.set(fx, 0.038, 0.02); cg.add(f);
    }
    const w = new THREE.CylinderGeometry(0.028, 0.028, 0.022, 10);
    w.rotateZ(Math.PI / 2); w.translate(0, 0.028, 0.02);
    cg.add(mesh(w, "black", mat));
    g.add(cg);
  }

  // ---- cut power cord stub curled on the head's back
  const cp = [[-0.1, 0.488], [-0.15, 0.494], [-0.19, 0.484], [-0.2, 0.47]];
  const cs = [];
  for (let k = 0; k < 6; k++) cs.push([Math.cos(k / 6 * 6.2832) * 0.008, Math.sin(k / 6 * 6.2832) * 0.008]);
  g.add(mesh(sweep(cp, cs, "black"), "black", mat));
  g.remove(g.children[g.children.length - 1]);
  g.add(new THREE.Mesh(sweep(cp, cs, "black"), mat));

  // ---- front switch block on the head
  const sw = mesh(new THREE.BoxGeometry(0.06, 0.026, 0.03), "grey", mat);
  sw.position.set(0, 0.493, 0.138); sw.rotation.x = -0.9;
  g.add(sw);

  return g;
}
