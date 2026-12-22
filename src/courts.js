// Open lobbies. Twelve courts have a fixed name and a fixed room code, so a court is always there: the first player opens it, everybody after that walks in.
// The list has no server of its own. Every open lobby calls out its state every few seconds over the message servers of relay.js, everybody who looks at the list listens.
import { makeLine, canRelay } from './relay.js'
import { cleanName } from './lobby.js'
const NAMES = ['THE YARD', 'LOADING DOCK', 'ROOFTOP', 'NIGHT SHIFT', 'SPARK ALLEY', 'BOILER ROOM', 'TRUCK STOP', 'BACK LOT', 'WATER TOWER', 'GATE NINE', 'RAIL YARD', 'LAST LIGHT'], LET = 'ABCDEFGHJKLM', CALL = 4000, GONE = 13000, now = () => performance.now()
// ?space=ABC keeps test runs and private rounds apart from the public list
const SPACE = (new URLSearchParams(globalThis.location?.search || '').get('space') || '').toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 3), HEAD = SPACE ? ('T' + SPACE + 'XXX').slice(0, 4) : 'CRTS', KEY = 'open lobbies ' + SPACE
export const courtName = i => NAMES[i] || '', courtCode = i => HEAD + LET[i], courtOf = c => c?.slice(0, 4) === HEAD ? LET.indexOf(c[4]) : -1
const int = (v, a, b) => Math.min(b, Math.max(a, Math.round(+v) || 0))
// everything in here was written by a stranger's computer: only known fields, only in their limits
export function readLobby(d) { if (!d || d.v !== 1 || typeof d.c !== 'string' || !/^[A-HJ-NP-Z2-9]{5}$/.test(d.c)) return null; const size = int(d.s, 1, 3), at = courtOf(d.c); return { code: d.c, court: at >= 0 ? at : int(d.t ?? -1, -1, NAMES.length - 1), names: (Array.isArray(d.n) ? d.n : []).slice(0, 6).map(cleanName).filter(Boolean), people: int(d.p, 0, size * 2), seats: size * 2, size, level: int(d.b, 0, 3), mode: ['lobby', 'match', 'results'].includes(d.m) ? d.m : 'lobby', score: [0, 1].map(i => int(d.sc?.[i], 0, 199)), left: int(d.l, 0, 600) } }
// host side. state() gives what the list shows
export function callOut(state) {
  if (!canRelay()) return { soon() { }, stop() { } }; let t = 0, last = -1e9, dead = false; const line = makeLine(KEY, 'hosts', { up: () => soon(), msg: (f, k) => { if (k === 'who') soon(150 + Math.random() * 250) } }, true)
  const say = () => { t = 0; if (dead) return; last = now(); const d = state(); if (d) for (const i of [0, 1]) line.send(i, 'list', 'open', d) }, soon = (ms = 200) => { if (!t && !dead) t = setTimeout(say, Math.max(ms, 700 - (now() - last))) }, iv = setInterval(() => { if (now() - last > CALL - 300) say() }, 1000)
  const seen = () => { if (!document.hidden) { if (!line.up) line.wake(); soon() } }; document.addEventListener('visibilitychange', seen)
  return { soon, stop() { if (dead) return; dead = true; clearTimeout(t); clearInterval(iv); document.removeEventListener('visibilitychange', seen); const c = state()?.c; if (c) for (const i of [0, 1]) line.send(i, 'list', 'shut', c); line.stop() } }
}
// player side. on() runs after every change
export function watch(on) {
  if (!canRelay()) return { up: false, dead: true, slots: () => slots([]), find: () => null, drop() { }, stop() { } }
  const all = new Map(); let up = false, stopped = false; const t0 = now(), line = makeLine(KEY, 'list', { up: i => { up = true; line.send(i, 'hosts', 'who'); on() }, msg: (f, k, d) => { if (stopped) return; if (k === 'open') { const s = readLobby(d); if (!s || !all.has(s.code) && all.size > 60) return; s.at = now(); all.set(s.code, s); on() } else if (k === 'shut' && all.delete(d)) on() } }, true)
  const iv = setInterval(() => { let c = false; for (const [k, s] of all) if (now() - s.at > GONE) { all.delete(k); c = true } if (c || now() - t0 < 14000) on() }, 1000), seen = () => { if (!document.hidden) { line.wake(); for (const s of all.values()) s.at = now() } }; document.addEventListener('visibilitychange', seen)
  return { get up() { return up }, get dead() { return !up && now() - t0 > 9000 }, slots: () => slots([...all.values()]), find: c => all.get(c) || null, drop: c => { all.delete(c); on() }, stop() { if (stopped) return; stopped = true; clearInterval(iv); document.removeEventListener('visibilitychange', seen); line.stop() } }
}
// what the list shows: the courts keep their places, so nothing jumps away under a finger. At least two empty ones are always there, other open lobbies follow behind
export function slots(live) {
  const at = NAMES.map((_, i) => live.find(s => s.code === courtCode(i)) || null), rest = live.filter(s => courtOf(s.code) < 0); for (const s of rest) if (s.court >= 0 && !at[s.court]) { at[s.court] = s; s.placed = true } else s.placed = false
  let n = 6; while (n < NAMES.length && (at.slice(0, n).filter(s => !s).length < 2 || at.slice(n).some(Boolean))) n++
  return [...at.slice(0, n).map((s, i) => ({ key: 'c' + i, court: i, code: s?.code || courtCode(i), name: NAMES[i], live: s })), ...rest.filter(s => !s.placed).sort((a, b) => a.code < b.code ? -1 : 1).slice(0, 18).map(s => ({ key: s.code, court: -1, code: s.code, name: (s.names[0] || 'OPEN') + "'S LOBBY", live: s }))]
}
