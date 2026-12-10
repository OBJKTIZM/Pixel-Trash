import * as THREE from "three";

// Milk crate, as found. Metres. 330 x 330 x 280 mm. Front is +Z.
const W = 0.33, H = 0.28, P = 0.034;        // size, post width
const T = 0.014;                             // wall thickness
const BAND0 = 0.20;                          // band bottom
const RIM = 0.02;                            // base rim height
const S = 1024;

// ---- texture atlas -------------------------------------------------------
// wall grid (0,0)-(512,380); floor grid (512,0)-(1024,512); band strip y 520-644;
// plain red (0,700)-(512,1024); dark inside (512,700)-(1024,1024)
const R = { wall: [0, 0, 512, 380], floor: [512, 0, 1024, 512], band: [0, 520, 1024, 768],
  plain: [8, 788, 504, 1016], dark: [520, 788, 1016, 1016] };

function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function makeTexture() {
  const c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d");
  const r = rnd(7);
  g.clearRect(0, 0, S, S);
  const RED = "#a3453d", REDL = "#b45a50", REDD = "#86342f";
  // plain red with sun fade and scuffs
  function fill(rc, col, grimy) {
    const [x0, y0, x1, y1] = rc;
    g.fillStyle = col; g.fillRect(x0 - 8, y0 - 8, x1 - x0 + 16, y1 - y0 + 16);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${r() < .5 ? "255,235,225" : "40,15,10"},${r() * 0.05})`;
      g.fillRect(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 2 + r() * 14, 1 + r() * 5);
    }
    if (grimy) for (let i = 0; i < 300; i++) {
      g.fillStyle = `rgba(30,22,10,${r() * 0.12})`;
      g.beginPath(); g.arc(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 4 + r() * 22, 0, 7); g.fill();
    }
  }
  fill(R.plain, RED);
  fill(R.dark, "#5a2420", true);
  // white scuffs on plain (edges of posts etc.)
  function scuffs(rc, n, a) {
    const [x0, y0, x1, y1] = rc;
    for (let i = 0; i < n; i++) {
      g.strokeStyle = `rgba(240,232,220,${a * (0.3 + r() * 0.7)})`; g.lineWidth = 1 + r() * 3;
      const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), a2 = r() * 6.28, l = 6 + r() * 30;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a2) * l, y + Math.sin(a2) * l * 0.3); g.stroke();
    }
  }
  scuffs(R.plain, 160, 0.5);
  // bands of heavier scuff at left/right edges of plain (post edges)
  g.fillStyle = "rgba(235,228,215,0.45)"; g.fillRect(R.plain[0], R.plain[1], 14, 300);
  g.fillStyle = "rgba(235,228,215,0.45)"; g.fillRect(R.plain[2] - 14, R.plain[1], 14, 300);
  // band strip
  g.save();
  fill(R.band, REDL);
  const [bx0, by0, bx1, by1] = R.band;
  // moulded name: shadow then light fill
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 62px Arial, Helvetica, sans-serif";
  const cx = (bx0 + bx1) / 2, cy = by0 + 50;
  g.fillStyle = "rgba(60,15,10,0.55)"; g.fillText("HOLLOW BROOK DAIRY", cx - 2, cy + 3);
  g.fillStyle = "rgba(255,225,205,0.75)"; g.fillText("HOLLOW BROOK DAIRY", cx, cy);
  g.font = "700 18px Arial, sans-serif";
  g.fillStyle = "rgba(70,20,15,0.6)"; g.fillText("NO. 214  •  RETURN WHEN EMPTY", 160, by1 - 14);
  g.fillText("NO. 214  •  RETURN WHEN EMPTY", 860, by0 + 14);
  g.restore();
  scuffs(R.band, 220, 0.6);
  // white edge wear on band top/bottom
  g.fillStyle = "rgba(238,230,218,0.55)";
  for (let x = bx0; x < bx1; x += 6 + r() * 30) g.fillRect(x, by0, 4 + r() * 24, 2 + r() * 4);
  for (let x = bx0; x < bx1; x += 6 + r() * 30) g.fillRect(x, by1 - 4, 4 + r() * 24, 3 + r() * 4);
  // crack lines near the split corner (strip end region)
  g.strokeStyle = "rgba(25,10,8,0.8)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(985, by0); g.lineTo(978, by0 + 60); g.lineTo(990, by0 + 120); g.lineTo(982, by1); g.stroke();
  g.strokeStyle = "rgba(240,230,215,0.6)"; g.lineWidth = 1;
  g.beginPath(); g.moveTo(988, by0); g.lineTo(981, by0 + 60); g.lineTo(993, by0 + 120); g.stroke();
  // grids: bars opaque, holes transparent
  function grid(rc, cols, rows, barFrac, grimeBottom) {
    const [x0, y0, x1, y1] = rc, w = x1 - x0, h = y1 - y0;
    g.fillStyle = RED; g.fillRect(x0, y0, w, h);
    for (let i = 0; i < 700; i++) {
      g.fillStyle = `rgba(${r() < .5 ? "255,235,225" : "40,15,10"},${r() * 0.06})`;
      g.fillRect(x0 + r() * w, y0 + r() * h, 2 + r() * 12, 1 + r() * 4);
    }
    // grime at lower edge
    const gr = g.createLinearGradient(0, y1 - h * 0.35, 0, y1);
    gr.addColorStop(0, "rgba(40,28,14,0)"); gr.addColorStop(1, `rgba(40,28,14,${grimeBottom})`);
    g.fillStyle = gr; g.fillRect(x0, y1 - h * 0.35, w, h * 0.35);
    // holes
    const cw = w / cols, ch = h / rows;
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#000";
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const hw = cw * (1 - barFrac), hh = ch * (1 - barFrac);
      g.fillRect(x0 + i * cw + (cw - hw) / 2, y0 + j * ch + (ch - hh) / 2, hw, hh);
    }
    g.globalCompositeOperation = "source-over";
    // highlight bars (light from top) and shadow on bottom bars
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const hw = cw * (1 - barFrac), hh = ch * (1 - barFrac);
      const hx = x0 + i * cw + (cw - hw) / 2, hy = y0 + j * ch + (ch - hh) / 2;
      g.fillStyle = "rgba(255,225,210,0.22)"; g.fillRect(hx - 2, hy - (ch - hh) / 2, hw + 4, 3);
      g.fillStyle = "rgba(30,8,5,0.3)"; g.fillRect(hx - 2, hy + hh, hw + 4, 3);
    }
    // white scuffs
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = `rgba(240,232,220,${0.2 + r() * 0.4})`; g.lineWidth = 1 + r() * 2;
      const x = x0 + r() * w, y = y0 + r() * h;
      g.globalCompositeOperation = "source-atop";
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + r() * 20, y + (r() - .5) * 4); g.stroke();
      g.globalCompositeOperation = "source-over";
    }
  }
  grid(R.wall, 12, 9, 0.5, 0.45);
  grid(R.floor, 12, 12, 0.5, 0.35);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// ---- geometry helpers ----------------------------------------------------
function uvp(px, py) { return [px / S, 1 - py / S]; }
function mapRect(rc, a, b) { // a,b in 0..1 across rect
  return uvp(rc[0] + a * (rc[2] - rc[0]), rc[1] + b * (rc[3] - rc[1]));
}

function builder() {
  const pos = [], uv = [], idx = [];
  function quad(p, uvs) {
    const n = pos.length / 3;
    for (let i = 0; i < 4; i++) { pos.push(...p[i]); uv.push(...uvs[i]); }
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  // box with face roles: "out" faces get printed band mapping when bandMap true
  function box(x0, x1, y0, y1, z0, z1, o = {}) {
    const outer = o.outer || "plain", inner = o.inner || "dark";
    const faces = [ // [dir, corners ccw seen from outside, role]
      ["+z", [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]],
      ["-z", [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]],
      ["+x", [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]],
      ["-x", [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]],
      ["+y", [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]],
      ["-y", [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]],
    ];
    for (const [d, c] of faces) {
      let role = "plain";
      const outward = o.out && o.out.includes(d), inward = o.in && o.in.includes(d);
      if (outward) role = outer; else if (inward) role = "dark";
      else if (o.dark && o.dark.includes(d)) role = "dark";
      const uvs = c.map(([x, y, z]) => {
        if (role === "band") {
          let u;
          if (d === "+z") u = (x + W / 2) / W; else if (d === "-z") u = (W / 2 - x) / W;
          else if (d === "+x") u = (W / 2 - z) / W; else u = (z + W / 2) / W;
          const v = 1 - (y - BAND0) / (H - BAND0);
          return mapRect(R.band, Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v)));
        }
        const rc = role === "dark" ? R.dark : R.plain;
        // map by position so faces are not stretched; use y and the horizontal axis
        const h = d[1] === "x" ? z : x;
        const a = d[1] === "y" ? (x + 1) % 1 * 3 % 1 : ((h + 1) * 3) % 1;
        const b = d[1] === "y" ? ((z + 1) * 3) % 1 : y / H;
        return mapRect(rc, Math.abs(a) * 0.8 + 0.1, Math.min(0.95, Math.max(0.05, Math.abs(b))));
      });
      quad(c, uvs);
    }
  }
  function geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  return { box, quad, geometry };
}

export default function make() {
  const tex = makeTexture();
  const solidMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0 });
  const gridMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0,
    alphaTest: 0.5, side: THREE.DoubleSide });
  const root = new THREE.Group(); root.name = "milk crate";
  const b = builder();
  const h2 = W / 2, L = h2 - P;                  // inner span between posts
  const BY1 = H;

  // base rim ring, posts, floor runners
  b.box(-h2 + P, h2 - P, 0, RIM, h2 - T, h2, { out: ["+z", "-y"], outer: "plain", in: ["-z"] });
  b.box(-h2 + P, h2 - P, 0, RIM, -h2, -h2 + T, { out: ["-z", "-y"], in: ["+z"] });
  b.box(h2 - T, h2, 0, RIM, -h2 + P, h2 - P, { out: ["+x", "-y"], in: ["-x"] });
  b.box(-h2, -h2 + T, 0, RIM, -h2 + P, h2 - P, { out: ["-x", "-y"], in: ["+x"] });
  for (const x of [-0.05, 0.05]) b.box(x - 0.007, x + 0.007, 0, RIM, -h2 + T, h2 - T, { dark: ["+z", "-z"] });
  b.box(-0.007, 0.007, 0, RIM, -h2 + T, h2 - T, {});

  // corner posts (the +x +z one is broken: shorter, top piece separate)
  const posts = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  for (const [sx, sz] of posts) {
    const x0 = sx < 0 ? -h2 : h2 - P, x1 = sx < 0 ? -h2 + P : h2;
    const z0 = sz < 0 ? -h2 : h2 - P, z1 = sz < 0 ? -h2 + P : h2;
    const broken = sx > 0 && sz > 0;
    const top = broken ? BAND0 - 0.002 : H;
    b.box(x0, x1, 0, top, z0, z1, { out: sx > 0 ? ["+x"] : ["-x"], dark: sx > 0 ? ["-x"] : ["+x"] });
    // fix outward z faces: dark inner z
  }
  // corner posts: outward z faces plain by default, inner z faces dark, handled loosely above

  // band: four sides, each with a hand slot
  const SLOT_W = 0.125, SLOT_B = 0.222, SLOT_T = 0.248;
  function bandSide(side) {
    // coordinates along the wall: s from -L to L. returns boxes through helper
    const sideInfo = {
      "+z": (s0, s1, y0, y1, o) => b.box(s0, s1, y0, y1, h2 - T - 0.003, h2 + 0.003, o),
      "-z": (s0, s1, y0, y1, o) => b.box(-s1, -s0, y0, y1, -h2 - 0.003, -h2 + T + 0.003, o),
      "+x": (s0, s1, y0, y1, o) => b.box(h2 - T - 0.003, h2 + 0.003, y0, y1, -s1, -s0, o),
      "-x": (s0, s1, y0, y1, o) => b.box(-h2 - 0.003, -h2 + T + 0.003, y0, y1, s0, s1, o),
    }[side];
    const o = { out: [side], outer: "band", in: [{ "+z": "-z", "-z": "+z", "+x": "-x", "-x": "+x" }[side]],
      dark: ["+y", "-y"] };
    const left = side === "+z" ? -L : -L, right = L;
    const gapL = side === "+z" ? 0.0 : 0.0;
    sideInfo(-L, -SLOT_W / 2, BAND0, BY1, o);
    sideInfo(SLOT_W / 2, L, BAND0, BY1, o);
    sideInfo(-SLOT_W / 2, SLOT_W / 2, BAND0, SLOT_B, { ...o, dark: ["+y", "-y"] });
    sideInfo(-SLOT_W / 2, SLOT_W / 2, SLOT_T, BY1, { ...o, dark: ["-y"] });
  }
  for (const s of ["-z", "-x", "-z"].slice(0, 0)) bandSide(s);
  bandSide("-z"); bandSide("-x"); bandSide("+z"); bandSide("+x");

  // top lip: a slightly proud ring on the band top, giving the outline a step
  const LIP = 0.003, LY0 = H - 0.012;
  b.box(-h2 + P, h2 - P, LY0, H, h2 - T - 0.003, h2 + LIP, { out: ["+z"], outer: "plain", dark: ["-y"] });
  b.box(-h2 + P, h2 - P, LY0, H, -h2 - LIP, -h2 + T + 0.003, { out: ["-z"], dark: ["-y"] });
  b.box(h2 - T - 0.003, h2 + LIP, LY0, H, -h2 + P, h2 - P, { out: ["+x"], dark: ["-y"] });
  b.box(-h2 - LIP, -h2 + T + 0.003, LY0, H, -h2 + P, h2 - P, { out: ["-x"], dark: ["-y"] });

  const solid = new THREE.Mesh(b.geometry(), solidMat); solid.name = "solid"; root.add(solid);

  // the split corner: top piece of the +x +z post, sprung outward and twisted
  const cb = builder();
  cb.box(-P / 2, P / 2, 0, H - BAND0 + 0.002, -P / 2, P / 2,
    { out: ["+x", "+z"], dark: ["-x", "-z", "-y"] });
  const cm = new THREE.Mesh(cb.geometry(), solidMat); cm.name = "split corner";
  cm.position.set(h2 - P / 2 + 0.003, BAND0 - 0.002 + 0.003, h2 - P / 2 + 0.003);
  cm.rotation.set(0.05, -0.12, -0.07);
  root.add(cm);
  // jagged wedge left on the post below the split
  const wb = builder();
  wb.quad([[0, 0, 0], [0.016, 0, 0], [0.006, 0.02, 0], [0, 0.012, 0]], [uvp(30, 800), uvp(50, 800), uvp(40, 820), uvp(30, 815)]);

  // see-through walls: one surface each, texture holes transparent
  function plane(w, h, cx, cy, cz, rotY, rect, rot) {
    const geo = new THREE.PlaneGeometry(w, h);
    const u = geo.attributes.uv;
    for (let i = 0; i < u.count; i++) {
      const [a, bb] = mapRect(rect, u.getX(i), 1 - u.getY(i));
      u.setXY(i, a, bb);
    }
    const m = new THREE.Mesh(geo, gridMat);
    m.position.set(cx, cy, cz); m.rotation.y = rotY;
    if (rot) m.rotation.x = rot;
    return m;
  }
  const wallH = BAND0 - RIM + 0.004, wy = RIM - 0.002 + wallH / 2;
  const off = h2 - T / 2;
  root.add(plane(2 * L, wallH, 0, wy, off, 0, R.wall));
  root.add(plane(2 * L, wallH, 0, wy, -off, Math.PI, R.wall));
  root.add(plane(2 * L, wallH, off, wy, 0, Math.PI / 2, R.wall));
  root.add(plane(2 * L, wallH, -off, wy, 0, -Math.PI / 2, R.wall));
  // floor grid
  const fl = plane(W - 2 * T, W - 2 * T, 0, RIM - 0.004, 0, 0, R.floor, -Math.PI / 2);
  root.add(fl);

  root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  return root;
}
