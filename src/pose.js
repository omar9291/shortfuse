// Numbers of a pose and the small helpers to write one. Used by rig.js, moves.js and dunks.js. A pose is a list of N numbers called T, the slots below say what each one is.
//   hip x y z    hips moved, in hip heights      hr, sr, cr, nr   turn of hips, spine, chest, neck (x: forward, y: left, z: sideways)
//   HL, HR       hands, x out from the body, y up, z ahead, 1 is an arm's length from the shoulder       PL, PR   where the palms look
//   FX           wrist bent (left, right)        CU   fingers curled      EL   elbows out     SH   shoulders up
//   FL, FR       feet moved from where they stand: out, up, ahead, in leg lengths     FP   toes down     FY   toes out
//   BW, OL, OR   hands on the ball               BY   whole body up, metres      AIR   1: feet hang from the hips, 0: feet stand on the floor     GW, PV   for the rim
const PI = Math.PI, TAU = PI * 2
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }, wrap = a => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI }
export const back = (x, k = 1.7) => { x = clamp(x, 0, 1) - 1; return 1 + x * x * ((k + 1) * x + k) }
export const hip = 0, hr = 3, sr = 6, cr = 9, nr = 12, HL = 15, HR = 18, PL = 21, PR = 24, FX = 27, CU = 29, FL = 31, FR = 34, FP = 37, EL = 39, SH = 41, BW = 43, OL = 45, OR = 48, BY = 51, AIR = 52, FY = 53, LK = 55, GW = 57, PV = 59, N = 60
export const v3 = (T, k, x, y, z) => { T[k] = x; T[k + 1] = y; T[k + 2] = z }, v2 = (T, k, a, b) => { T[k] = a; T[k + 1] = b }
export const mix = (T, A, B, w) => { for (let i = 0; i < N; i++)T[i] = A[i] + (B[i] - A[i]) * w }
