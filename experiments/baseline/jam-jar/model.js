import * as THREE from "three";

// Jam jar, baseline. About 7 cm across, 9 cm tall. Origin on the ground under the middle, front +Z.
// One 512 px atlas, as the detailed model. The lid (lid-side and lid-top) comes off; the jar under it is finished.

const SEG = 14;
const STEP = (Math.PI * 2) / SEG;

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

// Atlas regions in pixels (x0, y0, x1, y1)
const LABEL = [0, 0, 512, 216];
const LIDSIDE = [0, 216, 256, 280];
const LIDTOP = [256, 216, 384, 344];
const JAM = [0, 280, 256, 408];
const MOUTH = [384, 216, 512, 344]; // see-through, with the glass rim painted on
const BACK = [256, 344, 512, 452];  // plain paper, the label's back
const LIDIN = [4, 412, 100, 508];   // inside of the lid
const CRUST = [112, 412, 208, 508]; // jam's dried top
const CLEAR = [452, 468, 508, 508]; // the glass's own see-through white

function drawAtlas() {
  const W = 512;
  const c = makeCanvas(W, W);
  const g = c.getContext("2d");
  const rand = rng(7);
  g.fillStyle = "#777";
  g.fillRect(0, 0, W, W);
  const region = ([x0, y0, x1, y1], draw) => {
    g.save();
    g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
    g.translate(x0, y0);
    draw(x1 - x0, y1 - y0);
    g.restore();
  };
  const blot = (x, y, rx, ry, a, style) => { g.fillStyle = style; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };

  region(LABEL, (w, h) => {
    g.fillStyle = "#e4d8b8"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(${150 + rand() * 40},${120 + rand() * 40},${70 + rand() * 30},${0.04 + rand() * 0.06})`;
      g.beginPath(); g.arc(rand() * w, rand() * h, 6 + rand() * 24, 0, 7); g.fill();
    }
    g.strokeStyle = "#5b1a33"; g.lineWidth = 6; g.strokeRect(150, 12, 212, h - 24);
    g.lineWidth = 2; g.strokeRect(158, 20, 196, h - 40);
    g.fillStyle = "#5b1a33"; g.fillRect(158, 20, 196, 44);
    g.fillStyle = "#eadfc0"; g.font = "bold 19px Georgia, serif"; g.textAlign = "center";
    g.fillText("BRAMBLE & SON", 256, 49);
    for (const [px, py, pr, col] of [[226, 112, 26, "#6b2a6e"], [284, 118, 28, "#7a2f78"], [254, 92, 24, "#5a2260"]]) {
      const gr = g.createRadialGradient(px - pr * 0.3, py - pr * 0.3, 2, px, py, pr);
      gr.addColorStop(0, "#b07ab0"); gr.addColorStop(0.35, col); gr.addColorStop(1, "#2c0f33");
      g.fillStyle = gr; g.beginPath(); g.arc(px, py, pr, 0, 7); g.fill();
    }
    blot(262, 70, 16, 7, -0.5, "#4b7a35");
    blot(240, 72, 14, 6, 0.5, "#4b7a35");
    g.fillStyle = "#3a1226";
    g.font = "bold 30px Georgia, serif"; g.fillText("Wild Plum", 256, 170);
    g.font = "16px Georgia, serif"; g.fillText("PRESERVE", 256, 190);
    g.font = "11px Georgia, serif"; g.fillText("340 g", 256, 206);
    g.fillStyle = "rgba(91,26,51,0.5)";
    for (let i = 0; i < 9; i++) g.fillRect(20, 40 + i * 14, 100, 3);
    for (let i = 0; i < 9; i++) g.fillRect(392, 40 + i * 14, 100, 3);
    for (let i = 0; i < 18; i++) {
      const st = `rgba(70,40,15,${0.05 + rand() * 0.12})`;
      blot(rand() * w, rand() * h, 8 + rand() * 30, 6 + rand() * 18, rand() * 3, st);
    }
    g.fillStyle = "rgba(80,15,35,0.55)";
    g.fillRect(332, 0, 10, 40); g.beginPath(); g.arc(337, 40, 6, 0, 7); g.fill();
    const gg = g.createLinearGradient(0, h - 60, 0, h);
    gg.addColorStop(0, "rgba(50,35,20,0)"); gg.addColorStop(1, "rgba(50,35,20,0.6)");
    g.fillStyle = gg; g.fillRect(0, h - 60, w, 60);
    g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(180, 0, 3, h);
    g.fillStyle = "rgba(0,0,0,0.2)"; g.fillRect(183, 0, 2, h);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = `rgba(90,50,20,${0.2 + rand() * 0.3})`;
      g.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2);
    }
    // ragged pale fibres along the torn lower right corner (a line from 51 to 75 degrees)
    const xa = ((51.43 + 75) / 150) * w;
    g.strokeStyle = "rgba(244,236,214,0.55)"; g.lineWidth = 3; g.beginPath(); g.moveTo(xa, h);
    const ya = h * (1 - 9 / 39), yb = h * (1 - 22 / 39), xm = ((62.5 + 75) / 150) * w;
    for (let i = 1; i <= 12; i++) {
      const t = i / 12, x = t < 0.5 ? xa + (xm - xa) * t * 2 : xm + (w - xm) * (t - 0.5) * 2;
      const y = t < 0.5 ? h + (ya - h) * t * 2 : ya + (yb - ya) * (t - 0.5) * 2;
      g.lineTo(x, y - (i % 2 ? 4 : 0) - rand() * 2);
    }
    g.stroke();
  });

  region(LIDSIDE, (w, h) => {
    g.fillStyle = "#a8281f"; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 6) {
      g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x, 6, 2, h - 20);
      g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(x + 2, 6, 1, h - 20);
    }
    g.fillStyle = "#8f9094"; g.fillRect(0, h - 12, w, 12);
    g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(0, h - 13, w, 1);
    for (let i = 0; i < 40; i++) {
      const st = `rgba(${110 + rand() * 40},${50 + rand() * 20},15,${0.3 + rand() * 0.5})`;
      blot(rand() * w, h - rand() * 24, 3 + rand() * 12, 2 + rand() * 5, 0, st);
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(30,20,15,${0.1 + rand() * 0.25})`;
      g.fillRect(rand() * w, rand() * h, 6 + rand() * 20, 1 + rand() * 2);
    }
  });

  region(LIDTOP, (w, h) => {
    g.fillStyle = "#a8281f"; g.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    // the sunk middle: a soft shadow on one side, light on the other
    const sh = g.createLinearGradient(cx - 34, cy - 30, cx + 34, cy + 30);
    sh.addColorStop(0, "rgba(0,0,0,0.2)"); sh.addColorStop(0.5, "rgba(0,0,0,0.05)"); sh.addColorStop(1, "rgba(255,230,220,0.12)");
    g.fillStyle = sh; g.beginPath(); g.arc(cx, cy, 47, 0, 7); g.fill();
    g.strokeStyle = "rgba(0,0,0,0.3)"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 48, 0, 7); g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.2)"; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 51, 0, 7); g.stroke();
    g.fillStyle = "#d3a93a"; g.beginPath(); g.arc(cx, cy, 21, 0, 7); g.fill();
    g.fillStyle = "#7a1812"; g.font = "bold 15px Georgia, serif"; g.textAlign = "center"; g.fillText("B&S", cx, cy + 5);
    for (let i = 0; i < 70; i++) {
      const a = rand() * 6.28, r = 30 + rand() * 34;
      const st = `rgba(${100 + rand() * 50},${45 + rand() * 20},12,${0.2 + rand() * 0.35})`;
      blot(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2 + rand() * 9, 2 + rand() * 6, rand() * 3, st);
    }
    for (let i = 0; i < 30; i++) {
      g.fillStyle = `rgba(150,150,155,${0.4 + rand() * 0.4})`;
      g.fillRect(cx + (rand() - 0.5) * 100, cy + (rand() - 0.5) * 100, 1 + rand() * 4, 1 + rand() * 3);
    }
    for (let i = 0; i < 20; i++) {
      g.fillStyle = `rgba(40,30,20,${0.08 + rand() * 0.15})`;
      g.beginPath(); g.arc(rand() * w, rand() * h, 4 + rand() * 14, 0, 7); g.fill();
    }
  });

  region(JAM, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#4a1424"); gr.addColorStop(0.12, "#6a1c34"); gr.addColorStop(0.3, "#9a2040"); gr.addColorStop(1, "#b8243e");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const dark = rand() < 0.6;
      g.fillStyle = dark ? `rgba(30,0,10,${0.15 + rand() * 0.3})` : `rgba(200,70,90,${0.1 + rand() * 0.2})`;
      g.beginPath(); g.arc(rand() * w, rand() * h, 1 + rand() * 2.2, 0, 7); g.fill();
    }
    for (let i = 0; i < 40; i++)
      blot(rand() * w, 20 + rand() * (h - 20), 2 + rand() * 5, 1 + rand() * 2.5, rand() * 3, "rgba(60,15,60,0.5)");
  });

  region(CRUST, (w, h) => {
    g.fillStyle = "#541730"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const st = rand() < 0.6 ? `rgba(25,0,10,${0.2 + rand() * 0.35})` : `rgba(170,60,85,${0.15 + rand() * 0.25})`;
      blot(rand() * w, rand() * h, 1 + rand() * 6, 1 + rand() * 3, rand() * 3, st);
    }
  });

  region(BACK, (w, h) => {
    g.fillStyle = "#d8cba8"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = `rgba(${110 + rand() * 40},${80 + rand() * 40},40,${0.05 + rand() * 0.1})`;
      g.beginPath(); g.arc(rand() * w, rand() * h, 3 + rand() * 16, 0, 7); g.fill();
    }
  });

  region(LIDIN, (w, h) => {
    g.fillStyle = "#9a8f7c"; g.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    g.strokeStyle = "#8c2a20"; g.lineWidth = 9; g.beginPath(); g.arc(cx, cy, 45, 0, 7); g.stroke();
    g.strokeStyle = "#d8cfc0"; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, 36, 0, 7); g.stroke();
    for (let i = 0; i < 40; i++)
      blot(rand() * w, rand() * h, 2 + rand() * 7, 2 + rand() * 4, rand() * 3, `rgba(110,55,20,${0.15 + rand() * 0.3})`);
  });

  // glass: a white patch at the glass's own thinness, and the open mouth with its rim
  g.clearRect(CLEAR[0] - 4, CLEAR[1] - 4, CLEAR[2] - CLEAR[0] + 8, CLEAR[3] - CLEAR[1] + 8);
  g.fillStyle = "rgba(255,255,255,0.26)";
  g.fillRect(CLEAR[0] - 4, CLEAR[1] - 4, CLEAR[2] - CLEAR[0] + 8, CLEAR[3] - CLEAR[1] + 8);
  g.clearRect(MOUTH[0], MOUTH[1], 128, 128);
  region(MOUTH, () => {
    const ring = (r, width, style) => {
      g.strokeStyle = style; g.lineWidth = width; g.beginPath();
      for (let i = 0; i <= SEG; i++) g[i ? "lineTo" : "moveTo"](64 + Math.sin(i * STEP) * r, 64 + Math.cos(i * STEP) * r);
      g.closePath(); g.stroke();
    };
    ring(61, 7, "rgba(255,255,255,0.55)");
    ring(55.5, 3, "rgba(70,100,90,0.6)");
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// A place in a region: u 0 to 1 left to right, v 0 to 1 bottom to top
const at = ([x0, y0, x1, y1], u, v) => [(x0 + u * (x1 - x0)) / 512, 1 - (y1 - v * (y1 - y0)) / 512];

function builder() {
  const pos = [], nor = [], uv = [], idx = [];
  return {
    v(p, n, t) {
      const l = Math.hypot(...n);
      pos.push(...p); nor.push(n[0] / l, n[1] / l, n[2] / l); uv.push(...t);
      return pos.length / 3 - 1;
    },
    tri(...i) { idx.push(...i); },
    mesh(name, mat) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, mat);
      m.name = name;
      return m;
    },
  };
}

const ringPoint = (r, y, th) => [Math.sin(th) * r, y, Math.cos(th) * r];
const ringNormal = (deg, th) => {
  const a = (deg * Math.PI) / 180;
  return [Math.sin(th) * Math.cos(a), Math.sin(a), Math.cos(th) * Math.cos(a)];
};

// Bands between rings [r, y, normal tilt in degrees, v]
function bands(b, rings, uvAt) {
  const ids = rings.map(([r, y, tilt, v]) =>
    Array.from({ length: SEG + 1 }, (_, i) => b.v(ringPoint(r, y, i * STEP), ringNormal(tilt, i * STEP), uvAt(i / SEG, v))));
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < SEG; i++) {
      b.tri(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1]);
      b.tri(ids[j][i], ids[j + 1][i + 1], ids[j + 1][i]);
    }
}

// A flat 14-gon without a centre point, zigzagged across so the shading stays even
function cap(b, r, y, up, normal, uvAt) {
  const ids = Array.from({ length: SEG }, (_, i) => {
    const th = i * STEP, p = ringPoint(r, y, th);
    return b.v(p, normal(th), uvAt(p[0] / r, p[2] / r));
  });
  const order = [0];
  for (let k = 1; k <= SEG / 2; k++) { order.push(k); if (k < SEG - k) order.push(SEG - k); }
  for (let k = 0; k < SEG - 2; k++) {
    const t = [order[k], order[k + 1], order[k + 2]].sort((a, c) => a - c); // rising angle faces up
    if (!up) t.reverse();
    b.tri(ids[t[0]], ids[t[1]], ids[t[2]]);
  }
}

export default function make(step) {
  if (step === "under") return null;
  const group = new THREE.Group();
  group.name = "jam-jar";
  const tex = drawAtlas();

  // ---- glass: foot, wall, one sloped shoulder, neck, and the open mouth ----
  {
    const b = builder();
    const clear = () => at(CLEAR, 0.5, 0.5);
    const rings = [[0.031, 0, -62], [0.035, 0.0055, -14], [0.035, 0.064, 14], [0.0311, 0.0728, 32], [0.0305, 0.077, 0]];
    bands(b, rings, clear);
    cap(b, 0.031, 0, false, (th) => ringNormal(-62, th), clear);
    cap(b, 0.0305, 0.077, true, () => [0, 1, 0], (x, z) => at(MOUTH, 0.5 + x / 2, 0.5 - z / 2));
    const glass = b.mesh("glass", new THREE.MeshStandardMaterial({
      color: 0xc7e6dc, map: tex, roughness: 0.06, metalness: 0.0,
      transparent: true, side: THREE.DoubleSide, depthWrite: false,
    }));
    glass.material.name = "glass";
    glass.renderOrder = 2;
    group.add(glass);
  }

  // ---- jam ----
  {
    const b = builder();
    const R = 0.0335;
    bands(b, [[R, 0.007, 0, 0.12], [R, 0.0495, 42, 0.96]], (u, v) => at(JAM, u, v));
    cap(b, R, 0.0495, true, (th) => ringNormal(68, th), (x, z) => at(CRUST, 0.5 + x / 2, 0.5 - z / 2));
    cap(b, R, 0.007, false, () => [0, -1, 0], (x, z) => at(JAM, 0.5 + x * 0.12, 0.3 + z * 0.22));
    group.add(b.mesh("jam", new THREE.MeshStandardMaterial({ map: tex, roughness: 0.28, metalness: 0.0 })));
  }

  // ---- paper label: the glass's own facets, plain paper behind ----
  {
    const R = 0.0356, yb = 0.017, yt = 0.056, half = 75;
    const front = builder(), rad = Math.PI / 180;
    // a point on the jar's facets at an angle in degrees
    const onFacet = (deg) => {
      const th = deg * rad, mid = (Math.floor(th / STEP) + 0.5) * STEP;
      return (R * Math.cos(STEP / 2)) / Math.cos(th - mid);
    };
    const points = {};
    const add = (key, deg, y, out = 0, tilt = 0) => {
      const th = deg * rad, p = ringPoint(onFacet(deg) + out, y, th), n = ringNormal(tilt, th);
      const u = (deg + half) / (2 * half), v = (y - yb) / (yt - yb);
      points[key] = [
        front.v(p, n, at(LABEL, u, v)),
        front.v(p, n.map((c) => -c), at(BACK, u, v)),
      ];
    };
    const a = 360 / SEG;
    const cols = [-half, -2 * a, -a, 0, a, 2 * a];
    cols.forEach((deg, i) => {
      if (i) add("b" + i, deg, yb); else add("b0", deg, yb);
      if (i) add("t" + i, deg, yt); else add("t0", deg, yt - 0.003, 0.0035, 20); // the peeling corner
    });
    add("tear", 62.5, yb + 0.009);
    add("end", half, yb + 0.022);
    add("top", half, yt);
    const face = (k1, k2, k3) => {
      front.tri(points[k1][0], points[k2][0], points[k3][0]);
      front.tri(points[k1][1], points[k3][1], points[k2][1]);
    };
    for (let i = 0; i < 5; i++) { face("b" + i, "b" + (i + 1), "t" + (i + 1)); face("b" + i, "t" + (i + 1), "t" + i); }
    face("b5", "tear", "t5");
    face("tear", "end", "t5");
    face("end", "top", "t5");
    group.add(front.mesh("label", new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.0 })));
  }

  // ---- lid: flat underside, lip, ribbed wall, bevel; sunk top ----
  const lidMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.55 });
  {
    const b = builder();
    const rings = [[0.0336, 0.0762, 8, 0.04], [0.0322, 0.0788, 24, 0.5], [0.0322, 0.0886, 23, 0.75], [0.0302, 0.0905, 46, 1]];
    bands(b, rings, (u, v) => at(LIDSIDE, u, v));
    cap(b, 0.0336, 0.0762, false, () => [0, -1, 0], (x, z) => at(LIDIN, 0.5 + x / 2, 0.5 + z / 2));
    group.add(b.mesh("lid-side", lidMat));

    const t = builder();
    // normals lean in towards the dent, off centre, so the flat top shades as if sunk
    const dent = [0.004, -0.003];
    cap(t, 0.0302, 0.0905, true, (th) => {
      const dx = dent[0] - Math.sin(th) * 0.0302, dz = dent[1] - Math.cos(th) * 0.0302, d = Math.hypot(dx, dz);
      const lean = 0.0028 / d; // steeper on the near side of the dent
      return [(dx / d) * lean, 1, (dz / d) * lean];
    }, (x, z) => at(LIDTOP, 0.5 + x / 2, 0.5 - z / 2));
    group.add(t.mesh("lid-top", lidMat));
  }

  return group;
}
