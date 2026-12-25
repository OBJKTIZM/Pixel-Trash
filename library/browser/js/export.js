// Export, one system (browser backlog phase 2): the Export tab and the picture's export icon both call
// exportModel here. It follows what an export holds (library/docs/map.md part 6, proposed 2026-12-05):
// - one glTF binary file (.glb) for the model as shown: its parts, their materials, and its textures as PNG
//   inside. glTF uses meters, Y up and +Z front, as the models do, so nothing is turned on the way out;
// - the setting it was made at, in the file's extra data: the object, its spec's draft, the variant, state,
//   damage and look, every size, pick and switch, each tint (as chosen in the Texture tab, else its default), and
//   the curves dragged on the model and the triangle slider's step, so the model can be opened again at its setting or rebuilt after the spec changes;
// - named object_variant_state_damage_look, in lower case with hyphens inside words, leaving out a damage
//   or look that is the first (Whole, New), and a state that isn't chosen. A short code follows when sizes,
//   picks, switches, curves, the triangle step or tints were moved off the variant's own, so two models never share a name.
// Not yet: exporting a whole set (a folder per object), and formats other than .glb (they wait until a game
// needs one).
import { state } from './state.js';
import { specOf, versionNames, shapeOf, tintsOf, chosenTints } from './specs.js';
import { settingOf } from './shape.js';
import { loadedViewer } from './models.js';
import { rungOf } from './experiments.js';

// The baseline shown in the open object's picture, if one is (js/baseline.js): the export is then the baseline
const baselineShown = object => (object === state.object ? state.baseline : null);

const words = text => String(text ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// The moves off the variant's own sizes, picks and switches, and the tints chosen, or null
function changesOf(object, version = state.version) {
  const shape = shapeOf(object), changes = {};
  for (const part of ['sizes', 'picks', 'switches', 'curves']) if (Object.keys(shape?.[part] || {}).length) changes[part] = shape[part];
  if (shape?.step) changes.step = shape.step;
  if (shape?.step && shape.skip?.length) changes.skip = shape.skip;
  const tints = chosenTints(object, version.variant);   // only those this variant offers
  if (Object.keys(tints).length) changes.tints = tints;
  return Object.keys(changes).length ? changes : null;
}

// A short code made from the changes: four hex digits (FNV-1a, folded)
function codeOf(changes) {
  const text = JSON.stringify(changes);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return ((hash ^ (hash >>> 16)) & 0xffff).toString(16).padStart(4, '0');
}

// The file's name, for the open object at the version chosen: beer-bottle_longneck-12-oz_sealed_snapped.glb
export function exportName(object = state.object, version = state.version, baseline = baselineShown(object)) {
  if (baseline) return [words(object.id), words(baseline.of.variant), 'baseline'].filter(Boolean).join('_') + '.glb';   // couch_baseline.glb, lawn-chair_classic_baseline.glb
  if (object.experiment) {   // the experiment's object: one model, one name; a pack model's look after it
    const look = object.experiment.looks?.length > 1 ? object.experiment.looks[version?.look ?? 0] : null;
    const rung = object.experiment.rungs && rungOf(object.experiment, shapeOf(object)?.step ?? 0);   // the cup's ladder: paper-cup_rung-3.glb
    return [words(object.id), look && words(look.name), rung && `rung-${rung.rung}`].filter(Boolean).join('_') + '.glb';
  }
  const [variant, damage, look] = versionNames(specOf(object), version);
  const parts = [words(object.id), words(variant)];
  if (version.state) parts.push(words(version.state));
  if (version.damage) parts.push(words(damage));
  if (version.look) parts.push(words(look));
  const changes = changesOf(object, version);
  if (changes) parts.push(codeOf(changes));
  return parts.filter(Boolean).join('_') + '.glb';
}

// The setting the model was made at, as it goes in the file
async function settingFor(object, version) {
  const spec = specOf(object);
  const [variant, damage, look] = versionNames(spec, version);
  const worked = await settingOf(object, version);
  return {
    library: 'Pixel Trash',
    object: object.id,
    name: object.name,
    spec: spec.source?.match(/^status:\s*(.+)$/m)?.[1]?.trim() ?? null,
    variant, state: version.state ?? null, damage, look,
    sizes: worked?.sizes ?? {},          // every size, in mm, as the model was built
    picks: worked?.picks ?? {},
    switches: worked?.switches ?? {},
    changed: changesOf(object, version) ?? {},    // what was moved off the variant's own
    tints: tintsOf(object, version.variant),   // each zone's, as chosen, else its variant's default
    outline: { curves: shapeOf(object)?.curves ?? {} },   // a curve's middle dragged on the model; points dragged are sizes, above
    triangleSkip: version.damage ? [] : shapeOf(object)?.skip ?? [],   // the up steps over the top it left out
    triangleStep: version.damage ? 0 : shapeOf(object)?.step ?? 0,   // the triangle slider’s step on the build’s ladder: 0 as built, and always on a damaged model
  };
}

// What goes in an experiment's model (js/experiments.js), built here from code: which model it is, as the
// About panel tells it. Nothing in it can be changed, so there is no setting beyond that.
function experimentSetting(object, made = object.experiment) {
  const { result } = made;
  const rung = made.rungs && rungOf(made, shapeOf(object)?.step ?? 0);
  return {
    library: 'Pixel Trash',
    experiment: made.experiment,
    level: made.levelName,
    object: made.name,
    name: object.name,
    from: made.level === 'baseline' ? `baseline/${made.slug}/model.js` : made.level === 'bare' ? `bare/${made.slug}/model.js` : made.level === 'scout' ? `scout/${made.slug}/model.js` : made.rungs ? 'cup-detail/model.js' : result.from ?? null,
    ...(rung ? { rung: rung.rung, rungName: rung.name, triangles: rung.triangles } : {}),
    ...(made.level === 'baseline' ? { triangles: result.triangles, detailedModel: made.of } : {}),
    ...(made.level === 'full' ? { variant: result.variant ?? null, state: result.state ?? null, damage: 'Whole' } : {}),
  };
}

// Exports the model the picture shows. Resolves to the file's name, or a reason there is none.
export async function exportModel() {
  const object = state.object, version = { ...state.version }, baseline = state.baseline;
  const viewer = loadedViewer();
  // A one-shot model is the experiment's own file, as it is; a pack model, the owner's file for the look chosen
  const file = baseline ? null : object?.experiment?.level === 'card' ? object.experiment.url
    : object?.experiment?.looks && !object.experiment.trailerPark ? (object.experiment.looks[version.look ?? 0] || object.experiment.looks[0]).url : null;   // a copy of the pack's code is built: the build shown
  if (!object || (!file && !viewer?.canExport())) return { problem: 'No model to export' };
  const name = exportName(object, version, baseline);
  if (file) {
    const link = Object.assign(document.createElement('a'), { href: new URL(file, document.baseURI).href, download: name });
    link.click();
    return { name };
  }
  const setting = baseline ? experimentSetting(object, baseline) : object.experiment ? experimentSetting(object) : await settingFor(object, version);
  const glb = await viewer.glbOf(setting, words(object.id));
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  return { name };
}
