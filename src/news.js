// What changed, in words for players. Newest first, one block for every release. The number here is the version: small changes go up by .1 (10.1 to 10.2, after 10.9 comes 11), a big one goes to the next whole number. [version, date, [[kind, title, one sentence], ...]]. Kinds: NEW, BETTER, FIXED.
// Shown once on the title screen after an update (news in update.js). tools/offline.mjs stops a release that has no block here
export const NEWS = [
  [10.2, '23 DEC', [['BETTER', 'Player cards', 'The bars sit on one line on all cards.']]],
  [10.1, '23 DEC', [['FIXED', 'Player cards', 'The small text ran into the name. The ability has its own line below it now.'], ['FIXED', 'Open lobbies on phones', 'The right side was cut off, the JOIN button too.'], ['FIXED', 'Trophy rules on phones', 'The table shows all its columns.'], ['FIXED', 'Character sheet on small phones', 'The right side was cut off here too.'], ['BETTER', 'Many small things', 'Long names fit in a match, PREVIEW no longer covers your character, this list fits every screen.']]],
  [10, '23 DEC', [['NEW', 'Watch before you buy', 'Tap PREVIEW in the shop, the pass or the trophies. You see a full dunk with every explosion, also the ones you do not have.'], ['NEW', 'What is new', 'This list comes once after every update. The yellow ? on the title screen brings it back.'], ['FIXED', 'Pass and trophies on phones', 'A tapped step stays selected.']]],
  [9, '23 DEC', [['BETTER', 'Updates come by themselves', 'Also in a Mac app that stays open. You never have to do anything.']]],
  [8, '23 DEC', [['FIXED', 'Mac app', 'It takes new versions again.']]],
  [7, '23 DEC', [['NEW', 'Version on the title screen', 'A green dot means you have the newest one.']]],
  [6, '23 DEC', [['NEW', 'Shop and locker', '18 explosions, 5 dunks, 8 celebrations and 15 emotes. Every match pays sparks.'], ['NEW', 'The pass', '30 steps, free for everybody.'], ['NEW', 'Trophies and rank', 'Every character collects trophies. Online matches against people move your rank.']]],
]
