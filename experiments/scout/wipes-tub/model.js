import * as THREE from "three";

// Wipes tub: 105 mm across, ~190 mm tall, domed lid, hinged flap open, one dried wipe in the slot.
// Atlas 512 x 512. Rows (px from top):
//   0..214   body wrap (512 px = 330 mm round, 1.55 px/mm both ways), y 0 .. 0.138 m
//   220..300 lid plastic (plain, scuffed)
//   304..324 slot (dark)
//   330..420 left: dried wipe, right: flap
const BODY_H = 0.138;
const N = 12;

function paint() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const g = c.getContext("2d");
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  // plastic of the tub: off-white, yellowed
  g.fillStyle = "#d9d5c4"; g.fillRect(0, 0, 512, 512);

  // --- body wrap ---
  // base grime band at the bottom (y 0..~0.012 => px 214-19)
  // label zone: y 0.014..0.126 => px 195..20 ; draw whole wrap first as plastic
  const lab = { x: 12, y: 22, w: 488, h: 170 };
  // label base: faded aqua
  g.fillStyle = "#8fb8b4"; g.fillRect(lab.x, lab.y, lab.w, lab.h);
  // upper band (darker) and lower band
  g.fillStyle = "#6f9fa0"; g.fillRect(lab.x, lab.y, lab.w, 30);
  g.fillStyle = "#6f9fa0"; g.fillRect(lab.x, lab.y + lab.h - 24, lab.w, 24);
  // front panel (centre 256): pale oval badge
  g.fillStyle = "#eae6d2";
  g.beginPath(); g.ellipse(256, 108, 118, 56, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#5f8f90"; g.lineWidth = 3; g.stroke();
  // drop icon
  g.fillStyle = "#6fa2b8";
  g.beginPath(); g.moveTo(256, 40); g.bezierCurveTo(280, 70, 290, 80, 256, 92); g.bezierCurveTo(222, 80, 232, 70, 256, 40); g.fill();
  // words
  g.fillStyle = "#3f6f78"; g.textAlign = "center";
  g.font = "bold 34px sans-serif"; g.fillText("DEWDROP", 256, 126);
  g.font = "16px sans-serif"; g.fillText("GENTLE BABY WIPES", 256, 148);
  g.font = "11px sans-serif"; g.fillText("FRAGRANCE FREE   80 WIPES", 256, 166);
  // top / bottom band text
  g.fillStyle = "#e6ede6"; g.font = "bold 14px sans-serif";
  g.fillText("SOFT  *  SENSITIVE  *  PURE WATER", 256, lab.y + 20);
  g.font = "13px sans-serif";
  g.fillText("KEEP LID CLOSED TO PREVENT DRYING", 256, lab.y + lab.h - 8);
  // side panels: leaves on both flanks (u .15 and .85) and a back panel with text lines
  for (const cx of [90, 422]) {
    g.fillStyle = "#c9dcc5";
    for (let i = 0; i < 5; i++) {
      g.beginPath(); g.ellipse(cx + (i - 2) * 16, 110 + (i % 2) * 8, 8, 24, (i - 2) * 0.35, 0, Math.PI * 2); g.fill();
    }
  }
  g.fillStyle = "#e2eee8";
  for (let i = 0; i < 7; i++) g.fillRect(22 + (i % 2) * 6, 56 + i * 11, 52 - (i % 3) * 8, 3);
  // seam at the back (u 0 / 1): barcode block near u=0.05 only barely
  g.fillStyle = "#222";
  for (let i = 0; i < 24; i++) g.fillRect(470 + i, 120, 1 + (i * 7) % 3, 30);

  // damage: label scuffed and torn at the top-left, peeled corner shows plastic
  g.fillStyle = "#d9d5c4";
  g.beginPath(); g.moveTo(lab.x, lab.y); g.lineTo(lab.x + 96, lab.y); g.lineTo(lab.x + 60, lab.y + 30); g.lineTo(lab.x + 20, lab.y + 60); g.lineTo(lab.x, lab.y + 74); g.fill();
  g.beginPath(); g.moveTo(400, lab.y + lab.h); g.lineTo(470, lab.y + lab.h); g.lineTo(450, lab.y + lab.h - 18); g.fill();
  // fade: wash of pale over the label, stronger on the sun side
  const fade = g.createLinearGradient(0, 0, 512, 0);
  fade.addColorStop(0, "rgba(235,230,210,0.55)"); fade.addColorStop(0.5, "rgba(235,230,210,0.25)"); fade.addColorStop(1, "rgba(235,230,210,0.5)");
  g.fillStyle = fade; g.fillRect(0, 0, 512, 214);
  // grime: dirty bottom, streaks, scuffs
  const dirt = g.createLinearGradient(0, 182, 0, 214);
  dirt.addColorStop(0, "rgba(90,78,55,0)"); dirt.addColorStop(1, "rgba(90,78,55,0.65)");
  g.fillStyle = dirt; g.fillRect(0, 182, 512, 32);
  for (let i = 0; i < 60; i++) {
    g.strokeStyle = `rgba(${70 + rnd() * 30},${60 + rnd() * 30},${40},${0.08 + rnd() * 0.18})`;
    g.lineWidth = 1 + rnd() * 2; g.beginPath();
    const x = rnd() * 512, y = rnd() * 214; g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 60, y + (rnd() - 0.5) * 10); g.stroke();
  }
  for (let i = 0; i < 9; i++) {
    g.fillStyle = `rgba(80,70,50,${0.05 + rnd() * 0.1})`;
    const x = rnd() * 512; g.fillRect(x, 0, 3 + rnd() * 6, 214);
  }
  // mould speckle
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(50,60,40,${rnd() * 0.3})`; g.fillRect(rnd() * 512, rnd() * 214, 1 + rnd() * 2, 1 + rnd() * 2); }

  // --- lid plastic ---
  g.fillStyle = "#c9c5b3"; g.fillRect(0, 220, 512, 80);
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? "70,60,40" : "240,236,220"},${0.06 + rnd() * 0.14})`; g.fillRect(rnd() * 512, 220 + rnd() * 80, 2 + rnd() * 10, 1 + rnd() * 2); }
  g.fillStyle = "rgba(100,90,65,0.25)"; g.fillRect(0, 285, 512, 15);

  // --- slot ---
  g.fillStyle = "#1c1a16"; g.fillRect(0, 304, 512, 20);

  // --- dried wipe (left) ---
  g.fillStyle = "#e4dfc8"; g.fillRect(0, 330, 256, 90);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${150 + rnd() * 60},${140 + rnd() * 50},${100},${0.06 + rnd() * 0.1})`; g.fillRect(rnd() * 256, 330 + rnd() * 90, 1 + rnd() * 3, 1); }
  g.fillStyle = "rgba(120,100,60,0.35)"; g.fillRect(0, 330, 256, 8); g.fillRect(0, 410, 256, 10);
  g.fillStyle = "rgba(120,100,60,0.18)"; for (let i = 0; i < 4; i++) g.fillRect(rnd() * 200, 340 + rnd() * 70, 40 + rnd() * 30, 12);

  // --- flap (right) ---
  g.fillStyle = "#cbc7b5"; g.fillRect(256, 330, 256, 90);
  g.fillStyle = "rgba(90,80,55,0.35)"; g.fillRect(256, 330, 256, 10); g.fillRect(256, 410, 256, 10);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(70,60,40,${0.05 + rnd() * 0.12})`; g.fillRect(256 + rnd() * 256, 330 + rnd() * 90, 2 + rnd() * 8, 1); }
  g.fillStyle = "rgba(60,50,35,0.4)"; g.fillRect(256 + 60, 345, 110, 50); // grip dimple (dark) - overwritten below
  g.fillStyle = "#cbc7b5"; g.fillRect(256 + 63, 348, 104, 44);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const vOf = (py) => 1 - py / 512;

export default function make() {
  const tex = paint();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.0 });
  const matTwo = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0.0, side: THREE.DoubleSide });
  const group = new THREE.Group();

  // ---- lathe body + lid, built band by band so every ring keeps a hard edge ----
  // [r, y, kind] kind: "b" uses body wrap by y, "l" uses lid plastic
  const prof = [
    [0.0, 0.0, "b"], [0.0445, 0.0, "b"], [0.0505, 0.006, "b"],
    [0.0505, 0.138, "b"],
    [0.0530, 0.138, "l"], [0.0530, 0.152, "l"],
    [0.0485, 0.158, "l"],
    [0.0415, 0.1605, "l"],
    [0.0, 0.1605, "l"],
  ];
  const pos = [], uv = [], idx = [];
  const uvFor = (kind, y, th) => {
    const u = 0.5 + th / (Math.PI * 2);
    if (kind === "b") return [u, vOf(((BODY_H - Math.min(y, BODY_H)) / BODY_H) * 214)];
    return [u, vOf(235 + (y - 0.138) / 0.025 * 50)];
  };
  for (let k = 0; k < prof.length - 1; k++) {
    const [r0, y0, k0] = prof[k], [r1, y1, k1] = prof[k + 1];
    const kind = (k0 === "b" && k1 === "b") ? "b" : "l";
    const base = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const th = (i / N) * Math.PI * 2 - Math.PI;
      const s = Math.sin(th), c = Math.cos(th);
      pos.push(r0 * s, y0, r0 * c, r1 * s, y1, r1 * c);
      uv.push(...uvFor(kind, y0, th), ...uvFor(kind, y1, th));
    }
    for (let i = 0; i < N; i++) {
      const a = base + i * 2, c = a + 1, b = a + 2, d = a + 3;
      if (r0 > 0) idx.push(a, b, d);
      if (r1 > 0) idx.push(a, d, c);
    }
  }
  const bodyGeo = new THREE.BufferGeometry();
  bodyGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  bodyGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  bodyGeo.setIndex(idx);
  bodyGeo.computeVertexNormals();
  group.add(new THREE.Mesh(bodyGeo, mat));

  const TOP = 0.1605;

  // ---- slot: dark patch just proud of the lid top, and a raised thin rim around it ----
  const sx = 0.026, sz0 = -0.004, sz1 = 0.016; // slot spans x -sx..sx, z sz0..sz1
  const slotGeo = new THREE.BufferGeometry();
  slotGeo.setAttribute("position", new THREE.Float32BufferAttribute([
    -sx, TOP + 0.0004, sz1, sx, TOP + 0.0004, sz1, sx, TOP + 0.0004, sz0, -sx, TOP + 0.0004, sz0], 3));
  slotGeo.setAttribute("uv", new THREE.Float32BufferAttribute([0.2, vOf(314), 0.4, vOf(314), 0.4, vOf(314), 0.2, vOf(314)], 2));
  slotGeo.setIndex([0, 1, 2, 0, 2, 3]);
  slotGeo.computeVertexNormals();
  group.add(new THREE.Mesh(slotGeo, mat));

  // raised rim (4 thin boxes would be 48 tris; use a single frame of 2 long + 2 short lips = 4 boxes) -> keep two: front and back lips
  const lipMat = mat;
  const lipH = 0.003;
  const boxUV = (geo, u0, v0, u1, v1) => {
    const a = geo.attributes.uv;
    for (let i = 0; i < a.count; i++) a.setXY(i, u0 + a.getX(i) * (u1 - u0), v0 + a.getY(i) * (v1 - v0));
  };
  const frontLip = new THREE.BoxGeometry(2 * sx + 0.008, lipH, 0.004);
  boxUV(frontLip, 0.05, vOf(290), 0.95, vOf(240));
  frontLip.translate(0, TOP + lipH / 2, sz1 + 0.002);
  group.add(new THREE.Mesh(frontLip, lipMat));

  // ---- hinged flap, open, leaning back ----
  const flapL = 0.034, flapW = 0.062, flapT = 0.003;
  const flapGeo = new THREE.BoxGeometry(flapW, flapT, flapL);
  boxUV(flapGeo, 0.51, vOf(420), 0.99, vOf(330));
  flapGeo.translate(0, flapT / 2, flapL / 2);
  const flap = new THREE.Mesh(flapGeo, mat);
  flap.position.set(0, TOP, -0.030);
  flap.rotation.x = -THREE.MathUtils.degToRad(112);
  group.add(flap);
  // hinge block behind the slot
  const hingeGeo = new THREE.BoxGeometry(flapW, 0.005, 0.006);
  boxUV(hingeGeo, 0.51, vOf(420), 0.99, vOf(330));
  hingeGeo.translate(0, TOP + 0.0025, -0.031);
  group.add(new THREE.Mesh(hingeGeo, mat));

  // ---- the dried wipe: a stiff folded strip standing out of the slot and drooping forward ----
  const wp = [ // [y, z, halfWidth] along the strip, centred on x = 0.002
    [TOP - 0.004, 0.006, 0.020],
    [TOP + 0.014, 0.004, 0.021],
    [TOP + 0.026, 0.007, 0.018],
    [TOP + 0.029, 0.016, 0.019],
    [TOP + 0.020, 0.024, 0.015],
  ];
  const wpos = [], wuv = [], widx = [];
  wp.forEach(([y, z, hw], i) => {
    const t = i / (wp.length - 1);
    const lean = (i === 2 ? 0.004 : 0) + (i === 3 ? -0.002 : 0);
    wpos.push(0.002 - hw, y, z, 0.002 + hw + lean, y + (i % 2 ? 0.002 : 0), z);
    wuv.push(0.02, vOf(332 + t * 80), 0.48, vOf(332 + t * 80));
  });
  for (let i = 0; i < wp.length - 1; i++) { const a = i * 2; widx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  const wGeo = new THREE.BufferGeometry();
  wGeo.setAttribute("position", new THREE.Float32BufferAttribute(wpos, 3));
  wGeo.setAttribute("uv", new THREE.Float32BufferAttribute(wuv, 2));
  wGeo.setIndex(widx);
  wGeo.computeVertexNormals();
  group.add(new THREE.Mesh(wGeo, matTwo));

  return group;
}
