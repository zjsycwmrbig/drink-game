/**
 * Drink Game (扑克酒局环) — Main Mobile-First Host/Guest Controller
 */

import { RepoStorage, resolveRepoId } from "./lib/repo-storage.js";
import { LanPeer } from "./lib/lan-webrtc.js";
import {
  CARD_RULES,
  INTERACTIONS,
  K_AMOUNT_PRESETS,
  RANKS,
  SAN_YUAN_PRESETS,
} from "./game/cards.js";
import {
  AVATARS,
  AVATAR_PACKS,
  getAvatarById,
  renderAvatarSVG,
  renderPlayingCardHTML,
} from "./game/avatars.js";
import { DrinkGameEngine } from "./game/engine.js";
import {
  launchProjectileFX,
  renderOrbitOverlay,
  renderRingSeats,
} from "./ui/ring-view.js";
import { SoundFX } from "./ui/sfx.js";

const SCHEMA_VERSION = 1;
const MAX_PLAYERS = 12;
const INTERACT_COOLDOWN_MS = 1000;

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function makeUid() {
  return `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

const el = {
  screenLobby: document.getElementById("screen-lobby"),
  screenGame: document.getElementById("screen-game"),
  btnLobbyRules: document.getElementById("btn-lobby-rules"),
  btnLobbySound: document.getElementById("btn-lobby-sound"),
  myNameInput: document.getElementById("my-name-input"),
  avatarPackTabs: document.getElementById("avatar-pack-tabs"),
  avatarPicker: document.getElementById("avatar-picker"),
  lobbyLanBadge: document.getElementById("lobby-lan-badge"),
  lobbyTransportPill: document.getElementById("lobby-transport-pill"),
  lobbyRttPill: document.getElementById("lobby-rtt-pill"),
  lobbyRoomActions: document.getElementById("lobby-room-actions"),
  lobbyRoomActive: document.getElementById("lobby-room-active"),
  lobbyRoomCode: document.getElementById("lobby-room-code"),
  btnCreateRoom: document.getElementById("btn-create-room"),
  roomCodeInput: document.getElementById("room-code-input"),
  btnJoinRoom: document.getElementById("btn-join-room"),
  advancedNetDetails: document.getElementById("advanced-net-details"),
  customWssInput: document.getElementById("custom-wss-input"),
  forceRelayCheckbox: document.getElementById("force-relay-checkbox"),
  btnShareLink: document.getElementById("btn-share-link"),
  btnCopyCode: document.getElementById("btn-copy-code"),
  btnLeaveRoom: document.getElementById("btn-leave-room"),
  lobbyOrderHint: document.getElementById("lobby-order-hint"),
  lobbyDiagBar: document.getElementById("lobby-diag-bar"),
  lobbyRingCard: document.getElementById("lobby-ring-card"),
  lobbyCount: document.getElementById("lobby-count"),
  btnAddVirtual: document.getElementById("btn-add-virtual"),
  lobbyRingSeats: document.getElementById("lobby-ring-seats"),
  lobbyOrbitSvg: document.getElementById("lobby-orbit-svg"),
  lobbyMemberList: document.getElementById("lobby-member-list"),
  btnStartGame: document.getElementById("btn-start-game"),
  guestWaitHint: document.getElementById("guest-wait-hint"),

  gameCodePill: document.getElementById("game-code-pill"),
  gameTransportPill: document.getElementById("game-transport-pill"),
  gameRttPill: document.getElementById("game-rtt-pill"),
  gameRound: document.getElementById("game-round"),
  gameRemaining: document.getElementById("game-remaining"),
  btnGameShare: document.getElementById("btn-game-share"),
  btnGameStats: document.getElementById("btn-game-stats"),
  btnGameRules: document.getElementById("btn-game-rules"),
  btnGameSound: document.getElementById("btn-game-sound"),
  btnBackLobby: document.getElementById("btn-back-lobby"),

  statusLady: document.getElementById("status-lady"),
  statusPsycho: document.getElementById("status-psycho"),
  statusKingAmt: document.getElementById("status-king-amt"),
  verdictBar: document.getElementById("verdict-bar"),
  verdictAvatar: document.getElementById("verdict-avatar"),
  verdictTitle: document.getElementById("verdict-title"),
  verdictSub: document.getElementById("verdict-sub"),
  verdictTimer: document.getElementById("verdict-timer"),
  minigameBanner: document.getElementById("minigame-banner"),
  minigameTitle: document.getElementById("minigame-title"),
  minigameDetail: document.getElementById("minigame-detail"),
  btnMinigameFinish: document.getElementById("btn-minigame-finish"),
  noseBanner: document.getElementById("nose-banner"),
  noseDetail: document.getElementById("nose-detail"),
  btnNoseAction: document.getElementById("btn-nose-action"),

  gameArena: document.getElementById("game-arena"),
  gameOrbitSvg: document.getElementById("game-orbit-svg"),
  gameRingSeats: document.getElementById("game-ring-seats"),
  turnPill: document.getElementById("turn-pill"),
  centerCardSlot: document.getElementById("center-card-slot"),
  centerRuleCaption: document.getElementById("center-rule-caption"),
  centerActions: document.getElementById("center-actions"),
  fxLayer: document.getElementById("fx-layer"),

  logTicker: document.getElementById("log-ticker"),
  tickerIcon: document.getElementById("ticker-icon"),
  tickerText: document.getElementById("ticker-text"),

  ladyPromptBar: document.getElementById("lady-prompt-bar"),
  ladyPromptText: document.getElementById("lady-prompt-text"),
  btnLadyDrank: document.getElementById("btn-lady-drank"),
  btnLadySkip: document.getElementById("btn-lady-skip"),

  toiletReturnBar: document.getElementById("toilet-return-bar"),
  btnReturnToilet: document.getElementById("btn-return-toilet"),
  handCardsRow: document.getElementById("hand-cards-row"),
  handBtn4: document.getElementById("hand-btn-4"),
  handBtn5: document.getElementById("hand-btn-5"),
  handBtn8: document.getElementById("hand-btn-8"),
  handCount4: document.getElementById("hand-count-4"),
  handCount5: document.getElementById("hand-count-5"),
  handCount8: document.getElementById("hand-count-8"),

  sheetBackdrop: document.getElementById("sheet-backdrop"),
  sheetTitle: document.getElementById("sheet-title"),
  sheetClose: document.getElementById("sheet-close"),
  sheetBody: document.getElementById("sheet-body"),
  spotlightOverlay: document.getElementById("spotlight-overlay"),
  spotlightContent: document.getElementById("spotlight-content"),
  spotlightActions: document.getElementById("spotlight-actions"),
  btnSpotlightMinimize: document.getElementById("btn-spotlight-minimize"),
  toast: document.getElementById("toast"),
};

const sfx = new SoundFX();

let repoId = "zjsycwmrbig/drink-game";
let storage = null;
let peer = null;
let engine = null; // non-null only on Host

let profile = {
  uid: makeUid(),
  name: "派对玩家",
  avatarId: "z_dragon",
};

let netConfig = {
  customWss: "",
  forceRelay: false,
};

let activeAvatarPack = "zodiac";
let role = "none"; // "none" | "host" | "guest"
let roomCode = "";
let lanStatus = "idle"; // "idle" | "connecting" | "waiting" | "connected"
let lanTransport = "none";
let lanRttMs = null;
let lanDiagNote = "";
let viewState = null; // Public/viewer-scoped state rendered on UI
let activeLadyPrompt = null; // { penaltyId, ladyUid, victimName, amountLabel, cups }
let lastInteractTs = 0;
let toastTimer = null;
let lastRenderedCardId = null;
let lastAppliedRev = 0;
let actionLockUntil = 0;
let verdictTickTimer = null;
let currentStageKey = "";
let dismissedStageKey = "";
let dragState = null;

function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove("show"), 2600);
}

function vibrate(pattern) {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore
    }
  }
}

function saveProfile() {
  if (!storage) return;
  storage.save(profile, "profile");
}

function saveNetConfig() {
  if (!storage) return;
  storage.save(netConfig, "netConfig");
}

function loadProfile() {
  if (!storage) return;
  const saved = storage.load("profile");
  if (saved && typeof saved === "object") {
    if (saved.uid) profile.uid = saved.uid;
    if (saved.name) profile.name = saved.name;
    if (saved.avatarId) profile.avatarId = saved.avatarId;
  } else {
    profile.avatarId = AVATARS[Math.floor(Math.random() * 12)].id;
    saveProfile();
  }
  activeAvatarPack = getAvatarById(profile.avatarId).pack || "zodiac";

  const savedNet = storage.load("netConfig");
  if (savedNet && typeof savedNet === "object") {
    netConfig.customWss = typeof savedNet.customWss === "string" ? savedNet.customWss : "";
    netConfig.forceRelay = Boolean(savedNet.forceRelay);
  }
}

function buildShareUrl() {
  const url = new URL(location.href);
  url.search = "";
  url.hash = "";
  if (roomCode) url.searchParams.set("room", roomCode);
  if (netConfig.customWss.trim()) {
    url.searchParams.set("wss", netConfig.customWss.trim());
  }
  if (netConfig.forceRelay) {
    url.searchParams.set("relay", "1");
  }
  return url.toString();
}

async function copyShareLink() {
  if (!roomCode) return;
  const shareUrl = buildShareUrl();
  try {
    await navigator.clipboard.writeText(shareUrl);
    showToast("🔗 邀请链接已复制！好友点击即可直接进房");
  } catch {
    showToast(`链接：${shareUrl}`);
  }
}

function minimizeStageOverlay() {
  if (currentStageKey) dismissedStageKey = currentStageKey;
  el.spotlightOverlay.classList.add("hidden");
}

function reopenStageOverlay() {
  if (!currentStageKey) return;
  dismissedStageKey = "";
  render();
}

// ==================== HOST SYNC & ACTION DISPATCH ====================

function syncAllFromHost() {
  if (role !== "host" || !engine) return;
  engine.bumpRev();
  viewState = engine.getStateForViewer(profile.uid);
  lastAppliedRev = viewState.rev || 0;
  if (peer) {
    for (const p of engine.state.players) {
      if (!p.isHost && !p.isVirtual && p.peerId) {
        peer.sendTo(p.peerId, {
          type: "state-sync",
          state: engine.getStateForViewer(p.uid),
        });
      }
    }
  }
  render();
}

function broadcastFxFromHost(fx) {
  if (!fx) return;
  handleFxEvent(fx);
  if (role === "host" && peer) {
    peer.broadcast({ type: "fx-event", fx });
  }
}

function deliverLadyPromptFromHost(ladyPrompt) {
  if (!ladyPrompt || !engine) return;
  const lady = engine.getPlayer(ladyPrompt.ladyUid);
  if (!lady) return;
  // Show locally if Host IS Lady or Lady is a virtual member controlled by Host
  if (lady.uid === profile.uid || lady.isVirtual) {
    activeLadyPrompt = ladyPrompt;
    render();
  } else if (lady.peerId && peer) {
    peer.sendTo(lady.peerId, { type: "lady-prompt", prompt: ladyPrompt });
  }
}

const NON_LOCKED_ACTIONS = new Set(["interact", "update-profile"]);

function executeAction(action) {
  if (!action || !action.kind) return;
  // Prevent accidental double-taps during network lag (eliminates stale phase errors)
  if (!NON_LOCKED_ACTIONS.has(action.kind)) {
    const now = Date.now();
    if (now < actionLockUntil) {
      return;
    }
    actionLockUntil = now + (role === "guest" ? 900 : 280);
  }
  const enriched = {
    ...action,
    actionId: `act_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
  };
  if (role === "host" && engine) {
    processHostAction(profile.uid, enriched);
  } else if (role === "guest" && peer) {
    peer.send({ type: "action", uid: profile.uid, action: enriched });
  }
}

function processHostAction(senderUid, action) {
  if (!engine || !action || !action.kind) return;
  if (engine.isDuplicateAction(action.actionId)) return;
  let res = { ok: false, error: "未知指令" };

  switch (action.kind) {
    case "update-profile":
      res = engine.updateProfile(senderUid, action.targetUid || senderUid, {
        name: action.name,
        avatarId: action.avatarId,
      });
      break;
    case "add-virtual":
      res = engine.addVirtualPlayer(senderUid);
      break;
    case "remove-player":
      res = engine.removePlayer(senderUid, action.targetUid);
      break;
    case "move-seat":
      res = engine.movePlayerSeat(senderUid, action.targetUid, action.delta);
      break;
    case "reorder-seat":
      res = engine.reorderPlayerSeat(senderUid, action.fromIndex, action.toIndex);
      break;
    case "start-game":
      res = engine.startGame(senderUid);
      break;
    case "reshuffle":
      res = engine.reshuffleNextDeck(senderUid);
      break;
    case "return-lobby":
      res = engine.returnToLobby(senderUid);
      activeLadyPrompt = null;
      break;
    case "draw-card":
      res = engine.drawCard(senderUid);
      break;
    case "ack-card":
      res = engine.acknowledgeCard(senderUid);
      break;
    case "pick-a":
      res = engine.pickTargetForA(senderUid, action.targetUid);
      break;
    case "start-minigame":
      res = engine.startMinigame(senderUid, {
        topic: action.topic,
        startNum: action.startNum,
      });
      break;
    case "finish-minigame":
      res = engine.finishMinigameLoser(senderUid, action.loserUid);
      break;
    case "choose-k-amount":
      res = engine.chooseNextKingAmount(senderUid, action.amount || {});
      break;
    case "resolve-penalty":
      res = engine.resolvePenalty(senderUid, {
        penaltyId: action.penaltyId,
        useFour: Boolean(action.useFour),
      });
      break;
    case "play-5":
      res = engine.playNoseTouch(senderUid, action.ownerUid || senderUid);
      break;
    case "pick-5-loser":
      res = engine.pickNoseTouchLoser(senderUid, action.loserUid);
      break;
    case "play-8":
      res = engine.useToiletCard(senderUid, action.ownerUid || senderUid);
      break;
    case "return-toilet":
      res = engine.returnFromToilet(senderUid, action.ownerUid || senderUid);
      break;
    case "lady-respond":
      res = engine.respondLadyAccompany(senderUid, {
        ladyUid: action.ladyUid || senderUid,
        drank: Boolean(action.drank),
        cups: action.cups,
        victimName: action.victimName,
      });
      break;
    case "psycho-talk":
      res = engine.reportPsychoTalk(senderUid, action.victimUid || senderUid);
      break;
    case "interact": {
      const fromP = engine.getPlayer(action.fromUid || senderUid);
      const toP = engine.getPlayer(action.toUid);
      const item = INTERACTIONS.find((i) => i.id === action.item);
      if (fromP && toP && item && fromP.uid !== toP.uid) {
        const text = `${fromP.name} ${item.verb.replace("{to}", toP.name)}`;
        broadcastFxFromHost({
          kind: "interact",
          fromUid: fromP.uid,
          toUid: toP.uid,
          item: item.id,
          text,
        });
        return;
      }
      return;
    }
    default:
      break;
  }

  if (!res.ok) {
    if (senderUid === profile.uid) {
      showToast(res.error || "操作无效");
    } else {
      const p = engine.getPlayer(senderUid);
      if (p?.peerId && peer) {
        peer.sendTo(p.peerId, { type: "toast", text: res.error || "操作无效" });
      }
    }
    return;
  }

  syncAllFromHost();
  if (res.fx) broadcastFxFromHost(res.fx);
  if (res.ladyPrompt) deliverLadyPromptFromHost(res.ladyPrompt);
}

function handleFxEvent(fx) {
  if (!fx) return;
  if (fx.kind === "card-draw") {
    sfx.cardFlip();
  } else if (fx.kind === "penalty-alert") {
    sfx.penalty();
    if (fx.targetUid === profile.uid) vibrate([140, 60, 140, 60, 180]);
  } else if (fx.kind === "dodge-four") {
    sfx.dodge();
    const victim = viewState?.players?.find((p) => p.uid === fx.targetUid);
    showToast(`🛡️ ${victim?.name || "玩家"} 打出免喝牌 (4)，成功逃过一劫！`);
  } else if (fx.kind === "nose-alarm") {
    sfx.alarm();
    vibrate([150, 80, 150, 80, 220]);
  } else if (fx.kind === "psycho-caught") {
    sfx.psycho();
    if (fx.toUid === profile.uid) {
      vibrate([100, 50, 100]);
      showToast(`🤪 战果喜人！${fx.victimName} 没忍住和你说话，自罚一杯！`);
    } else {
      showToast(`🤪 ${fx.victimName} 和精神病 ${fx.psychoName} 说话了，自罚一杯！`);
    }
  } else if (fx.kind === "interact") {
    sfx.interact(fx.item);
    if (!el.screenGame.classList.contains("hidden")) {
      launchProjectileFX(el.gameArena, el.fxLayer, fx.fromUid, fx.toUid, fx.item);
    }
    showToast(fx.text);
  }
}

// ==================== NETWORKING (LanPeer) ====================

function cleanupConnection() {
  if (peer) {
    peer.close();
    peer = null;
  }
  engine = null;
  role = "none";
  roomCode = "";
  lanStatus = "idle";
  lanTransport = "none";
  lanRttMs = null;
  lanDiagNote = "";
  viewState = null;
  activeLadyPrompt = null;
  lastAppliedRev = 0;
  actionLockUntil = 0;
  currentStageKey = "";
  dismissedStageKey = "";
  document.body.classList.remove("self-penalized");
  el.spotlightOverlay.classList.add("hidden");
  closeSheet();
}

function setupLanPeer(targetRole) {
  cleanupConnection();
  role = targetRole;
  lanStatus = "connecting";

  peer = new LanPeer({
    repoId,
    maxPlayers: MAX_PLAYERS,
    maxCodeLength: 4,
    brokerUrl: netConfig.customWss.trim() || undefined,
    forceRelay: netConfig.forceRelay,
    onDiagnostics: (info) => {
      lanTransport = info.transport || "none";
      lanRttMs = info.rttMs ?? null;
      if (info.note) lanDiagNote = info.note;
      render();
    },
    onPeerJoin: (peerId) => {
      if (role === "host" && engine) {
        // Wait for guest hello message with uid/name/avatar
        peer.sendTo(peerId, { type: "request-hello" });
      }
    },
    onPeerLeave: (peerId) => {
      if (role === "host" && engine) {
        engine.markPeerOffline(peerId);
        syncAllFromHost();
      }
    },
    onStatus: (st) => {
      if (st === "connecting" || st === "waiting") {
        lanStatus = st;
      } else if (st === "connected") {
        lanStatus = "connected";
        if (role === "guest") {
          peer.send({
            type: "hello",
            uid: profile.uid,
            name: profile.name,
            avatarId: profile.avatarId,
          });
        }
      } else if (st === "room-full") {
        showToast(`房间已满（最多 ${MAX_PLAYERS} 人）`);
        cleanupConnection();
      } else if (st === "timeout") {
        showToast("未找到该 4 位房间码的房主，请核对后重试");
        cleanupConnection();
      } else if (st === "disconnected") {
        if (role === "guest") {
          showToast("与房主断开连接，可重新输入 4 位房间码恢复原座位");
          lanStatus = "idle";
        }
      }
      render();
    },
    onMessage: (msg, fromPeerId) => {
      if (!msg || typeof msg !== "object") return;
      if (role === "host" && engine) {
        if (msg.type === "hello") {
          const joined = engine.upsertGuest({
            uid: msg.uid,
            peerId: fromPeerId,
            name: msg.name,
            avatarId: msg.avatarId,
          });
          if (!joined.ok) {
            peer.sendTo(fromPeerId, { type: "join-rejected", error: joined.error });
            return;
          }
          syncAllFromHost();
        } else if (msg.type === "action") {
          const p = engine.getPlayerByPeerId(fromPeerId);
          if (p) processHostAction(p.uid, msg.action);
        }
        return;
      }

      // Guest side
      if (msg.type === "request-hello") {
        peer?.send({
          type: "hello",
          uid: profile.uid,
          name: profile.name,
          avatarId: profile.avatarId,
        });
      } else if (msg.type === "join-rejected") {
        showToast(msg.error || "无法加入该房间");
        cleanupConnection();
        render();
      } else if (msg.type === "state-sync" && msg.state) {
        const incomingRev = Number(msg.state.rev) || 0;
        if (incomingRev && incomingRev < lastAppliedRev) {
          return; // Ignore out-of-order stale snapshot during lag
        }
        lastAppliedRev = incomingRev;
        actionLockUntil = 0; // Release pending action lock immediately on fresh state
        viewState = msg.state;
        render();
      } else if (msg.type === "fx-event" && msg.fx) {
        handleFxEvent(msg.fx);
      } else if (msg.type === "lady-prompt" && msg.prompt) {
        activeLadyPrompt = msg.prompt;
        vibrate([80, 40, 80]);
        render();
      } else if (msg.type === "toast" && msg.text) {
        showToast(msg.text);
      }
    },
  });
}

// ==================== BOTTOM SHEETS / MODALS ====================

function openSheet(title, htmlContent, onBind = null) {
  el.sheetTitle.textContent = title;
  el.sheetBody.innerHTML = htmlContent;
  el.sheetBackdrop.classList.remove("hidden");
  if (onBind) onBind(el.sheetBody);
}

function closeSheet() {
  el.sheetBackdrop.classList.add("hidden");
  el.sheetBody.innerHTML = "";
}

function openTargetPickerSheet({ title, subtitle, onSelect }) {
  if (!viewState) return;
  const active = viewState.players.filter((p) => !p.inToilet);
  const cards = active
    .map(
      (p) => `
      <button class="choice-card" type="button" data-pick-uid="${escapeHtml(p.uid)}">
        ${renderAvatarSVG(p.avatarId)}
        <span>#${viewState.players.indexOf(p) + 1} ${escapeHtml(p.name)}</span>
      </button>
    `
    )
    .join("");

  openSheet(
    title,
    `
      <p class="sub-hint">${escapeHtml(subtitle)}</p>
      <div class="choice-grid">${cards}</div>
    `,
    (body) => {
      body.addEventListener("click", (ev) => {
        const btn = ev.target.closest("button[data-pick-uid]");
        if (!btn) return;
        const uid = btn.dataset.pickUid;
        closeSheet();
        onSelect(uid);
      });
    }
  );
}

function openMinigameSetupSheet() {
  const mg = viewState?.activeMinigame;
  if (!mg) return;

  if (mg.type === "SAN_YUAN") {
    const chips = SAN_YUAN_PRESETS.map(
      (t) => `<button class="preset-chip" type="button" data-topic="${escapeHtml(t)}">${escapeHtml(t)}</button>`
    ).join("");
    openSheet(
      "🌳 设定「逛三园」主题",
      `
        <p class="sub-hint">点选快捷主题或自定义输入，确认后全员进入逛三园状态！</p>
        <div class="chip-wrap">${chips}</div>
        <div class="join-row">
          <input id="custom-topic-input" class="text-input" type="text" maxlength="20" placeholder="或输入自定义主题，如：游戏名..." />
          <button id="btn-submit-topic" class="btn btn-accent" type="button">开始</button>
        </div>
      `,
      (body) => {
        body.addEventListener("click", (ev) => {
          const chip = ev.target.closest("button[data-topic]");
          if (chip) {
            closeSheet();
            executeAction({ kind: "start-minigame", topic: chip.dataset.topic });
          }
        });
        body.querySelector("#btn-submit-topic").addEventListener("click", () => {
          const val = body.querySelector("#custom-topic-input").value.trim();
          if (!val) return showToast("请输入一个主题");
          closeSheet();
          executeAction({ kind: "start-minigame", topic: val });
        });
      }
    );
    return;
  }

  // SEVEN
  openSheet(
    "👏 设定「逢七过」起始数字",
    `
      <p class="sub-hint">从选定数字开始轮流报数，遇到 7 的倍数或含 7 的数字必须拍手！</p>
      <div class="chip-wrap">
        <button class="preset-chip" type="button" data-num="1">从 1 开始</button>
        <button class="preset-chip" type="button" data-num="3">从 3 开始</button>
        <button class="preset-chip" type="button" data-num="5">从 5 开始</button>
        <button class="preset-chip" type="button" data-num="10">从 10 开始</button>
        <button class="preset-chip" type="button" data-num="rand">🎲 随机 1–20</button>
      </div>
      <div class="join-row">
        <input id="custom-num-input" class="text-input" type="number" min="1" max="999" value="1" placeholder="自定义起始数字" />
        <button id="btn-submit-num" class="btn btn-accent" type="button">开始</button>
      </div>
    `,
    (body) => {
      body.addEventListener("click", (ev) => {
        const chip = ev.target.closest("button[data-num]");
        if (chip) {
          const raw = chip.dataset.num;
          const num = raw === "rand" ? Math.floor(Math.random() * 20) + 1 : Number(raw);
          closeSheet();
          executeAction({ kind: "start-minigame", startNum: num });
        }
      });
      body.querySelector("#btn-submit-num").addEventListener("click", () => {
        const num = Math.max(1, Number(body.querySelector("#custom-num-input").value) || 1);
        closeSheet();
        executeAction({ kind: "start-minigame", startNum: num });
      });
    }
  );
}

function openKingAmountSheet() {
  const curAmt = viewState?.statuses?.nextKingAmount?.label || "半杯";
  const presets = K_AMOUNT_PRESETS.map(
    (p) =>
      `<button class="preset-chip" type="button" data-k-key="${p.key}">${escapeHtml(p.label)}</button>`
  ).join("");

  openSheet(
    "👑 国王牌 K · 指定下张 K 酒量",
    `
      <p class="sub-hint">你本轮需喝下当前国王酒量【<strong>${escapeHtml(curAmt)}</strong>】，同时请为<strong>下一位抽到 K 的人</strong>定酒量：</p>
      <div class="chip-wrap">${presets}</div>
      <div class="join-row">
        <input id="custom-k-label" class="text-input" type="text" maxlength="10" placeholder="自定义，如：一口闷 / 3/4杯" />
        <button id="btn-submit-k" class="btn btn-accent" type="button">确定</button>
      </div>
    `,
    (body) => {
      body.addEventListener("click", (ev) => {
        const btn = ev.target.closest("button[data-k-key]");
        if (btn) {
          closeSheet();
          executeAction({ kind: "choose-k-amount", amount: { key: btn.dataset.kKey } });
        }
      });
      body.querySelector("#btn-submit-k").addEventListener("click", () => {
        const label = body.querySelector("#custom-k-label").value.trim();
        if (!label) return showToast("请输入酒量描述");
        closeSheet();
        executeAction({ kind: "choose-k-amount", amount: { key: "custom", label, cups: 1 } });
      });
    }
  );
}

function openAvatarInteractionSheet(targetUid) {
  if (!viewState) return;
  const target = viewState.players.find((p) => p.uid === targetUid);
  if (!target) return;

  const isSelf = target.uid === profile.uid;
  const isHost = role === "host";
  const isBotManaged = isHost && target.isVirtual;

  const interactSection = !isSelf
    ? `
      <p class="sub-hint">点击道具向 <strong>${escapeHtml(target.name)}</strong> 发起互动（全员可见动画）：</p>
      <div class="interact-grid">
        ${INTERACTIONS.map(
          (item) => `
          <button class="interact-btn" type="button" data-interact="${item.id}">
            <span>${item.emoji}</span>
            <span>${item.label}</span>
          </button>`
        ).join("")}
      </div>
    `
    : `<p class="sub-hint">这是你自己（#${viewState.players.indexOf(target) + 1} 号位），累计饮酒 <strong>${target.stats.drinks}</strong> 杯。</p>`;

  let botSection = "";
  if (isBotManaged && viewState.phase !== "LOBBY") {
    const h = target.hand || { freeDrink: 0, noseTouch: 0, toilet: 0 };
    const isPsychoOnBoard = Boolean(viewState.statuses.psychoUid && viewState.statuses.psychoUid !== target.uid);
    botSection = `
      <div style="border-top: 1px dashed rgba(255,255,255,0.15); padding-top: 10px;">
        <p class="sub-hint" style="margin-bottom:6px;">🤖 房主代操作虚拟成员【${escapeHtml(target.name)}】：</p>
        <div class="chip-wrap">
          ${h.noseTouch > 0 && !target.inToilet ? `<button class="btn btn-accent btn-sm" type="button" data-bot-op="play-5">发动 5 捂鼻子 (${h.noseTouch})</button>` : ""}
          ${h.toilet > 0 && !target.inToilet ? `<button class="btn btn-secondary btn-sm" type="button" data-bot-op="play-8">打出 8 上厕所 (${h.toilet})</button>` : ""}
          ${target.inToilet ? `<button class="btn btn-primary btn-sm" type="button" data-bot-op="return-toilet">🚶 让 TA 上完厕所归环</button>` : ""}
          ${isPsychoOnBoard ? `<button class="btn btn-ghost btn-sm" type="button" data-bot-op="psycho-talk">🗣️ 模拟 TA 和精神病说话</button>` : ""}
        </div>
        <p class="sub-hint" style="margin-top:6px;">虚拟手牌：🛡️4免喝 ×${h.freeDrink} · 👃5捂鼻子 ×${h.noseTouch} · 🚽8上厕所 ×${h.toilet}</p>
      </div>
    `;
  }

  openSheet(
    `#${viewState.players.indexOf(target) + 1} ${target.name}`,
    `${interactSection}${botSection}`,
    (body) => {
      body.addEventListener("click", (ev) => {
        const ib = ev.target.closest("button[data-interact]");
        if (ib) {
          const now = Date.now();
          if (now - lastInteractTs < INTERACT_COOLDOWN_MS) {
            showToast("慢一点，道具冷却中~");
            return;
          }
          lastInteractTs = now;
          closeSheet();
          executeAction({
            kind: "interact",
            fromUid: profile.uid,
            toUid: target.uid,
            item: ib.dataset.interact,
          });
          return;
        }

        const bb = ev.target.closest("button[data-bot-op]");
        if (bb) {
          const op = bb.dataset.botOp;
          closeSheet();
          if (op === "play-5") executeAction({ kind: "play-5", ownerUid: target.uid });
          if (op === "play-8") executeAction({ kind: "play-8", ownerUid: target.uid });
          if (op === "return-toilet") executeAction({ kind: "return-toilet", ownerUid: target.uid });
          if (op === "psycho-talk") executeAction({ kind: "psycho-talk", victimUid: target.uid });
        }
      });
    }
  );
}

function openRulesSheet() {
  const rows = RANKS.map((r) => {
    const rule = CARD_RULES[r];
    return `
      <div class="rule-row">
        <span class="rule-rank">${r}</span>
        <div>
          <strong>${rule.title}</strong> <span class="pill pill-idle">${rule.badge}</span>
          <div class="sub-hint">${rule.desc}</div>
        </div>
      </div>
    `;
  }).join("");
  openSheet("📖 52 张扑克玩法速查", `<div class="rules-table">${rows}</div>`);
}

function openLogsSheet() {
  const logs = viewState?.logs || [];
  const items = logs.length
    ? logs
        .map((l) => `<li class="log-item">${escapeHtml(l.icon)} ${escapeHtml(l.text)}</li>`)
        .join("")
    : `<li class="log-item">暂无酒局记录</li>`;
  openSheet("📜 实时酒局战报流水", `<ul class="log-list">${items}</ul>`);
}

function openLeaderboardSheet() {
  if (!viewState) return;
  const sorted = [...viewState.players].sort((a, b) => b.stats.drinks - a.stats.drinks);
  const rows = sorted
    .map(
      (p, i) => `
      <div class="stats-row">
        <div class="stats-left">
          <strong>${i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}</strong>
          ${renderAvatarSVG(p.avatarId)}
          <div>
            <strong>${escapeHtml(p.name)}</strong>
            <div class="stats-meta">受罚 ${p.stats.penalties} · 陪喝 ${p.stats.ladyAccompany} · 精神病坑 ${p.stats.psychoTrapped} · 免喝 ${p.stats.dodgedByFour}</div>
          </div>
        </div>
        <strong style="color:var(--gold)">🍺 ${p.stats.drinks} 杯</strong>
      </div>
    `
    )
    .join("");

  openSheet(
    "🏆 本场酒局战绩榜",
    `
      ${rows}
      <button id="btn-export-report" class="btn btn-ghost btn-full" type="button">导出本场战报 JSON</button>
    `,
    (body) => {
      body.querySelector("#btn-export-report").addEventListener("click", () => {
        const blob = new Blob(
          [
            storage.exportJSON({
              exportedAt: new Date().toISOString(),
              round: viewState.round,
              deckNumber: viewState.deckNumber,
              players: viewState.players.map((p) => ({ name: p.name, stats: p.stats })),
              logs: viewState.logs,
            }),
          ],
          { type: "application/json" }
        );
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `drink-game-report-r${viewState.round}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
        showToast("酒局战报已导出");
      });
    }
  );
}

// ==================== RENDERING ====================

function renderAvatarPicker() {
  el.avatarPackTabs.innerHTML = AVATAR_PACKS.map(
    (pk) => `
      <button
        class="pack-tab ${pk.id === activeAvatarPack ? "active" : ""}"
        type="button"
        data-pack-id="${pk.id}"
      >${pk.label}</button>
    `
  ).join("");

  const list = AVATARS.filter((a) => a.pack === activeAvatarPack);
  el.avatarPicker.innerHTML = list
    .map(
      (a) => `
      <button
        class="avatar-opt ${a.id === profile.avatarId ? "selected" : ""}"
        type="button"
        data-avatar-pick="${a.id}"
      >
        ${renderAvatarSVG(a.id)}
        <span>${a.label}</span>
      </button>
    `
    )
    .join("");
}

function renderLobby() {
  el.screenLobby.classList.remove("hidden");
  el.screenGame.classList.add("hidden");

  if (document.activeElement !== el.myNameInput) {
    el.myNameInput.value = profile.name;
  }
  if (document.activeElement !== el.customWssInput) {
    el.customWssInput.value = netConfig.customWss;
  }
  el.forceRelayCheckbox.checked = netConfig.forceRelay;
  renderAvatarPicker();

  const statusText = {
    idle: "未进房",
    connecting: "连接中...",
    waiting: role === "host" ? "房间已开启" : "探测房主中...",
    connected: "已联机",
  }[lanStatus];

  el.lobbyLanBadge.textContent = statusText;
  el.lobbyLanBadge.className = `pill ${
    lanStatus === "connected" || (role === "host" && lanStatus === "waiting")
      ? "pill-ok"
      : lanStatus === "connecting" || lanStatus === "waiting"
      ? "pill-wait"
      : "pill-idle"
  }`;

  const showTrans = lanTransport !== "none";
  el.lobbyTransportPill.classList.toggle("hidden", !showTrans);
  if (showTrans) {
    el.lobbyTransportPill.textContent = lanTransport === "webrtc" ? "⚡ P2P" : "☁️ 中继";
  }
  el.lobbyRttPill.classList.toggle("hidden", typeof lanRttMs !== "number");
  if (typeof lanRttMs === "number") el.lobbyRttPill.textContent = `${lanRttMs}ms`;

  el.lobbyDiagBar.classList.toggle("hidden", !lanDiagNote);
  el.lobbyDiagBar.textContent = lanDiagNote;

  const inRoom = role !== "none" && Boolean(viewState);
  el.lobbyRoomActions.classList.toggle("hidden", inRoom);
  el.lobbyRoomActive.classList.toggle("hidden", !inRoom);
  el.lobbyRingCard.classList.toggle("hidden", !inRoom);

  if (!inRoom || !viewState) return;

  el.lobbyRoomCode.textContent = roomCode || "----";
  el.lobbyCount.textContent = String(viewState.players.length);

  const isHost = role === "host";
  el.btnAddVirtual.classList.toggle("hidden", !isHost);
  el.btnStartGame.classList.toggle("hidden", !isHost);
  el.btnStartGame.disabled = viewState.players.length < 2;
  el.guestWaitHint.classList.toggle("hidden", isHost);
  el.lobbyOrderHint.textContent = isHost
    ? "你是房主：可按住左侧 ☰ 上下拖动排序（或点 ↑↓），将 #1 → #N 顺时针环座与现实座位对齐。"
    : "仅房主可拖动调整环座顺序；等待房主确认座次并开局。";

  renderOrbitOverlay(el.lobbyOrbitSvg, viewState, { isLobby: true });
  renderRingSeats(el.lobbyRingSeats, viewState, {
    myUid: profile.uid,
    isLobby: true,
  });

  el.lobbyMemberList.innerHTML = viewState.players
    .map((p, idx) => {
      const canEditName = isHost || p.uid === profile.uid;
      const tags = `${p.isHost ? "👑" : ""}${p.isVirtual ? "🤖" : ""}${!p.online ? " (离线)" : ""}`;
      const dragHandle = isHost
        ? `<button class="drag-handle" type="button" data-drag-idx="${idx}" title="按住上下拖动排序" aria-label="拖动排序">☰</button>`
        : "";
      const hostCtrls = isHost
        ? `
          <div class="member-controls">
            <button class="mini-ctrl-btn" type="button" data-move-uid="${escapeHtml(p.uid)}" data-delta="-1" title="座次前移">↑</button>
            <button class="mini-ctrl-btn" type="button" data-move-uid="${escapeHtml(p.uid)}" data-delta="1" title="座次后移">↓</button>
            ${
              !p.isHost
                ? `<button class="mini-ctrl-btn" type="button" data-remove-uid="${escapeHtml(p.uid)}" title="移除">✕</button>`
                : ""
            }
          </div>
        `
        : "";
      return `
        <li class="member-item" data-member-idx="${idx}">
          ${dragHandle}
          <span class="member-seat-no">#${idx + 1}</span>
          <div class="member-mini-avatar">${renderAvatarSVG(p.avatarId)}</div>
          <input
            class="member-name-edit"
            type="text"
            maxlength="12"
            value="${escapeHtml(p.name)}"
            data-rename-uid="${escapeHtml(p.uid)}"
            ${canEditName ? "" : "disabled"}
          />
          <span class="sub-hint">${tags}</span>
          ${hostCtrls}
        </li>
      `;
    })
    .join("");
}

function renderGameTable() {
  if (!viewState) return;
  el.screenLobby.classList.add("hidden");
  el.screenGame.classList.remove("hidden");

  const isHost = role === "host";
  const me = viewState.players.find((p) => p.uid === profile.uid) || viewState.players[0];
  const currentP = viewState.players[viewState.turnIndex] || viewState.players[0];
  const ladyP = viewState.statuses.ladyUid
    ? viewState.players.find((p) => p.uid === viewState.statuses.ladyUid)
    : null;
  const psychoP = viewState.statuses.psychoUid
    ? viewState.players.find((p) => p.uid === viewState.statuses.psychoUid)
    : null;

  // Topbar
  el.gameCodePill.textContent = `#${roomCode || "----"}`;
  el.gameTransportPill.classList.toggle("hidden", lanTransport === "none");
  if (lanTransport !== "none") {
    el.gameTransportPill.textContent = lanTransport === "webrtc" ? "⚡P2P" : "☁️中继";
  }
  el.gameRttPill.classList.toggle("hidden", typeof lanRttMs !== "number");
  if (typeof lanRttMs === "number") el.gameRttPill.textContent = `${lanRttMs}ms`;

  el.gameRound.textContent = String(viewState.round);
  el.gameRemaining.textContent = String(viewState.remainingCount);
  el.btnBackLobby.classList.toggle("hidden", !isHost);

  // Global Status Strip
  el.statusLady.textContent = ladyP ? ladyP.name : "暂无";
  el.statusLady.closest(".status-chip").classList.toggle("active", Boolean(ladyP));
  el.statusPsycho.textContent = psychoP ? psychoP.name : "暂无";
  el.statusPsycho.closest(".status-chip").classList.toggle("active", Boolean(psychoP));
  el.statusKingAmt.textContent = viewState.statuses.nextKingAmount?.label || "半杯";

  // Global Minigame Banner (3/6/9 or 7)
  const mg = viewState.activeMinigame;
  const showMgBanner = viewState.phase === "MINIGAME_ACTIVE" && Boolean(mg);
  el.minigameBanner.classList.toggle("hidden", !showMgBanner);
  if (showMgBanner) {
    const ownerP = viewState.players.find((p) => p.uid === mg.ownerUid);
    if (mg.type === "SAN_YUAN") {
      el.minigameTitle.textContent = `🌳 全员逛三园：${mg.topic}`;
      el.minigameDetail.textContent = `发起者 ${ownerP?.name || ""} · 轮流报不重复名词，卡壳者喝`;
      el.btnMinigameFinish.textContent = "选谁断掉了 🎯";
    } else {
      el.minigameTitle.textContent = `👏 全员逢七过：从 ${mg.startNum} 开始`;
      el.minigameDetail.textContent = `发起者 ${ownerP?.name || ""} · 逢 7 倍数或含 7 拍手，出错者喝`;
      el.btnMinigameFinish.textContent = "选谁出错了 🎯";
    }
    const canFinishMg = mg.ownerUid === profile.uid || isHost;
    el.btnMinigameFinish.classList.toggle("hidden", !canFinishMg);
  }

  // Async Nose-Touch Alarm Banner (5)
  const intr = viewState.activeInterrupt;
  const showNose = Boolean(intr && intr.type === "NOSE_TOUCH");
  el.noseBanner.classList.toggle("hidden", !showNose);
  if (showNose) {
    const actor = viewState.players.find((p) => p.uid === intr.actorUid);
    if (!intr.penalty) {
      el.noseDetail.textContent = `${actor?.name || "某人"} 发动了捂鼻子！最后一个没捂的喝！`;
      const canPick = intr.actorUid === profile.uid || isHost;
      el.btnNoseAction.textContent = "点选最慢的人 🎯";
      el.btnNoseAction.classList.toggle("hidden", !canPick);
    } else {
      const loser = viewState.players.find((p) => p.uid === intr.penalty.targetUid);
      el.noseDetail.textContent = `${loser?.name || ""} 慢了一步，需喝一杯！`;
      const canResolve = intr.penalty.targetUid === profile.uid || isHost;
      el.btnNoseAction.textContent = intr.penalty.canUseFour ? "结算 / 用免喝牌" : "确认已喝 🍺";
      el.btnNoseAction.classList.toggle("hidden", !canResolve);
    }
  }

  // Active penalty & decision-maker identification for Dynamic Verdict Bar & Orbit Beam
  const activePen = intr?.penalty || viewState.pendingPenalty;
  const activePenaltyUid = activePen ? activePen.targetUid : null;
  const activePenaltyLabel = activePen?.amount?.label || "一杯";

  let decidingUid = null;
  let verdictMode = null; // "penalty" | "waiting" | null
  let verdictTitle = "";
  let verdictSub = "";
  let verdictStartTs = null;

  if (intr && !intr.penalty) {
    decidingUid = intr.actorUid;
    const actor = viewState.players.find((p) => p.uid === intr.actorUid);
    verdictMode = "waiting";
    verdictTitle = `👃 等待 ${actor?.name || ""} 裁定谁没捂鼻子...`;
    verdictSub = "5 号捂鼻子警报进行中！快点选最慢的人";
    verdictStartTs = intr.startedAt || null;
  } else if (activePen) {
    const victim = viewState.players.find((p) => p.uid === activePen.targetUid);
    verdictMode = "penalty";
    verdictTitle = `🍺 轮到 ${victim?.name || ""} 喝【${activePenaltyLabel}】！`;
    verdictSub = activePen.canUseFour
      ? `${activePen.reason} · TA 可打出 4 号免喝牌！`
      : activePen.reason;
  } else if (viewState.phase === "PICK_TARGET") {
    decidingUid = viewState.currentCard?.drawnByUid || currentP?.uid;
    const actor = viewState.players.find((p) => p.uid === decidingUid);
    verdictMode = "waiting";
    verdictTitle = `🎯 等待 ${actor?.name || ""} 指定谁来喝...`;
    verdictSub = "A 指定喝 · 屏息等待点名中";
  } else if (viewState.phase === "MINIGAME_SETUP") {
    decidingUid = viewState.activeMinigame?.ownerUid || currentP?.uid;
    const actor = viewState.players.find((p) => p.uid === decidingUid);
    const isSeven = viewState.activeMinigame?.type === "SEVEN";
    verdictMode = "waiting";
    verdictTitle = isSeven
      ? `👏 等待 ${actor?.name || ""} 设定逢七过起始数...`
      : `🌳 等待 ${actor?.name || ""} 选定逛三园主题...`;
    verdictSub = "设定完毕后全员同步开玩";
  } else if (viewState.phase === "MINIGAME_ACTIVE" && mg) {
    decidingUid = mg.ownerUid;
    const owner = viewState.players.find((p) => p.uid === mg.ownerUid);
    verdictMode = "waiting";
    verdictTitle =
      mg.type === "SAN_YUAN"
        ? `🌳 逛三园【${mg.topic}】火热接龙中...`
        : `👏 逢七过【从 ${mg.startNum} 开始】报数中...`;
    verdictSub = `分出胜负后由 ${owner?.name || ""} 或房主点选断掉者`;
    verdictStartTs = mg.startedAt || null;
  } else if (viewState.phase === "K_CHOOSE_AMOUNT") {
    decidingUid = viewState.currentCard?.drawnByUid || currentP?.uid;
    const actor = viewState.players.find((p) => p.uid === decidingUid);
    verdictMode = "waiting";
    verdictTitle = `👑 等待国王 ${actor?.name || ""} 指定下张 K 酒量...`;
    verdictSub = `当前需自饮【${viewState.statuses.nextKingAmount?.label || "半杯"}】`;
  }

  // Screen edge pulse when YOU are currently penalized
  document.body.classList.toggle("self-penalized", activePenaltyUid === profile.uid);

  // Render Dynamic Verdict / Penalty Spotlight Bar
  el.verdictBar.classList.toggle("hidden", !verdictMode);
  el.verdictBar.classList.toggle("verdict-penalty", verdictMode === "penalty");
  if (verdictMode) {
    const focusUid = activePenaltyUid || decidingUid;
    const focusP = viewState.players.find((p) => p.uid === focusUid);
    el.verdictAvatar.innerHTML = focusP
      ? renderAvatarSVG(focusP.avatarId, {
          dizzy: verdictMode === "penalty",
          excited: verdictMode === "waiting",
        })
      : "";
    el.verdictTitle.textContent = verdictTitle;
    el.verdictSub.textContent = verdictSub;
    updateVerdictTimer(verdictStartTs);
  } else {
    updateVerdictTimer(null);
  }

  // Render Round Table Orbit & Dynamic Beam + Cartoon Ring Seats
  renderOrbitOverlay(el.gameOrbitSvg, viewState, {
    isLobby: false,
    activePenaltyUid,
    decidingUid,
  });
  renderRingSeats(el.gameRingSeats, viewState, {
    myUid: profile.uid,
    isLobby: false,
    activePenaltyUid,
    activePenaltyLabel,
    decidingUid,
  });

  // Center Table Card & Actions
  const curCard = viewState.currentCard;
  const cardKey = curCard ? `${viewState.round}-${curCard.id}` : `back-${viewState.round}`;
  if (cardKey !== lastRenderedCardId) {
    lastRenderedCardId = cardKey;
    el.centerCardSlot.innerHTML = renderPlayingCardHTML(
      curCard,
      curCard ? CARD_RULES[curCard.rank] : null
    );
  }

  el.turnPill.textContent =
    viewState.phase === "DECK_EMPTY"
      ? "52 张已抽完"
      : `轮到 #${viewState.turnIndex + 1} ${currentP?.name || ""}`;

  renderCenterControls(currentP, isHost);

  // Ticker
  const latest = viewState.logs?.[0];
  if (latest) {
    el.tickerIcon.textContent = latest.icon || "💬";
    el.tickerText.textContent = latest.text || "";
  }

  // Lady (2) passive prompt
  const showLadyPrompt = Boolean(
    activeLadyPrompt &&
      viewState.statuses.ladyUid === activeLadyPrompt.ladyUid
  );
  el.ladyPromptBar.classList.toggle("hidden", !showLadyPrompt);
  if (showLadyPrompt) {
    const ladyIsBot = ladyP?.isVirtual;
    const prefix = ladyIsBot ? `🤖[${ladyP.name}] ` : "";
    el.ladyPromptText.textContent = `${prefix}🥂 ${activeLadyPrompt.victimName} 喝了${activeLadyPrompt.amountLabel}，你陪喝了吗？`;
  }

  // Bottom Private Hand Dock
  const myHand = me?.hand || { freeDrink: 0, noseTouch: 0, toilet: 0 };
  const inToilet = Boolean(me?.inToilet);
  el.toiletReturnBar.classList.toggle("hidden", !inToilet);
  el.handCardsRow.classList.toggle("hidden", inToilet);

  el.handCount4.textContent = String(myHand.freeDrink);
  el.handCount5.textContent = String(myHand.noseTouch);
  el.handCount8.textContent = String(myHand.toilet);

  const canUseFourNow = Boolean(
    activePen && activePen.targetUid === profile.uid && myHand.freeDrink > 0
  );
  el.handBtn4.disabled = !canUseFourNow;
  el.handBtn4.classList.toggle("has-card", myHand.freeDrink > 0);
  el.handBtn4.classList.toggle("pulse-ready", canUseFourNow);

  const canPlay5 =
    myHand.noseTouch > 0 &&
    !inToilet &&
    !viewState.activeInterrupt &&
    viewState.phase !== "DECK_EMPTY";
  el.handBtn5.disabled = !canPlay5;
  el.handBtn5.classList.toggle("has-card", myHand.noseTouch > 0);

  const canPlay8 =
    myHand.toilet > 0 &&
    !inToilet &&
    viewState.players.filter((p) => !p.inToilet).length > 2 &&
    viewState.phase !== "DECK_EMPTY";
  el.handBtn8.disabled = !canPlay8;
  el.handBtn8.classList.toggle("has-card", myHand.toilet > 0);

  // Persistent Full-Screen Draw & Verdict Stage Overlay (stays open until tapped)
  renderFullScreenStage({
    currentP,
    isHost,
    intr,
    mg,
    activePen,
    activePenaltyLabel,
    verdictStartTs,
  });
}

function renderFullScreenStage({
  currentP,
  isHost,
  intr,
  mg,
  activePen,
  activePenaltyLabel,
  verdictStartTs,
}) {
  const phase = viewState.phase;
  const curCard = viewState.currentCard;
  const rule = curCard ? CARD_RULES[curCard.rank] : null;
  const drawer = curCard
    ? viewState.players.find((p) => p.uid === curCard.drawnByUid)
    : currentP;
  const canControlCurrent =
    drawer?.uid === profile.uid || isHost;

  let stageKey = "";
  let contentHtml = "";
  let actionsHtml = "";

  if (intr && intr.type === "NOSE_TOUCH") {
    const actor = viewState.players.find((p) => p.uid === intr.actorUid);
    if (!intr.penalty) {
      stageKey = `nose-pick:${intr.startedAt}`;
      contentHtml = `
        <div class="spotlight-radar-wrap"><div style="font-size:3.6rem;">👃</div></div>
        <div class="spotlight-headline">捂鼻子警报！！</div>
        <div class="spotlight-desc">${escapeHtml(actor?.name || "")} 发动了 5 号捂鼻子！全员立刻捂鼻子，等待点选最慢的人！</div>
        <div id="stage-timer-pill" class="spotlight-timer-pill">${formatElapsed(intr.startedAt)}</div>
      `;
      if (intr.actorUid === profile.uid || isHost) {
        actionsHtml = `<button class="btn btn-accent" type="button" data-stage-op="nose-pick">🎯 点选最慢的人</button>`;
      }
    } else {
      const loser = viewState.players.find((p) => p.uid === intr.penalty.targetUid);
      stageKey = `nose-pen:${intr.penalty.id}`;
      contentHtml = `
        <div class="spotlight-victim-avatar">${renderAvatarSVG(loser?.avatarId, { dizzy: true })}</div>
        <div class="spotlight-headline">🍺 ${escapeHtml(loser?.name || "")} 喝一杯！</div>
        <div class="spotlight-desc">${escapeHtml(intr.penalty.reason)}</div>
      `;
      if (intr.penalty.targetUid === profile.uid || isHost) {
        const fourBtn = intr.penalty.canUseFour
          ? `<button class="btn btn-primary" type="button" data-stage-op="resolve-four">🛡️ 打出 4 免喝</button>`
          : "";
        actionsHtml = `<button class="btn btn-accent" type="button" data-stage-op="resolve-drink">🍺 确认喝了</button>${fourBtn}`;
      }
    }
  } else if (phase === "PENALTY_RESOLVE" && activePen) {
    const victim = viewState.players.find((p) => p.uid === activePen.targetUid);
    stageKey = `pen:${activePen.id}`;
    const cardHtml =
      curCard && (curCard.rank === "J" || curCard.rank === "Q" || curCard.rank === "K" || curCard.rank === "A")
        ? renderPlayingCardHTML(curCard, rule, { large: false })
        : "";
    contentHtml = `
      ${cardHtml}
      <div class="spotlight-victim-avatar">${renderAvatarSVG(victim?.avatarId, { dizzy: true })}</div>
      <div class="spotlight-headline">🍺 轮到 ${escapeHtml(victim?.name || "")} 喝【${escapeHtml(activePenaltyLabel)}】！</div>
      <div class="spotlight-desc">${escapeHtml(activePen.reason)}</div>
    `;
    if (activePen.targetUid === profile.uid || isHost) {
      const fourBtn = activePen.canUseFour
        ? `<button class="btn btn-primary" type="button" data-stage-op="resolve-four">🛡️ 打出 4 免喝</button>`
        : "";
      actionsHtml = `<button class="btn btn-accent" type="button" data-stage-op="resolve-drink">🍺 确认喝了</button>${fourBtn}`;
    }
  } else if (phase === "CARD_ACK" && curCard) {
    stageKey = `ack:${viewState.round}:${curCard.id}`;
    contentHtml = `
      ${renderPlayingCardHTML(curCard, rule, { large: true })}
      <div class="spotlight-headline">${escapeHtml(drawer?.name || "")} 抽到 ${curCard.symbol}${curCard.rank} · ${escapeHtml(rule?.title || "")}</div>
      <div class="spotlight-desc">${escapeHtml(rule?.desc || "")}</div>
    `;
    if (canControlCurrent) {
      actionsHtml = `<button class="btn btn-accent" type="button" data-stage-op="ack">知道了，下一位 →</button>`;
    }
  } else if (phase === "PICK_TARGET" && curCard) {
    stageKey = `pick-a:${viewState.round}:${curCard.id}`;
    contentHtml = `
      ${renderPlayingCardHTML(curCard, rule, { large: true })}
      <div class="spotlight-headline">🎯 ${escapeHtml(drawer?.name || "")} 抽到 A · 指定喝！</div>
      <div class="spotlight-desc">等待 ${escapeHtml(drawer?.name || "")} 点名 1 位在环成员喝一杯...</div>
    `;
    if (canControlCurrent) {
      actionsHtml = `<button class="btn btn-accent" type="button" data-stage-op="open-pick-a">🎯 选择受罚成员</button>`;
    }
  } else if (phase === "MINIGAME_SETUP" && curCard && mg) {
    stageKey = `mg-setup:${viewState.round}:${curCard.id}`;
    const isSeven = mg.type === "SEVEN";
    contentHtml = `
      ${renderPlayingCardHTML(curCard, rule, { large: true })}
      <div class="spotlight-headline">${isSeven ? "👏 全员逢七过" : "🌳 全员逛三园"}</div>
      <div class="spotlight-desc">等待 ${escapeHtml(drawer?.name || "")} ${isSeven ? "设定起始数字..." : "选定逛三园主题..."}</div>
    `;
    if (canControlCurrent) {
      actionsHtml = `<button class="btn btn-accent" type="button" data-stage-op="open-mg-setup">${isSeven ? "👏 选起始数字" : "🌳 选逛三园主题"}</button>`;
    }
  } else if (phase === "MINIGAME_ACTIVE" && mg) {
    const owner = viewState.players.find((p) => p.uid === mg.ownerUid);
    stageKey = `mg-active:${viewState.round}:${mg.type}:${mg.topic || mg.startNum}`;
    const isSeven = mg.type === "SEVEN";
    contentHtml = `
      <div class="spotlight-radar-wrap">${renderAvatarSVG(owner?.avatarId, { excited: true })}</div>
      <div class="spotlight-headline">${
        isSeven ? `👏 逢七过：从 ${mg.startNum} 开始` : `🌳 逛三园：${escapeHtml(mg.topic)}`
      }</div>
      <div class="spotlight-desc">${
        isSeven
          ? "全员顺次报数，遇到 7 的倍数或含 7 的数字必须拍手！出错者受罚！"
          : "全员轮流报出不重复的主题名词！卡壳或重复者受罚！"
      }</div>
      ${verdictStartTs ? `<div id="stage-timer-pill" class="spotlight-timer-pill">${formatElapsed(verdictStartTs)}</div>` : ""}
    `;
    if (mg.ownerUid === profile.uid || isHost) {
      actionsHtml = `<button class="btn btn-accent" type="button" data-stage-op="open-mg-loser">${isSeven ? "🎯 选谁出错了" : "🎯 选谁断掉了"}</button>`;
    }
  } else if (phase === "K_CHOOSE_AMOUNT" && curCard) {
    stageKey = `k-amt:${viewState.round}:${curCard.id}`;
    const curAmt = viewState.statuses.nextKingAmount?.label || "半杯";
    contentHtml = `
      ${renderPlayingCardHTML(curCard, rule, { large: true })}
      <div class="spotlight-headline">👑 ${escapeHtml(drawer?.name || "")} 抽到国王 K！</div>
      <div class="spotlight-desc">本轮需喝下当前国王酒量【<strong>${escapeHtml(curAmt)}</strong>】，并指定下一位抽到 K 的人喝多少！</div>
    `;
    if (canControlCurrent) {
      actionsHtml = `<button class="btn btn-accent" type="button" data-stage-op="open-k-amt">👑 指定下张 K 酒量</button>`;
    }
  }

  currentStageKey = stageKey;
  const shouldShow =
    Boolean(stageKey) &&
    dismissedStageKey !== stageKey &&
    el.sheetBackdrop.classList.contains("hidden");

  el.spotlightOverlay.classList.toggle("hidden", !shouldShow);
  if (shouldShow) {
    el.spotlightContent.innerHTML = contentHtml;
    el.spotlightActions.innerHTML = actionsHtml;
  }
}

function renderCenterControls(currentP, isHost) {
  const phase = viewState.phase;
  const curCard = viewState.currentCard;
  const rule = curCard ? CARD_RULES[curCard.rank] : null;
  const isMyTurn = currentP?.uid === profile.uid;
  const canControlCurrent = isMyTurn || (isHost && currentP?.isVirtual) || isHost;

  if (phase === "TURN_READY") {
    el.centerRuleCaption.textContent = isMyTurn
      ? "轮到你啦！点击抽一张牌"
      : currentP?.isVirtual && isHost
      ? `轮到虚拟成员 ${currentP.name}（由房主代抽）`
      : `等待 ${currentP?.name || ""} 抽牌...`;

    if (isMyTurn || (isHost && currentP?.isVirtual)) {
      const btnText = isMyTurn ? "🃏 抽一张牌" : `🤖 代 ${currentP.name} 抽牌`;
      el.centerActions.innerHTML = `<button class="btn btn-accent" type="button" data-center-op="draw">${btnText}</button>`;
    } else if (isHost) {
      el.centerActions.innerHTML = `<button class="btn btn-ghost" type="button" data-center-op="draw">房主代抽</button>`;
    } else {
      el.centerActions.innerHTML = "";
    }
    return;
  }

  if (phase === "CARD_ACK") {
    el.centerRuleCaption.textContent = rule ? rule.short : "";
    if (canControlCurrent) {
      el.centerActions.innerHTML = `<button class="btn btn-accent" type="button" data-center-op="ack">知道了，下一位 →</button>`;
    } else {
      el.centerActions.innerHTML = "";
    }
    return;
  }

  if (phase === "PICK_TARGET") {
    el.centerRuleCaption.textContent = "A 指定喝：请选择 1 位受罚成员";
    if (canControlCurrent) {
      el.centerActions.innerHTML = `<button class="btn btn-accent" type="button" data-center-op="open-pick-a">🎯 选择受罚者</button>`;
    } else {
      el.centerActions.innerHTML = "";
    }
    return;
  }

  if (phase === "MINIGAME_SETUP") {
    const isSeven = viewState.activeMinigame?.type === "SEVEN";
    el.centerRuleCaption.textContent = isSeven ? "设定逢七过起始数字" : "设定逛三园主题";
    if (canControlCurrent) {
      el.centerActions.innerHTML = `<button class="btn btn-accent" type="button" data-center-op="open-mg-setup">${
        isSeven ? "👏 选起始数字" : "🌳 选逛三园主题"
      }</button>`;
    } else {
      el.centerActions.innerHTML = "";
    }
    return;
  }

  if (phase === "MINIGAME_ACTIVE") {
    const mg = viewState.activeMinigame;
    el.centerRuleCaption.textContent =
      mg?.type === "SAN_YUAN" ? `逛三园：${mg.topic}` : `逢七过：从 ${mg?.startNum} 开始`;
    if (mg?.ownerUid === profile.uid || isHost) {
      el.centerActions.innerHTML = `<button class="btn btn-accent" type="button" data-center-op="open-mg-loser">🎯 选谁断掉了</button>`;
    } else {
      el.centerActions.innerHTML = "";
    }
    return;
  }

  if (phase === "K_CHOOSE_AMOUNT") {
    const amt = viewState.statuses.nextKingAmount?.label || "半杯";
    el.centerRuleCaption.textContent = `自饮【${amt}】并定下张K酒量`;
    if (canControlCurrent) {
      el.centerActions.innerHTML = `<button class="btn btn-accent" type="button" data-center-op="open-k-amt">👑 指定下张K酒量</button>`;
    } else {
      el.centerActions.innerHTML = "";
    }
    return;
  }

  if (phase === "PENALTY_RESOLVE" && viewState.pendingPenalty) {
    const pen = viewState.pendingPenalty;
    const target = viewState.players.find((p) => p.uid === pen.targetUid);
    el.centerRuleCaption.textContent = `🍺 ${target?.name || ""} 喝【${pen.amount.label}】`;

    const isTarget = pen.targetUid === profile.uid;
    const canResolve = isTarget || isHost;
    if (canResolve) {
      const fourBtn = pen.canUseFour
        ? `<button class="btn btn-primary" type="button" data-center-op="resolve-four">🛡️ 打出4免喝</button>`
        : "";
      el.centerActions.innerHTML = `
        <button class="btn btn-accent" type="button" data-center-op="resolve-drink">🍺 确认喝了</button>
        ${fourBtn}
      `;
    } else {
      el.centerActions.innerHTML = "";
    }
    return;
  }

  if (phase === "DECK_EMPTY") {
    el.centerRuleCaption.textContent = `第 ${viewState.deckNumber} 副 52 张牌已抽完！`;
    el.centerActions.innerHTML = isHost
      ? `
        <button class="btn btn-accent" type="button" data-center-op="reshuffle">🃏 重洗 52 张</button>
        <button class="btn btn-ghost" type="button" data-center-op="open-stats">🏆 战绩榜</button>
      `
      : `<button class="btn btn-ghost" type="button" data-center-op="open-stats">🏆 查看战绩榜</button>`;
  }
}

function formatElapsed(startTs) {
  const sec = Math.max(0, Math.floor((Date.now() - startTs) / 1000));
  const mm = String(Math.floor(sec / 60)).padStart(2, "0");
  const ss = String(sec % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function updateVerdictTimer(startTs) {
  clearInterval(verdictTickTimer);
  if (!startTs) {
    el.verdictTimer.classList.add("hidden");
    return;
  }
  const tick = () => {
    const str = formatElapsed(startTs);
    el.verdictTimer.textContent = str;
    const stagePill = document.getElementById("stage-timer-pill");
    if (stagePill) stagePill.textContent = str;
  };
  el.verdictTimer.classList.remove("hidden");
  tick();
  verdictTickTimer = setInterval(tick, 1000);
}

function render() {
  const soundIcon = sfx.enabled ? "🔊" : "🔇";
  el.btnLobbySound.textContent = soundIcon;
  el.btnGameSound.textContent = soundIcon;

  if (!viewState || viewState.phase === "LOBBY") {
    document.body.classList.remove("self-penalized");
    updateVerdictTimer(null);
    renderLobby();
  } else {
    renderGameTable();
  }
}

// ==================== EVENT BINDINGS ====================

function bindEvents() {
  const toggleSound = () => {
    sfx.enabled = !sfx.enabled;
    render();
  };
  el.btnLobbySound.addEventListener("click", toggleSound);
  el.btnGameSound.addEventListener("click", toggleSound);
  el.btnLobbyRules.addEventListener("click", openRulesSheet);
  el.btnGameRules.addEventListener("click", openRulesSheet);
  el.btnGameStats.addEventListener("click", openLeaderboardSheet);
  el.btnGameShare.addEventListener("click", copyShareLink);
  el.btnShareLink.addEventListener("click", copyShareLink);
  el.logTicker.addEventListener("click", openLogsSheet);

  el.sheetClose.addEventListener("click", closeSheet);
  el.sheetBackdrop.addEventListener("click", (ev) => {
    if (ev.target === el.sheetBackdrop) closeSheet();
  });

  // Full-Screen Draw & Verdict Stage: tap backdrop or minimize button to return to round table
  el.btnSpotlightMinimize.addEventListener("click", minimizeStageOverlay);
  el.spotlightOverlay.addEventListener("click", (ev) => {
    if (ev.target === el.spotlightOverlay) {
      minimizeStageOverlay();
    }
  });
  el.verdictBar.addEventListener("click", reopenStageOverlay);
  el.centerCardSlot.addEventListener("click", () => {
    if (currentStageKey) reopenStageOverlay();
  });

  // Full-Screen Stage direct action buttons
  el.spotlightActions.addEventListener("click", (ev) => {
    const btn = ev.target.closest("button[data-stage-op]");
    if (!btn) return;
    const op = btn.dataset.stageOp;
    const activePen = viewState?.activeInterrupt?.penalty || viewState?.pendingPenalty;
    if (op === "ack") {
      executeAction({ kind: "ack-card" });
    } else if (op === "resolve-drink") {
      executeAction({ kind: "resolve-penalty", penaltyId: activePen?.id, useFour: false });
    } else if (op === "resolve-four") {
      executeAction({ kind: "resolve-penalty", penaltyId: activePen?.id, useFour: true });
    } else if (op === "open-pick-a") {
      minimizeStageOverlay();
      openTargetPickerSheet({
        title: "🎯 A · 指定喝",
        subtitle: "选择环内 1 位成员接受惩罚（一杯）：",
        onSelect: (uid) => executeAction({ kind: "pick-a", targetUid: uid }),
      });
    } else if (op === "open-mg-setup") {
      minimizeStageOverlay();
      openMinigameSetupSheet();
    } else if (op === "open-mg-loser") {
      minimizeStageOverlay();
      const isSeven = viewState?.activeMinigame?.type === "SEVEN";
      openTargetPickerSheet({
        title: isSeven ? "👏 逢七过结算" : "🌳 逛三园结算",
        subtitle: isSeven ? "点选是谁报数/拍手出错了：" : "点选是谁卡壳或重复断掉了：",
        onSelect: (uid) => executeAction({ kind: "finish-minigame", loserUid: uid }),
      });
    } else if (op === "open-k-amt") {
      minimizeStageOverlay();
      openKingAmountSheet();
    } else if (op === "nose-pick") {
      minimizeStageOverlay();
      openTargetPickerSheet({
        title: "👃 捂鼻子结算",
        subtitle: "点选最后一个没捂鼻子的人：",
        onSelect: (uid) => executeAction({ kind: "pick-5-loser", loserUid: uid }),
      });
    }
  });

  // Advanced WSS mode config persistence
  el.customWssInput.addEventListener("change", () => {
    netConfig.customWss = el.customWssInput.value.trim();
    saveNetConfig();
  });
  el.forceRelayCheckbox.addEventListener("change", () => {
    netConfig.forceRelay = el.forceRelayCheckbox.checked;
    saveNetConfig();
  });

  // Host-only Touch & Mouse Pointer Drag-and-Drop Reordering in Lobby
  el.lobbyMemberList.addEventListener("pointerdown", (ev) => {
    if (role !== "host") return;
    const handle = ev.target.closest("button[data-drag-idx]");
    if (!handle) return;
    ev.preventDefault();
    const fromIndex = Number(handle.dataset.dragIdx);
    const li = handle.closest(".member-item");
    if (!li || !Number.isInteger(fromIndex)) return;

    handle.setPointerCapture?.(ev.pointerId);
    li.classList.add("dragging");
    dragState = { fromIndex, toIndex: fromIndex, pointerId: ev.pointerId, li };
  });

  el.lobbyMemberList.addEventListener("pointermove", (ev) => {
    if (!dragState || ev.pointerId !== dragState.pointerId) return;
    const items = Array.from(el.lobbyMemberList.querySelectorAll(".member-item"));
    let targetIdx = dragState.fromIndex;
    items.forEach((item, idx) => {
      item.classList.remove("drag-over");
      const rect = item.getBoundingClientRect();
      if (ev.clientY >= rect.top && ev.clientY <= rect.bottom) {
        targetIdx = idx;
      }
    });
    if (items.length) {
      const firstRect = items[0].getBoundingClientRect();
      const lastRect = items[items.length - 1].getBoundingClientRect();
      if (ev.clientY < firstRect.top) targetIdx = 0;
      if (ev.clientY > lastRect.bottom) targetIdx = items.length - 1;
    }
    dragState.toIndex = targetIdx;
    if (targetIdx !== dragState.fromIndex && items[targetIdx]) {
      items[targetIdx].classList.add("drag-over");
    }
  });

  const finishDrag = (ev) => {
    if (!dragState || (ev && ev.pointerId !== dragState.pointerId)) return;
    const { fromIndex, toIndex, li } = dragState;
    li.classList.remove("dragging");
    el.lobbyMemberList
      .querySelectorAll(".drag-over")
      .forEach((n) => n.classList.remove("drag-over"));
    dragState = null;
    if (fromIndex !== toIndex) {
      executeAction({ kind: "reorder-seat", fromIndex, toIndex });
    }
  };
  el.lobbyMemberList.addEventListener("pointerup", finishDrag);
  el.lobbyMemberList.addEventListener("pointercancel", finishDrag);

  el.avatarPackTabs.addEventListener("click", (ev) => {
    const tab = ev.target.closest("button[data-pack-id]");
    if (!tab) return;
    activeAvatarPack = tab.dataset.packId;
    renderAvatarPicker();
  });

  // Profile name & avatar
  el.myNameInput.addEventListener("change", () => {
    profile.name = el.myNameInput.value.trim().slice(0, 12) || "派对玩家";
    saveProfile();
    if (role !== "none") {
      executeAction({
        kind: "update-profile",
        targetUid: profile.uid,
        name: profile.name,
        avatarId: profile.avatarId,
      });
    }
    render();
  });

  el.avatarPicker.addEventListener("click", (ev) => {
    const btn = ev.target.closest("button[data-avatar-pick]");
    if (!btn) return;
    profile.avatarId = btn.dataset.avatarPick;
    saveProfile();
    if (role !== "none") {
      executeAction({
        kind: "update-profile",
        targetUid: profile.uid,
        name: profile.name,
        avatarId: profile.avatarId,
      });
    }
    render();
  });

  // Create & Join 4-digit Room
  el.btnCreateRoom.addEventListener("click", async () => {
    try {
      profile.name = el.myNameInput.value.trim().slice(0, 12) || "房主";
      netConfig.customWss = el.customWssInput.value.trim();
      netConfig.forceRelay = el.forceRelayCheckbox.checked;
      saveProfile();
      saveNetConfig();
      setupLanPeer("host");
      engine = new DrinkGameEngine({
        hostUid: profile.uid,
        hostName: profile.name,
        hostAvatar: profile.avatarId,
        maxPlayers: MAX_PLAYERS,
      });
      viewState = engine.getStateForViewer(profile.uid);
      render();

      const custom = el.roomCodeInput.value.trim();
      const code = await peer.createRoom(custom);
      roomCode = code;
      el.roomCodeInput.value = code;
      try {
        await navigator.clipboard.writeText(buildShareUrl());
      } catch {
        // optional
      }
      showToast(`房间 ${code} 已创建！邀请链接已复制，发给好友点击即进房`);
      render();
    } catch (err) {
      cleanupConnection();
      showToast(err.message);
      render();
    }
  });

  const doJoin = () => joinRoomByCode(el.roomCodeInput.value);

  el.btnJoinRoom.addEventListener("click", doJoin);
  el.roomCodeInput.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      doJoin();
    }
  });

  el.btnCopyCode.addEventListener("click", async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      showToast(`4 位房间码 ${roomCode} 已复制`);
    } catch {
      showToast(`房间码：${roomCode}`);
    }
  });

  el.btnLeaveRoom.addEventListener("click", () => {
    cleanupConnection();
    showToast("已退出房间");
    render();
  });

  // Lobby member controls
  el.btnAddVirtual.addEventListener("click", () => {
    executeAction({ kind: "add-virtual" });
  });

  el.lobbyMemberList.addEventListener("click", (ev) => {
    const moveBtn = ev.target.closest("button[data-move-uid]");
    if (moveBtn) {
      executeAction({
        kind: "move-seat",
        targetUid: moveBtn.dataset.moveUid,
        delta: Number(moveBtn.dataset.delta),
      });
      return;
    }
    const rmBtn = ev.target.closest("button[data-remove-uid]");
    if (rmBtn) {
      executeAction({ kind: "remove-player", targetUid: rmBtn.dataset.removeUid });
    }
  });

  el.lobbyMemberList.addEventListener("change", (ev) => {
    const inp = ev.target.closest("input[data-rename-uid]");
    if (!inp) return;
    const targetUid = inp.dataset.renameUid;
    const newName = inp.value.trim().slice(0, 12);
    if (!newName) return;
    if (targetUid === profile.uid) {
      profile.name = newName;
      saveProfile();
    }
    executeAction({ kind: "update-profile", targetUid, name: newName });
  });

  el.btnStartGame.addEventListener("click", () => {
    executeAction({ kind: "start-game" });
  });

  el.btnBackLobby.addEventListener("click", () => {
    if (window.confirm("确定结束当前牌局并返回大厅重新排座吗？")) {
      executeAction({ kind: "return-lobby" });
    }
  });

  // Center table actions
  el.centerActions.addEventListener("click", (ev) => {
    const btn = ev.target.closest("button[data-center-op]");
    if (!btn) return;
    const op = btn.dataset.centerOp;
    if (op === "draw") {
      executeAction({ kind: "draw-card" });
    } else if (op === "ack") {
      executeAction({ kind: "ack-card" });
    } else if (op === "open-pick-a") {
      openTargetPickerSheet({
        title: "🎯 A · 指定喝",
        subtitle: "选择环内 1 位成员接受惩罚（一杯）：",
        onSelect: (uid) => executeAction({ kind: "pick-a", targetUid: uid }),
      });
    } else if (op === "open-mg-setup") {
      openMinigameSetupSheet();
    } else if (op === "open-mg-loser") {
      const isSeven = viewState?.activeMinigame?.type === "SEVEN";
      openTargetPickerSheet({
        title: isSeven ? "👏 逢七过结算" : "🌳 逛三园结算",
        subtitle: isSeven ? "点选是谁报数/拍手出错了：" : "点选是谁卡壳或重复断掉了：",
        onSelect: (uid) => executeAction({ kind: "finish-minigame", loserUid: uid }),
      });
    } else if (op === "open-k-amt") {
      openKingAmountSheet();
    } else if (op === "resolve-drink") {
      executeAction({
        kind: "resolve-penalty",
        penaltyId: viewState?.pendingPenalty?.id,
        useFour: false,
      });
    } else if (op === "resolve-four") {
      executeAction({
        kind: "resolve-penalty",
        penaltyId: viewState?.pendingPenalty?.id,
        useFour: true,
      });
    } else if (op === "reshuffle") {
      executeAction({ kind: "reshuffle" });
    } else if (op === "open-stats") {
      openLeaderboardSheet();
    }
  });

  // Minigame banner finish button
  el.btnMinigameFinish.addEventListener("click", () => {
    const isSeven = viewState?.activeMinigame?.type === "SEVEN";
    openTargetPickerSheet({
      title: isSeven ? "👏 逢七过结算" : "🌳 逛三园结算",
      subtitle: isSeven ? "点选是谁报数/拍手出错了：" : "点选是谁卡壳或重复断掉了：",
      onSelect: (uid) => executeAction({ kind: "finish-minigame", loserUid: uid }),
    });
  });

  // Nose-Touch Alarm banner action
  el.btnNoseAction.addEventListener("click", () => {
    const intr = viewState?.activeInterrupt;
    if (!intr) return;
    if (!intr.penalty) {
      openTargetPickerSheet({
        title: "👃 捂鼻子结算",
        subtitle: "点选最后一个没捂鼻子的人：",
        onSelect: (uid) => executeAction({ kind: "pick-5-loser", loserUid: uid }),
      });
    } else {
      const pen = intr.penalty;
      if (pen.canUseFour) {
        const loser = viewState.players.find((p) => p.uid === pen.targetUid);
        openSheet(
          "👃 捂鼻子惩罚结算",
          `
            <p class="sub-hint">${escapeHtml(loser?.name || "")} 慢了一步，持有免喝牌 (4)，请选择：</p>
            <button class="btn btn-primary btn-full" type="button" id="nose-use-4">🛡️ 打出免喝牌 (4) 抵消</button>
            <button class="btn btn-accent btn-full" type="button" id="nose-drink">🍺 认罚喝一杯</button>
          `,
          (body) => {
            body.querySelector("#nose-use-4").addEventListener("click", () => {
              closeSheet();
              executeAction({ kind: "resolve-penalty", penaltyId: pen.id, useFour: true });
            });
            body.querySelector("#nose-drink").addEventListener("click", () => {
              closeSheet();
              executeAction({ kind: "resolve-penalty", penaltyId: pen.id, useFour: false });
            });
          }
        );
      } else {
        executeAction({ kind: "resolve-penalty", penaltyId: pen.id, useFour: false });
      }
    }
  });

  // Ring Seat Clicks: Psycho (10) dedicated button OR Avatar Interaction Popover
  el.gameRingSeats.addEventListener("click", (ev) => {
    const psychoBtn = ev.target.closest("button[data-psycho-uid]");
    if (psychoBtn) {
      executeAction({ kind: "psycho-talk", victimUid: profile.uid });
      return;
    }
    const avatarBtn = ev.target.closest("button[data-avatar-uid]");
    if (avatarBtn) {
      openAvatarInteractionSheet(avatarBtn.dataset.avatarUid);
    }
  });

  // Lady (2) passive accompany buttons
  el.btnLadyDrank.addEventListener("click", () => {
    if (!activeLadyPrompt) return;
    const p = activeLadyPrompt;
    activeLadyPrompt = null;
    executeAction({
      kind: "lady-respond",
      ladyUid: p.ladyUid,
      drank: true,
      cups: p.cups,
      victimName: p.victimName,
    });
    render();
  });

  el.btnLadySkip.addEventListener("click", () => {
    activeLadyPrompt = null;
    showToast("🤫 溜了溜了，对方没想起来就不记账");
    render();
  });

  // Bottom Private Hand Cards (4 / 5 / 8)
  el.handBtn4.addEventListener("click", () => {
    const pen = viewState?.activeInterrupt?.penalty || viewState?.pendingPenalty;
    if (!pen || pen.targetUid !== profile.uid) return;
    executeAction({ kind: "resolve-penalty", penaltyId: pen.id, useFour: true });
  });

  el.handBtn5.addEventListener("click", () => {
    executeAction({ kind: "play-5", ownerUid: profile.uid });
  });

  el.handBtn8.addEventListener("click", () => {
    executeAction({ kind: "play-8", ownerUid: profile.uid });
  });

  el.btnReturnToilet.addEventListener("click", () => {
    executeAction({ kind: "return-toilet", ownerUid: profile.uid });
  });
}

async function joinRoomByCode(rawCode) {
  const code = String(rawCode || "").trim();
  if (!code) {
    showToast("请输入最多 4 位房间码");
    el.roomCodeInput.focus();
    return;
  }
  try {
    profile.name = el.myNameInput.value.trim().slice(0, 12) || profile.name || "派对玩家";
    netConfig.customWss = el.customWssInput.value.trim();
    netConfig.forceRelay = el.forceRelayCheckbox.checked;
    saveProfile();
    saveNetConfig();
    setupLanPeer("guest");
    render();
    roomCode = await peer.joinRoom(code);
    el.roomCodeInput.value = roomCode;
    showToast(`正在加入房间 ${roomCode}...`);
    render();
  } catch (err) {
    cleanupConnection();
    showToast(err.message);
    render();
  }
}

async function init() {
  repoId = await resolveRepoId("./game.manifest.json");
  storage = new RepoStorage(repoId, SCHEMA_VERSION);
  loadProfile();
  bindEvents();

  // Check shareable direct-join URL parameters (?room=4827&wss=...&relay=1)
  const params = new URLSearchParams(location.search);
  const inviteRoom = (params.get("room") || "").trim();
  const inviteWss = (params.get("wss") || "").trim();
  const inviteRelay = params.get("relay") === "1";

  if (inviteWss) {
    netConfig.customWss = inviteWss;
    el.advancedNetDetails.open = true;
  }
  if (inviteRelay) {
    netConfig.forceRelay = true;
    el.advancedNetDetails.open = true;
  }
  if (inviteWss || inviteRelay) saveNetConfig();

  render();

  if (inviteRoom) {
    el.roomCodeInput.value = inviteRoom.slice(0, 4);
    showToast(`🔗 检测到房间 #${inviteRoom.slice(0, 4)} 邀请链接，正在自动加入...`);
    await joinRoomByCode(inviteRoom.slice(0, 4));
  }
}

init();
