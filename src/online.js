// Quick match and the vote for the map. Pure functions, no screen and no network, checked by tools/onlinetest.mjs.
export const SOON = 40   // a match with less than this many seconds left is not worth the way in
const at = (l, rnd) => l[Math.min(l.length - 1, Math.max(0, rnd() * l.length | 0))]
export const shuffle = (l, rnd = Math.random) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const k = Math.min(i, rnd() * (i + 1) | 0);[a[i], a[k]] = [a[k], a[i]] } return a }

// The best open lobby to walk into, or null. lobbies as readLobby() in courts.js gives them, skip = Set of codes that did not work.
// First the ones where people wait (most people first), then running matches, then lobbies nobody sits in. ver: the version of this game, a lobby of another version or without one is left out.
// Ten people press at the same moment and all see the same list. Equal lobbies are drawn by lot, and when the best one has a single seat left, some people walk past it.
export function pick(lobbies, skip, { ver, rnd = Math.random } = {}) {
  const tier = l => l.mode === 'match' ? l.left > SOON ? 1 : -1 : l.people > 0 ? 2 : 0
  const open = [...lobbies || []].filter(l => l && l.code && !skip?.has(l.code) && l.people < l.seats && (ver === undefined || l.ver === ver) && tier(l) >= 0)
  if (!open.length) return null; const top = Math.max(...open.map(tier)), l = shuffle(open.filter(q => tier(q) === top), rnd).sort((a, b) => b.people - a.people)
  return l[1] && l[0].seats - l[0].people === 1 && rnd() < .3 ? l[1] : l[0]
}

// Three maps to vote on, never the last one. With very few maps there are fewer cards
export function ballot(ids, last, rnd = Math.random) { const all = [...new Set(ids)], l = all.filter(i => i !== last); return shuffle(l.length ? l : all, rnd).slice(0, 3) }

// votes = { who: id or 'random' }, written by strangers: everybody has one vote, and only for something that is on the ballot.
// how: 'votes' the most votes, 'tie' drawn among the first ones, 'random' SURPRISE ME won (also out of a tie), 'nobody' no vote at all. count = votes of the winner
export function tally(ballot, votes, ids, rnd = Math.random) {
  const n = new Map(); for (const v of Object.values(votes || {})) if (v === 'random' || typeof v === 'string' && ballot.includes(v)) n.set(v, (n.get(v) || 0) + 1)
  if (!n.size) return { map: at(ballot, rnd), how: 'nobody', count: 0 }
  const count = Math.max(...n.values()), first = [...n.keys()].filter(k => n.get(k) === count).sort(), win = at(first, rnd)
  return win === 'random' ? { map: at(ids, rnd), how: 'random', count } : { map: win, how: first.length > 1 ? 'tie' : 'votes', count }
}
