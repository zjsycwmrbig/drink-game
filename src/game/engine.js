/**
 * Authoritative Host Game Engine for Drink Game (扑克酒局环)
 *
 * Pure ES module with zero DOM dependencies so it can be unit-tested in Node
 * and executed authoritatively on the Host device.
 */

import {
  CARD_RULES,
  K_AMOUNT_PRESETS,
  VIRTUAL_NAMES,
  createShuffledDeck,
} from "./cards.js";
import { AVATARS } from "./avatars.js";

const MAX_LOGS = 60;

function makeId(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function createEmptyHand() {
  return {
    freeDrink: 0, // 4
    noseTouch: 0, // 5
    toilet: 0, // 8
  };
}

function createEmptyStats() {
  return {
    drinks: 0,
    penalties: 0,
    ladyAccompany: 0,
    psychoTrapped: 0,
    dodgedByFour: 0,
  };
}

export class DrinkGameEngine {
  constructor({ hostUid, hostName = "房主", hostAvatar = "cat", maxPlayers = 12 } = {}) {
    this.maxPlayers = Math.max(2, Number(maxPlayers) || 12);
    this.hostUid = hostUid || makeId("host");

    // Private shuffled 52-card deck (NEVER exposed to clients)
    this._deck = [];
    this._virtualCounter = 0;
    this._logSeq = 0;
    this._recentActionIds = new Set();

    this.state = {
      rev: 1,
      phase: "LOBBY", // LOBBY | TURN_READY | CARD_ACK | PICK_TARGET | MINIGAME_SETUP | MINIGAME_ACTIVE | K_CHOOSE_AMOUNT | PENALTY_RESOLVE | DECK_EMPTY
      deckNumber: 1,
      round: 1,
      remainingCount: 52,
      turnIndex: 0,
      players: [
        {
          uid: this.hostUid,
          peerId: "HOST",
          name: hostName.trim().slice(0, 12) || "房主",
          avatarId: hostAvatar || AVATARS[0].id,
          isHost: true,
          isVirtual: false,
          online: true,
          inToilet: false,
          hand: createEmptyHand(),
          stats: createEmptyStats(),
        },
      ],
      statuses: {
        ladyUid: null, // 2 号小姐（新牌固定顶替旧任）
        psychoUid: null, // 10 号精神病（新牌固定顶替旧任）
        nextKingAmount: {
          key: "half",
          label: "半杯",
          cups: 0.5,
          setByUid: null,
        },
      },
      currentCard: null,
      activeMinigame: null,
      pendingPenalty: null,
      activeInterrupt: null, // { type: "NOSE_TOUCH", actorUid, startedAt, penalty: null }
      logs: [],
    };
  }

  // ---------- Helpers ----------

  getPlayer(uid) {
    return this.state.players.find((p) => p.uid === uid) || null;
  }

  getPlayerByPeerId(peerId) {
    return this.state.players.find((p) => p.peerId === peerId) || null;
  }

  getCurrentPlayer() {
    return this.state.players[this.state.turnIndex] || null;
  }

  getActivePlayers() {
    return this.state.players.filter((p) => !p.inToilet);
  }

  _canActAs(actorUid, ownerUid) {
    if (actorUid === ownerUid) return true;
    // Host can always act as fallback or control virtual players
    if (actorUid === this.hostUid) return true;
    return false;
  }

  bumpRev() {
    this.state.rev = (this.state.rev || 0) + 1;
  }

  /**
   * Deduplicate retried / double-tapped actions during network lag.
   * Returns true if this actionId was already processed.
   */
  isDuplicateAction(actionId) {
    if (!actionId) return false;
    if (this._recentActionIds.has(actionId)) return true;
    this._recentActionIds.add(actionId);
    if (this._recentActionIds.size > 120) {
      const first = this._recentActionIds.values().next().value;
      this._recentActionIds.delete(first);
    }
    return false;
  }

  _addLog(icon, text) {
    this._logSeq += 1;
    this.state.logs.unshift({
      id: this._logSeq,
      ts: Date.now(),
      icon,
      text,
    });
    if (this.state.logs.length > MAX_LOGS) {
      this.state.logs.length = MAX_LOGS;
    }
  }

  _pickNextAvatar() {
    const used = new Set(this.state.players.map((p) => p.avatarId));
    const free = AVATARS.find((a) => !used.has(a.id));
    return free ? free.id : AVATARS[this.state.players.length % AVATARS.length].id;
  }

  _findNeighborIndex(fromIndex, step) {
    const n = this.state.players.length;
    if (n <= 1) return fromIndex;
    for (let offset = 1; offset < n; offset++) {
      const idx = (fromIndex + step * offset + n * 10) % n;
      if (!this.state.players[idx].inToilet) {
        return idx;
      }
    }
    return fromIndex;
  }

  _advanceTurn() {
    this.state.currentCard = null;
    this.state.activeMinigame = null;
    this.state.pendingPenalty = null;

    if (this._deck.length === 0) {
      this.state.remainingCount = 0;
      this.state.phase = "DECK_EMPTY";
      this._addLog("🃏", `第 ${this.state.deckNumber} 副牌 52 张已全部抽完！`);
      return;
    }

    const nextIdx = this._findNeighborIndex(this.state.turnIndex, +1);
    this.state.turnIndex = nextIdx;
    this.state.round += 1;
    this.state.phase = "TURN_READY";
  }

  _buildLadyPromptIfNeeded(penalty) {
    const ladyUid = this.state.statuses.ladyUid;
    if (!ladyUid || ladyUid === penalty.targetUid) return null;
    const lady = this.getPlayer(ladyUid);
    if (!lady || lady.inToilet) return null;
    const victim = this.getPlayer(penalty.targetUid);
    return {
      penaltyId: penalty.id,
      ladyUid,
      victimUid: penalty.targetUid,
      victimName: victim ? victim.name : "某位玩家",
      amountLabel: penalty.amount.label,
      cups: penalty.amount.cups,
      reason: penalty.reason,
    };
  }

  // ---------- Lobby & Ring Management ----------

  upsertGuest({ uid, peerId, name, avatarId }) {
    const existing = uid ? this.getPlayer(uid) : null;
    if (existing) {
      existing.peerId = peerId;
      existing.online = true;
      if (this.state.phase === "LOBBY") {
        if (name && name.trim()) existing.name = name.trim().slice(0, 12);
        if (avatarId) existing.avatarId = avatarId;
      }
      this._addLog("🔄", `${existing.name} 已重连回到 #${this.state.players.indexOf(existing) + 1} 号位`);
      return { ok: true, player: existing, reconnected: true };
    }

    if (this.state.phase !== "LOBBY") {
      return { ok: false, error: "游戏已开始，仅已入座成员可断线重连" };
    }
    if (this.state.players.length >= this.maxPlayers) {
      return { ok: false, error: `房间已满（最多 ${this.maxPlayers} 人）` };
    }

    const seatNum = this.state.players.length + 1;
    const player = {
      uid: uid || makeId("p"),
      peerId,
      name: (name && name.trim().slice(0, 12)) || `玩家 ${seatNum}`,
      avatarId: avatarId || this._pickNextAvatar(),
      isHost: false,
      isVirtual: false,
      online: true,
      inToilet: false,
      hand: createEmptyHand(),
      stats: createEmptyStats(),
    };
    this.state.players.push(player);
    this._addLog("👋", `${player.name} 加入了酒局（#${seatNum} 号位）`);
    return { ok: true, player, reconnected: false };
  }

  markPeerOffline(peerId) {
    const p = this.getPlayerByPeerId(peerId);
    if (!p || p.isHost || p.isVirtual) return null;
    p.online = false;
    this._addLog("📡", `${p.name} 暂时掉线（保留座位，重连可恢复）`);
    return p;
  }

  addVirtualPlayer(actorUid) {
    if (actorUid !== this.hostUid) return { ok: false, error: "仅房主可添加虚拟成员" };
    if (this.state.phase !== "LOBBY") return { ok: false, error: "仅在大厅可添加虚拟成员" };
    if (this.state.players.length >= this.maxPlayers) {
      return { ok: false, error: `最多支持 ${this.maxPlayers} 人` };
    }
    const baseName = VIRTUAL_NAMES[this._virtualCounter % VIRTUAL_NAMES.length];
    this._virtualCounter += 1;
    const seatNum = this.state.players.length + 1;
    const player = {
      uid: makeId("bot"),
      peerId: null,
      name: `${baseName}`,
      avatarId: this._pickNextAvatar(),
      isHost: false,
      isVirtual: true,
      online: true,
      inToilet: false,
      hand: createEmptyHand(),
      stats: createEmptyStats(),
    };
    this.state.players.push(player);
    this._addLog("🤖", `房主添加了虚拟成员 ${player.name}（#${seatNum} 号位）`);
    return { ok: true, player };
  }

  removePlayer(actorUid, targetUid) {
    if (actorUid !== this.hostUid) return { ok: false, error: "仅房主可移除成员" };
    if (this.state.phase !== "LOBBY") return { ok: false, error: "游戏进行中不可移除成员" };
    if (targetUid === this.hostUid) return { ok: false, error: "房主不可被移除" };
    const idx = this.state.players.findIndex((p) => p.uid === targetUid);
    if (idx < 0) return { ok: false, error: "未找到该成员" };
    const [removed] = this.state.players.splice(idx, 1);
    this._addLog("🚪", `${removed.name} 离开了大厅`);
    return { ok: true, removed };
  }

  updateProfile(actorUid, targetUid, { name, avatarId }) {
    const target = this.getPlayer(targetUid);
    if (!target) return { ok: false, error: "未找到该成员" };
    if (actorUid !== targetUid && actorUid !== this.hostUid) {
      return { ok: false, error: "无权限修改他人信息" };
    }
    if (typeof name === "string" && name.trim()) {
      target.name = name.trim().slice(0, 12);
    }
    if (typeof avatarId === "string" && AVATARS.some((a) => a.id === avatarId)) {
      target.avatarId = avatarId;
    }
    return { ok: true, player: target };
  }

  movePlayerSeat(actorUid, targetUid, delta) {
    if (actorUid !== this.hostUid) return { ok: false, error: "仅房主可调整环座顺序" };
    if (this.state.phase !== "LOBBY") return { ok: false, error: "开局前才可调整座次环" };
    const idx = this.state.players.findIndex((p) => p.uid === targetUid);
    if (idx < 0) return { ok: false, error: "未找到该成员" };
    const n = this.state.players.length;
    if (n <= 1) return { ok: true };
    const nextIdx = (idx + delta + n) % n;
    [this.state.players[idx], this.state.players[nextIdx]] = [
      this.state.players[nextIdx],
      this.state.players[idx],
    ];
    return { ok: true };
  }

  reorderPlayerSeat(actorUid, fromIndex, toIndex) {
    if (actorUid !== this.hostUid) return { ok: false, error: "仅房主可拖动排序" };
    if (this.state.phase !== "LOBBY") return { ok: false, error: "开局前才可调整座次环" };
    const n = this.state.players.length;
    if (
      !Number.isInteger(fromIndex) ||
      !Number.isInteger(toIndex) ||
      fromIndex < 0 ||
      fromIndex >= n ||
      toIndex < 0 ||
      toIndex >= n ||
      fromIndex === toIndex
    ) {
      return { ok: true };
    }
    const [moved] = this.state.players.splice(fromIndex, 1);
    this.state.players.splice(toIndex, 0, moved);
    return { ok: true };
  }

  // ---------- Game Lifecycle ----------

  startGame(actorUid, customDeck = null) {
    if (actorUid !== this.hostUid) return { ok: false, error: "仅房主可以开始游戏" };
    if (this.state.players.length < 2) {
      return { ok: false, error: "至少需要 2 名成员成环才能开局（可添加虚拟成员测试）" };
    }
    this._deck = Array.isArray(customDeck) ? [...customDeck] : createShuffledDeck();
    this.state.deckNumber = 1;
    this.state.round = 1;
    this.state.remainingCount = this._deck.length;

    // Reset player round states & start from Host's seat in the ring
    const hostIdx = Math.max(
      0,
      this.state.players.findIndex((p) => p.isHost)
    );
    this.state.turnIndex = hostIdx;
    for (const p of this.state.players) {
      p.inToilet = false;
      p.hand = createEmptyHand();
      p.stats = createEmptyStats();
    }
    this.state.statuses = {
      ladyUid: null,
      psychoUid: null,
      nextKingAmount: {
        key: "half",
        label: "半杯",
        cups: 0.5,
        setByUid: null,
      },
    };
    this.state.currentCard = null;
    this.state.activeMinigame = null;
    this.state.pendingPenalty = null;
    this.state.activeInterrupt = null;
    this.state.phase = "TURN_READY";
    this._addLog("🎉", `洗牌完成（52张，牌堆全员保密）！从房主 ${this.state.players[hostIdx].name} 开始顺时针抽牌`);
    return { ok: true };
  }

  reshuffleNextDeck(actorUid, customDeck = null) {
    if (actorUid !== this.hostUid) return { ok: false, error: "仅房主可重洗新牌" };
    this._deck = Array.isArray(customDeck) ? [...customDeck] : createShuffledDeck();
    this.state.deckNumber += 1;
    this.state.remainingCount = this._deck.length;
    this.state.currentCard = null;
    this.state.activeMinigame = null;
    this.state.pendingPenalty = null;
    this.state.phase = "TURN_READY";
    this._addLog("🃏", `房主重洗第 ${this.state.deckNumber} 副牌（52张），继续酒局！`);
    return { ok: true };
  }

  returnToLobby(actorUid) {
    if (actorUid !== this.hostUid) return { ok: false, error: "仅房主可返回大厅" };
    this.state.phase = "LOBBY";
    this.state.currentCard = null;
    this.state.activeMinigame = null;
    this.state.pendingPenalty = null;
    this.state.activeInterrupt = null;
    this._addLog("🏠", "房主结束了本局，返回大厅调整座次");
    return { ok: true };
  }

  // ---------- Core Card Draw & Resolution ----------

  drawCard(actorUid) {
    if (this.state.phase !== "TURN_READY") {
      return { ok: false, error: "当前阶段不可抽牌" };
    }
    if (this.state.activeInterrupt) {
      return { ok: false, error: "请先结算正在进行的捂鼻子警报！" };
    }

    const current = this.getCurrentPlayer();
    if (!current) return { ok: false, error: "无当前回合玩家" };
    if (!this._canActAs(actorUid, current.uid)) {
      return { ok: false, error: `现在轮到 ${current.name} 抽牌` };
    }
    if (this._deck.length === 0) {
      this.state.phase = "DECK_EMPTY";
      this.state.remainingCount = 0;
      return { ok: true };
    }

    const card = this._deck.pop();
    this.state.remainingCount = this._deck.length;
    const rule = CARD_RULES[card.rank];

    this.state.currentCard = {
      ...card,
      drawnByUid: current.uid,
    };

    const cardText = `${card.symbol}${card.rank}（${rule.title}）`;

    // Dispatch by rank category
    if (card.rank === "A") {
      this.state.phase = "PICK_TARGET";
      this._addLog("🎯", `${current.name} 抽到了 ${cardText}，请指定 1 人喝！`);
      return { ok: true, fx: { kind: "card-draw", card } };
    }

    if (card.rank === "2") {
      const prevLady = this.state.statuses.ladyUid
        ? this.getPlayer(this.state.statuses.ladyUid)
        : null;
      this.state.statuses.ladyUid = current.uid;
      this.state.phase = "CARD_ACK";
      const replaceTip =
        prevLady && prevLady.uid !== current.uid ? `（顶替了 ${prevLady.name}）` : "";
      this._addLog("🥂", `${current.name} 抽到了 ${cardText}，成为新任小姐${replaceTip}！`);
      return { ok: true, fx: { kind: "card-draw", card } };
    }

    if (card.rank === "10") {
      const prevPsycho = this.state.statuses.psychoUid
        ? this.getPlayer(this.state.statuses.psychoUid)
        : null;
      this.state.statuses.psychoUid = current.uid;
      this.state.phase = "CARD_ACK";
      const replaceTip =
        prevPsycho && prevPsycho.uid !== current.uid ? `（顶替了 ${prevPsycho.name}）` : "";
      this._addLog("🤪", `${current.name} 抽到了 ${cardText}，成为新任精神病${replaceTip}！千万别和 TA 说话！`);
      return { ok: true, fx: { kind: "card-draw", card } };
    }

    if (card.rank === "4") {
      current.hand.freeDrink += 1;
      this.state.phase = "CARD_ACK";
      this._addLog("🛡️", `${current.name} 抽到了 ${cardText}，已收入私密手牌区！`);
      return { ok: true, fx: { kind: "card-draw", card } };
    }

    if (card.rank === "5") {
      current.hand.noseTouch += 1;
      this.state.phase = "CARD_ACK";
      this._addLog("👃", `${current.name} 抽到了 ${cardText}，已收入私密手牌区（随时可发动）！`);
      return { ok: true, fx: { kind: "card-draw", card } };
    }

    if (card.rank === "8") {
      current.hand.toilet += 1;
      this.state.phase = "CARD_ACK";
      this._addLog("🚽", `${current.name} 抽到了 ${cardText}，已收入私密手牌区（随时可上厕所）！`);
      return { ok: true, fx: { kind: "card-draw", card } };
    }

    if (card.rank === "3" || card.rank === "6" || card.rank === "9") {
      this.state.activeMinigame = {
        type: "SAN_YUAN",
        ownerUid: current.uid,
        topic: "",
        startNum: null,
      };
      this.state.phase = "MINIGAME_SETUP";
      this._addLog("🌳", `${current.name} 抽到了 ${cardText}，请设定「逛三园」主题！`);
      return { ok: true, fx: { kind: "card-draw", card } };
    }

    if (card.rank === "7") {
      this.state.activeMinigame = {
        type: "SEVEN",
        ownerUid: current.uid,
        topic: "",
        startNum: 1,
      };
      this.state.phase = "MINIGAME_SETUP";
      this._addLog("👏", `${current.name} 抽到了 ${cardText}，请设定「逢七过」起始数字！`);
      return { ok: true, fx: { kind: "card-draw", card } };
    }

    if (card.rank === "J" || card.rank === "Q") {
      // Facing inward around a clockwise (#1 -> #2 -> ... -> #N) round table:
      // Left hand (J) = clockwise next seat (+1), Right hand (Q) = counterclockwise prev seat (-1).
      const step = card.rank === "J" ? +1 : -1;
      const targetIdx = this._findNeighborIndex(this.state.turnIndex, step);
      const target = this.state.players[targetIdx];
      const dirWord = card.rank === "J" ? "左手边" : "右手边";
      this.state.pendingPenalty = {
        id: makeId("pen"),
        sourceCard: card.rank,
        reason: `${current.name} 抽到 ${cardText}，${dirWord}邻座受罚`,
        targetUid: target.uid,
        actorUid: current.uid,
        amount: { key: "full", label: "一杯", cups: 1 },
        canUseFour: target.hand.freeDrink > 0,
      };
      this.state.phase = "PENALTY_RESOLVE";
      this._addLog(
        card.rank === "J" ? "⬅️" : "➡️",
        `${current.name} 抽到 ${cardText} → ${dirWord}的 ${target.name} 接受惩罚（一杯）！`
      );
      return { ok: true, fx: { kind: "penalty-alert", targetUid: target.uid, fromUid: current.uid, card } };
    }

    if (card.rank === "K") {
      this.state.phase = "K_CHOOSE_AMOUNT";
      const curAmt = this.state.statuses.nextKingAmount;
      this._addLog(
        "👑",
        `${current.name} 抽到了 ${cardText}！需喝下当前 K 酒量【${curAmt.label}】，并指定下一位抽到 K 的人喝多少！`
      );
      return { ok: true, fx: { kind: "card-draw", card } };
    }

    return { ok: true };
  }

  acknowledgeCard(actorUid) {
    if (this.state.phase !== "CARD_ACK") return { ok: false, error: "当前无需确认" };
    const drawerUid = this.state.currentCard?.drawnByUid;
    if (!this._canActAs(actorUid, drawerUid)) {
      return { ok: false, error: "等待抽牌者或房主确认" };
    }
    this._advanceTurn();
    return { ok: true };
  }

  pickTargetForA(actorUid, targetUid) {
    if (this.state.phase !== "PICK_TARGET") return { ok: false, error: "当前不是指定阶段" };
    const drawerUid = this.state.currentCard?.drawnByUid;
    if (!this._canActAs(actorUid, drawerUid)) return { ok: false, error: "等待抽牌者或房主指定" };
    const target = this.getPlayer(targetUid);
    if (!target) return { ok: false, error: "目标不存在" };
    if (target.inToilet) return { ok: false, error: `${target.name} 正在上厕所离环，无法指定` };

    const drawer = this.getPlayer(drawerUid);
    this.state.pendingPenalty = {
      id: makeId("pen"),
      sourceCard: "A",
      reason: `${drawer?.name || "抽牌者"} 抽到 A 指定 ${target.name} 喝`,
      targetUid: target.uid,
      actorUid: drawerUid,
      amount: { key: "full", label: "一杯", cups: 1 },
      canUseFour: target.hand.freeDrink > 0,
    };
    this.state.phase = "PENALTY_RESOLVE";
    this._addLog("🎯", `${drawer?.name} 指定了 ${target.name} 接受惩罚（一杯）！`);
    return { ok: true, fx: { kind: "penalty-alert", targetUid: target.uid } };
  }

  startMinigame(actorUid, { topic = "", startNum = 1 } = {}) {
    if (this.state.phase !== "MINIGAME_SETUP" || !this.state.activeMinigame) {
      return { ok: false, error: "当前不在小游戏设置阶段" };
    }
    const mg = this.state.activeMinigame;
    if (!this._canActAs(actorUid, mg.ownerUid)) {
      return { ok: false, error: "等待发起者或房主设定" };
    }
    const owner = this.getPlayer(mg.ownerUid);

    if (mg.type === "SAN_YUAN") {
      const cleanTopic = String(topic || "").trim().slice(0, 20);
      if (!cleanTopic) return { ok: false, error: "请输入或选择一个逛三园主题" };
      mg.topic = cleanTopic;
      mg.startedAt = Date.now();
      this.state.phase = "MINIGAME_ACTIVE";
      this._addLog("🌳", `全员进入「逛三园」：主题【${cleanTopic}】（由 ${owner?.name} 发起）`);
      return { ok: true, fx: { kind: "minigame-start", type: "SAN_YUAN", topic: cleanTopic } };
    }

    if (mg.type === "SEVEN") {
      const num = Math.max(1, Math.min(999, Math.floor(Number(startNum) || 1)));
      mg.startNum = num;
      mg.startedAt = Date.now();
      this.state.phase = "MINIGAME_ACTIVE";
      this._addLog("👏", `全员进入「逢七过」：从数字【${num}】开始报数，逢 7 或 7 的倍数拍手！`);
      return { ok: true, fx: { kind: "minigame-start", type: "SEVEN", startNum: num } };
    }

    return { ok: false, error: "未知小游戏类型" };
  }

  finishMinigameLoser(actorUid, loserUid) {
    if (this.state.phase !== "MINIGAME_ACTIVE" || !this.state.activeMinigame) {
      return { ok: false, error: "当前没有进行中的全员小游戏" };
    }
    const mg = this.state.activeMinigame;
    if (!this._canActAs(actorUid, mg.ownerUid)) {
      return { ok: false, error: "等待发起者或房主记录谁断掉了" };
    }
    const loser = this.getPlayer(loserUid);
    if (!loser) return { ok: false, error: "未找到该成员" };
    if (loser.inToilet) return { ok: false, error: `${loser.name} 正在上厕所离环` };

    const label =
      mg.type === "SAN_YUAN"
        ? `逛三园（${mg.topic}）断掉`
        : `逢七过（从 ${mg.startNum} 开始）出错`;

    this.state.pendingPenalty = {
      id: makeId("pen"),
      sourceCard: this.state.currentCard?.rank || (mg.type === "SAN_YUAN" ? "3" : "7"),
      reason: `${loser.name} 在${label}`,
      targetUid: loser.uid,
      actorUid: mg.ownerUid,
      amount: { key: "full", label: "一杯", cups: 1 },
      canUseFour: loser.hand.freeDrink > 0,
    };
    this.state.phase = "PENALTY_RESOLVE";
    this._addLog("💥", `${loser.name} 在${label}，接受惩罚（一杯）！`);
    return { ok: true, fx: { kind: "penalty-alert", targetUid: loser.uid } };
  }

  chooseNextKingAmount(actorUid, { key, label, cups }) {
    if (this.state.phase !== "K_CHOOSE_AMOUNT") {
      return { ok: false, error: "当前不在 K 指定酒量阶段" };
    }
    const drawerUid = this.state.currentCard?.drawnByUid;
    if (!this._canActAs(actorUid, drawerUid)) {
      return { ok: false, error: "等待抽到 K 的玩家或房主指定下张 K 酒量" };
    }
    const drawer = this.getPlayer(drawerUid);
    const preset = K_AMOUNT_PRESETS.find((p) => p.key === key);
    const nextAmount = preset
      ? { ...preset, setByUid: drawerUid }
      : {
          key: "custom",
          label: String(label || "一杯").trim().slice(0, 12) || "一杯",
          cups: Math.max(0, Math.min(5, Number(cups) || 1)),
          setByUid: drawerUid,
        };

    const drinkNow = { ...this.state.statuses.nextKingAmount };
    this.state.statuses.nextKingAmount = nextAmount;

    this._addLog("👑", `${drawer?.name} 指定下一位抽到 K 的人喝【${nextAmount.label}】！`);

    // If current K amount is 0, drawer escapes drinking and proceeds directly
    if (drinkNow.cups === 0) {
      this._addLog("🍀", `上一位国王设定为【${drinkNow.label}】，${drawer?.name} 幸运免喝！`);
      this._advanceTurn();
      return { ok: true, fx: { kind: "lucky-zero", targetUid: drawerUid } };
    }

    this.state.pendingPenalty = {
      id: makeId("pen"),
      sourceCard: "K",
      reason: `${drawer?.name} 抽到 K 自饮当前国王酒量`,
      targetUid: drawerUid,
      actorUid: drawerUid,
      amount: drinkNow,
      canUseFour: (drawer?.hand.freeDrink || 0) > 0,
    };
    this.state.phase = "PENALTY_RESOLVE";
    return { ok: true, fx: { kind: "penalty-alert", targetUid: drawerUid } };
  }

  resolvePenalty(actorUid, { penaltyId, useFour = false } = {}) {
    // Check interrupt penalty (from 5 Nose Touch) first
    if (
      this.state.activeInterrupt &&
      this.state.activeInterrupt.penalty &&
      this.state.activeInterrupt.penalty.id === penaltyId
    ) {
      const pen = this.state.activeInterrupt.penalty;
      const target = this.getPlayer(pen.targetUid);
      if (!target) return { ok: false, error: "受罚者不存在" };
      if (!this._canActAs(actorUid, target.uid)) {
        return { ok: false, error: `等待 ${target.name} 或房主确认` };
      }

      let ladyPrompt = null;
      if (useFour) {
        if (target.hand.freeDrink <= 0) return { ok: false, error: "没有免喝牌 (4)" };
        target.hand.freeDrink -= 1;
        target.stats.dodgedByFour += 1;
        this._addLog("🛡️", `${target.name} 打出免喝牌 (4)，成功抵消捂鼻子罚酒！`);
      } else {
        target.stats.drinks = Number((target.stats.drinks + pen.amount.cups).toFixed(2));
        target.stats.penalties += 1;
        this._addLog("🍺", `${target.name} 喝下了捂鼻子惩罚（${pen.amount.label}）`);
        ladyPrompt = this._buildLadyPromptIfNeeded(pen);
      }
      this.state.activeInterrupt = null;
      return { ok: true, ladyPrompt, fx: { kind: useFour ? "dodge-four" : "drank", targetUid: target.uid } };
    }

    // Main turn penalty
    if (this.state.phase !== "PENALTY_RESOLVE" || !this.state.pendingPenalty) {
      return { ok: false, error: "当前没有待结算的惩罚" };
    }
    const pen = this.state.pendingPenalty;
    if (penaltyId && pen.id !== penaltyId) {
      return { ok: false, error: "惩罚事件已过期" };
    }
    const target = this.getPlayer(pen.targetUid);
    if (!target) return { ok: false, error: "受罚者不存在" };
    if (!this._canActAs(actorUid, target.uid)) {
      return { ok: false, error: `等待 ${target.name} 或房主确认` };
    }

    let ladyPrompt = null;
    if (useFour) {
      if (target.hand.freeDrink <= 0) return { ok: false, error: "你没有免喝牌 (4)" };
      target.hand.freeDrink -= 1;
      target.stats.dodgedByFour += 1;
      this._addLog("🛡️", `${target.name} 打出免喝牌 (4)，逃过本次罚酒（${pen.amount.label}）！`);
    } else {
      target.stats.drinks = Number((target.stats.drinks + pen.amount.cups).toFixed(2));
      target.stats.penalties += 1;
      this._addLog("🍺", `${target.name} 确认受罚，喝下【${pen.amount.label}】！`);
      ladyPrompt = this._buildLadyPromptIfNeeded(pen);
    }

    this._advanceTurn();
    return {
      ok: true,
      ladyPrompt,
      fx: { kind: useFour ? "dodge-four" : "drank", targetUid: target.uid },
    };
  }

  // ---------- Asynchronous Hand Cards (5 & 8) & Passive Status (2 & 10) ----------

  playNoseTouch(actorUid, ownerUid = actorUid) {
    if (this.state.phase === "LOBBY" || this.state.phase === "DECK_EMPTY") {
      return { ok: false, error: "请先开始游戏" };
    }
    if (this.state.activeInterrupt) {
      return { ok: false, error: "当前已有捂鼻子警报正在结算" };
    }
    const owner = this.getPlayer(ownerUid);
    if (!owner) return { ok: false, error: "玩家不存在" };
    if (!this._canActAs(actorUid, owner.uid)) return { ok: false, error: "无权代发手牌" };
    if (owner.inToilet) return { ok: false, error: "上厕所离环期间无法发动" };
    if (owner.hand.noseTouch <= 0) return { ok: false, error: "你没有捂鼻子牌 (5)" };

    owner.hand.noseTouch -= 1;
    this.state.activeInterrupt = {
      type: "NOSE_TOUCH",
      actorUid: owner.uid,
      startedAt: Date.now(),
      penalty: null,
    };
    this._addLog("👃", `${owner.name} 突然发动了【5 捂鼻子】！全员快捂鼻子！`);
    return { ok: true, fx: { kind: "nose-alarm", actorUid: owner.uid } };
  }

  pickNoseTouchLoser(actorUid, loserUid) {
    const intr = this.state.activeInterrupt;
    if (!intr || intr.type !== "NOSE_TOUCH" || intr.penalty) {
      return { ok: false, error: "当前不在捂鼻子选人阶段" };
    }
    if (!this._canActAs(actorUid, intr.actorUid)) {
      return { ok: false, error: "等待发动者或房主点选最后没捂鼻子的人" };
    }
    const loser = this.getPlayer(loserUid);
    if (!loser) return { ok: false, error: "目标不存在" };
    if (loser.inToilet) return { ok: false, error: `${loser.name} 正在上厕所离环` };

    const actor = this.getPlayer(intr.actorUid);
    intr.penalty = {
      id: makeId("nosepen"),
      sourceCard: "5",
      reason: `${actor?.name} 发动捂鼻子，${loser.name} 最后一个没捂`,
      targetUid: loser.uid,
      actorUid: intr.actorUid,
      amount: { key: "full", label: "一杯", cups: 1 },
      canUseFour: loser.hand.freeDrink > 0,
    };
    this._addLog("👃", `捂鼻子结算：${loser.name} 慢了一步，接受惩罚（一杯）！`);
    return { ok: true, fx: { kind: "penalty-alert", targetUid: loser.uid } };
  }

  useToiletCard(actorUid, ownerUid = actorUid) {
    if (this.state.phase === "LOBBY" || this.state.phase === "DECK_EMPTY") {
      return { ok: false, error: "请先开始游戏" };
    }
    const owner = this.getPlayer(ownerUid);
    if (!owner) return { ok: false, error: "玩家不存在" };
    if (!this._canActAs(actorUid, owner.uid)) return { ok: false, error: "无权代发手牌" };
    if (owner.inToilet) return { ok: false, error: "你已经在上厕所了" };
    if (owner.hand.toilet <= 0) return { ok: false, error: "你没有上厕所牌 (8)" };
    if (this.getActivePlayers().length <= 2) {
      return { ok: false, error: "环内至少需保留 2 位在场玩家才能离席" };
    }

    owner.hand.toilet -= 1;
    owner.inToilet = true;
    this._addLog("🚽", `${owner.name} 打出【8 上厕所】，暂时离环（轮次与左右喝自动跳过）`);

    // If it was currently their TURN_READY before drawing, smoothly pass turn to next active seat
    const cur = this.getCurrentPlayer();
    if (this.state.phase === "TURN_READY" && cur && cur.uid === owner.uid) {
      this.state.turnIndex = this._findNeighborIndex(this.state.turnIndex, +1);
    }
    return { ok: true, fx: { kind: "toilet-leave", targetUid: owner.uid } };
  }

  returnFromToilet(actorUid, ownerUid = actorUid) {
    const owner = this.getPlayer(ownerUid);
    if (!owner) return { ok: false, error: "玩家不存在" };
    if (!this._canActAs(actorUid, owner.uid)) return { ok: false, error: "无权操作" };
    if (!owner.inToilet) return { ok: false, error: "玩家已在环内" };
    owner.inToilet = false;
    this._addLog("🚶", `${owner.name} 上完厕所归来，重新回到成员环！`);
    return { ok: true, fx: { kind: "toilet-return", targetUid: owner.uid } };
  }

  respondLadyAccompany(actorUid, { ladyUid = actorUid, drank = true, cups = 1, victimName = "" } = {}) {
    if (this.state.statuses.ladyUid !== ladyUid) {
      return { ok: false, error: "你当前不是小姐牌 (2) 持有者" };
    }
    if (!this._canActAs(actorUid, ladyUid)) return { ok: false, error: "无权操作" };
    const lady = this.getPlayer(ladyUid);
    if (!lady) return { ok: false, error: "玩家不存在" };

    if (drank) {
      const addCups = Math.max(0.25, Number(cups) || 1);
      lady.stats.ladyAccompany += 1;
      lady.stats.drinks = Number((lady.stats.drinks + addCups).toFixed(2));
      this._addLog(
        "🥂",
        `小姐 ${lady.name} 主动记录：陪 ${victimName || "受罚者"} 喝了一杯！`
      );
      return { ok: true, fx: { kind: "lady-drank", targetUid: lady.uid } };
    }
    return { ok: true };
  }

  reportPsychoTalk(actorUid, victimUid = actorUid) {
    const psychoUid = this.state.statuses.psychoUid;
    if (!psychoUid) return { ok: false, error: "当前场上还没有精神病 (10)" };
    if (victimUid === psychoUid) return { ok: false, error: "精神病本人不会被自己坑到" };
    if (!this._canActAs(actorUid, victimUid)) return { ok: false, error: "无权操作" };
    const victim = this.getPlayer(victimUid);
    const psycho = this.getPlayer(psychoUid);
    if (!victim || !psycho) return { ok: false, error: "玩家不存在" };

    victim.stats.psychoTrapped += 1;
    victim.stats.drinks = Number((victim.stats.drinks + 1).toFixed(2));
    this._addLog(
      "🤪",
      `${victim.name} 没忍住和精神病 ${psycho.name} 说话了，自罚一杯！`
    );
    return {
      ok: true,
      fx: {
        kind: "psycho-caught",
        fromUid: victim.uid,
        toUid: psycho.uid,
        victimName: victim.name,
        psychoName: psycho.name,
      },
    };
  }

  // ---------- Privacy-Preserving Snapshot Serialization ----------

  /**
   * Produces the view for a specific player:
   * - Never leaks `_deck` order or next cards.
   * - Hides other real players' private hand counts (`4 / 5 / 8`).
   */
  getStateForViewer(viewerUid) {
    const isHostViewer = viewerUid === this.hostUid;
    return {
      rev: this.state.rev,
      phase: this.state.phase,
      deckNumber: this.state.deckNumber,
      round: this.state.round,
      remainingCount: this.state.remainingCount,
      turnIndex: this.state.turnIndex,
      statuses: {
        ladyUid: this.state.statuses.ladyUid,
        psychoUid: this.state.statuses.psychoUid,
        nextKingAmount: { ...this.state.statuses.nextKingAmount },
      },
      currentCard: this.state.currentCard ? { ...this.state.currentCard } : null,
      activeMinigame: this.state.activeMinigame ? { ...this.state.activeMinigame } : null,
      pendingPenalty: this.state.pendingPenalty ? { ...this.state.pendingPenalty } : null,
      activeInterrupt: this.state.activeInterrupt
        ? {
            ...this.state.activeInterrupt,
            penalty: this.state.activeInterrupt.penalty
              ? { ...this.state.activeInterrupt.penalty }
              : null,
          }
        : null,
      logs: this.state.logs.slice(0, 25),
      players: this.state.players.map((p) => {
        const canSeeHand = p.uid === viewerUid || (isHostViewer && p.isVirtual);
        return {
          uid: p.uid,
          name: p.name,
          avatarId: p.avatarId,
          isHost: p.isHost,
          isVirtual: p.isVirtual,
          online: p.online,
          inToilet: p.inToilet,
          hand: canSeeHand ? { ...p.hand } : null,
          stats: { ...p.stats },
        };
      }),
    };
  }

  exportSnapshot() {
    return {
      deck: this._deck,
      state: this.state,
      virtualCounter: this._virtualCounter,
      logSeq: this._logSeq,
    };
  }
}
