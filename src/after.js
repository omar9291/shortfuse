// What one player takes home from a finished match. Used by the game and by the phone gamepad, so both count the same way.
import { BOTELO, ELO0 } from './career.js'
export const COUNT = ['pts', 'dunk', 'three', 'steal', 'block', 'ast', 'boom', 'shove', 'fuse', 'down']
const num = v => Math.min(999, Math.max(0, Math.round(+v) || 0))
export const cleanStats = l => Array.isArray(l) ? l.slice(0, 6).map(s => Object.fromEntries(COUNT.map(k => [k, num(s?.[k])]))) : null
// base: what the bot had done before this player took over its place, and how many seconds were left then. Somebody who came for the last few seconds gets nothing
// who was the best on the floor, and how strong the other side was: people count with their rating, bots with their level
const worth = s => num(s?.pts) + 2 * (num(s?.ast) + num(s?.steal) + num(s?.block)) + num(s?.boom), level = (cfg, team) => { const l = cfg.teams.flatMap((t, k) => t !== team ? [] : [cfg.who[k] ? cfg.elo?.[k] || ELO0 : BOTELO[cfg.level] || BOTELO[1]]); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : ELO0 }
export function ownMatch({ cfg, i, st, base, winner, map, online }) {
  if (i < 0 || !st?.[i]) return null; const b = base?.[i], sec = Math.round(b ? num(b.left) : cfg.minutes * 60); if (sec < 25) return null
  return { win: cfg.teams[i] === winner, team: cfg.teams[i], c: cfg.chars[i], map, online: !!online, people: cfg.who.filter(Boolean).length, foes: cfg.who.filter((w, k) => w && cfg.teams[k] !== cfg.teams[i]).length, level: cfg.level, late: !!b, star: worth(st[i]) > 0 && st.every((s, k) => k === i || worth(s) < worth(st[i])), us: level(cfg, cfg.teams[i]), them: level(cfg, 1 - cfg.teams[i]), size: cfg.teams.length / 2, sec, s: Object.fromEntries(COUNT.map(k => [k, Math.max(0, num(st[i][k]) - num(b?.s?.[k]))])) }
}
