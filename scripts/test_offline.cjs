// Plays a first visit and later updates against the real sw.js, counting downloads.
const fs = require('fs'), vm = require('vm'), assert = require('assert/strict')
const { execFileSync } = require('child_process'), { webcrypto } = require('crypto')
execFileSync('node', ['scripts/update_offline.cjs', '--check'], { stdio: 'inherit' })

const scope = 'https://example.test/', source = fs.readFileSync('sw.js', 'utf8')
const pathOf = r => new URL(typeof r === 'string' ? r : r.url, scope).pathname
const stores = new Map()
let downloads = [], broken = new Set(), site = {}, speed = 'fast'
class Request { constructor(url, options = {}) { this.url = new URL(url, scope).href; Object.assign(this, options) } }
const body = path => site[path] ?? fs.readFileSync('.' + (path === '/' ? '/index.html' : path))
const download = async r => {
    const path = pathOf(r)
    downloads.push(path)
    if (speed === 'off' || broken.has(path)) throw new TypeError('offline')
    if (speed === 'slow') await new Promise(done => setTimeout(done, 150))
    return new Response(body(path))
}
// Holds bytes, as a real cache does. Copying one Response again and again fails on Node 20.
const keep = async res => ({ bytes: await res.arrayBuffer(), status: res.status, headers: res.headers })
const shelf = () => {
    const map = new Map()
    return {
        map,
        async match(r) {
            const path = pathOf(r)
            if (map.get(path) instanceof Response) map.set(path, keep(map.get(path)))
            const saved = await map.get(path)
            return saved && new Response(saved.bytes, saved)
        },
        async put(r, res) { map.set(pathOf(r), await keep(res)) },
        async add(r) { map.set(pathOf(r), await download(r)) },
        async keys() { return [...map.keys()].map(p => new Request(p)) }
    }
}
const caches = {
    async open(k) { if (!stores.has(k)) stores.set(k, shelf()); return stores.get(k) },
    async keys() { return [...stores.keys()] },
    async delete(k) { return stores.delete(k) }
}
let on, settled
async function release(code) {
    on = {}
    const self = { registration: { scope }, addEventListener: (n, f) => (on[n] = f), skipWaiting: async () => {}, clients: { claim: async () => {} } }
    downloads = []
    vm.runInNewContext(code, { self, caches, Request, Response, URL, Uint8Array, crypto: webcrypto, location: { origin: scope.slice(0, -1) }, fetch: download, setTimeout: (f, ms) => setTimeout(f, ms / 100) })
    const run = async name => { let job; on[name]({ waitUntil: p => (job = p) }); await job }
    await run('install')
    await run('activate')
}
// Asks the worker for a file, as a page would.
// The app's three seconds of patience take 30 ms here, and a slow network 150 ms.
async function open(path, headers = {}, clientId = '') {
    let reply
    const waits = [], navigate = path === '/'
    on.fetch({
        request: { method: 'GET', mode: navigate ? 'navigate' : 'cors', url: new URL(path, scope).href, headers: new Headers(headers) },
        clientId: navigate ? '' : clientId, resultingClientId: navigate ? clientId : '', respondWith: p => (reply = p), waitUntil: p => waits.push(p)
    })
    const res = await reply
    settled = Promise.all(waits)
    return res
}
async function missing(packs) {
    let job, answer
    on.message({ data: { type: 'offline-missing', packs }, ports: [{ postMessage: m => (answer = [...m.missing]) }], waitUntil: p => (job = p) })
    await job
    return answer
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
    const core = downloads.length
    assert(core > 50 && core < 120 && new Set(downloads).size === core)
    assert.equal(stores.get(name(source)).map.size, core)
    const size = downloads.reduce((sum, path) => sum + body(path).length, 0) / 1048576
    assert(size < 8, 'a first visit downloads ' + size.toFixed(1) + ' MB')
    for (const [, file] of fs.readFileSync('index.html', 'utf8').matchAll(/(?:src|href)="([^"?#:]+)/g)) assert(downloads.includes('/' + file), file + ' is needed to open the app')

    // An update does not bring games and books that were never opened.
    await release(source.replace(name(source), 'shikshapatri-kids-one'))
    assert.deepEqual(downloads, [])

    // Every pack offline.js names exists, every pack is opened by something, and opening one saves only that one.
    const packs = [...new Set([.../PACKS = (\{[\s\S]*?\n    \})/.exec(fs.readFileSync('offline.js', 'utf8'))[1].matchAll(/'(\w+)'/g)].map(m => m[1]))]
    for (const pack of packs) assert((await missing([pack])).length, pack + ' has files')
    const everything = await missing()
    assert.equal((await missing(packs)).length, everything.length)
    assert.equal(new Set(everything.map(f => f.path)).size, everything.length)
    assert(everything.every(f => f.kb > 0))
    const seva = await missing(['seva', 'aarti'])
    assert((await open('/games/nitya-seva/aarti.mp3', { Range: 'bytes=0-1' })).ok)
    assert.equal((await missing(['seva', 'aarti'])).length, seva.length, 'part of a track is not saved as the whole')
    for (const f of seva) await open(f.path)
    assert.deepEqual(await missing(['seva', 'aarti']), [])
    assert.equal((await open('/games/nitya-seva/aarti.mp3', { Range: 'bytes=0-1' })).status, 206)
    assert.equal((await missing()).length, everything.length - seva.length)

    // The rest of this test is a phone that has everything, like phones from before the split.
    for (const f of await missing()) await open(f.path)
    assert.deepEqual(await missing(), [])
    const total = core + everything.length
    assert.equal(stores.get('shikshapatri-kids-one').map.size, total)

    // One changed file means one download, and lessons opened earlier are kept.
    stores.get('shikshapatri-kids-one').map.set('/bhag/51.json', new Response('lesson'))
    let code = await next('two', { '/app.js': 'new app' })
    await release(code)
    assert.deepEqual(downloads, ['/app.js'])
    assert.deepEqual([...stores.keys()], ['shikshapatri-kids-two'])
    let cache = stores.get('shikshapatri-kids-two')
    assert.equal(cache.map.size, total + 1)
    assert.equal(await (await cache.match('/app.js')).text(), 'new app')
    assert.equal(await (await cache.match('/bhag/51.json')).text(), 'lesson')

    // A changed picture is refreshed and a damaged file is repaired. A picture this phone does not have waits until it is opened.
    cache.map.set('/style.css', new Response('damaged'))
    cache.map.delete('/scenes/7.webp')
    code = code.replace('kids-two', 'kids-three').replace(await digest(body('/scenes/9.webp')), await digest('picture'))
    site['/scenes/9.webp'] = 'picture'
    await release(code)
    assert.deepEqual(downloads.sort(), ['/scenes/9.webp', '/style.css'])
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

    // A picture that will not load does not block the update, and the old one stays.
    code = code.replace('kids-four', 'kids-five').replace(await digest('picture'), await digest('newer'))
    site['/scenes/9.webp'] = 'newer'
    broken.add('/scenes/9.webp')
    await release(code)
    assert.deepEqual([...stores.keys()], ['shikshapatri-kids-five'])
    assert.equal(await (await stores.get('shikshapatri-kids-five').match('/scenes/9.webp')).text(), 'picture')

    // Weak connections. Start again from a phone that has saved this release and one lesson.
    stores.clear(); broken.clear(); site = { '/vach/v/1.json': 'lesson one' }
    await release(source)
    const text = async (path, page) => (await open(path, {}, page)).text(), html = body('/').toString(), app = body('/app.js').toString()
    await open('/scenes/9.webp'); await open('/vach/v/1.json')
    // Saved pictures never touch the network, on any connection.
    downloads = []
    await open('/scenes/9.webp', {}, 'a'); await open('/icons.webp', {}, 'a')
    assert.deepEqual(downloads, [])
    // A good connection still shows what is on the site, but does not mix it into the saved release.
    site['/app.js'] = 'edited app'
    assert.equal(await text('/', 'a'), html)
    assert.equal(await text('/app.js', 'a'), 'edited app')
    assert.equal(await (await stores.get(name(source)).match('/app.js')).text(), app)
    // On a slow one the saved page opens, and its other files come at once without trying the network.
    speed = 'slow'
    assert.equal(await text('/', 'b'), html)
    downloads = []
    assert.equal(await text('/app.js', 'b'), app)
    assert.equal(await text('/vach/v/1.json', 'b'), 'lesson one')
    assert.deepEqual(downloads, [])
    // A slow network is still waited for when nothing is saved.
    site['/vach/v/2.json'] = 'lesson two'
    assert.equal(await text('/vach/v/2.json', 'b'), 'lesson two')
    // If the network slows down after the page opened, the saved files of the same release step in.
    speed = 'fast'; await text('/', 'c'); speed = 'slow'
    assert.equal(await text('/app.js', 'c'), app)
    // A lesson that arrives late is saved for next time.
    site['/vach/v/1.json'] = 'lesson one, corrected'
    speed = 'fast'; await text('/', 'd'); speed = 'slow'
    assert.equal(await text('/vach/v/1.json', 'd'), 'lesson one')
    await settled
    assert.equal(await (await stores.get(name(source)).match('/vach/v/1.json')).text(), 'lesson one, corrected')
    // A page from a newer release waits for its own files instead of using old ones.
    site['/'] = 'newer page'; speed = 'fast'
    assert.equal(await text('/', 'e'), 'newer page')
    speed = 'slow'
    assert.equal(await text('/app.js', 'e'), 'edited app')
    // Without a connection the saved release opens whole.
    speed = 'off'
    assert.equal(await text('/', 'f'), html)
    assert.equal(await text('/app.js', 'f'), app)

    console.log('Passed small first visit, saving games when opened, weak connections, small updates, repair, interrupted update and kept lessons')
})().catch(e => { console.error(e); process.exit(1) })
