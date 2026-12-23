// Emotes and celebrations. Every one is { T, mood, pose, fx }: T seconds long, 0 goes round and round. pose(T, t, u, rig) writes the pose (slots in pose.js) on top of standing still, t seconds since the start, u 0..1 of the way.
// mood is a face from rig.js, a name or t => name. fx(F, rig, t, dt) is for sparks and such, once a frame. rig.turn(x, y, z) turns the whole body.
import { EMOTES } from './emotes.js'
import { CHEERS } from './cheers.js'
export const MOVES = { ...EMOTES, ...CHEERS }
