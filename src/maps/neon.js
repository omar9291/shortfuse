// NEON HEIGHTS: night on a roof after the rain. The big light is a floodlight from the front left, the magenta edge on the figures comes from the giant firecracker behind them.
// Every field is explained in yard.js.
export default {
  id: 'neon', name: 'NEON HEIGHTS', line: 'Forty floors up. Mind the edge.',
  dir: 'maps/neon/',
  sky: { a: [.66, .30, .16], b: [.27, .19, .18], c: [.040, .115, .150], e: [.010, .038, .062],
    cloud: .42, lit: [.62, .27, .17], lit2: [.050, .100, .125],
    stars: .45, aurora: null,
    discs: [{ kind: 'moon', dir: [.27, .155, -1], size: .044, col: [1.05, .90, .64], glow: .35 }] },
  fog: { col: [.46, .22, .14], from: 34, k: .0030 },
  sun: { dir: [-7, 13, 10], col: '#fff0de', power: 2.9 }, back: { dir: [-6, 15, -10], col: '#ff6aa4', power: .95 },
  env: { up: [.11, .22, .27], horizon: [.52, .36, .27], down: [.08, .16, .18], key: '#fff0dc', side: '#ffb48c', power: .80 },
  glass: { low: [1, .38, .46], high: [.12, .36, .42] },
  court: { env: .48, shadow: .42 },
  bulbs: '#ffb860', crowd: ['#e2412b', '#2a78d2', '#f0a92a', '#22a39a', '#f6e6c4', '#e8447c', '#ec6c2c'],
  air: { kind: 'dust', n: 170, col: ['#ffd9a8', '#ff9ac0', '#bfeee4', '#ffc070'] },
  board: { y: 4.95, z: -13.36 },
  tint: '#e0407c',
}
