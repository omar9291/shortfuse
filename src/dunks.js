// Dunks that no character brings along. Every one is a function (T, o) that writes the pose of one moment and returns the hand that carries the ball: 'R', 'L' or 'both2'.
// o = { u: 0..1 from takeoff to rim, w: weight of the show in the middle, sl: 0..1 the slam, rig, slam(both, k): hands to the rim, turn(x, y, z): the whole body }
import { clamp, lerp, ss, hip, sr, cr, nr, HL, HR, PL, PR, FX, CU, FL, FR, FP, EL, BY, v3, v2 } from './pose.js'
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, hill = (a, b, c, d, x) => ss(a, b, x) * (1 - ss(c, d, x))
// a straight leg like a pendulum: a radians to the front, minus to the back
const leg = (T, F, a, out, up = 0) => v3(T, F, out, 1 - cos(a) * .98 + up, sin(a) * .98)

export const DUNKS = {
  // the legs kick past each other twice and stay wide open for a moment every time, the ball stays high in one hand
  d_scissor(T, o) {
    const { u, sl } = o, k = hill(.02, .14, .76, .92, u), c = cos(clamp((u - .12) / .60, 0, 1) * TAU), a = c * (1.5 - .5 * c * c) * 1.42 * k
    leg(T, FL, a, .06, .04 * k); leg(T, FR, -a, .06, .04 * k); v2(T, FP, .8, .8); v3(T, HR, .16, lerp(.5, 1.0, ss(0, .2, u)), .18); T[EL + 1] = .3; v3(T, HL, 1.0, .25 - .1 * a, .12 + a * .3); v3(T, PL, 0, -1, .2); T[cr + 1] = -a * .25; T[sr] = -.12 * k + .25 * sl; T[cr] = -.10 * k; T[nr] = -.15
    o.slam(false, sl); return 'R' },
  // a backflip in a tight ball, opens up over the rim, slams with both hands
  d_flip(T, o) {
    const { u, sl } = o, k = hill(.14, .30, .62, .76, u), op = hill(.66, .80, .84, .94, u); o.turn(-ss(.08, .80, u) * TAU, 0, 0)
    v3(T, FL, .10, .06 + .78 * k + .10 * op, .02 + .34 * k - .45 * op); v3(T, FR, .10, .06 + .78 * k + .10 * op, .02 + .34 * k - .45 * op); T[sr] = .55 * k - .30 * op + .30 * sl; T[cr] = .34 * k - .24 * op + .15 * sl; T[nr] = .30 * k - .2; const y = lerp(lerp(.7, -.20, k), .92, op), z = lerp(lerp(.45, .68, k), -.12, op); v3(T, HL, -.02, y, z); v3(T, HR, -.02, y, z); v3(T, PL, -.8, .1, .4); v3(T, PR, -.8, .1, .4); T[BY] += .22 * sin(clamp(u, 0, 1) * PI)
    o.slam(true, sl); return 'both2' },
  // sits in an armchair that is not there, one leg over the other, a hand behind the head, the ball on the other one, slams at the last moment
  d_chair(T, o) {
    const { u } = o, k = hill(.04, .20, .78, .91, u), sl = ss(.84, .96, u), R = o.rig.J['foot.L'].x / o.rig.Ll; o.turn(-.46 * k, 0, 0); T[BY] += .12 * k
    v3(T, FL, .02, .34 * k + .03, .30 * k); v3(T, FR, -.9 * R * k + .03, .54 * k + .03, .80 * k); v2(T, FP, .3, .1 + .4 * sin(u * 26) * k); T[sr] = .06 * k + .25 * sl; T[cr] = .10 * k + .1 * sl; T[nr] = .22 * k - .2; T[hip + 1] = -.05 * k
    v3(T, HL, lerp(.6, .02, k), lerp(.3, .62, k), lerp(.3, -.12, k)); v3(T, PL, -.4, 0, 1); T[EL] = 1.1 * k; T[CU] = .4; v3(T, HR, lerp(.3, .62, k), lerp(.5, -.12, k), lerp(.5, .62, k)); v3(T, PR, .1, 1, -.4); T[FX + 1] = -.7 * k; T[CU + 1] = .1; T[EL + 1] = .1
    o.slam(false, sl); return 'R' },
  // flies flat like a superhero: the fist with the ball ahead, the other arm along the body, legs straight behind. Long arms are at the rim early and wait there while the body comes after
  d_hero(T, o) {
    const { u, rig: r } = o, k = hill(.05, .22, .62, .88, u), far = r.J['uarm.L'].y - r.H + r.La + r.hand * .5, sl = Math.max(ss(.68, .90, u), 1 - ss(far * .72, far * 1.12, r.XX.rim.z)); o.turn(1.28 * k, 0, 0); T[BY] += .42 * hill(.05, .35, .60, .92, u)
    v3(T, FL, .02, -.02, -.12 * k); v3(T, FR, .03, .04 + .12 * k, -.42 * k); v2(T, FP, 1.2, 1.2); T[sr] = -.10 * k + .2 * sl; T[cr] = -.14 * k; T[nr] = -.80 * k - .2; T[cr + 1] = .22 * k; v3(T, HR, lerp(.2, .02, k), lerp(.5, 1.04, k), lerp(.45, .06, k)); v3(T, PR, 0, .2, 1); T[CU + 1] = .6; v3(T, HL, lerp(.7, .30, k), lerp(.2, -.92, k), lerp(.3, -.22, k)); v3(T, PL, -1, 0, 0); T[CU] = 1.5 * k
    o.slam(false, sl); return 'R' },
  // corkscrew: lies back on a slanted axis and spins twice around it while the axis swings to the other side, the ball draws the screw
  d_cork(T, o) {
    const { u, sl } = o, k = hill(.05, .24, .64, .86, u), q = o.rig.bt, p = lerp(-.75, .75, ss(.1, .8, u)), a = ss(.06, .84, u) * TAU * 2 - p, s = sin(a / 2), c = cos(a / 2); o.turn(-1.15 * k, p, 0); const { x, y, z, w } = q; q.set(x * c - z * s, y * c + w * s, z * c + x * s, w * c - y * s); T[BY] += .32 * k
    T[hip] = .20 * k; v3(T, FL, .40 * k + .04, .16 * k, -.05 * k); v3(T, FR, .02, .60 * k + .04, .34 * k); v2(T, FP, 1, .7); T[sr] = -.12 * k + .3 * sl; T[cr] = -.12 * k + .1 * sl; T[nr] = -.1; v3(T, HR, lerp(.2, .52, k), lerp(.6, .88, k), lerp(.4, .10, k)); v3(T, PR, -.3, .2, 1); v3(T, HL, 1.02, -.05, .05); v3(T, PL, 0, -.3, 1)
    o.slam(false, sl); return 'R' },
}
