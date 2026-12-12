// Prismfall — application shell and screen state machine.
// Screens: title -> map -> combat / reward / rest -> ... -> victory|defeat.
// Rules live in combat.js/run.js, drawing in render.js; this file wires
// input to rules and animates the feedback (floaters, shards, card flight).

import { DIFFICULTIES } from './config.js';
import { seedFromUrl } from './random.js';
import { cardDef } from './cards.js';
import { availableNodes } from './map.js';
import { createCombat, playCard, endTurn } from './combat.js';
import {
  createRun, enterNode, encounter, combatReward, cacheReward,
  grantRelic, restHeal, upgradeCard,
} from './run.js';
import { draw, cardRect, enemyCenter, PLAYER_POS } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const fixedSeed = seedFromUrl(location.search);

export const app = {
  screen: 'title',
  seed: fixedSeed ?? (Date.now() % 100000),
  difficultyIndex: 1,
  run: null, combat: null, reward: null,
  time: 0, fade: 0, frozen: false,
  particles: [], animCard: null, pending: null,
  ui: {
    mx: -99, my: -99, hoverCard: null, selectedCard: null,
    buttons: [], deckOpen: false, mapCursor: 0, restMode: null, restDone: null,
  },
};

function go(screen) {
  app.screen = screen;
  app.fade = 0.55;
  app.ui.selectedCard = null;
  app.ui.hoverCard = null;
}

export function startRun(seed = app.seed) {
  app.seed = seed;
  app.run = createRun(seed, DIFFICULTIES[app.difficultyIndex]);
  app.combat = null; app.reward = null;
  app.ui.mapCursor = 0; app.ui.deckOpen = false;
  go('map');
}

export function chooseNode(node) {
  const run = app.run;
  enterNode(run, node);
  app.ui.mapCursor = 0;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    app.combat = createCombat(run, encounter(run, node), node.type);
    go('combat');
  } else if (node.type === 'rest') {
    app.ui.restMode = null; app.ui.restDone = null;
    go('rest');
  } else if (node.type === 'cache') {
    app.reward = { ...cacheReward(run), kind: 'cache' };
    go('reward');
  }
}

function spawnShards(x, y, color, n = 26) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (i % 5) * 0.37;
    const speed = 90 + (i % 7) * 38;
    app.particles.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 70,
      size: 5 + (i % 4) * 3, color, rot: a, spin: (i % 5 - 2) * 3,
      t: 0, life: 0.85,
    });
  }
}

function consumeEvents() {
  if (!app.combat) return;
  for (const ev of app.combat.events.splice(0)) {
    if (ev.kind === 'shatter') {
      const e = app.combat.enemies[ev.index];
      const pos = enemyCenter(ev.index, app.combat.enemies.length, e.boss);
      spawnShards(pos.x, pos.y, e.color, e.boss ? 60 : 28);
    } else if (ev.kind === 'playerHit' && ev.lost > 0) {
      spawnShards(PLAYER_POS.x, PLAYER_POS.y, '#ff5d73', 12);
    }
  }
}

function checkCombatEnd() {
  const c = app.combat;
  if (!c || !c.over || app.pending) return;
  const run = app.run;
  run.hp = c.hp;
  app.pending = {
    t: 1.0,
    fn: () => {
      if (c.won) {
        if (c.kind === 'boss') { go('victory'); return; }
        app.reward = { ...combatReward(run, c.kind), kind: c.kind, relic: null };
        if (c.kind === 'elite') app.reward.relic = grantRelic(run);
        app.combat = null;
        go('reward');
      } else {
        run.killer = c.killer;
        app.combat = null;
        go('defeat');
      }
    },
  };
}

export function tryPlay(handIndex, targetIndex = null) {
  const c = app.combat;
  const card = c.hand[handIndex];
  if (!card) return false;
  const rect = cardRect(handIndex, c.hand.length);
  if (!playCard(c, app.run, handIndex, targetIndex)) return false;
  app.animCard = { card, fromX: rect.x, fromY: rect.y - 30, t: 0 };
  app.ui.selectedCard = null;
  consumeEvents();
  checkCombatEnd();
  return true;
}

export function pressEndTurn() {
  if (app.screen !== 'combat' || app.pending) return;
  app.ui.selectedCard = null;
  endTurn(app.combat, app.run);
  consumeEvents();
  checkCombatEnd();
}

function clickCard(i) {
  const c = app.combat;
  const card = c.hand[i];
  if (!card || app.pending) return;
  if (cardDef(card).cost > c.energy) {
    c.log = `Not enough Energy for ${cardDef(card).name} (cost ${cardDef(card).cost}).`;
    return;
  }
  if (cardDef(card).target === 'enemy') {
    app.ui.selectedCard = app.ui.selectedCard === i ? null : i;
  } else {
    tryPlay(i);
  }
}

function handleButton(id) {
  const run = app.run;
  if (id === 'start') startRun();
  else if (id.startsWith('diff-')) app.difficultyIndex = Number(id.slice(5));
  else if (id === 'deck') app.ui.deckOpen = true;
  else if (id === 'close-deck') app.ui.deckOpen = false;
  else if (id.startsWith('node-')) {
    const node = run.map.byId.get(Number(id.slice(5)));
    if (availableNodes(run.map, run.currentNodeId).includes(node)) chooseNode(node);
  } else if (id.startsWith('card-')) clickCard(Number(id.slice(5)));
  else if (id.startsWith('enemy-')) {
    if (app.ui.selectedCard !== null) tryPlay(app.ui.selectedCard, Number(id.slice(6)));
  } else if (id === 'end-turn') pressEndTurn();
  else if (id.startsWith('reward-')) {
    run.deck.push(app.reward.cards[Number(id.slice(7))]);
    app.reward = null;
    go('map');
  } else if (id === 'skip-reward') { app.reward = null; go('map'); }
  else if (id === 'rest-heal') {
    app.ui.restDone = `You rest among the facets. Healed ${restHeal(run)} HP.`;
  } else if (id === 'rest-upgrade') app.ui.restMode = 'upgrade';
  else if (id === 'rest-back') app.ui.restMode = null;
  else if (id.startsWith('upgrade-')) {
    if (upgradeCard(run, Number(id.slice(8)))) {
      app.ui.restMode = null;
      app.ui.restDone = 'The card rings clearer now. Upgraded!';
    }
  } else if (id === 'to-map') go('map');
  else if (id === 'new-run') startRun(fixedSeed !== null ? app.seed + 1 : Date.now() % 100000);
  else if (id === 'to-title') { app.run = null; go('title'); }
}

const handlers = {
  move(x, y) {
    app.ui.hoverCard = null;
    if (app.screen === 'combat' && app.combat && !app.ui.deckOpen) {
      app.combat.hand.forEach((card, i) => {
        const r = cardRect(i, app.combat.hand.length);
        if (x >= r.x && x <= r.x + r.w && y >= r.y - 30 && y <= r.y + r.h) app.ui.hoverCard = i;
      });
    }
  },
  click(x, y) {
    const hit = [...app.ui.buttons].reverse()
      .find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (hit) handleButton(hit.id);
    else if (app.screen === 'combat') app.ui.selectedCard = null;
  },
  key(k) {
    if (k === 'd' || k === 'D') {
      if (app.run && app.screen !== 'title') app.ui.deckOpen = !app.ui.deckOpen;
      return;
    }
    if (app.ui.deckOpen) { if (k === 'Escape') app.ui.deckOpen = false; return; }
    if (app.screen === 'title') {
      if (k === 'Enter' || k === ' ') startRun();
      if (k >= '1' && k <= '3') app.difficultyIndex = Number(k) - 1;
    } else if (app.screen === 'map') {
      const avail = availableNodes(app.run.map, app.run.currentNodeId);
      if (k >= '1' && k <= '9' && avail[Number(k) - 1]) chooseNode(avail[Number(k) - 1]);
      if (k === 'ArrowRight' || k === 'ArrowDown') app.ui.mapCursor = Math.min(avail.length - 1, app.ui.mapCursor + 1);
      if (k === 'ArrowLeft' || k === 'ArrowUp') app.ui.mapCursor = Math.max(0, app.ui.mapCursor - 1);
      if (k === 'Enter' && avail[app.ui.mapCursor]) chooseNode(avail[app.ui.mapCursor]);
    } else if (app.screen === 'combat') {
      if (k === ' ' || k === 'e' || k === 'E') pressEndTurn();
      else if (k === 'Escape') app.ui.selectedCard = null;
      else if (k >= '1' && k <= '9') {
        const i = Number(k) - 1;
        if (app.ui.selectedCard !== null && app.combat.enemies[i]?.hp > 0) {
          tryPlay(app.ui.selectedCard, i);
        } else if (app.combat.hand[i]) clickCard(i);
      }
    } else if (app.screen === 'reward') {
      if (k >= '1' && k <= '3') handleButton(`reward-${Number(k) - 1}`);
      if (k === 'Escape' || k === 's') handleButton('skip-reward');
    } else if (app.screen === 'rest') {
      if (app.ui.restDone && (k === 'Enter' || k === ' ')) go('map');
      else if (k === '1' && !app.ui.restMode) handleButton('rest-heal');
      else if (k === '2' && !app.ui.restMode) handleButton('rest-upgrade');
      else if (k === 'Escape') app.ui.restMode = null;
    } else if (app.screen === 'victory' || app.screen === 'defeat') {
      if (k === 'Enter' || k === ' ') handleButton('new-run');
    }
  },
};

attachInput(canvas, app, handlers);

const shot = params.get('shot');
if (shot) {
  app.frozen = true;
  app.time = 1.35;
  stageShot(app, shot, fixedSeed ?? 7, { startRun, chooseNode, tryPlay, go });
  app.fade = 0;
  // age feedback a touch so floaters sit mid-flight in the still frame
  for (const p of app.particles) p.t = 0.32;
  if (app.combat) for (const f of app.combat.floaters) f.t = 0.28;
  if (app.animCard) app.animCard.t = 0.2;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!app.frozen) {
    app.time += dt;
    app.fade = Math.max(0, app.fade - dt * 1.6);
    if (app.animCard) {
      app.animCard.t += dt;
      if (app.animCard.t > 0.45) app.animCard = null;
    }
    app.particles = app.particles.filter((p) => (p.t += dt) < p.life);
    if (app.combat) {
      const c = app.combat;
      c.floaters = c.floaters.filter((f) => (f.t += dt) < f.life);
      for (const e of c.enemies) {
        e.flashT = Math.max(0, e.flashT - dt);
        e.shakeT = Math.max(0, e.shakeT - dt);
        if (e.hp <= 0) e.deadT += dt;
      }
    }
    if (app.pending) {
      app.pending.t -= dt;
      if (app.pending.t <= 0) { const fn = app.pending.fn; app.pending = null; fn(); }
    }
  }
  draw(app, ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
