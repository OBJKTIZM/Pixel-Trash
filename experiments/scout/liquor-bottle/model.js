import * as THREE from "three";

// Liquor bottle, 750 ml spirits, found as junk: hazy clear glass, empty, label half torn away,
// a crooked roll-on cap. 95 x 60 mm, 250 mm tall. Y up, front +Z, origin under the middle.

const MM = 0.001;
const N = 16; // sides of the glass
const M = 12; // sides of the cap

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// a rounded rectangle that turns into a circle as p falls to 2
function sq(a, b, p, t) {
  const c = Math.cos(t), s = Math.sin(t);
  return [
    a * Math.sign(c) * Math.pow(Math.abs(c), 2 / p),
    b * Math.sign(s) * Math.pow(Math.abs(s), 2 / p),
  ];
}
const tOf = (i, n) => -Math.PI / 2 + (2 * Math.PI * i) / n;

// Atlas layout (512 px): glass + label 0..384 wide, 1.3 px per mm; cap and flap patches to the right.
const PX = 1.3, BODY_W = 384, Y0 = 335;
const CAP_X = 398, CAP_W = 112;

// glass rings: height mm, half width, half depth, squareness
const RINGS = [
  [0, 43, 27, 4.5],
  [5, 47.5, 30, 4.5],
  [150, 47.5, 30, 4.5],
  [162, 45.5, 29, 4.2],
  [174, 41, 27, 3.6],
  [186, 33, 23, 3.0],
  [196, 25, 20, 2.5],
  [205, 18.5, 17.5, 2.1],
  [213, 15, 15, 2],
  [226, 14.2, 14.2, 2],
  [240, 14.2, 14.2, 2],
];

function bodyU() {
  // arc length of the body ring, so the texture is not stretched round the corners
  const pts = [];
  for (let i = 0; i <= N; i++) pts.push(sq(47.5, 30, 4.5, tOf(i, N)));
  const cum = [0];
  for (let i = 1; i <= N; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return cum.map((v) => (v / cum[N]) * BODY_W);
}

function drawAtlas() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const c = cv.getContext("2d");
  const R = rng(11);
  const U = bodyU();

  // --- glass: hazy, pale, mostly see-through
  c.fillStyle = "rgba(206,219,213,0.34)";
  c.fillRect(0, 0, BODY_W, 352);
  // haze and scuffs
  for (let i = 0; i < 1600; i++) {
    const x = R() * BODY_W, y = R() * 350;
    c.fillStyle = `rgba(255,255,255,${0.04 + R() * 0.1})`;
    c.fillRect(x, y, 1 + R() * 3, 1 + R() * 2);
  }
  for (let i = 0; i < 500; i++) {
    c.fillStyle = `rgba(70,60,45,${0.06 + R() * 0.12})`;
    c.fillRect(R() * BODY_W, R() * 350, 1 + R() * 2, 1 + R() * 2);
  }
  // long scratches and wipe marks
  c.lineWidth = 1;
  for (let i = 0; i < 40; i++) {
    const x = R() * BODY_W, y = R() * 330, l = 10 + R() * 50;
    c.strokeStyle = `rgba(255,255,255,${0.12 + R() * 0.15})`;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (R() - 0.5) * 30, y + l);
    c.stroke();
  }
  // grime climbing from the base
  const gr = c.createLinearGradient(0, 335, 0, 270);
  gr.addColorStop(0, "rgba(95,82,58,0.55)");
  gr.addColorStop(1, "rgba(95,82,58,0)");
  c.fillStyle = gr;
  c.fillRect(0, 270, BODY_W, 80);
  // dusty top
  const gt = c.createLinearGradient(0, 0, 0, 90);
  gt.addColorStop(0, "rgba(150,140,115,0.30)");
  gt.addColorStop(1, "rgba(150,140,115,0)");
  c.fillStyle = gt;
  c.fillRect(0, 0, BODY_W, 90);
  // thicker glass at the corners reads brighter, with a dark flank
  for (const i of [2, 6, 10, 14]) {
    const x = U[i];
    c.fillStyle = "rgba(255,255,255,0.40)";
    c.fillRect(x - 1.5, 90, 3, 250);
    c.fillStyle = "rgba(60,75,70,0.22)";
    c.fillRect(x + 3, 90, 5, 250);
    c.fillRect(x - 8, 90, 5, 250);
  }
  // thick glass base
  c.fillStyle = "rgba(60,75,70,0.32)";
  c.fillRect(0, 322, BODY_W, 13);
  c.fillStyle = "rgba(95,82,58,0.45)";
  c.fillRect(0, 335, BODY_W, 17); // bottom face

  // --- sticky residue where the label came off
  for (let i = 0; i < 60; i++) {
    const x = 215 + R() * 100, y = 172 + R() * 100;
    c.fillStyle = `rgba(170,140,62,${0.10 + R() * 0.2})`;
    c.beginPath();
    c.ellipse(x, y, 3 + R() * 9, 2 + R() * 6, R() * 3, 0, 6.283);
    c.fill();
  }

  // --- the label, what is left of it
  c.save();
  c.beginPath();
  c.moveTo(88, 173);
  c.lineTo(252, 171);
  c.lineTo(243, 184);
  c.lineTo(250, 199);
  c.lineTo(236, 207);
  c.lineTo(241, 222);
  c.lineTo(226, 229);
  c.lineTo(229, 246);
  c.lineTo(213, 252);
  c.lineTo(216, 263);
  c.lineTo(200, 273);
  c.lineTo(112, 273);
  c.lineTo(104, 262);
  c.lineTo(94, 262);
  c.lineTo(88, 240);
  c.closePath();
  c.clip();
  const pg = c.createLinearGradient(0, 170, 0, 275);
  pg.addColorStop(0, "rgb(228,217,188)");
  pg.addColorStop(1, "rgb(206,192,160)");
  c.fillStyle = pg;
  c.fillRect(80, 165, 190, 115);
  // red bands and rules
  c.fillStyle = "rgb(122,36,32)";
  c.fillRect(80, 176, 190, 7);
  c.fillRect(80, 262, 190, 7);
  c.fillStyle = "rgb(60,40,30)";
  c.fillRect(80, 185, 190, 1);
  c.fillRect(80, 260, 190, 1);
  // words (invented)
  c.fillStyle = "rgb(38,26,22)";
  c.textAlign = "center";
  c.font = "bold 25px Georgia, serif";
  c.fillText("CINDER HILL", 192, 214);
  c.font = "bold 9px Georgia, serif";
  c.fillText("STRAIGHT  RYE  WHISKEY", 192, 227);
  c.fillRect(150, 231, 84, 1);
  // crest
  c.fillStyle = "rgb(122,36,32)";
  c.beginPath();
  c.arc(192, 245, 11, 0, 6.283);
  c.fill();
  c.fillStyle = "rgb(228,217,188)";
  c.beginPath();
  for (let k = 0; k < 10; k++) {
    const r = k % 2 ? 3.5 : 8, a = (k / 10) * 6.283 - 1.5708;
    c.lineTo(192 + Math.cos(a) * r, 245 + Math.sin(a) * r);
  }
  c.fill();
  c.fillStyle = "rgb(38,26,22)";
  c.font = "7px Georgia, serif";
  c.fillText("750 ML   40% ALC.", 192, 259);
  // water stains, foxing, scuffs
  for (let i = 0; i < 18; i++) {
    c.fillStyle = `rgba(120,95,50,${0.05 + R() * 0.1})`;
    c.beginPath();
    c.ellipse(90 + R() * 170, 170 + R() * 105, 4 + R() * 14, 3 + R() * 9, R() * 3, 0, 6.283);
    c.fill();
  }
  for (let i = 0; i < 220; i++) {
    c.fillStyle = `rgba(${R() < 0.5 ? "255,250,235" : "50,40,30"},${0.1 + R() * 0.22})`;
    c.fillRect(80 + R() * 190, 168 + R() * 108, 1 + R() * 2, 1 + R() * 2);
  }
  const dg = c.createLinearGradient(88, 0, 130, 0);
  dg.addColorStop(0, "rgba(70,55,35,0.35)");
  dg.addColorStop(1, "rgba(70,55,35,0)");
  c.fillStyle = dg;
  c.fillRect(80, 165, 60, 115);
  c.restore();
  // frayed, pale tear edge
  c.strokeStyle = "rgba(245,240,225,0.9)";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(252, 171);
  c.lineTo(243, 184);
  c.lineTo(250, 199);
  c.lineTo(236, 207);
  c.lineTo(241, 222);
  c.lineTo(226, 229);
  c.lineTo(229, 246);
  c.lineTo(213, 252);
  c.lineTo(216, 263);
  c.lineTo(200, 273);
  c.stroke();

  // --- curled flap patch (paper, for the lifted tongue)
  const fg = c.createLinearGradient(400, 0, 440, 0);
  fg.addColorStop(0, "rgb(214,200,168)");
  fg.addColorStop(1, "rgb(236,228,204)");
  c.fillStyle = fg;
  c.fillRect(400, 300, 40, 30);
  c.fillStyle = "rgb(122,36,32)";
  c.fillRect(400, 300, 40, 5);
  for (let i = 0; i < 40; i++) {
    c.fillStyle = `rgba(90,70,40,${0.06 + R() * 0.1})`;
    c.fillRect(400 + R() * 40, 300 + R() * 30, 1 + R() * 3, 1 + R() * 2);
  }

  // --- cap: dull brass roll-on, scuffed, a little rust
  c.fillStyle = "rgb(138,121,84)";
  c.fillRect(CAP_X, 396, CAP_W, 48);
  c.fillStyle = "rgb(112,98,70)";
  c.fillRect(CAP_X, 396, CAP_W, 8); // top disc
  for (let x = CAP_X; x < CAP_X + CAP_W; x += 3.5) {
    c.fillStyle = "rgba(255,240,190,0.18)";
    c.fillRect(x, 405, 1, 24); // knurl ridge
    c.fillStyle = "rgba(40,30,15,0.22)";
    c.fillRect(x + 1.5, 405, 1, 24);
  }
  c.fillStyle = "rgba(40,30,15,0.35)";
  c.fillRect(CAP_X, 429, CAP_W, 2); // groove above the tamper band
  c.fillStyle = "rgb(120,104,72)";
  c.fillRect(CAP_X, 431, CAP_W, 13); // tamper band
  for (let x = CAP_X + 4; x < CAP_X + CAP_W; x += 14) {
    c.fillStyle = "rgba(30,22,10,0.7)";
    c.fillRect(x, 431, 2, 8); // bridges
  }
  for (let i = 0; i < 90; i++) {
    c.fillStyle = `rgba(255,245,210,${0.1 + R() * 0.25})`;
    c.fillRect(CAP_X + R() * CAP_W, 397 + R() * 46, 1 + R() * 5, 1);
  }
  for (let i = 0; i < 50; i++) {
    c.fillStyle = `rgba(${110 + (R() * 30) | 0},${60 + (R() * 20) | 0},30,${0.3 + R() * 0.4})`;
    c.beginPath();
    c.arc(CAP_X + R() * CAP_W, 410 + R() * 34, 0.8 + R() * 2.2, 0, 6.283);
    c.fill();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const g = new THREE.Group();
  const tex = drawAtlas();
  const U = bodyU();
  const uvOf = (upx, hmm) => [(BODY_W - upx) / 512, 1 - (Y0 - hmm * PX) / 512];

  // ---------- glass body
  {
    const pos = [], uv = [], idx = [];
    for (let k = 0; k < RINGS.length; k++) {
      const [h, a, b, p] = RINGS[k];
      for (let i = 0; i <= N; i++) {
        const [x, z] = sq(a, b, p, tOf(i, N));
        pos.push(x * MM, h * MM, z * MM);
        uv.push(...uvOf(U[i], h));
      }
    }
    for (let k = 0; k < RINGS.length - 1; k++) {
      for (let i = 0; i < N; i++) {
        const a = k * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    // flat bottom
    const base = pos.length / 3;
    pos.push(0, 0, 0);
    uv.push(...uvOf(190, -8));
    const [, a0, b0, p0] = RINGS[0];
    for (let i = 0; i <= N; i++) {
      const [x, z] = sq(a0, b0, p0, tOf(i, N));
      pos.push(x * MM, 0, z * MM);
      uv.push(...uvOf(U[i], -8));
    }
    for (let i = 0; i < N; i++) idx.push(base, base + 1 + i, base + 2 + i);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      roughness: 0.3,
      metalness: 0,
    });
    const glass = new THREE.Mesh(geo, mat);
    glass.name = "glass";
    glass.renderOrder = 1;
    g.add(glass);
  }

  // ---------- cap, set on crooked
  {
    const H0 = 226;
    // height mm, radius mm
    const rows = [
      [226, 15.2],
      [227.5, 15.9],
      [231.5, 15.9],
      [233, 15.3],
      [234.5, 15.9],
      [247, 15.9],
      [250, 14.0],
    ];
    const capUV = (i, h) => [(CAP_X + (i / M) * CAP_W) / 512, 1 - (440 - (h - H0) * 1.5) / 512];
    const pos = [], uv = [], idx = [];
    for (let k = 0; k < rows.length; k++) {
      const [h, r] = rows[k];
      for (let i = 0; i <= M; i++) {
        let rr = r;
        // a dent in the shoulder of the cap
        if (k === 5 && (i === 2 || i === 3)) rr -= 1.2;
        if (k === 6 && (i === 2 || i === 3)) rr -= 1.0;
        const t = tOf(i, M);
        pos.push(Math.cos(t) * rr * MM, (h - H0) * MM, Math.sin(t) * rr * MM);
        uv.push(...capUV(i, h));
      }
    }
    for (let k = 0; k < rows.length - 1; k++) {
      for (let i = 0; i < M; i++) {
        const a = k * (M + 1) + i, b = a + 1, c = a + M + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const base = pos.length / 3;
    pos.push(0, 24 * MM, 0);
    uv.push((CAP_X + 56) / 512, 1 - 400 / 512);
    for (let i = 0; i <= M; i++) {
      const t = tOf(i, M);
      pos.push(Math.cos(t) * 14 * MM, 24 * MM, Math.sin(t) * 14 * MM);
      uv.push((CAP_X + (i / M) * CAP_W) / 512, 1 - 400 / 512);
    }
    for (let i = 0; i < M; i++) idx.push(base, base + 2 + i, base + 1 + i);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const cap = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.55 })
    );
    cap.name = "cap";
    const pivot = new THREE.Group();
    pivot.position.set(0, H0 * MM, 0);
    pivot.rotation.set(0.03, 0, -0.045);
    pivot.add(cap);
    g.add(pivot);
  }

  // ---------- a curl of label lifting away at the tear
  {
    // columns outward along x (mm), z standing off the glass; rows up the label
    const cols = [
      [30, 30.4],
      [36, 31.8],
      [41, 33.4],
    ];
    const rowsY = [96, 124];
    const pos = [], uv = [], idx = [];
    for (let ci = 0; ci < cols.length; ci++) {
      for (let ri = 0; ri < 2; ri++) {
        pos.push(cols[ci][0] * MM, rowsY[ri] * MM, cols[ci][1] * MM);
        uv.push((401 + ci * 16) / 512, 1 - (302 + ri * 24) / 512);
      }
    }
    for (let ci = 0; ci < cols.length - 1; ci++) {
      const a = ci * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const flap = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.85, metalness: 0 })
    );
    flap.name = "label-curl";
    g.add(flap);
  }

  return g;
}
