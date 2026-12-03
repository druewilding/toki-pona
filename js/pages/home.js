import { chapterName, course, el, plural, render, tp } from "../site.js";

const taught = course.dictionary.filter((entry) => entry.chapter).length;
const toCome = course.dictionary.length - taught;

function chapterCard(chapter) {
  return el(
    "a",
    { class: "klods-card chapter-card", href: `learn?chapter=${chapter.number}` },
    el(
      "div",
      { class: "klods-card__body klods-stack klods-stack--gap-3" },
      el("h2", { class: "klods-card__title" }, chapterName(chapter)),
      chapter.about ? el("p", {}, chapter.about) : null,
      el(
        "div",
        { class: "word-row" },
        chapter.words.map(({ word }) => tp(word))
      ),
      el(
        "p",
        { class: "klods-muted" },
        `${plural(chapter.words.length, "word")} · ${plural(chapter.sentences.length, "sentence")}`
      )
    )
  );
}

const soon = el(
  "div",
  { class: "klods-card chapter-card--soon" },
  el(
    "div",
    { class: "klods-card__body klods-stack klods-stack--gap-3" },
    el("h2", { class: "klods-card__title" }, "More to come"),
    el("p", { class: "klods-muted" }, `${plural(toCome, "word")} still to learn, a chapter at a time.`)
  )
);

render(
  [],
  el(
    "section",
    { class: "hero klods-stack klods-stack--gap-4" },
    el("h1", {}, el("span", { class: "logo", "aria-hidden": "true" }), el("span", { lang: "tok" }, "toki pona")),
    el(
      "p",
      { class: "klods-lead" },
      `Learn Toki Pona, the language of good: ${course.dictionary.length} words, a small chapter at a time.`
    ),
    el("p", { class: "klods-muted" }, `${taught} of ${course.dictionary.length} words in the chapters so far.`)
  ),
  el(
    "section",
    { class: "klods-stack klods-stack--gap-4", "aria-label": "Chapters" },
    el("div", { class: "chapter-grid" }, course.chapters.map(chapterCard), toCome ? soon : null)
  )
);
