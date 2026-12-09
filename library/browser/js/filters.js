// The filters: the word Filter in the bottom left corner, under the column, and a panel of filters that takes the
// column over (the owner's pick of mockups/filter-panel.html, 2026-12-08: way 1, opened by pointing).
//
// Pointing at the word opens the panel over the column, as the search's matches take it; it stays while the
// pointer is on the word or the panel, so filters can be ticked, and goes a quarter second after the pointer
// leaves both. A click or a tap opens and shuts it too (a touch screen can't point). With filters on, how many
// shows at the right, just before a ✕ that clears them.
//
// Five lists, ticked on and off, each choice with how many objects it would show:
//   Has         Spec, Model
//   Material    the object's main material, from docs/tags.md (proposed; only Packaging is tagged so far, 2026-12-09)
//   Size        its size class, from the same list
//   Group       the library's groups
//   Model from  where an object's model comes from: Scout, Imported, Probe, Bare prompt, ...
// An object not tagged yet has no material or size, so ticking one leaves it out.
// Choices in one list widen it (Scout or Pack); lists narrow each other (a model, in Paper). The gallery, the
// search's results and names, and the category links show only what is left; a category left empty goes, and
// when the group in view is left empty the gallery goes to the first group that still has something. The full
// page's small gallery shows everything. Nothing is kept for the next visit.
import { groups, objects, escapeHtml } from './catalog.js';
import { state, el } from './state.js';
import { modelSourceOf } from './models.js';
import { runSearch } from './results.js';

const LISTS = [['has', 'Has'], ['material', 'Material'], ['size', 'Size'], ['group', 'Group'], ['from', 'Model from']];
const chosen = Object.fromEntries(LISTS.map(([key]) => [key, new Set()]));
const SIZES = ['Tiny', 'Small', 'Medium', 'Large', 'Huge'];
const capital = text => (text ? text[0].toUpperCase() + text.slice(1) : null);

// ---- What each object has

// Where an object's model comes from. A spec's object has one where a probe is served for it (or a test model
// stands in), known a moment after the page opens from the probes' list alone: no probe is read and no model
// built to count them (js/models.js, modelSourceOf).
const facts = new Map();
const factsOf = object => {
  if (!facts.has(object)) {
    const made = object.experiment;
    facts.set(object, { spec: object.started, from: made ? made.levelName : null, group: object.group.name,
      material: capital(object.tags?.material[0]), size: capital(object.tags?.size) });
  }
  return facts.get(object);
};
const probesRead = Promise.all(objects.filter(object => object.started && !object.experiment).map(async object => {
  const from = await modelSourceOf(object).catch(() => null);
  if (from) factsOf(object).from = from;
}));

const hasChoice = (fact, choice) => (choice === 'Spec' ? fact.spec : choice === 'Model' ? !!fact.from : false);
const fits = (fact, skip) => LISTS.every(([key]) => {
  if (key === skip || !chosen[key].size) return true;
  return key === 'has' ? [...chosen.has].some(choice => hasChoice(fact, choice)) : chosen[key].has(fact[key]);
});

export const filtering = () => LISTS.some(([key]) => chosen[key].size);
export const passes = object => !filtering() || fits(factsOf(object));
// A category's objects, and a group's categories, that the filters leave
export const shownObjects = category => (filtering() ? category.objects.filter(passes) : category.objects);
export const shownCategories = group => (filtering() ? group.categories.filter(category => category.objects.some(passes)) : group.categories);


// ---- The word and the panel

const corner = el.filter, panel = el.filterPanel, word = el.filterWord, count = el.filterCount, clear = el.filterClear;
const isOpen = () => el.app.classList.contains('filter-open');
export const filterShowing = () => filtering() || isOpen();

function setOpen(open) {
  if (open && !isOpen()) drawPanel();
  el.app.classList.toggle('filter-open', open);
  word.setAttribute('aria-expanded', open);
}

// Each choice with how many objects it would show, given the other lists' choices
function drawPanel() {
  const all = objects.map(factsOf);
  // Each list's values, most first; sizes smallest first. Only what some object has.
  const byCount = key => {
    const values = [...new Set(all.map(fact => fact[key]).filter(Boolean))];
    const many = value => all.filter(fact => fact[key] === value).length;
    return values.sort((a, b) => many(b) - many(a));
  };
  const choices = { has: ['Spec', 'Model'], material: byCount('material'), size: SIZES.filter(size => all.some(fact => fact.size === size)),
    group: groups.map(group => group.name), from: byCount('from') };
  panel.innerHTML = LISTS.map(([key, title]) => {
    const pool = all.filter(fact => fits(fact, key));
    const rows = choices[key].map(choice => {
      const n = pool.filter(fact => (key === 'has' ? hasChoice(fact, choice) : fact[key] === choice)).length;
      const on = chosen[key].has(choice);
      return `<button class="filter-choice${on ? ' on' : ''}" data-list="${key}" data-choice="${escapeHtml(choice)}" aria-pressed="${on}"${!n && !on ? ' disabled' : ''}>${escapeHtml(choice)}<span class="filter-n">${n.toLocaleString()}</span></button>`;
    }).join('');
    return `<section><h3>${title}</h3><div class="filter-choices">${rows}</div></section>`;
  }).join('');
}

// The filters changed: the panel's counts, the corner, and the gallery built again for what is left
function changed() {
  drawPanel();
  const n = LISTS.reduce((sum, [key]) => sum + chosen[key].size, 0);
  count.textContent = n || '';
  clear.hidden = !n;
  corner.classList.toggle('on', !!n);
  // The group in view left empty: the first group that still has something
  if (state.group && !shownCategories(state.group).length) state.group = groups.find(group => shownCategories(group).length) || state.group;
  if (state.category && !shownCategories(state.group).includes(state.category)) state.category = null;
  runSearch();
}

panel.addEventListener('click', e => {
  const button = e.target.closest('.filter-choice');
  if (!button || button.disabled) return;
  const set = chosen[button.dataset.list];
  set.has(button.dataset.choice) ? set.delete(button.dataset.choice) : set.add(button.dataset.choice);
  changed();
});

clear.addEventListener('click', () => {
  for (const [key] of LISTS) chosen[key].clear();
  changed();
});

// Pointing opens it, and it stays while the pointer is on the word or the panel; leaving both puts it away
// after a short grace, so crossing from one to the other doesn't. A click with a mouse only opens it (it is
// already open from pointing); a tap opens and shuts it.
let shutTimer = 0;
const stay = e => { if (e.pointerType !== 'mouse') return; clearTimeout(shutTimer); setOpen(true); };
const go = e => { if (e.pointerType !== 'mouse') return; clearTimeout(shutTimer); shutTimer = setTimeout(() => setOpen(false), 250); };
for (const part of [corner, panel]) {
  part.addEventListener('pointerenter', stay);
  part.addEventListener('pointerleave', go);
}
const toggle = e => setOpen(e.pointerType === 'mouse' || !isOpen());
word.addEventListener('click', toggle);
count.addEventListener('click', toggle);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) setOpen(false); });

// Once the probes are known, the counts (and a filter on models already on) take them in
probesRead.then(() => {
  if (isOpen()) drawPanel();
  if (filtering()) changed();
});
