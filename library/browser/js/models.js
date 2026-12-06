// Which model a version shows, and the 3D viewer that shows it, shared by the peek and the full page. There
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
import { specOf } from './specs.js';
import { state } from './state.js';

// By object, then by damage.
const TEST_MODELS = {
  drink_can: { 'Whole': 'test-models/a-drinks-can.glb', 'Crushed end-on': 'test-models/a-drinks-can-crushed.glb' },
};

const nameOf = choice => (Array.isArray(choice) ? choice[0] : choice);
const plain = text => String(text).toLowerCase().trim();

// ---- Probes

// The probes served beside the browser, by folder name ("drink-can"). None from a plain server.
let probeNames = null;
const probeList = () => (probeNames ??= fetch(new URL('probes/index.json', document.baseURI), { cache: 'no-store' })
  .then(answer => (answer.ok ? answer.json() : []))
  .catch(() => []));

// An object's probe: its spec.json and build.js, read once per page load. Null when it has none.
const probes = new Map();
export function probeOf(object) {
  if (!probes.has(object.id)) {
    const name = object.id.replaceAll('_', '-');
    probes.set(object.id, probeList().then(async names => {
      if (!names.includes(name)) return null;
      const at = path => new URL(`probes/${name}/${path}`, document.baseURI).href;
      const [spec, kit, code] = await Promise.all([fetch(at('spec.json'), { cache: 'no-store' }).then(answer => answer.json()), import(at('build.js')),
        fetch(at('build.js')).then(answer => answer.text()).catch(() => '')]);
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
// Each holds only what was changed. Every probe reads the first three (field-guide/probes/README.md, 2026-12-04); a
// few options are taken but change nothing, where the probe never modeled them. Tints are written like picks
// (format 7), and the one build that reads them so far looks for them among the picks, so a tint goes in both,
// unless a pick has the zone's name (the range's cooktop is both).
const built = new Map();
const tintsChosen = object => state.tints[object.id];   // here, as the build's own "state" is the version's
const changesOf = (shape, tints, pickNames) => {
  const changes = {};
  for (const part of ['sizes', 'picks', 'switches']) if (shape?.[part] && Object.keys(shape[part]).length) changes[part] = shape[part];
  if (tints && Object.keys(tints).length) {
    changes.tints = tints;
    const asPicks = Object.fromEntries(Object.entries(tints).filter(([zone]) => !pickNames.includes(zone)));
    if (Object.keys(asPicks).length) changes.picks = { ...asPicks, ...changes.picks };
  }
  return Object.keys(changes).length ? changes : null;
};
function probeModel(probe, object, version, shape) {
  const spec = specOf(object);
  const variant = probe.variants.length ? matching(nameOf(spec.variants[version.variant]), probe.variants) : null;
  const damageName = nameOf(spec.damage[version.damage]);
  const damage = version.damage === 0 ? null : matching(damageName, probe.kit.damages || []);
  if (variant === undefined || damage === undefined) return { missing: 'The probe doesn’t build this version' };
  const states = probe.spec.facts.variants?.[variant]?.['each variant'] || probe.states;
  const state = (version.state && matching(version.state, states.filter(Boolean))) || states[0];
  const tints = probe.readsTints ? tintsChosen(object) : null;   // the tints chosen for the object, on every version
  const changes = takesSizes(probe) ? changesOf(shape, tints, Object.keys(probe.spec.facts.picks || {})) : null;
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
  const probe = await probeOf(object);
  const fromProbe = probe ? probeModel(probe, object, version, shape) : null;
  if (fromProbe?.source) return fromProbe;

  const tests = TEST_MODELS[object.id];
  const url = tests?.[nameOf(specOf(object).damage?.[version.damage])];
  if (url) return { source: url, notes: ['Test model'] };
  return { missing: fromProbe?.missing || (tests ? 'No test model for this version' : 'No picture yet') };
}

// The viewer (js/viewer.js), loaded the first time there is a model to show, since three.js is big.
let viewer = null, loading = null;
export const loadedViewer = () => viewer;
export function withViewer(then) {
  loading ??= import('./viewer.js').then(module => { viewer = module; });
  return loading.then(() => then(viewer));
}
