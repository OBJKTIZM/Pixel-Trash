import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// A sun-faded, filthy teddy bear, sitting. About 0.43 m tall.
// One texture atlas (1024 px, 4 x 4 cells of 256 px), one material, one mesh.

const CELL = 256, N = 4, W = CELL * N;
const C = { body: 0, head: 1, arm: 2, leg: 3, snout: 4, pad: 5, nose: 6, eye: 7, stuff: 9, ribbon: 10, innerEar: 11, ear: 12 };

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

// uv of a unit-sphere direction on THREE.SphereGeometry, as pixels inside a cell
function sphPx(d) {
  const v = new THREE.Vector3(...d).normalize();
  const phi = Math.atan2(v.z, -v.x);
  const u = (phi < 0 ? phi + Math.PI * 2 : phi) / (Math.PI * 2);
  const vv = 1 - Math.acos(v.y) / Math.PI;
  return [u * CELL, (1 - vv) * CELL];
}

function drawAtlas() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = W;
  const g = cv.getContext("2d");
  const R = rng(1234);
  const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

  const cell = (i, fn) => {
    g.save();
    g.translate((i % N) * CELL, Math.floor(i / N) * CELL);
    g.beginPath();
    g.rect(0, 0, CELL, CELL);
    g.clip();
    fn();
    g.restore();
  };
  // horizontally wrapping drawing so the sphere seam does not show
  const wrap = (x, f) => { f(x); if (x < 40) f(x + CELL); if (x > CELL - 40) f(x - CELL); };

  const fur = (base, o = {}) => {
    g.fillStyle = rgb(base);
    g.fillRect(0, 0, CELL, CELL);
    // soft large mottling
    for (let i = 0; i < 40; i++) {
      const x = R() * CELL, y = R() * CELL, r = 20 + R() * 40;
      const k = (R() - 0.5) * 36;
      wrap(x, (xx) => {
        const gr = g.createRadialGradient(xx, y, 0, xx, y, r);
        gr.addColorStop(0, rgb([base[0] + k, base[1] + k, base[2] + k * 0.8], 0.5));
        gr.addColorStop(1, rgb([base[0] + k, base[1] + k, base[2] + k * 0.8], 0));
        g.fillStyle = gr;
        g.fillRect(xx - r, y - r, r * 2, r * 2);
      });
    }
    // sun-bleached top
    const sun = g.createLinearGradient(0, 0, 0, CELL * 0.5);
    sun.addColorStop(0, "rgba(215,190,150,0.35)");
    sun.addColorStop(1, "rgba(215,190,150,0)");
    g.fillStyle = sun;
    g.fillRect(0, 0, CELL, CELL);
    // fur strokes
    g.lineCap = "round";
    for (let i = 0; i < 2600; i++) {
      const x = R() * CELL, y = R() * CELL;
      const l = 5 + R() * 8, a = Math.PI / 2 + (R() - 0.5) * 0.9;
      const k = (R() - 0.45) * 60;
      g.strokeStyle = rgb([base[0] + k, base[1] + k * 0.9, base[2] + k * 0.7], 0.55);
      g.lineWidth = 1 + R() * 1.2;
      wrap(x, (xx) => {
        g.beginPath();
        g.moveTo(xx, y);
        g.lineTo(xx + Math.cos(a) * l, y + Math.sin(a) * l);
        g.stroke();
      });
    }
    // dirt: darker toward the ground
    const dirt = g.createLinearGradient(0, CELL, 0, CELL * 0.3);
    dirt.addColorStop(0, rgb([40, 30, 22], o.dirt ?? 0.6));
    dirt.addColorStop(1, rgb([40, 30, 22], 0));
    g.fillStyle = dirt;
    g.fillRect(0, 0, CELL, CELL);
    // stains and mould
    for (let i = 0; i < (o.stains ?? 9); i++) {
      const x = R() * CELL, y = R() * CELL, r = 8 + R() * 22;
      const mould = R() < 0.35;
      const col = mould ? [74, 86, 52] : [58, 40, 26];
      wrap(x, (xx) => {
        const gr = g.createRadialGradient(xx, y, 0, xx, y, r);
        gr.addColorStop(0, rgb(col, 0.38));
        gr.addColorStop(0.75, rgb(col, 0.22));
        gr.addColorStop(1, rgb(col, 0));
        g.fillStyle = gr;
        g.fillRect(xx - r, y - r, r * 2, r * 2);
      });
    }
  };

  const FUR = [162, 114, 72];

  // --- body: seam down the back, hip patch, rip on the belly
  cell(C.body, () => {
    fur(FUR, { dirt: 0.7, stains: 12 });
    // back seam, coarse stitching
    g.strokeStyle = "rgba(35,24,16,0.8)";
    g.lineWidth = 1.6;
    for (let y = 30; y < 230; y += 9) {
      g.beginPath(); g.moveTo(191, y); g.lineTo(194, y + 5); g.moveTo(197, y); g.lineTo(194, y + 5); g.stroke();
    }
    // patch on the hip
    const [px, py] = sphPx([-0.42, -0.3, 0.86]);
    g.save();
    g.translate(px, py); g.rotate(-0.25);
    g.fillStyle = "rgb(70,86,104)"; g.fillRect(-14, -17, 28, 34);
    g.strokeStyle = "rgba(150,170,190,0.35)"; g.lineWidth = 2;
    for (let i = -14; i <= 14; i += 7) { g.beginPath(); g.moveTo(i, -17); g.lineTo(i, 17); g.stroke(); }
    for (let j = -17; j <= 17; j += 8) { g.beginPath(); g.moveTo(-14, j); g.lineTo(14, j); g.stroke(); }
    g.strokeStyle = "rgb(230,225,205)"; g.lineWidth = 1.5; g.setLineDash([4, 3]);
    g.strokeRect(-12, -15, 24, 30);
    g.setLineDash([]);
    g.restore();
    // the rip, with a dark gape and torn fur lips
    const [rx, ry] = sphPx([0.35, 0.1, 0.93]);
    g.save(); g.translate(rx, ry); g.rotate(0.35);
    g.fillStyle = "rgb(24,16,12)";
    g.beginPath(); g.moveTo(0, -20); g.lineTo(7, -8); g.lineTo(5, 2); g.lineTo(8, 14); g.lineTo(0, 22); g.lineTo(-6, 10); g.lineTo(-4, -2); g.lineTo(-7, -10); g.closePath(); g.fill();
    g.strokeStyle = "rgba(20,12,8,0.7)"; g.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const yy = -18 + i * 7; g.beginPath(); g.moveTo(-8, yy); g.lineTo(-13, yy + 3); g.moveTo(8, yy + 2); g.lineTo(13, yy + 5); g.stroke(); }
    g.restore();
  });

  // --- head: one eye gone, X-stitched socket
  cell(C.head, () => {
    fur([166, 118, 76], { dirt: 0.35, stains: 7 });
    const [ex, ey] = sphPx([-0.435, 0.3, 0.85]);
    g.fillStyle = "rgba(30,20,14,0.55)";
    g.beginPath(); g.ellipse(ex, ey, 9, 11, 0, 0, 7); g.fill();
    g.strokeStyle = "rgb(18,14,12)"; g.lineWidth = 2.6; g.lineCap = "round";
    g.beginPath(); g.moveTo(ex - 8, ey - 9); g.lineTo(ex + 8, ey + 9); g.moveTo(ex + 8, ey - 9); g.lineTo(ex - 8, ey + 9); g.stroke();
    g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(ex + 8, ey + 9); g.lineTo(ex + 14, ey + 18); g.moveTo(ex - 8, ey - 9); g.lineTo(ex - 13, ey - 16); g.stroke();
    // tear tracks of grime under it
    const gr = g.createLinearGradient(0, ey + 8, 0, ey + 46);
    gr.addColorStop(0, "rgba(40,28,20,0.45)"); gr.addColorStop(1, "rgba(40,28,20,0)");
    g.fillStyle = gr; g.fillRect(ex - 5, ey + 8, 9, 40);
  });

  cell(C.arm, () => {
    fur(FUR, { dirt: 0.55, stains: 8 });
    // worn-through, bald paw: pale fabric with weave
    const grd = g.createLinearGradient(0, CELL, 0, CELL * 0.6);
    grd.addColorStop(0, "rgba(176,156,126,1)");
    grd.addColorStop(0.6, "rgba(176,156,126,0.75)");
    grd.addColorStop(1, "rgba(176,156,126,0)");
    g.fillStyle = grd; g.fillRect(0, CELL * 0.55, CELL, CELL * 0.45);
    g.strokeStyle = "rgba(90,74,56,0.35)"; g.lineWidth = 1;
    for (let y = CELL * 0.78; y < CELL; y += 3) { g.beginPath(); g.moveTo(0, y); g.lineTo(CELL, y); g.stroke(); }
    const dirt = g.createLinearGradient(0, CELL, 0, CELL * 0.75);
    dirt.addColorStop(0, "rgba(45,34,26,0.55)"); dirt.addColorStop(1, "rgba(45,34,26,0)");
    g.fillStyle = dirt; g.fillRect(0, 0, CELL, CELL);
  });

  cell(C.leg, () => { fur([156, 108, 68], { dirt: 0.8, stains: 12 }); });

  cell(C.snout, () => {
    fur([196, 160, 112], { dirt: 0.4, stains: 5 });
    // mouth: a line from the nose and a worn, uneven smile
    const mx = 64; // front of snout, u = 0.25
    g.strokeStyle = "rgb(36,26,20)"; g.lineWidth = 2.6; g.lineCap = "round";
    g.beginPath();
    g.moveTo(mx, 108); g.lineTo(mx, 138);
    g.moveTo(mx, 138); g.quadraticCurveTo(mx - 10, 152, mx - 26, 140);
    g.moveTo(mx, 138); g.quadraticCurveTo(mx + 10, 152, mx + 27, 142);
    g.stroke();
    // grimy chin
    const gr = g.createLinearGradient(0, 130, 0, 256);
    gr.addColorStop(0, "rgba(40,30,22,0)"); gr.addColorStop(1, "rgba(40,30,22,0.55)");
    g.fillStyle = gr; g.fillRect(0, 130, CELL, 126);
  });

  cell(C.pad, () => {
    g.fillStyle = "rgb(196,170,136)";
    g.fillRect(0, 0, CELL, CELL);
    for (let i = 0; i < 700; i++) {
      const k = (R() - 0.5) * 40;
      g.fillStyle = `rgba(${140 + k},${118 + k},${90 + k},0.6)`;
      g.fillRect(R() * CELL, R() * CELL, 3, 2);
    }
    g.fillStyle = "rgb(92,70,54)";
    g.beginPath(); g.ellipse(128, 160, 62, 56, 0, 0, 7); g.fill();
    for (const [x, y] of [[62, 70], [128, 50], [194, 70]]) { g.beginPath(); g.ellipse(x, y, 24, 28, 0, 0, 7); g.fill(); }
    g.strokeStyle = "rgba(30,22,16,0.8)"; g.lineWidth = 2; g.setLineDash([6, 4]);
    g.beginPath(); g.ellipse(128, 160, 62, 56, 0, 0, 7); g.stroke();
    g.setLineDash([]);
    const dirt = g.createRadialGradient(128, 128, 30, 128, 128, 140);
    dirt.addColorStop(0, "rgba(35,26,18,0)"); dirt.addColorStop(1, "rgba(35,26,18,0.3)");
    g.fillStyle = dirt; g.fillRect(0, 0, CELL, CELL);
  });

  cell(C.nose, () => {
    g.fillStyle = "rgb(30,24,22)"; g.fillRect(0, 0, CELL, CELL);
    for (let i = 0; i < 20; i++) {
      g.fillStyle = `rgba(90,80,72,${0.15 + R() * 0.3})`;
      g.beginPath(); g.ellipse(R() * CELL, 80 + R() * 120, 14 + R() * 20, 4 + R() * 6, 0, 0, 7); g.fill();
    }
    // sheen highlight, nose faces +Z -> u 0.25
    g.fillStyle = "rgba(180,170,160,0.5)"; g.beginPath(); g.ellipse(70, 90, 18, 10, -0.3, 0, 7); g.fill();
  });

  cell(C.eye, () => {
    g.fillStyle = "rgb(12,10,10)"; g.fillRect(0, 0, CELL, CELL);
    g.fillStyle = "rgba(220,215,205,0.9)"; g.beginPath(); g.ellipse(70, 100, 9, 6, -0.4, 0, 7); g.fill();
    g.fillStyle = "rgba(255,255,255,0.4)"; g.beginPath(); g.ellipse(86, 112, 3, 2, 0, 0, 7); g.fill();
  });

  cell(C.stuff, () => {
    g.fillStyle = "rgb(206,194,164)"; g.fillRect(0, 0, CELL, CELL);
    for (let i = 0; i < 600; i++) {
      const k = (R() - 0.5) * 60;
      g.strokeStyle = `rgba(${210 + k},${200 + k},${176 + k},0.8)`; g.lineWidth = 1.5;
      const x = R() * CELL, y = R() * CELL, a = R() * 6.28;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); g.stroke();
    }
    const gr = g.createLinearGradient(0, 0, 0, CELL);
    gr.addColorStop(0, "rgba(90,70,50,0)"); gr.addColorStop(1, "rgba(90,70,50,0.45)");
    g.fillStyle = gr; g.fillRect(0, 0, CELL, CELL);
  });

  cell(C.ribbon, () => {
    g.fillStyle = "rgb(142,52,46)"; g.fillRect(0, 0, CELL, CELL);
    g.fillStyle = "rgba(205,150,130,0.25)";
    for (let y = 0; y < CELL; y += 6) g.fillRect(0, y, CELL, 2);
    for (let i = 0; i < 14; i++) {
      const x = R() * CELL, y = R() * CELL, r = 10 + R() * 24;
      g.fillStyle = `rgba(50,34,24,${0.15 + R() * 0.25})`;
      g.beginPath(); g.ellipse(x, y, r, r * 0.7, 0, 0, 7); g.fill();
    }
  });

  cell(C.innerEar, () => {
    g.fillStyle = "rgb(188,150,120)"; g.fillRect(0, 0, CELL, CELL);
    for (let i = 0; i < 900; i++) {
      const k = (R() - 0.5) * 50;
      g.fillStyle = `rgba(${188 + k},${150 + k},${120 + k},0.7)`;
      g.fillRect(R() * CELL, R() * CELL, 3, 2);
    }
    const dirt = g.createRadialGradient(128, 128, 40, 128, 128, 140);
    dirt.addColorStop(0, "rgba(40,28,20,0)"); dirt.addColorStop(1, "rgba(40,28,20,0.6)");
    g.fillStyle = dirt; g.fillRect(0, 0, CELL, CELL);
  });

  cell(C.ear, () => { fur([150, 104, 66], { dirt: 0.5, stains: 8 }); });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const parts = [];
  const M = (p, r = [0, 0, 0], s = [1, 1, 1], order = "XYZ") =>
    new THREE.Matrix4().compose(
      new THREE.Vector3(...p),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], order)),
      new THREE.Vector3(...s)
    );

  // add a geometry into the atlas cell, transformed; lumpy = relative vertex wobble
  const add = (geo, cell, mat, lumpy = 0, flat = false) => {
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      if (lumpy) {
        v.fromBufferAttribute(pos, i);
        const n = Math.sin(v.x * 17.1 + v.y * 11.3) * Math.sin(v.z * 13.7 + v.x * 5.1);
        v.multiplyScalar(1 + lumpy * n);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      const col = cell % N, row = Math.floor(cell / N), ins = 0.012;
      const uu = (col + ins + uv.getX(i) * (1 - 2 * ins)) / N;
      const vv = 1 - (row + 1 - (ins + uv.getY(i) * (1 - 2 * ins))) / N;
      if (flat) uv.setXY(i, (col + 0.5) / N, 1 - (row + 0.5) / N);
      else uv.setXY(i, uu, vv);
    }
    geo.applyMatrix4(mat);
    for (const k of Object.keys(geo.attributes)) if (!["position", "normal", "uv"].includes(k)) geo.deleteAttribute(k);
    parts.push(geo);
  };
  const ball = (w, h) => new THREE.SphereGeometry(1, w, h);

  // ---- body (sitting, a little slumped forward)
  add(ball(12, 8), C.body, M([0, 0.172, -0.012], [0.12, 0, 0], [0.142, 0.166, 0.128]), 0.03);
  // tail
  add(ball(7, 4), C.body, M([0, 0.075, -0.125], [0, 0, 0], [0.036, 0.034, 0.034]), 0.04);

  // ---- legs, out in front, toes up and splayed
  for (const s of [1, -1]) {
    const fm = M([s * 0.103, 0.066, 0.118], [-0.3, s * 0.32, 0], [0.064, 0.06, 0.105], "YXZ");
    // M applies scale first; build with unit then scale, so make the foot frame without scale for pads
    add(ball(10, 6), C.leg, fm, 0.035);
    const frame = M([s * 0.103, 0.066, 0.118], [-0.3, s * 0.32, 0], [1, 1, 1], "YXZ");
    // sole pad: a flat disc on the toe end of the foot
    add(new THREE.CircleGeometry(1, 10), C.pad, frame.clone().multiply(M([0, 0, 0.105 * 0.89], [0, 0, 0], [0.037, 0.034, 1])));
  }

  // ---- arms: right one in the lap, left one flopped out
  const arm = (sx, rotX, rotZ) => {
    const sh = new THREE.Vector3(sx * 0.13, 0.285, 0.02);
    const rot = new THREE.Euler(rotX, 0, rotZ, "XYZ");
    const down = new THREE.Vector3(0, -0.078, 0).applyEuler(rot);
    const c = sh.clone().add(down);
    add(ball(8, 6), C.arm, M([c.x, c.y, c.z], [rotX, 0, rotZ], [0.048, 0.092, 0.047]), 0.04);
  };
  arm(1, -0.85, 0.28);
  arm(-1, -0.2, -0.75);

  // ---- head (tilted and turned a little), with parts in its frame
  const H = (p, r = [0, 0, 0], s = [1, 1, 1]) => M([0, 0.4, 0.03], [0.07, -0.12, 0.15]).multiply(M(p, r, s));
  add(ball(12, 8), C.head, H([0, 0, 0], [0, 0, 0], [0.115, 0.1, 0.1]), 0.025);
  // snout and nose
  add(ball(10, 6), C.snout, H([0, -0.03, 0.082], [0.1, 0, 0], [0.052, 0.042, 0.052]), 0.02);
  add(ball(8, 4), C.nose, H([0, -0.014, 0.131], [0.15, 0, 0], [0.021, 0.015, 0.015]), 0.03);
  // eyes: one glass bead, the other gone (stitched in the texture)
  add(ball(8, 5), C.eye, H([0.05, 0.03, 0.082], [0, 0, 0], [0.0145, 0.0145, 0.012]));
  // ears: right whole, left chewed down and stuffing poking out
  add(ball(8, 4), C.ear, H([0.075, 0.07, -0.002], [0, 0.55, 0], [0.046, 0.046, 0.023]), 0.02);
  add(new THREE.CircleGeometry(1, 8), C.innerEar, H([0.075, 0.07, -0.002], [0, 0.55, 0], [1, 1, 1]).multiply(M([0, 0, 0.0185], [0, 0, 0], [0.029, 0.029, 1])));
  add(ball(8, 4), C.ear, H([-0.085, 0.064, -0.002], [0.1, -0.3, 0.45], [0.045, 0.038, 0.022]), 0.04);
  add(new THREE.CircleGeometry(1, 8), C.innerEar, H([-0.085, 0.064, -0.002], [0.1, -0.3, 0.45], [1, 1, 1]).multiply(M([0, 0, 0.0165], [0, 0, 0], [0.022, 0.018, 1])));
  add(new THREE.IcosahedronGeometry(1, 0), C.stuff, H([-0.1, 0.093, 0.006], [0.3, 0.5, 0.2], [0.016, 0.014, 0.012]), 0.15, true);

  // ---- ribbon collar and a droopy bow (faded red)
  const COL = (p, r = [0, 0, 0], s = [1, 1, 1]) => M([0, 0.318, 0.03], [0.07, -0.12, 0.12]).multiply(M(p, r, s));
  add(new THREE.CylinderGeometry(0.076, 0.088, 0.03, 12, 1, true), C.ribbon, COL([0, 0, 0]));
  add(ball(6, 3), C.ribbon, COL([0.028, -0.004, 0.092], [0, 0, 0.35], [0.03, 0.018, 0.01]));
  add(ball(6, 3), C.ribbon, COL([-0.026, -0.008, 0.092], [0, 0, -0.5], [0.028, 0.017, 0.01]));
  add(new THREE.BoxGeometry(0.013, 0.013, 0.012), C.ribbon, COL([0.0, -0.006, 0.096], [0, 0, 0.4]));
  add(new THREE.BoxGeometry(0.01, 0.04, 0.004), C.ribbon, COL([0.006, -0.03, 0.091], [0, 0, 0.2]));
  add(new THREE.BoxGeometry(0.01, 0.03, 0.004), C.ribbon, COL([-0.008, -0.026, 0.092], [0, 0, -0.35]));

  // ---- stuffing out of the belly rip
  const d = new THREE.Vector3(0.35, 0.1, 0.93).normalize();
  const b = new THREE.Vector3(0.142 * d.x, 0.172 + 0.166 * d.y, -0.012 + 0.128 * d.z);
  for (const [dx, dy, dz, r, ro] of [[0.0, 0.0, 0.0, 0.024, 0.2], [0.012, 0.022, -0.004, 0.019, 1.0], [-0.012, -0.014, 0.001, 0.017, 2.1]]) {
    add(new THREE.IcosahedronGeometry(1, 0), C.stuff, M([b.x + dx, b.y + dy, b.z + dz + 0.004], [ro, ro * 0.7, 0], [r * 1.15, r, r * 0.85]), 0.18, true);
  }

  const geo = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)), false);
  geo.computeBoundingBox();
  const mat = new THREE.MeshStandardMaterial({ map: drawAtlas(), roughness: 0.95, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "teddy-bear";
  mesh.position.y = -geo.boundingBox.min.y;
  const group = new THREE.Group();
  group.name = "teddy-bear";
  group.add(mesh);
  return group;
}
