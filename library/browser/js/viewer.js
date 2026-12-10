// The picture in 3D, in the peek and on the full page: one model you can turn, seen as it is, plain gray,
// gray with its triangles, or its triangles alone, on a grid, with its sizes on it if you want them, turning
// by itself if you want. Loaded only when there is a model to show, since three.js is big.
//
// What model to show is decided in js/models.js: a model a probe builds, or a borrowed test model.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { approach, isDark } from './util.js';

// The views, as where the camera is: turned round the model (yaw) and raised above it (pitch), in degrees.
// The model opens at the specs' hero angle (turn 20 toward +X, tilt 30, in the shared rules); a double
// click goes back there. A spec that stores its own hero angle isn't read yet.
const START = [20, 30];
const VIEWS = { Front: [0, 0], Side: [90, 0], Top: [0, 89.9], Lineup: [0, 35] };   // Lineup: the front, a little above

const GRAY = new THREE.MeshStandardMaterial({ color: 0x9c9c9c, roughness: .85, metalness: 0, flatShading: true,
  polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });   // pushed back a hair, so the wires sit on top
const HIDDEN = new THREE.MeshBasicMaterial({ visible: false });   // Wireframe: the faces aren't drawn, only their edges
const WIRE_ON_GRAY = new THREE.LineBasicMaterial({ color: 0x1a1a1a });
const WIRE_ALONE = new THREE.LineBasicMaterial();                 // in the page's ink, so it shows by day and by night
const WIRE_ON_PAINT = new THREE.LineBasicMaterial({ color: 0x111111, transparent: true, opacity: .5 });   // over the model's own paint, faint
const PLACE = new THREE.LineDashedMaterial({ transparent: true, opacity: .75, dashSize: 1, gapSize: 1 });   // a lineup's empty place, faint
const SHARED = new Set([GRAY, HIDDEN, WIRE_ON_GRAY, WIRE_ON_PAINT, WIRE_ALONE, PLACE]); // never freed with a model
const SPIN = 18;          // degrees a second, turning by itself

let renderer, scene, camera, loader, root, shadow, grid, sizeLines;
let host = null;          // the picture the model belongs in: the peek's or the full page's
let pinned = null;        // where the canvas is held for now instead: the picture flying between the two
let model = null;         // {key, meshes, box, triangles}
let wanted = null;        // the model last asked for, so a slow load can't land on another object
const loads = new Map();  // key → the loaded or built scene, as a promise, so each is loaded once

let surface = 'Textured';
let showSizes = false;
let showGrid = true;
let spinning = false;     // turning by itself
let dragging = null;      // where the pointer was, while turning by hand
let view = null;          // Front, Side or Top; null once turned by hand, or at the start
const aim = { yaw: START[0], pitch: START[1], zoom: 1 };    // where the camera is going
const at = { yaw: START[0], pitch: START[1], zoom: 1 };     // where it is
let lastTime = 0, running = false;
let labels = [];          // the size labels: {element, point}
let names = [];           // a lineup's names, beside its rows and under its columns: {element, point, kind}
let onChange = () => {};  // tells the page what to redraw: the triangle count, or 'turned' for the view button

function setUp() {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.domElement.className = 'viewer-canvas';
  scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  camera = new THREE.PerspectiveCamera(28, 1, .001, 100);
  loader = new GLTFLoader();
  root = new THREE.Group();
  scene.add(root);

  // The shadow on the ground, worked out from each model (see shadowOf)
  shadow = shadowGround();
  scene.add(shadow);

  inkColors();
  document.addEventListener('theme-changed', () => {
    inkColors();
    drawGrid();
    wake();
  });
  turnByHand(renderer.domElement);
  new ResizeObserver(fit).observe(renderer.domElement);
}

// The lines drawn in the page's own colors: dark by day, light by night.
function inkColors() {
  WIRE_ALONE.color.set(isDark() ? 0xe8e8e8 : 0x1a1a1a);
  PLACE.color.set(isDark() ? 0x8a8a8a : 0x8a8a8a);
}

// ---- Showing a model

// Puts the canvas in this picture and shows a model there (or nothing, for none). The model is a file's url,
// or one built here: {key, make}, where make() returns the model and key names it, so it is made only once.
// A source with `once` is never kept: {key, once, make} or {key, once, url}, built or loaded for each use and
// let go after it, for models seldom shown (the experiment's): one for a still is freed once drawn, one in the
// picture once another takes its place.
// "settings" can set the surface, the sizes, the grid, the turning and the view: {surface, sizes, grid, spin, view}.
export function show(viewport, source, changed, settings = {}) {
  if (!renderer) setUp();
  onChange = changed || (() => {});
  const key = typeof source === 'string' ? source : source?.key;
  // Another picture (the peek built again for the next object, or the full page) and another model: the old
  // one leaves before the canvas moves in. The canvas keeps its last frame wherever it goes, so it would
  // stand there, behind the clicked tile's still, until the new model is in (seen 2026-12-10: the air fryer's
  // model under the blender's name while the blender's code loaded). In the same picture the old model stays
  // until the new one takes its place, so a slider or a new version swaps without an empty frame between.
  if (viewport !== host && model && model.key !== key) letGoOfModel();
  host = viewport;
  if ('surface' in settings) surface = settings.surface;
  if ('sizes' in settings) showSizes = settings.sizes;
  if ('grid' in settings) showGrid = settings.grid;
  if ('spin' in settings) spinning = settings.spin;
  if ('outline' in settings) showOutline = settings.outline;
  if ('view' in settings) setView(settings.view);
  if (!pinned) {
    viewport.prepend(renderer.domElement);
    fit();   // sized to this picture now: moved between two pictures, the canvas may not be told it changed
  }
  labels.forEach(label => viewport.append(label.element));
  names.forEach(name => viewport.append(name.element));
  dots.forEach(dot => viewport.append(dot.element));
  wanted = key;
  if (!key) {
    clear();
    return;
  }
  if (model?.key === key) {
    redraw();
    return;
  }
  load(source).then(loaded => {
    if (wanted === key) place(key, loaded, source);
  }, () => {
    if (wanted === key) clear();
  });
}

// A model's scene, loaded from its file or built, once. A "fresh" one, built for a slider's step, and a "once"
// one are not kept.
const fromFile = url => new Promise((done, fail) => loader.load(url, gltf => done(gltf.scene), undefined, fail));
function load(source) {
  if (!renderer) setUp();
  if (source.fresh) return Promise.resolve().then(source.make);
  if (source.once) {
    return Promise.resolve().then(() => (source.url ? fromFile(source.url) : source.make())).catch(problem => {
      console.warn('The model could not be shown:', source.key, problem);
      throw problem;
    });
  }
  const key = typeof source === 'string' ? source : source.key;
  if (!loads.has(key)) {
    loads.set(key, (typeof source === 'string' ? fromFile(source) : Promise.resolve().then(source.make)).catch(problem => {
      console.warn('The model could not be shown:', key, problem);
      loads.delete(key);   // tried again next time
      throw problem;
    }));
  }
  return loads.get(key);
}

// A fresh or once model is let go of once another takes its place: its geometry, materials and textures are freed.
function letGo(old) {
  if (!old?.fresh && !old?.once) return;
  shadows.get(old.object)?.texture.dispose();
  shadows.delete(old.object);
  old.object.traverse(part => {
    part.geometry?.dispose();
    for (const material of [part.material, part.userData.material].flat()) {
      if (!material || SHARED.has(material)) continue;
      TEXTURE_SLOTS.forEach(slot => material[slot]?.dispose());
      material.dispose();
    }
  });
}

function clear() {
  letGoOfModel();
  drawGrid();
  onChange();
  if (renderer && host?.isConnected) renderer.clear();
}

// The model leaves the scene, and its last frame leaves the canvas, with nothing said to the page: the clicked
// tile's still stays in the picture until the next model is in.
function letGoOfModel() {
  root.clear();
  letGo(model);
  model = null;
  drawNames();
  drawOutline();
  drawSizes();
  renderer.clear();
}

// A new model: kept as loaded, with its wires ready for each part, and the camera fitted round
// it. Models in the same frame (one variant, as its sizes or state change) keep the camera where it was,
// moving back only to fit a bigger one, so a size changed in the Shape panel shows as the model growing.
function place(key, loaded, source = {}) {
  root.clear();
  if (model?.object !== loaded) letGo(model);
  root.add(loaded);
  const meshes = [];
  let triangles = 0, closure = 0;
  loaded.traverse(part => {
    if (!part.isMesh) return;
    const count = part.geometry.index ? part.geometry.index.count / 3 : part.geometry.attributes.position.count / 3;
    triangles += count;
    if (part.userData.closure) closure += count;   // a cap, cork, foil or wax counts apart (shared lists)
    part.userData.material ??= part.material;
    if (!part.userData.wire) {
      part.userData.wire = new THREE.LineSegments(new THREE.WireframeGeometry(part.geometry), WIRE_ON_GRAY);
      part.add(part.userData.wire);
    }
    meshes.push(part);
  });
  const box = new THREE.Box3().setFromObject(loaded);
  // While a point is dragged (js/outline.js) the camera holds still, so the point stays under the pointer
  const frame = source.frame && model?.frame === source.frame ? (holding ? model.frameBox.clone() : model.frameBox.clone().union(box)) : box;
  model = { key, object: loaded, fresh: !!source.fresh, once: !!source.once, frame: source.frame, frameBox: frame, meshes, box, triangles: Math.round(triangles), closure: Math.round(closure), lineup: !!source.lineup };
  lit = { pointed: null, chosen: lit.chosen, shownOn: lit.shownOn, marks: [] };   // root.clear() took the old marks; the chosen part stays, by name
  lightPart();
  drawNames();
  drawOutline();

  layShadow(shadow, loaded, box);
  redraw();
  fit();
}

// The surface, the sizes and the grid, as chosen (the owner's order, 2026-12-08): Textured, the model's own
// paint; Textured wire, its triangles drawn on the paint; Wire, the gray shape with its triangles; Wireframe,
// the triangles alone, see-through.
function redraw() {
  if (!model) return;
  const painted = surface === 'Textured' || surface === 'TexturedWire';
  for (const mesh of model.meshes) {
    mesh.material = painted ? mesh.userData.material : surface === 'Wireframe' ? HIDDEN : GRAY;
    // Its own paint pushed back a hair while the wires are on it, as the gray is, so they sit on top unbroken
    for (const material of [mesh.userData.material].flat()) {
      if (!material || material.polygonOffset === (surface === 'TexturedWire')) continue;
      Object.assign(material, surface === 'TexturedWire'
        ? { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }
        : { polygonOffset: false, polygonOffsetFactor: 0, polygonOffsetUnits: 0 });
    }
    mesh.userData.wire.visible = surface !== 'Textured';
    mesh.userData.wire.material = surface === 'Wireframe' ? WIRE_ALONE : surface === 'TexturedWire' ? WIRE_ON_PAINT : WIRE_ON_GRAY;
  }
  drawSizes();
  drawGrid();
  onChange();
  wake();
}

export const triangles = () => (model ? model.triangles : null);
export const closureTriangles = () => (model ? model.closure : 0);
// The pieces a triangle step moved into the texture: each leaves an empty marker with its name (userData.marker)
// Each as {name, part, on}. A moved piece keeps its own name (the shared lists' "Never goes"), and its marker's
// userData.on names the part it is printed over (the probes' next round, 2026-12-06): a click picks the piece
// and lights that part. Until a build gives `on`, a marker named for its part (a valve as its wheel) picks that.
export const markedParts = () => {
  const found = new Map();
  model?.object.traverse(piece => {
    if (!piece.userData.marker || piece.userData.part == null) return;
    const part = piece.userData.part, on = piece.userData.on ?? null, own = piece.name || part;
    // Its own name: the part's, unless that is only the part it is printed on (a valve's wheel), then the marker's
    const name = on != null && part !== on ? part : own === part ? part : own.endsWith(' ' + part) ? `${own.slice(0, -part.length - 1)} on ${part}` : own;
    found.set(name, { name, part, on });
  });
  return [...found.values()];
};

// Export (js/export.js): the model shown, one version, as a glTF binary file. A copy is written, with each
// part's own material (not the gray or wire the picture may show) and no wires, and the setting it was made
// at in the scene's extra data. The exporter is loaded the first time.
export const canExport = () => !!(model && !model.lineup && model.meshes.length);
export async function glbOf(setting, name) {
  if (!canExport()) return null;
  const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
  const copy = copyOf(model.object);
  copy.name ||= name;
  const stage = new THREE.Scene();
  stage.name = name;
  stage.userData = { setting };
  stage.add(copy);
  return new GLTFExporter().parseAsync(stage, { binary: true });
}

// What the info tells about the model shown: its triangles and vertices (as drawn: a flat-shaded model
// repeats a corner for each face), its parts (meshes), its materials, its textures' sizes, and its size in
// mm, width × height × depth.
const TEXTURE_SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap'];
export function stats() {
  if (!model) return null;
  let vertices = 0;
  const materials = new Set(), textures = new Map();
  for (const mesh of model.meshes) {
    vertices += mesh.geometry.attributes.position.count;
    for (const material of [mesh.userData.material].flat()) {
      if (!material) continue;
      materials.add(material);
      for (const slot of TEXTURE_SLOTS) {
        const image = material[slot]?.image;
        if (image?.width) textures.set(material[slot], [image.width, image.height]);
      }
    }
  }
  const size = model.box.getSize(new THREE.Vector3());
  return {
    triangles: model.triangles, vertices, parts: model.meshes.length, materials: materials.size,
    textures: [...textures.values()], size: [size.x, size.y, size.z].map(n => Math.round(n * 1000)),
  };
}

// The model's textures, for the Texture tab: each one once, with the slots it fills ('map', 'normalMap'...)
// and its image, to draw small. A texture used by several parts is listed once.
export function texturesOf() {
  if (!model || model.lineup) return [];
  const found = new Map();
  for (const mesh of model.meshes) {
    for (const material of [mesh.userData.material].flat()) {
      for (const slot of TEXTURE_SLOTS) {
        const texture = material?.[slot], image = texture?.image;
        if (!image?.width) continue;
        if (!found.has(texture)) found.set(texture, { slots: new Set(), image, width: image.width, height: image.height });
        found.get(texture).slots.add(slot);
      }
    }
  }
  return [...found.values()].map(each => ({ ...each, slots: [...each.slots] }));
}

// The grid's square, in mm, while it shows: the info names it, so the grid reads as a scale.
export const gridSquare = () => (grid ? grid.userData.square : null);

// While the picture flies between the peek and the full page, the canvas rides in the flying picture, so the
// model grows or shrinks with it. It keeps the pixels it had when it left, stretched to the flying picture by
// the page, and is drawn again each frame for that picture's shape (see fit). Then it goes back to its
// picture, where it is resized, once.
export function pin(element) {
  if (!renderer || !model || !host?.isConnected) return false;
  pinned = element;
  element.prepend(renderer.domElement);
  return true;
}

export function unpin() {
  if (!pinned) return;
  pinned = null;
  if (host?.isConnected) host.prepend(renderer.domElement);
  fit();
}

export function setSurface(name) {
  surface = name;
  redraw();
}

export function setSizes(on) {
  showSizes = on;
  redraw();
}

export function setGrid(on) {
  showGrid = on;
  redraw();
}

// Turning by itself, slowly, round and round. A drag pauses it; a view chosen stops it (in js/picture.js).
export function setSpin(on) {
  spinning = on;
  wake();
}

// A view was chosen (null for the start): the camera glides there.
export function setView(name) {
  view = name;
  [aim.yaw, aim.pitch] = VIEWS[name] || START;
  aim.zoom = 1;
  // Turn the short way round
  at.yaw = aim.yaw + ((((at.yaw - aim.yaw) % 360) + 540) % 360 - 180);
  wake();
}



// ---- The sizes: width, height and depth, as lines beside the box round the model, each with its length
// in mm. They follow the camera: width and depth along the two bottom edges nearest it (top edges, from
// below), height up the corner
// that is furthest right on the screen, so no line crosses the model.

function drawSizes() {
  sizeLines?.removeFromParent();
  sizeLines = null;
  labels.forEach(label => label.element.remove());
  labels = [];
  if (!model || !showSizes || model.lineup) return;   // a lineup's box would measure the lineup, not a model

  const material = new THREE.LineBasicMaterial({ color: 0xd8d8d8, depthTest: false, transparent: true, opacity: .8 });
  sizeLines = new THREE.Group();
  scene.add(sizeLines);
  const size = model.box.getSize(new THREE.Vector3());
  for (const [axis, length] of [['x', size.x], ['y', size.y], ['z', size.z]]) {
    const drawn = new THREE.LineSegments(new THREE.BufferGeometry(), material);
    drawn.renderOrder = 1;
    sizeLines.add(drawn);
    const element = document.createElement('span');
    element.className = 'size-label';
    element.textContent = Math.round(length * 1000) + ' mm';
    host.append(element);
    labels.push({ axis, element, line: drawn });
  }
}

// Each frame: where the lines go for this camera, and where their labels go on the screen. A line seen
// end-on, like the depth from the front, is hidden with its label: it would only be a stub.
function sizesOnScreen() {
  if (!labels.length) return;
  const { min, max } = model.box;
  const center = model.box.getCenter(new THREE.Vector3());
  const gap = Math.max(max.x - min.x, max.y - min.y, max.z - min.z) * .08;   // the lines stand a little off the model
  const tick = gap * .4;
  const { clientWidth: width, clientHeight: height } = renderer.domElement;
  const onScreen = point => { const p = point.clone().project(camera); return new THREE.Vector2((p.x + 1) / 2 * width, (1 - p.y) / 2 * height); };

  // The bottom corner nearest the camera, and which way is out from the model there.
  const sx = camera.position.x >= center.x ? 1 : -1, sz = camera.position.z >= center.z ? 1 : -1;
  const nearX = sx > 0 ? max.x : min.x, nearZ = sz > 0 ? max.z : min.z;
  const floor = camera.position.y >= center.y ? min.y : max.y;   // seen from below, along the top edges instead
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ends = {
    x: [V(min.x, floor, nearZ + sz * gap), V(max.x, floor, nearZ + sz * gap), V(0, 0, sz)],
    z: [V(nearX + sx * gap, floor, min.z), V(nearX + sx * gap, floor, max.z), V(sx, 0, 0)],
  };
  // The height goes up the corner furthest right on the screen, or furthest left if there it would run
  // into the depth or the width.
  const corners = [[min.x, min.z], [min.x, max.z], [max.x, min.z], [max.x, max.z]];
  const screenX = ([x, z]) => onScreen(V(x, min.y, z)).x;
  const heightAt = ([x, z]) => {
    const out = V(Math.sign(x - center.x), 0, Math.sign(z - center.z)).normalize();
    return [V(x, min.y, z).addScaledVector(out, gap), V(x, max.y, z).addScaledVector(out, gap), out];
  };
  const right = heightAt(corners.reduce((best, corner) => (screenX(corner) > screenX(best) ? corner : best)));
  const left = heightAt(corners.reduce((best, corner) => (screenX(corner) < screenX(best) ? corner : best)));
  const clear = height => ['x', 'z'].every(axis => apart(onScreen(height[0]), onScreen(height[1]), onScreen(ends[axis][0]), onScreen(ends[axis][1])) > 40);
  ends.y = clear(right) || !clear(left) ? right : left;
  for (const label of labels) {
    const [from, to, across] = ends[label.axis];
    const points = [from, to];
    for (const end of [from, to]) points.push(end.clone().addScaledVector(across, -tick), end.clone().addScaledVector(across, tick));   // a short tick at each end
    label.line.geometry.setFromPoints(points);
    const seen = onScreen(from).distanceTo(onScreen(to)) > 30;
    label.line.visible = seen;
    label.element.hidden = !seen;
    const at = onScreen(from.clone().lerp(to, .5).addScaledVector(across, gap * .9));
    label.element.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(${label.axis === 'y' ? '0' : '-50%'}, -50%)`;
  }
}


// ---- The grid: squares on the ground under the model, fading out toward the edges. A square is a round
// size in mm (1, 2 or 5 times a power of ten), about an eighth of the model's footprint, so the grid reads as
// a scale. It follows the frame, not each model in it, so it holds still while a slider changes the size.

function drawGrid() {
  if (grid) {
    grid.removeFromParent();
    grid.geometry.dispose();
    grid.material.dispose();
    grid = null;
  }
  if (!model || !showGrid) return;
  const frame = model.frameBox, size = frame.getSize(new THREE.Vector3());
  const footprint = Math.max(size.x, size.z, size.y * .4);
  const wanted = footprint * 1000 / 8;
  const power = 10 ** Math.floor(Math.log10(wanted));
  const squareMm = [1, 2, 5, 10].map(step => step * power).find(step => step >= wanted * .999);
  const square = squareMm / 1000;
  const reach = Math.ceil(footprint * 1.6 / square) * square;    // half the grid's width
  const center = frame.getCenter(new THREE.Vector3());
  const cx = Math.round(center.x / square) * square, cz = Math.round(center.z / square) * square;

  // Each line is cut at every square, so it can fade along its length: a point's color carries how strong it is.
  const [r, g, b] = isDark() ? [1, 1, 1] : [0, 0, 0];
  const strength = isDark() ? .2 : .16;
  const points = [], colors = [];
  const fade = (x, z) => strength * Math.max(0, 1 - Math.hypot(x, z) / reach) ** 1.4;
  const steps = Math.round(reach / square);
  for (let i = -steps; i <= steps; i++) {
    for (let j = -steps; j < steps; j++) {
      for (const [x0, z0, x1, z1] of [[i, j, i, j + 1], [j, i, j + 1, i]]) {
        const a = fade(x0 * square, z0 * square), b2 = fade(x1 * square, z1 * square);
        if (!a && !b2) continue;
        points.push(cx + x0 * square, 0, cz + z0 * square, cx + x1 * square, 0, cz + z1 * square);
        colors.push(r, g, b, a, r, g, b, b2);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  grid = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  grid.position.y = model.box.min.y + .0001;
  grid.renderOrder = -1;   // under the shadow
  grid.userData.square = squareMm;
  scene.add(grid);
}


// ---- All versions at once: every version that has a model, laid out on the ground, a row for each variant
// (from front to back) and a column for each damage (from left to right), all at once, to turn and compare.
// Each stands on its own spot, far enough from the next that none touch. It is shown like any model: the
// surfaces, the grid and the turning all work on it. Pointing at one names it; a click picks it (js/picture.js).

// "entries": [{version, source, names}], in the order to lay out, every version the spec allows. Each source
// is loaded as for one model, and copied, since the same model may be in the picture too. A version with no
// model (no source, or one that doesn't load) keeps its place, as a faint dashed outline on the ground, so the
// grid shows what is still to build (the owner's pick 9c, 2026-12-06); it can't be picked.
export function lineupOf(entries) {
  const keyOf = ({ source, version }) => (!source ? `empty ${version.variant}-${version.damage}` : typeof source === 'string' ? source : source.key);
  return {
    key: 'lineup:' + entries.map(keyOf).join('|'),
    lineup: true,
    make: async () => {
      const loaded = await Promise.all(entries.map(each => (each.source ? load(each.source).then(copyOf, () => null) : null)));
      const placed = entries.map((each, i) => ({ ...each, copy: loaded[i] })).filter(each => each.copy);
      const empty = entries.filter((each, i) => !loaded[i]);
      const boxes = placed.map(each => new THREE.Box3().setFromObject(each.copy));
      const widest = Math.max(...boxes.map(box => box.max.x - box.min.x), .01);
      const deepest = Math.max(...boxes.map(box => box.max.z - box.min.z), .01);
      const tallest = Math.max(...boxes.map(box => box.max.y - box.min.y), .01);
      const columns = [...new Set(entries.map(each => each.version.damage))].sort((a, b) => a - b);
      const rows = [...new Set(entries.map(each => each.version.variant))].sort((a, b) => a - b);
      // Seen from a little above, a row stands far enough behind the one in front to clear its tallest model.
      // The first variant stands at the back, so the rows read top to bottom in the list's order.
      const across = widest * 1.6, back = Math.max(deepest * 2, tallest * 1.5);
      const xOf = column => (columns.indexOf(column) - (columns.length - 1) / 2) * across;
      const zOf = row => (rows.indexOf(row) - (rows.length - 1) / 2) * back;
      const group = new THREE.Group();
      placed.forEach((each, i) => {
        const box = boxes[i], center = box.getCenter(new THREE.Vector3());
        each.copy.position.add(new THREE.Vector3(xOf(each.version.damage) - center.x, -box.min.y, zOf(each.version.variant) - center.z));   // from wherever it stood
        each.copy.userData.version = each.version;
        group.add(each.copy);
      });
      // The empty places: a dashed outline of the widest and deepest model's footprint, on the ground
      const half = [widest * .45, deepest * .45], dash = Math.max(widest, deepest) / 14;
      for (const each of empty) {
        const [w, d] = half, x = xOf(each.version.damage), z = zOf(each.version.variant);
        const outline = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[-w, -d], [w, -d], [w, d], [-w, d]].map(([dx, dz]) => new THREE.Vector3(x + dx, .001, z + dz))), PLACE);
        outline.computeLineDistances();
        outline.userData.place = true;
        group.add(outline);
      }
      PLACE.dashSize = PLACE.gapSize = dash;
      // The names: each damage under its column, at the front; each variant beside its row, on the left
      const nameOf = (kind, index) => entries.find(each => each.version[kind] === index)?.names?.[kind] ?? '';
      const front = zOf(rows.at(-1)) + deepest * .5 + back * .25, left = xOf(columns[0]) - widest * .5 - across * .15;
      group.userData.names = [
        ...columns.map(column => ({ kind: 'column', text: nameOf('damage', column), point: [xOf(column), 0, front] })),
        ...rows.map(row => ({ kind: 'row', text: nameOf('variant', row), point: [left, 0, zOf(row)] })),
      ];
      return group;
    },
  };
}

// The lineup's names on the picture, placed each frame where their points are on the screen.
function drawNames() {
  names.forEach(name => name.element.remove());
  names = [];
  if (!model?.lineup || !host) return;
  for (const { kind, text, point } of model.object.userData.names || []) {
    const element = document.createElement('span');
    element.className = `lineup-name lineup-${kind}`;
    element.textContent = text;
    host.append(element);
    names.push({ element, kind, point: new THREE.Vector3(...point) });
  }
}

function namesOnScreen() {
  if (!names.length) return;
  const { clientWidth: width, clientHeight: height } = renderer.domElement;
  const screen = names.map(name => {
    const p = name.point.clone().project(camera);
    return [(p.x + 1) / 2 * width, (1 - p.y) / 2 * height];
  });
  // A column's name wraps within its column, so long damage names beside narrow models don't run together
  const columns = screen.filter((_, i) => names[i].kind === 'column').map(([x]) => x);
  const room = columns.length > 1 ? Math.min(...columns.slice(1).map((x, i) => Math.abs(x - columns[i]))) * .92 : Infinity;
  for (const [i, name] of names.entries()) {
    const [x, y] = screen[i];
    if (name.kind === 'column') name.element.style.maxWidth = room === Infinity ? '' : `${Math.max(room, 40).toFixed(0)}px`;
    name.element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) ${name.kind === 'row' ? 'translate(-100%, -50%)' : 'translate(-50%, 0)'}`;
  }
}

// A copy of a loaded model, drawn as it was loaded. Its wires are left behind (they are made again for the
// copy), and so is what three.js would copy of its notes, which can't be copied: the original's own material
// is given back to each part.
function copyOf(original) {
  const wires = [];
  original.traverse(part => { if (part.userData.wire) wires.push([part, part.userData.wire]); });
  wires.forEach(([, wire]) => wire.removeFromParent());
  const parts = [], notes = [];
  original.traverse(part => {
    parts.push(part);
    notes.push(part.userData);
    part.userData = {};
  });
  const copy = original.clone();
  parts.forEach((part, i) => { part.userData = notes[i]; });
  wires.forEach(([part, wire]) => part.add(wire));
  let i = 0;
  copy.traverse(part => {
    const from = parts[i++];
    if (part.isMesh) part.material = from.userData.material ?? from.material;
  });
  return copy;
}

// The version under the pointer, in a lineup: the nearest model the pointer is over, or null.
const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
function meshAt(e) {
  const box = renderer.domElement.getBoundingClientRect();
  pointer.set((e.clientX - box.left) / box.width * 2 - 1, -(e.clientY - box.top) / box.height * 2 + 1);
  ray.setFromCamera(pointer, camera);
  return ray.intersectObjects(model.meshes, false)[0]?.object ?? null;
}
function versionAt(e) {
  if (!model?.lineup) return null;
  let part = meshAt(e);
  while (part && !part.userData.version) part = part.parent;
  return part?.userData.version ?? null;
}


// ---- Parts: each piece of a model carries its spec's name in userData.part (map part 3, Named parts;
// the probes since 2026-12-06). Pointing at one lights it, all its meshes, and names it by the pointer; a
// click picks it (js/picture.js), and the part picked stays lit until another is picked or none.

const partOf = mesh => {
  for (let part = mesh; part && part !== root; part = part.parent) if (part.userData.part != null) return part.userData.part;
  return null;
};
function partAt(e) {
  if (!model || model.lineup) return null;
  const mesh = meshAt(e);
  return mesh ? partOf(mesh) : null;
}

// Lit parts are drawn over again, in the page's ink, faint: a copy of each mesh's shape in the root, beside
// the model, so the model itself (and an export of it) is never touched.
let lit = { pointed: null, chosen: null, shownOn: null, marks: [] };
// The tint that lights a part goes against its surface, not the page: dark over a light piece (a white fridge),
// light over a dark one (a black tire), so it shows by day and by night alike
const litMaterial = shade => new THREE.MeshBasicMaterial({ color: shade, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
const LIT = { dark: litMaterial(0x000000), light: litMaterial(0xffffff) };
function lightPart() {
  lit.marks.forEach(mark => mark.removeFromParent());
  lit.marks = [];
  const name = lit.pointed ?? lit.shownOn ?? lit.chosen;
  if (!model || model.lineup || name == null) return wake();
  LIT.dark.opacity = lit.pointed != null ? .3 : .2;
  LIT.light.opacity = lit.pointed != null ? .4 : .28;
  model.object.updateMatrixWorld(true);
  for (const mesh of model.meshes) {
    if (partOf(mesh) !== name) continue;
    const mark = new THREE.Mesh(mesh.geometry, lightnessOf(mesh) > .45 ? LIT.dark : LIT.light);
    mark.matrixAutoUpdate = false;
    mark.matrix.copy(mesh.matrixWorld);
    mark.renderOrder = 2;
    root.add(mark);
    lit.marks.push(mark);
  }
  wake();
}

// How light a piece looks, 0 to 1: its material's color, times its color texture's average where it has one
const averages = new WeakMap();
function lightnessOf(mesh) {
  const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  if (!material?.color) return .5;
  let { r, g, b } = material.color;
  const image = material.map?.image;
  if (image && (image.width || image.videoWidth)) {
    if (!averages.has(image)) {
      let average = [1, 1, 1];
      try {
        const canvas = Object.assign(document.createElement('canvas'), { width: 8, height: 8 });
        const context = canvas.getContext('2d', { willReadFrequently: true });
        context.drawImage(image, 0, 0, 8, 8);
        const data = context.getImageData(0, 0, 8, 8).data, sum = [0, 0, 0];
        for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += data[i + c] / 255;
        average = sum.map(value => value / 64);
      } catch {}
      averages.set(image, average);
    }
    const [ar, ag, ab] = averages.get(image);
    r *= ar; g *= ag; b *= ab;
  }
  return .2126 * r + .7152 * g + .0722 * b;
}

// The part picked, lit faintly while nothing is pointed at; null for none.
// A part chosen, and lit; or a piece moved into the texture, chosen by its own name and lit on the part it is
// printed over (shownOn: its marker's userData.on)
export function choosePart(name, shownOn = null) {
  lit.chosen = name ?? null;
  lit.shownOn = name == null ? null : shownOn;
  lightPart();
}
export const chosenPart = () => lit.chosen;
export const partNames = () => (model && !model.lineup ? model.object.userData.parts || [] : []);

// The part's name, by the pointer
let partName = null;
function namePart(name, e) {
  if (!host) return;
  if (!partName) {
    partName = document.createElement('span');
    partName.className = 'part-name';
  }
  if (partName.parentElement !== host) host.append(partName);
  partName.hidden = name == null;
  if (name == null) return;
  partName.textContent = name.charAt(0).toUpperCase() + name.slice(1);
  const box = host.getBoundingClientRect();
  partName.style.transform = `translate(${(e.clientX - box.left + 14).toFixed(0)}px, ${(e.clientY - box.top + 16).toFixed(0)}px)`;
}


// How far apart two lines are on the screen, in px: 0 if they cross.
function apart(a, b, c, d) {
  const side = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  if (side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b)) return 0;
  const toLine = (p, q, r) => {
    const along = q.clone().sub(p), t = Math.max(0, Math.min(1, r.clone().sub(p).dot(along) / Math.max(1e-9, along.lengthSq())));
    return p.clone().addScaledVector(along, t).distanceTo(r);
  };
  return Math.min(toLine(a, b, c), toLine(a, b, d), toLine(c, d, a), toLine(c, d, b));
}


// ---- Outline points (the outline tools, js/outline.js; map part 6, outline editing, proposed): each point a
// drag may move, as the probe's build marks it in userData.points, drawn as a small dot over the model and
// kept on its point as the camera turns. A dot keeps its element while the model is built again, so a drag
// holds on to it. The dragging itself is the page's (js/outline.js).

let showOutline = false;
const dots = new Map();   // point id → {element, point}

// Holds the camera where it is while a point is dragged; let go, it moves back to fit the model if it grew
let holding = false;
export function holdFrame(on) {
  holding = on;
  if (!on && model) {
    model.frameBox.union(model.box);
    wake();
  }
}

export function setOutline(on) {
  showOutline = on;
  drawOutline();
  wake();
}
export const outlinePoints = () => (model && !model.lineup ? model.object.userData.points || [] : []);
export const outlineDot = id => dots.get(id)?.element ?? null;

function drawOutline() {
  const points = showOutline && host ? outlinePoints() : [];
  const wanted = new Set(points.map(point => point.id));
  for (const [id, dot] of dots) {
    if (wanted.has(id)) continue;
    dot.element.remove();
    dots.delete(id);
  }
  for (const point of points) {
    let dot = dots.get(point.id);
    if (!dot) {
      const element = document.createElement('button');
      element.type = 'button';
      element.className = 'outline-point';
      element.dataset.point = point.id;
      element.setAttribute('aria-label', point.id);
      dots.set(point.id, dot = { element });
    }
    dot.point = point;
    dot.element.classList.toggle('curve', !!point.curve);
    if (dot.element.parentElement !== host) host.append(dot.element);
  }
  document.dispatchEvent(new Event('outline-drawn'));
}

// A ring's point is its front one (+Z). It is shown instead where the ring meets the model's right edge on
// the picture, so a ring made wider moves its dot sideways, as a drag would expect, rather than toward the
// camera. Its moves turn the same way: their reach out from the middle goes toward that edge.
const right = new THREE.Vector3();
function edgeTurn() {
  right.setFromMatrixColumn(camera.matrixWorld, 0).setY(0);
  if (right.lengthSq() < 1e-9) right.set(1, 0, 0);
  return right.normalize();
}
export function shownAt(point) {
  if (point.kind !== 'ring') return point.at;
  const [x, y, z] = point.at, reach = Math.hypot(x, z), turn = edgeTurn();
  return [reach * turn.x, y, reach * turn.z];
}
export function shownMove(point, move) {
  if (point.kind !== 'ring') return move;
  const [x, , z] = point.at, reach = Math.hypot(x, z) || 1, turn = edgeTurn();
  const out = (move[0] * x + move[2] * z) / reach;
  return [out * turn.x, move[1], out * turn.z];
}

// Where a point of the model is on the picture, in px from its top left: "at" in metres, in the model's space
const spot = new THREE.Vector3();
export function screenOf(at) {
  if (!model || !renderer) return null;
  model.object.updateMatrixWorld();
  spot.set(...at).applyMatrix4(model.object.matrixWorld).project(camera);
  const { clientWidth: width, clientHeight: height } = renderer.domElement;
  return { x: (spot.x + 1) / 2 * width, y: (1 - spot.y) / 2 * height, behind: spot.z > 1 };
}

function dotsOnScreen() {
  for (const { element, point } of dots.values()) {
    const at = screenOf(shownAt(point));
    if (!at) continue;
    element.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -50%)`;
  }
}


// ---- Turning it by hand: drag to turn, wheel or pinch to come closer

// By touch (2026-12-07, the owner's ask): two fingers pinch it closer or further, and a double tap takes it back
// to the start, as a double click does. A single tap waits a moment to be sure it isn't the first of two before
// it picks a part.
const DOUBLE_TAP = 280;   // ms between the two taps

function turnByHand(canvas) {
  let pressedAt = null, pointedAt = null;
  const fingers = new Map();   // the pointers down on it: id → {x, y}
  let pinch = null;            // two fingers down: {apart, zoom} as they started
  let lastTap = null, tapTimer = 0;
  const apart = () => { const [a, b] = fingers.values(); return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  canvas.addEventListener('pointerdown', e => {
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { canvas.setPointerCapture(e.pointerId); } catch {}   // a pointer that is already gone
    if (fingers.size === 2) {   // a pinch: no turning, and no tap
      pinch = { apart: apart(), zoom: aim.zoom };
      dragging = pressedAt = null;
      return;
    }
    if (fingers.size > 2) return;
    dragging = { x: e.clientX, y: e.clientY };
    pressedAt = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointermove', e => {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch) {
      if (fingers.size < 2) return;
      aim.zoom = Math.max(.35, Math.min(2.5, pinch.zoom * pinch.apart / apart()));   // apart is closer
      if (view) {
        view = null;
        onChange('turned');
      }
      wake();
      return;
    }
    if (!dragging) {
      // In a lineup, pointing at a version names it
      const version = versionAt(e);
      if (version !== pointedAt) {
        pointedAt = version;
        canvas.classList.toggle('over-version', !!version);
        onChange('pointed', version);
      }
      // On one model, pointing at a part lights it and names it
      const part = partAt(e);
      if (part !== lit.pointed) {
        lit.pointed = part;
        canvas.classList.toggle('over-part', part != null);
        lightPart();
      }
      namePart(part, e);
      return;
    }
    if (lit.pointed != null) {   // turning: no part is pointed at
      lit.pointed = null;
      canvas.classList.remove('over-part');
      lightPart();
      namePart(null);
    }
    aim.yaw -= (e.clientX - dragging.x) * .4;
    aim.pitch = Math.max(-89.9, Math.min(89.9, aim.pitch + (e.clientY - dragging.y) * .4));
    dragging = { x: e.clientX, y: e.clientY };
    if (view) {
      view = null;
      onChange('turned');
    }
    wake();
  });
  // A finger lifted from a pinch: the one left turns it from where it is, without a jump
  const lift = e => {
    fingers.delete(e.pointerId);
    if (!pinch) return false;
    if (fingers.size < 2) {
      pinch = null;
      const [left] = fingers.values();
      dragging = left ? { ...left } : null;
    }
    return true;
  };
  const stop = e => {
    if (!lift(e)) dragging = null;
  };
  canvas.addEventListener('pointerup', e => {
    if (lift(e)) return;
    // A click that didn't turn it, on a version in a lineup, picks that version
    const still = pressedAt && Math.hypot(e.clientX - pressedAt.x, e.clientY - pressedAt.y) < (e.pointerType === 'touch' ? 10 : 4);
    pressedAt = null;
    dragging = null;
    if (!still) return;
    const tapped = () => {
      const version = versionAt(e);
      if (version) onChange('picked', version);
      // A click that didn't turn it, on one model: the part under it, or none
      else if (model && !model.lineup) {
        const part = partAt(e);
        if (part != null || lit.chosen != null) onChange('part', part);
      }
    };
    if (e.pointerType !== 'touch') return tapped();
    // By touch, a second tap soon after, near the first, goes back to the start
    const now = e.timeStamp, place = { x: e.clientX, y: e.clientY };
    if (lastTap && now - lastTap.time < DOUBLE_TAP && Math.hypot(place.x - lastTap.x, place.y - lastTap.y) < 40) {
      clearTimeout(tapTimer);
      lastTap = null;
      setView(null);
      onChange('turned');
      return;
    }
    lastTap = { time: now, ...place };
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => { lastTap = null; if (canvas.isConnected) tapped(); }, DOUBLE_TAP);
  });
  canvas.addEventListener('pointerleave', () => {
    if (pointedAt) onChange('pointed', null);
    pointedAt = null;
    canvas.classList.remove('over-version', 'over-part');
    if (lit.pointed != null) {
      lit.pointed = null;
      lightPart();
    }
    namePart(null);
  });
  canvas.addEventListener('pointercancel', stop);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    aim.zoom = Math.max(.35, Math.min(2.5, aim.zoom * Math.exp(e.deltaY * .0015)));
    wake();
  }, { passive: false });
  canvas.addEventListener('dblclick', e => {
    if (e.sourceCapabilities?.firesTouchEvents) return;   // a double tap: done above, on its second tap
    setView(null);
    onChange('turned');
  });
}


// ---- The shadow on the ground (picked 2026-12-06 from mockups/shadows.html: "contact, soft")
// Worked out from the model, not painted on: seen from straight above, each part darkens the ground as much
// as it is near it (fully where it touches, not at all from 40% of its height up), the darkest kept where
// parts overlap. Softened, it is laid on the ground under the model: legs leave soft spots, a sack a pad.
// Made once per model, the first time it is shown or drawn as a still, and kept for it.

const SHADOW_PX = 512;       // the shadow's picture, square
const SHADOW_SOFT = 14;      // px of softening, in that picture
const SHADOW_DARK = .7;      // at its darkest, where the model touches
const NEAR_GROUND = new THREE.ShaderMaterial({
  uniforms: { ground: { value: 0 }, reach: { value: 1 } },
  vertexShader: 'uniform float ground; varying float above; void main() { vec4 at = modelMatrix * vec4(position, 1.0); above = at.y - ground; gl_Position = projectionMatrix * viewMatrix * at; }',
  fragmentShader: 'uniform float reach; varying float above; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, clamp(1.0 - above / reach, 0.0, 1.0)); }',
  side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true,
  blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendEquationAlpha: THREE.MaxEquation,
});
let shadowTarget = null;
const shadows = new WeakMap();   // model → its shadow, {texture, span}: kept apart from userData, which a copy would copy

const shadowGround = () => new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: SHADOW_DARK }));

// Puts a model's shadow on a ground, centred under it.
function layShadow(ground, loaded, box) {
  const made = shadowOf(loaded, box);
  if (ground.material.map !== made.texture) {
    ground.material.map = made.texture;
    ground.material.needsUpdate = true;
  }
  ground.scale.set(made.span, 1, made.span);
  ground.position.set((box.min.x + box.max.x) / 2, box.min.y + .0002, (box.min.z + box.max.z) / 2);
}

function shadowOf(loaded, box) {
  if (shadows.has(loaded)) return shadows.get(loaded);
  const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
  const span = Math.max(size.x, size.z, .01) * 1.6;
  const above = new THREE.OrthographicCamera(-span / 2, span / 2, span / 2, -span / 2, .001, size.y + 1);
  above.up.set(0, 0, -1);   // the picture's top is the far side (−z), as the ground's texture lays it
  above.position.set(center.x, box.max.y + .5, center.z);
  above.lookAt(center.x, box.min.y, center.z);
  NEAR_GROUND.uniforms.ground.value = box.min.y;
  NEAR_GROUND.uniforms.reach.value = Math.max(.04, size.y * .4);

  // Drawn alone, faces only: lines (wires, a lineup's empty places) are hidden for the moment
  const parent = loaded.parent, hidden = [];
  loaded.traverse(part => { if ((part.isLine || part.isPoints) && part.visible) { part.visible = false; hidden.push(part); } });
  const alone = new THREE.Scene();
  alone.overrideMaterial = NEAR_GROUND;
  alone.add(loaded);
  shadowTarget ??= new THREE.WebGLRenderTarget(SHADOW_PX, SHADOW_PX);
  const clearColor = renderer.getClearColor(new THREE.Color()), clearAlpha = renderer.getClearAlpha();
  renderer.setRenderTarget(shadowTarget);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(alone, above);
  renderer.setRenderTarget(null);
  renderer.setClearColor(clearColor, clearAlpha);
  if (parent) parent.add(loaded);
  else alone.remove(loaded);
  hidden.forEach(part => { part.visible = true; });

  // Read back (bottom row first), softened on a canvas
  const pixels = new Uint8Array(SHADOW_PX * SHADOW_PX * 4), row = SHADOW_PX * 4;
  renderer.readRenderTargetPixels(shadowTarget, 0, 0, SHADOW_PX, SHADOW_PX, pixels);
  const sharp = document.createElement('canvas');
  sharp.width = sharp.height = SHADOW_PX;
  const image = sharp.getContext('2d').createImageData(SHADOW_PX, SHADOW_PX);
  for (let y = 0; y < SHADOW_PX; y++) image.data.set(pixels.subarray((SHADOW_PX - 1 - y) * row, (SHADOW_PX - y) * row), y * row);
  sharp.getContext('2d').putImageData(image, 0, 0);
  const soft = document.createElement('canvas');
  soft.width = soft.height = SHADOW_PX;
  const brush = soft.getContext('2d');
  brush.filter = `blur(${SHADOW_SOFT}px)`;
  brush.drawImage(sharp, 0, 0);
  const made = { texture: new THREE.CanvasTexture(soft), span };
  shadows.set(loaded, made);
  return made;
}


// ---- Stills: a picture of a model for a tile, made on the fly. Drawn by a second, small renderer, so the
// picture's own canvas is never touched. Always textured, at the start angle (the hero angle), on a
// see-through ground. The same picture, as WebP, is what a saved thumbnail is (js/thumbnails.js).

let still = null;
const stills = new Map();   // key → the picture, as a promise of a data url
const STILL_SIZE = 512;     // px: sharp on a Large tile (about 260 px wide) on a 2× screen

export function stillOf(source, type = 'image/png') {
  const key = (typeof source === 'string' ? source : source.key) + ' ' + type;
  if (!stills.has(key)) {
    stills.set(key, load(source).then(loaded => {
      const picture = drawStill(loaded, type);
      if (source.once) letGo({ object: loaded, once: true });   // built for this picture alone
      return picture;
    }, () => null));
  }
  return stills.get(key);
}

function drawStill(loaded, type) {
  if (!still) {
    const drawer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    drawer.toneMapping = THREE.NeutralToneMapping;
    drawer.setSize(STILL_SIZE, STILL_SIZE, false);
    const stage = new THREE.Scene();
    stage.environment = new THREE.PMREMGenerator(drawer).fromScene(new RoomEnvironment(), .04).texture;
    const ground = shadowGround();
    stage.add(ground);
    still = { drawer, stage, ground, camera: new THREE.PerspectiveCamera(28, 1, .001, 100) };
  }
  // The model may be in the picture now: it is borrowed for a moment, as it is, then put back.
  const parent = loaded.parent, meshes = [];
  loaded.traverse(part => { if (part.isMesh) meshes.push(part); });
  const was = meshes.map(mesh => [mesh.material, mesh.userData.wire?.visible]);
  meshes.forEach(mesh => {
    mesh.material = mesh.userData.material ?? mesh.material;
    if (mesh.userData.wire) mesh.userData.wire.visible = false;
  });
  still.stage.add(loaded);

  const box = new THREE.Box3().setFromObject(loaded);
  layShadow(still.ground, loaded, box);
  aimAt(still.camera, box, START[0], START[1], .9, 1);   // a little closer than the picture: a tile has no tools to keep clear of
  still.drawer.render(still.stage, still.camera);
  const picture = still.drawer.domElement.toDataURL(type, .9);

  if (parent) parent.add(loaded);
  else still.stage.remove(loaded);
  meshes.forEach((mesh, i) => {
    mesh.material = was[i][0];
    if (mesh.userData.wire) mesh.userData.wire.visible = was[i][1];
  });
  return picture;
}

// Puts a camera where it sees the whole box, from yaw and pitch in degrees, whatever way the model is turned.
function aimAt(eye, box, yawDegrees, pitchDegrees, zoom, room) {
  const center = box.getCenter(new THREE.Vector3());
  const radius = box.getBoundingSphere(new THREE.Sphere()).radius * room;
  const fov = THREE.MathUtils.degToRad(eye.fov) / 2;
  const distance = radius / Math.sin(Math.min(fov, Math.atan(Math.tan(fov) * eye.aspect))) * 1.1 * zoom;
  const yaw = THREE.MathUtils.degToRad(yawDegrees), pitch = THREE.MathUtils.degToRad(pitchDegrees);
  eye.position.set(
    center.x + distance * Math.cos(pitch) * Math.sin(yaw),
    center.y + distance * Math.sin(pitch),
    center.z + distance * Math.cos(pitch) * Math.cos(yaw));
  eye.lookAt(center);
  eye.updateMatrixWorld();
}


// ---- Drawing

function fit() {
  if (!renderer || !(pinned || host)) return;
  const canvas = renderer.domElement;
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (!width || !height) return;
  if (pinned) {
    // Flying: the canvas isn't resized (a new size makes its drawing surface again, 41 to 55 ms over a flight,
    // measured 2026-12-09). The camera takes the flying picture's shape, so the picture drawn, stretched over
    // it by the page, shows the model as it should be; it is a little soft while it grows, for under half a second.
    if (camera.aspect !== width / height) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      if (model && pinned.isConnected) draw();
    }
    wake();
    return;
  }
  const size = renderer.getSize(new THREE.Vector2());
  if (size.x !== width || size.y !== height) {
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    // A new size wipes the canvas, and the browser may show it before the next frame is drawn: as the
    // picture grows or shrinks, the model would blink. So it is drawn again at once.
    if (model && (pinned || host).isConnected) draw();
  }
  wake();
}

function wake() {
  if (running) return;
  running = true;
  lastTime = 0;
  requestAnimationFrame(frame);
}

function frame(time) {
  const dt = Math.min(.05, (time - (lastTime || time)) / 1000);
  lastTime = time;
  const shownIn = pinned || host;
  if (!shownIn?.isConnected || !model) {
    running = false;
    if (shownIn?.isConnected) renderer.clear();
    return;
  }
  if (spinning && !dragging) {
    aim.yaw += SPIN * dt;
    if (view) {
      view = null;
      onChange('turned');
    }
  }
  for (const key of ['yaw', 'pitch', 'zoom']) at[key] = approach(at[key], aim[key], dt, 10, .0001);
  draw();
  const still = !spinning && ['yaw', 'pitch', 'zoom'].every(key => at[key] === aim[key]);
  if (still) running = false;
  else requestAnimationFrame(frame);
}

// Draws the model as the camera is now.
function draw() {
  // The camera stands far enough back for the whole model, whatever way it is turned.
  aimAt(camera, model.frameBox, at.yaw, at.pitch, at.zoom, showSizes ? 1.25 : 1);   // before the sizes are placed, which read it
  const above = THREE.MathUtils.degToRad(at.pitch) > -.05;
  shadow.visible = above && !!shadow.material.map;
  if (grid) grid.visible = above;
  sizesOnScreen();
  namesOnScreen();
  dotsOnScreen();
  renderer.render(scene, camera);
}
