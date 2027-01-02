/** Easy N5–N4 adjectives and the forms a beginner needs in a message. */

export const I_ADJECTIVES = [
  { id: "ookii", word: "大きい", reading: "おおきい", gloss: "big" },
  { id: "chiisai", word: "小さい", reading: "ちいさい", gloss: "small" },
  { id: "atarashii", word: "新しい", reading: "あたらしい", gloss: "new" },
  { id: "furui", word: "古い", reading: "ふるい", gloss: "old" },
  { id: "takai", word: "高い", reading: "たかい", gloss: "high, expensive" },
  { id: "yasui", word: "安い", reading: "やすい", gloss: "cheap" },
  { id: "ii", word: "いい", reading: "いい", gloss: "good", irregular: "ii" },
  { id: "warui", word: "悪い", reading: "わるい", gloss: "bad" },
  { id: "atsui", word: "暑い", reading: "あつい", gloss: "hot" },
  { id: "samui", word: "寒い", reading: "さむい", gloss: "cold" },
  { id: "isogashii", word: "忙しい", reading: "いそがしい", gloss: "busy" },
  { id: "tanoshii", word: "楽しい", reading: "たのしい", gloss: "fun" },
  { id: "muzukashii", word: "難しい", reading: "むずかしい", gloss: "difficult" },
  { id: "yasashii", word: "やさしい", reading: "やさしい", gloss: "easy, kind" },
  { id: "oishii", word: "おいしい", reading: "おいしい", gloss: "delicious" },
  { id: "chikai", word: "近い", reading: "ちかい", gloss: "near" },
  { id: "hayai", word: "早い", reading: "はやい", gloss: "early, fast" },
  { id: "osoi", word: "遅い", reading: "おそい", gloss: "late, slow" },
];

export const NA_ADJECTIVES = [
  { id: "genki", word: "元気", reading: "げんき", gloss: "well, energetic" },
  { id: "suki", word: "好き", reading: "すき", gloss: "like" },
  { id: "kirai", word: "嫌い", reading: "きらい", gloss: "dislike" },
  { id: "kirei", word: "きれい", reading: "きれい", gloss: "pretty, clean" },
  { id: "shizuka", word: "静か", reading: "しずか", gloss: "quiet" },
  { id: "benri", word: "便利", reading: "べんり", gloss: "convenient" },
  { id: "kantan", word: "簡単", reading: "かんたん", gloss: "simple" },
  { id: "hima", word: "暇", reading: "ひま", gloss: "free, not busy" },
  { id: "jouzu", word: "上手", reading: "じょうず", gloss: "good at" },
  { id: "heta", word: "下手", reading: "へた", gloss: "not good at" },
  { id: "daijoubu", word: "大丈夫", reading: "だいじょうぶ", gloss: "all right" },
  { id: "shinsetsu", word: "親切", reading: "しんせつ", gloss: "kind" },
];

export function findAdjective(id) {
  return I_ADJECTIVES.find((item) => item.id === id)
    || NA_ADJECTIVES.find((item) => item.id === id)
    || null;
}

function iStem(adjective) {
  if (adjective.irregular === "ii") return "よ";
  return adjective.word.slice(0, -1);
}

/** Plain form, then the polite form, for each idea. */
export function iForms(adjective) {
  const stem = iStem(adjective);
  const word = adjective.word;
  return [
    { group: "Now", label: "now", value: word },
    { group: "Now", label: "polite · です", value: `${word}です` },
    { group: "Not", label: "not · くない", value: `${stem}くない` },
    { group: "Not", label: "polite not", value: `${stem}くないです` },
    { group: "Was", label: "was · かった", value: `${stem}かった` },
    { group: "Was", label: "polite was", value: `${stem}かったです` },
    { group: "Was not", label: "was not", value: `${stem}くなかった` },
    { group: "Was not", label: "polite was not", value: `${stem}くなかったです` },
    { group: "And", label: "and · くて", value: `${stem}くて` },
    { group: "And", label: "adverb · く", value: `${stem}く` },
  ];
}

export function naForms(adjective) {
  const word = adjective.word;
  return [
    { group: "Now", label: "word", value: word },
    { group: "Now", label: "before a noun · な", value: `${word}な` },
    { group: "Now", label: "casual · だ", value: `${word}だ` },
    { group: "Now", label: "polite · です", value: `${word}です` },
    { group: "Not", label: "not · じゃない", value: `${word}じゃない` },
    { group: "Not", label: "polite not", value: `${word}じゃありません` },
    { group: "Was", label: "casual was · だった", value: `${word}だった` },
    { group: "Was", label: "was · でした", value: `${word}でした` },
    { group: "Was not", label: "was not", value: `${word}じゃなかった` },
    { group: "Was not", label: "polite was not", value: `${word}じゃありませんでした` },
    { group: "And", label: "and · で", value: `${word}で` },
    { group: "And", label: "adverb · に", value: `${word}に` },
  ];
}

export function adjectiveForms(adjective) {
  if (NA_ADJECTIVES.some((item) => item.id === adjective.id)) return naForms(adjective);
  return iForms(adjective);
}

export function formNote(adjective) {
  if (adjective.irregular === "ii") {
    return "いい changes to よ in the other forms: よくない, よかった, よくて.";
  }
  if (adjective.id === "kirei") {
    return "きれい ends in い. It is still a な adjective: きれいな, きれいじゃない, きれいでした.";
  }
  return "";
}
