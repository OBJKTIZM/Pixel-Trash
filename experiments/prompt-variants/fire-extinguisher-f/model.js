import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Fire extinguisher, ~4 kg dry-powder size: 0.51 m tall, 0.15 m across.
// Used, pin gone, hose dropped on the floor, left out in the weather.
// One mesh, one 1024 canvas. Layout of the canvas (canvas y, top = 0):
//   0..849    body paint, wraps around the can (front = middle of the width)
//   852..994  handle and lever (black, worn)   x 0..300
//   852..924  valve brass                      x 300..420
//   852..980  gauge face                       x 430..558
//   852..912  hose rubber                      x 570..820
//   852..912  nozzle plastic                   x 830..930

const TEX = 1024;
const SEG = 20;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- body shape
// [radius, height, canvas y, soft]  soft = share the normal with the next edge
const PROFILE = [
  [0.0, 0.022, 841, false],
  [0.05, 0.022, 826, false],
  [0.062, 0.0, 806, false],
  [0.065, 0.03, 784, false],
  [0.073, 0.044, 765, true],
  [0.075, 0.056, 745, true],
  [0.075, 0.33, 149, true],
  [0.072, 0.352, 118, true],
  [0.064, 0.384, 80, true],
  [0.05, 0.404, 48, true],
  [0.034, 0.418, 20, true],
  [0.03, 0.432, 0, false],
];

function latheBody() {
  const pos = [], nor = [], uv = [], idx = [];
  const n = PROFILE.length;
  const edgeN = [];
  for (let e = 0; e < n - 1; e++) {
    const dr = PROFILE[e + 1][0] - PROFILE[e][0];
    const dy = PROFILE[e + 1][1] - PROFILE[e][1];
    const l = Math.hypot(dr, dy);
    edgeN.push([dy / l, -dr / l]);
  }
  const blend = (a, b) => {
    const r = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(r, y);
    return [r / l, y / l];
  };
  for (let e = 0; e < n - 1; e++) {
    const nA = PROFILE[e][3] && e > 0 ? blend(edgeN[e - 1], edgeN[e]) : edgeN[e];
    const nB = PROFILE[e + 1][3] && e < n - 2 ? blend(edgeN[e], edgeN[e + 1]) : edgeN[e];
    const base = pos.length / 3;
    for (let j = 0; j <= SEG; j++) {
      const u = j / SEG;
      const th = (u - 0.5) * Math.PI * 2;
      const s = Math.sin(th), c = Math.cos(th);
      for (const [k, nn] of [[e, nA], [e + 1, nB]]) {
        const [r, y, py] = PROFILE[k];
        pos.push(r * s, y, r * c);
        nor.push(nn[0] * s, nn[1], nn[0] * c);
        uv.push(u, 1 - py / TEX);
      }
    }
    for (let j = 0; j < SEG; j++) {
      const a = base + j * 2, c = a + 1, b = a + 2, d = a + 3;
      if (PROFILE[e][0] > 1e-6) idx.push(a, b, d);
      idx.push(a, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ------------------------------------------------------------ uv helpers
function remap(g, r) {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, (r[0] + u * r[2]) / TEX, 1 - (r[1] + (1 - v) * r[3]) / TEX);
  }
}
function planar(g, r, fn) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const [a, b] = fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i));
    const ca = Math.min(1, Math.max(0, a)), cb = Math.min(1, Math.max(0, b));
    uv.setXY(i, (r[0] + ca * r[2]) / TEX, 1 - (r[1] + (1 - cb) * r[3]) / TEX);
  }
}

const RECT = {
  handle: [0, 852, 300, 142],
  brass: [300, 852, 120, 72],
  gauge: [430, 852, 128, 128],
  hose: [570, 852, 250, 60],
  nozzle: [830, 852, 100, 60],
};

// --------------------------------------------------------------- geometry
function extrudeProfile(points, depth, centerX) {
  const s = new THREE.Shape();
  points.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 1 });
  g.rotateY(-Math.PI / 2); // shape x -> world z, extrusion -> -x
  g.translate(centerX + depth / 2, 0, 0);
  return g;
}

function buildGeometry() {
  const parts = [];

  // can
  parts.push(latheBody());

  // valve body
  const valve = new THREE.CylinderGeometry(0.032, 0.034, 0.066, 10, 1, false);
  valve.translate(0, 0.461, 0);
  planar(valve, RECT.brass, (x, y) => [(x + 0.04) / 0.1, (y - 0.42) / 0.08]);
  parts.push(valve);

  // hose outlet boss on the front of the valve
  const boss = new THREE.CylinderGeometry(0.013, 0.013, 0.03, 6, 1, false);
  boss.rotateX(Math.PI / 2);
  boss.translate(0, 0.444, 0.045);
  planar(boss, RECT.brass, (x, y) => [(x + 0.04) / 0.1, (y - 0.42) / 0.08]);
  parts.push(boss);

  // fixed carry handle (side view plate, 0.026 wide)
  const handle = extrudeProfile(
    [[-0.078, 0.452], [-0.078, 0.508], [0.036, 0.51], [0.052, 0.5], [0.034, 0.493], [-0.056, 0.489], [-0.056, 0.462], [-0.03, 0.452]],
    0.026, 0
  );
  planar(handle, RECT.handle, (x, y, z) => [(z + 0.09) / 0.19, (y - 0.43) / 0.09]);
  parts.push(handle);

  // squeeze lever, bent down a little at the tip, pressed part way
  const lever = extrudeProfile(
    [[-0.062, 0.456], [0.06, 0.444], [0.092, 0.43], [0.096, 0.438], [0.066, 0.458], [-0.062, 0.468]],
    0.022, 0
  );
  planar(lever, RECT.handle, (x, y, z) => [(z + 0.09) / 0.19, (y - 0.43) / 0.09]);
  parts.push(lever);

  // pressure gauge on the right of the valve
  const gauge = new THREE.CylinderGeometry(0.022, 0.022, 0.016, 10, 1, false);
  gauge.rotateZ(-Math.PI / 2);
  gauge.translate(0.044, 0.45, 0);
  planar(gauge, RECT.gauge, (x, y, z, nx) =>
    nx > 0.9 ? [0.5 - (z / 0.022) * 0.453, 0.5 + ((y - 0.45) / 0.022) * 0.453] : [0.02, 0.02]
  );
  // sides and back get a plain dark corner of the gauge swatch (outside the face circle)
  parts.push(gauge);

  // hose, dropped and curled on the floor
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.444, 0.04),
    new THREE.Vector3(-0.02, 0.44, 0.066),
    new THREE.Vector3(-0.045, 0.405, 0.076),
    new THREE.Vector3(-0.062, 0.33, 0.062),
    new THREE.Vector3(-0.062, 0.22, 0.062),
    new THREE.Vector3(-0.06, 0.12, 0.068),
    new THREE.Vector3(-0.05, 0.05, 0.095),
    new THREE.Vector3(-0.02, 0.016, 0.14),
    new THREE.Vector3(0.04, 0.014, 0.19),
    new THREE.Vector3(0.1, 0.014, 0.2),
    new THREE.Vector3(0.15, 0.014, 0.17),
  ]);
  const hose = new THREE.TubeGeometry(path, 10, 0.009, 6, false);
  remap(hose, RECT.hose);
  parts.push(hose);

  // nozzle horn at the free end
  const end = path.getPoint(1);
  const tan = path.getTangent(1).normalize();
  const noz = new THREE.CylinderGeometry(0.015, 0.0085, 0.05, 8, 1, false);
  noz.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan));
  noz.translate(end.x + tan.x * 0.022, end.y + tan.y * 0.022 + 0.0005, end.z + tan.z * 0.022);
  remap(noz, RECT.nozzle);
  parts.push(noz);

  const flat = parts.map((g) => {
    const f = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(f.attributes)) if (!["position", "normal", "uv"].includes(k)) f.deleteAttribute(k);
    return f;
  });
  return mergeGeometries(flat, false);
}

// ---------------------------------------------------------------- texture
function makeCanvas() {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = c.height = TEX;
    return c;
  }
  return new OffscreenCanvas(TEX, TEX);
}

function paint() {
  const cv = makeCanvas();
  const ctx = cv.getContext("2d");
  const R = rng(20261209);
  const pick = (a) => a[Math.floor(R() * a.length)];
  const wrapX = (fn) => {
    for (const o of [-TEX, 0, TEX]) {
      ctx.save();
      ctx.translate(o, 0);
      fn();
      ctx.restore();
    }
  };
  const blob = (x, y, r, col) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  ctx.fillStyle = "#222";
  ctx.fillRect(0, 0, TEX, TEX);

  // ----- body paint
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, TEX, 850);
  ctx.clip();
  ctx.fillStyle = "#a02a1e";
  ctx.fillRect(0, 0, TEX, 850);
  // mottling: sun faded and darker patches
  for (let i = 0; i < 220; i++) {
    const x = R() * TEX, y = R() * 850, r = 25 + R() * 90;
    const col = R() < 0.55 ? "rgba(196,92,60,0.13)" : "rgba(70,18,14,0.13)";
    wrapX(() => blob(x, y, r, col));
  }
  // one side bleached by the sun
  const sun = ctx.createLinearGradient(80, 0, 360, 0);
  sun.addColorStop(0, "rgba(0,0,0,0)");
  sun.addColorStop(0.5, "rgba(214,150,118,0.26)");
  sun.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(80, 0, 280, 850);
  // dust on the shoulder
  const dust = ctx.createLinearGradient(0, 0, 0, 150);
  dust.addColorStop(0, "rgba(190,170,140,0.5)");
  dust.addColorStop(1, "rgba(190,170,140,0.0)");
  ctx.fillStyle = dust;
  ctx.fillRect(0, 0, TEX, 150);
  // rain runs
  for (let i = 0; i < 150; i++) {
    const x = R() * TEX, y0 = 120 + R() * 200, len = 80 + R() * 520, w = 1 + R() * 3.5;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + len);
    g.addColorStop(0, "rgba(50,28,18,0)");
    g.addColorStop(0.3, "rgba(50,28,18,0.2)");
    g.addColorStop(1, "rgba(50,28,18,0)");
    ctx.fillStyle = g;
    wrapX(() => ctx.fillRect(x, y0, w, len));
  }
  // grime from the ground
  const grime = ctx.createLinearGradient(0, 520, 0, 845);
  grime.addColorStop(0, "rgba(58,44,30,0)");
  grime.addColorStop(0.6, "rgba(58,44,30,0.5)");
  grime.addColorStop(1, "rgba(40,30,20,0.85)");
  ctx.fillStyle = grime;
  ctx.fillRect(0, 520, TEX, 330);
  // splashes of mud up the can
  for (let i = 0; i < 120; i++) {
    const x = R() * TEX, y = 560 + R() * 260, r = 1 + R() * 5;
    ctx.fillStyle = `rgba(45,34,22,${0.2 + R() * 0.4})`;
    wrapX(() => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 7);
      ctx.fill();
    });
  }

  // seams: shoulder weld and foot crimp
  for (const y of [149, 745, 784]) {
    ctx.fillStyle = "rgba(30,10,8,0.5)";
    ctx.fillRect(0, y - 2, TEX, 3);
    ctx.fillStyle = "rgba(235,160,130,0.25)";
    ctx.fillRect(0, y + 1, TEX, 1);
  }
  // vertical welded seam at the back (the canvas edge)
  ctx.fillStyle = "rgba(30,10,8,0.4)";
  ctx.fillRect(0, 150, 3, 595);
  ctx.fillRect(TEX - 3, 150, 3, 595);

  // rust and chipped paint
  const rustCols = ["#4a2210", "#5e2c12", "#7c3a14", "#8e4818", "#32190e"];
  const patch = (cx, cy, s, n) => {
    wrapX(() => {
      for (let i = 0; i < n * 0.4; i++) {
        const dx = (R() + R() + R() - 1.5) * s * 0.6, dy = (R() + R() + R() - 1.5) * s * 0.6;
        ctx.fillStyle = "rgba(110,108,100,0.9)";
        ctx.fillRect(cx + dx, cy + dy, 2 + R() * 6, 2 + R() * 4);
      }
      for (let i = 0; i < n; i++) {
        const dx = (R() + R() + R() - 1.5) * s * 0.55, dy = (R() + R() + R() - 1.5) * s * 0.4;
        ctx.fillStyle = pick(rustCols);
        ctx.globalAlpha = 0.6 + R() * 0.35;
        ctx.beginPath();
        ctx.ellipse(cx + dx, cy + dy, 3 + R() * 9, 2 + R() * 6, R() * 3, 0, 7);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    });
  };
  patch(130, 700, 70, 170);
  patch(470, 735, 60, 120);
  patch(760, 690, 80, 200);
  patch(930, 735, 50, 100);
  patch(300, 160, 50, 80);
  patch(690, 168, 60, 100);
  patch(900, 330, 18, 40);
  patch(60, 420, 22, 50);
  patch(640, 690, 25, 50);
  // chips along the seams
  for (let i = 0; i < 60; i++) {
    const x = R() * TEX, y = pick([149, 745, 784]) + (R() - 0.5) * 8;
    ctx.fillStyle = pick(["#777", "#8b4a1e", "#5a2810"]);
    wrapX(() => ctx.fillRect(x, y, 2 + R() * 7, 2 + R() * 4));
  }

  // dent: dark rim, bright lip
  blob(190, 470, 70, "rgba(40,8,6,0.45)");
  blob(176, 456, 38, "rgba(230,140,110,0.3)");

  // ----- label (front, centre of the canvas)
  const lx = 332, ly = 290, lw = 360, lh = 340;
  ctx.fillStyle = "#d8cfb4";
  ctx.fillRect(lx, ly, lw, lh);
  ctx.fillStyle = "#26211e";
  ctx.fillRect(lx, ly, lw, 64);
  ctx.fillStyle = "#d8cfb4";
  ctx.font = "bold 44px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("KELDRA", lx + lw / 2, ly + 34);
  ctx.fillStyle = "#6a1610";
  ctx.fillRect(lx, ly + 64, lw, 8);
  ctx.fillStyle = "#26211e";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("DRY CHEMICAL  A  B  C", lx + lw / 2, ly + 96);
  // flame pictogram
  const flame = (x, y, s, col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.bezierCurveTo(x + s * 0.9, y - s * 0.2, x + s * 0.8, y + s * 0.8, x, y + s * 0.9);
    ctx.bezierCurveTo(x - s * 0.8, y + s * 0.8, x - s * 0.9, y - s * 0.1, x - s * 0.15, y - s * 0.45);
    ctx.bezierCurveTo(x - s * 0.1, y - s * 0.7, x, y - s * 0.8, x, y - s);
    ctx.fill();
  };
  ctx.fillStyle = "#f0e8d0";
  ctx.fillRect(lx + 20, ly + 116, 62, 62);
  ctx.strokeStyle = "#a3281e";
  ctx.lineWidth = 4;
  ctx.strokeRect(lx + 20, ly + 116, 62, 62);
  flame(lx + 51, ly + 150, 20, "#b02a1c");
  // four step boxes
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const bx = lx + 98 + i * 64, by = ly + 118;
    ctx.fillStyle = "#efe8d2";
    ctx.fillRect(bx, by, 54, 58);
    ctx.strokeStyle = "#26211e";
    ctx.strokeRect(bx, by, 54, 58);
    ctx.fillStyle = "#26211e";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(String(i + 1), bx + 5, by + 12);
    ctx.beginPath();
    if (i === 0) { ctx.arc(bx + 27, by + 30, 9, 0, 7); ctx.moveTo(bx + 36, by + 30); ctx.lineTo(bx + 48, by + 44); }
    if (i === 1) { ctx.moveTo(bx + 8, by + 46); ctx.quadraticCurveTo(bx + 24, by + 18, bx + 46, by + 30); }
    if (i === 2) { ctx.moveTo(bx + 10, by + 28); ctx.lineTo(bx + 44, by + 24); ctx.moveTo(bx + 14, by + 42); ctx.lineTo(bx + 44, by + 38); }
    if (i === 3) { ctx.moveTo(bx + 10, by + 40); ctx.lineTo(bx + 44, by + 40); ctx.moveTo(bx + 38, by + 34); ctx.lineTo(bx + 46, by + 40); ctx.lineTo(bx + 38, by + 46); }
    ctx.stroke();
  }
  // small print bars
  ctx.fillStyle = "rgba(38,33,30,0.7)";
  for (let i = 0; i < 6; i++) ctx.fillRect(lx + 20, ly + 200 + i * 15, 220 + R() * 100, 5);
  ctx.fillStyle = "#26211e";
  ctx.font = "bold 40px sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("4 KG", lx + lw - 20, ly + lh - 30);
  // age on the label
  ctx.fillStyle = "rgba(150,118,80,0.28)";
  ctx.fillRect(lx, ly, lw, lh);
  const stain = ctx.createLinearGradient(0, ly + 150, 0, ly + lh);
  stain.addColorStop(0, "rgba(90,60,30,0)");
  stain.addColorStop(1, "rgba(90,60,30,0.55)");
  ctx.fillStyle = stain;
  ctx.fillRect(lx, ly + 150, lw, lh - 150);
  for (let i = 0; i < 30; i++) {
    const x = lx + R() * lw, y = ly + R() * 100, len = 60 + R() * 240;
    const g = ctx.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, "rgba(70,45,25,0)");
    g.addColorStop(0.4, "rgba(70,45,25,0.28)");
    g.addColorStop(1, "rgba(70,45,25,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, 1 + R() * 2.5, len);
  }
  // torn bottom-right corner shows the paint (and grime) underneath
  ctx.fillStyle = "#8a2a1e";
  ctx.beginPath();
  ctx.moveTo(lx + lw, ly + lh - 120);
  ctx.lineTo(lx + lw - 30, ly + lh - 90);
  ctx.lineTo(lx + lw - 20, ly + lh - 60);
  ctx.lineTo(lx + lw - 90, ly + lh - 18);
  ctx.lineTo(lx + lw - 110, ly + lh);
  ctx.lineTo(lx + lw, ly + lh);
  ctx.fill();
  blob(lx + lw - 20, ly + lh - 10, 70, "rgba(45,34,22,0.6)");
  // curled top-left corner, lighter
  ctx.fillStyle = "#efe6cc";
  ctx.beginPath();
  ctx.moveTo(lx, ly);
  ctx.lineTo(lx + 30, ly);
  ctx.lineTo(lx, ly + 34);
  ctx.fill();
  // scratches across the label
  ctx.lineWidth = 1;
  for (let i = 0; i < 22; i++) {
    const x = lx + R() * lw, y = ly + R() * lh;
    ctx.strokeStyle = R() < 0.5 ? "rgba(235,225,200,0.6)" : "rgba(40,30,25,0.5)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (R() - 0.3) * 70, y + (R() - 0.5) * 24);
    ctx.stroke();
  }
  // service sticker, mostly peeled
  ctx.fillStyle = "#c9bf9c";
  ctx.fillRect(790, 330, 70, 90);
  ctx.fillStyle = "rgba(40,35,30,0.7)";
  for (let i = 0; i < 5; i++) ctx.fillRect(798, 340 + i * 14, 54, 4);
  ctx.fillStyle = "#8d2a1e";
  ctx.fillRect(820, 380, 40, 40);
  ctx.fillStyle = "rgba(120,80,40,0.35)";
  ctx.fillRect(790, 330, 70, 90);

  // scratches everywhere
  ctx.lineWidth = 1;
  for (let i = 0; i < 110; i++) {
    const x = R() * TEX, y = 160 + R() * 600, len = 8 + R() * 60, a = (R() - 0.5) * 1.2 + (R() < 0.3 ? 1.5 : 0);
    ctx.strokeStyle = R() < 0.6 ? "rgba(220,190,170,0.4)" : "rgba(40,15,10,0.4)";
    wrapX(() => {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    });
  }
  // bare neck at the very top
  ctx.fillStyle = "#6c6a62";
  ctx.fillRect(0, 0, TEX, 12);
  ctx.restore();

  // ----- handle and lever: black powder coat worn to steel and rust
  ctx.fillStyle = "#1c1b1a";
  ctx.fillRect(...RECT.handle);
  ctx.save();
  ctx.beginPath();
  ctx.rect(...RECT.handle);
  ctx.clip();
  const [hx, hy, hw, hh] = RECT.handle;
  for (let i = 0; i < 40; i++) blob(hx + R() * hw, hy + R() * hh, 10 + R() * 40, R() < 0.5 ? "rgba(80,50,30,0.25)" : "rgba(0,0,0,0.3)");
  // grip wear on the top of the handle: z -0.07..0.04, y near 0.50..0.51
  const gz = (z) => hx + ((z + 0.09) / 0.19) * hw;
  const gy = (y) => hy + (1 - (y - 0.43) / 0.09) * hh;
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = R() < 0.7 ? "rgba(150,148,140,0.55)" : "rgba(130,70,30,0.6)";
    ctx.fillRect(gz(-0.07 + R() * 0.11), gy(0.498 + R() * 0.012), 1 + R() * 4, 1 + R() * 2);
  }
  // lever tip rubbed bright, and rust where it joins
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = R() < 0.7 ? "rgba(160,158,150,0.55)" : "rgba(140,70,25,0.65)";
    ctx.fillRect(gz(0.03 + R() * 0.07), gy(0.43 + R() * 0.03), 1 + R() * 4, 1 + R() * 3);
  }
  for (let i = 0; i < 80; i++) {
    ctx.fillStyle = "rgba(120,60,22,0.6)";
    ctx.fillRect(gz(-0.075 + R() * 0.04), gy(0.45 + R() * 0.03), 1 + R() * 3, 1 + R() * 3);
  }
  ctx.restore();

  // ----- valve brass, tarnished with a green bloom and rust
  const [bx0, by0, bw, bh] = RECT.brass;
  ctx.fillStyle = "#7d6a3c";
  ctx.fillRect(...RECT.brass);
  for (let i = 0; i < 24; i++) blob(bx0 + R() * bw, by0 + R() * bh, 8 + R() * 22, R() < 0.5 ? "rgba(70,110,90,0.4)" : "rgba(60,40,20,0.35)");
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = pick(["rgba(130,60,20,0.6)", "rgba(190,170,110,0.5)"]);
    ctx.fillRect(bx0 + R() * bw, by0 + R() * bh, 1 + R() * 3, 1 + R() * 3);
  }

  // ----- gauge face: needle sitting in the red
  const [gx, gy0, gw, gh] = RECT.gauge;
  ctx.fillStyle = "#26231f";
  ctx.fillRect(gx, gy0, gw, gh);
  const cx = gx + 64, cy = gy0 + 64;
  ctx.fillStyle = "#8f8e88";
  ctx.beginPath();
  ctx.arc(cx, cy, 58, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#cfc6a4";
  ctx.beginPath();
  ctx.arc(cx, cy, 50, 0, 7);
  ctx.fill();
  ctx.lineWidth = 9;
  ctx.strokeStyle = "#a3281e";
  ctx.beginPath();
  ctx.arc(cx, cy, 38, Math.PI * 0.75, Math.PI * 1.05);
  ctx.stroke();
  ctx.strokeStyle = "#3d7a3c";
  ctx.beginPath();
  ctx.arc(cx, cy, 38, Math.PI * 1.2, Math.PI * 1.8);
  ctx.stroke();
  ctx.strokeStyle = "#a3281e";
  ctx.beginPath();
  ctx.arc(cx, cy, 38, Math.PI * 1.9, Math.PI * 2.25);
  ctx.stroke();
  ctx.strokeStyle = "#1c1b1a";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - 34, cy + 24);
  ctx.stroke();
  ctx.fillStyle = "#1c1b1a";
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, 7);
  ctx.fill();
  blob(cx + 14, cy + 22, 36, "rgba(80,60,30,0.45)");
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.beginPath();
  ctx.moveTo(cx + 10, cy - 46);
  ctx.lineTo(cx - 6, cy - 6);
  ctx.lineTo(cx - 30, cy + 18);
  ctx.moveTo(cx - 6, cy - 6);
  ctx.lineTo(cx + 22, cy + 8);
  ctx.stroke();

  // ----- hose rubber, mud toward the nozzle end
  const [rx, ry, rw, rh] = RECT.hose;
  ctx.fillStyle = "#161514";
  ctx.fillRect(...RECT.hose);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(90,88,82,${0.1 + R() * 0.2})`;
    ctx.fillRect(rx + R() * rw, ry + R() * rh, 10 + R() * 40, 1 + R() * 2);
  }
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = "rgba(10,8,6,0.8)";
    ctx.fillRect(rx + R() * rw, ry + R() * rh, 1, 4 + R() * 12); // cracks
  }
  const mud = ctx.createLinearGradient(rx + rw * 0.55, 0, rx + rw, 0);
  mud.addColorStop(0, "rgba(70,55,38,0)");
  mud.addColorStop(1, "rgba(70,55,38,0.75)");
  ctx.fillStyle = mud;
  ctx.fillRect(rx + rw * 0.55, ry, rw * 0.45, rh);
  const hg = ctx.createLinearGradient(0, ry, 0, ry + rh); // dusty top
  hg.addColorStop(0, "rgba(150,135,110,0.3)");
  hg.addColorStop(0.3, "rgba(150,135,110,0)");
  ctx.fillStyle = hg;
  ctx.fillRect(rx, ry, rw, rh);

  // ----- nozzle plastic
  const [nx0, ny0, nw, nh] = RECT.nozzle;
  ctx.fillStyle = "#1a1918";
  ctx.fillRect(...RECT.nozzle);
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = `rgba(110,106,96,${0.15 + R() * 0.25})`;
    ctx.fillRect(nx0 + R() * nw, ny0 + R() * nh, 2 + R() * 14, 1 + R() * 2);
  }
  blob(nx0 + 80, ny0 + 30, 30, "rgba(70,55,38,0.6)");

  return cv;
}

// ------------------------------------------------------------------ model
export default function make() {
  const group = new THREE.Group();
  group.name = "fire extinguisher f";

  const cv = paint();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = THREE.RepeatWrapping;

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.1 });
  const mesh = new THREE.Mesh(buildGeometry(), mat);
  mesh.name = "extinguisher";
  group.add(mesh);
  return group;
}
