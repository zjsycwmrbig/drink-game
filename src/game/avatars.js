/**
 * Rich multi-set SVG Cartoon Avatar System (36 characters across 3 collections):
 *  1. 十二生肖 (12 Chinese Zodiac)
 *  2. 十二星座 (12 Star Signs)
 *  3. 派对萌宠 (12 Party Pets)
 *
 * Plus expressive 3D-ready playing card HTML renderer.
 * 100% inline SVG — zero external assets, crisp on Retina screens.
 */

export const AVATAR_PACKS = [
  { id: "zodiac", label: "🐉 十二生肖" },
  { id: "horoscope", label: "✨ 十二星座" },
  { id: "pets", label: "🐾 派对萌宠" },
];

export const AVATARS = [
  // ==================== 1. 十二生肖 (12) ====================
  { id: "z_rat", pack: "zodiac", label: "子鼠", bg1: "#dbe4ff", bg2: "#748ffc", face: "#e9ecef", accent: "#868e96", cheek: "#ffa8a8", style: "rat", badge: "鼠" },
  { id: "z_ox", pack: "zodiac", label: "丑牛", bg1: "#ffe8cc", bg2: "#e8590c", face: "#d9a066", accent: "#6f4518", cheek: "#ff8787", style: "ox", badge: "牛" },
  { id: "z_tiger", pack: "zodiac", label: "寅虎", bg1: "#fff3bf", bg2: "#f08c00", face: "#ffb84d", accent: "#5c2c06", cheek: "#ff758f", style: "tiger", badge: "虎" },
  { id: "z_rabbit", pack: "zodiac", label: "卯兔", bg1: "#ffdeeb", bg2: "#f06595", face: "#fff5f7", accent: "#f78fb3", cheek: "#ff6b9d", style: "rabbit", badge: "兔" },
  { id: "z_dragon", pack: "zodiac", label: "辰龙", bg1: "#fff0b3", bg2: "#d9480f", face: "#38d9a9", accent: "#f59f00", cheek: "#ff8787", style: "dragon", badge: "龙" },
  { id: "z_snake", pack: "zodiac", label: "巳蛇", bg1: "#d3f9d8", bg2: "#2b8a3e", face: "#8ce99a", accent: "#1b4332", cheek: "#ffd43b", style: "snake", badge: "蛇" },
  { id: "z_horse", pack: "zodiac", label: "午马", bg1: "#ffe3e3", bg2: "#c92a2a", face: "#e09f6d", accent: "#6b2d18", cheek: "#ff8fa3", style: "horse", badge: "马" },
  { id: "z_goat", pack: "zodiac", label: "未羊", bg1: "#e3fafc", bg2: "#15aabf", face: "#f8f9fa", accent: "#adb5bd", cheek: "#ffa8a8", style: "goat", badge: "羊" },
  { id: "z_monkey", pack: "zodiac", label: "申猴", bg1: "#fff4e6", bg2: "#d9480f", face: "#b87333", accent: "#ffe3c2", cheek: "#ff8787", style: "monkey", badge: "猴" },
  { id: "z_rooster", pack: "zodiac", label: "酉鸡", bg1: "#fff9db", bg2: "#e67700", face: "#fff3bf", accent: "#e03131", cheek: "#ff8787", style: "rooster", badge: "鸡" },
  { id: "z_dog", pack: "zodiac", label: "戌狗", bg1: "#ffe8cc", bg2: "#d97706", face: "#f6bd60", accent: "#9c5518", cheek: "#ff8fa3", style: "dog", badge: "狗" },
  { id: "z_pig", pack: "zodiac", label: "亥猪", bg1: "#ffd8e8", bg2: "#d6336c", face: "#ffc9de", accent: "#e64980", cheek: "#ff6b9d", style: "pig", badge: "猪" },

  // ==================== 2. 十二星座 (12) ====================
  { id: "h_aries", pack: "horoscope", label: "白羊", bg1: "#ff8787", bg2: "#9c192b", face: "#fff0f3", accent: "#ffd43b", cheek: "#ff6b9d", style: "star_horn", badge: "♈" },
  { id: "h_taurus", pack: "horoscope", label: "金牛", bg1: "#69db7c", bg2: "#18643a", face: "#f4e2c6", accent: "#ffd43b", cheek: "#ff8fa3", style: "ox", badge: "♉" },
  { id: "h_gemini", pack: "horoscope", label: "双子", bg1: "#74c0fc", bg2: "#2b45b8", face: "#eef7ff", accent: "#ffcf5c", cheek: "#ff99c8", style: "star_halo", badge: "♊" },
  { id: "h_cancer", pack: "horoscope", label: "巨蟹", bg1: "#99e9f2", bg2: "#0b7285", face: "#fff4e6", accent: "#ff6b6b", cheek: "#ff8fa3", style: "star_crown", badge: "♋" },
  { id: "h_leo", pack: "horoscope", label: "狮子", bg1: "#ffd43b", bg2: "#c2410c", face: "#ffe08a", accent: "#e8590c", cheek: "#ff758f", style: "lion", badge: "♌" },
  { id: "h_virgo", pack: "horoscope", label: "处女", bg1: "#d0bfff", bg2: "#5f3dc4", face: "#fff5f9", accent: "#ffcf5c", cheek: "#ff8fa3", style: "star_halo", badge: "♍" },
  { id: "h_libra", pack: "horoscope", label: "天秤", bg1: "#fcc2d7", bg2: "#862e9c", face: "#fff0f6", accent: "#ffd43b", cheek: "#ff6b9d", style: "star_crown", badge: "♎" },
  { id: "h_scorpio", pack: "horoscope", label: "天蝎", bg1: "#b197fc", bg2: "#3b0764", face: "#e5dbff", accent: "#f03e3e", cheek: "#ff8fa3", style: "star_devil", badge: "♏" },
  { id: "h_sagittarius", pack: "horoscope", label: "射手", bg1: "#ffa94d", bg2: "#7c2d12", face: "#fff4e6", accent: "#ffd43b", cheek: "#ff8787", style: "star_crown", badge: "♐" },
  { id: "h_capricorn", pack: "horoscope", label: "摩羯", bg1: "#94d2bd", bg2: "#1b4332", face: "#e9f5f0", accent: "#ffd166", cheek: "#ff99a8", style: "star_horn", badge: "♑" },
  { id: "h_aquarius", pack: "horoscope", label: "水瓶", bg1: "#4dabf7", bg2: "#183153", face: "#e7f5ff", accent: "#66d9e8", cheek: "#ffa8a8", style: "star_halo", badge: "♒" },
  { id: "h_pisces", pack: "horoscope", label: "双鱼", bg1: "#da77f2", bg2: "#4a1d96", face: "#f8f0fc", accent: "#74c0fc", cheek: "#ff8fa3", style: "star_halo", badge: "♓" },

  // ==================== 3. 派对萌宠 (12) ====================
  { id: "cat", pack: "pets", label: "橘猫", bg1: "#ffe066", bg2: "#e8590c", face: "#ffcf70", accent: "#d96b27", cheek: "#ff8fa3", style: "cat", badge: "" },
  { id: "shiba", pack: "pets", label: "柴犬", bg1: "#ffd8a8", bg2: "#c2410c", face: "#f7b267", accent: "#a64b17", cheek: "#ff99a8", style: "dog", badge: "" },
  { id: "bunny", pack: "pets", label: "白兔", bg1: "#ffdeeb", bg2: "#d6336c", face: "#fff5f7", accent: "#f78fb3", cheek: "#ff758f", style: "rabbit", badge: "" },
  { id: "bear", pack: "pets", label: "棕熊", bg1: "#e9d8a6", bg2: "#7f4f24", face: "#d9a066", accent: "#7f4f24", cheek: "#ff9999", style: "bear", badge: "" },
  { id: "panda", pack: "pets", label: "熊猫", bg1: "#b2f2bb", bg2: "#2b8a3e", face: "#f8f9fa", accent: "#2b2d42", cheek: "#ff8fa3", style: "panda", badge: "" },
  { id: "frog", pack: "pets", label: "青蛙", bg1: "#a9e34b", bg2: "#2b8a3e", face: "#8ce99a", accent: "#2b8a3e", cheek: "#ff8787", style: "frog", badge: "" },
  { id: "fox", pack: "pets", label: "狐狸", bg1: "#ffc078", bg2: "#c92a2a", face: "#ff9f68", accent: "#d9480f", cheek: "#ffe8cc", style: "cat", badge: "" },
  { id: "penguin", pack: "pets", label: "企鹅", bg1: "#a5d8ff", bg2: "#1864ab", face: "#edf2ff", accent: "#1c7ed6", cheek: "#ffa8a8", style: "party_hat", badge: "" },
  { id: "pig", pack: "pets", label: "小猪", bg1: "#fcc2d7", bg2: "#c2255c", face: "#ffc9de", accent: "#e64980", cheek: "#ff6b9d", style: "pig", badge: "" },
  { id: "chick", pack: "pets", label: "小鸡", bg1: "#fff3bf", bg2: "#e67700", face: "#ffe066", accent: "#f08c00", cheek: "#ff8787", style: "rooster", badge: "" },
  { id: "koala", pack: "pets", label: "考拉", bg1: "#d8f5a2", bg2: "#5c940d", face: "#dee2e6", accent: "#6c757d", cheek: "#ffa8a8", style: "koala", badge: "" },
  { id: "alien", pack: "pets", label: "星人", bg1: "#d0bfff", bg2: "#5f3dc4", face: "#b197fc", accent: "#6741d9", cheek: "#ffd43b", style: "alien", badge: "" },
];

export function getAvatarById(id) {
  return AVATARS.find((a) => a.id === id) || AVATARS[0];
}

let svgSeq = 0;

export function renderAvatarSVG(
  avatarId,
  { sleepy = false, dizzy = false, excited = false } = {}
) {
  const a = getAvatarById(avatarId);
  const gid = `av_${++svgSeq}`;

  // Background stars for horoscope pack
  const bgDecor =
    a.pack === "horoscope"
      ? `
        <circle cx="18" cy="20" r="1.8" fill="#fff" fill-opacity="0.85" />
        <circle cx="82" cy="22" r="2.2" fill="#ffe066" fill-opacity="0.9" />
        <circle cx="15" cy="76" r="1.5" fill="#fff" fill-opacity="0.7" />
        <circle cx="85" cy="74" r="1.7" fill="#ffe066" fill-opacity="0.8" />
      `
      : `
        <circle cx="20" cy="20" r="10" fill="#ffffff" fill-opacity="0.14" />
        <circle cx="82" cy="80" r="12" fill="#000000" fill-opacity="0.1" />
      `;

  // Ears / Horns / Headgear by style
  let backGear = "";
  let faceOverlay = "";
  let nose = `<ellipse cx="50" cy="61" rx="3.8" ry="2.6" fill="#3b2222" />`;

  switch (a.style) {
    case "rat":
      backGear = `
        <circle cx="24" cy="30" r="15" fill="${a.accent}" />
        <circle cx="24" cy="30" r="9" fill="#ffc9de" />
        <circle cx="76" cy="30" r="15" fill="${a.accent}" />
        <circle cx="76" cy="30" r="9" fill="#ffc9de" />
      `;
      faceOverlay = `
        <line x1="16" y1="60" x2="29" y2="62" stroke="#495057" stroke-width="2" stroke-linecap="round" />
        <line x1="17" y1="66" x2="29" y2="65" stroke="#495057" stroke-width="2" stroke-linecap="round" />
        <line x1="84" y1="60" x2="71" y2="62" stroke="#495057" stroke-width="2" stroke-linecap="round" />
        <line x1="83" y1="66" x2="71" y2="65" stroke="#495057" stroke-width="2" stroke-linecap="round" />
      `;
      break;
    case "ox":
      backGear = `
        <path d="M24,38 Q12,20 26,12 Q26,24 34,30 Z" fill="#fff3bf" stroke="${a.accent}" stroke-width="2" />
        <path d="M76,38 Q88,20 74,12 Q74,24 66,30 Z" fill="#fff3bf" stroke="${a.accent}" stroke-width="2" />
        <ellipse cx="22" cy="44" rx="8" ry="5" fill="${a.accent}" />
        <ellipse cx="78" cy="44" rx="8" ry="5" fill="${a.accent}" />
      `;
      nose = `<ellipse cx="50" cy="64" rx="11" ry="7" fill="#ffd8a8" stroke="${a.accent}" stroke-width="1.5" />
              <circle cx="46" cy="64" r="1.8" fill="${a.accent}" /><circle cx="54" cy="64" r="1.8" fill="${a.accent}" />`;
      break;
    case "tiger":
      backGear = `
        <circle cx="26" cy="30" r="12" fill="${a.face}" stroke="${a.accent}" stroke-width="3" />
        <circle cx="74" cy="30" r="12" fill="${a.face}" stroke="${a.accent}" stroke-width="3" />
      `;
      faceOverlay = `
        <path d="M41,34 H59 M43,40 H57 M50,31 V43" stroke="${a.accent}" stroke-width="3" stroke-linecap="round" />
      `;
      break;
    case "rabbit":
      backGear = `
        <ellipse cx="35" cy="19" rx="8.5" ry="18" transform="rotate(-10 35 19)" fill="${a.face}" stroke="${a.accent}" stroke-width="2.5" />
        <ellipse cx="35" cy="20" rx="4" ry="11" transform="rotate(-10 35 20)" fill="${a.accent}" />
        <ellipse cx="65" cy="19" rx="8.5" ry="18" transform="rotate(10 65 19)" fill="${a.face}" stroke="${a.accent}" stroke-width="2.5" />
        <ellipse cx="65" cy="20" rx="4" ry="11" transform="rotate(10 65 20)" fill="${a.accent}" />
      `;
      break;
    case "dragon":
      backGear = `
        <path d="M32,30 L24,10 L36,22 L40,12 L42,28 Z" fill="${a.accent}" />
        <path d="M68,30 L76,10 L64,22 L60,12 L58,28 Z" fill="${a.accent}" />
        <polygon points="16,46 28,40 24,54" fill="${a.accent}" />
        <polygon points="84,46 72,40 76,54" fill="${a.accent}" />
      `;
      faceOverlay = `
        <path d="M22,64 Q14,68 18,74" fill="none" stroke="${a.accent}" stroke-width="3" stroke-linecap="round" />
        <path d="M78,64 Q86,68 82,74" fill="none" stroke="${a.accent}" stroke-width="3" stroke-linecap="round" />
      `;
      break;
    case "snake":
      backGear = `
        <polygon points="38,27 44,13 50,23 56,13 62,27" fill="#ffd43b" stroke="#e67700" stroke-width="1.5" />
      `;
      faceOverlay = `
        <path d="M50,72 L50,82 L46,86 M50,82 L54,86" fill="none" stroke="#ff4d6d" stroke-width="2.6" stroke-linecap="round" />
      `;
      break;
    case "horse":
      backGear = `
        <polygon points="24,42 28,15 44,30" fill="${a.accent}" />
        <polygon points="76,42 72,15 56,30" fill="${a.accent}" />
        <path d="M40,26 Q50,12 60,26 Q52,32 40,26 Z" fill="${a.accent}" />
      `;
      break;
    case "goat":
      backGear = `
        <path d="M32,28 Q20,12 14,26" fill="none" stroke="#d9a066" stroke-width="6" stroke-linecap="round" />
        <path d="M68,28 Q80,12 86,26" fill="none" stroke="#d9a066" stroke-width="6" stroke-linecap="round" />
        <circle cx="38" cy="27" r="9" fill="#ffffff" />
        <circle cx="50" cy="24" r="10" fill="#ffffff" />
        <circle cx="62" cy="27" r="9" fill="#ffffff" />
      `;
      break;
    case "monkey":
      backGear = `
        <circle cx="20" cy="52" r="11" fill="${a.face}" stroke="${a.accent}" stroke-width="3" />
        <circle cx="80" cy="52" r="11" fill="${a.face}" stroke="${a.accent}" stroke-width="3" />
      `;
      faceOverlay = `
        <ellipse cx="40" cy="52" rx="12" ry="13" fill="${a.accent}" fill-opacity="0.88" />
        <ellipse cx="60" cy="52" rx="12" ry="13" fill="${a.accent}" fill-opacity="0.88" />
        <ellipse cx="50" cy="67" rx="19" ry="12" fill="${a.accent}" fill-opacity="0.92" />
      `;
      break;
    case "rooster":
      backGear = `
        <path d="M38,28 C36,12 46,12 48,22 C50,8 60,12 58,24 C64,16 70,22 62,30 Z" fill="${a.accent}" />
      `;
      nose = `<polygon points="44,59 56,59 50,67" fill="#ff922b" stroke="#d9480f" stroke-width="1.2" />`;
      break;
    case "dog":
      backGear = `
        <ellipse cx="22" cy="52" rx="10" ry="18" transform="rotate(14 22 52)" fill="${a.accent}" />
        <ellipse cx="78" cy="52" rx="10" ry="18" transform="rotate(-14 78 52)" fill="${a.accent}" />
      `;
      break;
    case "pig":
      backGear = `
        <polygon points="22,42 26,18 44,30" fill="${a.accent}" />
        <polygon points="78,42 74,18 56,30" fill="${a.accent}" />
      `;
      nose = `<ellipse cx="50" cy="62" rx="11" ry="7.5" fill="#ff85b3" stroke="${a.accent}" stroke-width="1.6" />
              <circle cx="46" cy="62" r="2" fill="#800f2f" /><circle cx="54" cy="62" r="2" fill="#800f2f" />`;
      break;
    case "lion":
      backGear = `
        <circle cx="50" cy="55" r="39" fill="${a.accent}" stroke="#ffd43b" stroke-width="3" stroke-dasharray="10 5" />
      `;
      break;
    case "star_horn":
      backGear = `
        <path d="M30,30 Q14,14 22,38" fill="none" stroke="${a.accent}" stroke-width="6" stroke-linecap="round" />
        <path d="M70,30 Q86,14 78,38" fill="none" stroke="${a.accent}" stroke-width="6" stroke-linecap="round" />
      `;
      break;
    case "star_halo":
      backGear = `
        <ellipse cx="50" cy="18" rx="22" ry="6" fill="none" stroke="${a.accent}" stroke-width="4" />
      `;
      break;
    case "star_crown":
      backGear = `
        <polygon points="30,30 34,12 44,23 50,10 56,23 66,12 70,30" fill="${a.accent}" stroke="#fff" stroke-width="1.5" />
      `;
      break;
    case "star_devil":
      backGear = `
        <polygon points="26,34 22,12 42,27" fill="${a.accent}" />
        <polygon points="74,34 78,12 58,27" fill="${a.accent}" />
      `;
      break;
    case "cat":
      backGear = `
        <polygon points="20,44 26,14 46,30" fill="${a.accent}" />
        <polygon points="80,44 74,14 54,30" fill="${a.accent}" />
      `;
      break;
    case "bear":
    case "panda":
      backGear = `
        <circle cx="26" cy="30" r="12" fill="${a.accent}" />
        <circle cx="74" cy="30" r="12" fill="${a.accent}" />
      `;
      break;
    case "koala":
      backGear = `
        <circle cx="19" cy="46" r="15" fill="${a.accent}" />
        <circle cx="19" cy="46" r="8" fill="#f1f3f5" />
        <circle cx="81" cy="46" r="15" fill="${a.accent}" />
        <circle cx="81" cy="46" r="8" fill="#f1f3f5" />
      `;
      nose = `<ellipse cx="50" cy="60" rx="5.5" ry="8" fill="#343a40" />`;
      break;
    case "frog":
      backGear = `
        <circle cx="32" cy="28" r="12" fill="${a.face}" stroke="${a.accent}" stroke-width="3" />
        <circle cx="68" cy="28" r="12" fill="${a.face}" stroke="${a.accent}" stroke-width="3" />
      `;
      break;
    case "party_hat":
      backGear = `
        <polygon points="34,30 50,6 66,30" fill="#ff6b9d" stroke="#ffe066" stroke-width="2" />
        <circle cx="50" cy="7" r="4.5" fill="#ffe066" />
      `;
      break;
    case "alien":
      backGear = `
        <line x1="36" y1="28" x2="27" y2="12" stroke="${a.accent}" stroke-width="4" stroke-linecap="round" />
        <circle cx="27" cy="11" r="5.5" fill="#ffe066" />
        <line x1="64" y1="28" x2="73" y2="12" stroke="${a.accent}" stroke-width="4" stroke-linecap="round" />
        <circle cx="73" cy="11" r="5.5" fill="#ffe066" />
      `;
      break;
    default:
      break;
  }

  let eyes = `
    <circle cx="38" cy="52" r="5.2" fill="#1e1533" />
    <circle cx="62" cy="52" r="5.2" fill="#1e1533" />
    <circle cx="39.8" cy="50.2" r="1.9" fill="#ffffff" />
    <circle cx="63.8" cy="50.2" r="1.9" fill="#ffffff" />
  `;
  if (a.style === "panda") {
    eyes = `
      <ellipse cx="37" cy="53" rx="9" ry="7" transform="rotate(-14 37 53)" fill="#2b2d42" />
      <ellipse cx="63" cy="53" rx="9" ry="7" transform="rotate(14 63 53)" fill="#2b2d42" />
      <circle cx="38" cy="52" r="2.6" fill="#ffffff" />
      <circle cx="62" cy="52" r="2.6" fill="#ffffff" />
    `;
  }
  if (dizzy) {
    eyes = `
      <text x="38" y="57" text-anchor="middle" font-size="14" font-weight="900" fill="#1e1533">@</text>
      <text x="62" y="57" text-anchor="middle" font-size="14" font-weight="900" fill="#1e1533">@</text>
    `;
  } else if (sleepy) {
    eyes = `
      <path d="M32,53 Q38,58 44,53" fill="none" stroke="#1e1533" stroke-width="3.5" stroke-linecap="round" />
      <path d="M56,53 Q62,58 68,53" fill="none" stroke="#1e1533" stroke-width="3.5" stroke-linecap="round" />
    `;
  } else if (excited) {
    eyes = `
      <path d="M32,54 Q38,45 44,54" fill="none" stroke="#1e1533" stroke-width="3.5" stroke-linecap="round" />
      <path d="M56,54 Q62,45 68,54" fill="none" stroke="#1e1533" stroke-width="3.5" stroke-linecap="round" />
    `;
  }

  const mouth = dizzy
    ? `<path d="M42,70 Q46,65 50,70 Q54,75 58,70" fill="none" stroke="#1e1533" stroke-width="3" stroke-linecap="round" />`
    : `<path d="M43,69 Q50,75 57,69" fill="none" stroke="#1e1533" stroke-width="3" stroke-linecap="round" />`;

  const cornerBadge = a.badge
    ? `
      <circle cx="82" cy="82" r="14" fill="#1b1033" stroke="#ffcf5c" stroke-width="2.2" />
      <text x="82" y="87" text-anchor="middle" font-size="14" font-weight="900" fill="#ffcf5c">${a.badge}</text>
    `
    : "";

  return `
    <svg viewBox="0 0 100 100" class="avatar-svg" aria-hidden="true">
      <defs>
        <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${a.bg1}" />
          <stop offset="100%" stop-color="${a.bg2}" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="48" fill="url(#${gid})" />
      ${bgDecor}
      ${backGear}
      <circle cx="50" cy="55" r="30" fill="${a.face}" stroke="#ffffff" stroke-width="3" />
      ${faceOverlay}
      <ellipse cx="30" cy="61" rx="5.5" ry="3.3" fill="${a.cheek}" fill-opacity="0.72" />
      <ellipse cx="70" cy="61" rx="5.5" ry="3.3" fill="${a.cheek}" fill-opacity="0.72" />
      ${eyes}
      ${nose}
      ${mouth}
      ${cornerBadge}
    </svg>
  `;
}

const PIP_LAYOUTS = {
  "2": [[50, 24], [50, 76, true]],
  "3": [[50, 20], [50, 50], [50, 80, true]],
  "4": [[32, 24], [68, 24], [32, 76, true], [68, 76, true]],
  "5": [[32, 22], [68, 22], [50, 50], [32, 78, true], [68, 78, true]],
  "6": [[32, 20], [68, 20], [32, 50], [68, 50], [32, 80, true], [68, 80, true]],
  "7": [[32, 19], [68, 19], [50, 35], [32, 52], [68, 52], [32, 81, true], [68, 81, true]],
  "8": [[32, 18], [68, 18], [50, 34], [32, 50], [68, 50], [50, 66, true], [32, 82, true], [68, 82, true]],
  "9": [[32, 17], [68, 17], [32, 39], [68, 39], [50, 50], [32, 61, true], [68, 61, true], [32, 83, true], [68, 83, true]],
  "10": [[32, 16], [68, 16], [50, 29], [32, 41], [68, 41], [32, 59, true], [68, 59, true], [50, 71, true], [32, 84, true], [68, 84, true]],
};

function renderCardCenterArt(card) {
  if (card.rank === "A") {
    return `
      <div class="card-ace-art">
        <span class="ace-pip">${card.symbol}</span>
      </div>
    `;
  }
  if (card.rank === "J" || card.rank === "Q" || card.rank === "K") {
    const icon = card.rank === "K" ? "👑" : card.rank === "Q" ? "👸" : "🛡️";
    return `
      <div class="card-court-art">
        <span class="court-emblem">${icon}</span>
        <span class="court-suit">${card.symbol}</span>
      </div>
    `;
  }
  const coords = PIP_LAYOUTS[card.rank] || [[50, 50]];
  const pips = coords
    .map(
      ([x, y, flip]) =>
        `<span class="card-pip ${flip ? "pip-flip" : ""}" style="left:${x}%;top:${y}%;">${card.symbol}</span>`
    )
    .join("");
  return `<div class="card-pip-field">${pips}</div>`;
}

export function renderPlayingCardHTML(card, rule, { large = false } = {}) {
  const sizeClass = large ? "poker-card-lg" : "poker-card-sm";
  if (!card) {
    return `
      <div class="poker-card card-back ${sizeClass}">
        <div class="card-back-inner">
          <div class="card-back-medallion">
            <span class="back-suits">♠♥</span>
            <strong>DRINK</strong>
            <span class="back-suits">♣♦</span>
          </div>
        </div>
      </div>
    `;
  }
  const colorClass = card.color === "red" ? "suit-red" : "suit-dark";
  const ruleBadge = rule?.title
    ? `<div class="card-rule-ribbon">${rule.title}</div>`
    : "";

  return `
    <div class="poker-card card-front ${colorClass} ${sizeClass}">
      <div class="card-index top-left">
        <span class="idx-rank">${card.rank}</span>
        <span class="idx-suit">${card.symbol}</span>
      </div>
      <div class="card-face-frame">
        ${renderCardCenterArt(card)}
      </div>
      <div class="card-index bottom-right">
        <span class="idx-rank">${card.rank}</span>
        <span class="idx-suit">${card.symbol}</span>
      </div>
      ${ruleBadge}
    </div>
  `;
}
