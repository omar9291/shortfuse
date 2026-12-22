// The backup way for two devices that find no direct line (mobile networks, guest Wi-Fi). Both keep a socket to a public message server and hand each other small sealed packets.
// Everything is encrypted with a key made from the room code, the server sees random topics and noise. It speaks just enough MQTT 3.1.1 for that: connect, subscribe, publish, ping.
const HUBS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'], enc = new TextEncoder(), dec = new TextDecoder(), rid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), v => v.toString(16).padStart(2, '0')).join('')
export const canRelay = () => !!globalThis.crypto?.subtle && !new URLSearchParams(location.search).has('norelay')
const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b] }
function pack(head, a, b = new Uint8Array(0)) { let n = a.length + b.length; const o = [head]; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; o.push(d) } while (n); const u = new Uint8Array(o.length + a.length + b.length); u.set(o); u.set(a, o.length); u.set(b, o.length + a.length); return u }
// one socket to one server. on.up when it listens, on.msg for every packet, on.down when it is gone
function dial(url, topic, on) {
  let ws, ka = 0, buf = new Uint8Array(0), gone = false, up = false; const down = () => { if (gone) return; gone = true; up = false; clearInterval(ka); clearTimeout(to); try { ws?.close() } catch { } on.down() }, to = setTimeout(() => { if (!up) down() }, 12000)
  try { ws = new WebSocket(url, 'mqtt') } catch { setTimeout(down, 0); return { get up() { return false }, pub() { }, busy: () => 0, down } } ws.binaryType = 'arraybuffer'
  ws.onopen = () => ws.send(pack(16, [...str('MQTT'), 4, 2, 0, 60, ...str('sf' + rid())])); ws.onclose = ws.onerror = down
  ws.onmessage = e => { const d = new Uint8Array(e.data); if (buf.length) { const j = new Uint8Array(buf.length + d.length); j.set(buf); j.set(d, buf.length); buf = j } else buf = d
    for (;;) { let i = 1, n = 0, m = 1, b; do { if (i >= buf.length) return; b = buf[i++]; n += (b & 127) * m; m *= 128 } while (b & 128 && i < 5); if (buf.length < i + n) return; const k = buf[0] >> 4, body = buf.subarray(i, i + n); buf = buf.slice(i + n)
      if (k === 2) { if (body[1]) return down(); ws.send(pack(130, [0, 1, ...str(topic), 0])) } else if (k === 9) { up = true; clearTimeout(to); ka = setInterval(() => { try { ws.send(new Uint8Array([192, 0])) } catch { } }, 25000); on.up() } else if (k === 3) on.msg(body.slice(2 + (body[0] << 8 | body[1]))) } }
  return { get up() { return up }, pub(t, b) { if (up && ws.readyState === 1) ws.send(pack(48, str(t), b)) }, busy: () => ws.bufferedAmount || 0, down }
}
// me: 'h' for the host, a random name for a friend. on.msg(from, kind, data, server number). keep: dial again after a break (host)
export function makeLine(code, me, on, keep) {
  let dead = false, key, base = '', tx = Promise.resolve(), rx = tx, wait = 0; const hubs = HUBS.map(() => null), tries = HUBS.map(() => 0)
  const go = i => { if (dead) return; hubs[i] = dial(HUBS[i], base + me, { up: () => { tries[i] = 0; on.up?.(i) }, down: () => { hubs[i] = null; on.down?.(i); if (keep && !dead) setTimeout(() => { if (!hubs[i]) go(i) }, Math.min(20000, 1000 * 2 ** tries[i]++)) }, msg: b => { rx = rx.then(async () => { try { const [f, k, d] = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, key, b.subarray(12)))); if (!dead && typeof f === 'string' && /^[a-z0-9]{1,24}$/.test(f)) on.msg(f, k, d, i) } catch { } }) } }) }
  const ready = (async () => { const h = s => crypto.subtle.digest('SHA-256', enc.encode(s + code)); key = await crypto.subtle.importKey('raw', await h('shortfuse key '), 'AES-GCM', false, ['encrypt', 'decrypt']); base = 'sfuse1/' + Array.from(new Uint8Array(await h('shortfuse room ')).slice(0, 12), v => v.toString(16).padStart(2, '0')).join('') + '/'; HUBS.forEach((_, i) => go(i)) })()
  const send = (i, to, kind, data) => { wait++; tx = tx.then(async () => { try { await ready; const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify([me, kind, data])))), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); hubs[i]?.pub(base + to, o) } catch { } wait-- }) }
  return { send, busy: i => wait * 900 + (hubs[i]?.busy() || 0), get up() { return hubs.some(q => q?.up) }, wake() { hubs.forEach((q, i) => { tries[i] = 0; if (q) q.down(); else go(i) }) }, stop() { if (dead) return; dead = true; tx.then(() => setTimeout(() => hubs.forEach(q => q?.down()), 200)) } }
}
