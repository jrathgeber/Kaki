import assert from "node:assert/strict";
import test from "node:test";
import { applySuggestion, prepareSuggestions } from "../js/feedback.js";

const text = "わたしはがっこういく。";

test("suggestions must quote the learner and stay apart", () => {
  const suggestions = prepareSuggestions(text, [
    {
      original: "がっこういく",
      suggestion: "がっこうにいきます",
      explanation: "Add に, and use いきます for polite speech.",
      level: "essential",
      start: 4,
      end: 10,
    },
    {
      original: "がっこういく",
      suggestion: "がっこうにいきます",
      explanation: "Duplicate of the same spot.",
      level: "optional",
      start: 4,
      end: 10,
    },
    {
      original: "missing",
      suggestion: "x",
      explanation: "Not in the draft.",
      level: "essential",
      start: 0,
      end: 7,
    },
  ]);
  assert.equal(suggestions.length, 1);
  assert.equal(suggestions[0].level, "essential");
  assert.equal(text.slice(suggestions[0].start, suggestions[0].end), "がっこういく");
});

test("accepting one suggestion leaves the rest of the draft", () => {
  const suggestions = prepareSuggestions(text, [
    {
      original: "わたし",
      suggestion: "私",
      explanation: "Optional kanji.",
      level: "optional",
      start: 0,
      end: 3,
    },
    {
      original: "がっこういく",
      suggestion: "がっこうにいきます",
      explanation: "Add に and the polite ending.",
      level: "essential",
      start: 4,
      end: 10,
    },
  ]);
  const essential = suggestions.find((item) => item.level === "essential");
  const applied = applySuggestion(text, suggestions, essential.id);
  assert.equal(applied.text, "わたしはがっこうにいきます。");
  const optional = applied.suggestions.find((item) => item.level === "optional");
  assert.equal(optional.status, "open");
  assert.equal(applied.text.slice(optional.start, optional.end), "わたし");
});

test("a suggestion the learner already edited is not forced in", () => {
  const suggestions = prepareSuggestions(text, [
    {
      original: "わたし",
      suggestion: "私",
      explanation: "Optional kanji.",
      level: "optional",
      start: 0,
      end: 3,
    },
  ]);
  const applied = applySuggestion("ぼくはがっこういく。", suggestions, suggestions[0].id);
  assert.equal(applied.text, "ぼくはがっこういく。");
  assert.equal(applied.suggestions[0].status, "stale");
});
