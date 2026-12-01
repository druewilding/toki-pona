// Every word of the course. Each card links to the chapter that teaches it.
import { course, el, render, tp } from "../site.js";

const grid = el("div", { class: "tile-grid tile-grid--words" });

function tile(entry) {
  const content = [tp(entry.word, { size: "lg" }), el("span", { class: "tile__english klods-muted" }, entry.gloss)];
  return entry.chapter
    ? el("a", { class: "tile", href: `learn?chapter=${entry.chapter}`, title: `Chapter ${entry.chapter}` }, content)
    : el("div", { class: "tile" }, content);
}

function show(search) {
  const term = search.trim().toLowerCase();
  const shown = course.dictionary.filter(
    (entry) => !term || entry.word.includes(term) || entry.gloss.toLowerCase().includes(term)
  );
  grid.replaceChildren(...shown.map(tile));
}

render(
  [],
  el(
    "section",
    { class: "klods-stack klods-stack--gap-3" },
    el("h1", {}, "Dictionary"),
    el(
      "p",
      { class: "klods-lead" },
      `All ${course.dictionary.length} words of Toki Pona. Click a word to practise it in its chapter.`
    ),
    el("input", {
      class: "klods-input",
      type: "search",
      placeholder: "Find a word or a meaning",
      "aria-label": "Find a word or a meaning",
      oninput: (event) => show(event.target.value),
    })
  ),
  grid
);
show("");
