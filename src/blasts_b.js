// Bought and earned explosions, second set: weather, money and things from space. The contract stands in blasts.js.
const R = Math.random, rr = (a, b) => a + (b - a) * R(), TAU = Math.PI * 2, Z = { x: 0, y: 0, z: 0 }, pick = a => a[R() * a.length | 0]
const memo = {}, pal = (F, k, d) => memo[k] ||= F.pal(d), by = (P, x, y = 0, z = 0) => ({ x: P.x + x, y: P.y + y, z: P.z + z })
// a line of light that stands still, drawn from both ends so that it is evenly bright. Up to about 1.5 m
const line = (F, a, b, c, o) => { for (const [s, e] of [[a, b], [b, a]]) F.spark(e, { x: (e.x - s.x) * .05, y: (e.y - s.y) * .05, z: (e.z - s.z) * .05 }, c, { g: 0, k: 1, len: 20, ...o }) }
// a gleam with four points, facing the camera
const gleam = (F, p, r, c, o) => { line(F, by(p, 0, -r), by(p, 0, r), c, o); line(F, by(p, -r * .7), by(p, r * .7), c, o) }

export const B = {
  // a tornado stands under the hoop, narrow on the floor and wide on top. Planks and papers go round in it, then it lets go
  x_twister: { light: '#ffe9b8', sp: ['#fff4d0', '#e8c078', '#a8e0ec'], run(F, P, w, { q, floor, quiet }) {
    const f = pal(F, 'twister', { hot: '#f2e2bc', mid: '#c9ae80', cool: '#927a5a', smoke: '#5e4f42', hotI: 1.1, midI: .9, coolI: .8, sp: this.sp, light: this.light, ring: '#ffe6b0', bits: [] })
    const H = 3.1 + 1.6 * q, T = 1.4, W = 9.5, rad = u => (.13 + .26 * u + 1.25 * u ** 2) * q, ax = (u, t) => P.x + Math.sin(t * 4.2 + u * 2.4) * .34 * u - .1, lo = t => Math.max(0, (t - 1.08) / .32) * .9, hi = t => Math.min(1, .2 + t / .2)
    const on = (u, a, t, k = 1) => ({ x: ax(u, t) + Math.cos(a) * rad(u) * k, y: .06 + u * H, z: P.z + Math.sin(a) * rad(u) * k })
    F.core(f, P, w, { floor, mark: 'scorch', flash: .5, puffs: 0, sparks: .12, rings: .8, smoke: 0, bits: 0 })
    // the funnel: storm cloud in rows, light on the left and dark on the right, darker bands that wind round the front of it, and curved gusts
    const lv = []; for (let u = 0; u < 1; u += Math.max(.05, rad(u) * .42 / H)) lv.push(u); for (let t = 0; t < T; t += .24) for (const u of lv) for (const x of u < .42 ? [0] : [-.58, .58, 0]) { const d = Math.max(t + R() * .1, (u - .2) * .2 + .01), s = (u < .42 ? 2.7 : 1.75) * rad(u) + .22; if (u < lo(d)) continue; F.soft({ x: ax(u, d) + x * rad(u), y: .12 + u * H, z: P.z }, { x: 0, y: .3, z: 0 }, x < 0 ? '#b4adb4' : x ? '#615b68' : '#8a8490', x < 0 ? '#9d96a0' : '#5a5461', { kind: 1, life: .46, s0: s * .9, s1: s, k: .01, a: 1, a2: .85, spin: -4, d }) }
    for (let i = 0; i < 30 + 26 * w; i++) { const t = R() * T, u = lo(t) + (hi(t) - lo(t)) * R() ** .8, a = rr(.1, 1.7), L = rr(.26, .36), v = rad(u) * 4.6, p = on(u, a, t, .9), lit = i % 3 === 0; F.soft(p, { x: -Math.sin(a + .6) * v, y: 1, z: Math.cos(a + .6) * v }, lit ? '#d2cccc' : '#4a4552', lit ? '#b4adb0' : '#443f4b', { kind: 1, life: L, s0: .16 + rad(u) * .42, s1: .2 + rad(u) * .6, k: .01, a: .8, a2: .5, spin: 4, d: t }) }
    const N = 7, st = .36, ng = 14 + 13 * w | 0; for (let i = 0; i < ng; i++) { const t = (i + R()) / ng * T, u = lo(t) + (hi(t) - lo(t)) * R() ** .6 * .92, a = i % 4 ? rr(-.3, .7) : R() * TAU, k = rr(1, 1.16), c = pick(['#fff6dc', '#ffe4ac', '#e4f4fa']); for (let j = 0; j < N; j++) { const s = on(u + j * .014, a + j * st, t, k), e = on(u + j * .014 + .02, a + (j + 1.4) * st, t, k); F.spark(e, { x: (e.x - s.x) * 2, y: (e.y - s.y) * 2, z: (e.z - s.z) * 2 }, c, { life: .19, w: .06 + .10 * u, len: .5, g: 0, k: 1, I: 1.5, d: t + j * .03 }) } }
    // things that go round: short straight pieces of flight, one after the other
    const S = .12, go = (kind, n, c, s0, s1) => { for (let j = 0; j < n; j++) { const u0 = rr(.3, .85), a0 = R() * TAU, sz = rr(s0, s1), col = pick(c), om = W * rr(.6, .8), rise = rr(-.05, .12); for (let t = rr(0, .1); t < T; t += S) { const p = on(u0 + rise * t, a0 + om * t, t, 1.3), e = on(u0 + rise * (t + S), a0 + om * (t + S), t + S, 1.3); F.bit(kind, p, { x: (e.x - p.x) / S, y: (e.y - p.y) / S, z: (e.z - p.z) / S }, col, { life: S * 1.16, size: sz, g: .01, spin: .8, d: t }) } } }
    go('plank', 4, ['#a8713c', '#d29a58'], .8, 1.2); go('cube', 2, ['#b5763a'], .42, .56); go('paper', 3 + 2 * w | 0, ['#ffffff', '#ffe6b0', '#e2412b'], .36, .54)
    // dust that the foot of it throws up
    if (floor) for (let i = 0; i < 16 + 12 * w; i++) { const a = R() * TAU, s = rr(1.4, 3.4) * q; F.soft({ x: P.x + Math.cos(a) * .3, y: .1, z: P.z + Math.sin(a) * .3 }, { x: Math.cos(a) * s - Math.sin(a) * s, y: rr(.4, 1.4), z: Math.sin(a) * s + Math.cos(a) * s }, '#e4cfa4', '#b89c74', { kind: 1, life: rr(.5, .9), s0: .4, s1: rr(.9, 1.6) * q, k: 3, a: .7, a2: 0, spin: 2, d: R() * T }) }
    // it lets go
    for (let i = 0; i < 20 + 20 * w; i++) { const u = rr(.4, 1), a = R() * TAU, s = rr(5, 11) * q; F.spark(on(u, a, T), { x: Math.cos(a) * s, y: rr(0, 3), z: Math.sin(a) * s }, pick(this.sp), { life: .5, w: .06, len: .05, g: 5, k: 3, I: 2.4, d: T }) }
    for (let i = 0; i < 5 + 3 * w; i++) { const a = R() * TAU, s = rr(3, 6) * q; F.bit(i % 2 ? 'cube' : 'plank', on(rr(.5, .9), a, T), { x: Math.cos(a) * s, y: rr(1, 4), z: Math.sin(a) * s }, pick(['#a8713c', '#d29a58']), { life: rr(1, 1.8), size: rr(.35, .7), d: T }) }
    for (let i = 0; i < 12 + 12 * w; i++) { const a = R() * TAU, s = rr(2, 6) * q; F.bit('paper', on(rr(.5, 1), a, T), { x: Math.cos(a) * s, y: rr(1, 4), z: Math.sin(a) * s }, pick(['#ffffff', '#ffe6b0', '#e2412b']), { mode: 2, life: rr(1.2, 2.2), size: rr(.2, .36), g: 3, k: 1.8, spin: 6, d: T }) }
    if (!quiet) F.after(T, () => { F.ring({ x: P.x, y: H * .7, z: P.z }, 2.6 * q, '#ffe6b0', { air: true, T: .4, I: .8 }); if (floor) F.ring(P, 3.4 * q, '#ffe6b0', { T: .5, I: .9 }) })
  } },

  // three reels stop on seven one after the other, bulbs run round the hoop and gold coins fountain out of it
  x_jackpot: { light: '#ffd94a', sp: ['#fff6b8', '#ffd21f', '#ffa012'], run(F, P, w, { q, dir, floor, quiet }) {
    const f = pal(F, 'jackpot', { hot: '#fff8d0', mid: '#ffc21c', cool: '#b8690c', smoke: '#5a3a14', sp: this.sp, light: this.light, ring: '#ffd94a', bits: [] })
    F.core(f, P, w, { floor, mark: 'scorch', flash: .5, puffs: 0, sparks: .3, rings: .8, smoke: 0, bits: 0 })
    // coins: solid ones that tumble and bounce, flat ones of light that rain
    for (let i = 0; i < Math.min(56, 16 + 14 * w); i++) { const a = R() * TAU, s = rr(1.2, 4.4) * q; F.bit('nut', by(P, 0, .1, .3), { x: Math.cos(a) * s - dir * .8, y: rr(3, 9.5) * (.8 + .2 * q), z: Math.sin(a) * s * .7 + .5 }, pick(['#ffc414', '#ffd84a', '#ffb000']), { life: rr(1.7, 2.2), size: rr(.36, .54), g: 16, spin: 13, I: 1.5, d: i % 3 ? .42 + R() * .4 : R() * .3 }) }
    for (let i = 0; i < 60 + 60 * w; i++) { const a = R() * TAU, s = rr(1, 5) * q; F.spark(by(P, 0, .1), { x: Math.cos(a) * s - dir * .8, y: rr(5, 11) * (.8 + .2 * q), z: Math.sin(a) * s * .8 - .3 }, pick(['#ffd21f', '#ffe88a', '#ffb400']), { life: 1.6, w: rr(.13, .22), len: .012, g: 15, k: .4, I: 2, c2: '#ff9a00', d: i % 3 ? .42 + R() * .5 : R() * .3 }) }
    // the sign: a dark board in a golden frame, a bulb on every tile of the frame, one in three lit in turn
    const sc = .42 + .38 * q, G = .40 * sc, C = by(P, -dir * .4, .75 + 1.05 * sc, 1.2), ed = [], L = 1.95; for (let j = 0; j < 5; j++) for (let i = 0; i < 11; i++) { const x = (i - 5) * G, y = (j - 2) * G, rim = !i || !j || i > 9 || j > 3; if (rim) ed.push([x, y, Math.atan2(y * 2, x)]); F.bit('cube', by(C, x, y, -.3), { x: 0, y: 0, z: 1 }, rim ? (i + j) % 2 ? '#ffb814' : '#e88a08' : '#3c0a1c', { mode: 1, life: L, size: G * 1.24, g: .3, k: 22, spin: 0, d: Math.abs(i - 5) * .012, I: rim ? .9 : .5 }) }
    ed.sort((a, b) => a[2] - b[2]); for (let s = 0; s < 9; s++) ed.forEach(([x, y], i) => { if ((i + s) % 3 === 0) F.soft(by(C, x, y, .24), Z, ['#ff5a3a', '#ffe27a', '#ffffff'][s % 3], '#ffb03a', { life: .2, s0: G * 1.3, s1: G * 1.7, I: 3, add: true, d: .08 + s * .14 }) })
    ;[-3, 0, 3].forEach((x, j) => { x *= G; const d = .12 + j * .16, a = by(C, x - G * .92, G * .95, .3), c = by(C, x + G * .92, G * .95, .3), e = by(C, x - G * .3, -G * 1.15, .3); for (let m = 0; m < 2; m++) for (let r = 0; r < 5; r++) { const o = { life: 1, w: (m ? .42 : 1) * G, I: m ? 3.2 : 1.9, d: d + r * (.26 - j * .02) }; line(F, a, c, m ? '#fff0a0' : '#ff2a14', o); line(F, c, e, m ? '#fff0a0' : '#ff2a14', o) } F.soft(by(C, x, 0, .3), Z, '#ffe27a', '#ff8a1a', { life: .18, s0: 1, s1: 6 * G, I: 1.1, add: true, d }) })
    // the big win: a star of light behind the sign
    if (w > 2.4) for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, c = Math.cos(a), s = Math.sin(a); for (let k = 0; k < 2; k++) line(F, by(C, c * (2.5 + k * 1.2), s * (1.5 + k * 1.2), -.5), by(C, c * (3.8 + k * 1.2), s * (2.8 + k * 1.2), -.5), i % 2 ? '#ffd21f' : '#fff6b8', { life: .5, w: .24, I: 1.8, d: .46 + k * .06 + i % 2 * .22 }) }
    if (!quiet) for (let i = 0; i < 3; i++) F.after(.12 + i * .16, () => F.ring(by(P, 0, 0, .3), (1.4 + i * .8) * q, ['#ff5a2a', '#ffe27a', '#ffd21f'][i], { air: true, T: .35, I: .7 }))
  } },

  // a mirror ball hangs at the rim, its beams turn over the court and its dots run over the floor. Then it falls to pieces
  x_disco: { light: '#ff9af0', sp: ['#ff4ad0', '#4ad8ff', '#ffe04a', '#7dff6a'], run(F, P, w, { q, floor, quiet }) {
    const f = pal(F, 'disco', { hot: '#ffffff', mid: '#ff7ae0', cool: '#6a3ae0', smoke: '#3a2a5a', sp: this.sp, light: this.light, ring: '#ffb8f4', bits: [] }), cs = this.sp, T = 1.2, r = .36 + .33 * q, C = by(P, 0, 1 + r * .4, .2), W = 2.2
    F.core(f, P, w, { floor, mark: '', flash: .45, puffs: 0, sparks: .3, rings: .7, smoke: 0, bits: 0 })
    // the ball: tiles on circles of latitude, only those the camera can see, and the cord it hangs on
    for (let j = 0; j < 7; j++) { const la = (j - 3) * .43, m = Math.round(13 * Math.cos(la)) || 1; for (let i = 0; i < m; i++) { const a = (i + j % 2 * .5) / m * TAU, d = { x: Math.cos(a) * Math.cos(la), y: Math.sin(la), z: Math.sin(a) * Math.cos(la) }; if (d.z > -.25) F.bit('cube', C, d, pick(['#5c6c92', '#8c9cc0', '#dfe8ff', '#dfe8ff', '#b07ad0', '#5aa8d8']), { mode: 1, life: T * 1.14, size: r * .56, g: r * .86, k: 16, spin: 0, I: .55 }) } }
    for (let i = 0; i < 3; i++) line(F, by(C, 0, r * 1.1 + i * 1.3), by(C, 0, r * 1.1 + 1.4 + i * 1.3), '#cfd8f0', { life: T, w: .05, I: 1 })
    // glints that run over it, now and then a star
    for (let i = 0; i < 56 + 34 * w; i++) { const t = R() * T, la = rr(-1.2, 1.2), a = rr(.2, 2.9), c = Math.cos(la) * r * 1.12; F.spark(by(C, Math.cos(a) * c, Math.sin(la) * r * 1.12, Math.sin(a) * c), { x: -Math.sin(a) * W * c, y: 0, z: Math.cos(a) * W * c }, i % 3 ? '#ffffff' : pick(cs), { life: .26, w: r * .22, len: 0, g: 0, k: .5, I: 3.4, d: t + .06 }) }
    for (let i = 0; i < 9; i++) gleam(F, by(C, rr(-.75, .75) * r, rr(-.6, .8) * r, r * 1.15), r * rr(.45, .8), i % 2 ? '#ffffff' : pick(cs), { life: .26, w: r * .13, I: 3, d: .08 + i * .12 })
    // beams, set anew every tenth of a second
    const nb = 5 + w | 0; for (let b = 0; b < nb; b++) for (let t = .06; t < T; t += .1) { const a = b / nb * TAU + W * .8 * t, e = b % 2 ? -.36 : .28 + .14 * (b % 3), d = { x: Math.cos(a) * Math.cos(e), y: Math.sin(e), z: Math.sin(a) * Math.cos(e) }; for (let s = 0; s < 4; s++) { const L = r + 1.05 + s * 1.05 * (.7 + .3 * q); F.spark(by(C, d.x * L, d.y * L, d.z * L), { x: d.x * .5, y: d.y * .5, z: d.z * .5 }, cs[b % 4], { life: .2, w: .16 + s * .13, len: 3.6, g: 0, k: 1, I: 1.35 - s * .2, d: t }) } }
    // dots on the floor
    if (floor) for (let g = 0; g < 3; g++) { const R0 = (1.5 + g * 1.4) * (.6 + .4 * q), m = 8 + g * 4, v = (g % 2 ? -1 : 1) * 1.1; for (let i = 0; i < m; i++) for (let t = .08; t < T; t += .28) { const a = i / m * TAU + v * t; F.spark({ x: P.x + Math.cos(a) * R0, y: .14, z: P.z + Math.sin(a) * R0 }, { x: -Math.sin(a) * v * R0, y: 0, z: Math.cos(a) * v * R0 }, cs[(i + g) % 4], { life: .38, w: .26, len: .07, g: 0, k: .3, I: 2.2, d: t }) } }
    // it breaks
    for (let i = 0; i < 12 + 10 * w; i++) { const d = F.sph(), s = rr(3, 7) * q; F.bit('cube', by(C, d.x * r * .8, d.y * r * .8, d.z * r * .8), { x: d.x * s, y: d.y * s * .7 + 2, z: d.z * s }, pick(['#e8eefc', '#b8c6e0', '#ff8ae4', '#8ae4ff']), { life: rr(1, 1.7), size: rr(.16, .32), d: T * .97 }) }
    for (let i = 0; i < 30 + 32 * w; i++) { const d = F.sph(), s = rr(4, 11) * q; F.spark(C, { x: d.x * s, y: d.y * s, z: d.z * s }, pick(cs), { life: .7, w: .12, len: .02, g: 4, k: 2.6, I: 3, d: T }) }
    F.soft(C, Z, '#ffffff', '#ff9af0', { life: .22, s0: 1.5 * q, s1: 3.4 * q, I: 1.6, add: true, d: T }); if (!quiet) F.after(T, () => F.ring(C, 2.6 * q, '#ffb8f4', { air: true, T: .4 }))
  } },

  // a burning rock comes down over the open court with a long tail and hits the hoop: crater, shock wave, hot stones
  x_meteor: { light: '#ffb35a', sp: ['#fff2b0', '#ff9a22', '#ff4410'], run(F, P, w, { q, dir, floor, quiet }) {
    const f = pal(F, 'meteor', { hot: '#fff0b0', mid: '#ff7410', cool: '#8a1c06', smoke: '#241712', sp: this.sp, light: this.light, ring: '#ffb35a', bits: [['crystal', '#3a2219'], ['crystal', '#ff6a1a']], hotI: 3.4, midI: 2.6, coolI: 1.1 }), hot = pal(F, 'rock', { hot: '#fff6cc', mid: '#ffb02a', cool: '#ff6410', smoke: '#a8240a', hotI: 3.6, midI: 3, coolI: 2.2 })
    const T = .33, S = by(P, -dir * (7 + 1.2 * q), 6.2 + 1.2 * q, -.6), D = { x: P.x - S.x, y: P.y - S.y, z: P.z - S.z }, on = u => ({ x: S.x + D.x * u, y: S.y + D.y * u, z: S.z + D.z * u }), sc = .5 + .42 * q, at = u => Math.max(0, u * T - .07)
    F.core(f, P, w, { floor: false, flash: .4, puffs: 0, sparks: .18, rings: .6, smoke: 0, bits: 0 }); F.skyFlash('#ff8a3a', .35 + .1 * w, .6)
    // the rock and its tail
    const kk = 3.2 / (1 - Math.exp(-3.2 * T)); for (let i = 0; i < 4; i++) { const o = F.sph(); F.puff(by(S, o.x * .2 * i, o.y * .2 * i, o.z * .2 * i), { x: D.x * kk, y: D.y * kk - .5, z: D.z * kk }, i ? hot : f, (i ? .62 - i * .06 : .74) * sc, i ? .46 : .5) }
    for (let i = 0; i < 4; i++) F.soft(S, { x: D.x / T, y: D.y / T, z: D.z / T }, '#ffe0a0', '#ff8a2a', { life: T * 1.05, s0: 2.6 * sc, s1: 3 * sc, k: .001, I: .7, add: true })
    for (let i = 0; i < 20 + 8 * w; i++) { const u = i / (20 + 8 * w), o = F.sph(); F.puff(by(on(u), o.x * .2, o.y * .2, o.z * .2), { x: D.x * .5 + o.x * .8, y: D.y * .5 + o.y * .8, z: o.z * .8 }, i % 3 ? hot : f, rr(.28, .5) * sc * (.55 + .6 * u), rr(.28, .42), at(u)) }
    for (let i = 0; i < 40 + 24 * w; i++) { const u = R(), o = F.sph(); F.soft(by(on(u), o.x * .2, o.y * .2, o.z * .2), { x: D.x * .3 + o.x, y: D.y * .3 + o.y, z: o.z }, '#ffb040', '#ff3408', { kind: i % 2 ? 4 : 0, life: rr(.25, .5), s0: 1.3 * sc * (.5 + .5 * u), s1: .3, k: 2, I: 1.7, add: true, d: at(u) }) }
    for (let i = 0; i < 40 + 35 * w; i++) { const u = R(), o = F.sph(), s = rr(.2, .9); F.spark(on(u), { x: D.x * s + o.x * 2, y: D.y * s + o.y * 2, z: D.z * s + o.z * 2 }, pick(this.sp), { life: rr(.4, .8), w: .07, len: .06, g: 3, k: 2, I: 4, d: at(u) }) }
    for (let i = 0; i < 14; i++) { const u = (i + R()) / 14; F.soft(on(u), { x: rr(-.3, .3), y: .5, z: rr(-.3, .3) }, '#4a362c', '#2c211c', { kind: 1, life: rr(.8, 1.2), s0: .4, s1: rr(.9, 1.4) * sc, a: .5, a2: 0, spin: rr(-1, 1), d: u * T + .1 }) }
    const hit = () => { F.core(f, P, w, { floor, mark: 'scorch', flash: 1.1, puffs: .5, sparks: .55, rings: 1.25, smoke: .5, bits: .6 })
      if (floor) { F.ring(P, 5.4 * q, '#ff8a3a', { T: .8, I: 1.4 }); const m = 14 + 5 * w | 0, r = 1.05 * q + .3; for (let i = 0; i < m; i++) { const a = i / m * TAU + rr(-.1, .1), c = Math.cos(a), s = Math.sin(a); F.bit('crystal', { x: P.x + c * r, y: -.1, z: P.z + s * r }, { x: c * .9, y: .8, z: s * .9 }, i % 3 ? '#4a2c20' : '#ff6a1a', { mode: 1, life: rr(1.4, 1.8), size: rr(.7, 1.15) * (.6 + .4 * q), g: .25, k: 20, spin: R() * 6, d: .04 }); for (let k = 0; k < 2; k++) F.soft({ x: P.x + c * r, y: .3, z: P.z + s * r }, { x: c * rr(8, 13) * q, y: .5, z: s * rr(8, 13) * q }, '#e0b48a', '#8a6a50', { kind: 1, life: rr(.5, .8), s0: .5, s1: rr(1.2, 1.9) * sc, k: 3.4, a: .6, a2: 0, spin: 1 }) } for (let i = 0; i < 24 + 16 * w; i++) { const a = R() * TAU, s = rr(12, 17) * q; F.spark({ x: P.x, y: .2, z: P.z }, { x: Math.cos(a) * s, y: rr(0, .8), z: Math.sin(a) * s }, pick(this.sp), { life: .6, w: .08, len: .05, g: 1, k: 2.4, I: 3.4 }) } }
      // hot stones, each with a burning trail behind it
      const n = 5 + 2 * w | 0; for (let i = 0; i < n; i++) { const a = (i + R() * .7) / n * TAU, s = rr(4.5, 7.5) * q, up = rr(2, 7.5) * (.7 + .3 * q); for (let k = 0; k < 7; k++) F.puff(P, { x: Math.cos(a) * s * (1 + k * .22), y: up * (1 + k * .16), z: Math.sin(a) * s * (1 + k * .22) }, k > 4 ? f : hot, (.07 + k * .024) * q, .5 + k * .05, k * .016) } }
    quiet ? hit() : F.after(T, hit)
  } },

  // everything falls into a dark ball with a thin bright ring, then it gives all of it back in a flat disc and two jets
  x_hole: { light: '#b48aff', sp: ['#ffffff', '#ffc078', '#9a6aff'], run(F, P, w, { q, floor, quiet }) {
    const f = pal(F, 'hole', { hot: '#ffffff', mid: '#b07aff', cool: '#4a1ac0', smoke: '#120a26', sp: this.sp, light: this.light, ring: '#c8a8ff', bits: [] }), dark = pal(F, 'dark', { hot: '#000000', mid: '#000000', cool: '#000000', smoke: '#0a0418' })
    const T = .68, r = .42 + .28 * q, C = by(P, 0, .15, .3), tx = .24, tz = .30, r0 = 2.4 + 1.3 * q
    F.core(f, P, w, { floor: false, flash: .3, puffs: 0, sparks: 0, rings: .5, smoke: 0, bits: 0 })
    // arms of light wind into it, drawn anew while they turn and shrink
    const na = w > 2.4 ? 4 : 3, N = 8, arm = (u, a, t) => { const x = r * 1.1 + (r0 * (1 - .45 * (t / T) ** 2) - r * 1.1) * u ** 1.25, b = a - 3 * (1 - u) ** 1.3 - 5.5 * t; return by(C, Math.cos(b) * x, Math.sin(b) * x * .9, Math.sin(b) * x * .25) }
    for (let t = 0; t < T - .06; t += .075) for (let a = 0; a < na; a++) for (let s = 0; s < N; s++) { const u = s / N; if (u < 1 - (t + .06) / .16) continue; const e = arm(u, a / na * TAU, t), p = arm(u + 1.5 / N, a / na * TAU, t); F.spark(e, { x: (e.x - p.x) * 3, y: (e.y - p.y) * 3, z: (e.z - p.z) * 3 }, ['#fff0d8', '#ffd09a', '#ffc078', '#e0a8ff', '#c08cff', '#9a6aff', '#8a5aff', '#7a4aff'][s], { life: .13, w: .20 - .13 * u, len: .333, g: 0, k: 1, I: 2.8, d: t }) }
    // sparks and loose things rush in from everywhere
    for (let i = 0; i < 24 + 20 * w; i++) { const d = F.sph(), x = r0 * rr(.8, 1.4), L = rr(.2, .3); F.spark(by(C, d.x * x, d.y * x, d.z * x), { x: -d.x * x / L, y: -d.y * x / L, z: -d.z * x / L }, pick(this.sp), { life: L, w: .06, len: .05, g: 0, k: .1, I: 3, d: R() * .4 }) }
    for (let i = 0; i < 8 + 5 * w; i++) { const d = F.sph(), x = r0 * rr(.7, 1.1), kind = pick(['plank', 'paper', 'crystal', 'nut']); F.bit(kind, by(C, d.x * x, d.y * x, d.z * x * .6), { x: -d.x, y: -d.y, z: -d.z * .6 }, pick(['#c89058', '#ffffff', '#ff7a4a', '#b89aff']), { mode: 1, life: rr(.4, .55), size: rr(.3, .55), g: x, k: 5.5, spin: R() * 6, d: R() * .2 }) }
    // the ball, the thin ring, and the flat rings of light that go round it
    F.puff(C, { x: 0, y: -.7, z: 0 }, dark, r * .8, 1.08, 0); for (let i = 0; i < 6; i++) F.soft(by(C, 0, 0, .1), Z, '#000000', '#000000', { life: T + .02, s0: r * 1.4, s1: r * 2.6, a: 1, d: .03 })
    for (let t = .06; t < T - .04; t += .1) for (let i = 0; i < 16; i++) { const a = (i + t * 9) / 16 * TAU, x = r * 1.2 * Math.min(1, .5 + t * 2.4), v = x * 3; F.spark(by(C, Math.cos(a) * x, Math.sin(a) * x, r * .5), { x: -Math.sin(a) * v, y: Math.cos(a) * v, z: 0 }, '#fff0dc', { life: .17, w: .10, len: .2, g: 0, k: .1, I: 3.4, d: t }) }
    for (let i = 0; i < 4; i++) F.soft(C, Z, '#b890ff', '#ff9a5a', { kind: 3, life: .34, s0: r * 2.8, s1: r * 3.3, I: .8, add: true, d: .08 + i * .12 })
    for (let i = 0; i < 40 + 44 * w; i++) { const t = .1 + R() * (T - .2), a = R() * TAU, x = r * [1.5, 1.85, 2.25][i % 3], v = 7; F.spark(by(C, Math.cos(a) * x, Math.sin(a) * x * -tz - Math.cos(a) * x * tx, Math.sin(a) * x), { x: -Math.sin(a) * v, y: -Math.cos(a) * v * tz + Math.sin(a) * v * tx, z: Math.cos(a) * v }, ['#fff0d0', '#ffb860', '#ff8a4a'][i % 3], { life: .17, w: .10, len: .09, g: 0, k: 1, I: 2.6, d: t }) }
    // and out again
    const out = () => { F.core(f, P, w, { floor, mark: 'scorch', flash: .8, puffs: 0, sparks: .1, rings: 0, smoke: 0, bits: 0 }); const M = P.clone(); M.x += tx * 9; M.y += 9; M.z += tz * 9; F.ring(C, 4.4 * q, '#c8a8ff', { air: true, T: .55, I: 2.2, n: M }); F.ring(C, 2.8 * q, '#ffc078', { air: true, T: .4, I: 1.8, n: M }); if (floor) F.ring(P, 3.4 * q, '#9a6aff', { T: .6, I: 1 })
      for (let i = 0; i < 70 + 70 * w; i++) { const a = R() * TAU, s = (i % 3 ? rr(13, 16) : rr(6, 12)) * q, c = Math.cos(a) * s, z = Math.sin(a) * s; F.spark(C, { x: c, y: -c * tx - z * tz + rr(-.2, .2), z }, i % 3 ? pick(['#ffffff', '#b48aff']) : '#ffc078', { life: 1, w: .14, len: .055, g: .2, k: 2.8, I: 4 }) }
      for (const s of [1, -1]) { for (let i = 0; i < 16 + 20 * w; i++) { const v = rr(4, 25) * (.7 + .3 * q) * s; F.spark(C, { x: v * tx + rr(-.3, .3), y: v, z: v * tz + rr(-.3, .3) }, pick(['#ffffff', '#c8b0ff', '#8a5aff']), { life: .9, w: .16, len: .08, g: 0, k: 2.4, I: 4 }) } for (let i = 0; i < 6; i++) { const v = s * (2 + i * 2.8) * (.7 + .3 * q); F.soft(C, { x: v * tx, y: v, z: 0 }, '#e0d0ff', '#7a4aff', { life: .55, s0: 1.3 * q, s1: .5, k: 2.4, I: 1.3, add: true }) } } }
    quiet ? out() : F.after(T, out)
  } },

  // a blue wave rises under the hoop, curls over to the open court and breaks there in white foam
  x_wave: { light: '#8ad8ff', sp: ['#ffffff', '#9be4ff', '#2f9cf0'], run(F, P, w, { q, dir, floor, quiet }) {
    const f = pal(F, 'wave', { hot: '#dff8ff', mid: '#48b8f4', cool: '#1c74d8', smoke: '#1050ac', hotI: 1.1, midI: 1, coolI: .9, sp: this.sp, light: this.light, ring: '#c8f0ff', bits: [] })
    const g = 26, H = 2.5 + 1.35 * q, vy = Math.sqrt(2 * g * H), tl = 2 * vy / g, reach = 3 + 1.8 * q, vx = reach / tl, x0 = P.x + dir * 1.1, wide = 1 + .5 * q, sz = .55 + .45 * q, E = .7, till = (k, d) => Math.min(tl * Math.sqrt(k), tl + .14 - d), V = (k, j = 0) => ({ x: -dir * vx * k * (1 + rr(-j, j)), y: vy * Math.sqrt(k) * (1 + rr(-j, j)), z: rr(-j, j) * 6 })
    // the place where the water comes up runs toward the open court too, so the whole wave travels
    const src = (d, b = 0) => ({ x: x0 - dir * (vx * .42 * d - b), y: .1, z: rr(-wide, wide) })
    F.core(f, P, w, { floor: false, flash: .4, puffs: 0, sparks: .15, rings: .4, smoke: 0, bits: 0 })
    for (let i = 0; i < 10 + 7 * w; i++) { const d = R() * .34; F.puff(src(d, rr(-.3, .8)), { x: -dir * rr(1, 5), y: rr(1, 8) * sz, z: rr(-.4, .4) }, f, rr(.28, .5) * sz, rr(.42, .55), d) }
    // the back of it stays low and dark, the curl goes over: thick below and thin at the lip
    for (let i = 0; i < 40 + 26 * w; i++) { const k = rr(.14, .74), d = R() * E; F.soft(src(d, rr(-.8, 1.8) * (1 - k) * sz), V(k, .02), pick(['#1558b4', '#1a6fd0', '#1c64c4']), '#154f9e', { kind: 1, life: till(k, d) * rr(.9, 1), s0: 1.7 * sz, s1: 1.4 * sz, g, k: .01, a: .95, a2: .75, spin: 1, d }) }
    for (let i = 0; i < 66 + 42 * w; i++) { const k = rr(.76, 1), d = R() * E; F.soft(src(d), V(k, .012), k > .92 ? '#66ccfa' : pick(['#1f7ede', '#2a92ea']), k > .92 ? '#4ab4f4' : '#1a6ccc', { kind: 1, life: till(k, d), s0: 1.5 * sz, s1: rr(.75, 1.05) * sz, g, k: .01, a: .95, a2: .8, spin: 1, d }) }
    if (floor) for (let i = 0; i < 12 + 7 * w; i++) F.soft(src(0, rr(-1.4, -.2)), { x: -dir * vx * rr(.4, .7), y: rr(0, .5), z: rr(-.6, .6) }, '#ffffff', '#cfeeff', { kind: 1, life: tl * rr(.8, 1), s0: .3, s1: rr(.5, 1) * sz, k: .3, a: .95, a2: .5, spin: 2, d: R() * .3 })
    // white foam on the lip and along the top, streaks along the curl
    for (let i = 0; i < 54 + 36 * w; i++) { const lip = i % 5 < 3, d = lip ? R() * .09 : R() * E; F.soft(src(d), V(rr(.98, 1.08), .015), '#ffffff', '#e4f8ff', { kind: 1, life: till(1.05, d) * rr(.95, 1.05), s0: .4, s1: (lip ? rr(.5, .95) : rr(.3, .55)) * sz, g, k: .01, a: 1, a2: .9, spin: 2, d }) }
    for (let i = 0; i < 50 + 48 * w; i++) { const d = R() * E; F.spark(src(d), V(rr(.76, 1.08), .01), pick(['#ffffff', '#c8f0ff', '#7fd4ff']), { life: till(1.2, d) * 1.1, w: .07, len: .08, g, k: .01, I: 1.3, d }) }
    for (let i = 0; i < 16 + 12 * w; i++) F.bit('drop', src(0), V(rr(.95, 1.2), .06), pick(['#3fa8f0', '#8fd8ff', '#ffffff']), { life: rr(1.3, 1.8), size: rr(.18, .36), g, spin: 4, d: R() * .2 })
    // it breaks
    const X = x0 - dir * reach, splash = (k, n) => { const p = { x: X, y: .2, z: P.z }; if (floor) F.ring(p, (1.6 + k) * q, '#c8f0ff', { T: .6 }); if (!k) F.light({ x: X, y: 1.5, z: 1 }, '#8ad8ff', 45 * w, .5)
      for (let i = 0; i < n * (24 + 18 * w); i++) { const a = R() * TAU, s = rr(1.5, 5) * q; F.spark({ x: X + rr(-.5, .5), y: .15, z: rr(-wide, wide) }, { x: Math.cos(a) * s - dir * 2.5, y: rr(3, 9) * (.7 + .3 * q), z: Math.sin(a) * s }, pick(this.sp), { life: .8, w: .09, len: .04, g: 16, k: .6, I: 2 }) }
      for (let i = 0; i < n * (10 + 7 * w); i++) { const a = R() * TAU, s = rr(1, 5) * q; F.soft({ x: X + rr(-.6, .6), y: .2, z: rr(-wide, wide) }, { x: Math.cos(a) * s - dir * 2.5, y: rr(1.5, 5.5), z: Math.sin(a) * s * .6 }, '#ffffff', '#bfe8ff', { kind: 1, life: rr(.45, .8), s0: .5, s1: rr(.9, 1.7) * sz, g: 7, k: 2, a: .9, a2: 0, spin: 1 }) }
      for (let i = 0; i < n * (5 + 4 * w); i++) { const a = R() * TAU, s = rr(2, 5) * q; F.bit('drop', { x: X, y: .3, z: rr(-wide, wide) }, { x: Math.cos(a) * s, y: rr(3, 7), z: Math.sin(a) * s }, pick(['#3fa8f0', '#8fd8ff']), { life: rr(.7, 1.1), size: rr(.18, .34), g: 16 }) } }
    // puddles: big drops upside down, sunk into the floor until only a flat glossy cap looks out. They dry up again
    if (floor) for (let i = 0; i < 4 + 2 * w; i++) { const x = X + dir * rr(-1.8, 3.4), z = rr(-1.5, 1.5) * wide, r = rr(2.6, 5) * sz, a = R() * TAU, d = tl - .3 + R() * .25; for (let k = 0; k < 3; k++) { const m = r * [1, .72, .5][k], o = k && r * .09, b = a + k * 2.2; F.bit('drop', { x: x + Math.cos(b) * o, y: -.284 * m, z: z + Math.sin(b) * o }, { x: 0, y: -1, z: 0 }, k ? '#5cb8f6' : '#2f95ea', { mode: 1, life: rr(2, 2.6), size: m, g: 0, k: 5, spin: 0, d }) } }
    if (quiet) return splash(0, 1); F.after(tl, () => splash(0, 1)); F.after(tl + .2, () => splash(1, .8))
  } },
}
