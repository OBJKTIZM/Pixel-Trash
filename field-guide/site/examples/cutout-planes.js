/* Cutout planes: thin shapes as a textured plane with holes cut by alpha testing, next to the same shape as a real mesh.
   Both are built from the same outline, at the same size and bend. */
import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { renderStill } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { canvas, free, groundDisc, texture } from "./lib/b09-kit.js";

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---- Six-pack rings: two rows of three rings, in metres ---- */
const PITCH = 0.066, OUTER = 0.0365, INNER = 0.0285, THICK = 0.001;
const RINGS = [[-1, -0.5], [0, -0.5], [1, -0.5], [1, 0.5], [0, 0.5], [-1, 0.5]].map(([x, y]) => [x * PITCH, y * PITCH]);   // counterclockwise
const SIZE = [2 * PITCH + 2 * OUTER, PITCH + 2 * OUTER], TEX = [256, 175];

function outline() {
  const points = [], n = RINGS.length;
  const meet = ([ax, ay], [bx, by]) => {                      // where two neighbours cross, on the outside
    const mx = (ax + bx) / 2, my = (ay + by) / 2, d = Math.hypot(bx - ax, by - ay), h = Math.sqrt(OUTER ** 2 - (d / 2) ** 2);
    return [mx + (h * (by - ay)) / d, my - (h * (bx - ax)) / d];
  };
  RINGS.forEach((c, i) => {
    const from = meet(RINGS[(i + n - 1) % n], c), to = meet(c, RINGS[(i + 1) % n]);
    const a = Math.atan2(from[1] - c[1], from[0] - c[0]);
    let b = Math.atan2(to[1] - c[1], to[0] - c[0]);
    while (b < a) b += Math.PI * 2;
    const steps = Math.max(3, Math.round((b - a) / 0.3));
    for (let k = 0; k < steps; k++) { const t = a + ((b - a) * k) / steps; points.push(new THREE.Vector2(c[0] + Math.cos(t) * OUTER, c[1] + Math.sin(t) * OUTER)); }
  });
  const circle = (x, y, r, s) => Array.from({ length: s }, (_, k) => new THREE.Vector2(x + Math.cos((-k / s) * Math.PI * 2) * r, y + Math.sin((-k / s) * Math.PI * 2) * r));
  return { points, holes: [...RINGS.map(([x, y]) => circle(x, y, INNER, 22)), circle(-PITCH / 2, 0, 0.0075, 8), circle(PITCH / 2, 0, 0.0075, 8)] };
}
// How high the rings sit above the ground: one end curls up.
const lift = (x, z) => 0.032 * smooth(0.0, 0.125, x - z * 0.45) ** 1.3 + 0.012 * smooth(0.03, 0.12, -x - z * 0.5) + 0.0006;

function plastic() { return new THREE.MeshStandardMaterial({ color: 0xb3c2c0, roughness: 0.34, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }); }
function ringsMesh() {
  const { points, holes } = outline(), shape = new THREE.Shape(points);
  shape.holes = holes.map((h) => new THREE.Path(h));
  let g = new THREE.ExtrudeGeometry(shape, { depth: THICK, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  g.clearGroups();
  g.deleteAttribute("uv");
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + lift(p.getX(i), p.getZ(i)));
  g = mergeVertices(g, 1e-5);
  g.computeVertexNormals();
  return new THREE.Mesh(g, plastic());
}
// Paints the outline in white on black, or anything else that follows it.
function trace(c, w, h) {
  const { points, holes } = outline(), at = ({ x, y }) => [(x / SIZE[0] + 0.5) * w, (0.5 - y / SIZE[1]) * h];
  c.beginPath();
  for (const loop of [points, ...holes]) { loop.forEach((q, i) => c[i ? "lineTo" : "moveTo"](...at(q))); c.closePath(); }
}
function ringsPlane() {
  const [cut, a] = canvas(...TEX), [paint, b] = canvas(...TEX), NX = 6, NZ = 4;
  a.fillStyle = "#000"; a.fillRect(0, 0, ...TEX); trace(a, ...TEX); a.fillStyle = "#fff"; a.fill("evenodd");
  b.fillStyle = "#fff"; b.fillRect(0, 0, ...TEX); trace(b, ...TEX); b.strokeStyle = "rgba(120,130,122,.35)"; b.lineWidth = 2; b.stroke();
  const g = new THREE.PlaneGeometry(...SIZE, NX, NZ);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, lift(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const m = plastic();
  m.map = texture(paint); m.alphaMap = texture(cut, { data: true }); m.alphaTest = 0.5;
  return new THREE.Mesh(g, m);
}

/* ---- Chain-link: zigzag wires hooked through each other ---- */
const CELL = 0.06, COUNT = 6, WIRE = 0.002, LINK = CELL * COUNT, LINK_TEX = 128;
function zinc() { return new THREE.MeshStandardMaterial({ color: 0xb4b9bd, roughness: 0.45, metalness: 0.55, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }); }
function linkMesh() {
  const pos = [], nrm = [], index = [], sides = 5, bow = WIRE * 1.25;
  for (let k = 0; k < COUNT; k++) {
    const path = [], left = -LINK / 2 + k * CELL, odd = k % 2;
    for (let j = 0; j <= COUNT; j++) {                        // corners, rounded with two points each
      const right = (j + odd) % 2, x = left + (right ? CELL + WIRE : -WIRE), y = j * CELL, r = 0.0045, side = right ? 1 : -1;
      if (j) path.push([x - side * r, y - r, -side * -bow * 0.4]);
      path.push([x, y, 0]);
      if (j < COUNT) path.push([x - side * r, y + r, side * -bow * 0.4], [left + CELL / 2, y + CELL / 2, side * -bow]);
    }
    const v = path.map((q) => new THREE.Vector3(...q)), start = pos.length / 3;
    v.forEach((q, i) => {
      const t = new THREE.Vector3().subVectors(v[Math.min(v.length - 1, i + 1)], v[Math.max(0, i - 1)]).normalize();
      const n = new THREE.Vector3(0, 0, 1).addScaledVector(t, -t.z).normalize(), b = new THREE.Vector3().crossVectors(t, n);
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2, d = new THREE.Vector3().addScaledVector(n, Math.cos(a)).addScaledVector(b, Math.sin(a));
        pos.push(q.x + d.x * WIRE, q.y + d.y * WIRE, q.z + d.z * WIRE); nrm.push(d.x, d.y, d.z);
      }
    });
    for (let i = 0; i + 1 < v.length; i++) for (let s = 0; s < sides; s++) {
      const a = start + i * sides + s, b = start + i * sides + ((s + 1) % sides);
      index.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  g.setIndex(index);
  return new THREE.Mesh(g, zinc());
}
function linkPlane() {
  const S = LINK_TEX, [cut, a] = canvas(S), [paint, b] = canvas(S), wide = (WIRE * 2 * S) / (CELL * 2);
  a.fillStyle = "#000"; a.fillRect(0, 0, S, S);
  b.fillStyle = "#c9cdd0"; b.fillRect(0, 0, S, S);
  const lines = [[[-S / 2, S / 2], [S / 2, -S / 2]], [[0, S], [S, 0]], [[S / 2, S * 1.5], [S * 1.5, S / 2]], [[-S / 2, S / 2], [S / 2, S * 1.5]], [[0, 0], [S, S]], [[S / 2, -S / 2], [S * 1.5, S / 2]]];
  const draw = (c, style, width, dx) => {
    c.strokeStyle = style; c.lineWidth = width;
    for (const [[x0, y0], [x1, y1]] of lines) { c.beginPath(); c.moveTo(x0 + dx, y0 - dx); c.lineTo(x1 + dx, y1 - dx); c.stroke(); }
  };
  draw(a, "#fff", wide, 0);
  draw(b, "#c9cdd0", wide + 4, 0); draw(b, "#fff", wide * 0.5, 0.3);
  // The texture repeats every two cells. Its wires cross at the corners and the middle, as the mesh's do.
  const g = new THREE.PlaneGeometry(LINK, LINK), m = zinc();
  g.translate(0, LINK / 2, 0);
  for (const [key, el, data] of [["map", paint, false], ["alphaMap", cut, true]]) {
    const t = texture(el, { data });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(COUNT / 2, COUNT / 2);
    m[key] = t;
  }
  m.alphaTest = 0.5;
  return new THREE.Mesh(g, m);
}

const SUBJECTS = {
  rings: {
    frame: { reach: 0.105, rise: 0.02 }, zoom: 5, edge: 1.7, ground: 0.15, kind: "asphalt", focus: [0.07, 0.012, 0.045], tilt: true,
    make: [ringsPlane, ringsMesh], notes: [`${TEX[0]} × ${TEX[1]} px cutout texture`, `No texture, ${THICK * 1000} mm thick`],
  },
  link: {
    frame: { reach: 0.14, rise: 0.17 }, zoom: 5, edge: 2, ground: 0.26, kind: "asphalt", focus: [0.06, 0.06, 0], tilt: false,
    make: [linkPlane, linkMesh], notes: [`${LINK_TEX} × ${LINK_TEX} px cutout texture, repeated`, `No texture, ${(WIRE * 2000).toFixed(1)} mm wire`],
  },
};
const EDGE_PITCH = 0.5;                                       // the starting tilt of the camera

function scene(subject, pose) {
  return ({ scene: world, table, object, size, light }) => {
    // tilt turns everything toward the camera, hold zooms in on one spot.
    const tilt = new THREE.Group(), hold = new THREE.Group(), y = -size.y / 2, parts = [];
    world.add(tilt);
    tilt.add(table);
    table.add(hold);
    hold.add(object);
    object.castShadow = object.receiveShadow = true;
    for (const m of object.children) m.castShadow = m.receiveShadow = true;
    const ground = groundDisc(subject.kind, subject.ground, 41);
    ground.position.y = y - 0.0008;
    hold.add(ground);
    if (!subject.tilt) {                                      // two posts behind the fence piece
      const steel = new THREE.MeshStandardMaterial({ color: 0x8b9094, roughness: 0.5, metalness: 0.6 });
      for (const s of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, LINK + 0.04, 12), steel);
        post.position.set(s * (LINK / 2 - 0.006), y + (LINK + 0.04) / 2, -0.02);
        post.castShadow = true;
        parts.push(post);
        hold.add(post);
      }
    }
    const wide = subject.ground * 1.1;
    light.position.set(wide * 1.6, wide * 3.4, wide * 1.3);
    light.intensity = 2.1;
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.bias = -0.0004;
    light.shadow.normalBias = wide * 0.004;
    Object.assign(light.shadow.camera, { left: -wide, right: wide, top: wide, bottom: -wide, near: wide * 0.3, far: wide * 8 });
    const place = () => {
      const zoom = pose.view === "near" ? subject.zoom : pose.view === "edge" ? subject.edge : 1, edge = pose.view === "edge";
      const f = pose.view === "near" ? subject.focus : [0, 0, 0];
      hold.scale.setScalar(zoom);
      hold.position.set(-f[0] * zoom, -f[1] * zoom, -f[2] * zoom);
      hold.rotation.y = edge && !subject.tilt ? Math.PI / 2 - (table.rotation.y || pose.yaw) : 0;
      tilt.rotation.x = edge && subject.tilt ? -EDGE_PITCH : 0;
    };
    pose.place.push(place);
    pose.table = table;
    place();
    return { dispose() { free(ground, ...parts); light.shadow.dispose?.(); } };
  };
}
function panels(pose) {
  const subject = SUBJECTS[pose.subject];
  pose.place = [];
  return ["Cutout plane", "Real mesh"].map((label, i) => {
    const object = new THREE.Group();
    object.add(subject.make[i]());
    return { label, object, note: subject.notes[i], frame: subject.frame, setup: scene(subject, pose) };
  });
}

const START = { subject: "rings", view: "edge", yaw: 0.5 }, VIEW = { wide: true, shadows: true, yaw: 0.5, pitch: EDGE_PITCH };
let pose = null;
const lesson = {
  id: "cutout-planes",
  title: "Cutout planes",
  intro: "Six-pack rings as a textured plane with the holes cut out, and as a real mesh. Both follow the same outline and bend.",
  look: "You start at ground level, nearly edge on. Compare the two whole, then zoomed in. Where does the plane give itself away, and how soon? Turn on the wireframe to see what the plane really is, and weigh the triangle counts. Then switch to the chain-link and step back to 10 m: which one holds up there? Edge on is measured from the starting angle, so drag after choosing it.",
  viewer: VIEW,
  spin: false,
  distances: [2, 5, 10],
  controls: [
    { key: "subject", label: "Subject", type: "choice", value: START.subject, options: [["rings", "Six-pack rings"], ["link", "Chain-link"]] },
    { key: "view", label: "View", type: "choice", value: START.view, options: [["whole", "Whole"], ["edge", "Edge on"], ["near", "Zoom 5×"]] },
  ],
  update(state, { key, viewer }) {
    Object.assign(pose, state);
    pose.yaw = pose.table.rotation.y;                         // a swapped-in panel is turned only when it is next drawn
    if (key === "subject") panels(pose).forEach((p, i) => viewer.replace(i, p));
    for (const place of pose.place) place();
  },
  panels: async () => { pose = { ...START }; return panels(pose); },
};

// Both whole, with the outline of the plane drawn around the cutout.
function thumbnail() {
  const list = panels({ ...START, view: "whole" }), frame = { reach: 0.092, rise: 0.02 };
  const plane = list[0].object.children[0], edges = new THREE.EdgesGeometry(plane.geometry, 80), ink = new THREE.LineBasicMaterial({ color: 0x3d6bff, toneMapped: false });
  plane.add(new THREE.LineSegments(edges, ink));
  const url = renderStill(list.map((p) => ({ ...p, frame })), { ...VIEW, pitch: 0.7, yaw: 0.75 });
  edges.dispose(); ink.dispose();
  return url;
}

let still = null;
export async function mount(stage) {
  still ??= thumbnail();
  mountCard(stage, still, lesson);
}
