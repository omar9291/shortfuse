// What a player works for: trophies for every character, a rank for online matches, sparks to spend, the pass, the trophy road. No screen in here.
// It lives under its own key, 'career', beside the accounts, so an old version of the game in another window never throws it away. Every number only grows and every device counts for itself, so two devices add up and nothing counts twice.
import { ROSTER } from './roster.js'
import { ITEMS, START, PASS, ROAD, SLOTS, itemOf, readOutfit, priceOf, PLAIN } from './items.js'
const N = ROSTER.length, NUM = ['co', 'sp', 'px', 'ru', 'rd', 'rg', 'cg'], SIX = ['tu', 'td', 'pk'], MOST = 9999999, DEVS = 16, ID = /^[a-z0-9]{6,12}$/
const obj = d => !!d && typeof d === 'object' && !Array.isArray(d), int = (v, b = MOST) => { v = typeof v === 'number' ? Math.floor(v) : 0; return v > 0 ? Math.min(v, b) : 0 }, clamp = (v, a, b) => v < a ? a : v > b ? b : v

// ---- trophies: from this many on, a win brings so many and a defeat costs so many. High up it gets hard
export const STEPS = [[0, 8, 0], [50, 8, 1], [100, 8, 2], [200, 8, 3], [300, 8, 4], [400, 8, 5], [500, 7, 6], [600, 6, 7], [800, 5, 8], [1000, 4, 9]], stepOf = t => STEPS.findLast(s => t >= s[0])
// against bots alone the way up ends here, by how well they play
export const BOTCAP = [30, 80, 200, 400], BOTELO = [500, 750, 1000, 1250], ELO0 = 1000, PLACE = 5
// ---- ranks for online matches against people. Three parts each
export const RANKS = [['MATCHSTICK', 0, '#b98a5a'], ['SPARKLER', 850, '#9fb4c4'], ['FIRECRACKER', 1000, '#e2412b'], ['ROCKET', 1150, '#1f6fd0'], ['MORTAR', 1300, '#8a35c8'], ['KABOOM', 1450, '#f2b233']]
export function rankOf(elo, games = PLACE) {
  if (games < PLACE) return { i: -1, name: 'NO RANK YET', part: 0, text: 'NO RANK YET', col: '#6d5a50', left: PLACE - games, k: games / PLACE, next: 0 }
  const i = RANKS.findLastIndex(r => elo >= r[1]), from = i ? RANKS[i][1] : 700, part = clamp(Math.floor((elo - from) / 50), 0, 2) + 1, low = from + (part - 1) * 50, last = i === RANKS.length - 1 && part === 3; return { i, name: RANKS[i][0], part, text: RANKS[i][0] + ' ' + 'I'.repeat(part), col: RANKS[i][2], left: 0, k: last ? 1 : clamp((elo - low) / 50, 0, 1), next: last ? 0 : low + 50 } }

// ---- one match. r comes from ownMatch() in after.js. cups: trophies of this character so far
export function reward(r, { cups = 0, elo = ELO0, rated = 0 } = {}) {
  const s = r.s || {}, foes = r.foes | 0, lv = clamp(r.level ?? 1, 0, 3), [, up, down] = stepOf(cups), half = r.sec < 60, len = clamp(r.sec / 180, .3, 1.7); let c = 0
  if (r.win) { c = up + (r.star ? 2 : 0); if (half) c = Math.ceil(c / 2); if (!foes) c = clamp(BOTCAP[lv] - cups, 0, c) } else if (!r.late) { c = down; if (r.star || half) c = Math.floor(c / 2); if (!foes && cups > BOTCAP[lv]) c = 0; c = -Math.min(cups, c) }
  const good = Math.min(40, (s.pts || 0) + 2 * ((s.ast || 0) + (s.steal || 0) + (s.block || 0))), sparks = Math.max(1, Math.round((25 + (r.win ? 25 : 0) + good) * len * (foes ? 1.3 : [.5, .7, .9, 1.1][lv]))), xp = Math.round((100 + (r.win ? 60 : 0) + good) * len * (foes ? 1.2 : 1))
  let e = 0; if (r.online && foes && !(r.late && !r.win)) { const k = rated < 10 ? 48 : 28, want = 1 / (1 + Math.pow(10, ((r.them ?? ELO0) - (r.us ?? elo)) / 400)); e = Math.round(k * ((r.win ? 1 : 0) - want)); e = r.win ? Math.max(1, e) : Math.min(-1, e); e = Math.max(100 - elo, e) }
  return { cups: c, sparks, xp, elo: e, rated: !!(r.online && foes) && !(r.late && !r.win) } }

// ---- cleaning, adding up
const cleanDev = d => { const o = {}; for (const k of NUM) o[k] = int(d?.[k]); for (const k of SIX) o[k] = Array.from({ length: N }, (_, i) => int(d?.[k]?.[i])); return o }
const cleanOwn = l => [...new Set((Array.isArray(l) ? l.slice(0, 400) : []).filter(id => typeof id === 'string' && itemOf(id)))]
function cleanOne(d) { const st = {}; if (obj(d?.st)) for (const [k, v] of Object.entries(d.st).slice(0, DEVS * 4)) if (ID.test(k) && obj(v) && Object.keys(st).length < DEVS) st[k] = cleanDev(v); return { ch: int(d?.ch, 1e14), out: readOutfit(d?.out), own: cleanOwn(d?.own), nw: cleanOwn(d?.nw), st } }
function cleanAll(d) { if (!obj(d) || d.v !== 1 || !obj(d.acc)) return null; const acc = {}; for (const [k, v] of Object.entries(d.acc).slice(0, 40)) if (ID.test(k)) acc[k] = cleanOne(v); return { v: 1, rev: int(d.rev, 1e12), acc } }
export const stepAt = xp => Math.min(PASS.steps.length, Math.floor(xp / PASS.xp))
// games: all matches of the account. The ones from before there were sparks bring a welcome gift
export function total(o, games = 0) {
  const t = { sparks: 0, cups: Array(N).fill(0), all: 0, peak: Array(N).fill(0), road: 0, elo: ELO0, rated: 0, xp: 0, step: 0, have: new Set(START), out: o?.out || PLAIN(), fresh: o?.nw || [] }; let co = 0, sp = 0, cg = 0, up = Array(N).fill(0), down = Array(N).fill(0)
  for (const d of Object.values(o?.st || {})) { co += d.co; sp += d.sp; cg += d.cg; t.xp += d.px; t.elo += d.ru - d.rd; t.rated += d.rg; for (let i = 0; i < N; i++) { up[i] += d.tu[i]; down[i] += d.td[i]; t.peak[i] = Math.max(t.peak[i], d.pk[i]) } }
  t.elo = Math.max(100, t.elo); for (let i = 0; i < N; i++) { t.cups[i] = Math.max(0, up[i] - down[i]); t.peak[i] = Math.max(t.peak[i], t.cups[i]); t.all += t.cups[i]; t.road += t.peak[i] }
  t.step = stepAt(t.xp); t.extra = Math.max(0, Math.floor(t.xp / PASS.xp) - PASS.steps.length); for (const id of o?.own || []) t.have.add(id); const gift = v => typeof v === 'number' ? co += v : t.have.add(v)
  PASS.steps.slice(0, t.step).forEach(gift); co += t.extra * PASS.extra; for (const [n, v] of ROAD) if (t.road >= n) gift(v); t.sparks = Math.max(0, 250 + 30 * clamp(games - cg, 0, 30) + co - sp); return t }

export function makeCareer(store, dev) {
  let S = null, at = 0; const read = () => { let d = null; try { d = cleanAll(store.get('career', null)) || cleanAll(store.get('career.bak', null)) } catch { } if (d && (!S || d.rev >= S.rev)) S = d; S ||= { v: 1, rev: 0, acc: {} }; at = Date.now() }
  const live = () => { if (!S || Date.now() - at > 700) read() }, save = () => { S.rev++; try { store.set('career', S); if (store.get('career', null)?.rev === S.rev) store.set('career.bak', S) } catch { } }, one = id => S.acc[id] ||= cleanOne(null), mine = o => o.st[dev()] ||= cleanDev(null)
  return {
    total(id, games) { live(); return total(S.acc[id], games) },
    record(id, r, games) { read(); const o = one(id), a = total(o, games - 1), c = r.c, g = reward(r, { cups: a.cups[c], elo: a.elo, rated: a.rated }), d = mine(o); d.cg++; d.co += g.sparks; d.px += g.xp; if (g.cups > 0) d.tu[c] += g.cups; else d.td[c] -= g.cups; if (g.elo > 0) d.ru += g.elo; else d.rd -= g.elo; if (g.rated) d.rg++
      d.pk[c] = Math.max(d.pk[c], a.cups[c] + g.cups); const b = total(o, games), got = [...b.have].filter(q => !a.have.has(q)); o.nw = [...new Set([...o.nw, ...got])]; save(); return { ...g, c, star: !!r.star, win: !!r.win, sparks: g.sparks, bonus: b.sparks - a.sparks - g.sparks, got, before: a, after: total(o, games) } },
    buy(id, item, games, has) { read(); const q = itemOf(item), o = one(id), t = total(o, games); if (!q || q.from !== 'shop') return { ok: false, why: 'This one is not for sale.' }; if (t.have.has(item)) return { ok: false, why: 'You have it already.' }; const p = priceOf(q, Date.now(), has); if (t.sparks < p) return { ok: false, why: `${p - t.sparks} sparks are missing.`, miss: p - t.sparks }; mine(o).sp += p; o.own.push(item); o.nw.push(item); save(); return { ok: true, price: p, left: t.sparks - p } },
    // k: x, d, w or e. An empty id takes it off. Emotes sit in four places, one that moves leaves its old place
    wear(id, k, item, slot = 0, games = 0) { read(); const o = one(id); if (item && (itemOf(item)?.k !== k || !total(o, games).have.has(item))) return false; if (k === 'e') { slot = clamp(slot | 0, 0, SLOTS - 1); const old = o.out.e.indexOf(item); if (item && old >= 0 && old !== slot) o.out.e[old] = o.out.e[slot]; o.out.e[slot] = item || '' } else if ('xdw'.includes(k)) o.out[k] = item || ''; else return false; o.nw = o.nw.filter(q => q !== item); o.ch = Date.now(); save(); return true },
    looked(id) { live(); if (!S.acc[id]?.nw.length) return; read(); one(id).nw = []; save() },
    remove(id) { read(); if (S.acc[id]) { delete S.acc[id]; save() } },
    // for the link of an account: short lists there and back
    pack(id) { live(); const o = S.acc[id]; return o ? [1, o.ch, [o.out.x, o.out.d, o.out.w, ...o.out.e], o.own, Object.entries(o.st).map(([k, d]) => [k, NUM.map(n => d[n]), ...SIX.map(n => d[n])])] : 0 },
    take(id, q) { if (!Array.isArray(q) || q[0] !== 1) return; const w = Array.isArray(q[2]) ? q[2] : [], n = cleanOne({ ch: q[1], out: { x: w[0], d: w[1], w: w[2], e: w.slice(3) }, own: q[3], st: Object.fromEntries((Array.isArray(q[4]) ? q[4] : []).filter(Array.isArray).map(d => [String(d[0]), { ...Object.fromEntries(NUM.map((k, i) => [k, d[1]?.[i]])), ...Object.fromEntries(SIX.map((k, i) => [k, d[2 + i]])) }])) }); read(); const o = one(id)
      for (const [k, d] of Object.entries(n.st)) { const h = o.st[k]; if (h) { for (const m of NUM) h[m] = Math.max(h[m], d[m]); for (const m of SIX) h[m] = h[m].map((v, i) => Math.max(v, d[m][i])) } else if (Object.keys(o.st).length < DEVS) o.st[k] = d } o.own = [...new Set([...o.own, ...n.own])]; if (n.ch > o.ch) { o.out = n.out; o.ch = n.ch } save() },
  }
}
// what others see of it, on the card: trophies, rating, rated matches, pass step, road
export const mini = t => ({ q: [t.all, t.rated >= PLACE ? t.elo : 0, t.rated, t.step, t.road], t: t.cups, e: t.out })
export const readMini = d => ({ q: Array.from({ length: 5 }, (_, i) => int(d?.q?.[i], 99999)), t: Array.from({ length: N }, (_, i) => int(d?.t?.[i], 99999)), e: readOutfit(d?.e) })
export const earnable = ITEMS.filter(q => q.from !== 'shop')
