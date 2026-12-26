const LEVELS = new Set(["essential", "recommended", "optional"]);

function findSpan(text, original, hint) {
  if (!original) return null;
  const hintIndex = Number.isFinite(hint) ? hint : 0;
  if (text.slice(hintIndex, hintIndex + original.length) === original) {
    return [hintIndex, hintIndex + original.length];
  }
  let best = -1;
  let from = 0;
  while (from <= text.length) {
    const found = text.indexOf(original, from);
    if (found < 0) break;
    if (best < 0 || Math.abs(found - hintIndex) < Math.abs(best - hintIndex)) best = found;
    from = found + 1;
  }
  if (best < 0) return null;
  return [best, best + original.length];
}

/** Drop suggestions we cannot place, and overlapping ones. */
export function prepareSuggestions(text, rawList) {
  const occupied = [];
  const suggestions = [];
  const list = Array.isArray(rawList) ? rawList : [];

  list.forEach((item, index) => {
    if (!item || typeof item !== "object") return;
    const original = String(item.original || "");
    const suggestion = String(item.suggestion || "");
    const explanation = String(item.explanation || "").trim();
    if (!explanation) return;
    if (original && suggestion === original) return;

    let start = -1;
    let end = -1;
    if (original) {
      const span = findSpan(text, original, Number(item.start));
      if (!span) return;
      [start, end] = span;
      if (occupied.some(([s, e]) => start < e && end > s)) return;
      occupied.push([start, end]);
    }

    const level = LEVELS.has(item.level) ? item.level : "recommended";
    suggestions.push({
      id: `s${index}-${start}`,
      original,
      suggestion,
      explanation,
      level,
      start,
      end,
      status: "open",
    });
  });

  const order = { essential: 0, recommended: 1, optional: 2 };
  suggestions.sort((a, b) => (order[a.level] - order[b.level]) || (a.start - b.start));
  return suggestions;
}

/**
 * Replace one suggestion in the draft.
 * Later suggestions shift. Overlapping ones are marked stale.
 */
export function applySuggestion(text, suggestions, id) {
  const current = suggestions.find((item) => item.id === id);
  if (!current || current.status !== "open") return null;
  if (!current.suggestion || current.start < 0) return null;
  if (text.slice(current.start, current.end) !== current.original) {
    return {
      text,
      suggestions: suggestions.map((item) => (
        item.id === id ? { ...item, status: "stale" } : item
      )),
    };
  }

  const nextText = text.slice(0, current.start) + current.suggestion + text.slice(current.end);
  const delta = current.suggestion.length - current.original.length;
  const next = suggestions.map((item) => {
    if (item.id === id) return { ...item, status: "used" };
    if (item.status !== "open" || item.start < 0) return item;
    if (item.start >= current.end) {
      return { ...item, start: item.start + delta, end: item.end + delta };
    }
    if (item.end <= current.start) return item;
    return { ...item, status: "stale" };
  });
  return { text: nextText, suggestions: next };
}

export function skipSuggestion(suggestions, id) {
  return suggestions.map((item) => (
    item.id === id && item.status === "open" ? { ...item, status: "skipped" } : item
  ));
}

export function restoreSuggestion(suggestions, id) {
  return suggestions.map((item) => (
    item.id === id && item.status === "skipped" ? { ...item, status: "open" } : item
  ));
}
