import { applyTyping, convertPaste, flushTyping, PUNCT_KEYS } from "./romaji.js";

/**
 * A normal textarea that turns romaji into kana as the learner types.
 * Latin mode leaves letters alone. Kanji is never applied here.
 */
export function attachEditor(el, getScript, onChange) {
  let undo = [];
  let redo = [];
  let mute = false;
  let composing = false;
  // Letters typed in Latin mode stay letters after a switch back to kana.
  let protectUntil = 0;
  let last = snapshot();

  function snapshot() {
    return {
      value: el.value,
      start: el.selectionStart ?? 0,
      end: el.selectionEnd ?? 0,
      protectUntil,
    };
  }

  function emit() {
    onChange?.();
  }

  function write(value, start, end = start, resetHistory = false) {
    if (resetHistory) {
      undo = [];
      redo = [];
    } else {
      undo.push(last);
      if (undo.length > 200) undo.shift();
      redo = [];
    }
    mute = true;
    el.value = value;
    el.setSelectionRange(start, end);
    mute = false;
    last = snapshot();
    emit();
  }

  function transformFromInput() {
    if (mute || composing) return;
    const script = getScript();
    let value = el.value;
    let cursor = el.selectionStart ?? value.length;
    if (cursor < protectUntil) protectUntil = cursor;
    if (script !== "latin") {
      const next = applyTyping(value, cursor, script, protectUntil);
      value = next.value;
      cursor = next.cursor;
      if (value !== el.value) {
        mute = true;
        el.value = value;
        el.setSelectionRange(cursor, cursor);
        mute = false;
      }
    }
    undo.push(last);
    if (undo.length > 200) undo.shift();
    redo = [];
    last = snapshot();
    emit();
  }

  function restore(state) {
    mute = true;
    el.value = state.value;
    el.setSelectionRange(state.start, state.end);
    mute = false;
    protectUntil = state.protectUntil ?? 0;
    last = snapshot();
    emit();
  }

  function undoAction() {
    const prev = undo.pop();
    if (!prev) return;
    redo.push(last);
    restore(prev);
  }

  function redoAction() {
    const next = redo.pop();
    if (!next) return;
    undo.push(last);
    restore(next);
  }

  function insertText(text, flushFirst) {
    let value = el.value;
    let start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? start;
    value = value.slice(0, start) + value.slice(end);
    const script = getScript();
    if (flushFirst && script !== "latin") {
      const flushed = flushTyping(value, start, script, protectUntil);
      value = flushed.value;
      start = flushed.cursor;
    }
    value = value.slice(0, start) + text + value.slice(start);
    const cursor = start + text.length;
    if (script !== "latin" && /[A-Za-z']$/.test(value.slice(0, cursor))) {
      protectUntil = Math.max(protectUntil, cursor);
    }
    write(value, cursor);
  }

  el.addEventListener("compositionstart", () => {
    composing = true;
  });
  el.addEventListener("compositionend", () => {
    composing = false;
    transformFromInput();
  });
  el.addEventListener("input", transformFromInput);

  el.addEventListener("keydown", (event) => {
    const command = event.ctrlKey || event.metaKey;
    if (command && event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (event.shiftKey) redoAction();
      else undoAction();
      return;
    }
    if (command && event.key.toLowerCase() === "y") {
      event.preventDefault();
      redoAction();
      return;
    }

    const script = getScript();
    if (script === "latin" || event.altKey || command) return;

    if (event.key === " " && el.selectionStart === el.selectionEnd) {
      const cursor = el.selectionStart;
      const pending = el.value.slice(protectUntil, cursor);
      if (cursor > protectUntil && /[A-Za-z']$/.test(pending)) {
        event.preventDefault();
        const flushed = flushTyping(el.value, cursor, script, protectUntil);
        write(flushed.value, flushed.cursor);
      }
      return;
    }

    if (PUNCT_KEYS[event.key]) {
      event.preventDefault();
      insertText(PUNCT_KEYS[event.key], true);
      return;
    }

    if (event.key === "-" || event.key === "ー") {
      event.preventDefault();
      insertText("ー", true);
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      insertText("\n", true);
    }
  });

  el.addEventListener("paste", (event) => {
    const script = getScript();
    if (script === "latin") return;
    const text = event.clipboardData?.getData("text");
    if (!text) return;
    event.preventDefault();
    insertText(convertPaste(text, script), false);
  });

  el.addEventListener("blur", () => {
    const script = getScript();
    if (script === "latin") return;
    const flushed = flushTyping(el.value, el.selectionStart ?? el.value.length, script, protectUntil);
    if (flushed.value !== el.value) write(flushed.value, flushed.cursor);
  });

  function flushWith(script) {
    if (script === "latin") return;
    const flushed = flushTyping(el.value, el.selectionStart ?? el.value.length, script, protectUntil);
    if (flushed.value !== el.value) write(flushed.value, flushed.cursor);
  }

  return {
    focus() {
      el.focus();
    },
    flush() {
      flushWith(getScript());
    },
    prepareScript(previous, next) {
      if (previous !== "latin") flushWith(previous);
      const cursor = el.selectionStart ?? el.value.length;
      if (previous === "latin" && next !== "latin") protectUntil = cursor;
      if (next === "latin") protectUntil = el.value.length;
    },
    getValue() {
      return el.value;
    },
    getSelection() {
      const start = el.selectionStart ?? 0;
      const end = el.selectionEnd ?? start;
      return { start, end, text: el.value.slice(start, end) };
    },
    insertText,
    setValue(value, cursor = value.length, resetHistory = false) {
      write(value, cursor, cursor, resetHistory);
      if (resetHistory) protectUntil = /[A-Za-z']$/.test(value) ? value.length : 0;
    },
    replaceRange(start, end, text) {
      if (start < protectUntil) protectUntil = start;
      const value = el.value.slice(0, start) + text + el.value.slice(end);
      write(value, start + text.length);
    },
  };
}
