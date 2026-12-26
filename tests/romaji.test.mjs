import assert from "node:assert/strict";
import test from "node:test";
import {
  applyTyping,
  convertAll,
  convertPaste,
  flushTyping,
  toKatakana,
  typeSequence,
} from "../js/romaji.js";

test("the spec example: konnichiha becomes こんにちは", () => {
  assert.equal(typeSequence("konnichiha"), "こんにちは");
});

test("common beginner romaji", () => {
  assert.equal(typeSequence("arigatou"), "ありがとう");
  assert.equal(typeSequence("gakkou"), "がっこう");
  assert.equal(typeSequence("kippu"), "きっぷ");
  assert.equal(typeSequence("matcha"), "まっちゃ");
  assert.equal(typeSequence("maccha"), "まっちゃ");
  assert.equal(typeSequence("toukyou"), "とうきょう");
  assert.equal(typeSequence("ren'ai"), "れんあい");
  assert.equal(typeSequence("kanji"), "かんじ");
  assert.equal(typeSequence("nani"), "なに");
  assert.equal(typeSequence("chotto"), "ちょっと");
  assert.equal(typeSequence("kekkon"), "けっこん");
  assert.equal(typeSequence("ookii"), "おおきい");
  assert.equal(typeSequence("shokudou"), "しょくどう");
});

test("particle spellings follow the letters", () => {
  assert.equal(typeSequence("wa"), "わ");
  assert.equal(typeSequence("wo"), "を");
  assert.equal(typeSequence("ha"), "は");
  assert.equal(typeSequence("he"), "へ");
  assert.equal(typeSequence("o"), "お");
});

test("a final n waits, then flushes", () => {
  const typed = applyTyping("nihon", 5, "hira");
  assert.equal(typed.value, "にほn");
  assert.equal(flushTyping(typed.value, typed.cursor, "hira").value, "にほん");
  assert.equal(typeSequence("nihon"), "にほん");
});

test("katakana uses the long-vowel mark for doubled vowels", () => {
  assert.equal(typeSequence("koohii", "kata"), "コーヒー");
  assert.equal(typeSequence("konnichiha", "kata"), "コンニチハ");
  assert.equal(toKatakana("がっこう"), "ガッコウ");
});

test("letters kept from Latin mode are not converted", () => {
  assert.equal(applyTyping("Cafea", 5, "hira", 4).value, "Cafeあ");
  assert.equal(flushTyping("Cafe", 4, "hira", 4).value, "Cafe");
  assert.equal(flushTyping("けn", 2, "hira", 0).value, "けん");
});

test("typing continues after kana that is already written", () => {
  const step = applyTyping("こんにちはka", "こんにちはka".length, "hira");
  assert.equal(step.value, "こんにちはか");
});

test("punctuation and paste", () => {
  assert.equal(convertAll("konnichiha. genki desu", "hira"), "こんにちは。 げんき です");
  assert.equal(convertPaste("konnichiha", "hira"), "こんにちは");
  assert.equal(convertPaste("Hello, my name is Sam", "hira"), "Hello, my name is Sam");
  assert.equal(convertPaste("今日は konnichiha", "hira"), "今日は konnichiha");
});
