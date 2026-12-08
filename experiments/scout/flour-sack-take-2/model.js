import * as THREE from "three";

// A paper flour sack, 15 x 9 x 25 cm, glued shut at the top. Worn, stained,
// torn low on the front with flour dust streaked down from the tear.
// Only the sack: nothing lies on the ground beside or under it.

const H = 0.25;            // height of the bag in metres
const TEX = 512;           // texture size
const TEXH = 480;          // rows used by the bag; the rest are plain swatches

// ---------- texture ----------
function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  let s = 1234567;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

  // base paper
  g.fillStyle = "#d8ccb0";
  g.fillRect(0, 0, TEX, TEX);
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = `rgba(${90 + rnd() * 40},${70 + rnd() * 30},${40 + rnd() * 20},${rnd() * 0.07})`;
    g.fillRect(rnd() * TEX, rnd() * TEXH, 1 + rnd() * 3, 1 + rnd() * 3);
  }

  const fit = (txt, cx, y, maxW, font, color) => {
    let px = 80;
    g.font = `${font.replace("PX", px)}`;
    let w = g.measureText(txt).width;
    px = Math.floor(px * Math.min(1, maxW / w));
    g.font = font.replace("PX", px);
    g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(txt, cx, y);
  };
  const navy = "#26334f", red = "#a5352b";

  // ---- front panel: x 36..282 ----
  const fx0 = 36, fx1 = 282, fcx = (fx0 + fx1) / 2;
  g.fillStyle = navy; g.fillRect(fx0, 0, fx1 - fx0, 44);          // top band (on the flap)
  g.fillStyle = "#e6dcc2"; g.fillRect(fx0, 52, fx1 - fx0, 3);
  g.fillStyle = red; g.fillRect(fx0, 58, fx1 - fx0, 14);
  fit("SELF-RAISING", fcx, 92, 150, "bold PXpx Georgia, serif", navy);
  g.fillStyle = red; g.fillRect(fx0, 128, fx1 - fx0, 5);
  fit("OLD MILL", fcx, 180, 214, "900 PXpx Georgia, serif", red);
  fit("— FAMILY BRAND —", fcx, 222, 170, "bold PXpx Georgia, serif", navy);
  // roundel with wheat
  const rx = fcx, ry = 306;
  g.fillStyle = "#efe6cd"; g.beginPath(); g.arc(rx, ry, 56, 0, 7); g.fill();
  g.lineWidth = 5; g.strokeStyle = navy; g.stroke();
  g.lineWidth = 2; g.strokeStyle = red; g.beginPath(); g.arc(rx, ry, 49, 0, 7); g.stroke();
  g.strokeStyle = "#8a6a1e"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(rx, ry + 42); g.lineTo(rx, ry - 36); g.stroke();
  g.fillStyle = "#c79a2a";
  for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) {
    g.save(); g.translate(rx + sd * 6, ry - 34 + i * 11); g.rotate(sd * 0.55);
    g.beginPath(); g.ellipse(0, 0, 4.5, 10, 0, 0, 7); g.fill(); g.restore();
  }
  g.beginPath(); g.ellipse(rx, ry - 42, 4.5, 10, 0, 0, 7); g.fill();
  fit("PLAIN FLOUR", fcx, 388, 224, "900 PXpx Georgia, serif", navy);
  g.fillStyle = red; g.fillRect(fx0, 416, fx1 - fx0, 3);
  fit("NET 1.5 kg", fcx, 438, 130, "bold PXpx Georgia, serif", navy);
  g.fillStyle = navy; g.fillRect(fx0, 456, fx1 - fx0, 24);

  // ---- sides ----
  g.fillStyle = red;
  g.fillRect(0, 0, 26, TEXH); g.fillRect(290, 0, 28, TEXH);
  g.fillRect(486, 0, 26, TEXH);
  g.fillStyle = "#e6dcc2"; g.fillRect(26, 0, 10, TEXH); g.fillRect(282, 0, 8, TEXH);
  g.save(); g.translate(335, 250); g.rotate(-Math.PI / 2);
  fit("KEEP DRY", 0, 0, 200, "bold PXpx Georgia, serif", navy); g.restore();
  // creases at the gussets
  for (const x of [0, 317, 512]) {
    const gr = g.createLinearGradient(x - 8, 0, x + 8, 0);
    gr.addColorStop(0, "rgba(60,40,20,0)"); gr.addColorStop(.5, "rgba(60,40,20,.5)"); gr.addColorStop(1, "rgba(60,40,20,0)");
    g.fillStyle = gr; g.fillRect(x - 8, 0, 16, TEXH);
  }

  // ---- back: x 353..476 ----
  g.fillStyle = "#d3c7a9"; g.fillRect(353, 0, 123, TEXH);
  g.fillStyle = navy; g.fillRect(353, 0, 123, 30);
  g.fillStyle = "rgba(38,51,79,.55)";
  for (let i = 0; i < 9; i++) g.fillRect(366, 60 + i * 14, 70 + rnd() * 30, 4);
  g.fillStyle = "#222";
  for (let i = 0; i < 38; i++) g.fillRect(372 + i * 2.6, 380, 1 + (rnd() > .6) * 1.5, 50);
  g.fillStyle = "rgba(60,40,20,.35)"; g.fillRect(353, 92, 123, 24);   // glue seam of the top

  // ---- wear ----
  // thin creases and scuffs on the bag
  g.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const x = rnd() * 512, y = rnd() * TEXH, l = 20 + rnd() * 70, a = rnd() * 3.14;
    g.strokeStyle = rnd() > .5 ? "rgba(255,248,225,.28)" : "rgba(60,40,20,.22)";
    g.lineWidth = 1 + rnd() * 1.5;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // water stain from the floor, climbing the bottom
  for (let k = 0; k < 3; k++) {
    const wy = TEXH - 20 - k * 6;
    const wg = g.createLinearGradient(0, wy - 90 - k * 20, 0, TEXH);
    wg.addColorStop(0, "rgba(96,66,30,0)"); wg.addColorStop(.7, "rgba(96,66,30,.12)"); wg.addColorStop(1, "rgba(60,40,18,.3)");
    g.fillStyle = wg; g.fillRect(0, wy - 90, 512, 110);
  }
  // grime blotches
  for (let i = 0; i < 18; i++) {
    const x = rnd() * 512, y = 90 + rnd() * 380, r = 12 + rnd() * 34;
    const bg = g.createRadialGradient(x, y, 0, x, y, r);
    bg.addColorStop(0, `rgba(${70 + rnd() * 30},${50 + rnd() * 20},30,${.22 + rnd() * .2})`); bg.addColorStop(1, "rgba(70,50,30,0)");
    g.fillStyle = bg; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // a tide ring of old wet near the front's lower left
  g.strokeStyle = "rgba(90,60,25,.4)"; g.lineWidth = 3;
  g.beginPath(); g.ellipse(88, 410, 34, 22, .3, 0, 6.3); g.stroke();
  g.fillStyle = "rgba(120,90,45,.18)"; g.fill();

  // rip, low on the front right, showing flour inside, with a flap of paper curled back
  const pts = [[196, 392], [214, 398], [224, 388], [246, 400], [262, 394], [274, 414], [258, 424], [270, 446], [246, 452], [240, 470], [220, 458], [200, 466], [206, 442], [190, 424], [204, 410]];
  g.beginPath(); g.moveTo(...pts[0]); for (const p of pts) g.lineTo(...p); g.closePath();
  g.fillStyle = "#4a3a28"; g.fill();                       // dark hollow behind
  g.save(); g.translate(2, 4); g.scale(.9, .9); g.translate(14, 18);
  g.beginPath(); g.moveTo(...pts[0]); for (const p of pts) g.lineTo(...p); g.closePath(); g.restore();
  g.lineWidth = 3; g.strokeStyle = "#f0e8d2"; g.beginPath(); g.moveTo(...pts[0]); for (const p of pts) g.lineTo(...p); g.closePath(); g.stroke();
  // flour packed in the hole
  g.fillStyle = "#e9e5d8";
  g.beginPath(); g.moveTo(204, 418); g.lineTo(220, 404); g.lineTo(240, 410); g.lineTo(262, 404); g.lineTo(264, 428); g.lineTo(250, 440); g.lineTo(234, 456); g.lineTo(214, 448); g.lineTo(198, 430); g.closePath(); g.fill();
  g.fillStyle = "rgba(150,140,120,.45)";
  for (let i = 0; i < 40; i++) g.fillRect(200 + rnd() * 64, 405 + rnd() * 50, 2, 2);
  // curled-back paper flap above the hole
  g.fillStyle = "#c9bb9a"; g.beginPath(); g.moveTo(196, 392); g.lineTo(224, 388); g.lineTo(246, 400); g.lineTo(262, 394); g.lineTo(256, 404); g.lineTo(220, 402); g.closePath(); g.fill();
  // flour spilled from the hole and dusting down the front
  for (let k = 0; k < 6; k++) {
    const x = 206 + k * 10 + rnd() * 5, y0 = 456 + rnd() * 6, l = 8 + rnd() * 14;
    g.strokeStyle = `rgba(246,244,236,${.5 + rnd() * .3})`; g.lineWidth = 4 + rnd() * 3; g.lineCap = "round";
    g.beginPath(); g.moveTo(x, y0); g.lineTo(x + rnd() * 4 - 2, Math.min(y0 + l, TEXH - 4)); g.stroke();
  }
  // dusting of flour on the lower front
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(250,248,240,${rnd() * .25})`;
    g.fillRect(150 + rnd() * 140, 380 + rnd() * 100, 1 + rnd() * 3, 1 + rnd() * 2);
  }
  // scuffed ink
  for (let i = 0; i < 200; i++) {
    g.fillStyle = `rgba(216,204,176,${rnd() * .5})`;
    g.fillRect(fx0 + rnd() * (fx1 - fx0), rnd() * TEXH, 1 + rnd() * 5, 1 + rnd() * 2);
  }

  // ---- swatches (rows 484..512) ----
  g.fillStyle = "#d4c8aa"; g.fillRect(0, 484, 128, 28);       // plain paper
  g.fillStyle = "#b5b0a2"; g.fillRect(128, 484, 128, 28);     // flour
  for (let i = 0; i < 300; i++) {
    g.fillStyle = `rgba(130,125,112,${rnd() * .3})`;
    g.fillRect(128 + rnd() * 128, 484 + rnd() * 28, 2, 2);
  }
  g.fillStyle = "#b9ac8c"; g.fillRect(256, 484, 128, 28);     // shaded paper (edges)

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------- geometry ----------
const vOf = (y) => 1 - (1 - y / H) * (TEXH / TEX);
const SW = {                       // swatch centres (uv)
  paper: [0.125, 0.027], flour: [0.375, 0.027], shade: [0.625, 0.027],
};

// rings: y, half width, half depth, chamfer x, chamfer z, gusset indent
const RINGS = [
  [0.000, 0.0750, 0.0440, 0.014, 0.012, 0.003],
  [0.012, 0.0765, 0.0460, 0.014, 0.012, 0.004],
  [0.060, 0.0785, 0.0468, 0.014, 0.012, 0.006],
  [0.115, 0.0782, 0.0450, 0.014, 0.012, 0.009],
  [0.165, 0.0765, 0.0360, 0.012, 0.010, 0.012],
  [0.205, 0.0745, 0.0220, 0.010, 0.008, 0.012],
  [0.228, 0.0735, 0.0125, 0.008, 0.005, 0.008],
  [0.248, 0.0725, 0.0080, 0.006, 0.004, 0.004],
];
const RU = [0, .05, .07, .55, .57, .62, .67, .69, .93, .95, 1.0];

// the sack leans a little and its top slumps forward
const lean = (y) => { const t = (y / 0.248) ** 2; return [0.006 * t, 0.005 * t]; };

function ringPoints([y, hw, hd, c, cz, g]) {
  const [dx, dz] = lean(y);
  const p = [
    [-hw + g, 0], [-hw, hd - cz], [-hw + c, hd], [hw - c, hd], [hw, hd - cz],
    [hw - g, 0], [hw, -(hd - cz)], [hw - c, -hd], [-hw + c, -hd], [-hw, -(hd - cz)],
  ];
  p.push(p[0]);
  return p.map(([x, z]) => [x + dx, y, z + dz]);
}

function frontZ(y) {   // surface z of the front face at height y
  for (let i = 0; i < RINGS.length - 1; i++) {
    const a = RINGS[i], b = RINGS[i + 1];
    if (y <= b[0]) {
      const t = (y - a[0]) / (b[0] - a[0]);
      return a[2] + (b[2] - a[2]) * t + lean(y)[1];
    }
  }
  return RINGS[RINGS.length - 1][2] + lean(y)[1];
}

function buildBody() {
  const pos = [], uv = [], idx = [];
  RINGS.forEach((r) => {
    ringPoints(r).forEach((p, i) => { pos.push(...p); uv.push(RU[i], vOf(r[0])); });
  });
  const n = 11;
  for (let r = 0; r < RINGS.length - 1; r++) {
    for (let i = 0; i < 10; i++) {
      const a = r * n + i, b = a + 1, c = a + n + 1, d = a + n;
      idx.push(a, b, c, a, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// flat-shaded piece from raw triangles with a swatch uv
function flat(tris, swatch) {
  const pos = [], uv = [];
  for (const t of tris) for (const p of t) { pos.push(...p); uv.push(...swatch); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function buildCaps() {
  const tris = [];
  const top = ringPoints(RINGS[RINGS.length - 1]);
  const bot = ringPoints(RINGS[0]);
  const ct = [top[0][0] * 0 + lean(0.248)[0], 0.248, lean(0.248)[1]];
  const cb = [0, 0, 0];
  for (let i = 0; i < 10; i++) {
    tris.push([ct, top[i], top[i + 1]]);          // CCW from above: up
    tris.push([cb, bot[i + 1], bot[i]]);          // down
  }
  return flat(tris, SW.paper);
}

// the glued, folded-over flap on the front of the top
function buildFlap() {
  const y0 = 0.186, y1 = 0.2465, t = 0.0036, hx = 0.066;
  const [dx] = lean(0.22);
  const A = (y) => frontZ(y);
  const lx = -hx + dx, rx = hx + dx;
  const bl = [lx, y0, A(y0) + t], br = [rx, y0 - 0.003, A(y0) + t * 2];
  const tl = [lx, y1, A(y1) + t], tr = [rx, y1, A(y1) + t];
  const sbl = [lx, y0, A(y0)], sbr = [rx, y0 - 0.003, A(y0)];
  const stl = [lx, y1, A(y1)], str = [rx, y1, A(y1)];
  // front with the printed uvs
  const U = (x) => 0.07 + 0.48 * (x - dx + 0.067) / 0.134;
  const pos = [], uv = [];
  const quadFront = [bl, br, tr, bl, tr, tl];
  for (const p of quadFront) { pos.push(...p); uv.push(U(p[0]), vOf(p[1])); }
  const lipTris = [
    [sbl, sbr, br], [sbl, br, bl],           // bottom lip (faces down/forward)
    [tl, tr, str], [tl, str, stl],           // top lip (faces up)
    [sbl, bl, tl], [sbl, tl, stl],           // left end
    [br, sbr, str], [br, str, tr],           // right end
  ];
  for (const tri of lipTris) for (const p of tri) { pos.push(...p); uv.push(...SW.shade); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

export default function make() {
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 });
  const grp = new THREE.Group();
  grp.name = "flour sack";
  const parts = [["body", buildBody()], ["caps", buildCaps()], ["flap", buildFlap()]];
  for (const [name, geo] of parts) {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    grp.add(m);
  }
  return grp;
}
