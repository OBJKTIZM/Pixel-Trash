import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Worn three-head rotary shaver: yellowed cream body, dark grip panels, tilted head
// plate with one cutter cover torn off, dead display, chewed charging cable.

const RECT = {
  body: [0, 0, 320, 256],
  side: [0, 256, 320, 128],
  cap: [320, 0, 192, 192],
  broken: [320, 192, 192, 192],
  plate: [0, 384, 192, 128],
  button: [192, 384, 128, 128],
  rubber: [320, 384, 64, 64],
};
const S = 512;

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function remap(geo, rects) {
  const uv = geo.attributes.uv;
  const idx = geo.index.array;
  const groups = geo.groups.length ? geo.groups : [{ start: 0, count: idx.length }];
  const multi = Array.isArray(rects[0]);
  groups.forEach((g, gi) => {
    const [x, y, w, h] = multi ? rects[gi] : rects;
    const seen = new Set();
    for (let i = g.start; i < g.start + g.count; i++) {
      const v = idx[i];
      if (seen.has(v)) continue;
      seen.add(v);
      const u0 = uv.getX(v), v0 = uv.getY(v);
      uv.setXY(v, (x + u0 * w) / S, 1 - (y + (1 - v0) * h) / S);
    }
  });
}

function place(geo, pos, rot) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...pos),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))),
    new THREE.Vector3(1, 1, 1)
  );
  geo.applyMatrix4(m);
  return geo;
}

function dropBottom(geo) {
  const g = geo.groups;
  const keep = g[0].count + g[1].count;
  geo.setIndex(Array.from(geo.index.array).slice(0, keep));
  geo.clearGroups();
  return geo;
}

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d");
  const r = rng(7);
  ctx.fillStyle = "#555";
  ctx.fillRect(0, 0, S, S);

  const clip = (rc, fn) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(rc[0], rc[1], rc[2], rc[3]);
    ctx.clip();
    fn(rc[0], rc[1], rc[2], rc[3]);
    ctx.restore();
  };
  const speckle = (x, y, w, h, n, cols, size) => {
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = cols[(r() * cols.length) | 0];
      ctx.fillRect(x + r() * w, y + r() * h, 1 + r() * size, 1 + r() * size);
    }
  };

  // ---- body (front at x = 160)
  clip(RECT.body, (x, y, w, h) => {
    ctx.fillStyle = "#cdc39d";
    ctx.fillRect(x, y, w, h);
    // yellowing / shading across the turn
    const gr = ctx.createLinearGradient(x, 0, x + w, 0);
    gr.addColorStop(0, "rgba(60,40,10,0.30)");
    gr.addColorStop(0.5, "rgba(255,250,220,0.10)");
    gr.addColorStop(1, "rgba(60,40,10,0.30)");
    ctx.fillStyle = gr;
    ctx.fillRect(x, y, w, h);
    speckle(x, y, w, h, 700, ["rgba(90,70,30,0.35)", "rgba(240,235,200,0.35)", "rgba(60,50,40,0.3)"], 2);
    // dark grip side panels, ribbed
    for (const cx of [80, 240]) {
      ctx.fillStyle = "#34322e";
      ctx.fillRect(x + cx - 28, y + 52, 56, 150);
      ctx.fillStyle = "#4a4741";
      for (let k = 0; k < 14; k++) ctx.fillRect(x + cx - 26, y + 58 + k * 10.5, 52, 3);
      speckle(x + cx - 28, y + 52, 56, 150, 120, ["rgba(190,170,120,0.35)", "rgba(20,20,20,0.4)"], 2);
    }
    // collar at the neck and rubber foot
    ctx.fillStyle = "#3a3834";
    ctx.fillRect(x, y, w, 16);
    ctx.fillStyle = "#2a2927";
    ctx.fillRect(x, y + 204, w, 52);
    ctx.fillStyle = "#6c675c";
    ctx.fillRect(x, y + 16, w, 2);
    ctx.fillRect(x, y + 202, w, 2);
    // front: printing
    ctx.fillStyle = "#3b3a36";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("VORTEX", x + 160, y + 46);
    ctx.font = "bold 8px sans-serif";
    ctx.fillStyle = "#6a6558";
    ctx.fillText("TRI-ROTOR 3", x + 160, y + 58);
    // dead display with a crack
    ctx.fillStyle = "#1a2326";
    ctx.fillRect(x + 134, y + 70, 52, 30);
    ctx.fillStyle = "#26383a";
    ctx.fillRect(x + 137, y + 73, 46, 24);
    ctx.fillStyle = "rgba(90,120,110,0.5)";
    ctx.fillRect(x + 142, y + 79, 8, 12);
    ctx.fillRect(x + 154, y + 79, 8, 12);
    ctx.strokeStyle = "rgba(220,230,225,0.75)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 186, y + 70); ctx.lineTo(x + 168, y + 84); ctx.lineTo(x + 172, y + 90); ctx.lineTo(x + 150, y + 100);
    ctx.stroke();
    // button bezel + dead led
    ctx.fillStyle = "#3a3834";
    ctx.fillRect(x + 148, y + 134, 24, 50);
    ctx.fillStyle = "#6b7a4a";
    ctx.fillRect(x + 158, y + 118, 4, 4);
    // scuffs and dents
    ctx.strokeStyle = "rgba(60,45,25,0.5)";
    for (let i = 0; i < 26; i++) {
      ctx.lineWidth = 1;
      ctx.beginPath();
      const sx = x + r() * w, sy = y + 20 + r() * 180;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (r() - 0.5) * 24, sy + (r() - 0.5) * 12);
      ctx.stroke();
    }
    // grime drips
    for (let i = 0; i < 40; i++) {
      const sx = x + r() * w, sy = y + 14 + r() * 40;
      const gg = ctx.createLinearGradient(0, sy, 0, sy + 30 + r() * 120);
      gg.addColorStop(0, "rgba(80,50,20,0.35)");
      gg.addColorStop(1, "rgba(80,50,20,0)");
      ctx.fillStyle = gg;
      ctx.fillRect(sx, sy, 2 + r() * 4, 160);
    }
    // rust seep under the head
    for (let i = 0; i < 18; i++) {
      const sx = x + r() * w;
      const gg = ctx.createLinearGradient(0, y + 18, 0, y + 80);
      gg.addColorStop(0, "rgba(140,70,25,0.7)");
      gg.addColorStop(1, "rgba(140,70,25,0)");
      ctx.fillStyle = gg;
      ctx.fillRect(sx, y + 18, 3 + r() * 6, 30 + r() * 50);
    }
    // dirt pooling at the bottom
    const bg = ctx.createLinearGradient(0, y + 150, 0, y + 256);
    bg.addColorStop(0, "rgba(40,30,15,0)");
    bg.addColorStop(1, "rgba(40,30,15,0.5)");
    ctx.fillStyle = bg;
    ctx.fillRect(x, y + 150, w, 106);
  });

  // ---- head sides (steel rings)
  clip(RECT.side, (x, y, w, h) => {
    ctx.fillStyle = "#8d8c86";
    ctx.fillRect(x, y, w, h);
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, "rgba(255,255,255,0.25)");
    g.addColorStop(1, "rgba(0,0,0,0.45)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    speckle(x, y, w, h, 500, ["rgba(130,60,20,0.7)", "rgba(40,30,20,0.5)", "rgba(200,190,170,0.5)"], 3);
    for (let i = 0; i < 30; i++) {
      ctx.fillStyle = "rgba(120,55,20,0.5)";
      ctx.fillRect(x + r() * w, y + r() * h, 8 + r() * 20, 2 + r() * 4);
    }
  });

  // ---- intact cutter cap
  clip(RECT.cap, (x, y, w, h) => {
    const cx = x + 96, cy = y + 96;
    ctx.fillStyle = "#7b7973";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#4e4d49";
    ctx.beginPath(); ctx.arc(cx, cy, 90, 0, 7); ctx.fill();
    ctx.fillStyle = "#a3a29a";
    ctx.beginPath(); ctx.arc(cx, cy, 82, 0, 7); ctx.fill();
    ctx.fillStyle = "#1f1e1c";
    for (let ring = 0; ring < 2; ring++) {
      const n = ring ? 14 : 22, r0 = ring ? 36 : 58, r1 = ring ? 52 : 76;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a);
        ctx.fillRect(r0, -3, r1 - r0, 6);
        ctx.restore();
      }
    }
    ctx.fillStyle = "#63625c";
    ctx.beginPath(); ctx.arc(cx, cy, 26, 0, 7); ctx.fill();
    ctx.fillStyle = "#8d8c84";
    ctx.beginPath(); ctx.arc(cx, cy, 20, 0, 7); ctx.fill();
    ctx.fillStyle = "#2a2926";
    ctx.fillRect(cx - 12, cy - 2, 24, 4);
    ctx.fillRect(cx - 2, cy - 12, 4, 24);
    for (let i = 0; i < 24; i++) {
      const a = r() * 6.28, d = 30 + r() * 55;
      ctx.fillStyle = r() < 0.6 ? "rgba(140,65,25,0.65)" : "rgba(30,25,20,0.5)";
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2 + r() * 5, 0, 7);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(240,240,230,0.5)";
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      const sx = x + 20 + r() * 150, sy = y + 20 + r() * 150;
      ctx.moveTo(sx, sy); ctx.lineTo(sx + (r() - 0.5) * 40, sy + (r() - 0.5) * 40);
      ctx.stroke();
    }
  });

  // ---- torn-off head: bare, rusty cutter blades
  clip(RECT.broken, (x, y, w, h) => {
    const cx = x + 96, cy = y + 96;
    ctx.fillStyle = "#24201c";
    ctx.fillRect(x, y, w, h);
    // jagged remains of the steel rim
    ctx.fillStyle = "#8b8a84";
    ctx.beginPath();
    ctx.arc(cx, cy, 90, -0.4, 1.7);
    ctx.arc(cx, cy, 70, 1.7, -0.4, true);
    ctx.fill();
    for (let k = 0; k < 3; k++) {
      const a = k * 2.09 + 0.5;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = "#7a4526";
      ctx.fillRect(0, -9, 76, 18);
      ctx.fillStyle = "#a8683a";
      ctx.fillRect(10, -9, 60, 5);
      ctx.restore();
    }
    ctx.fillStyle = "#68645c";
    ctx.beginPath(); ctx.arc(cx, cy, 30, 0, 7); ctx.fill();
    ctx.fillStyle = "#15130f";
    ctx.beginPath(); ctx.arc(cx, cy, 11, 0, 7); ctx.fill();
    speckle(x, y, w, h, 260, ["rgba(150,75,30,0.6)", "rgba(10,10,10,0.5)"], 4);
  });

  // ---- plate (dark plastic, grimy)
  clip(RECT.plate, (x, y, w, h) => {
    ctx.fillStyle = "#2c2b29";
    ctx.fillRect(x, y, w, h);
    speckle(x, y, w, h, 900, ["rgba(110,100,85,0.4)", "rgba(10,10,10,0.5)", "rgba(10,10,10,0.4)", "rgba(130,70,30,0.35)"], 2);
    ctx.fillStyle = "rgba(150,140,110,0.2)";
    ctx.fillRect(x, y + 20, w, 3);
  });

  // ---- button
  clip(RECT.button, (x, y, w, h) => {
    ctx.fillStyle = "#a63a28";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#e3c9a0";
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(x + 64, y + 68, 24, -1.1, 4.2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 64, y + 30); ctx.lineTo(x + 64, y + 64); ctx.stroke();
    speckle(x, y, w, h, 200, ["rgba(40,20,10,0.5)", "rgba(210,190,150,0.4)"], 4);
  });

  // ---- cable rubber
  clip(RECT.rubber, (x, y, w, h) => {
    ctx.fillStyle = "#1c1b1a";
    ctx.fillRect(x, y, w, h);
    speckle(x, y, w, h, 80, ["rgba(90,85,75,0.5)"], 2);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const parts = [];

  // body, lathed 12-sided and squashed front to back, front corner on +Z
  const prof = [[0.0215, 0], [0.0262, 0.0295], [0.0282, 0.059], [0.0272, 0.0885], [0.0235, 0.118]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.LatheGeometry(prof, 12);
  body.rotateY(Math.PI);
  body.scale(1, 1, 0.7);
  // a dent in the right flank
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    if (x > 0.02 && y > 0.04 && y < 0.1) {
      const k = 1 - 0.1 * Math.max(0, 1 - Math.abs(y - 0.07) / 0.03);
      p.setX(i, x * k);
    }
  }
  body.computeVertexNormals();
  remap(body, RECT.body);
  parts.push(body);

  // head assembly, knocked askew at the neck
  const tilt = [0.09, 0.2, -0.07];
  const hp = (g, pos) => place(g, pos).applyMatrix4(
    new THREE.Matrix4()
      .makeTranslation(0, 0.118, 0)
      .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...tilt)))
  );

  const plate = new THREE.CylinderGeometry(0.0335, 0.0345, 0.012, 10);
  remap(plate, [RECT.plate, RECT.plate, RECT.plate]);
  parts.push(hp(plate, [0, 0.006, 0]));

  const heads = [
    [0.0155, 0.009, true],
    [-0.0156, 0.009, false],
    [0, -0.018, false],
  ];
  for (const [x, z, broken] of heads) {
    const hgt = broken ? 0.004 : 0.011;
    const g = new THREE.CylinderGeometry(0.0142, 0.0152, hgt, 8);
    remap(g, [RECT.side, broken ? RECT.broken : RECT.cap, RECT.side]);
    dropBottom(g);
    parts.push(hp(g, [x, 0.012 + hgt / 2, z]));
  }

  // power button
  const btn = new THREE.BoxGeometry(0.009, 0.014, 0.004);
  remap(btn, RECT.button);
  parts.push(place(btn, [0, 0.045, 0.0195]));

  // chewed charging cable
  const cable = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.004, 0.014, -0.012),
      new THREE.Vector3(0.012, 0.007, -0.034),
      new THREE.Vector3(-0.008, 0.0025, -0.062),
      new THREE.Vector3(-0.03, 0.0025, -0.075),
      new THREE.Vector3(-0.05, 0.0022, -0.06),
    ]),
    5, 0.0022, 4
  );
  remap(cable, RECT.rubber);
  parts.push(cable);

  const mat = new THREE.MeshStandardMaterial({
    map: paint(),
    roughness: 0.7,
    metalness: 0.1,
  });
  const merged = mergeGeometries(parts.map((g) => (g.index ? g : g)), false);
  const mesh = new THREE.Mesh(merged, mat);
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
