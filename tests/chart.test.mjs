import assert from "node:assert/strict";
import test from "node:test";
import { DATES, HIRAGANA_ROWS, KATAKANA_ROWS, PARTICLES, PRONOUNS, PUNCTUATION, QUESTION_WORDS, USEFUL_KANJI, kanaList } from "../js/chart.js";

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

test("question words cover who, what, where, when, why, and how", () => {
  const words = Object.fromEntries(QUESTION_WORDS.flatMap((group) => group.items));
  assert.equal(words["何"], "nani / nan · what");
  assert.equal(words["誰"], "dare · who");
  assert.equal(words["どこ"], "doko · where");
  assert.equal(words["いつ"], "itsu · when");
  assert.equal(words["どうして"], "doushite · why");
  assert.equal(words["いくら"], "ikura · how much money");
  assert.equal(words["どなた"], "donata · who, polite");
  assert.equal(words["どうやって"], "douyatte · how, method");
  assert.equal(new Set(Object.keys(words)).size, Object.keys(words).length);
});

test("pronouns include watashi and watakushi", () => {
  const words = Object.fromEntries(PRONOUNS.flatMap((group) => group.items));
  assert.equal(words["私"], "watashi · I");
  assert.equal(words["わたくし"], "watakushi · I, formal");
  assert.equal(words["あなた"], "anata · you");
  assert.equal(words["私たち"], "watashitachi · we");
  assert.equal(new Set(Object.keys(words)).size, Object.keys(words).length);
});

test("dates include today, weekdays, and months", () => {
  const words = Object.fromEntries(DATES.flatMap((group) => group.items));
  assert.equal(words["今日"], "kyou · today");
  assert.equal(words["明日"], "ashita · tomorrow");
  assert.equal(words["昨日"], "kinou · yesterday");
  assert.equal(words["月曜日"], "getsuyoubi · Monday");
  assert.equal(words["日曜日"], "nichiyoubi · Sunday");
  assert.equal(words["1月"], "ichigatsu · January");
  assert.equal(words["4月"], "shigatsu · April");
  assert.equal(words["12月"], "juunigatsu · December");
  assert.equal(new Set(Object.keys(words)).size, Object.keys(words).length);
});
