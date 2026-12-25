// The baseline switch on the picture (2026-12-24, the owner's ask): an object whose detailed model has a baseline,
// the lowest-triangle version that still looks as detailed (experiments/baseline/), shows both names at the foot of
// its picture with their triangles, the one shown lit. A click shows the other in its place, from the same side.
//
// - The detailed model shows first on every visit. The choice then stays as you go from object to object, like the
//   surface and the sizes, so the baselines can be looked through one after another.
// - A scout model has one baseline (made.baseline, js/experiments.js). A spec's object has one too (object.baseline),
//   made from its probe at one variant and state, whole, at the standard sizes and default tints. On any other
//   version or setting the detailed model shows and Baseline is faint, saying which version it is for.
// - The gallery's pictures and the lineup of all versions stay the detailed model's.
import { state } from './state.js';
import { specOf, shapeOf, chosenTints } from './specs.js';
import { escapeHtml, capitalize } from './catalog.js';
import { probeOf, matching } from './models.js';

let wanted = false;   // the baseline, wherever there is one
export const baselineWanted = () => wanted;

// The baseline of an open object and whether it is of the version chosen: {made, fits}, or null where it has none
export async function baselineFor(object, version = state.version) {
  const made = object.experiment ? object.experiment.baseline : object.baseline;
  if (!made) return null;
  if (object.experiment) return { made, fits: true };
  return { made, fits: await ofThisVersion(object, version, made.of) };
}

async function ofThisVersion(object, version, of) {
  const probe = await probeOf(object);
  if (!probe || version.damage || version.look) return false;
  const nameOf = choice => (Array.isArray(choice) ? choice[0] : choice);
  const variant = probe.variants.length ? matching(nameOf(specOf(object).variants[version.variant]), probe.variants) : null;
  if (probe.variants.length && variant !== of.variant) return false;
  const states = (probe.spec.facts.variants?.[variant]?.['each variant'] || probe.states).filter(Boolean);
  // A probe with no states calls its one state whole, which isn't in its list
  const made = states.includes(of.state) ? of.state : states[0];
  if (((version.state && matching(version.state, states)) || states[0]) !== made) return false;
  const shape = shapeOf(object);
  const changed = ['sizes', 'picks', 'switches', 'curves'].some(part => Object.keys(shape?.[part] || {}).length) || shape?.step;
  return !changed && !Object.keys(chosenTints(object, version.variant)).length;
}

// Which baseline the picture shows, or null: About, Shape and Export follow it
export function setShown(made) {
  if (state.baseline === made) return;
  state.baseline = made;
  document.dispatchEvent(new Event('baseline-changed'));
}

export const switchHtml = () => '<div class="baseline-switch" role="group" aria-label="Which model" hidden></div>';

// "found" is baselineFor's answer, null to hide the switch
export function fillSwitch(picture, found) {
  const box = picture.querySelector('.baseline-switch');
  if (!box) return;
  box.hidden = !found;
  if (!found) return;
  const { made, fits } = found, on = wanted && fits;
  const of = made.of?.probe ? capitalize([made.of.variant, made.of.state].filter(word => word && word !== 'whole').join(', ')) : '';
  const button = (key, name, count, lit, title, off = false) =>
    `<button data-baseline="${key}" class="${lit ? 'on' : ''}" aria-pressed="${lit}" title="${escapeHtml(title)}"${off ? ' disabled' : ''}>${name}<small>${count.toLocaleString()}</small></button>`;
  const html = button('off', 'Detailed', made.detailed, !on, `The detailed model: ${made.detailed.toLocaleString()} triangles${of ? ` as built (${of})` : ''}`)
    + button('on', 'Baseline', made.result.triangles, on, fits
      ? `The baseline: ${made.result.triangles.toLocaleString()} triangles, the fewest that still look as detailed`
      : `The baseline is made for one version only: ${of}, whole, at its standard sizes and colors`, !fits);
  if (box.shown !== html) box.innerHTML = box.shown = html;   // drawn again only when it changes, so a click lands
}

// A click on the switch: true if it changed which model is wanted
export function onSwitchClick(e) {
  const button = e.target.closest('[data-baseline]');
  if (!button || button.disabled) return false;
  const on = button.dataset.baseline === 'on';
  if (on === wanted) return false;
  wanted = on;
  return true;
}
