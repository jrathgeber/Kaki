import { attachEditor } from "./editor.js";
import { analyze, compose, defaultPicks } from "./dictionary.js";
import { dayLabel, daysWithWriting, monthGrid, monthLabel, todayKey, writingsOnDay } from "./calendar.js";
import { I_ADJECTIVES, NA_ADJECTIVES, adjectiveForms, findAdjective, formNote } from "./adjectives.js";
import { DATES, HIRAGANA_ROWS, KATAKANA_ROWS, PARTICLES, PRONOUNS, PUNCTUATION, QUESTION_WORDS, USEFUL_KANJI } from "./chart.js";
import { convertAll } from "./romaji.js";
import { applySuggestion, prepareSuggestions, restoreSuggestion, skipSuggestion } from "./feedback.js";
import {
  addHistory,
  addPhrase,
  deleteAllDrafts,
  deleteAllHistory,
  deleteAllPhrases,
  deleteDraft,
  deleteHistory,
  deletePhrase,
  loadDrafts,
  loadHistory,
  loadPhrases,
  updateHistory,
  upsertDraft,
} from "./storage.js";

const $ = (id) => document.getElementById(id);

const TONE_HINT = {
  casual: "Casual is the plain form, like たべる and たのしかった.",
  polite: "Polite is です and ます.",
  business: "Businesslike stays simple: です and ます, plus a greeting and a closing.",
};

const SCRIPT_STATUS = {
  hira: "Hiragana. Type the sounds: konnichiha → こんにちは.",
  kata: "Katakana. Type the sounds: koohii → コーヒー.",
  latin: "Latin. Letters stay as you type them.",
};

const PLACEHOLDERS = {
  message: "Type romaji here. Try: kyou ha tomodachi to gohan wo tabemasu.",
  email: "Write the email in Japanese. A greeting, your point, then a closing.",
  social: "Write a short post. One to three sentences is enough.",
  free: "Write anything you want to practice.",
};

const LEVEL_LABEL = {
  essential: "Essential",
  recommended: "Recommended",
  optional: "Optional",
};

const MODE_LABEL = {
  check: "Writing check",
  natural: "Naturalness",
  explain: "Explanation",
  alternatives: "Another way",
  example: "Full example",
  simpler: "Simpler explanation",
};

const opened = new Date();
const state = {
  view: "write",
  kind: "message",
  tone: "polite",
  script: "hira",
  chart: "kana",
  adjectiveId: "ookii",
  viewYear: opened.getFullYear(),
  viewMonth: opened.getMonth(),
  selectedDay: todayKey(opened),
  draftId: null,
  createdAt: Date.now(),
  busy: false,
  serverOk: true,
  feedbackReady: true,
  feedback: null,
  picker: null,
  error: "",
};

let saveTimer = 0;
let suspendSave = false;
let suspendPickerClose = false;
let activeName = "body";

const bodyEditor = attachEditor($("body"), () => state.script, onEdit);
const subjectEditor = attachEditor($("subject"), () => state.script, onEdit);

function editorByName(name) {
  return name === "subject" ? subjectEditor : bodyEditor;
}

function onEdit() {
  if (!suspendPickerClose) hidePicker();
  scheduleSave();
  updateCheckedNote();
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveDraft, 450);
}

function saveDraft() {
  if (suspendSave) return;
  const text = bodyEditor.getValue();
  const subject = subjectEditor.getValue();
  if (!text.trim() && !subject.trim()) {
    $("save-status").textContent = "Nothing to save yet. Drafts stay on this device.";
    return;
  }
  if (!state.draftId) {
    state.draftId = crypto.randomUUID();
    state.createdAt = Date.now();
  }
  upsertDraft({
    id: state.draftId,
    kind: state.kind,
    tone: state.tone,
    script: state.script,
    subject,
    text,
    createdAt: state.createdAt,
    updatedAt: Date.now(),
  });
  $("save-status").textContent = "Saved on this device.";
  refreshCounts();
  if (state.view === "drafts") renderDrafts();
}

function node(tag, attrs = {}, children = []) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (key === "class") element.className = value;
    else if (key === "hidden") element.hidden = Boolean(value);
    else if (key.startsWith("on") && typeof value === "function") {
      element.addEventListener(key.slice(2).toLowerCase(), value);
    } else element.setAttribute(key, String(value));
  }
  for (const child of [].concat(children)) {
    if (child == null || child === false) continue;
    element.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return element;
}

function formatWhen(timestamp) {
  return new Date(timestamp).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function preview(text) {
  const flat = String(text || "").replace(/\s+/g, " ").trim();
  if (!flat) return "(empty)";
  return flat.length > 96 ? `${flat.slice(0, 96)}…` : flat;
}

function syncControls() {
  for (const button of document.querySelectorAll("[data-kind]")) {
    button.setAttribute("aria-pressed", String(button.dataset.kind === state.kind));
  }
  for (const button of document.querySelectorAll("[data-tone]")) {
    button.setAttribute("aria-pressed", String(button.dataset.tone === state.tone));
  }
  for (const button of document.querySelectorAll("[data-script]")) {
    button.setAttribute("aria-pressed", String(button.dataset.script === state.script));
  }
  $("tone-hint").textContent = TONE_HINT[state.tone];
  $("script-status").textContent = SCRIPT_STATUS[state.script];
  $("subject-wrap").hidden = state.kind !== "email";
  $("body").placeholder = PLACEHOLDERS[state.kind];
  $("kanji-button").setAttribute("aria-expanded", String(Boolean(state.picker)));
  $("kanji-chart-button").setAttribute("aria-pressed", String(state.chart === "kanji"));
  $("punct-chart-button").setAttribute("aria-pressed", String(state.chart === "punct"));
  $("particle-chart-button").setAttribute("aria-pressed", String(state.chart === "particles"));
  $("question-chart-button").setAttribute("aria-pressed", String(state.chart === "questions"));
  $("adjective-chart-button").setAttribute("aria-pressed", String(state.chart === "adjectives"));
  $("pronoun-chart-button").setAttribute("aria-pressed", String(state.chart === "pronouns"));
  $("date-chart-button").setAttribute("aria-pressed", String(state.chart === "dates"));
  renderChart();
}

function showView(view) {
  if (view !== state.view) saveDraft();
  state.view = view;
  for (const name of ["write", "drafts", "history", "saved"]) {
    $(`view-${name}`).hidden = name !== view;
  }
  for (const button of document.querySelectorAll("[data-view]")) {
    if (button.dataset.view === view) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  if (view === "drafts") renderDrafts();
  if (view === "history") renderHistory();
  if (view === "saved") renderPhrases();
  refreshCounts();
}

function refreshCounts() {
  const drafts = loadDrafts();
  const history = loadHistory();
  const phrases = loadPhrases();
  const counts = {
    "draft-count": drafts.length,
    "draft-count-side": drafts.length,
    "history-count": history.length,
    "history-count-side": history.length,
    "saved-count": phrases.length,
    "saved-count-side": phrases.length,
  };
  for (const [id, count] of Object.entries(counts)) {
    $(id).textContent = count ? `(${count})` : "";
  }
  renderDesk();
}

function openSavedDraft(draft) {
  if (draft.id === state.draftId) {
    showView("write");
    bodyEditor.focus();
    return;
  }
  saveDraft();
  loadIntoEditor(draft);
  bodyEditor.focus();
}

function renderDesk() {
  const drafts = loadDrafts();
  const history = loadHistory();
  const marked = daysWithWriting(drafts, history);
  const today = todayKey();
  const calendar = $("calendar");
  calendar.replaceChildren();
  const head = node("div", { class: "cal-head" }, [
    node("h2", {}, monthLabel(state.viewYear, state.viewMonth)),
    node("div", { class: "cal-nav" }, [
      node("button", { type: "button", "data-shift": "-1", "aria-label": "Previous month" }, "‹"),
      node("button", { type: "button", "data-shift": "1", "aria-label": "Next month" }, "›"),
    ]),
  ]);
  calendar.append(head);
  if (state.selectedDay !== today) {
    calendar.append(node("button", { type: "button", class: "cal-today", "data-today": "true" }, "Today"));
  }
  calendar.append(node("div", { class: "cal-week", "aria-hidden": "true" }, ["S", "M", "T", "W", "T", "F", "S"].map((letter) => node("span", {}, letter))));
  const grid = node("div", { class: "cal-grid" });
  for (const cell of monthGrid(state.viewYear, state.viewMonth)) {
    const classes = ["cal-day"];
    if (!cell.inMonth) classes.push("outside");
    if (cell.key === today) classes.push("today");
    if (marked.has(cell.key)) classes.push("has");
    grid.append(node("button", {
      type: "button",
      class: classes.join(" "),
      "data-day": cell.key,
      "aria-pressed": String(cell.key === state.selectedDay),
      "aria-label": marked.has(cell.key) ? `${dayLabel(cell.key)}, writing saved` : dayLabel(cell.key),
    }, String(cell.day)));
  }
  calendar.append(grid);

  $("day-heading").textContent = dayLabel(state.selectedDay);
  const dayHost = $("day-list");
  const items = writingsOnDay(drafts, history, state.selectedDay);
  dayHost.replaceChildren();
  if (!items.length) dayHost.append(emptyLibrary("Nothing saved on this day."));
  for (const item of items) {
    if (item.type === "draft") {
      dayHost.append(node("button", {
        type: "button",
        class: `day-row${item.draft.id === state.draftId ? " is-open" : ""}`,
        "data-draft": item.draft.id,
      }, [
        node("b", {}, preview(item.draft.text || item.draft.subject)),
        node("small", {}, `${labelKind(item.draft.kind)} · ${formatWhen(item.time)}`),
      ]));
    } else {
      dayHost.append(node("button", {
        type: "button",
        class: "day-row",
        "data-history": item.entry.id,
      }, [
        node("b", {}, preview(item.entry.text)),
        node("small", {}, `Check · ${formatWhen(item.time)}`),
      ]));
    }
  }

  const docHost = $("doc-list");
  docHost.replaceChildren();
  if (!drafts.length) {
    docHost.append(emptyLibrary("Nothing saved yet."));
    return;
  }
  for (const draft of drafts) {
    docHost.append(node("button", {
      type: "button",
      class: `doc-row${draft.id === state.draftId ? " is-open" : ""}`,
      "data-draft": draft.id,
    }, [
      node("b", {}, preview(draft.text || draft.subject)),
      node("small", {}, `${labelKind(draft.kind)} · ${formatWhen(draft.updatedAt)}`),
    ]));
  }
}

function loadIntoEditor(record, { newId = false, feedback = null } = {}) {
  suspendSave = true;
  state.kind = record.kind || "message";
  state.tone = record.tone || "polite";
  state.script = record.script || "hira";
  state.feedback = feedback;
  state.error = "";
  if (newId) {
    state.draftId = crypto.randomUUID();
    state.createdAt = Date.now();
  } else {
    state.draftId = record.id;
    state.createdAt = record.createdAt || record.updatedAt || Date.now();
  }
  subjectEditor.setValue(record.subject || "", (record.subject || "").length, true);
  bodyEditor.setValue(record.text || "", (record.text || "").length, true);
  suspendSave = false;
  syncControls();
  renderFeedback();
  showView("write");
  if (newId) saveDraft();
}

function startNew() {
  const hasText = bodyEditor.getValue().trim() || subjectEditor.getValue().trim();
  if (hasText && !window.confirm("Start a new piece? This one stays in Drafts.")) return;
  if (hasText) saveDraft();
  clearTimeout(saveTimer);
  suspendSave = true;
  state.draftId = null;
  state.createdAt = Date.now();
  state.feedback = null;
  state.error = "";
  subjectEditor.setValue("", 0, true);
  bodyEditor.setValue("", 0, true);
  suspendSave = false;
  hidePicker();
  syncControls();
  renderFeedback();
  $("save-status").textContent = "Drafts stay on this device.";
  bodyEditor.focus();
}

function hidePicker() {
  state.picker = null;
  $("picker").hidden = true;
  $("picker").replaceChildren();
  $("kanji-button").setAttribute("aria-expanded", "false");
}

function readingFor(core) {
  if (!/[A-Za-z]/.test(core)) return core;
  if (/[ぁ-んァ-ヶ一-龯]/.test(core)) return core;
  const script = state.script === "kata" ? "kata" : "hira";
  return convertAll(core, script);
}

function openPicker() {
  const editor = editorByName(activeName);
  suspendPickerClose = true;
  editor.flush();
  suspendPickerClose = false;
  const selection = editor.getSelection();
  const raw = selection.text;
  const lead = raw.length - raw.trimStart().length;
  const trail = raw.length - raw.trimEnd().length;
  const core = raw.trim();
  const host = $("picker");
  host.hidden = false;
  host.replaceChildren();
  $("kanji-button").setAttribute("aria-expanded", "true");

  if (!core) {
    state.picker = null;
    host.append(
      node("h3", {}, "Kanji"),
      node("p", {}, "Select the hiragana you want to change, then press Kanji again. Kaki will not convert the whole draft for you."),
    );
    return;
  }

  const analysis = analyze(readingFor(core));
  state.picker = {
    which: activeName,
    start: selection.start + lead,
    end: selection.end - trail,
    analysis,
    picks: defaultPicks(analysis.chunks),
  };
  renderPicker();
}

function renderPicker() {
  const host = $("picker");
  const { analysis, picks } = state.picker;
  host.replaceChildren();
  host.append(node("h3", {}, `Kanji for 「${analysis.text}」`));

  const convertible = analysis.chunks.filter((chunk) => chunk.choices.length);
  const single = analysis.chunks.length === 1 && convertible.length === 1;
  const exactOnly = !convertible.length && analysis.exact.length;

  if (single || exactOnly) {
    const choices = single ? analysis.chunks[0].choices : analysis.exact;
    host.append(node("p", {}, "Choose the one you mean. Your draft changes only when you click."));
    const list = node("div", { class: "choice-list" });
    for (const choice of choices) {
      list.append(node("button", {
        type: "button",
        class: "choice",
        onclick: () => applyKanjiText(choice.word),
      }, [
        node("b", {}, choice.word),
        node("small", {}, `${choice.meaning} · ${choice.pos}`),
      ]));
    }
    list.append(node("button", {
      type: "button",
      class: "choice",
      onclick: hidePicker,
    }, [
      node("b", {}, analysis.text),
      node("small", {}, "Keep the kana"),
    ]));
    host.append(list);
    return;
  }

  if (!convertible.length) {
    host.append(node("p", {}, "No beginner kanji matched that selection. Try a whole word, such as がっこう or たべます."));
    return;
  }

  host.append(node("p", {}, "Particles stay in kana. Change any word, then use this version."));
  const preview = node("div", { class: "preview" });
  analysis.chunks.forEach((chunk, index) => {
    const pick = picks[index];
    const shown = chunk.choices.length && pick >= 0 ? chunk.choices[pick].word : chunk.text;
    preview.append(node("span", {
      class: chunk.choices.length && pick >= 0 ? "" : "preview-plain",
    }, shown));
  });
  host.append(preview);

  analysis.chunks.forEach((chunk, index) => {
    if (!chunk.choices.length) return;
    const row = node("div", { class: "chunk-row" });
    row.append(node("span", { class: "chunk-read" }, chunk.text));
    const options = node("div", { class: "chunk-options" });
    chunk.choices.forEach((choice, choiceIndex) => {
      options.append(node("button", {
        type: "button",
        "aria-pressed": String(picks[index] === choiceIndex),
        onclick: () => {
          state.picker.picks[index] = choiceIndex;
          renderPicker();
        },
      }, `${choice.word} · ${choice.meaning}`));
    });
    options.append(node("button", {
      type: "button",
      "aria-pressed": String(picks[index] < 0),
      onclick: () => {
        state.picker.picks[index] = -1;
        renderPicker();
      },
    }, `Keep ${chunk.text}`));
    row.append(options);
    host.append(row);
  });

  host.append(node("button", {
    type: "button",
    class: "btn primary",
    onclick: () => applyKanjiText(compose(analysis.chunks, state.picker.picks)),
  }, "Use these words"));
}

function applyKanjiText(text) {
  const picker = state.picker;
  if (!picker) return;
  editorByName(picker.which).replaceRange(picker.start, picker.end, text);
  hidePicker();
  editorByName(picker.which).focus();
}

function insertMark(mark) {
  editorByName(activeName).insertText(mark, true);
  editorByName(activeName).focus();
}

function toggleChart(name) {
  state.chart = state.chart === name ? "kana" : name;
  syncControls();
}

function markButton(char, gloss) {
  return node("button", {
    type: "button",
    "data-insert": char,
    "aria-label": `${char}, ${gloss}`,
    title: gloss,
  }, [
    node("b", {}, char),
    node("small", {}, gloss),
  ]);
}

function renderMarkGroups(groups, note) {
  const body = $("script-chart-body");
  body.append(node("p", { class: "chart-note" }, note));
  for (const group of groups) {
    const grid = node("div", { class: group.wide ? "mark-grid" : "kanji-grid" });
    for (const [char, gloss] of group.items) grid.append(markButton(char, gloss));
    body.append(node("section", { class: "kanji-group" }, [
      group.label ? node("h3", {}, group.label) : null,
      grid,
    ]));
  }
}

function adjectiveButton(item) {
  return node("button", {
    type: "button",
    "data-adjective": item.id,
    "aria-pressed": String(item.id === state.adjectiveId),
    "aria-label": `${item.word}, ${item.reading}, ${item.gloss}`,
  }, [
    node("b", {}, item.word),
    node("small", {}, `${item.reading} · ${item.gloss}`),
  ]);
}

function renderAdjectives() {
  const selected = findAdjective(state.adjectiveId) || I_ADJECTIVES[0];
  state.adjectiveId = selected.id;
  const body = $("script-chart-body");
  body.append(node("p", { class: "chart-note" },
    "Tap an adjective, then tap a form. い adjectives drop い: くない means not, かった means was. な adjectives keep the word: じゃない means not, でした means was."));
  for (const [label, items] of [["い adjectives", I_ADJECTIVES], ["な adjectives", NA_ADJECTIVES]]) {
    const grid = node("div", { class: "adj-grid" });
    for (const item of items) grid.append(adjectiveButton(item));
    body.append(node("section", { class: "kanji-group" }, [
      node("h3", {}, label),
      grid,
    ]));
  }
  const picked = node("div", { class: "adj-picked" }, [
    node("b", {}, selected.word),
    node("span", {}, `${selected.reading} · ${selected.gloss}`),
  ]);
  body.append(picked);
  const extra = formNote(selected);
  if (extra) body.append(node("p", { class: "chart-note" }, extra));
  const groups = [];
  for (const form of adjectiveForms(selected)) {
    let group = groups.find((item) => item.label === form.group);
    if (!group) {
      group = { label: form.group, items: [] };
      groups.push(group);
    }
    group.items.push(form);
  }
  for (const group of groups) {
    const grid = node("div", { class: "adj-form-grid" });
    for (const form of group.items) {
      grid.append(node("button", {
        type: "button",
        class: "adj-form",
        "data-insert": form.value,
        "aria-label": `${form.value}, ${form.label}`,
      }, [
        node("b", {}, form.value),
        node("small", {}, form.label),
      ]));
    }
    body.append(node("section", { class: "kanji-group" }, [
      node("h3", {}, group.label),
      grid,
    ]));
  }
}

function renderChart() {
  const host = $("script-chart");
  const panel = state.chart;
  if (state.script === "latin" && panel === "kana") {
    host.hidden = true;
    $("script-chart-body").replaceChildren();
    return;
  }
  host.hidden = false;
  host.open = true;
  const kanaMode = state.script === "kata" ? "kata" : "hira";
  const titles = {
    kanji: "46 useful kanji",
    punct: "Punctuation",
    particles: "Particles",
    questions: "Question words",
    adjectives: "Adjectives",
    pronouns: "Pronouns",
    dates: "Dates",
  };
  $("script-chart-summary").textContent = titles[panel]
    || (kanaMode === "kata" ? "46 katakana" : "46 hiragana");

  const body = $("script-chart-body");
  body.replaceChildren();

  if (panel === "punct") {
    renderMarkGroups(
      [{ items: PUNCTUATION, wide: true }],
      "Tap a mark to put it in your writing.",
    );
    return;
  }
  if (panel === "particles") {
    renderMarkGroups(
      PARTICLES.map((group) => ({ ...group, wide: true })),
      "Tap a particle to insert it. は is said wa and typed ha. を is typed wo. へ is said e and typed he.",
    );
    return;
  }
  if (panel === "questions") {
    renderMarkGroups(
      QUESTION_WORDS.map((group) => ({ ...group, wide: true })),
      "Tap a word to put it in your writing. 何 is said nani, and nan in 何時 nanji, what time. どなた is a polite who. いかが is a polite how.",
    );
    return;
  }
  if (panel === "adjectives") {
    renderAdjectives();
    return;
  }
  if (panel === "pronouns") {
    renderMarkGroups(
      PRONOUNS.map((group) => ({ ...group, wide: true })),
      "Tap a word to put it in your writing. 私 is watashi, the usual I. わたくし is watakushi, a formal I.",
    );
    return;
  }
  if (panel === "dates") {
    renderMarkGroups(
      DATES.map((group) => ({ ...group, wide: true })),
      "Tap a day or a month to put it in your writing. 今日 is kyou, 明日 is ashita, and 昨日 is kinou.",
    );
    return;
  }
  if (panel === "kanji") {
    renderMarkGroups(
      USEFUL_KANJI,
      "Tap a kanji to put it in your writing. 君 is a casual you. Polite writing uses あなた.",
    );
    return;
  }

  body.append(node("p", { class: "chart-note" }, "Tap a kana to put it in your writing."));
  const grid = node("div", { class: "kana-grid" });
  for (const cell of (kanaMode === "kata" ? KATAKANA_ROWS : HIRAGANA_ROWS).flat()) {
    if (!cell) continue;
    grid.append(node("button", { type: "button", "data-insert": cell, "aria-label": cell }, cell));
  }
  body.append(grid);
}

async function checkHealth() {
  const banner = $("health");
  try {
    const response = await fetch("/api/health");
    const data = await response.json();
    state.serverOk = response.ok;
    state.feedbackReady = Boolean(data.feedback);
    if (!state.feedbackReady) {
      banner.hidden = false;
      banner.textContent = "Writing and kanji work now. Feedback needs an API key named XAI_API_KEY. On this computer, put it in the .env file and restart. On Vercel, add it in the project environment variables and redeploy.";
    } else banner.hidden = true;
  } catch {
    state.serverOk = false;
    state.feedbackReady = false;
    banner.hidden = false;
    banner.textContent = "Feedback needs the Kaki server. In this folder, run: py server.py";
  }
}

async function ask(mode, extra = {}) {
  bodyEditor.flush();
  if (state.kind === "email") subjectEditor.flush();
  const text = bodyEditor.getValue();
  if (!text.trim()) {
    state.error = "Write something in Japanese first.";
    state.feedback = null;
    renderFeedback();
    return;
  }
  const sent = text;
  state.busy = true;
  state.error = "";
  renderFeedback();
  setBusy(true);
  try {
    const response = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode,
        kind: state.kind,
        tone: state.tone,
        text: sent,
        subject: state.kind === "email" ? subjectEditor.getValue() : "",
        selection: bodyEditor.getSelection().text,
        ...extra,
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Feedback did not come back.");
    return { data, text: sent };
  } catch (error) {
    state.error = error.message || "Feedback did not come back.";
    return null;
  } finally {
    state.busy = false;
    setBusy(false);
  }
}

function setBusy(busy) {
  for (const id of ["check", "natural", "explain", "alternatives", "example"]) {
    $(id).disabled = busy;
  }
}

async function requestFeedback(mode) {
  const result = await ask(mode);
  if (!result) {
    renderFeedback();
    return;
  }
  const { data, text } = result;
  const suggestions = prepareSuggestions(text, data.suggestions);
  const entry = {
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    kind: state.kind,
    tone: state.tone,
    subject: state.kind === "email" ? subjectEditor.getValue() : "",
    text,
    mode,
    summary: data.summary || "",
    suggestions,
    fullExample: mode === "example" ? (data.fullExample || "") : "",
    exampleNote: mode === "example" ? (data.exampleNote || "") : "",
  };
  addHistory(entry);
  state.feedback = {
    ...entry,
    historyId: entry.id,
    sourceText: text,
  };
  refreshCounts();
  renderFeedback();
}

async function requestSimpler(item) {
  const result = await ask("simpler", {
    original: item.original,
    suggestion: item.suggestion,
    explanation: item.explanation,
  });
  if (!result || !state.feedback) {
    renderFeedback();
    return;
  }
  const data = result.data;
  const simpler = (data.suggestions && data.suggestions[0] && data.suggestions[0].explanation) || data.summary;
  if (!simpler) {
    state.error = "No simpler explanation came back.";
    renderFeedback();
    return;
  }
  state.feedback.suggestions = state.feedback.suggestions.map((suggestion) => (
    suggestion.id === item.id ? { ...suggestion, explanation: simpler } : suggestion
  ));
  if (state.feedback.historyId) {
    updateHistory(state.feedback.historyId, { suggestions: state.feedback.suggestions });
  }
  renderFeedback();
}

function useSuggestion(id) {
  if (!state.feedback) return;
  const current = state.feedback.suggestions.find((item) => item.id === id);
  const result = applySuggestion(bodyEditor.getValue(), state.feedback.suggestions, id);
  if (!result) return;
  if (result.text !== bodyEditor.getValue() && current) {
    bodyEditor.setValue(result.text, current.start + current.suggestion.length, false);
  }
  state.feedback.suggestions = result.suggestions;
  renderFeedback();
}

function renderFeedback() {
  const host = $("feedback-body");
  host.replaceChildren();
  if (state.busy) {
    host.append(node("div", { class: "loading" }, "Reading your writing…"));
    return;
  }
  if (state.error) host.append(node("p", { class: "error" }, state.error));
  if (!state.feedback) {
    host.append(node("div", { class: "empty-feedback" }, [
      node("ul", { class: "guide" }, [
        node("li", {}, "Check my writing finds grammar, particles, spelling, and word choice."),
        node("li", {}, "Make it sound more natural keeps your meaning and offers a gentler phrase."),
        node("li", {}, "Explain this teaches the words you select, in simple English."),
        node("li", {}, "Show another way gives one or two beginner alternatives."),
      ]),
    ]));
    return;
  }

  const feedback = state.feedback;
  if (feedback.summary) host.append(node("p", { class: "summary" }, feedback.summary));

  if (feedback.sourceText && feedback.sourceText !== bodyEditor.getValue()) {
    const details = node("details", { class: "compare" });
    details.append(node("summary", {}, "Writing you checked"));
    details.append(node("p", {}, feedback.sourceText));
    host.append(details);
  }

  if (feedback.mode === "example" && feedback.fullExample) {
    host.append(node("article", { class: "card optional" }, [
      node("p", { class: "level" }, "Optional example"),
      node("p", {}, "This is a separate example. Your draft stays until you choose to use it."),
      node("p", { class: "suggestion-text" }, feedback.fullExample),
      feedback.exampleNote ? node("p", { class: "explain" }, feedback.exampleNote) : null,
      node("div", { class: "card-actions" }, [
        node("button", {
          type: "button",
          class: "text-button",
          onclick: () => {
            if (!window.confirm("Replace your draft with this example?")) return;
            bodyEditor.setValue(feedback.fullExample, feedback.fullExample.length, false);
            renderFeedback();
          },
        }, "Use this example"),
        node("button", {
          type: "button",
          class: "text-button",
          onclick: () => copyText(feedback.fullExample),
        }, "Copy"),
      ]),
    ]));
  }

  if (!feedback.suggestions.length && feedback.mode !== "example") {
    host.append(node("p", { class: "empty-feedback" }, "No changes to make. You can still ask for another way to say it."));
  }

  for (const item of feedback.suggestions) renderCard(host, item);
}

function renderCard(host, item) {
  const card = node("article", { class: `card ${item.level} ${item.status}` });
  card.append(node("p", { class: "level" }, LEVEL_LABEL[item.level] || "Suggestion"));
  if (item.status === "used") card.append(node("p", { class: "explain" }, "Added to your draft."));
  if (item.status === "skipped") card.append(node("p", { class: "explain" }, "Skipped."));
  if (item.status === "stale") card.append(node("p", { class: "explain" }, "This no longer matches the draft, so it was left alone."));
  if (item.original) {
    card.append(node("p", { class: "quote" }, `You wrote: ${item.original}`));
  }
  if (item.suggestion) card.append(node("p", { class: "suggestion-text" }, item.suggestion));
  card.append(node("p", { class: "explain" }, item.explanation));

  const actions = node("div", { class: "card-actions" });
  if (item.status === "open" && item.suggestion && item.original) {
    actions.append(node("button", {
      type: "button",
      class: "text-button",
      onclick: () => useSuggestion(item.id),
    }, "Use this"));
  }
  if (item.status === "open") {
    actions.append(node("button", {
      type: "button",
      class: "text-button",
      onclick: () => {
        state.feedback.suggestions = skipSuggestion(state.feedback.suggestions, item.id);
        renderFeedback();
      },
    }, "Skip"));
  }
  if (item.status === "skipped") {
    actions.append(node("button", {
      type: "button",
      class: "text-button",
      onclick: () => {
        state.feedback.suggestions = restoreSuggestion(state.feedback.suggestions, item.id);
        renderFeedback();
      },
    }, "Bring back"));
  }
  if (item.status === "open") {
    actions.append(node("button", {
      type: "button",
      class: "text-button",
      onclick: () => requestSimpler(item),
    }, "Explain more simply"));
  }
  actions.append(node("button", {
    type: "button",
    class: "text-button",
    onclick: (event) => {
      const added = addPhrase({
        id: crypto.randomUUID(),
        original: item.original,
        suggestion: item.suggestion,
        explanation: item.explanation,
        level: item.level,
        createdAt: Date.now(),
      });
      event.currentTarget.textContent = added ? "Saved" : "Already saved";
      refreshCounts();
    },
  }, "Save phrase"));
  card.append(actions);
  host.append(card);
}

function updateCheckedNote() {
  if (!state.feedback || state.busy) return;
  const differs = state.feedback.sourceText !== bodyEditor.getValue();
  const showing = Boolean($("feedback-body").querySelector(".compare"));
  if (differs !== showing) renderFeedback();
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    window.prompt("Copy this text:", text);
  }
}

function emptyLibrary(message) {
  return node("p", { class: "empty-library" }, message);
}

function renderDrafts() {
  const host = $("draft-list");
  const drafts = loadDrafts();
  host.replaceChildren();
  if (!drafts.length) {
    host.append(emptyLibrary("No drafts yet. What you write is saved on this device."));
    return;
  }
  for (const draft of drafts) {
    host.append(node("article", { class: "entry" }, [
      node("h3", { class: "jp" }, preview(draft.text || draft.subject)),
      node("p", { class: "meta" }, `${labelKind(draft.kind)} · ${labelTone(draft.tone)} · ${formatWhen(draft.updatedAt)}`),
      node("div", { class: "entry-actions" }, [
        node("button", { type: "button", class: "text-button", onclick: () => loadIntoEditor(draft) }, "Open"),
        node("button", {
          type: "button",
          class: "text-button danger",
          onclick: () => removeDraft(draft),
        }, "Delete"),
      ]),
    ]));
  }
}

function renderHistory() {
  const host = $("history-list");
  const history = loadHistory();
  host.replaceChildren();
  if (!history.length) {
    host.append(emptyLibrary("No checks yet. When you ask for feedback, it is kept here."));
    return;
  }
  for (const entry of history) {
    const count = (entry.suggestions || []).length;
    host.append(node("article", { class: "entry" }, [
      node("h3", { class: "jp" }, preview(entry.text)),
      node("p", { class: "meta" }, `${MODE_LABEL[entry.mode] || "Feedback"} · ${labelKind(entry.kind)} · ${labelTone(entry.tone)} · ${formatWhen(entry.createdAt)} · ${count} suggestion${count === 1 ? "" : "s"}`),
      entry.summary ? node("p", {}, entry.summary) : null,
      node("div", { class: "entry-actions" }, [
        node("button", {
          type: "button",
          class: "text-button",
          onclick: () => openHistory(entry),
        }, "Open in the editor"),
        node("button", {
          type: "button",
          class: "text-button danger",
          onclick: () => {
            if (!window.confirm("Delete this history entry?")) return;
            deleteHistory(entry.id);
            renderHistory();
            refreshCounts();
          },
        }, "Delete"),
      ]),
    ]));
  }
}

function renderPhrases() {
  const host = $("phrase-list");
  const phrases = loadPhrases();
  host.replaceChildren();
  if (!phrases.length) {
    host.append(emptyLibrary("No saved phrases yet. Use Save phrase on a suggestion you want to review."));
    return;
  }
  for (const phrase of phrases) {
    host.append(node("article", { class: "entry" }, [
      phrase.original ? node("p", { class: "quote" }, phrase.original) : null,
      phrase.suggestion ? node("p", { class: "suggestion-text" }, phrase.suggestion) : null,
      node("p", {}, phrase.explanation),
      node("p", { class: "meta" }, `${LEVEL_LABEL[phrase.level] || "Phrase"} · ${formatWhen(phrase.createdAt)}`),
      node("div", { class: "entry-actions" }, [
        node("button", {
          type: "button",
          class: "text-button",
          onclick: () => copyText(phrase.suggestion || phrase.original || phrase.explanation),
        }, "Copy"),
        node("button", {
          type: "button",
          class: "text-button danger",
          onclick: () => {
            deletePhrase(phrase.id);
            renderPhrases();
            refreshCounts();
          },
        }, "Delete"),
      ]),
    ]));
  }
}

function labelKind(kind) {
  return { message: "Message", email: "Email", social: "Social post", free: "Free writing" }[kind] || "Writing";
}

function labelTone(tone) {
  return { casual: "Casual", polite: "Polite", business: "Businesslike" }[tone] || "Polite";
}

function removeDraft(draft) {
  const open = draft.id === state.draftId;
  const message = open
    ? "Delete this draft and clear it from the editor?"
    : "Delete this draft?";
  if (!window.confirm(message)) return;
  deleteDraft(draft.id);
  if (open) {
    suspendSave = true;
    state.draftId = null;
    state.feedback = null;
    subjectEditor.setValue("", 0, true);
    bodyEditor.setValue("", 0, true);
    suspendSave = false;
    renderFeedback();
  }
  renderDrafts();
  refreshCounts();
}

function openHistory(entry) {
  const hasText = bodyEditor.getValue().trim();
  if (hasText && !window.confirm("Open this in the editor? The piece you are writing now stays in Drafts.")) return;
  loadIntoEditor(entry, {
    newId: true,
    feedback: {
      historyId: entry.id,
      mode: entry.mode,
      summary: entry.summary,
      suggestions: (entry.suggestions || []).map((item) => ({ ...item })),
      fullExample: entry.fullExample || "",
      exampleNote: entry.exampleNote || "",
      sourceText: entry.text,
    },
  });
}

function bind() {
  for (const menu of [document.querySelector(".nav"), $("doc-menu")]) {
    menu.addEventListener("click", (event) => {
      const button = event.target.closest("[data-view]");
      if (button) showView(button.dataset.view);
    });
  }

  $("calendar").addEventListener("click", (event) => {
    const shift = event.target.closest("[data-shift]");
    if (shift) {
      const date = new Date(state.viewYear, state.viewMonth + Number(shift.dataset.shift), 1);
      state.viewYear = date.getFullYear();
      state.viewMonth = date.getMonth();
      renderDesk();
      return;
    }
    if (event.target.closest("[data-today]")) {
      const now = new Date();
      state.viewYear = now.getFullYear();
      state.viewMonth = now.getMonth();
      state.selectedDay = todayKey(now);
      renderDesk();
      return;
    }
    const day = event.target.closest("[data-day]");
    if (!day) return;
    state.selectedDay = day.dataset.day;
    const [year, month] = state.selectedDay.split("-").map(Number);
    state.viewYear = year;
    state.viewMonth = month - 1;
    renderDesk();
  });

  function draftFrom(event) {
    const button = event.target.closest("[data-draft]");
    if (!button) return null;
    return loadDrafts().find((item) => item.id === button.dataset.draft) || null;
  }

  $("doc-list").addEventListener("click", (event) => {
    const draft = draftFrom(event);
    if (draft) openSavedDraft(draft);
  });

  $("day-list").addEventListener("click", (event) => {
    const draft = draftFrom(event);
    if (draft) {
      openSavedDraft(draft);
      return;
    }
    const button = event.target.closest("[data-history]");
    if (!button) return;
    const entry = loadHistory().find((item) => item.id === button.dataset.history);
    if (entry) openHistory(entry);
  });

  $("kind-pills").addEventListener("click", (event) => {
    const button = event.target.closest("[data-kind]");
    if (!button) return;
    state.kind = button.dataset.kind;
    syncControls();
    scheduleSave();
  });

  $("tone-pills").addEventListener("click", (event) => {
    const button = event.target.closest("[data-tone]");
    if (!button) return;
    state.tone = button.dataset.tone;
    syncControls();
    scheduleSave();
  });

  document.querySelector(".modes").addEventListener("click", (event) => {
    const button = event.target.closest("[data-script]");
    if (!button) return;
    const next = button.dataset.script;
    if (next !== state.script) {
      bodyEditor.prepareScript(state.script, next);
      subjectEditor.prepareScript(state.script, next);
      state.script = next;
    }
    state.chart = "kana";
    syncControls();
    scheduleSave();
    editorByName(activeName).focus();
  });

  $("kanji-chart-button").addEventListener("click", () => toggleChart("kanji"));
  $("punct-chart-button").addEventListener("click", () => toggleChart("punct"));
  $("particle-chart-button").addEventListener("click", () => toggleChart("particles"));
  $("question-chart-button").addEventListener("click", () => toggleChart("questions"));
  $("adjective-chart-button").addEventListener("click", () => toggleChart("adjectives"));
  $("pronoun-chart-button").addEventListener("click", () => toggleChart("pronouns"));
  $("date-chart-button").addEventListener("click", () => toggleChart("dates"));
  $("kanji-button").addEventListener("click", openPicker);
  $("script-chart").addEventListener("click", (event) => {
    const pick = event.target.closest("[data-adjective]");
    if (pick) {
      state.adjectiveId = pick.dataset.adjective;
      renderChart();
      return;
    }
    const insert = event.target.closest("[data-insert]");
    if (insert) insertMark(insert.dataset.insert);
  });

  // Keep the writing caret and selection when using the script toolbar or kanji list.
  for (const selector of [".toolbar", "#picker", "#script-chart", ".rails"]) {
    document.querySelector(selector).addEventListener("mousedown", (event) => {
      if (event.target.closest("button")) event.preventDefault();
    });
  }

  $("body").addEventListener("focus", () => { activeName = "body"; });
  $("subject").addEventListener("focus", () => { activeName = "subject"; });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hidePicker();
  });

  $("check").addEventListener("click", () => requestFeedback("check"));
  $("natural").addEventListener("click", () => requestFeedback("natural"));
  $("explain").addEventListener("click", () => requestFeedback("explain"));
  $("alternatives").addEventListener("click", () => requestFeedback("alternatives"));
  $("example").addEventListener("click", () => requestFeedback("example"));
  $("new-writing").addEventListener("click", startNew);

  $("delete-drafts").addEventListener("click", () => {
    if (!loadDrafts().length || !window.confirm("Delete all drafts on this device?")) return;
    deleteAllDrafts();
    suspendSave = true;
    state.draftId = null;
    state.feedback = null;
    state.error = "";
    subjectEditor.setValue("", 0, true);
    bodyEditor.setValue("", 0, true);
    suspendSave = false;
    hidePicker();
    renderFeedback();
    renderDrafts();
    refreshCounts();
    $("save-status").textContent = "Nothing to save yet. Drafts stay on this device.";
  });
  $("delete-history").addEventListener("click", () => {
    if (!loadHistory().length || !window.confirm("Delete all writing history on this device?")) return;
    deleteAllHistory();
    renderHistory();
    refreshCounts();
  });
  $("delete-phrases").addEventListener("click", () => {
    if (!loadPhrases().length || !window.confirm("Delete all saved phrases on this device?")) return;
    deleteAllPhrases();
    renderPhrases();
    refreshCounts();
  });
}

function boot() {
  const drafts = loadDrafts();
  if (drafts.length) loadIntoEditor(drafts[0]);
  else syncControls();
  bind();
  renderFeedback();
  refreshCounts();
  checkHealth();
  showView("write");
  window.addEventListener("pagehide", () => {
    clearTimeout(saveTimer);
    saveDraft();
  });
}

boot();
