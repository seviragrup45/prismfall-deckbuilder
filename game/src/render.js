// Rendering: every screen of Prismfall drawn with canvas shapes only.
// Layout helpers are exported so input.js hit-tests exactly what is drawn,
// and each frame rebuilds app.ui.buttons — the clickable regions on screen.

import { W, H, COLORS, DIFFICULTIES } from './config.js';
import { cardDef, cardName, describe, RELICS } from './cards.js';
import { NODE_INFO, availableNodes } from './map.js';
import { intentLabel } from './enemies.js';
import { runTimeText } from './run.js';

const FONT = '"Segoe UI", system-ui, Arial, sans-serif';

// ---- layout ---------------------------------------------------------------
export function cardRect(i, count) {
  const w = 152, h = 214, gap = count > 6 ? 96 : 160;
  const total = gap * (count - 1) + w;
  return { x: (W - total) / 2 + i * gap, y: H - h - 8, w, h };
}
export function enemyCenter(i, count, boss = false) {
  if (boss) return { x: 830, y: 315 };
  const spread = count === 1 ? [830] : count === 2 ? [700, 970] : [590, 830, 1070];
  return { x: spread[i] ?? 830, y: 292 };
}
export const PLAYER_POS = { x: 185, y: 300 };
export function nodeXY(node) {
  return { x: 105 + node.x * 845, y: 653 - node.floor * 57 };
}

// ---- small helpers ---------------------------------------------------------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h, edge = COLORS.panelEdge) {
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = COLORS.panel; ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
}
function text(ctx, str, x, y, size, color = COLORS.ink, align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function wrap(ctx, str, maxW, size, weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}
function button(app, ctx, id, x, y, w, h, label, opts = {}) {
  const hover = app.ui.mx >= x && app.ui.mx <= x + w && app.ui.my >= y && app.ui.my <= y + h;
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = opts.fill || (hover ? '#3d4fb8' : '#27336e');
  ctx.fill();
  ctx.strokeStyle = opts.edge || (hover ? COLORS.gold : COLORS.panelEdge);
  ctx.lineWidth = hover ? 3 : 2; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 20, opts.color || COLORS.ink, 'center', 800);
  app.ui.buttons.push({ id, x, y, w, h });
  return hover;
}

// Crystal-tower backdrop: gradient, starfield dust, silhouette shards.
function background(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COLORS.bgGlow);
  g.addColorStop(0.45, COLORS.bgMid);
  g.addColorStop(1, COLORS.bgDeep);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) {
    const x = ((i * 173) % 1270) + 5, y = ((i * 97) % 560) + 10;
    ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(time * 0.7 + i));
    ctx.fillStyle = '#cdd8ff';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(10,14,40,0.55)';
  for (let i = 0; i < 9; i++) {
    const bx = i * 155 - 40, bh = 120 + ((i * 53) % 150);
    ctx.beginPath();
    ctx.moveTo(bx, H); ctx.lineTo(bx + 55, H - bh); ctx.lineTo(bx + 120, H);
    ctx.closePath(); ctx.fill();
  }
  // one great faint prism behind the action
  ctx.strokeStyle = 'rgba(140,160,255,0.13)'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(640, 60); ctx.lineTo(880, 430); ctx.lineTo(400, 430); ctx.closePath(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(640, 60); ctx.lineTo(640, 430); ctx.stroke();
}

// ---- cards -----------------------------------------------------------------
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const d = cardDef(card);
  const s = w / 152;
  ctx.save();
  if (opts.dim) ctx.globalAlpha = 0.45;
  if (opts.glow) { ctx.shadowColor = COLORS.gold; ctx.shadowBlur = 22; }
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#232c63'); g.addColorStop(1, '#141b42');
  rr(ctx, x, y, w, h, 12 * s);
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = COLORS[d.rarity]; ctx.lineWidth = (opts.selected ? 4 : 2.5) * s; ctx.stroke();
  // type band
  ctx.save();
  rr(ctx, x, y, w, h, 12 * s); ctx.clip();
  ctx.fillStyle = COLORS[d.type];
  ctx.globalAlpha *= 0.85;
  ctx.fillRect(x, y, w, 30 * s);
  ctx.restore();
  // shrink long names ("Wide Refraction") so they never clip the cost orb
  let nameSize = 16.5 * s;
  ctx.font = `800 ${nameSize}px ${FONT}`;
  while (ctx.measureText(cardName(card)).width > w - 46 * s && nameSize > 11 * s) {
    nameSize -= 0.5 * s;
    ctx.font = `800 ${nameSize}px ${FONT}`;
  }
  text(ctx, cardName(card), x + w / 2 + 10 * s, y + 16 * s, nameSize, '#10142e', 'center', 800);
  // cost orb
  ctx.beginPath(); ctx.arc(x + 17 * s, y + 17 * s, 15 * s, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.energy; ctx.fill();
  ctx.strokeStyle = '#7a4a08'; ctx.lineWidth = 2 * s; ctx.stroke();
  text(ctx, String(d.cost), x + 17 * s, y + 18 * s, 19 * s, '#3a2403', 'center', 900);
  text(ctx, `${d.type.toUpperCase()} · ${d.rarity}`, x + w / 2, y + 44 * s, 12.5 * s, COLORS[d.rarity], 'center', 700);
  // geometric glyph art, one per type — no creatures, only facets
  const cx = x + w / 2, cy = y + 86 * s, r = 30 * s;
  ctx.strokeStyle = COLORS[d.type]; ctx.lineWidth = 3 * s;
  ctx.beginPath();
  if (d.type === 'attack') {
    ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 0.8, cy + r * 0.7); ctx.lineTo(cx - r * 0.8, cy + r * 0.7);
    ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r * 0.7); ctx.stroke();
  } else if (d.type === 'skill') {
    ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 0.75, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r * 0.75, cy);
    ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - r * 0.75, cy); ctx.lineTo(cx + r * 0.75, cy); ctx.stroke();
  } else {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.35, 0, Math.PI * 2); ctx.stroke();
  }
  // rules text
  let ty = y + 130 * s;
  for (const line of describe(card)) {
    for (const part of wrap(ctx, line, w - 18 * s, 14.5 * s)) {
      text(ctx, part, cx, ty, 14.5 * s, COLORS.ink, 'center', 600);
      ty += 18 * s;
    }
  }
  ctx.restore();
}

// ---- constructs & player ----------------------------------------------------
function drawConstruct(ctx, e, cx, cy, time) {
  const scale = e.boss ? 1.9 : 1;
  const bob = Math.sin(time * 1.6 + e.index * 2) * 5;
  const shake = e.shakeT > 0 ? Math.sin(e.shakeT * 60) * 7 * e.shakeT : 0;
  const x = cx + shake, y = cy + bob;
  ctx.save();
  if (e.hp <= 0) ctx.globalAlpha = Math.max(0, 0.55 - e.deadT);
  ctx.shadowColor = e.color; ctx.shadowBlur = 26;
  const g = ctx.createLinearGradient(x, y - 80 * scale, x, y + 80 * scale);
  g.addColorStop(0, e.color); g.addColorStop(1, e.color2);
  ctx.fillStyle = g;
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
  const P = (pts) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(x + px * scale, y + py * scale) : ctx.lineTo(x + px * scale, y + py * scale)));
    ctx.closePath(); ctx.fill(); ctx.stroke();
  };
  if (e.shape === 'triangle') {
    P([[0, -78], [66, 58], [-66, 58]]);
    ctx.beginPath(); ctx.moveTo(x, y - 78 * scale); ctx.lineTo(x, y + 58 * scale); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y + 8 * scale, 15 * scale, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
  } else if (e.shape === 'cube') {
    P([[-52, -30], [0, -62], [52, -30], [0, 2]]);            // top face
    ctx.globalAlpha *= 0.82;
    P([[-52, -30], [0, 2], [0, 66], [-52, 34]]);             // left face
    ctx.globalAlpha *= 0.75;
    P([[52, -30], [0, 2], [0, 66], [52, 34]]);               // right face
  } else if (e.shape === 'ring') {
    ctx.lineWidth = 20 * scale; ctx.strokeStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 52 * scale, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.arc(x, y, 62 * scale, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 42 * scale, 0, Math.PI * 2); ctx.stroke();
    for (let k = 0; k < 3; k++) {
      const a = time * 1.2 + (k * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 52 * scale, y + Math.sin(a) * 52 * scale, 9 * scale, 0, Math.PI * 2);
      ctx.fillStyle = '#fff'; ctx.fill();
    }
  } else if (e.shape === 'hexagon') {
    const pts = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
      pts.push([Math.cos(a) * 62, Math.sin(a) * 62]);
    }
    P(pts);
    ctx.beginPath(); ctx.arc(x, y, 24 * scale, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 10 * scale, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
  } else if (e.shape === 'obelisk') {
    P([[0, -92], [34, -20], [22, 72], [-22, 72], [-34, -20]]);
    ctx.beginPath(); ctx.moveTo(x, y - 92 * scale); ctx.lineTo(x, y + 72 * scale); ctx.stroke();
  } else { // crown — the Facet Crown, a floating circlet of crystal points
    P([[-86, 46], [-86, -34], [-44, 8], [0, -78], [44, 8], [86, -34], [86, 46]]);
    for (const gx of [-52, 0, 52]) {
      ctx.beginPath();
      ctx.moveTo(x + gx * scale, y - 2 * scale);
      ctx.lineTo(x + (gx + 13) * scale, y + 20 * scale);
      ctx.lineTo(x + gx * scale, y + 42 * scale);
      ctx.lineTo(x + (gx - 13) * scale, y + 20 * scale);
      ctx.closePath();
      ctx.fillStyle = gx === 0 ? '#ff5d73' : '#57c7ff'; ctx.fill(); ctx.stroke();
    }
  }
  if (e.flashT > 0) {
    // a soft glint, not a white-out: the construct must stay readable
    ctx.globalAlpha = Math.min(0.4, e.flashT * 1.8);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x, y, 54 * scale, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawPlayer(ctx, combat, time) {
  const { x, y } = PLAYER_POS;
  const bob = Math.sin(time * 1.8) * 6;
  ctx.save();
  ctx.shadowColor = '#57c7ff'; ctx.shadowBlur = 30;
  const g = ctx.createLinearGradient(x, y - 70, x, y + 70);
  g.addColorStop(0, '#bdf3ff'); g.addColorStop(0.5, '#57c7ff'); g.addColorStop(1, '#7a5cff');
  ctx.fillStyle = g;
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
  // floating octahedron core — you are a prism, not a person
  const pts = [[0, -72], [46, 0], [0, 72], [-46, 0]];
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(x + px, y + bob + py) : ctx.lineTo(x + px, y + bob + py)));
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 46, y + bob); ctx.lineTo(x + 46, y + bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y + bob - 72); ctx.lineTo(x, y + bob + 72); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y + bob, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff'; ctx.fill();
  // orbit ring
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(140,220,255,0.75)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y + bob + 8, 72, 20, -0.25, 0, Math.PI * 2); ctx.stroke();
  for (let k = 0; k < 3; k++) {
    const a = time * 2 + (k * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 72, y + bob + 8 + Math.sin(a) * 20, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd166'; ctx.fill();
  }
  if (combat && combat.block > 0) {
    ctx.strokeStyle = 'rgba(87,199,255,0.9)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(x, y + bob, 88, -Math.PI * 0.75, Math.PI * 0.75); ctx.stroke();
  }
  ctx.restore();
}

function statusChips(ctx, status, block, cx, y, leftAlign = false) {
  const chips = [];
  if (block > 0) chips.push([`⬢ Block ${block}`, COLORS.block]);
  if (status.amplify > 0) chips.push([`✦ Amplify ${status.amplify}`, COLORS.energy]);
  if (status.cracked > 0) chips.push([`⚡ Cracked ${status.cracked}`, '#ffb84d']);
  if (status.dimmed > 0) chips.push([`◐ Dimmed ${status.dimmed}`, COLORS.dim]);
  if (status.fracture > 0) chips.push([`◆ Fracture ${status.fracture}`, '#c792ff']);
  if (!chips.length) return;
  ctx.font = `700 14px ${FONT}`;
  const widths = chips.map(([label]) => ctx.measureText(label).width + 20);
  let x = leftAlign ? cx : cx - widths.reduce((a, b) => a + b + 6, -6) / 2;
  chips.forEach(([label, color], i) => {
    rr(ctx, x, y, widths[i], 26, 13);
    ctx.fillStyle = 'rgba(10,14,40,0.88)'; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, label, x + widths[i] / 2, y + 14, 14, color, 'center', 700);
    x += widths[i] + 6;
  });
}

function hpBar(ctx, cx, y, w, hp, maxHp, label) {
  rr(ctx, cx - w / 2, y, w, 22, 8);
  ctx.fillStyle = COLORS.hpBack; ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    rr(ctx, cx - w / 2, y, Math.max(14, w * frac), 22, 8);
    ctx.fillStyle = frac > 0.35 ? COLORS.hp : '#ff2e4d'; ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5;
  rr(ctx, cx - w / 2, y, w, 22, 8); ctx.stroke();
  text(ctx, label, cx, y + 12, 15, '#ffffff', 'center', 800);
}

// ---- HUD --------------------------------------------------------------------
function drawHud(app, ctx) {
  const run = app.run;
  if (!run) return;
  ctx.fillStyle = 'rgba(8,11,32,0.92)'; ctx.fillRect(0, 0, W, 48);
  ctx.fillStyle = COLORS.panelEdge; ctx.fillRect(0, 48, W, 2);
  text(ctx, '◆ PRISMFALL', 18, 25, 19, COLORS.ink, 'left', 900);
  const hp = app.screen === 'combat' && app.combat ? app.combat.hp : run.hp;
  hpBar(ctx, 330, 13, 210, hp, run.maxHp, `HP ${hp}/${run.maxHp}`);
  text(ctx, `● ${run.gold} gold`, 465, 25, 18, COLORS.gold, 'left', 800);
  text(ctx, run.floor >= 0 ? `Floor ${run.floor + 1} / 10` : 'Tower base', 600, 25, 18, COLORS.dim, 'left', 700);
  // relic diamonds
  run.relics.forEach((id, i) => {
    const x = 745 + i * 30;
    ctx.save();
    ctx.translate(x, 24); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = COLORS.gold; ctx.fillRect(-8, -8, 16, 16);
    ctx.strokeStyle = '#7a4a08'; ctx.strokeRect(-8, -8, 16, 16);
    ctx.restore();
    if (app.ui.mx > x - 14 && app.ui.mx < x + 14 && app.ui.my < 48) {
      panel(ctx, x - 90, 56, 230, 58);
      text(ctx, RELICS[id].name, x + 25, 74, 16, COLORS.gold, 'center', 800);
      text(ctx, RELICS[id].text, x + 25, 96, 13.5, COLORS.ink, 'center', 600);
    }
  });
  text(ctx, `seed ${run.seed}`, 1062, 25, 15, COLORS.faint, 'right', 600);
  button(app, ctx, 'deck', 1080, 7, 182, 36, `▦ Deck (${run.deck.length})  [D]`, { size: 17 });
}

// ---- screens -----------------------------------------------------------------
function drawTitle(app, ctx) {
  drawPlayerTitle(ctx, app.time);
  text(ctx, 'PRISMFALL', W / 2, 118, 92, COLORS.ink, 'center', 900);
  text(ctx, 'A roguelike deckbuilder inside a tower of crystal', W / 2, 178, 24, COLORS.dim, 'center', 600);
  panel(ctx, 300, 214, 680, 196);
  const lines = [
    'You are a floating prism core. Climb 10 floors of rooms,',
    'shatter geometric constructs with your deck, and break',
    'the Facet Crown at the top — or fall trying.',
    '',
    'Read enemy intents. Spend 3 Energy each turn. Block big hits.',
    'Win cards, rest, upgrade, and grow your deck every floor.',
    'Mouse: click cards and targets   ·   Keys: 1-5, Space, D, Esc',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 244 + i * 24, 18.5, i < 3 ? COLORS.ink : COLORS.dim, 'center', 600));
  DIFFICULTIES.forEach((diff, i) => {
    const x = 330 + i * 220;
    const active = app.difficultyIndex === i;
    button(app, ctx, `diff-${i}`, x, 436, 200, 58, diff.name, {
      size: 21, fill: active ? '#7a4a08' : undefined, edge: active ? COLORS.gold : undefined,
    });
    text(ctx, diff.blurb, x + 100, 514, 14.5, COLORS.dim, 'center', 600);
  });
  button(app, ctx, 'start', W / 2 - 170, 544, 340, 72, '▶  START RUN', { size: 30, fill: '#1f6a4a', edge: COLORS.good });
  text(ctx, `seed ${app.seed}  ·  add ?seed=N to the address for a fixed tower`, W / 2, 648, 16, COLORS.faint, 'center', 600);
  text(ctx, 'Every run is different. Death is permanent. The Crown is waiting.', W / 2, 682, 16, COLORS.dim, 'center', 600);
}

function drawPlayerTitle(ctx, time) {
  // decorative prism pair flanking the title
  for (const x of [190, 1090]) {
    ctx.save();
    ctx.shadowColor = '#57c7ff'; ctx.shadowBlur = 34;
    const g = ctx.createLinearGradient(x, 40, x, 220);
    g.addColorStop(0, '#bdf3ff'); g.addColorStop(1, '#7a5cff');
    ctx.fillStyle = g;
    const bob = Math.sin(time * 1.5 + x) * 8;
    ctx.beginPath();
    ctx.moveTo(x, 52 + bob); ctx.lineTo(x + 52, 140 + bob); ctx.lineTo(x, 228 + bob); ctx.lineTo(x - 52, 140 + bob);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawMap(app, ctx) {
  const run = app.run;
  const avail = availableNodes(run.map, run.currentNodeId);
  const availIds = new Set(avail.map((n) => n.id));
  text(ctx, 'Choose your next room', 300, 80, 30, COLORS.ink, 'center', 900);
  text(ctx, 'Every path climbs to the Facet Crown.', 300, 108, 16, COLORS.dim, 'center', 600);
  // paths
  for (const node of run.map.nodes) {
    const a = nodeXY(node);
    for (const nextId of node.next) {
      const b = nodeXY(run.map.byId.get(nextId));
      const taken = node.visited && run.map.byId.get(nextId).visited;
      const open = node.id === run.currentNodeId && availIds.has(nextId);
      ctx.strokeStyle = taken ? COLORS.gold : open ? 'rgba(94,234,160,0.95)' : 'rgba(120,135,220,0.4)';
      ctx.lineWidth = taken || open ? 4 : 2;
      ctx.setLineDash(open ? [8, 6] : []);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // floor labels
  for (let f = 0; f < 10; f++) {
    text(ctx, f === 9 ? 'TOP' : `${f + 1}`, 48, 653 - f * 57, 16, COLORS.faint, 'center', 800);
  }
  avail.forEach((node, i) => {
    const { x, y } = nodeXY(node);
    app.ui.buttons.push({ id: `node-${node.id}`, x: x - 34, y: y - 34, w: 68, h: 68 });
    if (app.ui.mapCursor === i) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, 40, 0, Math.PI * 2); ctx.stroke();
    }
    text(ctx, `${i + 1}`, x + 38, y - 30, 16, COLORS.good, 'center', 900);
  });
  for (const node of run.map.nodes) {
    const { x, y } = nodeXY(node);
    const info = NODE_INFO[node.type];
    const isAvail = availIds.has(node.id);
    const isCurrent = node.id === run.currentNodeId;
    const pulse = isAvail ? 3 + Math.sin(app.time * 4) * 2 : 0;
    ctx.save();
    if (isAvail) { ctx.shadowColor = info.color; ctx.shadowBlur = 22; }
    ctx.beginPath(); ctx.arc(x, y, (node.type === 'boss' ? 34 : 27) + pulse, 0, Math.PI * 2);
    ctx.fillStyle = node.visited && !isCurrent ? '#2a3160' : '#1a2150';
    ctx.fill();
    ctx.strokeStyle = isCurrent ? '#ffffff' : info.color;
    ctx.lineWidth = isAvail || isCurrent ? 4 : 2.5;
    ctx.stroke();
    ctx.restore();
    text(ctx, node.visited && !isCurrent ? '✓' : info.symbol, x, y + 1, node.type === 'boss' ? 30 : 24,
      node.visited && !isCurrent ? COLORS.faint : info.color, 'center', 900);
    // labels only where they matter — the legend names the rest, and
    // labelling every node collides with the floor below
    if (node.type === 'boss') {
      text(ctx, info.label, x, y + 52, 15, COLORS.dim, 'center', 600);
    } else if (isAvail) {
      // beside the node: below it sits the room you just cleared
      text(ctx, info.label, x + 42, y, 16, COLORS.ink, 'left', 800);
    }
    if (isCurrent) text(ctx, 'YOU ▸', x - 42, y, 15, '#ffffff', 'right', 900);
  }
  // legend + run summary
  panel(ctx, 1000, 84, 262, 400);
  text(ctx, 'ROOMS', 1131, 112, 20, COLORS.ink, 'center', 900);
  Object.values(NODE_INFO).forEach((info, i) => {
    const y = 152 + i * 42;
    ctx.beginPath(); ctx.arc(1040, y, 17, 0, Math.PI * 2);
    ctx.fillStyle = '#1a2150'; ctx.fill();
    ctx.strokeStyle = info.color; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, info.symbol, 1040, y + 1, 17, info.color, 'center', 900);
    text(ctx, info.label, 1070, y, 18, COLORS.ink, 'left', 700);
  });
  const notes = {
    Battle: 'win a card + gold', Elite: 'hard fight, win a relic',
    Rest: 'heal 30% or upgrade', Cache: 'gold + card choice', BOSS: 'win the run',
  };
  Object.values(NODE_INFO).forEach((info, i) => {
    text(ctx, notes[info.label], 1070, 152 + i * 42 + 17, 13.5, COLORS.faint, 'left', 600);
  });
  text(ctx, `Deck: ${run.deck.length} cards`, 1131, 382, 17, COLORS.dim, 'center', 700);
  text(ctx, `Relics: ${run.relics.length}`, 1131, 410, 17, COLORS.dim, 'center', 700);
  text(ctx, `Battles won: ${run.stats.battlesWon}`, 1131, 438, 17, COLORS.dim, 'center', 700);
  text(ctx, 'Click a glowing room,', 1131, 522, 16, COLORS.faint, 'center', 600);
  text(ctx, 'or press 1-4 / arrows + Enter', 1131, 548, 16, COLORS.faint, 'center', 600);
}

function drawCombat(app, ctx) {
  const c = app.combat;
  const run = app.run;
  text(ctx, c.log, W / 2, 74, 19, COLORS.dim, 'center', 700);
  if (app.ui.selectedCard !== null) {
    text(ctx, 'Choose a target construct  ·  Esc to cancel', W / 2, 104, 20, COLORS.gold, 'center', 800);
  } else {
    // total telegraphed damage, so the Block-or-race decision is one glance
    let incoming = 0;
    for (const e of c.enemies) {
      if (e.hp > 0 && e.intent?.kind === 'attack') {
        let amt = e.intent.amt;
        if (e.status.dimmed > 0) amt = Math.floor(amt * 0.75);
        if (c.status.cracked > 0) amt = Math.floor(amt * 1.5);
        incoming += amt * (e.intent.hits || 1);
      }
    }
    if (incoming > 0) {
      const label = `⚔ Incoming: ${incoming}${c.block > 0 ? `  ·  your Block: ${c.block}` : '  ·  no Block up!'}`;
      ctx.font = `800 17px ${FONT}`;
      const w = ctx.measureText(label).width + 36;
      // left of centre, clear of the enemy nameplates
      rr(ctx, 335 - w / 2, 88, w, 34, 17);
      ctx.fillStyle = 'rgba(90,18,36,0.92)'; ctx.fill();
      ctx.strokeStyle = COLORS.hp; ctx.lineWidth = 2; ctx.stroke();
      text(ctx, label, 335, 106, 17, '#ffd7de', 'center', 800);
    }
  }
  drawPlayer(ctx, c, app.time);
  text(ctx, 'PRISM CORE (YOU)', PLAYER_POS.x, PLAYER_POS.y - 118, 16, COLORS.dim, 'center', 800);
  hpBar(ctx, PLAYER_POS.x, PLAYER_POS.y + 104, 190, c.hp, c.maxHp, `HP ${c.hp}/${c.maxHp}`);
  // left-aligned so chips never hide behind the draw pile
  statusChips(ctx, c.status, c.block, 126, PLAYER_POS.y + 136, true);

  c.enemies.forEach((e, i) => {
    const pos = enemyCenter(i, c.enemies.length, e.boss);
    if (e.hp > 0) {
      // intent pill — the most important text on screen
      const label = intentLabel(e.intent);
      ctx.font = `800 18px ${FONT}`;
      const w = ctx.measureText(label).width + 34;
      const iy = pos.y - (e.boss ? 185 : 138);
      rr(ctx, pos.x - w / 2, iy - 19, w, 38, 19);
      ctx.fillStyle = e.intent.kind === 'attack' ? 'rgba(90,18,36,0.95)' : 'rgba(16,24,64,0.95)';
      ctx.fill();
      ctx.strokeStyle = e.intent.kind === 'attack' ? COLORS.hp : COLORS.block;
      ctx.lineWidth = 2.5; ctx.stroke();
      text(ctx, label, pos.x, iy + 1, 18, e.intent.kind === 'attack' ? '#ffd7de' : COLORS.ink, 'center', 800);
      text(ctx, e.name.toUpperCase(), pos.x, iy - 38, 17, e.color, 'center', 900);
      if (app.ui.selectedCard !== null) {
        ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 3;
        ctx.setLineDash([7, 6]);
        ctx.beginPath(); ctx.arc(pos.x, pos.y, e.boss ? 150 : 96, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        app.ui.buttons.push({ id: `enemy-${i}`, x: pos.x - 90, y: pos.y - 100, w: 180, h: 210 });
      }
    }
    drawConstruct(ctx, e, pos.x, pos.y, app.time);
    if (e.hp > 0) {
      hpBar(ctx, pos.x, pos.y + (e.boss ? 112 : 92), e.boss ? 260 : 176, e.hp, e.maxHp, `${e.hp}/${e.maxHp}`);
      statusChips(ctx, e.status, e.block, pos.x, pos.y + (e.boss ? 142 : 122));
    }
  });

  // piles, lifted so their labels clear the energy orb and End Turn
  drawPile(ctx, 34, 424, c.drawPile.length, 'DRAW DECK', '#57c7ff');
  drawPile(ctx, W - 128, 424, c.discard.length, 'DISCARD', '#aab4e8');
  if (c.shattered.length) text(ctx, `Shattered: ${c.shattered.length}`, W - 82, 408, 14, COLORS.faint, 'center', 600);

  // energy orb + counter
  const ex = 86, ey = 616;
  ctx.save();
  ctx.shadowColor = COLORS.energy; ctx.shadowBlur = 24;
  const eg = ctx.createRadialGradient(ex - 12, ey - 14, 6, ex, ey, 48);
  eg.addColorStop(0, '#ffe3ae'); eg.addColorStop(1, '#e07f13');
  ctx.beginPath(); ctx.arc(ex, ey, 46, 0, Math.PI * 2);
  ctx.fillStyle = eg; ctx.fill();
  ctx.strokeStyle = '#7a4a08'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  text(ctx, `${c.energy}/${c.maxEnergy}`, ex, ey + 1, 30, '#3a2403', 'center', 900);
  text(ctx, 'ENERGY', ex, ey + 60, 17, COLORS.energy, 'center', 900);
  for (let i = 0; i < c.maxEnergy; i++) {
    ctx.beginPath(); ctx.arc(ex - 26 + i * 26, ey + 86, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < c.energy ? COLORS.energy : 'rgba(255,184,77,0.22)';
    ctx.fill();
  }

  button(app, ctx, 'end-turn', W - 206, 580, 182, 70, 'END TURN ▸', { size: 24, fill: '#7a2f1f', edge: COLORS.bad });
  text(ctx, '[Space]', W - 115, 668, 14, COLORS.faint, 'center', 600);

  // hand
  c.hand.forEach((card, i) => {
    const r = cardRect(i, c.hand.length);
    const hover = app.ui.hoverCard === i;
    const selected = app.ui.selectedCard === i;
    const lift = selected ? 44 : hover ? 26 : 0;
    drawCard(ctx, card, r.x, r.y - lift, r.w, r.h, {
      dim: cardDef(card).cost > c.energy && !selected,
      glow: hover || selected, selected,
    });
    text(ctx, `[${i + 1}]`, r.x + r.w - 20, r.y - lift + r.h - 16, 14, COLORS.faint, 'center', 800);
    app.ui.buttons.push({ id: `card-${i}`, x: r.x, y: r.y - lift, w: r.w, h: r.h });
  });
  if (c.hand.length === 0) text(ctx, 'Hand empty — End Turn', W / 2, 600, 22, COLORS.dim, 'center', 700);
  void run;
}

function drawPile(ctx, x, y, count, label, color) {
  for (let i = 2; i >= 0; i--) {
    rr(ctx, x + i * 4, y - i * 4, 76, 104, 9);
    ctx.fillStyle = '#1c2560'; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x + 46, y + 18); ctx.lineTo(x + 66, y + 52); ctx.lineTo(x + 46, y + 86); ctx.lineTo(x + 26, y + 52);
  ctx.closePath();
  ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, label, x + 46, y + 126, 16, color, 'center', 900);
  text(ctx, `${count}`, x + 46, y + 52, 26, COLORS.ink, 'center', 900);
}

function drawReward(app, ctx) {
  const run = app.run;
  const r = app.reward;
  const title = r.kind === 'cache' ? 'Cache opened!' : r.kind === 'elite' ? 'Elite shattered!' : 'Constructs shattered!';
  text(ctx, title, 520, 96, 44, COLORS.ink, 'center', 900);
  text(ctx, `+${r.gold} gold   ·   Choose 1 card to add to your deck`, 520, 142, 22, COLORS.gold, 'center', 700);
  if (r.relic) {
    panel(ctx, 300, 162, 440, 56, COLORS.gold);
    text(ctx, `★ Relic: ${RELICS[r.relic].name} — ${RELICS[r.relic].text}`, 520, 191, 18, COLORS.gold, 'center', 800);
  }
  r.cards.forEach((card, i) => {
    const x = 150 + i * 252, y = 238, w = 216, h = 304;
    const hover = app.ui.mx >= x && app.ui.mx <= x + w && app.ui.my >= y && app.ui.my <= y + h;
    drawCard(ctx, card, x, y - (hover ? 14 : 0), w, h, { glow: hover });
    text(ctx, `${i + 1}`, x + w / 2, y + h + 24, 17, COLORS.faint, 'center', 800);
    app.ui.buttons.push({ id: `reward-${i}`, x, y: y - 14, w, h: h + 14 });
  });
  button(app, ctx, 'skip-reward', 420, 612, 200, 54, 'Skip card', { size: 20 });
  // deck summary panel — what you already own, so the pick is informed
  panel(ctx, 950, 84, 300, 560);
  text(ctx, `YOUR DECK (${run.deck.length})`, 1100, 116, 20, COLORS.ink, 'center', 900);
  const counts = new Map();
  for (const card of run.deck) {
    const key = cardName(card);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  let y = 152;
  for (const [name, n] of [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
    if (y > 560) { text(ctx, '…', 1100, y, 16, COLORS.faint, 'center', 700); break; }
    text(ctx, name, 978, y, 16.5, COLORS.ink, 'left', 600);
    text(ctx, `x${n}`, 1222, y, 16.5, COLORS.gold, 'right', 800);
    y += 27;
  }
  text(ctx, `HP ${run.hp}/${run.maxHp}   ·   ● ${run.gold}`, 1100, 600, 17, COLORS.dim, 'center', 700);
}

function drawRest(app, ctx) {
  const run = app.run;
  text(ctx, '✚ Rest Chamber', W / 2, 104, 46, COLORS.good, 'center', 900);
  if (app.ui.restMode === 'upgrade') {
    text(ctx, 'Choose a card to upgrade (bigger numbers, marked +)', W / 2, 152, 21, COLORS.dim, 'center', 700);
    const upgradeable = run.deck.filter((c) => !c.up);
    upgradeable.slice(0, 16).forEach((card, i) => {
      const col = i % 8, row = Math.floor(i / 8);
      const x = 62 + col * 148, y = 190 + row * 238, w = 136, h = 192;
      const hover = app.ui.mx >= x && app.ui.mx <= x + w && app.ui.my >= y && app.ui.my <= y + h;
      drawCard(ctx, card, x, y - (hover ? 8 : 0), w, h, { glow: hover });
      app.ui.buttons.push({ id: `upgrade-${card.uid}`, x, y: y - 8, w, h: h + 8 });
    });
    if (!upgradeable.length) text(ctx, 'Every card is already upgraded.', W / 2, 320, 22, COLORS.dim, 'center', 700);
    button(app, ctx, 'rest-back', W / 2 - 110, 648, 220, 50, 'Back', { size: 20 });
    return;
  }
  if (app.ui.restDone) {
    text(ctx, app.ui.restDone, W / 2, 240, 28, COLORS.ink, 'center', 800);
    button(app, ctx, 'to-map', W / 2 - 150, 330, 300, 66, 'Continue ▸', { size: 25, fill: '#1f6a4a', edge: COLORS.good });
    return;
  }
  text(ctx, `HP ${run.hp}/${run.maxHp} — choose one`, W / 2, 156, 22, COLORS.dim, 'center', 700);
  panel(ctx, 250, 220, 350, 250, COLORS.good);
  text(ctx, '✚  HEAL', 425, 280, 36, COLORS.good, 'center', 900);
  text(ctx, `Restore 30% of max HP`, 425, 336, 20, COLORS.ink, 'center', 600);
  text(ctx, `(+${Math.round(run.maxHp * 0.3)} HP)`, 425, 368, 20, COLORS.dim, 'center', 600);
  button(app, ctx, 'rest-heal', 325, 404, 200, 52, 'Heal  [1]', { size: 21, fill: '#1f6a4a', edge: COLORS.good });
  panel(ctx, 680, 220, 350, 250, COLORS.gold);
  text(ctx, '⬆  UPGRADE', 855, 280, 36, COLORS.gold, 'center', 900);
  text(ctx, 'Permanently strengthen', 855, 336, 20, COLORS.ink, 'center', 600);
  text(ctx, 'one card in your deck', 855, 368, 20, COLORS.dim, 'center', 600);
  button(app, ctx, 'rest-upgrade', 755, 404, 200, 52, 'Upgrade  [2]', { size: 21, fill: '#7a4a08', edge: COLORS.gold });
}

function drawDeckOverlay(app, ctx) {
  ctx.fillStyle = 'rgba(5,7,24,0.88)'; ctx.fillRect(0, 0, W, H);
  const run = app.run;
  text(ctx, `YOUR DECK — ${run.deck.length} cards`, W / 2, 44, 32, COLORS.ink, 'center', 900);
  const sorted = run.deck.slice().sort((a, b) =>
    cardDef(a).cost - cardDef(b).cost || cardName(a).localeCompare(cardName(b)));
  sorted.slice(0, 24).forEach((card, i) => {
    const col = i % 8, row = Math.floor(i / 8);
    drawCard(ctx, card, 58 + col * 148, 84 + row * 196, 134, 188, {});
  });
  if (sorted.length > 24) text(ctx, `+ ${sorted.length - 24} more cards`, W / 2, 686, 17, COLORS.dim, 'center', 700);
  button(app, ctx, 'close-deck', W - 196, 18, 172, 48, 'Close [D]', { size: 19 });
}

function drawEnd(app, ctx, won) {
  const run = app.run;
  if (won) drawConstruct(ctx, { shape: 'crown', color: '#ffd166', color2: '#8a2f45', boss: true, hp: 0, deadT: 0.1, flashT: 0, shakeT: 0, index: 0 }, W / 2, 210, app.time);
  else drawPlayer(ctx, null, app.time);
  text(ctx, won ? 'THE CROWN SHATTERS' : 'THE PRISM FALLS', W / 2, won ? 92 : 150, 58, won ? COLORS.gold : COLORS.hp, 'center', 900);
  text(ctx, won
    ? 'You climbed all 10 floors and broke the Facet Crown. The tower is quiet.'
    : `Shattered on floor ${run.floor + 1} by ${run.killer || 'the tower'}. The deck remembers.`,
  W / 2, won ? 140 : 202, 21, COLORS.dim, 'center', 600);
  panel(ctx, 390, 300, 500, 252);
  const rows = [
    ['Floors climbed', `${run.floor + 1} / 10`],
    ['Battles won', `${run.stats.battlesWon}`],
    ['Turns taken', `${run.stats.turns}`],
    ['Cards played', `${run.stats.cardsPlayed}`],
    ['Damage dealt', `${run.stats.damageDealt}`],
    ['Deck size', `${run.deck.length} cards`],
    ['Relics', `${run.relics.length}`],
    ['Gold earned', `${run.stats.goldEarned}`],
    ['Time', runTimeText(run)],
    ['Seed', `${run.seed}`],
  ];
  rows.forEach(([label, value], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 430 + col * 250, y = 338 + row * 42;
    text(ctx, label, x, y, 17, COLORS.dim, 'left', 600);
    text(ctx, value, x + 205, y, 18, COLORS.ink, 'right', 800);
  });
  button(app, ctx, 'new-run', W / 2 - 320, 592, 300, 66, '▶  NEW RUN', { size: 26, fill: '#1f6a4a', edge: COLORS.good });
  button(app, ctx, 'to-title', W / 2 + 20, 592, 300, 66, 'Title screen', { size: 24 });
}

// Floating damage numbers and shard particles, above everything else.
function drawFx(app, ctx) {
  for (const p of app.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.translate(p.x + p.vx * p.t, p.y + p.vy * p.t + 190 * p.t * p.t);
    ctx.rotate(p.rot + p.t * p.spin);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
    ctx.restore();
  }
  if (app.combat) {
    const counts = {};
    for (const f of app.combat.floaters) {
      const pos = f.who === 'player' ? PLAYER_POS
        : enemyCenter(f.who, app.combat.enemies.length, app.combat.enemies[f.who]?.boss);
      const stack = counts[f.who] = (counts[f.who] || 0) + 1;
      const rise = f.t * 52;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - (f.t / f.life) ** 2);
      ctx.shadowColor = '#000'; ctx.shadowBlur = 6;
      text(ctx, f.text, pos.x, pos.y - 58 - (stack - 1) * 34 - rise, f.big ? 34 : 24, f.color, 'center', 900);
      ctx.restore();
    }
  }
  if (app.animCard) {
    const a = app.animCard;
    const k = Math.min(1, a.t / 0.45);
    const x = a.fromX + (W / 2 - 76 - a.fromX) * k;
    const y = a.fromY + (250 - a.fromY) * k - Math.sin(k * Math.PI) * 60;
    ctx.save();
    ctx.globalAlpha = 1 - Math.max(0, k - 0.55) / 0.45;
    drawCard(ctx, a.card, x, y, 152, 214, { glow: true });
    ctx.restore();
  }
}

export function draw(app, ctx) {
  app.ui.buttons = [];
  background(ctx, app.time);
  if (app.screen === 'title') drawTitle(app, ctx);
  else {
    if (app.screen === 'map') drawMap(app, ctx);
    else if (app.screen === 'combat') drawCombat(app, ctx);
    else if (app.screen === 'reward') drawReward(app, ctx);
    else if (app.screen === 'rest') drawRest(app, ctx);
    else if (app.screen === 'victory') drawEnd(app, ctx, true);
    else if (app.screen === 'defeat') drawEnd(app, ctx, false);
    drawHud(app, ctx);
    if (app.ui.deckOpen) drawDeckOverlay(app, ctx);
  }
  drawFx(app, ctx);
  if (app.fade > 0) {
    ctx.fillStyle = `rgba(5,7,24,${Math.min(1, app.fade)})`;
    ctx.fillRect(0, 0, W, H);
  }
}
