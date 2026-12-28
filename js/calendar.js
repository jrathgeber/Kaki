/** Local calendar day, YYYY-MM-DD. */
export function dayKey(timestamp) {
  const date = new Date(timestamp);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function todayKey(now = new Date()) {
  return dayKey(now.getTime());
}

export function dayLabel(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function monthLabel(year, month) {
  return new Date(year, month, 1).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}

/** Six Sunday-first weeks. Days from the neighboring months stay clickable. */
export function monthGrid(year, month) {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - first.getDay());
  const cells = [];
  for (let i = 0; i < 42; i += 1) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    cells.push({
      key: dayKey(date.getTime()),
      day: date.getDate(),
      inMonth: date.getMonth() === month && date.getFullYear() === year,
    });
  }
  return cells;
}

export function daysWithWriting(drafts, history) {
  const days = new Set();
  for (const draft of drafts) days.add(dayKey(draft.updatedAt || draft.createdAt || 0));
  for (const entry of history) days.add(dayKey(entry.createdAt || 0));
  return days;
}

/** Drafts land on the day they were last saved. Checks land on the day they were made. */
export function writingsOnDay(drafts, history, key) {
  const items = [];
  for (const draft of drafts) {
    const time = draft.updatedAt || draft.createdAt || 0;
    if (dayKey(time) === key) items.push({ type: "draft", time, draft });
  }
  for (const entry of history) {
    const time = entry.createdAt || 0;
    if (dayKey(time) === key) items.push({ type: "check", time, entry });
  }
  items.sort((a, b) => b.time - a.time);
  return items;
}
