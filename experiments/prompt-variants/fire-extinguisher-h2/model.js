import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Fire extinguisher, found junk. Real size in metres, about 0.51 m tall, body 0.15 m across.
// One 1024 px texture atlas: body wrap on the left, small flat regions for other parts on the right.
const S = 1024;
const REG = {
  body: [0, 0, 512, 1024],
  red: [520, 0, 256, 256],
  steel: [520, 264, 240, 128],
  rubber: [784, 0, 232, 128],
  gauge: [768, 136, 256, 256],
  brass: [520, 400, 240, 64],
};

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

// Body wrap: 512 px around 0.471 m, 1024 px over 0.41 m up the body (y 0.03 to 0.44).
const BODY_Y0 = 0.03, BODY_H = 0.41;
const bodyY = (y) => 1024 - ((y - BODY_Y0) / BODY_H) * 1024;

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const r = rng(77);
  const YS = 2.3; // text and shapes drawn through this y stretch look square on the body

  const clip = (reg, fn) => {
    g.save();
    g.beginPath();
    g.rect(reg[0], reg[1], reg[2], reg[3]);
    g.clip();
    fn();
    g.restore();
  };
  const at = (x, y, fn) => {
    g.save();
    g.translate(x, y);
    g.scale(1, YS);
    fn();
    g.restore();
  };
  const speckle = (reg, n, cols, size) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[(r() * cols.length) | 0];
      const s = 1 + r() * size;
      g.fillRect(reg[0] + r() * reg[2], reg[1] + r() * reg[3], s, s);
    }
  };
  const blot = (x, y, rx, ry, col, wrap) => {
    const xs = wrap ? [x - 512, x, x + 512] : [x];
    for (const xx of xs) {
      g.fillStyle = col;
      g.beginPath();
      g.ellipse(xx, y, rx, ry, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
  };

  // ---- body wrap ----
  clip(REG.body, () => {
    const grd = g.createLinearGradient(0, 0, 0, 1024);
    grd.addColorStop(0, "#8f2a22");
    grd.addColorStop(0.45, "#ab2b20");
    grd.addColorStop(1, "#7a2a1e");
    g.fillStyle = grd;
    g.fillRect(0, 0, 512, 1024);
    speckle(REG.body, 9000, ["rgba(0,0,0,0.07)", "rgba(255,200,170,0.05)", "rgba(60,20,10,0.10)"], 3);
    // grime streaks running down
    for (let i = 0; i < 70; i++) {
      const x = r() * 512, y0 = r() * 900, len = 60 + r() * 260;
      g.strokeStyle = `rgba(35,22,14,${0.05 + r() * 0.12})`;
      g.lineWidth = 1 + r() * 5;
      g.beginPath();
      g.moveTo(x, y0);
      g.lineTo(x + (r() - 0.5) * 6, y0 + len);
      g.stroke();
    }
    for (let i = 0; i < 16; i++) blot(r() * 512, r() * 1024, 20 + r() * 50, 30 + r() * 90, "rgba(30,20,12,0.10)", true);

    // neck band (dark metal) and shoulder shade
    g.fillStyle = "#454644";
    g.fillRect(0, 0, 512, 36);
    g.fillStyle = "rgba(255,255,255,0.12)";
    g.fillRect(0, 6, 512, 3);
    const sh = g.createLinearGradient(0, 36, 0, 150);
    sh.addColorStop(0, "rgba(0,0,0,0.35)");
    sh.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = sh;
    g.fillRect(0, 36, 512, 114);
    // rolled seam line near the base
    g.fillStyle = "rgba(0,0,0,0.30)";
    g.fillRect(0, bodyY(0.062), 512, 4);

    // ---- label on the front (u = 0.5, x = 256) ----
    const lx = 176, lw = 160, ly = 270, lh = 540;
    g.fillStyle = "#d8cfb6";
    g.fillRect(lx, ly, lw, lh);
    g.fillStyle = "#1c1c1c";
    g.fillRect(lx, ly, lw, 82);
    at(256, ly + 58, () => {
      g.fillStyle = "#e6dcc0";
      g.font = "bold 27px sans-serif";
      g.textAlign = "center";
      g.fillText("PYROSTOP", 0, 0);
    });
    at(256, ly + 108, () => {
      g.fillStyle = "#222";
      g.font = "bold 12px sans-serif";
      g.textAlign = "center";
      g.fillText("DRY CHEMICAL", 0, 0);
      g.fillText("FIRE EXTINGUISHER", 0, 16);
    });
    // flame pictogram
    at(256, ly + 232, () => {
      g.fillStyle = "#c8481b";
      g.beginPath();
      g.moveTo(0, -34);
      g.bezierCurveTo(24, -10, 26, 14, 0, 24);
      g.bezierCurveTo(-26, 14, -22, -6, -8, -16);
      g.bezierCurveTo(-8, -4, -3, -2, 0, -34);
      g.fill();
      g.fillStyle = "#e9a42c";
      g.beginPath();
      g.moveTo(0, -4);
      g.bezierCurveTo(11, 6, 10, 18, 0, 22);
      g.bezierCurveTo(-10, 18, -9, 8, 0, -4);
      g.fill();
    });
    // class squares: A triangle (green), B square (red), C circle (blue)
    const cy = (ly + 338) / YS;
    [-46, 0, 46].forEach((dx, i) => {
      at(256 + dx, 0, () => {
        g.fillStyle = ["#2c7a3a", "#a82a24", "#2457a0"][i];
        if (i === 0) {
          g.beginPath();
          g.moveTo(0, cy - 20);
          g.lineTo(20, cy + 18);
          g.lineTo(-20, cy + 18);
          g.fill();
        } else if (i === 1) g.fillRect(-18, cy - 18, 36, 36);
        else {
          g.beginPath();
          g.arc(0, cy, 19, 0, 7);
          g.fill();
        }
        g.fillStyle = "#f0e8d0";
        g.font = "bold 17px sans-serif";
        g.textAlign = "center";
        g.fillText("ABC"[i], 0, cy + 6 + (i === 0 ? 6 : 0));
      });
    });
    // instruction steps as bars with big numbers
    for (let k = 0; k < 4; k++) {
      const yy = ly + 410 + k * 33;
      at(lx + 18, yy, () => {
        g.fillStyle = "#1c1c1c";
        g.beginPath();
        g.arc(0, 0, 8, 0, 7);
        g.fill();
        g.fillStyle = "#e6dcc0";
        g.font = "bold 11px sans-serif";
        g.textAlign = "center";
        g.fillText(String(k + 1), 0, 4);
        g.fillStyle = "#3a3a38";
        g.fillRect(14, -5, 70 + (k % 2) * 16, 3);
        g.fillRect(14, 2, 54 + ((k + 1) % 2) * 22, 3);
      });
    }
    g.fillStyle = "#1c1c1c";
    g.fillRect(lx, ly + lh - 20, lw, 20);

    // label damage: faded, stained, torn corner and rust bleed
    const fade = g.createLinearGradient(lx, ly, lx + lw, ly + lh);
    fade.addColorStop(0, "rgba(120,80,40,0.05)");
    fade.addColorStop(1, "rgba(80,50,25,0.45)");
    g.fillStyle = fade;
    g.fillRect(lx, ly, lw, lh);
    g.fillStyle = "#8c2a1f";
    g.beginPath();
    g.moveTo(lx + lw + 4, ly + lh - 150);
    g.lineTo(lx + lw - 36, ly + lh - 120);
    g.lineTo(lx + lw - 20, ly + lh - 70);
    g.lineTo(lx + lw - 70, ly + lh - 40);
    g.lineTo(lx + lw - 50, ly + lh + 6);
    g.lineTo(lx + lw + 4, ly + lh + 6);
    g.fill();
    for (let i = 0; i < 9; i++) {
      g.strokeStyle = `rgba(250,240,220,${0.25 + r() * 0.3})`;
      g.lineWidth = 1 + r() * 1.5;
      const x = lx + r() * lw, y = ly + r() * lh;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (r() - 0.5) * 70, y + (r() - 0.3) * 120);
      g.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const x = lx + 10 + r() * (lw - 20);
      const rg = g.createLinearGradient(0, ly + lh * 0.4, 0, ly + lh);
      rg.addColorStop(0, "rgba(120,60,20,0)");
      rg.addColorStop(1, "rgba(120,60,20,0.5)");
      g.strokeStyle = rg;
      g.lineWidth = 3 + r() * 5;
      g.beginPath();
      g.moveTo(x, ly + lh * 0.4);
      g.lineTo(x + (r() - 0.5) * 8, ly + lh);
      g.stroke();
    }

    // back of the body: a stamped data plate and a service tag
    g.fillStyle = "#8a8a84";
    g.fillRect(24, 430, 70, 150);
    g.fillStyle = "#333";
    for (let i = 0; i < 9; i++) g.fillRect(32, 442 + i * 14, 30 + (i % 3) * 14, 4);
    g.fillStyle = "#d6c27a";
    g.fillRect(440, 520, 46, 90);
    g.fillStyle = "#333";
    for (let i = 0; i < 5; i++) g.fillRect(446, 532 + i * 14, 24, 3);

    // rust: heavy at the foot, creeping up, drips from the shoulder
    for (let i = 0; i < 70; i++) {
      const y = 1024 - Math.pow(r(), 2.2) * 330;
      blot(r() * 512, y, 6 + r() * 30, 6 + r() * 30, `rgba(${120 + r() * 50},${50 + r() * 30},20,${0.25 + r() * 0.45})`, true);
    }
    for (let i = 0; i < 28; i++) {
      const x = r() * 512, y0 = 30 + r() * 120;
      const rg = g.createLinearGradient(0, y0, 0, y0 + 250);
      rg.addColorStop(0, "rgba(125,60,22,0.55)");
      rg.addColorStop(1, "rgba(125,60,22,0)");
      g.strokeStyle = rg;
      g.lineWidth = 2 + r() * 5;
      g.beginPath();
      g.moveTo(x, y0);
      g.lineTo(x + (r() - 0.5) * 8, y0 + 250);
      g.stroke();
    }
    // chipped paint down to bare steel, with a rusty edge
    for (let i = 0; i < 90; i++) {
      const near = r() < 0.5;
      const x = r() * 512;
      const y = near ? 1024 - r() * 260 : r() * 1000;
      const s = 2 + r() * (near ? 9 : 5);
      g.fillStyle = r() < 0.5 ? "#6a4030" : "#5a4a44";
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 1; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        const rr = s * (0.5 + r() * 0.7);
        g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 1.5);
      }
      g.fill();
      g.strokeStyle = "rgba(150,80,30,0.7)";
      g.lineWidth = 1.5;
      g.stroke();
    }
    // long scrape along one side
    g.strokeStyle = "rgba(160,160,155,0.55)";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(410, 330);
    g.lineTo(380, 470);
    g.lineTo(392, 620);
    g.stroke();
  });

  // ---- red painted parts (head, handle, lever) ----
  clip(REG.red, () => {
    g.fillStyle = "#a82a20";
    g.fillRect(...REG.red);
    speckle(REG.red, 5000, ["rgba(0,0,0,0.10)", "rgba(255,210,180,0.07)", "rgba(70,25,10,0.12)"], 3);
    for (let i = 0; i < 40; i++) {
      const x = REG.red[0] + r() * 256, y = r() * 256;
      g.fillStyle = r() < 0.5 ? "#4b4c4e" : "#7a4a30";
      g.fillRect(x, y, 2 + r() * 9, 2 + r() * 6);
    }
    for (let i = 0; i < 14; i++) blot(REG.red[0] + r() * 256, r() * 256, 8 + r() * 24, 8 + r() * 24, "rgba(30,20,12,0.16)", false);
    for (let i = 0; i < 8; i++) blot(REG.red[0] + r() * 256, r() * 256, 5 + r() * 14, 5 + r() * 14, "rgba(140,70,25,0.45)", false);
  });

  // ---- steel ----
  clip(REG.steel, () => {
    const sg = g.createLinearGradient(0, 264, 0, 392);
    sg.addColorStop(0, "#8a8c8e");
    sg.addColorStop(1, "#5c5e60");
    g.fillStyle = sg;
    g.fillRect(...REG.steel);
    speckle(REG.steel, 1500, ["rgba(0,0,0,0.15)", "rgba(255,255,255,0.12)"], 2);
    for (let i = 0; i < 30; i++) {
      g.strokeStyle = "rgba(220,220,220,0.18)";
      g.beginPath();
      const y = 264 + r() * 128;
      g.moveTo(REG.steel[0] + r() * 240, y);
      g.lineTo(REG.steel[0] + r() * 240, y + (r() - 0.5) * 6);
      g.stroke();
    }
    for (let i = 0; i < 20; i++) blot(REG.steel[0] + r() * 240, 264 + r() * 128, 4 + r() * 12, 4 + r() * 8, "rgba(130,65,25,0.5)", false);
  });

  // ---- rubber ----
  clip(REG.rubber, () => {
    g.fillStyle = "#1e1e1f";
    g.fillRect(...REG.rubber);
    speckle(REG.rubber, 1500, ["rgba(255,255,255,0.06)", "rgba(0,0,0,0.25)", "rgba(110,100,80,0.10)"], 2);
  });

  // ---- brass ----
  clip(REG.brass, () => {
    g.fillStyle = "#a88b3c";
    g.fillRect(...REG.brass);
    speckle(REG.brass, 400, ["rgba(0,0,0,0.2)", "rgba(255,240,170,0.15)", "rgba(60,90,70,0.25)"], 2);
  });

  // ---- gauge face (discharged: needle sits in the red) ----
  {
    const cx = REG.gauge[0] + 128, cy = REG.gauge[1] + 128;
    g.save();
    g.beginPath();
    g.rect(...REG.gauge);
    g.clip();
    g.fillStyle = "#1d1d1e";
    g.fillRect(...REG.gauge);
    g.beginPath();
    g.arc(cx, cy, 124, 0, 7);
    g.fillStyle = "#2c2c2d";
    g.fill();
    g.beginPath();
    g.arc(cx, cy, 108, 0, 7);
    g.fillStyle = "#d9d3bd";
    g.fill();
    const arc = (a0, a1, col) => {
      g.beginPath();
      g.arc(cx, cy, 88, a0, a1);
      g.lineWidth = 22;
      g.strokeStyle = col;
      g.stroke();
    };
    // sweep from lower left (red) over the top to lower right (red, over-pressure)
    arc(Math.PI * 0.75, Math.PI * 1.05, "#b02a22");
    arc(Math.PI * 1.05, Math.PI * 1.95, "#2f7f3c");
    arc(Math.PI * 1.95, Math.PI * 2.25, "#b02a22");
    g.strokeStyle = "#222";
    g.lineWidth = 3;
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * 0.75 + (i / 12) * Math.PI * 1.5;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62);
      g.lineTo(cx + Math.cos(a) * 72, cy + Math.sin(a) * 72);
      g.stroke();
    }
    g.fillStyle = "#222";
    g.font = "bold 22px sans-serif";
    g.textAlign = "center";
    g.fillText("PSI", cx, cy + 56);
    // needle at the lower-left red end
    const na = Math.PI * 0.82;
    g.strokeStyle = "#111";
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(cx - Math.cos(na) * 14, cy - Math.sin(na) * 14);
    g.lineTo(cx + Math.cos(na) * 84, cy + Math.sin(na) * 84);
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, 11, 0, 7);
    g.fillStyle = "#111";
    g.fill();
    // grime, scratches and a crack
    const dg = g.createRadialGradient(cx, cy, 40, cx, cy, 112);
    dg.addColorStop(0, "rgba(90,70,40,0)");
    dg.addColorStop(1, "rgba(90,70,40,0.55)");
    g.fillStyle = dg;
    g.beginPath();
    g.arc(cx, cy, 108, 0, 7);
    g.fill();
    g.strokeStyle = "rgba(255,255,255,0.75)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(cx + 30, cy - 100);
    g.lineTo(cx + 10, cy - 40);
    g.lineTo(cx + 44, cy + 10);
    g.lineTo(cx + 22, cy + 70);
    g.stroke();
    g.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- geometry helpers ----
function prep(geo) {
  const n = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(k)) n.deleteAttribute(k);
  return n;
}
function flat(geo, reg) {
  const uv = geo.attributes.uv;
  const u = (reg[0] + reg[2] / 2) / S, v = 1 - (reg[1] + reg[3] / 2) / S;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v);
  return geo;
}
function fitRect(geo, reg) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (reg[0] + uv.getX(i) * reg[2]) / S, 1 - (reg[1] + (1 - uv.getY(i)) * reg[3]) / S);
  }
  return geo;
}
function planar(geo, reg, ax, ay) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox, p = geo.attributes.position, uv = geo.attributes.uv;
  const a0 = bb.min[ax], a1 = bb.max[ax], b0 = bb.min[ay], b1 = bb.max[ay];
  const inset = 6;
  for (let i = 0; i < p.count; i++) {
    const u = (p.getX(i) * (ax === "x") + p.getY(i) * (ax === "y") + p.getZ(i) * (ax === "z") - a0) / (a1 - a0 || 1);
    const v = (p.getX(i) * (ay === "x") + p.getY(i) * (ay === "y") + p.getZ(i) * (ay === "z") - b0) / (b1 - b0 || 1);
    uv.setXY(i, (reg[0] + inset + u * (reg[2] - 2 * inset)) / S, 1 - (reg[1] + inset + (1 - v) * (reg[3] - 2 * inset)) / S);
  }
  return geo;
}

export default function make() {
  const parts = [];
  const add = (geo) => parts.push(geo);

  // ---- body: lathe with a rolled foot seam, shoulder and neck ----
  const bodyPts = [
    [0.045, 0.03], [0.064, 0.038], [0.075, 0.062], [0.075, 0.2], [0.075, 0.36],
    [0.07, 0.395], [0.055, 0.415], [0.03, 0.428], [0.028, 0.44],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  let body = new THREE.LatheGeometry(bodyPts, 18, -Math.PI, Math.PI * 2);
  // a dent on the left side, half way down
  {
    const p = body.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (Math.abs(y - 0.2) < 0.001 && x < -0.045 && z < 0.045 && z > -0.06) {
        const k = z > -0.02 ? 0.86 : 0.93;
        p.setX(i, x * k);
        p.setZ(i, z * k);
      }
    }
    body.computeVertexNormals();
  }
  body = prep(body);
  {
    const p = body.attributes.position, uv = body.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const v = (p.getY(i) - BODY_Y0) / BODY_H;
      uv.setXY(i, (uv.getX(i) * 512) / S, Math.min(1, Math.max(0, v)));
    }
  }
  add(body);

  // ---- foot ring (black plastic) ----
  const footPts = [[0.058, 0], [0.066, 0.005], [0.066, 0.028], [0.062, 0.037]].map(([r, y]) => new THREE.Vector2(r, y));
  add(flat(prep(new THREE.LatheGeometry(footPts, 16)), REG.rubber));

  // ---- valve head ----
  const head = new THREE.CylinderGeometry(0.03, 0.032, 0.075, 10);
  head.translate(0, 0.4675, 0);
  add(planar(prep(head), REG.red, "x", "y"));
  const collar = new THREE.CylinderGeometry(0.036, 0.036, 0.014, 10);
  collar.translate(0, 0.436, 0);
  add(flat(prep(collar), REG.steel));
  // hose port
  const port = new THREE.CylinderGeometry(0.011, 0.011, 0.04, 8);
  port.rotateZ(Math.PI / 2);
  port.translate(0.04, 0.45, 0);
  add(flat(prep(port), REG.steel));

  // ---- gauge on the front of the head ----
  const rim = new THREE.CylinderGeometry(0.022, 0.022, 0.02, 10);
  rim.rotateX(Math.PI / 2);
  rim.translate(0, 0.465, 0.03);
  add(flat(prep(rim), REG.steel));
  const face = new THREE.CircleGeometry(0.0195, 12);
  face.translate(0, 0.465, 0.0403);
  add(fitRect(prep(face), REG.gauge));

  // ---- carry handle and squeeze lever (extruded side profiles, pointing left) ----
  const profile = (pts, thick) => {
    const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false });
    geo.translate(0, 0, -thick / 2);
    return geo;
  };
  add(planar(prep(profile([[-0.015, 0.506], [-0.085, 0.506], [-0.12, 0.497], [-0.12, 0.484], [-0.09, 0.49], [-0.015, 0.49]], 0.028)), REG.red, "x", "y"));
  add(planar(prep(profile([[-0.015, 0.47], [-0.08, 0.464], [-0.11, 0.452], [-0.11, 0.441], [-0.08, 0.452], [-0.015, 0.457]], 0.026)), REG.red, "x", "y"));

  // ---- safety pin and its ring (ring hangs in front of the lever) ----
  const pin = new THREE.CylinderGeometry(0.0025, 0.0025, 0.062, 6);
  pin.rotateX(Math.PI / 2);
  pin.translate(-0.05, 0.479, 0.012);
  add(flat(prep(pin), REG.steel));
  const ring = new THREE.TorusGeometry(0.016, 0.0024, 4, 9);
  ring.rotateZ(0.25);
  ring.rotateY(0.35);
  ring.translate(-0.05, 0.465, 0.038);
  add(flat(prep(ring), REG.brass));

  // ---- hose, drooping out to the right and down the side ----
  const hosePath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.04, 0.45, 0),
    new THREE.Vector3(0.085, 0.447, 0.005),
    new THREE.Vector3(0.108, 0.41, 0.02),
    new THREE.Vector3(0.109, 0.34, 0.035),
    new THREE.Vector3(0.101, 0.27, 0.036),
    new THREE.Vector3(0.098, 0.255, 0.035),
  ]);
  add(flat(prep(new THREE.TubeGeometry(hosePath, 10, 0.0085, 6, false)), REG.rubber));

  // ---- horn nozzle and its bracket on the body ----
  const nozPts = [[0.0095, 0.257], [0.0105, 0.235], [0.015, 0.2], [0.024, 0.165]].map(([r, y]) => new THREE.Vector2(r, y));
  const noz = new THREE.LatheGeometry(nozPts, 8);
  noz.translate(0.098, 0, 0.035);
  add(flat(prep(noz), REG.rubber));
  const bracket = new THREE.BoxGeometry(0.022, 0.026, 0.032);
  const th = Math.atan2(0.098, 0.035);
  bracket.rotateY(th);
  bracket.translate(0.088 * Math.sin(th), 0.222, 0.088 * Math.cos(th));
  add(flat(prep(bracket), REG.steel));

  const merged = mergeGeometries(parts, false);
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.62,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(merged, mat);
  mesh.name = "fire-extinguisher";
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "fire-extinguisher-h2";
  group.add(mesh);
  return group;
}
