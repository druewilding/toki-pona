// What every page shares: the course, how Toki Pona is written on the page, and small DOM helpers.
import course from "./data/course.js";
import { sitelenPona } from "./sitelen-pona.js";

export { course };

// ── Installing, and working offline: after the page has loaded, so it doesn't slow down the first visit ──
if ("serviceWorker" in navigator) {
  addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}

// ── Remembered choices: a browser that blocks storage throws, so the page carries on without them ──
/** The stored value of key if it's one of allowed, else fallback. */
export function stored(key, allowed, fallback) {
  try {
    const value = localStorage.getItem(key);
    return allowed.includes(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

export function store(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Not remembered, but the choice still applies on this page.
  }
}

// ── Writing: sitelen pona, Latin letters (sitelen Lasina), or both ──────────────────────────────
const WRITING_KEY = "toki-pona.writing";
const WRITINGS = [
  { value: "pona", label: "sitelen pona" },
  { value: "both", label: "both" },
  { value: "lasina", label: "abc" },
];

export function writing() {
  return stored(
    WRITING_KEY,
    WRITINGS.map((w) => w.value),
    "both"
  );
}
document.documentElement.dataset.writing = writing();

// ── DOM ─────────────────────────────────────────────────────────────────────────────────────────
/** el("a", { href, class }, child, …): an element, its attributes, and its children (strings or nodes). */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === "class") node.className = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? "" : value);
  }
  node.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}

const WORDS = [...course.dictionary.map((entry) => entry.word), "ali"];

/** Toki Pona text as nodes for a .sitelen-pona element, with each name in a cartouche. */
export function glyphs(text) {
  return sitelenPona(text, { names: course.names, words: WORDS }).map(({ text, cartouche, latin }) => {
    if (cartouche) return el("span", { class: "sitelen-pona__cartouche" }, cartouche);
    if (latin) return el("span", { class: "sitelen-pona__latin" }, latin);
    return text;
  });
}

/** Toki Pona text as the visitor chose to read it. The Latin letters stay for screen readers either way. */
export function tp(text, { size, align } = {}) {
  const classes = ["tp", size && `tp--${size}`, align && `tp--${align}`].filter(Boolean).join(" ");
  return el(
    "span",
    { class: classes, lang: "tok" },
    el("span", { class: "tp__pona sitelen-pona", "aria-hidden": "true" }, glyphs(text)),
    el("span", { class: "tp__lasina" }, text)
  );
}

/** A klods segmented control. onChange gets the chosen value. */
export function segmented({ name, label, options, value, onChange }) {
  return el(
    "div",
    { class: "klods-segmented", role: "radiogroup", "aria-label": label },
    options.map((option) =>
      el(
        "label",
        { class: "klods-segmented__option" },
        el("input", {
          class: "klods-segmented__input",
          type: "radio",
          name,
          value: option.value,
          checked: option.value === value,
          onchange: () => onChange(option.value),
        }),
        option.label
      )
    )
  );
}

/** The writing switch: changes every page at once, and is remembered. */
export function writingControl() {
  return segmented({
    name: "writing",
    label: "Write Toki Pona in",
    options: WRITINGS,
    value: writing(),
    onChange: (value) => {
      store(WRITING_KEY, value);
      document.documentElement.dataset.writing = value;
    },
  });
}

/** The row at the top of a page: where you are, and the writing switch. */
export function topRow(crumbs = []) {
  return el("div", { class: "top-row" }, crumbs.length ? breadcrumb(crumbs) : el("span"), writingControl());
}

/** [["Learn", "./"], ["Chapter 1", "learn?chapter=1"], ["Word cards"]]: the last one is where you are. */
export function breadcrumb(crumbs) {
  return el(
    "nav",
    { class: "klods-breadcrumb", "aria-label": "Breadcrumb" },
    el(
      "ol",
      { class: "klods-breadcrumb__list" },
      crumbs.map(([text, href], index) =>
        el(
          "li",
          { class: "klods-breadcrumb__item" },
          index < crumbs.length - 1
            ? el("a", { class: "klods-breadcrumb__link", href }, text)
            : el("span", { "aria-current": "page" }, text)
        )
      )
    )
  );
}

// ── The course ──────────────────────────────────────────────────────────────────────────────────
export function chapterFromUrl() {
  const number = Number(new URLSearchParams(location.search).get("chapter"));
  return course.chapters.find((chapter) => chapter.number === number) ?? null;
}

/** "Chapter 1: First sentences" */
export const chapterName = (chapter) => `Chapter ${chapter.number}: ${chapter.title}`;

export const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

export function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Puts a page's content in <main>, with where you are and the writing switch above it (crumbs null: neither). */
export function render(crumbs, ...content) {
  document.getElementById("main").replaceChildren(...(crumbs ? [topRow(crumbs)] : []), ...content);
}
