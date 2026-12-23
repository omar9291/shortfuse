// Who plays whom. Pure data, no screen, no network: the host changes it, everyone draws it.
// A seat: { team, who, c, ready, name, tok }. who = null is a bot. who = 'l:k1' sits at this computer, 'r:<peer>:<device>' comes over the network.
import { ROSTER } from './roster.js'
import { LEVELS } from './bots.js'
const N = ROSTER.length
export const SIZES = [1, 2, 3], TIMES = [2, 3, 5]
// names come from other people's keyboards: letters and digits only, ten of them
export const cleanName = s => [...String(s ?? '').normalize('NFKC').toUpperCase().replace(/[^\p{L}\p{N} _-]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 10).join('').trim()
export function makeLobby(opts = {}) {
  if (opts.v !== 2) opts = { ...opts, v: 2, ...(opts.level >= 0 ? { level: opts.level + 1 } : {}) }   // saved rules from before the weakest bots existed
  const L = { opts: { size: 2, minutes: 3, level: 1, map: 'random', ...opts }, seats: [] }, seat = team => ({ team, who: null, c: 0, ready: false, name: '', tok: '', p: null })
  const used = (skip, c) => L.seats.some(s => s !== skip && s.c === c && s.who)
  // bots take whoever is free, so a match shows as many different characters as it has room for
  function bots() { const got = new Set(L.seats.filter(s => s.who).map(s => s.c)); for (const s of L.seats) { if (s.who) continue; if (got.has(s.c)) for (let k = 0; k < N; k++) { const c = (s.c + k) % N; if (!got.has(c)) { s.c = c; break } } got.add(s.c) } let n = 0; for (const s of order()) s.tag = 'P' + ++n; for (const s of L.seats) if (!s.who) { s.tag = 'BOT'; s.name = ''; s.ready = false; s.p = null } }
  let joinN = 0; const order = () => L.seats.filter(s => s.who).sort((a, b) => a.n - b.n)
  function resize(size) { const old = order(); L.opts.size = size; const keep = L.seats; L.seats = []; for (const t of [0, 1]) for (let i = 0; i < size; i++) { const s = seat(t), b = keep.filter(q => q.team === t && !q.who)[i]; s.c = b ? b.c : [1, 4, 2, 0, 5, 3][L.seats.length % N]; L.seats.push(s) } const out = []; for (const o of old) { const f = L.seats.find(s => !s.who && s.team === o.team) || L.seats.find(s => !s.who); if (!f) { out.push(o.who); continue } Object.assign(f, { ...o, team: f.team }) } bots(); return out }
  resize(L.opts.size)
  const of = who => L.seats.find(s => s.who === who)
  return Object.assign(L, {
    of, order, resize, humans: () => L.seats.filter(s => s.who).length, full: () => L.seats.every(s => s.who),
    join(who, { name = '', tok = '', c = -1, p = null } = {}) { if (of(who)) return of(who); const n = [0, 1].map(t => L.seats.filter(s => s.team === t && s.who).length), free = L.seats.filter(s => !s.who); const s = free.find(s => tok && s.tok === tok) || free.sort((a, b) => !!a.tok - !!b.tok || n[a.team] - n[b.team])[0]; if (!s) return null; s.who = who; s.name = String(name).slice(0, 10); s.tok = tok; s.p = p; s.ready = false; s.n = ++joinN; if (c >= 0 && c < N) s.c = c | 0; bots(); return s },
    leave(who, keepTok = false) { const s = of(who); if (!s) return false; s.who = null; s.ready = false; if (!keepTok) s.tok = ''; bots(); return true },
    // one button from one player. returns what happened, for sound and text
    act(who, a) { const s = of(who); if (!s) return ''
      if (a === 'bots') { L.opts.level = (L.opts.level + 1) % LEVELS.length; return 'bots' }
      if (a === 'left' || a === 'right') { if (s.ready) return 'no'; s.c = (s.c + (a === 'left' ? N - 1 : 1)) % N; bots(); return 'char' }
      if (a === 'up' || a === 'down') { if (s.ready) return 'no'; const f = L.seats.find(q => q.team !== s.team && !q.who); if (!f) return 'no'; const c = f.c, n = f.n; Object.assign(f, { who: s.who, c: s.c, ready: false, name: s.name, tok: s.tok, p: s.p, n: s.n }); Object.assign(s, { who: null, c, ready: false, name: '', tok: '', p: null, n }); bots(); return 'team' }
      if (a === 'a') { if (!s.ready) { s.ready = true; return 'ready' } return L.allReady() ? 'start' : 'wait' }
      if (a === 'b') { if (s.ready) { s.ready = false; return 'unready' } return 'leave' } return '' },
    botChar(i, d) { const s = L.seats[i]; if (!s || s.who) return; const taken = new Set(L.seats.filter(q => q !== s).map(q => q.c)); for (let k = 1; k < N; k++) { const c = (s.c + d * k + N * 9) % N; if (!taken.has(c)) { s.c = c; break } } },
    allReady: () => L.humans() > 0 && L.seats.every(s => !s.who || s.ready), unready() { for (const s of L.seats) s.ready = false },
    set(k, v) { if (k === 'size') return resize(v); L.opts[k] = v; return [] },
    state: () => ({ opts: L.opts, seats: L.seats.map(s => ({ team: s.team, who: s.who, c: s.c, ready: s.ready, name: s.name, tag: s.tag, p: s.p })) }),
    load(st) { Object.assign(L.opts, st.opts); L.seats = st.seats },
    cfg: (seed, map) => ({ map, chars: L.seats.map(s => s.c), teams: L.seats.map(s => s.team), size: L.opts.size, minutes: L.opts.minutes, level: L.opts.level, seed, names: L.seats.map(s => s.name), tags: L.seats.map(s => s.tag), who: L.seats.map(s => s.who), eq: L.seats.map(s => s.who && s.p?.e || null), elo: L.seats.map(s => s.who && s.p?.q?.[1] || 0) }),
  })
}
