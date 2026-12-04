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
function probeOf(object) {
  if (!probes.has(object.id)) {
    const name = object.id.replaceAll('_', '-');
    probes.set(object.id, probeList().then(async names => {
      if (!names.includes(name)) return null;
      const at = path => new URL(`probes/${name}/${path}`, document.baseURI).href;
      const [spec, kit] = await Promise.all([fetch(at('spec.json'), { cache: 'no-store' }).then(answer => answer.json()), import(at('build.js'))]);
      return { name, spec, kit, variants: Object.keys(spec.facts.variants || {}), states: spec.facts['each variant'] || [null] };
    }).catch(problem => {
      console.warn(`The ${name} probe could not be read:`, problem);
      return null;
    }));
  }
  return probes.get(object.id);
}

// The probe's name for a choice: the same name, or one inside the other ("Early stay tab" is the probe's
// "stay tab"). Undefined when the probe has none.
const matching = (choice, names) => {
  const wanted = plain(choice);
  return names.find(name => plain(name) === wanted) ?? names.find(name => wanted.includes(plain(name)) || plain(name).includes(wanted));
};

// The probe's model for a version, built once. The look isn't built: probes paint one placeholder look.
// The state is the probe's first (sealed, taped shut): the browser doesn't offer states yet.
const built = new Map();
function probeModel(probe, object, version) {
  const spec = specOf(object);
  const variant = probe.variants.length ? matching(nameOf(spec.variants[version.variant]), probe.variants) : null;
  const damageName = nameOf(spec.damage[version.damage]);
  const damage = version.damage === 0 ? null : matching(damageName, probe.kit.damages || []);
  if (variant === undefined || damage === undefined) return { missing: 'The probe doesn’t build this version' };
  const state = probe.states[0];
  const key = `probe:${probe.name}:${variant}:${state}:${damage}`;
  if (!built.has(key)) {
    try {
      built.set(key, probe.kit.build(probe.spec, { variant, state, damage }).group);
    } catch (problem) {
      console.warn(`The ${probe.name} probe could not build ${key}:`, problem);
      built.set(key, null);
    }
  }
  const group = built.get(key);
  if (!group) return { missing: 'The probe failed to build this version' };
  return { source: { key, make: () => group }, notes: probeNotes(probe, spec, state) };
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
// A probe comes first; a test model fills in where the probe doesn't build the version.
export async function modelFor(object, version = state.version) {
  const probe = await probeOf(object);
  const fromProbe = probe ? probeModel(probe, object, version) : null;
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
