import * as THREE from "three";

// Bread bag: a sliced loaf in a clear printed plastic bag, lying on its side,
// sealed fin at -X, gathered and twisted neck with a twist tie at +X.
// Metres. Y up, origin on the ground under the middle, printed side faces +Z.

const TEX = 1024;

function drawTexture() {
  const c = document.createElement("canvas");
  c.width = TEX;
  c.height = TEX;
  const g = c.getContext("2d");
  g.clearRect(0, 0, TEX, TEX);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ---- bag film: rows 0..640. u = along X, v = around (front at y = 320)
  g.fillStyle = "rgba(222,232,238,0.30)";
  g.fillRect(0, 0, TEX, 640);
  // faint frosted streaks in the film
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(255,255,255,${0.04 + rnd() * 0.08})`;
    g.fillRect(rnd() * 1000, rnd() * 640, 20 + rnd() * 140, 2 + rnd() * 5);
  }
  // fin and tail: crinkled, near opaque
  const fin = (x0, x1) => {
    g.fillStyle = "rgba(226,230,232,0.80)";
    g.fillRect(x0, 0, x1 - x0, 640);
  };
  fin(0, 118);
  fin(840, 1024);
  g.strokeStyle = "rgba(90,95,100,0.55)";
  g.lineWidth = 2;
  for (let x = 6; x < 110; x += 9) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 640); g.stroke();
  }
  g.strokeStyle = "rgba(255,255,255,0.7)";
  for (let x = 10; x < 110; x += 9) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 640); g.stroke();
  }
  // printed colour bands wrapping the bag, above and below the label
  const band = (y0, y1, col) => {
    g.fillStyle = col;
    g.fillRect(118, y0, 722, y1 - y0);
  };
  band(120, 150, "rgba(176,38,30,0.95)");
  band(150, 160, "rgba(235,185,60,0.95)");
  band(480, 490, "rgba(235,185,60,0.95)");
  band(490, 520, "rgba(176,38,30,0.95)");

  // front label panel
  const rr = (x, y, w, h, r) => {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };
  rr(190, 185, 570, 270, 28);
  g.fillStyle = "rgba(246,236,205,0.97)";
  g.fill();
  g.lineWidth = 8;
  g.strokeStyle = "rgba(176,38,30,1)";
  g.stroke();
  // sun / wheat emblem
  g.fillStyle = "rgba(233,168,40,1)";
  g.beginPath(); g.arc(300, 300, 62, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "rgba(233,168,40,1)";
  g.lineWidth = 7;
  for (let a = 0; a < 16; a++) {
    const t = (a / 16) * Math.PI * 2;
    g.beginPath();
    g.moveTo(300 + Math.cos(t) * 72, 300 + Math.sin(t) * 72);
    g.lineTo(300 + Math.cos(t) * 90, 300 + Math.sin(t) * 90);
    g.stroke();
  }
  g.fillStyle = "rgba(246,236,205,1)";
  g.fillRect(230, 318, 140, 60);
  g.fillStyle = "rgba(150,90,30,1)";
  rr(250, 296, 100, 52, 22); g.fill();
  g.fillStyle = "rgba(205,150,70,1)";
  rr(256, 300, 88, 20, 10); g.fill();
  g.strokeStyle = "rgba(246,236,205,1)";
  g.lineWidth = 3;
  for (let x = 275; x < 340; x += 16) { g.beginPath(); g.moveTo(x, 302); g.lineTo(x, 345); g.stroke(); }
  // text
  g.fillStyle = "rgba(150,30,25,1)";
  g.font = "bold 92px Georgia, serif";
  g.textBaseline = "alphabetic";
  g.fillText("SUNNY", 400, 272);
  g.font = "bold 80px Georgia, serif";
  g.fillText("LOAF", 440, 345);
  g.fillStyle = "rgba(60,40,25,1)";
  g.font = "italic 34px Georgia, serif";
  g.fillText("soft white  -  thick sliced", 385, 388);
  g.font = "bold 30px Arial, sans-serif";
  g.fillText("800 g", 650, 425);
  // little "fresh" starburst on the upper corner
  g.fillStyle = "rgba(235,185,60,1)";
  g.beginPath();
  for (let a = 0; a < 20; a++) {
    const t = (a / 20) * Math.PI * 2, r = a % 2 ? 34 : 52;
    g.lineTo(700 + Math.cos(t) * r, 215 + Math.sin(t) * r);
  }
  g.closePath(); g.fill();
  g.fillStyle = "rgba(150,30,25,1)";
  g.font = "bold 20px Arial, sans-serif";
  g.fillText("FRESH", 677, 222);

  // back: ingredients text (mirrored so it reads from behind) and barcode
  g.save();
  g.translate(840, 1186);
  g.scale(-1, -1);
  g.fillStyle = "rgba(255,255,255,0.88)";
  g.fillRect(40, 548, 560, 90);
  g.fillStyle = "rgba(40,40,40,0.9)";
  g.font = "bold 18px Arial, sans-serif";
  g.fillText("Ingredients: flour, water, yeast, salt, sugar,", 54, 574);
  g.font = "16px Arial, sans-serif";
  g.fillText("vegetable oil. Best before: see tail. Keep dry.", 54, 598);
  g.fillText("Please recycle this bag where facilities exist.", 54, 622);
  g.restore();
  g.fillStyle = "rgba(250,250,250,0.95)";
  g.fillRect(560, 12, 170, 80);
  g.fillStyle = "rgba(20,20,20,1)";
  for (let x = 570; x < 720; x += 5) g.fillRect(x, 20, 1 + Math.floor(rnd() * 3), 52);

  // grime and age: bottom side is dirtier, scuffs, specks
  const grime = g.createLinearGradient(0, 380, 0, 640);
  grime.addColorStop(0, "rgba(90,70,45,0)");
  grime.addColorStop(1, "rgba(90,70,45,0.28)");
  g.fillStyle = grime;
  g.fillRect(118, 380, 722, 260);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${70 + rnd() * 50},${55 + rnd() * 30},35,${0.05 + rnd() * 0.14})`;
    g.beginPath();
    g.arc(rnd() * TEX, rnd() * 640, 1 + rnd() * 5, 0, Math.PI * 2);
    g.fill();
  }
  // a pale scuff across the panel
  g.strokeStyle = "rgba(255,255,255,0.45)";
  g.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(520 + i * 7, 190);
    g.lineTo(560 + i * 9, 420);
    g.stroke();
  }
  // a brown stain on the label
  g.fillStyle = "rgba(110,75,40,0.22)";
  g.beginPath(); g.ellipse(660, 380, 50, 28, 0.4, 0, Math.PI * 2); g.fill();

  // ---- bread crust band: rows 640..768
  const cr = g.createLinearGradient(0, 640, 0, 768);
  cr.addColorStop(0.0, "rgb(168,108,52)");   // bottom/back
  cr.addColorStop(0.25, "rgb(190,130,66)");
  cr.addColorStop(0.5, "rgb(196,138,70)");   // side
  cr.addColorStop(0.75, "rgb(150,88,36)");   // top
  cr.addColorStop(1.0, "rgb(165,104,50)");
  g.fillStyle = cr;
  g.fillRect(0, 640, TEX, 128);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${90 + rnd() * 60},${50 + rnd() * 30},20,${0.08 + rnd() * 0.12})`;
    g.fillRect(rnd() * TEX, 640 + rnd() * 128, 3 + rnd() * 10, 2 + rnd() * 4);
  }
  // slice cuts
  g.strokeStyle = "rgba(240,215,160,0.9)";
  g.lineWidth = 3;
  for (let x = 23; x < TEX; x += 46.5) {
    g.beginPath(); g.moveTo(x, 640); g.lineTo(x, 768); g.stroke();
  }
  g.strokeStyle = "rgba(90,50,20,0.45)";
  g.lineWidth = 2;
  for (let x = 25; x < TEX; x += 46.5) {
    g.beginPath(); g.moveTo(x, 640); g.lineTo(x, 768); g.stroke();
  }

  // ---- bread end face (crumb with crust rim): x 0..256, y 768..1024
  g.fillStyle = "rgb(168,108,52)";
  g.fillRect(0, 768, 256, 256);
  g.fillStyle = "rgb(236,210,150)";
  g.fillRect(14, 782, 228, 228);
  for (let i = 0; i < 420; i++) {
    g.fillStyle = `rgba(170,130,70,${0.08 + rnd() * 0.18})`;
    g.beginPath();
    g.ellipse(18 + rnd() * 220, 786 + rnd() * 220, 1 + rnd() * 3, 1 + rnd() * 2, 0, 0, Math.PI * 2);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// canvas row -> uv v
const vOf = (yc) => 1 - yc / TEX;

function loft(stations, N, wrinkle, uvFn, uRange) {
  const pos = [], uv = [], idx = [];
  const [x0, x1] = uRange;
  for (let i = 0; i < stations.length; i++) {
    const st = stations[i];
    const n = st.n || 2.6;
    const ex = 2 / n;
    for (let j = 0; j <= N; j++) {
      const th = -Math.PI + (2 * Math.PI * j) / N;
      const cs = Math.cos(th), sn = Math.sin(th);
      let dz = st.hz * Math.sign(cs) * Math.pow(Math.abs(cs), ex);
      let dy = st.hy * Math.sign(sn) * Math.pow(Math.abs(sn), ex);
      if (st.dome) dz *= 1 + st.dome * Math.max(0, sn);
      if (wrinkle) {
        const w = wrinkle(st.x, th, st);
        const len = Math.hypot(dz, dy) || 1;
        dz += (dz / len) * w;
        dy += (dy / len) * w;
      }
      const ca = Math.cos(st.tw || 0), sa = Math.sin(st.tw || 0);
      const rz = dz * ca - dy * sa;
      const ry = dz * sa + dy * ca;
      pos.push(st.x, Math.max(0.0008, (st.cy || 0) + ry), (st.cz || 0) + rz);
      const s = j / N;
      uv.push(...uvFn((st.x - x0) / (x1 - x0), s));
    }
  }
  const row = N + 1;
  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < N; j++) {
      const a = i * row + j, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  return { pos, uv, idx };
}

function toGeo({ pos, uv, idx }) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export default function make() {
  const tex = drawTexture();
  const group = new THREE.Group();

  // ---------- the loaf inside ----------
  const BX0 = -0.165, BX1 = 0.105;
  const bst = (x, s) => ({ x, cy: 0.056, hz: 0.058 * s, hy: 0.054 * s, n: 3.2, dome: 0.05 });
  const breadStations = [
    bst(BX0, 0.93), bst(BX0 + 0.008, 1), bst(-0.08, 1), bst(0, 1.01),
    bst(0.08, 1), bst(BX1 - 0.008, 1), bst(BX1, 0.93),
  ];
  const BN = 12;
  const bread = loft(breadStations, BN, null,
    (u, s) => [u, vOf(640 + 128 * (1 - s))], [BX0, BX1]);
  // end caps with crumb texture
  const addCap = (st, dir) => {
    const base = bread.pos.length / 3;
    const first = (breadStations.indexOf(st)) * (BN + 1);
    const cu = (z, y) => [(z + 0.07) / 0.14 * (256 / TEX) , vOf(768 + (1 - y / 0.13) * 256)];
    bread.pos.push(st.x, st.cy, 0);
    bread.uv.push(...cu(0, st.cy));
    for (let j = 0; j <= BN; j++) {
      const k = (first + j) * 3;
      bread.pos.push(bread.pos[k], bread.pos[k + 1], bread.pos[k + 2]);
      bread.uv.push(...cu(bread.pos[k + 2], bread.pos[k + 1]));
    }
    for (let j = 0; j < BN; j++) {
      if (dir > 0) bread.idx.push(base, base + 1 + j, base + 2 + j);
      else bread.idx.push(base, base + 2 + j, base + 1 + j);
    }
  };
  addCap(breadStations[0], -1);
  addCap(breadStations[breadStations.length - 1], 1);
  const breadGeo = toGeo(bread);
  const breadMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0 });
  const breadMesh = new THREE.Mesh(breadGeo, breadMat);
  breadMesh.name = "loaf";
  group.add(breadMesh);

  // ---------- the bag ----------
  const L0 = -0.225, L1 = 0.205;
  const S = (x, cy, hz, hy, o = {}) => ({ x, cy, hz, hy, ...o });
  const bagStations = [
    S(-0.225, 0.004, 0.058, 0.004, { n: 2 }),
    S(-0.205, 0.005, 0.064, 0.005, { n: 2 }),
    S(-0.188, 0.022, 0.067, 0.021),
    S(-0.172, 0.046, 0.069, 0.044),
    S(-0.150, 0.061, 0.0685, 0.059),
    S(-0.090, 0.060, 0.0675, 0.0585),
    S(-0.020, 0.0595, 0.067, 0.058),
    S(0.050, 0.0595, 0.067, 0.058),
    S(0.095, 0.059, 0.066, 0.056),
    S(0.120, 0.056, 0.050, 0.046),
    S(0.136, 0.052, 0.030, 0.030),
    S(0.148, 0.049, 0.016, 0.016),
    S(0.158, 0.048, 0.0125, 0.0125, { cz: 0.001, tw: 0.8 }),
    S(0.168, 0.047, 0.016, 0.009, { cz: 0.004, tw: 2.3 }),
    S(0.178, 0.045, 0.019, 0.008, { cz: 0.009, tw: 3.9 }),
    S(0.190, 0.040, 0.021, 0.008, { cz: 0.016, tw: 5.5 }),
    S(0.205, 0.030, 0.030, 0.006, { cz: 0.026, tw: 6.6 }),
  ];
  const wrinkle = (x, th, st) => {
    // creases: stronger near the ends where the film is slack
    const slack = x < -0.14 || x > 0.09 ? 1.0 : 0.55;
    if (st.hz < 0.02) return 0.0012 * Math.sin(th * 3 + x * 400);
    return slack * 0.0028 * (
      Math.sin(x * 62 + th * 2.0) +
      0.7 * Math.sin(x * 118 - th * 3.0 + 1.3) +
      0.5 * Math.sin(th * 5 + x * 33)
    );
  };
  const bagLoft = loft(bagStations, 16, wrinkle,
    (u, s) => [u, 0.375 + 0.625 * s], [L0, L1]);
  const bagGeo = toGeo(bagLoft);
  const bagMat = new THREE.MeshStandardMaterial({
    map: tex, transparent: true, roughness: 0.22, metalness: 0.0,
    depthWrite: false, side: THREE.FrontSide,
  });
  const bag = new THREE.Mesh(bagGeo, bagMat);
  bag.name = "bag";
  bag.renderOrder = 2;
  group.add(bag);

  // ---------- twist tie ----------
  const tieMat = new THREE.MeshStandardMaterial({ color: 0xd9a21b, roughness: 0.55, metalness: 0.1 });
  const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0155, 0.011, 8, 1, true), tieMat);
  tie.rotation.z = Math.PI / 2;
  tie.position.set(0.157, 0.0482, 0.0012);
  group.add(tie);
  // twisted ends of the tie sticking out
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 0.4, metalness: 0.6 });
  const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.003, 0.03), wireMat);
  w1.position.set(0.157, 0.0645, 0.012);
  w1.rotation.set(-0.5, 0.2, 0);
  const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.003, 0.024), wireMat);
  w2.position.set(0.159, 0.0635, 0.004);
  w2.rotation.set(-0.15, -0.35, 0.1);
  group.add(w1, w2);
  const tieEnd1 = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.0035, 0.034), tieMat);
  tieEnd1.position.set(0.157, 0.0645, -0.012);
  tieEnd1.rotation.set(0.45, 0.15, 0);
  group.add(tieEnd1);

  return group;
}
