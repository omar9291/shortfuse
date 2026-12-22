// All maps. A map changes how the place looks, never the rules. To add one: blender/maps/<id>.py, tools/courts/<id>.py, web/src/maps/<id>.js, one line here.
import yard from './maps/yard.js'
import neon from './maps/neon.js'
import frost from './maps/frost.js'
import forge from './maps/forge.js'
import fair from './maps/fair.js'
import moon from './maps/moon.js'
export const MAPS = [yard, neon, frost, forge, fair, moon]
export const RANDOM = 'random', VOTE = 'vote'
export const mapOf = id => MAPS.find(m => m.id === id) || MAPS[0]
export const isMap = id => MAPS.some(m => m.id === id)
export const mapFile = (m, f) => m.dir + (m.dir ? f : { 'arena.bin': 'arena.bin', 'info.json': 'arena.json', 'set.webp': 'arena_set.webp', 'far.webp': 'arena_far.webp', 'ground.webp': 'arena_ground.webp' }[f] || f)
export const thumb = id => `assets/${id === 'yard' ? 'maps/yard/' : mapOf(id).dir}thumb.webp`
// a random map, never the one played last when there is another
export const anyMap = (last = '', rnd = Math.random) => { const l = MAPS.filter(m => m.id !== last), a = l.length ? l : MAPS; return a[Math.min(a.length - 1, rnd() * a.length | 0)].id }
