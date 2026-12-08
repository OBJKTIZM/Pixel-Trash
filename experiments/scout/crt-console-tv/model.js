import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// CRT console TV, 1970s floor-standing walnut cabinet, found as junk.
// Metres. Y up, origin on the ground under the middle, front faces +Z.

const S = 1024;
// atlas regions [x, y, w, h] in canvas pixels
const REG = {
  wood: [0, 0, 512, 512],
  top: [0, 512, 512, 256],
  back: [0, 768, 512, 256],
  screen: [512, 0, 512, 384],
  cloth: [512, 384, 256, 256],
  dial: [768, 384, 256, 256],
  plastic: [512, 640, 256, 128],
  metal: [768, 640, 256, 128],
  plate: [512, 768, 256, 128],
  badge: [768, 768, 256, 128],
};

function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function region(ctx, r, fn) {
  ctx.save();
  ctx.translate(r[0], r[1]);
  ctx.beginPath();
  ctx.rect(0, 0, r[2], r[3]);
  ctx.clip();
  fn(r[2], r[3]);
  ctx.restore();
}

function speckle(ctx, rnd, w, h, n, colors, size = 1.5) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[(rnd() * colors.length) | 0];
    const s = 0.5 + rnd() * size;
    ctx.fillRect(rnd() * w, rnd() * h, s, s);
  }
}

function blotch(ctx, rnd, w, h, n, rgb, aMax, rMin, rMax) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, r = rMin + rnd() * (rMax - rMin);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${aMax * (0.4 + rnd() * 0.6)})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

function raggedPoly(ctx, rnd, cx, cy, rx, ry, n, jitter) {
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 - jitter + rnd() * jitter * 2;
    const x = cx + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}

function makeAtlas() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d");
  const rnd = mulberry(7);
  ctx.fillStyle = "#333";
  ctx.fillRect(0, 0, S, S);

  // --- side/front walnut veneer
  region(ctx, REG.wood, (w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#5e3b22"); g.addColorStop(0.5, "#6b4527"); g.addColorStop(1, "#4a2e1a");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 170; i++) {
      const yy = rnd() * h, ph = rnd() * 6, amp = 1 + rnd() * 6;
      ctx.strokeStyle = rnd() < 0.55 ? `rgba(28,14,6,${0.08 + rnd() * 0.16})` : `rgba(160,110,64,${0.05 + rnd() * 0.1})`;
      ctx.lineWidth = 0.6 + rnd() * 2.4;
      ctx.beginPath(); ctx.moveTo(0, yy);
      for (let x = 0; x <= w; x += 16) ctx.lineTo(x, yy + Math.sin(x * 0.012 + ph) * amp);
      ctx.stroke();
    }
    blotch(ctx, rnd, w, h, 7, "190,165,120", 0.16, 30, 80);   // sun bleach / water
    blotch(ctx, rnd, w, h, 8, "18,8,3", 0.3, 25, 70);          // grime
    // peeled veneer patches at corners
    const patches = [[w - 46, h - 36, 30, 20], [30, 26, 18, 14], [w * 0.55, h - 12, 22, 8]];
    for (const [px, py, rx, ry] of patches) {
      ctx.fillStyle = "rgba(0,0,0,0.5)"; raggedPoly(ctx, rnd, px + 3, py + 3, rx, ry, 11, 0.3); ctx.fill();
      ctx.fillStyle = "#8f7048"; raggedPoly(ctx, rnd, px, py, rx, ry, 11, 0.3); ctx.fill();
      ctx.strokeStyle = "rgba(40,20,8,0.7)"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.strokeStyle = "rgba(90,60,30,0.6)"; ctx.lineWidth = 1;
      for (let k = 0; k < 6; k++) { ctx.beginPath(); const yy = py - ry + rnd() * ry * 2; ctx.moveTo(px - rx * 0.8, yy); ctx.lineTo(px + rx * 0.8, yy + rnd() * 4 - 2); ctx.stroke(); }
    }
    // scratches
    for (let i = 0; i < 26; i++) {
      ctx.strokeStyle = `rgba(210,180,140,${0.15 + rnd() * 0.3})`; ctx.lineWidth = 0.7;
      const x = rnd() * w, y = rnd() * h, l = 20 + rnd() * 80, a = rnd() * 0.6 - 0.3;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
    }
    // soot/dust toward the bottom
    const d = ctx.createLinearGradient(0, h * 0.55, 0, h);
    d.addColorStop(0, "rgba(70,62,52,0)"); d.addColorStop(1, "rgba(70,62,52,0.4)");
    ctx.fillStyle = d; ctx.fillRect(0, 0, w, h);
    speckle(ctx, rnd, w, h, 2500, ["rgba(0,0,0,.15)", "rgba(220,190,150,.1)"], 1.8);
  });

  // --- top
  region(ctx, REG.top, (w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#6c4a2c"); g.addColorStop(1, "#5a3a20");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const yy = rnd() * h, ph = rnd() * 6;
      ctx.strokeStyle = rnd() < 0.5 ? `rgba(28,14,6,${0.08 + rnd() * 0.14})` : `rgba(170,120,70,${0.06 + rnd() * 0.1})`;
      ctx.lineWidth = 0.6 + rnd() * 2;
      ctx.beginPath(); ctx.moveTo(0, yy);
      for (let x = 0; x <= w; x += 16) ctx.lineTo(x, yy + Math.sin(x * 0.014 + ph) * 3);
      ctx.stroke();
    }
    blotch(ctx, rnd, w, h, 5, "210,185,140", 0.25, 30, 70); // sun fade
    // cup rings
    for (const [x, y] of [[150, 90], [330, 150], [400, 60]]) {
      ctx.strokeStyle = "rgba(200,175,135,0.18)"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y, 18, 0, 6.28); ctx.stroke();
      ctx.strokeStyle = "rgba(20,8,2,0.25)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, 21, 0.3, 5.5); ctx.stroke();
    }
    // burn mark
    const bg = ctx.createRadialGradient(240, 180, 0, 240, 180, 26);
    bg.addColorStop(0, "rgba(10,5,2,0.8)"); bg.addColorStop(1, "rgba(10,5,2,0)");
    ctx.fillStyle = bg; ctx.fillRect(200, 140, 80, 80);
    blotch(ctx, rnd, w, h, 8, "60,55,45", 0.28, 25, 60);
    for (let i = 0; i < 30; i++) {
      ctx.strokeStyle = `rgba(220,190,150,${0.15 + rnd() * 0.3})`; ctx.lineWidth = 0.7;
      const x = rnd() * w, y = rnd() * h, l = 20 + rnd() * 90;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y + rnd() * 10 - 5); ctx.stroke();
    }
    speckle(ctx, rnd, w, h, 2000, ["rgba(0,0,0,.18)", "rgba(220,200,160,.12)"], 1.8);
  });

  // --- back panel (design space 512x355, squeezed into 256 px)
  region(ctx, REG.back, (w, h) => {
    ctx.save();
    ctx.scale(1, h / 355);
    ctx.fillStyle = "#6b5036"; ctx.fillRect(0, 0, 512, 355);
    blotch(ctx, rnd, 512, 355, 10, "20,12,6", 0.3, 30, 70);
    blotch(ctx, rnd, 512, 355, 4, "180,150,110", 0.15, 30, 60);
    speckle(ctx, rnd, 512, 355, 3500, ["rgba(0,0,0,.2)", "rgba(210,180,140,.15)"], 1.8);
    // vent slot rows
    ctx.fillStyle = "#1a120b";
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 20; col++) {
        ctx.fillRect(60 + col * 19, 40 + row * 17, 11, 4);
      }
    }
    // large label
    ctx.fillStyle = "#c9c0a0"; ctx.fillRect(330, 232, 140, 80);
    ctx.fillStyle = "#555"; for (let i = 0; i < 8; i++) ctx.fillRect(338, 242 + i * 8, 100 + rnd() * 24, 2);
    ctx.fillStyle = "rgba(90,60,30,.4)"; ctx.fillRect(330, 232, 140, 80);
    // antenna terminal plate
    ctx.fillStyle = "#8a8a84"; ctx.fillRect(60, 232, 90, 60);
    ctx.fillStyle = "#222";
    for (const [x, y] of [[85, 250], [125, 250], [85, 274], [125, 274]]) { ctx.beginPath(); ctx.arc(x, y, 7, 0, 6.3); ctx.fill(); }
    // screws
    ctx.fillStyle = "#8a8a84";
    for (const [x, y] of [[20, 20], [492, 20], [20, 335], [492, 335], [256, 20], [256, 335]]) { ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.3); ctx.fill(); ctx.strokeStyle = "#222"; ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y); ctx.stroke(); }
    // rust streaks
    for (let i = 0; i < 6; i++) { const x = 30 + rnd() * 450; const g = ctx.createLinearGradient(x, 0, x, 120); g.addColorStop(0, "rgba(120,60,20,.45)"); g.addColorStop(1, "rgba(120,60,20,0)"); ctx.fillStyle = g; ctx.fillRect(x, 0, 8 + rnd() * 10, 140); }
    ctx.restore();
  });

  // --- screen glass: dead, dusty, cracked
  region(ctx, REG.screen, (w, h) => {
    ctx.fillStyle = "#222a26"; ctx.fillRect(0, 0, w, h);
    const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.62);
    g.addColorStop(0, "rgba(70,86,76,.55)"); g.addColorStop(1, "rgba(0,0,0,.65)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // soft window reflection
    ctx.fillStyle = "rgba(220,235,240,.11)";
    ctx.beginPath(); ctx.moveTo(30, 20); ctx.lineTo(230, 20); ctx.lineTo(120, 230); ctx.lineTo(30, 230); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(220,235,240,.07)";
    ctx.beginPath(); ctx.moveTo(250, 20); ctx.lineTo(300, 20); ctx.lineTo(190, 230); ctx.lineTo(140, 230); ctx.closePath(); ctx.fill();
    blotch(ctx, rnd, w, h, 14, "150,150,135", 0.12, 20, 70); // dust
    speckle(ctx, rnd, w, h, 1500, ["rgba(180,180,160,.18)", "rgba(0,0,0,.3)"], 1.6);
    // grime at the bottom edge
    const d = ctx.createLinearGradient(0, h * 0.7, 0, h);
    d.addColorStop(0, "rgba(70,60,45,0)"); d.addColorStop(1, "rgba(70,60,45,.5)");
    ctx.fillStyle = d; ctx.fillRect(0, 0, w, h);
    // crack from an impact
    const ix = 340, iy = 150;
    const cr = mulberry(21);
    const lines = [];
    for (let i = 0; i < 9; i++) {
      let a = (i / 9) * 6.28 + cr() * 0.5, x = ix, y = iy, len = 70 + cr() * 190;
      const pts = [[x, y]];
      for (let s = 0; s < len; s += 14) { a += (cr() - 0.5) * 0.5; x += Math.cos(a) * 14; y += Math.sin(a) * 14; pts.push([x, y]); }
      lines.push(pts);
    }
    for (const pass of [0, 1]) {
      for (const pts of lines) {
        ctx.strokeStyle = pass ? "rgba(235,245,240,.75)" : "rgba(0,0,0,.6)";
        ctx.lineWidth = pass ? 1.3 : 3;
        ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x + (pass ? 0 : 1.5), y + (pass ? 0 : 1.5)) : ctx.moveTo(x, y)); ctx.stroke();
      }
      for (const rr of [28, 62, 100]) {
        ctx.strokeStyle = pass ? "rgba(235,245,240,.5)" : "rgba(0,0,0,.45)"; ctx.lineWidth = pass ? 1 : 2.5;
        ctx.beginPath(); ctx.arc(ix, iy, rr, 0.4, 2.2); ctx.stroke();
        ctx.beginPath(); ctx.arc(ix, iy, rr + 8, 3.4, 5.0); ctx.stroke();
      }
    }
    ctx.fillStyle = "rgba(0,0,0,.85)"; raggedPoly(ctx, cr, ix, iy, 9, 7, 8, 0.4); ctx.fill();
    ctx.strokeStyle = "rgba(240,250,245,.8)"; ctx.lineWidth = 1.2; ctx.stroke();
  });

  // --- grille cloth with a tear
  region(ctx, REG.cloth, (w, h) => {
    ctx.fillStyle = "#8c7142"; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 4) {
      ctx.fillStyle = i % 8 ? "rgba(40,28,10,.35)" : "rgba(190,160,100,.25)";
      ctx.fillRect(i, 0, 2, h); ctx.fillRect(0, i, w, 2);
    }
    // fleck weave (gold thread)
    for (let i = 0; i < 40; i++) { ctx.fillStyle = "rgba(230,200,120,.4)"; ctx.fillRect(rnd() * w, rnd() * h, 14, 2); }
    blotch(ctx, rnd, w, h, 10, "30,20,8", 0.4, 20, 60);
    blotch(ctx, rnd, w, h, 4, "200,190,160", 0.2, 20, 50);
    // tear low on the left
    ctx.fillStyle = "#0b0a08";
    ctx.beginPath(); ctx.moveTo(30, 150); ctx.lineTo(60, 142); ctx.lineTo(80, 160); ctx.lineTo(112, 150); ctx.lineTo(120, 190);
    ctx.lineTo(96, 214); ctx.lineTo(104, 238); ctx.lineTo(58, 230); ctx.lineTo(40, 200); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(190,160,100,.7)"; ctx.lineWidth = 1.4;
    for (let i = 0; i < 16; i++) {
      const a = rnd() * 6.28, bx = 75 + Math.cos(a) * 36, by = 192 + Math.sin(a) * 36;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a) * (6 + rnd() * 14), by + Math.sin(a) * (6 + rnd() * 14)); ctx.stroke();
    }
    const d = ctx.createLinearGradient(0, h * 0.6, 0, h);
    d.addColorStop(0, "rgba(60,50,35,0)"); d.addColorStop(1, "rgba(60,50,35,.45)");
    ctx.fillStyle = d; ctx.fillRect(0, 0, w, h);
  });

  // --- channel dial
  region(ctx, REG.dial, (w, h) => {
    ctx.fillStyle = "#18160f"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#26231b"; ctx.beginPath(); ctx.arc(128, 128, 126, 0, 6.3); ctx.fill();
    ctx.fillStyle = "#cbbd90"; ctx.beginPath(); ctx.arc(128, 128, 112, 0, 6.3); ctx.fill();
    ctx.fillStyle = "#3a372f"; ctx.beginPath(); ctx.arc(128, 128, 52, 0, 6.3); ctx.fill();
    ctx.fillStyle = "#1b1812"; ctx.font = "bold 30px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI / 2 + (i / 12) * Math.PI * 2;
      ctx.fillText(String(i + 2), 128 + Math.cos(a) * 82, 128 + Math.sin(a) * 82);
      ctx.fillRect(128 + Math.cos(a) * 104 - 2, 128 + Math.sin(a) * 104 - 2, 4, 4);
    }
    ctx.font = "bold 14px sans-serif"; ctx.fillText("UHF", 128, 190);
    blotch(ctx, rnd, w, h, 6, "40,30,15", 0.4, 15, 40);
    speckle(ctx, rnd, w, h, 600, ["rgba(0,0,0,.35)", "rgba(255,255,255,.12)"], 2);
  });

  // --- dark bakelite plastic
  region(ctx, REG.plastic, (w, h) => {
    ctx.fillStyle = "#1d1814"; ctx.fillRect(0, 0, w, h);
    blotch(ctx, rnd, w, h, 8, "90,80,66", 0.2, 10, 40);
    speckle(ctx, rnd, w, h, 900, ["rgba(255,255,255,.1)", "rgba(0,0,0,.4)"], 2);
    for (let i = 0; i < 14; i++) { ctx.strokeStyle = "rgba(200,190,170,.25)"; ctx.lineWidth = 0.7; const x = rnd() * w, y = rnd() * h; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + rnd() * 30, y + rnd() * 8 - 4); ctx.stroke(); }
  });

  // --- worn metal
  region(ctx, REG.metal, (w, h) => {
    ctx.fillStyle = "#9a9b96"; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < h; i += 2) { ctx.fillStyle = `rgba(${rnd() < 0.5 ? "255,255,255" : "0,0,0"},${0.05 + rnd() * 0.08})`; ctx.fillRect(0, i, w, 1); }
    blotch(ctx, rnd, w, h, 10, "130,70,30", 0.55, 8, 30);
    speckle(ctx, rnd, w, h, 500, ["rgba(90,40,10,.6)", "rgba(40,40,40,.4)"], 2);
  });

  // --- darker brushed plate (trim strip)
  region(ctx, REG.plate, (w, h) => {
    ctx.fillStyle = "#b5b3a8"; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 2) { ctx.fillStyle = `rgba(0,0,0,${rnd() * 0.08})`; ctx.fillRect(i, 0, 1, h); }
    blotch(ctx, rnd, w, h, 8, "100,70,40", 0.5, 8, 30);
    speckle(ctx, rnd, w, h, 300, ["rgba(60,30,10,.6)"], 2);
  });

  // --- name badge
  region(ctx, REG.badge, (w, h) => {
    ctx.fillStyle = "#b9a468"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#24200f"; ctx.fillRect(6, 6, w - 12, h - 12);
    ctx.save(); ctx.translate(w / 2, h / 2 + 2); ctx.scale(0.44, 1);
    ctx.fillStyle = "#d8c27a"; ctx.font = "bold 62px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("ZENOLUX", 0, -2);
    ctx.restore();
    blotch(ctx, rnd, w, h, 6, "80,60,30", 0.5, 8, 24);
    speckle(ctx, rnd, w, h, 300, ["rgba(0,0,0,.5)"], 2);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- UV helpers: all UVs land inside one atlas region
function toRegion(geo, r, getUV) {
  const pad = 3;
  const u0 = (r[0] + pad) / S, du = (r[2] - 2 * pad) / S;
  const v0 = 1 - (r[1] + r[3] - pad) / S, dv = (r[3] - 2 * pad) / S;
  const p = geo.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const [u, v] = getUV(i);
    uv[i * 2] = u0 + u * du;
    uv[i * 2 + 1] = v0 + v * dv;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

function boxMap(geo, r, swap = false) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox, sz = bb.getSize(new THREE.Vector3());
  const p = geo.attributes.position, n = geo.attributes.normal;
  return toRegion(geo, r, (i) => {
    const x = (p.getX(i) - bb.min.x) / (sz.x || 1), y = (p.getY(i) - bb.min.y) / (sz.y || 1), z = (p.getZ(i) - bb.min.z) / (sz.z || 1);
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (az >= ax && az >= ay) { u = x; v = y; } else if (ax >= ay) { u = z; v = y; } else { u = x; v = z; }
    return swap ? [v, u] : [u, v];
  });
}

function nativeMap(geo, r) {
  const uv = geo.attributes.uv;
  return toRegion(geo, r, (i) => [uv.getX(i), uv.getY(i)]);
}

function discMap(geo, r, rad) {
  const p = geo.attributes.position;
  return toRegion(geo, r, (i) => [p.getX(i) / rad * 0.5 + 0.5, p.getY(i) / rad * 0.5 + 0.5]);
}

function rrect(path, cx, cy, w, h, r) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  path.moveTo(x0 + r, y0);
  path.lineTo(x1 - r, y0); path.quadraticCurveTo(x1, y0, x1, y0 + r);
  path.lineTo(x1, y1 - r); path.quadraticCurveTo(x1, y1, x1 - r, y1);
  path.lineTo(x0 + r, y1); path.quadraticCurveTo(x0, y1, x0, y1 - r);
  path.lineTo(x0, y0 + r); path.quadraticCurveTo(x0, y0, x0 + r, y0);
  return path;
}

export default function make() {
  const map = makeAtlas();
  const mats = {
    wood: new THREE.MeshStandardMaterial({ map, roughness: 0.72, metalness: 0 }),
    plastic: new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0 }),
    metal: new THREE.MeshStandardMaterial({ map, roughness: 0.45, metalness: 0.45 }),
    cloth: new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0 }),
    glass: new THREE.MeshStandardMaterial({ map, roughness: 0.12, metalness: 0.1 }),
  };
  const parts = { wood: [], plastic: [], metal: [], cloth: [], glass: [] };

  const put = (key, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(1, 1, 1));
    geo.applyMatrix4(m);
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
    parts[key].push(g);
  };
  const box = (w, h, d, r) => boxMap(new THREE.BoxGeometry(w, h, d), r);
  // cylinder pointing along +Z
  const cylZ = (rt, rb, h, seg, r) => {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg);
    g.rotateX(Math.PI / 2);
    return nativeMap(g, r);
  };

  const FZ = 0.25; // front face of the cabinet

  // ---- cabinet body (bevelled walnut shell)
  {
    const bt = 0.008, bs = 0.008, depth = 0.5 - 2 * bt;
    const sh = new THREE.Shape();
    rrect(sh, 0, 0.52, 0.92 - 2 * bs, 0.64 - 2 * bs, 0.0001);
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bt, bevelSize: bs, bevelSegments: 1, curveSegments: 1 });
    g.translate(0, 0, -depth / 2);
    boxMap(g, REG.wood);
    put("wood", g);
  }
  // ---- top slab with soft rounded lip
  {
    const bt = 0.01, bs = 0.012, th = 0.03 - 2 * bt;
    const sh = new THREE.Shape();
    rrect(sh, 0, 0, 0.97 - 2 * bs, 0.54 - 2 * bs, 0.0001);
    const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelThickness: bt, bevelSize: bs, bevelSegments: 2, curveSegments: 1 });
    g.translate(0, 0, -th / 2);
    g.rotateX(-Math.PI / 2);
    boxMap(g, REG.top);
    put("wood", g, 0, 0.855, 0);
  }
  // ---- skirt and legs
  put("wood", box(0.88, 0.05, 0.46, REG.wood), 0, 0.175, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const a = 0.12;
    const g = new THREE.CylinderGeometry(0.03, 0.017, 0.16, 6);
    boxMap(g, REG.wood, true);
    put("wood", g, sx * 0.375, 0.0813, sz * 0.175, -sz * a, 0, sx * a);
  }

  // ---- bezel around the tube
  const BX = -0.12, BY = 0.535;
  {
    const sh = rrect(new THREE.Shape(), BX, BY, 0.6 - 0.008, 0.48 - 0.008, 0.05);
    const hole = rrect(new THREE.Path(), BX, BY, 0.5 + 0.008, 0.385 + 0.008, 0.06);
    sh.holes.push(hole);
    const bt = 0.004, depth = 0.012;
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bt, bevelSize: 0.004, bevelSegments: 1, curveSegments: 3 });
    g.translate(0, 0, FZ + bt);
    boxMap(g, REG.plastic);
    put("plastic", g);
  }
  // ---- curved glass
  {
    const w = 0.53, h = 0.405;
    const g = new THREE.PlaneGeometry(w, h, 8, 6);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const nx = p.getX(i) / (w / 2), ny = p.getY(i) / (h / 2);
      p.setZ(i, FZ + 0.006 + 0.014 * (1 - nx * nx) * (1 - ny * ny));
      p.setX(i, p.getX(i) + BX); p.setY(i, p.getY(i) + BY);
    }
    g.computeVertexNormals();
    nativeMap(g, REG.screen);
    put("glass", g);
  }
  // ---- trim strip and name badge under the screen
  put("metal", boxMap(new THREE.BoxGeometry(0.5, 0.008, 0.005), REG.plate), BX, 0.283, FZ + 0.0025);
  put("metal", box(0.16, 0.034, 0.006, REG.badge), BX, 0.243, FZ + 0.003);

  // ---- control panel
  const CX = 0.315;
  put("plastic", box(0.17, 0.155, 0.012, REG.plastic), CX, 0.695, FZ + 0.006);
  {
    const g = new THREE.CylinderGeometry(0.058, 0.058, 0.004, 14);
    g.rotateX(Math.PI / 2);
    discMap(g, REG.dial, 0.058);
    put("plastic", g, CX, 0.715, FZ + 0.014);
  }
  put("plastic", cylZ(0.024, 0.03, 0.024, 10, REG.plastic), CX, 0.715, FZ + 0.028);
  put("metal", box(0.005, 0.02, 0.004, REG.metal), CX + 0.004, 0.727, FZ + 0.041, 0, 0, -0.5);
  // small knobs: left, right, and one snapped off in the middle
  put("plastic", cylZ(0.012, 0.016, 0.02, 8, REG.plastic), CX - 0.045, 0.635, FZ + 0.022);
  put("plastic", cylZ(0.012, 0.016, 0.02, 8, REG.plastic), CX + 0.048, 0.635, FZ + 0.022);
  put("metal", box(0.003, 0.012, 0.003, REG.metal), CX - 0.045, 0.641, FZ + 0.033);
  put("metal", box(0.003, 0.012, 0.003, REG.metal), CX + 0.048, 0.641, FZ + 0.033, 0, 0, 0.6);
  put("metal", cylZ(0.0055, 0.0055, 0.012, 5, REG.metal), CX + 0.002, 0.635, FZ + 0.018);

  // ---- speaker grille
  const GY = 0.43;
  put("cloth", box(0.17, 0.26, 0.006, REG.cloth), CX, GY, FZ + 0.003);
  put("wood", box(0.012, 0.272, 0.014, REG.wood), CX - 0.091, GY, FZ + 0.007);
  put("wood", box(0.012, 0.272, 0.014, REG.wood), CX + 0.091, GY, FZ + 0.007);
  put("wood", box(0.19, 0.012, 0.014, REG.wood), CX, GY + 0.136, FZ + 0.007);
  put("wood", box(0.19, 0.012, 0.014, REG.wood), CX, GY - 0.136, FZ + 0.007);
  put("wood", box(0.17, 0.01, 0.01, REG.wood), CX, GY + 0.045, FZ + 0.005);
  put("wood", box(0.17, 0.01, 0.01, REG.wood), CX, GY - 0.045, FZ + 0.005);

  // ---- back panel
  put("wood", box(0.84, 0.58, 0.012, REG.back), 0, 0.52, -0.252);
  put("plastic", box(0.1, 0.03, 0.04, REG.plastic), 0.28, 0.30, -0.275);

  // ---- rabbit ear antenna on a dome base
  {
    const bx = 0.2, bz = -0.08, by = 0.87;
    const g = new THREE.CylinderGeometry(0.035, 0.055, 0.03, 8);
    boxMap(g, REG.plastic);
    put("plastic", g, bx, by + 0.015, bz);
    const rod = (len, from, tilt, splay) => {
      const g2 = new THREE.CylinderGeometry(0.004, 0.0045, len, 5);
      g2.translate(0, len / 2, 0);
      nativeMap(g2, REG.metal);
      put("metal", g2, from.x, from.y, from.z, splay, 0, tilt);
      return new THREE.Vector3(from.x - Math.sin(tilt) * len, from.y + Math.cos(tilt) * len * Math.cos(splay), from.z + Math.sin(splay) * len * 0);
    };
    const start = new THREE.Vector3(bx, by + 0.03, bz);
    rod(0.42, start.clone().add(new THREE.Vector3(0.012, 0, 0)), -0.62, 0.08);
    const mid = rod(0.22, start.clone().add(new THREE.Vector3(-0.012, 0, 0)), 0.5, 0.08);
    rod(0.18, mid, 1.45, 0.08); // bent over
  }

  // ---- power cord on the floor with a plug
  {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.28, 0.30, -0.29), new THREE.Vector3(0.30, 0.25, -0.36), new THREE.Vector3(0.34, 0.1, -0.42),
      new THREE.Vector3(0.28, 0.007, -0.5), new THREE.Vector3(0.14, 0.007, -0.55), new THREE.Vector3(0.0, 0.007, -0.5),
    ]);
    const g = new THREE.TubeGeometry(curve, 10, 0.007, 4, false);
    nativeMap(g, REG.plastic);
    put("plastic", g);
    put("plastic", box(0.03, 0.014, 0.04, REG.plastic), -0.015, 0.007, -0.49, 0, 0.25, 0);
    put("metal", box(0.004, 0.003, 0.02, REG.metal), -0.026, 0.007, -0.46, 0, 0.25, 0);
    put("metal", box(0.004, 0.003, 0.02, REG.metal), -0.006, 0.007, -0.455, 0, 0.25, 0);
  }

  // ---- merge per material
  const group = new THREE.Group();
  group.name = "crt-console-tv";
  for (const key of Object.keys(parts)) {
    if (!parts[key].length) continue;
    const merged = mergeGeometries(parts[key], false);
    const mesh = new THREE.Mesh(merged, mats[key]);
    mesh.name = key;
    group.add(mesh);
  }
  return group;
}
