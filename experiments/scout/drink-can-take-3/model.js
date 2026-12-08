import * as THREE from "three";

// Drink can, 330 ml size: 66 mm wide, 115 mm tall. Found junk: faded, rusty, dented, rim bent.
const SEG = 12;
const H = 0.115;
const TAU = Math.PI * 2;

// Profile points (radius, height), traced from the bottom centre up the outside,
// over the rim and down the inside to the lid centre.
const P = [
  [0, 0.0055],        // 0 base dome centre
  [0.0255, 0],        // 1 foot ring (it stands on this)
  [0.033, 0.0085],    // 2 body bottom
  [0.033, 0.060],     // 3 body middle (the dent lives here)
  [0.033, 0.1005],    // 4 body top
  [0.0262, 0.1095],   // 5 neck
  [0.0276, 0.1118],   // 6 rim bead
  [0.0262, 0.1150],   // 7 rim top
  [0.0240, 0.1105],   // 8 lid edge
  [0, 0.1105],        // 9 lid centre
];
// Bands: lists of profile points. true = planar-mapped fan (uses the patches under the label).
const BANDS = [
  [[0, 1], true],
  [[1, 2], false],
  [[2, 3, 4], false],
  [[4, 5], false],
  [[5, 6], false],
  [[6, 7], false],
  [[7, 8], false],
  [[8, 9], true],
];

// Texture layout (512 x 512): the wrap fills the top 80%, patches sit in the bottom strip.
const CX0 = 512 * (0.5 - 1 / 24);   // pixel column of the front centre
const PX_MM = 512 / (TAU * 33);     // pixels per mm across
const PY_MM = 409.6 / (H * 1000);   // pixels per mm up
const LID_C = [60, 462], BOT_C = [270, 462], TAB_C = [425, 465];

function deform(id, i, r, y) {
  // dent on the left-front of the body, crushed rim on the right-front
  if (id === 3) {
    if (i === 4) r -= 0.0056;
    else if (i === 5) r -= 0.0026;
    else if (i === 3) r -= 0.0018;
  }
  if (id === 7) {
    if (i === 7) { y -= 0.0032; r -= 0.0012; }
    else if (i === 6 || i === 8) y -= 0.0013;
  }
  if (id === 6 && i === 7) { y -= 0.0018; r -= 0.0006; }
  return [r, y];
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  let s = 7;
  const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const mm = () => g.setTransform(PX_MM, 0, 0, -PY_MM, CX0, 409.6);
  const raw = () => g.setTransform(1, 0, 0, 1, 0, 0);
  const text = (str, x, y, size, color, weight = "bold", spacing = 0) => {
    g.setTransform(PX_MM, 0, 0, PY_MM, CX0, 409.6 - PY_MM * y);
    g.font = `${weight} ${size}px "Arial Black", Helvetica, Arial, sans-serif`;
    g.textAlign = "center"; g.textBaseline = "middle";
    if ("letterSpacing" in g) g.letterSpacing = spacing + "px";
    g.fillStyle = color; g.fillText(str, x, 0);
    if ("letterSpacing" in g) g.letterSpacing = "0px";
  };

  // bare aluminium everywhere first (also the patches)
  raw();
  g.fillStyle = "#aeb2b5"; g.fillRect(0, 0, 512, 512);

  // printed body: faded cola red from 10.5 mm to 99.5 mm
  mm();
  const gr = g.createLinearGradient(0, 10, 0, 100);
  gr.addColorStop(0, "#8c2a22"); gr.addColorStop(0.5, "#b0382d"); gr.addColorStop(1, "#a23027");
  g.fillStyle = gr; g.fillRect(-130, 10.5, 330, 89);
  // crimp lines at the ends of the print
  g.fillStyle = "#6e7276"; g.fillRect(-130, 9.6, 330, 0.9); g.fillRect(-130, 99.5, 330, 0.9);

  // white wave
  g.fillStyle = "#e6dfcf";
  g.beginPath();
  g.moveTo(-130, 40); g.bezierCurveTo(-70, 30, -45, 66, 0, 60); g.bezierCurveTo(45, 54, 80, 36, 130, 52);
  g.lineTo(130, 42); g.bezierCurveTo(80, 28, 45, 44, 0, 49); g.bezierCurveTo(-45, 54, -70, 20, -130, 29);
  g.closePath(); g.fill();
  g.strokeStyle = "#d9a441"; g.lineWidth = 1.3;
  g.beginPath(); g.moveTo(-130, 26); g.bezierCurveTo(-70, 17, -45, 51, 0, 46); g.bezierCurveTo(45, 41, 80, 25, 130, 39); g.stroke();

  // words (front centre is x = 0)
  text("FIZZ", 0, 79, 21, "#efe8d8", "bold", 1);
  text("COLA", 0, 54.2, 7.2, "#9d2a22", "bold", 2.2);
  text("ICE COLD", 0, 91, 4.2, "#e8cf93", "bold", 1.6);
  text("330 ml", 0, 18, 4.2, "#e6dfcf", "bold", 0.8);
  // bubbles
  mm(); g.fillStyle = "rgba(238,230,212,0.8)";
  [[-30, 71, 2.2], [-37, 80, 1.5], [33, 69, 1.8], [38, 83, 2.4], [-27, 90, 1.2]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); });
  // back: bar code and recycle line
  g.fillStyle = "#e6dfcf"; g.fillRect(91, 22, 19, 14);
  g.fillStyle = "#222";
  for (let i = 0; i < 17; i++) g.fillRect(92 + i * 1.02, 24, 0.4 + (i % 3) * 0.25, 10);
  text("RECYCLE ME", 92, 66, 3.6, "#e6dfcf", "bold", 0.3);

  // grime: dark toward the base, pale fade overall, fading patches
  mm();
  const dg = g.createLinearGradient(0, 10, 0, 45);
  dg.addColorStop(0, "rgba(40,28,18,0.5)"); dg.addColorStop(1, "rgba(40,28,18,0)");
  g.fillStyle = dg; g.fillRect(-130, 10, 330, 40);
  for (let i = 0; i < 16; i++) {
    const x = -95 + rnd() * 210, y = 14 + rnd() * 84, r = 8 + rnd() * 18;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    const pale = rnd() < 0.6;
    rg.addColorStop(0, pale ? "rgba(214,196,170,0.34)" : "rgba(50,34,22,0.30)"); rg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rg; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  // paint worn through to bare metal and rust, in small clusters near edges and the base
  for (let i = 0; i < 12; i++) {
    const cx = -95 + rnd() * 210, cy = rnd() < 0.65 ? 11 + rnd() * 20 : 11 + rnd() * 88;
    const rust = rnd() < 0.75;
    for (let j = 0; j < 7; j++) {
      const x = cx + (rnd() - 0.5) * 9, y = cy + (rnd() - 0.5) * 6, r = 0.5 + rnd() * 2.2;
      g.fillStyle = rust ? `rgba(${95 + rnd() * 50},${44 + rnd() * 25},20,${0.7 + rnd() * 0.3})` : `rgba(185,188,190,${0.6 + rnd() * 0.3})`;
      g.beginPath(); g.ellipse(x, y, r * 1.3, r, rnd() * 3, 0, TAU); g.fill();
    }
  }
  // scratches
  g.lineCap = "round";
  for (let i = 0; i < 30; i++) {
    const x = -95 + rnd() * 210, y = 14 + rnd() * 80, a = rnd() * Math.PI, l = 3 + rnd() * 9;
    g.strokeStyle = `rgba(215,215,210,${0.35 + rnd() * 0.4})`; g.lineWidth = 0.25 + rnd() * 0.3;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // dent: cracked paint, bare metal and a dark crease (left-front, x about -26, y 60)
  const dx = (4 / 12 - 0.4583) * TAU * 33; // body column of the dented vertex
  g.strokeStyle = "rgba(24,10,8,0.65)"; g.lineWidth = 1.1;
  g.beginPath(); g.moveTo(dx - 3, 80); g.lineTo(dx + 1, 70); g.lineTo(dx - 2, 61); g.lineTo(dx + 2, 50); g.lineTo(dx - 1, 41); g.stroke();
  g.strokeStyle = "rgba(205,205,200,0.85)"; g.lineWidth = 0.7;
  g.beginPath(); g.moveTo(dx + 1.5, 79); g.lineTo(dx + 4, 69); g.lineTo(dx + 1, 61); g.lineTo(dx + 5, 51); g.stroke();
  const sg = g.createRadialGradient(dx + 1, 62, 0, dx + 1, 62, 11);
  sg.addColorStop(0, "rgba(190,192,194,0.65)"); sg.addColorStop(1, "rgba(190,192,194,0)");
  g.fillStyle = sg; g.fillRect(dx - 12, 50, 26, 24);
  // dirt stain at the bent rim
  const rx = (7.5 / 12 - 0.4583) * TAU * 33;
  const dr = g.createRadialGradient(rx, 101, 0, rx, 101, 9);
  dr.addColorStop(0, "rgba(60,40,26,0.6)"); dr.addColorStop(1, "rgba(60,40,26,0)");
  g.fillStyle = dr; g.fillRect(rx - 10, 92, 20, 18);

  // top and bottom strips: bare metal, grimy
  const tg = g.createLinearGradient(0, 99.5, 0, 115);
  tg.addColorStop(0, "rgba(70,60,50,0.35)"); tg.addColorStop(1, "rgba(70,60,50,0.12)");
  g.fillStyle = tg; g.fillRect(-130, 100.4, 330, 15);
  g.fillStyle = "rgba(60,42,28,0.4)"; g.fillRect(-130, 0, 330, 9.6);

  // atlas patches ------------------------------------------------------
  raw();
  g.fillStyle = "#aeb2b5"; g.fillRect(0, 412, 512, 100);
  // lid: embossed ring, score bean, grime
  const [lx, ly] = LID_C;
  g.strokeStyle = "#8a8e92"; g.lineWidth = 2.5;
  g.beginPath(); g.arc(lx, ly, 41, 0, TAU); g.stroke();
  g.strokeStyle = "#c9ccce"; g.lineWidth = 1.5;
  g.beginPath(); g.arc(lx, ly, 44, 0, TAU); g.stroke();
  g.fillStyle = "#6b6f73";
  g.beginPath(); g.ellipse(lx, ly + 27, 17, 13, 0, 0, TAU); g.fill();
  g.fillStyle = "#9a9ea2";
  g.beginPath(); g.ellipse(lx, ly + 27, 13.5, 10, 0, 0, TAU); g.fill();
  g.fillStyle = "#5d6064"; g.fillRect(lx - 1, ly + 14, 2, 8);
  for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(80,60,40,${0.1 + rnd() * 0.18})`; g.beginPath(); g.arc(lx + (rnd() - 0.5) * 80, ly + (rnd() - 0.5) * 80, 2 + rnd() * 7, 0, TAU); g.fill(); }
  g.fillStyle = "rgba(130,70,30,0.6)"; g.beginPath(); g.ellipse(lx - 22, ly - 20, 6, 4, 0.5, 0, TAU); g.fill();
  // base: dark, concentric rings
  const [bx, by] = BOT_C;
  g.fillStyle = "#8f9397"; g.fillRect(bx - 50, 412, 100, 100);
  g.strokeStyle = "#5f6367"; g.lineWidth = 2;
  [14, 28, 42].forEach(r => { g.beginPath(); g.arc(bx, by, r, 0, TAU); g.stroke(); });
  for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(100,50,20,${0.15 + rnd() * 0.3})`; g.beginPath(); g.arc(bx + (rnd() - 0.5) * 90, by + (rnd() - 0.5) * 90, 2 + rnd() * 6, 0, TAU); g.fill(); }
  // tab: plain, a little dirty
  g.fillStyle = "#b9bcbf"; g.fillRect(TAB_C[0] - 25, 440, 50, 50);
  g.fillStyle = "rgba(90,70,50,0.25)"; g.fillRect(TAB_C[0] - 25, 440, 50, 12);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export default function make() {
  const group = new THREE.Group();
  group.name = "drink can";

  const pos = [], uv = [], idx = [], bandRanges = [];
  const LIDK = 48 / 0.0245, BOTK = 48 / 0.0255;

  for (const [ids, planar] of BANDS) {
    const start = pos.length / 3;
    ids.forEach((id) => {
      const [r0, y0] = P[id];
      for (let i = 0; i <= SEG; i++) {
        const th = -Math.PI + i * (TAU / SEG) + Math.PI / SEG;
        const [r, y] = r0 > 0 ? deform(id, i % SEG, r0, y0) : [r0, y0];
        const x = Math.sin(th) * r, z = Math.cos(th) * r;
        pos.push(x, y, z);
        if (!planar) uv.push(i / SEG, 0.2 + 0.8 * y0 / H);
        else {
          const x0 = Math.sin(th) * r0, z0 = Math.cos(th) * r0;
          if (id <= 1) uv.push((BOT_C[0] + x0 * BOTK) / 512, 1 - (BOT_C[1] + z0 * BOTK) / 512);
          else uv.push((LID_C[0] + x0 * LIDK) / 512, 1 - (LID_C[1] + z0 * LIDK) / 512);
        }
      }
    });
    for (let k = 0; k < ids.length - 1; k++) {
      const aC = P[ids[k]][0] === 0, bC = P[ids[k + 1]][0] === 0;
      const a = start + k * (SEG + 1), b = start + (k + 1) * (SEG + 1);
      for (let i = 0; i < SEG; i++) {
        if (!aC) idx.push(a + i, a + i + 1, b + i);
        if (!bC) idx.push(a + i + 1, b + i + 1, b + i);
      }
    }
    bandRanges.push([start, pos.length / 3]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // weld normals of vertices that share a place inside one band (seam, fan centres)
  const nrm = geo.attributes.normal, p = geo.attributes.position;
  for (const [s, e] of bandRanges) {
    const sums = new Map();
    const key = (i) => `${p.getX(i).toFixed(5)},${p.getY(i).toFixed(5)},${p.getZ(i).toFixed(5)}`;
    for (let i = s; i < e; i++) {
      const k = key(i), v = sums.get(k) || new THREE.Vector3();
      v.add(new THREE.Vector3(nrm.getX(i), nrm.getY(i), nrm.getZ(i)));
      sums.set(k, v);
    }
    for (let i = s; i < e; i++) { const v = sums.get(key(i)).clone().normalize(); nrm.setXYZ(i, v.x, v.y, v.z); }
  }

  const map = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map, metalness: 0.4, roughness: 0.5 });

  const body = new THREE.Mesh(geo, mat);
  body.name = "can";
  group.add(body);

  // pull tab: flat plate with a finger hole, lying on the lid
  const tabPts = [[-0.0045, 0.012], [0.0045, 0.012], [0.0075, 0.003], [0.0075, -0.010], [0.0045, -0.0155], [-0.0045, -0.0155], [-0.0075, -0.010], [-0.0075, 0.003]];
  const holePts = [[-0.0025, -0.0047], [0.0025, -0.0047], [0.0042, -0.0085], [0.0025, -0.0123], [-0.0025, -0.0123], [-0.0042, -0.0085]];
  const shape = new THREE.Shape(tabPts.map(([x, z]) => new THREE.Vector2(x, -z)));
  shape.holes.push(new THREE.Path(holePts.map(([x, z]) => new THREE.Vector2(x, -z))));
  const tg = new THREE.ExtrudeGeometry(shape, { depth: 0.0012, bevelEnabled: false, curveSegments: 1 });
  tg.rotateX(-Math.PI / 2);
  tg.translate(0, P[8][1] + 0.0004, 0);
  const tuv = tg.attributes.uv;
  for (let i = 0; i < tuv.count; i++) tuv.setXY(i, (TAB_C[0] + (i % 7)) / 512, 1 - (TAB_C[1] + (i % 5)) / 512);
  const tab = new THREE.Mesh(tg, mat);
  tab.name = "pull tab";
  group.add(tab);

  return group;
}
