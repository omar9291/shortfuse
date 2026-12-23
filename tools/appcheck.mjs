// does the Mac app take this release? Same steps as Game.newer in its app/main.swift. usage: node tools/appcheck.mjs [address of a page, or nothing for the files here]
import fs from 'fs'; import { createHash } from 'crypto'
const U = process.argv[2], D = new URL('..', import.meta.url).pathname, get = async f => { if (!U) return fs.readFileSync(D + f); const r = await fetch(U + f, { cache: 'no-store' }); if (r.status !== 200) throw Error(r.status + ' ' + f); return Buffer.from(await r.arrayBuffer()) }
const s = (await get('sw.js')).toString(), v = s.match(/shortfuse-([0-9a-f]{12})/)?.[1], list = JSON.parse(s.match(/FILES = (\[[^\]]*\])/)[1]), files = [...list.filter(f => f !== './'), 'index.html'].sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)))
const odd = files.filter(f => !/^[A-Za-z0-9_][A-Za-z0-9_./-]*$/.test(f) || f.includes('..')), h = createHash('sha256'), got = {}; for (let i = 0; i < files.length; i += 8) await Promise.all(files.slice(i, i + 8).map(async f => { got[f] = await get(f) }))
for (const f of files) h.update(f).update(got[f]); const sum = h.digest('hex').slice(0, 12), ok = sum === v && files.length < 1000 && !odd.length
console.log(ok ? 'ok, the Mac app takes it' : 'BAD, the Mac app refuses it', 'number', v, 'files say', sum, files.length, 'files', odd.join(' ')); process.exit(ok ? 0 : 1)
