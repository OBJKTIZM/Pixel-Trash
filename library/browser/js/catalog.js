// The catalog: groups, their categories, and the objects in each. Built from catalog-data.js,
// which build.py writes from docs/objects.md.
import data from './catalog-data.js';
import { specs } from './specs-data.js';
import { loadExperiment } from './experiments.js';

export const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
export const capitalize = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
// An object's name as HTML for a title. An experiment's model ends in its level, "(one shot)", which is set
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
        also: specs[id]?.also || ALSO_CALLED[plainName] || [],
        started: !!specs[id],                           // has a spec file: marked with a dot in the galleries
      };
    });
    return category;
  });
  return group;
});

// The spec-weight experiment's models, when the server shows them (js/experiments.js): a group of their own,
// a category for each level, so the library's own objects and its data stay as they are.
const experiment = await loadExperiment();
if (experiment) {
  const group = { id: 'experiments', name: 'Experiments', categories: [], experiment: true };
  group.categories = experiment.levels.map(level => {
    const category = { id: slug(level.name), name: level.name, group, objects: [] };
    category.objects = level.objects.map(made => {
      const plainName = `${made.name} (${level.short})`;
      return {
        id: slug(plainName), name: capitalize(plainName), plainName, category, group, also: [], started: false,
        experiment: { ...made, level: level.key, levelName: level.name, short: level.short },
      };
    });
    return category;
  });
  groups.push(group);
  // The owner's picks: a library object with no spec shows its picked scout model (js/experiments.js)
  for (const own of groups.flatMap(each => each.categories).flatMap(each => each.objects)) {
    if (!own.experiment && !own.started && experiment.picked[own.plainName]) own.experiment = experiment.picked[own.plainName];
  }
  // The pack's code (js/experiments.js, 2026-12-08, the owner's ask): each model on the library object it is for, as
  // its model where the object shows nothing else, or else as a second tile just after it in the same category
  const library = groups.filter(each => !each.experiment).flatMap(each => each.categories).flatMap(each => each.objects);
  for (const made of experiment.trailerPark) {
    const own = library.find(each => each.plainName === made.base);
    if (!own) continue;
    if (!own.experiment && !own.started) {
      own.experiment = { ...made, picked: true };
      continue;
    }
    const plainName = `${own.plainName} (${made.short})`;
    const beside = { id: slug(plainName), name: capitalize(plainName), plainName, category: own.category, group: own.group, also: [], started: false, experiment: made };
    own.category.objects.splice(own.category.objects.indexOf(own) + 1, 0, beside);
  }
}

export const categories = groups.flatMap(group => group.categories);
export const objects = categories.flatMap(category => category.objects);

const objectsById = new Map();
for (const object of objects) if (!objectsById.has(object.id)) objectsById.set(object.id, object);
export const objectById = id => objectsById.get(id);

// The spec editor's page for an object.
export const editorLink = object => 'editor.html#o=' + object.id;
