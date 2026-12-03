// The course in course/: loading it, checking it, and shaping it for the flashcard site and for Lexicommons.
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import yaml from "js-yaml";

export const COURSE_DIR = new URL("../course/", import.meta.url).pathname;

/** The pack file and every chapter, in file-name order. */
export function loadCourse(dir = COURSE_DIR) {
  const pack = yaml.load(readFileSync(join(dir, "pack.yml"), "utf8"));
  const chaptersDir = join(dir, "chapters");
  const chapters = readdirSync(chaptersDir)
    .filter((file) => file.endsWith(".yml"))
    .sort()
    .map((file, index) => ({
      number: index + 1,
      slug: basename(file, ".yml").replace(/^\d+-/, ""),
      file,
      ...yaml.load(readFileSync(join(chaptersDir, file), "utf8")),
    }));
  return { pack, chapters };
}

/** A sentence's words as written, without the punctuation around them. */
export function wordsOf(sentence) {
  return sentence
    .split(/\s+/)
    .map((word) => word.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ""))
    .filter(Boolean);
}

/** A name (jan Sonja, ma Kanata) starts with a capital; it isn't one of the dictionary's words. */
export const isName = (word) => /^\p{Lu}/u.test(word);

/** Every problem with the course, as "where: what" lines. An empty list means it's ready. */
export function checkCourse({ pack, chapters }) {
  const problems = [];
  const dictionary = pack.words ?? {};
  const taught = new Map(); // word → chapter number
  const patterns = new Set();
  const ids = new Map(); // id → where

  for (const [word, gloss] of Object.entries(dictionary)) {
    if (word !== word.toLowerCase()) problems.push(`pack.yml words.${word}: a word is written in small letters`);
    if (!gloss) problems.push(`pack.yml words.${word}: needs a meaning`);
    else if (String(gloss).length > 80) problems.push(`pack.yml words.${word}: a meaning is 80 characters at most`);
    else if (!shownMeaning(gloss))
      problems.push(
        `pack.yml words.${word}: Lexicommons would show this meaning blank (it hides brackets): start with words outside them`
      );
  }

  const names = pack.names ?? {};
  for (const [name, spelled] of Object.entries(names)) {
    const words = String(spelled).split(" ");
    if (words.map((word) => word[0]).join("") !== name.toLowerCase())
      problems.push(`pack.yml names.${name}: the first letters of "${spelled}" don't spell it`);
    for (const word of words)
      if (!(word in dictionary)) problems.push(`pack.yml names.${name}: "${word}" isn't one of the 137 words`);
  }

  for (const chapter of chapters) {
    const at = chapter.file;
    if (!chapter.title) problems.push(`${at}: needs a title`);
    for (const word of chapter.words ?? []) {
      if (!(word in dictionary)) problems.push(`${at} words: "${word}" isn't in pack.yml's words`);
      else if (taught.has(word))
        problems.push(`${at} words: "${word}" is already taught in chapter ${taught.get(word)}`);
      else taught.set(word, chapter.number);
    }
    for (const [id, pattern] of Object.entries(chapter.patterns ?? {})) {
      if (patterns.has(id)) problems.push(`${at} patterns.${id}: already declared by an earlier chapter`);
      if (!pattern?.name || !pattern?.about) problems.push(`${at} patterns.${id}: needs a name and an about`);
      for (const before of pattern?.after ?? []) {
        if (!patterns.has(before) && !(before in (chapter.patterns ?? {})))
          problems.push(`${at} patterns.${id}: after "${before}", which isn't declared`);
      }
      patterns.add(id);
    }

    (chapter.sentences ?? []).forEach((item, index) => {
      const where = `${at} sentences[${index}]${item?.id ? ` (${item.id})` : ""}`;
      for (const field of ["id", "sentence", "natural", "literal", "gap", "wrong", "patterns"]) {
        if (item?.[field] === undefined) problems.push(`${where}: needs ${field}`);
      }
      if (!item?.sentence) return;
      if (ids.has(item.id)) problems.push(`${where}: the id "${item.id}" is also used in ${ids.get(item.id)}`);
      ids.set(item.id, where);

      const words = wordsOf(item.sentence);
      if (words.length > 16) problems.push(`${where}: 16 words at most`);
      for (const word of words) {
        if (isName(word)) {
          if (!Object.hasOwn(names, word)) problems.push(`${where}: the name "${word}" isn't in pack.yml's names`);
          continue;
        }
        if (!(word in dictionary)) problems.push(`${where}: "${word}" isn't one of the 137 words`);
        else if (!taught.has(word))
          problems.push(`${where}: "${word}" isn't taught yet (add it to a chapter's words, this one or earlier)`);
      }

      const gap = item.gap ?? {};
      if (!words.includes(gap.word)) problems.push(`${where}: the gap's word "${gap.word}" isn't in the sentence`);
      if (!gap.options?.includes(gap.word)) problems.push(`${where}: the gap's options must include "${gap.word}"`);
      if (gap.options && new Set(gap.options).size !== gap.options.length)
        problems.push(`${where}: the gap's options must all differ`);
      if (gap.options && (gap.options.length < 2 || gap.options.length > 5))
        problems.push(`${where}: the gap needs 2 to 5 options`);
      const times = words.filter((word) => word === gap.word).length;
      if (times > 1 && gap.at === undefined)
        problems.push(`${where}: "${gap.word}" is in the sentence ${times} times, so the gap needs at`);
      if (gap.at !== undefined && words[gap.at] !== gap.word)
        problems.push(`${where}: gap.at ${gap.at} isn't "${gap.word}" (counting from 0)`);

      const wrong = item.wrong ?? [];
      if (wrong.length < 1 || wrong.length > 3) problems.push(`${where}: 1 to 3 wrong versions`);
      if (wrong.some((w) => w.toLowerCase() === item.sentence.toLowerCase()))
        problems.push(`${where}: a wrong version is the sentence itself`);
      if (new Set(wrong).size !== wrong.length) problems.push(`${where}: the wrong versions must all differ`);
      // No full stop at the end of a sentence, a wrong version or the English (a question keeps its "?").
      if ([item.sentence, ...wrong].some((text) => text.trimEnd().endsWith(".")))
        problems.push(`${where}: no full stop at the end of a sentence or a wrong version`);
      if (item.natural?.trimEnd().endsWith(".")) problems.push(`${where}: no full stop at the end of the English`);

      for (const id of item.patterns ?? []) {
        if (!patterns.has(id))
          problems.push(`${where}: the pattern "${id}" isn't declared in this chapter or an earlier one`);
      }
      if ((item.patterns ?? []).length > 4) problems.push(`${where}: 4 patterns at most`);
    });
  }
  return problems;
}

/** What the flashcard site shows: js/data/course.js. */
export function siteData({ pack, chapters }) {
  const taughtIn = {};
  for (const chapter of chapters) for (const word of chapter.words ?? []) taughtIn[word] = chapter.number;
  return {
    name: pack.name,
    names: pack.names ?? {},
    chapters: chapters.map((chapter) => ({
      number: chapter.number,
      title: chapter.title,
      about: chapter.about ?? "",
      words: (chapter.words ?? []).map((word) => ({ word, gloss: pack.words[word] })),
      patterns: Object.entries(chapter.patterns ?? {}).map(([id, { name, about }]) => ({ id, name, about })),
      sentences: (chapter.sentences ?? []).map(({ id, sentence, natural, literal }) => ({
        id,
        sentence,
        natural,
        literal,
      })),
    })),
    dictionary: Object.entries(pack.words).map(([word, gloss]) => ({ word, gloss, chapter: taughtIn[word] ?? null })),
  };
}

const ITEM_FIELDS = [
  "id",
  "sentence",
  "literal",
  "english",
  "moved",
  "natural",
  "wrong",
  "gap",
  "patterns",
  "chunks",
  "topic",
];

/** One sentence as Lexicommons takes it: every Toki Pona word is its own dictionary form. */
export function lexicommonsItem(item) {
  const lemmas = {};
  for (const word of wordsOf(item.sentence)) if (!isName(word)) lemmas[word] = word;
  const out = { lemmas };
  for (const field of ITEM_FIELDS) if (item[field] !== undefined) out[field] = item[field];
  if (item.gap) out.gap = gapAsWritten(item.sentence, item.gap);
  return out;
}

/**
 * Lexicommons wants the gap's word and every option written as the sentence writes the word there, punctuation and
 * all: in "jan Sonja o, toki!" the word is "o," and the options "o," "li," "la,". The mark that ends the sentence
 * doesn't count.
 */
export function gapAsWritten(sentence, gap) {
  // The sentence's words as written, counted as wordsOf counts them: a mark standing on its own ("—") isn't a word.
  const tokens = sentence
    .trim()
    .split(/\s+/)
    .filter((token) => /\p{L}/u.test(token));
  const bare = tokens.map((token) => token.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ""));
  const index = gap.at ?? bare.indexOf(gap.word);
  const token = tokens[index];
  if (token === undefined) return gap;
  const isLast = index === tokens.length - 1;
  const before = token.match(/^[^\p{L}]*/u)[0];
  const after = token.match(/[^\p{L}]*$/u)[0].replace(isLast ? /[.?!…]+$/u : /$^/u, "");
  if (!before && !after) return gap;
  return {
    ...gap,
    word: `${before}${gap.word}${after}`,
    options: gap.options.map((option) => `${before}${option}${after}`),
  };
}

/** The whole pack as Lexicommons takes it: only the words chapters teach, and every chapter's patterns. */
export function lexicommonsPack({ pack, chapters }) {
  const words = {};
  const patterns = {};
  const items = [];
  for (const chapter of chapters) {
    for (const word of chapter.words ?? []) words[word] = pack.words[word];
    Object.assign(patterns, chapter.patterns ?? {});
    for (const item of chapter.sentences ?? []) items.push(lexicommonsItem(item));
  }
  return {
    pack_id: pack.pack_id,
    name: pack.name,
    about: pack.about,
    language: pack.language,
    language_def: pack.language_def,
    words,
    patterns,
    items,
  };
}

/** A value with its object keys sorted, so two that mean the same compare equal as JSON. */
export function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .filter((key) => value[key] !== undefined && value[key] !== null)
        .map((key) => [key, canonical(value[key])])
    );
  }
  return value;
}

/** A sentence as get_pack gives it, in the form lexicommonsItem makes: the pack's own pattern ids without their prefix. */
export function fromLexicommons(item, packId) {
  const prefix = `${packId}.`;
  const strip = (id) => (id.startsWith(prefix) ? id.slice(prefix.length) : id);
  return canonical({ ...item, patterns: item.patterns?.map(strip) });
}

/** Whether Lexicommons' copy of a sentence (as get_pack gives it) says what ours does, field by field of ours. */
export function sameItem(ours, theirs, packId) {
  const t = fromLexicommons(theirs, packId);
  const fields = Object.keys(ours).filter((key) => ours[key] !== undefined);
  const pick = (item) => Object.fromEntries(fields.map((key) => [key, item[key]]));
  return JSON.stringify(canonical(pick(ours))) === JSON.stringify(canonical(pick(t)));
}

export function samePattern(a, b) {
  return (
    JSON.stringify(canonical({ name: a.name, about: a.about, after: a.after?.length ? a.after : undefined })) ===
    JSON.stringify(canonical({ name: b.name, about: b.about, after: b.after?.length ? b.after : undefined }))
  );
}

/** A word's meaning as Lexicommons shows it in its games: without anything in brackets, up to the first semicolon. */
export function shownMeaning(gloss) {
  return String(gloss)
    .replace(/\s*\([^)]*\)/g, "")
    .split(";")[0]
    .trim();
}
