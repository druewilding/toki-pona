import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canonical,
  checkCourse,
  fromLexicommons,
  gapAsWritten,
  lexicommonsItem,
  lexicommonsPack,
  sameItem,
  shownMeaning,
  loadCourse,
  wordsOf,
} from "../scripts/course.mjs";

const course = loadCourse();

/** A small course of its own, with one chapter, for planting mistakes in. */
function tiny(sentence = {}) {
  return {
    pack: {
      names: { Jan: "jan ala nasin" },
      words: {
        mi: "I",
        moku: "eat",
        li: "marks what the subject does",
        jan: "person",
        pona: "good",
        ala: "not",
        nasin: "way",
      },
    },
    chapters: [
      {
        number: 1,
        file: "01-test.yml",
        title: "Test",
        words: ["mi", "moku", "li", "jan"],
        patterns: { li: { name: "li", about: "li." } },
        sentences: [
          {
            id: "jan-li-moku",
            sentence: "jan li moku",
            natural: "Someone eats",
            literal: ["person", "eat"],
            gap: { word: "jan", options: ["jan", "mi"] },
            wrong: ["jan moku"],
            patterns: ["li"],
            ...sentence,
          },
        ],
      },
    ],
  };
}

test("the course has no problems", () => {
  assert.deepEqual(checkCourse(course), []);
});

test("the dictionary is the 137 words of nimi ku suli", () => {
  const words = Object.keys(course.pack.words);
  assert.equal(words.length, 137);
  for (const word of [
    "epiku",
    "jasima",
    "kijetesantakalu",
    "kin",
    "kipisi",
    "kokosila",
    "ku",
    "lanpan",
    "leko",
    "meso",
    "misikeke",
    "monsuta",
    "n",
    "namako",
    "oko",
    "soko",
    "tonsi",
  ]) {
    assert.ok(words.includes(word), `${word} (ku suli)`);
  }
  assert.ok(!words.includes("ali"), "ali is ale's other way of saying it, not a word of its own");
});

test("a tiny course with nothing wrong passes", () => {
  assert.deepEqual(checkCourse(tiny()), []);
});

test("a word not taught yet is caught", () => {
  const problems = checkCourse(tiny({ sentence: "jan li pona", wrong: ["jan pona"] }));
  assert.ok(
    problems.some((p) => p.includes('"pona" isn\'t taught yet')),
    problems.join("\n")
  );
});

test("a word outside the 137 is caught, and a name isn't", () => {
  assert.ok(
    checkCourse(tiny({ sentence: "jan li moku kepeken", wrong: ["jan moku"] })).some((p) =>
      p.includes('"kepeken" isn\'t one of the 137')
    )
  );
  assert.deepEqual(checkCourse(tiny({ sentence: "jan Jan li moku", wrong: ["jan Jan moku"] })), []);
});

test("a name with no spelling, or one that doesn't spell it, is caught", () => {
  assert.ok(checkCourse(tiny({ sentence: "jan Sonja li moku" })).some((p) => p.includes("isn't in pack.yml's names")));
  const misspelled = tiny();
  misspelled.pack.names = { Jan: "jan nasin ala", Mi: "moku ilo" };
  const problems = checkCourse(misspelled);
  assert.ok(problems.some((p) => p.includes("names.Jan") && p.includes("don't spell it")));
  assert.ok(problems.some((p) => p.includes("names.Mi") && p.includes('"ilo"')));
});

test("the gap is checked", () => {
  assert.ok(
    checkCourse(tiny({ gap: { word: "mi", options: ["mi", "jan"] } })).some((p) => p.includes("isn't in the sentence"))
  );
  assert.ok(
    checkCourse(tiny({ gap: { word: "jan", options: ["mi", "moku"] } })).some((p) => p.includes("must include"))
  );
  assert.ok(
    checkCourse(tiny({ sentence: "jan li jan", gap: { word: "jan", options: ["jan", "mi"] } })).some((p) =>
      p.includes("needs at")
    )
  );
  assert.deepEqual(
    checkCourse(tiny({ sentence: "jan li jan", gap: { word: "jan", at: 2, options: ["jan", "mi"] } })),
    []
  );
});

test("a wrong version that's the sentence itself is caught", () => {
  assert.ok(checkCourse(tiny({ wrong: ["Jan li moku"] })).some((p) => p.includes("the sentence itself")));
});

test("a pattern no chapter declares is caught", () => {
  assert.ok(checkCourse(tiny({ patterns: ["e"] })).some((p) => p.includes('"e" isn\'t declared')));
});

test("a word taught twice is caught", () => {
  const twice = tiny();
  twice.chapters.push({ number: 2, file: "02-test.yml", title: "Again", words: ["mi"], sentences: [] });
  assert.ok(checkCourse(twice).some((p) => p.includes("already taught in chapter 1")));
});

test("a full stop at the end is caught", () => {
  assert.ok(checkCourse(tiny({ sentence: "jan li moku." })).some((p) => p.includes("no full stop")));
  assert.ok(checkCourse(tiny({ wrong: ["jan moku."] })).some((p) => p.includes("no full stop")));
  assert.ok(checkCourse(tiny({ natural: "Someone eats." })).some((p) => p.includes("no full stop")));
  assert.ok(!checkCourse(tiny({ natural: "Does someone eat?" })).some((p) => p.includes("no full stop")));
});

test("words lose the punctuation around them", () => {
  assert.deepEqual(wordsOf("toki, jan Sonja! sina pona ala pona?"), [
    "toki",
    "jan",
    "Sonja",
    "sina",
    "pona",
    "ala",
    "pona",
  ]);
});

test("each word is its own dictionary form, and a name has none", () => {
  assert.deepEqual(lexicommonsItem({ id: "x", sentence: "jan Sonja li pona" }).lemmas, {
    jan: "jan",
    li: "li",
    pona: "pona",
  });
});

test("only taught words go to Lexicommons", () => {
  const pack = lexicommonsPack(course);
  const taught = course.chapters.flatMap((chapter) => chapter.words);
  assert.deepEqual(Object.keys(pack.words).sort(), [...taught].sort());
});

test("a sentence as Lexicommons gives it back is the same as ours", () => {
  // As get_pack returned mi-moku on 1 Dec 2026.
  const theirs = {
    id: "mi-moku",
    sentence: "mi moku",
    lemmas: { mi: "mi", moku: "moku" },
    literal: ["I", "eat"],
    english: null,
    natural: "I eat",
    wrong: ["mi li moku"],
    gap: { word: "mi", options: ["mi", "sina", "ona"] },
    patterns: ["toki-pona.mi-sina"],
  };
  const ours = lexicommonsPack(course).items.find((item) => item.id === "mi-moku");
  assert.deepEqual(fromLexicommons(theirs, "toki-pona"), canonical(ours));
});

test("a gap word with a comma carries it into itself and every option, and the sentence's last mark doesn't", () => {
  assert.equal(gapAsWritten("jan Sonja o, toki!", { word: "o", options: ["o", "li", "la"] }).word, "o,");
  assert.equal(gapAsWritten("pona a!", { word: "a", options: ["a", "o"] }).word, "a");
  assert.deepEqual(gapAsWritten("jan Sonja o, toki!", { word: "o", options: ["o", "li", "la"] }).options, [
    "o,",
    "li,",
    "la,",
  ]);
  assert.deepEqual(gapAsWritten("pona a!", { word: "a", options: ["a", "o"] }).options, ["a", "o"]);
  assert.deepEqual(gapAsWritten("mi moku", { word: "mi", options: ["mi", "sina"] }).options, ["mi", "sina"]);
});

test("a mark standing on its own isn't counted when the gap says at", () => {
  // The build counts "mi — mi moku" as mi, mi, moku: at 1 is the second mi, which has no punctuation.
  assert.deepEqual(gapAsWritten("mi — mi moku", { word: "mi", at: 1, options: ["mi", "jan"] }).options, ["mi", "jan"]);
  assert.deepEqual(gapAsWritten("mi — mi, moku", { word: "mi", at: 1, options: ["mi", "jan"] }).options, [
    "mi,",
    "jan,",
  ]);
});

test("a sentence is the same when Lexicommons adds fields of its own", () => {
  const ours = lexicommonsPack(course).items.find((item) => item.id === "mi-moku");
  const theirs = { ...ours, english: null, patterns: ["toki-pona.mi-sina"], added: "2026-12-01", copyOf: null };
  assert.ok(sameItem(ours, theirs, "toki-pona"));
  assert.ok(!sameItem(ours, { ...theirs, natural: "I eat food" }, "toki-pona"));
});

test("a meaning that Lexicommons would show blank is caught", () => {
  const blank = tiny();
  blank.pack.words.li = "(between the subject and what's said about it)";
  assert.ok(checkCourse(blank).some((p) => p.includes("words.li") && p.includes("blank")));
  assert.equal(shownMeaning("hey; should (calls someone)"), "hey");
});
