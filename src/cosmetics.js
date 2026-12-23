// Which things are drawn already, and what to use when one is missing (an older or newer game on the other side)
import { BLASTS } from './blasts.js'
import { MOVES } from './moves.js'
import { DUNKS } from './dunks.js'
import { itemOf } from './items.js'
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k)
export const ready = id => { const q = itemOf(id); return !!q && (q.k === 'x' ? own(BLASTS, id) : q.k === 'd' ? !q.style.startsWith('d_') || own(DUNKS, q.style) : own(MOVES, id)) }
export { BLASTS, MOVES, DUNKS }
