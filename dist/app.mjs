import { ALL_CARDS, CARD_BY_ID, DECK_BACKS, SHIELD_IDS, SHIELDS } from './engine/data.mjs';
import {
  applyAction,
  createGame,
  evaluatePlayerScore,
  getCardAt,
  getEffectiveCost,
  getPlayerDiscounts,
  getPurseLimit,
  getTableauBounds,
  getValidPlacements,
  isPurseCard,
  MAX_ROUNDS,
  previewRecruitScore,
  toNormalizedGrid,
} from './engine/game.mjs';
import { chooseAIAction } from './engine/ai.mjs';
import { sound } from './audio.mjs';
import { getT, loadLang, saveLang } from './i18n.mjs';
import {
  buildInviteUrl,
  checkOnlineHealth,
  clearOnlineSession,
  createOnlineRoom,
  fetchOnlineRoom,
  joinOnlineRoom,
  loadOnlineSession,
  roomPost,
  saveOnlineSession,
} from './online.mjs';

const LOCAL_SAVE_KEY = 'castle-combo.local.save.v3';

const ui = {
  lang: loadLang(),
  screen: 'home', // 'home' | 'lobby' | 'game'
  mode: 'local', // 'local' | 'online'
  playerCount: 3,
  expansions: { oubliette: true },
  seats: [
    { name: '你', isAI: false, difficulty: 'standard' },
    { name: '公爵 AI', isAI: true, difficulty: 'standard' },
    { name: '镇长 AI', isAI: true, difficulty: 'master' },
    { name: '主教 AI', isAI: true, difficulty: 'standard' },
    { name: '骑士 AI', isAI: true, difficulty: 'casual' },
  ],
  onlineAvailable: false,
  onlineName: '城堡旅人',
  onlineCodeInput: '',
  onlineSession: null,
  onlineSnapshot: null,
  pollTimer: null,

  state: null,
  history: [],
  selectedCard: null, // null | { loc: 'castle' | 'village', slot: 0 | 1 | 2 }
  recruitFaceDown: false,
  viewingPlayerIndex: null,
  showSoloModal: false,
  showOnlineModal: false,
  showRules: false,
  showDeckModal: false,
  deckFilter: 'all',
  deckShieldFilter: 'all', // 'all' | 1..6
  deckStatusFilter: 'all',
  deckSearch: '',
  showResultModal: false,
  lastPointsAward: null, // { delta, syncText }
  awardedSeeds: new Set(),
  memberStats: { wins: 0, gamesPlayed: 0, bestScore: 0 },
  cloudSyncedUserId: '',
  aiTimer: null,
};

const appEl = document.getElementById('app');
const toastEl = document.getElementById('toast-container');

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function showToast(msg, isError = false) {
  const el = document.createElement('div');
  el.className = `toast${isError ? ' error' : ''}`;
  el.textContent = msg;
  toastEl.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function saveLocalGame() {
  if (ui.mode !== 'local' || !ui.state) return;
  try {
    localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify({ state: ui.state, savedAt: Date.now() }));
  } catch {
    // ignore
  }
}

function loadLocalGame() {
  try {
    const raw = localStorage.getItem(LOCAL_SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (data?.state?.game === 'castle-combo') return data.state;
  } catch {
    // ignore
  }
  return null;
}

function clearLocalGame() {
  try {
    localStorage.removeItem(LOCAL_SAVE_KEY);
  } catch {
    // ignore
  }
}

function getMySeatIndex() {
  if (ui.mode === 'online' && ui.onlineSnapshot) {
    return ui.onlineSnapshot.you.seatIndex;
  }
  if (!ui.state) return 0;
  const cur = ui.state.players[ui.state.currentPlayer];
  if (cur && !cur.isAI) return ui.state.currentPlayer;
  const firstHuman = ui.state.players.findIndex((p) => !p.isAI);
  return firstHuman >= 0 ? firstHuman : 0;
}

function isMyTurn() {
  if (!ui.state || ui.state.phase !== 'playing') return false;
  if (ui.mode === 'online') {
    return ui.state.currentPlayer === getMySeatIndex();
  }
  const cur = ui.state.players[ui.state.currentPlayer];
  return Boolean(cur && !cur.isAI);
}

function stopAiTimer() {
  if (ui.aiTimer) {
    clearTimeout(ui.aiTimer);
    ui.aiTimer = null;
  }
}

function stopPolling() {
  if (ui.pollTimer) {
    clearInterval(ui.pollTimer);
    ui.pollTimer = null;
  }
}

function getHubUrl() {
  // If hosted under /game/castle-combo/ or /castle-combo/, link back to parent hub; on standalone port 8779 link to local hub 8781
  if (window.location.pathname.includes('/castle-combo')) return '../';
  return 'http://127.0.0.1:8781/';
}

function renderMemberButton() {
  const t = getT(ui.lang);
  const s = window.HubMember?.getState?.();
  if (s?.isMember && window.HubMember) {
    return `
      <button class="member-pill-btn" id="btn-member" title="${escapeHtml(t.memberHint)}">
        ${window.HubMember.renderAvatarHtml({ size: 22 })}
        <span>${escapeHtml(s.user.nickname)}</span>
        <span class="mb-pts">🪙${s.user.points}</span>
      </button>
    `;
  }
  const gPts = s?.guestPoints || 0;
  return `
    <button class="member-pill-btn" id="btn-member" title="${escapeHtml(t.memberHint)}">
      <span>👤</span>
      <span>${escapeHtml(t.guest)}</span>
      ${gPts > 0 ? `<span class="mb-pts">🪙${gPts}</span>` : ''}
    </button>
  `;
}

function syncMemberState(snap) {
  const s = snap || window.HubMember?.getState?.();
  if (s?.isMember && s.user?.id) {
    const nick = s.user.nickname;
    if (nick) {
      if (['你', 'You', '玩家 1', 'Player 1', ''].includes(ui.seats[0].name)) {
        ui.seats[0].name = nick;
      }
      if (['城堡旅人', 'Host', ''].includes(ui.onlineName)) {
        ui.onlineName = nick;
      }
    }
    if (ui.cloudSyncedUserId !== s.user.id && window.HubMember?.loadCloudSave) {
      ui.cloudSyncedUserId = s.user.id;
      void window.HubMember.loadCloudSave('castle-combo').then((res) => {
        const remote = res?.payload?.stats;
        if (remote && typeof remote === 'object') {
          ui.memberStats.wins = Math.max(ui.memberStats.wins, Number(remote.wins) || 0);
          ui.memberStats.gamesPlayed = Math.max(ui.memberStats.gamesPlayed, Number(remote.gamesPlayed) || 0);
          ui.memberStats.bestScore = Math.max(ui.memberStats.bestScore, Number(remote.bestScore) || 0);
        }
      }).catch(() => {});
    }
  } else {
    ui.cloudSyncedUserId = '';
  }
  render();
}

function awardMatchPoints(state) {
  if (!state || state.phase !== 'game-over' || !state.rankings) return;
  const dedupKey = `castle-combo:${state.seed}:${state.turnCount}`;
  if (ui.awardedSeeds.has(dedupKey)) return;
  ui.awardedSeeds.add(dedupKey);

  const myIdx = getMySeatIndex();
  const myRank = state.rankings.find((r) => r.playerIndex === myIdx);
  if (!myRank || myRank.isAI) return;

  const won = myRank.rank === 1;
  const hasDlc = Boolean(state.expansions?.oubliette);
  const hasMasterAi = state.players.some((p) => p.isAI && p.difficulty === 'master');
  const delta = (won ? 40 : 15) + (hasDlc ? 10 : 0) + (ui.mode === 'online' || hasMasterAi ? 10 : 0);

  ui.memberStats.gamesPlayed += 1;
  if (won) ui.memberStats.wins += 1;
  if (myRank.total > ui.memberStats.bestScore) ui.memberStats.bestScore = myRank.total;

  const t = getT(ui.lang);
  ui.lastPointsAward = { delta, syncText: t.pointsSyncing };

  if (window.HubMember?.saveCloudSave && window.HubMember.getState?.()?.isMember) {
    void window.HubMember.saveCloudSave('castle-combo', {
      stats: ui.memberStats,
      updatedAt: Date.now(),
    }).catch(() => {});
  }

  if (window.HubMember?.awardPoints) {
    const modeStr = hasDlc ? (ui.lang === 'en' ? 'Oubliette' : '地牢扩展') : (ui.lang === 'en' ? 'Base' : '基础版');
    const reason = ui.lang === 'en'
      ? `Castle Combo ${state.players.length}P ${won ? 'Victory' : 'Match'} (${modeStr})`
      : `城堡嘉年华 ${state.players.length}人局${won ? '胜局' : '完赛'}（${modeStr}）`;
    void window.HubMember.awardPoints({
      game: 'castle-combo',
      delta,
      reason,
      dedupKey,
    }).then((res) => {
      if (!ui.lastPointsAward) return;
      const tNow = getT(ui.lang);
      if (res?.mode === 'member') {
        const total = window.HubMember.getState?.()?.user?.points ?? res.points ?? 0;
        ui.lastPointsAward.syncText = tNow.pointsSynced(total);
      } else {
        ui.lastPointsAward.syncText = tNow.pointsGuest;
      }
      render();
    }).catch(() => {});
  }
}

function scheduleAiIfNeeded() {
  stopAiTimer();
  if (ui.mode !== 'local' || ui.screen !== 'game' || !ui.state || ui.state.phase !== 'playing') return;
  const cur = ui.state.players[ui.state.currentPlayer];
  if (!cur?.isAI) return;

  ui.aiTimer = setTimeout(() => {
    if (ui.mode !== 'local' || !ui.state || ui.state.phase !== 'playing') return;
    const action = chooseAIAction(ui.state, cur.difficulty || 'standard');
    if (!action) return;
    const prevPhase = ui.state.phase;
    ui.state = applyAction(ui.state, action);
    if (action.type === 'recruit') {
      action.faceDown ? sound.playFaceDown() : sound.playPlace();
    } else {
      sound.playKey();
    }
    if (prevPhase !== 'game-over' && ui.state.phase === 'game-over') {
      ui.showResultModal = true;
      awardMatchPoints(ui.state);
      sound.playWin();
      clearLocalGame();
    } else {
      saveLocalGame();
    }
    render();
    scheduleAiIfNeeded();
  }, 480);
}

async function dispatchAction(action) {
  if (!isMyTurn()) return;
  if (ui.mode === 'local') {
    try {
      ui.history.push(structuredClone(ui.state));
      if (ui.history.length > 30) ui.history.shift();
      const prevPhase = ui.state.phase;
      ui.state = applyAction(ui.state, action);
      ui.selectedCard = null;
      ui.recruitFaceDown = false;
      ui.viewingPlayerIndex = null;

      if (action.type === 'recruit') {
        action.faceDown ? sound.playFaceDown() : sound.playPlace();
      } else {
        sound.playKey();
      }

      if (prevPhase !== 'game-over' && ui.state.phase === 'game-over') {
        ui.showResultModal = true;
        awardMatchPoints(ui.state);
        sound.playWin();
        clearLocalGame();
      } else {
        saveLocalGame();
      }
      render();
      scheduleAiIfNeeded();
    } catch (err) {
      showToast(err.message || '操作失败', true);
    }
    return;
  }

  try {
    const res = await roomPost(ui.onlineSession.roomId, 'action', ui.onlineSession.token, { action });
    if (action.type === 'recruit') {
      action.faceDown ? sound.playFaceDown() : sound.playPlace();
    } else {
      sound.playKey();
    }
    ui.selectedCard = null;
    ui.recruitFaceDown = false;
    applyOnlineSnapshot(res.snapshot);
  } catch (err) {
    showToast(err.message || '联机操作失败', true);
  }
}

function applyOnlineSnapshot(snap) {
  const prevPhase = ui.state?.phase;
  ui.onlineSnapshot = snap;
  if (snap.status === 'lobby') {
    ui.screen = 'lobby';
    ui.state = null;
    ui.showResultModal = false;
  } else {
    ui.screen = 'game';
    ui.state = snap.game;
    if (prevPhase !== 'game-over' && snap.game?.phase === 'game-over') {
      ui.showResultModal = true;
      awardMatchPoints(snap.game);
      sound.playWin();
    }
  }
  render();
}

function startPolling() {
  stopPolling();
  ui.pollTimer = setInterval(async () => {
    if (!ui.onlineSession) return;
    try {
      const rev = ui.onlineSnapshot?.revision ?? null;
      const res = await fetchOnlineRoom(ui.onlineSession.roomId, ui.onlineSession.token, rev);
      if (!res.unchanged && res.snapshot) {
        applyOnlineSnapshot(res.snapshot);
      }
    } catch (err) {
      if (err.status === 401 || err.status === 404) {
        stopPolling();
        clearOnlineSession();
        ui.onlineSession = null;
        ui.onlineSnapshot = null;
        ui.screen = 'home';
        showToast('房间已失效，已返回主界面。', true);
        render();
      }
    }
  }, 1400);
}

// ---------- Original Card Art Renderer ----------
function renderCardHtml(cardId, {
  faceDown = false,
  playerForCost = null,
  selectable = false,
  selected = false,
  vpBadge = null,
  purseGold = 0,
  slotAttr = '',
} = {}) {
  const card = CARD_BY_ID[cardId];
  if (faceDown) {
    const backSrc = card?.deck === 'castle' ? DECK_BACKS.castle : DECK_BACKS.village;
    return `
      <div class="cc-card" title="暗置牌：+6 金币、+2 钥匙，终局 0 分">
        <img class="cc-card-art" src="${backSrc}" alt="暗置牌卡背" loading="lazy" />
        <div class="facedown-pill">暗置 · +6金 +2匙</div>
      </div>
    `;
  }
  if (!card) return '';

  let costOverlay = '';
  let unaffordable = false;
  if (playerForCost) {
    const eff = getEffectiveCost(playerForCost, card);
    unaffordable = playerForCost.gold < eff;
    if (unaffordable) {
      costOverlay = `<div class="cc-cost-override too-expensive">需 ${eff} 金</div>`;
    } else if (eff < card.cost) {
      costOverlay = `<div class="cc-cost-override discounted">折后 ${eff} 金</div>`;
    }
  }

  const pursePill =
    vpBadge !== null && isPurseCard(card)
      ? `<div class="cc-purse-pill">💰 ${purseGold}/${getPurseLimit(card)}</div>`
      : '';

  const dlcPill = card.expansion === 'oubliette' ? `<div class="cc-dlc-pill">🔒 地牢</div>` : '';

  const classes = [
    'cc-card',
    selectable ? 'selectable' : '',
    selected ? 'selected' : '',
    unaffordable && selectable ? 'unaffordable' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return `
    <div class="${classes}" ${slotAttr} title="【${escapeHtml(card.name)}】原价 ${card.cost} 金｜${escapeHtml(card.instantText)}｜${escapeHtml(card.scoringText)}">
      <img class="cc-card-art" src="${card.image}" alt="${escapeHtml(card.name)}" loading="lazy" />
      ${costOverlay}
      ${vpBadge !== null ? `<div class="vp-float">+${vpBadge} 分</div>` : ''}
      ${pursePill}
      ${dlcPill}
      <div class="cc-name-hover">
        <strong>${escapeHtml(card.name)}</strong><br/>
        ⚡ ${escapeHtml(card.instantText)}<br/>
        📜 ${escapeHtml(card.scoringText)}
      </div>
    </div>
  `;
}

// ---------- Screens ----------
function renderHome() {
  const t = getT(ui.lang);
  document.title = t.pageTitle;
  const saved = loadLocalGame();

  appEl.innerHTML = `
    <div class="hero-wrap">
      <div class="home-topbar">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <a class="hub-back-link" href="${getHubUrl()}" data-play-hub-back>${escapeHtml(t.backHub)}</a>
          <div class="home-brand-chip">
            <img class="home-brand-logo" src="./assets/favicon.png" alt="Castle Combo" />
            <span>${escapeHtml(t.brand)}</span>
          </div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          ${renderMemberButton()}
          <button class="btn btn-secondary btn-sm" id="btn-toggle-lang">🌐 ${ui.lang === 'zh' ? 'EN' : '中文'}</button>
          <button class="btn btn-secondary btn-sm" id="btn-toggle-sfx">${sound.enabled ? t.sfxOn : t.sfxOff}</button>
        </div>
      </div>

      <div class="hero-banner">
        <!-- Landscape Cover (Desktop): Official Castle Combo Logo + 4 Cards (Castle Back+King | Village Back+Beggar King) -->
        <div class="cover-landscape">
          <img class="cover-logo" src="./assets/icons/logo-castle-combo.png" alt="Castle Combo" />
          <div class="cover-fans-row">
            <div class="cover-fan-pair pair-castle">
              <img class="cover-card card-back" src="./assets/backs/back-1.jpg" alt="Castle Back" />
              <img class="cover-card card-front" src="./assets/cards/card-31.jpg" alt="King" />
            </div>
            <div class="cover-fan-pair pair-village">
              <img class="cover-card card-back" src="./assets/backs/back-2.jpg" alt="Village Back" />
              <img class="cover-card card-front" src="./assets/cards/card-150.jpg" alt="Beggar King" />
            </div>
          </div>
        </div>

        <!-- Portrait Cover (Mobile / Narrow): Official Château Combo Vertical Box Art -->
        <div class="cover-portrait">
          <img src="./assets/icons/cover-portrait.png" alt="Castle Combo" />
        </div>

        <div class="hero-meta-bar">
          <p class="hero-sub">🏰 <strong>${escapeHtml(t.brand)}</strong> · ${escapeHtml(t.heroSub)}</p>
          <div class="hero-pills">
            <span class="hero-pill">${escapeHtml(t.pillOnline)}</span>
            <span class="hero-pill">${escapeHtml(t.pillGrid)}</span>
            <span class="hero-pill">${escapeHtml(t.pillAi)}</span>
          </div>
        </div>
      </div>

      <div class="entry-grid">
        <button class="entry-btn primary" id="btn-open-solo">
          <span class="entry-icon">⚔️</span>
          <span class="entry-title">${escapeHtml(t.btnSolo)}</span>
          <span class="entry-sub">${escapeHtml(t.btnSoloSub)}</span>
        </button>
        <button class="entry-btn" id="btn-open-online">
          <span class="entry-icon">🌐</span>
          <span class="entry-title">${escapeHtml(t.btnOnline)}</span>
          <span class="entry-sub">${escapeHtml(t.btnOnlineSub)}</span>
        </button>
        <button class="entry-btn" id="btn-open-deck">
          <span class="entry-icon">📚</span>
          <span class="entry-title">${escapeHtml(t.btnDeck)}</span>
          <span class="entry-sub">${escapeHtml(t.btnDeckSub)}</span>
        </button>
        <button class="entry-btn" id="btn-open-rules">
          <span class="entry-icon">📖</span>
          <span class="entry-title">${escapeHtml(t.btnRules)}</span>
          <span class="entry-sub">${escapeHtml(t.btnRulesSub)}</span>
        </button>
      </div>
    </div>
    ${ui.showSoloModal ? renderSoloModal(saved) : ''}
    ${ui.showOnlineModal ? renderOnlineModal() : ''}
    ${ui.showRules ? renderRulesModal() : ''}
    ${ui.showDeckModal ? renderDeckModal() : ''}
  `;
}

function renderSoloModal(saved) {
  const t = getT(ui.lang);
  const seatRows = [];
  for (let i = 0; i < ui.playerCount; i++) {
    const s = ui.seats[i];
    seatRows.push(`
      <div class="seat-row">
        <div class="seat-num">${i + 1}</div>
        <input class="input" data-seat-name="${i}" value="${escapeHtml(s.name)}" maxlength="16" />
        <select class="select" data-seat-type="${i}">
          <option value="human" ${!s.isAI ? 'selected' : ''}>${escapeHtml(t.humanPlayer)}</option>
          <option value="ai" ${s.isAI ? 'selected' : ''}>${escapeHtml(t.aiOpponent)}</option>
        </select>
        ${
          s.isAI
            ? `<select class="select" data-seat-diff="${i}">
                <option value="casual" ${s.difficulty === 'casual' ? 'selected' : ''}>${escapeHtml(t.diffCasual)}</option>
                <option value="standard" ${s.difficulty === 'standard' ? 'selected' : ''}>${escapeHtml(t.diffStandard)}</option>
                <option value="master" ${s.difficulty === 'master' ? 'selected' : ''}>${escapeHtml(t.diffMaster)}</option>
              </select>`
            : `<div style="font-size:12px;color:var(--text-muted);text-align:center;">${escapeHtml(t.localControl)}</div>`
        }
      </div>
    `);
  }

  return `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal-card">
        <div class="modal-header">
          <h2>${escapeHtml(t.soloModalTitle)}</h2>
          <button class="btn btn-secondary btn-sm" id="btn-close-modal">${escapeHtml(t.close)}</button>
        </div>
        <div class="exp-toggle-row">
          <button class="exp-card-btn ${!ui.expansions.oubliette ? 'active' : ''}" data-set-exp="base">
            <strong>${escapeHtml(t.expBaseTitle)}</strong>
            <span>${escapeHtml(t.expBaseSub)}</span>
          </button>
          <button class="exp-card-btn ${ui.expansions.oubliette ? 'active' : ''}" data-set-exp="oubliette">
            <strong>${escapeHtml(t.expDlcTitle)}</strong>
            <span>${escapeHtml(t.expDlcSub)}</span>
          </button>
        </div>
        <div class="count-bar">
          ${[2, 3, 4, 5]
            .map(
              (n) =>
                `<button class="count-btn ${ui.playerCount === n ? 'active' : ''}" data-set-count="${n}">${n} ${escapeHtml(t.playersUnit)}</button>`,
            )
            .join('')}
        </div>
        ${seatRows.join('')}
        <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap;">
          <button class="btn btn-primary" id="btn-start-local" style="flex:1;">${escapeHtml(t.startNewGame)}</button>
          ${saved ? `<button class="btn btn-secondary" id="btn-resume-local">${escapeHtml(t.resumeGame(saved.round))}</button>` : ''}
        </div>
      </div>
    </div>
  `;
}

function renderOnlineModal() {
  const t = getT(ui.lang);
  return `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal-card" style="max-width:480px;">
        <div class="modal-header">
          <h2>${escapeHtml(t.onlineModalTitle)}</h2>
          <button class="btn btn-secondary btn-sm" id="btn-close-modal">${escapeHtml(t.close)}</button>
        </div>
        <div class="online-box">
          <div style="font-size:13px;color:var(--text-muted);">
            ${escapeHtml(ui.onlineAvailable ? t.onlineReady : t.onlineOff)}
          </div>
          <div>
            <label style="font-size:12.5px;color:var(--text-muted);display:block;margin-bottom:5px;">${escapeHtml(t.nicknameLabel)}</label>
            <input class="input" id="input-online-name" value="${escapeHtml(ui.onlineName)}" maxlength="16" placeholder="${escapeHtml(t.nicknamePlaceholder)}" />
          </div>
          <button class="btn btn-primary" id="btn-create-room" ${ui.onlineAvailable ? '' : 'disabled'}>${escapeHtml(t.createRoom)}</button>
          <div class="divider"></div>
          <div style="display:flex;gap:8px;">
            <input class="input" id="input-room-code" value="${escapeHtml(ui.onlineCodeInput)}" maxlength="6" placeholder="${escapeHtml(t.roomCodePlaceholder)}" style="text-transform:uppercase;letter-spacing:2px;" />
            <button class="btn btn-secondary" id="btn-join-room" ${ui.onlineAvailable ? '' : 'disabled'}>${escapeHtml(t.joinRoom)}</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderLobby() {
  const snap = ui.onlineSnapshot;
  if (!snap) return renderHome();
  const inviteUrl = buildInviteUrl(snap.roomId, snap.publicOrigin);
  const oubOn = Boolean(snap.expansions?.oubliette);

  appEl.innerHTML = `
    <div class="panel lobby-card">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
        <h2 style="margin:0;">🌐 联机大厅 · 城堡嘉年华</h2>
        <button class="btn btn-danger btn-sm" id="btn-leave-room">离开房间</button>
      </div>
      <div style="font-size:12.5px;color:var(--text-muted);text-align:center;">分享房间码或邀请链接给好友（2–5 人）</div>
      <div class="room-code-big">${escapeHtml(snap.roomId)}</div>
      <div style="display:flex;gap:8px;margin-bottom:16px;">
        <input class="input" readonly value="${escapeHtml(inviteUrl)}" id="invite-url-input" />
        <button class="btn btn-secondary btn-sm" id="btn-copy-invite">复制链接</button>
      </div>

      <h3 style="font-size:14px;color:#fef3c7;margin:0 0 8px;">牌库版本</h3>
      <div class="exp-toggle-row">
        <button class="exp-card-btn ${!oubOn ? 'active' : ''}" data-room-exp="base" ${snap.you.isOwner ? '' : 'disabled'}>
          <strong>🏰 原版基础（78 卡）</strong>
          <span>39 城堡 + 39 村庄</span>
        </button>
        <button class="exp-card-btn ${oubOn ? 'active' : ''}" data-room-exp="oubliette" ${snap.you.isOwner ? '' : 'disabled'}>
          <strong>🔒 基础 + 地牢扩展（90 卡）</strong>
          <span>+12 张 Out of the Oubliette</span>
        </button>
      </div>

      <h3 style="font-size:14px;color:#fef3c7;margin:0 0 8px;">当前席位 (${snap.members.length} / 5)</h3>
      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;">
        ${snap.members
          .map(
            (m, i) => `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;border-radius:10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);">
            <div>
              <strong>#${i + 1} ${escapeHtml(m.name)}</strong>
              ${m.isOwner ? '<span class="hero-pill" style="margin-left:6px;color:#fde047;">房主</span>' : ''}
              ${m.isAI ? '<span class="hero-pill" style="margin-left:6px;">AI</span>' : ''}
            </div>
            ${
              snap.you.isOwner && m.id !== snap.you.id
                ? `<button class="btn btn-danger btn-sm" data-kick-id="${m.id}">移除</button>`
                : ''
            }
          </div>
        `,
          )
          .join('')}
      </div>

      ${
        snap.you.isOwner
          ? `<div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-secondary" id="btn-add-ai" ${snap.members.length >= 5 ? 'disabled' : ''}>+ 添加大师 AI</button>
              <button class="btn btn-primary" id="btn-start-online" style="flex:1;" ${snap.members.length < 2 ? 'disabled' : ''}>开始联机对局</button>
            </div>`
          : `<div style="text-align:center;color:var(--text-muted);font-size:13.5px;">等待房主开始游戏...</div>`
      }
    </div>
  `;
}

function renderGame() {
  const state = ui.state;
  if (!state) return renderHome();

  const myTurn = isMyTurn();
  const activePlayer = state.players[state.currentPlayer];
  const defaultViewIdx = ui.mode === 'online' ? getMySeatIndex() : state.currentPlayer;
  const viewIdx = ui.viewingPlayerIndex !== null ? ui.viewingPlayerIndex : defaultViewIdx;
  const viewedPlayer = state.players[viewIdx] || activePlayer;
  const viewingSelf = viewIdx === state.currentPlayer;

  const isGameOver = state.phase === 'game-over';
  const viewedScore = evaluatePlayerScore(viewedPlayer, state.players, viewIdx, { includeHandGold: isGameOver });
  const viewedDiscounts = getPlayerDiscounts(viewedPlayer);

  const renderMarketRow = (loc) => {
    const isActiveRow = state.messenger === loc;
    const isCastle = loc === 'castle';
    const deckLeft = state.deckCounts ? state.deckCounts[loc] : state.decks?.[loc]?.length ?? 0;
    const discardCnt = state.discardCounts ? state.discardCounts[loc] : state.discards?.[loc]?.length ?? 0;
    const cards = state.market[loc];
    const backImg = isCastle ? DECK_BACKS.castle : DECK_BACKS.village;
    const deckPileHtml =
      deckLeft > 0
        ? `
          <div class="deck-pile-card" title="${isCastle ? '城堡牌堆' : '村庄牌堆'}：剩余 ${deckLeft} 张，弃牌堆 ${discardCnt} 张">
            <img class="cc-card-art" src="${backImg}" alt="${isCastle ? '城堡牌堆' : '村庄牌堆'}" />
            <div class="deck-pile-badges">
              <span class="deck-pile-count">余 ${deckLeft} 张</span>
              ${discardCnt > 0 ? `<span class="deck-pile-discard">弃 ${discardCnt}</span>` : ''}
            </div>
          </div>
        `
        : `<div class="deck-pile-card empty">牌堆已空${discardCnt > 0 ? `<br/>弃 ${discardCnt}` : ''}</div>`;

    return `
      <div class="market-row ${loc} ${isActiveRow ? 'active-messenger' : 'inactive-messenger'}">
        <div class="market-header">
          <div class="market-title">
            <span>${isCastle ? '🏰 城堡区' : '🏘️ 村庄区'}</span>
            <span class="deck-count">牌堆余 ${deckLeft}${discardCnt > 0 ? ` · 弃牌 ${discardCnt}` : ''}</span>
          </div>
          ${
            isActiveRow
              ? `<span class="messenger-badge"><img class="icon-messenger" src="./assets/icons/messenger.png" alt="信使" /> 传令官在此</span>`
              : `<span class="deck-count">点击可预览得分 · 消耗 1 钥匙调遣后可招募</span>`
          }
        </div>
        <div class="market-cards">
          ${deckPileHtml}
          ${cards
            .map((cid, idx) => {
              if (!cid) return `<div class="grid-slot">已售罄</div>`;
              // Allow selecting cards on BOTH rows for score preview!
              const canSelect = myTurn && !state.pendingChoice && state.phase === 'playing';
              const isSelected = canSelect && ui.selectedCard?.loc === loc && ui.selectedCard?.slot === idx;
              return renderCardHtml(cid, {
                playerForCost: activePlayer,
                selectable: canSelect,
                selected: isSelected,
                slotAttr: canSelect ? `data-market-loc="${loc}" data-market-slot="${idx}"` : '',
              });
            })
            .join('')}
        </div>
      </div>
    `;
  };

  // Pending Choice Banner (e.g. Card #25 choice, discard for resource, Oubliette wipe/copy)
  let pendingChoiceHtml = '';
  if (state.pendingChoice && myTurn) {
    const pc = state.pendingChoice;
    pendingChoiceHtml = `
      <div class="choice-banner">
        <div class="choice-title">⚡ ${escapeHtml(pc.title)}</div>
        <div class="choice-options">
          ${pc.options
            .map(
              (o) =>
                `<button class="btn btn-primary btn-sm" data-choice-id="${escapeHtml(o.id)}">${escapeHtml(o.label)}</button>`,
            )
            .join('')}
        </div>
      </div>
    `;
  }

  // Recruit / Preview Bar
  const canUseKey = myTurn && !state.pendingChoice && !state.usedKeyThisTurn && activePlayer.keys > 0 && state.phase === 'playing';
  const selectedLoc = ui.selectedCard?.loc ?? null;
  const selectedSlot = ui.selectedCard?.slot ?? null;
  const selectedInMessengerRow = selectedLoc !== null && selectedLoc === state.messenger;

  let recruitBarHtml = '';
  if (myTurn && !state.pendingChoice && ui.selectedCard !== null && state.phase === 'playing') {
    const cid = state.market[selectedLoc]?.[selectedSlot];
    const card = CARD_BY_ID[cid];
    if (card) {
      const effCost = getEffectiveCost(activePlayer, card);
      const canAfford = activePlayer.gold >= effCost;
      if (selectedInMessengerRow && !canAfford && !ui.recruitFaceDown) ui.recruitFaceDown = true;

      if (selectedInMessengerRow) {
        recruitBarHtml = `
          <div class="recruit-bar">
            <div class="recruit-info">
              已选【<strong>${escapeHtml(card.name)}</strong>】— ${escapeHtml(card.instantText)}｜<strong>${escapeHtml(card.scoringText)}</strong>
            </div>
            <div class="recruit-toggle">
              <button class="btn btn-sm ${!ui.recruitFaceDown ? 'btn-primary' : 'btn-secondary'}" id="btn-mode-faceup" ${canAfford ? '' : 'disabled'}>
                明牌招募 (${effCost} 金)
              </button>
              <button class="btn btn-sm ${ui.recruitFaceDown ? 'btn-primary' : 'btn-secondary'}" id="btn-mode-facedown">
                暗置补给 (+6金 +2匙)
              </button>
              <button class="btn btn-sm btn-secondary" id="btn-cancel-select">取消</button>
            </div>
          </div>
        `;
      } else {
        const destLabel = selectedLoc === 'castle' ? '城堡区 🏰' : '村庄区 🏘️';
        recruitBarHtml = `
          <div class="recruit-bar" style="border-color:rgba(125,211,252,0.55);background:rgba(14,116,144,0.16);">
            <div class="recruit-info">
              👀 预览【<strong>${escapeHtml(card.name)}</strong>】（${effCost} 金）— 传令官当前不在该区，仅可预览摆放得分，无法直接购买
            </div>
            <div class="recruit-toggle">
              <button class="btn btn-sm btn-key" id="btn-key-move" ${canUseKey ? '' : 'disabled'}>
                🗝️ 花 1 钥匙调往${destLabel}
              </button>
              <button class="btn btn-sm btn-secondary" id="btn-cancel-select">取消预览</button>
            </div>
          </div>
        `;
      }
    }
  }

  // Dynamic Expanding Relative-Coordinate Tableau (max 3x3) — unified --card-w size!
  const hasSelectionForTableau = myTurn && !state.pendingChoice && ui.selectedCard !== null && viewingSelf && state.phase === 'playing';
  const canPlaceNow = hasSelectionForTableau && selectedInMessengerRow;
  const previewOnlyMode = hasSelectionForTableau && !selectedInMessengerRow;
  const validPlacements = hasSelectionForTableau ? getValidPlacements(viewedPlayer.cards) : [];
  const validSet = new Set(validPlacements.map((p) => `${p.x},${p.y}`));
  const bounds = getTableauBounds(viewedPlayer.cards);

  let tableauHtml = '';
  if (viewedPlayer.cards.length === 0) {
    if (hasSelectionForTableau) {
      const preview = previewRecruitScore(state, selectedSlot, 0, 0, canPlaceNow ? ui.recruitFaceDown : false, selectedLoc);
      const deltaStr = preview ? `${preview.delta >= 0 ? '+' : ''}${preview.delta} 分` : '';
      if (canPlaceNow) {
        tableauHtml = `
          <div class="grid-dynamic" style="grid-template-columns: var(--card-w);">
            <button class="grid-slot can-place" data-place-x="0" data-place-y="0">
              <div style="font-size:22px;">✨</div>
              <div>放置第 1 张牌</div>
              <div style="font-size:11px;opacity:0.8;">后续可上下左右延展至 3×3</div>
              ${preview ? `<span class="delta-preview ${preview.delta < 0 ? 'neg' : ''}">预计 ${deltaStr}</span>` : ''}
            </button>
          </div>
        `;
      } else {
        tableauHtml = `
          <div class="grid-dynamic" style="grid-template-columns: var(--card-w);">
            <div class="grid-slot preview-only" title="传令官不在该区，无法购买">
              <div style="font-size:20px;">👀</div>
              <div>仅预览得分</div>
              ${preview ? `<span class="delta-preview ${preview.delta < 0 ? 'neg' : ''}">预计 ${deltaStr}</span>` : ''}
            </div>
          </div>
        `;
      }
    } else {
      tableauHtml = `
        <div class="grid-dynamic" style="grid-template-columns: var(--card-w);">
          <div class="grid-slot">
            <div style="font-size:22px;opacity:0.6;">🃏</div>
            <div>尚未放置卡牌</div>
            <div style="font-size:11px;opacity:0.75;">点左侧任意卡牌可预览得分，传令官所在区可招募</div>
          </div>
        </div>
      `;
    }
  } else {
    let minX = bounds.minX;
    let maxX = bounds.maxX;
    let minY = bounds.minY;
    let maxY = bounds.maxY;
    for (const p of validPlacements) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const cols = maxX - minX + 1;
    const cells = [];
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const key = `${x},${y}`;
        const cell = getCardAt(viewedPlayer.cards, x, y);
        if (cell) {
          const cs = viewedScore.cardScoreMap.get(key);
          cells.push(
            renderCardHtml(cell.cardId, {
              faceDown: cell.faceDown,
              vpBadge: cell.faceDown ? null : cs?.vp ?? 0,
              purseGold: cs?.purseGold ?? 0,
            }),
          );
        } else if (validSet.has(key)) {
          const preview = previewRecruitScore(state, selectedSlot, x, y, canPlaceNow ? ui.recruitFaceDown : false, selectedLoc);
          const deltaStr = preview ? `${preview.delta >= 0 ? '+' : ''}${preview.delta} 分` : '';
          if (canPlaceNow) {
            cells.push(`
              <button class="grid-slot can-place" data-place-x="${x}" data-place-y="${y}">
                <div style="font-size:18px;">✨</div>
                <div>放置此处</div>
                ${preview ? `<span class="delta-preview ${preview.delta < 0 ? 'neg' : ''}">预计 ${deltaStr}</span>` : ''}
              </button>
            `);
          } else {
            cells.push(`
              <div class="grid-slot preview-only" title="传令官不在该区，无法购买">
                <div style="font-size:16px;">👀</div>
                <div>仅预览</div>
                ${preview ? `<span class="delta-preview ${preview.delta < 0 ? 'neg' : ''}">预计 ${deltaStr}</span>` : ''}
              </div>
            `);
          }
        } else {
          cells.push(`<div class="grid-spacer"></div>`);
        }
      }
    }
    tableauHtml = `
      <div class="grid-dynamic" style="grid-template-columns: repeat(${cols}, var(--card-w));">
        ${cells.join('')}
      </div>
    `;
  }

  const otherLocName = state.messenger === 'village' ? '城堡区 🏰' : '村庄区 🏘️';

  const playersHtml = state.players
    .map((p, idx) => {
      const sc = evaluatePlayerScore(p, state.players, idx, { includeHandGold: isGameOver });
      const isTurn = state.phase === 'playing' && idx === state.currentPlayer;
      const isViewing = idx === viewIdx;
      const { grid: normGrid } = toNormalizedGrid(p.cards);
      const miniCells = normGrid
        .map((c) => {
          if (!c) return `<div class="mini-cell"></div>`;
          if (c.faceDown) return `<div class="mini-cell facedown">?</div>`;
          const card = CARD_BY_ID[c.cardId];
          return `<div class="mini-cell ${card.deck}" title="${escapeHtml(card.name)}">${card.deck === 'castle' ? '🏰' : '🏘️'}</div>`;
        })
        .join('');
      return `
        <div class="player-mini-card ${isTurn ? 'active-turn' : ''} ${isViewing ? 'viewing' : ''}" data-view-player="${idx}">
          <div class="player-mini-top">
            <span>${isTurn ? '▶ ' : ''}${escapeHtml(p.name)}${p.isAI ? ' 🤖' : ''}</span>
            <span style="color:#86efac;">⭐ ${sc.total} 分</span>
          </div>
          <div class="player-mini-stats">
            <span><img class="icon-inline" src="./assets/icons/gold.png" alt="金" /> ${p.gold}</span>
            <span><img class="icon-inline" src="./assets/icons/key.png" alt="匙" /> ${p.keys}</span>
            <span>🃏 ${p.cards.length}/9</span>
          </div>
          <div class="mini-3x3">${miniCells}</div>
        </div>
      `;
    })
    .join('');

  const logsHtml = [...state.log]
    .reverse()
    .slice(0, 20)
    .map((item) => `<div class="log-item">${escapeHtml(item.text)}</div>`)
    .join('');

  const t = getT(ui.lang);
  document.title = t.pageTitle;
  appEl.innerHTML = `
    <div class="topbar">
      <div class="topbar-left">
        <span class="brand-mini" style="display:inline-flex;align-items:center;gap:7px;">
          <img class="home-brand-logo" style="width:22px;height:22px;border-radius:5px;" src="./assets/favicon.png" alt="" />
          ${escapeHtml(state.expansions?.oubliette ? t.brandDlc : t.brand)}
        </span>
        <span class="round-badge">${escapeHtml(t.roundBadge(Math.min(state.round, MAX_ROUNDS), MAX_ROUNDS))}</span>
        <div class="turn-banner">
          ${
            state.phase === 'game-over'
              ? t.gameOverBanner(escapeHtml(state.rankings[0].name))
              : state.pendingChoice
                ? t.resolvingBanner(escapeHtml(activePlayer.name))
                : t.turnBanner(escapeHtml(activePlayer.name), myTurn)
          }
        </div>
      </div>
      <div class="topbar-actions">
        ${ui.mode === 'local' ? `<button class="btn btn-secondary btn-sm" id="btn-undo" ${ui.history.length ? '' : 'disabled'}>${escapeHtml(t.undo)}</button>` : ''}
        ${state.phase === 'game-over' ? `<button class="btn btn-primary btn-sm" id="btn-show-results">${escapeHtml(t.results)}</button>` : ''}
        <button class="btn btn-secondary btn-sm" id="btn-open-deck">${escapeHtml(t.deckBtnTop)}</button>
        <button class="btn btn-secondary btn-sm" id="btn-open-rules">${escapeHtml(t.rulesBtnTop)}</button>
        ${renderMemberButton()}
        <button class="btn btn-secondary btn-sm" id="btn-toggle-lang">🌐 ${ui.lang === 'zh' ? 'EN' : '中文'}</button>
        <button class="btn btn-secondary btn-sm" id="btn-toggle-sfx">${sound.enabled ? t.sfxOn : t.sfxOff}</button>
        <button class="btn btn-secondary btn-sm" id="btn-back-home">${escapeHtml(t.homeBtn)}</button>
      </div>
    </div>

    <div class="board-layout">
      <div class="market-col">
        ${renderMarketRow('castle')}
        ${renderMarketRow('village')}
        <div class="key-bar">
          <div class="key-bar-head">
            <span><img class="icon-inline" src="./assets/icons/key.png" alt="钥匙" /> 钥匙调度（每回合限用 1 把）</span>
            <span>${state.usedKeyThisTurn ? '本回合已用' : `剩余 ${activePlayer.keys} 把`}</span>
          </div>
          <div class="key-bar-btns">
            <button class="btn btn-key btn-sm" id="btn-key-move" ${canUseKey ? '' : 'disabled'}>
              调往${otherLocName}
            </button>
            <button class="btn btn-key btn-sm" id="btn-key-refresh" ${canUseKey ? '' : 'disabled'}>
              🔄 刷新当前 3 张卡
            </button>
          </div>
        </div>

        <div class="lower-info-stack">
          <div class="panel" style="padding:14px;">
            <h2 style="font-size:15px;margin-bottom:10px;">👥 玩家一览（点击查看阵型）</h2>
            <div class="players-grid-compact">${playersHtml}</div>
          </div>
          <div class="panel" style="padding:14px;">
            <h2 style="font-size:15px;margin-bottom:10px;">📜 游行纪要</h2>
            <div class="log-list">${logsHtml}</div>
          </div>
        </div>
      </div>

      <div class="tableau-panel">
        ${pendingChoiceHtml}
        ${recruitBarHtml}
        <div class="player-stats-bar">
          <div class="player-title-group">
            <h2>${escapeHtml(viewedPlayer.name)}的阵型</h2>
            <span class="hero-pill" style="font-size:11.5px;">${bounds.width}×${bounds.height}（上限 3×3）</span>
            ${
              !viewingSelf
                ? `<button class="btn btn-secondary btn-sm" id="btn-view-current">切回当前玩家</button>`
                : ''
            }
          </div>
          <div class="stat-pills">
            <span class="stat-pill gold" title="手头可用金币（钱袋锁金不计入此处）"><img class="icon-inline" src="./assets/icons/gold.png" alt="金" /> ${viewedPlayer.gold}</span>
            <span class="stat-pill keys" title="钥匙（终局每把 +1 分）"><img class="icon-inline" src="./assets/icons/key.png" alt="匙" /> ${viewedPlayer.keys}</span>
            ${viewedScore.purseGoldTotal > 0 ? `<span class="stat-pill" title="已锁在钱袋上的金币（不可花费，终局每枚 +2 分）">💰 钱袋 ${viewedScore.purseGoldTotal}</span>` : ''}
            ${viewedDiscounts.castle > 0 ? `<span class="stat-pill">🏰 -${viewedDiscounts.castle}金</span>` : ''}
            ${viewedDiscounts.village > 0 ? `<span class="stat-pill">🏘️ -${viewedDiscounts.village}金</span>` : ''}
            <span class="stat-pill score" title="当前阵型即时得分（不含终局才填入钱袋的手头散金）">⭐ ${viewedScore.total} 分</span>
          </div>
        </div>

        <div class="shield-summary">
          ${SHIELD_IDS.map((sid) => {
            const s = SHIELDS[sid];
            const cnt = viewedScore.shieldCounts[sid] || 0;
            return `<span class="shield-sum-item ${cnt > 0 ? 'has' : ''}"><img class="icon-inline" src="${s.icon}" alt="${s.name}" /> ${s.name} <strong>${cnt}</strong></span>`;
          }).join('')}
          <span class="shield-sum-item">🏰 ${viewedScore.deckCounts.castle}</span>
          <span class="shield-sum-item">🏘️ ${viewedScore.deckCounts.village}</span>
        </div>

        ${tableauHtml}
      </div>
    </div>

    ${ui.showRules ? renderRulesModal() : ''}
    ${ui.showDeckModal ? renderDeckModal() : ''}
    ${ui.showResultModal && state.rankings ? renderResultModal(state.rankings) : ''}
  `;
}

function getCardStatusInGame(cardId, state) {
  if (!state) return null;
  if (state.market.castle.includes(cardId) || state.market.village.includes(cardId)) {
    return { key: 'in-market', label: '展示中' };
  }
  const discardsCastle = state.discardIds ? state.discardIds.castle : state.discards?.castle || [];
  const discardsVillage = state.discardIds ? state.discardIds.village : state.discards?.village || [];
  if (discardsCastle.includes(cardId) || discardsVillage.includes(cardId)) {
    return { key: 'in-discard', label: '已弃置' };
  }
  for (const p of state.players) {
    if (p.cards.some((c) => c.cardId === cardId)) {
      return { key: 'in-tableau', label: `${p.name}已招` };
    }
  }
  return { key: 'in-deck', label: '牌堆中' };
}

function renderDeckModal() {
  const t = getT(ui.lang);
  const state = ui.state;
  const includeOub = state ? Boolean(state.expansions?.oubliette) : true;
  const pool = ALL_CARDS.filter((c) => includeOub || c.expansion === 'base');
  const q = ui.deckSearch.trim().toLowerCase();

  // Compute shield counts within current deck/status filter so user sees exact counts per shield
  const baseFiltered = pool
    .map((c) => ({ card: c, status: getCardStatusInGame(c.id, state) }))
    .filter(({ card, status }) => {
      if (ui.deckFilter === 'castle' && card.deck !== 'castle') return false;
      if (ui.deckFilter === 'village' && card.deck !== 'village') return false;
      if (ui.deckFilter === 'oubliette' && card.expansion !== 'oubliette') return false;
      if (state && ui.deckStatusFilter !== 'all' && status?.key !== ui.deckStatusFilter) return false;
      return true;
    });

  const shieldCounts = Object.fromEntries(SHIELD_IDS.map((sid) => [sid, 0]));
  for (const { card } of baseFiltered) {
    const uniq = new Set(card.shields);
    for (const sid of uniq) shieldCounts[sid] += 1;
  }

  const items = baseFiltered.filter(({ card }) => {
    if (ui.deckShieldFilter !== 'all' && !card.shields.includes(Number(ui.deckShieldFilter))) return false;
    if (q) {
      const hay = `${card.name} ${card.instantText} ${card.scoringText} ${card.cost}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const inDeckCount = state
    ? pool.filter((c) => getCardStatusInGame(c.id, state)?.key === 'in-deck').length
    : null;

  return `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal-card modal-wide">
        <div class="modal-header">
          <h2>${escapeHtml(t.deckModalTitle(pool.length, inDeckCount))}</h2>
          <button class="btn btn-secondary btn-sm" id="btn-close-modal">${escapeHtml(t.close)}</button>
        </div>
        <div class="deck-filter-bar">
          <button class="btn btn-sm ${ui.deckFilter === 'all' ? 'btn-primary' : 'btn-secondary'}" data-deck-filter="all">${escapeHtml(t.filterAll(pool.length))}</button>
          <button class="btn btn-sm ${ui.deckFilter === 'castle' ? 'btn-primary' : 'btn-secondary'}" data-deck-filter="castle">${escapeHtml(t.filterCastle)}</button>
          <button class="btn btn-sm ${ui.deckFilter === 'village' ? 'btn-primary' : 'btn-secondary'}" data-deck-filter="village">${escapeHtml(t.filterVillage)}</button>
          ${
            includeOub
              ? `<button class="btn btn-sm ${ui.deckFilter === 'oubliette' ? 'btn-primary' : 'btn-secondary'}" data-deck-filter="oubliette">${escapeHtml(t.filterDlc)}</button>`
              : ''
          }
          ${
            state
              ? `<select class="select" id="select-deck-status" style="width:auto;">
                  <option value="all" ${ui.deckStatusFilter === 'all' ? 'selected' : ''}>${escapeHtml(t.statusAll)}</option>
                  <option value="in-deck" ${ui.deckStatusFilter === 'in-deck' ? 'selected' : ''}>${escapeHtml(t.statusInDeck)}</option>
                  <option value="in-market" ${ui.deckStatusFilter === 'in-market' ? 'selected' : ''}>${escapeHtml(t.statusInMarket)}</option>
                  <option value="in-tableau" ${ui.deckStatusFilter === 'in-tableau' ? 'selected' : ''}>${escapeHtml(t.statusInTableau)}</option>
                  <option value="in-discard" ${ui.deckStatusFilter === 'in-discard' ? 'selected' : ''}>${escapeHtml(t.statusInDiscard)}</option>
                </select>`
              : ''
          }
          <input class="input" id="input-deck-search" value="${escapeHtml(ui.deckSearch)}" placeholder="${escapeHtml(t.searchPlaceholder)}" />
        </div>
        <div class="shield-filter-bar">
          <button class="shield-filter-btn ${ui.deckShieldFilter === 'all' ? 'active' : ''}" data-deck-shield="all">
            🛡️ ${escapeHtml(t.allShields)} (${baseFiltered.length})
          </button>
          ${SHIELD_IDS.map((sid) => {
            const s = SHIELDS[sid];
            const active = String(ui.deckShieldFilter) === String(sid);
            return `
              <button class="shield-filter-btn ${active ? 'active' : ''}" data-deck-shield="${sid}">
                <img class="icon-inline" src="${s.icon}" alt="${escapeHtml(t.shields[sid])}" />
                <span>${escapeHtml(t.shields[sid])} (${shieldCounts[sid]})</span>
              </button>
            `;
          }).join('')}
        </div>
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px;">
          ${t.deckOrderHint(items.length)}
        </div>
        <div class="deck-gallery">
          ${items
            .map(
              ({ card, status }) => `
            <div class="deck-item ${status && status.key !== 'in-deck' && status.key !== 'in-market' ? 'status-used' : ''}">
              <div class="cc-card" style="min-height:190px;">
                <img class="cc-card-art" src="${card.image}" alt="${escapeHtml(card.name)}" loading="lazy" />
                ${card.expansion === 'oubliette' ? `<div class="cc-dlc-pill">🔒 地牢</div>` : ''}
              </div>
              <div class="deck-item-meta">
                <span class="deck-item-name">${escapeHtml(card.name)} (${card.cost}金)</span>
                ${status ? `<span class="status-tag ${status.key}">${escapeHtml(status.label)}</span>` : ''}
              </div>
              <div class="deck-item-desc">
                <div>⚡ ${escapeHtml(card.instantText)}</div>
                <div>📜 ${escapeHtml(card.scoringText)}</div>
              </div>
            </div>
          `,
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

function renderRulesModal() {
  return `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal-card">
        <div class="modal-header">
          <h2>📖 城堡嘉年华 · 规则与地牢扩展说明</h2>
          <button class="btn btn-secondary btn-sm" id="btn-close-modal">关闭</button>
        </div>
        <div style="font-size:13.5px;line-height:1.7;color:#e7dfd3;display:flex;flex-direction:column;gap:10px;">
          <div><strong>🎯 目标：</strong>经过 <strong>9 轮</strong> 招募，拼出 <strong>3×3 九宫格</strong> 游行方阵，终局总分最高者获胜！悬停任意原版卡牌即可查看中文能力与计分说明。</div>
          <div><strong>💰 初始资源：</strong>15 金币、2 钥匙；传令官初始位于 <strong>村庄区</strong>。</div>
          <div><strong>🗝️ 钥匙行动（每回合最多 1 次）：</strong>消耗 1 把钥匙将传令官调往另一区域，或弃置并刷新传令官所在区的全部 3 张卡牌。</div>
          <div><strong>🃏 招募角色：</strong>从传令官所在区选 1 张卡放入空位——<strong>明牌招募</strong>支付扣除永久折扣后的金币并触发能力；<strong>暗置补给</strong>免费放背面，立即获得 <strong>+6 金币、+2 钥匙</strong>。</div>
          <div><strong>🔒 地牢扩展（Out of the Oubliette，+12 张卡）：</strong>城堡与村庄各加入 6 张锁牌，带来<strong>刷新展示列并按弃牌触发额外奖励</strong>、<strong>重用相邻明牌即时能力</strong>、以及行列费用和/不同原价/无钱袋/无暗置牌等全新计分维度！</div>
          <div><strong>🏆 终局计分：</strong>所有明牌卷轴分 + 钱袋存金（剩余手头金币自动最优填入空钱袋）+ 剩余钥匙每把 +1 分。平分时比较未入钱袋的<strong>剩余散金</strong>。</div>
        </div>
      </div>
    </div>
  `;
}

function renderResultModal(rankings) {
  const t = getT(ui.lang);
  const winner = rankings[0];
  return `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal-card">
        <div class="modal-header">
          <h2>${escapeHtml(t.resultModalTitle)}</h2>
          <button class="btn btn-secondary btn-sm" id="btn-close-modal">${escapeHtml(t.inspectFinal)}</button>
        </div>
        <div style="text-align:center;margin-bottom:14px;">
          <div style="font-size:38px;">👑</div>
          <div style="font-size:20px;font-weight:800;color:#fde047;">${escapeHtml(t.winnerHeadline(winner.name))}</div>
          <div style="font-size:13px;color:var(--text-muted);margin-top:4px;">${escapeHtml(t.winnerSub(winner.total, winner.looseGold))}</div>
        </div>
        ${
          ui.lastPointsAward
            ? `<div class="points-award-banner">
                <strong>🪙 ${escapeHtml(t.pointsEarned(ui.lastPointsAward.delta))}</strong>
                <span>${escapeHtml(ui.lastPointsAward.syncText)}</span>
              </div>`
            : ''
        }
        <table class="score-table">
          <thead>
            <tr>
              <th>名次</th>
              <th>玩家</th>
              <th>卡牌+钱袋</th>
              <th>钥匙分</th>
              <th>存金/散金</th>
              <th>总分</th>
            </tr>
          </thead>
          <tbody>
            ${rankings
              .map(
                (r) => `
              <tr class="${r.rank === 1 ? 'winner-row' : ''}">
                <td>#${r.rank}</td>
                <td>${escapeHtml(r.name)}</td>
                <td>${r.cardsTotal}</td>
                <td>+${r.keysVp}</td>
                <td>${r.purseGoldTotal} / ${r.looseGold}</td>
                <td><strong>${r.total}</strong></td>
              </tr>
            `,
              )
              .join('')}
          </tbody>
        </table>
        <div style="display:flex;gap:10px;justify-content:flex-end;">
          <button class="btn btn-secondary" id="btn-close-modal-2">检查九宫格</button>
          ${
            ui.mode === 'local'
              ? `<button class="btn btn-primary" id="btn-play-again">再来一局</button>`
              : ui.onlineSnapshot?.you?.isOwner
                ? `<button class="btn btn-primary" id="btn-online-reset">返回大厅重开</button>`
                : ''
          }
        </div>
      </div>
    </div>
  `;
}

function render() {
  if (ui.screen === 'home') renderHome();
  else if (ui.screen === 'lobby') renderLobby();
  else renderGame();
}

// ---------- Event Delegation ----------
appEl.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.seatName !== undefined) {
    ui.seats[Number(t.dataset.seatName)].name = t.value;
  } else if (t.id === 'input-online-name') {
    ui.onlineName = t.value;
  } else if (t.id === 'input-room-code') {
    ui.onlineCodeInput = t.value.toUpperCase();
  } else if (t.id === 'input-deck-search') {
    ui.deckSearch = t.value;
    render();
    const inp = document.getElementById('input-deck-search');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  }
});

appEl.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.seatType !== undefined) {
    ui.seats[Number(t.dataset.seatType)].isAI = t.value === 'ai';
    render();
  } else if (t.dataset.seatDiff !== undefined) {
    ui.seats[Number(t.dataset.seatDiff)].difficulty = t.value;
  } else if (t.id === 'select-deck-status') {
    ui.deckStatusFilter = t.value;
    render();
  }
});

appEl.addEventListener('click', async (e) => {
  const target = e.target.closest('button, [data-market-slot], [data-view-player], #modal-backdrop');
  if (!target) return;

  if (target.id === 'modal-backdrop' && e.target.id === 'modal-backdrop') {
    ui.showSoloModal = false;
    ui.showOnlineModal = false;
    ui.showRules = false;
    ui.showDeckModal = false;
    ui.showResultModal = false;
    render();
    return;
  }

  if (target.id === 'btn-toggle-lang') {
    ui.lang = ui.lang === 'zh' ? 'en' : 'zh';
    saveLang(ui.lang);
    render();
    return;
  }

  if (target.id === 'btn-open-solo') {
    ui.showSoloModal = true;
    render();
    return;
  }

  if (target.id === 'btn-open-online') {
    ui.showOnlineModal = true;
    render();
    return;
  }

  if (target.id === 'btn-member') {
    window.HubMember?.openModal?.();
    return;
  }

  if (target.dataset.deckShield !== undefined) {
    ui.deckShieldFilter = target.dataset.deckShield === 'all' ? 'all' : Number(target.dataset.deckShield);
    render();
    return;
  }

  if (target.dataset.deckFilter) {
    ui.deckFilter = target.dataset.deckFilter;
    render();
    return;
  }

  if (target.id === 'btn-open-deck') {
    ui.showDeckModal = true;
    render();
    return;
  }

  if (target.dataset.setExp) {
    ui.expansions = { oubliette: target.dataset.setExp === 'oubliette' };
    render();
    return;
  }

  if (target.dataset.roomExp) {
    try {
      const res = await roomPost(ui.onlineSession.roomId, 'config', ui.onlineSession.token, {
        expansions: { oubliette: target.dataset.roomExp === 'oubliette' },
      });
      applyOnlineSnapshot(res.snapshot);
    } catch (err) {
      showToast(err.message || '切换扩展失败', true);
    }
    return;
  }

  if (target.dataset.setCount) {
    ui.playerCount = Number(target.dataset.setCount);
    render();
    return;
  }

  if (target.dataset.choiceId) {
    await dispatchAction({ type: 'resolve_choice', choiceId: target.dataset.choiceId });
    return;
  }

  if (target.id === 'btn-start-local') {
    const players = ui.seats.slice(0, ui.playerCount).map((s, i) => ({
      name: s.name.trim() || `玩家 ${i + 1}`,
      isAI: s.isAI,
      difficulty: s.difficulty,
    }));
    ui.mode = 'local';
    ui.screen = 'game';
    ui.showSoloModal = false;
    ui.state = createGame({ players, expansions: ui.expansions });
    ui.history = [];
    ui.selectedCard = null;
    ui.recruitFaceDown = false;
    ui.viewingPlayerIndex = null;
    ui.showResultModal = false;
    saveLocalGame();
    sound.playCoin();
    render();
    scheduleAiIfNeeded();
    return;
  }

  if (target.id === 'btn-resume-local') {
    const saved = loadLocalGame();
    if (!saved) return;
    ui.mode = 'local';
    ui.screen = 'game';
    ui.showSoloModal = false;
    ui.state = saved;
    ui.history = [];
    ui.selectedCard = null;
    ui.viewingPlayerIndex = null;
    ui.showResultModal = saved.phase === 'game-over';
    render();
    scheduleAiIfNeeded();
    return;
  }

  if (target.id === 'btn-create-room') {
    try {
      const res = await createOnlineRoom(ui.onlineName.trim() || '城堡旅人', ui.expansions);
      ui.mode = 'online';
      ui.showOnlineModal = false;
      ui.onlineSession = { roomId: res.roomId, token: res.token, name: ui.onlineName.trim() };
      saveOnlineSession(res.roomId, res.token, ui.onlineSession.name);
      applyOnlineSnapshot(res.snapshot);
      startPolling();
      sound.playCoin();
    } catch (err) {
      showToast(err.message || '创建房间失败', true);
    }
    return;
  }

  if (target.id === 'btn-join-room') {
    const code = ui.onlineCodeInput.trim().toUpperCase();
    if (code.length !== 6) {
      showToast('请输入 6 位房间码。', true);
      return;
    }
    try {
      const res = await joinOnlineRoom(code, ui.onlineName.trim() || '城堡旅人');
      ui.mode = 'online';
      ui.showOnlineModal = false;
      ui.onlineSession = { roomId: res.roomId, token: res.token, name: ui.onlineName.trim() };
      saveOnlineSession(res.roomId, res.token, ui.onlineSession.name);
      applyOnlineSnapshot(res.snapshot);
      startPolling();
      sound.playCoin();
    } catch (err) {
      showToast(err.message || '加入房间失败', true);
    }
    return;
  }

  if (target.id === 'btn-copy-invite') {
    const input = document.getElementById('invite-url-input');
    if (input) {
      try {
        await navigator.clipboard.writeText(input.value);
        showToast('已复制邀请链接！');
      } catch {
        input.select();
        showToast('请手动复制输入框内的链接。');
      }
    }
    return;
  }

  if (target.id === 'btn-add-ai') {
    try {
      const res = await roomPost(ui.onlineSession.roomId, 'add-ai', ui.onlineSession.token, { difficulty: 'master' });
      applyOnlineSnapshot(res.snapshot);
    } catch (err) {
      showToast(err.message || '添加 AI 失败', true);
    }
    return;
  }

  if (target.dataset.kickId) {
    try {
      const res = await roomPost(ui.onlineSession.roomId, 'kick', ui.onlineSession.token, {
        memberId: target.dataset.kickId,
      });
      applyOnlineSnapshot(res.snapshot);
    } catch (err) {
      showToast(err.message || '移除失败', true);
    }
    return;
  }

  if (target.id === 'btn-start-online') {
    try {
      const res = await roomPost(ui.onlineSession.roomId, 'start', ui.onlineSession.token, {});
      applyOnlineSnapshot(res.snapshot);
      sound.playCoin();
    } catch (err) {
      showToast(err.message || '开始游戏失败', true);
    }
    return;
  }

  if (target.id === 'btn-leave-room') {
    try {
      if (ui.onlineSession) {
        await roomPost(ui.onlineSession.roomId, 'leave', ui.onlineSession.token, {});
      }
    } catch {
      // ignore
    }
    stopPolling();
    clearOnlineSession();
    ui.onlineSession = null;
    ui.onlineSnapshot = null;
    ui.state = null;
    ui.screen = 'home';
    render();
    return;
  }

  if (target.id === 'btn-online-reset') {
    try {
      const res = await roomPost(ui.onlineSession.roomId, 'reset', ui.onlineSession.token, {});
      applyOnlineSnapshot(res.snapshot);
    } catch (err) {
      showToast(err.message || '重置失败', true);
    }
    return;
  }

  if (target.id === 'btn-open-rules') {
    ui.showRules = true;
    render();
    return;
  }

  if (target.id === 'btn-close-modal' || target.id === 'btn-close-modal-2') {
    ui.showSoloModal = false;
    ui.showOnlineModal = false;
    ui.showRules = false;
    ui.showDeckModal = false;
    ui.showResultModal = false;
    render();
    return;
  }

  if (target.id === 'btn-show-results') {
    ui.showResultModal = true;
    render();
    return;
  }

  if (target.id === 'btn-toggle-sfx') {
    sound.toggle();
    render();
    return;
  }

  if (target.id === 'btn-back-home') {
    stopAiTimer();
    stopPolling();
    ui.screen = 'home';
    ui.showResultModal = false;
    render();
    return;
  }

  if (target.id === 'btn-undo' && ui.mode === 'local' && ui.history.length) {
    stopAiTimer();
    ui.state = ui.history.pop();
    ui.selectedCard = null;
    ui.recruitFaceDown = false;
    ui.viewingPlayerIndex = null;
    ui.showResultModal = false;
    saveLocalGame();
    render();
    return;
  }

  if (target.id === 'btn-play-again' && ui.mode === 'local') {
    const players = ui.state.players.map((p) => ({
      name: p.name,
      isAI: p.isAI,
      difficulty: p.difficulty,
    }));
    ui.state = createGame({ players, expansions: ui.state.expansions });
    ui.history = [];
    ui.selectedCard = null;
    ui.recruitFaceDown = false;
    ui.viewingPlayerIndex = null;
    ui.showResultModal = false;
    saveLocalGame();
    sound.playCoin();
    render();
    scheduleAiIfNeeded();
    return;
  }

  if (target.id === 'btn-key-move') {
    await dispatchAction({ type: 'key_move_messenger' });
    return;
  }

  if (target.id === 'btn-key-refresh') {
    await dispatchAction({ type: 'key_refresh_market' });
    return;
  }

  if (target.dataset.marketSlot !== undefined && target.dataset.marketLoc) {
    const loc = target.dataset.marketLoc;
    const slot = Number(target.dataset.marketSlot);
    if (ui.selectedCard && ui.selectedCard.loc === loc && ui.selectedCard.slot === slot) {
      ui.selectedCard = null;
      ui.recruitFaceDown = false;
    } else {
      ui.selectedCard = { loc, slot };
      const cid = ui.state.market[loc][slot];
      const card = CARD_BY_ID[cid];
      const activePlayer = ui.state.players[ui.state.currentPlayer];
      ui.recruitFaceDown = loc === ui.state.messenger && activePlayer.gold < getEffectiveCost(activePlayer, card);
      ui.viewingPlayerIndex = null;
      sound.playCoin();
    }
    render();
    return;
  }

  if (target.id === 'btn-mode-faceup') {
    ui.recruitFaceDown = false;
    render();
    return;
  }

  if (target.id === 'btn-mode-facedown') {
    ui.recruitFaceDown = true;
    render();
    return;
  }

  if (target.id === 'btn-cancel-select') {
    ui.selectedCard = null;
    ui.recruitFaceDown = false;
    render();
    return;
  }

  if (target.dataset.placeX !== undefined && target.dataset.placeY !== undefined) {
    const x = Number(target.dataset.placeX);
    const y = Number(target.dataset.placeY);
    if (ui.selectedCard !== null && ui.selectedCard.loc === ui.state.messenger) {
      await dispatchAction({
        type: 'recruit',
        slotIndex: ui.selectedCard.slot,
        x,
        y,
        faceDown: ui.recruitFaceDown,
      });
    }
    return;
  }

  if (target.dataset.viewPlayer !== undefined) {
    ui.viewingPlayerIndex = Number(target.dataset.viewPlayer);
    render();
    return;
  }

  if (target.id === 'btn-view-current') {
    ui.viewingPlayerIndex = null;
    render();
    return;
  }
});

// ---------- Boot ----------
async function boot() {
  if (window.HubMember) {
    window.HubMember.setPreferenceHooks?.({
      getLang: () => ui.lang,
      setLang: (l) => {
        if (l === 'en' || l === 'zh') {
          ui.lang = l;
          saveLang(l);
          render();
        }
      },
    });
    window.HubMember.onChange?.(syncMemberState);
    syncMemberState();
  }

  const params = new URLSearchParams(window.location.search);
  const urlRoom = params.get('room');
  if (urlRoom) {
    ui.onlineCodeInput = urlRoom.trim().toUpperCase();
    ui.showOnlineModal = true;
  }

  try {
    const health = await checkOnlineHealth();
    ui.onlineAvailable = Boolean(health?.online);
  } catch {
    ui.onlineAvailable = false;
  }

  if (ui.onlineAvailable) {
    const savedSession = loadOnlineSession();
    if (savedSession && (!urlRoom || savedSession.roomId === urlRoom.toUpperCase())) {
      try {
        const res = await fetchOnlineRoom(savedSession.roomId, savedSession.token);
        if (res.snapshot) {
          ui.mode = 'online';
          ui.onlineSession = savedSession;
          applyOnlineSnapshot(res.snapshot);
          startPolling();
          return;
        }
      } catch {
        clearOnlineSession();
      }
    }
  }

  render();
}

boot();
