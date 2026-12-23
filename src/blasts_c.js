// Six explosions one can earn: volcano, galaxy, phoenix, ghosts, laser show, crown. Shapes are drawn with particles that follow a path piece by piece.
const R = Math.random, rr = (a, b) => a + (b - a) * R(), PI = Math.PI, TAU = PI * 2, V = (x, y, z) => ({ x, y, z }), Z = V(0, 0, 0), pick = a => a[R() * a.length | 0], cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u) }, out = u => 1 - Math.pow(1 - cl(u), 3)
const w0 = Math.sqrt, pals = {}, pal = (F, id, d) => pals[id] ??= F.pal(d)
// from moment a to moment b along path p: start, speed and pull, so that a particle meets the path at both ends and in the middle (height only)
const leg = (p, a, b) => { const T = b - a, A = p(a), B = p(b), g = 8 * (p((a + b) / 2).y - (A.y + B.y) / 2) / (T * T); return [A, V((B.x - A.x) / T, (B.y - A.y) / T + g * T / 2, (B.z - A.z) / T), { d: a, life: T, g, k: .02 }] }
// the same for a fire ball, those always slow down and rise by themselves
const ball = (F, p, a, b, f, s) => { const T = b - a, d = (1 - Math.exp(-3.2 * T)) / 3.2, A = p(a), B = p(b); F.puff(A, V((B.x - A.x) / d, (B.y - A.y - .5 * (T - d)) / d, (B.z - A.z) / d), f, s, T, a) }
// cuts a..b into pieces of about T (a number or a function of the moment) that overlap by the share o, every particle at other moments, so that nothing blinks together
const legs = (a, b, T, o, f) => { const len = t => T.call ? T(t) : T; let t = a, L = len(t) * rr(.45, 1); while (t < b - .04) { const e = Math.min(b, t + L); f(t, e); if (e >= b) break; t = e - L * o; L = len(t) } }
// table of [time, value], soft steps between them
const key = (K, t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) return mix(K[i - 1][1], K[i][1], ss(K[i - 1][0], K[i][0], t)); return K[K.length - 1][1] }
// a still, straight line of light from a to b, brightest at b: a spark that hardly moves but has a very long streak, more of them in a row when it is long
const line = (F, a, b, c, o, gap = 1.5) => { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z) || .01, n = Math.ceil(l / gap), s = n > 1 ? 1.6 / gap : 1, v = V(x / l * .3, y / l * .3, z / l * .3); for (let i = 1; i <= n; i++) F.spark(V(a.x + x * i / n, a.y + y * i / n, a.z + z * i / n), v, c, { g: 0, k: .05, len: l / n * s / .3, ...o }) }

export const C = {
  // the floor breaks open into a small crater, a lava column shoots up through the rim, lumps fly in arcs and leave small fires, ash on top
  x_volcano: { light: '#ff9a3a', sp: ['#ffe08a', '#ff8a1e', '#f04a0c'], run(F, P, power, { q, floor }) {
    const sp = C.x_volcano.sp, f = pal(F, 'volcano', { hot: '#ffd870', mid: '#ff7a10', cool: '#a02a04', smoke: '#1c1412', sp, light: '#ff9a3a', ring: '#ff8a2a', hotI: 2.8, midI: 1.6, coolI: .9 }), x = P.x, z = P.z, w = Math.sqrt(q)
    F.core(f, P, power, { floor, mark: 'scorch', flash: .4, puffs: 0, sparks: .2, rings: 0, smoke: 0, bits: 0 }); if (floor) { F.ring(V(x, 0, z), 3 * q, f.ring, { T: .7 }); F.mark('scorch', x, z, 1.5 * q, 16) }
    // crater of dark rock leaning inward, lava runs down between the rocks
    const n = 14 + 5 * power | 0; for (let i = 0; i < n * 2; i++) { const a = i / n * TAU + rr(-.1, .1), o = i >= n, r = (o ? 1.5 : .95) * q * .8; F.bit('crystal', V(x + Math.cos(a) * r, -.15, z + Math.sin(a) * r), V(-Math.cos(a) * (o ? .75 : .45), 1, -Math.sin(a) * (o ? .75 : .45)), pick(['#3a2420', '#2a1a18', '#4a2c22']), { mode: 1, life: rr(1.45, 1.8), size: rr(.75, 1.05) * q * (o ? .9 : 1.25), g: .22 * q, k: 16, spin: R() * 6, d: o ? .05 : 0 }) }
    for (let k = 0; k < 5; k++) { const a = PI * (.12 + .19 * k) + rr(-.12, .12), t0 = .16 + R() * .15, ca = Math.cos(a), sa = Math.sin(a); for (let i = 0; i < 9; i++) { const u = i / 8, r = mix(.42, 1.32, u) * q, h = mix(1.12, .12, Math.pow(u, .8)) * q; F.soft(V(x + ca * r + Math.sin(i + k) * .05, h, z + sa * r + .12), V(ca * .12, -.12, sa * .12), i < 3 ? '#ffc040' : '#ff7a10', '#c82a04', { life: 1.35 - u * .35, s0: .42 * q, s1: .34 * q, I: 1.7, k: .5, add: true, d: t0 + u * .3 }) } }
    F.soft(V(x, 1.1 * q, z), Z, '#ff9a20', '#ff4a08', { life: 1.4, s0: 2.6 * q, s1: 1.6 * q, I: 1.1, add: true })
    // the column: balls close behind each other, quick in the core, sparks and flames around it
    const N = 22 + 12 * power | 0; for (let i = 0; i < N; i++) { const u = i / N; F.puff(V(x + rr(-.14, .14), .9 * q, z + rr(-.14, .14)), V(rr(-.5, .5) * (1 + u), rr(13.5, 17.5) * w * (1 - u * .3), rr(-.5, .5)), f, rr(.22, .34) * q, rr(.42, .6), u * .7) }
    for (let i = 0; i < 80 * power; i++) { const v = rr(8, 14) * w, a = R() * TAU, s = rr(.2, 2.8); F.spark(V(x + rr(-.2, .2), .9 * q, z + rr(-.2, .2)), V(Math.cos(a) * s, v, Math.sin(a) * s), pick(sp), { life: 1.3, w: .1, len: .05, g: 13, k: .5, I: 4, c2: '#e03a04', d: R() * .75 }) }
    // lumps on their arcs: the same throw for the stone and its burning tail
    const m = 5 + 4 * power | 0; for (let i = 0; i < m; i++) { const a = (i + R() * .6) / m * TAU, s = rr(1.8, 4) * w, vy = rr(4.5, 7), g = 13, d = .1 + R() * .35, y = P.y, v = V(Math.cos(a) * s, vy, Math.sin(a) * s), T = (vy + Math.sqrt(vy * vy + 2 * g * y)) / g, p = V(x, y, z), sz = rr(.3, .48) * q; F.bit(i % 3 ? 'crystal' : 'cube', p, v, i % 3 ? '#e8500c' : '#c8380a', { size: sz * (i % 3 ? 1 : .6), g, spin: 7, life: T + .5, d })
      for (let j = 0; j < 8; j++) F.soft(p, v, j < 2 ? '#ffc850' : '#ff8a18', '#ff5208', { life: T * 1.4, s0: sz * (2.2 - j * .2), s1: sz * (1.9 - j * .2), g, k: .02, I: 1.1 - j * .1, add: true, d: d + j * .024 })
      if (floor) { const X = x + v.x * T, Q = z + v.z * T; F.mark('scorch', X, Q, rr(.35, .55) * q, 12, d + T); for (let j = 0; j < 6; j++) F.soft(V(X + rr(-.12, .12), .2, Q + rr(-.1, .1)), V(0, rr(.8, 1.8), 0), '#ffa030', '#ff5008', { kind: 4, life: rr(.3, .45), s0: .8, s1: .25, I: 1.5, add: true, d: d + T + j * .1 }) } }
    // ash roof
    for (let i = 0; i < 15 * power; i++) { const a = R() * TAU, s = rr(.8, 3.4) * q, d = .24 + R() * .32; F.soft(V(x + rr(-.3, .3), P.y + rr(1.2, 1.8) * q, z + rr(-.3, .3)), V(Math.cos(a) * s * 1.25, rr(-.2, 1), Math.sin(a) * s * .6), ['#54463f', '#33292a', '#6e5a4e', '#a8501c'][i % 4], '#2a2222', { kind: 1, life: rr(1.35, 1.8), s0: .9 * q, s1: rr(1.7, 2.4) * q, k: 1.8, spin: rr(-.5, .5), a: .95, a2: 0, d }) }
  } },

  // a flat spiral galaxy with three arms of stars turns around the rim on a piece of night, then drifts apart
  x_galaxy: { light: '#c8a0ff', sp: ['#ffffff', '#d8a8ff', '#7a6cff'], run(F, P, power, { q, dir, floor }) {
    const f = pal(F, 'galaxy', { hot: '#ffffff', mid: '#c070ff', cool: '#4a2ac8', smoke: '#160a34', sp: C.x_galaxy.sp, light: '#c8a0ff', ring: '#b490ff', hotI: 2.6, midI: 1.8 }), rad = 2.35 * q, c = V(P.x - dir * .35, P.y + .5, P.z + .5), st = Math.sin(.62), ct = Math.cos(.62), ro = -.3 * dir, cr = Math.cos(ro), sr = Math.sin(ro)
    F.core(f, P, power, { floor, mark: null, flash: .5, puffs: 0, sparks: .12, rings: .6, smoke: 0 })
    const at = (r, a) => { const X = Math.cos(a) * r, Y = Math.sin(a) * r * st, D = -Math.sin(a) * r * ct; return V(c.x + X * cr - Y * sr, c.y + X * sr + Y * cr, c.z + D) }, grow = t => out(t / .42) * (1 + Math.pow(Math.max(0, t - 1.2), 2) * 1.2), turn = t => -dir * (2 * t + 1.1 * out(t / .5)), arm = (k, u) => k * TAU / 3 + dir * Math.pow(u, .85) * 3
    for (let i = 0; i < 18; i++) { const p = at(rad * (i % 3 ? .8 : .3), i / 18 * TAU); F.soft(c, V((p.x - c.x) * 6, (p.y - c.y) * 6, -.6), '#070318', '#100828', { kind: 1, life: rr(1.75, 2.1), s0: 1.4 * q, s1: 2.9 * q, k: 6, spin: rr(-.3, .3), a: .9, a2: .6 }) }
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7; legs(.05, 1.7, .7, .4, (s, e) => { const [p, v, o] = leg(t => at(rad * .55 * grow(t), a + turn(t)), s, e); F.soft(p, v, '#7a40e0', '#4a28b0', { ...o, s0: 1.7 * q, s1: 1.8 * q, I: .22, add: true }) }) }
    for (let i = 0; i < 18 * power; i++) { const a = R() * TAU, r = rad * rr(.35, 1.1), t = rr(.1, 1.3), [p, v, o] = leg(t => at(r * grow(t), a + turn(t)), t, t + .5); F.spark(p, v, pick(['#ffffff', '#c8b0ff', '#ffd8ff']), { ...o, life: .6, w: rr(.035, .06), len: .02, I: 4 }) }
    const col = u => u < .25 ? '#ffffff' : u < .5 ? pick(['#ffe6ff', '#f0c0ff', '#ffffff']) : u < .75 ? pick(['#d898ff', '#b878ff', '#ffffff']) : pick(['#8a6cff', '#7a5cff', '#c8a8ff'])
    for (let k = 0; k < 3; k++) { const n = 17 + 9 * power | 0; for (let i = 0; i < n; i++) { const big = i % 7 === 0, u = .14 + .86 * (i + R()) / n, a = arm(k, u) + rr(-.12, .12) / (.35 + u) + (i % 9 === 4 ? 1 : 0), r = rad * u, co = col(u), W = rr(.045, .085) * w0(q), sz = rr(.18, .3) * w0(q); legs(.02 + u * .06, 1.4 + R() * .7, .44, big ? .4 : .1, (s, e) => { const [p, v, o] = leg(t => at(r * grow(t), a + turn(t)), s, e); if (big) F.soft(p, v, co, co, { ...o, s0: sz, s1: sz, I: 4, add: true }); else F.spark(p, v, co, { ...o, life: o.life * 1.2, w: W, len: .035, I: 5 }) }) }
      for (let i = 0; i < 10; i++) { const u = .12 + .88 * i / 9, a = arm(k, u), r = rad * u; legs(.03, 1.8, .5, .42, (s, e) => { const [p, v, o] = leg(t => at(r * grow(t), a + turn(t)), s, e); F.soft(p, v, u < .4 ? '#e8a0ff' : u < .7 ? '#a050ff' : '#5a40ff', u < .4 ? '#c080ff' : '#6030f0', { ...o, s0: (.9 - u * .25) * q, s1: (.9 - u * .25) * q, I: .7, add: true }) }) } }
    for (const [s, I, co, T] of [[1.4, .8, '#d8a0ff', 1.7], [.75, 1.8, '#fff0ff', 1.6], [.4, 3, '#ffffff', 1.5]]) F.soft(c, Z, co, co, { life: T, s0: s * q * .8, s1: s * q, I, add: true })
  } },

  // a big fire bird: body, turned head, two wide wings that beat once, long tail. rises from the hoop out of the picture and leaves embers
  x_phoenix: { light: '#ffb050', sp: ['#fff0a0', '#ff9a1e', '#ff5a12'], run(F, P, power, { q, dir, floor }) {
    const sp = C.x_phoenix.sp, f = pal(F, 'phoenix', { hot: '#ffe9a0', mid: '#ff8a14', cool: '#b02a08', smoke: '#3a1410', sp, light: '#ffb050', ring: '#ffb24a', hotI: 3, midI: 1.8, coolI: 1 }), body = pal(F, 'phoenix body', { hot: '#fff0a0', mid: '#ffb020', cool: '#ff7010', smoke: '#e03c08', hotI: 2.4, midI: 1.7, coolI: 1.2 }), L = 1.15 * q, W = [[0, 1.4], [.14, 1.3], [.42, .6], [.58, .6], [.88, -.5], [1.2, .7], [1.6, -.4]], end = 1.8
    F.core(f, P, power, { floor, mark: 'scorch', flash: .5, puffs: 0, sparks: .1, rings: .9, smoke: 0, bits: 0 })
    for (let i = 0; i < 5 * power; i++) F.soft(V(P.x + rr(-.4, .4), P.y + rr(-.6, .2), P.z + rr(-.3, .4)), V(rr(-1.2, 1.2), rr(2, 6), rr(-.5, .5)), '#ffa020', '#ff3a08', { kind: 4, life: rr(.35, .7), s0: 1.1 * q, s1: .3, k: 1.6, I: 1.4, add: true, d: R() * .3 })
    const size = t => .12 + .88 * out(t / .4), mid = t => V(P.x - dir * .45, P.y + (.1 + .75 * out(t / .5)) * q + 8 * Math.pow(Math.max(0, t - .98), 2) + .25 * q * Math.sin(cl((t - .55) / .4) * PI), P.z + .6)
    const st = t => t < .35 || t > .58 && t < 1.15 || t > 1.4 ? .14 : .2
    // a point of wing s (-1, 1): u from shoulder to tip, v from the bone to the end of the feather
    const wing = (s, u, v) => t => { const S = size(t) * L, a = key(W, t - .1 * u) + .6, h = a - 1.2 * u, X = (Math.sin(a) - Math.sin(h)) / 1.2, Y = (Math.cos(h) - Math.cos(a)) / 1.2, w = h - 1.7 + 1.3 * u, l = (.5 + .55 * u) * v, m = mid(t); return V(m.x + s * (.1 + X * 1.35 + Math.cos(w) * l) * S, m.y + (.12 + Y * 1.35 + Math.sin(w) * l) * S, m.z) }
    for (const s of [-1, 1]) { for (const u of [0, .35, .8]) legs(.05, end - .2, .55, .4, (a, b) => { const [p, w, o] = leg(wing(s, u, .5), a, b); p.z -= .4; F.soft(p, w, '#1c0408', '#140306', { ...o, kind: 1, s0: 2 * L * size(a), s1: 2.2 * L, a: .8, a2: .6 }) })
      for (const u of [.15, .4, .65, .9]) legs(.03, end, t => t > .5 && t < 1.15 || t > 1.35 ? .3 : .42, .42, (a, b) => { const [p, w, o] = leg(wing(s, u, .5), a, b); F.soft(p, w, '#d83404', '#a01c02', { ...o, s0: 1.2 * L * size(a), s1: 1.2 * L, a: 1, a2: .85, I: 1.1 }) })
      for (const u of [.12, .42, .72]) legs(.03, end, t => t > .5 && t < 1.15 || t > 1.35 ? .3 : .42, .42, (a, b) => { const [p, w, o] = leg(wing(s, u, .12), a, b); F.soft(p, w, '#ff9a18', '#ff6a08', { ...o, s0: .75 * L * size(a), s1: .75 * L, a: 1, a2: .85, I: 1.5 }) })
      const N = 7.2 + 1.5 * power | 0; for (let i = 0; i < N; i++) { const u = (i + .8) / N; for (let t = .04 + R() * .13; t < end; t += st(t)) line(F, wing(s, u, rr(1, 1.2))(t + .08), wing(s, u, .05)(t + .08), i % 2 ? '#ff8a00' : '#ffa414', { d: t, life: st(t) * 1.4, w: .1 * q, I: 2 }, 3); if (i % 2 === 0) for (let t = .04 + R() * .13; t < end; t += st(t)) line(F, wing(s, u, .6)(t + .08), wing(s, u * .97, -.08)(t + .08), '#ffd040', { d: t, life: st(t) * 1.4, w: .11 * q, I: 2.4 }) } }
    // body, neck and head to the court side, beak, crest, eye
    const H = (x, y, z = .15) => t => { const m = mid(t), S = size(t) * L; return V(m.x - dir * x * S, m.y + y * S, m.z + z) }
    for (const [x, y, s] of [[0, -.42, .11], [0, -.2, .18], [0, .02, .22], [.05, .22, .17], [.12, .42, .115], [.21, .6, .1], [.33, .79, .15]]) legs(.02, end, t => t > 1 ? .26 : .38, y > .3 ? .62 : .5, (a, b) => ball(F, H(x, y), a, b, body, s * L * size((a + b) / 2)))
    legs(.1, end, .42, .45, (a, b) => { const [p, v, o] = leg(H(.42, .86, .6), a, b); for (let i = 0; i < 2; i++) F.soft(p, v, '#200402', '#200402', { ...o, s0: .32 * L, s1: .32 * L }) })
    for (let t = .08; t < end; t += .15) { for (const y of [.7, .82]) line(F, H(.92, .62, .25)(t + .08), H(.5, y, .25)(t + .08), '#ffe080', { d: t, life: .2, w: .1 * q, I: 3 }); for (let j = 0; j < 3; j++) line(F, H(-.04 - j * .16, 1.38 - j * .17)(t + .08), H(.24, .92)(t + .08), '#ffb020', { d: t, life: .19, w: .09 * q, I: 3 }) }
    // tail: three long plumes that swing and end in bright drops
    for (let k = -1; k < 2; k++) for (let i = 0; i < 8; i++) { const u = i / 7; legs(.06 + u * .1, end + .1, .46, .36, (a, b) => { const [p, v, o] = leg(t => { const m = mid(t - u * .1), S = size(t) * L; return V(m.x + (k * .62 * u + Math.sin(u * 4 - t * 5 + k) * .12 * u) * S, m.y - (.42 + u * (k ? 1.05 : 1.4)) * S, m.z) }, a, b), S = L * [.55, .46, .4, .36, .36, .46, .58, .4][i]; F.soft(p, v, i > 4 ? '#ff6a10' : '#ff9a18', i > 4 ? '#e03a06' : '#ff6a0c', { ...o, s0: S, s1: S, a: 1, a2: .8, I: 1.5 }); if (i === 6) F.soft(p, v, '#ffe070', '#ffc040', { ...o, s0: S * .6, s1: S * .6, I: 1.8 }) }) }
    for (let i = 0; i < 12 * power; i++) { const t = rr(.3, 1.7), p = wing(i % 2 ? 1 : -1, R(), rr(.3, 1))(t); F.spark(p, V(rr(-.8, .8), rr(-.5, 1.5), rr(-.5, .5)), pick(sp), { d: t, life: 1, w: .07, g: 2, k: 1.2, I: 3.4 }) }
  } },

  // pale ghosts with trailing sheets and dark eyes swirl out of the net and up in curves, cold mist on the floor
  x_ghost: { light: '#c8ffe0', sp: ['#ffffff', '#c8ffe0', '#7af0b8'], run(F, P, power, { q, dir, floor }) {
    const f = pal(F, 'ghost', { hot: '#ffffff', mid: '#b0ffd8', cool: '#3a8a70', smoke: '#a8d8c4', sp: C.x_ghost.sp, light: '#c8ffe0', ring: '#a8ffd8', hotI: 2, midI: 1.3 }), n = power < 2.4 ? 3 : 4, S = .8 * w0(q)
    F.core(f, P, power, { floor, mark: 'frost', flash: .3, puffs: 0, sparks: .1, rings: .6, smoke: 0 })
    if (floor) for (let i = 0; i < 14 * power; i++) { const a = R() * TAU, s = rr(1, 4.5) * q; F.soft(V(P.x + Math.cos(a) * .3, rr(.15, .5), P.z + Math.sin(a) * .3), V(Math.cos(a) * s, 0, Math.sin(a) * s), '#c8f4e4', '#8ad0b8', { kind: 1, life: rr(1.3, 2), s0: .6, s1: rr(1.4, 2.2) * q, k: 1.7, spin: rr(-.4, .4), a: .55, a2: 0, d: R() * .3 }) }
    // the sheet, back to front: [x, y, size, moments behind the head, alpha, colour], then head and face, which always stay together
    const sheet = [[-.48, -1.42, .62, .18, .8, 1], [0, -1.55, .62, .2, .8, 1], [.48, -1.42, .62, .18, .8, 1], [-.42, -1.12, .9, .13, .95, 1], [0, -1.22, .9, .14, .95, 1], [.42, -1.12, .9, .13, .95, 1], [-.32, -.82, 1.1, .09, 1, 1], [0, -.9, 1.1, .09, 1, 1], [.32, -.82, 1.1, .09, 1, 1], [-.24, -.55, 1.3, .05, 1, 0], [.24, -.55, 1.3, .05, 1, 0]]
    const head = [[-.74, -.16, .6, 0, 1, 0], [.74, -.16, .6, 0, 1, 0], [-.52, -.28, .8, 0, 1, 0], [.52, -.28, .8, 0, 1, 0], [-.3, -.08, .95, 0, 1, 0], [.3, -.08, .95, 0, 1, 0], [-.22, .24, .95, 0, 1, 0], [.22, .24, .95, 0, 1, 0], [0, .06, 1.45, 0, 1, 0], [-.2, .13, .54, 0, 1, 2], [-.2, .02, .54, 0, 1, 2], [.2, .13, .54, 0, 1, 2], [.2, .02, .54, 0, 1, 2], [0, -.28, .5, 0, 1, 2]]
    for (let j = 0; j < n; j++) { const t0 = j * .12, l = (j - (n - 1) / 2) * 1.75 * q, ph = j * 2.4, end = 1.7 + j * .06, way = t => { const u = Math.max(0, t - t0), e = out(u / .7); return V(P.x - dir * .4 + l * e + Math.sin(ph + u * 4.4) * .6 * q * e, P.y - .5 + 1.9 * u + .8 * u * u, P.z + .5 + Math.cos(ph + u * 4) * .5 * e) }, big = t => (.35 + .65 * out((t - t0) / .32)) * S
      const put = (a, b, [x, y, s, lag, al, c]) => { const [p, v, o] = leg(t => { const m = way(t - lag), h = big(t); return V(m.x + (x + Math.sin(t * 9 + y * 4 + j) * .07 * Math.max(0, -y)) * h, m.y + y * h, m.z + (c > 1 ? .3 : 0)) }, a, b); F.soft(p, v, ['#f0fff6', '#b8f4d6', '#02120c'][c], ['#d4ffe8', '#84dcb4', '#02120c'][c], { ...o, s0: s * big(a), s1: s * big(b), a: al, a2: c > 1 ? 1 : al * .8 }) }
      for (const e of sheet) legs(t0, end, n > 3 ? .6 : .5, .42, (a, b) => put(a, b, e)); legs(t0, end, .42, .5, (a, b) => { for (const e of head) put(a, b, e) }) }
  } },

  // thin straight beams fan out of the rim, jump from step to step, cross as a grid, short flash on the last beat
  x_laser: { light: '#80ffe8', sp: ['#ff2a78', '#2affd0', '#6a7bff', '#e0ff3a'], run(F, P, power, { q, dir, floor }) {
    const cs = C.x_laser.sp, f = pal(F, 'laser', { hot: '#ffffff', mid: '#40ffe0', cool: '#4040ff', smoke: '#1a1a38', sp: cs, light: '#80ffe8', ring: '#80ffe8' }), B = .2, E = V(P.x - dir * .1, P.y + .15, P.z + .2), len = 4.6 * q, n = 5 + power | 0
    F.core(f, P, power, { floor, mark: null, flash: .4, puffs: 0, sparks: .1, rings: .5, smoke: 0, bits: 0 })
    const beam = (a, b, c, d, T = B * 1.75) => line(F, a, b, c, { d, life: T, w: .12 * w0(q), I: 4 }, .95)
    for (let i = 0; i < 10; i++) { const a = R() * TAU; F.soft(V(E.x + Math.cos(a) * 1.8 * q, E.y + .8 + Math.sin(a) * q, E.z - .5), V(rr(-.4, .4), .2, 0), '#141030', '#100c28', { kind: 1, life: rr(1.3, 1.7), s0: 1.8 * q, s1: 3.2 * q, a: .6, a2: .3 }) }
    // four steps of the fan
    for (let s = 0; s < 4; s++) { const d = .02 + s * B; for (let i = 0; i < n; i++) { const a = PI * ((i + .5) / n) + (s - 1.5) * .17 * dir; beam(E, V(E.x + Math.cos(a) * len, E.y + Math.sin(a) * len * .85, E.z), cs[(i + s) % 4], d) } F.soft(E, Z, '#ffffff', cs[s], { life: B * 2.2, s0: 1.1 * q, s1: .8 * q, I: 1.3, add: true, d }) }
    // two sources on the floor cross as a grid, twice
    for (const s of [-1, 1]) { const o = V(E.x + s * 2.4 * q, .06, E.z + .3); for (const k of [0, 1]) { const d = .02 + (4 + k) * B; for (let i = 0; i < n; i++) { const a = PI / 2 + s * (.1 + (i + k * .5) / n * 1.15); beam(o, V(o.x + Math.cos(a) * len * 1.15, o.y + Math.sin(a) * len * 1.15, o.z), cs[(s > 0 ? 0 : 1) + k * 2], d, B * 1.6) } F.soft(o, Z, '#ffffff', cs[(s > 0 ? 0 : 1) + k * 2], { life: B * 1.4, s0: 1.1, s1: .7, I: 2, add: true, d }) } }
    // last beat: all colours at once in a star
    const d = .02 + 6.3 * B; F.soft(E, Z, '#ffffff', '#80ffe8', { life: .26, s0: 1.5 * q, s1: 4 * q, I: 2, add: true, d }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = (i % 2 ? 1.5 : 2.6) * q; line(F, V(E.x + Math.cos(a) * r, E.y + Math.sin(a) * r, E.z), E, i % 2 ? cs[(i >> 1) % 4] : '#ffffff', { d, life: .34, w: .15 * w0(q), I: 4 }, .95) } F.burst(E, 60 * power, cs, { s0: 5 * q, s1: 11 * q, life: .65, w: .06, len: .07, g: 2, k: 2.5, I: 4, d })
  } },

  // a golden crown with five points and jewels builds up above the rim, a glint runs over it, then it falls as golden rain
  x_crown: { light: '#ffd870', sp: ['#fff4c0', '#ffd040', '#ffa010'], run(F, P, power, { q, dir, floor }) {
    const sp = C.x_crown.sp, f = pal(F, 'crown', { hot: '#fff8d8', mid: '#ffc030', cool: '#b06a08', smoke: '#5a3c10', sp, light: '#ffd870', ring: '#ffd860' }), k = .2 + .8 * q, c = V(P.x - dir * .35, P.y + .95, P.z + .3), rx = 1.35 * k, rz = .5 * k, gold = ['#ffa60a', '#e08600', '#ffb91e'], end = 1.6
    F.core(f, P, power, { floor, mark: null, flash: .5, puffs: 0, sparks: .25, rings: .9, smoke: 0, bits: 0 })
    // point of the crown wall: a goes around (0 is the front), h is the height, the wall opens upward
    const at = (a, h, o = 1) => { o *= 1 + h * .16; return V(c.x + Math.sin(a) * rx * o, c.y + h * k, c.z + Math.cos(a) * rz * o) }, tops = [-1.4, -.68, 0, .68, 1.4], hi = [1.25, 1.4, 1.65, 1.4, 1.25]
    // sparks fly up from the net and stop where the crown will be
    for (let i = 0; i < 70 * power; i++) { const j = i % 5, u = R(), a = i % 2 ? rr(-PI, PI) : tops[j] + rr(-.25, .25) * (1 - u), t = at(a, i % 2 ? rr(0, .45) : mix(.4, hi[j], u), 1.05), d = R() * .12; F.spark(P, V((t.x - P.x) * 7, (t.y - P.y) * 7, (t.z - P.z) * 7), pick(sp), { d, life: .75, w: .08, len: .05, g: 0, k: 7, I: 4 }) }
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, p = at(a, -.08); F.bit('cube', p, V(0, 1, 0), gold[i % 2], { mode: 1, life: end, I: .62, size: .44 * k, g: .22 * k, k: 14, spin: a, d: .08 + (i % 7) * .01 }) }
    for (const h of [-.06, .42]) for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, p = at(a, h, 1.06), e = at(a + .1, h, 1.06); F.bit('crystal', p, V(e.x - p.x, 0, e.z - p.z), gold[2], { mode: 1, life: end, size: .52 * k, g: 0, k: 14, spin: 0, d: .1 + h * .1 }) }
    tops.forEach((a, i) => { for (const [da, s, l] of [[-.2, .62, -.3], [.2, .62, .3], [0, 1, 0]]) { const p = at(a + da, .4 + .25 * s), e = at(a, 2); F.bit('crystal', p, V((e.x - p.x) * .3 + l, 1, (e.z - p.z) * .3), l ? gold[1] : gold[i % 2 ? 0 : 2], { mode: 1, life: end - .12, size: (hi[i] - .4) * s * k, g: .1 * k, k: 13, spin: .6, d: .17 + i * .04 }) }
      // a pearl on every point, a jewel under it
      const t = at(a, .64 + .69 * (hi[i] - .4)), g = at(a, .2, 1.16), jc = ['#1a7aff', '#18c858', '#f00820', '#18c858', '#1a7aff'][i], d = .3 + i * .04; F.bit('drop', t, V(0, 1, 0), '#fff2d0', { mode: 1, life: end - .3, size: .3 * k, g: 0, k: 14, spin: 0, d }); g.z += .16 * k; F.bit('crystal', V(g.x, g.y - .08 * k, g.z), V(0, 1, 0), jc, { mode: 1, life: end - .3, size: .5 * k, g: 0, k: 14, spin: .6, I: 1.6, d }); F.soft(V(g.x, g.y, g.z + .1), Z, jc, jc, { life: 1.1, s0: .5 * k, s1: .5 * k, I: .6, add: true, d }) })
    // red velvet inside
    for (const e of [-1, 0, 1]) F.bit('drop', V(c.x + e * .62 * k, c.y + .42 * k, c.z - .1), V(e * .12, 1, 0), e ? '#8a0a24' : '#a80e2c', { mode: 1, life: end - .1, size: (e ? .95 : 1.15) * k, g: .06, k: 13, spin: 0, d: .24 })
    const star = (p, r, d, T) => { for (let i = 0; i < 4; i++) { const a = i * PI / 2; line(F, V(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 1.3, p.z), p, '#fff6d0', { d, life: T, w: .08 * w0(q), I: 5 }) } F.soft(p, Z, '#ffffff', '#ffe080', { life: T * .8, s0: r, s1: r * .6, I: 1.6, add: true, d }) }
    // the glint runs from point to point, small stars sparkle
    const run = leg(t => at(mix(-1.5, 1.5, (t - .55) / .5), .25, 1.2), .55, 1.05); F.soft(run[0], run[1], '#ffffff', '#fff0b0', { ...run[2], g: 0, s0: 1.3 * k, s1: 1.3 * k, I: 1.6, add: true })
    tops.forEach((a, i) => { const t = at(a, hi[i] + .2); star(V(t.x, t.y - .1, t.z + .2), .75 * k, .55 + i * .1, .4) }); for (let i = 0; i < 7 * power; i++) star(at(rr(-1.5, 1.5), rr(0, 1.1), 1.2), rr(.18, .38) * k, rr(.35, 1.35), .3)
    // golden rain
    for (let i = 0; i < 170 * power; i++) { const j = i % 5, u = R(), p = i % 2 ? at(rr(-PI, PI), rr(0, .45)) : at(tops[j] + rr(-.2, .2) * (1 - u), mix(.4, hi[j], u)); F.spark(p, V(rr(-.7, .7), rr(-.3, 1.2), rr(-.4, .4)), pick(sp), { d: rr(1.1, 1.5), life: 1, w: rr(.06, .1), len: .07, g: 10, k: .6, I: 4 }) }
  } },
}
