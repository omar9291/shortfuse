// Bodies and motion. Every bone is flat (no parents), so one solver places the whole figure each frame:
// pose numbers -> spine chain -> two bone reach for arms and legs -> springs for hair, tentacles and antennas.
// Character space: y up, faces +z, its left is +x. Hand and foot targets use "out" for x, so both sides share numbers.
import * as THREE from 'three'
import { ROSTER } from './roster.js'
import { TEAM, toyMaterial, tex, asset, loadBin } from './look.js'
import { C } from './sim.js'
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }, wrap = a => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI }
const back = (x, k = 1.7) => { x = clamp(x, 0, 1) - 1; return 1 + x * x * ((k + 1) * x + k) }
// pose slots
const hip = 0, hr = 3, sr = 6, cr = 9, nr = 12, HL = 15, HR = 18, PL = 21, PR = 24, FX = 27, CU = 29, FL = 31, FR = 34, FP = 37, EL = 39, SH = 41, BW = 43, OL = 45, OR = 48, BY = 51, AIR = 52, FY = 53, LK = 55, GW = 57, PV = 59, N = 60
const v3 = (T, k, x, y, z) => { T[k] = x; T[k + 1] = y; T[k + 2] = z }, v2 = (T, k, a, b) => { T[k] = a; T[k + 1] = b }
const mix = (T, A, B, w) => { for (let i = 0; i < N; i++)T[i] = A[i] + (B[i] - A[i]) * w }
const cache = new Map()
async function load(id) {
  if (!cache.has(id)) cache.set(id, (async () => { const [g, col, nrm, orm, meta] = await Promise.all([loadBin(id), tex(id + '_col.webp', { srgb: true }), tex(id + '_nrm.webp'), tex(id + '_orm.webp'), fetch(asset(id + '.json')).then(r => r.json())]); return { geo: g.meshes[0].geo, joints: g.joints, maps: { col, nrm, orm }, meta } })())
  return cache.get(id)
}
export const preload = ids => Promise.all(ids.map(load))
// scratch
const a1 = new V3(), a2 = new V3(), a3 = new V3(), a4 = new V3(), a5 = new V3(), a6 = new V3(), a7 = new V3(), S0 = new V3(), T0 = new V3(), E0 = new V3(), D0 = new V3(), PP = new V3(), q1 = new Q4(), q2 = new Q4(), q3 = new Q4(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), m1 = new M4(), m2 = new M4(), m3 = new M4(), ONE = new V3(1, 1, 1), X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1)
const eul = (q, x, y, z) => q.setFromEuler(eu.set(x, y, z))
const basisQ = (q, a, b) => { a7.crossVectors(a, b); m1.makeBasis(a, b, a7); return q.setFromRotationMatrix(m1) }

export class Rig {
  static async make(charIndex, team) { const r = new Rig(); await r.init(charIndex, team); return r }
  async init(ci, team) {
    const c = this.c = ROSTER[ci], A = await load(c.id); this.ci = ci; this.team = team; this.meta = A.meta
    const J = this.J = {}; for (const n in A.meta.joints) J[n] = new V3(...A.meta.joints[n])
    if (A.meta.screen) { const cv = document.createElement('canvas'); cv.width = 160; cv.height = 136; this.cv = cv; this.cx = cv.getContext('2d'); this.face = new THREE.CanvasTexture(cv); this.face.colorSpace = THREE.SRGBColorSpace; this.face.magFilter = THREE.LinearFilter; this.face.generateMipmaps = false; this.face.minFilter = THREE.LinearFilter }
    this.mat = toyMaterial(A.maps, team, { screen: A.meta.screen, face: this.face }); this.U = this.mat.userData.U
    const me = this.mesh = new THREE.SkinnedMesh(A.geo, this.mat); me.bindMode = THREE.DetachedBindMode; me.castShadow = me.receiveShadow = true; me.frustumCulled = false
    const bones = A.joints.map(n => { const b = new THREE.Bone(); b.name = n; return b }); this.B = {}; bones.forEach(b => this.B[b.name] = b)
    me.bind(new THREE.Skeleton(bones, A.joints.map(n => new M4().makeTranslation(-J[n].x, -J[n].y, -J[n].z))), new M4())
    this.group = new THREE.Group(); this.group.add(me); this.W = {}; for (const n in J) this.W[n] = { p: J[n].clone(), q: new Q4() }
    // lengths and rest frames
    this.La = J['uarm.L'].distanceTo(J['farm.L']) + J['farm.L'].distanceTo(J['hand.L']); this.Ll = J['thigh.L'].distanceTo(J['shin.L']) + J['shin.L'].distanceTo(J['foot.L']); this.H = J.hips.y; this.hand = A.meta.hand; this.stretch = c.id === 'telly' ? 1.45 : c.id === 'octavia' ? 1.3 : 1.1
    this.reach = J['uarm.L'].y + this.La + this.hand * .55; this.lift = Math.max(0, c.h * 1.22 + .1 - this.reach); this.wide = c.r
    this.limb = {}
    for (const s of ['L', 'R']) { const o = s === 'L' ? 1 : -1
      const mk = (a, b, d, pole) => { const A0 = J[a + s], B0 = J[b + s], D = J[d + s], u = B0.clone().sub(A0), f = D.clone().sub(B0), dir = D.clone().sub(A0).normalize(), nrm = dir.clone().cross(pole).normalize(), lu = u.length(), lf = f.length(); u.normalize(); f.normalize(); const nb = v => nrm.clone().addScaledVector(v, -nrm.dot(v)).normalize(), inv = v => basisQ(new Q4(), v, nb(v)).clone().invert(); return { lu, lf, u, f, iu: inv(u), jf: inv(f) } }
      const arm = mk('uarm.', 'farm.', 'hand.', new V3(.3 * o, -.1, -1)), leg = mk('thigh.', 'shin.', 'foot.', new V3(.1 * o, 0, 1))
      const pn = new V3(-.77 * o, -.5, .2); pn.addScaledVector(arm.f, -pn.dot(arm.f)).normalize(); arm.palm = pn; arm.curl = arm.f.clone().cross(pn).normalize(); this.limb['a' + s] = arm; this.limb['l' + s] = leg }
    this.P = new Float32Array(N); this.T = new Float32Array(N); this.O = new Float32Array(N); this.A = new Float32Array(N); this.Bb = new Float32Array(N); this.rate = 16; this.key = ''; this.first = true
    this.bq = new Q4(); this.bt = new Q4(); this.bo = new Q4(); this.pv = new V3(0, J.hips.y, 0); this.ph = Math.random(); this.dph = 0; this.spd = 0; this.lv = new V3(); this.lean = new V3(); this.tw = [0, 0]; this.time = Math.random() * 20; this.sq = 0; this.sqv = 0; this.py = 0
    this.ball = new V3(); this.ballL = new V3(); this.ballQ = 0; this.hasBall = false; this.blinkT = 1 + Math.random() * 3; this.blink = 0; this.mood = 'ok'; this.moodT = 0; this.gaze = new V3(0, 1.5, 6); this.side = -1; this.bvel = new V3(); this.pvel = new V3(); this.pos = new V3(); this.wpos = new V3(); this.tumble = null; this.sp = {}; this.steps = 0; this.onStep = null; this.onBounce = null
    for (const n in J) if (n.startsWith('x_')) this.sp[n] = { x: 0, z: 0, vx: 0, vz: 0 }
    this.fc = { mw: 1, mh: 1, br: 0, ba: 0, lid: 0, jaw: 0 }; this.handW = { L: new V3(), R: new V3() }; this.headW = new V3(); this.chestW = new V3(); this.faceT = 0; return this
  }
  dispose() { this.mat.dispose(); this.mesh.skeleton.dispose(); this.face?.dispose() }
  setMood(m, t = 1) { this.mood = m; this.moodT = t }

  // ------------------------------------------------------------------ pose library. All write into T
  base(T) { T.fill(0); v3(T, HL, .34, -.90, .08); v3(T, HR, .34, -.90, .08); v3(T, PL, -1, 0, .2); v3(T, PR, -1, 0, .2); v2(T, CU, .35, .35); T[hip + 1] = -.035; v3(T, OL, 0, 0, 0); v3(T, OR, 0, 0, 0) }
  idle(T, t) { this.base(T); const b = sin(t * 2.1); T[hip + 1] = -.04 + b * .008; T[sr] = .03 + b * .012; T[cr] = .02 - b * .02; v3(T, FL, .05, 0, .02); v3(T, FR, .05, 0, -.02); T[HL + 1] += b * .02; T[HR + 1] += b * .02; T[nr + 2] = sin(t * .7) * .04; T[hip] = sin(t * 1.05) * .012 }
  guard(T, t) { this.base(T); const b = sin(t * 9), k = Math.abs(sin(t * 4.5)); T[hip + 1] = -.15 + k * .03; T[sr] = .26; T[cr] = .10; T[nr] = -.28; v3(T, FL, .24, 0, .06); v3(T, FR, .24, 0, -.06); v3(T, HL, .88, .02 + b * .05, .42); v3(T, HR, .84, -.02 - b * .05, .45); v3(T, PL, .1, .1, 1); v3(T, PR, .1, .1, 1); v2(T, FX, -.35, -.35); v2(T, CU, .05, .05); v2(T, EL, .4, .4); v2(T, FY, .3, .3) }
  run(T, t, v, lx, lz) {
    this.base(T); const f = this.ph * TAU, k = clamp(v / 7, 0, 1.15), fw = lz, L = this.Ll, amp = clamp(v * .34 / L * .5, .12, .62)
    for (const s of [0, 1]) { const c = (this.ph + s * .5) % 1, F = s ? FR : FL, o = s ? -1 : 1, st = .40; let d, y, p; if (c < st) { const u = c / st; d = 1 - 2 * u; y = ss(.62, 1, u) * .07; p = u < .2 ? -.35 * (1 - u / .2) : ss(.55, 1, u) * .75 } else { const u = (c - st) / (1 - st); d = -cos(u * PI) * (1 + .25 * sin(u * PI)); y = .07 + sin(u * PI) * (.30 + .28 * k) + (1 - u) * .05 * k; p = lerp(1.05, -.35, ss(.15, .95, u)) }
      v3(T, F, o * d * lx * amp - .02 + Math.abs(lx) * .06, y * (.35 + .65 * k), d * lz * amp + .04 * k); T[FP + s] = p * (.4 + .6 * k) * (lz < -.2 ? -.5 : 1) }
    T[hip + 1] = -.07 - .05 * k + Math.abs(sin(f + .5)) * .07 * k; T[hr] = .06 * k * fw; T[sr] = .10 * k * fw + .04; T[cr] = .10 * k * fw; T[nr] = -.16 * k * fw; T[hr + 1] = sin(f) * .16 * k * fw; T[cr + 1] = -sin(f) * .30 * k * fw; T[hr + 2] = cos(f) * .05 * k - lx * .12 * k; T[sr + 2] = -lx * .10 * k
    const sw = cos(f) * fw; v3(T, HL, .36, -.42 - .10 * Math.max(0, -sw) + .1 * Math.max(0, sw), .24 - .62 * sw * k); v3(T, HR, .36, -.42 - .10 * Math.max(0, sw) + .1 * Math.max(0, -sw), .24 + .62 * sw * k); v2(T, CU, .9, .9); v2(T, EL, .25, .25)
  }
  ballHand(T, hold) {            // right hand on the bouncing ball, left arm shields
    if (hold) { v2(T, BW, 1, 1); v3(T, OL, 1, 0, -.25); v3(T, OR, 1, 0, -.25); v3(T, PL, -1, 0, 0); v3(T, PR, -1, 0, 0) }
    else { T[BW + 1] = 1; v3(T, OR, 0, 1, -.35); v3(T, PR, 0, -1, .1); T[FX + 1] = -.25; T[CU + 1] = .15; T[EL + 1] = .55; if (this.spd < 3) { v3(T, HL, .75, -.28, .42); v3(T, PL, -.2, -.2, 1); T[CU] = .3; T[EL] = .5 } }
  }
  air(T, t) { this.base(T); T[AIR] = 1; T[hip + 1] = 0; v3(T, FL, .06, .10, -.10); v3(T, FR, .04, .30, -.34); v2(T, FP, .5, .9); v3(T, HL, .7, .25, .25); v3(T, HR, .7, .25, .25) }

  solveState(T, p, X_, dt) {
    const t = p.t, d = p.d || {}, st = p.st, hot = X_.hasBall, J = this.J, id = this.c.id; this.rate = 15; this.bt.identity(); let bhand = 'both', key = st; const G = this.goal ||= [new V3(), new V3()]
    const slam = (T, both, k) => { const rim = X_.rim; for (const n of both ? [0, 1] : [1]) grip(T, n, k, rim.x + (both ? (n ? -.13 : .13) : -.02), rim.y + .16, rim.z - .10) }
    const grip = (T, n, k, x, y, z) => { G[n].set(x, y, z); T[GW + n] = k; const pk = n ? PR : PL; T[pk + 1] = lerp(T[pk + 1], -1, k); T[FX + n] = lerp(T[FX + n], .75, k) }
    if (st === 'free' || st === 'pass') {
      const v = this.spd, w = ss(.35, 1.6, v), def = X_.foeBall && !hot && X_.phase === 'play' && X_.near < 5
      if (X_.act && v < .8) { key = 'act' + X_.act; this.act(T, X_.act, X_.actT) }
      else { def ? this.guard(this.A, this.time) : this.idle(this.A, this.time); this.run(this.Bb, this.time, v, this.lv.x, this.lv.z); if (def) { const k = .55 * (1 - ss(4.5, 6.5, v)); for (const i of [HL, HL + 1, HL + 2, HR, HR + 1, HR + 2, PL, PL + 1, PL + 2, PR, PR + 1, PR + 2, FX, FX + 1, CU, CU + 1, EL, EL + 1, sr, hip + 1]) this.Bb[i] = lerp(this.Bb[i], this.A[i], k) } mix(T, this.A, this.Bb, w) }
      if (hot) { this.ballHand(T, X_.phase !== 'play'); T[hip + 1] -= .05; T[sr] += .08; if (X_.hot > .5) { T[nr + 2] += sin(this.time * 38) * .03; T[sr] += .05 } }
      if (st === 'pass') { const k = 1 - ss(.05, .24, t); v3(T, HL, lerp(T[HL], .05, k), lerp(T[HL + 1], .02, k), lerp(T[HL + 2], 1.05, k)); v3(T, HR, lerp(T[HR], .05, k), lerp(T[HR + 1], .02, k), lerp(T[HR + 2], 1.05, k)); v3(T, PL, 0, 0, 1); v3(T, PR, 0, 0, 1); T[sr] += .25 * k; T[FL + 2] += .25 * k; this.rate = 30 }
      if (X_.slump) { const k = 1 - w; T[nr] += .42 * k; T[sr] += .18 * k; T[SH] = T[SH + 1] = -.03 * k; T[nr + 1] += sin(this.time * 3.2) * .28 * k; v3(T, HL, .22, -.96, .1); v3(T, HR, .22, -.96, .1) }
      key = st + (hot ? 'b' : '') + (X_.slump ? 's' : '') + (def ? 'd' : '') + (X_.act && v < .8 ? X_.act : '')
    } else if (st === 'shoot') {
      this.base(T); this.rate = 26; const up = ss(.05, .24, t), rel = d.done; T[AIR] = ss(.0, .12, p.y); T[hip + 1] = lerp(-.24, .0, up); T[sr] = lerp(.28, -.06, up); T[cr] = lerp(.1, -.06, up); T[nr] = lerp(-.1, -.12, up); v3(T, FL, .06, .02, .02); v3(T, FR, .03, .04 + .10 * up, -.06 - .14 * up); v2(T, FP, .55 * up, .8 * up)
      if (hot && !rel) { v3(T, HR, .02, lerp(-.05, .70, up), lerp(.70, .52, up)); v3(T, HL, .06, lerp(-.05, .66, up), lerp(.70, .52, up)); v3(T, PR, -.45, .35, .8); v3(T, PL, -1, 0, 0); v2(T, FX, 0, -.75 * up); v2(T, CU, .15, .1); bhand = 'cradle'; const sh = clamp((d.held || 0) - .5, 0, .3) * 3; T[hip] = sin(this.time * 70) * .012 * sh; if (d.sup) { T[FL + 1] = .32; T[FR + 1] = .42; T[FL + 2] = .1; T[BY] = .25 * up } }
      else { key = 'shootr'; v3(T, HR, -.12, .97, .30); v3(T, HL, .18, .72, .42); v3(T, PR, 0, -.3, 1); v3(T, PL, -1, 0, .2); v2(T, FX, -.1, 1.05); v2(T, CU, .2, .55); this.rate = 34 }
    } else if (st === 'dunk' || st === 'oop') {
      const T_ = d.T || .7, oop = st === 'oop', u = oop ? clamp((t / T_ - .38) / .62, 0, 1) : clamp(t / T_, 0, 1), sty = d.style || 'spin'; key = 'dunk' + sty; this.rate = 18; this.base(T); T[AIR] = ss(0, .15, u); const g = 1 - ss(0, .14, u), sl = ss(.80, .96, u); T[BY] = this.lift * ss(.1, .85, u)
      T[hip + 1] = -.22 * g; T[sr] = .3 * g - .1; T[nr] = -.25; bhand = 'R'; v3(T, PL, .2, 0, 1); v3(T, PR, .2, .2, 1); v2(T, CU, .1, .25); v2(T, FP, .6, .9)
      const w = ss(.12, .45, u) * (1 - sl); v3(T, FL, .08, .80 * w + .05, .52 * w); v3(T, FR, .06, .30 * w + .05, -.80 * w); v3(T, HL, .85, .25, .30); v3(T, HR, .30, .85, -.30)
      if (oop) { if (u <= 0) { this.run(T, t, 5, 0, 1) } else { bhand = 'none'; v3(T, HR, .12, .95, .28); v3(T, HL, .30, .85, .25); v3(T, PR, -.3, .1, 1); v3(T, PL, -.5, .1, 1); slam(T, false, sl) } T[nr] = -.45 }
      else if (sty === 'super') {
        bhand = 'both2'; const tuck = ss(.08, .35, u) * (1 - ss(.50, .68, u)), arch = ss(.52, .74, u) * (1 - ss(.84, .95, u)); q1.setFromAxisAngle(Y, (1 - Math.pow(1 - clamp((u - .06) / .62, 0, 1), 1.6)) * TAU * 2); this.bt.copy(q1); if (id === 'telly' || id === 'needles') { q2.setFromAxisAngle(X, -ss(.10, .64, u) * TAU); this.bt.copy(q2) }
        v3(T, FL, .08, .72 * tuck + .30 * arch, .28 * tuck - .40 * arch); v3(T, FR, .08, .72 * tuck + .42 * arch, .28 * tuck - .48 * arch); T[sr] = .5 * tuck - .38 * arch + .35 * sl; T[cr] = .3 * tuck - .30 * arch + .25 * sl; T[nr] = -.1 - .2 * arch; const hy = lerp(-.2, .92, ss(.2, .6, u)), hz = lerp(.55, -.38, ss(.35, .72, u)); v3(T, HL, .06, hy, hz); v3(T, HR, .06, hy, hz); v3(T, PL, -.7, .2, .6); v3(T, PR, -.7, .2, .6); T[BY] = this.lift * ss(.1, .6, u) + .35 * arch + .1 * w; slam(T, true, sl) }
      else if (sty === 'spin') { bhand = 'both2'; q1.setFromAxisAngle(Y, ss(.10, .74, u) * TAU); this.bt.copy(q1); v3(T, HL, .05, .80, .15); v3(T, HR, .05, .80, .15); v3(T, PL, -.8, 0, .5); v3(T, PR, -.8, 0, .5); v3(T, FL, .10, .55 * w, .1); v3(T, FR, .10, .55 * w, .0); slam(T, true, sl) }
      else if (sty === 'cannon') { bhand = 'both2'; const c = ss(.25, .6, u) * (1 - sl); v3(T, HL, .02, lerp(.35, .80, c), lerp(.6, -.45, c)); v3(T, HR, .02, lerp(.35, .80, c), lerp(.6, -.45, c)); v3(T, PL, -.7, .2, .6); v3(T, PR, -.7, .2, .6); T[sr] = -.32 * c + .35 * sl; T[cr] = -.24 * c + .2 * sl; v3(T, FL, .30, .85 * w, .40 * w - .5 * c); v3(T, FR, .30, .85 * w, .40 * w - .5 * c); slam(T, true, sl) }
      else if (sty === 'windmill') { const k = lerp(-.06, .56, ss(.12, .84, u)) * TAU; v3(T, HR, .28, -cos(k) * .98, -sin(k) * .98); T[EL + 1] = 1; T[cr + 1] = -.5 * sin(k); T[HL] = .8; v3(T, PR, 0, -.2, 1); T[hr + 1] = -.3 * w; slam(T, false, ss(.84, .97, u)) }
      else if (sty === 'behind') { const a = ss(.10, .42, u), b = ss(.42, .80, u); v3(T, FL, .05, .95 * w, .85 * w); v3(T, FR, .06, .20, -.60 * w); if (u < .44) { v3(T, HR, lerp(.35, -.55, a), lerp(-.3, -.88, a), lerp(.6, .40, a)); v3(T, HL, .0, -.8, .55); bhand = 'R' } else { bhand = 'L'; key += '2'; v3(T, HL, lerp(-.1, .28, b), lerp(-.85, .90, b), lerp(.45, -.42, ss(0, .7, b))); v3(T, HR, .85, .1, .2); grip(T, 0, sl, X_.rim.x + .02, X_.rim.y + .16, X_.rim.z - .10) } T[sr] = .25 * w; q1.setFromAxisAngle(Y, -ss(.35, .8, u) * TAU); this.bt.copy(q1) }
      else if (sty === 'tomahawk') { const c = ss(.12, .5, u) * (1 - sl); v3(T, HR, .22, lerp(.4, .72, c), lerp(.4, -.66, c)); T[EL + 1] = .7; v3(T, HL, 1.0, .28 + sin(u * 26) * .3 * w, -.15); T[sr] = -.40 * c + .40 * sl; T[cr] = -.34 * c + .25 * sl; T[nr] = .15 * c - .2; v3(T, FL, .14, .55 * w, -.80 * w); v3(T, FR, .26, .85 * w, -.85 * w); slam(T, false, sl) }
      else if (sty === 'heli') { q1.setFromAxisAngle(Y, ss(.06, .80, u) * TAU * 3); this.bt.copy(q1); v3(T, HL, 1.0, .05, 0); v3(T, HR, 1.0, .15, 0); v3(T, PR, 0, 1, 0); v3(T, PL, 0, -1, 0); v3(T, FL, .65 * w, .35 * w, 0); v3(T, FR, .65 * w, .35 * w, 0); slam(T, false, sl) }
    } else if (st === 'hang') {
      this.base(T); this.rate = 24; T[AIR] = 1; const sw = sin(t * 8.5) * Math.exp(-t * 1.1), rim = X_.rim, dz = this.meta.headR + .10, ln = this.La * 1.12, top = J['uarm.L'].y + Math.sqrt(Math.max(.05, ln * ln - dz * dz)); T[PV] = top - this.H; q1.setFromAxisAngle(X, -.75 * sw - .12); this.bt.copy(q1); T[BY] = rim.y + .03 - top; T[hip + 2] = (rim.z - C.rimR - .02 - dz) / this.H
      grip(T, 0, 1, rim.x + .15, rim.y + .02, rim.z - C.rimR - .02); grip(T, 1, 1, rim.x - .15, rim.y + .02, rim.z - C.rimR - .02); v3(T, PL, 0, -.4, 1); v3(T, PR, 0, -.4, 1); v2(T, FX, .9, .9); v2(T, CU, 1.4, 1.4); v3(T, FL, .22, .62, .30 + .3 * sw); v3(T, FR, .22, .50, .02 + .3 * sw); v2(T, FP, .5, .5); T[nr] = -.15; bhand = 'none'
    } else if (st === 'jump') {
      this.air(T, t); this.rate = 20; if (d.fall) { v3(T, HL, .85, .28 + sin(this.time * 22) * .12, .1); v3(T, HR, .85, .28 - sin(this.time * 22) * .12, .1); v3(T, FL, .10, .06, .06); v3(T, FR, .10, .12, -.10); v2(T, FP, .2, .2); key = 'fall' }
      else if (X_.phase !== 'play') { v3(T, HR, .1, .98, .1); v3(T, HL, .1, .98, .1); v2(T, CU, 1.4, 1.4); T[FL + 1] = .3 }
      else { v3(T, HR, .06, 1.0, .24); v3(T, HL, .45, .75, .25); v3(T, PR, 0, 0, 1); v3(T, PL, 0, 0, 1); v2(T, CU, 0, 0); T[nr] = -.35; if (hot) { v2(T, BW, 0, 0); bhand = 'cradle'; v3(T, HR, .0, .75, .4); v3(T, HL, .0, .75, .4); v3(T, PR, -1, 0, 0); v3(T, PL, -1, 0, 0) } }
    } else if (st === 'lunge') {
      this.guard(T, this.time); this.rate = 30; const k = ss(0, .08, t) * (1 - ss(.26, .5, t)), oc = id === 'octavia' ? 1.55 : 1.05; v3(T, HR, lerp(.6, -.05, k), lerp(-.1, .02, k), lerp(.4, oc, k)); v3(T, HL, .7, -.1, -.35 * k); T[sr] += .25 * k; T[cr + 1] = .5 * k; T[hr + 1] = .25 * k; v3(T, FR, .08, 0, .45 * k); v3(T, FL, .14, .02, -.38 * k); T[FP] = .6 * k; v3(T, PR, -.4, .2, .8); T[FX + 1] = -.4; T[hip + 1] = -.18
    } else if (st === 'shove') {
      this.guard(T, this.time); this.rate = 34; const w = 1 - ss(.02, .09, t), k = ss(.05, .13, t) * (1 - ss(.28, .44, t)); for (const H of [HL, HR]) v3(T, H, .05, .0, lerp(.30, 1.08, k)); v3(T, PL, 0, 0, 1); v3(T, PR, 0, 0, 1); v2(T, FX, -1.1, -1.1); T[sr] = -.2 * w + .42 * k; T[cr] = .1 * k; v3(T, FL, .1, 0, .50 * k); v3(T, FR, .12, .02, -.45 * k); T[hip + 1] = -.15; T[hip + 2] = .14 * k
    } else if (st === 'spin') {
      this.run(T, this.time, 5, 0, 1); this.rate = 26; q1.setFromAxisAngle(Y, ss(0, .36, t) * TAU); this.bt.copy(q1); bhand = 'cradle'; v3(T, HL, -.15, -.35, .62); v3(T, HR, -.15, -.35, .62); v3(T, PL, -1, 0, 0); v3(T, PR, -1, 0, 0); T[hip + 1] = -.14
    } else if (st === 'down') {
      this.base(T); this.rate = 20; const D = d.T || 1, up = ss(D - .34, D - .02, t), tb = this.tumble; T[AIR] = 1 - up; const fl = ss(0, .10, t), flight = tb.fl; const roll = clamp(t / Math.max(.3, tb.air), 0, 1), an = tb.end * (1 - Math.pow(1 - roll, 1.5)) * (1 - up); q1.setFromAxisAngle(tb.ax, an); this.bt.copy(q1); T[BY] = -(this.H - this.wide * .42) * ss(.05, .30, t) * (1 - up); const n = sin(t * 23), m = sin(t * 19 + 1), air = p.y > .02 ? 1 : .25 * (1 - ss(.5, .9, t)); v3(T, HL, .92, .35 + n * .35 * air, .05 + m * .3 * air); v3(T, HR, .92, .30 + m * .35 * air, .05 - n * .3 * air); v3(T, FL, .22, .10 + .18 * air * m, .14 + .2 * n * air); v3(T, FR, .22, .16 - .18 * air * m, .05 - .2 * n * air); v2(T, CU, 0, 0); v2(T, FP, .3, .3); T[nr] = -.15 * (1 - up); if (up > 0) { T[hip + 1] = -.3 * sin(up * PI); T[sr] = .5 * sin(up * PI); v3(T, HL, lerp(.92, .4, up), lerp(.3, -.8, up), lerp(0, .3, up)); v3(T, HR, lerp(.92, .4, up), lerp(.3, -.8, up), lerp(0, .3, up)) } bhand = 'none'
    } else this.idle(T, this.time)
    this.bhand = bhand; return key
  }
  // signature moves: celebrations, menu poses
  act(T, a, t) {
    this.idle(T, t); const b = t * 2.1 * TAU / 2, bt = Math.abs(sin(b)), id = this.c.id
    if (a === 'team') { v3(T, HL, .25, .95 - bt * .15, .1); v3(T, HR, .25, .95 - bt * .15, .1); v2(T, CU, 1.4, 1.4); T[hip + 1] = -.10 * (1 - bt); T[sr] = -.08; T[hip] = sin(b) * .04; v3(T, PL, -.3, 0, 1); v3(T, PR, -.3, 0, 1); return }
    if (a === 'sad') { T[nr] = .46; T[sr] = .30; T[cr] = .12; T[hip + 1] = -.10; T[nr + 1] = sin(t * 2.6) * .30; v3(T, HL, .18, -.97, .16); v3(T, HR, .18, -.97, .16); T[SH] = T[SH + 1] = -.04; return }
    if (a === 'pick') { const k = back(t / .35, 2.4); T[hip + 1] = -.1 * (1 - k); T[sr] = -.10 * k }
    if (id === 'nana') { const s = sin(b); T[hip] = s * .07; T[hr + 2] = s * .16; T[hr + 1] = s * .3; T[cr + 2] = -s * .14; v3(T, HL, s > 0 ? .1 : .75, -.35, s > 0 ? .55 : -.45); v3(T, HR, s > 0 ? .75 : .1, -.35, s > 0 ? -.45 : .55); v2(T, CU, 1.5, 1.5); v3(T, FL, .14, 0, 0); v3(T, FR, .14, 0, 0); T[hip + 1] = -.06 - .03 * bt }
    else if (id === 'brrr') { const s = sin(b * 2), L = Math.max(0, s), Rr = Math.max(0, -s); v3(T, HL, lerp(.55, -.18, L), .1 - .25 * L, lerp(.75, .52, L)); v3(T, HR, lerp(.55, -.18, Rr), .1 - .25 * Rr, lerp(.75, .52, Rr)); v2(T, CU, 1.6, 1.6); v3(T, PL, -.2, 0, -1); v3(T, PR, -.2, 0, -1); T[sr] = -.18; T[nr] = -.30; v3(T, FL, .24, 0, .04); v3(T, FR, .24, 0, -.04); T[hip + 1] = -.12; T[cr + 1] = s * .12; v2(T, EL, .9, .9) }
    else if (id === 'telly') { const q = Math.floor(b / PI * 2) % 4, w = back((b / PI * 2) % 1 * 2.2, 1.2); const A = [[.9, .0, .1, .9, .9, .1], [.9, .9, .1, .9, .0, .1], [.2, .1, .9, .9, -.5, .2], [.9, -.5, .2, .2, .1, .9]], c = A[q], o = A[(q + 3) % 4]; for (let i = 0; i < 3; i++) { T[HL + i] = lerp(o[i], c[i], w); T[HR + i] = lerp(o[3 + i], c[3 + i], w) } v2(T, EL, .9, .9); T[nr + 1] = lerp([-.5, .5, .5, -.5][(q + 3) % 4], [-.5, .5, .5, -.5][q], w); T[hip + 1] = -.08 - .05 * (q % 2); v3(T, FL, .14, 0, 0); v3(T, FR, .14, 0, 0); v2(T, CU, .1, .1) }
    else if (id === 'octavia') { const s = sin(b * .75); T[hip] = -.07; T[hr + 2] = -.13; T[sr + 2] = .10; v3(T, HL, .35, -.42, -.05); v3(T, PL, -1, 0, 0); T[EL] = 1; v3(T, HR, .45 + s * .12, .55, .35); v3(T, PR, .2, .2, 1); T[EL + 1] = .8; T[FX + 1] = s * .5; T[nr + 1] = s * .55; T[nr + 2] = -s * .16; v3(T, FL, .20, 0, .16); v3(T, FR, .04, 0, -.04); T[cr + 1] = .15; T[hip + 1] = -.05 - .02 * bt }
    else if (id === 'gallo') { const s = sin(b * 2), f = .5 + .5 * s; v3(T, HL, .72, -.10 + f * .35, -.18); v3(T, HR, .72, -.10 + f * .35, -.18); v2(T, EL, 1, 1); T[sr] = -.24; T[cr] = -.12; T[nr] = -.34 + .10 * s; T[hip + 2] = .03; v3(T, FL, .10, Math.max(0, sin(b)) * .24, .05); v3(T, FR, .10, Math.max(0, -sin(b)) * .24, .05); T[hip + 1] = -.04; v2(T, FP, .4 * Math.max(0, sin(b)), .4 * Math.max(0, -sin(b))) }
    else { const s = sin(b * 2), c = cos(b * 2); v3(T, HL, .62, .34 + s * .14, .42); v3(T, HR, .62, .34 - s * .14, .42); v2(T, CU, 1.4, 1.4); T[hip] = sin(b) * .07; T[hr + 2] = sin(b) * .12; T[hr + 1] = c * .10; T[hip + 1] = -.05 - .04 * Math.abs(s); v3(T, FL, .12, Math.max(0, sin(b)) * .16, 0); v3(T, FR, .12, Math.max(0, -sin(b)) * .16, 0); v2(T, EL, .6, .6) }
  }

  // ------------------------------------------------------------------ one frame
  // p: player numbers from the rules, X_: { hasBall, ball: Vector3 (world), rim: Vector3 (world), phase, foeBall, near, act, actT, slump, hot, look: Vector3 }
  update(dt, p, X_) {
    dt = Math.min(dt, .05); this.time += dt; const g = this.group; g.position.set(p.x, p.y, p.z); g.rotation.y = p.a; const ca = cos(p.a), sa = sin(p.a), J = this.J, T = this.T, P = this.P, O = this.O
    // speed in body space, step phase from the distance covered
    const sp = Math.hypot(p.vx, p.vz), lx = p.vx * ca - p.vz * sa, lz = p.vx * sa + p.vz * ca; this.spd += (sp - this.spd) * Math.min(1, dt * 14); if (sp > .2) { this.lv.x += (lx / sp - this.lv.x) * Math.min(1, dt * 12); this.lv.z += (lz / sp - this.lv.z) * Math.min(1, dt * 12) }
    const amp = clamp(this.spd * .34 / this.Ll * .5, .12, .62) * this.Ll * 2, cyc = Math.min(3.6, this.spd * .40 / amp), op = this.ph; this.ph = (this.ph + cyc * dt) % 1; if (this.spd > 1 && p.y < .02 && (p.st === 'free') && (Math.floor(op * 2) !== Math.floor(this.ph * 2))) this.onStep?.(this.spd)
    const toLocal = (w, o) => { const dx = w.x - p.x, dz = w.z - p.z; return o.set(dx * ca - dz * sa, w.y - p.y, dx * sa + dz * ca) }
    if (!this.rimL) this.rimL = new V3(); const XX = this.XX ||= {}; Object.assign(XX, X_); XX.rim = X_.rim ? toLocal(X_.rim, this.rimL) : this.rimL.set(0, 3, .6)
    if (p.st === 'down' && this.lastSt !== 'down') { const vx = lx, vz = lz, l = Math.hypot(vx, vz) || 1; const D = p.d?.T || 1; this.tumble = { ax: new V3(vz / l, 0, -vx / l), end: PI / 2 + (D > 1.25 ? TAU : 0), air: D > 1.25 ? .62 : .42, fl: 1 }; if (l < .5) this.tumble.ax.set(-1, 0, 0) }
    if (!this.tumble) this.tumble = { ax: new V3(-1, 0, 0), end: PI / 2, air: .4, fl: 1 }; this.lastSt = p.st
    const key = this.solveState(T, p, XX, dt)
    // look at the ball
    const lk = toLocal(X_.look || X_.ball || this.gaze, a1), hy = J.head.y + .1, yaw = clamp(Math.atan2(lk.x, Math.max(.2, lk.z)), -1.1, 1.1) * (lk.z > -1.5 ? 1 : .3), pit = clamp(-Math.atan2(lk.y - hy, Math.hypot(lk.x, lk.z) + .3), -.7, .5); this.eyeX = (this.eyeX || 0) + (clamp(yaw, -.6, .6) - (this.eyeX || 0)) * Math.min(1, dt * 14); this.eyeY = (this.eyeY || 0) + (pit - (this.eyeY || 0)) * Math.min(1, dt * 14)
    const calm = ['free', 'pass', 'lunge'].includes(p.st) && !(X_.act) ? 1 : 0; T[LK] = yaw * .62 * calm; T[LK + 1] = pit * .55 * calm
    // blend: keep the difference to the last pose and let it die out
    if (this.first) { P.set(T); O.fill(0); this.key = key; this.first = false } else { if (key !== this.key) { for (let i = 0; i < N; i++)O[i] = P[i] - T[i]; this.bo.copy(this.bq).multiply(q1.copy(this.bt).invert()); this.key = key } const e = Math.exp(-dt * this.rate); for (let i = 0; i < N; i++) { O[i] *= e; P[i] = T[i] + O[i] } this.bo.slerp(q1.identity(), 1 - e) }
    this.bq.copy(this.bo).multiply(this.bt)
    // landing squash and lean into the acceleration
    if (this.py > .12 && p.y <= .0) this.sqv -= 3.2; this.py = p.y; this.sqv += (-this.sq * 260 - this.sqv * 17) * dt; this.sq += this.sqv * dt; const ax = (lx - this.pvel.x) / Math.max(dt, .004), az = (lz - this.pvel.z) / Math.max(dt, .004); this.pvel.set(lx, 0, lz); const gr = p.y < .02 && p.st !== 'down' ? 1 : 0; this.lean.x += (clamp(az * .010, -.22, .22) * gr - this.lean.x) * Math.min(1, dt * 9); this.lean.z += (clamp(-ax * .010, -.22, .22) * gr - this.lean.z) * Math.min(1, dt * 9)
    const s = 1 + clamp(this.sq, -.4, .25) * .55; g.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s))
    this.placeBall(dt, p, X_, toLocal); this.solve(dt); this.faces(dt, p, X_); this.springs(dt, p); this.flush()
    // positions in the world for effects
    g.updateMatrix(); g.updateMatrixWorld(true); const w = g.matrixWorld; for (const k of ['L', 'R']) this.handW[k].copy(this.W['hand.' + k].bp).applyMatrix4(w); this.headW.copy(this.W.head.bp).applyMatrix4(w); this.chestW.copy(this.W.chest.bp).applyMatrix4(w)
    if (X_.hasBall) { if (this.heldBy !== 'floor') this.ball.copy(this.ballL).applyMatrix4(w); else this.ball.copy(this.ballL).applyMatrix4(w) }
    this.U.uTime.value = this.time
  }
  // where the ball is while this player has it. dribble: the ball leads and the hand follows. otherwise the hands lead (set after solve)
  placeBall(dt, p, X_) {
    const b = this.ballL, r = C.ballR; this.hasBall = X_.hasBall; this.follow = X_.hasBall && (p.st === 'free' || p.st === 'pass'); if (!this.follow) { this.dph = .8; return }
    if (X_.phase !== 'play') { b.set(0, this.J.chest.y * .92 + sin(this.time * 6) * .01, this.wide * .55 + r + .06); this.ballQ += dt; return }
    const run = clamp(this.spd / 6, 0, 1), top = Math.max(.50, this.H * lerp(.98, 1.12, run) + .02), o = this.dph; this.dph += dt * lerp(2.25, 2.9, run); if (Math.floor(o - .45) !== Math.floor(this.dph - .45)) this.onBounce?.(this.ball, run); const u = this.dph % 1; let y; if (u < .45) y = lerp(top, r, Math.pow(u / .45, 1.55)); else if (u < .90) y = lerp(top, r, Math.pow(1 - (u - .45) / .45, 1.55)); else y = top + sin((u - .9) / .1 * PI) * .02
    const tx = -(this.wide * .55 + r + .10), tz = .24 + run * .34; b.x += (tx - b.x) * Math.min(1, dt * 12); b.z += (tz - b.z) * Math.min(1, dt * 12); b.y = y; this.dtop = top; this.ballQ += dt * (3 + this.spd * 2)
  }
  part(n, pn, q) { const w = this.W[n], a = this.W[pn]; w.p.copy(this.J[n]).sub(this.J[pn]).applyQuaternion(a.q).add(a.p); w.q.copy(a.q); if (q) w.q.multiply(q); return w }
  solve(dt) {
    const P = this.P, J = this.J, W = this.W, H = this.H, r = C.ballR
    W.hips.p.set(J.hips.x + P[hip] * H, J.hips.y + P[hip + 1] * H, J.hips.z + P[hip + 2] * H); eul(W.hips.q, P[hr] + this.lean.x * .5, P[hr + 1], P[hr + 2] + this.lean.z * .5)
    this.part('spine', 'hips', eul(q1, P[sr] + this.lean.x * .5, P[sr + 1], P[sr + 2] + this.lean.z * .4)); this.part('chest', 'spine', eul(q1, P[cr], P[cr + 1], P[cr + 2])); this.part('neck', 'chest', eul(q1, P[nr] * .4 + P[LK + 1] * .4, P[nr + 1] * .4 + P[LK] * .4, P[nr + 2] * .4)); this.part('head', 'neck', eul(q1, P[nr] * .6 + P[LK + 1] * .6, P[nr + 1] * .6 + P[LK] * .6, P[nr + 2] * .6))
    const py = this.pv.y + P[PV], pz = P[PV] > .01 ? P[hip + 2] * H + this.meta.headR + .10 : 0; m2.makeTranslation(0, P[BY] + py, pz).multiply(m1.makeRotationFromQuaternion(this.bq)).multiply(m1.makeTranslation(0, -py, -pz)); this.Bm = (this.Bm || new M4()).copy(m2); this.Bi = (this.Bi || new M4()).copy(m2).invert()
    const cq = W.chest.q
    for (const s of ['L', 'R']) {
      const i = s === 'L' ? 0 : 1, o = i ? -1 : 1, A = this.limb['a' + s], hk = i ? HR : HL, pk = i ? PR : PL, ok = i ? OR : OL, bw = P[BW + i] * (this.follow ? 1 : 0)
      const sh = W['uarm.' + s]; sh.p.copy(J['uarm.' + s]).sub(J.chest); sh.p.y += P[SH + i]; sh.p.applyQuaternion(cq).add(W.chest.p)
      T0.set(P[hk] * o, P[hk + 1], P[hk + 2]).multiplyScalar(this.La).applyQuaternion(cq).add(sh.p)
      if (bw > .001) { a2.set(P[ok] * o, P[ok + 1], P[ok + 2]); const by = P[ok + 1] > .5 ? Math.max(this.ballL.y, (this.dtop || .6) - .17 * H / .6) : this.ballL.y; a1.set(this.ballL.x, by, this.ballL.z).addScaledVector(a2, r + .035); a1.z -= this.hand * .28 * (P[ok + 1] > .5 ? 1 : .2); T0.lerp(a1, bw) }
      if (P[GW + i] > .001 && this.goal) T0.lerp(a1.copy(this.goal[i]).applyMatrix4(this.Bi), clamp(P[GW + i], 0, 1))
      PP.set(o * (.35 + P[EL + i]), -.55 + P[EL + i] * .75, -.75).applyQuaternion(cq); this.reach2(A, sh, W['farm.' + s], T0, PP, this.stretch, s)
      // forearm roll and wrist: turn the palm toward where it wants to face
      const fa = W['farm.' + s], h = W['hand.' + s]; h.p.copy(E0); a3.copy(E0).sub(fa.p).normalize(); a4.copy(A.palm).applyQuaternion(fa.q); a5.set(P[pk] * o, P[pk + 1], P[pk + 2]); if (bw < .5) a5.applyQuaternion(cq); a5.addScaledVector(a3, -a5.dot(a3)); let tw = this.tw[i]; if (a5.lengthSq() > .02) { a5.normalize(); a6.crossVectors(a4, a5); const t = Math.atan2(a6.dot(a3), a4.dot(a5)); this.tw[i] = tw += wrap(t - tw) * Math.min(1, dt * 22) }
      q2.setFromAxisAngle(a3, tw); h.q.copy(q2).multiply(fa.q); q2.setFromAxisAngle(a3, tw * .5); fa.q.premultiply(q2); a4.copy(A.palm).applyQuaternion(h.q); a6.crossVectors(a3, a4).normalize(); q2.setFromAxisAngle(a6, P[FX + i]); h.q.premultiply(q2)
      const f = W['fing.' + s]; if (f) { f.p.copy(J['fing.' + s]).sub(J['hand.' + s]).applyQuaternion(h.q).add(h.p); q2.setFromAxisAngle(A.curl, P[CU + i]); f.q.copy(h.q).multiply(q2) }
      // legs
      const Lg = this.limb['l' + s], th = W['thigh.' + s], fk = i ? FR : FL, rf = J['foot.' + s]; th.p.copy(J['thigh.' + s]).sub(J.hips).applyQuaternion(W.hips.q).add(W.hips.p); const air = P[AIR], L = this.Ll; T0.set(rf.x + P[fk] * L * o + (W.hips.p.x - J.hips.x) * air, rf.y + P[fk + 1] * L + (W.hips.p.y - J.hips.y) * air, rf.z + P[fk + 2] * L + (W.hips.p.z - J.hips.z) * air); const fp = P[FP + i]; if (fp > 0 && air < .5) T0.y += Math.sin(Math.min(fp, 1.2)) * this.J['foot.L'].y * .55
      PP.set(o * .22, 0, 1).applyQuaternion(W.hips.q); this.reach2(Lg, th, W['shin.' + s], T0, PP, 1.06, s); const ft = W['foot.' + s]; ft.p.copy(E0); eul(ft.q, fp, P[hr + 1] * .4 + o * (.10 + P[FY + i]), 0)
    }
    for (const [n, a] of [['eye.L', 'head'], ['eye.R', 'head'], ['lid.L', 'head'], ['lid.R', 'head'], ['brow.L', 'head'], ['brow.R', 'head'], ['mouth', 'head']]) if (J[n]) this.part(n, a)
    // hands lead: the ball sits on them
    if (this.hasBall && !this.follow) { const L = this.palmPoint('L', a1), Rr = this.palmPoint('R', a2); if (this.bhand === 'R') this.ballL.copy(Rr); else if (this.bhand === 'L') this.ballL.copy(L); else { this.ballL.copy(L).add(Rr).multiplyScalar(.5) } this.ballL.applyMatrix4(this.Bm) }
  }
  palmPoint(s, out) { const h = this.W['hand.' + s], A = this.limb['a' + s]; out.copy(A.palm).multiplyScalar(this.bhand === 'cradle' ? .06 : C.ballR + .03).addScaledVector(A.f, this.hand * (this.bhand === 'cradle' ? .6 : .5)); return out.applyQuaternion(h.q).add(h.p) }
  // two bones from S to target T, bending toward pole. leaves the end point in E0
  reach2(L, up, lo, T, pole, stretch, s) {
    D0.copy(T).sub(up.p); let d = D0.length(); const full = (L.lu + L.lf) * .9985, mx = full * stretch; if (d < 1e-4) { D0.set(0, -1, 0); d = 1e-4 } D0.multiplyScalar(1 / d); d = Math.min(d, mx); const k = d > full ? d / full : 1, lu = L.lu * k, lf = L.lf * k; d = Math.max(d, Math.abs(lu - lf) + .02)
    a1.copy(pole).addScaledVector(D0, -pole.dot(D0)); if (a1.lengthSq() < 1e-5) a1.set(0, 0, 1).addScaledVector(D0, -D0.z); a1.normalize(); const ca = clamp((lu * lu + d * d - lf * lf) / (2 * lu * d), -1, 1), sa = Math.sqrt(Math.max(0, 1 - ca * ca)); lo.p.copy(up.p).addScaledVector(D0, lu * ca).addScaledVector(a1, lu * sa); E0.copy(up.p).addScaledVector(D0, d)
    a2.crossVectors(D0, a1).normalize(); a3.copy(lo.p).sub(up.p).normalize(); basisQ(up.q, a3, a2).multiply(L.iu); a3.copy(E0).sub(lo.p).normalize(); basisQ(lo.q, a3, a2).multiply(L.jf); up.s = k; up.ax = L.u; lo.s = k; lo.ax = L.f
  }
  faces(dt, p, X_) {
    this.moodT -= dt; if (this.moodT <= 0) this.mood = 'ok'; let m = this.mood; if (m === 'ok') m = p.st === 'down' ? 'dizzy' : ['dunk', 'oop', 'hang', 'shove'].includes(p.st) ? 'roar' : X_.slump || X_.act === 'sad' ? 'sad' : X_.act ? 'happy' : X_.hot > .45 ? 'panic' : p.turbo || p.st === 'lunge' || p.st === 'jump' ? 'try' : 'ok'
    this.blinkT -= dt; if (this.blinkT < 0) { this.blinkT = 1.6 + Math.random() * 3.4; this.blink = 1 } this.blink = Math.max(0, this.blink - dt * 7.5); const bl = sin(clamp(this.blink, 0, 1) * PI)
    //          mouth w,h  brow up, brow angle(+ angry), lid, jaw
    const M = { ok: [1, .85, 0, .05, 0, .06], happy: [1.12, 1.35, .22, -.12, 0, .32], roar: [1.1, 1.75, .05, .42, .05, .55], sad: [.72, .45, -.05, -.42, .42, .02], panic: [.85, 1.5, .5, -.35, -.2, .4], try: [1.0, .75, -.1, .34, .12, .14], dizzy: [.8, 1.2, .3, -.25, .35, .3], shock: [.7, 1.8, .6, -.2, -.25, .5] }[m] || [1, 1, 0, 0, 0, 0], F = this.fc, k = Math.min(1, dt * 16)
    F.mw += (M[0] - F.mw) * k; F.mh += (M[1] * (m === 'roar' ? 1 + sin(this.time * 30) * .06 : 1) - F.mh) * k; F.br += (M[2] - F.br) * k; F.ba += (M[3] - F.ba) * k; F.lid += (M[4] - F.lid) * k; F.jaw += (M[5] - F.jaw) * k; this.shown = m
    const W = this.W; if (W['eye.L']) { const cross = m === 'dizzy' ? 1 : 0, w = this.time * 9; for (const s of ['L', 'R']) { const o = s === 'L' ? 1 : -1, y = clamp(this.eyeX - this.P[LK] * .8, -.42, .42), x = clamp(this.eyeY - this.P[LK + 1], -.32, .32); eul(q1, lerp(x, sin(w + o) * .45, cross), lerp(y, cos(w + o) * .45, cross), 0); W['eye.' + s].q.multiply(q1); eul(q1, clamp(bl * 1.35 + F.lid + Math.max(0, x) * .5, -.3, 1.5), 0, 0); W['lid.' + s].q.multiply(q1); if (W['brow.' + s]) { const b = W['brow.' + s], R = this.meta.headR; a1.set(0, F.br * R * .26 - (F.ba > 0 ? F.ba * R * .10 : 0), F.br * -.01).applyQuaternion(W.head.q); b.p.add(a1); eul(q1, 0, 0, o * F.ba * .8); b.q.multiply(q1) } } }
    if (W.mouth) { const w = W.mouth; if (this.meta.beak) { eul(q1, F.jaw * 1.15, 0, 0); w.q.multiply(q1) } else if (this.c.id === 'brrr') { a1.set(0, -F.jaw * .035, F.jaw * .012).applyQuaternion(W.head.q); w.p.add(a1) } else w.sc = a6.set(F.mw, F.mh, 1).clone() }
    if (this.cx) { this.faceT -= dt; if (this.faceT <= 0) { this.faceT = m === 'dizzy' || m === 'roar' ? .05 : .09; this.drawFace(m, bl) } }
  }
  drawFace(m, bl) {                       // Telly's screen
    const c = this.cx, w = 160, h = 136, t = this.time, bg = { ok: '#1d6f78', happy: '#d98a12', roar: '#c2331f', sad: '#2c4a78', panic: '#b8571a', try: '#176a52', dizzy: '#222', shock: '#7a2f6b' }[m] || '#1d6f78', ink = '#fff4da'; c.fillStyle = bg; c.fillRect(0, 0, w, h)
    if (this.caption && this.caption.t > t) { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd23a'; c.font = '400 46px "Erica One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(this.caption.s, w / 2, h / 2 + 4, w - 12); this.face.needsUpdate = true; return }
    if (m === 'dizzy') { for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { const v = Math.random() * 215 | 0; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x, y, 8, 8) } c.strokeStyle = '#fff'; c.lineWidth = 9; c.lineCap = 'round'; for (const x of [46, 114]) { c.beginPath(); c.moveTo(x - 14, 36); c.lineTo(x + 14, 64); c.moveTo(x + 14, 36); c.lineTo(x - 14, 64); c.stroke() } c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(44 + i * 9, 98 + (i % 2 ? 8 : -8)); c.stroke(); this.face.needsUpdate = true; return }
    const ex = this.eyeX * 26, ey = this.eyeY * 18; c.fillStyle = ink; c.strokeStyle = ink; c.lineCap = 'round'; c.lineJoin = 'round'
    for (const s of [-1, 1]) { const x = 80 + s * 34 + ex, y = 50 + ey; let eh = 25 * (1 - bl * .92); if (m === 'happy') { c.lineWidth = 10; c.beginPath(); c.arc(x, y + 9, 15, PI * 1.12, PI * 1.88); c.stroke(); continue } if (m === 'panic' || m === 'shock') eh *= 1.3; if (m === 'sad') eh *= .75; c.beginPath(); c.ellipse(x, y, 13, eh, 0, 0, TAU); c.fill(); if (m === 'roar' || m === 'try') { c.fillStyle = bg; c.beginPath(); c.moveTo(x - 24, y - 34 + (s < 0 ? 4 : 26)); c.lineTo(x + 24, y - 34 + (s < 0 ? 26 : 4)); c.lineTo(x + 24, y - 50); c.lineTo(x - 24, y - 50); c.fill(); c.fillStyle = ink } if (m === 'sad') { c.fillStyle = bg; c.beginPath(); c.moveTo(x - 24, y - 22 + (s < 0 ? 16 : -4)); c.lineTo(x + 24, y - 22 + (s < 0 ? -4 : 16)); c.lineTo(x + 24, y - 40); c.lineTo(x - 24, y - 40); c.fill(); c.fillStyle = ink } }
    const mx = 80 + ex * .7, my = 98 + ey * .6; c.lineWidth = 9; c.beginPath(); if (m === 'ok' || m === 'try') { c.moveTo(mx - 20, my); c.quadraticCurveTo(mx, my + (m === 'ok' ? 14 : 2), mx + 20, my); c.stroke() } else if (m === 'sad') { c.moveTo(mx - 18, my + 10); c.quadraticCurveTo(mx, my - 8, mx + 18, my + 10); c.stroke() } else if (m === 'happy') { c.moveTo(mx - 30, my - 8); c.quadraticCurveTo(mx, my + 38, mx + 30, my - 8); c.closePath(); c.fill() } else { const k = 1 + sin(t * 30) * .08; c.ellipse(mx, my + 5, 24 * k, 17 * k, 0, 0, TAU); c.fill(); c.fillStyle = bg; c.fillRect(mx - 26, my + 1, 52, 5) } this.face.needsUpdate = true
  }
  springs(dt, p) {
    const W = this.W, J = this.J; if (!Object.keys(this.sp).length) return
    // acceleration of the head in body space drives everything that dangles
    a1.copy(W.head.p).applyMatrix4(this.Bm); const wx = p.x + a1.x * cos(p.a) + a1.z * sin(p.a), wy = p.y + a1.y, wz = p.z - a1.x * sin(p.a) + a1.z * cos(p.a); if (!this.hp) { this.hp = new V3(wx, wy, wz); this.hv = new V3() } const inv = 1 / Math.max(dt, .004); a2.set((wx - this.hp.x) * inv, (wy - this.hp.y) * inv, (wz - this.hp.z) * inv).clampLength(0, 14); a3.copy(a2).sub(this.hv).multiplyScalar(inv).clampLength(0, 90); this.hv.lerp(a2, .6); this.hp.set(wx, wy, wz)
    const ax = a3.x * cos(p.a) - a3.z * sin(p.a), az = a3.x * sin(p.a) + a3.z * cos(p.a), vx = a2.x * cos(p.a) - a2.z * sin(p.a), vz = a2.x * sin(p.a) + a2.z * cos(p.a), yawv = wrap(p.a - (this.la ?? p.a)) * inv; this.la = p.a
    const run = (n, par, k, c, f, drag, up = 0, mx = .8, bx = 0, bz = 0) => { const s = this.sp[n]; if (!s) return; const tx = clamp(-vz * drag + bx + up * a2.y * .05, -mx, mx), tz = clamp(vx * drag + bz, -mx, mx); s.vx += (-(s.x - tx) * k - s.vx * c - az * f) * dt; s.vz += (-(s.z - tz) * k - s.vz * c + ax * f) * dt; s.x = clamp(s.x + s.vx * dt, -mx, mx); s.z = clamp(s.z + s.vz * dt, -mx, mx); this.part(n, par, eul(q1, s.x, 0, s.z)) }
    run('x_hair', 'head', 150, 9, .55, .012, 0, .38); run('x_flower', 'head', 180, 8, .5, .015, 0, .5); run('x_comb', 'head', 240, 9, .7, .02, 0, .5); run('x_wat', 'head', 170, 7, -.9, -.03, 0, .7); run('x_mantle', 'head', 110, 9, .40, .012, 0, .30); run('x_ant.L', 'head', 210, 5, .9, .02, 0, .5); run('x_ant.R', 'head', 210, 5, .9, .02, 0, .5)
    for (const [n, o] of [['x_tail1', 1], ['x_tail2', 0], ['x_tail3', -1]]) run(n, 'hips', 90, 7, -.5, -.05, 1, .8, .06 * sin(this.time * 3 + o), o * .10)
    if (this.sp.x_t0a) for (let i = 0; i < 6; i++) { const w = sin(this.time * 2.2 + i * 1.3) * .07, sw = clamp(yawv * .05, -.5, .5), t = i < 3 ? 1 : -1; run(`x_t${i}a`, 'head', 95, 8, -.42, -.035, 0, .8, w - Math.abs(a2.y) * .02, t * Math.abs(sw) + t * clamp(-a2.y * .09, -.05, .7) + w * .5); run(`x_t${i}b`, `x_t${i}a`, 70, 6, -.30, -.03, 0, .8, w * 1.3, sw * .5); run(`x_t${i}c`, `x_t${i}b`, 55, 5, -.30, -.03, 0, 1, w * 1.8, sw * .5) }
  }
  flush() {
    const Bm = this.Bm; for (const n in this.B) { const w = this.W[n], m = this.B[n].matrixWorld; if (w.sc) m.compose(w.p, w.q, w.sc); else m.compose(w.p, w.q, ONE); if (w.s && Math.abs(w.s - 1) > 1e-3) { const a = w.ax, k = w.s - 1; m3.set(1 + k * a.x * a.x, k * a.x * a.y, k * a.x * a.z, 0, k * a.x * a.y, 1 + k * a.y * a.y, k * a.y * a.z, 0, k * a.x * a.z, k * a.y * a.z, 1 + k * a.z * a.z, 0, 0, 0, 0, 1); m.multiply(m3) } m.premultiply(Bm) }
    for (const n of ['hand.L', 'hand.R', 'head', 'chest']) { const w = this.W[n]; (w.bp ||= new V3()).copy(w.p).applyMatrix4(Bm) }
  }
}
