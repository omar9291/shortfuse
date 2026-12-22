// The cast. Numbers 0..1 unless noted. fx picks the explosion family in fx.js.
export const ROSTER = [
  { id: 'nana', name: 'NANA VOLT', num: 7, fx: 'volt', h: 1.62, r: .36, speed: 5.75, shoot: 1.0, dunk: 2.8, block: .56, steal: .72, power: .52, handle: .82, col: '#e0a02c', style: 'spin',
    line: 'Retired electrician. Never retired from the paint.', perk: 'LONG WIRE', perkText: 'Threes stay accurate from anywhere' },
  { id: 'brrr', name: 'BIG BRRR', num: '00', fx: 'ice', h: 2.3, r: .56, speed: 4.85, shoot: .52, dunk: 3.5, block: .96, steal: .42, power: 1, handle: .5, col: '#8db3cf', style: 'cannon',
    line: 'Came down the mountain for the snacks.', perk: 'IMMOVABLE', perkText: 'Nobody can shove him over' },
  { id: 'telly', name: 'TELLY NINE', num: 9, fx: 'static', h: 1.95, r: .42, speed: 5.4, shoot: .74, dunk: 3.2, block: .66, steal: .6, power: .6, handle: .66, col: '#f08a24', style: 'windmill',
    line: 'Has watched every game since 1962.', perk: 'REPLAY', perkText: 'Boom meter fills a third faster' },
  { id: 'octavia', name: 'OCTAVIA INK', num: 8, fx: 'ink', h: 2.0, r: .38, speed: 5.4, shoot: .70, dunk: 3.0, block: .68, steal: .88, power: .48, handle: .78, col: '#b06cd0', style: 'behind',
    line: 'Two hands on defence. The rest are hair.', perk: 'LONG REACH', perkText: 'Steals from much farther away' },
  { id: 'gallo', name: 'EL GALLO', num: 13, fx: 'fire', h: 1.95, r: .42, speed: 5.85, shoot: .60, dunk: 4.3, block: .6, steal: .6, power: .72, handle: .7, col: '#ffc02e', style: 'tomahawk',
    line: 'Chickens can fly. He checked.', perk: 'TAKEOFF', perkText: 'Dunks from the free throw line' },
  { id: 'needles', name: 'NEEDLES', num: 22, fx: 'bloom', h: 1.72, r: .42, speed: 5.65, shoot: .78, dunk: 2.9, block: .55, steal: .66, power: .55, handle: .9, col: '#5fa844', style: 'heli',
    line: 'Wears his flower pot. Do not ask.', perk: 'PRICKLY', perkText: 'A failed steal on him stings' },
]
export const char = i => ROSTER[i] || ROSTER[0]
