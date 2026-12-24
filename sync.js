/* Optional Google Sign-In & Cloud Sync (Firebase Auth + Firestore).
 * Offline-first: Firebase SDK is only loaded when the user signs in or has an active session. */

// Combines two copies of the Saarthi AI chat (see saarthiAI.js): every question from both, oldest first,
// without anything asked before the chat was last cleared on either device.
function mergeBuddyChat(a, b) {
    const time = v => Number.isFinite(v) && v > 0 ? v : 0
    const cleared = Math.max(time(a?.cleared), time(b?.cleared))
    const seen = new Map()
    for (const x of [a, b].flatMap(c => Array.isArray(c?.items) ? c.items : [])) {
        if (!x || typeof x.q !== 'string' || time(x.t) <= cleared) continue
        const q = x.q.slice(0, 300)
        // Fields stay in A to Z order, so the cloud copy and the local copy compare as equal.
        if (Array.isArray(x.d)) seen.set(x.t + q, { d: x.d.filter(id => typeof id === 'string').slice(0, 3), p: time(x.p), q, t: x.t })
        else if (typeof x.r === 'string') seen.set(x.t + q, { q, r: x.r, t: x.t })
    }
    return { cleared, items: [...seen.values()].sort((x, y) => x.t - y.t).slice(-30), owner: a?.owner || b?.owner || '' }
}

const CloudSync = (() => {
    const SDK_VERSION = '11.6.0'
    const SDK_BASE = `https://www.gstatic.com/firebasejs/${SDK_VERSION}/`
    const FIREBASE_CONFIG = {
        apiKey: 'AIzaSyDxOGADQSygYGmZIwPRijfjZ1qS9G1S0a4',
        authDomain: 'harikrishna-world.firebaseapp.com',
        projectId: 'harikrishna-world',
        storageBucket: 'harikrishna-world.firebasestorage.app',
        messagingSenderId: '515616830762',
        appId: '1:515616830762:web:ce7195a6023b744e6e1a53'
    }

    const META_FLAG = 'sp-sync-signed-in'
    const META_LAST = 'sp-sync-last'
    const META_TS = 'sp-sync-ts'
    const META_DIRTY = 'sp-sync-dirty'
    const META_DIRTY_PREFS = 'sp-sync-dirty-prefs'
    const META_DIRTY_QUIZ = 'sp-sync-dirty-quiz'
    const META_REDIRECT = 'sp-sync-redirect'
    // The Saarthi AI chat leaves this device only after someone turns it on in Settings. Each device and
    // each account is asked separately, so both of these hold the uid of the account that chose.
    const META_CHAT = 'sp-sync-chat'
    const META_CHAT_DROP = 'sp-sync-chat-drop' // turned off again: the cloud copy still has to be deleted
    const SKIP_KEYS = new Set(['watch-feed'])
    const KEEP_ON_CLEAR = new Set(['lang', 'theme', 'watch-feed'])

    let fb = null
    let initPromise = null
    let user = null
    let adminUser = false
    let status = 'idle' // idle | loading | syncing | synced | error | offline
    let errorMsg = ''
    let lastSyncedAt = Number(localStorage.getItem(META_LAST) || 0)
    let dirtyPrefs = !!localStorage.getItem(META_DIRTY_PREFS)
    let dirtyQuiz = !!localStorage.getItem(META_DIRTY_QUIZ)
    let progress = 0
    let stage = '' // '' | connect | prefs | quizzes | done
    let doneTimer = null
    let syncTimer = null
    let syncing = false
    let pendingScope = null
    const BG_DEBOUNCE_MS = 15000
    const listeners = new Set()

    const wait = ms => new Promise(r => setTimeout(r, ms))
    const setProgress = (pct, st) => { progress = pct; stage = st; emit() }

    const emit = () => {
        const snap = getState()
        for (const fn of listeners) {
            try { fn(snap) } catch { }
        }
    }

    const chatSyncOn = () => !!user && localStorage.getItem(META_CHAT) === user.uid

    function setChatSync(on) {
        if (!user) return
        try {
            if (on) {
                localStorage.setItem(META_CHAT, user.uid)
                localStorage.removeItem(META_CHAT_DROP)
            } else {
                localStorage.removeItem(META_CHAT)
                localStorage.setItem(META_CHAT_DROP, user.uid)
            }
        } catch { return }
        scheduleSync('prefs')
        return syncAll({ manual: true, scope: 'prefs' })
    }

    function getState() {
        const hasCloud = !!user && !!lastSyncedAt
        return {
            user: user ? {
                uid: user.uid,
                name: user.displayName || '',
                email: user.email || '',
                photo: user.photoURL || ''
            } : null,
            isAdmin: adminUser,
            chatSync: chatSyncOn(),
            status,
            error: errorMsg,
            lastSyncedAt,
            progress,
            stage,
            synced: {
                prefs: hasCloud && !dirtyPrefs,
                quizzes: hasCloud && !dirtyQuiz
            },
            online: navigator.onLine
        }
    }

    function readTimestamps() {
        try { return JSON.parse(localStorage.getItem(META_TS)) || {} } catch { return {} }
    }

    function writeTimestamps(map) {
        try { localStorage.setItem(META_TS, JSON.stringify(map)) } catch { }
    }

    function shouldSyncKey(k) {
        return !!k && !SKIP_KEYS.has(k) && !k.startsWith('sync-')
    }

    function collectLocalPrefs() {
        const data = {}
        const ts = readTimestamps()
        const now = Date.now()
        for (let i = 0; i < localStorage.length; i++) {
            const fullKey = localStorage.key(i)
            if (!fullKey || !fullKey.startsWith('sp-')) continue
            const k = fullKey.slice(3)
            if (!shouldSyncKey(k)) continue
            try {
                data[k] = JSON.parse(localStorage.getItem(fullKey))
                if (!ts[k]) ts[k] = now
            } catch { }
        }
        return { data, ts }
    }

    function outfitKey(o) {
        if (!o || typeof o !== 'object') return ''
        return Object.keys(o).sort().map(k => k + ':' + o[k]).join('|')
    }

    function mergeKey(k, localVal, remoteVal, localTs, remoteTs) {
        if (localVal === undefined) return { val: remoteVal, ts: remoteTs }
        if (remoteVal === undefined) return { val: localVal, ts: localTs }

        // Saarthi AI chat: questions from both devices
        if (k === 'buddy-chat') {
            return { val: mergeBuddyChat(localVal, remoteVal), ts: Math.max(localTs, remoteTs) }
        }

        // Vastra / Shangar favorites: union & dedupe
        if (k === 'shangar-favorites' && Array.isArray(localVal) && Array.isArray(remoteVal)) {
            const out = []
            const seen = new Set()
            const primary = remoteTs > localTs ? [remoteVal, localVal] : [localVal, remoteVal]
            for (const list of primary) {
                for (const item of list) {
                    const sig = outfitKey(item)
                    if (!sig || seen.has(sig)) continue
                    seen.add(sig)
                    out.push(item)
                }
            }
            return { val: out, ts: Math.max(localTs, remoteTs) }
        }

        // Kirtan favorites: union & dedupe by id (max 100)
        if (k === 'kirtan-favs' && Array.isArray(localVal) && Array.isArray(remoteVal)) {
            const out = []
            const seen = new Set()
            const primary = remoteTs > localTs ? [remoteVal, localVal] : [localVal, remoteVal]
            for (const list of primary) {
                for (const item of list) {
                    if (!item || item.id == null || seen.has(item.id)) continue
                    seen.add(item.id)
                    out.push(item)
                }
            }
            return { val: out.slice(0, 100), ts: Math.max(localTs, remoteTs) }
        }

        // Gems progress: max stars per level
        if (k === 'gems-progress' && localVal && remoteVal) {
            const a = Array.isArray(localVal.stars) ? localVal.stars : []
            const b = Array.isArray(remoteVal.stars) ? remoteVal.stars : []
            const len = Math.max(a.length, b.length)
            const stars = Array.from({ length: len }, (_, i) => Math.max(Number(a[i]) || 0, Number(b[i]) || 0))
            return { val: { stars }, ts: Math.max(localTs, remoteTs) }
        }

        // Memory match best turns: lowest turns wins
        if (k.startsWith('memory-best-') && Number.isFinite(Number(localVal)) && Number.isFinite(Number(remoteVal))) {
            return { val: Math.min(Number(localVal), Number(remoteVal)), ts: Math.max(localTs, remoteTs) }
        }

        // Nitya Puja streak: latest day, or higher streak on same day
        if (k === 'puja-star' && localVal && remoteVal) {
            const ld = Number(localVal.day) || 0, rd = Number(remoteVal.day) || 0
            if (ld === rd) {
                return { val: { day: ld, days: Math.max(Number(localVal.days) || 0, Number(remoteVal.days) || 0) }, ts: Math.max(localTs, remoteTs) }
            }
            return rd > ld ? { val: remoteVal, ts: remoteTs } : { val: localVal, ts: localTs }
        }

        // Nitya Puja shloka progress: keep highest
        if (k === 'puja-shloka') {
            return { val: Math.max(Number(localVal) || 1, Number(remoteVal) || 1), ts: Math.max(localTs, remoteTs) }
        }

        // Japa counter: max count if same day, else more recent day
        if (k === 'japa-count' && localVal && remoteVal && typeof localVal === 'object' && typeof remoteVal === 'object') {
            if (localVal.day === remoteVal.day) {
                return { val: { day: localVal.day, count: Math.max(Number(localVal.count) || 0, Number(remoteVal.count) || 0) }, ts: Math.max(localTs, remoteTs) }
            }
            const lt = Date.parse(localVal.day) || 0, rt = Date.parse(remoteVal.day) || 0
            return rt > lt ? { val: remoteVal, ts: remoteTs } : { val: localVal, ts: localTs }
        }

        // Lok Yatra: keep more progress (more collected or further location), else latest
        if (k === 'loks' && localVal && remoteVal && typeof localVal === 'object' && typeof remoteVal === 'object') {
            const lg = Array.isArray(localVal.got) ? localVal.got.length : Object.keys(localVal.got || {}).length
            const rg = Array.isArray(remoteVal.got) ? remoteVal.got.length : Object.keys(remoteVal.got || {}).length
            if (rg !== lg) return rg > lg ? { val: remoteVal, ts: remoteTs } : { val: localVal, ts: localTs }
            if ((remoteVal.at || 0) !== (localVal.at || 0)) {
                return (remoteVal.at || 0) > (localVal.at || 0) ? { val: remoteVal, ts: remoteTs } : { val: localVal, ts: localTs }
            }
        }

        // Default: latest timestamp wins
        return remoteTs > localTs ? { val: remoteVal, ts: remoteTs } : { val: localVal, ts: localTs }
    }

    async function ensureFirebase() {
        if (fb) return fb
        if (initPromise) return initPromise
        initPromise = (async () => {
            const [appMod, authMod, fsMod] = await Promise.all([
                import(SDK_BASE + 'firebase-app.js'),
                import(SDK_BASE + 'firebase-auth.js'),
                import(SDK_BASE + 'firebase-firestore.js')
            ])
            const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(FIREBASE_CONFIG)
            const auth = authMod.getAuth(app)
            const db = fsMod.getFirestore(app)
            const provider = new authMod.GoogleAuthProvider()
            provider.setCustomParameters({ prompt: 'select_account' })

            fb = { app, auth, db, provider, authMod, fsMod }

            authMod.onAuthStateChanged(auth, async u => {
                user = u || null
                adminUser = false
                if (user) {
                    try { localStorage.setItem(META_FLAG, '1') } catch { }
                    status = 'synced'
                    errorMsg = ''
                    emit()
                    checkAdmin().catch(() => { })
                    await syncAll({ manual: false, scope: 'all' })
                } else {
                    try { localStorage.removeItem(META_FLAG) } catch { }
                    status = 'idle'
                    emit()
                }
            })

            // Complete redirect sign-in if we fell back to signInWithRedirect (e.g. iOS PWA)
            if (sessionStorage.getItem(META_REDIRECT)) {
                sessionStorage.removeItem(META_REDIRECT)
                try {
                    await authMod.getRedirectResult(auth)
                } catch (err) {
                    errorMsg = friendlyError(err)
                    status = 'error'
                    emit()
                }
            }

            return fb
        })().catch(err => {
            initPromise = null
            throw err
        })
        return initPromise
    }

    function friendlyError(err) {
        const code = err?.code || ''
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return ''
        if (code === 'auth/network-request-failed' || !navigator.onLine) {
            return typeof t === 'function'
                ? t('You are offline. Connect to the internet and try again.', 'તમે ઑફલાઇન છો. ઇન્ટરનેટ સાથે જોડાઈને ફરી પ્રયાસ કરો.')
                : 'You are offline.'
        }
        if (code === 'auth/configuration-not-found' || code === 'auth/operation-not-allowed') {
            return typeof t === 'function'
                ? t('Google Sign-In is not enabled yet in Firebase Console.', 'Firebase Consoleમાં Google Sign-In હજુ ચાલુ નથી.')
                : 'Google Sign-In is not enabled yet.'
        }
        if (code === 'auth/unauthorized-domain') {
            return typeof t === 'function'
                ? t('This domain is not authorized for sign-in yet.', 'આ ડોમેન હજુ સાઇન-ઇન માટે મંજૂર નથી.')
                : 'This domain is not authorized for sign-in.'
        }
        return err?.message || 'Sync error'
    }

    // Firestore rejects an array directly inside another array (the word game saves its paths that way).
    // Those values travel as JSON text in a separate map, which older app versions simply ignore.
    function hasNestedArray(v) {
        if (!v || typeof v !== 'object') return false
        if (Array.isArray(v) && v.some(Array.isArray)) return true
        return Object.values(v).some(hasNestedArray)
    }

    function packPrefs(all) {
        const data = {}, json = {}
        for (const [k, v] of Object.entries(all)) {
            if (hasNestedArray(v)) json[k] = JSON.stringify(v)
            else data[k] = v
        }
        return { data, json }
    }

    function unpackPrefs(remote) {
        const all = { ...(remote && typeof remote.data === 'object' && remote.data) }
        for (const [k, text] of Object.entries((remote && remote.json) || {})) {
            try { all[k] = JSON.parse(text) } catch { }
        }
        return all
    }

    async function syncPrefs() {
        if (!fb || !user) return false
        const { doc, getDoc, setDoc } = fb.fsMod
        const ref = doc(fb.db, 'users', user.uid, 'sync', 'prefs')
        const snap = await getDoc(ref)
        const remote = snap.exists() ? snap.data() : null
        const remoteData = unpackPrefs(remote)
        const remoteTs = (remote && typeof remote.ts === 'object' && remote.ts) || {}

        const { data: localData, ts: localTs } = collectLocalPrefs()
        // Without permission on this device, the chat here is not sent and a chat in the cloud is not fetched.
        // The cloud copy from the family's other devices is left as it is, unless they asked to delete it.
        const chatOn = chatSyncOn()
        const dropChat = !chatOn && localStorage.getItem(META_CHAT_DROP) === user.uid
        const cloudChat = chatOn ? undefined : remoteData['buddy-chat']
        if (!chatOn) {
            delete localData['buddy-chat']
            delete remoteData['buddy-chat']
        }
        // A chat saved under one account never moves into another account that signs in on this device.
        const chat = localData['buddy-chat']
        const storedChat = JSON.stringify(chat)
        if (chat) localData['buddy-chat'] = chat.owner && chat.owner !== user.uid ? { items: [], owner: user.uid } : { ...chat, owner: user.uid }
        const allKeys = new Set([...Object.keys(localData), ...Object.keys(remoteData)])
        const mergedData = {}
        const mergedTs = {}
        let localChanged = false
        let remoteChanged = !snap.exists() || (dropChat && !!cloudChat)

        for (const k of allKeys) {
            if (!shouldSyncKey(k)) continue
            const lVal = localData[k], rVal = remoteData[k]
            const lT = Number(localTs[k]) || 0, rT = Number(remoteTs[k]) || 0
            const { val, ts } = mergeKey(k, lVal, rVal, lT, rT)
            mergedData[k] = val
            mergedTs[k] = ts
            if (JSON.stringify(val) !== (k === 'buddy-chat' ? storedChat : JSON.stringify(lVal))) localChanged = true
            if (JSON.stringify(val) !== JSON.stringify(rVal)) remoteChanged = true
        }

        if (localChanged) {
            for (const [k, v] of Object.entries(mergedData)) {
                try { localStorage.setItem('sp-' + k, JSON.stringify(v)) } catch { }
            }
        }
        writeTimestamps(mergedTs)

        if (remoteChanged) {
            await setDoc(ref, {
                ...packPrefs(cloudChat && !dropChat ? { ...mergedData, 'buddy-chat': cloudChat } : mergedData),
                ts: mergedTs,
                updatedAt: Date.now()
            })
        }
        if (dropChat) localStorage.removeItem(META_CHAT_DROP)
        return localChanged
    }

    async function syncQuizzes() {
        if (!fb || !user || typeof ShikshapatriDB === 'undefined') return false
        const { doc, getDoc, setDoc } = fb.fsMod
        const ref = doc(fb.db, 'users', user.uid, 'sync', 'quizzes')
        const snap = await getDoc(ref)
        const remote = snap.exists() ? snap.data() : null

        const localChanged = remote ? await ShikshapatriDB.mergeQuizData(remote) : false
        const merged = await ShikshapatriDB.exportQuizData()

        const rSessions = Array.isArray(remote?.sessions) ? remote.sessions.length : 0
        const rResponses = Array.isArray(remote?.responses) ? remote.responses.length : 0
        const remoteChanged = !snap.exists() || merged.sessions.length !== rSessions || merged.responses.length !== rResponses

        if (remoteChanged) {
            await setDoc(ref, {
                sessions: merged.sessions,
                responses: merged.responses,
                updatedAt: Date.now()
            })
        }
        return localChanged
    }

    function combineScope(a, b) {
        if (!a) return b
        if (!b || a === b) return a
        return 'all'
    }

    async function syncAll({ manual = false, scope = 'all' } = {}) {
        if (!user) return
        if (!navigator.onLine) {
            status = 'offline'
            progress = 0
            stage = ''
            emit()
            return
        }
        if (syncing) {
            pendingScope = combineScope(pendingScope, scope)
            return
        }
        clearTimeout(doneTimer)
        clearTimeout(syncTimer)
        syncing = true
        status = 'syncing'
        errorMsg = ''

        const doPrefs = scope === 'all' || scope === 'prefs'
        const doQuizzes = scope === 'all' || scope === 'quizzes'
        setProgress(15, 'connect')
        try {
            const pace = manual ? (ms => wait(ms)) : (() => Promise.resolve())
            await Promise.all([ensureFirebase(), pace(180)])
            let prefsChanged = false
            let quizChanged = false

            if (doPrefs) {
                setProgress(doQuizzes ? 48 : 58, 'prefs')
                ;[prefsChanged] = await Promise.all([syncPrefs(), pace(240)])
                dirtyPrefs = false
                try { localStorage.removeItem(META_DIRTY_PREFS) } catch { }
                if (!lastSyncedAt) lastSyncedAt = Date.now()
            }

            if (doQuizzes) {
                setProgress(doPrefs ? 82 : 58, 'quizzes')
                ;[quizChanged] = await Promise.all([syncQuizzes(), pace(240)])
                dirtyQuiz = false
                try { localStorage.removeItem(META_DIRTY_QUIZ) } catch { }
            }

            lastSyncedAt = Date.now()
            try {
                localStorage.setItem(META_LAST, String(lastSyncedAt))
                if (!dirtyPrefs && !dirtyQuiz) localStorage.removeItem(META_DIRTY)
            } catch { }
            status = 'synced'
            setProgress(100, 'done')
            doneTimer = setTimeout(() => {
                if (stage === 'done') {
                    progress = 0
                    stage = ''
                    emit()
                }
            }, manual ? 1800 : 900)
            if (prefsChanged || quizChanged) {
                window.dispatchEvent(new CustomEvent('sp-sync-applied', { detail: { prefsChanged, quizChanged } }))
            }
        } catch (err) {
            console.warn('Cloud sync failed:', err)
            errorMsg = friendlyError(err)
            status = navigator.onLine ? 'error' : 'offline'
            progress = 0
            stage = ''
            emit()
        } finally {
            syncing = false
            if (pendingScope) {
                const next = pendingScope
                pendingScope = null
                syncAll({ manual: false, scope: next })
            }
        }
    }

    function dirtyScope() {
        if (dirtyPrefs && dirtyQuiz) return 'all'
        if (dirtyPrefs) return 'prefs'
        if (dirtyQuiz) return 'quizzes'
        return null
    }

    function flushDirty() {
        const scope = dirtyScope()
        if (scope && user && navigator.onLine) {
            clearTimeout(syncTimer)
            syncAll({ manual: false, scope })
        }
    }

    function scheduleSync(kind) {
        if (!user && !localStorage.getItem(META_FLAG)) return
        try { localStorage.setItem(META_DIRTY, '1') } catch { }
        if (kind === 'quiz') {
            dirtyQuiz = true
            try { localStorage.setItem(META_DIRTY_QUIZ, '1') } catch { }
        } else {
            dirtyPrefs = true
            try { localStorage.setItem(META_DIRTY_PREFS, '1') } catch { }
        }
        if (!navigator.onLine) {
            status = 'offline'
            emit()
            return
        }
        emit()
        clearTimeout(syncTimer)
        syncTimer = setTimeout(flushDirty, BG_DEBOUNCE_MS)
    }

    function noteLocalSave(key) {
        if (!shouldSyncKey(key) || (key === 'buddy-chat' && !chatSyncOn())) return
        const ts = readTimestamps()
        ts[key] = Date.now()
        writeTimestamps(ts)
        scheduleSync('prefs')
    }

    async function signIn() {
        if (!navigator.onLine) {
            errorMsg = friendlyError(null)
            status = 'offline'
            emit()
            return false
        }
        status = 'loading'
        errorMsg = ''
        emit()
        try {
            const { auth, provider, authMod } = await ensureFirebase()
            try {
                await authMod.signInWithPopup(auth, provider)
                return true
            } catch (err) {
                const code = err?.code || ''
                if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
                    sessionStorage.setItem(META_REDIRECT, '1')
                    await authMod.signInWithRedirect(auth, provider)
                    return true
                }
                throw err
            }
        } catch (err) {
            const msg = friendlyError(err)
            errorMsg = msg
            status = msg ? 'error' : 'idle'
            emit()
            return false
        }
    }

    async function signOut({ clearLocal = false } = {}) {
        clearTimeout(syncTimer)
        status = 'syncing'
        errorMsg = ''
        emit()
        try {
            // Save any pending local progress to the cloud before signing out.
            const pending = dirtyScope()
            if (user && navigator.onLine && pending) {
                await syncAll({ manual: false, scope: pending })
            }
            if (fb) {
                await fb.authMod.signOut(fb.auth)
            }
            user = null
            adminUser = false
            try {
                localStorage.removeItem(META_FLAG)
                localStorage.removeItem(META_CHAT)
                localStorage.removeItem(META_LAST)
                localStorage.removeItem(META_DIRTY)
                localStorage.removeItem(META_DIRTY_PREFS)
                localStorage.removeItem(META_DIRTY_QUIZ)
            } catch { }
            dirtyPrefs = false
            dirtyQuiz = false
            lastSyncedAt = 0

            if (clearLocal) {
                const toRemove = []
                for (let i = 0; i < localStorage.length; i++) {
                    const fullKey = localStorage.key(i)
                    if (!fullKey || !fullKey.startsWith('sp-')) continue
                    const k = fullKey.slice(3)
                    if (!KEEP_ON_CLEAR.has(k)) toRemove.push(fullKey)
                }
                for (const fullKey of toRemove) {
                    try { localStorage.removeItem(fullKey) } catch { }
                }
                if (typeof ShikshapatriDB !== 'undefined') {
                    await ShikshapatriDB.clearUserData()
                }
                window.dispatchEvent(new CustomEvent('sp-sync-applied', { detail: { cleared: true } }))
            }
            status = 'idle'
            emit()
        } catch (err) {
            errorMsg = friendlyError(err)
            status = 'error'
            emit()
        }
    }

    // Listen for local quiz saves & connectivity / visibility changes
    window.addEventListener('sp-quiz-saved', () => scheduleSync('quiz'))
    window.addEventListener('online', () => {
        if (user) syncAll({ manual: false, scope: dirtyScope() || 'all' })
        else if (localStorage.getItem(META_FLAG)) ensureFirebase().catch(() => { })
        emit()
    })
    window.addEventListener('offline', () => {
        if (user) status = 'offline'
        emit()
    })
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
            flushDirty()
        } else if (document.visibilityState === 'visible' && user && navigator.onLine) {
            const pending = dirtyScope()
            if (pending) syncAll({ manual: false, scope: pending })
            else if (Date.now() - lastSyncedAt > 120000) syncAll({ manual: false, scope: 'all' })
        }
    })
    window.addEventListener('pagehide', flushDirty)

    // Auto-restore session in the background only if user previously signed in or returned from redirect
    if ((localStorage.getItem(META_FLAG) || sessionStorage.getItem(META_REDIRECT)) && navigator.onLine) {
        setTimeout(() => { ensureFirebase().catch(() => { }) }, 300)
    }

    async function checkAdmin() {
        if (!fb || !user || !user.email) { adminUser = false; return false }
        try {
            const { doc, getDoc } = fb.fsMod
            const snap = await getDoc(doc(fb.db, 'admins', user.email))
            adminUser = snap.exists()
        } catch {
            adminUser = false
        }
        emit()
        return adminUser
    }

    function isAdmin() {
        return adminUser
    }

    // The last so many days, newest first, or the days named in a list.
    async function fetchAnalytics(days = 30) {
        if (!isAdmin()) throw new Error('Admin access required')
        const { db, fsMod } = await ensureFirebase()
        const { doc, getDoc, collection, query, where, documentId, getDocs } = fsMod
        const list = []
        const now = new Date()
        const keys = Array.isArray(days) ? days : []
        for (let i = 0; keys !== days && i < days; i++) {
            const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
            const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
            keys.push(key)
        }
        const snaps = await Promise.all(keys.map(k => getDoc(doc(db, 'analytics_daily', k)).catch(() => null)))
        if (snaps.every(s => !s)) throw new Error('Could not load analytics. Check your connection and admin access.')
        // Document names start with the day, so one query covers the whole period.
        const sorted = keys.slice().sort(), countries = {}
        try {
            const found = await getDocs(query(collection(db, 'analytics_countries'),
                where(documentId(), '>=', sorted[0] + '_'), where(documentId(), '<=', sorted.at(-1) + '_ZZ')))
            found.forEach(d => {
                const [day, code] = d.id.split('_');
                (countries[day] ??= {})[code] = Number(d.data().visitors) || 0
            })
        } catch (e) { console.warn('Could not load countries', e) }
        for (let i = 0; i < keys.length; i++) {
            const snap = snaps[i]
            const data = snap && snap.exists() ? snap.data() : {}
            list.push({
                day: keys[i],
                countries: countries[keys[i]] || {},
                visitors: Number(data.visitors) || 0,
                views: Number(data.views) || 0,
                sections: (data.sections && typeof data.sections === 'object') ? data.sections : {},
                games: (data.games && typeof data.games === 'object') ? data.games : {},
                lang: (data.lang && typeof data.lang === 'object') ? data.lang : {},
                theme: (data.theme && typeof data.theme === 'object') ? data.theme : {},
                device: (data.device && typeof data.device === 'object') ? data.device : {}
            })
        }
        return list
    }

    return {
        getState,
        isAdmin,
        fetchAnalytics,
        subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
        noteLocalSave,
        setChatSync,
        signIn,
        syncNow: () => syncAll({ manual: true, scope: 'all' }),
        signOut
    }
})()

/* Lightweight, privacy-friendly daily analytics for all users (logged in or guest).
 * Batches increments in memory and sends at most 1 Firestore REST write per 30s or on page hide. */
const AppAnalytics = (() => {
    const COMMIT_URL = 'https://firestore.googleapis.com/v1/projects/harikrishna-world/databases/(default)/documents:commit'
    const DOCS = 'projects/harikrishna-world/databases/(default)/documents/'
    const DOC_PREFIX = DOCS + 'analytics_daily/'
    const DAY_KEY = 'sp-sync-ana-day'
    const GAME_VIEWS = new Set(['shangar', 'puja', 'loks', 'gems', 'words', 'memory', 'puzzle'])
    const SECTION_MAP = {
        home: 'home', 'nitya-kram': 'nitya_kram', library: 'study', play: 'play', watch: 'watch',
        kirtans: 'kirtans', quiz: 'quiz', shikshapatri: 'shikshapatri', all: 'shikshapatri',
        topic: 'shikshapatri', read: 'shikshapatri', gita: 'gita', vach: 'vachanamrut',
        bhag: 'bhagavatam', settings: 'settings', buddy: 'buddy'
    }
    const COOLDOWN_MS = 5 * 60 * 1000
    const FLUSH_MS = 30000

    let pending = {}
    let timer = null
    const seenAt = new Map()

    // Only the real site is counted. Local copies, phones on the home network and preview links are not.
    // To leave out your own visits too, open the site once with ?track=off on that browser (?track=on undoes it).
    const OFF_KEY = 'hw-not-counted' // no sp- prefix, so clearing the device or syncing leaves it alone
    const choice = /[?&]track=(on|off)\b/.exec(location.search)?.[1]
    try {
        if (choice === 'off') localStorage.setItem(OFF_KEY, '1')
        if (choice === 'on') localStorage.removeItem(OFF_KEY)
    } catch { }
    const disabled = () => {
        if (!/^((www\.)?harikrishna\.world|harikrishna-world\.(web\.app|firebaseapp\.com))$/.test(location.hostname)) return true
        try { return localStorage.getItem(OFF_KEY) === '1' } catch { return false }
    }
    const todayKey = () => {
        const d = new Date()
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
    }
    const bump = (field, by = 1) => {
        pending[field] = (pending[field] || 0) + by
        if (!timer) timer = setTimeout(flush, FLUSH_MS)
    }

    function trackVisitor(langVal, themeVal) {
        if (disabled()) return
        const today = todayKey()
        let prev = ''
        try { prev = localStorage.getItem(DAY_KEY) || '' } catch { }
        if (prev === today) return
        try { localStorage.setItem(DAY_KEY, today) } catch { }
        bump('visitors', 1)
        bump('lang.' + (langVal ? 'gu' : 'en'), 1)
        bump('theme.' + (themeVal === 'dark' ? 'dark' : 'light'), 1)
        bump('device.' + deviceKind(), 1)
        countCountry()
    }

    // iPads call themselves Macs, but no Mac has a touch screen.
    function deviceKind() {
        const ua = navigator.userAgent || ''
        if (/iPad|Tablet/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1 || /Android/.test(ua) && !/Mobile/.test(ua)) return 'tablet'
        return /iPhone|iPod|Android|Mobile/.test(ua) ? 'phone' : 'computer'
    }

    // Only the country is counted, from the device's time zone. No location or address is asked for or sent.
    // It goes on its own, so a problem here cannot lose the other counts.
    async function countCountry() {
        try {
            const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
            const code = (await (await fetch('countries.json')).json()).zones[zone]
            if (code) send(DOCS + 'analytics_countries/' + todayKey() + '_' + code, { visitors: 1 })
        } catch { }
    }

    function trackView(view) {
        if (disabled() || !view || view === 'admin') return
        const now = Date.now()
        if (GAME_VIEWS.has(view)) {
            const key = 'games.' + view
            if ((now - (seenAt.get(key) || 0)) < COOLDOWN_MS) return
            seenAt.set(key, now)
            bump(key, 1)
            bump('views', 1)
            return
        }
        const sec = SECTION_MAP[view]
        if (!sec) return
        const key = 'sections.' + sec
        if ((now - (seenAt.get(key) || 0)) < COOLDOWN_MS) return
        seenAt.set(key, now)
        bump(key, 1)
        bump('views', 1)
    }

    function trackGame(name) {
        if (disabled() || !name) return
        const now = Date.now()
        const key = 'games.' + name
        if ((now - (seenAt.get(key) || 0)) < COOLDOWN_MS) return
        seenAt.set(key, now)
        bump(key, 1)
    }

    function flush() {
        clearTimeout(timer)
        timer = null
        const entries = Object.entries(pending)
        if (!entries.length || !navigator.onLine || disabled()) return
        pending = {}
        send(DOC_PREFIX + todayKey(), Object.fromEntries(entries))
    }

    function send(name, counts) {
        const fieldTransforms = Object.entries(counts).map(([fieldPath, count]) => ({
            fieldPath,
            increment: { integerValue: String(count) }
        }))
        const body = JSON.stringify({
            writes: [{
                transform: {
                    document: name,
                    fieldTransforms
                }
            }]
        })
        fetch(COMMIT_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body,
            keepalive: true
        }).catch(() => { })
    }

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flush()
    })
    window.addEventListener('pagehide', flush)

    return { trackVisitor, trackView, trackGame, flush, disabled, deviceKind }
})()
