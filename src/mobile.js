// What a phone needs besides the game: whole screen, held sideways, a screen that stays awake, a copy for playing offline, and the way to the home screen.
const Q = new URLSearchParams(location.search), nav = navigator
export const touch = Q.has('touch') || matchMedia('(pointer:coarse)').matches && nav.maxTouchPoints > 0
export const ios = /iP(hone|ad|od)/.test(nav.userAgent) || nav.platform === 'MacIntel' && nav.maxTouchPoints > 1
export const installed = () => matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || nav.standalone === true
// iPhones have no full screen for web pages, there the home screen icon does the same job
export function full() { if (!touch || installed()) return; const d = document, e = d.documentElement; if (d.fullscreenElement || d.webkitFullscreenElement) return sideways()
  const f = e.requestFullscreen || e.webkitRequestFullscreen; if (!f) return; try { const p = f.call(e, { navigationUI: 'hide' }); p?.then ? p.then(sideways, () => { }) : sideways() } catch { } }
function sideways() { try { screen.orientation?.lock?.('landscape')?.catch(() => { }) } catch { } }
let want = false, held = null
async function hold() { if (!want || held || document.hidden || !nav.wakeLock) return; try { held = await nav.wakeLock.request('screen'); held.addEventListener('release', () => { held = null }); if (!want) awake(false) } catch { held = null } }
export function awake(on) { want = on; if (on) hold(); else { held?.release?.().catch(() => { }); held = null } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) hold() })
// Android asks once whether to install. The question is kept for the button on the title screen
let ask = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; onAsk?.() }); addEventListener('appinstalled', () => { ask = null; onAsk?.() })
let onAsk = null; export const install = { get ready() { return !!ask }, on(f) { onAsk = f }, async go() { const e = ask; ask = null; await e?.prompt(); onAsk?.() } }
// two fingers would zoom the page away from under the thumbs
for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault())
if (touch) document.addEventListener('touchmove', e => { if (document.body.dataset.play !== undefined && !e.target.closest?.('.pan')) e.preventDefault() }, { passive: false })
// a complete copy of the game stays on the device. A newer version loads in the background and is switched in only while nothing runs
let reg = null, due = false; export const fresh = () => { due = !reg; reg?.update().catch(() => { }) }
export const keep = idle => { if (!('serviceWorker' in nav) || !(location.protocol === 'https:' || Q.has('sw')) || nav.connection?.saveData && !nav.serviceWorker.controller) return; const sw = nav.serviceWorker, start = !!sw.controller; let once = false, had = start, seen = Date.now(); sw.addEventListener('controllerchange', () => { if (had && !once) { once = true; location.reload() } had = true })
  setTimeout(() => sw.register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; if (due) fresh() }).catch(() => { }), start ? 0 : 4000)
  // an app on a phone sleeps for days and is never started again, so the open title screen looks for a newer version too, at most every 5 minutes
  setInterval(() => { if (!had || !reg || !idle()) return; if (reg.waiting) reg.waiting.postMessage('go'); else if (!document.hidden && Date.now() - seen > 3e5) { seen = Date.now(); reg.update().catch(() => { }) } }, 1500) }
// Picture size on a phone: counted in pixels, not in steps of the screen's own density. A phone packs nine real pixels into one, a third of them is plenty at arm's length
const BUDGET = [1.7e6, 1.05e6, .72e6, .48e6, .33e6, .24e6], Q0 = [.75, 1, 1.5, 2]
export const PHONE = [[2], [1], [1], [1], [0], [0]]
export function density(px, q, w = innerWidth, h = innerHeight) { const d = devicePixelRatio || 1; return Math.min(d, Math.sqrt(px / (w * h))) / Math.min(d, Q0[q]) }
export const budget = i => BUDGET[i], byHand = q => [.36e6, .72e6, 1.3e6, 2.2e6][q]
