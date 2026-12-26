import { toHiragana } from "./romaji.js";

/**
 * Beginner readings to kanji. The learner picks a candidate.
 * Segmentation never rewrites particles such as に or は.
 */

const GODAN = {
  う: { i: "い", a: "わ", o: "お", te: "って", ta: "った" },
  く: { i: "き", a: "か", o: "こ", te: "いて", ta: "いた" },
  ぐ: { i: "ぎ", a: "が", o: "ご", te: "いで", ta: "いだ" },
  す: { i: "し", a: "さ", o: "そ", te: "して", ta: "した" },
  つ: { i: "ち", a: "た", o: "と", te: "って", ta: "った" },
  ぬ: { i: "に", a: "な", o: "の", te: "んで", ta: "んだ" },
  ぶ: { i: "び", a: "ば", o: "ぼ", te: "んで", ta: "んだ" },
  む: { i: "み", a: "ま", o: "も", te: "んで", ta: "んだ" },
  る: { i: "り", a: "ら", o: "ろ", te: "って", ta: "った" },
};

const entries = [];
const byReading = new Map();
const seen = new Set();

function addWord(reading, word, meaning, rank, segment, pos) {
  if (!reading || !word || word === reading) return;
  const key = `${reading}\0${word}`;
  if (seen.has(key)) return;
  seen.add(key);
  const entry = { reading, word, meaning, rank, segment, pos };
  entries.push(entry);
  const list = byReading.get(reading);
  if (list) list.push(entry);
  else byReading.set(reading, [entry]);
}

function addLines(block, pos, rank, segment = true) {
  for (const line of block.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const [reading, word, meaning] = trimmed.split("|").map((part) => part.trim());
    addWord(reading, word, meaning, rank, segment, pos);
  }
}

function withEnding(reading, written, ending) {
  const wordChars = [...written];
  wordChars.pop();
  const stemReading = [...reading].slice(0, -1).join("");
  return {
    reading: stemReading + ending,
    word: wordChars.join("") + ending,
  };
}

function addEndings(reading, written, meaning, rank, endings, pos) {
  for (const ending of endings) {
    const form = withEnding(reading, written, ending);
    addWord(form.reading, form.word, meaning, rank, true, pos);
  }
}

function addGodan(reading, written, meaning, rank = 40, special = "") {
  const last = [...written].pop();
  const row = GODAN[last];
  if (!row) throw new Error(`Not a godan ending: ${written}`);
  if ([...reading].pop() !== last) throw new Error(`Reading mismatch: ${reading} ${written}`);
  const te = special === "iku" ? "って" : row.te;
  const ta = special === "iku" ? "った" : row.ta;
  addEndings(reading, written, meaning, rank, [
    last,
    row.i + "ます",
    row.i + "ません",
    row.i + "ました",
    row.i + "ませんでした",
    row.a + "ない",
    row.a + "なかった",
    te,
    ta,
    te + "ください",
    row.i + "たい",
    row.o + "う",
  ], "verb");
}

function addIchidan(reading, written, meaning, rank = 40) {
  if (!reading.endsWith("る") || !written.endsWith("る")) {
    throw new Error(`Not ichidan: ${reading} ${written}`);
  }
  addEndings(reading, written, meaning, rank, [
    "る", "ます", "ません", "ました", "ませんでした",
    "ない", "なかった", "て", "た", "てください", "たい", "よう",
  ], "verb");
}

function addSuru(reading, written, meaning, rank = 42) {
  if (!reading.endsWith("する") || !written.endsWith("する")) {
    throw new Error(`Not a suru verb: ${reading} ${written}`);
  }
  const readHead = reading.slice(0, -2);
  const wordHead = written.slice(0, -2);
  for (const ending of ["する", "します", "しません", "しました", "しませんでした", "しない", "しなかった", "して", "した", "してください", "したい", "しよう"]) {
    addWord(readHead + ending, wordHead + ending, meaning, rank, true, "verb");
  }
}

function addKuru(rank = 28) {
  const forms = [
    ["くる", "来る"],
    ["きます", "来ます"],
    ["きません", "来ません"],
    ["きました", "来ました"],
    ["きませんでした", "来ませんでした"],
    ["こない", "来ない"],
    ["こなかった", "来なかった"],
    ["きて", "来て"],
    ["きた", "来た"],
    ["きてください", "来てください"],
    ["きたい", "来たい"],
    ["こよう", "来よう"],
  ];
  for (const [reading, word] of forms) addWord(reading, word, "to come", rank, true, "verb");
}

function addIAdjective(reading, written, meaning, rank = 36) {
  if (reading === "いい") return;
  if (!reading.endsWith("い") || !written.endsWith("い")) {
    throw new Error(`Not an i-adjective: ${reading} ${written}`);
  }
  addEndings(reading, written, meaning, rank, [
    "い", "くない", "かった", "くて", "いです", "かったです", "くなかった",
  ], "adjective");
}

function addNaAdjective(reading, written, meaning, rank = 36) {
  addWord(reading, written, meaning, rank, true, "adjective");
  for (const ending of ["な", "です", "でした", "じゃない", "じゃなかった"]) {
    addWord(reading + ending, written + ending, meaning, rank, true, "adjective");
  }
}

addLines(`
きょう|今日|today
あした|明日|tomorrow
きのう|昨日|yesterday
あさって|明後日|the day after tomorrow
おととい|一昨日|the day before yesterday
いま|今|now
あさ|朝|morning
けさ|今朝|this morning
ひる|昼|noon; daytime
ゆうがた|夕方|evening
よる|夜|night
ばん|晩|evening
こんや|今夜|tonight
こんばん|今晩|tonight
まいにち|毎日|every day
まいあさ|毎朝|every morning
まいばん|毎晩|every night
まいしゅう|毎週|every week
まいつき|毎月|every month
まいとし|毎年|every year
しゅうまつ|週末|weekend
こんしゅう|今週|this week
らいしゅう|来週|next week
せんしゅう|先週|last week
こんげつ|今月|this month
らいげつ|来月|next month
せんげつ|先月|last month
ことし|今年|this year
らいねん|来年|next year
きょねん|去年|last year
ごぜん|午前|morning; a.m.
ごご|午後|afternoon; p.m.
じかん|時間|time; hour
ようび|曜日|day of the week
げつようび|月曜日|Monday
かようび|火曜日|Tuesday
すいようび|水曜日|Wednesday
もくようび|木曜日|Thursday
きんようび|金曜日|Friday
どようび|土曜日|Saturday
にちようび|日曜日|Sunday
たんじょうび|誕生日|birthday
やすみ|休み|rest; day off
きゅうじつ|休日|holiday
`, "noun", 30);

addLines(`
わたし|私|I; me
ぼく|僕|I; me (casual)
かれ|彼|he
かのじょ|彼女|she; girlfriend
ともだち|友達|friend
かぞく|家族|family
りょうしん|両親|parents
ちち|父|my father
はは|母|my mother
おとうさん|お父さん|dad; father
おかあさん|お母さん|mom; mother
あに|兄|older brother
あね|姉|older sister
おにいさん|お兄さん|older brother
おねえさん|お姉さん|older sister
おとうと|弟|younger brother
いもうと|妹|younger sister
きょうだい|兄弟|siblings
そふ|祖父|grandfather
そぼ|祖母|grandmother
こども|子供|child
おとな|大人|adult
ひと|人|person
おとこ|男|man
おんな|女|woman
おとこのひと|男の人|man
おんなのひと|女の人|woman
なまえ|名前|name
せんせい|先生|teacher
がくせい|学生|student
かいしゃいん|会社員|office worker
いしゃ|医者|doctor
みんな|皆|everyone
みなさん|皆さん|everyone (polite)
じぶん|自分|oneself
`, "noun", 32);

addLines(`
にほん|日本|Japan
にほんご|日本語|Japanese language
えいご|英語|English language
とうきょう|東京|Tokyo
おおさか|大阪|Osaka
きょうと|京都|Kyoto
くに|国|country
がいこく|外国|foreign country
まち|町|town
しごと|仕事|work; job
べんきょう|勉強|study
がっこう|学校|school
だいがく|大学|university
こうこう|高校|high school
きょうしつ|教室|classroom
としょかん|図書館|library
びょういん|病院|hospital
えき|駅|station
くうこう|空港|airport
かいしゃ|会社|company
ぎんこう|銀行|bank
ゆうびんきょく|郵便局|post office
こうえん|公園|park
みせ|店|shop
おみせ|お店|shop
いえ|家|house; home
うち|家|home; one's house
へや|部屋|room
だいどころ|台所|kitchen
にわ|庭|garden
おふろ|お風呂|bath
がっこう|学校|school
`, "noun", 30);

addLines(`
でんしゃ|電車|train
ちかてつ|地下鉄|subway
しんかんせん|新幹線|bullet train
くるま|車|car
じてんしゃ|自転車|bicycle
ひこうき|飛行機|airplane
ふね|船|boat
きっぷ|切符|ticket
にもつ|荷物|luggage
えきまえ|駅前|in front of the station
みち|道|road; way
しんごう|信号|traffic light
はし|橋|bridge
みぎ|右|right
ひだり|左|left
うえ|上|up; above
した|下|down; below
なか|中|inside
そと|外|outside
まえ|前|front; before
うしろ|後ろ|behind
となり|隣|next to
ちかく|近く|nearby
`, "noun", 34);

addLines(`
ごはん|ご飯|meal; rice
あさごはん|朝ごはん|breakfast
ひるごはん|昼ごはん|lunch
ばんごはん|晩ご飯|dinner
みず|水|water
おちゃ|お茶|tea
ぎゅうにゅう|牛乳|milk
たまご|卵|egg
にく|肉|meat
さかな|魚|fish
やさい|野菜|vegetable
くだもの|果物|fruit
りょうり|料理|cooking; a dish
たべもの|食べ物|food
のみもの|飲み物|a drink
おかね|お金|money
`, "noun", 32);

addLines(`
ほん|本|book
しんぶん|新聞|newspaper
てがみ|手紙|letter
でんわ|電話|telephone
けいたい|携帯|mobile phone
しゃしん|写真|photo
えいが|映画|movie
おんがく|音楽|music
うた|歌|song
しゅくだい|宿題|homework
しつもん|質問|question
こたえ|答え|answer
もんだい|問題|problem; question
いみ|意味|meaning
ことば|言葉|word; language
かんじ|漢字|kanji
ぶんしょう|文章|a piece of writing
さくぶん|作文|essay
まちがい|間違い|mistake
しけん|試験|exam
じゅぎょう|授業|class
きょうかしょ|教科書|textbook
えんぴつ|鉛筆|pencil
`, "noun", 34);

addLines(`
てんき|天気|weather
あめ|雨|rain
ゆき|雪|snow
かぜ|風|wind
はる|春|spring
なつ|夏|summer
あき|秋|autumn
ふゆ|冬|winter
はな|花|flower
やま|山|mountain
かわ|川|river
うみ|海|sea
そら|空|sky
いぬ|犬|dog
ねこ|猫|cat
とり|鳥|bird
`, "noun", 34);

addLines(`
からだ|体|body
あたま|頭|head
かみ|髪|hair
め|目|eye
みみ|耳|ear
くち|口|mouth
て|手|hand
あし|足|foot; leg
かお|顔|face
げんき|元気|well; energetic
びょうき|病気|illness
くすり|薬|medicine
ふく|服|clothes
くつ|靴|shoes
ぼうし|帽子|hat
めがね|眼鏡|glasses
とけい|時計|clock; watch
かさ|傘|umbrella
かぎ|鍵|key
さいふ|財布|wallet
つくえ|机|desk
いす|椅子|chair
まど|窓|window
いろ|色|color
あか|赤|red
あお|青|blue
しろ|白|white
くろ|黒|black
`, "noun", 38);

addLines(`
しゅみ|趣味|hobby
りょこう|旅行|travel
りゆう|理由|reason
ようじ|用事|errand
よてい|予定|plan
やくそく|約束|promise; appointment
あんない|案内|guide
ちず|地図|map
じゅうしょ|住所|address
ばんごう|番号|number
はなし|話|talk; story
かいわ|会話|conversation
こえ|声|voice
いちばん|一番|the most; number one
はじめて|初めて|the first time
さいご|最後|the last
つぎ|次|next
いっしょ|一緒|together
かいもの|買い物|shopping
そうじ|掃除|cleaning
せんたく|洗濯|laundry
さんぽ|散歩|a walk
うんどう|運動|exercise
れんしゅう|練習|practice
しあい|試合|match; game
けっこん|結婚|marriage
そつぎょう|卒業|graduation
しんぱい|心配|worry
れんらく|連絡|contact
よやく|予約|reservation
せつめい|説明|explanation
そうだん|相談|consultation
さんか|参加|participation
`, "noun", 40);

addLines(`
ひとつ|一つ|one thing
ふたつ|二つ|two things
みっつ|三つ|three things
よっつ|四つ|four things
いつつ|五つ|five things
むっつ|六つ|six things
ななつ|七つ|seven things
やっつ|八つ|eight things
ここのつ|九つ|nine things
とお|十|ten things
ひとり|一人|one person
ふたり|二人|two people
`, "noun", 33);

addLines(`
いってきます|行ってきます|I'm leaving (and will come back)
いってらっしゃい|行ってらっしゃい|have a good day (to someone leaving)
おかえりなさい|お帰りなさい|welcome back
おやすみなさい|お休みなさい|good night
ただいま|ただ今|I'm home
`, "phrase", 22);

addLines(`
はし|箸|chopsticks
はし|端|edge
かみ|紙|paper
かみ|神|god
かみ|上|upper part
あめ|飴|candy
はな|鼻|nose
きって|切手|stamp
`, "noun", 46);

const VERBS = `
かく|書く|to write|godan|34
いく|行く|to go|iku|26
かえる|帰る|to return home|godan|36
はなす|話す|to speak|godan|34
きく|聞く|to listen; to ask|godan|34
よむ|読む|to read|godan|34
のむ|飲む|to drink|godan|34
かう|買う|to buy|godan|34
まつ|待つ|to wait|godan|38
あう|会う|to meet|godan|34
わかる|分かる|to understand|godan|30
おもう|思う|to think|godan|34
いう|言う|to say|godan|34
つくる|作る|to make|godan|36
つかう|使う|to use|godan|36
はたらく|働く|to work|godan|36
やすむ|休む|to rest|godan|36
およぐ|泳ぐ|to swim|godan|40
あそぶ|遊ぶ|to play|godan|36
いそぐ|急ぐ|to hurry|godan|40
よぶ|呼ぶ|to call|godan|40
えらぶ|選ぶ|to choose|godan|42
すわる|座る|to sit|godan|38
たつ|立つ|to stand|godan|40
あるく|歩く|to walk|godan|36
はしる|走る|to run|godan|40
しる|知る|to know|godan|40
もつ|持つ|to hold|godan|38
とる|取る|to take|godan|44
とる|撮る|to take a photo|godan|46
おく|置く|to put|godan|40
おくる|送る|to send|godan|40
おわる|終わる|to end|godan|38
はじまる|始まる|to begin|godan|40
すむ|住む|to live|godan|40
ならう|習う|to learn|godan|38
かす|貸す|to lend|godan|44
かえす|返す|to return something|godan|44
なおす|直す|to fix|godan|44
あらう|洗う|to wash|godan|40
うたう|歌う|to sing|godan|40
おどる|踊る|to dance|godan|44
のぼる|登る|to climb|godan|44
はいる|入る|to enter|godan|36
だす|出す|to take out; to send|godan|40
のる|乗る|to ride|godan|36
きる|切る|to cut|godan|52
たべる|食べる|to eat|ichidan|26
みる|見る|to see|ichidan|30
ねる|寝る|to sleep|ichidan|34
おきる|起きる|to wake up|ichidan|34
おしえる|教える|to teach|ichidan|38
かんがえる|考える|to think about|ichidan|40
おぼえる|覚える|to memorize|ichidan|42
わすれる|忘れる|to forget|ichidan|40
あける|開ける|to open|ichidan|40
しめる|閉める|to close|ichidan|40
みせる|見せる|to show|ichidan|40
はじめる|始める|to begin|ichidan|40
でる|出る|to leave; to go out|ichidan|36
きる|着る|to wear|ichidan|44
おりる|降りる|to get off|ichidan|40
かりる|借りる|to borrow|ichidan|40
できる|出来る|can do|ichidan|48
あげる|上げる|to give|ichidan|48
べんきょうする|勉強する|to study|suru|32
りょこうする|旅行する|to travel|suru|40
そうじする|掃除する|to clean|suru|40
りょうりする|料理する|to cook|suru|38
せんたくする|洗濯する|to do laundry|suru|42
さんぽする|散歩する|to take a walk|suru|40
うんどうする|運動する|to exercise|suru|42
れんしゅうする|練習する|to practice|suru|40
しつもんする|質問する|to ask a question|suru|40
せつめいする|説明する|to explain|suru|42
そうだんする|相談する|to consult|suru|44
さんかする|参加する|to join|suru|44
そつぎょうする|卒業する|to graduate|suru|44
けっこんする|結婚する|to marry|suru|44
しんぱいする|心配する|to worry|suru|40
れんらくする|連絡する|to contact|suru|40
でんわする|電話する|to phone|suru|38
よやくする|予約する|to reserve|suru|44
おねがいする|お願いする|to ask a favor|suru|30
かいものする|買い物する|to shop|suru|38
`;

for (const line of VERBS.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed) continue;
  const [reading, written, meaning, klass, rankText] = trimmed.split("|").map((part) => part.trim());
  const rank = Number(rankText) || 40;
  if (klass === "godan") addGodan(reading, written, meaning, rank);
  else if (klass === "iku") addGodan(reading, written, meaning, rank, "iku");
  else if (klass === "ichidan") addIchidan(reading, written, meaning, rank);
  else if (klass === "suru") addSuru(reading, written, meaning, rank);
  else throw new Error(`Unknown verb class: ${klass}`);
}
addKuru();

const I_ADJECTIVES = `
おおきい|大きい|big
ちいさい|小さい|small
あたらしい|新しい|new
ふるい|古い|old
たかい|高い|expensive; high
やすい|安い|cheap
わるい|悪い|bad
あつい|暑い|hot (weather)
あつい|熱い|hot (to the touch)
さむい|寒い|cold (weather)
つめたい|冷たい|cold (to the touch)
むずかしい|難しい|difficult
やさしい|易しい|easy; kind
いそがしい|忙しい|busy
たのしい|楽しい|fun
おもしろい|面白い|interesting
おいしい|美味しい|delicious
ちかい|近い|near
とおい|遠い|far
はやい|早い|early
はやい|速い|fast
おおい|多い|many
すくない|少ない|few
ながい|長い|long
みじかい|短い|short
ひろい|広い|wide
せまい|狭い|narrow
あかるい|明るい|bright
くらい|暗い|dark
おもい|重い|heavy
かるい|軽い|light
つよい|強い|strong
よわい|弱い|weak
しろい|白い|white
くろい|黒い|black
あかい|赤い|red
あおい|青い|blue
ほしい|欲しい|wanted
かわいい|可愛い|cute
いい|良い|good
よい|良い|good
`;

for (const line of I_ADJECTIVES.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed) continue;
  const [reading, written, meaning] = trimmed.split("|").map((part) => part.trim());
  if (reading === "いい") {
    addWord("いい", "良い", meaning, 60, false, "adjective");
    continue;
  }
  addIAdjective(reading, written, meaning, reading === "よい" ? 34 : 36);
}

const NA_ADJECTIVES = `
しずか|静か|quiet
べんり|便利|convenient
ふべん|不便|inconvenient
ゆうめい|有名|famous
しんせつ|親切|kind
すき|好き|liked
きらい|嫌い|disliked
だいじょうぶ|大丈夫|all right
きれい|綺麗|pretty; clean
かんたん|簡単|simple
たいせつ|大切|important
じょうず|上手|skilled
へた|下手|unskilled
ひま|暇|free (time)
にぎやか|賑やか|lively
いろいろ|色々|various
おなじ|同じ|the same
げんき|元気|healthy; energetic
`;

for (const line of NA_ADJECTIVES.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed) continue;
  const [reading, written, meaning] = trimmed.split("|").map((part) => part.trim());
  addNaAdjective(reading, written, meaning);
}

// Short readings that are also particles, counters, or name suffixes.
// They appear only when the learner selects that exact text.
addLines(`
ひ|日|day; sun
ひ|火|fire
に|二|two
ご|五|five
し|四|four
し|市|city
く|九|nine
め|目|eye
て|手|hand
え|絵|picture
じ|時|o'clock
じ|字|character
か|日|day (in a date)
さい|歳|years old
ふん|分|minute
ぷん|分|minute
ねん|年|year
げつ|月|month
にち|日|day
さん|三|three
よん|四|four
なな|七|seven
しち|七|seven
きゅう|九|nine
せん|千|thousand
せん|線|line
えん|円|yen
まん|万|ten thousand
ひゃく|百|hundred
じゅう|十|ten
いち|一|one
ろく|六|six
はち|八|eight
つき|月|moon; month
とし|年|year
ほん|本|book
`, "kanji", 70, false);

for (const list of byReading.values()) {
  list.sort((a, b) => a.rank - b.rank || a.word.localeCompare(b.word, "ja"));
}

let maxLength = 1;
for (const reading of byReading.keys()) maxLength = Math.max(maxLength, [...reading].length);

function segmentChoices(reading) {
  return (byReading.get(reading) || []).filter((entry) => entry.segment);
}

export function lookup(reading) {
  return (byReading.get(reading) || []).slice();
}

export function allEntries() {
  return entries.slice();
}

export function validateDictionary() {
  const errors = [];
  for (const entry of entries) {
    if (!/^[ぁ-んー]+$/.test(entry.reading)) errors.push(`bad reading ${entry.reading} for ${entry.word}`);
    const tail = entry.word.match(/[ぁ-んー]+$/);
    if (tail && !entry.reading.endsWith(tail[0])) {
      errors.push(`${entry.word} / ${entry.reading} does not end with ${tail[0]}`);
    }
    if (/^[ぁ-んー]+$/.test(entry.word) && entry.word !== entry.reading) {
      errors.push(`kana mismatch ${entry.word} vs ${entry.reading}`);
    }
  }
  return errors;
}

function segment(hira) {
  const chunks = [];
  const chars = [...hira];
  let i = 0;
  while (i < chars.length) {
    let hit = null;
    const room = Math.min(maxLength, chars.length - i);
    for (let len = room; len >= 2; len -= 1) {
      const slice = chars.slice(i, i + len).join("");
      const choices = segmentChoices(slice);
      if (choices.length) {
        hit = { text: slice, choices };
        break;
      }
    }
    if (hit) {
      chunks.push(hit);
      i += [...hit.text].length;
    } else {
      chunks.push({ text: chars[i], choices: [] });
      i += 1;
    }
  }
  const merged = [];
  for (const chunk of chunks) {
    const prev = merged[merged.length - 1];
    if (prev && !prev.choices.length && !chunk.choices.length) prev.text += chunk.text;
    else merged.push({ text: chunk.text, choices: chunk.choices });
  }
  return merged;
}

export function analyze(raw) {
  const text = toHiragana(String(raw || "").trim());
  return {
    text,
    exact: lookup(text),
    chunks: text ? segment(text) : [],
  };
}

export function compose(chunks, picks) {
  return chunks.map((chunk, index) => {
    const pick = picks[index];
    if (!chunk.choices.length || pick == null || pick < 0) return chunk.text;
    return chunk.choices[pick].word;
  }).join("");
}

export function defaultPicks(chunks) {
  return chunks.map((chunk) => (chunk.choices.length ? 0 : -1));
}
