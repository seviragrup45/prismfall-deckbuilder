// Card and relic definitions for Prismfall.
//
// A card is pure data: cost, type, rarity, who it targets, and a bag of
// effect numbers. combat.js interprets the numbers; describe() turns them
// into the text printed on the card, so an upgraded card ("+") simply has
// bigger numbers and its text follows automatically.
//
// Vocabulary (all original to this game):
//   Cracked   — takes 50% more damage from attacks, 1 turn per stack
//   Dimmed    — attacks deal 25% less damage, 1 turn per stack
//   Amplify   — +1 damage on every attack hit, lasts the combat
//   Fracture  — loses that much HP at the end of your turn, then -1
//   Shatter   — the card is removed for the rest of the combat
//   Retain    — the card stays in hand at end of turn

export const CARDS = {
  // ---- starter / common -------------------------------------------------
  'prism-edge':    { name: 'Prism Edge',    cost: 1, type: 'attack', rarity: 'common',   target: 'enemy', dmg: 6 },
  'facet-guard':   { name: 'Facet Guard',   cost: 1, type: 'skill',  rarity: 'common',   target: 'none',  block: 5 },
  'crackline':     { name: 'Crackline',     cost: 1, type: 'attack', rarity: 'common',   target: 'enemy', dmg: 4, cracked: 1 },
  'shard-flurry':  { name: 'Shard Flurry',  cost: 1, type: 'attack', rarity: 'common',   target: 'enemy', dmg: 3, hits: 2 },
  'splinter-jab':  { name: 'Splinter Jab',  cost: 0, type: 'attack', rarity: 'common',   target: 'enemy', dmg: 3 },
  'heavy-facet':   { name: 'Heavy Facet',   cost: 2, type: 'attack', rarity: 'common',   target: 'enemy', dmg: 13 },
  'mirror-stance': { name: 'Mirror Stance', cost: 1, type: 'skill',  rarity: 'common',   target: 'none',  block: 4, draw: 1 },
  'dimming-ray':   { name: 'Dimming Ray',   cost: 1, type: 'attack', rarity: 'common',   target: 'enemy', dmg: 4, dimmed: 1 },
  'fracture-needle': { name: 'Fracture Needle', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', dmg: 3, fracture: 3 },
  'brace':         { name: 'Brace',         cost: 0, type: 'skill',  rarity: 'common',   target: 'none',  block: 3 },
  'quick-polish':  { name: 'Quick Polish',  cost: 0, type: 'skill',  rarity: 'common',   target: 'none',  draw: 1 },
  'guarded-step':  { name: 'Guarded Step',  cost: 1, type: 'skill',  rarity: 'common',   target: 'none',  block: 6, retain: true },
  // ---- uncommon ----------------------------------------------------------
  'wide-refraction': { name: 'Wide Refraction', cost: 1, type: 'attack', rarity: 'uncommon', target: 'all', dmg: 5 },
  'twin-prisms':   { name: 'Twin Prisms',   cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', dmg: 7, hits: 2 },
  'glass-armor':   { name: 'Glass Armor',   cost: 2, type: 'skill',  rarity: 'uncommon', target: 'none',  block: 11 },
  'amplify-lens':  { name: 'Amplify Lens',  cost: 1, type: 'power',  rarity: 'uncommon', target: 'none',  amplify: 2 },
  'stored-light':  { name: 'Stored Light',  cost: 0, type: 'skill',  rarity: 'uncommon', target: 'none',  energy: 1, shatter: true },
  'deep-cut':      { name: 'Deep Cut',      cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', dmg: 10, cracked: 2 },
  'fracture-web':  { name: 'Fracture Web',  cost: 1, type: 'skill',  rarity: 'uncommon', target: 'all',   fracture: 4 },
  'second-wind':   { name: 'Second Wind',   cost: 1, type: 'skill',  rarity: 'uncommon', target: 'none',  heal: 5, shatter: true },
  'needle-rain':   { name: 'Needle Rain',   cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', dmg: 2, hits: 4 },
  'echo-edge':     { name: 'Echo Edge',     cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', dmg: 5, draw: 1 },
  'dimming-veil':  { name: 'Dimming Veil',  cost: 1, type: 'skill',  rarity: 'uncommon', target: 'all',   dimmed: 2 },
  'refract-guard': { name: 'Refract Guard', cost: 1, type: 'skill',  rarity: 'uncommon', target: 'none',  block: 5, energy: 1 },
  // ---- rare --------------------------------------------------------------
  'prism-storm':   { name: 'Prism Storm',   cost: 3, type: 'attack', rarity: 'rare', target: 'all',   dmg: 9, cracked: 1 },
  'perfect-facet': { name: 'Perfect Facet', cost: 2, type: 'attack', rarity: 'rare', target: 'enemy', dmg: 18 },
  'cascade':       { name: 'Cascade',       cost: 2, type: 'skill',  rarity: 'rare', target: 'none',  draw: 3, energy: 1 },
  'crown-breaker': { name: 'Crown Breaker', cost: 2, type: 'attack', rarity: 'rare', target: 'enemy', dmg: 12, fracture: 5 },
  'aegis-array':   { name: 'Aegis Array',   cost: 2, type: 'power',  rarity: 'rare', target: 'none',  blockPerTurn: 6 },
  'overcharge':    { name: 'Overcharge',    cost: 1, type: 'power',  rarity: 'rare', target: 'none',  energyPerTurn: 1 },
  'faultline':     { name: 'Faultline',     cost: 3, type: 'attack', rarity: 'rare', target: 'enemy', dmg: 24, shatter: true },
  'sanctuary':     { name: 'Sanctuary',     cost: 2, type: 'skill',  rarity: 'rare', target: 'none',  block: 14, heal: 3 },
};

export const STARTER_DECK = [
  'prism-edge', 'prism-edge', 'prism-edge', 'prism-edge', 'prism-edge',
  'facet-guard', 'facet-guard', 'facet-guard', 'facet-guard',
  'crackline',
];

// Upgraded numbers: damage/block/heal grow by roughly half, statuses +1.
export function cardDef(instance) {
  const base = CARDS[instance.id];
  if (!instance.up) return base;
  const d = { ...base };
  if (d.dmg) d.dmg += Math.max(2, Math.round(d.dmg / 2));
  if (d.block) d.block += Math.max(2, Math.round(d.block / 2));
  if (d.heal) d.heal += 2;
  if (d.cracked) d.cracked += 1;
  if (d.dimmed) d.dimmed += 1;
  if (d.fracture) d.fracture += 2;
  if (d.amplify) d.amplify += 1;
  if (d.blockPerTurn) d.blockPerTurn += 3;
  if (d.draw && !d.dmg && !d.block) d.draw += 1;
  return d;
}

export function cardName(instance) {
  return CARDS[instance.id].name + (instance.up ? '+' : '');
}

// Printed rules text, built from the numbers so upgrades stay honest.
export function describe(instance) {
  const d = cardDef(instance);
  const lines = [];
  if (d.dmg) {
    const hits = d.hits || 1;
    lines.push(`Deal ${d.dmg} damage${hits > 1 ? ` ${hits} times` : ''}${d.target === 'all' ? ' to ALL enemies' : ''}.`);
  }
  if (d.block) lines.push(`Gain ${d.block} Block.`);
  if (d.blockPerTurn) lines.push(`Gain ${d.blockPerTurn} Block at the start of each turn.`);
  if (d.energyPerTurn) lines.push(`Gain ${d.energyPerTurn} Energy each turn.`);
  if (d.amplify) lines.push(`Gain ${d.amplify} Amplify.`);
  if (d.cracked) lines.push(`Apply ${d.cracked} Cracked${d.target === 'all' ? ' to ALL' : ''}.`);
  if (d.dimmed) lines.push(`Apply ${d.dimmed} Dimmed${d.target === 'all' ? ' to ALL' : ''}.`);
  if (d.fracture) lines.push(`Apply ${d.fracture} Fracture${d.target === 'all' ? ' to ALL' : ''}.`);
  if (d.draw) lines.push(`Draw ${d.draw} card${d.draw > 1 ? 's' : ''}.`);
  if (d.energy) lines.push(`Gain ${d.energy} Energy.`);
  if (d.heal) lines.push(`Heal ${d.heal} HP.`);
  if (d.retain) lines.push('Retain.');
  if (d.shatter) lines.push('Shatter.');
  return lines;
}

export const RELICS = {
  'heart-crystal': { name: 'Heart Crystal', text: '+12 Max HP, heal 12 now.' },
  'dawn-prism':    { name: 'Dawn Prism',    text: '+1 Energy on turn 1 of each combat.' },
  'aegis-shard':   { name: 'Aegis Shard',   text: 'Start each combat with 6 Block.' },
  'keen-lens':     { name: 'Keen Lens',     text: 'Start each combat with 1 Amplify.' },
  'deep-pocket':   { name: 'Deep Pocket',   text: 'Draw 1 extra card on turn 1.' },
  'mending-facet': { name: 'Mending Facet', text: 'Heal 3 HP after each battle.' },
  'fracture-core': { name: 'Fracture Core', text: 'Enemies start combat with 2 Fracture.' },
  'gold-vein':     { name: 'Gold Vein',     text: 'Gain 10 extra gold after each battle.' },
};

let nextUid = 1;
export function makeCard(id, up = false) {
  return { uid: nextUid++, id, up };
}

// Reward pool: three distinct cards, rarity weighted by how hard the room was.
export function rollRewardCards(rng, kind) {
  const weights = kind === 'elite' || kind === 'boss'
    ? [['common', 30], ['uncommon', 45], ['rare', 25]]
    : kind === 'cache'
      ? [['common', 45], ['uncommon', 40], ['rare', 15]]
      : [['common', 62], ['uncommon', 30], ['rare', 8]];
  const byRarity = { common: [], uncommon: [], rare: [] };
  for (const [id, d] of Object.entries(CARDS)) byRarity[d.rarity].push(id);
  const chosen = [];
  let guard = 0;
  while (chosen.length < 3 && guard++ < 60) {
    const rarity = rng.weighted(weights);
    const id = rng.pick(byRarity[rarity]);
    if (!chosen.includes(id)) chosen.push(id);
  }
  return chosen.map((id) => makeCard(id));
}
