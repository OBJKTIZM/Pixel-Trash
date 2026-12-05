// The right panel's sections, in Shape and Export: each a panel that folds (picked by the owner on 2026-12-05,
// from a trial page: see backlog.md). The heading is a row on the panel, with a chevron. Folded, the row says on one
// line what the section holds, so the panel stays short and any section can be open beside another.
// Which sections are open is kept while the page is open, so it holds from object to object.

const open = new Map();   // section id → open or not, once someone has folded or opened it

// One section. "summary" is the folded line; "slot" is an element the section's owner fills later, like the
// Shape panel's Back to standard. data-summary lets the owner change the folded line in place.
export function foldHtml(id, name, summary, body, { startsOpen = false } = {}) {
  const isOpen = open.get(id) ?? startsOpen;
  return `<section class="card fold${isOpen ? ' open' : ''}" data-section="${id}">
    <button class="fold-head" data-fold="${id}" aria-expanded="${isOpen}"><span class="fold-name">${name}</span><span class="fold-summary" data-summary="${id}">${summary}</span><i class="chevron" aria-hidden="true"></i></button>
    <div class="fold-body"><div class="fold-inner"><div class="fold-content">${body}</div></div></div>
  </section>`;
}

// A click on a section's heading folds or opens it, in place: nothing is drawn again.
document.addEventListener('click', e => {
  const head = e.target.closest('[data-fold]');
  if (!head) return;
  const section = head.closest('.fold');
  const isOpen = !section.classList.contains('open');
  section.classList.toggle('open', isOpen);
  head.setAttribute('aria-expanded', isOpen);
  open.set(head.dataset.fold, isOpen);
});
