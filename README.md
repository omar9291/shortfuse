# Short Fuse

Basketball with a live firework, for two to six players in the browser. Play: https://omar9291.github.io/shortfuse/

Fonts: Erica One, Big Shoulders Display and Work Sans under the SIL Open Font License (texts in `fonts/`). 3D library: three.js, MIT license.

## Release

Run `git fetch origin main && node tools/offline.mjs` before every push to `main`. It lists the files for the offline copy and raises the version number that players see on the title screen. Without it, players keep the old version.
