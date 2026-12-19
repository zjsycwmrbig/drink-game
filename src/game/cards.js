/**
 * 52-card standard poker deck (no Jokers) & Drink Game rule definitions.
 */

export const SUITS = [
  { id: "spade", symbol: "♠", color: "dark", label: "黑桃" },
  { id: "heart", symbol: "♥", color: "red", label: "红桃" },
  { id: "club", symbol: "♣", color: "dark", label: "梅花" },
  { id: "diamond", symbol: "♦", color: "red", label: "方块" },
];

export const RANKS = [
  "A",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
];

/**
 * Category:
 * - "pick": immediate action requiring target selection (A)
 * - "status": persistent global status replacing previous holder (2, 10)
 * - "minigame": global party mini-game before next turn (3, 6, 9, 7)
 * - "hand": kept privately in player's hand dock (4, 5, 8)
 * - "auto": immediate ring-relative penalty (J, Q)
 * - "king": self drinks current K amount + sets amount for next K (K)
 */
export const CARD_RULES = {
  A: {
    rank: "A",
    title: "指定喝",
    short: "点名 1 人喝",
    category: "pick",
    badge: "🎯 指定",
    desc: "由抽牌者指定环内任意 1 位成员喝酒。",
  },
  "2": {
    rank: "2",
    title: "小姐牌",
    short: "陪喝状态（顶替旧任）",
    category: "status",
    badge: "🥂 状态",
    desc: "获得「小姐」身份（顶替上一任）。任何人受罚被呼叫时，小姐需陪喝并可自行记录。",
  },
  "3": {
    rank: "3",
    title: "逛三园",
    short: "全员主题接龙",
    category: "minigame",
    minigameType: "SAN_YUAN",
    badge: "🌳 小游戏",
    desc: "指定逛三园主题（如动物园），全员轮流报不重复名词，卡壳/重复者喝。",
  },
  "4": {
    rank: "4",
    title: "免喝牌",
    short: "留存手牌 · 抵消惩罚",
    category: "hand",
    handKey: "freeDrink",
    badge: "🛡️ 手牌",
    desc: "收入私密手牌区。当你受罚时可打出 1 张免喝牌，抵消本次罚酒！",
  },
  "5": {
    rank: "5",
    title: "捂鼻子",
    short: "留存手牌 · 随时发动",
    category: "hand",
    handKey: "noseTouch",
    badge: "👃 手牌",
    desc: "收入私密手牌区。随时可发动捂鼻子警报，最后一个没捂鼻子的人喝！",
  },
  "6": {
    rank: "6",
    title: "逛三园",
    short: "全员主题接龙",
    category: "minigame",
    minigameType: "SAN_YUAN",
    badge: "🌳 小游戏",
    desc: "指定逛三园主题（如水果园），全员轮流报不重复名词，卡壳/重复者喝。",
  },
  "7": {
    rank: "7",
    title: "逢七过",
    short: "全员报数拍手",
    category: "minigame",
    minigameType: "SEVEN",
    badge: "👏 小游戏",
    desc: "选定起始数字顺次报数，遇到 7 的倍数或含 7 的数字必须拍手，出错者喝。",
  },
  "8": {
    rank: "8",
    title: "上厕所",
    short: "留存手牌 · 暂离环",
    category: "hand",
    handKey: "toilet",
    badge: "🚽 手牌",
    desc: "收入私密手牌区。随时可使用离席上厕所，期间角色离环，轮次与左右喝均自动跳过。",
  },
  "9": {
    rank: "9",
    title: "逛三园",
    short: "全员主题接龙",
    category: "minigame",
    minigameType: "SAN_YUAN",
    badge: "🌳 小游戏",
    desc: "指定逛三园主题（如品牌园），全员轮流报不重复名词，卡壳/重复者喝。",
  },
  "10": {
    rank: "10",
    title: "精神病",
    short: "禁言陷阱（顶替旧任）",
    category: "status",
    badge: "🤪 状态",
    desc: "获得「精神病」身份（顶替上一任）。任何人与 TA 说话都要自罚一杯！",
  },
  J: {
    rank: "J",
    title: "左边喝",
    short: "左侧邻座受罚",
    category: "auto",
    badge: "⬅️ 左边",
    desc: "面朝圆桌时位于抽牌者左手边（顺时针下一位在环成员）喝酒。",
  },
  Q: {
    rank: "Q",
    title: "右边喝",
    short: "右侧邻座受罚",
    category: "auto",
    badge: "➡️ 右边",
    desc: "面朝圆桌时位于抽牌者右手边（逆时针上一位在环成员）喝酒。",
  },
  K: {
    rank: "K",
    title: "国王酒量",
    short: "自饮当前K量 + 定下张K量",
    category: "king",
    badge: "👑 国王",
    desc: "抽牌者喝下当前设定的 K 杯量，并指定下一位抽到 K 的人要喝多少！",
  },
};

export const SAN_YUAN_PRESETS = [
  "动物园",
  "水果园",
  "蔬菜园",
  "奶茶/饮品",
  "汽车品牌",
  "中国城市",
  "手机/数码品牌",
  "动漫角色",
  "美食小吃",
  "体育运动",
  "电影/剧集",
  "四个字成语",
];

export const K_AMOUNT_PRESETS = [
  { key: "zero", label: "0（免喝！）", cups: 0 },
  { key: "quarter", label: "1/4 杯", cups: 0.25 },
  { key: "half", label: "半杯", cups: 0.5 },
  { key: "full", label: "一杯", cups: 1 },
  { key: "double", label: "两杯！", cups: 2 },
];

export const INTERACTIONS = [
  { id: "egg", emoji: "🥚", label: "扔鸡蛋", verb: "朝 {to} 扔了一颗鸡蛋！" },
  { id: "hammer", emoji: "🔨", label: "敲一锤", verb: "用充气锤敲了 {to} 一下！" },
  { id: "tomato", emoji: "🍅", label: "砸番茄", verb: "给 {to} 砸了个大番茄！" },
  { id: "cheers", emoji: "🍻", label: "敬一杯", verb: "隔空向 {to} 敬了一杯！" },
  { id: "clap", emoji: "👏", label: "鼓掌", verb: "给 {to} 送上热烈掌声！" },
];

export const VIRTUAL_NAMES = [
  "阿柴",
  "布丁",
  "可乐",
  "团子",
  "奶酪",
  "芋泥",
  "泡芙",
  "芝士",
  "麻薯",
  "波霸",
  "柚子",
];

function randomInt(maxExclusive) {
  if (maxExclusive <= 1) return 0;
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const buf = new Uint32Array(1);
    const limit = Math.floor(0xffffffff / maxExclusive) * maxExclusive;
    let r = 0;
    do {
      crypto.getRandomValues(buf);
      r = buf[0];
    } while (r >= limit);
    return r % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

/**
 * Build & cryptographically shuffle a 52-card standard deck (no jokers).
 */
export function createShuffledDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        id: `${suit.id}-${rank}`,
        suit: suit.id,
        symbol: suit.symbol,
        color: suit.color,
        rank,
      });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
