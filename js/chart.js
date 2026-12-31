/** The 46 basic kana, in the usual chart order. Null keeps an empty seat. */
export const HIRAGANA_ROWS = [
  ["あ", "い", "う", "え", "お"],
  ["か", "き", "く", "け", "こ"],
  ["さ", "し", "す", "せ", "そ"],
  ["た", "ち", "つ", "て", "と"],
  ["な", "に", "ぬ", "ね", "の"],
  ["は", "ひ", "ふ", "へ", "ほ"],
  ["ま", "み", "む", "め", "も"],
  ["や", null, "ゆ", null, "よ"],
  ["ら", "り", "る", "れ", "ろ"],
  ["わ", null, null, null, "を"],
  ["ん", null, null, null, null],
];

export const KATAKANA_ROWS = [
  ["ア", "イ", "ウ", "エ", "オ"],
  ["カ", "キ", "ク", "ケ", "コ"],
  ["サ", "シ", "ス", "セ", "ソ"],
  ["タ", "チ", "ツ", "テ", "ト"],
  ["ナ", "ニ", "ヌ", "ネ", "ノ"],
  ["ハ", "ヒ", "フ", "ヘ", "ホ"],
  ["マ", "ミ", "ム", "メ", "モ"],
  ["ヤ", null, "ユ", null, "ヨ"],
  ["ラ", "リ", "ル", "レ", "ロ"],
  ["ワ", null, null, null, "ヲ"],
  ["ン", null, null, null, null],
];

export const PUNCTUATION = [
  ["。", "period"],
  ["、", "comma"],
  ["？", "question"],
  ["！", "exclamation"],
  ["「", "quote"],
  ["」", "end quote"],
  ["ー", "long sound"],
  ["・", "dot"],
  ["…", "dots"],
  ["〜", "wave"],
  ["（", "open"],
  ["）", "close"],
];

/** Main beginner particles. The gloss starts with the sound, then the job. */
export const PARTICLES = [
  {
    label: "In the sentence",
    items: [
      ["は", "wa · topic"],
      ["が", "ga · subject"],
      ["を", "wo · object"],
      ["に", "ni · to, at"],
      ["へ", "e · toward"],
      ["で", "de · at, by"],
      ["と", "to · and, with"],
      ["も", "mo · also"],
      ["の", "no · of"],
      ["や", "ya · and, list"],
    ],
  },
  {
    label: "At the end",
    items: [
      ["か", "ka · question"],
      ["よ", "yo · emphasis"],
      ["ね", "ne · right?"],
    ],
  },
  {
    label: "Range and reason",
    items: [
      ["から", "kara · from"],
      ["まで", "made · until"],
      ["より", "yori · than"],
      ["ので", "node · because"],
      ["けど", "kedo · but"],
      ["だけ", "dake · only"],
    ],
  },
];

/** Question words for beginner messages. The gloss is the reading, then the meaning. */
export const QUESTION_WORDS = [
  {
    label: "The usual ones",
    items: [
      ["何", "nani / nan · what"],
      ["誰", "dare · who"],
      ["どこ", "doko · where"],
      ["いつ", "itsu · when"],
      ["どう", "dou · how"],
      ["どうして", "doushite · why"],
    ],
  },
  {
    label: "Which and what kind",
    items: [
      ["どれ", "dore · which one"],
      ["どの", "dono · which"],
      ["どんな", "donna · what kind"],
      ["どちら", "dochira · which, where"],
      ["どっち", "docchi · which, casual"],
    ],
  },
  {
    label: "How many and what time",
    items: [
      ["いくら", "ikura · how much money"],
      ["いくつ", "ikutsu · how many"],
      ["どのくらい", "donokurai · how long, how much"],
      ["何人", "nannin · how many people"],
      ["何時", "nanji · what time"],
      ["何日", "nannichi · what date"],
      ["何曜日", "nanyoubi · what weekday"],
      ["何月", "nangatsu · what month"],
      ["何年", "nannen · what year"],
    ],
  },
  {
    label: "Polite and a step further",
    items: [
      ["どなた", "donata · who, polite"],
      ["いかが", "ikaga · how, polite"],
      ["なぜ", "naze · why"],
      ["なんで", "nande · why, casual"],
      ["どうやって", "douyatte · how, method"],
      ["どこから", "doko kara · from where"],
      ["いつから", "itsu kara · since when"],
      ["いつまで", "itsu made · until when"],
      ["誰と", "dare to · with whom"],
      ["誰の", "dare no · whose"],
    ],
  },
];

/** Beginner kanji for everyday messages. The gloss is the job of that character. */
export const USEFUL_KANJI = [
  {
    label: "People",
    items: [
      ["私", "me"],
      ["君", "you"],
      ["人", "person"],
      ["友", "friend"],
      ["父", "father"],
      ["母", "mother"],
      ["子", "child"],
      ["男", "man"],
      ["女", "woman"],
    ],
  },
  {
    label: "Doing",
    items: [
      ["食", "eat"],
      ["飲", "drink"],
      ["見", "see"],
      ["行", "go"],
      ["来", "come"],
      ["帰", "return"],
      ["話", "speak"],
      ["聞", "listen"],
      ["読", "read"],
      ["書", "write"],
      ["買", "buy"],
      ["会", "meet"],
    ],
  },
  {
    label: "Time",
    items: [
      ["今", "now"],
      ["日", "day"],
      ["月", "month"],
      ["年", "year"],
      ["時", "hour"],
      ["前", "before"],
      ["後", "after"],
    ],
  },
  {
    label: "Places",
    items: [
      ["家", "home"],
      ["学", "study"],
      ["校", "school"],
      ["駅", "station"],
      ["店", "shop"],
    ],
  },
  {
    label: "Describing",
    items: [
      ["大", "big"],
      ["小", "small"],
      ["好", "like"],
      ["新", "new"],
      ["安", "cheap"],
    ],
  },
  {
    label: "Everyday",
    items: [
      ["水", "water"],
      ["車", "car"],
      ["名", "name"],
      ["何", "what"],
      ["語", "language"],
      ["電", "phone"],
      ["国", "country"],
      ["休", "rest"],
    ],
  },
];

export function kanaList(rows) {
  return rows.flat().filter(Boolean);
}
