import * as THREE from "three";

// Wood crate, baseline. Same size, place and pose as the detailed model: a box of three boards a side with a cleat
// frame round each end, and a lid of four boards on two battens, levered off at +X.

const D = 1365;          // texels per metre of the detailed model's wood painting
const S = 850;           // texels per metre of this texture
const H = .38, L = .53, C = .03;
const bandY = (i) => i * (H / 3) + H / 6;
const Y0 = -(H / 3 - .003) / 2, Y1 = -Y0;

// ---- the split in the front middle board ----
const turn = (x, y, a, px, ox, oy) => {
  const c = Math.cos(a), s = Math.sin(a), dx = x - px;
  return [px + c * dx - s * y + ox, s * dx + c * y + oy];
};
const GAP_LO = .1262, GAP_HI = .2545;
const edgeA = [[C, Y0], [C + .014, Y0 + .03], [C - .012, Y0 + .062], [C + .02, Y0 + .092], [C - .004, Y1]]
  .map(([x, y]) => turn(x, y, .006, 0, 0, bandY(1)));
const edgeB = [[C + .03, Y0], [C + .004, Y0 + .036], [C + .03, Y0 + .066], [C + .012, Y1]]
  .map(([x, y]) => turn(x, y, -.045, L / 2, 0, bandY(1) - .004));
edgeA[0][1] = GAP_LO; edgeA[4][1] = GAP_HI; edgeB[3][1] = GAP_HI;

// ---- texture ----
const REG = {
  front: [0, 0], back: [512, 0], endP: [0, 326], endN: [343, 326],
  patch: [686, 326, 338, 163], dark: [686, 492, 338, 157],
  lidTop: [0, 652], lidUnder: [512, 652], edge: [0, 996, 510, 17], lidEnd: [514, 996, 340, 17],
};

function makeTexture() {
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const R = (a, b) => a + (b - a) * rnd();
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };

  // the detailed model's wood: outer (top 640) and dark inner (below)
  const [src, s] = canvas(1024, 800);
  const grain = (x0, y0, w, h, base, light, dark, n) => {
    s.fillStyle = base; s.fillRect(x0, y0, w, h);
    s.save(); s.beginPath(); s.rect(x0, y0, w, h); s.clip();
    for (let i = 0; i < 40; i++) {
      s.fillStyle = `rgba(${rnd() < .5 ? light : dark},${R(.04, .09)})`;
      s.beginPath(); s.ellipse(x0 + R(0, w), y0 + R(0, h), R(80, 260), R(10, 40), 0, 0, 7); s.fill();
    }
    for (let i = 0; i < n; i++) {
      const y = y0 + R(0, h), x = x0 + R(-50, w), len = R(80, 500);
      s.strokeStyle = `rgba(${rnd() < .55 ? dark : light},${R(.05, .22)})`;
      s.lineWidth = R(.6, 2.2);
      s.beginPath(); s.moveTo(x, y);
      const ph = R(0, 6), am = R(.5, 2.5);
      for (let t = 0; t <= len; t += 20) s.lineTo(x + t, y + Math.sin(t / 60 + ph) * am);
      s.stroke();
    }
    s.restore();
  };
  grain(0, 0, 1024, 640, "#7a756b", "200,194,180", "60,55,48", 1500);
  grain(0, 640, 1024, 160, "#4f4b44", "110,104,94", "25,22,18", 400);
  for (let i = 0; i < 9; i++) {
    const x = R(40, 984), y = R(30, 610);
    for (let r = 4; r < 22; r += 4) {
      s.strokeStyle = `rgba(50,44,36,${.5 - r / 60})`; s.lineWidth = 1.5;
      s.beginPath(); s.ellipse(x, y, r * 1.8, r * .8, 0, 0, 7); s.stroke();
    }
    s.fillStyle = "rgba(40,34,28,.55)"; s.beginPath(); s.ellipse(x, y, 5, 3, 0, 0, 7); s.fill();
  }
  for (let i = 0; i < 14; i++) {
    let x = R(0, 900), y = R(0, 640);
    s.strokeStyle = "rgba(30,26,22,.55)"; s.lineWidth = R(.8, 1.8);
    s.beginPath(); s.moveTo(x, y);
    for (let k = 0; k < 8; k++) { x += R(8, 30); y += R(-2, 2); s.lineTo(x, y); }
    s.stroke();
  }
  for (let i = 0; i < 120; i++) {
    s.fillStyle = `rgba(40,36,28,${R(.02, .06)})`;
    s.beginPath(); s.ellipse(R(0, 1024), R(0, 800), R(10, 60), R(4, 14), 0, 0, 7); s.fill();
  }

  // faded stencil
  const [stc, t] = canvas(1024, 160);
  t.fillStyle = "#2c2924"; t.textAlign = "center"; t.textBaseline = "middle";
  t.font = "bold 92px Impact, 'Arial Black', sans-serif";
  t.fillText("HALVERSON DRY GOODS", 512, 50);
  t.font = "bold 50px Impact, 'Arial Black', sans-serif";
  t.fillText("THIS SIDE UP   •   NO. 40", 512, 128);
  t.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 1100; i++) {
    t.fillStyle = `rgba(0,0,0,${R(.6, 1)})`;
    const k = R(1, 5); t.fillRect(R(0, 1024), R(0, 160), k * R(1, 3), k);
  }
  for (let i = 0; i < 18; i++) { t.fillStyle = "#000"; t.beginPath(); t.ellipse(R(0, 1024), R(0, 160), R(15, 50), R(6, 18), 0, 0, 7); t.fill(); }
  t.fillRect(0, 78, 1024, 3);

  const [c, g] = canvas(1024, 1024);
  // one board, grain along its longer side, taken from the wood at true size
  const board = (x, y, w, h, dark = false) => {
    const long = Math.max(w, h), short = Math.min(w, h);
    let sl = long / S * D, ss = short / S * D;
    const k = Math.min(1, 1024 / sl, (dark ? 160 : 640) / ss); sl *= k; ss *= k;
    const sx = R(0, 1024 - sl), sy = (dark ? 640 : 0) + R(0, (dark ? 160 : 640) - ss);
    g.save();
    if (w >= h) g.drawImage(src, sx, sy, sl, ss, x, y, w, h);
    else { g.translate(x + w, y); g.rotate(Math.PI / 2); g.drawImage(src, sx, sy, sl, ss, 0, 0, h, w); }
    g.restore();
  };
  const fill = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const nail = (x, y) => {
    const r = .0045 * S;
    const gr = g.createRadialGradient(x, y, .3, x, y, r);
    gr.addColorStop(0, "#6a5446"); gr.addColorStop(.55, "#3d3029"); gr.addColorStop(.85, "#5c3b25"); gr.addColorStop(1, "#2a1f19");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = "rgba(150,90,50,.5)"; g.beginPath(); g.arc(x + .6, y + 1, r * .42, 0, 7); g.fill();
  };
  // the dark line between two boards, with the lit top edge of the lower one
  const seam = (x, y, w) => { fill(x, y - 1.2, w, 1.8, "rgba(69,65,58,.85)"); fill(x, y + .6, w, 1.9, "rgba(200,194,180,.55)"); };
  const stencil = (cx, cy, w, h) => g.drawImage(stc, cx - w / 2 * S, cy - h / 2 * S, w * S, h * S);

  // long walls: seen from outside, u to the right
  for (const [face, front] of [["front", true], ["back", false]]) {
    const [ox, oy] = REG[face];
    const X = (m) => ox + (m + .3) * S, Y = (m) => oy + (H - m) * S;
    board(ox, oy, 510, 323);
    for (let i = 0; i < 3; i++) if (!(front && i === 1)) board(X(-.265), Y(bandY(i) + H / 6), L * S, H / 3 * S);
    if (front) {
      const piece = (pts, a, px, yc) => {
        g.save(); g.beginPath();
        pts.forEach(([x, y], k) => { const q = turn(x, y, a, px, 0, yc); g[k ? "lineTo" : "moveTo"](X(q[0]), Y(q[1])); });
        g.closePath(); g.clip();
        board(X(-.265), Y(GAP_HI + .006), L * S, (GAP_HI - GAP_LO + .012) * S);
        g.restore();
      };
      fill(X(-.265), Y(GAP_HI), L * S, (GAP_HI - GAP_LO) * S, "#57534b");
      piece([[-L / 2, Y0], [C, Y0], [C + .014, Y0 + .03], [C - .012, Y0 + .062], [C + .02, Y0 + .092], [C - .004, Y1], [-L / 2, Y1]], .006, 0, bandY(1));
      piece([[C + .03, Y0], [L / 2, Y0], [L / 2, Y1], [C + .012, Y1], [C + .03, Y0 + .066], [C + .004, Y0 + .036]], -.045, L / 2, bandY(1) - .004);
    }
    for (const i of [1, 2]) seam(X(-.285), Y(i * H / 3), .57 * S);
    // corner posts: the cleat's edge and the end boards' edge
    for (const e of [-1, 1]) {
      const a = e < 0 ? -.3 : .285, b = e < 0 ? -.285 : .265;
      board(X(a), oy, .015 * S, 323); board(X(b), oy, .02 * S, 323);
      for (const i of [1, 2]) seam(X(b), Y(i * H / 3), .02 * S);
      fill(X(e * .285) - .8, oy, 1.6, 323, "rgba(50,45,38,.75)");
      fill(X(e * .265) - .7, oy, 1.4, 323, "rgba(50,45,38,.55)");
    }
    // the end boards' middle one sits 2 mm back
    for (const e of [-1, 1]) fill(X(e * .2838) - 1, Y(2 * H / 3), 2, H / 3 * S, "rgba(45,40,33,.7)");
    for (let i = 0; i < 3; i++) for (const e of [-1, 1]) for (const dy of [-.03, .03]) {
      // on the back the boards are seen mirrored, the nails are alike at both ends
      const drop = front && i === 1 && e > 0 ? .012 : 0;
      nail(X(e * .25), Y(bandY(i) + dy - drop));
    }
    if (front) {
      stencil(X(.02), Y(bandY(2) + .002), .40, .0625);
      g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath();
      [...edgeA, ...[...edgeB].reverse(), [edgeB[0][0], GAP_LO]].forEach(([x, y], k) => g[k ? "lineTo" : "moveTo"](X(x), Y(y)));
      g.closePath(); g.fill(); g.restore();
    } else stencil(X(.03), Y(bandY(2) + .002), .30, .047);
  }

  // ends: cleat frame and the three boards inside it, one picture
  for (const face of ["endP", "endN"]) {
    const [ox, oy] = REG[face];
    const U = (m) => ox + (m + .2) * S, Y = (m) => oy + (H - m) * S;
    for (let i = 0; i < 3; i++) board(U(-.2), Y(bandY(i) + H / 6), .4 * S, H / 3 * S);
    for (const i of [1, 2]) seam(U(-.155), Y(i * H / 3), .31 * S);
    for (const y of [H, .05]) board(U(-.155), Y(y), .31 * S, .05 * S);
    for (const u of [-.2, .155]) board(U(u), oy, .045 * S, 323);
    for (const u of [-.155, .155]) fill(U(u) - .7, oy, 1.4, 323, "rgba(50,45,38,.55)");
    for (const u of [-.1775, .1775]) for (const y of [.06, .19, .32]) nail(U(u), Y(y));
    if (face === "endP") stencil(U(0), Y(bandY(1)), .25, .039);
  }

  // plain wood and the dark inside
  board(...REG.patch);
  { const [x, y, w, h] = REG.dark; g.drawImage(src, 100, 640, 800, 160, x, y, w, h + 3); }
  board(0, 994, 512, 21);

  // lid, top and underside: four boards
  const lidZ = [[-.199, -.101], [-.099, -.001], [.001, .099], [.103, .201]];
  const gaps = [[-.1, 1.8], [0, 1.8], [.101, 3]];   // where two boards part, and how wide on the texture
  for (const face of ["lidTop", "lidUnder"]) {
    const [ox, oy] = REG[face];
    const X = (m) => ox + m * S, Z = (m) => oy + (m + .199) * S;
    board(ox, oy, 510, 340);
    for (const [a, b] of lidZ) board(ox, Z(a), 510, (b - a) * S);
    for (const [z, w] of gaps) fill(ox, Z(z) - w / 2, 510, w, face === "lidTop" ? "rgba(62,57,49,.7)" : "rgba(180,174,160,.85)");
    if (face === "lidTop") for (const [a, b] of lidZ) for (const bx of [.1, .5]) nail(X(bx), Z((a + b) / 2));
    g.clearRect(ox - 2, Z(0), 2 + .02 * S, .101 * S);
    g.clearRect(X(.59), Z(0), .01 * S + 2, .101 * S);
  }
  // the lid's two ends
  {
    const [ox, oy, w] = REG.lidEnd;
    board(ox, oy - 2, w, 21);
    const Z = (m) => ox + (m + .199) * S;
    for (const [z, w] of gaps) fill(Z(z) - w / 2, oy - 2, w, 21, "#3f3b34");
    g.clearRect(Z(.001), oy - 2, .098 * S, 21);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- mesh ----
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UV = (px, py) => [px / 1024, 1 - py / 1024];

class Part {
  constructor() { this.p = []; this.n = []; this.uv = []; this.i = []; }
  // convex polygon, flat, facing n
  face(P, n, uvs) {
    const b = this.p.length / 3, N = V(...n).normalize();
    P.forEach((v, k) => { this.p.push(v.x, v.y, v.z); this.n.push(N.x, N.y, N.z); this.uv.push(...uvs[k]); });
    for (let k = 1; k < P.length - 1; k++) {
      const flip = P[k].clone().sub(P[0]).cross(P[k + 1].clone().sub(P[0])).dot(N) < 0;
      this.i.push(b, b + (flip ? k + 1 : k), b + (flip ? k : k + 1));
    }
  }
  mesh(mat, name, m) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i);
    if (m) g.applyMatrix4(m);
    const mesh = new THREE.Mesh(g, mat);
    mesh.name = name;
    return mesh;
  }
}

// a strip of a region, its long side along the face's first edge (P0 to P1)
const strip = ([x, y, w, h], long, short, off = 0) => {
  const a = Math.min(w, long * S), b = Math.min(h, short * S);
  const u = x + (w - a) * off, v = y + (h - b) * off;
  return [UV(u, v + b), UV(u + a, v + b), UV(u + a, v), UV(u, v)];
};

export default function make(step) {
  if (step === "under") return null;
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: .95, metalness: 0, alphaTest: .5, side: THREE.DoubleSide });
  const group = new THREE.Group();
  group.name = "wood crate";

  const B = new Part();
  // long walls
  for (const [face, s] of [["front", 1], ["back", -1]]) {
    const [ox, oy] = REG[face];
    B.face([V(-.3 * s, 0, .2 * s), V(.3 * s, 0, .2 * s), V(.3 * s, H, .2 * s), V(-.3 * s, H, .2 * s)], [0, 0, s],
      [UV(ox, oy + 323), UV(ox + 510, oy + 323), UV(ox + 510, oy), UV(ox, oy)]);
  }
  // ends: frame, its four inner steps, the boards behind it
  for (const [face, s] of [["endP", 1], ["endN", -1]]) {
    const [ox, oy] = REG[face];
    const uv = (v) => UV(ox + (-s * v.z + .2) * S, oy + (H - v.y) * S);
    const rect = (x, z, lo, hi) => [V(s * x, lo, s * z), V(s * x, lo, -s * z), V(s * x, hi, -s * z), V(s * x, hi, s * z)];
    const O = rect(.3, .2, 0, H), I = rect(.3, .155, .05, H - .05), J = rect(.285, .155, .05, H - .05);
    const inward = [[0, 1, 0], [0, 0, s], [0, -1, 0], [0, 0, -s]];
    for (let k = 0; k < 4; k++) {
      const l = (k + 1) % 4;
      const F = [O[k], O[l], I[l], I[k]];
      B.face(F, [s, 0, 0], F.map(uv));
      B.face([I[k], I[l], J[l], J[k]], inward[k], strip(REG.patch, k % 2 ? .28 : .31, .015, k * .3));
    }
    B.face(J, [s, 0, 0], J.map(uv));
  }
  // rim: the end pieces run the whole width, the long boards butt into them
  {
    const top = (x0, x1, z0, z1) => [V(x0, H, z1), V(x1, H, z1), V(x1, H, z0), V(x0, H, z0)];
    for (const s of [-1, 1]) {
      B.face(top(-.265, .265, s * .18, s * .2), [0, 1, 0], strip(REG.edge, .53, .02, (s + 1) / 2));
      const [x, y, w, h] = REG.patch;
      // grain runs front to back
      B.face([V(s * .265, H, .2), V(s * .265, H, -.2), V(s * .3, H, -.2), V(s * .3, H, .2)], [0, 1, 0],
        strip([x, y + (s + 1) * 30, w, h - 60], .4, .035));
    }
  }
  // inside, and the underside
  const q = (a, b, lo, hi) => [V(a[0], lo, a[1]), V(b[0], lo, b[1]), V(b[0], hi, b[1]), V(a[0], hi, a[1])];
  const dk = REG.dark;
  B.face(q([-.265, -.18], [.265, -.18], .02, H), [0, 0, 1], strip(dk, .53, .36));
  B.face(q([-.265, .18], [.265, .18], .02, H), [0, 0, -1], strip(dk, .53, .36));
  B.face(q([-.265, -.18], [-.265, .18], .02, H), [1, 0, 0], strip(dk, .36, .36, .2));
  B.face(q([.265, -.18], [.265, .18], .02, H), [-1, 0, 0], strip(dk, .36, .36, .8));
  B.face([V(-.265, .02, .18), V(.265, .02, .18), V(.265, .02, -.18), V(-.265, .02, -.18)], [0, 1, 0], strip(dk, .53, .36, .5));
  B.face([V(-.3, 0, .2), V(.3, 0, .2), V(.3, 0, -.2), V(-.3, 0, -.2)], [0, -1, 0], strip(REG.patch, .6, .4));
  // the broken ends of the split board
  for (const [edge, side] of [[edgeA, 1], [edgeB, -1]]) for (let k = 0; k < edge.length - 1; k++) {
    const [ax, ay] = edge[k], [bx, by] = edge[k + 1];
    B.face([V(ax, ay, .2), V(bx, by, .2), V(bx, by, .18), V(ax, ay, .18)], [side * (by - ay), -side * (bx - ax), 0],
      strip(REG.patch, Math.hypot(bx - ax, by - ay), .02, (k * .27) % 1));
  }
  // splinter: three sides, capped at its free end
  {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, .25, .35)).setPosition(C, bandY(1) + .005, .201);
    const sec = [[.0038, -.003], [0, .0046], [-.0038, -.003]];
    const at = (x) => sec.map(([y, z]) => V(x, y, z).applyMatrix4(m));
    const a = at(-.025), b = at(.025);
    for (let k = 0; k < 3; k++) {
      const l = (k + 1) % 3;
      const n = V(0, (sec[k][0] + sec[l][0]), (sec[k][1] + sec[l][1])).transformDirection(m);
      B.face([a[k], b[k], b[l], a[l]], n.toArray(), strip(REG.patch, .05, .008, .1 + k * .35));
    }
    B.face(a, V(-1, 0, 0).transformDirection(m).toArray(), strip(REG.patch, .008, .008).slice(0, 3));
  }
  group.add(B.mesh(mat, "box"));

  // lid: one slab with its ragged board ends cut out, on two battens
  const T = new Part();
  const z0 = -.199, z1 = .201;
  for (const [face, y] of [["lidTop", .02], ["lidUnder", 0]]) {
    const [ox, oy] = REG[face];
    T.face([V(0, y, z1), V(.6, y, z1), V(.6, y, z0), V(0, y, z0)], [0, y ? 1 : -1, 0],
      [UV(ox, oy + 340), UV(ox + 510, oy + 340), UV(ox + 510, oy), UV(ox, oy)]);
  }
  const wall = (x0, za, x1, zb) => [V(x0, 0, za), V(x1, 0, zb), V(x1, .02, zb), V(x0, .02, za)];
  T.face(wall(0, z1, .6, z1), [0, 0, 1], strip(REG.edge, .6, .02));
  T.face(wall(0, z0, .6, z0), [0, 0, -1], strip(REG.edge, .6, .02));
  const [ex, ey, ew, eh] = REG.lidEnd;
  for (const [x, s] of [[0, -1], [.6, 1]])
    T.face(wall(x, z0, x, z1), [s, 0, 0], [UV(ex, ey + eh), UV(ex + ew, ey + eh), UV(ex + ew, ey), UV(ex, ey)]);
  for (const [x, s] of [[.02, -1], [.59, 1]]) T.face(wall(x, 0, x, .101), [s, 0, 0], strip(REG.edge, .1, .02, .5));
  for (const [k, bx] of [.1, .5].entries()) {
    const a = bx - .0225, b = bx + .0225, z = .1775, lo = -.025;
    T.face([V(a, lo, -z), V(a, lo, z), V(b, lo, z), V(b, lo, -z)], [0, -1, 0], strip(REG.patch, .355, .045, k * .6));
    for (const [x, s] of [[a, -1], [b, 1]])
      T.face([V(x, lo, -z), V(x, lo, z), V(x, 0, z), V(x, 0, -z)], [s, 0, 0], strip(REG.patch, .355, .025, .3 + k * .5));
    for (const s of [-1, 1])
      T.face([V(a, lo, s * z), V(b, lo, s * z), V(b, 0, s * z), V(a, 0, s * z)], [0, 0, s], strip(REG.patch, .045, .025, .5));
  }
  const hinge = new THREE.Group();
  hinge.name = "lid hinge";
  hinge.add(T.mesh(mat, "lid"));
  hinge.rotation.order = "YXZ";
  hinge.rotation.set(0, .15, .21);
  hinge.position.set(-.33, H + .0015, .03);
  group.add(hinge);
  return group;
}
