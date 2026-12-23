// The rules. Pure numbers, no three.js, fixed 60 steps a second. Runs in the browser and in Node for bot tests.
// x: court length, y: up, z: toward the camera. Team 0 attacks +x, team 1 attacks -x. Facing a: (sin a, cos a).
import { ROSTER } from './roster.js'
import { itemOf } from './items.js'
export const DT = 1 / 60
export const C = { hx: 11.2, hz: 6.0, rimX: 9.5, rimY: 3.05, rimR: .30, bx: 9.95, bw: .98, by0: 2.92, by1: 4.10, three: 5.9, g: 19, ballR: .165, fuse: 14 }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot, TAU = Math.PI * 2, styleOf = id => itemOf(id)?.style || ''     // a dunk somebody bought only looks different
export const dirOf = t => t ? -1 : 1
export const wrap = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI }
export const PERFECT = [.40, .54]          // shot release window in seconds after the press, centre is best
export const PERFECT3 = [.43, .51]         // behind the line the green is little more than half as long
export const perfectAt = dist => dist > C.three ? PERFECT3 : PERFECT
export const SHOT_MAX = .78

export function makeGame({ chars, teams, size = 2, minutes = 3, seed = 1, names = [], eq = [] }) {
  const S = { seed: seed >>> 0 || 1, tick: 0, phase: 'intro', pt: 0, clock: minutes * 60, score: [0, 0], sudden: false, minutes, size, ev: [], evn: 0, lastTeam: -1, P: [], B: null, winner: -1, buzzer: false }
  chars.forEach((c, i) => S.P.push({ i, c, team: teams[i], name: names[i] || ROSTER[c].name, style: styleOf(eq[i]?.d), x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, a: 0, st: 'free', t: 0, sta: 1, turbo: false, boom: 0, cd: 0, imm: 0, nog: 0, h: ROSTER[c].h, pa: false, pb: false, d: null, hold: 0, soot: 0, call: 0,
    s: { pts: 0, dunk: 0, three: 0, steal: 0, block: 0, ast: 0, boom: 0, shove: 0, fuse: 0, down: 0 } }))
  S.B = { st: 'air', x: 0, y: 7.2, z: 0, vx: 0, vy: 0, vz: 0, by: -1, last: -1, fuse: C.fuse, team: -1, shot: null, pass: null, safe: 0, spin: 0, ast: -1 }
  spots(S, -1); return S
}
const rnd = S => { let t = S.seed += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const ev = (S, k, o = {}) => { S.ev.push({ k, n: ++S.evn, ...o }); if (S.ev.length > 60) S.ev.shift() }
const set = (p, st) => { p.st = st; p.t = 0 }
export const rimOf = team => ({ x: dirOf(team) * C.rimX, y: C.rimY, z: 0 })
export const rimDist = p => hyp(p.x - dirOf(p.team) * C.rimX, p.z)
const faceTo = (p, x, z) => { p.a = Math.atan2(x - p.x, z - p.z) }

// starting places. ball: team that will receive, -1 for the opening drop
function spots(S, recv) {
  for (const t of [0, 1]) { const m = S.P.filter(p => p.team === t), d = dirOf(t); m.forEach((p, k) => { p.x = -d * (k ? 4.4 : 1.7); p.z = m.length < 2 ? 0 : k === 0 ? 0 : k === 1 ? -2.6 : 2.6; p.a = d > 0 ? Math.PI / 2 : -Math.PI / 2; p.vx = p.vz = 0; set(p, 'free') }) }
}
export const holder = S => S.B.st === 'held' ? S.P[S.B.by] : null
const reach = p => p.h * 1.22 + .1
const upright = p => p.st !== 'down'
const busy = p => p.st !== 'free'

function take(S, p, why) {
  const B = S.B, was = B.team; B.st = 'held'; B.by = p.i; B.shot = null; B.pass = null; B.vx = B.vy = B.vz = 0
  if (was !== p.team) { B.fuse = C.fuse; B.ast = -1 } else B.fuse = Math.max(B.fuse, why === 'rebound' ? 9 : 0)
  B.team = p.team; B.last = p.i; p.hold = 0; if (p.st === 'jump') p.hold = -1
  ev(S, 'grab', { p: p.i, why })
}
function loose(S, x, y, z, vx, vy, vz) { const B = S.B; Object.assign(B, { st: 'air', by: -1, x, y, z, vx, vy, vz, shot: null, pass: null }) }
const boomUp = (S, p, v) => { const lead = S.score[1 - p.team] - S.score[p.team], k = .56 * (1 + clamp(lead, 0, 12) * .07) * (ROSTER[p.c].id === 'telly' ? 1.34 : 1), was = p.boom; p.boom = clamp(p.boom + v * k, 0, 1); if (was < 1 && p.boom >= 1) ev(S, 'lit', { p: p.i }) }
export function knock(S, p, vx, vz, dur = 1.05, by = -1) {
  if (p.imm > 0 || p.st === 'down' || p.st === 'hang' || (p.st === 'dunk' && p.d?.sup)) return false
  if (S.B.st === 'held' && S.B.by === p.i) { loose(S, p.x, 1.2, p.z, vx * .3 + (rnd(S) - .5) * 3, 5.2, vz * .3 + (rnd(S) - .5) * 3); p.nog = .8 }
  set(p, 'down'); p.d = { T: dur }; p.vx = vx; p.vz = vz; p.vy = 3.6; p.s.down++; return true
}

function score(S, p, kind, sup) {
  const B = S.B, r = rimOf(p.team), three = kind === 'three', pts = (three ? 3 : 2) + (sup ? 1 : 0); S.score[p.team] += pts; p.s.pts += pts
  if (kind === 'dunk' || kind === 'oop') p.s.dunk++; if (three) p.s.three++; if (sup) p.s.boom++
  const as = B.ast >= 0 && B.ast !== p.i && S.P[B.ast]?.team === p.team ? B.ast : -1; if (as >= 0) { S.P[as].s.ast++; boomUp(S, S.P[as], .16) }
  if (!sup) boomUp(S, p, kind === 'oop' ? .34 : three ? .20 : kind === 'dunk' ? .24 : .18)
  const buzzer = S.clock <= 0; ev(S, 'score', { p: p.i, kind, pts, sup: !!sup, as, team: p.team, x: r.x, y: r.y, z: 0, buzzer, poster: p.d?.poster ?? -1, dist: +(B.shot?.dist || 0).toFixed(1), bank: !!B.shot?.touched, score: [...S.score] })
  B.st = 'dead'; B.x = r.x; B.y = r.y - .3; B.z = 0; B.by = -1; B.shot = null; B.pass = null
  // the ball goes off at the rim: opponents close by get blown off their feet
  const R = sup ? 4.2 : kind === 'dunk' || kind === 'oop' ? 2.7 : 1.7; for (const q of S.P) if (q.team !== p.team) { const dx = q.x - r.x, dz = q.z, d = hyp(dx, dz); if (d < R) { q.imm = 0; const f = (sup ? 7.5 : 4.6) * (1.25 - d / R * .6) / (d + .2); knock(S, q, dx * f - dirOf(p.team) * 2, dz * f, sup ? 1.35 : 1.05, p.i) } }
  for (const q of S.P) q.cd = Math.max(q.cd, .2)
  pause(S, 1 - p.team, sup ? 3.1 : 2.5)
}
function pause(S, recv, T) { S.phase = 'scored'; S.pt = 0; S.recv = recv; S.pT = T; S.fired = false }

// how likely a shot drops. q: release quality 0..1, contest 0..1
export function shotChance(S, p, dist, q, contest) {
  const c = ROSTER[p.c], three = dist > C.three, far = Math.max(0, dist - C.three - (c.id === 'nana' ? 5 : 1.1))
  let base = three ? .16 + .28 * c.shoot : .44 + .30 * c.shoot; base -= far * .075
  const perfect = q >= 1, P = perfect ? three ? Math.max(.58 + .14 * c.shoot - far * .07, .2) : .90 : base * (.42 + .62 * q)   // a green three is no sure thing, the better shooter hits more
  return clamp(P - contest * (three ? .36 : perfect ? .30 : .26), .03, .97)
}
export const quality = (t, [a, b] = PERFECT) => { if (t >= a && t <= b) return 1; const e = t < a ? (a - t) / a : (t - b) / (SHOT_MAX - b); return clamp(.88 - e * .8, .05, .88) }

function release(S, p) {
  const B = S.B, r = rimOf(p.team), dist = p.d.dist ?? rimDist(p), sup = p.d?.sup, tap = p.d.held < .13; const q = tap ? .62 : quality(p.d.held, perfectAt(dist))   // two or three: the spot of the take-off counts, the same that set the green
  let contest = 0; for (const o of S.P) if (o.team !== p.team && upright(o)) { const d = hyp(o.x - p.x, o.z - p.z); if (d < 2.0) contest = Math.max(contest, (1 - d / 2.0) * (o.st === 'jump' ? 1 : .55)) }
  const good = rnd(S) < (sup ? dist > C.three ? .70 : .95 : shotChance(S, p, dist, q, contest)), x0 = p.x + Math.sin(p.a) * .25, z0 = p.z + Math.cos(p.a) * .25, y0 = p.y + reach(p)
  let tx = r.x, tz = 0; if (!good) { const a = rnd(S) * TAU, m = q < .3 && !tap ? .55 + rnd(S) * .4 : C.rimR + rnd(S) * .10; tx += Math.cos(a) * m; tz += Math.sin(a) * m }
  const top = Math.max(r.y + .75, y0 + .45) + dist * (sup ? .34 : .17), vy = Math.sqrt(2 * C.g * (top - y0)), T = (vy + Math.sqrt(2 * C.g * (top - r.y))) / C.g
  loose(S, x0, y0, z0, (tx - x0) / T, vy, (tz - z0) / T); B.shot = { by: p.i, good, three: dist > C.three, sup: !!sup, t: 0, T, dist, q, touched: false, perfect: q >= 1 && !tap }
  p.nog = .5; p.d.done = true; if (sup) p.boom = 0; ev(S, 'shot', { p: p.i, q: tap ? -1 : +q.toFixed(2), perfect: B.shot.perfect, sup: !!sup, three: B.shot.three })
}

function startDunk(S, p, sup) {
  const d = rimDist(p), s = dirOf(p.team), side = p.z / Math.max(d, .5); set(p, 'dunk'); p.d = { x0: p.x, z0: p.z, x1: s * (C.rimX - .62), z1: clamp(side * .32, -.3, .3), T: (sup ? .72 : .46) + d * (sup ? .062 : .066), y1: C.rimY + .28 - reach(p) + .12, hop: (sup ? 1.35 : .42) + d * .07, sup, poster: -1, tried: 0, style: sup ? 'super' : p.style || ROSTER[p.c].style, dist: d }
  p.vx = p.vz = 0; faceTo(p, s * C.rimX, 0); if (sup) p.boom = 0; ev(S, 'dunkup', { p: p.i, sup: !!sup, T: p.d.T })
}
export const dunkRange = p => ROSTER[p.c].dunk * (p.turbo ? 1.22 : 1)
export const isLit = p => p.boom >= 1

function pressShoot(S, p) {
  const d = rimDist(p), front = p.x * dirOf(p.team) < C.rimX - .1
  if (isLit(p) && d < 7.2 && front) return startDunk(S, p, true)
  if (d < dunkRange(p) && front) return startDunk(S, p, false)
  set(p, 'shoot'); p.d = { held: 0, up: true, done: false, sup: isLit(p), dist: d }; p.vx *= .35; p.vz *= .35; faceTo(p, dirOf(p.team) * C.rimX, 0); ev(S, 'jump', { p: p.i, shot: 1, sup: p.d.sup })
}
export function mateFor(S, p, ix, iz) {
  let best = null, bs = -9; const l = hyp(ix, iz), fx = l > .3 ? ix / l : Math.sin(p.a), fz = l > .3 ? iz / l : Math.cos(p.a)
  for (const q of S.P) if (q.team === p.team && q !== p && upright(q)) { const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz) || 1, s = (dx * fx + dz * fz) / d - d * .02; if (s > bs) { bs = s; best = q } } return best
}
function doPass(S, p, q, lob) {
  const B = S.B; set(p, 'pass'); faceTo(p, q.x, q.z); const d = hyp(q.x - p.x, q.z - p.z), x = p.x + Math.sin(p.a) * .4, z = p.z + Math.cos(p.a) * .4; p.nog = .35
  B.st = 'pass'; B.by = -1; B.last = p.i; B.ast = p.i; B.shot = null
  if (lob) { const s = dirOf(q.team), T = .98; B.pass = { from: p.i, to: q.i, t: 0, T, x, y: 1.6, z, h: 1.7, oop: true, tried: 0 }; set(q, 'oop'); q.d = { x0: q.x, z0: q.z, x1: s * (C.rimX - .62), z1: clamp(q.z * .08, -.3, .3), T, y1: C.rimY + .28 - reach(q) + .12, hop: .7, sup: false, poster: -1, tried: 0, style: 'oop', dist: rimDist(q) }; ev(S, 'lob', { p: p.i, to: q.i }) }
  else { B.pass = { from: p.i, to: q.i, t: 0, T: clamp(d / 15, .16, .8), x, y: 1.25, z, h: .12 + d * .035, tried: 0 }; ev(S, 'pass', { p: p.i, to: q.i }) }
}
function pressB(S, p, inp) {
  const B = S.B, mine = B.st === 'held' && B.by === p.i
  if (mine) {
    const q = mateFor(S, p, inp.x, inp.z); if (!q) { set(p, 'spin'); const l = hyp(inp.x, inp.z), a = l > .2 ? Math.atan2(inp.x, inp.z) : p.a; p.d = { a }; p.imm = Math.max(p.imm, .42); ev(S, 'spin', { p: p.i }); return }
    const lob = p.turbo && q.st === 'free' && rimDist(q) < 6.6 && q.x * dirOf(q.team) < C.rimX; doPass(S, p, q, lob); return
  }
  if (B.team === p.team && (B.st === 'held' || B.st === 'pass')) { p.call = p.turbo ? 2 : 1; p.callT = .6; ev(S, 'call', { p: p.i }); return }
  let near = null, nd = 1.75; for (const o of S.P) if (o.team !== p.team && upright(o)) { const d = hyp(o.x - p.x, o.z - p.z); if (d < nd) { nd = d; near = o } }
  if (p.turboKey && near && p.sta > .3) { set(p, 'shove'); p.sta = Math.max(0, p.sta - .45); faceTo(p, near.x, near.z); p.d = { to: near.i, hit: false }; p.cd = 1.3; ev(S, 'shoveup', { p: p.i }); return }
  set(p, 'lunge'); p.d = { hit: false }; p.cd = .35; const h = holder(S); if (h && hyp(h.x - p.x, h.z - p.z) < 2.6) faceTo(p, h.x, h.z); ev(S, 'lunge', { p: p.i })
}

function move(S, p, inp, k = 1) {
  const c = ROSTER[p.c], has = S.B.st === 'held' && S.B.by === p.i, l = Math.min(1, hyp(inp.x, inp.z)); p.turbo = p.turboKey && l > .2 && p.sta > .02
  if (p.turbo) p.sta = Math.max(0, p.sta - .40 * DT); const v = c.speed * (p.turbo ? 1.36 : 1) * (has ? .94 : 1) * k, tx = inp.x * v, tz = inp.z * v, a = (l > .05 ? 34 : 26) * DT, dx = tx - p.vx, dz = tz - p.vz, d = hyp(dx, dz), m = d > a ? a / d : 1
  p.vx += dx * m; p.vz += dz * m; let ta = null; const h = holder(S), opp = h && h.team !== p.team
  if (l > .15) ta = Math.atan2(inp.x, inp.z); else if (has) ta = Math.atan2(dirOf(p.team) * C.rimX - p.x, -p.z); else if (S.phase !== 'scored') ta = Math.atan2(S.B.x - p.x, S.B.z - p.z)
  if (opp && !p.turbo && hyp(h.x - p.x, h.z - p.z) < 3.2) ta = Math.atan2(h.x - p.x, h.z - p.z)       // guard: keep the chest to the ball
  if (ta !== null) p.a = wrap(p.a + wrap(ta - p.a) * Math.min(1, 14 * DT))
}

function stepPlayer(S, p, inp) {
  const B = S.B, A = inp.a && !p.pa, Bt = inp.b && !p.pb, live = S.phase === 'play', has = B.st === 'held' && B.by === p.i, c = ROSTER[p.c]; p.turboKey = !!inp.t; p.t += DT; p.cd = Math.max(0, p.cd - DT); p.imm = Math.max(0, p.imm - DT); p.nog = Math.max(0, p.nog - DT); p.soot = Math.max(0, p.soot - DT * .28); if (p.callT > 0) { p.callT -= DT; if (p.callT <= 0) p.call = 0 }
  if (!p.turbo) p.sta = Math.min(1, p.sta + .27 * DT); if (live) p.boom < 1 && boomUp(S, p, .0055 * DT)
  const still = { x: 0, z: 0 }
  switch (p.st) {
    case 'free':
      move(S, p, inp); if (!live) { if (A && S.phase === 'scored' && p.cd <= 0) { set(p, 'jump'); p.d = {}; p.vy = 5.2 } break }
      if (has) { if (A && p.hold > .06) pressShoot(S, p); else if (Bt) pressB(S, p, inp) }
      else if (A && p.cd <= 0) { if (B.team === p.team && B.st === 'held') { p.call = p.turboKey ? 2 : 1; p.callT = .6; ev(S, 'call', { p: p.i }) } else { set(p, 'jump'); p.d = {}; p.vy = 5.4 + c.block * 1.5; ev(S, 'jump', { p: p.i }) } }
      else if (Bt && p.cd <= 0) pressB(S, p, inp)
      p.hold += DT; break
    case 'shoot': {
      p.turbo = false; p.vx *= .93; p.vz *= .93; const d = p.d; const T = .84, s = p.t / T; p.y = Math.max(0, 4 * .52 * s * (1 - s)); if (d.up) { d.held += DT; if (!inp.a) { d.up = false; d.held = inp.h > 0 ? Math.min(inp.h, SHOT_MAX) : Math.max(0, d.held - (inp.lag || 0)) } }   // lag: a phone pad reports the release a moment late. h: a guest at home measures the press on the own screen
      if (!d.done) { const tap = !d.up && d.held < .13; if (has && ((!d.up && !tap) || (tap && p.t > .36) || d.held >= SHOT_MAX - .02)) release(S, p); if (!has) d.done = true }
      if (s >= 1) { p.y = 0; set(p, 'free') } break }
    case 'dunk': case 'oop': {
      const d = p.d, s = Math.min(1, p.t / d.T); let k = s; if (p.st === 'oop') k = s < .38 ? s * .8 : .304 + (s - .38) / .62 * .696; const u = p.st === 'oop' ? clamp((s - .38) / .62, 0, 1) : s
      p.x = d.x0 + (d.x1 - d.x0) * k; p.z = d.z0 + (d.z1 - d.z0) * k; p.y = Math.max(0, d.y1 * u + 4 * d.hop * u * (1 - u)); faceTo(p, dirOf(p.team) * C.rimX, 0); p.vx = (d.x1 - d.x0) / d.T; p.vz = (d.z1 - d.z0) / d.T
      if (!d.sup && u > .12 && u < .82) for (const o of S.P) if (o.team !== p.team && o.st === 'jump' && !(d.tried & 1 << o.i) && o.y > .25 && hyp(o.x - p.x, o.z - p.z) < .95 + ROSTER[o.c].block * .25) {
        d.tried |= 1 << o.i; const P = clamp(.44 + (ROSTER[o.c].block - c.power) * .55, .15, .8)
        if (rnd(S) < P) { o.s.block++; boomUp(S, o, .28); if (B.pass?.oop) B.pass = null; loose(S, p.x, p.y + reach(p), p.z, -dirOf(p.team) * (4 + rnd(S) * 3), 4, (rnd(S) - .5) * 7); p.nog = 1; ev(S, 'block', { p: o.i, on: p.i, x: p.x, y: p.y + reach(p), z: p.z, big: 1 }); set(p, 'down'); p.d = { T: .9 }; p.vx = -dirOf(p.team) * 2.5; p.vz = 0; p.vy = 0; B.last = o.i; return }
        d.poster = o.i; o.imm = 0; knock(S, o, (o.x - p.x) * 2 + dirOf(p.team) * 1.5, (o.z - p.z) * 4 + (rnd(S) - .5) * 4, 1.3, p.i); ev(S, 'poster', { p: p.i, on: o.i }) }
      if (s >= 1) { const oop = p.st === 'oop'; if (oop) { if (!(B.st === 'pass' && B.pass?.to === p.i) && !has) { set(p, 'free'); p.st = 'jump'; p.d = {}; p.vy = 0; break } B.team = p.team } else if (!has) { p.st = 'jump'; p.d = {}; p.vy = 0; break }
        set(p, 'hang'); p.vx = p.vz = 0; score(S, p, oop ? 'oop' : 'dunk', d.sup) } break }
    case 'hang': p.x += (dirOf(p.team) * (C.rimX - .5) - p.x) * .2; if (p.t > .62) { p.st = 'jump'; p.t = .3; p.vy = 0; p.d = { fall: 1 } } break
    case 'jump': {
      p.vy -= 15.5 * DT; p.y += p.vy * DT; p.vx *= .985; p.vz *= .985; p.turbo = false; if (!p.d?.fall) { p.vx += inp.x * 7 * DT; p.vz += inp.z * 7 * DT }
      if (p.y <= 0) { p.y = 0; p.vy = 0; set(p, 'free'); p.cd = Math.max(p.cd, .12); if (has) p.hold = .1; ev(S, 'land', { p: p.i }) } break }
    case 'lunge': {
      p.turbo = false; if (p.t < .16) { p.vx = Math.sin(p.a) * 5.2; p.vz = Math.cos(p.a) * 5.2 } else { p.vx *= .86; p.vz *= .86 }
      const h = holder(S); if (!p.d.hit && p.t > .07 && p.t < .26 && h && h.team !== p.team && B.safe <= 0 && !['dunk', 'hang'].includes(h.st)) {
        const R = c.id === 'octavia' ? 1.62 : 1.22, dx = h.x - p.x, dz = h.z - p.z, d = hyp(dx, dz), fr = Math.cos(wrap(Math.atan2(dx, dz) - p.a)); if (d < R + ROSTER[h.c].r * .3 && fr > .35) {
          p.d.hit = true; const hc = ROSTER[h.c], back = Math.cos(wrap(h.a - p.a)) > .3, P = h.imm > 0 ? 0 : clamp(.30 + c.steal * .42 - hc.handle * .30 + (back ? .08 : 0) + (h.st === 'shoot' ? -.1 : 0) - (h.turbo ? -.05 : 0), .06, .72)
          if (rnd(S) < P) { p.s.steal++; boomUp(S, p, .20); if (h.st === 'shoot') set(h, 'free'), h.y = 0; h.nog = .7; ev(S, 'steal', { p: p.i, on: h.i, x: h.x, y: 1.1, z: h.z }); take(S, p, 'steal'); B.safe = .5; set(p, 'free'); break }
          else if (hc.id === 'needles') { p.imm = 0; ev(S, 'sting', { p: p.i, on: h.i, x: p.x, y: 1, z: p.z }); knock(S, p, -dx * 2.4, -dz * 2.4, .8, h.i); break } } }
      if (p.t > .52) set(p, 'free'); break }
    case 'shove': {
      p.turbo = false; const o = S.P[p.d.to]; if (p.t < .2) { p.vx = Math.sin(p.a) * 6.4; p.vz = Math.cos(p.a) * 6.4 } else { p.vx *= .85; p.vz *= .85 }
      if (!p.d.hit && p.t > .08 && p.t < .3 && o && hyp(o.x - p.x, o.z - p.z) < 1.15 + ROSTER[o.c].r * .4) { p.d.hit = true; const solid = ROSTER[o.c].id === 'brrr' || B.safe > 0 && B.by === o.i, f = 4.2 + c.power * 2.2
        if (solid || !knock(S, o, Math.sin(p.a) * f, Math.cos(p.a) * f, .95, p.i)) { ev(S, 'thud', { p: p.i, on: o.i, x: o.x, y: 1.1, z: o.z }); p.vx *= -.6; p.vz *= -.6 } else { p.s.shove++; boomUp(S, p, .06); ev(S, 'shove', { p: p.i, on: o.i, x: o.x, y: 1.1, z: o.z }) } }
      if (p.t > .46) set(p, 'free'); break }
    case 'spin': { const v = c.speed * 1.55 * (1 - p.t / .42 * .5); p.vx = Math.sin(p.d.a) * v; p.vz = Math.cos(p.d.a) * v; if (p.t > .36) { p.a = p.d.a; set(p, 'free'); p.hold = .1 } break }
    case 'pass': move(S, p, still, .5); if (p.t > .22) set(p, 'free'); break
    case 'down': { p.turbo = false; p.vy -= 15 * DT; p.y = Math.max(0, p.y + p.vy * DT); if (p.y === 0 && p.vy < 0) { if (p.vy < -2.2) { p.vy *= -.28 } else p.vy = 0; p.vx *= .90; p.vz *= .90 } if (p.t > p.d.T && p.y === 0) { set(p, 'free'); p.imm = 2.4; p.cd = .15 } break }
  }
  if (!['dunk', 'oop', 'hang'].includes(p.st)) { p.x += p.vx * DT; p.z += p.vz * DT; p.x = clamp(p.x, -C.hx - .5, C.hx + .5); p.z = clamp(p.z, -C.hz - .25, C.hz + .25); const px = C.bx + .55; if (Math.abs(p.x) > px - .35 && Math.abs(p.z) < .5 && p.y < 1) p.x = Math.sign(p.x) * (px - .35) }
  p.pa = !!inp.a; p.pb = !!inp.b
}

function collide(S) {
  for (let i = 0; i < S.P.length; i++) for (let j = i + 1; j < S.P.length; j++) { const a = S.P[i], b = S.P[j], fly = q => ['dunk', 'oop', 'hang'].includes(q.st) || q.y > .8; if (fly(a) || fly(b) || a.st === 'down' || b.st === 'down') continue
    const r = ROSTER[a.c].r + ROSTER[b.c].r, dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz); if (d < r && d > 1e-4) { const wa = ROSTER[b.c].power + .4, wb = ROSTER[a.c].power + .4, k = (r - d) / d / (wa + wb) * .7; a.x -= dx * k * wa; a.z -= dz * k * wa; b.x += dx * k * wb; b.z += dz * k * wb } }
}

function stepBall(S) {
  const B = S.B; B.safe = Math.max(0, B.safe - DT)
  if (B.st === 'held') { const p = S.P[B.by]; B.x = p.x + Math.sin(p.a) * .38; B.z = p.z + Math.cos(p.a) * .38; B.y = p.y + 1; return }
  if (B.st === 'pass') {
    const a = B.pass, q = S.P[a.to]; a.t += DT; const s = Math.min(1, a.t / a.T), g = a.oop ? { x: q.d?.x1 ?? q.x, z: q.d?.z1 ?? q.z, y: C.rimY + .45 } : { x: q.x + Math.sin(q.a) * .3, z: q.z + Math.cos(q.a) * .3, y: q.y + 1.25 }
    B.x = a.x + (g.x - a.x) * s; B.z = a.z + (g.z - a.z) * s; B.y = a.y + (g.y - a.y) * s + 4 * a.h * s * (1 - s)
    if (!a.mortar && s > .08 && s < .94) for (const o of S.P) if (o.team !== q.team && upright(o) && !(a.tried & 1 << o.i) && o.nog <= 0) { const top = o.y + reach(o) + .15; if (B.y < top && hyp(B.x - o.x, B.z - o.z) < (o.st === 'lunge' || o.st === 'jump' ? 1.0 : .52)) { a.tried |= 1 << o.i; if (rnd(S) < (o.st === 'lunge' || o.st === 'jump' ? .85 : .16 + ROSTER[o.c].steal * .22)) { if (a.oop && q.st === 'oop') { q.st = 'jump'; q.vy = 0; q.d = {} } o.s.steal++; boomUp(S, o, .16); ev(S, 'steal', { p: o.i, on: a.from, x: B.x, y: B.y, z: B.z, pass: 1 }); take(S, o, 'steal'); B.safe = .4; return } } }
    if (a.oop) { if (q.st !== 'oop') loose(S, B.x, B.y, B.z, 0, 1, 0); return }
    if (s >= 1) { if (upright(q)) { const m = a.mortar; take(S, q, m ? 'mortar' : 'pass'); q.hold = 0; if (m) B.safe = 1.1 } else loose(S, B.x, B.y, B.z, 0, 2, 0) } return
  }
  if (B.st !== 'air') { B.idle = 0; return }
  // a ball behind the post rolls out to the side, and one that nobody fetches is replaced by the mortar
  if (S.phase === 'play' && !B.shot) { B.idle = (B.idle || 0) + DT; if (Math.abs(B.x) > C.bx + .05 && Math.abs(B.z) < .95 && B.y < 1) B.vz += (B.z < 0 ? -7 : 7) * DT; if (B.idle > 8) { B.idle = 0; ev(S, 'dud', { x: B.x, y: B.y, z: B.z }); B.st = 'dead'; return pause(S, B.team >= 0 ? 1 - B.team : 0, 1.5) } }
  const sh = B.shot, oy = B.y; B.vy -= C.g * DT; B.x += B.vx * DT; B.y += B.vy * DT; B.z += B.vz * DT; if (sh) sh.t += DT
  const free = sh?.good && !sh.touched
  for (const s of [1, -1]) { const rx = s * C.rimX, dx = B.x - rx, d = hyp(dx, B.z)
    if (oy > C.rimY && B.y <= C.rimY && B.vy < 0 && d < C.rimR * .92 && S.phase === 'play') { const team = s > 0 ? 0 : 1, by = sh && S.P[sh.by].team === team ? S.P[sh.by] : S.P[B.last]?.team === team ? S.P[B.last] : S.P.find(p => p.team === team); if (!sh) B.shot = { dist: 0, touched: true }; return score(S, by, sh?.three && by.i === sh.by ? 'three' : 'two', sh?.sup) }
    if (free) continue
    const l = d || 1e-6, cx = rx + dx / l * C.rimR, cz = B.z / l * C.rimR, ex = B.x - cx, ey = B.y - C.rimY, ez = B.z - cz, e = hyp(ex, ey, ez), R = C.ballR + .02
    if (e < R) { const nx = ex / e, ny = ey / e, nz = ez / e, vn = B.vx * nx + B.vy * ny + B.vz * nz; if (vn < 0) { const k = -(1 + .52) * vn; B.vx += nx * k; B.vy += ny * k; B.vz += nz * k; if (Math.abs(vn) > 1) ev(S, 'rim', { x: cx, y: C.rimY, z: cz, v: +Math.min(1, -vn / 9).toFixed(2), side: s }); if (sh) sh.touched = true; if (B.team >= 0) B.fuse = Math.max(B.fuse, 9) } const push = R - e; B.x += nx * push; B.y += ny * push; B.z += nz * push }
    const bx = s * C.bx; if (Math.abs(B.z) < C.bw && B.y > C.by0 && B.y < C.by1 && Math.abs(B.x - bx) < C.ballR && B.vx * s > 0) { B.vx *= -.62; B.x = bx - s * C.ballR; if (sh) sh.touched = true; ev(S, 'board', { x: bx, y: B.y, z: B.z, side: s }) } }
  if (B.y < C.ballR) { B.y = C.ballR; if (B.vy < 0) { const v = -B.vy; B.vy = v > 1.2 ? v * .70 : 0; B.vx *= .86; B.vz *= .86; if (v > 1.6) ev(S, 'bounce', { x: B.x, z: B.z, v: +Math.min(1, v / 10).toFixed(2) }) } if (sh) B.shot = null }
  if (Math.abs(B.x) > C.hx + .7) { B.vx = -Math.sign(B.x) * Math.max(1.5, Math.abs(B.vx) * .6); B.x = Math.sign(B.x) * (C.hx + .7) } if (Math.abs(B.z) > C.hz + .5) { B.vz = -Math.sign(B.z) * Math.max(1.5, Math.abs(B.vz) * .6); B.z = Math.sign(B.z) * (C.hz + .5) }
  // swats on the way up, then catches and rebounds
  if (sh && !sh.sup && !sh.touched && sh.t < .5) for (const o of S.P) if (o.team !== S.P[sh.by].team && o.st === 'jump' && o.y > .15) { if (hyp(B.x - o.x, B.z - o.z) < .55 + ROSTER[o.c].block * .30 && B.y < o.y + reach(o) + .45) { o.s.block++; boomUp(S, o, .28); const f = 5 + rnd(S) * 3, s = dirOf(o.team); ev(S, 'block', { p: o.i, on: sh.by, x: B.x, y: B.y, z: B.z }); B.vx = s * f; B.vz = (rnd(S) - .5) * 6; B.vy = 2.5; B.shot = null; B.last = o.i; return } }
  if (S.phase !== 'play' && S.phase !== 'intro') return
  let best = null, bd = 9; if (!sh || sh.touched || sh.t > sh.T) for (const p of S.P) { if (!upright(p) || p.nog > 0 || !['free', 'jump', 'lunge'].includes(p.st) || S.phase === 'intro') continue; const d = hyp(B.x - p.x, B.z - p.z), top = p.y + reach(p) + .2, R = p.st === 'free' ? .72 : .98; if (d < R && B.y < top && d < bd) { bd = d; best = p } }
  if (best) take(S, best, sh ? 'rebound' : 'loose')
}

// one step of 1/60 s. inputs: array of {x, z, a, b, t} per player
export function step(S, inputs) {
  S.tick++; S.pt += DT; const B = S.B, none = { x: 0, z: 0, a: false, b: false, t: false }
  if (S.phase === 'intro') { if (S.pt > 3.2) { S.phase = 'play'; S.pt = 0; ev(S, 'go') } else { B.y = 7.2 + Math.sin(S.pt * 2) * .1; B.vy = 0 } for (const p of S.P) { p.pa = !!inputs[p.i]?.a; p.pb = !!inputs[p.i]?.b; p.t += DT } return S }
  if (S.phase === 'over') { for (const p of S.P) { p.t += DT; if (p.st !== 'free') stepPlayer(S, p, none); else { p.vx *= .9; p.vz *= .9 } } return S }
  for (const p of S.P) stepPlayer(S, p, inputs[p.i] || none); collide(S); stepBall(S)
  if (S.phase === 'play') {
    if (B.st === 'held' || B.st === 'pass') { const o = B.fuse; if (!(B.st === 'held' && ['dunk', 'shoot'].includes(S.P[B.by].st))) B.fuse -= DT; if (Math.ceil(o) !== Math.ceil(B.fuse) && B.fuse > 0 && B.fuse < 5) ev(S, 'tick', { s: Math.ceil(B.fuse) }); if (B.fuse <= 0 && B.st === 'held') { const p = S.P[B.by]; p.s.fuse++; ev(S, 'fuse', { p: p.i, x: p.x, y: 1.2, z: p.z }); B.st = 'dead'; B.by = -1; for (const q of S.P) { const d = hyp(q.x - p.x, q.z - p.z); if (d < 2.4) { q.imm = 0; q.soot = 1; const f = q === p ? 0 : 5 / (d + .3); knock(S, q, (q.x - p.x) * f, (q.z - p.z) * f, 1.4) } } pause(S, 1 - p.team, 2.3) } }
    if (!S.sudden) { const o = S.clock; S.clock = Math.max(0, S.clock - DT); if (Math.ceil(o) !== Math.ceil(S.clock) && S.clock < 10 && S.clock > 0) ev(S, 'beep', { s: Math.ceil(S.clock) }) }
    if (S.phase === 'play' && !S.sudden && S.clock <= 0) { const flying = B.st === 'air' && B.shot && !B.shot.touched && B.y > .4 || S.P.some(p => p.st === 'dunk' || p.st === 'oop' || (p.st === 'shoot' && !p.d.done)); if (!S.buzzer) { S.buzzer = true; ev(S, 'buzzer') } if (!flying) finish(S) }
  } else if (S.phase === 'scored') {
    const T = S.pT; if ((S.sudden && S.score[0] !== S.score[1]) || (S.clock <= 0 && !S.sudden)) { if (S.pt > T - .7) finish(S) }
    else if (!S.fired && S.pt > T - .95) { S.fired = true; const d = dirOf(S.recv), m = S.P.filter(p => p.team === S.recv).sort((a, b) => (upright(b) - upright(a)) || (a.x * d - b.x * d)), q = m[0], x = -d * (C.hx + 1.3); Object.assign(B, { st: 'pass', by: -1, x, y: .9, z: -5.2, shot: null, team: S.recv, fuse: C.fuse, ast: -1, pass: { from: q.i, to: q.i, t: 0, T: .95, x, y: .9, z: -5.2, h: 2.6, mortar: true, tried: 0 } }); ev(S, 'mortar', { x, z: -5.2, to: q.i }) }
    else if (S.pt > T) { S.phase = 'play'; S.pt = 0 }
  }
  return S
}
function finish(S) {
  if (S.score[0] === S.score[1]) { S.sudden = true; S.phase = 'play'; S.pt = 0; S.buzzer = false; ev(S, 'sudden'); if (S.B.st === 'dead') { S.phase = 'scored'; S.pT = 1.6; S.fired = false; S.recv = S.recv ?? 0 } return }
  S.phase = 'over'; S.pt = 0; S.winner = S.score[0] > S.score[1] ? 0 : 1; ev(S, 'over', { winner: S.winner })
}

// compact picture of the match for online guests
const r3 = v => Math.round(v * 1000) / 1000
export function pack(S) { const B = S.B; return { k: S.tick, ph: S.phase, pt: r3(S.pt), c: r3(S.clock), s: S.score, su: S.sudden ? 1 : 0, w: S.winner, b: [B.st, r3(B.x), r3(B.y), r3(B.z), B.by, r3(B.fuse), B.team, B.shot?.sup ? 1 : 0, r3(B.vx), r3(B.vy), r3(B.vz), B.pass?.mortar ? 1 : 0], p: S.P.map(p => [r3(p.x), r3(p.y), r3(p.z), r3(p.a), p.st, r3(p.t), r3(p.vx), r3(p.vz), r3(p.sta), r3(p.boom), p.turbo ? 1 : 0, p.d ? [r3(p.d.T || 0), p.d.style || '', p.d.sup ? 1 : 0, r3(p.d.held || 0), p.d.done ? 1 : 0, p.d.dist > C.three ? 1 : 0] : 0, r3(p.soot), r3(p.imm)]) } }
export function unpack(S, m) { S.tick = m.k; S.phase = m.ph; S.pt = m.pt; S.clock = m.c; S.score = m.s; S.sudden = !!m.su; S.winner = m.w; const B = S.B, b = m.b;[B.st, B.x, B.y, B.z, B.by, B.fuse, B.team] = b; B.shot = b[7] ? { sup: true } : null; B.vx = b[8]; B.vy = b[9]; B.vz = b[10]; B.pass = b[11] ? { mortar: true } : null; m.p.forEach((a, i) => { const p = S.P[i];[p.x, p.y, p.z, p.a, p.st, p.t, p.vx, p.vz, p.sta, p.boom] = a; p.turbo = !!a[10]; p.d = a[11] ? { T: a[11][0], style: a[11][1], sup: !!a[11][2], held: a[11][3], done: !!a[11][4], dist: a[11][5] ? 7 : 0 } : null; p.soot = a[12]; p.imm = a[13] }) }
