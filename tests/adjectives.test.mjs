import assert from "node:assert/strict";
import test from "node:test";
import { I_ADJECTIVES, NA_ADJECTIVES, adjectiveForms, findAdjective } from "../js/adjectives.js";

function form(adjective, label) {
  const match = adjectiveForms(adjective).find((item) => item.label === label);
  assert.ok(match, label);
  return match.value;
}

test("i adjectives use くない and かった", () => {
  const takai = findAdjective("takai");
  assert.equal(form(takai, "not · くない"), "高くない");
  assert.equal(form(takai, "was · かった"), "高かった");
  assert.equal(form(takai, "was not"), "高くなかった");
  assert.equal(form(takai, "and · くて"), "高くて");
  assert.equal(form(takai, "adverb · く"), "高く");
  assert.equal(form(takai, "polite · です"), "高いです");
  assert.equal(form(takai, "polite was"), "高かったです");
});

test("いい changes to よ before く and かった", () => {
  const ii = findAdjective("ii");
  assert.equal(form(ii, "now"), "いい");
  assert.equal(form(ii, "not · くない"), "よくない");
  assert.equal(form(ii, "was · かった"), "よかった");
  assert.equal(form(ii, "was not"), "よくなかった");
  assert.equal(form(ii, "and · くて"), "よくて");
  assert.equal(form(ii, "adverb · く"), "よく");
  assert.equal(form(ii, "polite was"), "よかったです");
});

test("na adjectives use じゃない and でした", () => {
  const shizuka = findAdjective("shizuka");
  assert.equal(form(shizuka, "before a noun · な"), "静かな");
  assert.equal(form(shizuka, "not · じゃない"), "静かじゃない");
  assert.equal(form(shizuka, "was · でした"), "静かでした");
  assert.equal(form(shizuka, "casual was · だった"), "静かだった");
  assert.equal(form(shizuka, "was not"), "静かじゃなかった");
  assert.equal(form(shizuka, "polite not"), "静かじゃありません");
  assert.equal(form(shizuka, "and · で"), "静かで");
  assert.equal(form(shizuka, "adverb · に"), "静かに");
});

test("きれい stays a na adjective", () => {
  const kirei = findAdjective("kirei");
  const values = adjectiveForms(kirei).map((item) => item.value);
  assert.ok(values.includes("きれいじゃない"));
  assert.ok(values.includes("きれいでした"));
  assert.equal(values.includes("きれくない"), false);
});

test("the easy lists are unique", () => {
  const ids = [...I_ADJECTIVES, ...NA_ADJECTIVES].map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(I_ADJECTIVES.length >= 12);
  assert.ok(NA_ADJECTIVES.length >= 10);
  for (const item of I_ADJECTIVES) assert.ok(item.word.endsWith("い"));
});
