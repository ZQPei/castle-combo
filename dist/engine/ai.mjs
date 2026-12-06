// 《城堡嘉年华 · Castle Combo》 三档策略 AI（支持动态相对坐标相邻放置、基础版与地牢扩展）

import { CARD_BY_ID } from './data.mjs';
import {
  applyAction,
  evaluatePlayerScore,
  getEffectiveCost,
  getValidPlacements,
  isDiscountCard,
  isPurseCard,
  MAX_ROUNDS,
} from './game.mjs';

function evaluatePositionHeuristic(state, playerIndex) {
  const player = state.players[playerIndex];
  const isEnd = player.cards.length >= MAX_ROUNDS;
  const score = evaluatePlayerScore(player, state.players, playerIndex, { includeHandGold: isEnd });
  const turnsLeft = Math.max(0, MAX_ROUNDS - player.cards.length);

  let economyBonus = 0;
  if (turnsLeft > 0) {
    economyBonus += Math.min(player.gold, turnsLeft * 4) * 0.42;
    economyBonus += player.keys * (turnsLeft >= 4 ? 0.55 : 0.25);

    for (const cell of player.cards) {
      if (cell.faceDown) continue;
      const card = CARD_BY_ID[cell.cardId];
      if (isDiscountCard(card)) economyBonus += turnsLeft * 0.5;
      if (isPurseCard(card)) economyBonus += 1.2;
    }
  } else {
    economyBonus += score.looseGold * 0.01;
  }

  return score.total + economyBonus;
}

function resolveStateIfChoice(state, playerIndex) {
  let cur = state;
  let guard = 0;
  while (cur.pendingChoice && guard < 4) {
    let bestNext = null;
    let bestVal = -Infinity;
    for (const opt of cur.pendingChoice.options) {
      const next = applyAction(cur, { type: 'resolve_choice', choiceId: opt.id });
      const val = evaluatePositionHeuristic(next, playerIndex);
      if (val > bestVal) {
        bestVal = val;
        bestNext = next;
      }
    }
    if (!bestNext) break;
    cur = bestNext;
    guard += 1;
  }
  return cur;
}

function getBestRecruitInCurrentRow(state, playerIndex) {
  const player = state.players[playerIndex];
  const rowCards = state.market[state.messenger];
  const placements = getValidPlacements(player.cards);

  let best = null;
  const candidates = [];

  for (let s = 0; s < rowCards.length; s++) {
    const cardId = rowCards[s];
    if (!cardId) continue;
    const card = CARD_BY_ID[cardId];
    const cost = getEffectiveCost(player, card);
    const canAfford = player.gold >= cost;

    for (const { x, y } of placements) {
      if (canAfford) {
        const action = { type: 'recruit', slotIndex: s, x, y, faceDown: false };
        const next = resolveStateIfChoice(applyAction(state, action), playerIndex);
        const val = evaluatePositionHeuristic(next, playerIndex);
        candidates.push({ action, val });
        if (!best || val > best.val) best = { action, val };
      }

      const fdAction = { type: 'recruit', slotIndex: s, x, y, faceDown: true };
      const fdNext = applyAction(state, fdAction);
      const fdVal = evaluatePositionHeuristic(fdNext, playerIndex);
      candidates.push({ action: fdAction, val: fdVal });
      if (!best || fdVal > best.val) best = { action: fdAction, val: fdVal };
    }
  }

  return { best, candidates };
}

export function chooseAIAction(state, difficulty = 'standard') {
  if (!state || state.phase !== 'playing') return null;
  const playerIndex = state.currentPlayer;
  const player = state.players[playerIndex];

  if (state.pendingChoice) {
    let bestOpt = state.pendingChoice.options[0];
    let bestVal = -Infinity;
    for (const opt of state.pendingChoice.options) {
      const next = resolveStateIfChoice(
        applyAction(state, { type: 'resolve_choice', choiceId: opt.id }),
        playerIndex,
      );
      const val = evaluatePositionHeuristic(next, playerIndex);
      if (val > bestVal) {
        bestVal = val;
        bestOpt = opt;
      }
    }
    return { type: 'resolve_choice', choiceId: bestOpt.id };
  }

  const { best: currentBest, candidates } = getBestRecruitInCurrentRow(state, playerIndex);
  if (!currentBest) return null;

  if (difficulty === 'casual') {
    candidates.sort((a, b) => b.val - a.val);
    const poolSize = Math.max(1, Math.min(candidates.length, Math.ceil(candidates.length * 0.35)));
    return candidates[Math.floor(Math.random() * poolSize)].action;
  }

  if (!state.usedKeyThisTurn && player.keys > 0) {
    const movedState = applyAction(state, { type: 'key_move_messenger' });
    const { best: movedBest } = getBestRecruitInCurrentRow(movedState, playerIndex);
    const moveThreshold = difficulty === 'master' ? 1.4 : 2.2;
    if (movedBest && movedBest.val - currentBest.val > moveThreshold) {
      return { type: 'key_move_messenger' };
    }

    const baseVal = evaluatePositionHeuristic(state, playerIndex);
    if (
      difficulty === 'master' &&
      player.keys >= 2 &&
      currentBest.val - baseVal < 2.5 &&
      state.round <= MAX_ROUNDS - 1
    ) {
      return { type: 'key_refresh_market' };
    }
  }

  if (difficulty === 'standard') {
    candidates.sort((a, b) => b.val - a.val);
    if (candidates.length > 1 && candidates[0].val - candidates[1].val < 0.6) {
      return Math.random() < 0.7 ? candidates[0].action : candidates[1].action;
    }
  }

  return currentBest.action;
}
