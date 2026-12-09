import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Gas mask, found junk. Real metres. Chin rests on the ground, face +Z.
// One 512 px atlas, 2 materials (rubber/metal/webbing, and glass) sharing it.

const S = 512;
// atlas rects in canvas pixels: x, y, w, h
const R = {
  rubber: [0, 0, 256, 256],
  canSide: [256, 0, 256, 128],
  canCap: [256, 128, 128, 128],
  metal: [384, 128, 128, 128],
  strap: [0, 256, 256, 128],
  glassL: [0, 384, 128, 128],
  glassR: [128, 384, 128, 128],
};

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function drawAtlas() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const r = rng(7);
  g.fillStyle = "#222";
  g.fillRect(0, 0, S, S);

  const speckle = (rect, n, cols, size) => {
    const [x, y, w, h] = rect;
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[(r() * cols.length) | 0];
      const s = 1 + r() * size;
      g.fillRect(x + r() * w, y + r() * h, s, s);
    }
  };

  // ---- rubber (face piece): sphere uv, v up = canvas top
  {
    const [x, y, w, h] = R.rubber;
    g.fillStyle = "#33352b";
    g.fillRect(x, y, w, h);
    // lighter worn crown (top), dusty chin (bottom)
    let gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, "rgba(120,118,98,0.35)");
    gr.addColorStop(0.45, "rgba(0,0,0,0)");
    gr.addColorStop(1, "rgba(150,135,105,0.45)");
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
    speckle(R.rubber, 3000, ["#3e4033", "#2b2c23", "#4a4a3b", "#26271f"], 1.5);
    // grime streaks running down
    for (let i = 0; i < 30; i++) {
      const sx = x + r() * w, sy = y + r() * h * 0.6;
      g.fillStyle = `rgba(20,18,12,${0.15 + r() * 0.2})`;
      g.fillRect(sx, sy, 1 + r() * 3, 20 + r() * 70);
    }
    // dry-rot cracks
    g.strokeStyle = "rgba(160,150,125,0.55)";
    g.lineWidth = 1;
    for (let i = 0; i < 14; i++) {
      let cx = x + r() * w, cy = y + r() * h;
      g.beginPath();
      g.moveTo(cx, cy);
      for (let k = 0; k < 5; k++) {
        cx += (r() - 0.5) * 18;
        cy += (r() - 0.3) * 14;
        g.lineTo(cx, cy);
      }
      g.stroke();
    }
  }

  // ---- canister side: v top = front end
  {
    const [x, y, w, h] = R.canSide;
    g.fillStyle = "#586240";
    g.fillRect(x, y, w, h);
    speckle(R.canSide, 1500, ["#6a7450", "#434b30", "#7a7a55"], 3);
    // pale ID band near the front, dark band at the rear
    g.fillStyle = "#b9a86a";
    g.fillRect(x, y + 14, w, 18);
    g.fillStyle = "#2f3524";
    g.fillRect(x, y + 36, w, 6);
    g.fillRect(x, y + 104, w, 8);
    // stencilled code repeating around
    g.fillStyle = "#2a2a1c";
    g.font = "bold 13px monospace";
    for (let i = 0; i < 4; i++) g.fillText("NF-7", x + 8 + i * 64, y + 28);
    // rust bloom and chipped paint
    for (let i = 0; i < 60; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(140,70,25,0.7)" : "rgba(95,50,22,0.7)";
      const px = x + r() * w;
      const py = y + 60 + r() * 68;
      g.fillRect(px, py, 2 + r() * 8, 2 + r() * 6);
    }
    for (let i = 0; i < 18; i++) {
      g.fillStyle = "rgba(120,110,100,0.8)";
      g.fillRect(x + r() * w, y + r() * h, 2 + r() * 3, 1 + r() * 3);
    }
    for (let i = 0; i < 12; i++) {
      g.fillStyle = "rgba(120,60,20,0.45)";
      g.fillRect(x + r() * w, y + 40 + r() * 20, 1 + r() * 2, 20 + r() * 40);
    }
  }

  // ---- canister front cap: inscribed circle
  {
    const [x, y, w, h] = R.canCap;
    const cx = x + w / 2, cy = y + h / 2;
    g.fillStyle = "#3a3f2c";
    g.fillRect(x, y, w, h);
    g.fillStyle = "#4b5236";
    g.beginPath(); g.arc(cx, cy, w * 0.47, 0, 7); g.fill();
    g.fillStyle = "#1f2118";
    g.beginPath(); g.arc(cx, cy, w * 0.36, 0, 7); g.fill();
    // perforated grille
    g.fillStyle = "#6e6f5a";
    for (let gy = -4; gy <= 4; gy++)
      for (let gx = -4; gx <= 4; gx++) {
        const px = cx + gx * 8, py = cy + gy * 8;
        if (Math.hypot(gx, gy) < 4.3) { g.beginPath(); g.arc(px, py, 2.1, 0, 7); g.fill(); }
      }
    // centre boss with rust
    g.fillStyle = "#8a7a58";
    g.beginPath(); g.arc(cx, cy, 9, 0, 7); g.fill();
    g.fillStyle = "rgba(130,65,25,0.6)";
    g.beginPath(); g.arc(cx + 22, cy + 18, 14, 0, 7); g.fill();
    g.beginPath(); g.arc(cx - 28, cy - 24, 8, 0, 7); g.fill();
  }

  // ---- metal (rims, neck, buckles)
  {
    const [x, y, w, h] = R.metal;
    g.fillStyle = "#5a5851";
    g.fillRect(x, y, w, h);
    speckle(R.metal, 700, ["#706e66", "#4b4a44", "#3a3935"], 2);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(135,68,28,0.75)" : "rgba(90,46,22,0.75)";
      g.fillRect(x + r() * w, y + r() * h, 3 + r() * 10, 3 + r() * 8);
    }
  }

  // ---- webbing
  {
    const [x, y, w, h] = R.strap;
    g.fillStyle = "#4e4a38";
    g.fillRect(x, y, w, h);
    for (let i = 0; i < w; i += 3) {
      g.fillStyle = i % 6 ? "rgba(30,28,20,0.35)" : "rgba(120,115,90,0.25)";
      g.fillRect(x + i, y, 1, h);
    }
    speckle(R.strap, 1200, ["#2d2a20", "#6b6650", "#3a3629"], 3);
    // centre stitch line and dirt
    g.fillStyle = "rgba(210,200,160,0.5)";
    for (let i = 0; i < w; i += 8) g.fillRect(x + i, y + h / 2, 4, 1);
    g.fillStyle = "rgba(25,20,10,0.35)";
    g.fillRect(x, y + h - 30, w, 30);
  }

  // ---- glass (circle inscribed in each rect)
  const glass = (rect, cracked) => {
    const [x, y, w, h] = rect;
    const cx = x + w / 2, cy = y + h / 2;
    g.fillStyle = "#101614";
    g.fillRect(x, y, w, h);
    const rg = g.createRadialGradient(cx - 14, cy - 16, 4, cx, cy, w * 0.5);
    rg.addColorStop(0, "#4f6c68");
    rg.addColorStop(0.6, "#243735");
    rg.addColorStop(1, "#111c1b");
    g.fillStyle = rg;
    g.beginPath(); g.arc(cx, cy, w * 0.5, 0, 7); g.fill();
    // dust film and scratches
    g.fillStyle = "rgba(170,165,140,0.18)";
    g.beginPath(); g.arc(cx, cy, w * 0.5, 0, 7); g.fill();
    g.strokeStyle = "rgba(220,225,220,0.35)";
    g.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      const sx = cx + (r() - 0.5) * 70, sy = cy + (r() - 0.5) * 70;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (r() - 0.5) * 40, sy + (r() - 0.5) * 30); g.stroke();
    }
    // glare arc
    g.strokeStyle = "rgba(235,245,240,0.55)";
    g.lineWidth = 5;
    g.beginPath(); g.arc(cx, cy, w * 0.33, 3.5, 4.4); g.stroke();
    if (cracked) {
      g.strokeStyle = "rgba(235,240,235,0.85)";
      g.lineWidth = 2;
      const o = [cx + 8, cy - 6];
      for (let i = 0; i < 6; i++) {
        const a = -0.4 + i * 1.05 + r() * 0.3;
        let px = o[0], py = o[1];
        g.beginPath(); g.moveTo(px, py);
        for (let k = 0; k < 3; k++) {
          px += Math.cos(a + (r() - 0.5) * 0.6) * (14 + r() * 12);
          py += Math.sin(a + (r() - 0.5) * 0.6) * (14 + r() * 12);
          g.lineTo(px, py);
        }
        g.stroke();
      }
      g.fillStyle = "rgba(0,0,0,0.6)";
      g.beginPath(); g.arc(o[0], o[1], 3, 0, 7); g.fill();
    }
  };
  glass(R.glassL, false);
  glass(R.glassR, true);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// remap a geometry's uv into an atlas rect (pixels, canvas coords)
function toRect(geo, rect) {
  const [x, y, w, h] = rect;
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (x + uv.getX(i) * w) / S, 1 - (y + h) / S + (uv.getY(i) * h) / S);
  }
  return geo;
}

// keep only one draw group of a cylinder: 0 side, 1 top cap, 2 bottom cap
function group(geo, idx) {
  const g = geo.groups[idx];
  const ni = Array.from(geo.index.array).slice(g.start, g.start + g.count);
  geo.setIndex(ni);
  geo.clearGroups();
  return geo;
}

export default function make() {
  const tex = drawAtlas();
  const main = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.05, side: THREE.DoubleSide });
  const glassMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.18, metalness: 0.1 });
  const mainParts = [];
  const glassParts = [];

  // ---- face piece: open-backed pear-shaped cup, narrow chin
  {
    const geo = new THREE.SphereGeometry(1, 8, 6, 0, Math.PI);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (y < 0) x *= 1 + 0.3 * y;
      if (y < 0) z *= 1 + 0.12 * y; // chin falls away
      p.setXYZ(i, x * 0.095, y * 0.125 + 0.125, z * 0.11);
    }
    geo.computeVertexNormals();
    mainParts.push(toRect(geo, R.rubber));
  }

  // ---- eye lenses: conical housing + glass cap
  for (const s of [-1, 1]) {
    const mk = () => {
      const g = new THREE.CylinderGeometry(0.03, 0.039, 0.036, 8, 1, false);
      g.rotateX(Math.PI / 2);
      g.rotateX(-0.2);
      g.rotateY(s * 0.4);
      g.translate(s * 0.042, 0.168, 0.087);
      return g;
    };
    mainParts.push(toRect(group(mk(), 0), R.metal));
    glassParts.push(toRect(group(mk(), 1), s < 0 ? R.glassL : R.glassR));
  }

  // ---- filter canister (front, low)
  {
    const cy = 0.062;
    const neck = new THREE.CylinderGeometry(0.03, 0.04, 0.04, 8, 1, true);
    neck.rotateX(Math.PI / 2);
    neck.translate(0, cy, 0.095);
    mainParts.push(toRect(neck, R.metal));

    const body = new THREE.CylinderGeometry(0.04, 0.04, 0.065, 10, 1, false);
    body.rotateX(Math.PI / 2);
    body.translate(0, cy, 0.1475);
    const bodyCap = body.clone();
    mainParts.push(toRect(group(body, 0), R.canSide));
    mainParts.push(toRect(group(bodyCap, 1), R.canCap));

    const cap = new THREE.CylinderGeometry(0.031, 0.034, 0.022, 8, 1, false);
    cap.rotateX(Math.PI / 2);
    cap.translate(0, cy, 0.191);
    const capTop = cap.clone();
    mainParts.push(toRect(group(cap, 0), R.metal));
    mainParts.push(toRect(group(capTop, 1), R.canCap));
  }

  // ---- strap tabs, straps, head pad
  const box = (w, h, d, from, to) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (to) {
      const m = new THREE.Object3D();
      m.position.copy(from).add(to).multiplyScalar(0.5);
      m.lookAt(to);
      m.updateMatrix();
      g.applyMatrix4(m.matrix);
    } else {
      g.translate(from.x, from.y, from.z);
    }
    return g;
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  for (const s of [-1, 1]) {
    mainParts.push(toRect(box(0.016, 0.03, 0.022, V(s * 0.092, 0.125, -0.012)), R.metal));
  }
  // left strap: out from the tab, over the ground, ends in a buckle
  {
    const a = V(-0.094, 0.122, -0.01), b = V(-0.15, 0.004, -0.1), c = V(-0.09, 0.004, -0.2);
    mainParts.push(toRect(box(0.028, 0.005, a.distanceTo(b), a, b), R.strap));
    mainParts.push(toRect(box(0.028, 0.005, b.distanceTo(c), b, c), R.strap));
    mainParts.push(toRect(box(0.036, 0.008, 0.016, c.clone().add(V(0.006, 0, -0.01))), R.metal));
  }
  // right strap snapped short: drops from the tab, then lies out on the ground
  {
    const a = V(0.094, 0.122, -0.01), b = V(0.125, 0.004, -0.04), c = V(0.2, 0.004, -0.02);
    mainParts.push(toRect(box(0.028, 0.005, a.distanceTo(b), a, b), R.strap));
    mainParts.push(toRect(box(0.028, 0.005, b.distanceTo(c), b, c), R.strap));
  }

  const grp = new THREE.Group();
  const mA = new THREE.Mesh(mergeGeometries(mainParts), main);
  const mB = new THREE.Mesh(mergeGeometries(glassParts), glassMat);
  grp.add(mA, mB);
  return grp;
}
