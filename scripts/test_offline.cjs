// Plays a first visit and later updates against the real sw.js, counting downloads.
const fs = require('fs'), vm = require('vm'), assert = require('assert/strict')
const { execFileSync } = require('child_process'), { webcrypto } = require('crypto')
execFileSync('node', ['scripts/update_offline.cjs', '--check'], { stdio: 'inherit' })

const scope = 'https://example.test/', source = fs.readFileSync('sw.js', 'utf8')
const pathOf = r => new URL(typeof r === 'string' ? r : r.url, scope).pathname
const stores = new Map()
let downloads = [], broken = new Set(), site = {}
class Request { constructor(url, options = {}) { this.url = new URL(url, scope).href; Object.assign(this, options) } }
const body = path => site[path] ?? fs.readFileSync('.' + (path === '/' ? '/index.html' : path))
const download = async r => {
    const path = pathOf(r)
    downloads.push(path)
    if (broken.has(path)) throw new TypeError('offline')
    return new Response(body(path))
}
const shelf = () => {
    const map = new Map()
    return {
        map,
        async match(r) { return map.get(pathOf(r))?.clone() },
        async put(r, res) { map.set(pathOf(r), res) },
        async add(r) { map.set(pathOf(r), await download(r)) },
        async keys() { return [...map.keys()].map(p => new Request(p)) }
    }
}
const caches = {
    async open(k) { if (!stores.has(k)) stores.set(k, shelf()); return stores.get(k) },
    async keys() { return [...stores.keys()] },
    async delete(k) { return stores.delete(k) }
}
async function release(code) {
    const on = {}
    const self = { registration: { scope }, addEventListener: (n, f) => (on[n] = f), skipWaiting: async () => {}, clients: { claim: async () => {} } }
    downloads = []
    vm.runInNewContext(code, { self, caches, Request, Response, URL, Uint8Array, crypto: webcrypto, location: { origin: scope.slice(0, -1) }, fetch: download })
    const run = async name => { let job; on[name]({ waitUntil: p => (job = p) }); await job }
    await run('install')
    await run('activate')
}
const name = code => /const cacheName='([^']*)'/.exec(code)[1]
const digest = async data => Buffer.from(await webcrypto.subtle.digest('SHA-256', Buffer.from(data))).toString('hex').slice(0, 12)
// A later release in which some files have new contents.
async function next(tag, changes) {
    let code = source.replace(name(source), 'shikshapatri-kids-' + tag)
    for (const [path, text] of Object.entries(changes)) {
        const was = await digest(body(path))
        assert(code.includes(was), path + ' has a fingerprint')
        code = code.replace(was, await digest(text))
        site[path] = text
    }
    return code
}

;(async () => {
    await release(source)
    const total = downloads.length
    assert(total > 400 && new Set(downloads).size === total)
    assert.equal(stores.get(name(source)).map.size, total)

    // One changed file means one download, and lessons opened earlier are kept.
    stores.get(name(source)).map.set('/bhag/51.json', new Response('lesson'))
    let code = await next('two', { '/app.js': 'new app' })
    await release(code)
    assert.deepEqual(downloads, ['/app.js'])
    assert.deepEqual([...stores.keys()], ['shikshapatri-kids-two'])
    let cache = stores.get('shikshapatri-kids-two')
    assert.equal(cache.map.size, total + 1)
    assert.equal(await (await cache.match('/app.js')).text(), 'new app')
    assert.equal(await (await cache.match('/bhag/51.json')).text(), 'lesson')

    // A changed picture is refreshed, and a damaged or missing copy is repaired.
    cache.map.set('/style.css', new Response('damaged'))
    cache.map.delete('/scenes/7.webp')
    code = code.replace('kids-two', 'kids-three').replace(await digest(body('/scenes/9.webp')), await digest('picture'))
    site['/scenes/9.webp'] = 'picture'
    await release(code)
    assert.deepEqual(downloads.sort(), ['/scenes/7.webp', '/scenes/9.webp', '/style.css'])
    cache = stores.get('shikshapatri-kids-three')
    assert.equal(await (await cache.match('/scenes/9.webp')).text(), 'picture')

    // If the app cannot be completed the old version stays, and the next try carries on.
    code = code.replace('kids-three', 'kids-four').replace(await digest(body('/gita.js')), await digest('gita')).replace(await digest(body('/db.js')), await digest('db'))
    Object.assign(site, { '/gita.js': 'gita', '/db.js': 'db' })
    broken.add('/db.js')
    await assert.rejects(release(code))
    assert(stores.has('shikshapatri-kids-three'))
    broken.clear()
    await release(code)
    assert.deepEqual(downloads, ['/db.js'])
    assert.deepEqual([...stores.keys()], ['shikshapatri-kids-four'])

    // A picture that will not load does not block the update.
    code = code.replace('kids-four', 'kids-five').replace(await digest('picture'), await digest('newer'))
    site['/scenes/9.webp'] = 'newer'
    broken.add('/scenes/9.webp')
    await release(code)
    assert.deepEqual([...stores.keys()], ['shikshapatri-kids-five'])
    console.log('Passed offline first visit, small updates, repair, interrupted update and kept lessons')
})().catch(e => { console.error(e); process.exit(1) })
