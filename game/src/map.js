// The tower map: a layered graph of rooms, floor 0 at the bottom, the
// Facet Crown waiting alone at the top. Every node connects upward, every
// upper node is reachable from below, so any path you pick can finish.
//
// Room types: battle, elite (harder, relic), rest (heal or upgrade),
// cache (gold + card choice), boss (ends the run, one way or the other).

export const FLOORS = 10; // 0..8 climb, 9 boss
export const NODE_INFO = {
  battle: { label: 'Battle', symbol: '⚔', color: '#ff7a8a' },
  elite:  { label: 'Elite',  symbol: '★', color: '#ffb84d' },
  rest:   { label: 'Rest',   symbol: '✚', color: '#5eeaa0' },
  cache:  { label: 'Cache',  symbol: '◆', color: '#ffd166' },
  boss:   { label: 'BOSS',   symbol: '♛', color: '#ff5d73' },
};

function roomType(rng, floor) {
  if (floor === 0) return 'battle';
  if (floor === FLOORS - 2) return 'rest'; // breathe before the Crown
  return rng.weighted([
    ['battle', 52],
    ['elite', floor >= 2 ? 16 : 0],
    ['rest', 14],
    ['cache', 18],
  ]);
}

export function generateMap(rng) {
  const floors = [];
  let id = 0;
  for (let f = 0; f < FLOORS; f++) {
    const count = f === FLOORS - 1 ? 1 : f === 0 ? 3 : rng.int(2, 4);
    const row = [];
    for (let c = 0; c < count; c++) {
      row.push({
        id: id++, floor: f, col: c,
        // spread across the middle of the screen, slight seeded wobble;
        // narrow floors stay centred so paths do not zig-zag wall to wall
        x: count === 1 ? 0.5
          : (count === 2 ? 0.3 : count === 3 ? 0.2 : 0.14)
            + ((count === 2 ? 0.4 : count === 3 ? 0.6 : 0.72) * c) / (count - 1)
            + (rng.next() - 0.5) * 0.03,
        type: f === FLOORS - 1 ? 'boss' : roomType(rng, f),
        next: [], visited: false,
      });
    }
    floors.push(row);
  }
  // Connect each node to the 1-2 nearest nodes on the floor above, then
  // guarantee every upper node has at least one way in.
  for (let f = 0; f < FLOORS - 1; f++) {
    const lower = floors[f], upper = floors[f + 1];
    for (const node of lower) {
      const sorted = upper.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    for (const up of upper) {
      if (!lower.some((n) => n.next.includes(up.id))) {
        const nearest = lower.slice().sort((a, b) => Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        nearest.next.push(up.id);
      }
    }
  }
  const nodes = floors.flat();
  return { floors, nodes, byId: new Map(nodes.map((n) => [n.id, n])) };
}

// Nodes the player may enter next: floor 0 at the start, otherwise the
// upward neighbours of the room just cleared.
export function availableNodes(map, currentId) {
  if (currentId === null || currentId === undefined) return map.floors[0].slice();
  const cur = map.byId.get(currentId);
  return cur.next.map((id) => map.byId.get(id));
}
