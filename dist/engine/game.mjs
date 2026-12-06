// 《城堡嘉年华 · Castle Combo》 原版基础（78卡）+ 地牢扩展 Out of the Oubliette（+12卡）核心规则引擎
// 支持官方「相对坐标相邻放置、动态延展至 3×3」规则，2–5 人单人 AI、本地热座与实时联机

import {
  ALL_CARDS,
  BASE_CASTLE_CARDS,
  BASE_VILLAGE_CARDS,
  CARD_BY_ID,
  OUBLIETTE_CASTLE_CARDS,
  OUBLIETTE_VILLAGE_CARDS,
  SHIELD_IDS,
} from './data.mjs';

export const STARTING_GOLD = 15;
export const STARTING_KEYS = 2;
export const MAX_ROUNDS = 9;
export const GRID_SIZE = 9;
export const MARKET_SIZE = 3;
export const FACEDOWN_GOLD = 6;
export const FACEDOWN_KEYS = 2;

export function normalizeExpansions(raw) {
  return {
    oubliette: Boolean(raw?.oubliette),
  };
}

export function createRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rng = Math.random) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function cloneState(state) {
  return structuredClone(state);
}

// ---------- Relative (x, y) Tableau Helpers ----------
export function getTableauBounds(cards) {
  if (!cards || cards.length === 0) {
    return { minX: 0, maxX: 0, minY: 0, maxY: 0, width: 0, height: 0 };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const c of cards) {
    if (c.x < minX) minX = c.x;
    if (c.x > maxX) maxX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.y > maxY) maxY = c.y;
  }
  return { minX, maxX, minY, maxY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

export function getCardAt(cards, x, y) {
  return cards.find((c) => c.x === x && c.y === y) || null;
}

export function getValidPlacements(cards) {
  // First card: placed at (0, 0) — floats freely and expands in any direction later!
  if (!cards || cards.length === 0) {
    return [{ x: 0, y: 0 }];
  }
  if (cards.length >= GRID_SIZE) return [];

  const bounds = getTableauBounds(cards);
  const occupied = new Set(cards.map((c) => `${c.x},${c.y}`));
  const candidates = new Map();
  const dirs = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];

  for (const c of cards) {
    for (const [dx, dy] of dirs) {
      const nx = c.x + dx;
      const ny = c.y + dy;
      const key = `${nx},${ny}`;
      if (occupied.has(key) || candidates.has(key)) continue;
      const newMinX = Math.min(bounds.minX, nx);
      const newMaxX = Math.max(bounds.maxX, nx);
      const newMinY = Math.min(bounds.minY, ny);
      const newMaxY = Math.max(bounds.maxY, ny);
      if (newMaxX - newMinX + 1 <= 3 && newMaxY - newMinY + 1 <= 3) {
        candidates.set(key, { x: nx, y: ny });
      }
    }
  }

  // Stable order: top-to-bottom, left-to-right
  return [...candidates.values()].sort((a, b) => a.y - b.y || a.x - b.x);
}

export function isValidPlacement(cards, x, y) {
  return getValidPlacements(cards).some((p) => p.x === x && p.y === y);
}

export function getOrthogonalAdjacentCards(cards, x, y) {
  const dirs = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];
  const res = [];
  for (const [dx, dy] of dirs) {
    const found = getCardAt(cards, x + dx, y + dy);
    if (found) res.push(found);
  }
  return res;
}

export function toNormalizedGrid(cards) {
  // Maps relative (x, y) into a 3x3 array indexed by row*3 + col (col = x - minX, row = y - minY)
  const grid = Array(GRID_SIZE).fill(null);
  if (!cards || cards.length === 0) return { grid, minX: 0, minY: 0 };
  const { minX, minY } = getTableauBounds(cards);
  for (const cell of cards) {
    const col = cell.x - minX;
    const row = cell.y - minY;
    if (col >= 0 && col < 3 && row >= 0 && row < 3) {
      grid[row * 3 + col] = cell;
    }
  }
  return { grid, minX, minY };
}

export function isPurseCard(card) {
  return Boolean(card && card.scoring?.condition?.type === 15);
}

export function getPurseLimit(card) {
  return isPurseCard(card) ? card.scoring.condition.limit : 0;
}

export function isDiscountCard(card) {
  return Boolean(card && card.effects?.some((e) => e.type === 0));
}

export function isOublietteCard(card) {
  return Boolean(card && card.expansion === 'oubliette');
}

export function getPlayerDiscounts(player) {
  let castle = 0;
  let village = 0;
  for (const cell of player.cards) {
    if (cell.faceDown) continue;
    const card = CARD_BY_ID[cell.cardId];
    for (const e of card?.effects || []) {
      if (e.type !== 0) continue;
      if (e.castle) castle += e.castle;
      if (e.village) village += e.village;
    }
  }
  return { castle, village };
}

export function getEffectiveCost(player, card) {
  if (!card) return 0;
  const discounts = getPlayerDiscounts(player);
  const discount = card.deck === 'castle' ? discounts.castle : discounts.village;
  return Math.max(0, card.cost - discount);
}

function drawOneFromDeck(state, deckName) {
  if (state.decks[deckName].length === 0 && state.discards[deckName].length > 0) {
    const rng = createRng((state.seed ^ (state.turnCount * 2654435761) ^ (deckName === 'castle' ? 17 : 31)) >>> 0);
    state.decks[deckName] = shuffle(state.discards[deckName], rng);
    state.discards[deckName] = [];
  }
  return state.decks[deckName].length > 0 ? state.decks[deckName].pop() : null;
}

export function createGame({
  players = [
    { name: '你', isAI: false },
    { name: '公爵 AI', isAI: true, difficulty: 'standard' },
  ],
  expansions = { oubliette: false },
  seed = Date.now() & 0x7fffffff,
} = {}) {
  if (!Array.isArray(players) || players.length < 2 || players.length > 5) {
    throw new Error('城堡嘉年华仅支持 2 至 5 名玩家。');
  }
  const exps = normalizeExpansions(expansions);
  const rng = createRng(seed);

  const castlePool = [
    ...BASE_CASTLE_CARDS.map((c) => c.id),
    ...(exps.oubliette ? OUBLIETTE_CASTLE_CARDS.map((c) => c.id) : []),
  ];
  const villagePool = [
    ...BASE_VILLAGE_CARDS.map((c) => c.id),
    ...(exps.oubliette ? OUBLIETTE_VILLAGE_CARDS.map((c) => c.id) : []),
  ];

  const castleDeck = shuffle(castlePool, rng);
  const villageDeck = shuffle(villagePool, rng);

  const market = {
    castle: [castleDeck.pop(), castleDeck.pop(), castleDeck.pop()],
    village: [villageDeck.pop(), villageDeck.pop(), villageDeck.pop()],
  };

  const gamePlayers = players.map((p, idx) => ({
    id: p.id || `p${idx + 1}`,
    name: p.name || `玩家 ${idx + 1}`,
    isAI: Boolean(p.isAI),
    difficulty: p.difficulty || 'standard',
    gold: STARTING_GOLD,
    keys: STARTING_KEYS,
    cards: [], // Array of { x, y, cardId, faceDown, purseGold }
  }));

  const modeLabel = exps.oubliette ? '基础版 + 地牢扩展（90 张卡）' : '原版基础（78 张卡）';
  return {
    game: 'castle-combo',
    expansions: exps,
    seed,
    phase: 'playing',
    round: 1,
    currentPlayer: 0,
    turnCount: 0,
    usedKeyThisTurn: false,
    messenger: 'village',
    pendingChoice: null,
    decks: {
      castle: castleDeck,
      village: villageDeck,
    },
    discards: {
      castle: [],
      village: [],
    },
    market,
    players: gamePlayers,
    log: [
      {
        turn: 0,
        text: `国王的游行庆典开启（${modeLabel}）！传令官抵达村庄区，共 9 轮招募。`,
      },
    ],
    rankings: null,
  };
}

// ---------- Condition & Scoring Evaluation (All 29 Official Conditions) ----------
function getConsideredCells(cards, cond, x, y) {
  if (cond.line && cond.column) {
    return cards.filter((c) => c.y === y || c.x === x);
  }
  if (cond.line) return cards.filter((c) => c.y === y);
  if (cond.column) return cards.filter((c) => c.x === x);
  return cards;
}

function countShieldsInCells(cells, shieldId) {
  let n = 0;
  for (const cell of cells) {
    if (!cell || cell.faceDown) continue;
    for (const s of CARD_BY_ID[cell.cardId].shields) {
      if (s === shieldId) n += 1;
    }
  }
  return n;
}

function countSets(required, pool) {
  const copy = [...pool];
  let sets = 0;
  while (copy.length >= required.length) {
    let ok = true;
    for (const item of required) {
      const idx = copy.indexOf(item);
      if (idx === -1) {
        ok = false;
        break;
      }
      copy.splice(idx, 1);
    }
    if (!ok) break;
    sets += 1;
  }
  return sets;
}

function getAdjacentPlayers(players, playerIndex) {
  if (!players || players.length <= 1) return [];
  const res = [];
  for (let i = 0; i < players.length; i++) {
    if (i === playerIndex) continue;
    if (Math.abs(i - playerIndex) === 1 || Math.abs(i - playerIndex) === players.length - 1) {
      res.push(players[i]);
    }
  }
  return res;
}

export function allocatePurseGold(player, includeHandGold = false) {
  // Mid-game: only gold already locked on purse cards (cell.purseGold) counts in purses; hand gold remains spendable!
  // End-game (includeHandGold = true): remaining hand gold automatically fills open purse slots optimally.
  const purses = [];
  for (const cell of player.cards) {
    if (cell.faceDown) continue;
    const card = CARD_BY_ID[cell.cardId];
    if (isPurseCard(card)) {
      const limit = getPurseLimit(card);
      const existing = Math.min(cell.purseGold || 0, limit);
      purses.push({
        key: `${cell.x},${cell.y}`,
        limit,
        existing,
        vpPerGold: card.scoring.score || 2,
      });
    }
  }
  purses.sort((a, b) => b.vpPerGold - a.vpPerGold || b.limit - a.limit);
  let remainingHandGold = player.gold;
  const totalOnCard = new Map();
  let totalStored = 0;
  let handGoldUsed = 0;

  for (const p of purses) {
    const room = Math.max(0, p.limit - p.existing);
    const add = includeHandGold ? Math.min(remainingHandGold, room) : 0;
    const finalGold = p.existing + add;
    totalOnCard.set(p.key, finalGold);
    remainingHandGold -= add;
    handGoldUsed += add;
    totalStored += finalGold;
  }
  return {
    allocated: totalOnCard,
    totalStored,
    handGoldUsed,
    looseGold: remainingHandGold,
  };
}

export function evaluateCondition(cond, player, x, y, players = null, playerIndex = 0, purseMap = null) {
  if (!cond) return 1;
  const cards = player.cards;
  const bounds = getTableauBounds(cards);
  const col = x - bounds.minX;
  const row = y - bounds.minY;
  const faceUpCards = cards.filter((c) => !c.faceDown).map((c) => CARD_BY_ID[c.cardId]);

  switch (cond.type) {
    case 1:
      return countShieldsInCells(getConsideredCells(cards, cond, x, y), cond.shield);
    case 2: {
      const cells = getConsideredCells(cards, cond, x, y);
      const set = new Set();
      for (const cell of cells) {
        if (cell.faceDown) continue;
        for (const s of CARD_BY_ID[cell.cardId].shields) set.add(s);
      }
      return set.size;
    }
    case 3: {
      const present = new Set(faceUpCards.flatMap((c) => c.shields));
      return SHIELD_IDS.filter((s) => !present.has(s)).length;
    }
    case 4:
      return faceUpCards.some((c) => c.shields.includes(cond.shield)) ? 0 : 1;
    case 5:
      return countSets(cond.shields, faceUpCards.flatMap((c) => c.shields));
    case 6:
      return SHIELD_IDS.reduce((sum, s) => sum + Math.floor(countShieldsInCells(cards, s) / cond.count), 0);
    case 7:
      return player.keys;
    case 8: {
      const targetDeck = cond.banner === 1 ? 'castle' : 'village';
      return faceUpCards.filter((c) => c.deck === targetDeck).length;
    }
    case 9: {
      const banners = faceUpCards.map((c) => (c.deck === 'castle' ? 1 : 2));
      return countSets(cond.banners, banners);
    }
    case 10:
      return faceUpCards.filter((c) => c.shields.length === cond.count).length;
    case 11:
      return faceUpCards.filter((c) => (cond.orGreater ? c.cost >= cond.cost : c.cost === cond.cost)).length;
    case 12:
      return faceUpCards.filter((c) => isDiscountCard(c)).length;
    case 13:
      return cards.some((c) => c.faceDown) ? 1 : 0;
    case 14:
      return faceUpCards.filter((c) => isPurseCard(c)).length;
    case 15: {
      const key = `${x},${y}`;
      if (purseMap) return purseMap.get(key) || 0;
      return getCardAt(cards, x, y)?.purseGold || 0;
    }
    case 16: {
      if (purseMap) {
        let sum = 0;
        for (const v of purseMap.values()) sum += v;
        return sum;
      }
      return cards.reduce((sum, c) => sum + (!c.faceDown ? c.purseGold || 0 : 0), 0);
    }
    case 17:
      return cards.length;
    case 18:
      return GRID_SIZE - cards.length;
    case 19:
      return cond.position?.[row]?.[col] ? 1 : 0;
    case 20: {
      const neighbors = getAdjacentPlayers(players, playerIndex);
      if (neighbors.length === 0) return 0;
      return Math.max(
        ...neighbors.map((np) => evaluateCondition(cond.condition, np, 0, 0, players, players.indexOf(np), null)),
      );
    }
    case 21:
      return new Set(faceUpCards.map((c) => c.cost)).size;
    case 22:
      return cards.filter((c) => c.y === y && !c.faceDown).reduce((s, c) => s + CARD_BY_ID[c.cardId].cost, 0);
    case 23:
      return cards.filter((c) => c.x === x && !c.faceDown).reduce((s, c) => s + CARD_BY_ID[c.cardId].cost, 0);
    case 24:
      return faceUpCards.some((c) => isDiscountCard(c)) ? 0 : 1;
    case 25:
      return faceUpCards.some((c) => isPurseCard(c)) ? 0 : 1;
    case 26:
      return cards.every((c) => !c.faceDown) ? 1 : 0;
    case 27:
      return countShieldsInCells(cards.filter((c) => c.y === y), cond.shield) > 0 ? 1 : 0;
    case 28:
      return countShieldsInCells(cards.filter((c) => c.x === x), cond.shield) > 0 ? 1 : 0;
    case 29:
      return faceUpCards.filter((c) => isOublietteCard(c)).length;
    default:
      return 0;
  }
}

export function evaluatePlayerScore(player, players = null, playerIndex = 0, { includeHandGold = false } = {}) {
  const { allocated, totalStored, looseGold } = allocatePurseGold(player, includeHandGold);
  const shieldCounts = Object.fromEntries(SHIELD_IDS.map((s) => [s, 0]));
  const deckCounts = { castle: 0, village: 0, faceDown: 0 };
  const cardScoreMap = new Map();
  let cardsTotal = 0;

  for (const cell of player.cards) {
    const key = `${cell.x},${cell.y}`;
    if (cell.faceDown) {
      deckCounts.faceDown += 1;
      cardScoreMap.set(key, { x: cell.x, y: cell.y, cardId: cell.cardId, faceDown: true, vp: 0, purseGold: 0 });
      continue;
    }
    const card = CARD_BY_ID[cell.cardId];
    deckCounts[card.deck] += 1;
    for (const s of card.shields) shieldCounts[s] += 1;
    const count = evaluateCondition(card.scoring.condition, player, cell.x, cell.y, players, playerIndex, allocated);
    const vp = (card.scoring.score || 0) * count;
    const purseGold = allocated.get(key) || 0;
    cardsTotal += vp;
    cardScoreMap.set(key, { x: cell.x, y: cell.y, cardId: cell.cardId, faceDown: false, vp, purseGold });
  }

  const keysVp = player.keys;
  const total = cardsTotal + keysVp;

  return {
    total,
    cardsTotal,
    keysVp,
    purseGoldTotal: totalStored,
    looseGold,
    shieldCounts,
    deckCounts,
    cardScoreMap,
  };
}

export function computeRankings(players) {
  const list = players.map((p, idx) => {
    const score = evaluatePlayerScore(p, players, idx, { includeHandGold: true });
    return {
      playerIndex: idx,
      id: p.id,
      name: p.name,
      isAI: p.isAI,
      total: score.total,
      cardsTotal: score.cardsTotal,
      keysVp: score.keysVp,
      purseGoldTotal: score.purseGoldTotal,
      looseGold: score.looseGold,
      keys: p.keys,
      gold: p.gold,
    };
  });
  list.sort((a, b) => b.total - a.total || b.looseGold - a.looseGold || b.keys - a.keys || a.playerIndex - b.playerIndex);
  let rank = 1;
  for (let i = 0; i < list.length; i++) {
    if (i > 0 && (list[i].total < list[i - 1].total || list[i].looseGold < list[i - 1].looseGold)) {
      rank = i + 1;
    }
    list[i].rank = rank;
  }
  return list;
}

// ---------- Instant Effects Execution ----------
function applyPurseSupplyEffect(player, effect) {
  const purseCells = [];
  for (const cell of player.cards) {
    if (cell.faceDown) continue;
    const card = CARD_BY_ID[cell.cardId];
    if (!isPurseCard(card)) continue;
    const limit = getPurseLimit(card);
    const cur = cell.purseGold || 0;
    if (cur < limit) {
      purseCells.push({ cell, room: limit - cur, limit });
    }
  }
  purseCells.sort((a, b) => b.room - a.room);
  const targets = effect.cardsLimit ? purseCells.slice(0, effect.cardsLimit) : purseCells;
  let added = 0;
  for (const t of targets) {
    const add = effect.gold === undefined ? t.room : Math.min(t.room, effect.gold);
    t.cell.purseGold = (t.cell.purseGold || 0) + add;
    added += add;
  }
  return added;
}

function applySimpleEffect(state, playerIndex, x, y, effect) {
  const player = state.players[playerIndex];
  const notes = [];

  if (effect.type === 1 || effect.type === 2) {
    const mult = effect.condition ? evaluateCondition(effect.condition, player, x, y, state.players, playerIndex) : 1;
    const gain = (effect.gain || 0) * mult;
    if (gain > 0) {
      if (effect.type === 1) {
        player.gold += gain;
        notes.push(`+${gain} 金币`);
      } else {
        player.keys += gain;
        notes.push(`+${gain} 钥匙`);
      }
    }
    if (effect.opponentsGain) {
      for (let i = 0; i < state.players.length; i++) {
        if (i === playerIndex) continue;
        if (effect.type === 1) state.players[i].gold += effect.opponentsGain;
        else state.players[i].keys += effect.opponentsGain;
      }
      notes.push(`对手各 +${effect.opponentsGain}${effect.type === 1 ? '金币' : '钥匙'}`);
    }
  } else if (effect.type === 5) {
    const added = applyPurseSupplyEffect(player, effect);
    if (added > 0) notes.push(`钱袋填入 +${added} 金`);
  }

  return notes;
}

function finalizeTurnAfterRecruit(state, placedCard, placedLoc, placedSlot) {
  if (placedCard && placedCard.moveMessenger) {
    state.messenger = state.messenger === 'village' ? 'castle' : 'village';
  }
  if (placedLoc && placedSlot !== null && state.market[placedLoc][placedSlot] === null) {
    state.market[placedLoc][placedSlot] = drawOneFromDeck(state, placedLoc);
  }
  state.pendingChoice = null;
  state.turnCount += 1;
  state.usedKeyThisTurn = false;
  state.currentPlayer = (state.currentPlayer + 1) % state.players.length;
  if (state.currentPlayer === 0) {
    state.round += 1;
  }

  if (state.round > MAX_ROUNDS || state.players.every((p) => p.cards.length >= GRID_SIZE)) {
    state.phase = 'game-over';
    state.round = MAX_ROUNDS;
    state.rankings = computeRankings(state.players);
    const winner = state.rankings[0];
    state.log.push({
      turn: state.turnCount,
      text: `游行庆典圆满落幕！${winner.name} 以 ${winner.total} 分夺得桂冠！`,
    });
  }
  if (state.log.length > 80) state.log = state.log.slice(-80);
}

function resolveEffectsOrQueueChoice(state, playerIndex, x, y, card, meta, effectsOverride = null) {
  const effects = effectsOverride || card.effects || [];
  const notes = [];

  for (const eff of effects) {
    if (eff.type === 0) continue;
    if (eff.type === 1 || eff.type === 2 || eff.type === 5) {
      notes.push(...applySimpleEffect(state, playerIndex, x, y, eff));
      continue;
    }

    if (eff.type === 3) {
      const river = eff.river === 1 ? 'castle' : 'village';
      const options = [];
      for (let s = 0; s < MARKET_SIZE; s++) {
        const cid = state.market[river][s];
        if (!cid) continue;
        const c = CARD_BY_ID[cid];
        options.push({
          id: `discard-${river}-${s}`,
          river,
          slotIndex: s,
          cardId: cid,
          label: `弃置【${c.name}】获得 +${c.cost} ${eff.token === 3 ? '金币' : '钥匙'}`,
          token: eff.token,
        });
      }
      if (options.length > 0) {
        state.pendingChoice = {
          kind: 'discard_for_resource',
          title: `选择弃置${river === 'castle' ? '城堡' : '村庄'}区 1 张牌`,
          playerIndex,
          x,
          y,
          cardId: card.id,
          options,
          meta,
        };
        return { queued: true, notes };
      }
    }

    if (eff.type === 4) {
      state.pendingChoice = {
        kind: 'choose_effect',
        title: `【${card.name}】二选一效果`,
        playerIndex,
        x,
        y,
        cardId: card.id,
        options: [
          { id: 'opt-1', label: '向所有钱袋各填入 2 枚金币', effect: eff.effect1 },
          { id: 'opt-2', label: '获得 3 把钥匙', effect: eff.effect2 },
        ],
        meta,
      };
      return { queued: true, notes };
    }

    if (eff.type === 6) {
      state.pendingChoice = {
        kind: 'oubliette_wipe_row',
        title: `🔓【${card.name}】选择弃置并刷新哪一列市场`,
        playerIndex,
        x,
        y,
        cardId: card.id,
        options: [
          { id: 'wipe-castle', river: 'castle', label: '刷新🏰城堡区（3张）', bonus: eff.bonus || null },
          { id: 'wipe-village', river: 'village', label: '刷新🏘️村庄区（3张）', bonus: eff.bonus || null },
        ],
        meta,
      };
      return { queued: true, notes };
    }

    if (eff.type === 7) {
      const player = state.players[playerIndex];
      const adjCards = getOrthogonalAdjacentCards(player.cards, x, y);
      const options = [];
      for (const cell of adjCards) {
        if (cell.faceDown) continue;
        const adjCard = CARD_BY_ID[cell.cardId];
        const copyable = (adjCard.effects || []).filter((e) => e.type !== 0 && e.type !== 7);
        if (copyable.length === 0) continue;
        options.push({
          id: `copy-${cell.x}-${cell.y}`,
          targetX: cell.x,
          targetY: cell.y,
          targetCardId: adjCard.id,
          label: `重用【${adjCard.name}】：${adjCard.instantText}`,
        });
      }
      if (options.length > 0) {
        state.pendingChoice = {
          kind: 'oubliette_copy_adj',
          title: `🔓【${card.name}】选择重用一张相邻明牌的能力`,
          playerIndex,
          x,
          y,
          cardId: card.id,
          options,
          meta,
        };
        return { queued: true, notes };
      }
    }
  }

  return { queued: false, notes };
}

export function previewRecruitScore(state, slotIndex, x, y, faceDown = false, locOverride = null) {
  if (state.pendingChoice) return null;
  const playerIndex = state.currentPlayer;
  const player = state.players[playerIndex];
  const loc = locOverride || state.messenger;
  const cardId = state.market[loc]?.[slotIndex];
  if (!player || !cardId || !isValidPlacement(player.cards, x, y)) return null;

  const isFinalPlacement = player.cards.length + 1 >= GRID_SIZE;
  const before = evaluatePlayerScore(player, state.players, playerIndex, { includeHandGold: false });
  const copy = cloneState(state);
  const cp = copy.players[playerIndex];
  const card = CARD_BY_ID[cardId];

  if (faceDown) {
    cp.cards.push({ x, y, cardId, faceDown: true, purseGold: 0 });
    cp.gold += FACEDOWN_GOLD;
    cp.keys += FACEDOWN_KEYS;
  } else {
    const cost = getEffectiveCost(cp, card);
    // Allow preview even if player cannot afford or messenger is on the other row; clamp simulated gold at 0
    cp.gold = Math.max(0, cp.gold - cost);
    cp.cards.push({ x, y, cardId, faceDown: false, purseGold: 0 });
    for (const eff of card.effects || []) {
      if (eff.type === 1 || eff.type === 2 || eff.type === 5) {
        applySimpleEffect(copy, playerIndex, x, y, eff);
      }
    }
  }
  const after = evaluatePlayerScore(cp, copy.players, playerIndex, { includeHandGold: isFinalPlacement });
  return {
    beforeTotal: before.total,
    afterTotal: after.total,
    delta: after.total - before.total,
    goldAfter: cp.gold,
    keysAfter: cp.keys,
  };
}

export function applyAction(prevState, action) {
  if (!prevState || prevState.phase !== 'playing') {
    throw new Error('游戏已结束，无法继续操作。');
  }
  if (!action || typeof action !== 'object') {
    throw new Error('无效的操作指令。');
  }

  const state = cloneState(prevState);
  const playerIndex = state.currentPlayer;
  const player = state.players[playerIndex];

  if (state.pendingChoice) {
    if (action.type !== 'resolve_choice') {
      throw new Error('请先完成当前卡牌的能力选择。');
    }
    const pc = state.pendingChoice;
    const opt = pc.options.find((o) => o.id === action.choiceId) || pc.options[Number(action.choiceIndex)];
    if (!opt) throw new Error('选项无效。');

    const placedCard = CARD_BY_ID[pc.meta.placedCardId];

    if (pc.kind === 'discard_for_resource') {
      const cid = state.market[opt.river][opt.slotIndex];
      if (cid) {
        const c = CARD_BY_ID[cid];
        state.discards[opt.river].push(cid);
        state.market[opt.river][opt.slotIndex] = drawOneFromDeck(state, opt.river);
        if (opt.token === 3) player.gold += c.cost;
        else player.keys += c.cost;
        state.log.push({
          turn: state.turnCount + 1,
          playerIndex,
          text: `${player.name} 弃置【${c.name}】，获得 +${c.cost} ${opt.token === 3 ? '金币' : '钥匙'}。`,
        });
      }
      finalizeTurnAfterRecruit(state, placedCard, pc.meta.loc, pc.meta.slotIndex);
      return state;
    }

    if (pc.kind === 'choose_effect') {
      const notes = applySimpleEffect(state, playerIndex, pc.x, pc.y, opt.effect);
      state.log.push({
        turn: state.turnCount + 1,
        playerIndex,
        text: `${player.name} 选择了：${notes.join('、') || opt.label}。`,
      });
      finalizeTurnAfterRecruit(state, placedCard, pc.meta.loc, pc.meta.slotIndex);
      return state;
    }

    if (pc.kind === 'oubliette_wipe_row') {
      const river = opt.river;
      const discarded = [];
      for (let s = 0; s < MARKET_SIZE; s++) {
        const cid = state.market[river][s];
        if (cid) {
          discarded.push(CARD_BY_ID[cid]);
          state.discards[river].push(cid);
        }
        state.market[river][s] = drawOneFromDeck(state, river);
      }
      let bonusMsg = '';
      if (opt.bonus) {
        const bc = opt.bonus.condition;
        let matches = 0;
        for (const dc of discarded) {
          if (bc.type === 1) matches += dc.shields.filter((s) => s === bc.shield).length;
          else if (bc.type === 12 && isDiscountCard(dc)) matches += 1;
          else if (bc.type === 14 && isPurseCard(dc)) matches += 1;
        }
        const totalGain = matches * (opt.bonus.gain || 0);
        if (totalGain > 0) {
          if (opt.bonus.type === 2) player.keys += totalGain;
          else player.gold += totalGain;
          bonusMsg = `，触发额外 +${totalGain} ${opt.bonus.type === 2 ? '钥匙' : '金币'}`;
        }
      }
      state.log.push({
        turn: state.turnCount + 1,
        playerIndex,
        text: `${player.name} 发动地牢锁，刷新${river === 'castle' ? '城堡区' : '村庄区'}${bonusMsg}。`,
      });
      finalizeTurnAfterRecruit(state, placedCard, pc.meta.loc, pc.meta.slotIndex);
      return state;
    }

    if (pc.kind === 'oubliette_copy_adj') {
      const targetCard = CARD_BY_ID[opt.targetCardId];
      const copyable = (targetCard.effects || []).filter((e) => e.type !== 0 && e.type !== 7);
      state.pendingChoice = null;
      const res = resolveEffectsOrQueueChoice(state, playerIndex, opt.targetX, opt.targetY, targetCard, pc.meta, copyable);
      if (res.queued) return state;
      state.log.push({
        turn: state.turnCount + 1,
        playerIndex,
        text: `${player.name} 重用【${targetCard.name}】能力${res.notes.length ? `（${res.notes.join('、')}）` : ''}。`,
      });
      finalizeTurnAfterRecruit(state, placedCard, pc.meta.loc, pc.meta.slotIndex);
      return state;
    }

    throw new Error('未知选择类型。');
  }

  if (action.type === 'key_move_messenger') {
    if (state.usedKeyThisTurn) throw new Error('本回合已使用过钥匙行动（每回合限用 1 把）。');
    if (player.keys < 1) throw new Error('钥匙不足。');
    player.keys -= 1;
    state.usedKeyThisTurn = true;
    state.messenger = state.messenger === 'village' ? 'castle' : 'village';
    state.log.push({
      turn: state.turnCount,
      playerIndex,
      text: `${player.name} 消耗 1 把钥匙，将传令官调往${state.messenger === 'castle' ? '城堡区' : '村庄区'}。`,
    });
    return state;
  }

  if (action.type === 'key_refresh_market') {
    if (state.usedKeyThisTurn) throw new Error('本回合已使用过钥匙行动（每回合限用 1 把）。');
    if (player.keys < 1) throw new Error('钥匙不足。');
    player.keys -= 1;
    state.usedKeyThisTurn = true;
    const loc = state.messenger;
    for (const cid of state.market[loc]) {
      if (cid) state.discards[loc].push(cid);
    }
    state.market[loc] = [
      drawOneFromDeck(state, loc),
      drawOneFromDeck(state, loc),
      drawOneFromDeck(state, loc),
    ];
    state.log.push({
      turn: state.turnCount,
      playerIndex,
      text: `${player.name} 消耗 1 把钥匙，刷新了${loc === 'castle' ? '城堡区' : '村庄区'}的全部 3 张卡牌。`,
    });
    return state;
  }

  if (action.type === 'recruit') {
    const slotIndex = Number(action.slotIndex);
    const x = Number(action.x ?? 0);
    const y = Number(action.y ?? 0);
    const faceDown = Boolean(action.faceDown);
    const loc = state.messenger;

    if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= MARKET_SIZE) {
      throw new Error('市场卡位无效。');
    }
    if (!Number.isInteger(x) || !Number.isInteger(y) || !isValidPlacement(player.cards, x, y)) {
      throw new Error('必须与已有卡牌上下左右相邻放置，且整体不超过 3×3。');
    }
    const cardId = state.market[loc][slotIndex];
    if (!cardId) throw new Error('该市场卡位已空。');
    const card = CARD_BY_ID[cardId];

    state.market[loc][slotIndex] = null;

    if (faceDown) {
      player.cards.push({ x, y, cardId, faceDown: true, purseGold: 0 });
      player.gold += FACEDOWN_GOLD;
      player.keys += FACEDOWN_KEYS;
      state.log.push({
        turn: state.turnCount + 1,
        playerIndex,
        text: `${player.name} 暗置招募 1 张卡牌，获得 +6 金币、+2 钥匙。`,
      });
      finalizeTurnAfterRecruit(state, null, loc, slotIndex);
      return state;
    }

    const cost = getEffectiveCost(player, card);
    if (player.gold < cost) {
      throw new Error(`金币不足（需要 ${cost} 金币，当前 ${player.gold} 金币）。`);
    }
    player.gold -= cost;
    player.cards.push({ x, y, cardId, faceDown: false, purseGold: 0 });

    const meta = { placedCardId: card.id, loc, slotIndex };
    const res = resolveEffectsOrQueueChoice(state, playerIndex, x, y, card, meta);
    const gainStr = res.notes.length ? `（${res.notes.join('、')}）` : '';
    const moveStr = card.moveMessenger ? `，信使将前往${loc === 'castle' ? '村庄区' : '城堡区'}` : '';
    state.log.push({
      turn: state.turnCount + 1,
      playerIndex,
      text: `${player.name} 花费 ${cost} 金币招募【${card.name}】${gainStr}${moveStr}。`,
    });

    if (res.queued) return state;

    finalizeTurnAfterRecruit(state, card, loc, slotIndex);
    return state;
  }

  throw new Error(`未知操作类型：${action.type}`);
}

export function viewForPlayer(state) {
  if (!state) return null;
  const copy = cloneState(state);
  copy.deckCounts = {
    castle: copy.decks.castle.length,
    village: copy.decks.village.length,
  };
  copy.discardCounts = {
    castle: copy.discards.castle.length,
    village: copy.discards.village.length,
  };
  copy.discardIds = {
    castle: [...copy.discards.castle].sort((a, b) => a - b),
    village: [...copy.discards.village].sort((a, b) => a - b),
  };
  delete copy.decks;
  delete copy.discards;
  return copy;
}

export { ALL_CARDS, CARD_BY_ID };
