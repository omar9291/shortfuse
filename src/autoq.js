// Automatic picture size. Steps down when the machine is too slow for a while, steps up again when it has air, ignores single stutters.
// When smaller pictures do not help, the limit is somewhere else (battery saver, 30 Hz screen): back to where it started and leave it.
export const STEPS = [[2, 1], [1, 1], [1, .84], [1, .7], [1, .6], [0, .6]]
export function makeAuto(start = 0, steps = STEPS) {
  const a = { i: start, best: start, off: false }; let slow = 0, fast = 0, wait = 4, since = 99, sum = 0, n = 0, base = 0, downs = 0
  // dt = real time of one frame in seconds. Returns true when the step changed
  a.frame = dt => {
    if (a.off || dt > .25) return false
    since += dt; if (wait > 0) { wait -= dt; sum = n = 0; return false }
    sum += dt; n++; if (dt > 1 / 45) { slow += dt; fast = 0 } else { slow = Math.max(0, slow - dt * .7); fast += dt }
    if (slow > 2.2) {
      const avg = sum / n; if (since < 14 && a.up) a.best = Math.min(steps.length - 1, a.i + 1); a.up = false
      if (!downs) base = avg; else if (downs >= 2 && avg > base * .92) { a.i = start; a.off = true; return true }
      slow = fast = 0; since = 0; sum = n = 0; wait = 1.2; if (a.i >= steps.length - 1) return false; a.i++; downs++; return true }
    if (fast > 12 && a.i > a.best) { fast = slow = 0; since = 0; downs = 0; wait = 1.2; sum = n = 0; a.i--; a.up = true; return true }
    if (sum > 20) { sum = n = 0; downs = 0 } return false }
  return a
}
