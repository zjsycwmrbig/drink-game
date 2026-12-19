import { resolveRepoId, RepoStorage } from "./lib/repo-storage.js";
import { LanPeer } from "./lib/lan-webrtc.js";

const INITIAL_GRID = [1, 0, 1, 0, 0, 0, 1, 0, 1];
let storage = null;
let peer = null;
let state = { grid: [...INITIAL_GRID], moves: 0, wins: 0 };

const boardEl = document.getElementById("board");
const movesEl = document.getElementById("moves");
const winsEl = document.getElementById("wins");
const nsLabelEl = document.getElementById("ns-label");
const lanStatusEl = document.getElementById("lan-status");
const roomCodeInput = document.getElementById("room-code-input");
let currentRepoId = "local/template";

function render() {
  movesEl.textContent = String(state.moves);
  winsEl.textContent = String(state.wins);
  boardEl.innerHTML = state.grid
    .map((v, i) => `<button class="cell ${v ? "on" : ""}" data-idx="${i}" aria-label="cell ${i}"></button>`)
    .join("");
}

function persist() {
  if (storage) storage.save(state);
}

function toggleAt(idx, fromRemote = false) {
  const r = Math.floor(idx / 3);
  const c = idx % 3;
  const coords = [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]];
  for (const [nr, nc] of coords) {
    if (nr >= 0 && nr < 3 && nc >= 0 && nc < 3) {
      const k = nr * 3 + nc;
      state.grid[k] = state.grid[k] ? 0 : 1;
    }
  }
  state.moves += 1;
  if (state.grid.every((v) => v === 1)) {
    state.wins += 1;
    setTimeout(() => {
      alert(`通关！总步数: ${state.moves}`);
      state.grid = [...INITIAL_GRID];
      state.moves = 0;
      persist();
      render();
    }, 80);
  }
  persist();
  render();
  if (!fromRemote && peer) {
    peer.send({ type: "toggle", idx });
  }
}

function ensurePeer() {
  if (peer) return peer;
  peer = new LanPeer({
    repoId: currentRepoId,
    maxPlayers: 2,
    maxCodeLength: 4,
    onDiagnostics: (info) => {
      if (info.note) {
        const mode = info.transport === "webrtc" ? "P2P直连" : info.transport === "relay" ? "中继" : "";
        const rtt = info.rttMs ? ` · ${info.rttMs}ms` : "";
        lanStatusEl.textContent = mode ? `${info.note}（${mode}${rtt}）` : info.note;
      }
    },
    onStatus: (s) => {
      const labels = {
        connecting: "连接信令中...",
        waiting: `等待对手加入（房间码 ${peer?.roomCode || ""}）`,
        connected: `已联机（房间码 ${peer?.roomCode || ""}）`,
        "room-full": "房间已满（仅限 2 人）",
        timeout: "连接超时，请检查房间码",
        disconnected: "已断开连接",
      };
      lanStatusEl.textContent = labels[s] || s;
    },
    onMessage: (msg) => {
      if (msg && msg.type === "toggle" && Number.isInteger(msg.idx)) {
        toggleAt(msg.idx, true);
      }
    },
  });
  return peer;
}

async function init() {
  const repoId = await resolveRepoId();
  currentRepoId = repoId;
  storage = new RepoStorage(repoId, 1);
  nsLabelEl.textContent = storage.key("default");

  const saved = storage.load();
  if (saved && Array.isArray(saved.grid) && saved.grid.length === 9) {
    state = saved;
  }
  render();

  boardEl.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-idx]");
    if (!btn) return;
    toggleAt(Number(btn.dataset.idx), false);
  });

  document.getElementById("reset-btn").addEventListener("click", () => {
    state.grid = [...INITIAL_GRID];
    state.moves = 0;
    persist();
    render();
  });

  document.getElementById("export-btn").addEventListener("click", () => {
    const blob = new Blob([storage.exportJSON(state)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${repoId.replace("/", "__")}-save.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  document.getElementById("import-input").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = storage.parseImportJSON(await file.text());
      state = imported;
      persist();
      render();
      alert("存档导入成功");
    } catch (err) {
      alert(`导入失败: ${err.message}`);
    }
    e.target.value = "";
  });

  document.getElementById("clear-save-btn").addEventListener("click", () => {
    storage.clear();
    state = { grid: [...INITIAL_GRID], moves: 0, wins: 0 };
    render();
  });

  document.getElementById("host-btn").addEventListener("click", async () => {
    try {
      const code = await ensurePeer().createRoom();
      roomCodeInput.value = code;
    } catch (err) {
      lanStatusEl.textContent = `创建失败: ${err.message}`;
    }
  });

  document.getElementById("join-btn").addEventListener("click", async () => {
    const code = roomCodeInput.value.trim();
    if (!code) return alert("请输入最多 4 位房间码");
    try {
      await ensurePeer().joinRoom(code);
    } catch (err) {
      lanStatusEl.textContent = `加入失败: ${err.message}`;
    }
  });
}

init();
