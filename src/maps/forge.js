// LAVA FORGE: an iron works in the crater of a volcano. A break in the smoke lets cold light fall from the front left, the lava behind the stand puts an orange edge on the figures.
// The back light stands steep and stays weak: at a low angle the glossy floor mirrors it as a big orange spot that swallows the paint, the red rings and the ball. The orange edge comes from rim.
// Every field is explained in yard.js.
export default {
  id: 'forge', name: 'LAVA FORGE', line: 'Warm hands guaranteed.',
  dir: 'maps/forge/',
  sky: { a: [.86, .32, .12], b: [.215, .165, .18], c: [.10, .18, .26], e: [.30, .42, .52],
    cloud: .80, lit: [.42, .21, .15], lit2: [.15, .21, .26],
    stars: 0, aurora: null,
    discs: [] },
  fog: { col: [.24, .145, .13], from: 40, k: .0045 },      // thin, so the volcano 92 m away stays a dark shape in front of the sky
  sun: { dir: [-5, 15, 7], col: '#e2eeff', power: 3.0 }, back: { dir: [6, 15, -10], col: '#ff7c36', power: .5 },
  env: { up: [.25, .33, .41], horizon: [.62, .38, .28], down: [.20, .15, .14], key: '#f4f7ff', side: '#ffb88e', power: .76 },
  rim: '#ffab74',
  glass: { low: [1, .46, .22], high: [.34, .47, .58] },
  court: { env: .40, shadow: .36 },
  bulbs: '#ffb45a', crowd: ['#e2412b', '#2a78d2', '#f0a92a', '#22a39a', '#f6e6c4', '#dd6a3a', '#7fae5a'],
  air: { kind: 'embers', n: 110, col: ['#ff8a2a', '#ffc04a', '#ff5a1e', '#ffa23a'] },
  board: { y: 4.95, z: -13.36 },
  tint: '#d9481c',
}
