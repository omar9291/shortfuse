// Every sound is made in code. makeAudio(ctx) also runs on an OfflineAudioContext, so it can be rendered and measured without speakers.
import { makeMusic } from './music.js'
import { ROSTER } from './roster.js'
const clamp = (v, a, b) => v < a ? a : v > b ? b : v
export function makeAudio(ctx) {
  const own = !ctx; ctx = ctx || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' })
  const G = v => { const g = ctx.createGain(); g.gain.value = v; return g }, out = G(1), sfx = G(.62), mus = G(.34), amb = G(.5), far = G(.5), comp = ctx.createDynamicsCompressor(), lim = ctx.createDynamicsCompressor(), clip = ctx.createWaveShaper(), duck = G(1)
  comp.threshold.value = -15; comp.ratio.value = 4; comp.attack.value = .006; comp.release.value = .16; lim.threshold.value = -5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .10
  const cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; cv[i] = Math.tanh(x * 1.4) / Math.tanh(1.4) * .88 } clip.curve = cv
  sfx.connect(comp); mus.connect(duck); duck.connect(comp); amb.connect(comp); comp.connect(lim); lim.connect(out); out.connect(clip); clip.connect(ctx.destination)
  // the yard answers: a short slap from the factory wall and a dark tail
  const rev = ctx.createConvolver(), sr = ctx.sampleRate, ir = ctx.createBuffer(2, sr * 1.9, sr); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, e = Math.exp(-t * 3.6) * (t < .012 ? 0 : 1) + (t > .085 && t < .088 ? 2.2 : 0) + (t > .15 && t < .152 ? 1.4 : 0); lp += ((Math.random() * 2 - 1) - lp) * (.55 * Math.exp(-t * 1.6) + .08); d[i] = lp * e } } rev.buffer = ir; const send = G(.30); send.connect(rev); rev.connect(comp); far.connect(sfx); far.connect(send)
  const nb = ctx.createBuffer(1, sr * 2, sr), nd = nb.getChannelData(0), bb = ctx.createBuffer(1, sr * 2, sr), bd = bb.getChannelData(0); let br = 0; for (let i = 0; i < nd.length; i++) { nd[i] = Math.random() * 2 - 1; br = (br + .02 * (Math.random() * 2 - 1)) / 1.02; bd[i] = br * 3.5 }
  const now = () => ctx.currentTime, R = (a, b) => a + Math.random() * (b - a)
  const pan = (x, wet = .0) => { if (x && x.connect) return x; const p = ctx.createStereoPanner(); p.pan.value = clamp((x || 0) / 14, -.8, .8); p.connect(sfx); if (wet) { const w = G(wet); p.connect(w); w.connect(send) } return p }
  const env = (g, t, a, d, v, h = 0) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t + a); if (h) g.gain.setValueAtTime(Math.max(.0002, v), t + a + h); g.gain.exponentialRampToValueAtTime(.0001, t + a + h + d) }
  function tone(f, d, v, o = {}) { const t = now() + (o.at || 0), a = o.a || .004, h = o.h || 0, os = ctx.createOscillator(), g = G(0); os.type = o.type || 'sine'; os.frequency.setValueAtTime(f, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + a + h + (o.td || d)); env(g, t, a, d, v, h); os.connect(g); g.connect(o.dst || pan(o.x, o.wet)); os.start(t); os.stop(t + a + h + d + .05); return os }
  function noise(d, v, o = {}) { const t = now() + (o.at || 0), a = o.a || .003, h = o.h || 0, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = G(0); s.buffer = o.brown ? bb : nb; s.loop = true; if (o.rate) s.playbackRate.value = o.rate; f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 1200, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + a + h + d); f.Q.value = o.q || 1; env(g, t, a, d, v, h); s.connect(f); f.connect(g); g.connect(o.dst || pan(o.x, o.wet)); s.start(t, Math.random() * 1.5); s.stop(t + a + h + d + .05) }
  function rasp(d, v, o = {}) { const t = now() + (o.at || 0), a = o.a || .01, h = o.h || 0, e = t + a + h + d, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), am = G(.5), g = G(0), l = ctx.createOscillator(), lg = G(.5); s.buffer = nb; s.loop = true; f.type = 'bandpass'; f.frequency.setValueAtTime(o.f || 1500, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, e); f.Q.value = o.q || 1; l.type = o.wave || 'sawtooth'; l.frequency.setValueAtTime(o.r || 60, t); if (o.rto) l.frequency.exponentialRampToValueAtTime(o.rto, e); l.connect(lg); lg.connect(am.gain); env(g, t, a, d, v, h); s.connect(f); f.connect(am); am.connect(g); g.connect(o.dst || pan(o.x, o.wet)); s.start(t, Math.random()); s.stop(e + .05); l.start(t); l.stop(e + .05) }
  const clank = (x, size, v, at = 0) => { const b = R(430, 560) / size, p = pan(x, .2); for (const [m, k, d] of [[1, 1, .5], [1.51, .75, .42], [2.76, .6, .34], [4.07, .42, .26], [5.43, .3, .2]]) tone(b * m * R(.985, 1.015), d * size, v * k * .5, { dst: p, at, a: .002 }); noise(.04, v * .6, { type: 'highpass', f: 2500, dst: p, at }) }
  const bell = (x, f, v = .4, d = 1.1, at = 0) => { const p = pan(x, .25); for (const [m, k, q] of [[.5, .3, 1], [1, 1, .85], [1.19, .4, .6], [2, .55, .45], [2.66, .22, .28], [3.01, .2, .22]]) tone(f * m * R(.997, 1.003), d * q, v * k * .4, { dst: p, at, a: .002 }); noise(.02, v * .4, { type: 'highpass', f: 3200, dst: p, at, a: .001 }) }
  const crackle = (x, d, v, n, at = 0, f0 = 1800, f1 = 6000) => { const p = pan(x, .15); for (let k = 0; k < n; k++) noise(R(.003, .012), v * R(.4, 1), { f: R(f0, f1), q: 2, dst: p, at: at + R(0, d) * R(.3, 1), a: .001 }) }
  const glass = (x, v, n, d = .7, at = 0) => { const p = pan(x, .35); noise(.09, v * .9, { type: 'highpass', f: 3000, dst: p, at }); for (let k = 0; k < n; k++) { const f = R(1900, 6200); tone(f, R(.05, .26), v * R(.08, .26), { dst: p, at: at + Math.pow(R(0, 1), 1.6) * d, a: .001 }) } }
  const splat = (x, v, n = 7, at = 0) => { const p = pan(x, .15); noise(.16, v, { type: 'lowpass', f: 1500, to: 260, dst: p, at }); for (let k = 0; k < n; k++) { const f = R(180, 520); tone(f, R(.05, .11), v * R(.25, .5), { to: f * R(1.7, 2.8), dst: p, at: at + .03 + R(0, .32), a: .006 }) } }

  // ---- the crowd: hall noise all the time, cheers and groans built from vowel shaped voices
  const loop = (buf, f, q, type = 'bandpass') => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = G(0); s.buffer = buf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(g); g.connect(amb); s.start(0, Math.random()); return { g, b, s } }
  const mur = [loop(bb, 420, .7), loop(nb, 760, 1.1), loop(nb, 1650, 1.4)], murV = [.55, .030, .012], siz = loop(nb, 5200, .7, 'highpass'), siz2 = loop(nb, 2600, 1.6)
  // cheers and groans are recordings of a synthetic crowd (tools/crowd.mjs), each person with an own voice
  let yay = null, yay2 = null, aww = null; const ready = Promise.all(['cheer1', 'cheer2', 'groan'].map(async f => ctx.decodeAudioData(await (await fetch(new URL(`../assets/snd/${f}.m4a`, import.meta.url))).arrayBuffer()))).then(b => { [yay, yay2, aww] = b }).catch(() => { })
  const voices = (b, v, rate, at = 0) => { if (!b) return; const s = ctx.createBufferSource(), g = G(v); s.buffer = b; s.playbackRate.value = rate; s.connect(g); g.connect(amb); const w = G(.35); g.connect(w); w.connect(send); s.start(now() + at) }
  let hype = 0, lastCheer = -9; const cheer = (k = 1, at = 0) => { hype = Math.max(hype, k); if (now() - lastCheer < .5 && k < .9) return; lastCheer = now(); const f = Math.random() < .5; voices(f ? yay : yay2, .20 + .28 * k, R(.94, 1.06), at); if (k > .8) voices(f ? yay2 : yay, .28 * k, R(.96, 1.12), at + .16) }, groan = k => voices(aww, .5 * k, R(.94, 1.04), .1)
  const clap = (n, at, v = .3) => { for (let i = 0; i < n; i++) { const t = at + i * .16; noise(.05, v, { f: 1500, q: 1.4, at: t, wet: .3 }); noise(.03, v * .7, { f: 2300, q: 1.6, at: t + R(.004, .016), wet: .2 }) } }

  // ---- blasts. A sharp front, a body small speakers can play, a tail in the yard, then the character's own voice
  function kaboom(x, w = 1, fam = 'plain') {
    const v = .42 + .20 * w, p = pan(x * .6, .42 + .14 * w), L = .30 + .22 * w; ducks(.5 + .12 * w, .35 + .22 * w); noise(.012, v * 1.6, { type: 'highpass', f: 1500, dst: p, a: .001 }); noise(L, v * 1.5, { type: 'lowpass', f: 3800, to: 190, dst: p, a: .002 }); noise(L * 1.7, v * .9, { brown: true, type: 'lowpass', f: 900, to: 90, dst: p, a: .004 }); tone(210, L, v * .8, { to: 46, dst: p, a: .002 }); tone(420, L * .5, v * .35, { type: 'triangle', to: 90, dst: p, a: .002 }); if (w > 1.7) { noise(.9 + w * .3, v * .55, { type: 'lowpass', f: 700, to: 120, dst: p, at: .09, a: .03 }); tone(96, .9, v * .6, { to: 34, dst: p, at: .04 }) }
    crackle(x, .5 + .3 * w, .20, 7 + w * 9 | 0, .12); FX[fam]?.(x, w, v)
  }
  const FX = {
    volt: (x, w, v) => { rasp(.22 + .1 * w, v * 1.0, { f: 2600, q: .7, r: 118, x, a: .001, wet: .3 }); rasp(.16, v * .8, { f: 3600, q: .8, r: 172, x: x - 3, at: .14, a: .001 }); crackle(x, .5, .32, 14 + w * 6, .05, 2500, 7500) },
    ice: (x, w, v) => { glass(x, v * .8, 14 + w * 9 | 0, .55 + .2 * w); noise(.5, v * .5, { type: 'highpass', f: 5200, x, at: .05, a: .04, wet: .4 });[1319, 1760, 2349].forEach((f, i) => tone(f, .9, v * .11, { x, at: .12 + i * .05, wet: .5 })) },
    static: (x, w, v) => { for (let i = 0; i < 5 + w * 3; i++) rasp(.045, v * .75, { f: R(700, 4200), q: 1.8, r: R(200, 900), wave: 'square', x: x + R(-3, 3), at: .02 + i * .055, a: .001 }); tone(990, .14, v * .16, { type: 'triangle', to: 1980, x, at: .30 }); noise(.5, v * .35, { type: 'highpass', f: 3200, x, at: .1 }) },
    ink: (x, w, v) => { splat(x, v * 1.1, 8 + w * 5 | 0, .02); splat(x + 2, v * .6, 5, .34); noise(.35, v * .5, { f: 480, to: 190, q: 2.4, x, at: .02 }) },
    fire: (x, w, v) => { noise(.5 + .2 * w, v * .9, { f: 620, to: 1500, q: .7, x, a: .07, h: .08, wet: .3 }); noise(.7 + .2 * w, v * .6, { brown: true, type: 'lowpass', f: 700, x, a: .1, h: .2 }); if (w > 2) crow(x, .32, .42) },
    bloom: (x, w, v) => { [523, 659, 784, 1047, 1319, 1568].slice(0, 3 + w | 0).forEach((f, i) => { tone(f, .7, v * .24, { type: 'triangle', x, at: .06 + i * .055, wet: .5, a: .003 }); tone(f * 2, .4, v * .08, { x, at: .06 + i * .055 }) }); for (let i = 0; i < 9; i++) noise(.05, v * .22, { f: R(900, 1900), q: 1.4, x, at: .3 + i * .07, a: .02 }) },
  }
  // a rooster, built from a buzz through two moving vowel filters
  const crow = (x, v, at = 0) => { const p = pan(x, .4), t0 = now() + at;[[0, .10, 520, 700], [.13, .09, 680, 740], [.25, .13, 700, 900], [.41, .55, 900, 600]].forEach(([d, l, a, b]) => { const o = ctx.createOscillator(), g = G(0), f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), m = G(.6); o.type = 'sawtooth'; o.frequency.setValueAtTime(a, t0 + d); o.frequency.linearRampToValueAtTime((a + b) / 2 * 1.08, t0 + d + l * .3); o.frequency.exponentialRampToValueAtTime(b * .9, t0 + d + l); f1.type = f2.type = 'bandpass'; f1.frequency.value = 1150; f1.Q.value = 3; f2.frequency.value = 2500; f2.Q.value = 4; g.gain.setValueAtTime(.0001, t0 + d); g.gain.linearRampToValueAtTime(v, t0 + d + .02); g.gain.setValueAtTime(v, t0 + d + l * .7); g.gain.linearRampToValueAtTime(.0001, t0 + d + l); o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(m); m.connect(g); g.connect(p); o.start(t0 + d); o.stop(t0 + d + l + .02) }) }
  const ducks = (k, T) => { const t = now(), g = duck.gain; g.cancelScheduledValues(t); g.setValueAtTime(Math.max(.15, 1 - k), t); g.linearRampToValueAtTime(1, t + T + .5) }
  const shell = (x, size = 1) => { const p = pan(x * .5, .7); noise(.4 * size, .30 * size, { type: 'lowpass', f: 1500, to: 160, dst: p, a: .002 }); tone(150, .35, .28 * size, { to: 50, dst: p }); crackle(x, .9, .10, 16, .25, 2500, 7000) }
  const thump = (x, v = .6, f = 110, at = 0) => { tone(f, .22, v * .4, { to: f * .5, x, at }); tone(f * 2.4, .14, v * .55, { type: 'triangle', to: f * 1.1, x, at }); noise(.09, v * .6, { f: 620, q: .7, x, at }) }
  const S = {
    dribble: (x, v = .5) => { tone(R(165, 185), .10, .30 + .12 * v, { to: 92, x, a: .001 }); tone(R(400, 440), .05, .12, { type: 'triangle', to: 220, x, a: .001 }); noise(.028, .20 + .1 * v, { f: 1700, q: .8, x, a: .001 }) },
    step: (x, v = .5) => { if (Math.random() < .10) { const f = R(1500, 2300); tone(f, .07, .035, { type: 'triangle', to: f * R(1.1, 1.35), x, a: .012 }) } else noise(.03, .035 + .03 * v, { f: 420, q: .9, x }) },
    glass: x => glass(x, .55, 40, 1.1, .02), pop: x => { noise(.07, .16, { type: 'lowpass', f: 2600, to: 500, x: x * .8, a: .001, wet: .4 }) }, shell: (x, s) => shell(x, s),
    whistle: x => tone(900, .5, .035, { to: 2600, x: x * .5, wet: .4, a: .08 }),
    // interface: wood, paper and small firecrackers
    move: () => { tone(620, .035, .13, { type: 'triangle', to: 480, a: .001 }); noise(.012, .10, { f: 2600, q: 1, a: .001 }) }, ok: () => { noise(.05, .30, { type: 'lowpass', f: 3500, to: 700, a: .001 }); tone(392, .14, .16, { type: 'triangle', a: .002 }); tone(587, .22, .15, { type: 'triangle', at: .055, a: .002 }) }, back: () => { tone(440, .09, .13, { type: 'triangle', to: 300, a: .002 }); noise(.03, .12, { f: 1100, a: .001 }) },
    join: () => { noise(.09, .5, { type: 'lowpass', f: 3600, to: 400, a: .001 }); crackle(0, .3, .22, 8, .03);[392, 494, 587].forEach((f, i) => tone(f, .16, .14, { type: 'triangle', at: .04 + i * .05 })) }, ready: () => { thump(0, .8, 150); noise(.05, .35, { f: 900, q: .8, a: .001 }); bell(0, 784, .22, .6, .05) }, no: () => { tone(180, .10, .22, { type: 'triangle', to: 150 }); tone(150, .14, .22, { type: 'triangle', to: 120, at: .12 }) },
    pick: i => { const x = 0, w = 1; const n = ['volt', 'ice', 'static', 'ink', 'fire', 'bloom'], k = ROSTER[i]?.fx; if (k === 'fire') crow(0, .16); else if (n.includes(k)) FX[k](x, w, .22) },
    count: n => { thump(0, .7, 140); bell(0, n ? 523 : 1047, .34, n ? .5 : 1.2) }, horn: () => { for (const f of [185, 233, 277]) { tone(f, .3, .22, { type: 'sawtooth', h: .65, a: .02, wet: .4 }) } noise(.8, .10, { f: 700, q: 1.5, a: .03 }) },
  }
  // emotes: short and quiet, somebody will press it all evening. vox is a small voice, a buzz through two vowel filters
  const vox = (f0, f1, d, v, at = 0, F = [760, 1250], wob = 0) => { const t = now() + at, p = pan(0, .12), o = ctx.createOscillator(), g = G(0); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); if (wob) { const l = ctx.createOscillator(), a = G(f0 * .05); l.frequency.value = wob; l.connect(a); a.connect(o.frequency); l.start(t); l.stop(t + d + .05) } env(g, t, Math.min(.03, d * .25), d * .55, v, d * .2); F.forEach((f, i) => { const b = ctx.createBiquadFilter(), k = G(i ? .55 : 1); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 4; o.connect(b); b.connect(k); k.connect(g) }); g.connect(p); o.start(t); o.stop(t + d + .05) }
  const plop = (v = 1) => { tone(330, .06, .15 * v, { type: 'triangle', to: 760, a: .003 }); noise(.02, .10 * v, { f: 2200, a: .001 }) }
  const EMO = {
    e_haha: () => [[300, 235], [285, 220], [265, 200], [235, 165]].forEach(([a, b], i) => { noise(.05, .05, { f: 1500, at: i * .13, a: .01 }); vox(a, b, .11, .34, .02 + i * .13) }),
    e_cry: () => { vox(520, 390, .34, .22, 0, [360, 820], 9); vox(480, 300, .52, .22, .40, [360, 820], 8) },
    e_zzz: () => { rasp(.34, .36, { f: 420, to: 760, q: 1.2, r: 34, rto: 25, a: .12, h: .1 }); tone(1150, .42, .045, { to: 620, at: .66, a: .06 }) },
    e_cluck: () => { [0, .15, .27].forEach((t, i) => vox(430 + i * 25, 300, .07, .34, t, [900, 1900])); vox(520, 900, .13, .30, .42, [1050, 2300]); vox(900, 560, .20, .30, .54, [1100, 2400]) },
    e_nice: () => { [0, .17, .34, .47].forEach((t, i) => { noise(.05, .46, { f: 1400 + i * 60, q: 1.3, at: t, a: .001, wet: .15 }); noise(.035, .28, { f: 2400, q: 1.6, at: t + .008, a: .001 }) }) },
    e_shh: () => noise(.34, .085, { type: 'highpass', f: 2800, to: 3800, a: .07, h: .22 }),
    e_tick: () => [0, .30, .60, .90].forEach((t, i) => { tone(i % 2 ? 940 : 1260, .045, .20, { type: 'triangle', at: t, a: .001 }); noise(.012, .16, { f: 3200, q: 1.4, at: t, a: .001 }) }),
    e_fire: () => { noise(.42, .22, { f: 480, to: 1500, q: .7, a: .10, h: .06 }); crackle(0, .55, .16, 9, .14, 1800, 5200) },
    e_salute: () => { [0, .09, .18].forEach(t => noise(.035, .15, { f: 1900, q: .8, at: t, a: .001 })); tone(392, .10, .12, { type: 'square', at: .28, a: .006 }); tone(523, .26, .12, { type: 'square', at: .40, a: .006 }) },
    e_palm: () => { noise(.05, .34, { f: 1100, q: .8, a: .001 }); vox(230, 150, .30, .20, .16, [420, 900]) },
    e_chef: () => { noise(.03, .16, { f: 1500, q: 2, a: .001 }); tone(520, .06, .13, { type: 'triangle', to: 1400, at: .02, a: .004 }); tone(1568, .30, .07, { at: .16 }); tone(2093, .30, .05, { at: .22 }) },
  }
  S.emote = id => (EMO[id] || plop)()
  const T0 = {}; const gate = (k, d) => { const t = now(); if (t - (T0[k] ?? -9) < d) return true; T0[k] = t; return false }
  function event(e, St, local = []) {
    const p = St.P[e.p], x = e.x ?? p?.x ?? 0, me = local.includes(e.p) ? 1 : .72
    switch (e.k) {
      case 'score': { const dunk = e.kind === 'dunk' || e.kind === 'oop', w = e.sup ? 3 : dunk ? 1.9 : e.kind === 'three' ? 1.5 : 1; noise(.16, .34, { type: 'highpass', f: 2800, to: 1600, x, a: .01 }); if (dunk) clank(x, 1.5, .5); kaboom(x, w, ROSTER[p.c].fx); if (e.sup && dunk || e.poster >= 0) S.glass(x); cheer(w > 2 ? 1.2 : dunk ? 1 : e.kind === 'three' ? .85 : .5, .12); if (w > 1.4) clap(w > 2 ? 9 : 6, .9); break }
      case 'fuse': kaboom(x, 1.6, 'plain'); groan(1); break
      case 'grab': noise(.05, .62 * me, { f: 900, q: .8, x, a: .001 }); tone(230, .07, .42 * me, { to: 140, x }); if (e.why === 'steal') cheer(.45); break
      case 'jump': noise(.09, .55 * me, { f: 520, to: 900, q: .9, x }); if (e.sup) noise(.5, .3, { f: 700, to: 2600, q: .8, x, a: .1 }); break
      case 'land': thump(x, .34 * (p.c === 1 ? 1.7 : 1) * me, 95); break
      case 'shot': noise(.10, .34 * me, { f: 1500, to: 700, q: .8, x }); if (e.perfect) { bell(x, 1175, .30 * me, .6); bell(x, 1760, .16 * me, .5, .05) } if (e.sup) { noise(.6, .5, { f: 500, to: 3200, q: .7, x, a: .05 }); rasp(.5, .3, { f: 1400, to: 3000, r: 55, x }) } break
      case 'dunkup': noise(e.sup ? .8 : .34, e.sup ? .55 : .28, { f: 420, to: e.sup ? 3400 : 1900, q: .7, x, a: e.sup ? .35 : .08, wet: .2 }); if (e.sup) { tone(196, .9, .20, { to: 784, type: 'sawtooth', x, a: .2, wet: .3 }); thump(x, 1, 90); voices(yay, .28, .86) } break
      case 'lit': noise(.45, .42, { f: 500, to: 2600, q: .8, x, a: .05 });[587, 784, 988, 1175].forEach((f, i) => bell(x, f, .24, .7, i * .06)); break
      case 'pass': noise(.12, .62 * me, { f: 900, to: 1900, q: 1, x, a: .012 }); break
      case 'lob': tone(620, .5, .07, { to: 1250, x, a: .05, wet: .3 }); noise(.2, .4, { f: 700, to: 1500, x }); break
      case 'steal': noise(.09, .5, { f: 1700, q: .8, x, a: .001 }); tone(520, .12, .24, { type: 'triangle', to: 880, x }); break
      case 'lunge': noise(.12, .16 * me, { f: 700, to: 1300, q: .9, x, a: .02 }); break
      case 'shoveup': noise(.14, .16 * me, { f: 480, to: 900, q: .8, x, a: .03 }); break
      case 'shove': thump(x, 1.0, 130); noise(.10, .5, { f: 520, q: .8, x, a: .001 }); groan(.4); break
      case 'thud': thump(x, .9, 85); break
      case 'sting': for (let i = 0; i < 4; i++) noise(.02, .3, { f: 3000, q: 2, x, at: i * .025, a: .001 }); tone(700, .18, .14, { type: 'triangle', to: 1300, x, at: .06 }); break
      case 'block': noise(.05, 1.0, { type: 'lowpass', f: 4200, to: 700, x, a: .001 }); thump(x, 1.1, 150); clank(x, .9, .12, .02); cheer(e.big ? .9 : .7, .1); break
      case 'poster': thump(x, 1, 100); break
      case 'spin': noise(.2, .2 * me, { f: 600, to: 1500, q: .9, x, a: .06 }); break
      case 'rim': clank(x, 1.15, .16 + .5 * e.v); tone(R(300, 320), .14, .16 * e.v, { x }); if (e.v > .3 && !gate('ooh', 3)) groan(.32); break
      case 'board': thump(x, .7, 190); noise(.05, .35, { f: 1300, q: 1.2, x }); break
      case 'bounce': S.dribble(x, e.v); break
      case 'tick': noise(.012, .4, { type: 'highpass', f: 2600, a: .001 }); tone(e.s <= 2 ? 1320 : 990, .06, .22, { type: 'triangle', a: .001 }); break
      case 'dud': noise(.5, .3, { f: 3200, to: 900, q: .8, x }); break
      case 'beep': bell(0, 880, .20, .35); break
      case 'mortar': noise(.20, .8, { type: 'lowpass', f: 1500, to: 200, x, a: .002, wet: .5 }); tone(170, .22, .6, { to: 60, x, a: .002 }); tone(700, .5, .05, { to: 1500, x, at: .08, a: .05 }); break
      case 'buzzer': S.horn(); break
      case 'sudden': S.horn(); cheer(.9, .3); break
      case 'go': S.count(0); kaboom(0, .8); cheer(.7, .1); break
      case 'over': S.horn(); cheer(1.3, .2); for (let i = 0; i < 4; i++) voices(i % 2 ? yay : yay2, .32, R(.92, 1.08), .8 + i * .9); clap(20, 1.2, .24); break
    }
  }
  const sfxHook = (k, o = {}) => { if (k === 'step' && gate('step', .05)) return; if (k === 'pop' && gate('pop', .035)) return; S[k]?.(o.x || 0, o.v ?? .5) }
  // steady layers follow the match: fuse sizzle at the ball, crowd by excitement
  function update(dt, St, playing) {
    hype = Math.max(playing ? .16 : .06, hype - dt * .22); const t = now(), H = clamp(hype, 0, 1.2); mur.forEach((m, i) => m.g.gain.setTargetAtTime(murV[i] * (.55 + .8 * H) * (playing ? 1 : .45), t, .25)); const live = playing && St && (St.B.st === 'held' || St.B.st === 'pass' || St.B.st === 'air') && St.phase === 'play', hot = live && St.B.team >= 0 ? clamp(1 - St.B.fuse / 6, 0, 1) : 0
    siz.g.gain.setTargetAtTime(live ? .010 + .055 * hot : 0, t, .08); siz2.g.gain.setTargetAtTime(live ? .010 + .10 * hot * (.7 + .3 * Math.sin(t * 40)) : 0, t, .05)
  }
  const music = makeMusic(ctx, mus, nb)
  const vol = { m: 1, s: 1 }; const setVol = (m, s) => { vol.m = m; vol.s = s; mus.gain.setTargetAtTime(.34 * m, now(), .05); sfx.gain.setTargetAtTime(.62 * s, now(), .05); amb.gain.setTargetAtTime(.5 * s, now(), .05); send.gain.setTargetAtTime(.30 * s, now(), .05) }
  const unlock = () => { if (own && ctx.state !== 'running') ctx.resume() }
  return { ctx, ready, event, sfx: sfxHook, ui: (k, a) => S[k]?.(a), update, unlock, setVol, music, kaboom, cheer, groan, duck: ducks, out, mute: on => out.gain.setTargetAtTime(on ? 0 : 1, now(), .03) }
}
