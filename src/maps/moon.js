// MOON BASE: no air, one hard white sun from the front left, black sky down to the ground because the court stands on the rim of a crater. The grey dust throws light back up, so nobody drowns in shadow.
// Every field is explained in yard.js.
export default {
  id: 'moon', name: 'MOON BASE', line: 'One small step, one big dunk.',
  dir: 'maps/moon/',
  sky: { a: [.006, .008, .014], b: [.005, .007, .013], c: [.004, .006, .012], e: [.003, .005, .010],
    cloud: 0, lit: [0, 0, 0], lit2: [0, 0, 0],
    stars: .95, starsFrom: -.40, aurora: null,
    discs: [{ kind: 'earth', dir: [-.284, -.0436, -.958], size: .206, col: [1.06, 1.06, 1.08], glow: .10 }] },
  fog: { col: [.050, .055, .070], from: 46, k: .0016 },
  sun: { dir: [-8, 12, 9], col: '#fffaf0', power: 3.35 }, back: { dir: [-7, 6, -12], col: '#dfe9ff', power: .35 },
  env: { up: [.085, .100, .135], horizon: [.46, .47, .50], down: [.36, .36, .37], key: '#ffffff', side: '#a9ccff', power: .74 },
  rim: '#b9d6ff',
  glass: { low: [.30, .46, .80], high: [.10, .13, .20] },
  court: { env: .30, shadow: .46 },
  bulbs: '#ffc476', crowd: ['#e2412b', '#2a78d2', '#f2b02e', '#1fa39a', '#f4ead2', '#ec6f2a', '#8a62c8'],
  air: { kind: 'dust', n: 60, col: ['#d8dde8', '#ffffff', '#b9c6dc'] },
  board: { y: 4.95, z: -13.36 },
  tint: '#5a5f86',
}
