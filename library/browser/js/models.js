// Which model a version shows, and the 3D viewer that shows it, shared by the peek and the full page. There
// is one viewer: its picture moves to whichever of the two is showing, and rides along as one grows into
// the other.
import { specOf } from './specs.js';
import { state } from './state.js';

// No models are made from specs yet. Until they are, the drink can borrows the owner's test models from the
// Field Guide's shared set (field-guide/docs/test-assets.md), copied unchanged into test-models/, so the
// picture has something real to show. By object, then by damage.
const TEST_MODELS = {
  drink_can: { 'Whole': 'test-models/a-drinks-can.glb', 'Crushed end-on': 'test-models/a-drinks-can-crushed.glb' },
};

// The version's model: its url, or none; "some" if the object has a model for another version.
export function modelFor(object, version = state.version) {
  const models = TEST_MODELS[object.id];
  if (!models) return { url: null, some: false };
  const damage = specOf(object).damage?.[version.damage];
  return { url: models[Array.isArray(damage) ? damage[0] : damage] || null, some: true };
}

// What to say on a picture with no model.
export const noModelText = ({ url, some }) => (url ? '' : some ? 'No test model for this version' : 'No picture yet');

// The viewer (js/viewer.js), loaded the first time there is a model to show, since three.js is big.
let viewer = null, loading = null;
export const loadedViewer = () => viewer;
export function withViewer(then) {
  loading ??= import('./viewer.js').then(module => { viewer = module; });
  return loading.then(() => then(viewer));
}
