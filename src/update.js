// The version in the corner of the title screen. sw.js is never kept on the device, so the number in it is always the newest one that is out
import { N, DAY } from './version.js'; import { fresh } from './mobile.js'; import { h } from './ui.js'
let state = 'look', out = N, at = 0, idle = () => false
const app = () => window.SF_APP, own = () => !!navigator.serviceWorker?.controller
const text = () => ({ look: 'Checking', ok: 'Up to date', off: 'No connection', old: `Version ${out} is loading` })[state]
const paint = () => { const b = document.querySelector('#bVer'); if (b) { b.dataset.s = state; b.lastChild.textContent = text() } }
export async function look() { at = Date.now(); if (state !== 'old') { state = 'look'; paint() }
  try { const r = await fetch((app()?.link || '') + 'sw.js', { cache: 'no-store' }), m = r.ok && /^\/\/ VERSION (\d+)/m.exec(await r.text()); if (!m) throw 0; out = +m[1]; state = out > N ? 'old' : 'ok'; if (state === 'old') fresh() } catch { if (state !== 'old') state = 'off' } paint() }
const badge = () => h('button', { class: 'ver', type: 'button', id: 'bVer', title: DAY, 'data-s': state, onclick: look }, h('b', {}, 'VERSION ' + N), h('span', {}, text()))
// Nobody has to do anything. A browser with a stored copy changes by itself (keep in mobile.js). The Mac app looks only when it starts, and a browser without a copy never does, so both are done here:
// the files are fetched fresh, in the app all of them and the sum has to fit (half a version never starts), then the title screen starts again. One try for each version, so it never goes round in circles
const TRIED = 'shortfuse.tried'; let busy = false; async function change() { if (busy || own() || +sessionStorage.getItem(TRIED) === out) return; if (app() && performance.now() < 12e4) return   // the app gets two minutes to do it its own way, that stays on the Mac
  busy = true; try { const base = app()?.link || new URL('.', location.href).href, get = async f => { const q = await fetch(base + f, { cache: 'reload' }); if (!q.ok) throw 0; return new Uint8Array(await q.arrayBuffer()) }, str = b => new TextDecoder().decode(b)
    const s = str(await get('sw.js')), l = [...JSON.parse(s.match(/FILES = (\[[^\]]*\])/)[1]).filter(f => f !== './' && (app() || !/^(assets|fonts|icons|vendor)\//.test(f))), 'index.html'].sort(), got = {}; for (let i = 0; i < l.length; i += 6) await Promise.all(l.slice(i, i + 6).map(async f => { got[f] = await get(f) }))
    if (app() && crypto.subtle) { const all = new Blob(l.flatMap(f => [f, got[f]])), d = new Uint8Array(await crypto.subtle.digest('SHA-256', await all.arrayBuffer())), sum = [...d].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 12); if (sum !== s.match(/shortfuse-([0-9a-f]{12})/)[1]) throw 0 }
    while (!idle()) await new Promise(f => setTimeout(f, 1500))
    sessionStorage.setItem(TRIED, out); if (app()) sessionStorage.setItem('shortfuse.next', str(got['index.html']).replace(/<script>\/\*[^]*?<\/script>/, '').replace('<head>', `<head><base href="${base}">`)); location.reload() } catch { setTimeout(() => { busy = false }, 9e5) } }
export const addVersion = U => { U.version = badge }
// looks at the start, when somebody comes back to the game, when the network is back, and every five minutes. Never during a match
export const watchVersion = (U, f) => { idle = f; const go = ms => { if (!document.hidden && idle() && Date.now() - at > ms) look() }; look(); document.addEventListener('visibilitychange', () => go(15e3)); addEventListener('pageshow', () => go(15e3)); addEventListener('online', () => go(0)); setInterval(() => { go(state === 'off' ? 3e4 : 3e5); if (state === 'old' && !document.hidden && idle()) change() }, 5000)
  try { const k = 'shortfuse.version', was = +localStorage.getItem(k); localStorage.setItem(k, N); if (was && was < N) U.toast(`Updated to version ${N}.`, 5000) } catch { } }
