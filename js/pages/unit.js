import { course, el, plural, render, tp, unitFromUrl, unitName } from "../site.js";

const unit = unitFromUrl();
if (!unit) location.replace("./");
else {
  document.title = `${unitName(unit)} · Learn Toki Pona`;
  const previous = course.units.find((u) => u.number === unit.number - 1);
  const next = course.units.find((u) => u.number === unit.number + 1);

  render(
    [["Units", "./"], [`Unit ${unit.number}`]],
    el(
      "section",
      { class: "klods-stack klods-stack--gap-3" },
      el("h1", {}, unitName(unit)),
      unit.about ? el("p", { class: "klods-lead" }, unit.about) : null,
      el(
        "div",
        { class: "klods-cluster" },
        el(
          "a",
          { class: "klods-button klods-button--primary", href: `cards?unit=${unit.number}&deck=words` },
          `Practise words (${unit.words.length})`
        ),
        el(
          "a",
          { class: "klods-button", href: `cards?unit=${unit.number}&deck=sentences` },
          `Practise sentences (${unit.sentences.length})`
        )
      )
    ),

    el(
      "section",
      { class: "klods-stack klods-stack--gap-4" },
      el("h2", {}, plural(unit.words.length, "new word")),
      el(
        "div",
        { class: "word-grid" },
        unit.words.map(({ word, gloss }) =>
          el(
            "div",
            { class: "word-tile" },
            tp(word, { size: "lg" }),
            el("span", { class: "word-tile__gloss klods-muted" }, gloss)
          )
        )
      )
    ),

    unit.patterns.length
      ? el(
          "section",
          { class: "klods-stack klods-stack--gap-4" },
          el("h2", {}, "Grammar"),
          el(
            "div",
            { class: "klods-grid klods-grid--fit" },
            unit.patterns.map((pattern) =>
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
      "section",
      { class: "klods-stack klods-stack--gap-4" },
      el("h2", {}, "Sentences"),
      el(
        "ul",
        { class: "klods-list" },
        unit.sentences.map((sentence) =>
          el(
            "li",
            { class: "klods-list__item" },
            el(
              "div",
              { class: "klods-list__content klods-stack klods-stack--gap-1" },
              tp(sentence.sentence, { align: "start" }),
              el("span", {}, sentence.natural),
              el("span", { class: "klods-muted" }, sentence.literal.join(" · "))
            )
          )
        )
      )
    ),

    el(
      "nav",
      { class: "klods-cluster", "aria-label": "Other units", style: "justify-content: space-between" },
      previous
        ? el(
            "a",
            { class: "klods-button klods-button--ghost", href: `unit?unit=${previous.number}` },
            `← ${unitName(previous)}`
          )
        : el("span"),
      next
        ? el(
            "a",
            { class: "klods-button klods-button--ghost", href: `unit?unit=${next.number}` },
            `${unitName(next)} →`
          )
        : null
    )
  );
}
