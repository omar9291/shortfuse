// Glue: screens, the match loop, who controls whom, and the network roles. The host computer runs the rules, guests and phones send buttons.
import { makeView } from './view.js'
import { makeGame, step, DT, pack, unpack, C } from './sim.js'
import { think, newMind, levelsFor } from './bots.js'
import { makeAuto, STEPS } from './autoq.js'
import { ROSTER } from './roster.js'
import { makeInput } from './input.js'
import { makeAudio } from './audio.js'
import { makeHud } from './hud.js'
import { makeUI, awards } from './ui.js'
import { makeLobby } from './lobby.js'
import { makeNet, newCode, cleanCode } from './net.js'
const $ = s => document.querySelector(s), clamp = (v, a, b) => v < a ? a : v > b ? b : v, R = Math.random, now = () => performance.now(), Q = new URLSearchParams(location.search)
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('shortfuse.' + k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem('shortfuse.' + k, JSON.stringify(v)) } catch { } } }
const touch = matchMedia('(pointer:coarse)').matches && navigator.maxTouchPoints > 0; document.body.classList.toggle('tch', touch)
const autoQ = makeAuto(touch ? 1 : 0); const opt = { music: 1, sound: 1, q: -1, reduce: matchMedia('(prefers-reduced-motion:reduce)').matches, cine: true, tips: true, ...store.get('opt', {}) }
const A = { mode: 'load', S: null, L: makeLobby(store.get('rules', {})), m: 0, acc: 0, paused: false, guest: false, my: '', code: '', net: null, rin: new Map(), info: new Map(), cfg: null, minds: [], buf: [], evq: [], pt: 0, games: store.get('games', 0) }
const loadBar = $('#load i'), fail = e => { console.error(e); $('#load').classList.remove('off'); $('#load p').textContent = 'The game did not start: ' + (e?.message || e) + '. Reload the page. If it stays like this, try a current Chrome, Edge, Safari or Firefox.' }
let V, au, input, hud, U, pics

// ------------------------------------------------------------------ people
const isL = w => A.guest ? !!w?.startsWith('r:' + A.my + ':') : !!w?.startsWith('l:'), devOf = w => w?.split(':').pop(), whoOf = d => A.guest ? `r:${A.my}:${d}` : 'l:' + d, mine = () => A.L.seats.filter(s => isL(s.who)).map(s => devOf(s.who)), readDev = d => mine().length === 1 ? input.any() : input.read(d)
const others = (m, fast) => A.net?.role === 'host' && A.net.send(0, m, fast)
function joinDev(d) { if (A.L.of(whoOf(d))) return; if (A.guest) return A.net.send(0, { k: 'join', d }); if (!A.L.join('l:' + d)) { U.toast('Every seat is taken. Raise the team size under Rules.'); au.ui('no'); return } au.ui('join'); lobbyChanged() }
function lobbyAct(w, a) { if (A.guest) return A.net.send(0, { k: 'act', d: devOf(w), a }); lobbyRes(A.L.act(w, a), w) }
function lobbyRes(r, w) { if (r === 'leave') { A.L.leave(w); au.ui('back') } else if (r === 'start') return startMatch(); else if (r === 'no') { if (isL(w)) au.ui('no') } else if (r === 'char' || r === 'team') { if (isL(w)) au.ui('move') } else if (r === 'unready') au.ui('back'); lobbyChanged() }
let seen = []
function lobbyChanged() { if (!A.guest) { others({ k: 'lobby', st: A.L.state(), mode: A.mode }); store.set('rules', A.L.opts) } drawLobby() }
function drawLobby() {
  if (A.mode !== 'lobby') return; const L = A.L, hum = L.seats.filter(s => s.who).length, all = hum && L.seats.every(s => !s.who || s.ready), me = mine(), s0 = input.show(me[0] || input.last), free = hum < L.seats.length
  const joinK = me.includes('k1') ? 'Press [.] to join as a second player on this keyboard.' : 'Press [SPACE] to join.'
  const chg = touch ? 'Arrows change the character, the team name changes the side.' : 'Left and right change the character, up and down change the side.'
  const text = !me.length ? A.guest ? 'Press [SPACE] to take a seat.' : touch ? 'Tap a seat to join.' : 'Press [SPACE] or [.] to take a seat.' : all ? A.guest ? 'Everybody is ready. The host starts the match.' : `Everybody is ready. ${touch ? 'Tap START' : 'Press [' + s0.a + '] again'} to begin.` : hum - L.seats.filter(s => s.ready).length > 1 ? chg : free && !touch ? joinK + ' Up and down change the side.' : chg
  U.drawLobby(L, { mine: isL, devOf, guest: A.guest, code: A.code, text, humans: hum, arrow: (i, d) => { const s = L.seats[i]; if (isL(s.who)) lobbyAct(s.who, d < 0 ? 'left' : 'right'); else if (!s.who && !A.guest) { L.botChar(i, d); lobbyChanged() } }, side: i => { const s = L.seats[i]; if (isL(s.who)) lobbyAct(s.who, 'up') }, press: i => { const s = L.seats[i]; if (isL(s.who)) lobbyAct(s.who, s.ready ? 'b' : 'a'); else if (!s.who && !mine().length) joinDev(touch ? 'touch' : 'k1') } })
  L.seats.forEach((s, i) => { const o = seen[i]; if (o && (o.c !== s.c || o.team !== s.team) && s.who) setTimeout(() => V.lineAct(i, 'pick', 1.1), 60); if (o && s.ready && !o.ready) { au.ui('ready'); au.ui('pick', s.c); setTimeout(() => V.lineAct(i, 'sig', 3), 30) } if (o && s.who && !o.who && !isL(s.who)) au.ui('join') }); seen = L.seats.map(s => ({ ...s }))
  V.setLine(L.seats.map((s, i) => { const p = lineRef[i] ||= { k: i, x: 0, z: .4 }; p.c = s.c; p.team = s.team; p.a = 0; p.loop = null; return p }))
}
const lineRef = []

// ------------------------------------------------------------------ screens
function setMode(m) { A.mode = m; document.body.toggleAttribute('data-play', m === 'match'); $('#touch').hidden = !(m === 'match' && mine().includes('touch')) }
let lookY = 1.3
function lobbyCam(cp, look) { const xs = U.seatX(), n = xs.length || 4, asp = V.w / V.h, port = asp < 1, mg = n < 3 ? .27 : n < 5 ? .165 : .14, wide = n * (port ? 1.72 : 1.5), fit = wide / (2 * Math.tan(16 * Math.PI / 180) * asp), D = clamp(fit, 9.6, 10.4); if (cp.z !== D) { cp.set(0, 2.25, D) } V.camFov = fit > D ? 2 * Math.atan(wide / (2 * D * asp)) * 180 / Math.PI : 32; const top = xs.length ? Math.min(...xs.map(q => q.top)) : V.h * .6, py = V.project(0, 0, .4).y, want = top - V.h * .034; lookY = clamp(lookY + clamp((want - py) / V.h, -.2, .2) * 3.2, -3, 4); look.set(0, lookY, 0); xs.forEach((q, i) => { if (lineRef[i]) lineRef[i].x = V.floorX(port ? V.w * (mg + (1 - 2 * mg) * (n > 1 ? i / (n - 1) : .5)) : q.x, .4) }) }
function goTitle() { closeRoom(); A.paused = false; setMode('title'); hud.hide(); V.setLine(null); U.title({ play: () => goLobby(true), join: () => joinPanel(), help: () => U.help(input.last), settings }); au.music.mode('menu', true); attract() }
async function attract() { const c = [0, 1, 2, 3, 4, 5].sort(() => R() - .5).slice(0, 4), S = makeGame({ chars: c, teams: [0, 0, 1, 1], minutes: 2, seed: R() * 1e9 | 0 }); S.pt = 2.6; await V.load(S, [false, false, false, false]); if (A.mode !== 'title') { if (V.S === S) V.clear(); return } A.S = S; A.acc = 0; A.cfg = { level: 1 }; A.minds = c.map(newMind); A.lv = [1, 1, 1, 1]; let t = R() * 50; const f = [0, 0]; V.camFov = 32; V.camera = (cp, look, dt) => { t += dt; const k = V.w < V.h ? 0 : 1; f[0] += ((S.B.x || 0) - f[0]) * Math.min(1, dt * 1.4); cp.set(Math.sin(t * .10) * 5 + f[0] * .35, 4.4 + Math.sin(t * .13) * .9, 15 + Math.cos(t * .09) * 1.6 + (1 - k) * 8); look.set(f[0] * .55 - 3.4 * k, 1.9 - (1 - k) * 3, 0) }; V.camFov = 32 }
function settings(back) { U.settings(opt, (k, v) => { opt[k] = v; store.set('opt', opt); applyOpt() }, typeof back === 'function' ? back : null) }
function applyOpt() { au.setVol(opt.music, opt.sound); V.reduce = opt.reduce; V.cineOn = opt.cine; hud.tips = opt.tips; if (opt.q < 0) setStep(); else { V.scale = 1; V.resize(innerWidth, innerHeight, opt.q) } }
function goLobby(first) {
  setMode('lobby'); A.S = null; V.clear(); hud.hide(); V.camera = lobbyCam; seen = []; au.music.mode('menu', true); if (!A.guest) A.L.unready()
  U.lobby({ guest: A.guest, rules: () => U.rules(A.L, setRule), invite, back: () => leaveLobby(), start: () => { for (const s of A.L.seats) if (s.who) s.ready = true; startMatch() } })
  if (first && !A.guest && !mine().length) A.L.join('l:' + (touch ? 'touch' : input.last[0] === 'g' && !U.mouse ? input.last : 'k1')); lobbyChanged() }
function leaveLobby() { for (const s of [...A.L.seats]) if (s.who) A.L.leave(s.who); goTitle() }
function setRule(k, v) { const out = A.L.set(k, v); if (out.length) U.toast('Somebody lost a seat. The team size is too small for everyone.'); for (const w of out) if (w.startsWith('r:')) A.net?.send(w.split(':')[1], { k: 'full' }); lobbyChanged() }
function joinPanel(code = '', auto = false) { U.join({ clean: cleanCode, code, auto, go: joinRoom, back: null }) }

// ------------------------------------------------------------------ a match
async function startMatch() { if (A.guest || A.mode === 'match' || A.busy) return; A.m++; const cfg = A.L.cfg(R() * 4e9 >>> 0); others({ k: 'start', m: A.m, cfg }); await begin(cfg) }
async function begin(cfg) {
  A.busy = true; A.cfg = cfg; const S = makeGame(cfg), loc = cfg.who.map(isL), shown = cfg.who.map((w, i) => loc[i] || !A.guest && !!w?.endsWith(':pad')); setMode('match'); U.show('', null); V.setLine(null); V.camera = introCam; A.S = null; A.paused = false; A.acc = 0; A.buf = []; A.evq = []; A.pt = 0; A.rin.clear(); lead.length = 0
  try { await V.load(S, shown) } finally { A.busy = false } V.resetCam(); A.S = S; A.minds = cfg.chars.map(newMind); A.lv = levelsFor(cfg.who, cfg.teams, cfg.level); hud.local = loc.map((l, i) => l ? i : -1).filter(i => i >= 0); hud.dev = mine()[0]; hud.tips = opt.tips && A.games < 4; hud.setup(S, { pics, human: cfg.who.map(w => !!w), names: cfg.who.map((w, i) => w ? cfg.names[i] : ''), tags: cfg.tags }); A.res = 0; A.stats = null; au.music.mode('match', true); introT = 0; A.games++; store.set('games', A.games) }
let introT = 0
function introCam(cp, look, dt) { introT += dt; const S = A.S, u = clamp(introT / 2.9, 0, 1), k = 1 - Math.pow(1 - u, 3), a = (1 - k) * 1.05; cp.set(Math.sin(a) * 15.5, 2.1 + k * 5.1, Math.cos(a) * 15 + k * .4); look.set((1 - k) * 1.4, 2.6 - k * .9, 0); if (S && S.phase !== 'intro' || u >= 1) V.camera = null }
function onEvent(e, S, loud = true) {
  V.event(e, S); if (!loud) return; au.event(e, S, hud.local); hud.event(e, S)
  const hit = (i, ms, k) => { const w = A.cfg.who[i]; if (!w) return; if (isL(w)) { const d = devOf(w); if (d[0] === 'g') input.buzz(d, ms, k); else if (d === 'touch' && k > .4) navigator.vibrate?.(ms) } else if (!A.guest && w.endsWith(':pad')) A.net?.send(w.split(':')[1], { k: 'bz', ms }) }
  if (e.k === 'score') { hit(e.p, e.sup ? 420 : 200, 1); if (e.poster >= 0) hit(e.poster, 250, 1) } else if (e.k === 'fuse') hit(e.p, 500, 1); else if (e.k === 'shove' || e.k === 'block' || e.k === 'steal') { hit(e.on, 160, .9); hit(e.p, 70, .5) } else if (e.k === 'grab') hit(e.p, 35, .3); else if (e.k === 'lit') hit(e.p, 120, .6); else if (e.k === 'sudden') au.music.mode('final', true)
}
const none = { x: 0, z: 0, a: false, b: false, t: false }
function hostStep(dt) {
  const S = A.S, live = A.mode === 'match', k = A.paused ? 0 : V.timeScale(dt), G = dt * k; A.acc += G; let n = 0
  if (A.acc >= DT) { const loc = {}; for (const w of A.cfg.who || []) if (isL(w)) loc[w] = readDev(devOf(w)); const t = now()
    while (A.acc >= DT && n++ < 6) { A.acc -= DT; for (const p of S.P) { p.px = p.x; p.py = p.y; p.pz = p.z; p.pr = p.a } const B = S.B; B.px = B.x; B.py = B.y; B.pz = B.z; S.ev.length = 0
      step(S, S.P.map((p, i) => { const w = A.cfg.who?.[i]; if (!w) return think(S, p, A.minds[i], A.lv[i], DT); if (loc[w]) return loc[w]; const q = A.rin.get(w); return q ? t - q.at < 1200 ? q.i : none : A.info.has(w.split(':')[1]) ? none : think(S, p, A.minds[i], A.lv[i], DT) }))
      for (const e of S.ev) onEvent(e, S, live); if (live && A.net?.count) { if (S.ev.length) others({ k: 'e', m: A.m, t: S.tick, ev: S.ev }); if (S.tick % 2 === 0) others({ k: 's', m: A.m, s: pack(S) }, true); if (S.tick % 12 === 0) padHud(S) } } if (n > 6) A.acc = 0 }
  V.frame(S, G, dt, clamp(A.acc / DT, 0, 1)); return G }
function padHud(S) { for (const [i, w] of A.cfg.who.entries()) if (w?.endsWith(':pad')) { const p = S.P[i]; A.net.send(w.split(':')[1], { k: 'h', s: S.score, c: Math.ceil(S.clock), b: +p.boom.toFixed(2), has: S.B.st === 'held' && S.B.by === i ? 1 : 0, f: Math.ceil(S.B.fuse) }, true) } }
// a guest shows the match a moment in the past between two pictures from the host, and lets its own player lean ahead so the stick feels direct
const lead = []; let heldT = -1
function guestStep(dt) {
  const S = A.S, b = A.buf, G = dt * V.timeScale(dt); if (b.length) { const l = b[b.length - 1], want = l.k - 4 + Math.min(4, (now() - l.at) * .06); if (Math.abs(want - A.pt) > 40) A.pt = want; else A.pt = Math.min(l.k, A.pt + dt * 60 + (want - A.pt - dt * 60) * .12); while (b.length > 2 && b[1].k <= A.pt) b.shift()
    const a = b[0], c = b[1] || a, u = c === a ? 0 : clamp((A.pt - a.k) / (c.k - a.k), 0, 1), mix = (p, q) => p + (q - p) * u; unpack(S, a); if (c !== a) { const B = S.B; if (Math.hypot(c.b[1] - a.b[1], c.b[3] - a.b[3]) < 2) { B.x = mix(a.b[1], c.b[1]); B.y = mix(a.b[2], c.b[2]); B.z = mix(a.b[3], c.b[3]) } S.P.forEach((p, i) => { const f = a.p[i], g = c.p[i]; if (Math.hypot(g[0] - f[0], g[2] - f[2]) > 2) return; p.x = mix(f[0], g[0]); p.y = mix(f[1], g[1]); p.z = mix(f[2], g[2]); let d = g[3] - f[3]; d -= Math.round(d / 6.28318) * 6.28318; p.a = f[3] + d * u; if (f[4] === g[4]) p.t = mix(f[5], g[5]); p.sta = mix(f[8], g[8]) }) }
    while (A.evq.length && A.evq[0].t <= A.pt + 1) { const q = A.evq.shift(); for (const e of q.ev) onEvent(e, S) } }
  for (const i of hud.local) { const p = S.P[i], I = readDev(devOf(A.cfg.who[i])), q = lead[i] ||= { x: 0, z: 0, h: -1 }, free = p.st === 'free' && (S.phase === 'play' || S.phase === 'scored'), sp = ROSTER[p.c].speed * (I.t && p.sta > .03 ? 1.36 : 1) * .10, kx = free ? I.x * sp - p.vx * .10 : 0, kz = free ? I.z * sp - p.vz * .10 : 0, k = 1 - Math.exp(-dt * 11); q.x += (kx - q.x) * k; q.z += (kz - q.z) * k; p.x = clamp(p.x + q.x, -C.hx - .5, C.hx + .5); p.z = clamp(p.z + q.z, -C.hz - .25, C.hz + .25); if (I.a) { q.h = q.h < 0 ? 0 : q.h + dt } else q.h = -1; if (p.st === 'shoot' && p.d && !p.d.done && q.h >= 0) p.d.held = q.h }
  for (const p of S.P) { p.px = p.x; p.py = p.y; p.pz = p.z; p.pr = p.a } S.B.px = S.B.x; S.B.py = S.B.y; S.B.pz = S.B.z; V.frame(S, A.paused ? 0 : G, dt, 1); return G }
let sendT = 0; function sendInputs(dt) { sendT += dt; if (sendT < .0155) return; sendT = 0; const l = mine(); if (l.length) A.net.send(0, { k: 'i', m: A.m, i: l.map(d => { const r = readDev(d); return [d, +r.x.toFixed(2), +r.z.toFixed(2), (r.a ? 1 : 0) | (r.b ? 2 : 0) | (r.t ? 4 : 0)] }) }, true) }
function pause(on = true) { if (A.mode !== 'match' || A.S?.phase === 'over' && on) return; if (!A.guest) { A.paused = on; others({ k: 'pause', on }) } if (on) { au.ui('back'); U.pause({ guest: A.guest, help: () => U.help(mine()[0] || input.last, () => pause(true)), settings: () => settings(() => pause(true)), quit: () => { A.paused = false; if (A.guest) { leaveRoom(); return } U.close(true); others({ k: 'end' }); goLobby(false) }, resume: () => { if (!A.guest) { A.paused = false; others({ k: 'pause', on: false }) } } }) } }
function results() {
  const S = A.S, st = A.stats || S.P.map(p => p.s); if (!S) return; const P = S.P.map((p, i) => ({ ...p, s: st[i] })), aw = awards(P), rows = P.map((p, i) => ({ team: p.team, name: (A.cfg.who[i] ? (A.cfg.tags[i] + ' ' + (A.cfg.names[i] ? A.cfg.names[i] + ', ' : '')) : '') + ROSTER[p.c].name, award: aw[i], ...p.s })).sort((a, b) => (b.team === S.winner) - (a.team === S.winner) || b.pts - a.pts); if (!A.guest) others({ k: 'res', m: A.m, st: P.map(p => p.s) })
  setMode('results'); hud.hide(); A.S = null; V.clear(); au.music.mode('menu'); au.cheer(1); const w = P.filter(p => p.team === S.winner), l = P.filter(p => p.team !== S.winner), n = w.length, sp = 2.1
  V.setLine([...w.map((p, i) => ({ k: i, c: p.c, team: p.team, x: (i - (n - 1) / 2) * sp, z: 1.4, a: 0, loop: 'sig' })), ...l.map((p, i) => ({ k: 10 + i, c: p.c, team: p.team, x: (i % 2 ? 1 : -1) * ((n - 1) / 2 * sp + 1.9 + (i >> 1) * 1.6), z: -.9, a: i % 2 ? -.3 : .3, loop: 'sad' }))]); let t = 0, y = 1.1; V.camera = (cp, look, dt) => { t += dt; const wide = n * 2.1 + 4.6, asp = V.w / V.h, D = clamp(wide / (2 * Math.tan(.279) * asp), 9.4, 10.4); V.camFov = Math.max(32, 2 * Math.atan(wide / (2 * D * asp)) * 180 / Math.PI); cp.set(Math.sin(t * .25) * 1.2, 2.0, D); look.set(0, y - (V.w < V.h ? 2.2 : .62), 0) }; V.camFov = 32
  for (let i = 0; i < 9; i++) V.F.after(.2 + i * .7, () => { if (A.mode === 'results') { V.F.confetti((R() - .5) * 11, 6.4, 0, 46, S.winner ? ['#1f6fd0', '#cfeaff', '#ffd84a'] : ['#e2412b', '#ffd9a0', '#ffd84a'], 4); V.F.shell((R() - .5) * 34, -28 - R() * 8, S.winner ? ['#66b8ff', '#ffffff', '#ffd84a'] : ['#ff8a3a', '#ffffff', '#ffd84a'], { y: 11 + R() * 6, size: 1.1 }) } })
  U.results({ guest: A.guest, winner: S.winner, score: S.score, rows, again: () => startMatch(), crew: () => goLobby(false), quit: () => A.guest ? leaveRoom() : (others({ k: 'end' }), leaveLobby()) }) }

// ------------------------------------------------------------------ rooms
const cleanDev = d => /^[a-z0-9]{1,5}$/.test(d) ? d : 'k1'
async function invite() {
  U.invite({ busy: true }); try { if (A.guest) { showInvite(); return } if (!A.net) { const n = makeNet({ onMsg: hostMsg, onLeave: hostLeave, onState: s => U.toast(s, 4000) }); A.net = n; try { A.code = await n.host(newCode()) } catch (e) { n.close(); A.net = null; throw e } } showInvite(); drawLobby() } catch (e) { U.inv?.({ err: e.message }) } }
async function showInvite() { let base = location.origin + location.pathname.replace(/[^/]*$/, ''), warn = ''; if (/^(localhost|127\.|\[::1\])/.test(location.hostname)) { try { const l = await (await fetch('lan.json')).json(); if (l.url) base = l.url; else warn = 'This page runs on this computer only, so phones and friends do not reach it yet. Double-click "Play with phones.command", or put the game online.' } catch { } } U.inv?.({ code: A.code, pad: base + 'pad.html?room=' + A.code, join: base + '?room=' + A.code, warn, lan: /^https?:\/\/(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(base) }) }
function hostMsg(id, m) {
  let I = A.info.get(id); if (m.k === 'hi') { I = { at: now(), pad: !!m.pad, tok: String(m.tok || '').slice(0, 24), name: String(m.name || '').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 10).toUpperCase(), rtt: 0 }; A.info.set(id, I); A.net.send(id, { k: 'you', id, code: A.code, m: A.m, mode: A.mode, cfg: A.mode === 'match' ? A.cfg : null }); if (A.mode !== 'match') { const s = A.L.join(`r:${id}:${I.pad ? 'pad' : cleanDev(m.d)}`, { name: I.name, tok: I.tok }); if (!s) A.net.send(id, { k: 'full' }); lobbyChanged() } else backIn(id, I, m); return } if (!I) return; I.at = now()
  if (m.k === 'i') { if (m.m !== A.m || !Array.isArray(m.i)) return; for (const q of m.i.slice(0, 4)) { const l = Math.hypot(+q[1] || 0, +q[2] || 0), k = l > 1 ? 1 / l : 1; A.rin.set(`r:${id}:${cleanDev(q[0])}`, { at: now(), i: { x: (+q[1] || 0) * k, z: (+q[2] || 0) * k, a: !!(q[3] & 1), b: !!(q[3] & 2), t: !!(q[3] & 4), lag: I.pad ? clamp(I.rtt / 2000, 0, .08) : 0 } }) } }
  else if (m.k === 'ping') { I.rtt = clamp(+m.r || 0, 0, 400); A.net.send(id, { k: 'pong', t: m.t }) } else if (A.mode === 'match') return
  else if (m.k === 'join') { const w = `r:${id}:${cleanDev(m.d)}`; if (A.L.seats.filter(s => s.who?.startsWith('r:' + id)).length < 3 && !A.L.join(w, { name: '' })) A.net.send(id, { k: 'full' }); lobbyChanged() } else if (m.k === 'act') { const w = `r:${id}:${cleanDev(m.d)}`, a = String(m.a); if (A.mode !== 'lobby') return; const r = A.L.act(w, a); if (r === 'start') { if (I.pad) startMatch(); else lobbyChanged() } else if (r) lobbyRes(r, w) } }
// somebody whose phone slept comes back during a match: same token, same player
function backIn(id, I) { const i = A.cfg.who.findIndex(w => w && A.gone?.get(w) === I.tok && I.tok); if (i < 0) { A.net.send(id, { k: 'wait' }); A.L.join(`r:${id}:${I.pad ? 'pad' : 'k1'}`, { name: I.name, tok: I.tok }); return } const old = A.cfg.who[i], w = `r:${id}:${devOf(old)}`; A.gone.delete(old); A.cfg.who[i] = w; A.L.join(w, { name: I.name, tok: I.tok }); A.net.send(id, { k: 'start', m: A.m, cfg: A.cfg, late: true }); U.toast((I.name || A.cfg.tags[i]) + ' is back.') }
function hostLeave(id) { const I = A.info.get(id); A.info.delete(id); let n = ''; for (const s of [...A.L.seats]) if (s.who?.startsWith('r:' + id + ':')) { n = s.name || s.tag; (A.gone ||= new Map()).set(s.who, I?.tok); A.L.leave(s.who, true) } if (n) U.toast(n + ' left. ' + (A.mode === 'match' ? 'A bot plays on.' : '')); lobbyChanged() }
function closeRoom() { if (!A.net) return; if (!A.guest) others({ k: 'bye' }); const n = A.net; A.net = null; setTimeout(() => n.close(), 80); A.guest = false; A.code = ''; A.my = ''; A.info.clear(); A.L = makeLobby(store.get('rules', {})) }
function leaveRoom(msg) { U.close(true); closeRoom(); goTitle(); if (msg) U.toast(msg, 4200) }
let tok = ''; try { tok = sessionStorage.getItem('sf.tok') || ''; if (!tok) { tok = Array.from(crypto.getRandomValues(new Uint8Array(9)), v => v.toString(36)).join('').slice(0, 14); sessionStorage.setItem('sf.tok', tok) } } catch { }
async function joinRoom(code) { const n = makeNet({ onMsg: guestMsg, onLeave: () => { if (A.net === n) leaveRoom('The connection to the host is gone.') } }); await n.join(code); A.net = n; A.guest = true; A.code = code; A.at = now(); A.my = ''; n.send(0, { k: 'hi', tok, d: touch ? 'touch' : 'k1', name: store.get('name', '') }) }
function guestMsg(_, m) {
  A.at = now(); if (m.k === 'you') { A.my = m.id; A.m = m.m; U.close(true); if (m.cfg) { setMode('lobby'); goLobby(false); U.toast('A match is running. You join the next one.', 4000) } else goLobby(false) } else if (m.k === 'lobby') { A.L.load(m.st); if (A.mode === 'lobby') drawLobby(); else if (A.mode === 'results' && m.mode === 'lobby') goLobby(false) }
  else if (m.k === 'start') { A.m = m.m; U.close(true); begin(m.cfg) } else if (m.k === 's') { if (m.m === A.m && A.S) { const q = m.s, l = A.buf[A.buf.length - 1]; q.at = now(); if (!l || q.k > l.k) { A.buf.push(q); if (A.buf.length > 40) A.buf.shift() } } } else if (m.k === 'e') { if (m.m === A.m) A.evq.push(m) } else if (m.k === 'res') A.stats = m.st; else if (m.k === 'pause') { A.paused = m.on; if (m.on) U.toast('The host paused the match.') } else if (m.k === 'end') { if (A.mode !== 'title') goLobby(false) } else if (m.k === 'bye') leaveRoom('The host closed the room.'); else if (m.k === 'full') U.toast('Every seat is taken.'); else if (m.k === 'pong') A.rtt = now() - m.t }
setInterval(() => { if (!A.net) return; const t = now(); if (A.guest) { A.net.send(0, { k: 'ping', t, r: Math.round(A.rtt || 0) }); if (t - A.at > 9000) leaveRoom('The host does not answer any more.') } else for (const [id, I] of A.info) if (t - I.at > 9000) A.net.kick(id) }, 1000)

// ------------------------------------------------------------------ buttons
function onKey(k) {
  au.unlock(); if (opt.music && !au.music.on) au.music.start(A.mode === 'match' ? 'match' : 'menu'); const esc = k.code === 'Escape' || k.act === 'start' && A.mode === 'match', nat = document.activeElement?.tagName === 'BUTTON' && document.activeElement.matches(':focus-visible')
  if (A.mode === 'match' && !U.hasPanel()) { if (esc || k.code === 'KeyP' && !k.act) pause(true); return }
  if (k.code === 'Escape' || k.pad && k.act === 'b' && (U.hasPanel() || A.mode !== 'lobby')) { if (U.close()) au.ui('back'); else if (A.mode === 'lobby') leaveLobbyOrRoom(); return } if (k.pad && k.act === 'start' && U.hasPanel()) { U.close(); return }
  if (A.mode === 'lobby' && !U.hasPanel()) { if (k.act === 'start') { if (!A.guest && A.L.humans()) { for (const s of A.L.seats) if (s.who) s.ready = true; startMatch() } return } if (!k.act || !k.dev || k.act === 'a' && nat) return; let d = k.dev; const me = mine(); if (!me.includes(d)) { if (k.act === 'a' && !(k.code === 'Enter' && me.length)) return joinDev(d); if (d[0] === 'k' && me.length) d = me.find(q => q[0] === 'k') || me[0]; else return } if (k.act === 't') { if (!A.guest) U.rules(A.L, setRule); return } lobbyAct(whoOf(d), k.act); return }
  if (['up', 'down', 'left', 'right', 'a'].includes(k.act)) { if (k.act === 'a' && nat) return; U.nav(k.act) } }
const leaveLobbyOrRoom = () => A.guest ? leaveRoom() : leaveLobby()
function touchPad() {
  const st = $('#stk'), kn = $('#stk i'), T = input.touch; let id = -1; const mv = e => { const r = st.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, l = Math.hypot(x, y), k = l > 1 ? 1 / l : 1; T.x = Math.abs(x) < .14 ? 0 : x * k; T.z = Math.abs(y) < .14 ? 0 : y * k; kn.style.transform = `translate(${x * k * 46}px,${y * k * 46}px)` }, up = e => { if (e.pointerId !== id) return; id = -1; T.x = T.z = 0; kn.style.transform = '' }
  st.addEventListener('pointerdown', e => { id = e.pointerId; try { st.setPointerCapture(id) } catch { } mv(e) }); st.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e) }); st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up)
  for (const [s, k] of [['#tA', 'a'], ['#tB', 'b'], ['#tT', 't']]) { const b = $(s), off = () => { T[k] = false; b.classList.remove('d') }; b.addEventListener('pointerdown', e => { e.preventDefault(); T[k] = true; b.classList.add('d') }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, off) } document.addEventListener('contextmenu', e => e.preventDefault()) }

// ------------------------------------------------------------------ frame
let last = 0
function quality(raw) { if (opt.q >= 0 || document.hidden || A.busy) return; if (autoQ.frame(raw)) setStep() }
function setStep() { const [q, k] = STEPS[autoQ.i]; if (V.w && V.quality === q && V.scale === k) return; V.scale = k; V.resize(innerWidth, innerHeight, q) }
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - last) / 1000; last = t; const dt = clamp(raw, .001, .05); input.poll(); const S = A.S
  if (A.guest && A.mode === 'match' && S) sendInputs(dt)
  if (S) { if (A.guest && A.mode === 'match') guestStep(dt); else hostStep(dt) } else if (A.busy) return; else V.frame(null, dt, dt)
  if (A.mode === 'match' && S && A.S === S) { hud.frame(S, A.paused ? 0 : dt); if (S.phase === 'play' && !S.sudden && S.clock < 25 && au.music.set === 'match') au.music.mode('final'); if (S.phase === 'over') { A.res += dt; if (A.res > 5.2) results() } } else if (A.mode === 'title' && S?.phase === 'over' && S.pt > 5) { A.S = null; attract() }
  au.update(dt, S, A.mode === 'match' && !A.paused); quality(raw) }
async function boot() {
  const bar = v => { loadBar.style.width = Math.max(2, 100 - v * 100) + '%' }; await Promise.all(['40px "Erica One"', '700 40px "Big Shoulders Display"', '700 16px "Work Sans"', '400 16px "Work Sans"'].map(f => document.fonts.load(f)))
  V = await makeView($('#c'), v => bar(v * .7)); input = makeInput(); au = makeAudio(); hud = makeHud(V, input); U = makeUI(au, input); V.sfx = (k, o) => { if (A.mode === 'match' && !A.paused) au.sfx(k, o) }; V.F.onPop = p => { if (A.mode === 'match' || A.mode === 'results') au.sfx('pop', { x: p.x }) }; V.F.onShell = (p, s) => { if (A.mode === 'match' || A.mode === 'results') au.sfx('shell', { x: p.x, v: s }) }; hud.onCount = n => au.ui('count', n)
  applyOpt(); pics = ROSTER.map(c => [0, 1].map(t => `assets/face_${c.id}_${t}.webp`)); bar(.85); addEventListener('resize', () => V.resize(innerWidth, innerHeight)); input.on(onKey); touchPad(); $('#pz').onclick = () => pause(true); for (const n of ['pointerdown', 'pointerup', 'click']) addEventListener(n, () => { U.mouse = true; au.unlock(); if (opt.music && !au.music.on) au.music.start(A.mode === 'match' ? 'match' : 'menu') }); addEventListener('keydown', () => { U.mouse = false }); document.addEventListener('click', e => { if (e.target.closest?.('button') && e.detail) document.activeElement?.blur?.() }); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (A.mode === 'match' && !A.guest && !A.paused) pause(true); au.mute(true) } else { au.mute(false); last = now() } }); addEventListener('pagehide', () => { if (A.net) { if (A.guest) A.net.close(); else others({ k: 'bye' }) } })
  goTitle(); while (!A.S) await new Promise(r => setTimeout(r, 20)); // every kind of blast once behind the curtain, so the first real one does not stutter
  for (const f of ['volt', 'ice', 'static', 'ink', 'fire', 'bloom', 'plain']) V.F.detonate(f, { x: 0, y: 2, z: 0 }, 2.5, { quiet: true }); for (let i = 0; i < 10; i++) V.frame(A.S, .1, .016); V.F.reset(); last = now(); requestAnimationFrame(frame); $('#load').classList.add('off'); window.__ready = true; const r = cleanCode(Q.get('room') || ''); if (r) joinPanel(r, r.length === 5) }
window.SF = { A, get V() { return V }, get U() { return U }, get hud() { return hud }, get input() { return input }, get au() { return au }, step }
boot().catch(fail)
