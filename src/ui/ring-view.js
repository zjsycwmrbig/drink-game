/**
 * Cartoon Ring Arena Renderer & Parabolic Interaction FX
 *
 * Places 2..12 players smoothly around an elliptical ring (seat #1 at 12 o'clock,
 * progressing clockwise) with clear turn halos, host crowns, status badges,
 * a dedicated "talked to Psycho (10)" button next to the Psycho avatar, and
 * animated flying projectiles (egg, hammer, tomato, cheers, clap).
 */

import { INTERACTIONS } from "../game/cards.js";
import { renderAvatarSVG } from "../game/avatars.js";

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function computeRingPosition(index, total) {
  // Angle 0 at top (12 o'clock), going clockwise
  const angle = (index / Math.max(1, total)) * Math.PI * 2;
  // Slightly wider horizontal radius on mobile portrait to leave space in center
  const rx = total <= 4 ? 41 : total <= 8 ? 42.5 : 43.5;
  const ry = total <= 4 ? 40 : total <= 8 ? 41.5 : 42.5;
  const x = 50 + rx * Math.sin(angle);
  const y = 50 - ry * Math.cos(angle);
  return { x, y };
}

export function renderRingSeats(
  container,
  state,
  { myUid, isHost, isLobby = false, activePenaltyUid = null }
) {
  const players = state.players || [];
  const total = players.length;
  const compactClass = total >= 9 ? "ring-dense" : total >= 7 ? "ring-medium" : "";
  container.className = `ring-seats ${compactClass}`.trim();

  const currentPlayer = !isLobby ? players[state.turnIndex] : null;
  const ladyUid = state.statuses?.ladyUid || null;
  const psychoUid = state.statuses?.psychoUid || null;

  container.innerHTML = players
    .map((p, idx) => {
      const { x, y } = computeRingPosition(idx, total);
      const isTurn = Boolean(currentPlayer && currentPlayer.uid === p.uid);
      const isSelf = p.uid === myUid;
      const isLady = ladyUid === p.uid;
      const isPsycho = psychoUid === p.uid;
      const isPenalized = activePenaltyUid === p.uid;
      const showPsychoBtn = !isLobby && isPsycho && myUid !== p.uid;

      const classes = [
        "ring-seat",
        isTurn ? "is-turn" : "",
        isSelf ? "is-self" : "",
        p.inToilet ? "in-toilet" : "",
        !p.online ? "is-offline" : "",
        isPenalized ? "is-penalized" : "",
      ]
        .filter(Boolean)
        .join(" ");

      const statusBadges = [
        p.isHost ? `<span class="seat-tag tag-host" title="房主">👑</span>` : "",
        p.isVirtual ? `<span class="seat-tag tag-bot" title="虚拟成员">🤖</span>` : "",
        isLady ? `<span class="seat-tag tag-lady" title="2号小姐">🥂</span>` : "",
        isPsycho ? `<span class="seat-tag tag-psycho" title="10号精神病">🤪</span>` : "",
        p.inToilet ? `<span class="seat-tag tag-toilet" title="上厕所离环">🚽</span>` : "",
      ]
        .filter(Boolean)
        .join("");

      const drinkCount = p.stats?.drinks || 0;
      const drinkBadge =
        !isLobby && drinkCount > 0
          ? `<span class="seat-drink-pill">🍺${drinkCount}</span>`
          : "";

      const turnTag = isTurn ? `<span class="turn-chip">轮到TA</span>` : "";
      const penaltyTag = isPenalized ? `<span class="penalty-chip">喝!</span>` : "";

      const psychoActionBtn = showPsychoBtn
        ? `<button class="psycho-talk-btn" type="button" data-psycho-uid="${escapeHtml(
            p.uid
          )}" title="不小心和精神病说话了，自罚一杯">🗣️ 搭话喝了</button>`
        : "";

      return `
        <div
          class="${classes}"
          data-seat-uid="${escapeHtml(p.uid)}"
          style="left: ${x.toFixed(2)}%; top: ${y.toFixed(2)}%;"
        >
          ${turnTag}
          ${penaltyTag}
          <button
            class="seat-avatar-btn"
            type="button"
            data-avatar-uid="${escapeHtml(p.uid)}"
            aria-label="${escapeHtml(p.name)}"
          >
            <span class="seat-num">#${idx + 1}</span>
            ${renderAvatarSVG(p.avatarId, {
              sleepy: p.inToilet,
              dizzy: isPenalized || isPsycho,
              excited: isTurn,
            })}
            ${drinkBadge}
          </button>
          <div class="seat-badges">${statusBadges}</div>
          <div class="seat-name">${escapeHtml(p.name)}${isSelf ? " (我)" : ""}</div>
          ${psychoActionBtn}
        </div>
      `;
    })
    .join("");
}

/**
 * Play a smooth parabolic projectile animation from sender seat to target seat.
 */
export function launchProjectileFX(arenaEl, fxLayerEl, fromUid, toUid, kind) {
  const item = INTERACTIONS.find((i) => i.id === kind) || INTERACTIONS[0];
  const fromEl = arenaEl.querySelector(`[data-seat-uid="${CSS.escape(fromUid)}"]`);
  const toEl = arenaEl.querySelector(`[data-seat-uid="${CSS.escape(toUid)}"]`);
  if (!fromEl || !toEl) return;

  const arenaRect = arenaEl.getBoundingClientRect();
  const r1 = fromEl.getBoundingClientRect();
  const r2 = toEl.getBoundingClientRect();

  const sx = r1.left + r1.width / 2 - arenaRect.left;
  const sy = r1.top + r1.height / 2 - arenaRect.top;
  const ex = r2.left + r2.width / 2 - arenaRect.left;
  const ey = r2.top + r2.height / 2 - arenaRect.top;

  const proj = document.createElement("div");
  proj.className = "flying-projectile";
  proj.textContent = item.emoji;
  fxLayerEl.appendChild(proj);

  const duration = 560;
  const start = performance.now();
  const arcHeight = Math.max(46, Math.hypot(ex - sx, ey - sy) * 0.28);

  function step(now) {
    const t = Math.min(1, (now - start) / duration);
    const x = sx + (ex - sx) * t;
    const linearY = sy + (ey - sy) * t;
    const parabola = -4 * arcHeight * t * (1 - t);
    const y = linearY + parabola;
    const rot = t * 540;
    const scale = 1 + 0.35 * Math.sin(t * Math.PI);

    proj.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${rot}deg) scale(${scale})`;

    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      proj.remove();
      // Hit burst & target shake
      const burst = document.createElement("div");
      burst.className = "impact-burst";
      burst.textContent = item.emoji;
      burst.style.left = `${ex}px`;
      burst.style.top = `${ey}px`;
      fxLayerEl.appendChild(burst);
      setTimeout(() => burst.remove(), 550);

      toEl.classList.remove("hit-shake");
      void toEl.offsetWidth;
      toEl.classList.add("hit-shake");
      setTimeout(() => toEl.classList.remove("hit-shake"), 480);
    }
  }

  requestAnimationFrame(step);
}
