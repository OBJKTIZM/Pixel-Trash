// The About panel of an object made by the spec-weight experiment (js/experiments.js): what it is, the
// numbers the experiment measured, how the owner rated it on the experiment's sheets, the builder's own
// notes (bare level), and links to the same object at the other levels, the library's own version with its
// full spec among them. These objects have no variants, shape or texture to choose, so this and Export are
// their only panels.
import { objectById, objects, slug, escapeHtml } from './catalog.js';
import { shapeOf } from './specs.js';
import { rungOf } from './experiments.js';
import { state } from './state.js';

const LEVEL_WORDS = {
  bare: 'Built from one paragraph and nothing else: no card, no spec, no rules.',
  card: 'The owner\'s Trailer Park Simulator piece, built in one shot from a short card of 60 to 100 words and the pack\'s shared rules.',
  full: 'The probe\'s model, built from the library\'s full spec, at its first variant and state, whole.',
  pack: 'The owner\'s own model from the Trailer Park Simulator pack, made before the library\'s specs, as it was made: no spec, no changes.',
  cup: 'One generator that builds the cup at four rungs of triangles, each rebuilt, never cut down, all sharing one 512 px texture set (color, normal, roughness). Shape steps between the rungs.',
  baseline: 'The lowest-triangle version that still looks as detailed at the distance the object is judged at.',
  scout: 'A quick sketch for scouting the object before its spec: the bare prompt\'s wording, one session, no spec, and a scout sheet at the end of its notes.',
};
const madeShown = object => (object === state.object && state.baseline) || object.experiment;   // the baseline while the picture shows it (js/baseline.js)
const RATING_WORDS = { charm: 'Charm', reads: 'Reads as the object' };

// What the panel shows for an object, and fillNotes after it, which adds the builder's notes once they arrive
export function aboutHtml(object) {
  const made = madeShown(object);
  const result = (made.rungs && rungOf(made, shapeOf(object)?.step ?? 0)) || made.result;   // the cup's ladder: the rung shown
  const [wide, tall, deep] = result.sizeMm || [];
  const textures = (result.textures || []).map(texture => `${texture.size?.[0] ?? String(texture).match(/(\d+)x/)?.[1]} px`).join(', ') || '—';
  const rows = [
    ['Level', escapeHtml(made.levelName)],
    ['Triangles', `${result.triangles}${result.class ? ` <small class="faint">${escapeHtml(result.class)} class</small>` : ''}`],
    ['Size', wide ? `${wide} × ${tall} × ${deep} mm` : '—'],
    ['Textures', textures],
    ['Parts', `${result.meshes ?? '—'} ${result.meshes === 1 ? 'mesh' : 'meshes'} · ${result.draws ?? '—'} ${result.draws === 1 ? 'draw' : 'draws'}`],
    ...(made.rungs ? [['Rung', `${result.rung} of ${made.rungs.length} <small class="faint">${escapeHtml(result.name)}, ${result.sides} sides</small>`]] : []),
    ...(made.detailed ? [['Detailed', `${made.detailed} <small class="faint">${Math.round((1 - result.triangles / made.detailed) * 100)}% cut</small>`]] : []),
    ['Made from', made.level === 'baseline' ? (made.of ? 'the detailed model' : 'low from the start') : made.rungs ? 'the experiment’s generator' : made.level === 'bare' || made.level === 'scout' ? 'the bare prompt' : made.level === 'pack' ? 'the owner\'s pack' : escapeHtml(result.from || (made.level === 'card' ? 'the pack' : 'the probes'))],
  ];
  if (made.looks?.length > 1) rows.splice(1, 0, made.trailerPark
    ? ['Copies', `${made.looks.length} <small class="faint">built from one piece of code, its shape, colors or damage picked by chance</small>`]
    : ['Looks', `${made.looks.length} <small class="faint">the same model, its texture and colors changed</small>`]);
  const rated = Object.entries(made.rating).filter(([, value]) => typeof value === 'number');
  const rating = rated.length
    ? rated.map(([key, value]) => `<dt>${escapeHtml(RATING_WORDS[key] || key)}</dt><dd>${value} of 5</dd>`).join('')
    : '<dt>Rating</dt><dd class="faint">Not rated yet</dd>';

  const others = [...siblings(object)];
  return `<div class="about">
    <p class="note about-what">${made.picked && made.level !== 'baseline' ? (made.rungs ? 'The owner\'s pick for the library. ' : made.byDefault ? `The library's model, from ${escapeHtml(made.name)}. ` : `The owner's pick for the library, from ${escapeHtml(made.name)}. `) : ''}${escapeHtml(LEVEL_WORDS[made.level] || '')} ${made.trailerPark ? (made.looks?.length > 1 ? 'Built in the page from its code, which picks by chance: each copy is one pick, the same every time. ' : 'Built in the page from its code, the same every time. ') : ''}${made.level === 'pack' ? 'Kept in the browser\'s <code>pack/</code> folder. CC0, like the rest of the library.' : `Part of the ${escapeHtml(made.experiment)} experiment (<code>experiments/${escapeHtml(made.experiment)}/</code>), read from its files.`}</p>
    <dl class="facts">${rows.map(([name, value]) => `<dt>${name}</dt><dd>${value}</dd>`).join('')}</dl>
    ${made.level === 'pack' || made.level === 'baseline' || made.rungs ? '' : `<div class="section-head">Your rating</div>
    <dl class="facts">${rating}</dl>`}
    ${made.notes ? `<div class="section-head">${made.level === 'scout' ? 'The builder\'s notes and scout sheet' : 'The builder\'s notes'}</div><p class="note about-notes" data-about-notes>Loading…</p>` : ''}
    <div class="section-head">The same object</div>
    <div class="about-links">${others.map(other => `<button class="text-link" data-open-object="${other.id}">${escapeHtml(other.label)}</button>`).join('') || '<span class="faint">Nothing else yet</span>'}</div>
  </div>`;
}

// The object at its other levels: the library's own (full spec), and the experiment's other models of it
function* siblings(object) {
  const { experiment: made } = object;
  const base = made.base ?? made.name;   // a repeat take is still its object
  const own = objectById(slug(base));
  if (own && !own.experiment) yield { id: own.id, label: `${own.name} · the library's, ${own.started ? 'full spec' : 'no spec yet'}` };
  else if (own?.experiment?.picked && own !== object) yield { id: own.id, label: `${own.name} · the library's, ${own.experiment.byDefault ? 'its model' : 'the owner\'s pick'}` };
  for (const other of objects) {
    if (other.experiment && other !== object && (other.experiment.base ?? other.experiment.name) === base) yield { id: other.id, label: `${other.name} · ${other.experiment.levelName.toLowerCase()}` };
  }
}

// The builder's own notes for a bare or scout model, from its folder, with the markdown marks taken off
export async function fillNotes(object, within) {
  const box = within?.querySelector('[data-about-notes]');
  const { notes } = object.experiment;
  if (!box || !notes) return;
  const text = await fetch(new URL(notes, document.baseURI))
    .then(answer => (answer.ok ? answer.text() : ''))
    .catch(() => '');
  box.textContent = text.replace(/^#+\s*/gm, '').replace(/\*\*/g, '').trim() || 'No notes.';
}
