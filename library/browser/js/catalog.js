// The catalog: groups, their categories, and the objects in each. Built from catalog-data.js,
// which build.py writes from docs/objects.md.
import data from './catalog-data.js';
import { specIndex } from './specs-index.js';
import { loadExperiment } from './experiments.js';

export const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
export const capitalize = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
// An object's name as HTML for a title. An experiment's model ends in its level, "(imported)", which is set
// quieter: thin and dim (the .level span in app.css).
export const nameHtml = object => {
  const [, plain = object.name, level = ''] = /^(.*?)( \([^)]*\))?$/.exec(object.name);
  return escapeHtml(plain) + (object.experiment && level ? `<span class="level">${escapeHtml(level)}</span>` : escapeHtml(level));
};
export const escapeHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Other names people search by. A sample, for objects with no spec yet: a spec brings its own list.
const ALSO_CALLED = {
  'refrigerator': ['fridge', 'icebox'],
  'couch': ['sofa', 'settee'],
  'loveseat': ['sofa'],
  'CRT console TV': ['television', 'tube TV'],
  'CRT tabletop TV': ['television', 'tube TV'],
  'flat-panel TV': ['television', 'flatscreen'],
  'portable TV': ['television'],
  'cardboard box': ['carton'],
  'filled trash bag': ['garbage bag', 'bin bag'],
  'dumpster': ['skip', 'garbage bin'],
  'metal trash can': ['garbage can', 'bin'],
  'plastic trash can': ['garbage can', 'bin'],
  'shopping cart': ['trolley'],
  'car tire': ['tyre'],
  'truck tire': ['tyre'],
  'cigarette butt': ['stub'],
  'oil drum': ['barrel', '55 gallon drum'],
  'five-gallon bucket': ['pail'],
  'flip phone': ['cell phone', 'mobile'],
  'smartphone': ['cell phone', 'mobile'],
  'washing machine': ['washer'],
  'clothes dryer': ['dryer'],
  'range': ['stove', 'cooker'],
  'traffic cone': ['pylon'],
  'arcade cabinet': ['video game'],
  'VHS tape': ['videotape'],
  'paper cup': ['coffee cup'],
  'foam cup': ['styrofoam cup'],
  'foam plate': ['styrofoam plate'],
  'foam packing block': ['styrofoam'],
  'plastic drink bottle': ['soda bottle', 'water bottle'],
  'mattress': ['bed'],
  'hubcap': ['wheel cover'],
  'propane tank': ['gas bottle'],
  'hard hat': ['helmet'],
  'shotgun shell': ['ammo'],
  'ammo can': ['ammo box'],
  'wheelbarrow': ['barrow'],
  'boombox': ['ghetto blaster', 'stereo'],
  'plastic flamingo': ['lawn flamingo', 'pink flamingo'],
  'garden gnome': ['lawn gnome'],
  'mobile home skirting': ['trailer skirting'],
};

export const groups = data.groups.map(source => {
  const group = { id: slug(source.name), name: source.name, categories: [] };
  group.categories = source.cats.map(sourceCategory => {
    const category = { id: slug(sourceCategory.name), name: sourceCategory.name, group, objects: [] };
    category.objects = sourceCategory.objects.map(plainName => {
      const id = slug(plainName);
      return {
        id,
        name: capitalize(plainName),
        plainName,                                      // as written in objects.md
        category,
        group,
        also: specIndex[id]?.also || ALSO_CALLED[plainName] || [],
        started: Object.hasOwn(specIndex, id),                          // has a spec file: marked with a dot in the galleries
        tags: data.tags?.[plainName] || null,           // {material: [main, ...], size} from docs/tags.md, for the filters; null where not tagged yet
      };
    });
    return category;
  });
  return group;
});

// The models made so far, outside the specs (js/experiments.js). Since 2026-12-09 (the owner's ask) there is no
// Experiments group: every model sits in its object's own category, and only what waits for the owner is set apart.
// - An object shows the owner's pick: a scout model, the cup's ladder, a pack file or, where it showed nothing
//   else, the pack's code (pack/trailer-park/). A model that is the one its object shows has no tile of its own,
//   and nor has a probe's built-to-spec model, since the object shows its probe.
// - An object no pick ruled on shows its model all the same (2026-12-26, the owner's ask: the site works by its
//   categories, and every model is taken as approved): its scout model, the latest take where it has several.
//   picks.json only chooses between takes now. Until then such models waited in Review, half of all there were.
// - Every other model of an object, from the other tests (bare prompt, imported) and the scout takes its object
//   doesn't show, is a tile just after its object, named for itself and its level: "Couch (scout)". A second tile
//   of the same name is numbered: "Traffic cone (imported 2)", as two imported models can share an object.
// - Review, a group of its own at the end, shows only while it holds something: No object yet, the models whose
//   object the library's list (docs/objects.md) doesn't have.
// The scout's names that the library words differently
// (and one that is a state of a library object, not an object: it sits beside that object)
const LIBRARY_NAME = { 'claw hammer': 'hammer', 'work glove': 'glove', 'tv remote': 'remote control', 'table fan': 'desk fan', 'snagged plastic shopping bag': 'plastic shopping bag' };
const experiment = await loadExperiment();
if (experiment) {
  const library = groups.flatMap(each => each.categories).flatMap(each => each.objects);
  const byName = new Map(library.map(own => [own.plainName.toLowerCase(), own]));
  const ownOf = name => byName.get(LIBRARY_NAME[name.toLowerCase()] ?? name.toLowerCase());
  // The owner's picks: a library object with no spec shows its picked model
  for (const own of library) {
    if (!own.experiment && !own.started && experiment.picked[own.plainName]) own.experiment = experiment.picked[own.plainName];
  }
  // The pack's code (2026-12-08, the owner's ask): each model on the library object it is for, as its model where
  // the object shows nothing else, or else as a tile just after it
  const after = new Map();   // the object -> the last tile set after it, so tiles keep their order
  const taken = new Set(library.map(own => own.id));
  // A tile's name, numbered when one of that name is already there: "Traffic cone (imported 2)"
  const unique = plainName => {
    let name = plainName;
    for (let n = 2; taken.has(slug(name)); n++) name = plainName.replace(/\)$/, ` ${n})`);
    taken.add(slug(name));
    return name;
  };
  const besides = (own, plainName, made) => {
    plainName = unique(plainName);
    const tile = { id: slug(plainName), name: capitalize(plainName), plainName, category: own.category, group: own.group, also: [], started: false, experiment: made, tags: own.tags };   // another model of the same object: its tags
    const objects = own.category.objects;
    objects.splice(objects.indexOf(after.get(own) || own) + 1, 0, tile);
    after.set(own, tile);
  };
  for (const made of experiment.trailerPark) {
    const own = ownOf(made.base);
    if (!own) continue;
    if (!own.experiment && !own.started) own.experiment = { ...made, picked: true };
    else besides(own, `${own.plainName} (${made.short})`, made);
  }
  // The baselines (js/baseline.js): one made from a probe goes with the spec's object; one built low from the start is
  // its object's model where the object shows nothing else, or else a tile just after it
  for (const own of library) {
    if (own.started && !own.experiment) own.baseline = experiment.baselines.probe[own.id.replaceAll('_', '-')] ?? null;
  }
  for (const made of experiment.baselines.alone) {
    const own = ownOf(made.name);
    if (!own) continue;
    if (!own.experiment && !own.started) own.experiment = { ...made, picked: true };
    else besides(own, `${own.plainName} (${made.short})`, made);
  }
  // No pick ruled on it: an object that still shows nothing shows its scout model, the latest take
  const scout = experiment.levels.find(each => each.key === 'scout');
  const takeOf = name => Number(/ take (\d+)$/.exec(name)?.[1] ?? 1);
  for (const made of scout?.objects || []) {
    const own = ownOf(made.base ?? made.name);
    if (!own || own.started || (own.experiment && !own.experiment.byDefault)) continue;
    if (!own.experiment || takeOf(made.name) > takeOf(own.experiment.name)) own.experiment = { ...made, level: scout.key, levelName: scout.name, short: scout.short, picked: true, byDefault: true };
  }
  // Every other model, by its object
  const review = { id: 'review', name: 'Review', categories: [] };
  const unlisted = { id: 'no_object_yet', name: 'No object yet', group: review, objects: [] };
  review.categories = [unlisted];
  for (const level of experiment.levels) {
    for (const each of level.objects) {
      const made = { ...each, level: level.key, levelName: level.name, short: level.short };
      let plainName = `${made.name} (${level.short})`;
      const own = ownOf(made.base ?? made.name);
      const shown = own?.experiment;
      if (level.key === 'full' || (shown && shown.level === made.level && shown.name === made.name)) continue;   // the object shows it
      // Another test's model of an object that shows nothing is its model too, as a scout's is above
      if (own && !shown && !own.started) { own.experiment = { ...made, picked: true, byDefault: true }; continue; }
      if (own) { besides(own, plainName, made); continue; }
      plainName = unique(plainName);
      unlisted.objects.push({ id: slug(plainName), name: capitalize(plainName), plainName, category: unlisted, group: review, also: [], started: false, experiment: made });
    }
  }
  if (review.categories.some(each => each.objects.length)) {
    review.categories = review.categories.filter(each => each.objects.length);
    groups.push(review);
  }
}

export const categories = groups.flatMap(group => group.categories);
export const objects = categories.flatMap(category => category.objects);

const objectsById = new Map();
for (const object of objects) if (!objectsById.has(object.id)) objectsById.set(object.id, object);
export const objectById = id => objectsById.get(id);

// The spec editor's page for an object.
export const editorLink = object => 'editor.html#o=' + object.id;
