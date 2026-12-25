// The Shape section: what the spec lets change, as controls, built from the spec's facts with nothing set by
// hand, so every object's panel fits it (map part 6, proposed 2026-12-04). One section, in this order (the
// owner's pick of mockups/panel-sections.html, 2026-12-09; until then five small sections):
// - a size with a range is a slider from its anchor; a range's end may be another size;
// - a share follows its parent and shows as text, a fixed size is a plain number: both wait behind one line,
//   "4 more sizes", which opens them;
// - a pick is a choice and a switch is on or off (on to start, as the probes build it). The finish pick is
//   chosen in Texture (js/texture.js), so it isn't repeated here;
// - the size class's budget sets the triangles: the model's count against it, on one last bar.
// A variant moves every slider to its sizes: it is picked from its pictures in Version, where the variant's
// states are a row of buttons too (fillState, below).
// Moving a control rebuilds the model, where its probe's build takes it (see takesSizes in models.js): every
// probe takes sizes, states, picks, switches and the variant (see probeModel in models.js). Where nothing
// builds the object, the controls are stand-ins: shown, but plainly off.
//
// The facts come from the spec data (specs/<object id>.json) once the spec build writes them there. Until then,
// from the copy each probe reads from the same spec file (its spec.json).
import { escapeHtml } from './catalog.js';
import { state } from './state.js';
import { specOf, sizesOf, changedCount, shapeOf } from './specs.js';
import { probeOf, matching, takesSizes, loadedViewer, stepsOf } from './models.js';
import { foldHtml, sectionHtml, orderSections } from './sections.js';

const NOT_SIZES = new Set(['era', 'material', 'without', 'loose parts', 'fixed details', 'switches', 'each variant']);
const nameOf = choice => (Array.isArray(choice) ? choice[0] : choice);
const upper = text => String(text).charAt(0).toUpperCase() + String(text).slice(1);
const round = number => Math.round(number * 10) / 10;

// ---- Reading the facts

// The object's facts block: {facts, from: 'spec' or 'probe'}, or null.
export async function factsOf(object) {
  const spec = specOf(object);
  if (spec.facts) return { facts: spec.facts, from: 'spec' };
  const probe = await probeOf(object);
  return probe ? { facts: probe.spec.facts, from: 'probe' } : null;
}

// One variant worked out from the object and the variant's own block, as the probes do: each size's
// definition after the variant's changes, the standard sizes, the sizes with the panel's changes on top
// (shares follow their parents unless changed themselves), and the variant's states, picks and switches.
function resolve(facts, variant, changes = {}) {
  const base = facts.shape?.sizes || {}, own = (variant && facts.variants?.[variant]) || {};
  const defs = { ...base }, chosen = {};
  for (const [name, value] of Object.entries(own)) {
    if (NOT_SIZES.has(name)) continue;
    if (typeof value === 'number') defs[name] = { ...(base[name] || {}), anchor: value, ratio: undefined };
    else if (value && typeof value === 'object' && !Array.isArray(value) && ('anchor' in value || 'ratio' in value)) defs[name] = 'ratio' in value ? { of: base[name]?.of, ...value, anchor: undefined } : { ...value };
    else if (typeof value === 'string') chosen[name] = value;
  }
  const work = given => {
    const sizes = {};
    for (const [name, def] of Object.entries(defs)) if (def.anchor != null && def.ratio == null) sizes[name] = def.anchor;
    Object.assign(sizes, given);
    for (let pass = 0; pass < 6; pass++) {   // a share may be of another share
      for (const [name, def] of Object.entries(defs)) if (def.ratio != null && !(name in given) && sizes[def.of] != null) sizes[name] = def.ratio * sizes[def.of];
    }
    return sizes;
  };
  const partNames = list => (Array.isArray(list) ? list : []).map(part => String(part).split(',')[0].trim());
  const without = new Set(partNames(own.without).map(name => name.toLowerCase()));
  return {
    defs,
    without,
    standard: work({}),
    sizes: work(changes),
    states: own['each variant'] ?? facts['each variant'] ?? [],
    picks: chosen,
    // The picks the variant fixes to its own choice (the template: "A variant can fix one of its object's picks to one
    // choice"): the probes keep that choice whatever is sent (resolve and optionsFor in field-guide/probes/tools/probe.js,
    // 2026-12-07), so the panel offers no other
    fixed: new Set(Object.keys(chosen).filter(name => name in (facts.picks || {}))),
    switches: [...partNames(facts.switches), ...partNames(own.switches)].filter(name => !without.has(name)),
  };
}

// The setting a model is built at, for an export: every size (with the changes made here), each pick as
// chosen, and each switch on or off. Null where no facts are found.
export async function settingOf(object, version = state.version) {
  const found = await factsOf(object);
  if (!found) return null;
  const { facts } = found, spec = specOf(object);
  const variant = facts.variants ? matching(nameOf(spec.variants[version.variant]), Object.keys(facts.variants)) ?? null : null;
  const shape = shapeOf(object) || {};
  const worked = resolve(facts, variant, shape.sizes);
  const sizes = Object.fromEntries(Object.entries(worked.sizes).map(([name, value]) => [name, round(value)]));
  const picks = Object.fromEntries(Object.entries(facts.picks || {}).map(([name, words]) => [name, pickOn(name, pickOptions(name, words, worked), worked, shape)]));
  const switches = Object.fromEntries(worked.switches.map(name => [name, shape.switches?.[name] !== false]));
  return { sizes, picks, switches };
}

// Each pick's choices for the version, and the one on: {name: {options, on}}. The Texture tab shows the
// finish pick from here.
export async function picksOf(object, version = state.version) {
  const found = await factsOf(object);
  if (!found) return {};
  const { facts } = found, spec = specOf(object);
  const variant = facts.variants ? matching(nameOf(spec.variants[version.variant]), Object.keys(facts.variants)) ?? null : null;
  const shape = shapeOf(object) || {};
  const worked = resolve(facts, variant, shape.sizes);
  return Object.fromEntries(Object.entries(facts.picks || {}).map(([name, words]) => {
    const options = pickOptions(name, words, worked);
    return [name, { options, on: pickOn(name, options, worked, shape), fixed: worked.fixed.has(name) }];
  }));
}

// Chooses one pick's option from outside the Shape tab (the Texture tab's finish), as a click there would.
export async function choosePick(object, name, option) {
  const found = await factsOf(object);
  if (!found?.facts.picks?.[name]) return;
  const { facts } = found, spec = specOf(object);
  const variant = facts.variants ? matching(nameOf(spec.variants[state.version.variant]), Object.keys(facts.variants)) ?? null : null;
  const shape = shapeToChange(object);
  const worked = resolve(facts, variant, shape.sizes);
  if (worked.fixed.has(name)) return;   // the variant fixes it
  const standard = pickOn(name, pickOptions(name, facts.picks[name], worked), worked);
  if (option === standard) delete shape.picks[name];
  else shape.picks[name] = option;
  if (drawn?.object === object) refresh();   // Shape's count of changes
  told({ picks: true });
}

// A range's ends, with an end that names another size worked out.
const rangeOf = (def, sizes) => def.range?.map(end => (typeof end === 'number' ? end : sizes[end])) ?? null;

// A pick's options, from its words: "plated or painted", "small, medium, or large". Given what a variant
// goes without (resolve's "without"), the choices it never has are left out (format 7).
const optionsOf = (text, without) => String(text).split(/,\s*(?:or\s+)?|\s+or\s+/).map(option => option.trim())
  .filter(option => option && !without?.has(option.toLowerCase()));

// ---- Drawing the panel

// One slider: a bar the width of the panel, filled to the value, with the name and the value on it (the Bar,
// picked by the owner on 2026-12-05 from a trial page: see backlog.md). Drag anywhere on it; double-click it for the
// standard. --at is where the standard's tick sits and --v how far it is filled, both from 0 to 1. The range
// shows on hover, as the row's title.
const rangeTitle = (low, high, standard) => `${round(low)} to ${round(high)} · standard ${round(standard)} · double-click for standard`;
// On a moved slider, pointing at the bar turns the dot before its value into a small arrow: a click puts that
// one slider back (the owner's pick 6b, 2026-12-06), as a double-click does
const RESET_ICON = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3.5 6.5a5 5 0 1 1 .9 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M3 2.8v4h4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const resetHtml = title => `<button class="slider-reset" data-slider-reset tabindex="-1" title="${title}" aria-label="${title}">${RESET_ICON}</button>`;

export function sliderHtml(key, label, value, low, high, standard, { off = false } = {}) {
  const step = high - low <= 20 ? .5 : 1;
  const along = number => (high > low ? (number - low) / (high - low) : 0);
  return `<label class="slider${off ? ' off' : ''}" style="--at:${along(standard)};--v:${along(value)}" title="${rangeTitle(low, high, standard)}" data-standard="${standard}">
    <span class="slider-fill"></span><i class="slider-mark"></i>
    <span class="slider-name">${escapeHtml(label)}</span>
    ${off ? '' : resetHtml(`Back to ${escapeHtml(round(standard))}`)}<b${value !== standard ? ' class="changed"' : ''} data-value-of="${escapeHtml(key)}">${round(value)}</b>
    <input type="range" data-shape-size="${escapeHtml(key)}" min="${low}" max="${high}" step="${step}" value="${value}"${off ? ' disabled' : ''} aria-label="${escapeHtml(label)}"></label>`;
}

// fixed: the variant fixes the pick, so only its own choice shows lit and the rest can't be picked
const choiceRow = (label, options, on, attributes, off, fixed = null) => `<div class="choice-row${off ? ' off' : ''}${fixed ? ' fixed' : ''}"${fixed ? ` title="${escapeHtml(fixed)}"` : ''}><span class="slider-name">${escapeHtml(label)}</span><div class="format-choice">${options.map(option =>
  `<button ${attributes(option)}${option === on ? ' class="on"' : ''}${off || (fixed && option !== on) ? ' disabled' : ''}>${escapeHtml(upper(option))}</button>`).join('')}</div></div>`;
// What a fixed pick's row says on pointing
const fixedBy = variant => `Fixed by the ${variant ? variant + ' ' : ''}variant`;

// Back to standard sits at the foot of the sizes, in a slot filled while any size is changed.
const resetButton = count => (count ? `<button data-shape-reset>Back to standard (${count})</button>` : '');
const resetSlot = count => `<div class="reset-slot" data-reset-slot>${resetButton(count)}</div>`;
// The sizes line counts sizes and curves only; picks, switches and the triangle step have lines of their own

let asked = 0;       // so only the last panel asked for is drawn
let drawn = null;    // what the panel was drawn from: {object, facts, variant, live, probe}

// Fills the Shape tab. It may wait a moment the first time, while a probe's copy of the facts is read.
export async function fillShape(body) {
  const object = state.object, spec = specOf(object);
  const folds = !!body.stackedIn;   // the tools' stack; a phone's sheet shows the contents alone
  if (spec.isTemplate) {
    body.innerHTML = templateHtml(spec, folds);
    return;
  }
  if (object.experiment?.rungs) {   // the cup's ladder (js/experiments.js): its triangles alone, a rung a step
    ++asked;
    drawn = null;
    body.innerHTML = foldHtml('triangles', 'Triangles', '<div data-triangles></div>', { startsOpen: true })
      + '<p class="note facts-from">One generator builds the cup at each rung, and every rung shares one 512 px texture set. No spec yet: the sizes are the experiment’s own.</p>';
    showTriangles();
    return;
  }
  const mine = ++asked;
  const [found, probe] = await Promise.all([factsOf(object), probeOf(object)]);
  if (mine !== asked || !body.isConnected || state.object !== object) return;
  if (!found) {
    body.innerHTML = noFactsHtml(spec, folds);
    return;
  }
  const { facts } = found;
  const variant = facts.variants ? matching(nameOf(spec.variants[state.version.variant]), Object.keys(facts.variants)) ?? null : null;
  drawn = { object, facts, variant, probe, live: takesSizes(probe), body, folds };
  body.innerHTML = panelHtml(spec, found, probe);
  orderSections(body);   // in the order the sections were last left
  showTriangles();
  showFocus();
}

let moreOpen = false;   // the sizes that don't slide, shown: kept from object to object, as an open section is

function panelHtml(spec, { facts, from }, probe) {
  const { object, variant, live, folds } = drawn;
  const shape = shapeOf(object) || {};
  const worked = resolve(facts, variant, shape.sizes);

  // Sizes: sliders, then the shares and fixed sizes behind one line
  const sliders = [], rest = [];
  for (const [name, def] of Object.entries(worked.defs)) {
    const label = upper(name), value = worked.sizes[name];
    const range = def.ratio == null ? rangeOf(def, worked.sizes) : null;
    // A range with no width (the European range's height, 1.0 to 1.0) can't move: it shows as a fixed size
    if (range && range.every(end => typeof end === 'number') && range[1] > range[0] && value != null) {
      sliders.push(sliderHtml(name, label, value, range[0], range[1], worked.standard[name], { off: !live }));
    } else if (def.ratio != null) {
      rest.push(`<dt data-size-row="${escapeHtml(name)}">${escapeHtml(label)}</dt><dd data-size-row="${escapeHtml(name)}" data-share-of="${escapeHtml(name)}">${shareText(def, worked.sizes[name])}</dd>`);
    } else if (value != null) {
      rest.push(`<dt data-size-row="${escapeHtml(name)}">${escapeHtml(label)}</dt><dd data-size-row="${escapeHtml(name)}">${round(value)}</dd>`);
    }
  }
  const more = rest.length ? `<button class="more-sizes" data-more-sizes aria-expanded="${moreOpen}">${rest.length} ${sliders.length ? 'more ' : ''}size${rest.length > 1 ? 's' : ''}</button>
    <dl class="facts fixed-sizes${moreOpen ? '' : ' folded'}">${rest.join('')}</dl>` : '';

  // Picks and switches: each a row of choices, the one chosen here or the variant's own lit. The finish is
  // chosen in Texture, wherever Texture can show it (it reads the spec's own facts)
  const finishInTexture = !!spec.facts;
  const rows = [
    ...Object.entries(facts.picks || {}).filter(([name]) => !(finishInTexture && name === 'finish')).map(([name, words]) => {
      const options = pickOptions(name, words, worked);
      return choiceRow(upper(name), options, pickOn(name, options, worked, shape), option => `data-pick="${escapeHtml(name)}" data-option="${escapeHtml(option)}"`, !live,
        worked.fixed.has(name) ? fixedBy(nameOf(spec.variants?.[state.version.variant]) ?? variant) : null);
    }),
    ...worked.switches.map(name => choiceRow(upper(name), ['on', 'off'], shape.switches?.[name] === false ? 'off' : 'on',
      option => `data-switch="${escapeHtml(name)}" data-option="${option}"`, !live)),
  ];

  const why = live ? '' : `<p class="note stand-in">${probe ? 'Stand-ins: this probe doesn’t take sizes yet.' : 'Stand-ins: no probe builds this object yet.'}</p>`;
  // Triangles: the size class's budget, and the model's count against it
  const triangles = spec.triangleRange ? '<div data-triangles></div>' : '';
  const body = `<div class="shape-controls${live ? '' : ' stand-ins'}">${why}${sliders.join('')}${more}${rows.length ? `<div class="shape-picks">${rows.join('')}</div>` : ''}</div>${triangles}${resetSlot(changedCount(object))}`;
  const title = from === 'probe' ? `Read from the probe’s copy of the spec (${escapeHtml(probe.spec.status || '')}), until the spec data carries it` : '';
  return sectionHtml('shape', 'Shape', body, { folds, title });
}

// ---- The states of the variant open: a row of buttons under the versions' pictures, in Version (js/object.js
// draws the place for it, "data-state-row"). A state is one of
// the forms a variant takes (sealed, opened), so it sits with the variant and not with the sizes.
const variantOf = (facts, spec) => (facts.variants ? matching(nameOf(spec.variants[state.version.variant]), Object.keys(facts.variants)) ?? null : null);

export async function fillState(root) {
  const object = state.object;
  const places = [...(root?.querySelectorAll('[data-state-row]') || [])];
  if (!object || !places.length) return;
  const spec = specOf(object);
  const [found, probe] = object.experiment || spec.isTemplate ? [null, null] : await Promise.all([factsOf(object), probeOf(object)]);
  if (state.object !== object) return;
  const states = found ? resolve(found.facts, variantOf(found.facts, spec)).states : [];
  const on = (state.version.state && states.find(name => name === state.version.state)) || states[0];
  const html = states.length ? `<section class="version-column"><div class="section-head">State</div><div class="format-choice states">${states.map(name =>
    `<button data-shape-state="${escapeHtml(name)}"${name === on ? ' class="on"' : ''}${probe ? '' : ' disabled'}>${escapeHtml(upper(name))}</button>`).join('')}</div></section>` : '';
  places.forEach(place => { if (place.innerHTML !== html) place.innerHTML = html; });
}

// The option a pick shows: the variant's own where it fixes the pick, else the one chosen here (while the variant
// offers it), else the variant's own, else the first listed.
const pickOn = (name, options, worked, shape = {}) => {
  const own = worked.picks[name] && (matching(worked.picks[name], options) || worked.picks[name]);
  if (worked.fixed?.has(name)) return own;
  return (options.includes(shape.picks?.[name]) ? shape.picks[name] : null) ?? own ?? options[0];
};

// A pick's options as the panel shows them: every option the variant doesn't drop, with a fixed pick's own choice
// among them even where the object's words don't list it
const pickOptions = (name, words, worked) => {
  const options = optionsOf(words, worked.without);
  const own = worked.fixed.has(name) ? pickOn(name, options, worked) : null;
  return own && !options.includes(own) ? [...options, own] : options;
};

const shareText = (def, value) => `${value == null ? '—' : round(value)}, ${def.ratio} of ${escapeHtml(def.of)}`;

// The triangles: a slider through the steps the build offers on its ladder (map part 6 and the shared lists'
// "Triangle steps", proposed 2026-12-05; the probes' ladders since 2026-12-06). The bar runs over the
// version's triangle range, and dragging it aims at a count: the nearest step offered is built, so the bar
// snaps to the counts the build can make, each a dot along its foot. The step's own words say what it does.
// The model as built is step 0, its mark on the bar, where the slider starts. Steps under the range's bottom
// are offered, marked under; none over its top (agreed 2026-12-06). A
// closure (a cap, cork, foil or wax) is counted apart. Where the build has no ladder, or the model is
// damaged (its builds take no steps), the count is shown against the range, read only.
const stepWords = step => (step ? `step ${step > 0 ? '+' : '−'}${Math.abs(step)}` : 'as built');
// The steps offered: those that change something and stay under the range's top. The bottom of a range is a
// guide, not a rule, so a step may go under it, marked so (shared lists, "Triangle steps", agreed 2026-12-06).
// A step the build skips (an up step over the top) is never offered; the others are built with their own skip list.
const offeredOf = (steps, range) => steps.filter(each => !each.skipped && ((each.changes && !(each.over ?? each.triangles > range.hi)) || each.step === 0));
let stepsAsked = 0;
// A phone's sheet and the tools' panel can each hold a Triangles card: the one in view is wanted
const inView = selector => [...document.querySelectorAll(selector)].find(each => !!each.closest('#full-page') === state.fullOpen) ?? null;

export function showTriangles() {
  const card = inView('[data-triangles]');
  const object = state.object, spec = object && specOf(object);
  if (!card || !spec?.triangleRange) return;
  const mine = ++stepsAsked;
  stepsOf(object, state.version, shapeOf(object)).then(found => {
    if (mine !== stepsAsked || !card.isConnected || state.object !== object) return;
    if (found?.steps?.length > 1 && found.range) drawSteps(card, found);
    else drawCount(card, spec, found?.range);
    drawMarked(card);
    noteBaseline(card);
  });
}

// While the picture shows the baseline (js/baseline.js), the bar above is still the detailed model's
function noteBaseline(card) {
  const shown = card.querySelector('.baseline-note');
  if (!state.baseline) return shown?.remove();
  if (!shown) card.insertAdjacentHTML('beforeend', `<p class="note baseline-note">The picture shows the baseline. These are the detailed model's: changing one shows it again.</p>`);
}

// The count alone, read only, against the range. What the range is, and why the bar doesn't move, on its hover
function drawCount(card, spec, range) {
  card.found = card.key = null;
  const [classLow, , classHigh] = spec.triangleRange;
  const fewest = range?.lo ?? classLow, most = range?.hi ?? classHigh;
  const top = state.version.damage ? most * 2 : most;
  const viewer = loadedViewer(), all = viewer?.triangles(), closure = viewer?.closureTriangles?.() || 0;
  const count = all == null ? null : all - closure;
  const along = count == null ? 0 : Math.min(1, Math.max(0, (count - fewest) / (top - fewest)));
  const why = state.version.damage ? 'A damaged model takes no steps: it is built as it is.' : 'This build offers no steps.';
  const title = `${rangeWords(range, fewest, most)}${state.version.damage ? `, and a damaged model up to ${top}` : ''}. ${why}${closure ? ` Its closure adds ${closure}, counted apart.` : ''}`;
  const tail = count == null ? '' : outside(count, { lo: fewest, hi: top }) || ` of ${top}`;
  const html = `<div class="slider off budget" style="--v:${along}" title="${escapeHtml(title)}">
    <span class="slider-fill"></span><span class="slider-name">Triangles</span><b>${count == null ? '—' : count.toLocaleString()}<small>${tail}</small></b></div>`;
  if (card.shown !== html) card.innerHTML = card.shown = html;   // drawn again only when it changes
}

const rangeWords = (range, low, high) => `The ${range?.exception ? 'spec' : 'size class'} allows ${low} to ${high}${range?.glass > 1 ? `, glass ${range.glass} times the class` : ''}`;

// The slider through the steps. Drawn afresh when the steps change (another version or shape), else
// only moved, so a drag is never interrupted. The steps are compared by what they offer, not by which list
// they came in: the picture is built again for a tint or a look too, and the bar then stays as it is.
function drawSteps(card, found) {
  const { steps, range } = found, offered = offeredOf(steps, range);
  const chosen = shapeOf(state.object)?.step ?? 0;
  const on = offered.find(each => each.step === chosen) ?? offered.find(each => each.step === 0);
  // The bar runs over the range, or wider where the model as built falls outside it, so every dot is in reach
  const counts = offered.map(each => each.triangles);
  const low = Math.min(range.lo, ...counts), high = Math.max(range.hi, ...counts);
  const along = alongOf(low, high);
  const closure = (state.object && loadedViewer()?.closureTriangles?.()) || 0;
  const key = JSON.stringify([range, offered.map(each => [each.step, each.triangles, each.what]), closure]);
  card.found = found;
  if (card.key !== key) {
    card.key = key;
    card.shown = null;
    card.scale = [low, high];
    const asBuilt = steps.find(each => each.step === 0);
    const title = `${rangeWords(range, range.lo, range.hi)} · as built ${asBuilt.triangles} · each dot is a step the build can make · double-click for as built${closure ? ` · its closure adds ${closure}, counted apart` : ''}`;
    card.innerHTML = `<label class="slider step-slider" style="--at:${along(asBuilt.triangles)};--v:${along(on.triangles)}" title="${escapeHtml(title)}">
      <span class="slider-fill"></span><i class="slider-mark"></i>
      ${offered.map(each => `<i class="step-dot" style="--t:${along(each.triangles)}"></i>`).join('')}
      <span class="slider-name">Triangles</span>${resetHtml('Back to as built')}<b data-step-count></b>
      <input type="range" data-step-slider min="${low}" max="${high}" step="1" value="${on.triangles}" aria-label="Triangles"></label>
      <p class="note step-what" data-step-what hidden></p>`;
  }
  markStep(card, on, along);
}

const alongOf = (low, high) => count => Math.min(1, Math.max(0, (count - low) / (high - low)));
const outside = (count, range) => (count < range.lo ? `, under ${range.lo}` : count > range.hi ? `, over ${range.hi}` : '');

// The step chosen: the bar's fill, the count against the range's top, and, once a step is taken, what it does
function markStep(card, on, along) {
  const bar = card.querySelector('.step-slider');
  bar.style.setProperty('--v', along(on.triangles));
  const range = card.found.range, tail = outside(on.triangles, range) || ` of ${range.hi}`;
  const shown = card.querySelector('[data-step-count]'), count = `${on.triangles.toLocaleString()}<small>${tail}</small>`;
  if (shown.innerHTML !== count) shown.innerHTML = count;
  shown.classList.toggle('changed', on.step !== 0);
  const what = card.querySelector('[data-step-what]');
  const says = on.step || on.named ? `${upper(stepWords(on.step))}: ${on.what}` : '';   // a named step (a rung) says what it is, as built too
  if (what.textContent !== says) what.textContent = says;
  what.hidden = !says;
}

// The slider moved: the step nearest the count aimed at, among those offered, is built
function onStepInput(input) {
  const card = input.closest('[data-triangles]'), found = card?.found;
  if (!found) return;
  const target = +input.value, offered = offeredOf(found.steps, found.range);
  const on = offered.reduce((best, each) => (Math.abs(each.triangles - target) < Math.abs(best.triangles - target) ? each : best));
  const shape = shapeToChange(state.object);
  const was = shape.step ?? 0;
  if (on.step) shape.step = on.step;
  else delete shape.step;
  if (on.step && on.skip?.length) shape.skip = on.skip;
  else delete shape.skip;
  markStep(card, on, alongOf(...card.scale));
  if (on.step === was) return;
  refresh();
  told({ step: true });
}

// The pieces a step moved into the texture can't be pointed at on the model: they are named here, and a
// click picks one as a click on the model would
function drawMarked(card) {
  const marked = loadedViewer()?.markedParts?.() || [];
  const key = JSON.stringify(marked), shown = card.querySelector('.marked-parts');
  if (shown?.dataset.key === key || (!shown && !marked.length)) return;   // drawn only when it changes, so a click lands
  shown?.remove();
  if (!marked.length) return;
  card.insertAdjacentHTML('beforeend', `<p class="note marked-parts" data-key="${escapeHtml(key)}">In the texture now: ${marked.map(({ name, part, on }) =>
    `<button data-marked-part="${escapeHtml(part)}"${on != null ? ` data-marked-on="${escapeHtml(on)}" title="Printed on ${escapeHtml(on)}"` : ''}>${escapeHtml(upper(name))}</button>`).join(', ')}</p>`);
}

document.addEventListener('picture-changed', showTriangles);

// No spec yet: the template's sizes, as stand-ins.
function templateHtml(spec, folds) {
  return sectionHtml('shape', 'Shape', `<div class="stand-ins">${sizesOf(spec).map(size => sliderHtml(String(size.row), size.name, 50, 0, 100, 50, { off: true })).join('')}</div>`, { folds });
}

// A spec, but no facts to build from: its sizes as stand-ins.
function noFactsHtml(spec, folds) {
  const rows = sizesOf(spec);
  return sectionHtml('shape', 'Shape', `<div class="stand-ins"><p class="note stand-in">Stand-ins: no probe builds this object yet.</p>${rows.filter(size => size.slides).map(size => sliderHtml(size.name, size.name, size.standard, size.low, size.high, size.standard, { off: true })).join('')}</div>`, { folds });
}

// ---- A part picked on the model (click to edit; map part 3, Named parts, proposed 2026-12-05)
// A part finds its controls by name: the sizes that name it ("wheel diameter" is the wheel's), and the pick
// or switch of that name. A repeat's number is left off ("caster 2" is a caster), and a plural matches its
// singular ("ears", "ear width"). Failing the whole name, its last word ("stay tab", "tab length"), then any
// of its words ("seat frame", "seat depth"). Its controls stay as they are; the rest of the sizes and the
// picks fade, and a line at the top names the part. The body, where no size names it, is the whole shape.

let focus = null;   // {object, part}

const singular = word => (word.length > 3 && word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word);
const wordsOf = text => String(text).toLowerCase().split(',')[0].trim().split(/\s+/).filter(Boolean).map(singular);
const holds = (name, run) => {
  const words = wordsOf(name);
  for (let i = 0; i + run.length <= words.length; i++) if (run.every((word, j) => words[i + j] === word)) return true;
  return false;
};
const baseOf = part => String(part).replace(/\s+\d+$/, '');
export function controlsOf(part, names, parts = []) {
  const base = wordsOf(baseOf(part));
  // A control named for another part is that part's, not this one's ("neck label" isn't the body label's)
  const others = new Set(parts.map(baseOf).filter(other => other !== baseOf(part)).map(other => wordsOf(other).join(' ')));
  const free = names.filter(name => !others.has(wordsOf(name).join(' ')));
  for (const run of [base, base.slice(-1), ...base.slice(0, -1).map(word => [word])]) {
    const found = free.filter(name => run.length && holds(name, run));
    if (found.length) return found;
  }
  return [];
}

// Picks a part, or none; drawn at once if the Shape panel is showing, else when it is next drawn.
export function focusPart(part) {
  focus = part == null ? null : { object: state.object, part };
  showFocus();
}

// Where the panel's controls are: the box it was drawn in, or, once the tools have moved its sections into their
// stack (js/full-page.js), that stack, which holds the other groups' sections too. "own" leaves those out.
const panelOf = () => {
  const body = drawn?.body;
  return body && !body.firstElementChild && body.stackedIn ? body.stackedIn : body;
};
const own = element => !element.closest('[data-group]:not([data-group="shape"])');

function showFocus() {
  const panel = panelOf();
  if (!panel?.isConnected) return;
  panel.querySelector('.part-focus')?.remove();
  panel.classList.remove('focused');
  panel.querySelectorAll('.for-part').forEach(row => row.classList.remove('for-part'));
  if (!focus || focus.object !== drawn.object || drawn.object !== state.object) return;

  const rows = [
    ...[...panel.querySelectorAll('input[data-shape-size]')].filter(own).map(input => [input.dataset.shapeSize, [input.closest('.slider')]]),
    ...[...panel.querySelectorAll('dt[data-size-row]')].map(cell => [cell.dataset.sizeRow, [...panel.querySelectorAll(`[data-size-row="${CSS.escape(cell.dataset.sizeRow)}"]`)]]),
    ...[...panel.querySelectorAll('.choice-row')].filter(own).map(row => {
      const button = row.querySelector('[data-pick], [data-switch]');
      return button ? [button.dataset.pick ?? button.dataset.switch, [row]] : null;
    }).filter(Boolean),
  ];
  const found = new Set(controlsOf(focus.part, rows.map(([name]) => name), loadedViewer()?.partNames?.() || []));
  const whole = !found.size && /^body\b/.test(focus.part);
  const name = escapeHtml(upper(focus.part));
  const line = whole ? 'The main shape: every size' : found.size ? `${found.size} ${found.size > 1 ? 'controls name it' : 'control names it'}` : 'No size, pick or switch names it';
  const focusLine = `<div class="part-focus"><span><b>${name}</b><small>${line}</small></span><button data-part-clear>Show all</button></div>`;
  const shapeFirst = panel.querySelector(':scope > [data-group="shape"]');   // in the tools' stack, over Shape's first
  if (shapeFirst) shapeFirst.insertAdjacentHTML('beforebegin', focusLine);
  else panel.insertAdjacentHTML('afterbegin', focusLine);
  if (shapeFirst) panel.querySelector('.part-focus').dataset.group = 'shape';
  if (whole) return;
  panel.classList.add('focused');
  let first = null;
  for (const [control, elements] of rows) {
    if (!found.has(control)) continue;
    elements.forEach(element => element.classList.add('for-part'));
    first ??= elements[0];
    const section = elements[0].closest('.fold');
    if (section && !section.classList.contains('open')) {
      section.classList.add('open');
      section.querySelector('.fold-head')?.setAttribute('aria-expanded', 'true');
    }
  }
  panel.scrollTop = 0;   // the part's name in view, then its first control if it is further down
  first?.scrollIntoView({ block: 'nearest' });
}

document.addEventListener('pick-part', ({ detail }) => focusPart(detail.part));

// ---- Changing it

// The shape being changed: kept per object, for the variant it was changed on. Choosing another variant
// starts it over, since a preset moves every slider.
function shapeToChange(object) {
  let shape = shapeOf(object);
  if (!shape) shape = state.shapes[object.id] = { variant: state.version.variant, sizes: {}, picks: {}, switches: {}, curves: {} };
  return shape;
}

const told = detail => document.dispatchEvent(new CustomEvent('shape-changed', { detail }));

// A point dragged on the model (js/outline.js): its sizes, in mm, and a curve's middle, {out, up}. As a
// slider's move would, each size back at its standard is let go of, and the panel follows in place.
export function setFromOutline(object, { sizes = {}, curves = {} }) {
  const spec = specOf(object), facts = spec.facts;
  const variant = facts?.variants ? matching(nameOf(spec.variants[state.version.variant]), Object.keys(facts.variants)) ?? null : null;
  const standard = facts ? resolve(facts, variant).standard : {};
  const shape = shapeToChange(object);
  for (const [name, value] of Object.entries(sizes)) {
    if (standard[name] != null && Math.abs(standard[name] - value) < 1e-6) delete shape.sizes[name];
    else shape.sizes[name] = value;
  }
  for (const [id, curve] of Object.entries(curves)) (shape.curves ??= {})[id] = curve;
  if (drawn?.object === object) refresh();
  told({ sizes: true });
}

// The sizes as built now, in mm, every one: where a drag starts from
export function sizesNow(object) {
  const spec = specOf(object), facts = spec.facts;
  if (!facts) return {};
  const variant = facts.variants ? matching(nameOf(spec.variants[state.version.variant]), Object.keys(facts.variants)) ?? null : null;
  return resolve(facts, variant, shapeOf(object)?.sizes).sizes;
}

// A slider moved: its value and the shares that follow it change in place, so the drag is never
// interrupted, and the model is built again.
export function onShapeInput(e) {
  const step = e.target.closest('input[data-step-slider]');
  if (step) {
    onStepInput(step);
    return true;
  }
  const slider = e.target.closest('input[data-shape-size]');
  if (!slider || !drawn || drawn.object !== state.object) return false;
  const name = slider.dataset.shapeSize, value = +slider.value;
  const shape = shapeToChange(drawn.object);
  const standard = resolve(drawn.facts, drawn.variant).standard[name];
  if (value === standard) delete shape.sizes[name];
  else shape.sizes[name] = value;
  refresh();
  told({ sizes: true });
  return true;
}

// The parts of the panel that follow the sizes: each slider's place and value, ranges whose ends are other
// sizes, the shares, and the count of changes.
function refresh() {
  const panel = panelOf();
  if (!panel?.isConnected) return;
  const shape = shapeOf(drawn.object) || {};
  const worked = resolve(drawn.facts, drawn.variant, shape.sizes);
  [...panel.querySelectorAll('input[data-shape-size]')].filter(own).forEach(input => {
    const name = input.dataset.shapeSize, def = worked.defs[name];
    const range = def && rangeOf(def, worked.sizes);
    const value = worked.sizes[name], standard = worked.standard[name];
    const row = input.closest('.slider');
    if (range) {
      input.min = range[0];
      input.max = range[1];
      row.title = rangeTitle(range[0], range[1], standard);
    }
    const along = number => (+input.max > +input.min ? (number - input.min) / (input.max - input.min) : 0);
    row.style.setProperty('--v', along(value));
    row.style.setProperty('--at', along(standard));
    const shown = row.querySelector('[data-value-of]');
    shown.textContent = round(value);
    shown.classList.toggle('changed', value !== standard);
  });
  panel.querySelectorAll('[data-share-of]').forEach(cell => {
    const name = cell.dataset.shareOf;
    cell.innerHTML = shareText(worked.defs[name], worked.sizes[name]);
  });
  const changed = changedCount(drawn.object);
  const slot = panel.querySelector('[data-reset-slot]');
  if (slot) slot.innerHTML = resetButton(changed);
}

// A double-click on a slider puts its size back to the standard, as a drag back there would; on the
// triangles, back to the model as built.
document.addEventListener('dblclick', e => resetSlider(e.target.closest('.slider')));

function resetSlider(row) {
  const step = row?.classList.contains('step-slider') && row.querySelector('input[data-step-slider]');
  if (step) {
    const asBuilt = step.closest('[data-triangles]')?.found?.steps.find(each => each.step === 0);
    if (asBuilt) {
      step.value = asBuilt.triangles;
      step.dispatchEvent(new Event('input', { bubbles: true }));
    }
    return;
  }
  const input = row?.querySelector('input[data-shape-size]');
  if (!input || input.disabled || !drawn || drawn.object !== state.object) return;
  input.value = resolve(drawn.facts, drawn.variant).standard[input.dataset.shapeSize];
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

// A click in the panel: a state, a pick or switch, the other sizes' line, or back to standard. True if it was one.
export function onShapeClick(e) {
  const on = selector => e.target.closest(selector);
  const object = state.object;
  if (!object) return false;
  const reset = on('[data-slider-reset]');
  if (reset) {
    e.preventDefault();   // inside the slider's label: not a click on its control
    resetSlider(reset.closest('.slider'));
    return true;
  }
  const more = on('[data-more-sizes]');
  if (more) {
    moreOpen = !moreOpen;
    more.setAttribute('aria-expanded', moreOpen);
    more.nextElementSibling?.classList.toggle('folded', !moreOpen);
    return true;
  }
  const stateButton = on('[data-shape-state]');
  if (stateButton && !stateButton.disabled) {
    state.version.state = stateButton.dataset.shapeState;
    stateButton.parentElement.querySelectorAll('button').forEach(button => button.classList.toggle('on', button === stateButton));
    told({ state: true });
    return true;
  }
  const choice = on('[data-pick], [data-switch]');
  if (choice && !choice.disabled && drawn?.object === object) {
    const shape = shapeToChange(object), option = choice.dataset.option;
    const worked = resolve(drawn.facts, drawn.variant, shape.sizes);
    if (choice.dataset.pick) {
      const name = choice.dataset.pick;
      const standard = pickOn(name, pickOptions(name, drawn.facts.picks[name], worked), worked);
      if (option === standard) delete shape.picks[name];
      else shape.picks[name] = option;
    } else if (option === 'on') {
      delete shape.switches[choice.dataset.switch];
    } else {
      shape.switches[choice.dataset.switch] = false;
    }
    choice.parentElement.querySelectorAll('button').forEach(button => button.classList.toggle('on', button === choice));
    refresh();
    told({ picks: true });
    return true;
  }
  const marked = on('[data-marked-part]');
  if (marked) {
    loadedViewer()?.choosePart(marked.dataset.markedPart, marked.dataset.markedOn ?? null);
    document.dispatchEvent(new CustomEvent('pick-part', { detail: { part: marked.dataset.markedPart } }));
    return true;
  }
  if (on('[data-part-clear]')) {
    focusPart(null);
    loadedViewer()?.choosePart(null);
    return true;
  }
  if (on('[data-shape-reset]')) {
    delete state.shapes[object.id];
    told({ version: true });
    return true;
  }
  return false;
}
