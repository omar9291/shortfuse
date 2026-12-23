// Local controls. Every device gives {x, z, a, b, t}: move, shoot/jump, pass/steal, turbo. Up on the screen is -z. e: the four emotes.
import { touch as touchy } from './mobile.js'
export const KEYS = {
  k1: { label: 'KEYBOARD LEFT', short: 'WASD', up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], a: ['Space', 'KeyJ'], b: ['KeyE', 'KeyK', 'KeyQ'], t: ['ShiftLeft', 'KeyL'], e: ['Digit1', 'Digit2', 'Digit3', 'Digit4'], show: { move: 'W A S D', a: 'SPACE', b: 'E', t: 'L SHIFT', e: '1 2 3 4' } },
  k2: { label: 'KEYBOARD RIGHT', short: 'ARROWS', up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], a: ['Period', 'Enter', 'Numpad1', 'NumpadEnter'], b: ['Comma', 'Numpad2'], t: ['Slash', 'ShiftRight', 'Numpad3', 'Minus'], e: ['Digit7', 'Digit8', 'Digit9', 'Digit0'], show: { move: '← ↑ ↓ →', a: '.', b: ',', t: 'R SHIFT', e: '7 8 9 0' } },
}
export function makeInput() {
  const down = new Set(), subs = []; let lastDev = touchy ? 'touch' : 'k1'
  const typing = e => e.target && (e.target.tagName === 'INPUT' && e.target.type !== 'range' || e.target.tagName === 'TEXTAREA')
  const devOf = c => Object.keys(KEYS).find(k => ['up', 'down', 'left', 'right', 'a', 'b', 't'].some(n => KEYS[k][n].includes(c)))
  addEventListener('keydown', e => { if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return; const em = Object.keys(KEYS).find(k => KEYS[k].e.includes(e.code)); if (em) { if (!e.repeat) for (const f of subs) f({ dev: em, code: e.code, act: 'emote', slot: KEYS[em].e.indexOf(e.code), ev: e }); return } if (!e.repeat) { down.add(e.code); const d = devOf(e.code); if (d) lastDev = d; for (const f of subs) f({ dev: d, code: e.code, act: d && ['up', 'down', 'left', 'right', 'a', 'b', 't'].find(n => KEYS[d][n].includes(e.code)), ev: e }) } if (/^(Arrow|Space|Numpad|Slash|Quote|Tab)/.test(e.code) && !(e.code === 'Space' && e.target?.tagName === 'BUTTON' && e.target.matches(':focus-visible') && !document.body.dataset.play)) e.preventDefault() })
  addEventListener('keyup', e => { down.delete(e.code) }); addEventListener('blur', () => down.clear()); document.addEventListener('visibilitychange', () => down.clear())
  const pads = () => [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(p => p && p.connected && p.axes.length >= 2), prev = {}, dz = v => Math.abs(v) < .24 ? 0 : (v - Math.sign(v) * .24) / .76, on = (p, ...b) => b.some(i => p.buttons[i]?.pressed || p.buttons[i]?.value > .45)
  const norm = o => { const l = Math.hypot(o.x, o.z); if (l > 1) { o.x /= l; o.z /= l } return o }
  const touch = { x: 0, z: 0, a: false, b: false, t: false }
  function read(dev) {
    if (dev === 'touch') return { ...touch }
    if (dev?.[0] === 'k') { const k = KEYS[dev], h = n => k[n].some(c => down.has(c)); return norm({ x: h('right') - h('left'), z: h('down') - h('up'), a: h('a'), b: h('b'), t: h('t') }) }
    const p = pads().find(p => 'g' + p.index === dev); if (!p) return { x: 0, z: 0, a: false, b: false, t: false }
    return norm({ x: dz(p.axes[0]) + on(p, 15) - on(p, 14), z: dz(p.axes[1]) + on(p, 13) - on(p, 12), a: on(p, 0, 3), b: on(p, 1, 2), t: on(p, 4, 5, 6, 7) })
  }
  // a flick of the right stick is an emote: up, right, down, left. It counts once, the stick has to come back to the middle first. On pads the browser does not know, axis 2 may be a trigger
  function flick(p, d, q) { if (p.mapping !== 'standard' && p.axes.length !== 4) return; const x = p.axes[2] || 0, y = p.axes[3] || 0, l = Math.hypot(x, y); if (l < .35) q.mid = true; else if (l > .72 && q.mid) { q.mid = false; const slot = Math.abs(x) > Math.abs(y) ? x > 0 ? 1 : 3 : y > 0 ? 2 : 0; for (const f of subs) f({ dev: d, act: 'emote', slot, pad: true }) } }
  // turns pads into key-like events for menus: called every frame
  function poll() { for (const p of pads()) { const d = 'g' + p.index, r = read(d), q = prev[d] ||= {}, s = { up: r.z < -.55, down: r.z > .55, left: r.x < -.55, right: r.x > .55, a: r.a, b: r.b, t: r.t, start: on(p, 9), sel: on(p, 8) }; for (const k in s) { if (s[k] && !q[k]) { lastDev = d; for (const f of subs) f({ dev: d, act: k, pad: true }) } q[k] = s[k] } flick(p, d, q) } }
  const label = d => d === 'touch' ? 'TOUCH' : d?.[0] === 'k' ? KEYS[d].label : d?.[0] === 'g' ? 'GAMEPAD ' + (+d.slice(1) + 1) : d
  const show = d => d?.[0] === 'k' ? KEYS[d].show : d === 'touch' ? { move: 'STICK', a: 'SHOOT', b: 'PASS', t: 'TURBO', e: 'BUBBLE' } : { move: 'STICK', a: 'A', b: 'B', t: 'R1', e: 'RIGHT STICK' }
  // one person alone on this computer: both halves of the keyboard and every pad steer the same player
  const any = (...skip) => { const o = { x: 0, z: 0, a: false, b: false, t: false }; for (const d of ['k1', 'k2', 'touch', ...pads().map(p => 'g' + p.index)]) { if (skip.includes(d)) continue; const r = read(d); o.x += r.x; o.z += r.z; o.a ||= r.a; o.b ||= r.b; o.t ||= r.t } return norm(o) }
  const buzz = (d, ms = 120, k = .7) => { const p = pads().find(p => 'g' + p.index === d); p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: k, weakMagnitude: k * .7 }).catch(() => { }) }
  return { read, poll, label, show, any, buzz, touch, pads, on: f => (subs.push(f), () => subs.splice(subs.indexOf(f), 1)), get last() { return lastDev } }
}
