import assert from "node:assert/strict";
import test from "node:test";
import { HIRAGANA_ROWS, KATAKANA_ROWS, PARTICLES, PUNCTUATION, USEFUL_KANJI, kanaList } from "../js/chart.js";

test("the kana charts are the 46 basic characters", () => {
  const hira = kanaList(HIRAGANA_ROWS);
  const kata = kanaList(KATAKANA_ROWS);
  assert.equal(hira.length, 46);
  assert.equal(kata.length, 46);
  assert.equal(new Set(hira).size, 46);
  assert.equal(new Set(kata).size, 46);
  assert.equal(hira[0], "あ");
  assert.equal(hira.at(-1), "ん");
  assert.equal(kata[0], "ア");
  assert.equal(kata.at(-1), "ン");
  assert.ok(hira.includes("を"));
  assert.ok(kata.includes("ヲ"));
});

test("useful kanji are 46 everyday characters with a gloss", () => {
  const items = USEFUL_KANJI.flatMap((group) => group.items);
  assert.equal(items.length, 46);
  assert.equal(new Set(items.map(([char]) => char)).size, 46);
  const gloss = Object.fromEntries(items);
  assert.equal(gloss["私"], "me");
  assert.equal(gloss["君"], "you");
  assert.equal(gloss["食"], "eat");
  assert.equal(gloss["飲"], "drink");
  assert.equal(gloss["好"], "like");
});

test("punctuation and the main particles are available to insert", () => {
  const marks = PUNCTUATION.map(([mark]) => mark);
  assert.ok(marks.includes("。") && marks.includes("、") && marks.includes("？"));
  const particles = Object.fromEntries(PARTICLES.flatMap((group) => group.items));
  assert.equal(particles["は"], "wa · topic");
  assert.equal(particles["を"], "wo · object");
  assert.equal(particles["と"], "to · and, with");
  assert.equal(particles["が"], "ga · subject");
  assert.equal(particles["も"], "mo · also");
});
