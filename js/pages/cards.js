// Flashcards for a chapter's words or its sentences. Tap the card (or press space) to turn it over; arrow keys move.
import { chapterFromUrl, chapterName, el, render, segmented, shuffle, store, stored, tp } from "../site.js";

const FRONT_KEY = "toki-pona.cards.front";
const FRONTS = ["tok", "en", "mix"];
const params = new URLSearchParams(location.search);
const chapter = chapterFromUrl();
const deck = params.get("deck") === "sentences" ? "sentences" : "words";

if (!chapter) location.replace("./");
else {
  const name = deck === "words" ? "Practise words" : "Practise sentences";
  document.title = `${name} · ${chapterName(chapter)} · Learn Toki Pona`;

  const cards =
    deck === "words"
      ? chapter.words.map(({ word, gloss }) => ({ tokiPona: word, english: gloss }))
      : chapter.sentences.map((s) => ({ tokiPona: s.sentence, english: s.natural, literal: s.literal.join(" · ") }));

  let order = shuffle(cards);
  let index = 0;
  let front = stored(FRONT_KEY, FRONTS, "tok");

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
      el("span", { class: "flashcard__english" }, c.english),
      c.literal ? el("span", { class: "klods-muted" }, c.literal) : null,
    ];
  }

  function show() {
    const c = order[index];
    const showTokiPonaFirst = front === "tok" || (front === "mix" && Math.random() < 0.5);
    const [first, second] = showTokiPonaFirst ? [tokiPonaFace(c), englishFace(c)] : [englishFace(c), tokiPonaFace(c)];
    card.replaceChildren(
      el("span", { class: "flashcard__face flashcard__face--front" }, first),
      el("span", { class: "flashcard__face flashcard__face--back" }, second)
    );
    turn(false);
    counter.textContent = `${index + 1} of ${order.length}`;
    previousButton.disabled = index === 0;
    const last = index === order.length - 1;
    nextButton.hidden = last;
    againButton.hidden = !last;
  }

  // The card's name is the face that's showing: the other face is hidden from screen readers.
  function turn(over) {
    card.setAttribute("aria-pressed", String(over));
    card.querySelector(".flashcard__face--front").setAttribute("aria-hidden", String(over));
    card.querySelector(".flashcard__face--back").setAttribute("aria-hidden", String(!over));
  }

  function flip() {
    turn(card.getAttribute("aria-pressed") !== "true");
  }

  function go(step) {
    const to = index + step;
    if (to < 0 || to >= order.length) return;
    index = to;
    show();
    // On the card, space turns it over; and focus never falls to the page when Next hides on the last card.
    card.focus();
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
    // Space with nothing focused turns the card over, rather than scrolling the page.
    else if (event.key === " " && (event.target === document.body || event.target === document.documentElement)) {
      event.preventDefault();
      flip();
    }
  });

  render(
    [["Learn", "./"], [`Chapter ${chapter.number}`, `learn?chapter=${chapter.number}`], [name]],
    el(
      "section",
      { class: "klods-stack klods-stack--gap-5" },
      el(
        "div",
        { class: "klods-stack klods-stack--gap-3 klods-text-center" },
        el("h1", {}, chapterName(chapter)),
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
              store(FRONT_KEY, value);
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
