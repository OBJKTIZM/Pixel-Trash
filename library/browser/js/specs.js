// Reading a spec: its versions, its sizes, and the spec as text for a generator.
import { specIndex } from './specs-index.js';
import { template } from './spec-template.js';
import { state } from './state.js';
import { modelOnlySpec } from './experiments.js';

// The page starts with the specs' index alone (js/specs-index.js: which objects have a spec, and their other
// names, for search); each spec is its own file (specs/<object id>.json), read when its object is about to open
// (2026-12-09, review piece 10; build.py writes both). Until then every spec came in one file with the gallery,
// 324 KB for 20. loadSpec(object) reads it, once; specOf(object) answers from what is read, so whatever opens an
// object waits for loadSpec first (js/object.js, openObject; js/models.js, for the models and tiles' stills).
const loaded = new Map(), asked = new Map();
export const hasSpec = id => Object.hasOwn(specIndex, id);
export const specReady = object => !object || !hasSpec(object.id) || loaded.has(object.id);
export function loadSpec(object) {
  if (specReady(object)) return Promise.resolve();
  if (!asked.has(object.id)) {
    const file = new URL(`specs/${object.id}.json?v=${specIndex[object.id].v}`, document.baseURI);   // v: a changed spec is never an old copy
    asked.set(object.id, fetch(file).then(answer => (answer.ok ? answer.json() : null))
      .then(spec => { if (spec) loaded.set(object.id, spec); else asked.delete(object.id); })
      .catch(() => asked.delete(object.id)));   // asked again next time
  }
  return asked.get(object.id);
}

export const specOf = object => loaded.get(object.id) || (object.experiment ? modelOnlySpec(object) : template);

// The three ways one object varies. "list" is where the spec keeps the choices.
export const AXES = [
  { key: 'variant', list: 'variants', title: 'Variant' },
  { key: 'damage', list: 'damage', title: 'Damage' },
  { key: 'look', list: 'looks', title: 'Look' },
];

// A choice is a name, or a row that starts with one.
const nameOf = choice => (Array.isArray(choice) ? choice[0] : choice);

// A version in words: "Tall 16 oz · Whole · New".
export function versionText(spec, version = state.version) {
  return versionNames(spec, version).join(' · ');
}

// The same, as a list: the variant, the damage and the look.
export const versionNames = (spec, version = state.version) => AXES.map(axis => nameOf(spec[axis.list][version[axis.key]]));

// What a variant goes without (format 7, agreed 2026-12-05): the names in its block's "without", in lower
// case. Besides parts and sizes, these can be a damage it can't take (the early range isn't shattered) or one
// choice of a pick (a contractor bag has no drawstring), which the browser hides for that variant.
export function withoutOf(spec, variant = state.version.variant) {
  const blocks = spec?.facts?.variants;
  if (!blocks) return new Set();
  const name = String(nameOf(spec.variants[variant]) ?? '').toLowerCase();
  const key = Object.keys(blocks).find(each => each.toLowerCase() === name);
  const list = key && blocks[key]?.without;
  return new Set((Array.isArray(list) ? list : []).map(each => String(each).toLowerCase().trim()));
}

// Whether a variant can't take a damage, by the damage's place in the spec's list
export const damageGone = (spec, variant, damage) => damage > 0 && withoutOf(spec, variant).has(String(nameOf(spec.damage[damage])).toLowerCase());

// Each zone's tint choices (format 7, written like picks, the default first): {glass: ["brown", "green", "clear"]}.
// A variant may set its own, written inside it the same way (agreed 2026-12-06): for the version's variant,
// they replace the object's in those zones. A zone the object has no tint for is left out.
const tintWords = words => String(words).split(/,\s*(?:or\s+)?|\s+or\s+/).map(word => word.trim()).filter(Boolean);
export function tintChoices(spec, variant = state.version?.variant ?? 0) {
  const own = spec?.facts?.tints || {};
  const name = String(nameOf(spec?.variants?.[variant]) ?? '').toLowerCase();
  const variants = spec?.facts?.variants || {};
  const key = Object.keys(variants).find(each => each.toLowerCase() === name);
  const theirs = Object.fromEntries(Object.entries((key && variants[key]?.tints) || {}).filter(([zone]) => zone in own));
  return Object.fromEntries(Object.entries({ ...own, ...theirs }).map(([zone, words]) => [zone, tintWords(words)]));
}

// Each zone's default tint, the first of its choices: {glass: "brown", ...}.
export const defaultTints = (spec, variant) => Object.fromEntries(Object.entries(tintChoices(spec, variant)).map(([zone, words]) => [zone, words[0]]));

// The tints chosen in the Texture tab that the version's variant offers: a choice made on another variant
// that this one doesn't offer gives way to this one's default, and comes back on that variant.
export function chosenTints(object, variant = state.version?.variant ?? 0) {
  const choices = tintChoices(specOf(object), variant);
  return Object.fromEntries(Object.entries(state.tints[object.id] || {}).filter(([zone, word]) => choices[zone]?.includes(word)));
}

// The tints a build is told: those chosen, and the variant's own defaults where they differ from the
// object's, so a variant's color shows even on a build that knows only the object's tints
export function buildTints(object, variant = state.version?.variant ?? 0) {
  const spec = specOf(object), objects = Object.fromEntries(Object.entries(spec?.facts?.tints || {}).map(([zone, words]) => [zone, tintWords(words)[0]]));
  return Object.fromEntries(Object.entries(tintsOf(object, variant)).filter(([zone, word]) => word !== objects[zone] || zone in chosenTints(object, variant)));
}

// Each zone's tint as chosen in the Texture tab, else its variant's default.
export const tintsOf = (object, variant) => ({ ...defaultTints(specOf(object), variant), ...chosenTints(object, variant) });

const firstNumber = text => {
  const found = String(text).match(/\d+(\.\d+)?/);
  return found ? +found[0] : null;
};

// The spec's sizes, read for the sliders. A size with a standard and a range ("50 to 70") can be a slider;
// the rest are listed as they are.
export function sizesOf(spec) {
  return spec.sizes.map(([name, standardText, rangeText], row) => {
    const range = String(rangeText).match(/(\d+(?:\.\d+)?)\s*to\s*(\d+(?:\.\d+)?)/);
    const standard = firstNumber(standardText);
    return {
      row, name, standardText, rangeText, standard,
      low: range ? +range[1] : null,
      high: range ? +range[2] : null,
      slides: standard !== null && !!range,
    };
  });
}

// What was changed in the Shape tab for the object's chosen variant: {variant, sizes, picks, switches},
// sizes by name in mm. Null when nothing was, or when it was changed on another variant.
export function shapeOf(object) {
  const shape = state.shapes[object.id];
  return shape && shape.variant === state.version?.variant ? shape : null;
}

// How many sizes, picks and switches have been moved off the standard.
export function changedCount(object) {
  const shape = shapeOf(object);
  return shape ? Object.keys(shape.sizes).length + Object.keys(shape.picks).length + Object.keys(shape.switches).length + Object.keys(shape.curves || {}).length + (shape.step ? 1 : 0) : 0;
}

// What was chosen here: the version, any sizes moved, picks and switches changed, the triangles and the format.
function chosenHere(object, spec) {
  const shape = shapeOf(object);
  const sizes = Object.entries(shape?.sizes || {}).map(([name, value]) => `${name} ${Math.round(value * 10) / 10}`).join(', ');
  const picked = [...Object.entries(shape?.picks || {}).map(([name, option]) => `${name} ${option}`),
    ...Object.entries(shape?.switches || {}).map(([name, on]) => `${name} ${on ? 'on' : 'off'}`)].join(', ');
  const [fewest, , most] = spec.triangleRange || [];
  return [
    `Version: ${versionText(spec)}${state.version?.state ? ', ' + state.version.state : ''}`,
    `Sizes, mm: ${sizes ? 'the variant\'s, with ' + sizes : 'the variant\'s'}`,
    ...(picked ? [`Picks and switches: ${picked}`] : []),
    ...(Object.keys(shape?.curves || {}).length ? [`Curves: ${Object.entries(shape.curves).map(([id, curve]) => `${id} out ${curve.out}, up ${curve.up}`).join('; ')}`] : []),
    `Triangles: ${spec.triangleRange ? `${fewest} to ${most}, from the size class` : '—'}${shape?.step ? `, at step ${shape.step > 0 ? '+' : ''}${shape.step} on the build's ladder` : ''}`,
    `Format: ${state.format}`,
  ];
}

// What a generator would be handed: the choices made here, what the shared lists add, and then the
// spec file itself, word for word.
export function specMarkdown(object, spec) {
  if (spec.isTemplate) return templateMarkdown(object, spec);
  const list = items => items.map(item => '- ' + item);
  return [
    `<!-- ${object.name}, from the Pixel Trash library: the choices made in the browser, what the shared lists add, then the spec file unchanged. -->`, '',
    '## Chosen here', '', ...list(chosenHere(object, spec)), '',
    '## From the shared lists', '', ...list(spec.shared), '',
    spec.source.trimEnd(), '',
  ].join('\n');
}

// The same for an object with no spec yet: every part of a spec, saying what it will hold.
function templateMarkdown(object, spec) {
  const lines = [
    `# ${object.name}`, '',
    `${object.group.name} / ${object.category.name}${object.also.length ? '. Also called ' + object.also.join(', ') : ''}.`, '',
  ];
  const item = x => (Array.isArray(x) ? x.filter(Boolean).join(' — ') : x);
  const section = (heading, items, note, numbered) => {
    lines.push(`## ${heading}`, '', ...items.map((x, i) => (numbered ? (i + 1) + '. ' : '- ') + item(x)));
    if (note) lines.push('', note);
    lines.push('');
  };

  section('Chosen here', chosenHere(object, spec));
  lines.push('## What it is', '', spec.description, '');
  section('Variants', spec.variants, spec.variantNote);
  section('Damage', spec.damage, spec.damageNote);
  section('Looks', spec.looks, spec.looksNote);
  section('Must show', spec.mustShow, spec.mustShowNote, true);
  lines.push('## Sizes, mm', '', '| Part | Standard | Range |', '|---|---|---|', ...spec.sizes.map(row => `| ${row.join(' | ')} |`), '', spec.sizesNote, '');
  section('Tags', spec.tags.map(([tag, value]) => `${tag}: ${value}`));
  section('Budget', spec.budget);
  section('Found with', [`Goes with: ${spec.goesWith.join(', ')}`, `Found near: ${spec.foundNear.join(', ')}`]);
  lines.push('## Still open', '', spec.stillOpen);

  return '<!-- Template: no spec yet. Each part says what it will hold. -->\n\n' + lines.join('\n') + '\n';
}
