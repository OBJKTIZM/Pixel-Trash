import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Worn teddy bear, sitting, about 0.35 m tall. Front faces +Z, origin on the ground under the middle.
// One 1024 canvas holds every fabric part; each part is a sphere mapped into its own cell.

const S = 1024;
const PAD = 3;
// cells: [x, y, w, h] in canvas pixels
const CELLS = {
  head: [0, 0, 768, 384],
  body: [0, 384, 768, 384],
  armA: [768, 0, 256, 192],
  armB: [768, 192, 256, 192],
  legA: [768, 384, 256, 192],
  legB: [768, 576, 256, 192],
  earA: [0, 768, 192, 96],
  earB: [192, 768, 192, 96],
  snout: [384, 768, 256, 112],
};

function rng(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

// ---------- geometry helpers ----------

function remapUV(g, cell) {
  const [cx, cy, cw, ch] = cell;
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    const px = cx + PAD + u * (cw - 2 * PAD);
    const py = cy + PAD + (1 - v) * (ch - 2 * PAD);
    uv.setXY(i, px / S, 1 - py / S);
  }
  uv.needsUpdate = true;
}

// A sphere turned into an ellipsoid part.
//  pole "y": pole up, seam turned to the back, the front of the part is at u = 0.5
//  pole "z": pole points along +Z (sole, paw tip, inner ear)
function part({ r, seg, cell, pole = "y", q, p, m }) {
  const g = new THREE.SphereGeometry(1, seg[0], seg[1]);
  if (pole === "z") g.rotateX(Math.PI / 2);
  else g.rotateY(-Math.PI / 2);
  g.scale(r[0], r[1], r[2]);
  if (q) g.applyQuaternion(q);
  g.translate(p[0], p[1], p[2]);
  if (m) g.applyMatrix4(m);
  if (cell) remapUV(g, cell);
  return g;
}

function dirQ(dir) {
  return new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(...dir).normalize()
  );
}

// point on an ellipsoid from a direction on the unit sphere
function onEllipsoid(c, r, d, k = 1) {
  const v = new THREE.Vector3(...d).normalize();
  return {
    pos: [c[0] + r[0] * v.x * k, c[1] + r[1] * v.y * k, c[2] + r[2] * v.z * k],
    normal: new THREE.Vector3(v.x / r[0], v.y / r[1], v.z / r[2]).normalize(),
    dir: v,
  };
}

// canvas position (inside a pole-up cell) of a final-frame direction
function cellPos(cell, d) {
  const [, , cw, ch] = cell;
  const v = new THREE.Vector3(...d).normalize();
  const phi = Math.atan2(-v.x, -v.z);
  const u = ((phi / (Math.PI * 2)) % 1 + 1) % 1;
  const th = Math.acos(v.y);
  return [PAD + u * (cw - 2 * PAD), PAD + (th / Math.PI) * (ch - 2 * PAD)];
}

// ---------- painting helpers ----------

const THREAD = "#3a281a";

function stitchLine(ctx, x1, y1, x2, y2, o = {}) {
  const dash = o.dash || 7;
  const gap = o.gap || 5;
  ctx.save();
  ctx.lineCap = "round";
  ctx.setLineDash([dash, gap]);
  ctx.strokeStyle = "rgba(235,215,180,0.28)";
  ctx.lineWidth = (o.width || 2) + 1;
  ctx.beginPath();
  ctx.moveTo(x1, y1 + 1.5);
  ctx.lineTo(x2, y2 + 1.5);
  ctx.stroke();
  ctx.strokeStyle = o.color || THREAD;
  ctx.lineWidth = o.width || 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

// cross stitches over the vertical seam where the cell wraps around
function seamEdges(ctx, w, h, y0 = 0, y1 = h) {
  ctx.save();
  ctx.strokeStyle = THREAD;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  for (let y = y0 + 6; y < y1 - 4; y += 9) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(8, y + 1);
    ctx.moveTo(w - 8, y + 1);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

function vGrad(ctx, w, h, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  for (const [t, c] of stops) g.addColorStop(t, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function blotch(ctx, x, y, rx, ry, color, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, color.replace("A", a));
  g.addColorStop(0.6, color.replace("A", a * 0.5));
  g.addColorStop(1, color.replace("A", 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// rain runs: long dark streaks fading downward
function streaks(ctx, w, h, n, r, y0 = 0, y1 = 0.5) {
  for (let i = 0; i < n; i++) {
    const x = r() * w;
    const y = (y0 + r() * (y1 - y0)) * h;
    const len = (0.15 + r() * 0.35) * h;
    const wd = 2 + r() * 7;
    const g = ctx.createLinearGradient(0, y, 0, y + len);
    const a = 0.1 + r() * 0.16;
    g.addColorStop(0, `rgba(55,40,26,${a})`);
    g.addColorStop(0.7, `rgba(55,40,26,${a * 0.7})`);
    g.addColorStop(1, "rgba(55,40,26,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, wd, len);
  }
}

function mildew(ctx, w, h, n, r, y0, y1) {
  for (let i = 0; i < n; i++) {
    const rad = 10 + r() * 28;
    blotch(ctx, r() * w, (y0 + r() * (y1 - y0)) * h, rad, rad * 0.8, "rgba(98,108,82,A)", 0.16 + r() * 0.16);
  }
}

// rubbed-through fur: pale, flat, with the weave showing
function bald(ctx, x, y, rx, ry, r) {
  blotch(ctx, x, y, rx, ry, "rgba(206,186,148,A)", 0.7);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.8, ry * 0.8, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = "rgba(120,92,62,0.22)";
  ctx.lineWidth = 1;
  for (let i = -rx; i < rx; i += 3) {
    ctx.beginPath();
    ctx.moveTo(x + i, y - ry);
    ctx.lineTo(x + i, y + ry);
    ctx.stroke();
  }
  for (let j = -ry; j < ry; j += 3) {
    ctx.beginPath();
    ctx.moveTo(x - rx, y + j);
    ctx.lineTo(x + rx, y + j);
    ctx.stroke();
  }
  ctx.restore();
}

function tuft(ctx, x, y, s, r) {
  ctx.save();
  ctx.fillStyle = "#2a1c12";
  ctx.beginPath();
  ctx.ellipse(x, y, s * 1.5, s * 0.5, 0.15, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 9; i++) {
    const a = r() * Math.PI * 2;
    const d = r() * s * 1.1;
    const rad = s * (0.35 + r() * 0.35);
    ctx.fillStyle = r() < 0.5 ? "#d9d3c1" : "#b9b29c";
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d * 0.6, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function cellDo(ctx, name, fn) {
  const [cx, cy, cw, ch] = CELLS[name];
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx, cy, cw, ch);
  ctx.clip();
  ctx.translate(cx, cy);
  fn(cw, ch);
  ctx.restore();
}

// ---------- the canvas ----------

function paintTexture() {
  const c = makeCanvas(S, S);
  const ctx = c.getContext("2d");
  const r = rng(11);

  // faded honey fur
  ctx.fillStyle = "#a07850";
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 90000; i++) {
    const x = r() * S;
    const y = r() * S;
    const len = 3 + r() * 6;
    const a = Math.PI / 2 + (r() - 0.5) * 1.4;
    const light = r() < 0.5;
    ctx.strokeStyle = light
      ? `rgba(228,196,146,${0.05 + r() * 0.12})`
      : `rgba(66,42,24,${0.06 + r() * 0.14})`;
    ctx.lineWidth = 1 + r() * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }

  // head: pole up, front at x = w/2, back seam at the cell edges
  cellDo(ctx, "head", (w, h) => {
    vGrad(ctx, w, h, [
      [0, "rgba(226,206,164,0.42)"],
      [0.3, "rgba(226,206,164,0)"],
      [0.62, "rgba(48,36,26,0)"],
      [1, "rgba(48,36,26,0.62)"],
    ]);
    streaks(ctx, w, h, 22, r, 0.02, 0.45);
    mildew(ctx, w, h, 7, r, 0.4, 0.95);
    bald(ctx, w * 0.5 + 40, h * 0.17, 38, 18, r);
    // centre seam from the crown down the face
    stitchLine(ctx, w * 0.5, 6, w * 0.5, h * 0.8, { dash: 8, gap: 5 });
    seamEdges(ctx, w, h, 8, h - 6);

    // eyes
    const eyeR = cellPos(CELLS.head, [-0.42, 0.22, 0.88]);
    const eyeL = cellPos(CELLS.head, [0.42, 0.22, 0.88]);
    for (const [ex, ey] of [eyeR, eyeL]) {
      blotch(ctx, ex, ey, 24, 21, "rgba(40,28,18,A)", 0.5);
    }
    // thread ring round the button eye
    ctx.strokeStyle = THREAD;
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      ctx.beginPath();
      ctx.moveTo(eyeR[0] + Math.cos(a) * 11, eyeR[1] + Math.sin(a) * 11);
      ctx.lineTo(eyeR[0] + Math.cos(a) * 19, eyeR[1] + Math.sin(a) * 18);
      ctx.stroke();
    }
    // the other eye is gone: a dark hole, snapped thread ends, a crooked X
    ctx.fillStyle = "#24170e";
    ctx.beginPath();
    ctx.ellipse(eyeL[0], eyeL[1], 9, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#cdb88f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(eyeL[0] - 12, eyeL[1] - 11);
    ctx.lineTo(eyeL[0] + 9, eyeL[1] + 13);
    ctx.moveTo(eyeL[0] + 11, eyeL[1] - 9);
    ctx.lineTo(eyeL[0] - 7, eyeL[1] + 14);
    ctx.stroke();
    ctx.strokeStyle = THREAD;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(eyeL[0] + 9, eyeL[1] + 13);
    ctx.quadraticCurveTo(eyeL[0] + 22, eyeL[1] + 30, eyeL[0] + 10, eyeL[1] + 46);
    ctx.stroke();
  });

  // body: ribbon at the neck, sewn patch on the belly, dirt where it sits
  cellDo(ctx, "body", (w, h) => {
    vGrad(ctx, w, h, [
      [0, "rgba(226,206,164,0.4)"],
      [0.25, "rgba(226,206,164,0)"],
      [0.5, "rgba(48,36,26,0)"],
      [0.82, "rgba(44,33,24,0.5)"],
      [1, "rgba(34,26,19,0.85)"],
    ]);
    streaks(ctx, w, h, 20, r, 0.05, 0.6);
    mildew(ctx, w, h, 9, r, 0.45, 1);
    seamEdges(ctx, w, h, 8, h - 6);

    // ribbon, faded red, with a limp bow in front
    const ry0 = h * 0.2;
    const rh = h * 0.075;
    ctx.fillStyle = "#8c3a30";
    ctx.fillRect(0, ry0, w, rh);
    ctx.fillStyle = "rgba(210,150,130,0.25)";
    ctx.fillRect(0, ry0 + 2, w, 3);
    ctx.fillStyle = "rgba(40,20,14,0.3)";
    ctx.fillRect(0, ry0 + rh - 4, w, 4);
    for (let x = 0; x < w; x += 3) {
      ctx.fillStyle = `rgba(60,24,18,${r() * 0.2})`;
      ctx.fillRect(x, ry0, 1, rh);
    }
    const bx = w * 0.5;
    const by = ry0 + rh * 0.5;
    ctx.fillStyle = "#7d3229";
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx - 40, by - 34, bx - 54, by + 4);
    ctx.quadraticCurveTo(bx - 40, by + 34, bx, by);
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + 40, by - 34, bx + 54, by + 4);
    ctx.quadraticCurveTo(bx + 40, by + 34, bx, by);
    ctx.fill();
    ctx.fillStyle = "#6a281f";
    ctx.beginPath();
    ctx.ellipse(bx, by, 9, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7d3229";
    ctx.beginPath();
    ctx.moveTo(bx - 4, by + 8);
    ctx.lineTo(bx - 18, by + 52);
    ctx.lineTo(bx - 4, by + 46);
    ctx.lineTo(bx + 4, by + 56);
    ctx.lineTo(bx + 2, by + 8);
    ctx.fill();
    ctx.strokeStyle = "rgba(40,20,14,0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx - 40, by - 6);
    ctx.quadraticCurveTo(bx - 24, by - 10, bx - 6, by);
    ctx.stroke();
    // water stain running down from the ribbon
    const g = ctx.createLinearGradient(0, by + 10, 0, by + 120);
    g.addColorStop(0, "rgba(100,30,22,0.35)");
    g.addColorStop(1, "rgba(100,30,22,0)");
    ctx.fillStyle = g;
    ctx.fillRect(bx - 14, by + 8, 10, 110);

    // patch on the belly: a different, paler cloth, sewn on crooked
    ctx.save();
    ctx.translate(w * 0.5 + 8, h * 0.56);
    ctx.rotate(-0.07);
    ctx.fillStyle = "#b7a47a";
    ctx.fillRect(-52, -46, 104, 92);
    ctx.strokeStyle = "rgba(110,90,60,0.35)";
    ctx.lineWidth = 2;
    for (let i = -46; i < 48; i += 8) {
      ctx.beginPath();
      ctx.moveTo(-52, i);
      ctx.lineTo(52, i);
      ctx.stroke();
    }
    for (let i = -52; i < 54; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i, -46);
      ctx.lineTo(i, 46);
      ctx.stroke();
    }
    // a faded invented print: a little star
    ctx.fillStyle = "rgba(150,70,48,0.8)";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? 24 : 10;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr + 2);
    }
    ctx.closePath();
    ctx.fill();
    blotch(ctx, -20, 20, 40, 30, "rgba(60,45,30,A)", 0.3);
    stitchLine(ctx, -52, -46, 52, -46, { dash: 6, gap: 4 });
    stitchLine(ctx, 52, -46, 50, 46, { dash: 6, gap: 5 });
    stitchLine(ctx, 50, 46, -52, 44, { dash: 6, gap: 4 });
    // left side thread has come loose
    stitchLine(ctx, -52, 44, -52, -20, { dash: 6, gap: 12 });
    ctx.restore();
  });

  // arms: pole is the paw tip, down is x = w/4
  function arm(name, torn) {
    cellDo(ctx, name, (w, h) => {
      vGrad(ctx, w, h, [
        [0, "rgba(40,30,22,0.4)"],
        [0.3, "rgba(48,36,26,0.12)"],
        [1, "rgba(48,36,26,0.2)"],
      ]);
      streaks(ctx, w, h, 6, r, 0.3, 0.7);
      mildew(ctx, w, h, 3, r, 0.4, 0.9);
      // paw pad
      ctx.fillStyle = "#7a5d42";
      ctx.fillRect(0, 0, w, h * 0.17);
      ctx.fillStyle = "rgba(35,26,18,0.45)";
      ctx.fillRect(0, 0, w, h * 0.09);
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = `rgba(210,185,150,${r() * 0.2})`;
        ctx.fillRect(r() * w, r() * h * 0.17, 2 + r() * 3, 1);
      }
      stitchLine(ctx, 0, h * 0.17, w, h * 0.17, { dash: 6, gap: 4 });
      seamEdges(ctx, w, h, h * 0.18, h - 4);
      if (torn) {
        // seam burst along the arm, stuffing coming out
        ctx.fillStyle = "rgba(30,20,12,0.7)";
        tuft(ctx, w * 0.75, h * 0.52, 15, r);
        stitchLine(ctx, w * 0.75 - 10, h * 0.28, w * 0.75 - 6, h * 0.45, { dash: 5, gap: 5 });
        stitchLine(ctx, w * 0.75 - 4, h * 0.6, w * 0.75, h * 0.8, { dash: 5, gap: 5 });
      } else {
        bald(ctx, w * 0.25, h * 0.34, 34, 20, r);
      }
    });
  }
  arm("armA", false);
  arm("armB", true);

  // legs: pole is the sole (faces forward), down is x = w/4
  function leg(name) {
    cellDo(ctx, name, (w, h) => {
      vGrad(ctx, w, h, [
        [0, "rgba(30,22,16,0.55)"],
        [0.4, "rgba(40,30,22,0.25)"],
        [1, "rgba(40,30,22,0.3)"],
      ]);
      // ground side is dirtier
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, "rgba(30,22,16,0.1)");
      g.addColorStop(0.25, "rgba(34,24,16,0.55)");
      g.addColorStop(0.5, "rgba(34,24,16,0.05)");
      g.addColorStop(0.75, "rgba(226,206,164,0.14)");
      g.addColorStop(1, "rgba(30,22,16,0.1)");
      ctx.fillStyle = g;
      ctx.fillRect(0, h * 0.25, w, h * 0.75);
      streaks(ctx, w, h, 5, r, 0.35, 0.8);
      mildew(ctx, w, h, 4, r, 0.35, 0.9);
      // sole: rougher, darker felt, scuffed through at the ball and heel
      ctx.fillStyle = "#72563f";
      ctx.fillRect(0, 0, w, h * 0.3);
      for (let i = 0; i < 400; i++) {
        ctx.fillStyle = r() < 0.5 ? `rgba(30,20,12,${r() * 0.3})` : `rgba(200,175,140,${r() * 0.18})`;
        ctx.fillRect(r() * w, r() * h * 0.3, 3 + r() * 5, 1);
      }
      blotch(ctx, w * 0.25, h * 0.14, 50, 14, "rgba(24,16,10,A)", 0.5);
      blotch(ctx, w * 0.75, h * 0.1, 40, 12, "rgba(190,165,128,A)", 0.4);
      stitchLine(ctx, 0, h * 0.3, w, h * 0.3, { dash: 6, gap: 4 });
      seamEdges(ctx, w, h, h * 0.32, h - 4);
    });
  }
  leg("legA");
  leg("legB");

  // ears: front half (top) is the inner ear, rim stitched at the middle
  function ear(name, bitten) {
    cellDo(ctx, name, (w, h) => {
      vGrad(ctx, w, h, [
        [0, "rgba(40,30,22,0)"],
        [1, "rgba(40,30,22,0.25)"],
      ]);
      ctx.fillStyle = "#8d6650";
      ctx.fillRect(0, 0, w, h * 0.5);
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = r() < 0.5 ? `rgba(30,18,12,${r() * 0.25})` : `rgba(220,180,150,${r() * 0.2})`;
        ctx.fillRect(r() * w, r() * h * 0.5, 2 + r() * 3, 1);
      }
      blotch(ctx, w * 0.5, h * 0.06, 50, 14, "rgba(226,206,164,A)", 0.25);
      stitchLine(ctx, 0, h * 0.5, w, h * 0.5, { dash: 6, gap: 4 });
      seamEdges(ctx, w, h, h * 0.52, h - 3);
      if (bitten) {
        // chewed rim with a bit of stuffing showing
        tuft(ctx, w * 0.3, h * 0.5, 7, r);
        blotch(ctx, w * 0.3, h * 0.4, 20, 14, "rgba(30,20,12,A)", 0.5);
      }
    });
  }
  ear("earA", false);
  ear("earB", true);

  // snout: lighter muzzle, mouth stitched below the nose (down is x = w/4)
  cellDo(ctx, "snout", (w, h) => {
    ctx.fillStyle = "#b99c70";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      ctx.strokeStyle = r() < 0.5 ? `rgba(236,214,170,${r() * 0.25})` : `rgba(80,56,34,${r() * 0.25})`;
      ctx.lineWidth = 1;
      const x = r() * w;
      const y = r() * h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (r() - 0.5) * 3, y + 3 + r() * 4);
      ctx.stroke();
    }
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "rgba(34,24,16,0.12)");
    g.addColorStop(0.25, "rgba(34,24,16,0.5)");
    g.addColorStop(0.5, "rgba(34,24,16,0.05)");
    g.addColorStop(1, "rgba(34,24,16,0.12)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    blotch(ctx, w * 0.25, h * 0.3, 60, 30, "rgba(60,44,28,A)", 0.3);
    seamEdges(ctx, w, h, h * 0.5, h - 3);
    const mx = w * 0.25;
    ctx.strokeStyle = "#2c1d12";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(mx, h * 0.12);
    ctx.lineTo(mx, h * 0.3);
    ctx.moveTo(mx, h * 0.3);
    ctx.quadraticCurveTo(mx - 6, h * 0.42, mx - 20, h * 0.4);
    ctx.moveTo(mx, h * 0.3);
    ctx.quadraticCurveTo(mx + 6, h * 0.42, mx + 20, h * 0.4);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// ---------- the bear ----------

export default function make() {
  const group = new THREE.Group();
  group.name = "teddy bear";

  const tex = paintTexture();
  const fabric = new THREE.MeshStandardMaterial({
    map: tex,
    bumpMap: tex,
    bumpScale: 0.6,
    roughness: 0.96,
    metalness: 0,
  });
  const hard = new THREE.MeshStandardMaterial({ color: 0x2a1a0e, roughness: 0.28, metalness: 0.05 });
  const nose = new THREE.MeshStandardMaterial({ color: 0x1b1612, roughness: 0.55, metalness: 0 });

  // head turned and drooping a little, pivoting at the neck
  const pivot = new THREE.Vector3(0, 0.19, 0);
  const headM = new THREE.Matrix4()
    .makeTranslation(pivot.x, pivot.y, pivot.z)
    .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.13, -0.16, 0.11, "YXZ")))
    .multiply(new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z));

  const HC = [0, 0.262, 0];
  const HR = [0.095, 0.082, 0.087];

  const geos = [];

  // body and head
  geos.push(part({ r: [0.094, 0.115, 0.086], seg: [12, 7], cell: CELLS.body, p: [0, 0.115, 0] }));
  geos.push(part({ r: HR, seg: [14, 8], cell: CELLS.head, p: HC, m: headM }));

  // snout (pole forward = tip), a little low on the face
  geos.push(
    part({ r: [0.042, 0.034, 0.042], seg: [8, 5], cell: CELLS.snout, pole: "z", p: [0, 0.238, 0.088], m: headM })
  );

  // ears, on top corners of the head
  for (const [side, cell] of [
    [-1, CELLS.earA],
    [1, CELLS.earB],
  ]) {
    const e = onEllipsoid(HC, HR, [side * 0.66, 0.74, 0.02], 1.0);
    const q = dirQ([side * 0.55, 0.5, 0.66]);
    geos.push(part({ r: [0.032, 0.032, 0.02], seg: [8, 3], cell, pole: "z", q, p: e.pos, m: headM }));
  }

  // legs, sitting with soles to the front
  for (const [side, cell] of [
    [-1, CELLS.legA],
    [1, CELLS.legB],
  ]) {
    const q = dirQ([side * 0.3, 0.06, 1]);
    geos.push(part({ r: [0.047, 0.045, 0.082], seg: [8, 4], cell, pole: "z", q, p: [side * 0.072, 0.045, 0.082] }));
  }

  // arms: the bear's right hangs down, the left reaches out
  {
    const sh = [-0.088, 0.17, 0.015];
    const d = new THREE.Vector3(-0.28, -0.62, 0.74).normalize();
    geos.push(
      part({
        r: [0.036, 0.036, 0.074],
        seg: [8, 4],
        cell: CELLS.armA,
        pole: "z",
        q: dirQ([d.x, d.y, d.z]),
        p: [sh[0] + d.x * 0.056, sh[1] + d.y * 0.056, sh[2] + d.z * 0.056],
      })
    );
  }
  {
    const sh = [0.088, 0.17, 0.015];
    const d = new THREE.Vector3(0.62, -0.12, 0.78).normalize();
    geos.push(
      part({
        r: [0.036, 0.036, 0.074],
        seg: [8, 4],
        cell: CELLS.armB,
        pole: "z",
        q: dirQ([d.x, d.y, d.z]),
        p: [sh[0] + d.x * 0.056, sh[1] + d.y * 0.056, sh[2] + d.z * 0.056],
      })
    );
  }

  const fabricMesh = new THREE.Mesh(mergeGeometries(geos), fabric);
  fabricMesh.name = "fabric";
  group.add(fabricMesh);

  // nose, on the tip of the snout
  const noseGeo = part({
    r: [0.0165, 0.0115, 0.0115],
    seg: [8, 3],
    p: [0, 0.2465, 0.1255],
    m: headM,
  });
  const noseMesh = new THREE.Mesh(noseGeo, nose);
  noseMesh.name = "nose";
  group.add(noseMesh);

  // the one glass button eye the bear still has (its right)
  {
    const e = onEllipsoid(HC, HR, [-0.42, 0.22, 0.88], 0.985);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), e.normal);
    const eye = part({ r: [0.0095, 0.0095, 0.0065], seg: [8, 3], q, p: e.pos, m: headM });
    const eyeMesh = new THREE.Mesh(eye, hard);
    eyeMesh.name = "button eye";
    group.add(eyeMesh);
  }

  return group;
}
