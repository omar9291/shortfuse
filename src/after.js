// What one player takes home from a finished match. Used by the game and by the phone gamepad, so both count the same way.
export const COUNT = ['pts', 'dunk', 'three', 'steal', 'block', 'ast', 'boom', 'shove', 'fuse', 'down']
const num = v => Math.min(999, Math.max(0, Math.round(+v) || 0))
export const cleanStats = l => Array.isArray(l) ? l.slice(0, 6).map(s => Object.fromEntries(COUNT.map(k => [k, num(s?.[k])]))) : null
// base: what the bot had done before this player took over its place, and how many seconds were left then. Somebody who came for the last few seconds gets nothing
export function ownMatch({ cfg, i, st, base, winner, map, online }) {
  if (i < 0 || !st?.[i]) return null; const b = base?.[i], sec = Math.round(b ? num(b.left) : cfg.minutes * 60); if (sec < 25) return null
  return { win: cfg.teams[i] === winner, team: cfg.teams[i], c: cfg.chars[i], map, online: !!online, people: cfg.who.filter(Boolean).length, size: cfg.teams.length / 2, sec, s: Object.fromEntries(COUNT.map(k => [k, Math.max(0, num(st[i][k]) - num(b?.s?.[k]))])) }
}
