// Search: which objects match a query, and how well.
import { objects, escapeHtml } from './catalog.js';

const normalize = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const wordsOf = s => normalize(s).split(/[^a-z0-9]+/).filter(Boolean);

// The words an object can be found by: its name, its other names, its category and its group.
const wordsFor = new Map(objects.map(object => [object, {
  name: wordsOf(object.plainName),
  also: object.also.map(wordsOf),
  category: wordsOf(object.category.name),
  group: wordsOf(object.group.name),
}]));

// How well one query word matches a list of words: whole word > start of a word > inside a word.
function wordMatch(term, words) {
  let best = 0;
  for (const word of words) {
    if (word === term || word === term + 's' || word + 's' === term) return 1;
    if (word.startsWith(term)) best = Math.max(best, .8);
    else if (term.length > 2 && word.includes(term)) best = Math.max(best, .4);
  }
  return best;
}

// An object's score for a query, or null if any query word finds nothing. "via" is the other name that matched.
function scoreOf(object, terms) {
  const words = wordsFor.get(object);
  let score = 0, via = '';
  for (const term of terms) {
    const byName = wordMatch(term, words.name) * 3;
    const byOtherName = Math.max(0, ...words.also.map(other => wordMatch(term, other))) * 2.6;
    const byCategory = wordMatch(term, words.category) * 1.1;
    const byGroup = wordMatch(term, words.group) * .8;
    const best = Math.max(byName, byOtherName, byCategory, byGroup);
    if (!best) return null;
    if (byOtherName > byName && byOtherName === best) via = object.also.find((other, i) => wordMatch(term, words.also[i]) > 0);
    // The last word names the thing: "beer bottle" is a bottle, "bottle cap" is a cap.
    score += best + (byName === best && wordMatch(term, words.name.slice(-1)) >= .8 ? .5 : 0);
  }
  return { score: score - object.plainName.length / 200, via };   // shorter names first, when all else is equal
}

// The matches for a query, best first: {terms, matches: [{object, score, via}]}. Null for an empty query.
export function search(query) {
  const terms = wordsOf(query);
  if (!terms.length) return null;

  let matches = [];
  for (const object of objects) {
    const match = scoreOf(object, terms);
    if (match) matches.push({ object, ...match });
  }
  matches.sort((a, b) => b.score - a.score);

  if (terms.length === 1 && terms[0].length === 1) {
    // One letter matches nearly everything: keep only the names that start with it.
    matches = matches.filter(match => wordsFor.get(match.object).name[0]?.startsWith(terms[0]));
  } else {
    // An object is a result when its own name (or another name for it) matches. Matching only its group or
    // category's name ("app" in Appliances) would bring in the whole group.
    matches = matches.filter(match => {
      const words = wordsFor.get(match.object);
      return terms.some(term => [words.name, ...words.also].some(list => list.some(word =>
        word.startsWith(term) || word === term.replace(/s$/, '') || (term.length > 2 && word.includes(term)))));
    });
  }
  return { terms, matches };
}

// A name as HTML, with the start of each word that a query word matches marked.
export function markMatches(name, terms) {
  return name.split(/(\s+|-)/).map(part => {
    const word = normalize(part);
    const term = terms.filter(t => word.startsWith(t)).sort((a, b) => b.length - a.length)[0];
    return term ? `<mark>${escapeHtml(part.slice(0, term.length))}</mark>${escapeHtml(part.slice(term.length))}` : escapeHtml(part);
  }).join('');
}
