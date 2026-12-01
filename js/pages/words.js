// Every word of the course: the ones its units teach so far, and the ones still to come.
import { course, el, emoji, render, segmented, tp } from "../site.js";

let show = "all";
let search = "";

const grid = el("div", { class: "word-grid" });
const count = el("p", { class: "klods-muted", "aria-live": "polite" });

function tile(entry) {
  return el(
    "div",
    { class: `word-tile${entry.unit ? "" : " word-tile--later"}` },
    tp(entry.word, { size: "lg" }),
    emoji(entry.word) ? el("span", { "aria-hidden": "true" }, emoji(entry.word)) : null,
    el("span", { class: "word-tile__gloss klods-muted" }, entry.gloss),
    entry.unit
      ? el(
          "a",
          { class: "klods-badge klods-badge--success", href: `unit.html?unit=${entry.unit}` },
          `Unit ${entry.unit}`
        )
      : el("span", { class: "klods-badge" }, "coming")
  );
}

function update() {
  const term = search.trim().toLowerCase();
  const shown = course.dictionary.filter(
    (entry) =>
      (show === "all" || (show === "taught") === Boolean(entry.unit)) &&
      (!term || entry.word.includes(term) || entry.gloss.toLowerCase().includes(term))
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
    el(
      "div",
      { class: "klods-cluster" },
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
      segmented({
        name: "show",
        label: "Show",
        options: [
          { value: "all", label: "All" },
          { value: "taught", label: "In the units" },
          { value: "later", label: "Coming" },
        ],
        value: show,
        onChange: (value) => {
          show = value;
          update();
        },
      })
    ),
    count
  ),
  grid
);
update();
