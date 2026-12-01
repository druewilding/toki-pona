// Flashcards for a unit's words or its sentences. Tap the card (or press space) to turn it over; arrow keys move.
import { el, emoji, render, segmented, shuffle, tp, unitFromUrl } from "../site.js";

const FRONT_KEY = "toki-pona.cards.front";
const params = new URLSearchParams(location.search);
const unit = unitFromUrl();
const deck = params.get("deck") === "sentences" ? "sentences" : "words";

if (!unit) location.replace("./");
else {
  const name = deck === "words" ? "Word cards" : "Sentence cards";
  document.title = `${name} · ${unit.title} · Learn Toki Pona`;

  const cards =
    deck === "words"
      ? unit.words.map(({ word, gloss }) => ({ tokiPona: word, english: gloss, emoji: emoji(word) }))
      : unit.sentences.map((s) => ({ tokiPona: s.sentence, english: s.natural, literal: s.literal.join(" · ") }));

  let order = shuffle(cards);
  let index = 0;
  let front = localStorage.getItem(FRONT_KEY) ?? "tok";

  const card = el("button", { class: "flashcard", type: "button", "aria-pressed": "false", onclick: () => flip() });
  const counter = el("p", { class: "klods-muted klods-text-center", "aria-live": "polite" });
  const previousButton = el("button", { class: "klods-button", type: "button", onclick: () => go(-1) }, "← Back");
  const nextButton = el(
    "button",
    { class: "klods-button klods-button--primary", type: "button", onclick: () => go(1) },
    "Next →"
  );
  const againButton = el(
    "button",
    { class: "klods-button klods-button--primary", type: "button", hidden: true, onclick: () => again() },
    "Shuffle and go again"
  );

  function tokiPonaFace(c) {
    return [tp(c.tokiPona, { size: deck === "words" ? "xl" : "lg" })];
  }

  function englishFace(c) {
    return [
      c.emoji ? el("span", { class: "flashcard__emoji", "aria-hidden": "true" }, c.emoji) : null,
      el("span", { class: "flashcard__english" }, c.english),
      c.literal ? el("span", { class: "klods-muted" }, c.literal) : null,
    ];
  }

  function show() {
    const c = order[index];
    const showTokiPonaFirst = front === "tok" || (front === "mix" && Math.random() < 0.5);
    const [first, second] = showTokiPonaFirst ? [tokiPonaFace(c), englishFace(c)] : [englishFace(c), tokiPonaFace(c)];
    card.setAttribute("aria-pressed", "false");
    card.setAttribute("aria-label", `Card ${index + 1}. Press to turn it over.`);
    card.replaceChildren(
      el("span", { class: "flashcard__face flashcard__face--front" }, first),
      el("span", { class: "flashcard__face flashcard__face--back" }, second)
    );
    counter.textContent = `${index + 1} of ${order.length}`;
    previousButton.disabled = index === 0;
    const last = index === order.length - 1;
    nextButton.hidden = last;
    againButton.hidden = !last;
  }

  function flip() {
    card.setAttribute("aria-pressed", card.getAttribute("aria-pressed") === "true" ? "false" : "true");
  }

  function go(step) {
    const to = index + step;
    if (to < 0 || to >= order.length) return;
    index = to;
    show();
  }

  function again() {
    order = shuffle(cards);
    index = 0;
    show();
    card.focus();
  }

  document.addEventListener("keydown", (event) => {
    if (event.target.closest("input, textarea")) return;
    if (event.key === "ArrowRight") go(1);
    else if (event.key === "ArrowLeft") go(-1);
  });

  render(
    [["Units", "./"], [`Unit ${unit.number}`, `unit.html?unit=${unit.number}`], [name]],
    el(
      "section",
      { class: "klods-stack klods-stack--gap-5" },
      el(
        "div",
        { class: "klods-stack klods-stack--gap-3 klods-text-center" },
        el("h1", {}, `${unit.emoji} ${unit.title}`),
        el(
          "div",
          { class: "klods-cluster", style: "justify-content: center" },
          el("span", { class: "klods-muted", id: "front-label" }, "First side"),
          segmented({
            name: "front",
            label: "First side",
            options: [
              { value: "tok", label: "toki pona" },
              { value: "en", label: "English" },
              { value: "mix", label: "mixed" },
            ],
            value: front,
            onChange: (value) => {
              front = value;
              localStorage.setItem(FRONT_KEY, value);
              show();
            },
          })
        )
      ),
      card,
      counter,
      el("div", { class: "klods-cluster deck-controls" }, previousButton, nextButton, againButton),
      el(
        "p",
        { class: "klods-muted klods-text-center" },
        "Tap the card or press space to turn it over. ← and → move between cards."
      )
    )
  );
  show();
}
