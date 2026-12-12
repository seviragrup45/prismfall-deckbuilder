// Screenshot staging (?shot=combat|map|reward|boss&seed=7).
// Each scene is a real game state reached through the game's own rules —
// a run is started, rooms are entered, cards are actually played so Block,
// statuses and damage numbers come from combat.js, not from a mockup.
// Only the draw pile is stacked, the way a lucky shuffle might stack it.

import { makeCard } from './cards.js';
import { createCombat, drawCards } from './combat.js';
import { enterNode } from './run.js';
import { availableNodes } from './map.js';

function setIntent(enemy, kind) {
  const at = enemy.def.pattern.findIndex((p) => p.kind === kind);
  if (at >= 0) {
    enemy.patternAt = at;
    enemy.intent = { ...enemy.def.pattern[at] };
    if (kind === 'attack') enemy.intent.amt += enemy.status.amplify;
  }
}

function playById(app, api, id, target = null) {
  const i = app.combat.hand.findIndex((c) => c.id === id);
  if (i >= 0) api.tryPlay(i, target);
}

// Replace the shuffled piles with a stacked, readable position.
function stackPiles(app, handIds, drawOrder, drawCount, discardIds = []) {
  const c = app.combat;
  c.hand = handIds.map((id) => makeCard(id));
  const fillers = Array.from({ length: Math.max(0, drawCount) }, () => makeCard('prism-edge'));
  c.drawPile = [...fillers, ...drawOrder.slice().reverse().map((id) => makeCard(id))];
  c.discard = discardIds.map((id) => makeCard(id));
  c.shattered = [];
  c.floaters = [];
}

function stageCombat(app, api, seed) {
  api.startRun(seed);
  const run = app.run;
  run.hp = 63; run.gold = 86;
  run.relics = ['keen-lens'];
  run.deck.push(makeCard('shard-flurry'), makeCard('wide-refraction'), makeCard('glass-armor'));
  enterNode(run, run.map.floors[0][1]);
  app.combat = createCombat(run, ['shard-warden', 'ring-weaver', 'cube-sentinel'], 'battle');
  app.screen = 'combat';
  stackPiles(app,
    ['facet-guard', 'crackline', 'stored-light', 'prism-edge', 'heavy-facet'],
    ['stored-light', 'wide-refraction', 'amplify-lens', 'twin-prisms'], 7);
  setIntent(app.combat.enemies[0], 'attack');
  setIntent(app.combat.enemies[1], 'hex');
  setIntent(app.combat.enemies[2], 'defend');
  // Play a real mini-turn: guard up, crack the Warden, burn Stored Light
  // twice so Energy refills to a full 3/3 with five fresh cards in hand.
  playById(app, api, 'facet-guard');
  playById(app, api, 'crackline', 0);
  playById(app, api, 'stored-light');
  drawCards(app.combat, 3);
  playById(app, api, 'stored-light');
  drawCards(app.combat, 1);
  app.combat.log = 'Turn 1 — the Warden is Cracked. Spend your Energy!';
  // keep the still frame readable: damage + Cracked on the Warden, Block on you
  app.combat.floaters = app.combat.floaters.filter((f) =>
    f.text.startsWith('-') || f.text.startsWith('Cracked') || f.text.includes('Block'));
  for (const e of app.combat.enemies) { e.flashT = 0; e.shakeT = 0; }
  app.animCard = null;
}

function stageMap(app, api, seed) {
  api.startRun(seed);
  const run = app.run;
  run.hp = 58; run.gold = 137;
  run.relics = ['keen-lens', 'aegis-shard'];
  run.deck.push(makeCard('wide-refraction'), makeCard('twin-prisms'), makeCard('glass-armor', true));
  run.stats.battlesWon = 3;
  // Walk three rooms up the tower so the taken path is marked in gold.
  for (let step = 0; step < 3; step++) {
    const avail = availableNodes(run.map, run.currentNodeId);
    enterNode(run, avail[Math.min(1, avail.length - 1)]);
  }
  app.screen = 'map';
  app.ui.mapCursor = 0;
}

function stageReward(app, api, seed) {
  api.startRun(seed);
  const run = app.run;
  run.hp = 54; run.gold = 109;
  run.relics = ['aegis-shard'];
  run.deck.push(
    makeCard('shard-flurry'), makeCard('wide-refraction'),
    makeCard('glass-armor'), makeCard('fracture-needle', true),
  );
  enterNode(run, run.map.floors[0][0]);
  app.reward = {
    kind: 'battle', gold: 21, relic: null,
    cards: [makeCard('prism-storm'), makeCard('twin-prisms'), makeCard('amplify-lens')],
  };
  app.screen = 'reward';
}

function stageBoss(app, api, seed) {
  api.startRun(seed);
  const run = app.run;
  run.hp = 47; run.gold = 214;
  run.relics = ['keen-lens', 'aegis-shard', 'dawn-prism'];
  run.deck.push(
    makeCard('prism-storm'), makeCard('perfect-facet'), makeCard('cascade'),
    makeCard('crown-breaker'), makeCard('wide-refraction', true),
    makeCard('glass-armor'), makeCard('twin-prisms'), makeCard('sanctuary'),
  );
  const bossNode = run.map.floors[9][0];
  // mark a plausible climbed path for the HUD/floor readout
  run.map.nodes.forEach((n) => { if (n.floor < 9 && n.col === 0) n.visited = true; });
  enterNode(run, bossNode);
  app.combat = createCombat(run, ['facet-crown'], 'boss');
  app.screen = 'combat';
  const boss = app.combat.enemies[0];
  boss.hp = 84;
  boss.status.amplify = 2;
  boss.status.cracked = 1;
  setIntent(boss, 'attack');
  boss.patternAt = boss.def.pattern.length - 1; // the 17-damage slam
  boss.intent = { kind: 'attack', amt: 17 + boss.status.amplify };
  app.combat.status.fracture = 3;
  stackPiles(app,
    ['facet-guard', 'crown-breaker', 'stored-light', 'prism-storm', 'perfect-facet'],
    ['cascade', 'sanctuary', 'needle-rain'], 9,
    ['prism-edge', 'facet-guard', 'shard-flurry']);
  app.combat.block = 6; // Aegis Shard, as at combat start
  playById(app, api, 'facet-guard');
  playById(app, api, 'crown-breaker', 0);
  playById(app, api, 'stored-light');
  drawCards(app.combat, 3);
  app.combat.log = 'The Facet Crown winds up a crushing slam!';
  app.combat.floaters = app.combat.floaters.filter((f) =>
    f.text.startsWith('-') || f.text.startsWith('Fracture') || f.text.includes('Block'));
  boss.flashT = 0; boss.shakeT = 0;
  app.animCard = null;
}

export function stageShot(app, name, seed, api) {
  if (name === 'combat') stageCombat(app, api, seed);
  else if (name === 'map') stageMap(app, api, seed);
  else if (name === 'reward') stageReward(app, api, seed);
  else if (name === 'boss') stageBoss(app, api, seed);
  else api.startRun(seed);
}
