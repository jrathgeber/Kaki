import assert from "node:assert/strict";
import test from "node:test";
import { analyze, compose, defaultPicks, validateDictionary } from "../js/dictionary.js";

test("dictionary readings agree with their kanji", () => {
  const errors = validateDictionary();
  assert.deepEqual(errors, []);
});

test("a sentence keeps particles and converts known words", () => {
  const analyzed = analyze("きょうはがっこうにいきます");
  const text = compose(analyzed.chunks, defaultPicks(analyzed.chunks));
  assert.equal(text, "今日は学校に行きます");
  assert.equal(text.includes("二"), false);
});

test("everyday writing can be turned into beginner kanji", () => {
  const samples = [
    ["ともだちとごはんをたべました", "友達とご飯を食べました"],
    ["わたしはきのうとうきょうにいきました", "私は昨日東京に行きました"],
    ["おかあさんにおいしいりょうりをならいました", "お母さんに美味しい料理を習いました"],
  ];
  for (const [input, expected] of samples) {
    const analyzed = analyze(input);
    assert.equal(compose(analyzed.chunks, defaultPicks(analyzed.chunks)), expected);
  }
});

test("the same sound can offer more than one kanji", () => {
  const analyzed = analyze("はし");
  const words = analyzed.exact.map((entry) => entry.word);
  assert.ok(words.includes("橋"));
  assert.ok(words.includes("箸"));
  assert.ok(words.includes("端"));
});

test("polite verb endings keep their kanji", () => {
  assert.equal(analyze("たべました").exact.some((entry) => entry.word === "食べました"), true);
  assert.equal(analyze("いきました").exact.some((entry) => entry.word === "行きました"), true);
  assert.equal(analyze("いって").exact.some((entry) => entry.word === "行って"), true);
  assert.equal(analyze("きます").exact.some((entry) => entry.word === "来ます"), true);
  assert.equal(analyze("きます").exact.some((entry) => entry.word === "着ます"), true);
});

test("a name suffix is not rewritten as the number three", () => {
  const analyzed = analyze("おかあさん");
  const text = compose(analyzed.chunks, defaultPicks(analyzed.chunks));
  assert.equal(text, "お母さん");
});

test("selecting a one-kana reading still offers kanji", () => {
  const analyzed = analyze("ひ");
  const words = analyzed.exact.map((entry) => entry.word);
  assert.ok(words.includes("日"));
  assert.ok(words.includes("火"));
  assert.equal(analyzed.chunks.some((chunk) => chunk.choices.length), false);
});
