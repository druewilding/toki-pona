// Every word of the course, each with the unit that teaches it.
import { course, el, render, tp } from "../site.js";

let search = "";

const grid = el("div", { class: "tile-grid tile-grid--words" });
const count = el("p", { class: "klods-muted", "aria-live": "polite" });

function tile(entry) {
  return el(
    "div",
    { class: "tile" },
    tp(entry.word, { size: "lg" }),
    el("span", { class: "tile__english klods-muted" }, entry.gloss),
    entry.unit
      ? el("a", { class: "klods-badge klods-badge--success", href: `unit?unit=${entry.unit}` }, `Unit ${entry.unit}`)
      : null
  );
}

function update() {
  const term = search.trim().toLowerCase();
  const shown = course.dictionary.filter(
    (entry) => !term || entry.word.includes(term) || entry.gloss.toLowerCase().includes(term)
  );
  grid.replaceChildren(...shown.map(tile));
  count.textContent = `${shown.length} of ${course.dictionary.length} words`;
}

render(
  [],
  el(
    "section",
    { class: "klods-stack klods-stack--gap-3" },
    el("h1", {}, "Words"),
    el(
      "p",
      { class: "klods-lead" },
      `All ${course.dictionary.length} words of Toki Pona: the 120 of pu and the 17 newer words of ku suli.`
    ),
    el("input", {
      class: "klods-input",
      type: "search",
      placeholder: "Find a word or a meaning",
      "aria-label": "Find a word or a meaning",
      oninput: (event) => {
        search = event.target.value;
        update();
      },
    }),
    count
  ),
  grid
);
update();
