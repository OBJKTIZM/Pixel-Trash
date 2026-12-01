// Names sliders for screen readers: in lesson.js the <output> takes the <label>, so the slider itself has no name.
export function nameSliders() {
  for (const input of document.querySelectorAll(".pt-lesson .pt-range input")) input.ariaLabel ||= input.closest("label").querySelector("span").firstChild.textContent.trim();
}
