// Party goods: popcorn, a party popper, a pillow, soap bubbles, a heart, old dynamite. How a blast is built stands in blasts.js
const R = Math.random, rr = (a, b) => a + (b - a) * R(), PI = Math.PI, TAU = PI * 2, Z = { x: 0, y: 0, z: 0 }, pick = a => a[R() * a.length | 0], at = (P, x, y, z = 0) => ({ x: P.x + x, y: P.y + y, z: P.z + z })
const pals = {}, pal = (F, k, d) => pals[k] ??= F.pal(d)
// the heart: n points all the same way apart, from the notch on top down the right side to the tip and up the left side
const hearts = {}, heart = n => hearts[n] ??= (() => { const f = t => [Math.sin(t) ** 3, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 + .12], M = 720, L = [0], out = []; let a = f(0); for (let i = 1; i <= M; i++) { const b = f(i / M * TAU); L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); a = b } for (let i = 0, j = 0; i < n; i++) { while (L[j + 1] < i / n * L[M]) j++; out.push(f(j / M * TAU)) } return out })()

export const A = {
  // kernels pop out of the hoop in quick bursts, hop like out of a hot pan and bounce over the floor
  x_popcorn: { light: '#ffe9b0', sp: ['#fffbe8', '#ffe27a', '#ffc23a'], run(F, P, power, { q, dir, floor, quiet }) {
    const f = pal(F, 'corn', { hot: '#fffdf2', mid: '#fff0c4', cool: '#ffe2a0', smoke: '#fff0cc', hotI: 1.35, midI: 1.12, coolI: 1.05, sp: this.sp, light: this.light, ring: '#ffe27a' })
    F.core(f, P, power, { floor, mark: 0, flash: .25 + .1 * power, puffs: 0, sparks: .14, rings: .55, smoke: 0 })
    const T = [0, .09, .2, .3, .4, .49, .57, .68, .82, 1], n = 17 + power * 12 | 0
    for (let i = 0; i < n; i++) { const t = i < n * .4 ? i % 4 : R() * 10 | 0, d = T[t] + R() * .03, a = R() * TAU, s = rr(.6, 2.6) * q, c = rr(1.05, 1.45) * (.6 + .38 * q), v = { x: Math.cos(a) * s + [-1.6, 1.4, -.4, 2.2, -2.8][t % 5] * q - dir * .4, y: rr(5, 8.4) * (.72 + .28 * q), z: Math.sin(a) * s * .6 + 1.1 }, p = at(P, Math.cos(a) * .22, .1, Math.sin(a) * .22), life = 2.5 - d * .6
      for (let j = 0; j < 4; j++) { const h = j / 4 * TAU + a, lump = j % 2; F.bit(lump ? 'cube' : 'drop', { x: p.x + Math.cos(h) * .085 * c, y: p.y + Math.sin(h) * .085 * c, z: p.z + rr(-.07, .07) * c }, v, lump ? j > 1 ? '#fff6e0' : i % 4 ? '#ffe08c' : '#dc9a3c' : j ? '#fff0cc' : '#fffaf0', { life, size: (lump ? rr(.17, .21) : rr(.27, .33)) * c, g: 13, spin: 6, d, I: lump ? 1 : 1.35 }) }
      if (i % 2 || power > 2.4) F.puff(p, { x: v.x * 2 + rr(-2, 2), y: v.y * rr(.5, 1.2), z: v.z }, f, rr(.12, .22) * q, rr(.3, .5), d); for (let j = 0; j < 4; j++) F.spark(p, { x: v.x * 1.4 + rr(-3, 3), y: v.y + rr(-2, 4), z: v.z + rr(-2, 2) }, pick(this.sp), { life: .35, w: .045, k: 3, g: 6, d }) }
    for (const d of T) { const p = at(P, rr(-.35, .35), .25, .3); F.soft(p, Z, '#fff6d0', '#ffd060', { life: .12, s0: .6 * q, s1: 1.6 * q, I: 1.2, add: true, d }); F.soft(p, Z, '#ffffff', '#ffe08a', { kind: 2, life: .14, s0: .5 * q, s1: 1.5 * q, I: 1.6, spin: 3, add: true, d }); if (!quiet && d) F.after(d, () => F.onPop?.(P)) }
  } },

  // a party popper: one hard cone of paper up into the court, long ribbons roll out of it and curl down
  x_confetti: { light: '#fff0d8', sp: ['#ff4f7a', '#ffd23a', '#3fd0ff', '#6be36a'], run(F, P, power, { q, dir, floor }) {
    const f = pal(F, 'paper', { hot: '#ffffff', mid: '#ffe9c8', cool: '#d8c8b8', smoke: '#e8dccb', hotI: 1.6, midI: 1.2, coolI: .9, sp: this.sp, light: this.light, ring: '#ffffff' })
    F.core(f, P, power, { floor, mark: 0, flash: .6, puffs: 0, sparks: .06, rings: .3, smoke: .2 })
    const ax = -dir * .8, ay = .6, cs = ['#ff3f6e', '#ffc81e', '#2fb8ff', '#4fd65a', '#b06bff', '#ffffff']
    F.cone(P, { x: ax, y: ay, z: .1 }, 45 * power | 0, this.sp, { s0: 8, s1: 19 * q, spread: .2, life: .45, w: .06, k: 2.6, g: 5, I: 3 })
    for (let i = 0; i < 70 + 80 * power; i++) { const s = rr(4, 13) * q, e = .27; F.bit('paper', P, { x: (ax + rr(-e, e)) * s, y: (ay + rr(-e, e)) * s, z: (.12 + rr(-e, e)) * s }, pick(cs), { mode: 2, life: rr(1.9, 3), size: rr(.12, .27), g: 5, k: 2.3, spin: rr(6, 14) }) }
    const m = 3 + power * 1.5 | 0, N = 62 + 8 * power | 0; for (let i = 0; i < m; i++) { const w = (i / (m - 1) - .5) * 1.3, c = Math.cos(w), s = Math.sin(w), ux = ax * c - ay * s, uy = ax * s + ay * c, L = rr(3.2, 4.2) * q, h0 = R() * TAU, tw = rr(2.8, 3.8) * TAU * (R() < .5 ? -1 : 1), am = rr(.24, .32) * q, col = cs[i % 5], zz = rr(.2, 1.5)
      for (let j = 0; j < N; j++) { const u = (j / (N - 1)) ** .74, a = h0 + u * tw, l = L * u, r = am * (.2 + .8 * u); F.soft(P, { x: 5 * (ux * l + Math.cos(a) * r), y: 5 * (uy * l + Math.sin(a) * r), z: 5 * zz * u }, col, col, { life: 2.15 - .25 * u, s0: .2 * q, s1: .2 * q, k: 5, g: 3.4 + 6 * u, I: 1.25 }) } }
  } },

  // a pillow swells up and bursts: one soft white thud, then a slow cloud of feathers rocks down
  x_pillow: { light: '#fff6ea', sp: ['#ffffff', '#fff1dc', '#dfeaff'], run(F, P, power, { q, dir, floor }) {
    const f = pal(F, 'pillow', { hot: '#ffffff', mid: '#fffaf4', cool: '#f6f2fa', smoke: '#f4f0fa', hotI: 1.12, midI: 1.02, coolI: 1, sp: this.sp, light: this.light, ring: '#ffffff' })
    F.core(f, P, power, { floor, mark: 0, flash: .2, puffs: 0, sparks: .04, rings: .5, smoke: 0 })
    const W = 1.05 * q, H = .66 * q, form = a => { const c = Math.cos(a), s = Math.sin(a), e = (Math.abs(c * s) * 2) ** 6 * .55 + .8; return [Math.sign(c) * Math.abs(c) ** .55 * W * e, Math.sign(s) * Math.abs(s) ** .55 * H * e] }
    for (let i = 0; i < 20; i++) { const [x, y] = form((i + .5) / 20 * TAU), k = i % 5 === 2 ? .55 : .9; F.puff(at(P, x * .3, y * .3, .2), { x: x * 3.2, y: y * 3.2 - .2, z: rr(-1, 1) }, f, rr(.38, .5) * q * k, rr(.45, .6)) } F.puff(at(P, 0, 0, .1), Z, f, .85 * q, .5); for (const x of [-1, 1]) for (const y of [-1, 1]) F.puff(at(P, x * .42 * W, y * .42 * H, .2), { x: x * 4.6 * W, y: y * 4.6 * H, z: 0 }, f, .2 * q, .42)
    for (let i = -2; i <= 2; i++) for (let j = 0; j < 9; j++) { const x = i * .42 * W, y = (j / 8 - .5) * 1.7 * H; F.soft(at(P, x * .28 - dir * .16 * q, y * .28 + .2 * q, 1.2 * q), { x: x * 3.2, y: y * 3.2, z: 0 }, '#3f7fe0', '#6fa8f8', { life: .36, s0: .16 * q, s1: .34 * q, k: 3.4, a: .9 }) }
    for (let i = 0; i < 12 + power * 8; i++) { const d = F.sph(), s = rr(2, 6) * q; F.soft(at(P, d.x * .4, d.y * .3, d.z * .3), { x: d.x * s * 1.2, y: d.y * s * .7 + .6, z: d.z * s }, '#ffffff', '#f0ecf8', { kind: 1, life: rr(.6, 1.2), s0: .5 * q, s1: rr(1.1, 1.8) * q, k: 2.6, a: .65, a2: 0, spin: rr(-.5, .5), d: rr(.1, .2) }) }
    for (let i = 0; i < 34 + 24 * power; i++) { const d = F.sph(), s = rr(2, 9) * q; F.bit('feather', at(P, d.x * .3, d.y * .3, .2), { x: d.x * s * 1.1, y: d.y * s * .6 + 3, z: d.z * s * .7 + 1.4 }, pick(['#a8ccff', '#b4d0ff', '#9cc0ff']), { mode: 2, life: rr(2, 3), size: rr(.4, .85), g: 2.6, k: 2, spin: rr(1.2, 2.6), I: 1.15, d: .08 }) }
    for (let i = 0; i < 20 + 18 * power; i++) { const d = F.sph(), s = rr(2, 8) * q; F.bit('petal', P, { x: d.x * s, y: d.y * s * .6 + 2.6, z: d.z * s * .7 + 1 }, '#f4f6ff', { mode: 2, life: rr(1.7, 2.6), size: rr(.14, .3), g: 2.2, k: 2.2, spin: rr(1.5, 4), I: .9, d: .08 }) }
    for (let i = 0; i < 30 * power; i++) { const d = F.sph(), s = rr(1, 6) * q; F.soft(P, { x: d.x * s, y: d.y * s * .7 + 1.4, z: d.z * s }, '#ffffff', '#fff4e8', { life: rr(1.2, 2.2), s0: .1, s1: rr(.1, .2), g: 1, k: 1.8, I: 1.2, d: .08 }) }
  } },

  // a soap storm: a splash of foam, glassy bubbles of all sizes rise out of it with a wobbling shine and pop into small stars
  x_bubbles: { light: '#c8f0ff', sp: ['#ffffff', '#8fe6ff', '#ffb4f0'], run(F, P, power, { q, floor, quiet }) {
    const f = pal(F, 'soap', { hot: '#ffffff', mid: '#eefaff', cool: '#c8ecfc', smoke: '#cfeaf6', hotI: 1.3, midI: 1.05, coolI: 1, sp: this.sp, light: this.light, ring: '#a8ecff' })
    F.core(f, P, power, { floor, mark: 0, flash: .35, puffs: 0, sparks: .14, rings: .6, smoke: 0 })
    for (let i = 0; i < 16 + 10 * power; i++) { const d = F.sph(), s = rr(3, 8) * q; F.puff(at(P, d.x * .3, d.y * .3, d.z * .2), { x: d.x * s, y: d.y * s * .8, z: d.z * s }, f, rr(.1, .22) * q, rr(.22, .4)) }
    const n = 13 + 9 * power | 0; for (let i = 0; i < n; i++) { const a = i * 2.4 + R(), s = rr(2, 9) * q, b = i % 4 ? rr(.35, .8) : rr(1, 1.55), S = b * (.72 + .28 * q), [c0, c1] = [['#8fe8ff', '#b48cff'], ['#a8f4ff', '#ff8ad8'], ['#8ffce0', '#7fb0ff'], ['#ffc0f0', '#ffd88a']][i % 4], v = { x: Math.cos(a) * s, y: Math.sin(a) * s * .55 + rr(.4, 1.6), z: rr(-1, 3) }, T = rr(.7, 1.95), w = i % 2 ? 1 : -1, d = R() * .06, k = 3.4, g = -rr(2.4, 5), o = { k, g, d, add: true }, u = T - d, e = (1 - Math.exp(-k * u)) / k, end = at(P, v.x * e, v.y * e - g * (u - e) / k, v.z * e + .2), p = at(P, 0, 0, .2), L = u * 1.2
      F.soft(p, v, c0, c1, { ...o, kind: 3, life: L, s0: S * .45, s1: S, I: 2.5 }); F.soft(at(p, S * .07 * w, -S * .05), { x: v.x - S * .48 * w, y: v.y + S * .34, z: v.z }, c1, c0, { ...o, kind: 3, life: L, s0: S * .7, s1: S * .84, I: 1 }); F.soft(p, v, '#6fb8ff', '#8fa0ff', { ...o, life: u, s0: S * .5, s1: S * 1.15, I: .3 })
      F.soft(at(p, -S * .22, S * .13, .02), { x: v.x + S * .4, y: v.y + S * .3, z: v.z }, '#ffffff', '#ffffff', { ...o, life: u * 1.1, s0: S * .3, s1: S * .46, I: 4 }); F.soft(at(p, S * .2, -S * .2, .02), v, '#ffffff', '#ffc8f4', { ...o, life: u * 1.1, s0: S * .15, s1: S * .24, I: 2.6 })
      F.soft(end, Z, '#ffffff', '#8fe6ff', { kind: 3, life: .22, s0: S, s1: S * 1.6, I: .85, add: true, d: T }); F.soft(end, Z, '#ffffff', c0, { life: .14, s0: S * .5, s1: S * 1.2, I: 1.5, add: true, d: T }); if (!quiet && i % 4 === 0) F.after(T, () => F.onPop?.(end))
      for (let j = 0; j < 8; j++) { const h = j / 8 * TAU + a, x = Math.cos(h), y = Math.sin(h), m = rr(2.5, 4) * (.5 + S); if (j % 3) F.spark(at(end, x * S * .4, y * S * .4), { x: x * m, y: y * m, z: 0 }, pick(this.sp), { life: .4, w: .05, len: .06, k: 4, g: 4, d: T }); else F.soft(at(end, x * S * .4, y * S * .4), { x: x * m * .9, y: y * m * .9, z: 0 }, '#ffffff', c1, { kind: 2, life: rr(.4, .65), s0: .1, s1: rr(.22, .36), k: 3, g: 3, I: 3, spin: rr(-4, 4), add: true, d: T }) } }
  } },

  // one big heart of light beats twice, cracks from top to bottom and falls apart in two halves
  x_hearts: { light: '#ff8ab0', sp: ['#ff3f78', '#ff9ac0', '#ffe0ea'], run(F, P, power, { q, floor }) {
    const f = pal(F, 'heart', { hot: '#ffe0ea', mid: '#ff4f86', cool: '#c01848', smoke: '#6a2a44', hotI: 2, midI: 1.6, coolI: 1, sp: this.sp, light: this.light, ring: '#ff6a9a' })
    F.core(f, P, power, { floor, mark: 0, flash: .5, puffs: 0, sparks: .16, rings: .5, smoke: 0 })
    const S = .5 + .82 * q, C = at(P, 0, .75, .5), H = heart(power > 2.4 ? 76 : power > 1.7 ? 64 : 52)
    const dot = (x, y, v, o, I) => { const p = at(C, x * S, y * S); F.soft(p, v, '#d8104c', '#b00a3c', { ...o, s0: .6, s1: .52, a: .95 }); F.soft(p, v, '#ffb4cc', '#ff6a9a', { ...o, s0: .42, s1: .38, I, add: true }) }
    const beat = (from, to, k, life, d, I) => { for (const [x, y] of H) dot(x * from, y * from, { x: x * S * (to - from) * k, y: y * S * (to - from) * k, z: 0 }, { life, k, d }, I) }
    beat(.1, 1, 16, .42, 0, 2); beat(1.3, 1, 9, .44, .36, 2.8); beat(1.36, 1.04, 9, .44, .74, 3)
    for (const d of [.36, .74]) { F.soft(at(C, 0, .1), Z, '#ff3f78', '#ff3f78', { life: .3, s0: 3 * S, s1: 2.2 * S, I: .55, add: true, d }); H.forEach(([x, y], i) => { if (i % 2) F.spark(at(C, x * S * 1.3, y * S * 1.3), { x: x * 8, y: y * 8, z: 0 }, '#ff9ac0', { life: .4, w: .06, k: 4, g: 0, I: 3, d }) }) }
    const D = 1.13, nc = 8 + 7 * q | 0, crack = []; for (let i = 0; i <= nc; i++) { const u = i / nc, z = Math.abs(u * 3 % 2 - 1) - .5; crack.push([z * .34 * (1 - u * u * u), .64 - u * 1.56]) }
    for (const s of [-1, 1]) for (const [x, y] of H.filter((_, i) => (i < H.length / 2 ? 1 : -1) === s).concat(crack)) dot(x * 1.04 + s * .05, y * 1.04, { x: s * 1.5 + s * 1.1 * (y + .9) * S, y: .5 - s * 1.1 * x * S, z: 0 }, { life: .9, k: .3, g: 5, d: D }, 2.4)
    for (const [x, y] of crack) F.burst(at(C, x * S, y * S, .1), 3, ['#ffffff', '#ffb4cc'], { s0: 1, s1: 4, life: .45, w: .05, k: 2, g: 6, d: D })
    if (power > 2.4) for (let i = 0; i < 9; i++) { const h = (i / 8 * 1.3 - .15) * PI, s = rr(.3, .46), l = rr(1.4, 1.9) * S, k = 3.2, T = rr(.9, 1.1); for (const [x, y] of heart(24)) F.soft(at(C, x * s * .3, .2 + y * s * .3, .3), { x: (Math.cos(h) * l * 1.25 + x * s * .7) * k, y: (Math.sin(h) * l + y * s * .7) * k, z: 1 }, '#ffa0c0', '#ff3f78', { life: T, s0: .16, s1: .26, k, g: 3, I: 2.4, add: true, d: D }) }
  } },

  // old dynamite: bang, bang, BANG. Dirt shoots out in spikes, planks and red sticks fly, thick brown smoke
  x_tnt: { light: '#ffc070', sp: ['#ffe0a0', '#ff9a30', '#d8501a'], run(F, P, power, { q, dir, floor, quiet }) {
    const f = pal(F, 'tnt', { hot: '#ffe6a8', mid: '#ff8a1e', cool: '#8a3a12', smoke: '#4a3420', hotI: 3.2, midI: 2, coolI: .8, sp: this.sp, light: this.light, ring: '#ffb060' })
    const dirt = pal(F, 'dirt', { hot: '#ffc880', mid: '#c87a40', cool: '#94552e', smoke: '#6a4028', hotI: 1.5, midI: 1, coolI: 1 })
    const bang = (p, w, last) => { const s = Math.sqrt(w), c = last ? 1 : .6; F.core(f, p, w, { floor: floor && last, mark: 'scorch', flash: 1, puffs: last ? .5 : .7, sparks: .28, rings: last ? .9 : .7, smoke: 0 }); if (!last && floor) F.mark('scorch', p.x, p.z, .6, 14)
      for (const k of [1, .66]) F.soft(at(p, k < 1 ? .04 : 0, 0, .8), Z, '#fff4d0', '#ffb040', { kind: 2, life: .13, s0: 1.8 * s * k, s1: 4 * s * k, I: 2.4, spin: 1, add: true })
      const m = last ? 8 + w * 1.5 | 0 : 7; for (let i = 0; i < m; i++) { const a = (i + rr(-.25, .25)) / m * TAU + .3, l = rr(10.5, 15) * s, x = Math.cos(a), y = Math.sin(a) * .85 + .15; for (let j = 0; j < 6; j++) { const u = (j + 1.5) / 6.5; F.puff(at(p, x * .2, y * .2, .2), { x: x * l * u, y: y * l * u, z: rr(-.6, .6) }, dirt, (.34 - u * .25) * s, rr(.5, .65) * (.9 + .1 * w), j * .01) } }
      for (let i = 0; i < 5 + 8 * w; i++) { const d = F.sph(), v = rr(1, 4.5) * s; F.soft(at(p, d.x * .5, .5 * s + d.y * .4, d.z * .4), { x: d.x * v, y: d.y * v * .5 + 2 + 1.8 * s, z: d.z * v }, '#7a5836', '#a08462', { kind: 1, life: rr(1.1, 1.7), s0: .9 * s, s1: rr(1.7, 2.6) * s, k: 1.8, g: -1.6, spin: rr(-.5, .5), a: 1, a2: .2, d: .06 + R() * .16 }) }
      for (let i = 0; i < 4 + 6 * w * c; i++) { const a = R() * TAU, v = rr(3, 8) * s; F.bit('plank', p, { x: Math.cos(a) * v, y: rr(3, 8), z: Math.sin(a) * v * .7 + 1 }, pick(['#b07840', '#8a5a30', '#caa06a']), { life: rr(1.8, 2.8), size: rr(.45, .95) }) }
      for (let i = 0; i < 2 + 4 * w * c; i++) { const a = R() * TAU, h = rr(2, 6) * s, v = { x: Math.cos(a) * h, y: rr(4, 8.5), z: Math.sin(a) * h * .6 + 1.5 }; F.bit('cracker', p, v, '#e8321c', { life: rr(1.8, 2.6), size: rr(.45, .7), spin: 7 }); for (let j = 0; j < 4; j++) F.spark(at(p, 0, .1), { x: v.x + rr(-.3, .3), y: v.y + rr(-.2, .3), z: v.z }, '#ffd890', { life: 1, w: .1 - j * .015, len: .02 + j * .02, k: .05, g: 14, I: 4 }) } }
    if (quiet) return bang(P, power, true); bang(at(P, -dir * 1.7 * q, -.2, .3), power * .5, false); F.after(.22, () => { bang(at(P, dir * .3 * q, 1.1 * q, 0), power * .55, false); F.onPop?.(P) }); F.after(.5, () => { bang(P, power, true); F.onPop?.(P) })
  } },
}
