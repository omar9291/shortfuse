// The version in the corner of the title screen. sw.js is never kept on the device, so the number in it is always the newest one that is out
import { N, DAY } from './version.js'; import { fresh } from './mobile.js'; import { h } from './ui.js'
let state = 'look', out = N, at = 0, idle = () => false
const app = () => window.SF_APP, own = () => !!navigator.serviceWorker?.controller
const text = () => ({ look: 'Checking', ok: 'Up to date', off: 'No connection', old: app() ? `Version ${out} is out, restart the app` : own() ? `Version ${out} is loading` : `Version ${out} is out, tap to get it` })[state]
const paint = () => { const b = document.querySelector('#bVer'); if (b) { b.dataset.s = state; b.lastChild.textContent = text() } }
export async function look() { at = Date.now(); if (state !== 'old') { state = 'look'; paint() }
  try { const r = await fetch((app()?.link || '') + 'sw.js', { cache: 'no-store' }), m = r.ok && /^\/\/ VERSION (\d+)/m.exec(await r.text()); if (!m) throw 0; out = +m[1]; state = out > N ? 'old' : 'ok'; if (state === 'old') fresh() } catch { if (state !== 'old') state = 'off' } paint() }
const badge = () => h('button', { class: 'ver', type: 'button', id: 'bVer', title: DAY, 'data-s': state, onclick: () => { if (state === 'old' && !own() && !app()) location.reload(); else look() } }, h('b', {}, 'VERSION ' + N), h('span', {}, text()))
export const addVersion = U => { U.version = badge }
// looks at the start, when somebody comes back to the game, when the network is back, and every five minutes. Never during a match
export const watchVersion = (U, f) => { idle = f; const go = ms => { if (!document.hidden && idle() && Date.now() - at > ms) look() }; look(); document.addEventListener('visibilitychange', () => go(15e3)); addEventListener('pageshow', () => go(15e3)); addEventListener('online', () => go(0)); setInterval(() => go(state === 'off' ? 3e4 : 3e5), 5000)
  try { const k = 'shortfuse.version', was = +localStorage.getItem(k); localStorage.setItem(k, N); if (was && was < N) U.toast(`Updated to version ${N}.`, 5000) } catch { } }
