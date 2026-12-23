// The explosions one gets in the shop, from the pass and on the trophy road. Every one is { light, sp, run }: light colours the hoop, sp are its spark colours, run(F, P, power, o) does the whole blast with the building blocks of fx.js.
// power: 1 a basket, 1.5 a three, 2 a dunk, 3 a KABOOM. o = { q: root of power, dir: 1 or -1 to the hoop, floor, quiet }
import { A } from './blasts_a.js'
import { B } from './blasts_b.js'
import { C } from './blasts_c.js'
export const BLASTS = { ...A, ...B, ...C }
