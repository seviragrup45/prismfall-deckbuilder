// Run state: everything that persists between rooms — HP, gold, deck,
// relics, the map, and lifetime stats for the victory/defeat screens.
// A run ends in exactly two places: the boss room (win) or HP 0 (lose).

import { makeRng } from './random.js';
import { STARTER_DECK, makeCard, RELICS, rollRewardCards } from './cards.js';
import { generateMap } from './map.js';
import { encounterFor } from './enemies.js';

export function createRun(seed, difficulty) {
  const rng = makeRng(seed);
  return {
    seed, diff: difficulty, rng,
    hp: difficulty.maxHp, maxHp: difficulty.maxHp,
    gold: 50,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [],
    map: generateMap(rng),
    currentNodeId: null, floor: -1,
    startedAt: Date.now(),
    stats: { turns: 0, cardsPlayed: 0, damageDealt: 0, battlesWon: 0, goldEarned: 0 },
    killer: null,
  };
}

export function enterNode(run, node) {
  node.visited = true;
  run.currentNodeId = node.id;
  run.floor = node.floor;
  return node;
}

// What a cleared combat pays out. Elite and boss also grant a relic.
export function combatReward(run, kind) {
  const base = kind === 'boss' ? 100 : kind === 'elite' ? run.rng.int(35, 55) : run.rng.int(14, 26);
  const gold = base + (run.relics.includes('gold-vein') && kind !== 'boss' ? 10 : 0);
  run.gold += gold;
  run.stats.goldEarned += gold;
  run.stats.battlesWon++;
  if (run.relics.includes('mending-facet')) run.hp = Math.min(run.maxHp, run.hp + 3);
  return { gold, cards: rollRewardCards(run.rng, kind), relic: null };
}

export function cacheReward(run) {
  const gold = run.rng.int(30, 55);
  run.gold += gold;
  run.stats.goldEarned += gold;
  return { gold, cards: rollRewardCards(run.rng, 'cache'), relic: null };
}

// Grant a random relic the run does not own yet; applies instant effects.
export function grantRelic(run) {
  const unowned = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  if (unowned.length === 0) return null;
  const id = run.rng.pick(unowned);
  run.relics.push(id);
  if (id === 'heart-crystal') {
    run.maxHp += 12;
    run.hp = Math.min(run.maxHp, run.hp + 12);
  }
  return id;
}

export function restHeal(run) {
  const amount = Math.round(run.maxHp * 0.3);
  const healed = Math.min(amount, run.maxHp - run.hp);
  run.hp += healed;
  return healed;
}

export function upgradeCard(run, uid) {
  const card = run.deck.find((c) => c.uid === uid);
  if (card && !card.up) { card.up = true; return true; }
  return false;
}

export function encounter(run, node) {
  return encounterFor(run.rng, node.floor, node.type);
}

export function runTimeText(run) {
  const sec = Math.max(0, Math.round((Date.now() - run.startedAt) / 1000));
  return `${Math.floor(sec / 60)}m ${String(sec % 60).padStart(2, '0')}s`;
}
