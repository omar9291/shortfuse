// Online rooms without a server of our own: the public PeerJS broker passes the WebRTC handshake, then the browsers talk directly.
// The host runs the match. Each guest holds two data channels to the host: 'r' reliable (lobby, events) and 'u' fast, lossy (inputs, snapshots).
// When two devices find no direct line, the same messages go through relay.js.
// The broker only relays messages in the exact PeerJS shapes, so the handshake uses them.
import { makeLine, canRelay } from './relay.js'
const BROKER = 'wss://0.peerjs.com/peerjs?key=peerjs&version=1.5.4', PREFIX = 'shortfuse1-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }]   // no free relay for direct lines exists any more, relay.js steps in instead
const rnd = n => { const a = crypto.getRandomValues(new Uint8Array(n)); let s = ''; for (const v of a) s += ABC[v % 32]; return s }
export const cleanCode = s => [...(s || '').toUpperCase()].filter(c => ABC.includes(c)).join('').slice(0, 5)
export const newCode = () => rnd(5)
export function makeNet(h) {
  let ws = null, beat = 0, myId = '', role = null, closed = false, tries = 0, timer = 0, hid = 0, line = null; const peers = new Map(), pass = rnd(12)
  const sig = m => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)) }
  function broker(id) {
    return new Promise((res, rej) => {
      myId = id; const w = ws = new WebSocket(`${BROKER}&id=${id}&token=${pass}`), to = setTimeout(() => { rej(new Error('The room service did not answer.')); if (ws === w) try { w.close() } catch { } }, 9000)
      ws.onmessage = e => { let m; try { m = JSON.parse(e.data) } catch { return } if (m.type === 'OPEN') { clearTimeout(to); clearInterval(beat); beat = setInterval(() => sig({ type: 'HEARTBEAT' }), 5000); res() } else if (m.type === 'ID-TAKEN') { clearTimeout(to); rej(new Error('taken')) } else if (m.type === 'ERROR') { clearTimeout(to); rej(new Error('The room service refused the connection.')) } else onSignal(m) }
      ws.onerror = () => { clearTimeout(to); rej(new Error('No connection to the room service. Check the internet connection.')) }
      ws.onclose = () => { clearTimeout(to); if (ws !== w) return; clearInterval(beat); rej(new Error('The room service closed the connection.')); if (!closed && role === 'host' && tries >= 0) again() }
    })
  }
  // a phone that sleeps or shows another app loses the room service. The host comes back under the same code, at once when the page is visible again
  function again(now = false) { clearTimeout(timer); timer = setTimeout(async () => { if (closed || role !== 'host') return; const k = tries; tries = -1; try { await broker(myId); tries = 0; if (k > 3) h.onState?.('The room is open for new friends again.') } catch (e) { tries = k + 1; if (e.message === 'taken' && h.onTaken?.()) return; if (tries === 4 && !line?.up) h.onState?.('The room service is not reachable. Friends already in the room stay connected.'); again() } }, now ? 0 : Math.min(6000, 400 * 2 ** Math.max(0, tries))) }
  const seen = () => { if (document.hidden) { hid = Date.now(); return } if (role === 'host' && !closed && tries >= 0 && myId && (ws?.readyState !== 1 || Date.now() - hid > 4000)) { const o = ws; ws = null; clearInterval(beat); try { o?.close() } catch { } again(true) } if (role === 'host' && Date.now() - hid > 4000) line?.wake() }
  document.addEventListener('visibilitychange', seen); addEventListener('online', seen)
  function peer(id, cid) {
    const pc = new RTCPeerConnection({ iceServers: ICE }), p = { id, cid, pc, r: null, u: null, open: false, pend: [], gone: false }; peers.set(id, p)
    pc.onicecandidate = e => { if (e.candidate) sig({ type: 'CANDIDATE', payload: { candidate: { candidate: e.candidate.candidate, sdpMLineIndex: e.candidate.sdpMLineIndex, sdpMid: e.candidate.sdpMid }, type: 'data', connectionId: cid }, dst: id }) }
    pc.onconnectionstatechange = () => { const st = pc.connectionState; if (st === 'failed' || st === 'closed') drop(p); else if (st === 'disconnected') setTimeout(() => { if (pc.connectionState === 'disconnected') drop(p) }, 4000) }   // short radio gaps of a phone heal on their own
    return p
  }
  function drop(p) { if (p.gone) return; p.gone = true; if (peers.get(p.id) === p) peers.delete(p.id); try { p.pc.close() } catch { } if (p.open) h.onLeave?.(p.id); p.fail?.(new Error('The two devices found no way to each other. Put both in the same Wi-Fi, or use the hotspot of one phone.')) }
  // a player at the other end of the backup way looks to the game like any other
  function spare(id, i, to) { const ch = { readyState: 'open', get bufferedAmount() { return line ? line.busy(i) * 4 : 0 }, send: s => line?.send(i, to, 'd', s) }, p = { id, i, relay: true, pc: { close: () => line?.send(i, to, 'x') }, r: ch, u: ch, open: true, gone: false }; peers.set(id, p); return p }
  const data = (p, d) => { let m; try { m = JSON.parse(d) } catch { return } h.onMsg?.(p.id, m) }
  function hostLine(code) { if (!canRelay()) return; line?.stop(); line = makeLine(code, 'h', { msg: (f, k, d, i) => { const id = 'q-' + f; let p = peers.get(id); if (k === 'hello') { line.send(i, f, 'welcome'); return } if (k === 'x') { if (p) drop(p); return } if (k !== 'd') return; if (!p) { if (peers.size > 11) return; p = spare(id, i, f); h.onPeer?.(id) } data(p, d) } }, true) }
  // the first channel is often open a moment before the second. What arrives in between waits, otherwise the answer to it is lost
  function wire(p, ch) {
    p[ch.label] = ch; ch.onmessage = e => { let m; try { m = JSON.parse(e.data) } catch { return } if (p.open || p.gone) h.onMsg?.(p.id, m); else if ((p.early ||= []).length < 20) p.early.push(m) }
    ch.onopen = () => { if (p.r?.readyState === 'open' && p.u?.readyState === 'open' && !p.open && !p.gone) { p.open = true; p.ok?.(); h.onPeer?.(p.id); const q = p.early || []; p.early = null; for (const m of q) h.onMsg?.(p.id, m) } }
    ch.onclose = () => drop(p)
  }
  async function onSignal(m) {
    const pl = m.payload || {}
    if (m.type === 'OFFER' && role === 'host') { const p = peer(m.src, pl.connectionId); p.pc.ondatachannel = e => wire(p, e.channel); await p.pc.setRemoteDescription(pl.sdp); for (const c of p.pend) p.pc.addIceCandidate(c).catch(() => { }); p.pend = null; const a = await p.pc.createAnswer(); await p.pc.setLocalDescription(a); sig({ type: 'ANSWER', payload: { sdp: { type: a.type, sdp: a.sdp }, type: 'data', connectionId: pl.connectionId, browser: 'chrome' }, dst: m.src }) }
    else if (m.type === 'ANSWER') { const p = peers.get(m.src); if (p) { await p.pc.setRemoteDescription(pl.sdp); for (const c of p.pend) p.pc.addIceCandidate(c).catch(() => { }); p.pend = null } }
    else if (m.type === 'CANDIDATE') { const p = peers.get(m.src); if (p && pl.candidate) { if (p.pend) p.pend.push(pl.candidate); else p.pc.addIceCandidate(pl.candidate).catch(() => { }) } }
    else if (m.type === 'EXPIRE') { const p = peers.get(m.src); if (p && !p.open) { p.fail?.(Object.assign(new Error('Room not found. Check the code.'), { away: true })); drop(p) } }
  }
  // host: opens a room, retries with a new code when one is taken
  async function host(code, only = false) { role = 'host'; closed = false; tries = -1; for (let k = 0; k < 4; k++) { try { await broker(PREFIX + code.toLowerCase()); tries = 0; hostLine(code); return code } catch (e) { try { ws.close() } catch { } if (only && e.message === 'taken') throw e; if (e.message !== 'taken') { hostLine(code); for (let q = 0; q < 50 && line && !line.up; q++) await new Promise(r => setTimeout(r, 100)); if (line?.up) { tries = 1; again(); return code } throw e } code = newCode() } } throw new Error('Could not open a room. Try again.') }
  // guest: connects to the host of a room. A host who shares the link from a phone is often away for a moment, so it asks again for up to a minute
  const AWAY = 'The host is not there yet. Still trying.', away = t => Object.assign(new Error(t), { away: true })
  async function join(code, say, stop, max = 55000) { const t = Date.now(); for (;;) { try { return await once(code, say, Math.min(14000, max)) } catch (e) { if (!e.away || stop?.() || Date.now() - t > max) throw e; say?.(AWAY); await new Promise(r => setTimeout(r, 1200)); if (stop?.()) throw e } } }
  // the direct line and the backup way are tried side by side. The direct one is faster, so it gets a head start of four seconds
  async function once(code, say, lim) {
    role = 'guest'; closed = false; const hid = PREFIX + code.toLowerCase(), t0 = Date.now(), me = rnd(12).toLowerCase(); let direct = true, back = canRelay(), last = null, won = false, ok, no, first = null, ring = 0; const done = new Promise((a, b) => { ok = a; no = b })
    const lost = (d, e) => { if (won) return; if (!last || e.away) last = e; if (d) direct = false; else back = false; if (!direct && !back) no(last) }, end = setTimeout(() => no(last || away('No answer from the room. Check the code, or ask the host to reopen it.')), lim)
    const straight = async () => { await broker('sfguest-' + rnd(10).toLowerCase()); const cid = 'dc_' + rnd(10).toLowerCase(), p = first = peer(hid, cid); p.ok = () => { won = true; ok() }; p.fail = e => { if (e.away) say?.(AWAY); lost(true, e) }
      wire(p, p.pc.createDataChannel('r')); wire(p, p.pc.createDataChannel('u', { ordered: false, maxRetransmits: 0 })); const o = await p.pc.createOffer(); await p.pc.setLocalDescription(o)
      sig({ type: 'OFFER', payload: { sdp: { type: o.type, sdp: o.sdp }, type: 'data', connectionId: cid, metadata: null, label: cid, reliable: true, serialization: 'json', browser: 'chrome' }, dst: hid }) }
    if (back) { let seen = false, sp = null; const mine = line = makeLine(code, me, { up: i => mine.send(i, 'h', 'hello'), down: i => { if (sp?.i === i) drop(sp) }, msg: (f, k, d, i) => { if (f !== 'h') return; if (k === 'welcome' && !seen) { seen = true; const take = () => { if (won || closed) return; if (direct && Date.now() - t0 < 4000) return setTimeout(take, 100); won = true; if (first) { first.fail = null; first.gone = true; peers.delete(hid); try { first.pc.close() } catch { } } sp = spare(hid, i, 'h'); ok() }; take() } else if (sp && k === 'd') data(sp, d); else if (sp && k === 'x') drop(sp) } }, false); ring = setInterval(() => { if (!won && !seen) { mine.send(0, 'h', 'hello'); mine.send(1, 'h', 'hello') } }, 1500) }
    straight().catch(e => lost(true, e)); try { await done; if (![...peers.values()].some(p => p.relay)) { line?.stop(); line = null } } catch (e) { close(); throw e } finally { clearTimeout(end); clearInterval(ring) } return hid
  }
  const num = (k, v) => typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v
  function send(to, m, fast = false) { const s = JSON.stringify(m, num); for (const p of peers.values()) { if (to && p.id !== to) continue; const ch = fast ? p.u : p.r; if (p.open && ch?.readyState === 'open' && (!fast || ch.bufferedAmount < 60000)) try { ch.send(s) } catch { } } }
  function close() { closed = true; role = null; clearInterval(beat); clearTimeout(timer); document.removeEventListener('visibilitychange', seen); removeEventListener('online', seen); for (const p of [...peers.values()]) { p.open = false; drop(p) } peers.clear(); line?.stop(); line = null; try { ws?.close() } catch { } ws = null }
  const kick = id => { const p = peers.get(id); if (p) drop(p) }
  return { kick, host, join, send, close, get role() { return role }, get relay() { return [...peers.values()].some(p => p.relay) }, get count() { return [...peers.values()].filter(p => p.open).length }, peers }
}
