/**
 * Upgraded Cartoon Round-Table Ring Arena Renderer, Dynamic SVG Orbit/Beams & Parabolic FX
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
  // Seat #1 at 12 o'clock (angle = 0), advancing clockwise
  const angle = (index / Math.max(1, total)) * Math.PI * 2;
  const rx = total <= 4 ? 40 : total <= 8 ? 41.5 : 42.5;
  const ry = total <= 4 ? 39.5 : total <= 8 ? 41 : 42;
  const x = 50 + rx * Math.sin(angle);
  const y = 50 - ry * Math.cos(angle);
  return { x, y, angle };
}

/**
 * Render animated SVG orbit track + glowing pointer beam from center table
 * to the active turn / deciding / penalized seat.
 */
export function renderOrbitOverlay(
  svgEl,
  state,
  { isLobby = false, activePenaltyUid = null, decidingUid = null } = {}
) {
  if (!svgEl) return;
  const players = state.players || [];
  const total = players.length;

  let targetIdx = -1;
  let beamClass = "beam-turn";
  if (!isLobby && total > 0) {
    if (activePenaltyUid) {
      targetIdx = players.findIndex((p) => p.uid === activePenaltyUid);
      beamClass = "beam-penalty";
    } else if (decidingUid) {
      targetIdx = players.findIndex((p) => p.uid === decidingUid);
      beamClass = "beam-decide";
    } else {
      targetIdx = state.turnIndex;
      beamClass = "beam-turn";
    }
  }

  let beamMarkup = "";
  if (targetIdx >= 0 && targetIdx < total) {
    const pos = computeRingPosition(targetIdx, total);
    // Stop beam slightly before the avatar center
    const dx = pos.x - 50;
    const dy = pos.y - 50;
    const dist = Math.hypot(dx, dy) || 1;
    const endX = 50 + (dx / dist) * (dist - 8);
    const endY = 50 + (dy / dist) * (dist - 8);
    const startX = 50 + (dx / dist) * 14;
    const startY = 50 + (dy / dist) * 14;
    beamMarkup = `
      <line
        class="orbit-beam ${beamClass}"
        x1="${startX.toFixed(1)}"
        y1="${startY.toFixed(1)}"
        x2="${endX.toFixed(1)}"
        y2="${endY.toFixed(1)}"
      />
      <circle
        class="orbit-beam-dot ${beamClass}"
        cx="${endX.toFixed(1)}"
        cy="${endY.toFixed(1)}"
        r="2.1"
      />
    `;
  }

  // Subtle directional chevrons along the elliptical table track (clockwise)
  svgEl.innerHTML = `
    <ellipse cx="50" cy="50" rx="41" ry="40" class="orbit-ring-glow" />
    <ellipse cx="50" cy="50" rx="41" ry="40" class="orbit-ring-dash" />
    <ellipse cx="50" cy="50" rx="35.5" ry="34.5" class="orbit-inner-filigree" />
    <path d="M 79 21 L 83 25 L 77 27" class="orbit-arrow" />
    <path d="M 21 79 L 17 75 L 23 73" class="orbit-arrow" />
    ${beamMarkup}
  `;
}

export function renderRingSeats(
  container,
  state,
  {
    myUid,
    isLobby = false,
    activePenaltyUid = null,
    activePenaltyLabel = "",
    decidingUid = null,
  }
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
      const isDeciding = !isPenalized && decidingUid === p.uid;
      const showPsychoBtn = !isLobby && isPsycho && myUid !== p.uid;

      const classes = [
        "ring-seat",
        isTurn ? "is-turn" : "",
        isSelf ? "is-self" : "",
        p.inToilet ? "in-toilet" : "",
        !p.online ? "is-offline" : "",
        isPenalized ? "is-penalized" : "",
        isDeciding ? "is-deciding" : "",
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

      let topChip = "";
      if (isPenalized) {
        topChip = `<span class="penalty-chip">🍺 喝${escapeHtml(activePenaltyLabel || "一杯")}!</span>`;
      } else if (isDeciding) {
        topChip = `<span class="decide-chip">⚡ 裁定中...</span>`;
      } else if (isTurn) {
        topChip = `<span class="turn-chip">🎲 轮到TA</span>`;
      }

      const shockwave = isPenalized
        ? `<span class="penalty-shockwave" aria-hidden="true"></span>`
        : isDeciding
        ? `<span class="decide-radar" aria-hidden="true"></span>`
        : "";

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
          ${topChip}
          <button
            class="seat-avatar-btn"
            type="button"
            data-avatar-uid="${escapeHtml(p.uid)}"
            aria-label="${escapeHtml(p.name)}"
          >
            ${shockwave}
            <span class="seat-num">#${idx + 1}</span>
            ${renderAvatarSVG(p.avatarId, {
              sleepy: p.inToilet,
              dizzy: isPenalized || isPsycho,
              excited: isTurn || isDeciding,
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
