// Write Toki Pona in Latin letters and see it in sitelen pona as you go.
import { el, glyphs, render } from "../site.js";

const output = el("div", { class: "write__output sitelen-pona", lang: "tok", "aria-live": "polite" });
const input = el("textarea", {
  class: "klods-textarea",
  placeholder: "toki! mi jan pona sina.",
  "aria-label": "Toki Pona in Latin letters",
  oninput: () => output.replaceChildren(...glyphs(input.value)),
});

render(
  null,
  el(
    "section",
    { class: "klods-stack klods-stack--gap-3" },
    el("h1", {}, "Write sitelen pona"),
    el("p", { class: "klods-lead" }, "Write Toki Pona in Latin letters, and see it in sitelen pona as you type.")
  ),
  el("div", { class: "write" }, input, output)
);
input.focus();
