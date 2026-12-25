import * as THREE from "three";

// Cassette answering machine, 220 x 160 x 50 mm. Lid hanging by its left hinge,
// one key sunk, wood-look strip peeling at the right end.

const MM = 0.001;
const S = 1.9; // texture pixels per mm on the top

// case side profile [z, y]: P on the inner width (±106), Q on the side walls (±110)
const P = [[80, 0], [80, 22], [75, 27], [-72, 46], [-80, 41], [-80, 0]];
const Q = [[76, 0], [76, 20.5], [73, 23.5], [-70, 41.7], [-76, 38], [-76, 0]];
const topY = (z) => 27 + ((75 - z) * 19) / 147;

const WELL = { x0: -98, x1: 10, z0: -52, z1: 26, depth: 12 };
const KEYS = { x0: -100, w: 21, gap: 3, z0: 46, z1: 66, h: 3.8, n: 6, sunk: 1 };
const GRILLE = { x0: 28, x1: 98, z0: -52, z1: 18 };

// atlas regions [x, y, w, h]
const R = {
  front: [0, 306, 418, 52],
  wood: [0, 358, 418, 28],
  well: [0, 388, 168, 124],
  back: [170, 388, 214, 44],
  plain: [170, 436, 214, 76],
  keys: [424, 0, 84, 76], // six of these, stacked
};
const lidR = [(WELL.x0 + 110) * S, (WELL.z0 + 80) * S, (WELL.x1 - WELL.x0) * S, (WELL.z1 - WELL.z0) * S];
const topUV = (x, z) => [(x + 110) * S, (z + 80) * S];
const inR = (r, u, v) => [r[0] + u * r[2], r[1] + v * r[3]];

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const rand = rng(41);

  const BASE = "#493e34";
  g.fillStyle = BASE;
  g.fillRect(0, 0, 512, 512);

  // grain and slow unevenness over all the plastic
  const lattice = [];
  for (let i = 0; i < 24 * 24; i++) lattice.push(rand() - 0.5);
  const soft = (x, y, s) => {
    const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy);
    const tx = fx - ix, ty = fy - iy;
    const at = (a, b) => lattice[((b % 24) * 24 + (a % 24))];
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    return (at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx) * (1 - sy) +
      (at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx) * sy;
  };
  const img = g.getImageData(0, 0, 512, 512);
  const d = img.data;
  const half = [];
  for (let i = 0; i < 256 * 256; i++) half.push(rand() - 0.5);
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 512; x++) {
      const k = (y * 512 + x) * 4;
      const n = half[(y >> 1) * 256 + (x >> 1)] * 8 + (rand() - 0.5) * 4 + soft(x, y, 46) * 11 + soft(x + 97, y + 31, 120) * 8;
      d[k] += n; d[k + 1] += n; d[k + 2] += n * 0.95;
    }
  g.putImageData(img, 0, 0);

  const clip = (r, fn) => {
    g.save(); g.beginPath(); g.rect(r[0], r[1], r[2], r[3]); g.clip(); fn(); g.restore();
  };
  const dab = (x, y, rad, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5;
  const cloud = (cx, cy, sx, sy, n, rgb, a, r0, r1) => {
    for (let i = 0; i < n; i++)
      dab(cx + gauss() * sx, cy + gauss() * sy, r0 + rand() * (r1 - r0), rgb, a * (0.5 + rand()));
  };
  const rect = (x, y, w, h, fill) => { g.fillStyle = fill; g.fillRect(x, y, w, h); };
  const text = (s, x, y, size, colour = "rgba(205,193,166,0.82)", weight = "bold", align = "center") => {
    g.font = `${weight} ${size}px Helvetica, Arial, sans-serif`;
    g.textAlign = align;
    g.textBaseline = "middle";
    g.fillStyle = colour;
    g.fillText(s, x, y);
  };
  // a moulded step: light edge above, dark edge below
  const groove = (x, y, w, h) => {
    rect(x - 1, y - 2, w + 2, 2, "rgba(20,14,10,0.55)");
    rect(x - 1, y + h, w + 2, 2, "rgba(190,172,142,0.4)");
    rect(x - 2, y, 2, h, "rgba(20,14,10,0.35)");
    rect(x + w, y, 2, h, "rgba(190,172,142,0.22)");
  };

  // ---- top
  const top = [0, 0, 418, 304];
  clip(top, () => {
    // old plastic yellowed toward the window side (left) and the back
    let gr = g.createLinearGradient(0, 0, 300, 220);
    gr.addColorStop(0, "rgba(150,112,58,0.2)");
    gr.addColorStop(1, "rgba(150,112,58,0)");
    rect(0, 0, 418, 304, gr);

    // seam step between the deck and the key bed
    const [, sy] = topUV(0, 35);
    rect(8, sy, 402, 2, "rgba(20,14,10,0.6)");
    rect(8, sy + 2, 402, 2, "rgba(190,172,142,0.35)");

    // speaker grille
    const [gx0, gy0] = topUV(GRILLE.x0, GRILLE.z0);
    const [gx1, gy1] = topUV(GRILLE.x1, GRILLE.z1);
    const gw = gx1 - gx0, gh = gy1 - gy0;
    rect(gx0, gy0, gw, gh, "#3d342b");
    groove(gx0, gy0, gw, gh);
    const n = 9, pitch = (gh - 12) / n;
    for (let i = 0; i < n; i++) {
      const y = gy0 + 8 + i * pitch;
      g.lineCap = "round";
      g.strokeStyle = "rgba(176,160,132,0.75)"; g.lineWidth = 6;
      g.beginPath(); g.moveTo(gx0 + 11, y + 2.4); g.lineTo(gx1 - 11, y + 2.4); g.stroke();
      g.strokeStyle = "#120d0a"; g.lineWidth = 6.4;
      g.beginPath(); g.moveTo(gx0 + 11, y); g.lineTo(gx1 - 11, y); g.stroke();
    }
    const mx = (gx0 + gx1) / 2;
    text("HOLLIN", mx, gy1 + 16, 19);
    text("CASSETTE ANSWERER  CA-40", mx, gy1 + 30, 8.5);

    // key names above the keys
    const names = ["REW", "PLAY", "F.FWD", "STOP", "MEMO", "ON"];
    for (let i = 0; i < KEYS.n; i++) {
      const x = KEYS.x0 + i * (KEYS.w + KEYS.gap) + KEYS.w / 2;
      const [px, py] = topUV(x, KEYS.z0 - 5.4);
      text(names[i], px, py, 10.5);
    }
    // message counter and lamp
    const [cx, cy] = topUV(52, 46);
    rect(cx, cy, 52, 32, "#232a28");
    groove(cx, cy, 52, 32);
    gr = g.createLinearGradient(0, cy, 0, cy + 32);
    gr.addColorStop(0, "rgba(150,140,115,0.05)");
    gr.addColorStop(1, "rgba(160,148,120,0.45)");
    rect(cx, cy, 52, 32, gr);
    text("MESSAGES", cx + 34, cy - 9, 10);
    const [lx, ly] = topUV(92, 54);
    g.fillStyle = "#1c120e"; g.beginPath(); g.arc(lx, ly, 8, 0, 7); g.fill();
    g.fillStyle = "#7c352a"; g.beginPath(); g.arc(lx, ly, 5.6, 0, 7); g.fill();
    dab(lx - 2, ly - 2, 4, "210,160,135", 0.6);
    text("CALL", lx, ly + 17, 8.5);

    // grime round the keys
    const [kx0, ky0] = topUV(KEYS.x0, KEYS.z0);
    const [kx1, ky1] = topUV(KEYS.x0 + KEYS.n * (KEYS.w + KEYS.gap) - KEYS.gap, KEYS.z1);
    for (let i = 0; i < KEYS.n; i++) {
      const [ax] = topUV(KEYS.x0 + i * (KEYS.w + KEYS.gap), 0);
      const w = KEYS.w * S;
      for (let j = 0; j < 70; j++) {
        const t = rand(), side = rand();
        const x = side < 0.5 ? ax + t * w : side < 0.75 ? ax - 1 : ax + w + 1;
        const y = side < 0.3 ? ky0 - 1 : side < 0.5 ? ky1 + 1 : ky0 + t * (ky1 - ky0);
        dab(x + gauss() * 4, y + gauss() * 4, 2 + rand() * 6, "22,14,7", 0.28);
      }
      rect(ax - 1, ky0 - 1, w + 2, ky1 - ky0 + 2, "rgba(16,11,7,0.55)");
    }
    cloud((kx0 + kx1) / 2, ky1 + 5, 150, 5, 260, "28,19,10", 0.14, 3, 10);
    cloud(kx0 + 14, ky1, 24, 16, 120, "25,17,9", 0.17, 3, 12);
    cloud(kx1 - 8, ky0 + 20, 16, 20, 70, "25,17,9", 0.13, 3, 9);

    // the gap round the sunk key
    const [sx] = topUV(KEYS.x0 + KEYS.sunk * (KEYS.w + KEYS.gap), 0);
    rect(sx - 3, ky0 - 3, KEYS.w * S + 6, ky1 - ky0 + 6, "rgba(8,5,3,0.75)");

    // dust: heaviest along the back and in the back right corner
    const dust = "176,163,138";
    cloud(380, 22, 80, 42, 750, dust, 0.075, 2, 11);
    cloud(210, 12, 190, 14, 800, dust, 0.08, 2, 8);
    cloud(408, 120, 12, 90, 260, dust, 0.08, 2, 8);
    cloud(230, 80, 22, 60, 200, dust, 0.05, 3, 11);
    cloud(330, gy0 + gh * 0.08, 60, 10, 160, dust, 0.07, 2, 8);
    for (let i = 0; i < 700; i++) {
      const x = rand() * 418, y = Math.pow(rand(), 2.2) * 150;
      rect(x, y, 1.5, 1.5, `rgba(196,184,158,${0.08 + rand() * 0.18})`);
    }
  });

  clip(top, () => {
    const [bx, by] = topUV(WELL.x1 - 10, WELL.z0 - 2);
    rect(bx - 8, by - 3, 15, 5, "#a2927a");
    rect(bx - 8, by + 2, 15, 2.5, "rgba(15,10,6,0.7)");
  });

  // ---- lid, painted into the hole the well leaves in the top
  clip(lidR, () => {
    const [x, y, w, h] = lidR;
    rect(x, y, w, h, "rgba(110,94,74,0.25)");
    const wx = x + 17, wy = y + 16, ww = w - 34, wh = h - 46;
    groove(wx, wy, ww, wh);
    rect(wx, wy, ww, wh, "#2a3230");
    const gr = g.createLinearGradient(0, wy, 0, wy + wh);
    gr.addColorStop(0, "rgba(150,142,120,0.04)");
    gr.addColorStop(0.55, "rgba(150,142,120,0.12)");
    gr.addColorStop(1, "rgba(165,152,125,0.55)");
    rect(wx, wy, ww, wh, gr);
    g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip();
    cloud(wx + ww * 0.5, wy + wh, 80, 12, 200, "170,157,130", 0.08, 3, 10);
    g.restore();
    // tape-left marks moulded under the window
    for (let i = 0; i <= 8; i++) rect(wx + ww * 0.25 + i * ww * 0.0625, wy + wh + 4, 2, i % 4 ? 5 : 8, "rgba(205,193,166,0.7)");
    text("INCOMING TAPE", x + w / 2, y + h - 12, 11);
    cloud(x + w - 30, y + 14, 45, 14, 260, "176,163,138", 0.075, 2, 8);
    rect(x, y, w, 3, "rgba(195,178,148,0.45)");
    rect(x, y + h - 4, w, 4, "rgba(195,178,148,0.5)");
    rect(x, y, 3, h, "rgba(195,178,148,0.3)");
    rect(x + w - 3, y, 3, h, "rgba(20,14,10,0.4)");
  });

  // ---- well floor with the cassette in it
  clip(R.well, () => {
    const [x, y, w, h] = R.well;
    rect(x, y, w, h, "#342d27");
    const cx = x + 8, cy = y + 16, cw = 152, ch = 94;
    rect(cx, cy, cw, ch, "#1e1b19");
    groove(cx, cy, cw, ch);
    rect(cx + 9, cy + 8, cw - 18, ch - 30, "#a89a7c");
    rect(cx + 9, cy + 8, cw - 18, 13, "#86503c");
    text("MESSAGES  A", cx + cw / 2, cy + 15, 10, "#d8cbb0");
    rect(cx + 34, cy + 32, cw - 68, 26, "#22201d");
    for (const hx of [cx + 46, cx + cw - 46]) {
      g.fillStyle = "#c4b99f"; g.beginPath(); g.arc(hx, cy + 45, 11, 0, 7); g.fill();
      g.fillStyle = "#171412"; g.beginPath(); g.arc(hx, cy + 45, 6, 0, 7); g.fill();
      for (let a = 0; a < 6; a++) rect(hx + Math.cos(a * 1.05) * 6 - 1.5, cy + 45 + Math.sin(a * 1.05) * 6 - 1.5, 3, 3, "#c4b99f");
    }
    g.fillStyle = "#35302b";
    g.beginPath(); g.moveTo(cx + 30, cy + ch); g.lineTo(cx + 40, cy + ch - 17); g.lineTo(cx + cw - 40, cy + ch - 17); g.lineTo(cx + cw - 30, cy + ch); g.fill();
    cloud(x + w / 2, y + h, 90, 16, 160, "150,138,115", 0.09, 3, 10);
    rect(x, y, w, 12, "rgba(10,7,5,0.45)");
    rect(x, y, 7, h, "rgba(10,7,5,0.35)");
  });

  // ---- front: the channel the strip sits in, with old glue where it has let go
  clip(R.front, () => {
    const [x, y, w, h] = R.front;
    const yy = (mm) => y + (27 - mm) * S;
    rect(x, yy(19.6), w, 15.2 * S, "#2f261e");
    const gx = (mm) => (mm + 110) * S;
    cloud(gx(78), yy(12), 40, 8, 260, "150,122,80", 0.1, 2, 7);
    cloud(gx(90), yy(9), 18, 6, 70, "164,140,100", 0.11, 2, 5);
    rect(x, yy(22.4), w, 2.5, "rgba(195,178,148,0.35)");
    rect(x, yy(2), w, 2 * S, "rgba(30,21,13,0.3)");
  });

  // ---- wood-look strip
  clip(R.wood, () => {
    const [x, y, w, h] = R.wood;
    rect(x, y, w, h, "#86603c");
    for (let i = 0; i < 90; i++) {
      const gy = y + rand() * h, gx = x + rand() * w - 60, len = 50 + rand() * 190;
      const dark = rand() < 0.7;
      g.strokeStyle = dark ? `rgba(52,32,18,${0.18 + rand() * 0.38})` : `rgba(186,148,100,${0.15 + rand() * 0.25})`;
      g.lineWidth = 0.6 + rand() * 1.8;
      const bend = (rand() - 0.5) * 6;
      g.beginPath(); g.moveTo(gx, gy);
      g.bezierCurveTo(gx + len * 0.35, gy + bend, gx + len * 0.65, gy - bend * 0.3, gx + len, gy + bend * 0.5);
      g.stroke();
    }
    cloud(x + 90, y + h / 2, 90, 10, 100, "176,160,130", 0.05, 4, 12); // faded
    rect(x, y, w, 2, "rgba(222,196,150,0.55)");
    rect(x, y + h - 2.5, w, 2.5, "rgba(30,18,8,0.55)");
  });

  // ---- keys
  for (let i = 0; i < KEYS.n; i++) {
    const [kx, ky, kw, kh] = R.keys;
    const y = ky + i * kh;
    clip([kx, y, kw, kh], () => {
      rect(kx, y, kw, kh, i === 1 ? "#77705f" : "#948a76");
      for (let j = 0; j < 400; j++)
        rect(kx + rand() * kw, y + rand() * kh, 2, 2, rand() < 0.5 ? "rgba(255,240,210,0.07)" : "rgba(30,20,10,0.08)");
      rect(kx, y, kw, 5, "rgba(226,212,180,0.45)");
      rect(kx, y + kh - 6, kw, 6, "rgba(40,28,16,0.35)");
      cloud(kx + kw / 2, y + 2, 40, 6, 50, "48,34,20", 0.18, 3, 10);
      cloud(kx + 4, y + kh - 6, 14, 26, 55, "48,34,20", 0.2, 3, 10);
      const m = kx + kw / 2, n = y + kh / 2;
      g.fillStyle = "rgba(40,31,22,0.8)";
      const tri = (x, dir) => { g.beginPath(); g.moveTo(x - 7 * dir, n - 10); g.lineTo(x + 8 * dir, n); g.lineTo(x - 7 * dir, n + 10); g.fill(); };
      if (i === 0) { tri(m - 9, -1); tri(m + 9, -1); }
      if (i === 1) tri(m, 1);
      if (i === 2) { tri(m - 9, 1); tri(m + 9, 1); }
      if (i === 3) g.fillRect(m - 10, n - 10, 20, 20);
      if (i === 4) { g.fillStyle = "#86463a"; g.beginPath(); g.arc(m, n, 12, 0, 7); g.fill(); }
      if (i === 5) { g.strokeStyle = "rgba(40,31,22,0.8)"; g.lineWidth = 5; g.beginPath(); g.arc(m, n, 11, -1.1, 4.25); g.stroke(); g.fillRect(m - 2.5, n - 16, 5, 15); }
    });
  }

  // ---- back sockets
  clip(R.back, () => {
    const [x, y] = R.back;
    for (const [dx, name] of [[30, "LINE"], [66, "PHONE"], [176, "DC 9V"]]) {
      rect(x + dx - 9, y + 17, 18, 14, "#14100d");
      groove(x + dx - 9, y + 17, 18, 14);
      text(name, x + dx, y + 9, 8);
    }
  });
  // ---- plain plastic for the sides and edges
  clip(R.plain, () => {
    const [x, y, w, h] = R.plain;
    rect(x, y, w, h * 0.35, "rgba(150,112,58,0.07)");
    rect(x, y + h - 9, w, 9, "rgba(30,21,13,0.22)");
  });

  return c;
}

export default function make() {
  const map = new THREE.CanvasTexture(paint());
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.66, metalness: 0 });
  const sheet = new THREE.MeshStandardMaterial({ map, roughness: 0.6, metalness: 0, side: THREE.DoubleSide });

  const group = new THREE.Group();
  group.name = "answering machine";

  function builder() {
    const pos = [], uv = [];
    const tri = (a, b, c, ta, tb, tc) => {
      for (const [p, t] of [[a, ta], [b, tb], [c, tc]]) {
        pos.push(p[0] * MM, p[1] * MM, p[2] * MM);
        uv.push(t[0] / 512, 1 - t[1] / 512);
      }
    };
    return {
      tri,
      // corners counter-clockwise as seen from outside
      quad(p, t) { tri(p[0], p[1], p[2], t[0], t[1], t[2]); tri(p[0], p[2], p[3], t[0], t[2], t[3]); },
      mesh(name, material = mat) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        geo.computeVertexNormals();
        const m = new THREE.Mesh(geo, material);
        m.name = name;
        m.castShadow = m.receiveShadow = true;
        return m;
      },
    };
  }
  const plain = (u, v) => inR(R.plain, u, v);
  const sideUV = ([, y, z]) => plain((z + 80) / 160, 1 - y / 46);

  // ---- case
  const b = builder();
  const at = (x, p) => [x, p[1], p[0]];
  const frontUV = ([x, y]) => [(x + 110) * S, R.front[1] + (27 - y) * S];
  for (const i of [0, 1]) {
    const q = [at(-106, P[i]), at(106, P[i]), at(106, P[i + 1]), at(-106, P[i + 1])];
    b.quad(q, q.map(frontUV));
  }
  // back bevel and back
  {
    const q = [at(-106, P[3]), at(106, P[3]), at(106, P[4]), at(-106, P[4])];
    b.quad(q, [plain(0, 0), plain(1, 0), plain(1, 0.12), plain(0, 0.12)]);
    const r = [at(106, P[5]), at(-106, P[5]), at(-106, P[4]), at(106, P[4])];
    b.quad(r, r.map(([x, y]) => [R.back[0] + (106 - x) * (R.back[2] / 212), R.back[1] + (41 - y) * (R.back[3] / 41)]));
  }
  // deck with the cassette well cut into it
  const deck = (x, z) => [x, topY(z), z];
  const W = WELL;
  const o = [[-106, 75], [106, 75], [106, -72], [-106, -72]];
  const h = [[W.x0, W.z1], [W.x1, W.z1], [W.x1, W.z0], [W.x0, W.z0]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const q = [o[i], o[j], h[j], h[i]];
    b.quad(q.map(([x, z]) => deck(x, z)), q.map(([x, z]) => topUV(x, z)));
  }
  const floor = (x, z) => [x, topY(z) - W.depth, z];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const [ax, az] = h[i], [cx, cz] = h[j];
    b.quad(
      [deck(ax, az), deck(cx, cz), floor(cx, cz), floor(ax, az)],
      [plain(0.1, 0.45), plain(0.6, 0.45), plain(0.6, 0.62), plain(0.1, 0.62)]
    );
  }
  b.quad(h.map(([x, z]) => floor(x, z)), [inR(R.well, 0, 1), inR(R.well, 1, 1), inR(R.well, 1, 0), inR(R.well, 0, 0)]);
  // side bevels and side walls
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      let q = [at(s * 106, P[i]), at(s * 110, Q[i]), at(s * 110, Q[i + 1]), at(s * 106, P[i + 1])];
      if (s < 0) q = [q[3], q[2], q[1], q[0]];
      b.quad(q, q.map(sideUV));
    }
    const w = Q.map((p) => at(s * 110, p));
    for (let i = 1; i < 5; i++) {
      const t = s > 0 ? [w[0], w[i + 1], w[i]] : [w[0], w[i], w[i + 1]];
      b.tri(...t, ...t.map(sideUV));
    }
  }
  // bottom
  const bot = [at(-106, P[0]), at(-110, Q[0]), at(-110, Q[5]), at(-106, P[5]), at(106, P[5]), at(110, Q[5]), at(110, Q[0]), at(106, P[0])];
  const botUV = ([x, , z]) => plain((x + 110) / 220, ((z + 80) / 160) * 0.8);
  for (let i = 1; i < 7; i++) b.tri(bot[0], bot[i], bot[i + 1], botUV(bot[0]), botUV(bot[i]), botUV(bot[i + 1]));
  group.add(b.mesh("case"));

  // ---- keys: flat, a little tapered; one stays down
  const keys = builder(), down = builder();
  for (let i = 0; i < KEYS.n; i++) {
    const x0 = KEYS.x0 + i * (KEYS.w + KEYS.gap), x1 = x0 + KEYS.w;
    const sunk = i === KEYS.sunk;
    const k = sunk ? down : keys;
    const hb = sunk ? 1.5 : KEYS.h, hf = sunk ? 0.35 : KEYS.h;
    const low = [[x0, KEYS.z1], [x1, KEYS.z1], [x1, KEYS.z0], [x0, KEYS.z0]].map(([x, z]) => [x, topY(z), z]);
    const up = [
      [x0 + 1.1, KEYS.z1 - 1.6, hf], [x1 - 1.1, KEYS.z1 - 1.6, hf],
      [x1 - 1.1, KEYS.z0 + 1.1, hb], [x0 + 1.1, KEYS.z0 + 1.1, hb],
    ].map(([x, z, e]) => [x, topY(z) + e, z]);
    const cell = [R.keys[0], R.keys[1] + i * R.keys[3], R.keys[2], R.keys[3]];
    k.quad(up, [inR(cell, 0, 1), inR(cell, 1, 1), inR(cell, 1, 0), inR(cell, 0, 0)]);
    for (let e = 0; e < 4; e++) {
      const f = (e + 1) % 4;
      k.quad([low[e], low[f], up[f], up[e]], [inR(cell, 0.08, 0.99), inR(cell, 0.92, 0.99), inR(cell, 0.92, 0.9), inR(cell, 0.08, 0.9)]);
    }
  }
  group.add(keys.mesh("buttons"), down.mesh("sunk button"));

  // ---- lid, hanging from the left hinge
  {
    const l = builder();
    const w = 106, d = 75, t = 3.6;
    const v = (x, y, z) => [x, y, z];
    const top4 = [v(0, t, d), v(w, t, d), v(w, t, 0), v(0, t, 0)];
    const bot4 = [v(0, 0, d), v(w, 0, d), v(w, 0, 0), v(0, 0, 0)];
    const lu = [inR(lidR, 0, 1), inR(lidR, 1, 1), inR(lidR, 1, 0), inR(lidR, 0, 0)];
    l.quad(top4, lu);
    // underside: the same window seen from behind, in the lid's shade
    l.quad([bot4[3], bot4[2], bot4[1], bot4[0]], [lu[3], lu[2], lu[1], lu[0]]);
    for (let e = 0; e < 4; e++) {
      const f = (e + 1) % 4;
      l.quad([bot4[e], bot4[f], top4[f], top4[e]], [plain(0.1, 0.1), plain(0.6, 0.1), plain(0.6, 0.02), plain(0.1, 0.02)]);
    }
    // the knuckle that still holds
    const ring = [[0, 3.4], [-3, -0.4], [2.4, -0.8]]; // [z, y]
    const ka = ring.map(([z, y]) => [2, y + 0.6, z]), kb = ring.map(([z, y]) => [18, y + 0.6, z]);
    for (let e = 0; e < 3; e++) {
      const f = (e + 1) % 3;
      l.quad([ka[e], kb[e], kb[f], ka[f]], [plain(0.2, 0.5), plain(0.4, 0.5), plain(0.4, 0.6), plain(0.2, 0.6)]);
    }
    l.tri(ka[0], ka[1], ka[2], plain(0.2, 0.5), plain(0.25, 0.6), plain(0.3, 0.5));
    l.tri(kb[0], kb[2], kb[1], plain(0.2, 0.5), plain(0.25, 0.6), plain(0.3, 0.5));

    const lid = l.mesh("lid");
    const hinge = [-97, topY(-51) + 0.2, -51];
    lid.position.set(hinge[0] * MM, hinge[1] * MM, hinge[2] * MM);
    const rad = THREE.MathUtils.degToRad;
    const q = (axis, a) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...axis), rad(a));
    lid.quaternion
      .copy(q([1, 0, 0], Math.atan(19 / 147) * (180 / Math.PI))) // lie with the deck
      .multiply(q([0, 1, 0], -8)) // swung crooked
      .multiply(q([1, 0, 0], -17)) // open
      .multiply(q([0, 0, 1], -7.2)); // the loose side has dropped
    group.add(lid);
  }

  // ---- wood-look strip, let go at the right end
  {
    const s = builder();
    // x, z at bottom edge, z at top edge, bottom y, top y
    const st = [
      [-102, 80.6, 80.6, 4.8, 19],
      [38, 80.6, 80.6, 4.8, 19],
      [60, 80.8, 82.4, 4.8, 19.1],
      [78, 81.8, 86.5, 4.6, 19.2],
      [91, 83.6, 91.5, 3.6, 19],
      [99, 85.6, 95, 2.4, 17.6],
    ];
    const u = (x) => (x + 102) / 204;
    for (let i = 0; i < st.length - 1; i++) {
      const [ax, azb, azt, ayb, ayt] = st[i], [cx, czb, czt, cyb, cyt] = st[i + 1];
      s.quad(
        [[ax, ayb, azb], [cx, cyb, czb], [cx, cyt, czt], [ax, ayt, azt]],
        [inR(R.wood, u(ax), 1), inR(R.wood, u(cx), 1), inR(R.wood, u(cx), 0), inR(R.wood, u(ax), 0)]
      );
    }
    const m = s.mesh("wood strip", sheet);
    // smooth along the curl
    const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, sum = new Map();
    const key = (i) => `${p.getX(i).toFixed(5)},${p.getY(i).toFixed(5)},${p.getZ(i).toFixed(5)}`;
    for (let i = 0; i < p.count; i++) {
      if (!sum.has(key(i))) sum.set(key(i), new THREE.Vector3());
      sum.get(key(i)).add(new THREE.Vector3().fromBufferAttribute(n, i));
    }
    for (let i = 0; i < p.count; i++) {
      const v = sum.get(key(i)).clone().normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
    group.add(m);
  }

  return group;
}
