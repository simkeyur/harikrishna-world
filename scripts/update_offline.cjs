// Writes a fingerprint for every offline file into sw.js, so an update downloads only what changed.
// Run after changing any file: node scripts/update_offline.cjs (add --check to only verify).
const fs = require('fs'), path = require('path'), { createHash } = require('crypto')
const root = path.join(__dirname, '..'), target = path.join(root, 'sw.js')
const digest = data => createHash('sha256').update(data).digest('hex').slice(0, 12)

const old = fs.readFileSync(target, 'utf8')
const list = /^const files=(\[[\s\S]*?\n[^\n]*\])$/m.exec(old)
if (!list) throw new Error('Offline file list not found in sw.js')
const files = new Function('return ' + list[1])()
if (new Set(files).size !== files.length) throw new Error('A file is listed twice in sw.js')
const marks = files.map(f => digest(fs.readFileSync(path.join(root, f === './' ? 'index.html' : f)))).join(' ')

const swap = (text, line, value) => {
    if (!line.test(text)) throw new Error('Line not found in sw.js: ' + line)
    return text.replace(line, value)
}
let now = swap(old, /^const marks='[^']*'/m, `const marks='${marks}'`)
// The worker's own code counts too, so any change gives the cache a new name.
const blank = swap(now, /^const cacheName='[^']*'/m, "const cacheName=''")
now = swap(now, /^const cacheName='[^']*'/m, `const cacheName='shikshapatri-kids-${digest(blank)}'`)

if (now === old) console.log('Offline fingerprints are up to date')
else if (process.argv.includes('--check')) {
    console.error('Offline fingerprints are out of date. Run: node scripts/update_offline.cjs')
    process.exit(1)
} else {
    fs.writeFileSync(target, now)
    console.log('Updated offline fingerprints for', files.length, 'files')
}
