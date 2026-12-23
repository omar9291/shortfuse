// Emotes on the screen: the wheel to pick one, the bubble over a head. The phone gamepad (pad.js) uses the same wheel.
import { itemOf } from './items.js'
import { ROSTER } from './roster.js'
// the pictures come with the moves. Without them the name of the emote does the job
let MOVES = null; export const drawn = import('./moves.js').then(m => { MOVES = m.MOVES }).catch(() => { })
export const usable = l => l.map(id => id && (!MOVES || MOVES[id]) ? id : '')
const el = (t, c, p) => { const e = document.createElement(t); if (c) e.className = c; p?.append(e); return e }, clamp = (v, a, b) => v < a ? a : v > b ? b : v, now = () => performance.now()
const face = id => { const e = el('span', 'em-i'), s = MOVES?.[id]?.icon; if (s) e.innerHTML = s; else { e.classList.add('tx'); e.textContent = itemOf(id)?.name || '' } return e }

// ---- the button: a round firecracker cap with a speech bubble on it
const CAP = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 7.500h24a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H20.500L12 35v-7.500H8a3 3 0 0 1-3-3v-14a3 3 0 0 1 3-3z" fill="#fff1d6" stroke="#221a1c" stroke-width="3" stroke-linejoin="round"/><path d="M12.500 17.500c1.500 6.500 13.500 6.500 15 0z" fill="#a92a1a" stroke="#221a1c" stroke-width="2.200" stroke-linejoin="round"/><path d="M14 12.200v2.300M26 12.200v2.300" stroke="#221a1c" stroke-width="3.200" stroke-linecap="round"/></svg>'
// ---- the wheel: four places like the four ways of the stick, up, right, down, left. A Catherine wheel made of paper
const DISC = '<svg class="em-d" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="86" fill="none" stroke="#e2412b" stroke-width="3"/><path d="M44 44l112 112M156 44L44 156" stroke="#221a1c" stroke-width="4"/><path d="M100 77l5 13 13-6-6 13 12 7-14 2 2 14-12-8-12 8 2-14-14-2 12-7-6-13 13 6z" fill="#f2b233" stroke="#221a1c" stroke-width="3.500" stroke-linejoin="round"/></svg>'
// list() gives the four ids, send(slot) says it, place(button, size) puts the wheel somewhere, hold: a stick that keeps working under the open wheel
export function emoteButton({ list, send, place, hold = '', tick = () => { } }) {
  const b = el('button', 'em-b'); b.type = 'button'; b.setAttribute('aria-label', 'Emotes'); b.setAttribute('aria-expanded', 'false'); b.innerHTML = CAP; let w = null, tm = 0, wt = 0
  const quiet = e => e.addEventListener('touchend', q => { if (q.cancelable) q.preventDefault() })   // no late click on whatever lies under a wheel that is gone
  // a finger counts when it lands, because a second finger makes no click while the first one is on the stick. Keys and gamepads click
  const press = (e, f) => { e.addEventListener('pointerdown', q => { if (q.button) return; q.preventDefault(); f(false) }); e.addEventListener('click', q => { if (!q.detail) f(true) }) }
  const close = () => { if (!w) return; const o = w; w = null; clearTimeout(tm); o.classList.add('out'); b.setAttribute('aria-expanded', 'false'); setTimeout(() => o.remove(), 170) }
  const say = (i, e) => { e.classList.add('hit'); send(i); close(); b.classList.add('w'); clearTimeout(wt); wt = setTimeout(() => b.classList.remove('w'), 1400) }
  const open = keys => { const l = list(); if (!l.some(Boolean)) return; w = el('div', 'em-w'); w.setAttribute('role', 'group'); w.setAttribute('aria-label', 'Emotes'); w.innerHTML = DISC; quiet(w); const cells = l.map((id, i) => { const e = el(id ? 'button' : 'span', 'em-s s' + i, w); if (!id) return null; e.type = 'button'; e.setAttribute('aria-label', itemOf(id)?.name || 'Emote'); e.append(face(id)); press(e, () => say(i, e)); return e })
    w.addEventListener('keydown', e => { if (e.code !== 'Escape') return; e.stopPropagation(); close(); b.focus() }); document.body.append(w); const s = w.offsetWidth, r = b.getBoundingClientRect(), [x, y] = place(r, s), X = clamp(x, 8, Math.max(8, innerWidth - s - 8)), Y = clamp(y, 8, Math.max(8, innerHeight - s - 8)); w.style.left = X + 'px'; w.style.top = Y + 'px'; w.style.transformOrigin = `${r.left + r.width / 2 - X}px ${r.top + r.height / 2 - Y}px`; b.setAttribute('aria-expanded', 'true'); tick(); if (keys) cells.find(Boolean).focus(); tm = setTimeout(close, 3000) }
  press(b, keys => w ? close() : open(keys)); quiet(b)
  // a tap anywhere else closes it. On the stick only a short tap does, whoever steers keeps the wheel
  document.addEventListener('pointerdown', e => { const o = w; if (!o || o.contains(e.target) || b.contains(e.target)) return; if (!hold || !e.target.closest?.(hold)) return close(); const t = now(), id = e.pointerId, up = q => { if (q.pointerId !== id) return; removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); if (w === o && now() - t < 200) close() }; addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true) }, true)
  return { b, close, get open() { return !!w }, draw() { b.hidden = !list().some(Boolean); if (b.hidden) close() } }
}

// ---- bubbles. One for each head: over it, or beside it where the screen ends, and two of them make room for each other
const LIFE = 2.2, TAIL = '<svg viewBox="0 0 24 18" aria-hidden="true"><path d="M2 0l9 15L22 0z" fill="#fff1d6"/><path d="M2 0l9 15L22 0" fill="none" stroke="#221a1c" stroke-width="3.500" stroke-linejoin="round"/></svg>'
function bubbles(V) {
  const live = new Map(), drop = k => { live.get(k)?.e.remove(); live.delete(k) }
  return {
    live, clear() { for (const k of [...live.keys()]) drop(k) },
    add(host, k, id, team) { drop(k); const e = el('div', 'em-q ' + (team ? 'b' : 'r')), q = el('div', 'em-p', e), t = el('i', '', q); q.prepend(face(id)); t.innerHTML = TAIL; e.style.opacity = 0; host.append(e); live.set(k, { e, q, tl: t, t: 0, w: q.offsetWidth, h: q.offsetHeight, th: t.offsetHeight, x: 0, y: 0, ax: 0, p: null, s: 0, out: false }) },
    // spot(k) says where the head is: x, y, half as wide as hw, and how far up the bubble may go
    frame(dt, spot, hide) { const l = []
      for (const [k, b] of live) { b.t += dt; if (b.t > LIFE + .17) { drop(k); continue } if (b.t > LIFE && !b.out) { b.out = true; b.e.classList.add('out') } const s = hide ? null : spot(k, b); if (!s?.ok) { b.e.style.opacity = 0; continue }
        const y = s.y - b.th - b.h, side = clamp((s.top - y) / (b.h * .45), 0, 1), go = b.s ||= s.x + s.hw + b.w + 10 < V.w ? 1 : -1; b.ax = clamp(s.x, 4, V.w - 4); b.x = s.x + go * side * (s.hw + b.w / 2 + 2); b.y = Math.max(s.top, y); b.d = 0; l.push(b) }
      l.sort((a, b) => a.x - b.x); for (let n = 0; n < 3; n++) for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], near = clamp(2 - 2 * Math.abs(a.y - b.y) / b.h, 0, 1), gap = ((a.w + b.w) / 2 + 3 - (b.x + b.d - a.x - a.d)) * near; if (gap > 0) { a.d -= gap / 2; b.d += gap / 2 } }
      for (const b of l) { b.p = b.p === null ? b.d : b.p + (b.d - b.p) * (1 - Math.exp(-dt * 12)); const x = clamp(b.x + b.p, b.w / 2 + 6, V.w - b.w / 2 - 6), m = b.w / 2 - 17, off = b.ax - x, tx = clamp(off, -m, m); b.e.style.opacity = 1; b.e.style.transform = `translate(${(x - b.w / 2).toFixed(1)}px,${b.y.toFixed(1)}px)`; b.tl.style.transform = `translateX(${tx.toFixed(1)}px) skewX(${clamp((off - tx) * 1.2, -42, 42).toFixed(0)}deg)`; b.q.style.transformOrigin = `${(b.w / 2 + tx).toFixed(0)}px 100%` } },
  }
}

// P: what main.js hands over, P.emote(device, slot) says one, P.emote.of(device) tells which four that device has
export function emoteUI(U, P) {
  const { V, hud } = P, $ = s => document.querySelector(s), box = q => $(q)?.getBoundingClientRect(), pt = {}
  // in the match: over the name of the player
  const M = bubbles(V), host = $('#hud'); let S = null, bug = null
  hud.emote = (p, id) => { const q = P.A.S?.P[p]; if (!q || !itemOf(id)) return; bug = box('#bug'); M.add(host, p, id, q.team) }
  hud.after = (s, dt) => { S = s; if (M.live.size) M.frame(dt, over, V.cineNow()) }
  hud.begin = () => { M.clear(); cap?.draw() }
  const over = (i, b) => { const p = S.P[i], g = V.rigs[i]?.pp || p; if (!p) return null; V.project(g.x, g.y + p.h + .42, g.z, pt); const w = (hud.tagW(i) || 24) / 2, x = clamp(pt.x, w + 6, V.w - w - 6); return { x, y: clamp(pt.y, 80, V.h - 40) - 25, hw: w, top: bug && Math.abs(x - V.w / 2) < bug.width / 2 + b.w / 2 ? bug.bottom + 20 : 6, ok: pt.ok } }
  // in the lobby: over the figure of the seat. at is where main.js put that figure
  const L = bubbles(V), at = new Map(); let raf = 0, last = 0
  const head = i => { const r = at.get(i), h = ROSTER[r.c].h + .16; V.project(r.x + .34, h, r.z, pt); const e = pt.x; V.project(r.x, h, r.z, pt); const t = U.L.head.firstElementChild.getBoundingClientRect(); return { x: pt.x, y: pt.y, hw: Math.abs(e - pt.x), top: Math.max(U.crewTop(), pt.x < t.right ? t.bottom : 0) + 5, ok: pt.ok } }
  const run = t => { const dt = clamp((t - last) / 1000, 0, .2); last = t; if (U.name !== 'lobby' || !L.live.size) { L.clear(); raf = 0; return } L.frame(dt, head, false); raf = requestAnimationFrame(run) }
  U.lobbyEmote = (i, id, where) => { const n = $('.scr.lobby'); if (!n || !where || !itemOf(id)) return; at.set(i, where); L.add(n, i, id, where.team); if (!raf) { last = now(); raf = requestAnimationFrame(run) } }
  // fingers have no keys: one button beside the pause button, one in the lobby behind the others
  let cap = null, cap2 = null; if (!document.body.classList.contains('tch')) return
  const o = { list: () => P.emote.of('touch'), send: i => P.emote('touch', i) }
  // left of its button and as high as it goes, over the stands and not over the court. It slides on until it touches neither the score nor TURBO
  const beside = (r, s) => { const g = box('#bug'), t = box('#tT'), R = s / 2, T = t.width / 2; let x = r.left - 8 - s, y = r.top; for (let n = 0; n < 60; n++, x -= 4) { const dx = x + R - g.right, k = (R + 6) ** 2 - Math.max(0, dx) ** 2; y = k > 0 ? Math.max(r.top, g.bottom + Math.sqrt(k) - R) : r.top; if (Math.hypot(x + R - t.left - T, y + R - t.top - T) > R + T + 8) break } return [x, y] }
  cap = emoteButton({ ...o, hold: '#tz', tick: () => P.au.ui('move'), place: beside }); cap.b.id = 'tE'; $('#touch').append(cap.b)
  cap2 = emoteButton({ ...o, place: (r, s) => [r.right - s, r.bottom + 10] }); cap2.b.classList.add('skip'); cap2.b.hidden = true
  const lobby = U.lobby, draw = U.drawLobby, show = U.show, panel = U.panel, shut = () => { cap.close(); cap2.close() }
  U.lobby = q => { lobby(q); U.L.head.querySelector('.opts')?.append(cap2.b) }; U.drawLobby = (...a) => { draw(...a); cap2.draw() }
  // the wheel never outlives its screen
  U.show = (...a) => { shut(); return show(...a) }; U.panel = (...a) => { shut(); return panel(...a) }
}
