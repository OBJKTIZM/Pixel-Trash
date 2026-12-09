import * as THREE from "three";

// Dish soap bottle, found: a flat oval green bottle, nearly empty, squeezed in,
// with a push-pull cap crusted with dried soap. Metres, Y up, front +Z.

const SIDES = 12;
const TEX = 512;
const PX_PER_MM = 2; // body art scale: 2 px per mm
const BODY_W = 384; // body strip width in px (the base oval's perimeter, about 192 mm)

function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

// the oval is a rounded rectangle (superellipse) so the wide faces read flat
function ovalPoint(i, rx, rz) {
  const a = (i / SIDES) * Math.PI * 2;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const e = 2 / 2.6;
  return [rx * Math.sign(c) * Math.pow(Math.abs(c), e), rz * Math.sign(s) * Math.pow(Math.abs(s), e)];
}

// u around the body by arc length of the fullest oval, so print keeps its proportions
const REF_U = (() => {
  const pts = [];
  for (let i = 0; i <= SIDES; i++) pts.push(ovalPoint(i % SIDES, 37.5, 22.5));
  const cum = [0];
  for (let i = 1; i <= SIDES; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const total = cum[SIDES];
  return cum.map((c) => (c / total) * BODY_W);
})();

function drawTexture() {
  const cv = makeCanvas(TEX, TEX);
  const g = cv.getContext("2d");
  g.clearRect(0, 0, TEX, TEX);

  // plastic: green tint, see-through (alpha ~0.5)
  g.fillStyle = "rgba(78,168,96,0.5)";
  g.fillRect(0, 0, BODY_W, 430);

  // thicker plastic toward the sides of the oval reads darker
  for (const cx of [0, BODY_W / 2, BODY_W]) {
    const gr = g.createLinearGradient(cx - 34, 0, cx + 34, 0);
    gr.addColorStop(0, "rgba(30,100,55,0)");
    gr.addColorStop(0.5, "rgba(30,100,55,0.42)");
    gr.addColorStop(1, "rgba(30,100,55,0)");
    g.fillStyle = gr;
    g.fillRect(cx - 34, 0, 68, 430);
  }

  // sun fade and scuffs
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * BODY_W;
    const y = Math.random() * 400;
    g.strokeStyle = `rgba(230,240,225,${0.1 + Math.random() * 0.15})`;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.5) * 10);
    g.stroke();
  }

  // ---- labels: front centred at BODY_W*0.75, back at BODY_W*0.25 ----
  const label = (cx, front) => {
    const w = 104;
    const x0 = cx - w / 2;
    const y0 = 100; // label top (about y=162 mm)
    const h = 210; // down to about y=57 mm
    // label film, faded, a torn lower corner is left see-through
    g.fillStyle = front ? "rgba(246,238,176,0.96)" : "rgba(232,226,170,0.94)";
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x0 + w, y0);
    g.lineTo(x0 + w, y0 + h - 40);
    g.lineTo(x0 + w - 36, y0 + h - 22);
    g.lineTo(x0 + w - 56, y0 + h);
    g.lineTo(x0, y0 + h);
    g.closePath();
    g.fill();
    // green wave band
    g.fillStyle = "rgba(46,140,76,0.95)";
    g.beginPath();
    g.moveTo(x0, y0 + 118);
    for (let k = 0; k <= 8; k++) g.lineTo(x0 + (w * k) / 8, y0 + 118 + (k % 2 ? -10 : 6));
    g.lineTo(x0 + w, y0 + h);
    g.lineTo(x0, y0 + h);
    g.closePath();
    g.fill();
    g.textAlign = "center";
    if (front) {
      g.fillStyle = "rgba(30,110,60,0.96)";
      g.font = "bold 29px sans-serif";
      g.fillText("SUDSY", cx, y0 + 40);
      g.font = "bold 14px sans-serif";
      g.fillText("DISH LIQUID", cx, y0 + 60);
      // lemon
      g.fillStyle = "rgba(244,206,40,0.98)";
      g.beginPath();
      g.ellipse(cx, y0 + 90, 26, 17, -0.3, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "rgba(60,150,70,0.98)";
      g.beginPath();
      g.ellipse(cx + 24, y0 + 74, 10, 5, 0.6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "rgba(250,250,240,0.96)";
      g.font = "bold 13px sans-serif";
      g.fillText("600 ml", cx, y0 + 160);
      g.font = "11px sans-serif";
      g.fillText("cuts grease fast", cx, y0 + 180);
    } else {
      g.fillStyle = "rgba(30,110,60,0.9)";
      g.font = "bold 14px sans-serif";
      g.fillText("SUDSY", cx, y0 + 26);
      g.font = "10px sans-serif";
      for (let k = 0; k < 5; k++) g.fillText("rinse well after use", cx, y0 + 46 + k * 12);
      g.fillStyle = "rgba(40,40,40,0.8)";
      for (let k = 0; k < 14; k++) g.fillRect(cx - 26 + k * 4 + (k % 3), y0 + 130, 2, 26);
      g.fillStyle = "rgba(250,250,240,0.9)";
      g.font = "10px sans-serif";
      g.fillText("keep out of reach", cx, y0 + 184);
    }
    // wear
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(150,140,100,${0.05 + Math.random() * 0.12})`;
      g.fillRect(x0 + Math.random() * w, y0 + Math.random() * h, 2 + Math.random() * 14, 1 + Math.random() * 2);
    }
  };
  label(BODY_W * 0.75, true);
  label(BODY_W * 0.25, false);

  // the soap left in the bottom (about 28 mm deep, y 7..35 mm), more opaque
  const poolTop = (212 - 36) * PX_PER_MM;
  g.fillStyle = "rgba(205,226,70,0.88)";
  g.fillRect(0, poolTop, BODY_W, 430 - poolTop);
  g.fillStyle = "rgba(240,248,150,0.5)";
  g.fillRect(0, poolTop, BODY_W, 4);
  // dried streaks of soap above the pool
  for (let i = 0; i < 24; i++) {
    const x = Math.random() * BODY_W;
    g.fillStyle = `rgba(215,230,95,${0.2 + Math.random() * 0.3})`;
    g.fillRect(x, poolTop - 10 - Math.random() * 60, 1 + Math.random() * 3, 12 + Math.random() * 60);
  }

  // squeeze creases near the waist, light on the plastic
  g.strokeStyle = "rgba(235,245,230,0.5)";
  g.lineWidth = 2;
  for (const cx of [BODY_W * 0.5, BODY_W * 0.75]) {
    g.beginPath();
    g.moveTo(cx - 25, (212 - 118) * 2);
    g.quadraticCurveTo(cx, (212 - 108) * 2, cx + 25, (212 - 120) * 2);
    g.stroke();
  }

  // ---- flat patches on the right, for the cap and bottom ----
  g.fillStyle = "rgb(236,230,200)"; // cap: dirty cream
  g.fillRect(396, 0, 40, 40);
  g.fillStyle = "rgb(205,185,120)"; // dried soap crust
  g.fillRect(446, 0, 40, 40);
  g.fillStyle = "rgb(190,170,100)";
  for (let i = 0; i < 20; i++) g.fillRect(446 + Math.random() * 36, Math.random() * 36, 4, 4);
  g.fillStyle = "rgb(196,214,80)"; // soap on the bottom
  g.fillRect(396, 60, 40, 40);
  g.fillStyle = "rgb(60,70,40)"; // inside the spout
  g.fillRect(446, 60, 40, 40);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const uvPx = (x, y) => [x / TEX, 1 - y / TEX];
const PATCH = {
  cap: uvPx(416, 20),
  crust: uvPx(466, 20),
  pool: uvPx(416, 80),
  hole: uvPx(466, 80),
};

function ringGeometry(rings, uvOf) {
  // rings: [{y, pts:[[x,z]*SIDES]}], banded, 13 verts per ring (seam doubled)
  const pos = [];
  const uv = [];
  const idx = [];
  rings.forEach((r) => {
    for (let i = 0; i <= SIDES; i++) {
      const p = r.pts[i % SIDES];
      pos.push(p[0], r.y, p[1]);
      uv.push(...uvOf(r, i));
    }
  });
  for (let j = 0; j < rings.length - 1; j++) {
    for (let i = 0; i < SIDES; i++) {
      const a = j * (SIDES + 1) + i;
      const b = a + 1;
      const c = a + (SIDES + 1);
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  return { pos, uv, idx };
}

function toGeometry({ pos, uv, idx }) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function fixSeam(g, ringCount) {
  const n = g.attributes.normal;
  for (let j = 0; j < ringCount; j++) {
    const a = j * (SIDES + 1);
    const b = a + SIDES;
    const v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
}

export default function make() {
  const tex = drawTexture();
  const group = new THREE.Group();
  const M = 0.001;

  // ---- body: rings from base to neck (mm) ----
  // [y, half width, half depth]
  const spec = [
    [0, 33, 19.5],
    [7, 37.5, 22.5],
    [60, 37.5, 22.5],
    [112, 31, 20.5],
    [165, 35.5, 21.5],
    [197, 29.5, 20],
    [212, 16.5, 16.5],
  ];
  const rings = spec.map(([y, rx, rz]) => {
    const circle = rx === rz;
    const pts = [];
    for (let i = 0; i < SIDES; i++) {
      if (circle) {
        const a = (i / SIDES) * Math.PI * 2;
        pts.push([Math.cos(a) * rx, Math.sin(a) * rz]);
      } else {
        pts.push(ovalPoint(i, rx, rz));
      }
    }
    return { y, pts };
  });

  // squeezed in: the left side caved at the hips and waist, the front dented low
  const dent = (ringIdx, ids, dx, dz) => {
    ids.forEach((i) => {
      const p = rings[ringIdx].pts[i];
      p[0] += dx * Math.sign(-p[0] || 1);
      p[1] += dz * Math.sign(-p[1] || 1);
    });
  };
  dent(2, [5, 6, 7], 7.5, 0); // left side, hips
  dent(3, [5, 6, 7], 9.5, 0); // left side, waist
  dent(3, [4], 5, 0);
  dent(2, [2, 3, 4], 0, 4.5); // front dent (+Z moves in)
  dent(1, [5, 6, 7], 3, 0);
  // the right side bulges a little as the bottle is held crooked
  rings[2].pts[0][0] += 1.5;
  rings[3].pts[0][0] += 2;

  const body = ringGeometry(rings, (r, i) => {
    const u = BODY_W - REF_U[i]; // mirrored so print reads from outside
    const v = r.y === 212 ? 212 : r.y;
    return uvPx(u, (212 - v) * PX_PER_MM);
  });
  // scale mm to m
  for (let i = 0; i < body.pos.length; i++) body.pos[i] *= M;
  const bodyGeo = toGeometry(body);
  fixSeam(bodyGeo, rings.length);

  // bottom: a fan, soap showing through
  const bot = { pos: [0, 0, 0], uv: [...PATCH.pool], idx: [] };
  for (let i = 0; i < SIDES; i++) {
    const p = rings[0].pts[i];
    bot.pos.push(p[0] * M, 0, p[1] * M);
    bot.uv.push(...PATCH.pool);
  }
  for (let i = 0; i < SIDES; i++) bot.idx.push(0, 1 + i, 1 + ((i + 1) % SIDES));
  const botGeo = toGeometry(bot);

  const bodyMat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    roughness: 0.28,
    metalness: 0,
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.name = "bottle";
  group.add(bodyMesh);
  const botMesh = new THREE.Mesh(botGeo, bodyMat);
  botMesh.name = "base";
  group.add(botMesh);

  // ---- push-pull cap ----
  const circ = (r) => {
    const pts = [];
    for (let i = 0; i < SIDES; i++) {
      const a = (i / SIDES) * Math.PI * 2;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return pts;
  };
  const capRings = [
    { y: 211, pts: circ(17.5), uv: PATCH.cap }, // flared skirt
    { y: 215, pts: circ(16.5), uv: PATCH.cap },
    { y: 220, pts: circ(16), uv: PATCH.cap },
    { y: 222, pts: circ(10.5), uv: PATCH.crust }, // shoulder of the cap
    { y: 230, pts: circ(10), uv: PATCH.crust }, // the pulled-up spout
  ];
  const cap = ringGeometry(capRings, (r) => r.uv);
  for (let i = 0; i < cap.pos.length; i++) cap.pos[i] *= M;
  // spout opening: the top fan sinks to a dark hole
  const base = cap.pos.length / 3;
  cap.pos.push(0, 228.5 * M, 0);
  cap.uv.push(...PATCH.hole);
  const top = capRings[capRings.length - 1];
  for (let i = 0; i < SIDES; i++) {
    cap.pos.push(top.pts[i][0] * M, top.y * M, top.pts[i][1] * M);
    cap.uv.push(...PATCH.crust);
  }
  for (let i = 0; i < SIDES; i++) cap.idx.push(base, base + 1 + ((i + 1) % SIDES), base + 1 + i);
  const capGeo = toGeometry(cap);
  fixSeam(capGeo, capRings.length);
  const capMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0 });
  const capMesh = new THREE.Mesh(capGeo, capMat);
  capMesh.name = "cap";
  group.add(capMesh);

  // dried soap: a drip lump down the front of the cap's skirt
  const lump = new THREE.BufferGeometry();
  const lp = [
    [-3.5, 219, 16.3],
    [3.5, 219, 16.3],
    [0, 223, 16.0],
    [0.5, 211.5, 18.8],
  ].map((p) => p.map((v) => v * M));
  lump.setAttribute("position", new THREE.Float32BufferAttribute(lp.flat(), 3));
  lump.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute([...PATCH.crust, ...PATCH.crust, ...PATCH.crust, ...PATCH.crust], 2)
  );
  lump.setIndex([0, 3, 1, 1, 3, 2, 2, 3, 0, 0, 1, 2]);
  lump.computeVertexNormals();
  const lumpMesh = new THREE.Mesh(lump, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide }));
  lumpMesh.name = "dried soap";
  group.add(lumpMesh);

  return group;
}
