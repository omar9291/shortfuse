// Everything a player gets to own: explosions, dunks, celebrations, emotes. Names, prices and where each one comes from. No screen and no pictures in here.
// The first letter of an id tells the kind: x explosion after a basket, d dunk, w celebration, e emote. An item that nobody has drawn yet stays hidden, see ready() in cosmetics.js.
export const RARE = { c: { name: 'COMMON', cost: 250, col: '#5fa844' }, r: { name: 'RARE', cost: 500, col: '#1f6fd0' }, e: { name: 'EPIC', cost: 1000, col: '#8a35c8' }, l: { name: 'LEGENDARY', cost: 2000, col: '#f2b233' } }
export const KINDS = [['x', 'EXPLOSIONS'], ['d', 'DUNKS'], ['w', 'CELEBRATIONS'], ['e', 'EMOTES']], KIND = { x: 'EXPLOSION', d: 'DUNK', w: 'CELEBRATION', e: 'EMOTE' }
const it = (id, name, r, from, line, more = {}) => ({ id, k: id[0], name, r, from, line, ...more })
// from: start = everybody has it, shop = for sparks, pass and road = to earn
export const ITEMS = [
  it('x_popcorn', 'POPCORN', 'c', 'shop', 'Buttered. Slightly burnt.'), it('x_confetti', 'PARTY POPPER', 'c', 'shop', 'Somebody has to sweep that up.'), it('x_pillow', 'PILLOW FIGHT', 'c', 'shop', 'No goose was asked.'),
  it('x_bubbles', 'SOAP STORM', 'r', 'shop', 'The cleanest blast in the league.'), it('x_hearts', 'HEARTBREAKER', 'r', 'shop', 'For the team you beat most.'), it('x_tnt', 'OLD DYNAMITE', 'r', 'shop', 'Found in the back of the factory.'),
  it('x_twister', 'TWISTER', 'e', 'shop', 'Hold on to your hat.'), it('x_jackpot', 'JACKPOT', 'e', 'shop', 'It pays out in noise.'), it('x_disco', 'DISCO BALL', 'e', 'shop', 'The seventies called.'),
  it('x_meteor', 'METEOR', 'l', 'shop', 'It was on its way for a million years.'), it('x_hole', 'BLACK HOLE', 'l', 'shop', 'First it takes, then it gives.'),
  it('x_wave', 'TIDAL WAVE', 'r', 'pass', 'Mind the wet floor.'), it('x_volcano', 'VOLCANO', 'e', 'pass', 'Right under the hoop, of all places.'), it('x_galaxy', 'GALAXY', 'e', 'pass', 'Three arms, one basket.'), it('x_phoenix', 'PHOENIX', 'l', 'pass', 'It gets up again. Every time.'),
  it('x_ghost', 'GHOST SHIFT', 'r', 'road', 'The night workers never left.'), it('x_laser', 'LASER SHOW', 'e', 'road', 'Please do not look into it.'), it('x_crown', 'KING OF THE HOOP', 'l', 'road', 'Heavy is the head.'),

  it('d_spin', 'SPIN CYCLE', 'c', 'shop', 'The way Nana does it.', { style: 'spin' }), it('d_cannon', 'CANNONBALL', 'c', 'shop', 'The way Brrr does it.', { style: 'cannon' }), it('d_windmill', 'WINDMILL', 'c', 'shop', 'The way Telly does it.', { style: 'windmill' }),
  it('d_behind', 'BEHIND THE BACK', 'r', 'shop', 'The way Octavia does it.', { style: 'behind' }), it('d_tomahawk', 'TOMAHAWK', 'r', 'shop', 'The way El Gallo does it.', { style: 'tomahawk' }), it('d_heli', 'HELICOPTER', 'r', 'shop', 'The way Needles does it.', { style: 'heli' }),
  it('d_scissor', 'SCISSOR KICK', 'r', 'shop', 'Cuts the air in two.', { style: 'd_scissor' }), it('d_flip', 'BACKFLIP', 'e', 'shop', 'Feet first, ball last.', { style: 'd_flip' }),
  it('d_chair', 'ARMCHAIR', 'r', 'pass', 'Take a seat. In the air.', { style: 'd_chair' }), it('d_hero', 'SUPERHERO', 'e', 'pass', 'One fist ahead, no cape.', { style: 'd_hero' }), it('d_cork', 'CORKSCREW', 'l', 'road', 'Two turns around two corners.', { style: 'd_cork' }),

  it('w_bow', 'TAKE A BOW', 'c', 'shop', 'Thank you, thank you.'), it('w_jacks', 'JUMPING JACKS', 'c', 'shop', 'Still not tired.'), it('w_robot', 'THE ROBOT', 'r', 'shop', 'Oil included.'), it('w_hips', 'HIP SWITCH', 'e', 'shop', 'Arms left, hips right. Faster.'),
  it('w_dj', 'DJ SET', 'r', 'pass', 'One hand on the ear.'), it('w_guitar', 'AIR GUITAR', 'e', 'pass', 'Ends with a big windmill.'), it('w_conduct', 'CONDUCTOR', 'r', 'road', 'The crowd plays, you wave.'), it('w_throne', 'THE THRONE', 'l', 'road', 'Sit down. You earned it.'),

  it('e_hey', 'HEY', 'c', 'start', 'A friendly wave.'), it('e_nice', 'NICE ONE', 'c', 'start', 'Clapping, and it is meant well.'),
  it('e_haha', 'HA HA', 'c', 'shop', 'Holding the belly.'), it('e_cry', 'BOO HOO', 'c', 'shop', 'Big drops.'), it('e_palm', 'FACEPALM', 'c', 'shop', 'Oh no. Oh no no.'), it('e_you', 'YOU AGAIN', 'c', 'shop', 'Two fingers, two eyes.'),
  it('e_shh', 'QUIET PLEASE', 'r', 'shop', 'Tell it to the other bench.'), it('e_zzz', 'WAKE ME UP', 'r', 'shop', 'When something happens.'), it('e_cluck', 'CHICKEN', 'r', 'shop', 'El Gallo is not amused.'),
  it('e_groove', 'GROOVE', 'e', 'shop', 'Eight counts, no mistakes.'), it('e_tick', 'TICK TOCK', 'e', 'shop', 'Taps the watch. It is burning.'),
  it('e_gg', 'GOOD GAME', 'c', 'pass', 'A hand on the heart.'), it('e_salute', 'SALUTE', 'r', 'pass', 'Yes, captain.'), it('e_chef', 'CHEF KISS', 'r', 'pass', 'Perfect. Simply perfect.'), it('e_fire', 'ON FIRE', 'e', 'road', 'Somebody blow that out.'),
]
const BY = new Map(ITEMS.map(q => [q.id, q])); export const itemOf = id => BY.get(id) || null
export const START = ITEMS.filter(q => q.from === 'start').map(q => q.id), costOf = q => RARE[q.r].cost

// ---- the pass. Every match brings XP, every 500 XP are one step. It costs nothing. Numbers are sparks
export const PASS = { id: 1, name: 'FIRST SPARK', xp: 500, extra: 50, steps: ['e_gg', 100, 'x_wave', 100, 'w_dj', 100, 'd_chair', 150, 'e_salute', 'x_volcano', 100, 150, 'e_chef', 100, 'w_guitar', 150, 100, 'd_hero', 150, 'x_galaxy', 150, 150, 200, 150, 200, 200, 200, 250, 300, 'x_phoenix'] }
// ---- the trophy road: the best trophies of all six characters together, a prize at every stop. What is reached stays, also when trophies get lost again
export const ROAD = [[20, 100], [50, 100], [90, 'x_ghost'], [140, 150], [200, 'w_conduct'], [280, 150], [370, 'e_fire'], [480, 200], [600, 'x_laser'], [750, 250], [950, 'd_cork'], [1200, 300], [1500, 'w_throne'], [1900, 400], [2400, 'x_crown'], [3000, 500], [3600, 600]]
// ---- what an outfit looks like: '' is what the character brings along
export const SLOTS = 4, PLAIN = () => ({ x: '', d: '', w: '', e: ['e_hey', 'e_nice', '', ''] })
// from the disk, from a link or from a stranger: only things that exist, each in its own place
export function readOutfit(d) { const o = PLAIN(); if (!d || typeof d !== 'object') return o; for (const k of ['x', 'd', 'w']) if (typeof d[k] === 'string' && itemOf(d[k])?.k === k) o[k] = d[k]; if (Array.isArray(d.e)) { const seen = new Set(); o.e = Array.from({ length: SLOTS }, (_, i) => { const id = d.e[i]; if (typeof id !== 'string' || itemOf(id)?.k !== 'e' || seen.has(id)) return ''; seen.add(id); return id }) } return o }

// ---- today's deals: three things from the shop for less. Everybody sees the same three, they change at midnight UTC
export const OFF = .7, dayOf = t => Math.floor(t / 864e5)
export function deals(t, has = () => true) {
  let s = Math.imul(dayOf(t) + 77, 2654435761) >>> 0; const rnd = () => { s = s + 0x6D2B79F5 >>> 0; let q = Math.imul(s ^ s >>> 15, s | 1); q ^= q + Math.imul(q ^ q >>> 7, q | 61); return (q ^ q >>> 14) >>> 0 }
  const l = ITEMS.filter(q => q.from === 'shop' && has(q.id)), out = []; while (out.length < 3 && l.length) { const other = l.filter(q => !out.some(o => o.k === q.k)), from = other.length ? other : l, q = from[rnd() % from.length]; out.push(q); l.splice(l.indexOf(q), 1) } return out.map(q => q.id) }
export const priceOf = (q, t, has) => deals(t, has).includes(q.id) ? Math.round(costOf(q) * OFF / 10) * 10 : costOf(q)
