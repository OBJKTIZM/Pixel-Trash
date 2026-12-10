import * as THREE from "three";

// Tape gun, take 2, as found: two side plates joined over the hub, an empty kraft core
// between them, a grip that grows out of the plates as one moulded form, a toothed rusted
// blade and a rubber roller between the plates at the front. Metres. Y up, front +Z,
// origin on the ground under the middle.

function rng(seed) {
  let s = seed;
  return () => {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// atlas regions in the 512 canvas: [x, y, w, h]
const R = {
  frame: [0, 0, 256, 192],
  grip: [256, 0, 128, 208],
  blade: [384, 0, 128, 38],
  roller: [0, 192, 128, 64],
  knob: [128, 192, 128, 32],
  core: [256, 224, 256, 71],
};
// side-view window of the frame region: z -0.14..0.14, y 0..0.21
const FZ0 = -0.14, FZ1 = 0.14, FY0 = 0, FY1 = 0.21;
const px = (z) => ((z - FZ0) / (FZ1 - FZ0)) * 256;
const py = (y) => (1 - (y - FY0) / (FY1 - FY0)) * 192;

function paintAtlas() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const rnd = rng(11);
  g.fillStyle = "#555"; g.fillRect(0, 0, 512, 512);
  const dab = (x, y, r, col, a) => {
    g.globalAlpha = a; g.fillStyle = col;
    g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
  };
  const noise = (reg, n, cols, amax, rmax) => {
    const [x, y, w, h] = reg;
    for (let i = 0; i < n; i++) dab(x + rnd() * w, y + rnd() * h, 0.6 + rnd() * rmax, cols[(rnd() * cols.length) | 0], rnd() * amax);
  };
  const clip = (reg, fn) => { g.save(); g.beginPath(); g.rect(...reg); g.clip(); fn(); g.restore(); g.globalAlpha = 1; };

  // ---------- frame: faded grey-green paint ----------
  clip(R.frame, () => {
    const [x, y, w, h] = R.frame;
    g.fillStyle = "#6c776a"; g.fillRect(x, y, w, h);
    noise(R.frame, 1500, ["#8a9484", "#566053", "#7f8a78", "#4e5649"], 0.09, 3);
    let gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, "rgba(190,190,170,0.30)"); gr.addColorStop(0.5, "rgba(0,0,0,0)");
    gr.addColorStop(1, "rgba(40,30,20,0.45)");
    g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(x, y, w, h);
    // faded cream ring round the window
    g.globalAlpha = 0.32; g.strokeStyle = "#cfc6a4"; g.lineWidth = 4;
    g.beginPath(); g.arc(px(0), py(0.14), 0.052 * 914, 0, 6.2832); g.stroke();
    g.globalAlpha = 1;
    // water streaks down from the top
    for (let i = 0; i < 16; i++) {
      const sx = x + rnd() * w, sy = y + 10 + rnd() * 70, len = 30 + rnd() * 70;
      const sg = g.createLinearGradient(0, sy, 0, sy + len);
      sg.addColorStop(0, "rgba(60,45,30,0)"); sg.addColorStop(0.3, "rgba(60,45,30,0.15)"); sg.addColorStop(1, "rgba(60,45,30,0)");
      g.fillStyle = sg; g.fillRect(sx, sy, 1.5 + rnd() * 2.5, len);
    }
    // rust grows from edges where water sits: belly underside, roller lobe, window rim (low side), front edge.
    // Each seed is a line (px coords); many tiny low-opacity dabs are scattered along it, thinning out with distance.
    const seeds = [
      [px(-0.03), py(0.083), px(0.085), py(0.062), 7, 1.0],   // belly underside
      [px(0.092), py(0.006), px(0.122), py(0.006), 6, 1.0],   // roller lobe bottom
      [px(0.122), py(0.012), px(0.13), py(0.05), 5, 0.8],     // front lower edge
      [px(-0.03), py(0.097), px(0.03), py(0.097), 4, 0.6],    // window rim, low side
      [px(-0.128), py(0.01), px(-0.1), py(0.07), 4, 0.5],     // back heel edge
    ];
    for (const [x0, y0, x1, y1, reach, str] of seeds) {
      const n = Math.hypot(x1 - x0, y1 - y0) * 9 * str;
      for (let i = 0; i < n; i++) {
        const t = rnd(), d = Math.pow(rnd(), 1.8) * reach * 2 * (0.4 + 1.2 * rnd() * rnd() * 2);
        const sx = x0 + (x1 - x0) * t + (rnd() - 0.5) * 3, sy = y0 + (y1 - y0) * t - d * 0.5 + (rnd() - 0.2) * 2;
        const near = 1 - Math.min(1, d / (reach * 1.6));
        dab(sx, sy, 0.5 + rnd() * 1.1, rnd() < 0.85 ? (rnd() < 0.5 ? "#4a2a16" : "#5e3519") : "#8a4a1e", 0.1 + near * 0.3);
      }
      // streaks running down from the seed, wider at the top, fading out
      for (let k = 0; k < 4 + reach; k++) {
        const t = rnd(), sx = x0 + (x1 - x0) * t, sy = y0 + (y1 - y0) * t, len = 10 + rnd() * 26 * str;
        const sg = g.createLinearGradient(0, sy, 0, sy + len);
        sg.addColorStop(0, "rgba(85,45,20,0.4)"); sg.addColorStop(1, "rgba(85,45,20,0)");
        g.fillStyle = sg; g.globalAlpha = 1;
        g.beginPath(); g.moveTo(sx - 1.2, sy); g.lineTo(sx + 1.2, sy); g.lineTo(sx + 0.3, sy + len); g.closePath(); g.fill();
      }
      // flecks of orange only here and there
      for (let i = 0; i < n * 0.04; i++) dab(x0 + (x1 - x0) * rnd(), y0 + (y1 - y0) * rnd() - rnd() * reach * 0.6, 0.4 + rnd() * 0.5, "#b0601f", 0.5);
    }
    // a few paint chips away from the edges: ragged shape, pale lifted rim, rust inside
    const chip = (cx, cy, r) => {
      const pts = [];
      const m = 9;
      for (let i = 0; i < m; i++) {
        const a = (i / m) * 6.2832, rr = r * (0.45 + rnd() * 0.75);
        pts.push([cx + Math.cos(a) * rr * 1.3, cy + Math.sin(a) * rr * 0.8]);
      }
      const path = () => { g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); };
      g.globalAlpha = 0.55; g.fillStyle = "#4a2a16"; path(); g.fill();
      g.globalAlpha = 0.45; g.strokeStyle = "#c4c6b2"; g.lineWidth = 0.7; path(); g.stroke();
      for (let i = 0; i < r * 10; i++) {
        const a = rnd() * 6.28, d = Math.pow(rnd(), 0.8) * r * 0.7;
        dab(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7, 0.4 + rnd() * 0.7, rnd() < 0.8 ? "#5e3519" : "#9a531d", 0.35);
      }
      const len = 14 + r * 3;
      const sg = g.createLinearGradient(0, cy, 0, cy + len);
      sg.addColorStop(0, "rgba(85,45,20,0.4)"); sg.addColorStop(1, "rgba(85,45,20,0)");
      g.globalAlpha = 1; g.fillStyle = sg; g.fillRect(cx - r * 0.2, cy, r * 0.4, len);
    };
    chip(px(0.06), py(0.17), 6);
    chip(px(-0.082), py(0.12), 5);
    chip(px(0.12), py(0.09), 4);
    g.strokeStyle = "rgba(200,200,185,0.35)"; g.lineWidth = 0.8;
    for (let i = 0; i < 18; i++) {
      const sx = x + rnd() * w, sy = y + rnd() * h;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (rnd() - 0.3) * 24, sy + (rnd() - 0.5) * 8); g.stroke();
    }
  });

  // ---------- grip: yellowed plastic. u runs round 8 faces (16 px each), v up (top of region = top) ----------
  clip(R.grip, () => {
    const [x, y, w, h] = R.grip;
    g.fillStyle = "#b5ae94"; g.fillRect(x, y, w, h);
    noise(R.grip, 900, ["#c9c3aa", "#8f8870", "#a39c82"], 0.1, 2.5);
    // finger ridges on the front face (u 112..128 and 0..16 wrap): draw across the whole width lightly
    for (let yy = 70; yy < 190; yy += 12) {
      g.globalAlpha = 0.33; g.fillStyle = "#4d473a"; g.fillRect(x + 100, y + yy, 28, 2.5);
      g.fillRect(x, y + yy, 12, 2.5);
      g.globalAlpha = 0.25; g.fillStyle = "#e3ddc6"; g.fillRect(x + 100, y + yy + 2.5, 28, 1.5); g.fillRect(x, y + yy + 2.5, 12, 1.5);
    }
    let gr = g.createLinearGradient(0, y + 110, 0, y + h);
    gr.addColorStop(0, "rgba(70,55,35,0)"); gr.addColorStop(1, "rgba(70,55,35,0.6)");
    g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(x, y + 110, w, 100);
    for (let i = 0; i < 70; i++) dab(x + rnd() * 128, y + 20 + rnd() * 70, 1 + rnd() * 3, "#5d6b4a", 0.1);
    const crack = (pts, wd) => {
      g.globalAlpha = 0.9; g.strokeStyle = "#241f19"; g.lineWidth = wd; g.lineJoin = "round";
      g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(x + a, y + b) : g.moveTo(x + a, y + b)); g.stroke();
      g.globalAlpha = 0.4; g.strokeStyle = "#e6e0c8"; g.lineWidth = 0.8;
      g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(x + a + 1.5, y + b + 1.2) : g.moveTo(x + a + 1.5, y + b + 1.2)); g.stroke();
    };
    // crack across the right-hand side face (u 16..48) and chamfer, runs down from the top
    crack([[44, 50], [36, 70], [40, 86], [28, 104], [30, 122], [20, 138], [24, 154]], 2.2);
    crack([[28, 104], [18, 112], [14, 128]], 1.2);
    crack([[40, 86], [48, 98], [46, 112]], 1.1);
    // and one across the front
    crack([[104, 80], [112, 90], [120, 88], [128, 100]], 1.4);
  });

  // ---------- blade: rusted steel ----------
  clip(R.blade, () => {
    const [x, y, w, h] = R.blade;
    g.fillStyle = "#8d8b84"; g.fillRect(x, y, w, h);
    noise(R.blade, 300, ["#a5a39b", "#6d6b65"], 0.15, 1.5);
    for (let i = 0; i < 700; i++) {
      const t = Math.pow(rnd(), 1.8), yy = y + t * h;
      dab(x + rnd() * w, yy, 0.5 + rnd() * 1.6, rnd() < 0.8 ? "#4b2b17" : "#6a3a1b", 0.25 * (1 - t) + 0.08);
    }
    for (let i = 0; i < 200; i++) dab(x + rnd() * w, y + Math.pow(rnd(), 2.2) * h, 0.4 + rnd() * 0.8, "#a9561f", 0.5);
    for (let i = 0; i < 120; i++) dab(x + rnd() * w, y + rnd() * h * 0.7, 0.35, "#1d1209", 0.6);
  });

  // ---------- roller: dark worn rubber ----------
  clip(R.roller, () => {
    const [x, y, w, h] = R.roller;
    g.fillStyle = "#3b3b38"; g.fillRect(x, y, w, h);
    noise(R.roller, 500, ["#59584f", "#242422", "#6a665a"], 0.14, 2);
    g.globalAlpha = 0.3; g.fillStyle = "#8c8472"; g.fillRect(x, y + 4, w, 6);
  });

  // ---------- knob / hub metal: grey, dull ----------
  clip(R.knob, () => {
    const [x, y, w, h] = R.knob;
    g.fillStyle = "#8d8b82"; g.fillRect(x, y, w, h);
    noise(R.knob, 250, ["#a5a39a", "#6d6b62", "#5c5a4c"], 0.14, 1.8);
    for (let i = 0; i < 40; i++) dab(x + rnd() * w, y + rnd() * h, 1 + rnd() * 1.5, "#5a3318", 0.25);
  });

  // ---------- core: kraft cardboard tube ----------
  clip(R.core, () => {
    const [x, y, w, h] = R.core;
    g.fillStyle = "#a57f56"; g.fillRect(x, y, w, h);
    noise(R.core, 900, ["#b99466", "#8a6642", "#c3a074"], 0.12, 2);
    g.strokeStyle = "rgba(70,45,25,0.3)"; g.lineWidth = 1;
    for (let i = -6; i < 14; i++) { g.beginPath(); g.moveTo(x + i * 24, y + h); g.lineTo(x + i * 24 + 40, y); g.stroke(); }
    g.globalAlpha = 0.35; g.fillStyle = "#d1b57a"; g.fillRect(x, y + 20, w, 16);
    for (let i = 0; i < 120; i++) dab(x + 140 + rnd() * 110, y + rnd() * h, 2 + rnd() * 6, "#5a3d22", 0.07);
    g.globalAlpha = 1;
  });

  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function toUV(reg, fu, fv) {
  const [x, y, w, h] = reg;
  return [(x + fu * w) / 512, 1 - (y + (1 - fv) * h) / 512];
}
function planarUV(geo, reg, axU, axV, u0, u1, v0, v1) {
  const p = geo.attributes.position, uv = new Float32Array(p.count * 2);
  const get = [(i) => p.getX(i), (i) => p.getY(i), (i) => p.getZ(i)];
  for (let i = 0; i < p.count; i++) {
    const [u, v] = toUV(reg, (get[axU](i) - u0) / (u1 - u0), (get[axV](i) - v0) / (v1 - v0));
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

// side plate: outline in (z, y), a round window for the hub, thickness d, outer face at x = outer
function plateGeo(outer, d, hubY) {
  const o = [
    [-0.078, 0], [-0.03, 0.083], [0.085, 0.062], [0.092, 0.006], [0.122, 0.006], [0.13, 0.05],
    [0.1, 0.14], [0.04, 0.2], [-0.045, 0.196], [-0.092, 0.117], [-0.128, 0],
  ];
  const s = new THREE.Shape(o.map(([z, y]) => new THREE.Vector2(z, y)));
  const hole = new THREE.Path();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const pt = [0.044 * Math.cos(a), hubY + 0.044 * Math.sin(a)];
    i ? hole.lineTo(pt[0], pt[1]) : hole.moveTo(pt[0], pt[1]);
  }
  hole.closePath();
  s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 1 });
  geo.rotateY(-Math.PI / 2); // shape x -> world z, extrusion -> world -x
  geo.translate(outer, 0, 0);
  planarUV(geo, R.frame, 2, 1, FZ0, FZ1, FY0, FY1);
  return geo;
}

// grip: lofted octagon sections that swell out of the plates' width and taper back into them at the top
function gripGeo() {
  const secs = [
    { y: 0.0, hx: 0.036, hz: 0.031 },
    { y: 0.045, hx: 0.041, hz: 0.034 },
    { y: 0.1, hx: 0.0335, hz: 0.0365 },
  ];
  const cz = (y) => -0.103 + 0.418 * y;
  const ring = (s) => {
    const c = Math.min(0.009, s.hx * 0.25), hx = s.hx, hz = s.hz;
    return [[hx - c, hz], [hx, hz - c], [hx, -hz + c], [hx - c, -hz], [-hx + c, -hz], [-hx, -hz + c], [-hx, hz - c], [-hx + c, hz], [hx - c, hz]];
  };
  const pos = [], uv = [], idx = [];
  secs.forEach((s, k) => {
    ring(s).forEach(([x, z], i) => {
      pos.push(x, s.y, z + cz(s.y));
      const [u, v] = toUV(R.grip, i / 8, 1 - s.y / 0.1 * 0.62 - 0.0);
      uv.push(u, v);
    });
  });
  for (let k = 0; k < secs.length - 1; k++) {
    for (let i = 0; i < 8; i++) {
      const a = k * 9 + i, b = a + 1, c = (k + 1) * 9 + i + 1, d = (k + 1) * 9 + i;
      idx.push(a, b, c, a, c, d);
    }
  }
  // heel cap
  const base = pos.length / 3;
  for (let i = 0; i < 8; i++) {
    const [x, z] = ring(secs[0])[i];
    pos.push(x, 0, z + cz(0));
    const [u, v] = toUV(R.grip, 0.3 + 0.01 * i, 0.15); uv.push(u, v);
  }
  for (let i = 1; i < 7; i++) idx.push(base, base + i + 1, base + i);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export default function make() {
  const tex = paintAtlas();
  const mPaint = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0.15 });
  const mMetal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.45, side: THREE.DoubleSide });
  const mCard = new THREE.MeshStandardMaterial({ map: tex, roughness: 1.0, metalness: 0.0, side: THREE.DoubleSide });
  const root = new THREE.Group();
  const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; root.add(m); return m; };

  const HY = 0.14; // hub height

  add(plateGeo(0.035, 0.003, HY), mPaint, "plate-right");
  add(plateGeo(-0.032, 0.003, HY), mPaint, "plate-left");
  add(gripGeo(), mPaint, "grip");

  // empty kraft core on the hub, between the plates
  const core = new THREE.CylinderGeometry(0.0385, 0.0385, 0.062, 12, 1, true);
  regionUV(core, R.core);
  core.rotateZ(Math.PI / 2);
  core.translate(0, HY, 0);
  add(core, mCard, "core");

  // hub axle and the flange the core sits on (left), tension knob (right)
  const axle = new THREE.CylinderGeometry(0.005, 0.005, 0.066, 6, 1, true);
  regionUV(axle, R.knob);
  axle.rotateZ(Math.PI / 2);
  axle.translate(0, HY, 0);
  add(axle, mMetal, "axle");
  const flange = new THREE.CircleGeometry(0.03, 8);
  regionUV(flange, R.knob);
  flange.rotateY(Math.PI / 2);
  flange.translate(-0.029, HY, 0);
  add(flange, mMetal, "hub-flange");
  const knob = new THREE.CylinderGeometry(0.02, 0.02, 0.01, 8);
  regionUV(knob, R.knob);
  knob.rotateZ(-Math.PI / 2);
  knob.translate(0.035, HY, 0);
  add(knob, mMetal, "tension-knob");

  // toothed blade, slanted forward and down, held between the plates
  const bs = new THREE.Shape();
  const hw = 0.0322, n = 7;
  bs.moveTo(-hw, 0); bs.lineTo(hw, 0); bs.lineTo(hw, 0.012);
  for (let i = 0; i < n; i++) {
    const x0 = hw - (i * 2 * hw) / n, x1 = hw - ((i + 1) * 2 * hw) / n;
    bs.lineTo((x0 + x1) / 2, 0.022); bs.lineTo(x1, 0.012);
  }
  bs.lineTo(-hw, 0);
  const blade = new THREE.ShapeGeometry(bs);
  planarUV(blade, R.blade, 0, 1, -hw, hw, 0, 0.022);
  blade.rotateX((120 * Math.PI) / 180);
  blade.translate(0, 0.078, 0.108);
  add(blade, mMetal, "blade");

  // rubber roller under the blade, between the plates
  const roller = new THREE.CylinderGeometry(0.016, 0.016, 0.062, 8, 1, true);
  regionUV(roller, R.roller);
  roller.rotateZ(Math.PI / 2);
  roller.translate(0, 0.016, 0.108);
  add(roller, mPaint, "roller");

  return root;
}
