// Writes a fingerprint for every offline file into sw.js, so an update downloads only what changed.
// Run after changing any file: node scripts/update_offline.cjs (add --check to only verify).
const fs = require('fs'), path = require('path'), { createHash } = require('crypto')
const root = path.join(__dirname, '..'), target = path.join(root, 'sw.js')
const digest = data => createHash('sha256').update(data).digest('hex').slice(0, 12)

const old = fs.readFileSync(target, 'utf8')
const list = /^const core=[\s\S]*?^const files=.*$/m.exec(old)
if (!list) throw new Error('Offline file list not found in sw.js')
const { files, core } = new Function(list[0] + '\nreturn { files, core }')()
if (new Set(files).size !== files.length) throw new Error('A file is listed twice in sw.js')
const contents = files.map(f => fs.readFileSync(path.join(root, f === './' ? 'index.html' : f)))
const marks = contents.map(digest).join(' ')
const sizes = contents.map(c => Math.ceil(c.length / 1024)).join(' ')
// Every new visitor downloads the core, so it has a limit. Put large files in a pack instead.
const coreMB = contents.slice(0, core.length).reduce((sum, c) => sum + c.length, 0) / 1048576, limitMB = 8
if (coreMB > limitMB) throw new Error(`The core offline download is ${coreMB.toFixed(1)} MB (limit ${limitMB} MB). Move large files to a pack in sw.js`)

const swap = (text, line, value) => {
    if (!line.test(text)) throw new Error('Line not found in sw.js: ' + line)
    return text.replace(line, value)
}
let now = swap(old, /^const marks='[^']*'/m, `const marks='${marks}'`)
now = swap(now, /^const sizes='[^']*'/m, `const sizes='${sizes}'`)
// The worker's own code counts too, so any change gives the cache a new name.
const blank = swap(now, /^const cacheName='[^']*'/m, "const cacheName=''")
now = swap(now, /^const cacheName='[^']*'/m, `const cacheName='shikshapatri-kids-${digest(blank)}'`)

if (now === old) console.log('Offline fingerprints are up to date')
else if (process.argv.includes('--check')) {
    console.error('Offline fingerprints are out of date. Run: node scripts/update_offline.cjs')
    process.exit(1)
} else {
    fs.writeFileSync(target, now)
    console.log('Updated offline fingerprints for', files.length, 'files, core ' + coreMB.toFixed(1) + ' MB')
}
