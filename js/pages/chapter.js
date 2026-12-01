import { chapterFromUrl, chapterName, course, el, plural, render, tp } from "../site.js";

const chapter = chapterFromUrl();
if (!chapter) location.replace("./");
else {
  document.title = `${chapterName(chapter)} · Learn Toki Pona`;
  const previous = course.chapters.find((u) => u.number === chapter.number - 1);
  const next = course.chapters.find((u) => u.number === chapter.number + 1);

  const practise = (deck, label) =>
    el(
      "a",
      { class: "klods-button klods-button--primary", href: `cards?chapter=${chapter.number}&deck=${deck}` },
      label
    );

  render(
    [["Learn", "./"], [`Chapter ${chapter.number}`]],
    el("h1", {}, chapterName(chapter)),

    chapter.patterns.length
      ? el(
          "section",
          { class: "klods-stack klods-stack--gap-4" },
          el("h2", {}, "Grammar"),
          el(
            "div",
            { class: "klods-grid klods-grid--fit" },
            chapter.patterns.map((pattern) =>
              el(
                "div",
                { class: "klods-card" },
                el("h3", { class: "klods-card__title" }, pattern.name),
                el("div", { class: "klods-card__body" }, el("p", {}, pattern.about))
              )
            )
          )
        )
      : null,

    el(
      "div",
      { class: "klods-stack klods-stack--gap-6" },
      el(
        "section",
        { class: "klods-stack klods-stack--gap-4" },
        el(
          "div",
          { class: "section-head" },
          el("h2", {}, plural(chapter.words.length, "new word")),
          practise("words", "Practise words")
        ),
        el(
          "div",
          { class: "tile-grid tile-grid--words" },
          chapter.words.map(({ word, gloss }) =>
            el(
              "div",
              { class: "tile" },
              tp(word, { size: "lg" }),
              el("span", { class: "tile__english klods-muted" }, gloss)
            )
          )
        )
      ),
      el(
        "section",
        { class: "klods-stack klods-stack--gap-4" },
        el(
          "div",
          { class: "section-head" },
          el("h2", {}, plural(chapter.sentences.length, "sentence")),
          practise("sentences", "Practise sentences")
        ),
        el(
          "div",
          { class: "tile-grid tile-grid--sentences" },
          chapter.sentences.map((sentence) =>
            el(
              "div",
              { class: "tile" },
              tp(sentence.sentence, { size: "lg" }),
              el("span", {}, sentence.natural),
              el("span", { class: "tile__english klods-muted" }, sentence.literal.join(" · "))
            )
          )
        )
      )
    ),

    el(
      "nav",
      { class: "klods-cluster", "aria-label": "Other chapters", style: "justify-content: space-between" },
      previous
        ? el(
            "a",
            { class: "klods-button klods-button--ghost", href: `learn?chapter=${previous.number}` },
            `← ${chapterName(previous)}`
          )
        : el("span"),
      next
        ? el(
            "a",
            { class: "klods-button klods-button--ghost", href: `learn?chapter=${next.number}` },
            `${chapterName(next)} →`
          )
        : null
    )
  );
}
