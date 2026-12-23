// Accounts, lasting numbers and the small public card of a player. No screen in here. Everything lives under one key, 'accounts', with a copy of the last good state in 'accounts.bak'.
// Every device counts for itself and the total is the sum. So an account carried to a second device and back adds up without counting a match twice.
import { cleanName } from './lobby.js'
import { ROSTER } from './roster.js'
import { LOOKS } from './avatar.js'
import { makeCareer, mini, readMini } from './career.js'
const N = ROSTER.length, NUM = ['g', 'w', 'pts', 'dunk', 'three', 'steal', 'block', 'ast', 'boom', 'shove', 'fuse', 'down', 'sec', 'best', 'cs', 'bs', 'on', 'onw'], STAT = ['pts', 'dunk', 'three', 'steal', 'block', 'ast', 'boom', 'shove', 'fuse', 'down'], CARD = ['g', 'w', 'pts', 'dunk', 'three', 'steal', 'block', 'ast', 'boom', 'best', 'bestStreak', 'on', 'onw', 'sec']
const MOST = 9999999, SEATS = 12, DEVS = 16, MAPS = 24, MET = 40, ID = /^[a-z0-9]{6,12}$/, PART = /^[a-z0-9_]{1,12}$/, MAP = /^[a-z][a-z0-9_]{1,11}$/, LK = ['p', 'b', 'c', 'f', 't']
const obj = d => !!d && typeof d === 'object' && !Array.isArray(d), int = (v, b = MOST) => { v = typeof v === 'number' ? Math.floor(v) : 0; return v > 0 ? Math.min(v, b) : 0 }, pair = d => { const g = int(d?.[0]); return [g, Math.min(g, int(d?.[1]))] }, six = d => Array.from({ length: N }, (_, i) => pair(Array.isArray(d) ? d[i] : null)), fav = v => Number.isInteger(v) && v >= 0 && v < N ? v : -1
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k)
const newId = () => Array.from({ length: 10 }, () => '0123456789abcdefghijklmnopqrstuvwxyz'[Math.random() * 36 | 0]).join('')

// ---- cleaning. What comes from the disk, from a link or from a stranger goes through here, only known fields in their limits get out
const cleanLook = d => { const o = {}; for (const k of LK) o[k] = typeof d?.[k] === 'string' && PART.test(d[k]) ? d[k] : LOOKS[k][0].id; return o }
const cleanMaps = d => { const o = {}; if (obj(d)) for (const [k, v] of Object.entries(d).slice(0, MAPS)) if (MAP.test(k)) o[k] = pair(v); return o }
function cleanCount(d) { if (!obj(d)) return null; const o = {}; for (const k of NUM) o[k] = int(d[k]); o.w = Math.min(o.w, o.g); o.on = Math.min(o.on, o.g); o.onw = Math.min(o.onw, o.on); o.best = Math.min(o.best, 999); o.c = six(d.c); o.m = cleanMaps(d.m); o.at = int(d.at, 1e14); return o }
function cleanAcc(d) { if (!obj(d) || typeof d.id !== 'string' || !ID.test(d.id) || typeof d.name !== 'string') return null; const name = cleanName(d.name.slice(0, 60)); if (name.length < 2) return null; const st = {}; if (obj(d.st)) for (const [k, v] of Object.entries(d.st).slice(0, DEVS * 4)) { const c = ID.test(k) && cleanCount(v); if (c && Object.keys(st).length < DEVS) st[k] = c } return { id: d.id, name, made: int(d.made, 1e14), ch: int(d.ch, 1e14), look: cleanLook(d.look), fav: fav(d.fav), st } }
export function readCard(d) { try {
  if (!obj(d) || d.v !== 1 || typeof d.i !== 'string' || !ID.test(d.i) || typeof d.n !== 'string' || !Array.isArray(d.s)) return null; const n = cleanName(d.n.slice(0, 60)); if (n.length < 2) return null
  const s = CARD.map((_, i) => int(d.s[i])); s[1] = Math.min(s[1], s[0]); s[9] = Math.min(s[9], 999); s[10] = Math.min(s[10], s[1]); s[11] = Math.min(s[11], s[0]); s[12] = Math.min(s[12], s[11]); return { v: 1, i: d.i, n, k: cleanLook(d.k), f: fav(d.f), s, c: six(d.c), ...readMini(d) } } catch { return null } }
function cleanAll(d) { if (!obj(d) || d.v !== 1 || !Array.isArray(d.list)) return null; const list = [], names = new Set(); for (const q of d.list.slice(0, SEATS)) { const a = cleanAcc(q); if (!a || list.some(o => o.id === a.id)) continue; if (names.has(a.name)) a.name = other(a.name, n => names.has(n)); names.add(a.name); list.push(a) } if (d.list.length && !list.length) return null
  const met = []; if (Array.isArray(d.met)) for (const q of d.met.slice(0, MET)) { const card = readCard(q?.card); if (card && !met.some(m => m.card.i === card.i)) met.push({ card, at: int(q.at, 1e14) }) }
  return { v: 1, rev: int(d.rev, 1e12), dev: typeof d.dev === 'string' && ID.test(d.dev) ? d.dev : newId(), cur: list.some(a => a.id === d.cur) ? d.cur : list[0]?.id || '', list, met } }
// LEO, LEO 2, LEO 3
const other = (n, taken) => { for (let i = 2; ; i++) { const t = [...n].slice(0, 9 - String(i).length).join('').trim() + ' ' + i; if (!taken(t)) return t } }

// ---- adding up. Takes an account or a card
export function sum(a) {
  const o = { g: 0, w: 0, l: 0, rate: 0, pts: 0, dunk: 0, three: 0, steal: 0, block: 0, ast: 0, boom: 0, shove: 0, fuse: 0, down: 0, sec: 0, best: 0, streak: 0, bestStreak: 0, on: 0, onw: 0, per: {}, most: -1, chars: Array.from({ length: N }, () => [0, 0]), maps: {} }; let last = -1
  if (a?.st) for (const d of Object.values(a.st)) { for (const k of ['g', 'w', 'sec', 'on', 'onw', ...STAT]) o[k] += d[k]; o.best = Math.max(o.best, d.best); o.bestStreak = Math.max(o.bestStreak, d.bs); if (d.g && d.at > last) { last = d.at; o.streak = d.cs } d.c.forEach(([g, w], i) => { o.chars[i][0] += g; o.chars[i][1] += w }); for (const [k, [g, w]] of Object.entries(d.m)) { const m = o.maps[k] ||= [0, 0]; m[0] += g; m[1] += w } }
  else if (a?.s) { CARD.forEach((k, i) => { o[k] = a.s[i] }); o.chars = a.c.map(q => [...q]) }
  o.l = o.g - o.w; o.rate = o.g ? o.w / o.g : 0; for (const k of STAT) o.per[k] = o.g ? o[k] / o.g : 0; o.chars.forEach(([g, w], i) => { if (g && (o.most < 0 || g > o.chars[o.most][0] || g === o.chars[o.most][0] && w > o.chars[o.most][1])) o.most = i }); return o }

// ---- what is new after a match, best news first, three lines at most
const ROUND = [10, 25, 50, 100, 150, 200, 250, 300, 400, 500, 750, 1000], WORD = { dunk: 'DUNKS', three: 'THREES', ast: 'ASSISTS', steal: 'STEALS', block: 'BLOCKS', boom: 'KABOOMS' }, KIND = { p: 'PICTURE', b: 'PATTERN', c: 'COLOUR', t: 'TITLE', f: 'FRAME' }
const step = (a, b, l = ROUND) => l.filter(n => a < n && b >= n).pop() || 0
export function newParts(a, b) { return ['f', 't', 'p', 'b', 'c'].flatMap(k => LOOKS[k].filter(q => q.need && !q.need(a) && q.need(b)).map(q => ({ k, id: q.id, name: q.name, text: k === 'f' && q.name.endsWith('FRAME') || k === 'p' ? q.name : q.name + ' ' + KIND[k] }))) }
function newsOf(a, b, pts, win) { const n = [], u = newParts(a, b); if (win && !a.w) n.push('YOUR FIRST WIN'); if (u.length) n.push('UNLOCKED: ' + u[0].text + (u.length > 1 ? ` AND ${u.length - 1} MORE` : '')); if (a.g && pts > a.best) n.push(`NEW BEST: ${pts} POINTS`); if (win && b.streak >= 3) n.push(b.streak + ' WINS IN A ROW'); const w = step(a.w, b.w); if (w) n.push('WIN ' + w); for (const k in WORD) { const v = step(a[k], b[k], ROUND.slice(1)); if (v) n.push(`${v} ${WORD[k]}`) } const g = step(a.g, b.g); if (g && !w) n.push('MATCH ' + g); return n.slice(0, 3) }

// ---- the account as a link: short lists instead of names, letters that survive every messenger, six letters at the end tell whether all of it arrived
const b64 = s => { let t = ''; for (const b of new TextEncoder().encode(s)) t += String.fromCharCode(b); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }, un64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))
const check = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36).padStart(7, '0').slice(-6) }
const pack = (a, more = 0) => [1, a.id, a.name, a.made, a.ch, LK.map(k => a.look[k]), a.fav, Object.entries(a.st).map(([k, d]) => [k, d.at, NUM.map(n => d[n]), d.c.flat(), d.m]), more]
const unpack = q => cleanAcc({ id: q[1], name: q[2], made: q[3], ch: q[4], look: Object.fromEntries(LK.map((k, i) => [k, q[5]?.[i]])), fav: q[6], st: Object.fromEntries((Array.isArray(q[7]) ? q[7] : []).filter(d => Array.isArray(d)).map(d => [String(d[0]), { at: d[1], ...Object.fromEntries(NUM.map((n, i) => [n, d[2]?.[i]])), c: Array.from({ length: N }, (_, i) => [d[3]?.[i * 2], d[3]?.[i * 2 + 1]]), m: d[4] }])) })

export function makeAccounts(store) {
  const get = (k, d) => { try { return store.get(k, d) ?? d } catch { return d } }, put = (k, v) => { try { store.set(k, v) } catch { } }, subs = new Set(), now = () => Date.now()
  let S = cleanAll(get('accounts', null)) || cleanAll(get('accounts.bak', null)) || { v: 1, rev: 0, dev: newId(), cur: '', list: [], met: [] }, full = false, seen, blank = false, looked = now()
  const K = makeCareer({ get, set: put }, () => S.dev)   // trophies, sparks, pass and things, see career.js
  // a second window of the game writes to the same place: the newer state counts
  const sync = () => { looked = now(); const s = cleanAll(get('accounts', null)); if (s && s.rev > S.rev) S = s }, by = id => S.list.find(a => a.id === id) || null, named = n => S.list.find(a => a.name === n) || null, tell = what => { for (const f of [...subs]) try { f(what) } catch (e) { console.error(e) } }
  function save(what) { S.rev++; const ok = () => { put('accounts', S); return get('accounts', null)?.rev === S.rev }; let good = ok(); if (!good) { put('accounts.bak', null); good = ok(); if (!good && S.met.length > 5) { S.met.length = 5; good = ok() } } if (good) put('accounts.bak', S); full = !good; tell(what) }
  const sayName = n => { seen = n; blank = !n; if (get('name', null) !== n) put('name', n); if (get('name', null) !== n) seen = get('name', null) }, setCur = a => { S.cur = a?.id || ''; sayName(a?.name || '') }
  function make(n) { const id = newId(), free = k => { const l = LOOKS[k].filter(q => !q.need); return l[Math.random() * l.length | 0].id }, a = { id, name: n, made: now(), ch: now(), look: { p: LOOKS.p[Math.random() * N | 0].id, b: free('b'), c: free('c'), f: LOOKS.f[0].id, t: LOOKS.t[0].id }, fav: -1, st: {} }; S.list.push(a); setCur(a); return a }
  // other parts and old pages only know 'name'. When it changed behind our back, follow it
  function follow() { const raw = get('name', null); if (raw === seen) return; seen = raw; const n = typeof raw === 'string' ? cleanName(raw.slice(0, 60)) : ''; blank = false
    if (!S.list.length) { if (n.length > 1) { make(n); save('add') } return } const cur = by(S.cur) || S.list[0]; if (raw === null || typeof raw !== 'string') return sayName(cur.name); if (n.length < 2) { blank = true; return } if (n === cur.name) return
    const o = named(n); if (o) S.cur = o.id; else { cur.name = n; cur.ch = now() } save('name') }
  const live = () => { if (now() - looked > 700) sync(); follow() }, me = () => { live(); return blank ? null : by(S.cur) }, change = id => { sync(); follow(); return id === undefined ? by(S.cur) : by(id) }
  const api = {
    list: () => { live(); return [...S.list] }, me, get full() { return full }, max: SEATS,
    add(name) { sync(); follow(); const n = cleanName(String(name ?? '').slice(0, 60)); if (n.length < 2) return null; const o = named(n); if (o) { setCur(o); save('use'); return o } if (S.list.length >= SEATS) return null; const a = make(n); save('add'); return a },
    use(id) { const a = change(id); if (!a) return false; setCur(a); save('use'); return true },
    rename(id, name) { const a = change(id), n = cleanName(String(name ?? '').slice(0, 60)); if (!a || n.length < 2 || named(n) && named(n) !== a) return false; a.name = n; a.ch = now(); if (a.id === S.cur) sayName(n); save('name'); return true },
    remove(id) { const a = change(id); if (!a) return false; S.list = S.list.filter(q => q !== a); if (S.cur === id) setCur(S.list[0]); K.remove(id); save('remove'); return true },
    // parts nobody has earned yet stay as they were
    setLook(id, look) { const a = change(id); if (!a) return false; const s = sum(a), o = { ...a.look }; for (const k of LK) { const q = LOOKS[k].find(q => q.id === look?.[k]); if (q && (!q.need || q.need(s))) o[k] = q.id } a.look = o; a.ch = now(); save('look'); return true },
    setFav(id, c) { const a = change(id); if (!a) return false; a.fav = fav(c); a.ch = now(); save('fav'); return true },
    record(r) { const a = (sync(), me()); if (!a || !obj(r)) { const z = sum(a); return { before: z, after: z, news: [] } } const before = sum(a), d = a.st[S.dev] ||= cleanCount({}), s = obj(r.s) ? r.s : {}, win = r.win === true, add = (k, v) => { d[k] = Math.min(MOST, d[k] + v) }, pts = int(s.pts, 999)
      add('g', 1); if (win) add('w', 1); for (const k of STAT) add(k, int(s[k], 999)); add('sec', int(r.sec, 7200)); d.best = Math.max(d.best, pts); d.cs = win ? before.streak + 1 : 0; d.bs = Math.max(d.bs, d.cs); if (r.online === true) { add('on', 1); if (win) add('onw', 1) }
      const c = fav(r.c); if (c >= 0) { d.c[c][0]++; if (win) d.c[c][1]++ } if (typeof r.map === 'string' && MAP.test(r.map) && (has(d.m, r.map) || Object.keys(d.m).length < MAPS)) { if (!has(d.m, r.map)) d.m[r.map] = [0, 0]; d.m[r.map][0]++; if (win) d.m[r.map][1]++ }
      d.at = Math.max(now(), ...Object.values(a.st).map(q => q.at + 1)); const after = sum(a), gain = c >= 0 ? K.record(a.id, r, after.g) : null; save('record'); return { before, after, news: newsOf(before, after, pts, win), gain } },
    // trophies, sparks, pass, things of the account in use or of another one on this device
    career(id) { const a = id === undefined ? me() : (live(), by(id)); return K.total(a?.id, a ? sum(a).g : 0) },
    buy(item, has) { const a = me(); if (!a) return { ok: false, why: 'Tell me your name first.' }; const r = K.buy(a.id, item, sum(a).g, has); if (r.ok) tell('career'); return r },
    wear(kind, item, slot = 0) { const a = me(); if (!a || !K.wear(a.id, kind, item, slot, sum(a).g)) return false; tell('career'); return true },
    looked() { const a = me(); if (a) K.looked(a.id) },
    card(id) { const a = id === undefined ? me() : (live(), by(id)); if (!a) return null; const s = sum(a); return { v: 1, i: a.id, n: a.name, k: { ...a.look }, f: a.fav, s: CARD.map(k => Math.min(MOST, s[k])), c: s.chars.map(q => q.map(v => Math.min(MOST, v))), ...mini(K.total(a.id, s.g)) } },
    met: () => { live(); return S.met.filter(m => !by(m.card.i)) },
    meet(d) { const card = readCard(d); if (!card || by(card.i)) return false; const o = S.met.find(m => m.card.i === card.i); if (o && S.met[0] === o && now() - o.at < 60000 && JSON.stringify(o.card) === JSON.stringify(card)) return false; sync(); S.met = [{ card, at: now() }, ...S.met.filter(m => m.card.i !== card.i)].slice(0, MET); save('met'); return true },
    link(base = '') { const a = me(); if (!a) return ''; const t = b64(JSON.stringify(pack(a, K.pack(a.id)))); return String(base).split('#')[0] + '#acc=' + t + '.' + check(t) },
    // reads a link. With peek = true it only says what is in it
    take(text, peek = false) { const m = String(text ?? '').slice(0, 40000).replace(/\s+/g, '').match(/acc=([\w-]*)(?:\.([a-z0-9]{6}))?/); if (!m) return { ok: false, why: 'There is no account in this text. Copy the whole link.' }; if (!m[2] || check(m[1]) !== m[2]) return { ok: false, why: 'A piece of the link is missing. Copy all of it.' }
      let q, a = null; try { q = JSON.parse(un64(m[1])); a = Array.isArray(q) && q[0] === 1 ? unpack(q) : null } catch { } if (!a) return { ok: false, why: q?.[0] > 1 ? 'This link comes from a newer version. Load the game again.' : 'This link does not hold an account.' }
      sync(); follow(); const o = by(a.id), games = sum(a).g; if (!o && S.list.length >= SEATS) return { ok: false, why: `There are ${SEATS} accounts here already. Remove one first.` }; if (peek) return { ok: true, name: a.name, isNew: !o, games }
      const t = o || a; if (o) { for (const [k, d] of Object.entries(a.st)) { const h = o.st[k]; if (!h ? Object.keys(o.st).length < DEVS : d.g > h.g) o.st[k] = d } if (a.ch > o.ch) Object.assign(o, { look: a.look, fav: a.fav, ch: a.ch, name: a.name }) } else S.list.push(a); if (S.list.some(q => q !== t && q.name === t.name)) t.name = other(t.name, n => S.list.some(q => q !== t && q.name === n))
      S.met = S.met.filter(q => q.card.i !== t.id); K.take(t.id, q[8]); setCur(t); save('take'); return { ok: true, name: t.name, isNew: !o, games: sum(t).g } },
    on(fn) { subs.add(fn); return () => subs.delete(fn) },
  }
  follow(); return api
}
