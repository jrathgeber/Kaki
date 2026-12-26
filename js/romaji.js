/**
 * Romaji to kana for people typing on a regular keyboard.
 * Hiragana and katakana are chosen by the caller. Nothing here picks kanji.
 */

const SYLLABLES = {
  a: "あ", i: "い", u: "う", e: "え", o: "お",
  ka: "か", ki: "き", ku: "く", ke: "け", ko: "こ",
  ga: "が", gi: "ぎ", gu: "ぐ", ge: "げ", go: "ご",
  sa: "さ", si: "し", shi: "し", su: "す", se: "せ", so: "そ",
  za: "ざ", zi: "じ", ji: "じ", zu: "ず", ze: "ぜ", zo: "ぞ",
  ta: "た", ti: "ち", chi: "ち", tu: "つ", tsu: "つ", te: "て", to: "と",
  da: "だ", di: "ぢ", du: "づ", de: "で", do: "ど",
  na: "な", ni: "に", nu: "ぬ", ne: "ね", no: "の",
  ha: "は", hi: "ひ", hu: "ふ", fu: "ふ", he: "へ", ho: "ほ",
  ba: "ば", bi: "び", bu: "ぶ", be: "べ", bo: "ぼ",
  pa: "ぱ", pi: "ぴ", pu: "ぷ", pe: "ぺ", po: "ぽ",
  ma: "ま", mi: "み", mu: "む", me: "め", mo: "も",
  ya: "や", yu: "ゆ", yo: "よ",
  ra: "ら", ri: "り", ru: "る", re: "れ", ro: "ろ",
  wa: "わ", wi: "うぃ", we: "うぇ", wo: "を",
  kya: "きゃ", kyu: "きゅ", kyo: "きょ",
  gya: "ぎゃ", gyu: "ぎゅ", gyo: "ぎょ",
  sya: "しゃ", syu: "しゅ", syo: "しょ",
  sha: "しゃ", shu: "しゅ", sho: "しょ",
  ja: "じゃ", ju: "じゅ", jo: "じょ",
  jya: "じゃ", jyu: "じゅ", jyo: "じょ",
  zya: "じゃ", zyu: "じゅ", zyo: "じょ",
  tya: "ちゃ", tyu: "ちゅ", tyo: "ちょ",
  cha: "ちゃ", chu: "ちゅ", cho: "ちょ",
  nya: "にゃ", nyu: "にゅ", nyo: "にょ",
  hya: "ひゃ", hyu: "ひゅ", hyo: "ひょ",
  bya: "びゃ", byu: "びゅ", byo: "びょ",
  pya: "ぴゃ", pyu: "ぴゅ", pyo: "ぴょ",
  mya: "みゃ", myu: "みゅ", myo: "みょ",
  rya: "りゃ", ryu: "りゅ", ryo: "りょ",
  fa: "ふぁ", fi: "ふぃ", fe: "ふぇ", fo: "ふぉ",
  xa: "ぁ", xi: "ぃ", xu: "ぅ", xe: "ぇ", xo: "ぉ",
  la: "ぁ", li: "ぃ", lu: "ぅ", le: "ぇ", lo: "ぉ",
  xya: "ゃ", xyu: "ゅ", xyo: "ょ",
  lya: "ゃ", lyu: "ゅ", lyo: "ょ",
  xtu: "っ", xtsu: "っ", ltu: "っ", ltsu: "っ",
};

const BY_LENGTH = new Map();
const PREFIXES = new Set();

for (const [romaji, kana] of Object.entries(SYLLABLES)) {
  let bucket = BY_LENGTH.get(romaji.length);
  if (!bucket) {
    bucket = new Map();
    BY_LENGTH.set(romaji.length, bucket);
  }
  bucket.set(romaji, kana);
  for (let i = 1; i < romaji.length; i += 1) PREFIXES.add(romaji.slice(0, i));
}

const HIRA =
  "ぁあぃいぅうぇえぉお" +
  "かがきぎくぐけげこご" +
  "さざしじすずせぜそぞ" +
  "ただちぢっつづてでとど" +
  "なにぬねの" +
  "はばぱひびぴふぶぷへべぺほぼぽ" +
  "まみむめも" +
  "ゃやゅゆょよ" +
  "らりるれろ" +
  "ゎわゐゑをんゔ";

const KATA =
  "ァアィイゥウェエォオ" +
  "カガキギクグケゲコゴ" +
  "サザシジスズセゼソゾ" +
  "タダチヂッツヅテデトド" +
  "ナニヌネノ" +
  "ハバパヒビピフブプヘベペホボポ" +
  "マミムメモ" +
  "ャヤュユョヨ" +
  "ラリルレロ" +
  "ヮワヰヱヲンヴ";

if ([...HIRA].length !== [...KATA].length) {
  throw new Error("Hiragana and katakana maps differ in length.");
}

const HIRA_TO_KATA = new Map([...HIRA].map((ch, i) => [ch, [...KATA][i]]));
const KATA_TO_HIRA = new Map([...KATA].map((ch, i) => [ch, [...HIRA][i]]));

const VOWEL_OF = {};
const VOWEL_CYCLE = ["a", "i", "u", "e", "o"];

function addVowelRow(row) {
  [...row].forEach((ch, index) => {
    VOWEL_OF[ch] = VOWEL_CYCLE[index];
  });
}

for (const row of [
  "あいうえお", "かきくけこ", "がぎぐげご", "さしすせそ", "ざじずぜぞ",
  "たちつてと", "だぢづでど", "なにぬねの", "はひふへほ", "ばびぶべぼ",
  "ぱぴぷぺぽ", "まみむめも", "らりるれろ",
  "アイウエオ", "カキクケコ", "ガギグゲゴ", "サシスセソ", "ザジズゼゾ",
  "タチツテト", "ダヂヅデド", "ナニヌネノ", "ハヒフヘホ", "バビブベボ",
  "パピプペポ", "マミムメモ", "ラリルレロ",
]) addVowelRow(row);

for (const [ch, vowel] of Object.entries({
  ゃ: "a", ゅ: "u", ょ: "o", ぁ: "a", ぃ: "i", ぅ: "u", ぇ: "e", ぉ: "o",
  や: "a", ゆ: "u", よ: "o",
  ャ: "a", ュ: "u", ョ: "o", ァ: "a", ィ: "i", ゥ: "u", ェ: "e", ォ: "o",
  ヤ: "a", ユ: "u", ヨ: "o",
  わ: "a", を: "o", ゎ: "a", ゐ: "i", ゑ: "e",
  ワ: "a", ヲ: "o", ヮ: "a", ヰ: "i", ヱ: "e",
  ゔ: "u", ヴ: "u",
})) VOWEL_OF[ch] = vowel;

const PUNCT = {
  ".": "。",
  ",": "、",
  "!": "！",
  "?": "？",
};

function isVowel(ch) {
  return ch === "a" || ch === "i" || ch === "u" || ch === "e" || ch === "o";
}

function isConsonant(ch) {
  return Boolean(ch) && ch >= "a" && ch <= "z" && !isVowel(ch);
}

function matchAt(source, index) {
  for (let len = 4; len >= 1; len -= 1) {
    const bucket = BY_LENGTH.get(len);
    if (!bucket || index + len > source.length) continue;
    const kana = bucket.get(source.slice(index, index + len));
    if (kana) return { len, kana };
  }
  return null;
}

/**
 * Convert one romaji run.
 * `preceding` is the kana already written, so a katakana long vowel can
 * continue from the previous syllable while the learner is still typing.
 * Incomplete sounds stay in `rest` unless flush is set and the tail is a final n.
 */
export function transcribeRun(run, script = "hira", flush = false, preceding = "") {
  const source = run.toLowerCase();
  const chars = [];
  let carry = [...preceding].pop() || "";
  let i = 0;

  function pushKana(kana) {
    const pieces = [...kana];
    const plainVowel = pieces.length === 1 && "あいうえお".includes(pieces[0]);
    if (script === "kata" && plainVowel && VOWEL_OF[pieces[0]] === VOWEL_OF[carry]) {
      chars.push("ー");
      carry = "ー";
      return;
    }
    for (const piece of pieces) chars.push(piece);
    carry = pieces[pieces.length - 1] || carry;
  }

  while (i < source.length) {
    const matched = matchAt(source, i);
    if (matched) {
      pushKana(matched.kana);
      i += matched.len;
      continue;
    }

    const ch = source[i];
    const next = source[i + 1];

    if (ch === "n") {
      if (next === undefined) break;
      if (next === "'") {
        pushKana("ん");
        i += 2;
        continue;
      }
      if (next === "n") {
        // Keep the second n. "nni" becomes んに, and a lone "nn" still
        // has a pending n so the next vowel can attach to it.
        pushKana("ん");
        i += 1;
        continue;
      }
      if (!isVowel(next) && next !== "y") {
        pushKana("ん");
        i += 1;
        continue;
      }
    }

    if (ch !== "n" && isConsonant(ch) && next === ch) {
      pushKana("っ");
      i += 1;
      continue;
    }

    // "matcha" / "tcha": the t before ch is a small tsu.
    if (source.startsWith("tch", i)) {
      pushKana("っ");
      i += 1;
      continue;
    }

    if (PREFIXES.has(source.slice(i))) break;

    chars.push(ch);
    carry = ch;
    i += 1;
  }

  let rest = source.slice(i);
  if (flush && (rest === "n" || rest === "n'")) {
    pushKana("ん");
    rest = "";
  }

  const hira = chars.join("");
  const kana = script === "kata" ? toKatakana(hira) : hira;
  return { kana, rest };
}

export function toKatakana(text) {
  let out = "";
  for (const ch of text) out += HIRA_TO_KATA.get(ch) || ch;
  return out;
}

export function toHiragana(text) {
  let out = "";
  for (const ch of text) out += KATA_TO_HIRA.get(ch) || ch;
  return out;
}

export function convertAll(text, script = "hira") {
  if (script === "latin" || !text) return text;
  let out = "";
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (/[A-Za-z']/.test(ch)) {
      let j = i + 1;
      while (j < text.length && /[A-Za-z']/.test(text[j])) j += 1;
      const { kana, rest } = transcribeRun(text.slice(i, j), script, true, out);
      out += kana + rest;
      i = j;
      continue;
    }
    out += PUNCT[ch] || ch;
    i += 1;
  }
  return out;
}

/** Paste: convert romaji, leave an English sentence alone. */
export function convertPaste(text, script = "hira") {
  if (script === "latin") return text;
  if (/[ぁ-んァ-ヶ一-龯]/.test(text)) return text;
  const converted = convertAll(text, script);
  const letters = (text.match(/[A-Za-z]/g) || []).length;
  const leftover = (converted.match(/[A-Za-z]/g) || []).length;
  if (letters > 0 && leftover / letters >= 0.2) return text;
  return converted;
}

const TRAILING_ROMAJI = /[A-Za-z']*$/;

function romajiSpan(left, protectUntil) {
  const run = (left.match(TRAILING_ROMAJI) || [""])[0];
  let start = left.length - run.length;
  if (start < protectUntil) start = Math.min(protectUntil, left.length);
  return { head: left.slice(0, start), run: left.slice(start) };
}

export function applyTyping(value, cursor, script = "hira", protectUntil = 0) {
  if (script === "latin" || cursor <= protectUntil) return { value, cursor };
  const left = value.slice(0, cursor);
  const right = value.slice(cursor);
  const { head, run } = romajiSpan(left, protectUntil);
  const { kana, rest } = transcribeRun(run, script, false, head);
  const newLeft = head + kana + rest;
  return { value: newLeft + right, cursor: newLeft.length };
}

export function flushTyping(value, cursor, script = "hira", protectUntil = 0) {
  if (script === "latin" || cursor <= protectUntil) return { value, cursor };
  const left = value.slice(0, cursor);
  const right = value.slice(cursor);
  const { head, run } = romajiSpan(left, protectUntil);
  if (!run) return { value, cursor };
  const { kana, rest } = transcribeRun(run, script, true, head);
  const newLeft = head + kana + rest;
  return { value: newLeft + right, cursor: newLeft.length };
}

export function typeSequence(text, script = "hira") {
  let value = "";
  let cursor = 0;
  for (const ch of text) {
    value = value.slice(0, cursor) + ch + value.slice(cursor);
    cursor += 1;
    if (PUNCT[ch] && script !== "latin") {
      const flushed = flushTyping(value.slice(0, cursor - 1) + value.slice(cursor), cursor - 1, script);
      value = flushed.value.slice(0, flushed.cursor) + PUNCT[ch] + flushed.value.slice(flushed.cursor);
      cursor = flushed.cursor + 1;
      continue;
    }
    const next = applyTyping(value, cursor, script);
    value = next.value;
    cursor = next.cursor;
  }
  const flushed = flushTyping(value, cursor, script);
  return flushed.value;
}

export const PUNCT_KEYS = PUNCT;
