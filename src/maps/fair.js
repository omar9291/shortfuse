// How a map looks apart from its baked pictures. The fields are explained in yard.js. A bright summer morning: the sun stands high on the right behind the camera, far things turn pale blue.
export default {
  id: 'fair', name: 'LUCKY FAIR', line: 'Every dunk wins a prize.',
  dir: 'maps/fair/',
  sky: { a: [.72, .90, 1.02], b: [.46, .74, 1.02], c: [.20, .48, .92], e: [.07, .24, .66],
    cloud: .95, lit: [1.30, 1.30, 1.28], lit2: [1.26, 1.29, 1.34],
    stars: 0, aurora: null,
    discs: [] },
  fog: { col: [.55, .80, 1.0], from: 34, k: .019 },
  sun: { dir: [4.6, 13, 9.4], col: '#fff0d2', power: 3.45 }, back: { dir: [-8, 7, -10], col: '#a8dcff', power: .7 },
  env: { up: [.32, .46, .66], horizon: [.80, .92, 1.0], down: [.36, .42, .26], key: '#fff6e2', side: '#e2f2ff', power: .70 },
  rim: '#fff0cf',
  glass: { low: [.80, .95, 1.0], high: [.42, .68, 1.0] },
  court: { env: .15, shadow: .34 },
  bulbs: '#ffd98a', crowd: ['#e8452f', '#2f7fd6', '#f2ae2c', '#1f9c86', '#f5e6c6', '#ee7f9a', '#5aa845'],
  air: { kind: 'confetti', n: 70, col: ['#f0664e', '#ffcd42', '#8ed4b6', '#f592a8'] },
  board: { y: 4.95, z: -13.36 },
  tint: '#2f9a7c',
}
