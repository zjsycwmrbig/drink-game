/**
 * Built-in cute cartoon SVG avatars (12 distinct characters) and playing card renderer.
 * Zero external image dependencies; 100% crisp on Retina mobile screens.
 */

export const AVATARS = [
  { id: "cat", label: "橘猫", bg: "#ffcf70", accent: "#f28c28", ear: "point", cheek: "#ff8fa3" },
  { id: "shiba", label: "柴犬", bg: "#f7b267", accent: "#d96b27", ear: "point", cheek: "#ff99a8" },
  { id: "bunny", label: "白兔", bg: "#ffe4ec", accent: "#f78fb3", ear: "long", cheek: "#ff758f" },
  { id: "bear", label: "棕熊", bg: "#d9a066", accent: "#8d5524", ear: "round", cheek: "#ff9999" },
  { id: "panda", label: "熊猫", bg: "#edf2f4", accent: "#2b2d42", ear: "panda", cheek: "#ff8fa3" },
  { id: "frog", label: "青蛙", bg: "#8ce99a", accent: "#2f9e44", ear: "frog", cheek: "#ff8787" },
  { id: "fox", label: "狐狸", bg: "#ff9f68", accent: "#e8590c", ear: "point", cheek: "#ffd8a8" },
  { id: "penguin", label: "企鹅", bg: "#74c0fc", accent: "#1c7ed6", ear: "none", cheek: "#ffa8a8" },
  { id: "pig", label: "小猪", bg: "#ffc9de", accent: "#e64980", ear: "round", cheek: "#ff6b9d" },
  { id: "chick", label: "小鸡", bg: "#ffe066", accent: "#f08c00", ear: "tuft", cheek: "#ff8787" },
  { id: "koala", label: "考拉", bg: "#ced4da", accent: "#6c757d", ear: "koala", cheek: "#ffa8a8" },
  { id: "alien", label: "派对星人", bg: "#b197fc", accent: "#6741d9", ear: "antenna", cheek: "#ffd43b" },
];

export function getAvatarById(id) {
  return AVATARS.find((a) => a.id === id) || AVATARS[0];
}

export function renderAvatarSVG(avatarId, { sleepy = false, dizzy = false, excited = false } = {}) {
  const a = getAvatarById(avatarId);

  let ears = "";
  if (a.ear === "point") {
    ears = `
      <polygon points="20,42 28,12 48,30" fill="${a.accent}" />
      <polygon points="80,42 72,12 52,30" fill="${a.accent}" />
    `;
  } else if (a.ear === "long") {
    ears = `
      <ellipse cx="34" cy="20" rx="9" ry="18" transform="rotate(-10 34 20)" fill="${a.accent}" />
      <ellipse cx="66" cy="20" rx="9" ry="18" transform="rotate(10 66 20)" fill="${a.accent}" />
    `;
  } else if (a.ear === "round" || a.ear === "panda") {
    ears = `
      <circle cx="26" cy="28" r="12" fill="${a.accent}" />
      <circle cx="74" cy="28" r="12" fill="${a.accent}" />
    `;
  } else if (a.ear === "koala") {
    ears = `
      <circle cx="20" cy="44" r="14" fill="${a.accent}" />
      <circle cx="80" cy="44" r="14" fill="${a.accent}" />
    `;
  } else if (a.ear === "frog") {
    ears = `
      <circle cx="32" cy="26" r="11" fill="${a.bg}" stroke="${a.accent}" stroke-width="3" />
      <circle cx="68" cy="26" r="11" fill="${a.bg}" stroke="${a.accent}" stroke-width="3" />
    `;
  } else if (a.ear === "tuft") {
    ears = `<path d="M46,24 Q50,8 56,22 Q60,12 62,25" fill="none" stroke="${a.accent}" stroke-width="5" stroke-linecap="round" />`;
  } else if (a.ear === "antenna") {
    ears = `
      <line x1="36" y1="26" x2="28" y2="12" stroke="${a.accent}" stroke-width="4" stroke-linecap="round" />
      <circle cx="28" cy="11" r="5" fill="#ffe066" />
      <line x1="64" y1="26" x2="72" y2="12" stroke="${a.accent}" stroke-width="4" stroke-linecap="round" />
      <circle cx="72" cy="11" r="5" fill="#ffe066" />
    `;
  }

  let eyes = `
    <circle cx="38" cy="52" r="5" fill="#1e1b2e" />
    <circle cx="62" cy="52" r="5" fill="#1e1b2e" />
    <circle cx="39.5" cy="50.5" r="1.6" fill="#ffffff" />
    <circle cx="63.5" cy="50.5" r="1.6" fill="#ffffff" />
  `;
  if (a.ear === "panda") {
    eyes = `
      <ellipse cx="37" cy="53" rx="9" ry="7" transform="rotate(-12 37 53)" fill="#2b2d42" />
      <ellipse cx="63" cy="53" rx="9" ry="7" transform="rotate(12 63 53)" fill="#2b2d42" />
      <circle cx="38" cy="52" r="2.6" fill="#ffffff" />
      <circle cx="62" cy="52" r="2.6" fill="#ffffff" />
    `;
  }
  if (dizzy) {
    eyes = `
      <text x="37" y="57" text-anchor="middle" font-size="14" font-weight="900" fill="#1e1b2e">@</text>
      <text x="63" y="57" text-anchor="middle" font-size="14" font-weight="900" fill="#1e1b2e">@</text>
    `;
  } else if (sleepy) {
    eyes = `
      <path d="M32,53 Q38,57 44,53" fill="none" stroke="#1e1b2e" stroke-width="3.5" stroke-linecap="round" />
      <path d="M56,53 Q62,57 68,53" fill="none" stroke="#1e1b2e" stroke-width="3.5" stroke-linecap="round" />
    `;
  } else if (excited) {
    eyes = `
      <path d="M32,54 Q38,46 44,54" fill="none" stroke="#1e1b2e" stroke-width="3.5" stroke-linecap="round" />
      <path d="M56,54 Q62,46 68,54" fill="none" stroke="#1e1b2e" stroke-width="3.5" stroke-linecap="round" />
    `;
  }

  const mouth = dizzy
    ? `<path d="M42,68 Q46,63 50,68 Q54,73 58,68" fill="none" stroke="#1e1b2e" stroke-width="3" stroke-linecap="round" />`
    : `<path d="M43,66 Q50,73 57,66" fill="none" stroke="#1e1b2e" stroke-width="3.2" stroke-linecap="round" />`;

  return `
    <svg viewBox="0 0 100 100" class="avatar-svg" aria-hidden="true">
      ${ears}
      <circle cx="50" cy="55" r="33" fill="${a.bg}" stroke="#ffffff" stroke-width="3.5" />
      <ellipse cx="29" cy="61" rx="5.5" ry="3.5" fill="${a.cheek}" fill-opacity="0.7" />
      <ellipse cx="71" cy="61" rx="5.5" ry="3.5" fill="${a.cheek}" fill-opacity="0.7" />
      ${eyes}
      ${mouth}
    </svg>
  `;
}

export function renderPlayingCardHTML(card, rule) {
  if (!card) {
    return `
      <div class="poker-card card-back">
        <div class="card-back-pattern">
          <span>🃏</span>
          <small>DRINK</small>
        </div>
      </div>
    `;
  }
  const colorClass = card.color === "red" ? "suit-red" : "suit-dark";
  return `
    <div class="poker-card card-front ${colorClass}">
      <div class="card-corner top">
        <span class="card-rank">${card.rank}</span>
        <span class="card-suit">${card.symbol}</span>
      </div>
      <div class="card-center">
        <div class="card-big-suit">${card.symbol}</div>
        <div class="card-rule-title">${rule?.title || ""}</div>
      </div>
      <div class="card-corner bottom">
        <span class="card-rank">${card.rank}</span>
        <span class="card-suit">${card.symbol}</span>
      </div>
    </div>
  `;
}
