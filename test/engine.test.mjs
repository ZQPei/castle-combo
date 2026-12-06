import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_CARDS,
  BASE_CASTLE_CARDS,
  BASE_VILLAGE_CARDS,
  CARD_BY_ID,
  OUBLIETTE_CASTLE_CARDS,
  OUBLIETTE_VILLAGE_CARDS,
  SHIELD_IDS,
} from '../dist/engine/data.mjs';
import {
  applyAction,
  createGame,
  evaluatePlayerScore,
  FACEDOWN_GOLD,
  FACEDOWN_KEYS,
  getEffectiveCost,
  getTableauBounds,
  getValidPlacements,
  STARTING_GOLD,
  STARTING_KEYS,
} from '../dist/engine/game.mjs';
import { chooseAIAction } from '../dist/engine/ai.mjs';
import { createRoom, roomRequest } from '../room-service.mjs';

test('90 official cards (78 Base + 12 Oubliette Dungeon Expansion) with valid shields and assets', () => {
  assert.equal(BASE_CASTLE_CARDS.length, 39);
  assert.equal(BASE_VILLAGE_CARDS.length, 39);
  assert.equal(OUBLIETTE_CASTLE_CARDS.length, 6);
  assert.equal(OUBLIETTE_VILLAGE_CARDS.length, 6);
  assert.equal(ALL_CARDS.length, 90);

  const ids = new Set();
  for (const card of ALL_CARDS) {
    assert.ok(!ids.has(card.id), `Duplicate card id ${card.id}`);
    ids.add(card.id);
    assert.ok(card.shields.length >= 1 && card.shields.length <= 3);
    for (const s of card.shields) {
      assert.ok(SHIELD_IDS.includes(s), `Invalid shield ${s} on ${card.id}`);
    }
    assert.ok(card.image.endsWith(`card-${card.id}.jpg`));
  }
});

test('Dynamic relative placement: 1st card floats, subsequent cards expand orthogonally within 3x3', () => {
  assert.deepEqual(getValidPlacements([]), [{ x: 0, y: 0 }]);

  // After 1 card at (0,0), 4 orthogonal neighbors are valid
  const after1 = [{ x: 0, y: 0, cardId: 1, faceDown: false }];
  assert.equal(getValidPlacements(after1).length, 4);

  // After 3 cards in a horizontal row (-1,0), (0,0), (1,0), width is 3 so (-2,0) and (2,0) are forbidden,
  // but expanding upward (y=-1) and downward (y=1) is allowed!
  const row3 = [
    { x: -1, y: 0, cardId: 1, faceDown: false },
    { x: 0, y: 0, cardId: 2, faceDown: false },
    { x: 1, y: 0, cardId: 3, faceDown: false },
  ];
  const valid = getValidPlacements(row3);
  assert.ok(!valid.some((p) => p.x === -2 || p.x === 2), 'Cannot exceed width 3');
  assert.ok(valid.some((p) => p.y === -1), 'Can expand upward');
  assert.ok(valid.some((p) => p.y === 1), 'Can expand downward');
  assert.equal(valid.length, 6);

  // Non-adjacent placement throws
  let g = createGame({ seed: 11 });
  g = applyAction(g, { type: 'recruit', slotIndex: 0, x: 0, y: 0, faceDown: true });
  g = applyAction(g, { type: 'recruit', slotIndex: 0, x: 0, y: 0, faceDown: true });
  assert.throws(
    () => applyAction(g, { type: 'recruit', slotIndex: 0, x: 2, y: 0, faceDown: true }),
    /上下左右相邻/,
  );
});

test('Opening state matches Base (78) vs Oubliette Expansion (90) deck counts', () => {
  const baseGame = createGame({ expansions: { oubliette: false }, seed: 42 });
  assert.equal(baseGame.decks.castle.length, 36);
  assert.equal(baseGame.decks.village.length, 36);
  assert.equal(baseGame.messenger, 'village');

  const dlcGame = createGame({ expansions: { oubliette: true }, seed: 42 });
  assert.equal(dlcGame.decks.castle.length, 42);
  assert.equal(dlcGame.decks.village.length, 42);
});

test('Key actions: move messenger, refresh market, and max 1 key per turn', () => {
  let g = createGame({ seed: 101 });
  g = applyAction(g, { type: 'key_move_messenger' });
  assert.equal(g.messenger, 'castle');
  assert.equal(g.players[0].keys, STARTING_KEYS - 1);
  assert.equal(g.usedKeyThisTurn, true);
  assert.throws(() => applyAction(g, { type: 'key_refresh_market' }), /已使用过钥匙/);

  let g2 = createGame({ seed: 102 });
  const before = [...g2.market.village];
  g2 = applyAction(g2, { type: 'key_refresh_market' });
  assert.equal(g2.players[0].keys, STARTING_KEYS - 1);
  assert.equal(g2.discards.village.length, 3);
  assert.notDeepEqual(g2.market.village, before);
});

test('Face-down recruit grants +6 gold, +2 keys, costs 0, and does not move messenger', () => {
  let g = createGame({ seed: 7 });
  const initialMessenger = g.messenger;
  g = applyAction(g, { type: 'recruit', slotIndex: 0, x: 0, y: 0, faceDown: true });
  assert.equal(g.players[0].gold, STARTING_GOLD + FACEDOWN_GOLD);
  assert.equal(g.players[0].keys, STARTING_KEYS + FACEDOWN_KEYS);
  assert.equal(g.players[0].cards[0].faceDown, true);
  assert.equal(g.messenger, initialMessenger);
});

test('Permanent discounts, purse allocation, and Oubliette scoring conditions', () => {
  const player = {
    id: 'p1',
    name: 'Tester',
    gold: 7,
    keys: 3,
    cards: [
      { x: -1, y: 0, cardId: 7, faceDown: false, purseGold: 0 },   // Discount castle -1 & village -1, +4 per discount card
      { x: 0, y: 0, cardId: 6, faceDown: false, purseGold: 2 },    // Purse cap 8 (2 already + 6 from hand -> 8 => 16 VP)
      { x: 1, y: 0, cardId: 154, faceDown: false, purseGold: 0 },  // Oubliette: +4 per Oubliette card (1 here => 4 VP)
    ],
  };

  assert.equal(getEffectiveCost(player, CARD_BY_ID[2]), 6);
  assert.equal(getEffectiveCost(player, CARD_BY_ID[125]), 6);

  // Mid-game: only gold already locked on purses counts in purse; hand gold stays spendable
  const scMid = evaluatePlayerScore(player, [player], 0, { includeHandGold: false });
  assert.equal(scMid.purseGoldTotal, 2);
  assert.equal(scMid.looseGold, 7);
  assert.equal(scMid.cardsTotal, 12); // #7: 4, #6: 2*2=4, #154: 4
  assert.equal(scMid.total, 15);

  // End-game: leftover hand gold fills open purse capacity optimally
  const scEnd = evaluatePlayerScore(player, [player], 0, { includeHandGold: true });
  assert.equal(scEnd.purseGoldTotal, 8);
  assert.equal(scEnd.looseGold, 1);
  assert.equal(scEnd.cardsTotal, 24);
  assert.equal(scEnd.keysVp, 3);
  assert.equal(scEnd.total, 27);
});

test('Full 5-player AI playout with Out of the Oubliette expansion completes exact 3x3 tableaus', () => {
  let g = createGame({
    players: [
      { name: 'AI-1', isAI: true, difficulty: 'master' },
      { name: 'AI-2', isAI: true, difficulty: 'standard' },
      { name: 'AI-3', isAI: true, difficulty: 'casual' },
      { name: 'AI-4', isAI: true, difficulty: 'master' },
      { name: 'AI-5', isAI: true, difficulty: 'standard' },
    ],
    expansions: { oubliette: true },
    seed: 202612,
  });

  let steps = 0;
  while (g.phase === 'playing' && steps < 300) {
    const cur = g.players[g.currentPlayer];
    const action = chooseAIAction(g, cur.difficulty);
    assert.ok(action, 'AI must always find a valid action');
    g = applyAction(g, action);
    steps += 1;
  }

  assert.equal(g.phase, 'game-over');
  assert.equal(g.round, 9);
  for (const p of g.players) {
    assert.equal(p.cards.length, 9);
    const b = getTableauBounds(p.cards);
    assert.equal(b.width, 3);
    assert.equal(b.height, 3);
  }
  assert.equal(g.rankings.length, 5);
  assert.ok(g.rankings[0].total >= g.rankings[1].total);
});

test('Online room service lifecycle including expansion config toggle', () => {
  const { room, body: created } = createRoom('ABC234', { name: '房主', expansions: { oubliette: false } });
  const ownerAuth = `Bearer ${created.token}`;
  assert.equal(created.snapshot.expansions.oubliette, false);

  const toggled = roomRequest(room, {
    method: 'POST',
    endpoint: 'config',
    authorization: ownerAuth,
    data: { expansions: { oubliette: true } },
  });
  assert.equal(toggled.body.snapshot.expansions.oubliette, true);

  roomRequest(room, { method: 'POST', endpoint: 'add-ai', authorization: ownerAuth, data: { difficulty: 'master' } });
  const started = roomRequest(room, { method: 'POST', endpoint: 'start', authorization: ownerAuth, data: {} });
  assert.equal(started.body.snapshot.status, 'playing');
  assert.equal(started.body.snapshot.game.expansions.oubliette, true);
  assert.equal(started.body.snapshot.game.deckCounts.castle, 42);
});
