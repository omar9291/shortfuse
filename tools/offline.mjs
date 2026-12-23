// run this before every release: git fetch origin main && node tools/offline.mjs
// rewrites the file lists in sw.js. If any file of the game changed, the version goes up to the number of the top block in src/news.js (src/version.js and the last lines of sw.js)
import fs from 'fs'; import { execSync } from 'child_process'; import { createHash } from 'crypto'
process.chdir(process.argv[2] || new URL('..', import.meta.url).pathname); const h = (b, n = 12) => createHash('sha256').update(b).digest('hex').slice(0, n)
const all = execSync('git ls-files -co --exclude-standard').toString().trim().split('\n').filter(f => fs.existsSync(f) && !/^(README\.md|\.nojekyll|\.gitignore|sw\.js|tools\/|\.claude\/)/.test(f) && f !== 'index.html')
let s = fs.readFileSync('sw.js', 'utf8'); const old = JSON.parse(s.match(/const FILES = |FILES = (\[[^\]]*\])/g).pop().replace(/^.*?\[/, '[').replace(/'/g, '"'))
const later = {}, now = ['./']; for (const f of all.sort()) if (/^assets\/maps\/[^/]+\//.test(f) && !old.includes(f)) later[f] = h(fs.readFileSync(f)); else now.push(f)
// the Mac app adds up all files in exactly this order and refuses a release with another number
const order = ['index.html', ...now.slice(1), ...Object.keys(later)].sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b))), sum = () => { const v = createHash('sha256'); for (const f of order) v.update(f).update(fs.readFileSync(f)); return 'shortfuse-' + v.digest('hex').slice(0, 12) }
// counts from the version that is out (origin/main), so running this twice before a release does not skip a number
const live = f => { try { return execSync('git show origin/main:' + f, { stdio: ['ignore', 'pipe', 'ignore'] }).toString() } catch { return '' } }, base = live('src/version.js') || fs.readFileSync('src/version.js', 'utf8'), was = live('src/version.js') ? live('sw.js') : s
const old0 = +base.match(/N = ([\d.]+)/)[1], day = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).toUpperCase(); let N = old0; fs.writeFileSync('src/version.js', base); let V = sum()
// something changed: the top block of src/news.js says the new number, .1 more for a small change, the next whole number for a big one
if (!was.includes(`const V = '${V}'`)) { const { NEWS } = await import(new URL('src/news.js', 'file://' + process.cwd() + '/')), next = [Math.round(old0 * 10 + 1) / 10, Math.floor(old0) + 1]; N = NEWS[0][0]
  if (!next.includes(N)) { console.error(`STOP: version ${old0} is out, src/news.js starts with ${N}. Write what is new for the players in a block ${next[0]} (small) or ${next[1]} (big)`); process.exit(1) }
  fs.writeFileSync('src/version.js', `// written by tools/offline.mjs, the number comes from src/news.js\nexport const N = ${N}, DAY = '${day}'\n`); V = sum() }
// games up to version 10 read whole numbers only, so the line VERSION is rounded up for them. NOW is the real one
s = s.replace(/\n*\/\/ VERSION [^]*$/, '').trimEnd() + `\n// VERSION ${Math.ceil(N)}\n// NOW ${N}\n`
const n0 = s.match(/\/\/ FILES = \[[^\]]*\]/)[0], n1 = s.match(/const V = '[^']*', FILES = \[[^\]]*\]/)[0]
const fmt = l => JSON.stringify(l); s = s.replace(n0, () => '// FILES = ' + fmt([...now, ...Object.keys(later)])).replace(n1, () => `const V = '${V}', FILES = ${fmt(now)}`).replace(/const LATER = \{[^}]*\}/, () => 'const LATER = ' + JSON.stringify(later))
console.log('version', N, V, 'files', now.length, 'later', Object.keys(later).length, 'new', now.filter(f => !old.includes(f)).join(' '), 'gone', old.filter(f => !now.includes(f)).join(' ')); fs.writeFileSync('sw.js', s)
execSync('node tools/appcheck.mjs', { stdio: 'inherit' })     // stops with an error when the Mac app would refuse it
