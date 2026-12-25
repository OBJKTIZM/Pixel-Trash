// Which model a version shows, and the 3D viewer that shows it, shared by the peek and its tools. There
// is one viewer: its picture moves to whichever of the two is showing, and rides along as one grows into
// the other.
//
// No library models are made from specs yet. Two kinds of model stand in, both for trying the picture out:
// - Probe models. The Field Guide's probes test a spec by building throwaway models from it, in code
//   (field-guide/probes/README.md). Where the browser is served with them (serve.mjs), the picture runs a
//   probe's own build.js, read-only, for the chosen version. Nothing is copied: a probe rebuilt by its
//   session shows on the next reload. They are work in progress, and the info says so.
// - Test models: the owner's models from the Field Guide's shared set (field-guide/docs/test-assets.md),
//   copied unchanged into test-models/. Used where no probe builds the version.
import { specOf, buildTints, loadSpec } from './specs.js';
import { state } from './state.js';
import { rungOf } from './experiments.js';
import { servedProbes } from './search.js';

// By object, then by damage.
const TEST_MODELS = {
  drink_can: { 'Whole': 'test-models/a-drinks-can.glb', 'Crushed end-on': 'test-models/a-drinks-can-crushed.glb' },
};

const nameOf = choice => (Array.isArray(choice) ? choice[0] : choice);
const plain = text => String(text).toLowerCase().trim();

// ---- Probes

// The probes served beside the browser, by folder name ("drink-can"). None from a plain server.
let probeNames = null;
const probeList = () => (probeNames ??= servedProbes.then(names => (Array.isArray(names) ? names : [])));

// Where a library object's model would come from, known from the probes' list alone: 'Probe' where the server
// lists one for it, 'Test model' where a file stands in, else null. Nothing of a probe is read and three.js
// isn't loaded, so the filters and the gallery's tiles can ask it for every object as the page opens (until
// 2026-12-09 the filters asked modelFor, which read every probe and brought three.js in with the gallery).
// It doesn't know a probe whose code fails, or one that doesn't build the first version: modelFor finds that
// out when the object opens.
export const modelSourceOf = async object => ((await probeList()).includes(object.id.replaceAll('_', '-')) ? 'Probe' : TEST_MODELS[object.id] ? 'Test model' : null);
// Whether an object could have a model at all: an experiment's own, a probe's or a test model. Most of the library
// has none yet, and its tiles needn't wait for one (js/tile-pictures.js).
export const mayHaveModel = async object => !!object.experiment || !!(await modelSourceOf(object));

// An object's probe: its spec.json and build.js, read once per page load. Null when it has none.
const probes = new Map();
export function probeOf(object) {
  if (!probes.has(object.id)) {
    const name = object.id.replaceAll('_', '-');
    probes.set(object.id, probeList().then(async names => {
      if (!names.includes(name)) return null;
      const at = path => new URL(`probes/${name}/${path}`, document.baseURI).href;
      // The build's text is asked for once it has run, so a site that lets the browser keep files (online, for ten
      // minutes) answers from the copy it has just loaded, not with a second download (2026-12-09)
      const running = import(at('build.js'));
      const [spec, kit, code] = await Promise.all([fetch(at('spec.json')).then(answer => answer.json()), running,
        running.then(() => fetch(at('build.js'))).then(answer => answer.text()).catch(() => '')]);
      // Whether the build colors the model from the spec's tints, rather than painting its own placeholders
      const readsTints = /facts\.tints/.test(code);
      return { name, spec, kit, readsTints, variants: Object.keys(spec.facts.variants || {}), states: spec.facts['each variant'] || [null] };
    }).catch(problem => {
      console.warn(`The ${name} probe could not be read:`, problem);
      return null;
    }));
  }
  return probes.get(object.id);
}

// The probe's name for a choice: the same name, or one inside the other ("Early stay tab" is the probe's
// "stay tab"). Undefined when the probe has none.
export const matching = (choice, names) => {
  const wanted = plain(choice);
  return names.find(name => plain(name) === wanted) ?? names.find(name => wanted.includes(plain(name)) || plain(name).includes(wanted));
};

// Whether a probe's build takes sizes from the Shape panel. Every probe's does: build(spec, {..., sizes}), with
// sizes {size name: mm} replacing the variant's own (field-guide/probes/README.md, from 2026-12-04).
export const takesSizes = probe => !!probe;

// The probe's model for a version, and anything changed in the Shape panel: sizes, picks and switches. A
// standard model is built once and kept; a changed one is built each time and not kept, since a slider makes
// a new one at every step. The look isn't built: probes paint one placeholder look. The state is the one
// chosen in the Shape panel, or the variant's first (sealed, taped shut).
//
// What goes to the build, beside the variant, the state and the damage (proposed to the probes 2026-12-04):
//   sizes     {size name: mm}, replacing the variant's own
//   picks     {pick name: option}, in the spec's words: {"lid design": "teardrop opening"}
//   switches  {switch name: true or false}: a switch left out keeps the probe's own choice (on, where listed)
//   tints     {zone: color word}, chosen in the Texture tab, for a build that reads the spec's tints
//   curves    {point id: {out, up}}, a spun profile's curve middles dragged on the model (the outline tools)
//   step      a whole number, the triangle slider's step on the build's ladder: 0 as built, -1 one down, +1 one up
//   skip      the up steps the chosen step leaves out, each one that would pass the range's top (the probes' triangleSteps)
// Each holds only what was changed. Every probe reads the first three (field-guide/probes/README.md, 2026-12-04); a
// few options are taken but change nothing, where the probe never modeled them. Tints are written like picks
// (format 7): every probe's build reads them (from 2026-12-06, b4627f6), from `tints` first, then among the picks by
// zone name, so a tint goes in both, unless a pick has the zone's name (the range's cooktop is both: its color comes
// only in `tints`).
const built = new Map();
const tintsChosen = (object, version) => buildTints(object, version.variant);   // chosen, or the variant's own; here as the build's own "state" is the version's
const changesOf = (shape, tints, pickNames) => {
  const changes = {};
  for (const part of ['sizes', 'picks', 'switches', 'curves']) if (shape?.[part] && Object.keys(shape[part]).length) changes[part] = shape[part];
  if (shape?.step) changes.step = shape.step;
  if (shape?.step && shape.skip?.length) changes.skip = shape.skip;   // the up steps over the top that this step leaves out
  if (tints && Object.keys(tints).length) {
    changes.tints = tints;
    const asPicks = Object.fromEntries(Object.entries(tints).filter(([zone]) => !pickNames.includes(zone)));
    if (Object.keys(asPicks).length) changes.picks = { ...asPicks, ...changes.picks };
  }
  return Object.keys(changes).length ? changes : null;
};
// What a probe's build() is given for a version: {variant, state, damage, changes}, or {missing}.
function buildOptions(probe, object, version, shape) {
  const spec = specOf(object);
  const variant = probe.variants.length ? matching(nameOf(spec.variants[version.variant]), probe.variants) : null;
  const damageName = nameOf(spec.damage[version.damage]);
  const damage = version.damage === 0 ? null : matching(damageName, probe.kit.damages || []);
  if (variant === undefined || damage === undefined) return { missing: 'The probe doesn’t build this version' };
  const states = probe.spec.facts.variants?.[variant]?.['each variant'] || probe.states;
  const state = (version.state && matching(version.state, states.filter(Boolean))) || states[0];
  const tints = probe.readsTints ? tintsChosen(object, version) : null;   // the tints chosen for the object that this variant offers
  const changes = takesSizes(probe) ? changesOf(shape, tints, Object.keys(probe.spec.facts.picks || {})) : null;
  return { variant, state, damage, changes };
}

function probeModel(probe, object, version, shape) {
  const spec = specOf(object);
  const options = buildOptions(probe, object, version, shape);
  if (options.missing) return options;
  const { variant, state, damage, changes } = options;
  const frame = `probe:${probe.name}:${variant}`;   // models that share a frame keep the camera's distance
  const key = `${frame}:${state}:${damage}${changes ? ':' + JSON.stringify(changes) : ''}`;
  const make = () => probe.kit.build(probe.spec, { variant, state, damage, ...changes }).group;
  if (changes) {
    try {
      const group = make();
      return { source: { key, frame, fresh: true, make: () => group }, notes: probeNotes(probe, spec, state) };
    } catch (problem) {
      console.warn(`The ${probe.name} probe could not build these changes:`, changes, problem);
      return { missing: 'The probe failed to build these changes' };
    }
  }
  if (!built.has(key)) {
    try {
      built.set(key, make());
    } catch (problem) {
      console.warn(`The ${probe.name} probe could not build ${key}:`, problem);
      built.set(key, null);
    }
  }
  const group = built.get(key);
  if (!group) return { missing: 'The probe failed to build this version' };
  return { source: { key, frame, make: () => group }, notes: probeNotes(probe, spec, state) };
}

// ---- Outline points (the outline tools, js/outline.js): which sizes move each point of the model the
// version builds, worked out by the probes' own pointSizes (field-guide/probes/points.md): it nudges each
// size and rebuilds, so it is called once per setting, not while dragging. A curve's middle is nudged here
// the same way, for how far it moves per step of its "out" and "up". Null where nothing gives points.
const outlines = new Map();
export async function outlineOf(object, version = state.version, shape = null) {
  await loadSpec(object);
  const probe = await probeOf(object);
  if (!probe || version.damage) return null;   // damaged models carry no points
  const options = buildOptions(probe, object, version, shape);
  if (options.missing) return null;
  const { variant, state: chosen, damage, changes } = options;
  const given = { variant, state: chosen, damage, ...changes };
  const key = `${probe.name}:${JSON.stringify(given)}`;
  if (!outlines.has(key)) {
    outlines.set(key, (async () => {
      const tools = await import(new URL('probes/tools/probe.js', document.baseURI).href);
      const { points } = tools.pointSizes(probe.kit.build, probe.spec, given);
      if (!points.length) return null;
      for (const point of points.filter(each => each.curve)) {
        point.curveMoves = {};
        for (const axis of ['out', 'up']) {
          // Nudged the way that has room: out stops at the curve's max (about 0.8, the probes' curveAt), up at 0.95
          const top = axis === 'out' ? (point.curve.max ?? 1) : .95;
          const step = point.curve[axis] + .1 > top ? -.1 : .1;
          const { max, ...setting } = point.curve;
          const curves = { ...given.curves, [point.id]: { ...setting, [axis]: point.curve[axis] + step } };
          try {
            const moved = probe.kit.build(probe.spec, { ...given, curves }).group.userData.points.find(each => each.id === point.id);
            point.curveMoves[axis] = moved.at.map((value, i) => (value - point.at[i]) / step);   // metres per whole step, 0 to 1
          } catch {}
        }
      }
      return points;
    })().catch(problem => {
      console.warn(`The ${probe.name} probe's outline points could not be worked out:`, problem);
      return null;
    }));
    if (outlines.size > 40) outlines.delete(outlines.keys().next().value);
  }
  return outlines.get(key);
}

// ---- Triangle steps (the triangle slider in js/shape.js): the steps a build offers on its ladder, each
// built and counted by the probes' own triangleSteps (field-guide/probes/steps.md), closures apart, against
// the version's triangle range, which follows the probes' budget: the variant's size class, or the spec's own
// triangle exception, times the glass factor for a glass object, and twice the top once damaged. Null where
// the build has no ladder. A damaged model ignores the step, so it has none either.
const ladders = new Map();
export async function stepsOf(object, version = state.version, shape = null) {
  await loadSpec(object);
  if (object.experiment?.rungs) return rungSteps(object.experiment);
  const probe = await probeOf(object);
  if (!probe?.kit.ladder || version.damage) return null;
  const options = buildOptions(probe, object, version, shape);
  if (options.missing) return null;
  const { variant, state: chosen, damage, changes } = options;
  const { step, skip, ...rest } = changes || {};
  const given = { variant, state: chosen, damage, ...rest };
  const key = `${probe.name}:${JSON.stringify(given)}`;
  if (!ladders.has(key)) {
    ladders.set(key, (async () => {
      const tools = await import(new URL('probes/tools/probe.js', document.baseURI).href);
      const range = budgetOf(probe, tools, variant);
      const steps = tools.triangleSteps(probe.kit.build, probe.spec, probe.kit.ladder, given, range ? [range.lo, range.hi] : undefined);
      return { steps, range, stepFor: target => tools.stepFor(steps, target) };
    })().catch(problem => {
      console.warn(`The ${probe.name} probe's triangle steps could not be worked out:`, problem);
      return null;
    }));
    if (ladders.size > 40) ladders.delete(ladders.keys().next().value);
  }
  return ladders.get(key);
}

// The cup's ladder (js/experiments.js) as steps: each rung a step from as built (rung 3), each rebuilt by the
// experiment's own build(rung), so the slider works as it does for a probe's ladder.
const rungLadders = new Map();
function rungSteps(made) {
  if (!rungLadders.has(made)) {
    const base = made.rungs.findIndex(each => each.rung === made.asBuilt);
    const steps = made.rungs.map((rung, i) => ({
      step: i - base, triangles: rung.triangles, named: true, changes: i === base ? null : { rung: rung.rung },
      what: `rung ${rung.rung} of ${made.rungs.length}, ${rung.name.charAt(0).toLowerCase() + rung.name.slice(1)}: ${rung.sides} sides, the cup ${rung.parts?.cup} and the lid ${rung.parts?.lid}`,
    }));
    rungLadders.set(made, { steps, range: made.range, stepFor: target => steps.reduce((best, each) => (Math.abs(each.triangles - target) < Math.abs(best.triangles - target) ? each : best)) });
  }
  return rungLadders.get(made);
}

// The version's triangle range, as the probes' budget has it: {lo, hi, sizeClass, glass}
function budgetOf(probe, tools, variant) {
  const { shared, classes, facts } = probe.spec;
  const name = variant ?? Object.keys(classes || {})[0];
  const sizeClass = classes?.[name]?.class, row = shared?.classTable?.[sizeClass];
  if (!row) return null;
  let material = facts.tags?.material;
  try { material = tools.resolve(facts, name).material ?? material; } catch {}
  const glass = material === 'glass' ? shared.glassFactor ?? 1 : 1;
  const [lo, hi] = (facts.exceptions?.triangles || row.triangles).map(count => count * glass);
  return { lo, hi, sizeClass, glass, exception: !!facts.exceptions?.triangles };
}

// What the info says about a probe model: that it is one, which draft of the spec it was built from, and
// if the spec has moved on since.
function probeNotes(probe, spec, state) {
  const draft = text => String(text || '').match(/draft [\d.]+/)?.[0];
  const built = draft(probe.spec.status), now = draft(spec.source?.match(/^status:\s*(.+)$/m)?.[1]);
  return [
    `Probe model${built ? `, from ${built}` : ''}`,
    ...(state ? [`State: ${state}`] : []),
    ...(built && now && built !== now ? [`The spec is now ${now}`] : []),
  ];
}

// ---- The version's model

// What the picture shows for a version: {source, notes} for a model, or {missing} saying why there is none.
// "shape" is what was changed in the Shape panel, if anything. A probe comes first; a test model fills in
// where the probe doesn't build the version.
export async function modelFor(object, version = state.version, shape = null) {
  await loadSpec(object);   // a tile's still can ask before its object has opened
  if (object.experiment) return experimentModel(object, version, shape);
  const probe = await probeOf(object);
  const fromProbe = probe ? probeModel(probe, object, version, shape) : null;
  if (fromProbe?.source) return fromProbe;

  const tests = TEST_MODELS[object.id];
  const url = tests?.[nameOf(specOf(object).damage?.[version.damage])];
  if (url) return { source: url, notes: ['Test model'] };
  return { missing: fromProbe?.missing || (tests ? 'No test model for this version' : 'No picture yet') };
}

// An experiment's model (js/experiments.js), each level its own way, so the site carries little (2026-12-07):
// - Bare prompt (and Scout, from experiments/scout/<object>/model.js): built here from the builder's own code, experiments/spec-weight/bare/<object>/model.js, whose
//   make() returns the model, its texture drawn on a canvas. The code is loaded the first time it is needed.
// - One shot: the experiment's file, models/card/<object>.glb (the pack's pieces have no code here).
// - Pack: the owner's file in pack/, one for each look (packModel, below).
// - Built to spec: the probe's own model, built from its build.js as the library's objects are, at the variant
//   and state the experiment used (results/full.json), whole.
// Each is a "once" source (js/viewer.js): built for a still or the picture, and let go after, since a phone
// can't keep 42 models and their textures.
async function experimentModel({ experiment: made }, version, shape) {
  if (made.looks && !made.trailerPark) return packModel(made, version);
  const rung = made.rungs ? rungOf(made, shape?.step ?? 0) || rungOf(made) : null;   // the cup's ladder: the rung the slider is on
  const result = rung || made.result, [wide, tall, deep] = result.sizeMm || [];
  const notes = [`${made.levelName} model, from the ${made.experiment} experiment${rung ? `, rung ${rung.rung}` : ''}`, ...(wide ? [`${result.triangles} triangles · ${wide} × ${tall} × ${deep} mm`] : [])];
  const copy = made.trailerPark ? copyOf(made, version) : null;   // the pack's code: the copy chosen, and its seed
  const key = `experiment:${made.level}:${made.slug}${rung ? `:${rung.rung}` : ''}${copy ? `:seed-${copy.seed}` : ''}`;
  if (made.code) {   // bare prompt and scout: built here from the builder's own code; the cup at its rung
    const code = new URL(made.code, document.baseURI).href;
    const make = made.level === 'baseline' ? () => baselineBuild(code) : copy ? () => packBuild(code, copy.seed) : () => import(code).then(module => (rung ? module.build(rung.rung) : module.default()));
    return { source: { key, ...(rung || made.baseline ? { frame: `experiment:${made.slug}` } : {}), once: true, make }, notes };
  }
  if (made.level === 'card') return { source: { key, once: true, url: new URL(made.url, document.baseURI).href }, notes };
  const probe = made.probe && await probeOf({ id: made.probe.replaceAll('-', '_') });
  if (!probe) return { missing: 'The probe that built it isn’t here' };
  const { variant, state } = result;
  return { source: { key, once: true, make: () => probe.kit.build(probe.spec, { variant, state }).group }, notes: [...notes, `Variant: ${variant} · state: ${state}`] };
}

// A baseline in its detailed model's place (js/baseline.js): built from the builder's code, in the same frame as the
// detailed model, so the camera holds still as one takes the other's place.
export async function baselineModel(object, made) {
  const { triangles, sizeMm: [wide, tall, deep] } = made.result;
  const { probe, variant } = made.of;
  const frame = probe ? `probe:${probe}:${variant}` : `experiment:${object.experiment.slug}`;
  return { source: { key: `baseline:${made.slug}`, frame, once: true, make: () => baselineBuild(new URL(made.code, document.baseURI).href) },
    notes: ['Baseline model, from the baseline experiment', `${triangles} triangles · ${wide} × ${tall} × ${deep} mm`] };
}

// Some builders gave every triangle its own three corners. Corners the same in everything are joined, as the
// experiment does when it measures (experiments/baseline/tools/stage.js), so the count and the export carry no waste.
async function baselineBuild(code) {
  const [module, { mergeVertices }] = await Promise.all([import(code), import('three/addons/utils/BufferGeometryUtils.js')]);
  const group = module.default(), joined = new Map();
  group.traverse(part => {
    if (!part.isMesh) return;
    if (!joined.has(part.geometry)) joined.set(part.geometry, mergeVertices(part.geometry, 1e-6));
    part.geometry = joined.get(part.geometry);
  });
  return group;
}

// The pack's code rolls Math.random as it builds, so each build of a piece could differ, and the saved thumbnail
// showed one roll while the peek showed another (the owner saw it, 2026-12-09: the toy dinosaur, the chicken bone).
// So a piece builds with Math.random giving a seed's numbers: each copy its own seed (objects.json's `copies`,
// js/experiments.js), and reading the piece's file in one seed from its name. A copy comes out the same every time,
// in its thumbnail, the peek and Export. One piece at a time, so two never share the numbers. Nothing runs ahead of
// time: it is the same build as before, opened when it was. The pack's code itself is unchanged.
const copyOf = (made, version) => made.looks?.[version?.look ?? 0] || made.looks?.[0] || { seed: made.seed ?? 1 };
let packTurn = Promise.resolve(), packShared = null;
function packBuild(code, seed) {
  const built = packTurn.then(async () => {
    // The pieces' shared code rolls too as it is read in (props/common.js), so it is read in first, on its own seed,
    // whichever piece opens first
    const base = code.slice(0, code.indexOf('/code/') + '/code/'.length);
    packShared ??= withSeed(seedOfText('/code/props/'), async () => {
      for (const file of ['props/wear.js', 'props/common.js']) await import(base + file);   // one after the other, in one order
    }).catch(problem => { packShared = null; throw problem; });
    await packShared;
    const module = await withSeed(seedOfText(code.slice(code.indexOf('/code/'))), () => import(code));
    const made = await withSeed(seed, () => module.default());
    freshIds(made.obj, (await import('three')).MathUtils.generateUUID);
    return made;
  });
  packTurn = built.catch(() => {});
  return built.then(laidDown);
}
// Math.random as a seed's numbers (mulberry32) while `run` runs, then the browser's own again
async function withSeed(seed, run) {
  const own = Math.random;
  let s = seed >>> 0;
  Math.random = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  try { return await run(); } finally { Math.random = own; }
}
const seedOfText = text => [...text].reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 0x01000193), 0x811c9dc5) >>> 0;
// three.js names each mesh, shape, material and texture from Math.random, so two builds of one copy would share
// names, and its shadow pass keeps materials by name: each build gets new ones, from the browser's own numbers.
function freshIds(obj, uuid) {
  obj?.traverse(part => {
    part.uuid = uuid();
    if (part.geometry) part.geometry.uuid = uuid();
    for (const material of [].concat(part.material || [])) {
      material.uuid = uuid();
      for (const value of Object.values(material)) if (value?.isTexture) value.uuid = uuid();
    }
  });
}

// A model from the pack's code (pack/trailer-park/) gives {obj, groundY, lie}: `side` means built standing and laid
// down by a quarter turn about z (its README). The viewer sets it on the ground by its box.
async function laidDown(made) {
  const { obj, lie } = await made;
  if (lie !== 'side') return obj;
  const { Group } = await import('three');
  const group = new Group();
  group.add(obj);
  group.rotation.z = Math.PI / 2;
  return group;
}

// A pack model (js/experiments.js): the file of the version's look, as it is in pack/.
function packModel(made, version) {
  const look = made.looks[version?.look ?? 0] || made.looks[0], [wide, tall, deep] = look.sizeMm || [];
  const notes = ['Pack model, from the owner\'s Trailer Park Simulator pack', ...(wide ? [`${look.triangles} triangles · ${wide} × ${tall} × ${deep} mm`] : [])];
  return { source: { key: `experiment:pack:${made.slug}:${look.file}`, once: true, url: new URL(look.url, document.baseURI).href }, notes };
}

// The viewer (js/viewer.js), loaded the first time there is a model to show, since three.js is big.
let viewer = null, loading = null;
export const loadedViewer = () => viewer;
export function withViewer(then) {
  loading ??= import('./viewer.js').then(module => { viewer = module; });
  return loading.then(() => then(viewer));
}
