import * as THREE from "three";

// Poly mailer, slit open and empty. 0.25 wide (X), 0.30 long (Z), ~8 mm thick, lying flat.
// Top of the bag (the slit end, with the folded self-seal flap) is toward -Z.
export default function make() {
  const W = 0.25, L = 0.30, H = 0.008;
  const g = new THREE.Group();

  // deterministic noise
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);

  // ---- texture: left half = outer (top) face, right half = underside
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const c = cv.getContext("2d");
  const half = (x0, base) => {
    c.save(); c.translate(x0, 0); c.beginPath(); c.rect(0, 0, 256, 512); c.clip();
    c.fillStyle = base; c.fillRect(0, 0, 256, 512);
    // sheen bands and big wrinkle shading
    for (let i = 0; i < 26; i++) {
      const x = rnd() * 256, y = rnd() * 512, a = rnd() * 3, l = 40 + rnd() * 110;
      const gr = c.createLinearGradient(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l);
      gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, rnd() < .5 ? "rgba(235,240,240,.22)" : "rgba(40,45,48,.2)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      c.strokeStyle = gr; c.lineWidth = 3 + rnd() * 9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
    // fine crinkle lines
    for (let i = 0; i < 110; i++) {
      const x = rnd() * 256, y = rnd() * 512, a = rnd() * 3.14, l = 10 + rnd() * 40;
      c.strokeStyle = rnd() < .5 ? "rgba(225,230,230,.35)" : "rgba(50,55,58,.3)"; c.lineWidth = 1;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * .6); c.stroke();
    }
    // scuffs
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(210,212,208,${.1 + rnd() * .25})`; c.fillRect(rnd() * 256, rnd() * 512, 1 + rnd() * 10, 1); }
    // grime and water stain near the bottom edge and a corner
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(80,66,40,${.03 + rnd() * .05})`; c.beginPath(); c.arc(rnd() * 90 + 166, 380 + rnd() * 110, 12 + rnd() * 30, 0, 7); c.fill(); }
    c.restore();
  };
  half(0, "#8d9396");
  half(256, "#7f8588");
  // ---- top face print: faded blue arrows and band, invented name
  c.save(); c.beginPath(); c.rect(0, 0, 256, 512); c.clip();
  c.fillStyle = "rgba(60,95,140,.55)";
  c.font = "bold 30px sans-serif"; c.textAlign = "center";
  c.fillText("PARCELWISE", 128, 240);
  c.font = "14px sans-serif"; c.fillText("TEAR HERE  •  KEEP DRY", 128, 262);
  for (let x = 40; x < 230; x += 32) { c.beginPath(); c.moveTo(x, 300); c.lineTo(x + 12, 318); c.lineTo(x + 6, 318); c.lineTo(x + 6, 336); c.lineTo(x - 6, 336); c.lineTo(x - 6, 318); c.lineTo(x - 12, 318); c.closePath(); c.fill(); }
  // flap strip (top band): darker fold line + adhesive liner remains
  c.fillStyle = "rgba(60,64,66,.35)"; c.fillRect(0, 70, 256, 3);
  c.fillStyle = "rgba(220,215,200,.5)"; c.fillRect(8, 30, 240, 26);
  c.fillStyle = "rgba(110,95,60,.25)"; for (let i = 0; i < 60; i++) c.fillRect(8 + rnd() * 240, 30 + rnd() * 26, 6, 2);
  // torn shipping label (lower left), half gone
  c.save(); c.beginPath(); c.moveTo(20, 380); c.lineTo(150, 372); c.lineTo(128, 410); c.lineTo(150, 440); c.lineTo(112, 462); c.lineTo(20, 466); c.closePath();
  c.fillStyle = "#d9d4c2"; c.fill(); c.clip();
  c.fillStyle = "rgba(60,60,60,.7)";
  for (let y = 392; y < 460; y += 10) c.fillRect(30, y, 50 + rnd() * 60, 3);
  c.fillRect(30, 440, 60, 14);
  c.fillStyle = "rgba(120,100,60,.25)"; c.fillRect(0, 430, 256, 40);
  c.restore();
  // torn edge shadow
  c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 2; c.beginPath(); c.moveTo(150, 372); c.lineTo(128, 410); c.lineTo(150, 440); c.lineTo(112, 462); c.stroke();
  c.restore();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0, side: THREE.DoubleSide });

  // ---- sheet builder: cols x rows grid, z from -L/2 (top) to +L/2 (bottom)
  const COLS = 6, ROWS = 8;
  function sheet(fn, u0) {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) {
      const fx = i / COLS, fz = j / ROWS;
      const p = fn(fx, fz);
      pos.push(p[0], p[1], p[2]);
      uv.push(u0 + fx * 0.5, 1 - fz);
    }
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
      const a = j * (COLS + 1) + i, b = a + 1, d = a + COLS + 1, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    return geo;
  }
  // seam pinch: 0 at the side and bottom edges, 1 inside
  const pinch = (fx, fz) => Math.min(1, Math.min(fx, 1 - fx) * 7, (1 - fz) * 6);
  // soft wrinkles that bend the sheet
  const wr = (fx, fz, k) =>
    0.0016 * Math.sin(fx * 9 + fz * 4 + k) * Math.cos(fz * 7 - k) +
    0.0012 * Math.sin(fx * 5 - fz * 11 + k * 2);
  const base = 0.0006;

  // top (outer) sheet; slit end rises and curls slightly, lifted corner at top right
  const top = sheet((fx, fz) => {
    const p = pinch(fx, fz);
    const open = Math.max(0, 1 - fz * 5);               // gape near the slit
    let y = base + p * (H * 0.45 + wr(fx, fz, 1)) + open * 0.0035 * (0.6 + 0.4 * Math.sin(fx * 7));
    y += fx > 0.7 && fz < 0.25 ? (fx - 0.7) * (0.25 - fz) * 0.05 : 0;
    const zz = (fz - 0.5) * L + (fz < 0.2 ? Math.sin(fx * 8) * 0.003 * (1 - fz * 5) : 0);
    return [(fx - 0.5) * W * (1 - 0.01 * Math.sin(fz * 6)), y, zz];
  }, 0);
  // underside sheet: drawn from below; shorter at the slit so the open mouth shows
  const bot = sheet((fx, fz) => {
    const p = pinch(fx, fz);
    const y = base + 0.0004 + p * (H * 0.12 + wr(fx, fz, 4) * 0.6);
    const zz = (fz - 0.5) * L + (fz < 0.15 ? (0.15 - fz) * 0.04 * 1 : 0);
    return [(fx - 0.5) * W * (1 - 0.01 * Math.sin(fz * 6)), y, zz];
  }, 0.5);
  g.add(new THREE.Mesh(top, mat), new THREE.Mesh(bot, mat));

  // self-seal flap: strip folded back over the top sheet near the mouth, slightly lifted, with a curl
  const fp = [], fu = [], fi = [];
  const FR = 2, FC = 4;
  for (let j = 0; j <= FR; j++) for (let i = 0; i <= FC; i++) {
    const fx = i / FC, t = j / FR;
    const x = (fx - 0.5) * W * 0.98;
    const z = -L / 2 + 0.002 + t * 0.045;
    const y = H * 0.45 * 0.35 + 0.0022 + Math.sin(t * 3.14) * 0.0022 + Math.sin(fx * 6) * 0.0006 + (t > 0.7 ? 0.0015 * (t - 0.7) * 3 : 0);
    fp.push(x, y, z);
    fu.push(fx * 0.5, 0.86 + (1 - t) * 0.1);
  }
  for (let j = 0; j < FR; j++) for (let i = 0; i < FC; i++) {
    const a = j * (FC + 1) + i, b = a + 1, d = a + FC + 1, e = d + 1;
    fi.push(a, d, b, b, d, e);
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute("position", new THREE.Float32BufferAttribute(fp, 3));
  fg.setAttribute("uv", new THREE.Float32BufferAttribute(fu, 2));
  fg.setIndex(fi); fg.computeVertexNormals();
  g.add(new THREE.Mesh(fg, mat));

  return g;
}
