import * as THREE from "three";

// Tape gun, as found: empty cardboard core on the hub, rusted toothed blade,
// cracked grip, chipped frame paint. Metres. Y up, front +Z, origin under the middle.

function rng(seed) {
  let s = seed;
  return () => {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// atlas regions (pixels) in the 512 canvas
const R = {
  frame: [0, 0, 256, 192],
  grip: [256, 0, 128, 208],
  blade: [384, 0, 128, 38],
  roller: [0, 192, 128, 64],
  knob: [128, 192, 128, 32],
  core: [256, 224, 256, 71],
};

function paintAtlas() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const rnd = rng(7);
  g.fillStyle = "#555"; g.fillRect(0, 0, 512, 512);

  const dab = (x, y, r, col, a) => {
    g.globalAlpha = a; g.fillStyle = col;
    g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
  };
  const noise = (reg, n, cols, amax, rmax) => {
    const [x, y, w, h] = reg;
    for (let i = 0; i < n; i++) {
      dab(x + rnd() * w, y + rnd() * h, 0.6 + rnd() * rmax, cols[(rnd() * cols.length) | 0], rnd() * amax);
    }
  };
  const clip = (reg, fn) => { g.save(); g.beginPath(); g.rect(...reg); g.clip(); fn(); g.restore(); g.globalAlpha = 1; };

  // ---------- frame: faded grey-green paint ----------
  clip(R.frame, () => {
    const [x, y, w, h] = R.frame;
    g.fillStyle = "#6e786a"; g.fillRect(x, y, w, h);
    noise(R.frame, 1400, ["#8a9484", "#566053", "#7f8a78", "#4e5649"], 0.09, 3);
    // sun-faded top, grimy bottom
    let gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, "rgba(190,190,170,0.28)"); gr.addColorStop(0.5, "rgba(0,0,0,0)");
    gr.addColorStop(1, "rgba(40,30,20,0.5)");
    g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(x, y, w, h);
    // faded cream stripe round the hub arc
    g.globalAlpha = 0.35; g.strokeStyle = "#cfc6a4"; g.lineWidth = 5;
    g.beginPath(); g.arc(128, 66, 78, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    g.globalAlpha = 1;
    // water streaks
    for (let i = 0; i < 14; i++) {
      const sx = x + rnd() * w, sy = y + 20 + rnd() * 80, len = 30 + rnd() * 70;
      const sg = g.createLinearGradient(0, sy, 0, sy + len);
      sg.addColorStop(0, "rgba(60,45,30,0.0)"); sg.addColorStop(0.3, "rgba(60,45,30,0.16)"); sg.addColorStop(1, "rgba(60,45,30,0)");
      g.fillStyle = sg; g.fillRect(sx, sy, 1.5 + rnd() * 2.5, len);
    }
    // chips with rust: [centre x, centre y, size]
    const chips = [[34, 190, 30], [214, 168, 18], [128, 68, 14], [222, 80, 14], [86, 150, 6], [24, 100, 5], [150, 4, 8]];
    for (const [cx, cy, s] of chips) {
      // streak below
      const len = 25 + s * 2.5;
      const sg = g.createLinearGradient(0, cy, 0, cy + len);
      sg.addColorStop(0, "rgba(80,40,18,0.55)"); sg.addColorStop(1, "rgba(80,40,18,0)");
      g.fillStyle = sg; g.fillRect(cx - s * 0.3, cy, s * 0.35, len);
      g.fillRect(cx + s * 0.2, cy, s * 0.2, len * 0.7);
      // irregular blob: a drifting set of sub-centres, not a disc
      const subs = [];
      for (let k = 0; k < 4; k++) subs.push([cx + (rnd() - 0.5) * s * 1.6, cy + (rnd() - 0.4) * s * 0.9, s * (0.35 + rnd() * 0.4)]);
      for (const [sx2, sy2, sr] of subs) {
        for (let i = 0; i < sr * 2; i++) {
          const a = rnd() * 6.28, d = sr * (0.9 + rnd() * 0.3);
          dab(sx2 + Math.cos(a) * d * 1.3, sy2 + Math.sin(a) * d * 0.7, 0.7 + rnd(), "#b9bba8", 0.28);
        }
        for (let i = 0; i < sr * 7; i++) {
          const a = rnd() * 6.28, d = Math.pow(rnd(), 0.7) * sr;
          dab(sx2 + Math.cos(a) * d * 1.3, sy2 + Math.sin(a) * d * 0.7, 0.6 + rnd() * 1.6, rnd() < 0.8 ? "#4a2a16" : "#6b3a1c", 0.18 + rnd() * 0.22);
        }
        for (let i = 0; i < sr * 0.8; i++) {
          const a = rnd() * 6.28, d = (0.4 + rnd() * 0.6) * sr;
          dab(sx2 + Math.cos(a) * d * 1.3, sy2 + Math.sin(a) * d * 0.7, 0.5 + rnd() * 0.8, "#a9561f", 0.5);
        }
      }
      for (let i = 0; i < s * 2; i++) dab(cx + (rnd() - 0.5) * s * 2.4, cy + (rnd() - 0.5) * s * 1.6, 0.4, "#1e1208", 0.6);
    }
    // small scratches
    g.strokeStyle = "rgba(200,200,185,0.35)"; g.lineWidth = 0.8;
    for (let i = 0; i < 18; i++) {
      const sx = x + rnd() * w, sy = y + rnd() * h;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (rnd() - 0.3) * 24, sy + (rnd() - 0.5) * 8); g.stroke();
    }
  });

  // ---------- grip: yellowed plastic, ridges, crack ----------
  clip(R.grip, () => {
    const [x, y, w, h] = R.grip;
    g.fillStyle = "#b3ac93"; g.fillRect(x, y, w, h);
    noise(R.grip, 800, ["#c7c1a8", "#8f8870", "#a39c82"], 0.1, 2.5);
    // finger ridges
    for (let yy = 70; yy < 190; yy += 11) {
      g.globalAlpha = 0.35; g.fillStyle = "#4d473a"; g.fillRect(x + 22, y + yy, 84, 2.5);
      g.globalAlpha = 0.25; g.fillStyle = "#e3ddc6"; g.fillRect(x + 22, y + yy + 2.5, 84, 1.5);
    }
    // grime and water stain at the bottom
    let gr = g.createLinearGradient(0, y + 120, 0, y + h);
    gr.addColorStop(0, "rgba(70,55,35,0)"); gr.addColorStop(1, "rgba(70,55,35,0.55)");
    g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(x, y + 120, w, 90);
    // mildew
    for (let i = 0; i < 60; i++) dab(x + 10 + rnd() * 40, y + 20 + rnd() * 40, 1 + rnd() * 3, "#5d6b4a", 0.12);
    // crack: jagged from the front edge across the grip, with a branch
    const crack = (pts, wd) => {
      g.globalAlpha = 0.9; g.strokeStyle = "#241f19"; g.lineWidth = wd; g.lineJoin = "round";
      g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(x + px, y + py) : g.moveTo(x + px, y + py)); g.stroke();
      g.globalAlpha = 0.4; g.strokeStyle = "#e6e0c8"; g.lineWidth = 0.8;
      g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(x + px + 1.5, y + py + 1.2) : g.moveTo(x + px + 1.5, y + py + 1.2)); g.stroke();
    };
    crack([[110, 62], [96, 70], [88, 66], [72, 80], [66, 76], [50, 92], [44, 104], [30, 108], [18, 122]], 2.2);
    crack([[72, 80], [76, 96], [70, 108], [74, 124]], 1.3);
    crack([[88, 66], [92, 52], [86, 40]], 1.1);
  });

  // ---------- blade: rusted steel ----------
  clip(R.blade, () => {
    const [x, y, w, h] = R.blade;
    g.fillStyle = "#8d8b84"; g.fillRect(x, y, w, h);
    noise(R.blade, 300, ["#a5a39b", "#6d6b65"], 0.15, 1.5);
    // rust grows from the toothed edge (top) and the screw ends, fades toward the middle
    for (let i = 0; i < 700; i++) {
      const t = Math.pow(rnd(), 1.8), yy = y + t * h;
      const cl = rnd() < 0.8 ? "#4b2b17" : "#6a3a1b";
      dab(x + rnd() * w, yy, 0.5 + rnd() * 1.6, cl, 0.25 * (1 - t) + 0.08);
    }
    for (let i = 0; i < 200; i++) dab(x + rnd() * w, y + Math.pow(rnd(), 2.2) * h, 0.4 + rnd() * 0.8, "#a9561f", 0.5);
    for (const sx of [10, 118]) for (let i = 0; i < 120; i++) dab(x + sx + (rnd() - 0.5) * 18, y + 20 + (rnd() - 0.5) * 20, 0.6 + rnd(), "#4b2b17", 0.2);
    for (let i = 0; i < 120; i++) dab(x + rnd() * w, y + rnd() * h * 0.7, 0.35, "#1d1209", 0.6);
  });

  // ---------- roller: dark worn rubber, rusty axle ends ----------
  clip(R.roller, () => {
    const [x, y, w, h] = R.roller;
    g.fillStyle = "#3b3b38"; g.fillRect(x, y, w, h);
    noise(R.roller, 500, ["#59584f", "#242422", "#6a665a"], 0.14, 2);
    g.globalAlpha = 0.3; g.fillStyle = "#8c8472"; g.fillRect(x, y + 4, w, 6);
    for (let i = 0; i < 200; i++) dab(x + rnd() * 14 + (rnd() < 0.5 ? 0 : w - 14), y + rnd() * h, 0.8 + rnd(), "#6a3a1b", 0.2);
  });

  // ---------- knob: grey plastic ----------
  clip(R.knob, () => {
    const [x, y, w, h] = R.knob;
    g.fillStyle = "#8d8b82"; g.fillRect(x, y, w, h);
    noise(R.knob, 250, ["#a5a39a", "#6d6b62", "#5c5a4c"], 0.14, 1.8);
  });

  // ---------- core: kraft cardboard tube, empty ----------
  clip(R.core, () => {
    const [x, y, w, h] = R.core;
    g.fillStyle = "#a57f56"; g.fillRect(x, y, w, h);
    noise(R.core, 900, ["#b99466", "#8a6642", "#c3a074"], 0.12, 2);
    // spiral seam lines
    g.strokeStyle = "rgba(70,45,25,0.3)"; g.lineWidth = 1;
    for (let i = -6; i < 14; i++) { g.beginPath(); g.moveTo(x + i * 24, y + h); g.lineTo(x + i * 24 + 40, y); g.stroke(); }
    // tape glue residue band and water stain
    g.globalAlpha = 0.35; g.fillStyle = "#d1b57a"; g.fillRect(x, y + 20, w, 16);
    for (let i = 0; i < 120; i++) dab(x + 140 + rnd() * 110, y + rnd() * h, 2 + rnd() * 6, "#5a3d22", 0.07);
    g.globalAlpha = 1;
    let gr = g.createLinearGradient(x, 0, x + w, 0);
    gr.addColorStop(0, "rgba(40,25,10,0.35)"); gr.addColorStop(0.25, "rgba(40,25,10,0)"); gr.addColorStop(1, "rgba(40,25,10,0.3)");
    g.fillStyle = gr; g.fillRect(x, y, w, h);
  });

  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- uv helpers: region = [px,py,pw,ph] on a 512 atlas; fu,fv in 0..1, fv up ----
function toUV(reg, fu, fv) {
  const [x, y, w, h] = reg;
  return [(x + fu * w) / 512, 1 - (y + (1 - fv) * h) / 512];
}
function planarUV(geo, reg, axU, axV, u0, u1, v0, v1) {
  const p = geo.attributes.position, uv = new Float32Array(p.count * 2);
  const a = ["x", "y", "z"];
  for (let i = 0; i < p.count; i++) {
    const fu = (p["get" + a[axU].toUpperCase()](i) - u0) / (u1 - u0);
    const fv = (p["get" + a[axV].toUpperCase()](i) - v0) / (v1 - v0);
    const [u, v] = toUV(reg, fu, fv);
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}
function regionUV(geo, reg) {
  const t = geo.attributes.uv;
  for (let i = 0; i < t.count; i++) {
    const [u, v] = toUV(reg, t.getX(i), t.getY(i));
    t.setXY(i, u, v);
  }
}

function extrudeProfile(pts, depth, shiftX) {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 1 });
  geo.rotateY(-Math.PI / 2); // shape x -> world z, extrusion -> world -x
  geo.translate(shiftX, 0, 0);
  return geo;
}

export default function make() {
  const tex = paintAtlas();
  const mPaint = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0.15 });
  const mMetal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.45, side: THREE.DoubleSide });
  const mCard = new THREE.MeshStandardMaterial({ map: tex, roughness: 1.0, metalness: 0.0, side: THREE.DoubleSide });
  const root = new THREE.Group();
  const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; root.add(m); return m; };

  const HX = 0, HY = 0.135; // hub centre (z, y)
  const FZ = [-0.14, 0.14], FY = [0, 0.21];

  // frame side plate: grip heel, belly, roller bracket, front, arc over the hub, back of the grip
  const arc = [30, 60, 90, 120, 150].map((d) => {
    const a = (d * Math.PI) / 180;
    return [HX + 0.065 * Math.cos(a), HY + 0.065 * Math.sin(a)];
  });
  const plate = extrudeProfile([
    [-0.125, 0], [-0.08, 0], [-0.072, 0.05], [-0.03, 0.062], [0.04, 0.045], [0.09, 0.034],
    [0.098, 0.012], [0.118, 0.012], [0.122, 0.034], [0.118, 0.088], [0.095, 0.125], ...arc, [-0.09, 0.15], [-0.122, 0.115], [-0.13, 0.055],
  ], 0.004, -0.036);
  planarUV(plate, R.frame, 2, 1, FZ[0], FZ[1], FY[0], FY[1]);
  add(plate, mPaint, "frame");

  // grip: thick plastic body on the plate
  const grip = extrudeProfile([
    [-0.125, 0], [-0.08, 0], [-0.072, 0.05], [-0.075, 0.12], [-0.11, 0.12], [-0.13, 0.055],
  ], 0.046, 0.01);
  planarUV(grip, R.grip, 2, 1, -0.14, -0.06, 0, 0.13);
  add(grip, mPaint, "grip");

  // bent tab across the front that carries the blade
  const tab = new THREE.BoxGeometry(0.077, 0.005, 0.02);
  tab.translate(0.0015, 0.1, 0.108);
  planarUV(tab, R.frame, 2, 1, FZ[0], FZ[1], FY[0], FY[1]);
  add(tab, mPaint, "blade-tab");

  // toothed blade, slanted forward and down
  const bs = new THREE.Shape();
  const hw = 0.037, n = 7;
  bs.moveTo(-hw, 0); bs.lineTo(hw, 0); bs.lineTo(hw, 0.012);
  for (let i = 0; i < n; i++) {
    const x0 = hw - (i * 2 * hw) / n, x1 = hw - ((i + 1) * 2 * hw) / n;
    bs.lineTo((x0 + x1) / 2, 0.022); bs.lineTo(x1, 0.012);
  }
  bs.lineTo(-hw, 0);
  const blade = new THREE.ShapeGeometry(bs);
  planarUV(blade, R.blade, 0, 1, -hw, hw, 0, 0.022);
  blade.rotateX((120 * Math.PI) / 180);
  blade.translate(0.0015, 0.1, 0.112);
  add(blade, mMetal, "blade");

  // roller under the blade, on the plate
  const roller = new THREE.CylinderGeometry(0.016, 0.016, 0.072, 8);
  regionUV(roller, R.roller);
  roller.rotateZ(Math.PI / 2);
  roller.translate(0.0, 0.016, 0.108);
  add(roller, mPaint, "roller");

  // hub: empty cardboard core
  const core = new THREE.CylinderGeometry(0.038, 0.038, 0.066, 12, 1, true);
  regionUV(core, R.core);
  core.rotateZ(Math.PI / 2);
  core.translate(-0.003, HY, HX);
  add(core, mCard, "core");

  // hub nut
  const knob = new THREE.CylinderGeometry(0.013, 0.013, 0.012, 8);
  regionUV(knob, R.knob);
  knob.rotateZ(Math.PI / 2);
  knob.translate(0.034, HY, HX);
  add(knob, mPaint, "nut");

  return root;
}
