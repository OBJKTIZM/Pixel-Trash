import * as THREE from "three";

// Galvanized steel trash can, dented, rusted at the foot, lid slipped askew.
// Metres, Y up, front faces +Z.

const SEG = 18;
const TEX = 1024;
const BODY_H = 0.565; // height of the can wall (to the top of the rolled rim)
const RIBS = [0.15, 0.27, 0.39];

function wallR(y) {
  return 0.182 + (0.2 - 0.182) * (y - 0.05) / 0.47;
}

// ---------- texture ----------
function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");

  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const rr = (a, b) => a + (b - a) * rnd();

  // body y(m) -> canvas y. Body region is the top half of the canvas.
  const by = (y) => 512 * (1 - y / BODY_H);

  // base galvanized grey
  g.fillStyle = "#8c9396";
  g.fillRect(0, 0, TEX, 512);
  g.fillStyle = "#858c8f";
  g.fillRect(0, 512, TEX, 512);

  // wrapped soft blob
  const blob = (x, y, r, col, a, wrap = true) => {
    const xs = wrap ? [x - TEX, x, x + TEX] : [x];
    for (const xx of xs) {
      const gr = g.createRadialGradient(xx, y, 0, xx, y, r);
      gr.addColorStop(0, col.replace("A", a));
      gr.addColorStop(1, col.replace("A", 0));
      g.fillStyle = gr;
      g.fillRect(xx - r, y - r, r * 2, r * 2);
    }
  };

  // zinc spangle: small tilted flakes of slightly different grey
  for (let i = 0; i < 5000; i++) {
    const x = rr(0, TEX), y = rr(0, TEX), s = rr(5, 26);
    g.save();
    g.translate(x, y);
    g.rotate(rr(0, 6.28));
    g.fillStyle = rnd() < 0.5 ? `rgba(255,255,255,${rr(0.03, 0.08)})` : `rgba(20,30,40,${rr(0.03, 0.08)})`;
    g.fillRect(-s / 2, -s / 3, s, s * 0.66);
    g.restore();
  }

  // large cloudy mottling
  for (let i = 0; i < 70; i++) {
    blob(rr(0, TEX), rr(0, TEX), rr(40, 120), rnd() < 0.5 ? "rgba(255,255,255,A)" : "rgba(40,50,55,A)", rr(0.05, 0.12), true);
  }

  // rib grooves: dirt in the valleys, a highlight on the crests
  for (const ry of RIBS) {
    for (const d of [-0.024, 0.024]) {
      g.fillStyle = "rgba(25,22,20,0.42)";
      g.fillRect(0, by(ry + d) - 3, TEX, 6);
    }
    g.fillStyle = "rgba(230,235,238,0.14)";
    g.fillRect(0, by(ry) - 5, TEX, 10);
  }
  // groove above foot bead, and under rim
  g.fillStyle = "rgba(25,22,20,0.4)";
  g.fillRect(0, by(0.042) - 3, TEX, 7);
  g.fillRect(0, by(0.512) - 3, TEX, 6);
  // rolled rim and foot highlight
  g.fillStyle = "rgba(235,238,240,0.16)";
  g.fillRect(0, by(0.545) - 6, TEX, 12);
  g.fillRect(0, by(0.015) - 4, TEX, 8);

  // vertical grime streaks from the rim
  for (let i = 0; i < 110; i++) {
    const x = rr(0, TEX), len = rr(60, 320), w = rr(2, 9);
    const gr = g.createLinearGradient(0, 20, 0, 20 + len);
    gr.addColorStop(0, `rgba(40,30,22,${rr(0.1, 0.22)})`);
    gr.addColorStop(1, "rgba(40,30,22,0)");
    g.fillStyle = gr;
    g.fillRect(x, 20, w, len);
  }

  // general grime gradient, heavier at the foot
  const gg = g.createLinearGradient(0, by(0.3), 0, by(0));
  gg.addColorStop(0, "rgba(45,35,28,0)");
  gg.addColorStop(1, "rgba(45,35,28,0.5)");
  g.fillStyle = gg;
  g.fillRect(0, by(0.3), TEX, by(0) - by(0.3));

  // rust at the foot: dense
  for (let i = 0; i < 90; i++) {
    const cols = ["rgba(120,55,22,A)", "rgba(150,72,28,A)", "rgba(90,40,18,A)"];
    blob(rr(0, TEX), by(rr(0, 0.12)), rr(14, 46), cols[i % 3], rr(0.4, 0.8));
  }
  // rust at the rim and scattered blotches
  for (let i = 0; i < 40; i++) {
    blob(rr(0, TEX), by(rr(0.5, 0.57)), rr(10, 30), "rgba(130,60,24,A)", rr(0.3, 0.6));
  }
  for (let i = 0; i < 26; i++) {
    blob(rr(0, TEX), by(rr(0.12, 0.5)), rr(8, 26), i % 2 ? "rgba(140,66,26,A)" : "rgba(100,45,20,A)", rr(0.35, 0.7));
  }
  // rust drips
  for (let i = 0; i < 40; i++) {
    const x = rr(0, TEX), len = rr(40, 200), w = rr(2, 6);
    const gr = g.createLinearGradient(0, 10, 0, 10 + len);
    gr.addColorStop(0, "rgba(140,62,22,0.55)");
    gr.addColorStop(1, "rgba(140,62,22,0)");
    g.fillStyle = gr;
    g.fillRect(x, 10, w, len);
  }
  // pitting
  for (let i = 0; i < 700; i++) {
    g.fillStyle = `rgba(70,32,14,${rr(0.3, 0.7)})`;
    const y = rnd() < 0.6 ? by(rr(0, 0.15)) : by(rr(0, 0.565));
    g.fillRect(rr(0, TEX), y, rr(1.5, 4), rr(1.5, 4));
  }
  // scrapes: bright bare steel scratches
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = `rgba(215,220,222,${rr(0.2, 0.45)})`;
    g.lineWidth = rr(1, 2.5);
    const x = rr(0, TEX), y = rr(40, 460);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + rr(-60, 60), y + rr(-20, 20));
    g.stroke();
  }

  // ---- soot strip for the inside (v 0.45..0.5 -> canvas y 512..563)
  g.fillStyle = "#2a2623";
  g.fillRect(0, 512, TEX, 51);
  for (let i = 0; i < 60; i++) {
    blob(rr(0, TEX), rr(515, 560), rr(8, 22), "rgba(110,52,22,A)", rr(0.2, 0.45));
  }

  // ---- lid region: disc centred at (512, 793), 1024 px per metre
  const lcx = 512, lcy = 1024 * (1 - 0.225);
  g.save();
  g.beginPath();
  g.arc(lcx, lcy, 222, 0, 6.283);
  g.clip();
  g.fillStyle = "#8d9497";
  g.fillRect(0, 563, TEX, 461);
  for (let i = 0; i < 2500; i++) {
    const x = rr(280, 740), y = rr(570, 1020), s = rr(5, 24);
    g.save();
    g.translate(x, y);
    g.rotate(rr(0, 6.28));
    g.fillStyle = rnd() < 0.5 ? `rgba(255,255,255,${rr(0.03, 0.08)})` : `rgba(20,30,40,${rr(0.03, 0.08)})`;
    g.fillRect(-s / 2, -s / 3, s, s * 0.66);
    g.restore();
  }
  // concentric rings of the stamped lid
  for (const [rad, a] of [[60, 0.22], [120, 0.18], [180, 0.2], [206, 0.3]]) {
    g.strokeStyle = `rgba(30,26,24,${a})`;
    g.lineWidth = 5;
    g.beginPath();
    g.arc(lcx, lcy, rad, 0, 6.283);
    g.stroke();
    g.strokeStyle = `rgba(235,238,240,${a * 0.5})`;
    g.lineWidth = 4;
    g.beginPath();
    g.arc(lcx, lcy, rad + 5, 0, 6.283);
    g.stroke();
  }
  // grime, rust at the edge
  blob(lcx, lcy, 240, "rgba(60,45,34,A)", 0.25, false);
  for (let i = 0; i < 70; i++) {
    const a = rr(0, 6.28), r = rr(170, 225);
    blob(lcx + Math.cos(a) * r, lcy + Math.sin(a) * r, rr(10, 34), i % 2 ? "rgba(130,60,24,A)" : "rgba(95,42,18,A)", rr(0.4, 0.8), false);
  }
  for (let i = 0; i < 18; i++) {
    blob(rr(330, 700), rr(640, 950), rr(8, 24), "rgba(125,58,24,A)", rr(0.3, 0.6), false);
  }
  g.restore();

  // ---- dark steel patch for handles (left strip of the lid region)
  g.fillStyle = "#4a4541";
  g.fillRect(0, 563, 140, 461);
  for (let i = 0; i < 50; i++) {
    blob(rr(0, 140), rr(570, 1020), rr(6, 20), "rgba(120,56,24,A)", rr(0.3, 0.6), false);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

// ---------- geometry helpers ----------
function lathe(profile) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), SEG);
  g.rotateY(Math.PI); // seam to the back
  return g;
}

function fixSeam(g, n) {
  // average normals across the lathe seam (first and last ring)
  const nr = g.attributes.normal;
  for (let j = 0; j < n; j++) {
    const a = j, b = SEG * n + j;
    const x = nr.getX(a) + nr.getX(b), y = nr.getY(a) + nr.getY(b), z = nr.getZ(a) + nr.getZ(b);
    const l = Math.hypot(x, y, z) || 1;
    nr.setXYZ(a, x / l, y / l, z / l);
    nr.setXYZ(b, x / l, y / l, z / l);
  }
}

function setUV(g, fn) {
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const [u, v] = fn(p.getX(i), p.getY(i), p.getZ(i), uv.getX(i), i);
    uv.setXY(i, u, v);
  }
}

export default function make() {
  const group = new THREE.Group();
  group.name = "metal-trash-can";

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.62,
    metalness: 0.45,
  });

  // ---------- body ----------
  const prof = [];
  const add = (r, y) => prof.push([r, y]);
  add(0, 0.014);
  add(0.16, 0.014);
  add(0.176, 0.0);
  add(0.19, 0.0);
  add(0.193, 0.016);
  add(0.186, 0.034);
  add(wallR(0.055), 0.055);
  for (const ry of RIBS) {
    add(wallR(ry - 0.022), ry - 0.022);
    add(wallR(ry) + 0.014, ry);
    add(wallR(ry + 0.022), ry + 0.022);
  }
  add(wallR(0.512), 0.512);
  // rolled rim
  add(0.207, 0.53);
  add(0.212, 0.548);
  add(0.204, 0.562);
  add(0.195, 0.553);
  const innerStart = prof.length - 1; // last rim point begins the soot-coloured inside
  add(0.194, 0.54);
  add(0.186, 0.3);
  add(0.168, 0.07);
  add(0, 0.07);

  const bodyGeo = lathe(prof);
  const N = prof.length;
  // UV: v from height, inside gets the soot strip
  setUV(bodyGeo, (x, y, z, u, i) => {
    const j = i % N;
    if (j >= innerStart) return [u, 0.475];
    return [u, 0.5 + 0.5 * Math.min(1, Math.max(0, y / BODY_H))];
  });

  // dents, in world space (+Z is the front)
  {
    const p = bodyGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const r = Math.hypot(x, z);
      if (r < 1e-4) continue;
      // big shallow dent, front-right, mid height
      const d1 = Math.hypot(x - 0.1, y - 0.3, z - 0.17) ;
      let k = 0.034 * Math.exp(-Math.pow(d1 / 0.085, 2));
      // crushed rim, back-left
      const d2 = Math.hypot(x + 0.12, y - 0.55, z + 0.14);
      const k2 = Math.exp(-Math.pow(d2 / 0.075, 2));
      k += 0.022 * k2;
      // squashed foot, front-left
      const d3 = Math.hypot(x + 0.1, y - 0.03, z - 0.15);
      k += 0.012 * Math.exp(-Math.pow(d3 / 0.06, 2));
      const nr = Math.max(0.02, r - k) / r;
      x *= nr;
      z *= nr;
      y -= 0.035 * k2; // rim sags where crushed
      p.setXYZ(i, x, y, z);
    }
    bodyGeo.computeVertexNormals();
    fixSeam(bodyGeo, N);
  }
  const body = new THREE.Mesh(bodyGeo, mat);
  body.name = "body";
  group.add(body);

  // ---------- side handles ----------
  const handleGeo = (side) => {
    const s = side;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.19, 0.5, 0),
      new THREE.Vector3(s * 0.224, 0.5, 0),
      new THREE.Vector3(s * 0.248, 0.468, 0),
      new THREE.Vector3(s * 0.224, 0.432, 0),
      new THREE.Vector3(s * 0.19, 0.432, 0),
    ], false, "catmullrom", 0.4);
    const g = new THREE.TubeGeometry(curve, 8, 0.0065, 5, false);
    setUV(g, () => [0.06, 0.2]);
    return g;
  };
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(handleGeo(s), mat);
    h.name = "handle";
    group.add(h);
    // riveted mounting plate
    const pg = new THREE.BoxGeometry(0.012, 0.1, 0.05);
    pg.translate(s * 0.2, 0.466, 0);
    setUV(pg, () => [0.06, 0.2]);
    const plate = new THREE.Mesh(pg, mat);
    plate.name = "handle-plate";
    group.add(plate);
  }

  // ---------- lid ----------
  const lidProf = [
    [0, 0.085],
    [0.04, 0.083],
    [0.12, 0.062],
    [0.19, 0.036],
    [0.215, 0.026],
    [0.219, -0.0],
    [0.208, 0.0],
    [0.207, 0.014],
    [0, 0.014],
  ];
  const lidGeo = lathe(lidProf);
  setUV(lidGeo, (x, y, z) => [0.5 + x, 0.225 + z]);
  lidGeo.computeVertexNormals();
  fixSeam(lidGeo, lidProf.length);

  const lid = new THREE.Group();
  lid.name = "lid";
  const lidMesh = new THREE.Mesh(lidGeo, mat);
  lid.add(lidMesh);

  // arch handle on the lid
  const arch = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.065, 0.082, 0),
    new THREE.Vector3(-0.055, 0.112, 0),
    new THREE.Vector3(0.055, 0.112, 0),
    new THREE.Vector3(0.065, 0.082, 0),
  ], false, "catmullrom", 0.3);
  const archGeo = new THREE.TubeGeometry(arch, 6, 0.0075, 5, false);
  setUV(archGeo, () => [0.06, 0.2]);
  const archMesh = new THREE.Mesh(archGeo, mat);
  archMesh.name = "lid-handle";
  lid.add(archMesh);

  // lid slipped off to the right and tilted, one edge on the rim
  lid.position.set(0.075, 0.572, 0.0);
  lid.rotation.set(0.05, 0.5, -0.19);
  group.add(lid);

  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return group;
}
