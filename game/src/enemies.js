// Enemy constructs: abstract geometric machines, each with a fixed intent
// pattern it cycles through. The player always sees the next intent, so a
// turn is a puzzle: block the big hit, race the charge, cleanse nothing —
// there is no cleanse, only planning.
//
// Intent kinds: attack (amt, maybe hits), defend (block), charge (amplify),
// hex (player gains Fracture), dim (player gains Dimmed).

export const ENEMIES = {
  'shard-warden': {
    name: 'Shard Warden', shape: 'triangle', hp: 28, color: '#ff7a8a', color2: '#8a2f45',
    pattern: [
      { kind: 'attack', amt: 6 },
      { kind: 'defend', amt: 6 },
      { kind: 'attack', amt: 9 },
      { kind: 'attack', amt: 4, hits: 2 },
    ],
  },
  'cube-sentinel': {
    name: 'Cube Sentinel', shape: 'cube', hp: 32, color: '#57c7ff', color2: '#27557f',
    pattern: [
      { kind: 'defend', amt: 8 },
      { kind: 'attack', amt: 8 },
      { kind: 'attack', amt: 11 },
      { kind: 'defend', amt: 7 },
    ],
  },
  'ring-weaver': {
    name: 'Ring Weaver', shape: 'ring', hp: 25, color: '#c792ff', color2: '#5b3a8a',
    pattern: [
      { kind: 'hex', amt: 3 },
      { kind: 'attack', amt: 6 },
      { kind: 'charge', amt: 2 },
      { kind: 'attack', amt: 8 },
    ],
  },
  'hex-prism': {
    name: 'Hex Prism', shape: 'hexagon', hp: 32, color: '#4dd8c2', color2: '#1f6a5e',
    pattern: [
      { kind: 'attack', amt: 6, hits: 2 },
      { kind: 'dim', amt: 1 },
      { kind: 'attack', amt: 11 },
      { kind: 'defend', amt: 8 },
    ],
  },
  'lance-obelisk': {
    name: 'Lance Obelisk', shape: 'obelisk', hp: 30, color: '#ffb84d', color2: '#8a5a1f',
    pattern: [
      { kind: 'charge', amt: 2 },
      { kind: 'attack', amt: 13 },
      { kind: 'attack', amt: 7 },
      { kind: 'attack', amt: 7, hits: 2 },
    ],
  },
  'facet-crown': {
    name: 'The Facet Crown', shape: 'crown', hp: 105, color: '#ffd166', color2: '#8a2f45', boss: true,
    pattern: [
      { kind: 'attack', amt: 11 },
      { kind: 'hex', amt: 4 },
      { kind: 'defend', amt: 12 },
      { kind: 'attack', amt: 8, hits: 2 },
      { kind: 'charge', amt: 2 },
      { kind: 'attack', amt: 17 },
    ],
  },
};

// Which constructs guard a room, by floor and room type. Early floors are
// single guards; the tower crowds you as you climb.
export function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return ['facet-crown'];
  const pool = ['shard-warden', 'cube-sentinel', 'ring-weaver', 'hex-prism', 'lance-obelisk'];
  if (kind === 'elite') {
    const a = rng.pick(pool);
    let b = rng.pick(pool);
    if (b === a) b = pool[(pool.indexOf(a) + 2) % pool.length];
    return [a, b];
  }
  const count = floor <= 1 ? rng.int(1, 2) : floor <= 4 ? 2 : rng.int(2, 3);
  const list = [];
  for (let i = 0; i < count; i++) list.push(rng.pick(pool));
  return list;
}

export function intentLabel(intent) {
  if (!intent) return '';
  switch (intent.kind) {
    case 'attack': return `⚔ Attack ${intent.amt}${intent.hits > 1 ? ` x${intent.hits}` : ''}`;
    case 'defend': return `⬢ Defend +${intent.amt}`;
    case 'charge': return `✦ Charge +${intent.amt} Amplify`;
    case 'hex': return `◆ Hex: Fracture ${intent.amt}`;
    case 'dim': return `◐ Dim: Dimmed ${intent.amt}`;
    default: return intent.kind;
  }
}
