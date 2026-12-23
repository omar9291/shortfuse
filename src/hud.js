// What you read during a match: score, burning fuse, cards, tags over heads, words that pop out of the action.
import { ROSTER } from './roster.js'
import { C, dirOf, dunkRange, rimDist } from './sim.js'
import { FAM } from './fx.js'
const $ = s => document.querySelector(s), el = (t, c, p) => { const e = document.createElement(t); if (c) e.className = c; p?.append(e); return e }, clamp = (v, a, b) => v < a ? a : v > b ? b : v
const set = (e, k, v) => { if (e['_' + k] !== v) { e['_' + k] = v; return true } return false }
const txt = (e, v) => { if (set(e, 't', v)) e.textContent = v }
const CALLS = { three: ['FROM DOWNTOWN', 'LONG FUSE!', 'THREE!'], sup: ['KABOOM!', 'FULL CHARGE!', 'DUCK!'], oop: ['ALLEY-OOP!'], poster: ['POSTERIZED!'], dunk: ['SLAM!', 'BOOM!', 'STUFFED!'] }
export function makeHud(V, input) {
  const hud = $('#hud'), tags = $('#tags'), pops = $('#pops'), call = $('#call'), fz = $('#fz'), sr = $('#sr'), sb = $('#sb'), ck = $('#ck'), mid = $('.bug .mid'), cr = $('#cards .r'), cb = $('#cards .b'), tip = el('div', '', hud); tip.id = 'tip'; tip.style.opacity = 0
  const fi = el('i', '', fz), fb = el('b', '', fz), pool = Array.from({ length: 12 }, () => ({ e: el('div', 'pp', pops), t: 9, T: 1 })), pt = {}; let cards = [], tg = [], meta = null, cd = 0, pick = 0, count = ''
  const H = { local: [], tips: true }
  H.setup = (S, m) => { meta = m; cr.textContent = cb.textContent = tags.textContent = call.textContent = ''; for (const q of [cr, cb]) q.classList.toggle('n3', S.P.length > 4); cards = S.P.map((p, i) => { const e = el('div', 'card', p.team ? cb : cr), im = el('img', '', e); im.src = m.pics[p.c][p.team]; im.alt = ''; const x = el('div', 'tx', e), n = el('b', '', x); n.textContent = S.P.length > 4 && innerHeight < 461 ? p.name.replace(/^(EL|BIG) | (NINE|VOLT|INK)$/, '') : p.name; if (p.name.length > 9) n.className = 'lng'; const b = el('div', 'bm', x), f = el('i', '', b); if (m.human[i]) { const t = el('span', 'tg', e); t.textContent = m.tags[i] } return { e, f } })
    tg = S.P.map((p, i) => { if (!m.human[i]) return null; const t = el('div', 'tag ' + (p.team ? 'b' : 'r'), tags); t.textContent = m.names[i] || m.tags[i]; return t }); for (const p of pool) { p.t = 9; p.e.style.opacity = 0 } count = ''; hud.hidden = false; tip.style.opacity = 0; tk = ''; H.begin?.() }
  H.hide = () => { hud.hidden = true }
  // emoteui.js hangs its bubbles in here: begin and after are called with every new match and every frame, tagW is the width of a name
  H.tagW = i => tg[i]?._wd || 0
  H.pop = (s, x, y, z, c = '#fff1d6', T = 1) => { const p = pool.reduce((a, b) => b.t / b.T > a.t / a.T ? b : a); Object.assign(p, { t: 0, T, x, y, z }); p.e.textContent = s; p.e.style.setProperty('--c', c) }
  H.call = (s, sub = '', c = '#fff1d6', T = 1.5) => { call.textContent = ''; const d = el('div', '', call); d.textContent = s; d.style.setProperty('--c', c); d.style.setProperty('--T', T + 's'); if (sub) el('small', '', d).textContent = sub; cd = T }
  const who = (S, i) => S.P[i].name
  H.event = (e, S) => { const p = S.P[e.p], col = p ? ['#ff8a6b', '#8fc4ff'][p.team] : '#fff1d6'
    switch (e.k) {
      case 'score': { const s = p.team ? sb : sr; txt(s, S.score[p.team]); s.classList.remove('hit'); void s.offsetWidth; s.classList.add('hit'); const f = FAM[ROSTER[p.c].fx].light, k = e.sup ? 'sup' : e.poster >= 0 ? 'poster' : e.kind === 'oop' ? 'oop' : e.kind === 'three' ? 'three' : e.kind === 'dunk' ? 'dunk' : ''; H.pop('+' + e.pts, e.x - dirOf(e.team) * 1.3, 4.1, 0, '#ffd45a', 1.4); if (k) { const a = CALLS[k]; H.call(a[pick++ % a.length], who(S, e.p) + (e.as >= 0 ? ', set up by ' + who(S, e.as) : k === 'three' ? ' from ' + (e.dist || 6).toFixed(0) + ' metres' : ''), f, e.sup ? 2 : 1.35) } break }
      case 'fuse': H.call('TOO SLOW!', 'The ball blew up on ' + who(S, e.p), '#ff9a4a', 1.7); break
      case 'shot': if (meta.human[e.p]) H.pop(e.perfect ? 'PERFECT' : e.q < 0 ? 'QUICK SHOT' : e.q > .7 ? 'GOOD' : e.early ? 'EARLY' : p.d?.held > .5 ? 'LATE' : 'EARLY', p.x, p.y + p.h + .65, p.z, e.perfect ? '#7dffa8' : '#fff1d6', .8); break
      case 'steal': H.pop(e.pass ? 'PICKED OFF' : 'STOLEN', e.x, 2.3, e.z, col, 1); break
      case 'block': H.pop(e.big ? 'DENIED!' : 'BLOCKED', e.x, e.y + .6, e.z, col, 1.1); break
      case 'shove': H.pop('SHOVED', e.x, 2.1, e.z, col, .9); break
      case 'thud': H.pop(ROSTER[S.P[e.on].c].id === 'brrr' ? 'NOPE' : 'SAFE', e.x, 2.7, e.z, '#cfe6ff', .9); break
      case 'sting': H.pop('OUCH', p.x, 2.2, p.z, '#d8ff9a', 1); break
      case 'lit': H.pop('FULL CHARGE', p.x, p.h + .9, p.z, '#ffcf4a', 1.2); break
      case 'dud': H.pop('DUD', e.x, 1.2, e.z, '#fff1d6', 1); break
      case 'buzzer': H.call('BUZZER!', '', '#ffcf4a', 1.2); break
      case 'sudden': H.call('SUDDEN DEATH', 'Next basket wins', '#ff8a6b', 2.2); break
      case 'go': H.call('LIGHT IT!', '', '#ffcf4a', .9); break
      case 'over': H.call(['RED', 'BLUE'][e.winner] + ' WINS', S.score[e.winner] + ' to ' + S.score[1 - e.winner], ['#ff8a6b', '#8fc4ff'][e.winner], 4.2); break
    } }
  // one line of help for a lone player, about what is possible right now
  let tk = '', tT = 0, tS = 0; const key = (s, k) => { const b = el('kbd', '', s); b.textContent = k }
  function tips(S, dt) { const i = H.local.length === 1 && H.tips ? H.local[0] : -1; let k = ''; if (i >= 0 && S.phase === 'play') { const p = S.P[i], B = S.B, mine = B.st === 'held' && B.by === i, mate = S.P.some(q => q !== p && q.team === p.team); if (mine) k = p.boom >= 1 ? 'lit' : B.fuse < 4 ? 'hurry' : rimDist(p) < dunkRange(p) ? 'dunk' : p.st === 'shoot' ? 'hold' : mate && Math.floor(S.tick / 420) % 2 ? 'pass' : 'shoot'; else if (B.st === 'held' && S.P[B.by].team !== p.team) k = Math.floor(S.tick / 360) % 2 ? 'shove' : 'steal'; else if (B.st === 'held') k = 'call' }
    tS += dt; if (k !== tk && (tS > .9 || !k || k === 'dunk' || k === 'hold')) { tk = k; tS = 0; tip.style.opacity = k ? 1 : 0; if (k) { const s = input.show(H.dev || input.last); tip.textContent = ''; const T = { lit: ['Full charge.', s.a, 'near the hoop goes KABOOM'], hurry: ['The fuse is short. Shoot with', s.a], dunk: [s.a, 'dunks from here'], hold: ['Let go in the green'], shoot: ['Hold', s.a, 'and let go in the green'], pass: [s.b, 'passes. With', s.t, 'it becomes an alley-oop'], steal: [s.b, 'steals.', s.a, 'jumps to block'], shove: [s.t, '+', s.b, 'shoves them over'], call: [s.a, 'calls for the ball'] }[k]; for (const w of T) if (w === s.a || w === s.b || w === s.t) key(tip, w); else el('span', '', tip).textContent = w } } }
  H.frame = (S, dt) => {
    txt(sr, S.score[0]); txt(sb, S.score[1]); const m = Math.max(0, Math.ceil(S.clock)); txt(ck, S.sudden ? 'NEXT' : S.clock < 10 && S.phase !== 'intro' ? Math.max(0, S.clock).toFixed(1) : (m / 60 | 0) + ':' + String(m % 60).padStart(2, '0')); const hot = S.sudden || S.clock < 10; if (set(mid, 'h', hot)) mid.classList.toggle('hot', hot)
    const B = S.B, live = S.phase === 'play' && B.team >= 0 && B.st !== 'dead', f = clamp(B.fuse / C.fuse, 0, 1); if (set(fz, 'o', live)) fz.style.opacity = live ? 1 : 0; if (live) { const w = (f * 100).toFixed(1); if (set(fi, 'w', w)) fi.style.width = w + '%'; txt(fb, B.fuse < 5 ? String(Math.ceil(B.fuse)) : '') }
    S.P.forEach((p, i) => { const c = cards[i]; if (!c) return; const b = p.boom.toFixed(2); if (set(c.f, 'b', b)) c.f.style.transform = `scaleX(${b})`; const l = p.boom >= 1; if (set(c.e, 'l', l)) c.e.classList.toggle('lit', l)
      const t = tg[i]; if (!t) return; const g = V.rigs[i]?.pp || p; V.project(g.x, g.y + p.h + .42, g.z, pt); const w = t._wd ||= t.offsetWidth || 40, x = clamp(pt.x, w / 2 + 6, V.w - w / 2 - 6), y = clamp(pt.y, 80, V.h - 40); t.style.transform = `translate(${(x - w / 2).toFixed(1)}px,${(y - 24).toFixed(1)}px)`; t.style.opacity = V.cineNow() || !pt.ok ? 0 : 1; const dk = p.st === 'free' && B.st === 'held' && B.by === i && S.phase === 'play' && rimDist(p) < (p.boom >= 1 ? 7.2 : dunkRange(p)) && p.x * dirOf(p.team) < C.rimX - .1; if (set(t, 'd', dk)) { t.classList.toggle('dk', dk); t.textContent = dk ? p.boom >= 1 ? 'KABOOM' : 'DUNK' : meta.names[i] || meta.tags[i]; t._wd = 0 } })
    for (const p of pool) { if (p.t >= p.T) { if (p.on) { p.on = false; p.e.style.opacity = 0 } continue } p.t += dt; p.on = true; const k = p.t / p.T; V.project(p.x, p.y + k * .7, p.z, pt); const s = k < .12 ? .6 + k / .12 * .55 : 1.15 - Math.min(1, (k - .12) / .15) * .15; p.e.style.transform = `translate(${pt.x.toFixed(1)}px,${pt.y.toFixed(1)}px) translate(-50%,-50%) scale(${s.toFixed(3)})`; p.e.style.opacity = pt.ok ? k > .75 ? (1 - k) * 4 : 1 : 0 }
    if (cd > 0) { cd -= dt; if (cd <= 0) call.textContent = '' }
    if (S.phase === 'intro') { const n = S.pt < .35 ? '' : String(Math.max(1, Math.ceil(3.2 - S.pt - .02))); if (n !== count && n && n <= '3') { count = n; H.call(n, '', '#fff1d6', .95); H.onCount?.(+n) } }
    tips(S, dt); H.after?.(S, dt) }
  return H
}
