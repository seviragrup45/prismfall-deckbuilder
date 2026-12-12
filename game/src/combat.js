// Combat rules: one turn-based fight against 1-3 geometric constructs.
// This module owns state and rules only — drawing lives in render.js, and
// visual side effects are reported as `floaters`/`events` for main.js to
// animate. Player HP lives on the run; combat mirrors it and writes back.

import { cardDef } from './cards.js';
import { ENEMIES } from './enemies.js';
import { BASE_ENERGY, HAND_SIZE, MAX_HAND } from './config.js';

function blankStatus() {
  return { amplify: 0, cracked: 0, dimmed: 0, fracture: 0 };
}

export function createCombat(run, enemyIds, kind) {
  const rng = run.rng;
  const scale = run.diff.enemyScale * (kind === 'elite' ? 1.4 : 1);
  const enemies = enemyIds.map((id, i) => {
    const def = ENEMIES[id];
    const hp = Math.round(def.hp * scale * (0.92 + rng.next() * 0.16));
    return {
      id, def, name: def.name, shape: def.shape, color: def.color, color2: def.color2,
      boss: !!def.boss, hp, maxHp: hp, block: 0,
      status: blankStatus(), patternAt: rng.int(0, def.pattern.length - 1),
      intent: null, flashT: 0, shakeT: 0, deadT: 0, index: i,
    };
  });
  const has = (r) => run.relics.includes(r);
  const state = {
    kind, enemies,
    hp: run.hp, maxHp: run.maxHp,
    block: has('aegis-shard') ? 6 : 0,
    energy: BASE_ENERGY, maxEnergy: BASE_ENERGY,
    hand: [], drawPile: rng.shuffle(run.deck), discard: [], shattered: [],
    status: blankStatus(),
    powers: { blockPerTurn: 0, energyPerTurn: 0 },
    turn: 0, over: false, won: false, killer: null,
    floaters: [], events: [], log: '',
    firstTurnBonusEnergy: has('dawn-prism') ? 1 : 0,
    firstTurnBonusDraw: has('deep-pocket') ? 1 : 0,
  };
  if (has('keen-lens')) state.status.amplify = 1;
  if (has('fracture-core')) for (const e of enemies) e.status.fracture = 2;
  for (const e of enemies) advanceIntent(state, e, true);
  beginPlayerTurn(state, run);
  return state;
}

function advanceIntent(state, enemy, first = false) {
  if (!first) enemy.patternAt = (enemy.patternAt + 1) % enemy.def.pattern.length;
  const raw = enemy.def.pattern[enemy.patternAt];
  enemy.intent = { ...raw };
  // Show the real number: Amplify already banked counts toward attacks.
  if (raw.kind === 'attack') enemy.intent.amt = raw.amt + enemy.status.amplify;
}

export function aliveEnemies(state) {
  return state.enemies.filter((e) => e.hp > 0);
}

function floater(state, who, text, color, big = false) {
  state.floaters.push({ who, text, color, big, t: 0, life: 1.15 });
}

export function drawCards(state, n) {
  for (let i = 0; i < n; i++) {
    if (state.hand.length >= MAX_HAND) return;
    if (state.drawPile.length === 0) {
      if (state.discard.length === 0) return;
      state.drawPile = state.discard;
      state.discard = [];
      // deterministic reshuffle through the run rng would need run here;
      // a simple reversal+rotation keeps order varied without Math.random
      state.drawPile.reverse();
      state.drawPile.push(state.drawPile.shift());
    }
    state.hand.push(state.drawPile.pop());
  }
}

function beginPlayerTurn(state, run) {
  state.turn++;
  // Player Fracture ticks as your turn begins, ignoring Block.
  if (state.status.fracture > 0) {
    state.hp -= state.status.fracture;
    floater(state, 'player', `-${state.status.fracture} Fracture`, '#c792ff');
    state.status.fracture = Math.max(0, state.status.fracture - 1);
    if (state.hp <= 0) { state.hp = 0; state.over = true; state.won = false; state.killer = 'Fracture'; }
  }
  state.block = state.powers.blockPerTurn;
  state.energy = state.maxEnergy + state.powers.energyPerTurn
    + (state.turn === 1 ? state.firstTurnBonusEnergy : 0);
  drawCards(state, HAND_SIZE + (state.turn === 1 ? state.firstTurnBonusDraw : 0));
  state.log = `Turn ${state.turn} — play cards, then End Turn.`;
  if (run) run.stats.turns++;
}

// Damage one enemy from a card hit. Returns HP actually lost.
function hitEnemy(state, enemy, base, run) {
  let dmg = base + state.status.amplify;
  if (state.status.dimmed > 0) dmg = Math.floor(dmg * 0.75);
  if (enemy.status.cracked > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const lost = dmg - blocked;
  enemy.hp = Math.max(0, enemy.hp - lost);
  enemy.flashT = 0.22; enemy.shakeT = 0.3;
  floater(state, enemy.index, blocked > 0 && lost === 0 ? `Blocked ${blocked}` : `-${lost}`, lost > 0 ? '#ffd166' : '#57c7ff', lost >= 12);
  if (run) run.stats.damageDealt += lost;
  if (enemy.hp === 0 && enemy.deadT === 0) {
    enemy.deadT = 0.001;
    state.events.push({ kind: 'shatter', index: enemy.index });
    floater(state, enemy.index, 'SHATTERED', '#5eeaa0', true);
  }
  return lost;
}

function hitPlayer(state, base, attacker) {
  let dmg = base;
  if (attacker && attacker.status.dimmed > 0) dmg = Math.floor(dmg * 0.75);
  if (state.status.cracked > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(state.block, dmg);
  state.block -= blocked;
  const lost = dmg - blocked;
  state.hp = Math.max(0, state.hp - lost);
  floater(state, 'player', blocked > 0 && lost === 0 ? `Blocked ${blocked}` : `-${lost}`, lost > 0 ? '#ff5d73' : '#57c7ff', lost >= 12);
  state.events.push({ kind: 'playerHit', lost });
  if (state.hp === 0) {
    state.over = true; state.won = false;
    state.killer = attacker ? attacker.name : 'the tower';
  }
  return lost;
}

export function canPlay(state, handIndex) {
  const card = state.hand[handIndex];
  if (!card || state.over) return false;
  return cardDef(card).cost <= state.energy;
}

// Play hand[handIndex]; targetIndex required for single-target cards.
// Returns true if the card was played.
export function playCard(state, run, handIndex, targetIndex = null) {
  const card = state.hand[handIndex];
  if (!card || state.over) return false;
  const d = cardDef(card);
  if (d.cost > state.energy) return false;
  const targets = d.target === 'all' ? aliveEnemies(state)
    : d.target === 'enemy' ? [state.enemies[targetIndex]].filter((e) => e && e.hp > 0)
    : [];
  if (d.target === 'enemy' && targets.length === 0) return false;

  state.energy -= d.cost;
  state.hand.splice(handIndex, 1);
  if (run) run.stats.cardsPlayed++;
  state.events.push({ kind: 'cardPlayed', card });

  for (const enemy of targets) {
    if (d.dmg) for (let h = 0; h < (d.hits || 1) && enemy.hp > 0; h++) hitEnemy(state, enemy, d.dmg, run);
    if (enemy.hp > 0) {
      if (d.cracked) { enemy.status.cracked += d.cracked; floater(state, enemy.index, `Cracked ${enemy.status.cracked}`, '#ffb84d'); }
      if (d.dimmed) { enemy.status.dimmed += d.dimmed; floater(state, enemy.index, `Dimmed ${enemy.status.dimmed}`, '#aab4e8'); }
      if (d.fracture) { enemy.status.fracture += d.fracture; floater(state, enemy.index, `Fracture ${enemy.status.fracture}`, '#c792ff'); }
    }
  }
  if (d.block) { state.block += d.block; floater(state, 'player', `+${d.block} Block`, '#57c7ff'); }
  if (d.amplify) { state.status.amplify += d.amplify; floater(state, 'player', `Amplify ${state.status.amplify}`, '#ffb84d'); }
  if (d.blockPerTurn) state.powers.blockPerTurn += d.blockPerTurn;
  if (d.energyPerTurn) state.powers.energyPerTurn += d.energyPerTurn;
  if (d.energy) { state.energy += d.energy; floater(state, 'player', `+${d.energy} Energy`, '#ffb84d'); }
  if (d.heal) {
    const healed = Math.min(d.heal, state.maxHp - state.hp);
    state.hp += healed;
    floater(state, 'player', `+${healed} HP`, '#5eeaa0');
  }
  if (d.draw) drawCards(state, d.draw);

  if (d.type === 'power' || d.shatter) state.shattered.push(card);
  else state.discard.push(card);

  if (aliveEnemies(state).length === 0) { state.over = true; state.won = true; }
  return true;
}

// End the player turn: enemies fracture, act on their intents, re-telegraph.
export function endTurn(state, run) {
  if (state.over) return;
  const kept = [];
  for (const card of state.hand) {
    if (cardDef(card).retain) kept.push(card);
    else state.discard.push(card);
  }
  state.hand = kept;

  for (const enemy of aliveEnemies(state)) {
    if (enemy.status.fracture > 0) {
      enemy.hp = Math.max(0, enemy.hp - enemy.status.fracture);
      floater(state, enemy.index, `-${enemy.status.fracture} Fracture`, '#c792ff');
      enemy.flashT = 0.22;
      enemy.status.fracture = Math.max(0, enemy.status.fracture - 1);
      if (enemy.hp === 0 && enemy.deadT === 0) {
        enemy.deadT = 0.001;
        state.events.push({ kind: 'shatter', index: enemy.index });
      }
    }
  }
  if (aliveEnemies(state).length === 0) { state.over = true; state.won = true; return; }

  for (const enemy of aliveEnemies(state)) {
    if (state.over) break;
    const intent = enemy.intent;
    enemy.block = 0; // last turn's guard lapses as it acts
    if (intent.kind === 'attack') {
      for (let h = 0; h < (intent.hits || 1) && !state.over; h++) {
        hitPlayer(state, enemy.def.pattern[enemy.patternAt].amt + enemy.status.amplify, enemy);
      }
    } else if (intent.kind === 'defend') {
      enemy.block += intent.amt;
      floater(state, enemy.index, `+${intent.amt} Block`, '#57c7ff');
    } else if (intent.kind === 'charge') {
      enemy.status.amplify += intent.amt;
      floater(state, enemy.index, `Amplify ${enemy.status.amplify}`, '#ffb84d');
    } else if (intent.kind === 'hex') {
      state.status.fracture += intent.amt;
      floater(state, 'player', `Fracture ${state.status.fracture}`, '#c792ff');
    } else if (intent.kind === 'dim') {
      state.status.dimmed += intent.amt;
      floater(state, 'player', `Dimmed ${state.status.dimmed}`, '#aab4e8');
    }
    advanceIntent(state, enemy);
  }

  // Timed statuses tick down at the end of the round.
  for (const enemy of state.enemies) {
    enemy.status.cracked = Math.max(0, enemy.status.cracked - 1);
    enemy.status.dimmed = Math.max(0, enemy.status.dimmed - 1);
  }
  state.status.cracked = Math.max(0, state.status.cracked - 1);
  state.status.dimmed = Math.max(0, state.status.dimmed - 1);

  if (!state.over) beginPlayerTurn(state, run);
}
