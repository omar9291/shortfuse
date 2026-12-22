// Screens of online play: looking for people, the vote for the map, the map picker of a private lobby.
import { MAPS, RANDOM, VOTE, mapOf, thumb } from './maps.js'
import { avatar } from './avatar.js'
import { shuffle } from './online.js'
const SUR = 'random', calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms)), FLIPS = 13
// how long the end of a vote takes on screen, in ms. The match may start after it
const LONG = { votes: 2300, tie: 3300, nobody: 3300, random: 3900 }
export function onlineUI(U) {
  const { h, btn, box, au } = U.kit
  // the picture of a map. Without a file the colour of the map shows, with rays like on a firecracker label
  const pic = id => { const e = h('span', { class: 'on-pic' }); e.set = i => { const m = mapOf(i), g = h('img', { src: thumb(i), alt: '', draggable: 'false' }); g.addEventListener('error', () => g.remove()); e.style.setProperty('--tint', m.tint || '#e2703a'); e.textContent = ''; e.append(g) }; if (id) e.set(id); return e }

  // ---- looking for people: the ball hops along six empty seats until somebody takes it
  U.finding = o => {
    const t = h('p', { class: 'dis on-find', role: 'status' }, 'LOOKING FOR PEOPLE'), row = h('div', { class: 'on-hop', 'aria-hidden': 'true' }, h('span', { class: 'on-ball' }, h('i')), [0, 1, 2, 3, 4, 5].map(i => h('u', { style: `--i:${i}` })))
    U.panel(h('div', { class: 'label box pause on-fbox' }, h('div', { class: 'in' }, row, t, h('nav', {}, btn('CANCEL', () => U.close(), 'alt sm back def nf', '', 'bFindNo')))), o.cancel)
    // hit: true when a lobby is found, the seats light up
    return { say(s, hit = /^FOUND/.test(s)) { if (t.textContent !== s) { t.textContent = s; t.classList.remove('on-new'); void t.offsetWidth; t.classList.add('on-new') } row.classList.toggle('on-hit', !!hit) } }
  }

  // ---- the vote. Three posters hang from a burning fuse, the pictures of the voters sit on them
  U.voteTime = how => calm() ? 1600 : LONG[how] || LONG.random
  U.vote = o => {
    const mine = w => Array.isArray(o.me) ? o.me.includes(w) : w === o.me, ids = o.ballot.filter((v, i, a) => a.indexOf(v) === i), cards = new Map(), people = new Map()
    let end = performance.now() + (o.left || 0) * 1000, full = Math.max(1, o.left || 1), pend = null, over = false, sec = -1, fresh = true, fit = null
    const say = h('p', { class: 'on-say', role: 'status' }), head = h('h2', { class: 'dis' }, 'WHERE DO WE PLAY?'), num = h('b', { class: 'num on-sec', role: 'timer', 'aria-label': 'Seconds left' }), cord = h('i'), think = h('div', { class: 'on-think', hidden: true }, h('span', {}, 'Still thinking'), h('span', { class: 'on-seats' })), rays = h('div', { class: 'on-rays', 'aria-hidden': 'true' })
    const stamp = () => h('em', { class: 'on-stamp dis' }, 'YOUR PICK'), poster = (id, ...k) => { const m = mapOf(id), p = pic(id), name = h('b', { class: 'dis' }, m.name), line = h('span', { class: 'on-line' }, m.line || ''); return { p, name, line, set(i) { const q = mapOf(i); p.set(i); name.textContent = q.name; line.textContent = q.line || '' }, kids: [p, name, line, ...k] } }
    const choose = id => { if (over || mineNow() === id) return; pend = { id, at: performance.now() }; o.pickMap(id); paint() }
    const make = (id, e, seats) => { const c = { id, e, seats, name: id === SUR ? 'a surprise' : mapOf(id).name }; e.addEventListener('click', () => choose(id)); cards.set(id, c); return e }
    const posters = h('div', { class: 'on-posters', style: `--n:${ids.length}` }, ids.map((id, i) => { const seats = h('span', { class: 'on-seats' }), q = poster(id, seats, stamp()); return make(id, h('button', { class: 'on-p' + (i ? '' : ' def'), type: 'button' }, q.kids), seats) }))
    const sur = (() => { const seats = h('span', { class: 'on-seats' }); return make(SUR, h('button', { class: 'on-sur', type: 'button' }, h('span', { class: 'on-deck', 'aria-hidden': 'true' }, MAPS.slice(0, 3).map(m => pic(m.id)), h('b', { class: 'dis' }, '?')), h('span', { class: 'on-st' }, h('b', { class: 'dis' }, 'SURPRISE ME'), h('span', { class: 'on-line' }, `One of all ${MAPS.length} maps`)), seats, stamp()), seats) })()
    const low = h('div', { class: 'on-low' }, o.leave ? btn('LEAVE', o.leave, 'alt sm nf back', '', 'bVLeave') : null, sur, think), root = h('div', { class: 'scr on-vote' }, rays, h('div', { class: 'on-top' }, h('div', {}, head, say), num), h('div', { class: 'on-fuse', 'aria-hidden': 'true' }, cord), posters, low)
    let list = []; const mineNow = () => pend?.id ?? list.find(v => mine(v.who))?.id ?? ''
    const T = (e, t) => { if (e.textContent !== t) e.textContent = t }

    // a picture is one element for the whole vote. It moves into its new seat and hops there from the old place
    function face(v) { let f = people.get(v.who); const k = JSON.stringify([v.look, v.name]); if (!f) { f = { e: h('span', { class: 'on-v' }), at: null }; people.set(v.who, f) } if (f.k !== k) { f.k = k; f.e.textContent = ''; f.e.append(avatar(v.look || null, { label: v.name })); f.e.title = v.name || '' } f.e.classList.toggle('on-me', mine(v.who)); return f }
    // f: a person, a: where the picture was a moment ago. A jump from card to card flies on top of everything, as a copy, because every poster is a layer of its own (opacity hides the original, visibility would hide the clip path the copy shares with it). draw() comes four times a second: a jump that runs goes on
    function hop(f, a) {
      const e = f.e, key = [f.at, e.offsetLeft, e.offsetTop].join(); if (f.key === key) return; f.key = key; f.land?.(); for (const q of e.getAnimations()) q.cancel(); const b = e.getBoundingClientRect(); if (!b.width || calm()) return
      if (!a) { e.animate([{ transform: 'translateY(-60%) scale(0)' }, { transform: 'scale(1.18)', offset: .7 }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); return } const dx = a.left - b.left, dy = a.top - b.top, up = Math.max(b.height * 1.1, 34); if (Math.hypot(dx, dy) < 2) return
      if (Math.abs(dx) < b.width * 2 && Math.abs(dy) < 3) { e.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' }); return }
      const r = root.getBoundingClientRect(), c = e.cloneNode(true); c.classList.add('on-fly'); c.setAttribute('aria-hidden', 'true'); c.style.cssText = `left:${b.left - r.left}px;top:${b.top - r.top}px;width:${b.width}px;height:${b.height}px`; root.append(c); e.style.opacity = 0; f.fly = c; f.land = () => { f.land = f.fly = null; c.remove(); e.style.opacity = '' }
      c.animate([{ transform: `translate(${(a.left + a.right - b.left - b.right) / 2}px,${(a.top + a.bottom - b.top - b.bottom) / 2}px) scale(${a.width / b.width * 1.05},${a.width / b.width * .9})`, easing: 'cubic-bezier(.2,.7,.5,1)' }, { transform: `translate(${dx / 2}px,${Math.min(0, dy) - up * .7}px) rotate(${dx > 0 ? -14 : 14}deg) scale(1.12)`, offset: .48, easing: 'cubic-bezier(.5,0,.8,.4)' }, { transform: 'scale(1.14,.84)', offset: .86 }, { transform: 'none' }], { duration: 460 }).onfinish = () => { if (f.fly === c) f.land() } }
    function paint() {
      const now = performance.now(); if (pend && (now - pend.at > 2500 || list.some(v => mine(v.who) && v.id === pend.id))) pend = null
      const L = list.map(v => ({ ...v, id: pend && mine(v.who) ? pend.id : v.id })), was = new Map([...people].map(([w, f]) => [w, f.e.isConnected ? (f.fly || f.e).getBoundingClientRect() : null])), here = new Set(L.map(v => v.who))
      for (const [w, f] of people) if (!here.has(w)) { f.land?.(); f.e.remove(); people.delete(w) }
      let news = ''; const to = L.map(v => { const f = face(v), c = cards.get(v.id), seat = c ? c.seats : think.lastChild; if (f.at !== (c ? v.id : '')) { if (c && !fresh) news = (mine(v.who) ? f.at ? 'You switched to ' : 'You want ' : (v.name || 'Somebody') + (f.at ? ' switched to ' : ' wants ')) + c.name + '.'; f.at = c ? v.id : '' } return [f, seat, v.who] })
      for (const [f, seat] of to) if (f.e.parentNode !== seat) seat.append(f.e)
      think.hidden = !think.lastChild.childElementCount; const cur = mineNow()
      for (const c of cards.values()) { const n = L.filter(v => v.id === c.id).length, my = c.id === cur; c.e.classList.toggle('on-my', my); c.e.setAttribute('aria-pressed', String(my)); c.e.setAttribute('aria-label', `${c.id === SUR ? 'Surprise me, any map' : c.name}. ${n === 1 ? '1 vote' : n + ' votes'}${my ? '. Your pick' : ''}`) }
      if (!fresh) for (const [f, , w] of to) hop(f, was.get(w)); if (news) { T(say, news); if (!/^You/.test(news)) au.ui('move') } fresh = false }

    // ---- the clock. Between two calls of draw() it runs by itself
    function tick() { if (!root.isConnected || over) return; const l = Math.max(0, (end - performance.now()) / 1000), n = Math.ceil(l - .02); cord.style.width = Math.min(100, l / full * 100) + '%'; if (n !== sec) { sec = n; T(num, String(Math.max(0, n))); num.classList.toggle('on-hot', n <= 5); if (n <= 3 && n > 0) au.ui('count', n) } requestAnimationFrame(tick) }

    // ---- the end: the winner comes to the middle, the others fall. SURPRISE ME leafs through all maps first
    function middle(e, big) { const s = root.getBoundingClientRect(), cs = getComputedStyle(root), t = root.querySelector('.on-top').getBoundingClientRect().bottom + 10, b = s.bottom - (parseFloat(cs.paddingBottom) || 0) - 12, w = e.offsetWidth, k = Math.min(big, (b - t) / e.offsetHeight, (s.width - 40) / w); e.style.transform = 'none'; const r = e.getBoundingClientRect(); return `translate(${(s.left + s.right) / 2 - (r.left + r.right) / 2}px,${(t + b) / 2 - (r.top + r.bottom) / 2}px) scale(${k})` }
    function rise(e) { fit = () => { const a = e.style.transition; e.style.transition = 'none'; const to = middle(e, 1.45); e.style.transform = to; void e.offsetWidth; e.style.transition = a }; const from = getComputedStyle(e).transform; e.style.transition = 'none'; const to = middle(e, 1.45); e.style.transform = from === 'none' ? 'none' : from; void e.offsetWidth; e.style.transition = ''; e.style.transform = to; e.classList.add('on-win'); root.classList.add('on-lit') }
    // the light jumps between the maps in question and gets slower
    async function blink(among, id) { const l = among.map(i => cards.get(i)?.e).filter(Boolean), w = l.indexOf(cards.get(id)?.e); if (l.length < 2 || w < 0 || calm()) return; const n = l.length * Math.ceil(7 / l.length) + w; for (let i = 0; i <= n; i++) { for (const e of l) e.classList.toggle('on-spot', e === l[i % l.length]); au.ui('move'); await wait(60 + 190 * (i / n) ** 2.4); if (!root.isConnected) return } for (const e of l) e.classList.remove('on-spot') }
    // a poster of its own that starts where e is, with the voters of e on it
    function grow(q, e, seats) { const g = h('div', { class: 'on-p on-big' }, q.kids, seats), s = e.getBoundingClientRect(); root.append(g); const b = g.getBoundingClientRect(); g.style.transition = 'none'; g.style.transform = `translate(${(s.left + s.right - b.left - b.right) / 2}px,${(s.top + s.bottom - b.top - b.bottom) / 2}px) scale(.35)`; void g.offsetWidth; return g }
    async function finish(id, how, L) {
      over = true; pend = null; const n = new Map(); for (const v of L) if (cards.has(v.id)) n.set(v.id, (n.get(v.id) || 0) + 1); const top = Math.max(0, ...n.values()), first = [...n.keys()].filter(k => n.get(k) === top), m = mapOf(id), c = cards.get(id)
      how ||= !n.size ? 'nobody' : !first.includes(id) || !c ? 'random' : first.length > 1 ? 'tie' : 'votes'; if (!c) how = 'random'
      for (const f of people.values()) f.land?.(); for (const q of cards.values()) q.e.disabled = true; U.focus(null); root.classList.add('on-over'); cord.style.width = '0%'; num.textContent = ''; think.hidden = true
      T(head, { votes: 'THAT IS THE ONE', tie: 'A TIE', nobody: 'NOBODY VOTED', random: 'SURPRISE' }[how]); T(say, { votes: top === 1 ? 'One vote was enough.' : `${top} votes for ${m.name}.`, tie: 'The last spark decides.', nobody: 'So the last spark decides.', random: 'It could be any of them.' }[how])
      const fall = keep => { let i = 0; for (const q of cards.values()) if (q.e !== keep) { q.e.style.setProperty('--r', [-9, 7, -5, 4][i % 4] + 'deg'); q.e.style.transitionDelay = i++ * 50 + 'ms'; q.e.classList.add('on-fall') } }
      if (how !== 'random') { if (how !== 'votes') await blink(how === 'tie' ? first : ids, id); if (!root.isConnected) return; if (innerWidth > innerHeight) { fall(c.e); rise(c.e) } else { const b = grow(poster(id), c.e, c.seats); fall(null); rise(b) } T(say, how === 'votes' ? say.textContent : `The spark says ${m.name}.`); au.ui('ready'); return }
      // leafing: a fresh poster grows out of SURPRISE ME
      const seats = cards.get(SUR).seats, l = shuffle(MAPS.filter(q => q.id !== id).map(q => q.id)), q = poster(l[0] || id), big = grow(q, sur, seats); fall(null)
      if (calm() || !l.length) { q.set(id); rise(big) } else { rise(big); root.classList.remove('on-lit'); big.classList.remove('on-win')
        for (let i = 0; i <= FLIPS; i++) { q.set(i === FLIPS ? id : l[i % l.length]); q.p.animate([{ transform: 'rotateX(70deg)' }, { transform: 'none' }], { duration: 90 }); au.ui('move'); if (i < FLIPS) await wait(65 + 290 * (i / FLIPS) ** 2.6); if (!root.isConnected) return } big.classList.add('on-win'); root.classList.add('on-lit') }
      T(say, `You go to ${m.name}.`); au.ui('ready') }

    U.show('vote', root); say.textContent = 'Pick a poster. You can change your mind until the fuse is gone.'; paint(); requestAnimationFrame(tick)
    const re = () => { if (!root.isConnected) return removeEventListener('resize', re); fit?.() }; addEventListener('resize', re)
    return { draw(d) { if (over || !root.isConnected) return; list = (d.votes || []).slice(0, 6); if (d.left !== undefined) { const e = performance.now() + d.left * 1000; if (Math.abs(e - end) > 350) end = e; if (d.left > full) full = d.left } paint(); if (d.done) finish(d.done, d.how, list) } } }

  // ---- the picker of a private lobby: everything at a glance, one tap chooses and closes
  U.maps = o => {
    const go = id => { id === VOTE && typeof o.vote === 'function' ? o.vote() : o.set(id); U.close() }, tile = (id, art, name, line) => { const c = o.cur === id; return h('button', { class: 'on-tile' + (c ? ' on-cur def' : ''), type: 'button', 'aria-pressed': String(c), 'aria-label': name + '. ' + line + (c ? '. Chosen now' : ''), onclick: () => go(id) }, art, h('b', { class: 'dis' }, name), h('span', { class: 'on-line' }, line), c ? h('em', { class: 'on-stamp dis' }, 'NOW') : null) }
    const ask = h('span', { class: 'on-pic on-art on-q' }, h('b', { class: 'dis' }, '?')), vote = h('span', { class: 'on-pic on-art on-hands' }, [0, 1, 2].map(i => h('i', {}, h('u'), i === 1 ? h('u') : null)))
    U.panel(box('PICK A MAP', h('div', { class: 'on-grid' }, MAPS.map(m => tile(m.id, pic(m.id), m.name, m.line || '')), tile(RANDOM, ask, 'RANDOM', 'A new one every match.'), o.vote === false ? null : tile(VOTE, vote, 'EVERYBODY VOTES', 'Before every match.')), h('div', { class: 'acts' }, btn('BACK', () => U.close(), 'alt sm nf back' + (MAPS.some(m => m.id === o.cur) || [RANDOM, VOTE].includes(o.cur) ? '' : ' def'), '', 'bMapNo'))), o.back)
    root().classList.add('on-mbox') }
  const root = () => document.querySelector('#ui .pan .box')
}
