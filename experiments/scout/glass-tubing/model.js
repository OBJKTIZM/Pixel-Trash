// A school delivery tube, found as junk: 8 mm glass bent twice into a wide U with one long leg,
// run through a cracked red-brown rubber stopper, the long leg snapped off. Lies flat along X.
import * as THREE from "three";

const MM = 0.001;
const R = 4 * MM;              // tube radius
const SIDES = 8;
const ZB = -61 * MM;           // long leg (back)
const ZF = 50 * MM;            // stopper leg (front)
const BEND = 24 * MM;
const XC = 126 * MM;           // crosspiece
const XEND = -130 * MM;        // snapped end of the long leg
const TEX = 512;

export default function make() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const range = (a, b) => a + rnd() * (b - a);

  // ---------- the tube's centre line ----------
  const P = (x, z) => ({ p: new THREE.Vector3(x, 0, z) });
  const stub = [P(-18 * MM, ZF), P(-2 * MM, ZF)];
  const main = [P(27 * MM, ZF), P(XC - BEND, ZF)];
  for (let i = 1; i <= 4; i++) {
    const a = (i / 4) * Math.PI / 2;
    main.push(P(XC - BEND + BEND * Math.sin(a), ZF - BEND + BEND * Math.cos(a)));
  }
  main.push(P(XC, ZB + BEND));
  for (let i = 1; i <= 4; i++) {
    const a = (i / 4) * Math.PI / 2;
    main.push(P(XC - BEND + BEND * Math.cos(a), ZB + BEND - BEND * Math.sin(a)));
  }
  main.push(P(XEND + 13 * MM, ZB));
  const SPLIT = 7; // main[0..SPLIT] on texture strip A (with the stub), the rest on strip B

  const tangents = (path, ends) => path.forEach((n, i) => {
    const a = path[Math.max(0, i - 1)].p, b = path[Math.min(path.length - 1, i + 1)].p;
    n.t = (ends[i] || b.clone().sub(a)).clone().normalize();
  });
  const X = new THREE.Vector3(1, 0, 0), NX = new THREE.Vector3(-1, 0, 0), NZ = new THREE.Vector3(0, 0, -1);
  tangents(stub, { 0: X, 1: X });
  // exact tangents where the arcs meet the straights
  tangents(main, { 0: X, 1: X, 5: NZ, 6: NZ, 10: NX, 11: NX });

  // lengths along the two texture strips
  let len = 0;
  stub[0].s = 0; stub[1].s = len = stub[1].p.distanceTo(stub[0].p);
  len += 5 * MM; // the part hidden in the stopper
  main.forEach((n, i) => { if (i) len += n.p.distanceTo(main[i - 1].p); n.s = len; });
  const lenA = main[SPLIT].s;
  const startB = main[SPLIT].s, lenB = main[main.length - 1].s + 13 * MM - startB;

  // ---------- glass geometry ----------
  const gPos = [], gNor = [], gUv = [];
  const phis = Array.from({ length: SIDES + 1 }, (_, i) => THREE.MathUtils.degToRad(247.5 + i * 360 / SIDES));
  const UP = new THREE.Vector3(0, 1, 0);
  // the snapped end: how far each point reaches past the last ring (mm), one long splinter
  const jag = [1, 5, 3, 13, 4, -5, -1, -8, 1];

  function ring(n, strip, last) {
    const side = new THREE.Vector3().crossVectors(n.t, UP).normalize();
    return phis.map((phi, i) => {
      const dir = side.clone().multiplyScalar(Math.cos(phi)).addScaledVector(UP, Math.sin(phi));
      const pos = n.p.clone().addScaledVector(dir, R);
      let s = n.s;
      if (last) { pos.addScaledVector(n.t, jag[i] * MM); s = startB + lenB; }
      const u = strip === 0 ? s / lenA : (s - startB) / lenB;
      const y = strip * 128 + (i / SIDES) * 128;
      return { pos, dir, uv: [THREE.MathUtils.clamp(u, 0.001, 0.999), 1 - y / TEX] };
    });
  }
  function skin(a, b) {
    for (let i = 0; i < SIDES; i++) {
      for (const v of [a[i], b[i], b[i + 1], a[i], b[i + 1], a[i + 1]]) {
        gPos.push(v.pos.x, v.pos.y, v.pos.z);
        gNor.push(v.dir.x, v.dir.y, v.dir.z);
        gUv.push(...v.uv);
      }
    }
  }
  skin(ring(stub[0], 0), ring(stub[1], 0));
  for (let i = 0; i < main.length - 1; i++) {
    const strip = i < SPLIT ? 0 : 1;
    skin(ring(main[i], strip), ring(main[i + 1], strip, i + 1 === main.length - 1));
  }

  // ---------- stopper geometry ----------
  // 10 uneven sides: three of them close together make the V of the crack
  const ang = [48, 60, 72, 114, 156, 198, 240, 282, 324, 366];
  const rings = [ // x, radius, texture row, depth of the crack
    { x: -5, r: 12.2, row: 420, cut: 0.9 },
    { x: 26, r: 15.0, row: 284, cut: 3.6 },
    { x: 29, r: 13.4, row: 262, cut: 3.4 },
  ];
  const sPos = [], sNor = [], sUv = [];
  const sv = (k, i) => {
    const g = rings[k], a = THREE.MathUtils.degToRad(ang[i % 10] + (i === 10 ? 360 : 0));
    let r = g.r - (i % 10 === 1 ? g.cut : 0);
    // perished rubber is not quite round
    r += [0.1, 0, -0.1, 0.35, -0.3, 0.2, 0, -0.15, 0.25, -0.2][i % 10];
    return {
      pos: new THREE.Vector3(g.x * MM, Math.sin(a) * r * MM, ZF + Math.cos(a) * r * MM),
      uv: [(ang[i % 10] + (i === 10 ? 360 : 0) - 48) / 360, 1 - g.row / TEX],
    };
  };
  const tri = (a, b, c) => {
    const n = new THREE.Vector3().subVectors(b.pos, a.pos).cross(new THREE.Vector3().subVectors(c.pos, a.pos)).normalize();
    for (const v of [a, b, c]) {
      sPos.push(v.pos.x, v.pos.y, v.pos.z); sUv.push(...v.uv);
      sNor.push(n.x, n.y, n.z);
    }
  };
  // make each triangle face away from the stopper's axis
  const outward = (a, b, c) => {
    const n = new THREE.Vector3().subVectors(b.pos, a.pos).cross(new THREE.Vector3().subVectors(c.pos, a.pos));
    const mid = a.pos.clone().add(b.pos).add(c.pos).divideScalar(3);
    mid.x = 0; mid.z -= ZF;
    n.x = 0;
    n.dot(mid) >= 0 ? tri(a, b, c) : tri(a, c, b);
  };
  for (let k = 0; k < 2; k++) for (let i = 0; i < 10; i++) {
    outward(sv(k, i), sv(k + 1, i), sv(k + 1, i + 1));
    outward(sv(k, i), sv(k + 1, i + 1), sv(k, i + 1));
  }
  function cap(k, facing, cx) {
    const g = rings[k];
    const pts = Array.from({ length: 10 }, (_, i) => sv(k, i).pos);
    const flat = pts.map(p => new THREE.Vector2((p.z - ZF) / MM, p.y / MM));
    for (const f of THREE.ShapeUtils.triangulateShape(flat, [])) {
      const v = f.map(i => ({
        pos: pts[i],
        uv: [(cx - facing * flat[i].x / 15.6 * 44) / TEX, 1 - (466 - flat[i].y / 15.6 * 44) / TEX],
      }));
      const n = new THREE.Vector3().subVectors(v[1].pos, v[0].pos).cross(new THREE.Vector3().subVectors(v[2].pos, v[0].pos));
      n.x * facing > 0 ? tri(v[0], v[1], v[2]) : tri(v[0], v[2], v[1]);
    }
  }
  cap(2, 1, 60);   // wide face, towards +X
  cap(0, -1, 170); // narrow face, towards -X

  // ---------- texture ----------
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const c = cv.getContext("2d");
  c.clearRect(0, 0, TEX, TEX);

  const rgba = (col, a) => `rgba(${col[0]},${col[1]},${col[2]},${a})`;
  function soft(x, y, rx, ry, col, a) {
    c.save(); c.translate(x, y); c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
  }
  function dab(x, y, r, col, a) {
    c.fillStyle = rgba(col, a);
    c.beginPath(); c.ellipse(x, y, r * range(0.8, 1.7), r, range(-0.5, 0.5), 0, 7); c.fill();
  }
  function line(pts, col, a, w) {
    c.strokeStyle = rgba(col, a); c.lineWidth = w; c.beginPath();
    pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
  }

  // glass: strips A (rows 0-127) and B (128-255). Rows around the tube:
  // 8 underside, 40 and 104 the two flanks, 72 the top
  const bandY = { under: 8, flankA: 40, top: 72, flankB: 104 };
  const pxA = TEX / lenA, pxB = TEX / lenB;
  const atA = s => s * pxA, atB = s => (s - startB) * pxB;

  for (let strip = 0; strip < 2; strip++) {
    const y0 = strip * 128;
    c.save(); c.beginPath(); c.rect(0, y0, TEX, 128); c.clip();
    c.fillStyle = "rgba(146,166,150,0.22)"; c.fillRect(0, y0, TEX, 128);
    // the flanks: seen edge on through the thick wall, so darker and fuller
    for (const fy of [bandY.flankA, bandY.flankB]) {
      const g = c.createLinearGradient(0, y0 + fy - 22, 0, y0 + fy + 22);
      g.addColorStop(0, "rgba(70,90,80,0)"); g.addColorStop(0.5, "rgba(62,82,72,0.55)"); g.addColorStop(1, "rgba(70,90,80,0)");
      c.fillStyle = g; c.fillRect(0, y0 + fy - 22, TEX, 44);
    }
    // cloud
    for (let i = 0; i < 70; i++)
      soft(range(0, TEX), y0 + range(0, 128), range(10, 45), range(8, 26),
        rnd() < 0.5 ? [205, 206, 190] : [160, 158, 135], range(0.08, 0.2));
    // dust lying on top
    for (let i = 0; i < 90; i++)
      soft(range(0, TEX), y0 + bandY.top + range(-13, 13), range(8, 30), range(6, 15),
        rnd() < 0.6 ? [170, 155, 125] : [140, 128, 104], range(0.1, 0.24));
    // finger-wipes through the dust
    c.globalCompositeOperation = "destination-out";
    for (const x of strip ? [150, 330] : [105, 390]) {
      for (let k = 0; k < 3; k++)
        soft(x + k * 9, y0 + bandY.top + k * 3, 6, 30, [0, 0, 0], 0.6);
    }
    c.globalCompositeOperation = "source-over";
    // soft glints, fading at both ends
    for (let i = 0; i < 9; i++) {
      const x = range(0, TEX), w = range(30, 80), y = y0 + (i % 3 ? 86 : 54) + range(-2, 2);
      soft(x, y, w, 4.5, [244, 248, 238], i % 3 ? 0.85 : 0.5);
    }
    c.restore();
  }

  // dried brown residue: thick in the bends, a tide ragged along the legs
  function residue(strip, x, spread, count, heavy) {
    const y0 = strip * 128;
    c.save(); c.beginPath(); c.rect(0, y0, TEX, 128); c.clip();
    const cols = [[104, 60, 26], [78, 42, 18], [126, 80, 36], [58, 34, 18]];
    for (let i = 0; i < count; i++) {
      const dx = (rnd() + rnd() + rnd() - 1.5) / 1.5;
      const fall = 1 - Math.abs(dx);
      // thickest underneath, climbing the flanks
      const off = (rnd() - 0.5) * (rnd() < 0.7 ? 60 : 108) * (0.45 + fall * 0.7);
      let y = (bandY.under + off + 128) % 128;
      dab(x + dx * spread, y0 + y, range(1.2, 4.5), cols[(rnd() * 4) | 0], range(0.16, 0.42) * heavy);
    }
    c.restore();
  }
  const bend1 = (main[1].s + main[5].s) / 2, bend2 = (main[6].s + main[10].s) / 2;
  residue(0, atA(bend1), 52, 1300, 1.15);
  residue(1, atB(bend2), 66, 1700, 1.15);
  residue(0, atA(bend1) + 4, 22, 240, 1.7);   // the crust left in the low of each bend
  residue(1, atB(bend2) - 3, 26, 300, 1.7);
  residue(0, atA(main[SPLIT].s) - 4, 40, 300, 0.8);
  residue(1, atB(main[6].s), 30, 250, 0.8);
  residue(1, atB(bend2) + 110, 75, 450, 0.7);
  residue(1, atB(main[11].s) - 80, 40, 200, 0.6);
  residue(0, atA(main[0].s) + 45, 40, 180, 0.55);
  // tide edges where liquid stood: ragged, broken, leaning round the tube, never a whole ring
  for (const [strip, x, a, from, to] of [[0, atA(main[1].s) - 34, 0.7, -52, 50], [0, atA(main[1].s) - 70, 0.4, -34, 26], [1, atB(bend2) + 86, 0.75, -48, 56], [1, atB(bend2) + 152, 0.5, -30, 40], [1, atB(main[11].s) - 58, 0.45, -44, 30]]) {
    let wob = 0;
    for (let d = from; d < to; d += 2) {
      wob = wob * 0.75 + range(-2.2, 2.2);
      const y = (bandY.under + d + 128) % 128, edge = 1 - Math.pow(Math.abs((d - (from + to) / 2) / ((to - from) / 2)), 2);
      const lean = -Math.abs(d) * 0.14;
      dab(x + lean + wob, strip * 128 + y, range(1.4, 3), [90, 50, 20], a * (0.55 + 0.45 * edge));
      for (let k = 0; k < 2; k++) dab(x + lean + wob - range(2, 14), strip * 128 + y, range(1.5, 3.5), [128, 90, 46], a * 0.25 * edge);
    }
  }

  // the cut end of the stub: a thicker, nearly clean lip
  c.fillStyle = "rgba(128,158,140,0.6)"; c.fillRect(0, 0, 6, 128);
  c.fillStyle = "rgba(214,234,218,0.85)"; c.fillRect(0, 0, 2.5, 128);
  // the break: a thin pale green-white edge, and a crack running back from it
  c.fillStyle = "rgba(110,145,126,0.6)"; c.fillRect(TEX - 8, 128, 8, 128);
  c.fillStyle = "rgba(222,244,228,0.96)"; c.fillRect(TEX - 3.5, 128, 3.5, 128);
  const crack = [[TEX, 128 + 80], [TEX - 16, 128 + 74], [TEX - 27, 128 + 83], [TEX - 47, 128 + 70], [TEX - 62, 128 + 73]];
  for (const [pts, w] of [[crack, 1.5], [[crack[2], [TEX - 36, 128 + 100], [TEX - 46, 128 + 106]], 1.1]]) {
    line(pts.map(p => [p[0], p[1] + 2]), [40, 55, 46], 0.8, w);
    line(pts, [232, 246, 234], 0.95, w);
  }

  // ---------- rubber ----------
  c.fillStyle = "rgb(122,54,38)"; c.fillRect(0, 256, TEX, 256);
  c.save(); c.beginPath(); c.rect(0, 256, TEX, 170); c.clip();
  // u 0 is the crack side (48 degrees); the top is 90 degrees, the underside 270
  const U = deg => ((deg - 48 + 360) % 360) / 360 * TEX;
  for (let i = 0; i < 90; i++)
    soft(range(0, TEX), range(262, 420), range(12, 50), range(10, 34),
      [[150, 76, 54], [96, 40, 28], [142, 92, 74], [84, 46, 32]][(rnd() * 4) | 0], range(0.25, 0.6));
  soft(U(110), 340, 110, 130, [178, 128, 106], 0.5);   // faded on top
  soft(U(270), 340, 120, 130, [42, 24, 16], 0.8);      // damp grime underneath
  c.restore();
  // moulded rings in the rubber
  for (const y of [318, 386]) {
    line([[0, y], [TEX, y]], [66, 26, 18], 0.55, 2.5);
    line([[0, y + 3], [TEX, y + 3]], [184, 118, 94], 0.4, 1.5);
  }
  for (let i = 0; i < 4200; i++) {
    c.fillStyle = rnd() < 0.5 ? rgba([190, 134, 108], range(0.2, 0.55)) : rgba([48, 20, 14], range(0.2, 0.6));
    c.fillRect(range(0, TEX), range(256, 426), range(1, 3), range(1, 3));
  }
  // crazing: short cracks, each with a pale lifted side
  for (let i = 0; i < 130; i++) {
    let x = range(0, TEX), y = range(262, 416);
    const pts = [[x, y]];
    for (let k = 0; k < 3; k++) pts.push([x += range(3, 8), y += range(-4, 4)]);
    line(pts, [44, 16, 10], range(0.5, 0.85), 1.3);
    line(pts.map(p => [p[0], p[1] + 1.6]), [186, 130, 108], 0.4, 1);
  }
  // worn pale edges, broken
  for (const y of [284, 418, 262]) for (let i = 0; i < 260; i++)
    dab(range(0, TEX), y + range(-3, 3), range(0.8, 2.6), [184, 132, 108], range(0.25, 0.6));
  // dust on top, grime round the wide face's edge
  for (let i = 0; i < 700; i++)
    dab(U(95) + (rnd() + rnd() - 1) * 85, range(262, 420), range(1, 4), [176, 162, 132], range(0.08, 0.26));
  // the big crack down the V: torn and uneven, widest at the wide face, forking
  for (const x0 of [U(60)]) {
    const pts = [[1, 258], [-1, 272], [-5, 298], [-3, 304], [3, 309], [2, 332], [4, 350], [-2, 358], [-3, 379], [1, 396], [0, 408], [3, 426]]
      .map(([dx, y]) => [x0 + dx * 1.2, y]);
    for (let i = 0; i < pts.length - 1; i++) {
      const w = 7 - i * 0.42;
      line([[pts[i][0] + w * 0.8, pts[i][1]], [pts[i + 1][0] + w * 0.8, pts[i + 1][1]]], [200, 142, 116], 0.8, 2.4);
      line([pts[i], pts[i + 1]], [22, 8, 5], 1, w);
    }
    line([pts[4], [x0 + 20, pts[4][1] + 9], [x0 + 24, pts[4][1] + 24], [x0 + 36, pts[4][1] + 30]], [30, 10, 7], 0.9, 2.2);
    line([pts[2], [x0 - 14, pts[2][1] + 14], [x0 - 27, pts[2][1] + 11]], [30, 10, 7], 0.85, 1.8);
  }

  // the two faces
  for (const cx of [60, 170]) {
    c.save(); c.beginPath(); c.rect(cx - 52, 426, 104, 86); c.clip();
    soft(cx, 450, 50, 40, [168, 108, 86], 0.55);
    soft(cx, 500, 55, 32, [44, 24, 16], 0.75);
    for (let i = 0; i < 700; i++) {
      c.fillStyle = rnd() < 0.5 ? rgba([190, 134, 108], range(0.2, 0.5)) : rgba([48, 20, 14], range(0.2, 0.6));
      c.fillRect(cx + range(-50, 50), range(426, 512), range(1, 3), range(1, 3));
    }
    // worn rim
    const rr = cx === 60 ? 37 : 34;
    for (let i = 0; i < 90; i++) {
      const a = range(0, 6.3);
      dab(cx + Math.cos(a) * rr, 466 - Math.sin(a) * rr, range(0.8, 2.4), [188, 138, 112], range(0.3, 0.65));
    }
    // the gland round the tube: a raised, stretched collar and the dark gap
    c.lineWidth = 3; c.strokeStyle = "rgba(182,126,102,0.8)";
    c.beginPath(); c.arc(cx, 466, 16, 0, 7); c.stroke();
    c.fillStyle = "rgba(34,14,9,0.85)"; c.beginPath(); c.arc(cx, 466, 12.5, 0, 7); c.fill();
    c.restore();
  }
  // a moulded size number, half worn
  c.font = "bold 15px sans-serif"; c.textAlign = "center";
  c.fillStyle = "rgba(52,20,14,0.85)"; c.fillText("29", 61, 439);
  c.fillStyle = "rgba(196,146,122,0.65)"; c.fillText("29", 60, 438);
  // the crack carries onto both faces (60 degrees)
  for (const [cx, f] of [[60, 1], [170, -1]]) {
    const at = (r, da) => [cx - f * Math.cos(Math.PI / 3 + da) * r, 466 - Math.sin(Math.PI / 3 + da) * r];
    const pts = [at(42, 0), at(28, 0.08), at(20, -0.05), at(12, 0.02)];
    line(pts, [22, 8, 5], 1, 3.2);
    line(pts.map(p => [p[0] + 2.5, p[1]]), [196, 140, 116], 0.7, 1.5);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const glassMat = new THREE.MeshStandardMaterial({
    map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false, metalness: 0, roughness: 0.12,
  });
  const rubberMat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0, roughness: 0.82 });

  const geo = (p, n, u) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2));
    return g;
  };
  const glassGeo = geo(gPos, gNor, gUv), rubberGeo = geo(sPos, sNor, sUv);

  // ---------- lay it down: the long leg flat on the ground, the stopper holding the other leg up ----------
  const lowest = (g, from = 0) => {
    const a = g.attributes.position; let m = Infinity;
    for (let i = from; i < a.count; i++) m = Math.min(m, a.getY(i));
    return m;
  };
  const rest = -R * Math.sin(THREE.MathUtils.degToRad(67.5)); // underside of the long leg
  const tilt = (g, a) => g.translate(0, -rest, -ZB).rotateX(a).translate(0, rest, ZB);
  let lo = 0, hi = 0.3;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2, probe = tilt(rubberGeo.clone(), -mid);
    lowest(probe) < rest ? (lo = mid) : (hi = mid);
  }
  tilt(glassGeo, -lo); tilt(rubberGeo, -lo);
  const floor = Math.min(lowest(glassGeo), lowest(rubberGeo));
  glassGeo.translate(0, -floor, 0); rubberGeo.translate(0, -floor, 0);
  // centre the box on the origin
  const box = new THREE.Box3().setFromBufferAttribute(glassGeo.attributes.position)
    .union(new THREE.Box3().setFromBufferAttribute(rubberGeo.attributes.position));
  const mid = box.getCenter(new THREE.Vector3());
  glassGeo.translate(-mid.x, 0, -mid.z); rubberGeo.translate(-mid.x, 0, -mid.z);

  const group = new THREE.Group();
  group.name = "glass-tubing";
  const stopper = new THREE.Mesh(rubberGeo, rubberMat); stopper.name = "stopper";
  const tube = new THREE.Mesh(glassGeo, glassMat); tube.name = "tube";
  group.add(stopper, tube);
  return group;
}
