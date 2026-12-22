// How a map looks apart from its baked pictures. This one is the first map and the pattern for all others: same fields, own values.
// Colours in [r,g,b] are light (linear, more than 1 is allowed), colours in '#rrggbb' are paint. y is up, z points to the camera, x runs along the court.
export default {
  id: 'yard', name: 'FUSE FACTORY', line: 'Where every firework starts.',
  dir: '',                                   // folder inside web/assets/. Only this first map lies directly in assets/, all others in 'maps/<id>/'
  sky: { a: [1.10, .52, .22], b: [.80, .36, .30], c: [.20, .27, .40], e: [.050, .095, .19],      // horizon, just above, middle, top
    cloud: .72, lit: [1.25, .50, .30], lit2: [.42, .32, .42],                                   // clouds: how much (0 none), colour near the horizon, colour high up
    stars: 1, aurora: null,                                                                     // stars 0..1. aurora: { a: [r,g,b], b: [r,g,b], k: 0..1, y: height of the lower hem, .10 } or null
    discs: [] },                                                                                // sun, moon, planets: { kind: 'sun' | 'moon' | 'earth', dir: [x, y, z], size: radius in radians, col: [r,g,b], glow: 0..1 }
  // sky also takes starsFrom: how high above the horizon the stars begin, 0 (horizon) to 1 (straight up). Without it .35, only high up, or .015 when there is an aurora or a disc. Below .3 the stars get bigger and differ in size, a night sky
  fog: { col: [.62, .40, .30], from: 26, k: .0065 },
  sun: { dir: [7, 15, 9], col: '#ffe0b8', power: 3.1 }, back: { dir: [-8, 7, -10], col: '#7fb4d8', power: .8 },     // the light on players, ball, court. Same direction as the sun of the bake
  env: { up: [.20, .27, .36], horizon: [.95, .62, .42], down: [.34, .22, .15], key: '#fff0d8', side: '#cfe0f2', power: .72 },   // what shines on figures from all around
  // rim: '#ffc58a', the light edge around players and ball. Left out it is this warm yellow, on a cold or dark map take the colour of the light behind them
  glass: { low: [1, .62, .38], high: [.35, .5, .68] },                                          // reflection in the glass of the boards
  court: { env: .34, shadow: .3 },                                                              // how glossy the floor is, how dark shadows on the ground beside it are
  bulbs: '#ffb45a', crowd: ['#e2412b', '#1f6fd0', '#e8a02a', '#1d8a86', '#f1e2c2', '#d9623a', '#3b8f4e'],
  air: null,                                 // what floats around: { kind: 'snow' | 'embers' | 'petals' | 'confetti' | 'dust', n: up to 400, col: ['#ffffff'] }
  board: { y: 4.95, z: -13.36 },             // the score board sheet, 6.3 x 2.28
  tint: '#e2703a',                           // one colour for the map card in menus
}
