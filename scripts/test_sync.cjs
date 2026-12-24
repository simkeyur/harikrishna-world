// Signs in and syncs two devices through a pretend Firestore that refuses nested arrays, as the real one does.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict')
const source = fs.readFileSync(path.join(__dirname, '../sync.js'), 'utf8')
const code = source.replaceAll('import(SDK_BASE + ', 'loadModule(')
assert.notEqual(code, source)
const cloud = new Map()
function legal(v, inArray = false) {
    if (v === undefined) throw new Error('Unsupported field value: undefined')
    if (Array.isArray(v)) {
        if (inArray) throw new Error('Nested arrays are not supported')
        v.forEach(x => legal(x, true))
    } else if (v && typeof v === 'object') Object.values(v).forEach(x => legal(x))
}
function device(saved, uid = 'u1') {
    const store = new Map(Object.entries(saved).map(([k, v]) => ['sp-' + k, JSON.stringify(v)]))
    const localStorage = {
        get length() { return store.size }, key: i => [...store.keys()][i], getItem: k => store.get(k) ?? null,
        setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k)
    }
    const modules = {
        'firebase-app.js': { getApps: () => [], initializeApp: () => ({}) },
        'firebase-auth.js': {
            getAuth: () => ({}), GoogleAuthProvider: class { setCustomParameters() {} },
            onAuthStateChanged: (auth, fn) => { auth.fn = fn }, signInWithPopup: auth => auth.fn({ uid }), signOut: async () => {}
        },
        'firebase-firestore.js': {
            getFirestore: () => ({}), doc: (_, ...parts) => parts.join('/'),
            getDoc: async ref => ({ exists: () => cloud.has(ref), data: () => structuredClone(cloud.get(ref)) }),
            setDoc: async (ref, v) => { legal(v); cloud.set(ref, structuredClone(v)) }
        }
    }
    const window = { addEventListener() {}, dispatchEvent() {} }
    const sync = vm.runInNewContext(code + '\n;CloudSync', {
        location: { hostname: 'localhost', search: '' }, window, localStorage, sessionStorage: { getItem: () => null }, navigator: { onLine: true },
        document: { addEventListener() {}, visibilityState: 'visible' }, CustomEvent: class {}, console: { ...console, warn() {} },
        setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, loadModule: async f => modules[f],
        ShikshapatriDB: { exportQuizData: async () => ({ sessions: [], responses: [] }), mergeQuizData: async () => false, clearUserData: async () => {} }
    })
    return { sync, write: (k, v) => store.set('sp-' + k, JSON.stringify(v)), read: k => JSON.parse(store.get('sp-' + k) ?? 'null') }
}
;(async () => {
    const round = { cells: ['a', 'b'], paths: [[0, 1, 2], [3, 4]], found: [1] }
    const first = device({ 'words-en-0': round, lang: 1, 'gems-progress': { stars: [3, 2] } })
    await first.sync.signIn()
    assert.equal(first.sync.getState().error, '')
    assert.equal(first.sync.getState().status, 'synced')
    assert(cloud.has('users/u1/sync/prefs') && cloud.has('users/u1/sync/quizzes'))
    assert(!('words-en-0' in cloud.get('users/u1/sync/prefs').data), 'older versions must not see the packed value')

    const second = device({})
    await second.sync.signIn()
    assert.equal(second.sync.getState().status, 'synced')
    assert.deepEqual(second.read('words-en-0'), round)
    assert.equal(second.read('lang'), 1)

    // Nothing changed, so another sync writes nothing.
    const before = cloud.get('users/u1/sync/prefs')
    await second.sync.syncNow()
    assert.equal(cloud.get('users/u1/sync/prefs'), before)

    // Saarthi AI chat: both devices end with both sets of questions, in order, and clearing reaches both.
    const ask = (q, t) => ({ d: ['shloka_1'], p: 0, q, t })
    const asked = d => (d.read('buddy-chat')?.items || []).map(x => x.q).join()
    first.write('buddy-chat', { cleared: 0, items: [ask('phone 1', 10), ask('phone 2', 30)], owner: '' })
    second.write('buddy-chat', { cleared: 0, items: [ask('tablet 1', 20), { q: 'hi', r: 'hello', t: 40 }], owner: '' })
    // Signing in is not permission: nothing about the chat leaves or enters a device until it is turned on there.
    const inCloud = () => JSON.stringify(cloud.get('users/u1/sync/prefs'))
    for (const d of [first, second]) { d.sync.noteLocalSave('buddy-chat'); await d.sync.syncNow() }
    assert(!first.sync.getState().chatSync && !/buddy-chat|phone 1|tablet 1/.test(inCloud()))
    await first.sync.setChatSync(true)
    assert(first.sync.getState().chatSync && inCloud().includes('phone 1'))
    second.write('lang', 0)
    second.sync.noteLocalSave('lang')
    await second.sync.syncNow()
    assert.equal(asked(second), 'tablet 1,hi', 'a device that did not agree gets nothing')
    assert(inCloud().includes('phone 1') && !inCloud().includes('tablet 1'), 'and neither sends nor deletes')
    await second.sync.setChatSync(true)
    for (const d of [first, second, first]) await d.sync.syncNow()
    assert.equal(asked(first), 'phone 1,tablet 1,phone 2,hi')
    assert.equal(asked(second), asked(first))
    const settled = cloud.get('users/u1/sync/prefs')
    await second.sync.syncNow()
    assert.equal(cloud.get('users/u1/sync/prefs'), settled)

    // Signing out and clearing one device keeps the cloud copy.
    await second.sync.signOut({ clearLocal: true })
    assert.equal(second.read('buddy-chat'), null)
    await second.sync.signIn()
    assert.equal(second.read('buddy-chat'), null, 'signing in again asks again')
    await second.sync.setChatSync(true)
    assert.equal(asked(second), asked(first))

    first.write('buddy-chat', { ...first.read('buddy-chat'), cleared: 50, items: [ask('fresh start', 60)] })
    for (const d of [first, second, first]) await d.sync.syncNow()
    assert.equal(asked(first) + '/' + asked(second), 'fresh start/fresh start')

    // Another family signing in on the same phone never receives this chat.
    const other = device({ 'buddy-chat': first.read('buddy-chat') }, 'u2')
    await other.sync.signIn()
    assert.equal(other.sync.getState().status, 'synced')
    await other.sync.setChatSync(true)
    assert.equal(asked(other), '')
    assert(!JSON.stringify(cloud.get('users/u2/sync/prefs')).includes('fresh start'))

    // Turning it off deletes the cloud copy and keeps the chat here.
    await second.sync.signOut({ clearLocal: true })
    await first.sync.setChatSync(false)
    assert(!first.sync.getState().chatSync && !/buddy-chat|fresh start/.test(inCloud()))
    await first.sync.syncNow()
    assert(!inCloud().includes('buddy-chat'))
    assert.equal(first.read('buddy-chat').items[0].q, 'fresh start')

    console.log('Passed sign-in sync, nested saves, second device, chat permission, shared chat, clearing, turning off and separate accounts')
    process.exit(0)
})().catch(e => { console.error(e); process.exit(1) })

// Only the real site is counted, and a browser can leave itself out.
{
    const visit = (hostname, search = '', store = new Map()) => {
        const sent = [], navigator = { onLine: true }
        const app = vm.runInNewContext(code + '\n;AppAnalytics', {
            location: { hostname, search }, navigator, setTimeout: () => 1, clearTimeout() {},
            localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) },
            sessionStorage: { getItem: () => null }, setInterval: () => 0, clearInterval() {},
            window: { addEventListener() {} }, document: { addEventListener() {} }, Intl, fetch: async url => { sent.push(url); return { json: async () => ({ zones: {} }) } }
        })
        for (const [ua, touch, kind] of [['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Mobile/15E148', 5, 'phone'], ['Mozilla/5.0 (Macintosh; Intel Mac OS X)', 5, 'tablet'], ['Mozilla/5.0 (Macintosh; Intel Mac OS X)', 0, 'computer'],
            ['Mozilla/5.0 (Linux; Android 15) Mobile Safari', 5, 'phone'], ['Mozilla/5.0 (Linux; Android 15) Safari', 5, 'tablet'], ['Mozilla/5.0 (Windows NT 10.0)', 10, 'computer']]) {
            navigator.userAgent = ua; navigator.maxTouchPoints = touch
            assert.equal(app.deviceKind(), kind, ua)
        }
        app.trackVisitor(0, 'light'); app.trackView('home'); app.trackGame('japa'); app.flush()
        return sent.filter(url => url !== 'countries.json').length
    }
    for (const host of ['harikrishna.world', 'www.harikrishna.world', 'harikrishna-world.web.app', 'harikrishna-world.firebaseapp.com']) assert.equal(visit(host), 1, host + ' is counted')
    for (const host of ['localhost', '127.0.0.1', '[::1]', '0.0.0.0', '192.168.1.20', 'my-mac.local', 'harikrishna-world--test-ab12.web.app', 'harikrishna.world.example.com']) {
        assert.equal(visit(host), 0, host + ' is not counted')
        assert.equal(visit(host, '?track=1'), 0)
    }
    const mine = new Map()
    assert.equal(visit('harikrishna.world', '?track=off', mine), 0)
    assert.equal(visit('harikrishna.world', '', mine), 0, 'the choice is remembered')
    assert.equal(visit('harikrishna.world', '?track=on', mine), 1)
}

// Every time zone browsers report leads to a country with a place on the map.
{
    const { zones, places } = JSON.parse(fs.readFileSync(path.join(__dirname, '../countries.json'), 'utf8'))
    for (const zone of Intl.supportedValuesOf('timeZone')) if (zone.includes('/') && !zone.startsWith('Etc/')) assert(places[zones[zone]], zone + ' has no country')
    assert.equal(zones['Asia/Calcutta'], 'IN')
    for (const [code, [lat, lon]] of Object.entries(places)) assert(/^[A-Z]{2}$/.test(code) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180)
}

// Every section and game the app counts must be allowed in firestore.rules, or the whole write is refused.
{
    const read = f => require('fs').readFileSync(require('path').join(__dirname, '..', f), 'utf8')
    const code = read('sync.js'), rules = read('firestore.rules')
    const listed = name => new Set([...new RegExp('function ' + name + '[\\s\\S]*?hasOnly\\(\\[([^\\]]*)').exec(rules)[1].matchAll(/'(\w+)'/g)].map(m => m[1]))
    const sections = [.../SECTION_MAP = \{([\s\S]*?)\}/.exec(code)[1].matchAll(/: '(\w+)'/g)].map(m => m[1])
    const games = [.../GAME_VIEWS = new Set\(\[([^\]]*)/.exec(code)[1].matchAll(/'(\w+)'/g)].map(m => m[1])
        .concat([...read('app.js').matchAll(/trackGame\('(\w+)'/g)].map(m => m[1]))
    if (!/match \/analytics_daily\/[\s\S]*?allow read: if isAdmin\(\);[\s\S]*?allow create, update/.test(rules)) throw new Error('Admins cannot read analytics in firestore.rules')
    for (const [used, name] of [[sections, 'sectionsOk'], [games, 'gamesOk']]) {
        if (!used.length) throw new Error('No counters found for ' + name)
        for (const key of used) if (!listed(name).has(key)) throw new Error(key + ' is counted by the app but missing from ' + name + ' in firestore.rules')
    }
}
