const KEYS = {
  drafts: "kaki.drafts.v1",
  history: "kaki.history.v1",
  phrases: "kaki.phrases.v1",
};

function read(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function loadDrafts() {
  return read(KEYS.drafts).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function loadHistory() {
  return read(KEYS.history).sort((a, b) => b.createdAt - a.createdAt);
}

export function loadPhrases() {
  return read(KEYS.phrases).sort((a, b) => b.createdAt - a.createdAt);
}

export function upsertDraft(draft) {
  const drafts = read(KEYS.drafts).filter((item) => item.id !== draft.id);
  drafts.push(draft);
  write(KEYS.drafts, drafts);
}

export function deleteDraft(id) {
  write(KEYS.drafts, read(KEYS.drafts).filter((item) => item.id !== id));
}

export function deleteAllDrafts() {
  write(KEYS.drafts, []);
}

export function addHistory(entry) {
  const history = read(KEYS.history);
  history.push(entry);
  write(KEYS.history, history.slice(-200));
}

export function deleteHistory(id) {
  write(KEYS.history, read(KEYS.history).filter((item) => item.id !== id));
}

export function updateHistory(id, patch) {
  write(KEYS.history, read(KEYS.history).map((item) => (
    item.id === id ? { ...item, ...patch } : item
  )));
}

export function deleteAllHistory() {
  write(KEYS.history, []);
}

export function addPhrase(phrase) {
  const phrases = read(KEYS.phrases);
  const duplicate = phrases.some((item) => (
    item.original === phrase.original && item.suggestion === phrase.suggestion
  ));
  if (!duplicate) phrases.push(phrase);
  write(KEYS.phrases, phrases);
  return !duplicate;
}

export function deletePhrase(id) {
  write(KEYS.phrases, read(KEYS.phrases).filter((item) => item.id !== id));
}

export function deleteAllPhrases() {
  write(KEYS.phrases, []);
}
