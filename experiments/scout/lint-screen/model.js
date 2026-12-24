import * as THREE from "three";

// Lint screen. Worked out in millimetres: x across, z along (+z is the pull handle), y up.

const S = 512;
const HALF = 57, RAIL = 11, THICK = 9;          // frame half width, rail width, rail depth
const Z0 = -210, ZH = 150, Z1 = 210;            // far tip, frame meets handle, front of handle
const BREAK_Z = 82;

const rise = z => 9 * (z - Z0) / (ZH - Z0);     // underside of the frame: far tip on the ground
// The snapped rail splays out and drops toward the break.
const bend = z => Math.max(0, Math.min(1, (z + 198) / (BREAK_Z + 198)));
const railX = z => HALF + 7 * bend(z);
const railY = z => rise(z) - (rise(BREAK_Z) - 0.3) * bend(z);

// ---------------------------------------------------------------- texture layout
const uvTop  = (x, z) => [84 + x * 1.2, (z + 213) * 1.2];          // frame, seen from above
const uvLint = (x, z) => [84 + x * 1.11, (z + 213) * 1.2];         // inside the frame column
const uvMesh = (x, z) => [244 + x * 1.33, (z + 202) * 1.36 + 6];
const uvHand = (x, z) => [323 + (z - ZH) * 2.42, 6 + (x + 65) * 2.42];
const uvUnder = (x, z) => [323 + (x + 65) * 1.15, 334 + (z - ZH) * 1.15];
const uvWall = (h, len) => [481 + h * 1.35, 3 + len * 1.3];
const uvSide = (h, len) => [492.5 + h * 0.92, 3 + len * 1.3];
const uvSnap = (a, b) => [482 + a * 22, 492 + b * 16];

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const r = rng(41);

  const dab = (x, y, rad, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  const clipped = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };
  // soft ragged patch of many faint dabs
  const grime = (x, y, sx, sy, n, rgb = "112,88,52", a = 0.09, rad = 4) => {
    for (let i = 0; i < n; i++) {
      const u = (r() + r() + r()) / 1.5 - 1, v = (r() + r() + r()) / 1.5 - 1;
      dab(x + u * sx, y + v * sy, rad * (0.4 + r()), rgb, a * (0.5 + r()));
    }
  };

  // ---- yellowed white plastic: frame column, handle patch, wall strip
  for (const [x, y, w, h] of [[0, 0, 170, 512], [320, 0, 154, 420], [476, 0, 36, 512]]) {
    clipped(x, y, w, h, () => {
      g.fillStyle = "#cdc6ab"; g.fillRect(x, y, w, h);
      const n = Math.round(w * h / 700);
      for (let i = 0; i < n; i++) {
        const c = r();
        dab(x + r() * w, y + r() * h, 10 + r() * 30, c < 0.45 ? "228,226,212" : c < 0.8 ? "176,152,98" : "146,136,112", 0.13 + r() * 0.1);
      }
    });
  }

  // ---- frame column: corner dirt, crack
  clipped(0, 0, 170, 512, () => {
    for (const sx of [-1, 1]) {
      let [x, y] = uvTop(sx * 47, ZH - 2); grime(x, y, 12, 17, 130);
      [x, y] = uvTop(sx * 47, -198); grime(x, y, 11, 15, 110);
      // thin line of dirt along the inner lip
      for (let z = -196; z < ZH; z += 2.5) {
        const [px, py] = uvTop(sx * (HALF - RAIL + 0.8) + (sx > 0 ? railX(z) - HALF : 0), z);
        dab(px, py, 1.8 + r() * 2.2, "108,88,56", 0.12 + r() * 0.14);
      }
    }
    for (const sx of [-1, 1]) for (const [az, n] of [[ZH - 4, 150], [-197, 140]]) {
      let [x, y] = uvTop(sx * 49, az); grime(x, y, 9, 44, n, "126,100,56", 0.085, 5);
      if (az < 0) { [x, y] = uvTop(sx * 36, -204); grime(x, y, 28, 7, 90, "126,100,56", 0.085, 5); }
    }
    // hairline running from the snapped edge of the near stub
    g.strokeStyle = "rgba(78,62,40,0.85)";
    let p = uvTop(52, 107);
    const pts = [[52.6, 112], [51.2, 117], [52, 123], [51.4, 128]];
    pts.forEach(([x, z], i) => {
      const q = uvTop(x, z);
      g.lineWidth = 1.5 - i * 0.33; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); p = q;
    });
    const [bx, by] = uvTop(55, 107); grime(bx, by, 7, 8, 45);
    const [cx, cy] = uvTop(62, 78); grime(cx, cy, 8, 10, 55);
  });

  // ---- handle top
  clipped(320, 0, 154, 326, () => {
    // canvas now takes (x, z) in mm
    g.save();
    g.setTransform(0, 2.42, 2.42, 0, 323 - ZH * 2.42, 6 + 65 * 2.42);
    // moulded step where the frame joins
    g.lineWidth = 1.1;
    g.strokeStyle = "rgba(96,78,46,0.55)"; g.beginPath(); g.moveTo(-62, 154); g.lineTo(62, 154); g.stroke();
    g.strokeStyle = "rgba(246,242,224,0.75)"; g.beginPath(); g.moveTo(-62, 155.2); g.lineTo(62, 155.2); g.stroke();
    // raised lip round the finger slot
    const lip = (d, col, w) => {
      g.strokeStyle = col; g.lineWidth = w; g.lineJoin = "round"; g.beginPath();
      g.moveTo(-36 - d * 1.3, 180 - d); g.lineTo(36 + d * 1.3, 180 - d);
      g.lineTo(30 + d, 196 + d); g.lineTo(-30 - d, 196 + d); g.closePath(); g.stroke();
    };
    lip(3.6, "rgba(104,84,50,0.45)", 1.3);
    lip(2.3, "rgba(248,244,228,0.8)", 1.4);
    // faded moulded print
    g.textAlign = "center"; g.textBaseline = "middle";
    const word = (t, z, size) => {
      g.font = `bold ${size}px Arial, Helvetica, sans-serif`;
      g.fillStyle = "rgba(250,246,230,0.9)"; g.fillText(t, 0.35, z + 0.5);
      g.fillStyle = "rgba(94,86,68,0.82)"; g.fillText(t, 0, z);
    };
    word("CLEAN SCREEN", 162.6, 10);
    word("BEFORE EVERY LOAD", 172, 7);
    g.restore();
    // thumb dirt at the grip
    let [x, y] = uvHand(8, 197); grime(x, y, 22, 66, 300, "106,82,50", 0.125, 6);
    [x, y] = uvHand(-12, 178); grime(x, y, 12, 34, 110, "106,82,50", 0.1, 5);
    const AGE = "126,100,56";
    const hem = [[-65, ZH + 2], [65, ZH + 2], [65, 196], [51, Z1], [-51, Z1], [-65, 196]];
    hem.forEach((p, i) => {
      const q = hem[(i + 1) % hem.length];
      const n = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (let t = 0; t < n; t += 1.5) {
        const w = Math.exp(-((Math.min(t, n - t) / 20) ** 2));
        [x, y] = uvHand(p[0] + (q[0] - p[0]) * t / n, p[1] + (q[1] - p[1]) * t / n);
        grime(x, y, 6 + 9 * w, 6 + 9 * w, 3 + Math.round(9 * w), AGE, 0.055 + 0.03 * w, 6);
      }
    });
    const rim = [[-36, 180], [36, 180], [30, 196], [-30, 196]];
    rim.forEach((a, i) => {
      const b = rim[(i + 1) % 4];
      for (let t = 0; t < 1; t += 0.025) {
        [x, y] = uvHand(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
        grime(x, y, 6, 6, 5, AGE, i === 2 ? 0.15 : 0.1, 4);
      }
    });
  });

  // ---- walls: browner low down, dirt at the foot
  clipped(476, 0, 36, 486, () => {
    g.fillStyle = "rgba(150,122,72,0.2)"; g.fillRect(476, 0, 36, 486);
    for (let y = 0; y < 486; y += 2) dab(480 + r() * 3, y, 3 + r() * 5, "106,84,50", 0.14 + r() * 0.2);
  });
  clipped(491, 0, 21, 486, () => {
    for (const len of [0, 130, 176, 196, 298, 318, 364])
      grime(496, 3 + len * 1.3, 11, 32, 110, "122,96,54", 0.075, 6);
  });
  // fresh pale break
  g.fillStyle = "#e6e0c8"; g.fillRect(476, 488, 36, 24);
  clipped(476, 488, 36, 24, () => grime(494, 505, 18, 8, 50, "128,106,70", 0.12, 3));

  // ---- mesh: grey threads with real holes
  clipped(172, 0, 144, 512, () => {
    g.fillStyle = "#63666a";
    const [sx, sy] = uvMesh(36, 94);
    const thread = (x, y) => {
      const k = Math.exp(-(((x - sx) / 34) ** 2 + ((y - sy) / 46) ** 2));
      return [x + 13 * k, y + 14 * k];
    };
    g.strokeStyle = "#63666a"; g.lineWidth = 2.6;
    const run = (ax, ay, dx, dy, n) => {
      g.beginPath();
      for (let i = 0; i <= n; i++) g.lineTo(...thread(ax + dx * i, ay + dy * i));
      g.stroke();
    };
    for (let x = 149; x < 330; x += 8) run(x, -24, 0, 4, 140);
    for (let y = -24; y < 540; y += 8) run(148, y, 4, 0, 46);
    g.globalCompositeOperation = "source-atop";
    for (let i = 0; i < 90; i++) dab(172 + r() * 144, r() * 512, 10 + r() * 24, r() < 0.5 ? "156,160,162" : "54,56,58", 0.3);
    // caught dirt where the mesh bellies, and shade under the curl
    let [x, y] = uvMesh(36, 94); grime(x, y, 20, 22, 130, "70,62,48", 0.1, 6);
    dab(...uvMesh(34, 94), 46, "26,28,30", 0.62);
    for (let px = -48; px <= 48; px += 4) { const [a, b] = uvMesh(px, 43 + px * 0.06 + r() * 6); dab(a, b, 10 + r() * 6, "30,28,28", 0.42); }
    for (let z = -194; z < 46; z += 4) for (const sx of [-46, 46]) dab(...uvMesh(sx, z), 9, "30,28,28", 0.34);
    g.globalCompositeOperation = "source-over";
  });

  // ---- felted dryer lint: warm grey, a torn tufted outline, a round shade on the rolled edge
  {
    const X0 = 31, W = 106, Y0 = 18, H = 340;
    const canvas = () => { const c = document.createElement("canvas"); c.width = c.height = S; return [c, c.getContext("2d", { willReadFrequently: true })]; };
    const [, l] = canvas();
    l.fillStyle = "#878482"; l.fillRect(X0, Y0, W, H);
    const soft = (x, y, rad, rgb, a) => {
      const gr = l.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
      l.fillStyle = gr; l.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    };
    // small soft clumps, then matted fibres
    for (let i = 0; i < 900; i++) soft(X0 + r() * W, Y0 + r() * H, 2 + r() * 4, r() < 0.5 ? "160,156,152" : "108,105,106", 0.3);
    l.lineCap = "round";
    const stroke = (x, y, len, a, col, w) => {
      l.strokeStyle = col; l.lineWidth = w; l.beginPath(); l.moveTo(x, y);
      l.quadraticCurveTo(x + Math.cos(a) * len * 0.5 - Math.sin(a) * len * 0.3, y + Math.sin(a) * len * 0.5 + Math.cos(a) * len * 0.3,
        x + Math.cos(a) * len, y + Math.sin(a) * len);
      l.stroke();
    };
    for (let i = 0; i < 2200; i++)
      stroke(X0 + r() * W, Y0 + r() * H, 2 + r() * 4, r() * 6.3,
        r() < 0.55 ? `rgba(178,174,170,${0.12 + r() * 0.2})` : `rgba(84,82,86,${0.1 + r() * 0.18})`, 0.7 + r() * 0.6);
    // a few coloured fibre flecks and three pale hairs
    const fleck = ["150,74,66", "66,88,128", "166,136,66", "92,118,92"];
    for (let i = 0; i < 34; i++)
      stroke(X0 + 8 + r() * (W - 16), Y0 + 8 + r() * 250, 2 + r() * 2.5, r() * 6.3, `rgba(${fleck[i % 4]},0.95)`, 1.5);
    for (const [x, z, len, a] of [[-24, -128, 17, 0.5], [17, -62, 20, 2.3], [-6, -18, 14, -0.4]])
      stroke(...uvLint(x, z), len, a, "rgba(214,207,192,0.9)", 1.1);

    // torn outline: a core, soft tufts all round it, a few loose fibres
    const [, m] = canvas();
    const core = [[-43, -193], [43, -193], [43, 57], [2, 53], [-43, 47]].map(p => uvLint(...p));
    m.fillStyle = m.strokeStyle = "#fff";
    m.beginPath(); core.forEach(p => m.lineTo(...p)); m.closePath(); m.fill();
    m.lineCap = "round";
    core.forEach((p, i) => {
      const q = core[(i + 1) % core.length];
      const dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy);
      const ox = dy / n, oy = -dx / n;              // outward
      for (let t = 0; t < n; t += 2.5 + r() * 4.5) {
        const x = p[0] + dx * t / n, y = p[1] + dy * t / n, o = r() * 3 - 1;
        m.beginPath(); m.arc(x + ox * o, y + oy * o, 1.3 + r() * r() * 3, 0, 7); m.fill();
        if (r() < 0.35) {
          m.lineWidth = 1.3; m.beginPath(); m.moveTo(x, y);
          m.lineTo(x + ox * (3 + r() * 3.5) + r() * 4 - 2, y + oy * (3 + r() * 3.5) + r() * 4 - 2); m.stroke();
        }
      }
    });

    // shade: under the lifted edge, round the roll, and in the fringe
    const img = l.getImageData(X0, Y0, W, H), d = img.data;
    const mask = m.getImageData(X0, Y0, W, H).data;
    const solid = (i, j) => i >= 0 && j >= 0 && i < W && j < H && mask[(j * W + i) * 4 + 3] > 110;
    const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
    const across = (x, a, b, c) => x < 0 ? lerp(a, b, (x + 46.5) / 46.5) : lerp(b, c, x / 46.5);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = (X0 + i - 84) / 1.11, z = (Y0 + j) / 1.2 - 213;
      const bend = across(x, 34, 33, 34), crest = across(x, 42, 41, 43), tip = across(x, 50, 56, 60);
      let k = 1;
      if (z < bend) k = 1 - 0.24 * Math.exp(-(((z - 17) / 10) ** 2)) - 0.2 * Math.max(0, 1 - (bend - z) / 6);
      else {
        // one round sweep: dark underneath, lit on the shoulder, turning away again at the lip
        const t = Math.min(1, (z - bend) / (tip - bend));
        k = t < 0.6 ? lerp(0.7, 1.11, Math.sin(t / 0.6 * Math.PI / 2)) : lerp(0.82, 1.11, Math.cos((t - 0.6) / 0.4 * Math.PI / 2));
      }
      if (!(solid(i - 3, j) && solid(i + 3, j) && solid(i, j - 3) && solid(i, j + 3))) k *= 0.88;
      const n = (j * W + i) * 4;
      d[n] *= k; d[n + 1] *= k; d[n + 2] *= k;
      d[n + 3] = solid(i, j) ? 255 : 0;
    }
    g.clearRect(X0, Y0, W, H);
    g.putImageData(img, X0, Y0);
  }

  // ---- very fine grain over everything that is solid
  const img = g.getImageData(0, 0, S, S), d = img.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    const k = 1 + (r() - 0.5) * 0.085;
    d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- geometry helpers
// A corner is [x, y, z, [px, py]].
function soup() {
  const pos = [], uv = [];
  const V = a => new THREE.Vector3(a[0], a[1], a[2]);
  // tri wound so that it faces `out`
  const tri = (a, b, c, out) => {
    const n = V(b).sub(V(a)).cross(V(c).sub(V(a)));
    if (out && n.dot(new THREE.Vector3(...out)) < 0) [b, c] = [c, b];
    for (const p of [a, b, c]) {
      pos.push(p[0] / 1000, p[1] / 1000, p[2] / 1000);
      uv.push(p[3][0] / S, 1 - p[3][1] / S);
    }
  };
  const quad = (a, b, c, d, out) => { tri(a, b, c, out); tri(a, c, d, out); };
  const geo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  };
  return { tri, quad, geo };
}

// flat polygon (optionally holed) lifted onto a surface
function cap(s, outline, holes, y, map, out) {
  const v2 = p => new THREE.Vector2(p[0], p[1]);
  const all = outline.concat(...holes);
  const faces = THREE.ShapeUtils.triangulateShape(outline.map(v2), holes.map(h => h.map(v2)));
  for (const f of faces) {
    const [a, b, c] = f.map(i => { const [x, z] = all[i]; return [x, y(x, z), z, map(x, z)]; });
    s.tri(a, b, c, out);
  }
}

function solids() {
  const s = soup();

  // ---- frame: the long U (far end and both sides up to the break), then the stub past it
  const xi = HALF - RAIL;
  const P = (x, z, y0) => ({ x, z, y0 });
  const outer = [
    P(-HALF, ZH, rise(ZH)), P(-HALF, -195, rise(-195)), P(-43, Z0, 0), P(43, Z0, 0),
    P(HALF, -198, railY(-198)), P(railX(74), 74, railY(74)),
  ];
  const inner = [
    P(railX(90) - RAIL, 90, railY(90)), P(xi, -199, rise(-199)), P(-xi, -199, rise(-199)), P(-xi, ZH, rise(ZH)),
  ];
  const loop = outer.concat(inner);
  const flat = loop.map(p => [p.x, p.z]);
  const under = new Map(loop.map(p => [p.x + "," + p.z, p.y0]));
  cap(s, flat, [], (x, z) => under.get(x + "," + z) + THICK, uvTop, [0, 1, 0]);
  cap(s, flat, [], (x, z) => under.get(x + "," + z), uvTop, [0, -1, 0]);

  let len = 0;
  const wall = (a, b, out, restart) => {
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    if (restart || len + l > 370) len = 0;
    s.quad(
      [a.x, a.y0, a.z, uvWall(0, len)], [b.x, b.y0, b.z, uvWall(0, len + l)],
      [b.x, b.y0 + THICK, b.z, uvWall(THICK, len + l)], [a.x, a.y0 + THICK, a.z, uvWall(THICK, len)], out);
    len += l;
  };
  const outs = [[-1, 0, 0], [-1, 0, -1], [0, 0, -1], [1, 0, -1], [1, 0, 0]];
  for (let i = 0; i < 5; i++) wall(outer[i], outer[i + 1], outs[i]);
  wall(inner[0], inner[1], [-1, 0, 0], true);
  wall(inner[1], inner[2], [0, 0, 1], true);
  wall(inner[2], inner[3], [1, 0, 0], true);

  const snapFace = (a, b, out) => s.quad(
    [a.x, a.y0, a.z, uvSnap(0, 0)], [b.x, b.y0, b.z, uvSnap(1, 0)],
    [b.x, b.y0 + THICK, b.z, uvSnap(1, 1)], [a.x, a.y0 + THICK, a.z, uvSnap(0, 1)], out);
  snapFace(outer[5], inner[0], [0, 0, 1]);

  // near stub: still on the handle, its end dropped a little
  const a = P(HALF, ZH, rise(ZH)), b = P(HALF - 2.5, 100, rise(100) - 2.4);
  const c = P(xi - 2.5, 114, rise(114) - 1.6), d = P(xi, ZH, rise(ZH));
  const face = (up, out) => s.quad(...[a, b, c, d].map(p => [p.x, p.y0 + up, p.z, uvTop(p.x, p.z)]), out);
  face(THICK, [0, 1, 0]);
  face(0, [0, -1, 0]);
  wall(a, b, [1, 0, 0], true);
  wall(c, d, [-1, 0, 0], true);
  snapFace(b, c, [0, 0, -1]);

  // ---- pull handle with a finger slot through it
  const hand = [[-65, ZH], [65, ZH], [65, 196], [51, Z1], [-51, Z1], [-65, 196]];
  const slot = [[-36, 180], [36, 180], [30, 196], [-30, 196]];
  cap(s, hand, [slot], () => 20, uvHand, [0, 1, 0]);
  cap(s, hand, [slot], () => 0, uvUnder, [0, -1, 0]);
  const sides = (pts, outward) => {
    let l = 0;
    const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length, cz = pts.reduce((t, p) => t + p[1], 0) / pts.length;
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const n = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (l + n > 370) l = 0;
      const out = [((p[0] + q[0]) / 2 - cx) * outward, 0, ((p[1] + q[1]) / 2 - cz) * outward];
      s.quad(
        [p[0], 0, p[1], uvSide(0, l)], [q[0], 0, q[1], uvSide(0, l + n)],
        [q[0], 20, q[1], uvSide(20, l + n)], [p[0], 20, p[1], uvSide(20, l)], out);
      l += n;
    });
  };
  sides(hand, 1);
  sides(slot, -1);
  return s.geo();
}

function meshSheet() {
  const s = soup();
  const mid = z => rise(z) + 4.5;
  const V = (x, y, z) => [x, y, z, uvMesh(x, z)];
  const xr = z => railX(z) - RAIL + 1.2;
  const yr = z => railY(z) + 4.5;
  const xl = -(HALF - RAIL + 1.2);
  // near panel, bellying down through the gap in the rail
  const belly = V(24, 1.2, 93);
  const ring = [
    V(xl, mid(ZH), ZH), V(-xl, mid(ZH), ZH), V(-xl - 2.4, mid(108) - 2, 108), V(58, 0.4, 96),
    V(xr(BREAK_Z), yr(BREAK_Z), BREAK_Z), V(xr(40), yr(40), 40), V(xl, mid(40), 40),
  ];
  ring.forEach((p, i) => s.tri(belly, p, ring[(i + 1) % ring.length], [0, 1, 0]));
  // far panel
  s.quad(V(xl, mid(40), 40), V(xr(40), yr(40), 40), V(-xl, mid(-200), -200), V(xl, mid(-200), -200), [0, 1, 0]);
  return s.geo();
}

function lintSheet() {
  // rows from the far end to the curled edge; [x, height above the mesh, z, unrolled z]
  const mid = z => rise(z) + 4.5;
  const rows = [
    [[-46.5, 1.2, -198, -198], [0, 1.8, -198, -198], [46.5, 1.2, -198, -198]],
    [[-46.5, 2.2, 6, 6], [-2, 3.8, 0, 0], [46.5, 1.6, -2, -2]],
    [[-46.5, 3.0, 34, 34], [0, 4.6, 32, 33], [46.5, 4.4, 33, 34]],
    [[-46.5, 6.0, 40, 42], [1, 10.0, 39, 41], [46, 11.0, 41, 43]],
    [[-45, 8.0, 34, 50], [2, 11.6, 23, 56], [43, 13.0, 24, 60]],
  ];
  const pos = [], uv = [], idx = [];
  for (const row of rows) for (const [x, h, z, zu] of row) {
    // the far rows droop with the snapped rail on the right
    pos.push(x / 1000, (mid(z) + h - (x > 20 ? (rise(z) - railY(z)) * 0.45 : 0)) / 1000, z / 1000);
    const [px, py] = uvLint(x, zu);
    uv.push(px / S, 1 - py / S);
  }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < 2; i++) {
    const a = j * 3 + i, b = a + 1, c = a + 3, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export default function make() {
  const map = paint();
  const plastic = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0 });
  const thin = new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0, alphaTest: 0.4, side: THREE.DoubleSide });
  plastic.name = "yellowed plastic";
  thin.name = "mesh and lint";

  const group = new THREE.Group();
  group.name = "lint screen";
  for (const [name, geo, mat] of [["frame and handle", solids(), plastic], ["mesh", meshSheet(), thin], ["lint", lintSheet(), thin]]) {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    group.add(m);
  }
  return group;
}
