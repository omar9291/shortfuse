# Short Fuse

Basketball with a live firework, for two to six players in the browser. Play: https://omar9291.github.io/shortfuse/

Fonts: Erica One, Big Shoulders Display and Work Sans under the SIL Open Font License (texts in `fonts/`). 3D library: three.js, MIT license.

## Release

Run `git fetch origin main && node tools/offline.mjs` before every push to `main`. It lists the files for the offline copy and sets the version number that players see on the title screen. The number comes from the top block of `src/news.js`, which also holds the text of the What's New screen: `.1` more for a small change (10.1, 10.2, after 10.9 comes 11), the next whole number for a big one. Without it, players keep the old version.
