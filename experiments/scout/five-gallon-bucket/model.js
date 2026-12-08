import * as THREE from "three";

// Five-gallon bucket, orange HDPE, found junk: dented, one chunk gone from the rim,
// dried white paint running down the outside, rusty bail leaning over the front.
// Metres. Y up, origin on the ground under the middle, front is +Z.

const N = 24; // columns around the bucket
const TEX = 1024;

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
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Texture layout (canvas px, top = 0):
//   0-340    outer wall (wraps around, front stencil at x=512)
//   340-700  inner wall   700-740 rim   740-900 floor/underside (x 0-512), lug patch (x 600-1024)
//   900-1024 bail wire (x 0-512), grip (x 512-1024)
function makeTexture() {
  const R = rng(11);
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const c = cv.getContext("2d");
  const rr = (a, b) => a + (b - a) * R();

  const clip = (x0, y0, x1, y1, fn) => {
    c.save();
    c.beginPath();
    c.rect(x0, y0, x1 - x0, y1 - y0);
    c.clip();
    fn();
    c.restore();
  };
  // blob drawn three times so it wraps around the seam
  const blob = (x, y, rx, ry, col, wrap = true) => {
    c.fillStyle = col;
    for (const dx of wrap ? [-TEX, 0, TEX] : [0]) {
      c.beginPath();
      c.ellipse(x + dx, y, rx, ry, 0, 0, Math.PI * 2);
      c.fill();
    }
  };
  // soft round patch (no hard edge) that wraps around the seam
  const soft = (x, y, r, rgb, a, sy = 1) => {
    for (const dx of [-TEX, 0, TEX]) {
      c.save();
      c.translate(x + dx, y);
      c.scale(1, sy);
      const gr = c.createRadialGradient(0, 0, 0, 0, 0, r);
      gr.addColorStop(0, `rgba(${rgb},${a})`);
      gr.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = gr;
      c.fillRect(-r, -r, 2 * r, 2 * r);
      c.restore();
    }
  };
  const speckle = (y0, y1, n, cols, size = 2) => {
    for (let k = 0; k < n; k++) {
      c.fillStyle = cols[(R() * cols.length) | 0];
      c.fillRect(R() * TEX, rr(y0, y1), rr(1, size), rr(1, size));
    }
  };
  const streaks = (y0, y1, n, col, wmax = 3, lmin = 40, lmax = 180) => {
    for (let k = 0; k < n; k++) {
      c.fillStyle = col;
      const x = R() * TEX, y = rr(y0, y1 - 20);
      c.fillRect(x, y, rr(1, wmax), Math.min(rr(lmin, lmax), y1 - y));
    }
  };

  // ---- outer wall
  clip(0, 0, TEX, 340, () => {
    const g = c.createLinearGradient(0, 0, 0, 340);
    g.addColorStop(0, "#e2742c");
    g.addColorStop(0.45, "#d45a1d");
    g.addColorStop(0.8, "#c04d1a");
    g.addColorStop(1, "#7d4424");
    c.fillStyle = g;
    c.fillRect(0, 0, TEX, 340);
    for (let k = 0; k < 90; k++)
      soft(R() * TEX, rr(0, 340), rr(30, 110), R() < 0.5 ? "255,190,120" : "80,20,0", rr(0.05, 0.12), 0.6);
    // sun-bleached patch
    const bg = c.createRadialGradient(250, 90, 5, 250, 90, 120);
    bg.addColorStop(0, "rgba(255,225,190,0.45)");
    bg.addColorStop(1, "rgba(255,225,190,0)");
    c.fillStyle = bg;
    c.fillRect(100, 0, 300, 260);
    speckle(0, 340, 9000, ["rgba(50,20,5,0.18)", "rgba(255,210,150,0.16)", "rgba(0,0,0,0.12)"], 3);
    streaks(0, 340, 110, "rgba(60,30,10,0.10)", 3);
    // mud and dust at the foot
    const mg = c.createLinearGradient(0, 250, 0, 340);
    mg.addColorStop(0, "rgba(90,62,38,0)");
    mg.addColorStop(1, "rgba(90,62,38,0.75)");
    c.fillStyle = mg;
    c.fillRect(0, 250, TEX, 90);
    for (let k = 0; k < 220; k++) soft(R() * TEX, rr(270, 345), rr(6, 22), "70,48,30", rr(0.1, 0.3), 0.5);
    speckle(285, 340, 1800, ["rgba(60,40,25,0.55)", "rgba(150,120,90,0.4)"], 4);
    streaks(260, 340, 60, "rgba(70,48,30,0.25)", 3, 15, 60);
    // scratches
    c.strokeStyle = "rgba(240,200,160,0.35)";
    for (let k = 0; k < 40; k++) {
      c.lineWidth = rr(0.6, 1.6);
      const x = R() * TEX, y = rr(20, 300);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + rr(-60, 60), y + rr(-20, 20));
      c.stroke();
    }
    // front stencil
    c.fillStyle = "rgba(34,28,24,0.85)";
    c.font = "bold 78px Impact, 'Arial Black', Arial, sans-serif";
    c.textAlign = "center";
    c.fillText("5 GAL", 512, 170);
    c.fillRect(425, 192, 175, 7);
    c.font = "bold 26px Arial, sans-serif";
    c.fillText("19 L  •  HDPE 2", 512, 232);
    // wear it away
    for (let k = 0; k < 1400; k++) {
      c.fillStyle = R() < 0.7 ? "rgba(208,96,38,0.8)" : "rgba(225,130,70,0.7)";
      c.fillRect(rr(415, 615), rr(95, 245), rr(1, 5), rr(1, 3));
    }
    streaks(100, 240, 50, "rgba(210,100,45,0.7)", 2, 5, 22);
    // dried white paint: runs over the rim on the right side, under the broken rim
    c.fillStyle = "#ebe4d2";
    c.beginPath();
    c.moveTo(636, 0);
    for (let x = 636; x <= 792; x += 6) c.lineTo(x, 22 + 7 * Math.sin(x * 0.21) + rr(-3, 3));
    c.lineTo(792, 0);
    c.fill();
    soft(715, 12, 70, "255,255,255", 0.25, 0.3);
    for (let k = 0; k < 14; k++) {
      const x = 640 + k * 10.5 + rr(-3, 3), w = rr(7, 15), len = rr(30, 170);
      c.fillRect(x, 20, w, len);
      blob(x + w / 2, 20 + len, w / 2, w / 2, "#ebe4d2", false);
    }
    blob(700, 160, 9, 12, "#ebe4d2", false);
    c.fillStyle = "rgba(120,100,70,0.18)";
    for (let k = 0; k < 14; k++) c.fillRect(640 + k * 10.5 + 8, 24, 2, rr(20, 110));
    speckle(0, 180, 500, ["rgba(120,110,90,0.35)"], 2);
  });

  // ---- inner wall
  clip(0, 340, TEX, 700, () => {
    const g = c.createLinearGradient(0, 340, 0, 700);
    g.addColorStop(0, "#b6521c");
    g.addColorStop(0.6, "#8f3f17");
    g.addColorStop(1, "#3d2616");
    c.fillStyle = g;
    c.fillRect(0, 340, TEX, 360);
    for (let k = 0; k < 90; k++) soft(R() * TEX, rr(340, 700), rr(30, 90), R() < 0.5 ? "255,170,100" : "30,10,0", rr(0.05, 0.12), 0.7);
    speckle(340, 700, 6000, ["rgba(20,8,0,0.2)", "rgba(230,170,110,0.12)"], 3);
    streaks(340, 700, 90, "rgba(25,12,5,0.22)", 4, 60, 260);
    // paint crust at the lip, thicker on the right
    c.fillStyle = "rgba(226,218,198,0.75)";
    for (let k = 0; k < 26; k++) {
      const x = rr(610, 850), w = rr(5, 11), len = rr(25, 110);
      c.fillRect(x, 340, w, len);
      blob(x + w / 2, 340 + len, w / 2, w / 2, "rgba(226,218,198,0.75)", false);
    }
    soft(730, 345, 110, "226,218,198", 0.55, 0.4);
    // water tide line
    c.fillStyle = "rgba(60,40,22,0.45)";
    for (let x = 0; x < TEX; x += 8) c.fillRect(x, 575 + Math.sin(x * 0.03) * 6, 9, rr(10, 22));
  });

  // ---- rim
  clip(0, 700, TEX, 740, () => {
    c.fillStyle = "#cc561d";
    c.fillRect(0, 700, TEX, 40);
    speckle(700, 740, 1500, ["rgba(240,210,170,0.18)", "rgba(40,20,10,0.25)", "rgba(120,110,100,0.2)"], 2);
    for (let k = 0; k < 40; k++) soft(R() * TEX, rr(702, 738), rr(10, 30), "200,190,170", 0.15, 0.3);
    c.fillStyle = "#e6dfcc";
    c.fillRect(640, 700, 150, 22);
  });

  // ---- floor and underside (u mirrored into x 0-512)
  clip(0, 740, 512, 900, () => {
    c.fillStyle = "#44301f";
    c.fillRect(0, 740, 512, 160);
    for (let k = 0; k < 70; k++) {
      const gr = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      c.save();
      c.translate(R() * 512, rr(740, 900));
      c.scale(rr(14, 44), rr(8, 24));
      gr.addColorStop(0, R() < 0.5 ? "rgba(120,92,58,0.4)" : "rgba(12,8,4,0.4)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = gr;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    }
    speckle(740, 900, 3000, ["rgba(20,12,6,0.4)", "rgba(150,120,80,0.25)"], 3);
    for (let k = 0; k < 10; k++) { // dead leaf bits
      c.save();
      c.translate(rr(150, 360), rr(780, 870));
      c.rotate(R() * 6);
      c.fillStyle = "rgba(105,72,32,0.85)";
      c.beginPath();
      c.ellipse(0, 0, rr(6, 12), rr(2, 4), 0, 0, 7);
      c.fill();
      c.restore();
    }
  });
  c.fillStyle = "#cb561d"; // lug patch
  c.fillRect(600, 740, 424, 160);
  clip(600, 740, 1024, 900, () => speckle(740, 900, 1800, ["rgba(40,18,5,0.3)", "rgba(255,200,140,0.2)"], 3));
  c.fillStyle = "#1c120b"; // lug hole face
  c.beginPath();
  c.ellipse(910, 820, 41, 24, 0, 0, 7);
  c.fill();

  // ---- bail wire: rusty steel
  clip(0, 900, 512, 1024, () => {
    c.fillStyle = "#6a625b";
    c.fillRect(0, 900, 512, 124);
    for (let k = 0; k < 120; k++) blob(R() * 512, rr(900, 1024), rr(10, 40), rr(5, 20), R() < 0.65 ? "rgba(140,70,28,0.5)" : "rgba(40,36,34,0.4)", false);
    speckle(900, 1024, 2500, ["rgba(160,80,30,0.5)", "rgba(30,30,30,0.4)"], 3);
  });
  // ---- grip: dark plastic
  clip(512, 900, 1024, 1024, () => {
    c.fillStyle = "#2d2b28";
    c.fillRect(512, 900, 512, 124);
    speckle(900, 1024, 1500, ["rgba(110,105,95,0.35)", "rgba(0,0,0,0.5)"], 3);
    streaks(900, 1024, 40, "rgba(150,140,125,0.2)", 2, 10, 60);
  });

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const vOf = (py) => 1 - py / TEX;

// ----- lathe strips (own lathe, so every strip has its own hard edges and
// normals come from the finished, dented positions)
const CHUNK_W = { 16: 0.25, 17: 0.7, 18: 1.0, 19: 0.6, 20: 0.15 }; // broken rim, columns around +x (right)

function deform(r, phi, y, i) {
  if (r > 0.1) {
    // dent, front left
    let dp = phi - -0.96;
    dp = Math.atan2(Math.sin(dp), Math.cos(dp));
    const g = Math.exp(-0.5 * ((dp / 0.3) ** 2 + ((y - 0.17) / 0.075) ** 2));
    r -= 0.016 * g;
    // a little out of round
    r *= 1 + 0.006 * Math.cos(2 * phi - 0.6);
    // broken rim
    const w = CHUNK_W[i % N] || 0;
    const s = smooth(0.3, 0.346, y);
    y -= w * 0.044 * s;
    r -= w * 0.006 * s;
  }
  return [r * Math.sin(phi), y, r * Math.cos(phi)];
}

function addStrip(acc, pts, ya, yb, opts = {}) {
  const M = pts.length;
  const len = [0];
  for (let j = 1; j < M; j++) len.push(len[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
  const total = len[M - 1];
  const P = [];
  for (let i = 0; i <= N; i++) {
    const phi = (i / N - 0.5) * Math.PI * 2;
    for (let j = 0; j < M; j++) P.push(deform(pts[j][0], phi, pts[j][1], i));
  }
  const at = (i, j) => P[((i + N) % N) * M + j];
  const base = acc.pos.length / 3;
  const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    for (let j = 0; j < M; j++) {
      const p = P[i * M + j];
      acc.pos.push(p[0], p[1], p[2]);
      const ia = i % N;
      const p1 = at(ia + 1, j), p0 = at(ia - 1, j);
      const q1 = at(ia, Math.min(j + 1, M - 1)), q0 = at(ia, Math.max(j - 1, 0));
      a.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
      b.set(q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]);
      v.crossVectors(a, b);
      if (v.lengthSq() < 1e-14) v.set(0, opts.centerY || 1, 0);
      v.normalize();
      acc.nor.push(v.x, v.y, v.z);
      if (opts.planar) {
        const phi = (i / N - 0.5) * Math.PI * 2;
        acc.uv.push((256 + pts[j][0] * Math.sin(phi) * 600) / TEX, vOf(820 + pts[j][0] * Math.cos(phi) * 600));
        continue;
      }
      acc.uv.push(i / N, vOf(ya + (yb - ya) * (len[j] / total)));
    }
  }
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M - 1; j++) {
      const A = base + i * M + j, B = base + (i + 1) * M + j, C = A + 1, D = B + 1;
      acc.idx.push(A, B, C, B, D, C);
    }
  }
}

function remapUV(geo, x0, y0, x1, y1) {
  const uv = geo.attributes.uv;
  for (let k = 0; k < uv.count; k++) {
    uv.setXY(k, (x0 + uv.getX(k) * (x1 - x0)) / TEX, vOf(y0 + (1 - uv.getY(k)) * (y1 - y0)));
  }
}

// box faces are 4 vertices each: +x -x +y -y +z -z. The +-z faces carry the wire hole.
function lugUV(geo) {
  const uv = geo.attributes.uv;
  for (let k = 0; k < uv.count; k++) {
    const hole = k >= 16;
    const [x0, x1] = hole ? [820, 1000] : [620, 800];
    uv.setXY(k, (x0 + uv.getX(k) * (x1 - x0)) / TEX, vOf(750 + (1 - uv.getY(k)) * 140));
  }
}

export default function make() {
  const map = makeTexture();
  const plastic = new THREE.MeshStandardMaterial({ map, roughness: 0.72, metalness: 0 });
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0.35 });

  const acc = { pos: [], nor: [], uv: [], idx: [] };
  // underside (faces down)
  addStrip(acc, [[0, 0.008], [0.105, 0.008], [0.124, 0]], 0, 0, { planar: true, centerY: -1 });
  // outer wall, foot to under the rim
  addStrip(
    acc,
    [
      [0.124, 0.0], [0.1335, 0.01], [0.1385, 0.028], [0.135, 0.048], [0.138, 0.12], [0.142, 0.2],
      [0.1457, 0.275], [0.1505, 0.296], [0.1466, 0.312], [0.153, 0.326], [0.1485, 0.338], [0.15, 0.346],
    ],
    340, 0,
  );
  // rolled rim
  addStrip(acc, [[0.15, 0.346], [0.159, 0.353], [0.1598, 0.364], [0.1575, 0.372], [0.147, 0.373], [0.145, 0.366]], 700, 740);
  // inner wall
  addStrip(acc, [[0.145, 0.366], [0.1445, 0.33], [0.141, 0.19], [0.1325, 0.025]], 340, 700);
  // inner floor (faces up)
  addStrip(acc, [[0.1325, 0.025], [0.122, 0.014], [0, 0.014]], 0, 0, { planar: true, centerY: 1 });

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(acc.pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(acc.nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(acc.uv, 2));
  g.setIndex(acc.idx);
  const body = new THREE.Mesh(g, plastic);
  body.name = "bucket";

  const group = new THREE.Group();
  group.name = "five-gallon-bucket";
  group.add(body);

  // lugs (ears) on the wall, at +-x
  for (const s of [-1, 1]) {
    const lug = new THREE.BoxGeometry(0.022, 0.032, 0.05);
    lugUV(lug);
    const m = new THREE.Mesh(lug, plastic);
    m.position.set(s * 0.1585, 0.335, 0);
    m.rotation.z = s * -0.05;
    m.name = "lug";
    group.add(m);
  }

  // bail: steel wire arc with a plastic grip, flopped forward over the front
  const bail = new THREE.Group();
  bail.position.y = 0.335;
  bail.rotation.x = 0.95;
  const pts = [];
  for (let k = 0; k <= 12; k++) {
    const th = (k / 12) * Math.PI;
    pts.push(new THREE.Vector3(0.166 * Math.cos(th), 0.15 * Math.sin(th) + 0.002 * Math.sin(th * 3), 0));
  }
  const wire = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.0032, 4, false);
  remapUV(wire, 40, 920, 480, 1000);
  const wm = new THREE.Mesh(wire, steel);
  wm.name = "bail";
  bail.add(wm);
  const grip = new THREE.CylinderGeometry(0.0095, 0.0095, 0.1, 6, 1);
  grip.rotateZ(Math.PI / 2);
  remapUV(grip, 560, 920, 980, 1000);
  const gm = new THREE.Mesh(grip, plastic);
  gm.position.set(0, 0.1505, 0);
  gm.name = "grip";
  bail.add(gm);
  group.add(bail);

  return group;
}
