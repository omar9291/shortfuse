// FROSTBITE HARBOUR: blue hour in a harbour that froze over night. A low cold sun from the front right, northern lights over and in the ice behind the boat, warm lamps in between. The snow throws the light back up.
// Every field is explained in yard.js.
export default {
  id: 'frost', name: 'FROSTBITE HARBOUR', line: 'The ice holds. Mostly.',
  dir: 'maps/frost/',
  sky: { a: [.085, .40, .40], b: [.038, .185, .37], c: [.026, .070, .24], e: [.012, .030, .105],
    cloud: .18, lit: [.26, .38, .60], lit2: [.06, .11, .25],
    stars: .9, starsFrom: .05, aurora: { a: [.10, 1.15, .34], b: [.62, .16, 1.20], k: .80, y: .05 },
    discs: [] },
  fog: { col: [.17, .31, .56], from: 32, k: .0036 },
  sun: { dir: [9, 11, 9], col: '#edf1ff', power: 2.1 }, back: { dir: [-6, 13, -10], col: '#86d4ff', power: .95 },
  env: { up: [.13, .21, .38], horizon: [.42, .53, .72], down: [.38, .45, .56], key: '#fff4e6', side: '#a9ccff', power: .80 },
  rim: '#d2eaff',
  glass: { low: [.36, .88, .74], high: [.18, .26, .52] },
  court: { env: .22, shadow: .36 },
  bulbs: '#ffb860', crowd: ['#e2412b', '#2a78d2', '#f0a92a', '#1fa39a', '#f6ead0', '#ec6f2a', '#8a62c8'],
  air: { kind: 'snow', n: 220, col: ['#ffffff', '#e2eeff', '#c2d9f6'] },
  board: { y: 4.95, z: -13.36 },
  tint: '#3f8fc4',
}
