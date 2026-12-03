// Names in sitelen pona. A name goes in a cartouche, a box of glyphs whose first letters spell it: ma Kanata is
// ma [kasi alasa nasin awen telo a]. Left as it is, the font would find words inside the name (the o, n and a in Sonja).

/** The word for each of Toki Pona's 14 letters, for a name the course doesn't spell itself. */
export const LETTERS = {
  a: "ale",
  e: "esun",
  i: "ilo",
  j: "jan",
  k: "kasi",
  l: "lili",
  m: "moku",
  n: "nasin",
  o: "olin",
  p: "pona",
  s: "suli",
  t: "toki",
  u: "uta",
  w: "wawa",
};

/** The words that spell a name: the course's own, or one for each letter. Null if Toki Pona doesn't have its letters. */
export function spelling(name, names = {}) {
  if (Object.hasOwn(names, name)) return names[name];
  const letters = [...name.toLowerCase()];
  return letters.every((letter) => Object.hasOwn(LETTERS, letter))
    ? letters.map((letter) => LETTERS[letter]).join(" ")
    : null;
}

/**
 * Sitelen pona has no question mark: it would look like another seme. One with more after it on the line becomes the
 * dot between sentences.
 */
const withoutQuestionMarks = (text) => text.replace(/\?+(?=[^\S\n]+\S)/g, ".").replaceAll("?", "");

/**
 * Text in pieces for the font: { text } as it is, { cartouche } for a name, and { latin } for a name that Toki Pona's
 * letters can't spell. A dictionary word with a capital at the start of a sentence is the word, not a name.
 */
export function sitelenPona(written, { names = {}, words = [] } = {}) {
  const text = withoutQuestionMarks(written);
  const pieces = [];
  const add = (kind, value) => {
    const last = pieces.at(-1);
    if (kind === "text" && last?.text !== undefined) last.text += value;
    else if (value) pieces.push({ [kind]: value });
  };
  let end = 0;
  // A cartouche already written out in brackets is left alone.
  for (const { 0: found, index } of text.matchAll(/\[[^\]]*\]?|\p{L}+/gu)) {
    const before = text.slice(0, index);
    add("text", text.slice(end, index));
    end = index + found.length;
    const lower = found.toLowerCase();
    if (!/^\p{Lu}/u.test(found)) add("text", found);
    else if (words.includes(lower) && /(^|[.!:…\n])[^\p{L}\]]*$/u.test(before)) add("text", lower);
    else {
      const spelled = spelling(found, names);
      if (spelled) {
        // The space after it goes with it: the font takes it in, as it does after any glyph.
        const space = text[end] === " " ? " " : "";
        end += space.length;
        add("cartouche", `[${spelled}]${space}`);
      } else add("latin", found);
    }
  }
  add("text", text.slice(end));
  return pieces;
}
