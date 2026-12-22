// Computer players. Each keeps a small memory and only acts on what it "saw" a reaction time ago.
import { C, dirOf, rimDist, dunkRange, isLit, holder, wrap, perfectAt } from './sim.js'
import { ROSTER } from './roster.js'
export const LEVELS = [
  // dunk: how often a drive goes all the way, else a jump shot from outside. three: taste for long shots. reb: jumps for a rebound
  { name: 'SLEEPY', react: .95, steal: .02, shove: 0, block: .03, err: .34, think: 2.3, turbo: 0, lob: 0, gap: 3.2, k: .56, dunk: .2, three: .5, reb: .12 },
  { name: 'EASY', react: .70, steal: .06, shove: .002, block: .09, err: .25, think: 1.8, turbo: .06, lob: .02, gap: 2.8, k: .67, dunk: .45, three: .7, reb: .28 },
  { name: 'NORMAL', react: .46, steal: .20, shove: .012, block: .24, err: .16, think: 1.25, turbo: .3, lob: .09, gap: 2.2, k: .81, dunk: .8, three: .9, reb: .5 },
  { name: 'HARD', react: .24, steal: .60, shove: .06, block: .6, err: .085, think: .75, turbo: .65, lob: .28, gap: 1.55, k: .95, dunk: 1, three: 1, reb: .85 },
]
const hyp = Math.hypot, R = Math.random, gauss = () => (R() + R() + R() - 1.5) / .75
// people without human opponents get a partner who plays one level better, so a beginner is not left alone
export const levelsFor = (who, teams, level) => { const h = [0, 1].map(t => who.some((w, i) => w && teams[i] === t)); return who.map((w, i) => h[teams[i]] && !h[1 - teams[i]] ? Math.min(LEVELS.length - 1, level + 1) : level) }
export const newMind = () => ({ plan: '', next: 0, tx: 0, tz: 0, hold: 0, rel: 0, a: false, b: false, t: false, tap: 0, wait: 0, side: R() < .5 ? -1 : 1, jump: 0, seen: 0, lag: 0 })
const go = (p, x, z, stop = .25) => { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz); return d < stop ? { x: 0, z: 0 } : { x: dx / d * Math.min(1, d / .6), z: dz / d * Math.min(1, d / .6) } }
const openness = (S, p) => { let m = 9; for (const o of S.P) if (o.team !== p.team && o.st !== 'down') m = Math.min(m, hyp(o.x - p.x, o.z - p.z)); return m }

export function think(S, p, M, level, dt) {
  const L = LEVELS[level] || LEVELS[1], c = ROSTER[p.c], B = S.B, h = holder(S), d = dirOf(p.team), rx = d * C.rimX, out = { x: 0, z: 0, a: false, b: false, t: false }; M.next -= dt; M.wait -= dt; M.jump -= dt
  if (S.phase === 'over' || S.phase === 'intro') return out
  const mates = S.P.filter(q => q.team === p.team && q !== p), foes = S.P.filter(q => q.team !== p.team)
  const tap = k => { M[k] = !M[k]; return M[k] }
  if (p.st === 'shoot') { out.a = p.d?.up !== false && p.t < M.rel; return out }
  if (p.st !== 'free') return out
  const mine = h === p
  if (mine) {
    const dist = rimDist(p), open = openness(S, p), mate = mates.slice().sort((a, b) => openness(S, b) - openness(S, a))[0]
    if (M.next <= 0 || !['drive', 'three', 'pass', 'lob'].includes(M.plan)) {
      M.next = L.think * (.7 + R() * .8); const r = R(), deep = c.shoot * .55 * L.three; M.pull = R() < L.dunk ? 0 : .3 + R() * 1.1; M.side = R() < .5 ? -1 : 1
      M.plan = isLit(p) ? 'drive' : r < deep * (dist > 4 ? 1 : .3) ? 'three' : 'drive'; if (M.plan === 'three') { const a = (R() - .5) * 2.3; M.tx = rx - d * Math.cos(a) * (C.three + .35); M.tz = Math.max(-5.3, Math.min(5.3, Math.sin(a) * (C.three + .35))) }
      if (mate && open < 1.7 && openness(S, mate) > 2 && R() < .55) M.plan = 'pass'
      if (mate && R() < L.lob && rimDist(mate) < 5.6 && rimDist(mate) > 1.2 && openness(S, mate) > 1.2) M.plan = 'lob'
    }
    const call = mates.find(q => q.call); if (call && M.wait <= 0) { M.plan = call.call === 2 && rimDist(call) < 6.4 ? 'lob' : 'pass' }
    if (M.plan === 'pass' && mate) { if (M.wait <= 0) { M.wait = .35; const q = call || mate, g = go(p, q.x, q.z); return { ...out, x: g.x, z: g.z, b: true } } return out }
    if (M.plan === 'lob' && mate) { const q = call || mate, g = go(p, q.x, q.z); if (p.turbo && M.wait <= 0) { M.wait = .4; M.plan = ''; return { ...g, a: false, b: true, t: true } } return { ...g, a: false, b: false, t: true } }
    const shoot = () => { if (M.wait > 0) return out; M.wait = .3; const w = perfectAt(dist); M.rel = (w[0] + w[1]) / 2 + gauss() * L.err * (1.25 - c.shoot * .4); return { ...out, a: true } }
    if (isLit(p) && dist < 6.6 && p.x * d < C.rimX - .3) return shoot()
    if (B.fuse < 2.2) return shoot()
    if (M.plan === 'three') { if (hyp(M.tx - p.x, M.tz - p.z) < .5 || (dist > C.three && dist < C.three + 1.3 && open > 1.6)) { if (open > 1.1 || B.fuse < 5) return shoot(); M.plan = 'drive' } const g = go(p, M.tx, M.tz); return { ...out, ...g, t: R() < L.turbo * .3 } }
    if (M.pull && !isLit(p) && dist < dunkRange(p) + M.pull && dist > dunkRange(p) + .1 && p.x * d < C.rimX - .5) return shoot()
    if (dist < dunkRange(p) * (.70 + .22 * L.k) && p.x * d < C.rimX - .2) return shoot()
    // drive: head for the rim, bend around whoever stands in the way
    let g = go(p, rx - d * .5, 0); for (const o of foes) if (o.st !== 'down') { const dx = o.x - p.x, dz = o.z - p.z, dd = hyp(dx, dz), fr = (dx * g.x + dz * g.z) / (dd || 1); if (dd < 2.4 && fr > .35) { const s = dz * g.x - dx * g.z > 0 ? -1 : 1, k = (2.4 - dd) * .75; g = { x: g.x - g.z * s * k * -1 * -1, z: g.z + g.x * s * k }; const l = hyp(g.x, g.z) || 1; g.x /= l; g.z /= l } }
    if (Math.abs(p.z) > 5.4) g.z = -Math.sign(p.z) * .6
    return { ...out, x: g.x * L.k, z: g.z * L.k, t: p.sta > .25 && (M.t = R() < .03 ? R() < L.turbo : M.t) }
  }
  if (B.st === 'pass' && S.P[B.pass?.to] === p) return out
  if (h && h.team === p.team) {        // off the ball: give space, cut now and then
    if (M.next <= 0) { M.next = 1.2 + R() * 1.6; const cut = R() < .38; if (cut) { M.tx = rx - d * (1.6 + R() * 1.6); M.tz = (R() - .5) * 2.4 } else { const a = (.55 + R() * .75) * (h.z > 0 ? -1 : 1); M.tx = rx - d * Math.cos(a) * (C.three + .3); M.tz = Math.max(-5.2, Math.min(5.2, Math.sin(a) * (C.three + .3))) } }
    const g = go(p, M.tx, M.tz, .4); return { ...out, x: g.x * L.k, z: g.z * L.k, t: p.sta > .6 && L.turbo > .4 && hyp(M.tx - p.x, M.tz - p.z) > 4 }
  }
  if (h || (B.st === 'pass' && S.P[B.pass.to].team !== p.team) || S.phase === 'scored') {          // defence
    const team = foes.slice().sort((a, b) => a.i - b.i), us = S.P.filter(q => q.team === p.team).sort((a, b) => a.i - b.i); let man = team[us.indexOf(p) % team.length]
    if (S.phase === 'scored' && S.recv === p.team) { const k = us.indexOf(p); const g = go(p, k ? -d * 2 : -d * 7.5, k ? (k === 1 ? -3 : 3) : -1.5, .6); return { ...out, ...g } }
    if (S.phase === 'scored') { const k = us.indexOf(p); const g = go(p, -d * 5.2, k ? (k === 1 ? -2.4 : 2.4) : .6, .6); return { ...out, ...g } }
    if (h && rimDist(h) < 3 && rimDist(man) > 4.5) man = h                                            // help near the rim
    const mr = -d * C.rimX, dx = mr - man.x, dz = -man.z, dd = hyp(dx, dz) || 1, gap = man === h ? Math.min(L.gap, dd * .45) : Math.min(2.2, dd * .4), g = go(p, man.x + dx / dd * gap, man.z + dz / dd * gap, .2), near = h ? hyp(h.x - p.x, h.z - p.z) : 9
    if (h) { const rising = (h.st === 'shoot' && !h.d?.done && h.t > L.react * .55) || (['dunk', 'oop'].includes(h.st) && h.t > L.react * .5), id = h.i * 1000 + Math.round((S.tick / 60 - h.t) * 4); if (rising && near < 2.1 && M.seen !== id) { M.seen = id; if (R() < L.block) return { ...g, a: true, b: false, t: false } }
      if (near < 1.5 && M.wait <= 0 && B.safe <= 0 && h.st === 'free') { if (R() < L.steal * dt) { M.wait = 1.2 + R(); return { ...go(p, h.x, h.z, 0), a: false, b: true, t: false } } if (R() < L.shove * dt && p.sta > .6 && h.imm <= 0) { M.wait = 3 + R() * 2; return { ...go(p, h.x, h.z, 0), a: false, b: true, t: true } } } }
    return { ...out, x: g.x * L.k, z: g.z * L.k, t: p.sta > .4 && L.turbo > .4 && hyp(man.x - p.x, man.z - p.z) > 3.5 }
  }
  // loose ball or a shot in the air
  const sh = B.shot, lx = sh ? Math.sign(B.vx || 1) * (C.rimX - 1.1) : B.x + B.vx * .25, lz = sh ? (M.side * .9) : B.z + B.vz * .25, first = !mates.some(q => q.st === 'free' && hyp(q.x - B.x, q.z - B.z) < hyp(p.x - B.x, p.z - B.z) - .3)
  const g = first || sh ? go(p, lx, lz, .15) : go(p, B.x - d * 3, p.z, .5), nb = hyp(B.x - p.x, B.z - p.z)
  if (nb < 1.0 && B.y > p.h * 1.15 && B.y < p.h * 1.22 + 1.6 && B.vy < 1 && M.jump <= 0) { M.jump = .9; if (R() < L.reb) return { ...g, a: true, b: false, t: false } }
  return { ...out, x: g.x * L.k, z: g.z * L.k, t: first && p.sta > .3 && L.turbo > .2 && nb > 2 }
}
