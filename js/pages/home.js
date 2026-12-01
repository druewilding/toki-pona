import { course, el, plural, render, tp } from "../site.js";

const taught = course.dictionary.filter((entry) => entry.unit).length;
const toCome = course.dictionary.length - taught;

function unitCard(unit) {
  return el(
    "a",
    { class: "klods-card unit-card", href: `unit.html?unit=${unit.number}` },
    el(
      "div",
      { class: "klods-card__body klods-stack klods-stack--gap-3" },
      el("div", { class: "unit-card__emoji", "aria-hidden": "true" }, unit.emoji),
      el(
        "div",
        {},
        el("p", { class: "klods-muted" }, `Unit ${unit.number}`),
        el("h2", { class: "klods-card__title" }, unit.title)
      ),
      el(
        "div",
        { class: "word-row" },
        unit.words.map(({ word }) => tp(word))
      ),
      el(
        "p",
        { class: "klods-muted" },
        `${plural(unit.words.length, "word")} · ${plural(unit.sentences.length, "sentence")}`
      )
    )
  );
}

const soon = el(
  "div",
  { class: "klods-card unit-card--soon" },
  el(
    "div",
    { class: "klods-card__body klods-stack klods-stack--gap-3" },
    el("div", { class: "unit-card__emoji", "aria-hidden": "true" }, "🌱"),
    el("h2", { class: "klods-card__title" }, "More to come"),
    el("p", { class: "klods-muted" }, `${plural(toCome, "word")} still to learn, a unit at a time.`)
  )
);

render(
  [],
  el(
    "section",
    { class: "hero klods-stack klods-stack--gap-4" },
    el("h1", {}, tp("toki pona", { size: "hero" })),
    el(
      "p",
      { class: "klods-lead" },
      `Learn Toki Pona, the language of good: ${course.dictionary.length} words, a small unit at a time.`
    ),
    el("p", { class: "klods-muted" }, `${taught} of ${course.dictionary.length} words in the units so far.`)
  ),
  el(
    "section",
    { class: "klods-stack klods-stack--gap-4", "aria-label": "Units" },
    el("div", { class: "klods-grid klods-grid--fit" }, course.units.map(unitCard), toCome ? soon : null)
  )
);
