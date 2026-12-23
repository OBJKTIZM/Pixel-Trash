// Junk cable drum, stood on one face as a makeshift table. Metres, Y up, front +Z.
import * as THREE from "three";

const R = 0.3, H = 0.42, T = 0.056;          // disc radius, overall height, disc thickness
const CORE = 0.152, HOLE = 0.045;
const YAW = THREE.MathUtils.degToRad(24);    // direction the boards run
const BOARDS = [-0.3, -0.182, -0.066, 0.056, 0.174, 0.3]; // board joints across each disc
const S = 1024, TOP_PX = 250 / R;            // atlas size; top face pixels per metre

// board frame (u across the boards, v along them) to world x, z
const toXZ = (u, v) => [u * Math.cos(YAW) + v * Math.sin(YAW), -u * Math.sin(YAW) + v * Math.cos(YAW)];
const toUV = (x, z) => [x * Math.cos(YAW) - z * Math.sin(YAW), x * Math.sin(YAW) + z * Math.cos(YAW)];

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ---------------- texture ---------------- */
function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const r = rng(41);
  const rgba = (col, a) => `rgba(${col[0]},${col[1]},${col[2]},${a})`;

  const within = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };
  const fill = (x, y, w, h, col) => { g.fillStyle = rgba(col, 1); g.fillRect(x, y, w, h); };
  // soft round dab
  const dab = (x, y, rad, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, rgba(col, a)); gr.addColorStop(0.55, rgba(col, a * 0.65)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  // slow unevenness
  const mottle = (x, y, w, h, n, rad, amp) => within(x, y, w, h, () => {
    for (let i = 0; i < n; i++)
      dab(x + r() * w, y + r() * h, rad * (0.5 + r()), r() < 0.5 ? [40, 32, 24] : [190, 182, 166], amp * (0.4 + r() * 0.6));
  });
  // fine straight grain streaks, vertical
  const streaks = (x, y, w, h, n, a) => within(x, y, w, h, () => {
    for (let i = 0; i < n; i++) {
      const len = 20 + r() * 130;
      g.fillStyle = r() < 0.6 ? rgba([48, 38, 28], a * (0.4 + r())) : rgba([205, 196, 178], a * 0.8 * (0.4 + r()));
      g.fillRect(x + r() * w, y + r() * (h + len) - len, 1 + r() * 1.4, len);
    }
  });
  const seamV = (x, y, h, wd = 3) => {
    g.fillStyle = "rgba(34,27,20,0.82)"; g.fillRect(x - wd / 2, y, wd, h);
    g.fillStyle = "rgba(210,200,180,0.28)"; g.fillRect(x + wd / 2, y, 1.6, h);
    g.fillStyle = "rgba(40,30,22,0.22)"; g.fillRect(x - wd / 2 - 3, y, 3, h);
  };
  const knot = (x, y, s) => {
    for (let i = 4; i > 0; i--) {
      g.strokeStyle = rgba([62, 45, 30], 0.16); g.lineWidth = 2;
      g.beginPath(); g.ellipse(x, y, s * i * 0.42, s * i * 0.8, 0, 0, 7); g.stroke();
    }
    dab(x, y, s * 1.3, [52, 36, 24], 0.75);
  };
  // boards on a square disc region of side 512
  const discBoards = (ox, oy, tones) => {
    for (let i = 0; i < 5; i++) {
      const x0 = ox + 256 + BOARDS[i] * TOP_PX, x1 = ox + 256 + BOARDS[i + 1] * TOP_PX;
      fill(x0, oy, x1 - x0 + 1, 512, tones[i]);
      streaks(x0, oy, x1 - x0, 512, 85, 0.13);
    }
    mottle(ox, oy, 512, 512, 90, 55, 0.11);
    for (let i = 1; i < 5; i++) seamV(ox + 256 + BOARDS[i] * TOP_PX, oy, 512);
  };

  // --- top face (silvered) ---
  within(0, 0, 512, 512, () => {
    discBoards(0, 0, [[141, 134, 120], [149, 141, 126], [134, 127, 114], [146, 137, 121], [137, 131, 119]]);
    knot(98, 168, 9); knot(318, 92, 7); knot(410, 330, 8);
    // silvering: pale grey bloom, heaviest on the back right
    for (let i = 0; i < 70; i++) dab(256 + r() * 230, 30 + r() * 270, 25 + r() * 45, [178, 178, 170], 0.1);

    // stencil print, drawn apart, broken by bridges and faded
    const st = document.createElement("canvas"); st.width = st.height = 512;
    const s = st.getContext("2d");
    s.fillStyle = "#14120f"; s.textAlign = "left"; s.textBaseline = "middle";
    const word = (text, cx, cy, size) => {
      s.font = `900 ${size}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
      const sp = size * 0.07;
      let w = -sp; for (const ch of text) w += s.measureText(ch).width + sp;
      let x = cx - w / 2;
      for (const ch of text) {
        const cw = s.measureText(ch).width;
        s.fillText(ch, x, cy);
        if ("ABDOPRQ0469 8".includes(ch) && ch !== " ") {
          s.clearRect(x + cw * 0.5 - size * 0.04, cy - size * 0.6, size * 0.08, size * 1.2);
        }
        x += cw + sp;
      }
    };
    word("VARNE CABLE", 256, 94, 40);
    word("WORKS", 256, 133, 28);
    word("DRUM 0417", 190, 428, 38);
    // roll arrow on the right
    s.lineWidth = 12; s.strokeStyle = "#14120f";
    s.beginPath(); s.arc(256, 256, 188, -0.42, 0.22); s.stroke();
    const a = 0.22, ax = 256 + 188 * Math.cos(a), ay = 256 + 188 * Math.sin(a);
    s.beginPath();
    s.moveTo(ax - Math.sin(a) * 34, ay + Math.cos(a) * 34);
    s.lineTo(ax + Math.cos(a) * 19, ay + Math.sin(a) * 19);
    s.lineTo(ax - Math.cos(a) * 19, ay - Math.sin(a) * 19);
    s.fill();
    // wear the paint
    s.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 2600; i++) {
      s.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.5})`;
      s.beginPath(); s.arc(r() * 512, r() * 512, 0.7 + r() * 2.2, 0, 7); s.fill();
    }
    for (let i = 0; i < 14; i++) {
      const x = r() * 512, y = r() * 512, rad = 20 + r() * 40;
      const gr = s.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, "rgba(0,0,0,0.6)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      s.fillStyle = gr; s.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    g.globalAlpha = 0.84; g.drawImage(st, 0, 0); g.globalAlpha = 1;

    // stains and ring marks, gathered on the left
    const blot = (cx, cy, rx, ry, col, a, n) => {
      for (let i = 0; i < n; i++) {
        const t = r() * 7, d = Math.sqrt(r());
        dab(cx + Math.cos(t) * d * rx, cy + Math.sin(t) * d * ry, 5 + r() * 16, col, a * (0.4 + r() * 0.8));
      }
    };
    blot(128, 300, 68, 56, [66, 50, 34], 0.17, 110);
    blot(172, 352, 30, 24, [50, 38, 27], 0.2, 40);
    blot(372, 152, 30, 40, [70, 55, 38], 0.1, 30);
    const ring = (cx, cy, rad, from, to, a) => {
      let wd = 4;
      for (let t = from; t < to; t += 0.03) {
        const fade = Math.max(0.12, 0.55 + 0.45 * Math.sin(t * 2.3 + cx) * Math.sin(t * 0.9 + cy));
        wd = Math.min(7.5, Math.max(2, wd + (r() - 0.5) * 1.6));
        const rr = rad + (r() - 0.5) * 2 + Math.sin(t * 3 + cy) * 1.2;
        dab(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr, wd * (0.7 + r() * 0.7), [58, 40, 24], a * fade * (0.5 + r() * 0.5));
        if (r() < 0.5) {
          const q = rad * (0.62 + r() * 0.34);
          dab(cx + Math.cos(t) * q, cy + Math.sin(t) * q, 5 + r() * 7, [92, 68, 42], a * 0.16);
        }
      }
    };
    ring(130, 290, 39, 0.3, 6.1, 0.4);
    ring(168, 338, 36, 2.6, 6.2, 0.24);
    ring(104, 354, 27, -0.4, 2.9, 0.22);
    ring(356, 180, 33, 2.9, 5.7, 0.17);

    // grime into joints near the stain, checks along the grain from the ends
    for (const [x, y, len, dir] of [[190, 14, 62, 1], [88, 440, 54, -1], [300, 500, 70, -1], [398, 66, 40, 1]]) {
      for (let k = 0; k < len; k += 3) dab(x + (r() - 0.5) * 1.5, y + k * dir, 2.6 * (1 - k / len) + 0.8, [32, 24, 17], 0.7);
    }
    for (const [du, v, len] of [[0.002, 0.16, 0.05], [0.07, 0.156, 0.066]]) {
      const x = 256 + (BOARDS[3] + du) * TOP_PX + 2, y = 256 + v * TOP_PX;
      for (let k = 0; k < len * TOP_PX; k += 3) dab(x + (r() - 0.5) * 2 + k * 0.08, y - k, 2.8 * (1 - k / (len * TOP_PX)) + 0.8, [36, 26, 17], 0.75);
    }
    // worn, darker rim of the face
    for (let i = 0; i < 420; i++) {
      const t = r() * 7, d = 250 - r() * 7;
      dab(256 + Math.cos(t) * d, 256 + Math.sin(t) * d, 4 + r() * 8, [62, 51, 39], 0.2);
    }
    // washers under the bolts
    for (const [bx, by] of boltSpots()) {
      const x = 256 + bx * TOP_PX, y = 256 + by * TOP_PX;
      dab(x + 3, y + 5, 27, [30, 22, 15], 0.6);
      g.fillStyle = "rgb(78,68,56)"; g.beginPath(); g.arc(x, y, 19, 0, 7); g.fill();
      g.strokeStyle = "rgba(200,190,172,0.5)"; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 18, 2.8, 5.6); g.stroke();
      for (let i = 0; i < 16; i++) dab(x + (r() - 0.5) * 30, y + (r() - 0.5) * 30, 4 + r() * 6, [96, 64, 40], 0.28);
    }
    // the hole's edge
    g.strokeStyle = "rgba(40,30,22,0.55)"; g.lineWidth = 6;
    g.beginPath(); g.arc(256, 256, HOLE * TOP_PX + 1, 0, 7); g.stroke();
  });

  // --- other disc faces: plain boards, rot only in the outer band ---
  within(512, 0, 512, 512, () => {
    discBoards(512, 0, [[118, 104, 85], [126, 111, 91], [113, 100, 83], [123, 107, 87], [116, 103, 86]]);
    const cx = 768, cy = 256;
    const edge = (t) => 228 - 22 * Math.max(0, Math.sin(t + 0.6)) - 5 * Math.sin(t * 3 + 1) - 4 * Math.sin(t * 7);
    for (let i = 0; i < 520; i++) {
      const t = r() * Math.PI * 2, d = edge(t) + 14 + r() * 20;
      dab(cx + Math.cos(t) * d, cy + Math.sin(t) * d, 13 + r() * 13, [34, 29, 21], 0.24);
    }
    for (let i = 0; i < 2400; i++) {
      const t = r() * Math.PI * 2, e = edge(t), k = Math.pow(r(), 0.8), d = e - 6 + k * (258 - e);
      dab(cx + Math.cos(t) * d, cy + Math.sin(t) * d, 2 + r() * 6,
        r() < 0.82 ? [28, 24, 17] : [62, 62, 42], 0.1 + k * 0.22);
    }
  });

  // --- disc rims: x runs round the drum, front at the middle ---
  const rim = (y, top) => within(0, y, S, 64, () => {
    fill(0, y, S, 64, top ? [128, 115, 96] : [108, 95, 78]);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = r() < 0.6 ? "rgba(46,35,25,0.16)" : "rgba(202,192,172,0.14)";
      g.fillRect(r() * S, y + r() * 64, 10 + r() * 60, 1 + r() * 1.3);
    }
    mottle(0, y, S, 64, 80, 24, 0.14);
    // board joints where they meet the rim
    for (const u of BOARDS.slice(1, -1)) for (const side of [1, -1]) {
      const [x, z] = toXZ(u, side * Math.sqrt(R * R - u * u));
      seamV(((Math.atan2(x, z) + Math.PI) / (2 * Math.PI)) * S, y, 64, 2.4);
    }
    // end grain on the board ends
    for (const side of [0, Math.PI]) for (let i = 0; i < 16; i++) {
      const t = side + YAW + (r() - 0.5) * 1.5;
      const x = ((((t + Math.PI) / (2 * Math.PI)) % 1 + 1) % 1) * S;
      g.strokeStyle = "rgba(55,40,27,0.2)"; g.lineWidth = 1.5;
      g.beginPath(); g.arc(x, y + 80 + r() * 20, 26 + r() * 48, 4.0, 5.4); g.stroke();
    }
    // soft light on the top arris, shade on the lower one
    g.fillStyle = "rgba(212,204,186,0.45)"; g.fillRect(0, y, S, 4);
    g.fillStyle = "rgba(212,204,186,0.18)"; g.fillRect(0, y + 4, S, 4);
    g.fillStyle = "rgba(36,27,19,0.4)"; g.fillRect(0, y + 59, S, 5);
  });
  rim(512, true);
  // stencil on the top rim, squeezed to keep its true shape
  g.save(); g.translate(478, 545); g.scale(0.47, 1);
  g.font = '900 36px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "rgba(22,19,15,0.8)";
  g.fillText("VARNE  0417", 0, 0); g.restore();
  for (let i = 0; i < 130; i++) dab(385 + r() * 190, 526 + r() * 38, 1.5 + r() * 4, [128, 115, 96], 0.55);
  rim(576, false);
  within(0, 576, S, 64, () => {
    for (let i = 0; i < 2300; i++) {
      const x = r() * S, t = (x / S) * Math.PI * 2;
      const h = 30 + 13 * Math.sin(t * 2 + 1) + 7 * Math.sin(t * 5) + 4 * Math.sin(t * 13);
      const k = Math.pow(r(), 1.5);
      dab(x, 640 - k * h, 3 + r() * 8, r() < 0.82 ? [29, 25, 18] : [60, 62, 42], 0.45 * (1 - k * 0.65));
    }
  });

  // --- core: upright lagging boards ---
  within(0, 640, S, 256, () => {
    fill(0, 640, S, 256, [112, 99, 82]);
    const joints = [0, 78, 170, 243, 338, 421, 505, 590, 668, 765, 846, 941, 1024];
    for (let i = 0; i < joints.length - 1; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(40,30,20,0.09)" : "rgba(200,190,170,0.07)";
      g.fillRect(joints[i], 640, joints[i + 1] - joints[i], 256);
    }
    streaks(0, 640, S, 256, 420, 0.13);
    mottle(0, 640, S, 256, 100, 45, 0.11);
    for (const x of joints) seamV(x, 640, 256);
    // shade under the top disc, dirt where it meets the bottom one
    let gr = g.createLinearGradient(0, 640, 0, 710);
    gr.addColorStop(0, "rgba(26,20,14,0.55)"); gr.addColorStop(1, "rgba(26,20,14,0)");
    g.fillStyle = gr; g.fillRect(0, 640, S, 70);
  });

  // --- broken wood ---
  within(0, 896, 384, 128, () => {
    fill(0, 896, 384, 128, [112, 87, 62]);
    mottle(0, 896, 384, 128, 40, 30, 0.2);
    g.lineCap = "round";
    for (let i = 0; i < 650; i++) {          // torn fibre ends, leaning every which way
      const x = r() * 384, y = 896 + r() * 128, len = 4 + r() * 13, lean = (r() - 0.5) * 0.9;
      g.strokeStyle = r() < 0.55 ? `rgba(52,35,20,${0.2 + r() * 0.35})` : `rgba(186,158,118,${0.2 + r() * 0.35})`;
      g.lineWidth = 1 + r() * 2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + lean * len, y + len); g.stroke();
    }
    // long splits between the growth layers
    for (let i = 0; i < 30; i++) {
      let x = r() * 384, y = 920 + r() * 80;
      for (let k = 0; k < 12; k++) { dab(x, y, 1.6 + r() * 2.2, [40, 26, 15], 0.5); x += 3 + r() * 2; y += (r() - 0.5) * 3; }
    }
    const gr = g.createLinearGradient(0, 912, 0, 1008);
    gr.addColorStop(0, "rgba(214,192,156,0.3)"); gr.addColorStop(0.25, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(24,16,9,0.55)");
    g.fillStyle = gr; g.fillRect(0, 896, 384, 128);
  });
  // --- cable ---
  fill(384, 896, 256, 128, [38, 37, 35]);
  mottle(384, 896, 256, 128, 50, 22, 0.14);
  for (let i = 0; i < 90; i++) dab(384 + r() * 256, 896 + r() * 128, 3 + r() * 9, [128, 114, 92], 0.13);
  // the cut end: black sheath round a dull copper core
  fill(576, 962, 64, 62, [34, 32, 30]);
  g.fillStyle = "rgb(84,56,40)"; g.beginPath(); g.arc(606, 992, 17, 0, 7); g.fill();
  g.fillStyle = "rgb(142,96,64)"; g.beginPath(); g.arc(606, 992, 14, 0, 7); g.fill();
  for (let i = 0; i < 16; i++) dab(606 + (r() - 0.5) * 22, 992 + (r() - 0.5) * 22, 3 + r() * 4, r() < 0.5 ? [78, 52, 36] : [180, 132, 92], 0.6);
  // --- bolt steel ---
  fill(640, 896, 128, 128, [86, 77, 66]);
  for (let i = 0; i < 90; i++) dab(640 + r() * 128, 896 + r() * 128, 5 + r() * 16, r() < 0.6 ? [58, 40, 28] : [116, 76, 46], 0.4);
  g.strokeStyle = "rgba(176,170,158,0.55)"; g.lineWidth = 5; g.strokeRect(644, 900, 56, 56);
  // --- inside the hole ---
  within(768, 896, 256, 128, () => {
    fill(768, 896, 256, 128, [62, 50, 37]);
    streaks(768, 896, 256, 128, 90, 0.2);
    const gr = g.createLinearGradient(0, 896, 0, 1024);
    gr.addColorStop(0, "rgba(10,8,6,0)"); gr.addColorStop(0.5, "rgba(10,8,6,0.75)"); gr.addColorStop(1, "rgba(10,8,6,0.85)");
    g.fillStyle = gr; g.fillRect(768, 896, 256, 128);
  });

  // fine grain over everything
  const img = g.getImageData(0, 0, S, S), d = img.data;
  const n = rng(7), coarse = new Float32Array(512 * 512);
  for (let i = 0; i < coarse.length; i++) coarse[i] = n() - 0.5;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    const k = 1 + coarse[(y >> 1) * 512 + (x >> 1)] * 0.09 + (n() - 0.5) * 0.04;
    d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// bolt positions in the board frame (u, v)
function boltSpots() {
  return [-92, 28, 148].map((deg) => {
    const a = THREE.MathUtils.degToRad(deg);
    return [Math.cos(a) * 0.108, Math.sin(a) * 0.108];
  });
}

/* ---------------- geometry ---------------- */
function builder() {
  const pos = [], nor = [], uv = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // corners are {p, n, t:[px,py]}; winding follows the given normals
  const tri = (a, b, c) => {
    const f = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    const want = a.n.clone().add(b.n).add(c.n);
    const list = f.dot(want) >= 0 ? [a, b, c] : [a, c, b];
    for (const q of list) {
      pos.push(q.p.x, q.p.y, q.p.z); nor.push(q.n.x, q.n.y, q.n.z); uv.push(q.t[0] / S, 1 - q.t[1] / S);
    }
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const geo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  };
  return { V, tri, quad, geo };
}

const circle = (n, rad, turn = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = turn + (i / n) * Math.PI * 2;
    return { x: Math.sin(a) * rad, z: Math.cos(a) * rad };
  });

// round outline; with `bite`, one board end is broken back
function outline(bite) {
  const N = 16, base = circle(N, R, Math.PI / N).map((p) => ({ ...p, kind: "rim" }));
  if (!bite) return base;
  const u0 = BOARDS[3], u1 = BOARDS[4];
  const at = (u, v, kind) => { const [x, z] = toXZ(u, v); return { x, z, kind, u, v }; };
  const v0 = Math.sqrt(R * R - u0 * u0), v1 = Math.sqrt(R * R - u1 * u1);
  // order follows increasing circle angle: from the u0 joint to the u1 joint
  const cut = [
    at(u0, v0, "cut"),
    at(u0, 0.158, "break"),
    at(u0 + 0.018, 0.184, "break"),
    at(u0 + 0.07, 0.155, "break"),
    at(u0 + 0.09, 0.238, "break"),
    at(u1, 0.205, "cut"),
    at(u1, v1, "rim"),
  ];
  const ang = (p) => Math.atan2(p.x, p.z);
  const norm = (a) => (a + Math.PI * 4) % (Math.PI * 2);
  const a0 = norm(ang(cut[0])), a1 = norm(ang(cut[cut.length - 1]));
  const out = [];
  let done = false;
  const span = norm(a1 - a0);
  for (const p of base) {
    const rel = norm(ang(p) - a0);
    if (rel <= span + 0.02 || rel > Math.PI * 2 - 0.02) {
      if (!done) { out.push(...cut); done = true; }
    } else out.push(p);
  }
  if (!done) {
    const i = out.findIndex((p) => norm(ang(p)) > a0);
    out.splice(i < 0 ? out.length : i, 0, ...cut);
  }
  return out;
}

function disc(B, y0, y1, isTop) {
  const { V, tri, quad } = B;
  const top = outline(isTop);
  // the underside of the break splinters a little differently
  const bot = top.map((p, i) => {
    if (p.kind !== "break") return p;
    const v = p.v + [0.016, -0.004, 0.026, -0.022][i % 4];
    const [x, z] = toXZ(p.u, Math.max(v, Math.sqrt(Math.max(0, (CORE + 0.01) ** 2 - p.u * p.u))));   // never inside the core
    return { ...p, x, z };
  });
  const hole = circle(8, HOLE), core = circle(12, CORE);

  const face = (ring, inner, y, ny, map) => {
    const a = ring.map((p) => new THREE.Vector2(p.x, p.z)), h = inner.map((p) => new THREE.Vector2(p.x, p.z));
    const all = [...ring, ...inner];
    const n = V(0, ny, 0);
    for (const f of THREE.ShapeUtils.triangulateShape(a, [h])) {
      const [p, q, s] = f.map((i) => ({ p: V(all[i].x, y, all[i].z), n, t: map(all[i].x, all[i].z) }));
      tri(p, q, s);
    }
  };
  const planar = (ox, scale) => (x, z) => {
    const [u, v] = toUV(x, z);
    return [ox + u * TOP_PX * scale, 256 + v * TOP_PX * scale];
  };
  if (isTop) {
    face(top, hole, y1, 1, planar(256, 1));
    face(bot, core, y0, -1, planar(768, 0.74));   // stays inside the rot-free part
  } else {
    face(top, core, y1, 1, planar(768, 1));
    face(bot, hole, y0, -1, planar(768, 1));
  }

  // sides
  const row = isTop ? 512 : 576;
  for (let i = 0; i < top.length; i++) {
    const j = (i + 1) % top.length, a = top[i], b = top[j], a2 = bot[i], b2 = bot[j];
    if (a.kind === "rim") {
      const fa = Math.atan2(a.x, a.z);
      let fb = Math.atan2(b.x, b.z);
      if (fb < fa) fb += Math.PI * 2;
      let ta = ((fa + Math.PI) / (Math.PI * 2)) * S, tb = ((fb + Math.PI) / (Math.PI * 2)) * S;
      // the quad over the seam is slid back a whole board joint, unseen at the back
      if (tb > S) { ta -= tb - S; tb = S; }
      const na = V(a.x, 0, a.z).normalize(), nb = V(b.x, 0, b.z).normalize();
      quad(
        { p: V(a.x, y1, a.z), n: na, t: [ta, row] }, { p: V(b.x, y1, b.z), n: nb, t: [tb, row] },
        { p: V(b2.x, y0, b2.z), n: nb, t: [tb, row + 64] }, { p: V(a2.x, y0, a2.z), n: na, t: [ta, row + 64] });
    } else {
      const n = V(b.z - a.z, 0, a.x - b.x).normalize();
      // the outline runs with rising circle angle, so outward is to its right
      const m = V((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
      const [au, av] = toUV(a.x, a.z), [bu, bv] = toUV(b.x, b.z);
      const sawn = Math.abs(au - bu) < 0.002;
      if (sawn) {
        // side of the neighbouring board: faces into the gap
        const [x, z] = toXZ(1, 0);
        n.set(x, 0, z).multiplyScalar(au < (BOARDS[3] + BOARDS[4]) / 2 ? 1 : -1);
      } else {
        const [x, z] = toXZ(0, 1);
        if (n.x * x + n.z * z < 0) n.negate();
      }
      const len = Math.hypot(a.x - b.x, a.z - b.z);
      const box = sawn ? [200, 200 + len * 540, row + 2, row + 62] : [20 + i * 23, 20 + i * 23 + len * 1300, 912, 1008];
      quad(
        { p: V(a.x, y1, a.z), n, t: [box[0], box[2]] }, { p: V(b.x, y1, b.z), n, t: [box[1], box[2]] },
        { p: V(b2.x, y0, b2.z), n, t: [box[1], box[3]] }, { p: V(a2.x, y0, a2.z), n, t: [box[0], box[3]] });
    }
  }
}

function body() {
  const B = builder(), { V, tri, quad } = B;
  disc(B, 0, T, false);
  disc(B, H - T, H, true);

  const tube = (n, rad, y0, y1, turn, out, box) => {
    const pts = circle(n, rad, turn);
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      const na = V(a.x, 0, a.z).normalize().multiplyScalar(out), nb = V(b.x, 0, b.z).normalize().multiplyScalar(out);
      const ta = box[0] + (i / n) * (box[1] - box[0]), tb = box[0] + ((i + 1) / n) * (box[1] - box[0]);
      quad(
        { p: V(a.x, y1, a.z), n: na, t: [ta, box[2]] }, { p: V(b.x, y1, b.z), n: nb, t: [tb, box[2]] },
        { p: V(b.x, y0, b.z), n: nb, t: [tb, box[3]] }, { p: V(a.x, y0, a.z), n: na, t: [ta, box[3]] });
    }
  };
  tube(12, CORE, T, H - T, 0, 1, [0, 1024, 643, 888]);
  tube(8, HOLE, 0, H, 0, -1, [768, 1024, 896, 1024]);

  // three square bolt heads
  boltSpots().forEach(([u, v], k) => {
    const [x, z] = toXZ(u, v), turn = [0.3, 1.05, 0.62][k], h = 0.015;
    const lo = circle(4, 0.025, turn).map((p) => V(x + p.x, H, z + p.z));
    const hi = circle(4, 0.022, turn).map((p) => V(x + p.x, H + h, z + p.z));
    const up = V(0, 1, 0);
    const t = [[644, 900], [700, 900], [700, 956], [644, 956]];
    quad(...hi.map((p, i) => ({ p, n: up, t: t[i] })));
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const n = lo[i].clone().add(lo[j]).multiplyScalar(0.5).sub(V(x, H, z)).setY(0).normalize();
      quad({ p: hi[i], n, t: [704, 960] }, { p: hi[j], n, t: [764, 960] },
        { p: lo[j], n, t: [764, 1020] }, { p: lo[i], n, t: [704, 1020] });
    }
  });
  return B.geo();
}

// old black cable: two and a half slack turns lying low on the core, one end over the edge
function cable() {
  const B = builder(), { V, tri, quad } = B;
  const h = 0.0105;                               // half the thickness
  const onCore = CORE - 0.0012 + h, onDisc = T + h;
  const deg = THREE.MathUtils.degToRad;
  const rings = [];
  const ring = (c, n, up, on) => {
    // corners run: inner low, outer low, outer high, inner high
    const d = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => n.clone().multiplyScalar(i).addScaledVector(up, j));
    rings.push({ c, pts: d.map((o) => c.clone().addScaledVector(o, h)), nor: d.map((o) => o.clone().normalize()), ...on });
  };

  // turns: joints on the core's corners, heights level at the back, sagging at the front
  const first = -960, last = -60;
  for (let a = first; a <= last; a += 30) {
    const front = Math.max(0, Math.cos(deg(a))) ** 2;
    const base = 0.092 - (a + 180) * (0.033 / 360) + 0.0035 * Math.sin(a * 0.029);
    const y = Math.max(onDisc, base - front * (a < -540 ? 0.03 : 0.046));
    const rad = a === first ? CORE - 0.02 : onCore;          // the inner end goes into the drum
    const n = V(Math.sin(deg(a)), 0, Math.cos(deg(a)));
    ring(n.clone().multiplyScalar(rad).setY(y), n, V(0, 1, 0), { core: true, disc: y < onDisc + 1e-6 });
  }

  // the loose end: out across the lower disc, softly over its edge, along the ground
  const tail = [[-41, 0.212, onDisc], [-27, 0.274, onDisc], [-21, 0.311, T + 0.001],
    [-16.5, 0.327, 0.022], [-2, 0.342, h]]
    .map(([a, rad, y]) => V(Math.sin(deg(a)) * rad, y, Math.cos(deg(a)) * rad));
  const from = rings[rings.length - 1];
  const path = [from.c, ...tail];
  let n = from.pts[1].clone().sub(from.pts[0]).normalize(), up = V(0, 1, 0);
  let prev = V(Math.cos(deg(last)), 0, -Math.sin(deg(last)));
  for (let i = 1; i < path.length; i++) {
    const into = path[i].clone().sub(path[i - 1]).normalize();
    const out = path[i + 1] ? path[i + 1].clone().sub(path[i]).normalize() : into;
    const tan = into.add(out).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(prev, tan);
    n = n.clone().applyQuaternion(q); up = up.clone().applyQuaternion(q); prev = tan;
    ring(path[i], n, up, {});
  }

  const uvAt = (i, s) => [392 + (i % 6) * 28, 900 + s * 29];
  for (let i = 0; i < rings.length - 1; i++) {
    const A = rings[i], Z = rings[i + 1];
    for (let s = 0; s < 4; s++) {
      // faces pressed against the core (inner, 3) or the disc (low, 0) are never seen
      if (s === 3 && A.core && Z.core) continue;
      if (s === 0 && A.disc && Z.disc) continue;
      const s2 = (s + 1) % 4;
      const c = (rg, j, i2, sv) => ({ p: rg.pts[j], n: rg.nor[j], t: uvAt(i2, sv) });
      quad(c(A, s, i, s), c(A, s2, i, s + 1), c(Z, s2, i + 1, s + 1), c(Z, s, i + 1, s));
    }
  }
  // blunt cut end with its copper showing
  const end = rings[rings.length - 1], dir = end.c.clone().sub(rings[rings.length - 2].c).normalize();
  const uvEnd = [[578, 964], [634, 964], [634, 1020], [578, 1020]];
  quad(...end.pts.map((p, j) => ({ p, n: dir, t: uvEnd[j] })));
  return B.geo();
}

export default function make() {
  const map = paint();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.88, metalness: 0.0 });
  const group = new THREE.Group();
  group.name = "cable spool";
  const drum = new THREE.Mesh(body(), mat);
  drum.name = "drum";
  const wire = new THREE.Mesh(cable(), mat);
  wire.name = "cable";
  group.add(drum, wire);
  for (const m of group.children) { m.castShadow = true; m.receiveShadow = true; }
  return group;
}
