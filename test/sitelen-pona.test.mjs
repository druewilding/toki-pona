import assert from "node:assert/strict";
import { test } from "node:test";
import { LETTERS, sitelenPona, spelling } from "../js/sitelen-pona.js";
import { loadCourse } from "../scripts/course.mjs";

const { pack } = loadCourse();
const options = { names: pack.names, words: Object.keys(pack.words) };
const pieces = (text) => sitelenPona(text, options);

test("each letter's word is in the dictionary and starts with it", () => {
  assert.equal(Object.keys(LETTERS).length, 14);
  for (const [letter, word] of Object.entries(LETTERS)) {
    assert.ok(word in pack.words, word);
    assert.equal(word[0], letter);
  }
});

test("a name goes in a cartouche, and the words and marks around it stay", () => {
  assert.deepEqual(pieces("jan Sonja o, toki!"), [
    { text: "jan " },
    { cartouche: `[${pack.names.Sonja}] ` },
    { text: "o, toki!" },
  ]);
  assert.deepEqual(pieces("mi moku"), [{ text: "mi moku" }]);
});

test("a name the course doesn't spell gets a word for each letter", () => {
  assert.equal(spelling("Mali"), "moku ale lili ilo");
});

test("a name that Toki Pona's letters can't spell stays in Latin letters", () => {
  assert.deepEqual(pieces("jan Robert"), [{ text: "jan " }, { latin: "Robert" }]);
});

test("a capital at the start of a sentence doesn't make a word a name, but one further in does", () => {
  assert.deepEqual(pieces("Mi moku. Sina pona"), [{ text: "mi moku. sina pona" }]);
  assert.deepEqual(pieces("jan Lili"), [{ text: "jan " }, { cartouche: "[lili ilo lili ilo]" }]);
});

test("a cartouche already in brackets is left alone", () => {
  assert.deepEqual(pieces("jan [Suli olin] li"), [{ text: "jan [Suli olin] li" }]);
});

test("a question mark isn't drawn, and between two sentences it's the dot", () => {
  assert.deepEqual(pieces("nimi sina li seme?"), [{ text: "nimi sina li seme" }]);
  assert.deepEqual(pieces("sina pona ala pona? Mi pona"), [{ text: "sina pona ala pona. mi pona" }]);
  assert.deepEqual(pieces("seme?\nMi pona"), [{ text: "seme\nmi pona" }]);
});
