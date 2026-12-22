// Online rooms without a server of our own: the public PeerJS broker passes the WebRTC handshake, then the browsers talk directly.
// The host runs the match. Each guest holds two data channels to the host: 'r' reliable (lobby, events) and 'u' fast, lossy (inputs, snapshots).
// The broker only relays messages in the exact PeerJS shapes, so the handshake uses them.
const BROKER = 'wss://0.peerjs.com/peerjs?key=peerjs&version=1.5.4', PREFIX = 'shortfuse1-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }]
const rnd = n => { const a = crypto.getRandomValues(new Uint8Array(n)); let s = ''; for (const v of a) s += ABC[v % 32]; return s }
export const cleanCode = s => [...(s || '').toUpperCase()].filter(c => ABC.includes(c)).join('').slice(0, 5)
export const newCode = () => rnd(5)
export function makeNet(h) {
  let ws = null, beat = 0, myId = '', role = null, closed = false, tries = 0, timer = 0, hid = 0; const peers = new Map(), pass = rnd(12)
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
  function again(now = false) { clearTimeout(timer); timer = setTimeout(async () => { if (closed || role !== 'host') return; const k = tries; tries = -1; try { await broker(myId); tries = 0; if (k > 3) h.onState?.('The room is open for new friends again.') } catch { tries = k + 1; if (tries === 4) h.onState?.('The room service is not reachable. Friends already in the room stay connected.'); again() } }, now ? 0 : Math.min(6000, 400 * 2 ** Math.max(0, tries))) }
  const seen = () => { if (document.hidden) { hid = Date.now(); return } if (role === 'host' && !closed && tries >= 0 && myId && (ws?.readyState !== 1 || Date.now() - hid > 4000)) { const o = ws; ws = null; clearInterval(beat); try { o?.close() } catch { } again(true) } }
  document.addEventListener('visibilitychange', seen); addEventListener('online', seen)
  function peer(id, cid) {
    const pc = new RTCPeerConnection({ iceServers: ICE }), p = { id, cid, pc, r: null, u: null, open: false, pend: [], gone: false }; peers.set(id, p)
    pc.onicecandidate = e => { if (e.candidate) sig({ type: 'CANDIDATE', payload: { candidate: { candidate: e.candidate.candidate, sdpMLineIndex: e.candidate.sdpMLineIndex, sdpMid: e.candidate.sdpMid }, type: 'data', connectionId: cid }, dst: id }) }
    pc.onconnectionstatechange = () => { const st = pc.connectionState; if (st === 'failed' || st === 'closed') drop(p); else if (st === 'disconnected') setTimeout(() => { if (pc.connectionState === 'disconnected') drop(p) }, 4000) }   // short radio gaps of a phone heal on their own
    return p
  }
  function drop(p) { if (p.gone) return; p.gone = true; peers.delete(p.id); try { p.pc.close() } catch { } if (p.open) h.onLeave?.(p.id); p.fail?.(new Error('The connection to the room failed. Some networks block direct links.')) }
  function wire(p, ch) {
    p[ch.label] = ch; ch.onmessage = e => { let m; try { m = JSON.parse(e.data) } catch { return } h.onMsg?.(p.id, m) }
    ch.onopen = () => { if (p.r?.readyState === 'open' && p.u?.readyState === 'open' && !p.open) { p.open = true; p.ok?.(); h.onPeer?.(p.id) } }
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
  async function host(code) { role = 'host'; closed = false; tries = -1; for (let k = 0; k < 4; k++) { try { await broker(PREFIX + code.toLowerCase()); tries = 0; return code } catch (e) { try { ws.close() } catch { } if (e.message !== 'taken') throw e; code = newCode() } } throw new Error('Could not open a room. Try again.') }
  // guest: connects to the host of a room. A host who shares the link from a phone is often away for a moment, so it asks again for up to a minute
  async function join(code, say, stop) { const t = Date.now(); for (;;) { try { return await once(code) } catch (e) { if (!e.away || stop?.() || Date.now() - t > 55000) throw e; say?.('The host is not there yet. Still trying.'); await new Promise(r => setTimeout(r, 1200)); if (stop?.()) throw e } } }
  async function once(code) {
    role = 'guest'; closed = false; await broker('sfguest-' + rnd(10).toLowerCase()); const hid = PREFIX + code.toLowerCase(), cid = 'dc_' + rnd(10).toLowerCase(), p = peer(hid, cid)
    wire(p, p.pc.createDataChannel('r')); wire(p, p.pc.createDataChannel('u', { ordered: false, maxRetransmits: 0 }))
    const done = new Promise((res, rej) => { p.ok = res; p.fail = rej; setTimeout(() => rej(Object.assign(new Error('No answer from the room. Check the code, or ask the host to reopen it.'), { away: true })), 14000) })
    const o = await p.pc.createOffer(); await p.pc.setLocalDescription(o)
    sig({ type: 'OFFER', payload: { sdp: { type: o.type, sdp: o.sdp }, type: 'data', connectionId: cid, metadata: null, label: cid, reliable: true, serialization: 'json', browser: 'chrome' }, dst: hid })
    try { await done } catch (e) { close(); throw e } return hid
  }
  const num = (k, v) => typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v
  function send(to, m, fast = false) { const s = JSON.stringify(m, num); for (const p of peers.values()) { if (to && p.id !== to) continue; const ch = fast ? p.u : p.r; if (p.open && ch?.readyState === 'open' && (!fast || ch.bufferedAmount < 60000)) try { ch.send(s) } catch { } } }
  function close() { closed = true; role = null; clearInterval(beat); clearTimeout(timer); document.removeEventListener('visibilitychange', seen); removeEventListener('online', seen); for (const p of [...peers.values()]) { p.open = false; drop(p) } peers.clear(); try { ws?.close() } catch { } ws = null }
  const kick = id => { const p = peers.get(id); if (p) drop(p) }
  return { kick, host, join, send, close, get role() { return role }, get count() { return [...peers.values()].filter(p => p.open).length }, peers }
}
