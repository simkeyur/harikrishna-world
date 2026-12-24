/* Saves games and books for offline use. sw.js keeps the app itself on the device and lists the rest in packs.
 * A pack is saved when its game or book is opened, or all of them from Settings. */
const OfflinePacks = (() => {
    const PACKS = {
        shikshapatri: ['scenes', 'puzzle'], all: ['scenes', 'puzzle'], topic: ['scenes', 'puzzle'], read: ['scenes', 'puzzle'],
        gita: ['gita'], vach: ['vach'], bhag: ['bhag'], kirtans: ['kirtans'], puzzle: ['puzzle'], gems: ['gems'],
        shangar: ['seva', 'aarti'], puja: ['puja', 'murti'], loks: ['loks', 'aarti', 'murti']
    }
    const WAIT = 4000 // the page the child is looking at loads first
    const saved = new Set()
    let queue = Promise.resolve()
    let state = { phase: 'checking', kb: 0, pct: 0 } // checking | ready | saving | done | error

    const timeout = (promise, ms) => Promise.race([promise, new Promise((_, no) => setTimeout(() => no(new Error('Offline worker is not ready')), ms))])

    async function worker(ms) {
        const sw = navigator.serviceWorker
        if (!sw) throw new Error('Offline saving is not supported')
        if (!sw.controller) await timeout(new Promise(ok => sw.addEventListener('controllerchange', ok, { once: true })), ms)
        return sw.controller
    }

    // Files not saved yet. No list of packs means all of them.
    async function missing(packs, ms = 60000) {
        const target = await worker(ms), channel = new MessageChannel()
        const answer = new Promise(ok => { channel.port1.onmessage = e => ok(e.data.missing) })
        target.postMessage({ type: 'offline-missing', packs }, [channel.port2])
        return timeout(answer, 10000)
    }

    // The worker stores each file as it passes through. One missed file does not stop the others.
    async function download(list, onFile) {
        const rest = list.slice()
        await Promise.all(Array.from({ length: 4 }, async () => {
            for (let file; (file = rest.shift());) {
                try { await (await fetch(file.path, { cache: 'no-cache', priority: 'low' })).arrayBuffer() } catch { }
                onFile?.(file)
            }
        }))
    }

    function opened(view) {
        const packs = PACKS[view]
        if (!packs || saved.has(view) || navigator.connection?.saveData) return
        saved.add(view)
        setTimeout(() => {
            queue = queue.then(async () => {
                await download(await missing(packs))
                if ((await missing(packs)).length) saved.delete(view)
            }).catch(() => saved.delete(view))
        }, WAIT)
    }

    function set(next) {
        state = { ...state, ...next }
        draw()
    }

    async function check() {
        if (state.phase === 'saving') return
        try {
            const list = await missing()
            if (state.phase !== 'saving') set(list.length ? { phase: 'ready', kb: list.reduce((sum, f) => sum + f.kb, 0) } : { phase: 'done' })
        } catch { if (state.phase !== 'saving') set({ phase: 'error' }) }
    }

    async function saveAll() {
        if (state.phase === 'saving') return
        set({ phase: 'saving', pct: 0 })
        try {
            const list = await missing(), total = list.reduce((sum, f) => sum + f.kb, 0) || 1
            let done = 0
            await download(list, f => {
                done += f.kb
                set({ pct: Math.floor(done / total * 100) })
            })
            const left = await missing()
            set(left.length ? { phase: 'error', kb: left.reduce((sum, f) => sum + f.kb, 0) } : { phase: 'done' })
        } catch { set({ phase: 'error' }) }
    }

    const mb = () => n(Math.max(1, Math.round(state.kb / 1024)))

    function body() {
        const { phase, pct } = state
        const button = label => '<button type="button" class="minor" id="offline-save">' + svg('<path d="M12 3v12m-5-5 5 5 5-5M3 15v6h18v-6"/>') + ' ' + label + '</button>'
        if (phase === 'done') return '<p role="status">' + t('Saved. All games and picture books are ready without internet.', 'સચવાઈ ગયું. બધી રમતો અને ચિત્ર પુસ્તકો ઇન્ટરનેટ વગર તૈયાર છે.') + '</p>'
        if (phase === 'checking') return '<p role="status">' + t('Checking what is saved…', 'શું સચવાયું છે તે તપાસીએ છીએ…') + '</p>'
        if (phase === 'saving') return '<div class="sync-progress show"><div class="sync-progress-head"><span>' + t('Saving… keep the app open', 'સાચવીએ છીએ… એપ ખુલ્લી રાખો') + '</span><span>' + n(pct) + '%</span></div>' +
            '<div class="sync-bar" role="progressbar" aria-label="' + t('Saving for offline', 'ઑફલાઇન માટે સાચવીએ છીએ') + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><div class="sync-bar-fill" style="width:' + pct + '%"></div></div></div>'
        if (phase === 'error') return '<p role="alert">' + t('Some files could not be saved. Check your connection and free space, then try again.', 'કેટલીક ફાઇલો સાચવી શકાઈ નથી. કનેક્શન અને ખાલી જગ્યા તપાસીને ફરી પ્રયાસ કરો.') + '</p>' + button(t('Try again', 'ફરી પ્રયાસ કરો'))
        return button(t('Download everything', 'બધું ડાઉનલોડ કરો') + ' (' + mb() + ' MB)')
    }

    const card = () => 'serviceWorker' in navigator ? '<div class="set-card"><h3>' + t('Use without internet', 'ઇન્ટરનેટ વગર વાપરો') + '</h3><p>' +
        t('Games and books are saved when you open them. You can also save them all now. Each Vachanamrut, Bhagvatam chapter and saint’s kirtans are saved when you read them.',
            'રમતો અને પુસ્તકો ખોલો ત્યારે સચવાય છે. તમે બધું હમણાં પણ સાચવી શકો છો. દરેક વચનામૃત, ભાગવતનો અધ્યાય અને સંતોનાં કીર્તન વાંચો ત્યારે સચવાય છે.') +
        '</p><div id="offline-status">' + body() + '</div></div>' : ''

    function draw() {
        const box = document.querySelector('#offline-status')
        if (!box) return
        box.innerHTML = body()
        const button = box.querySelector('#offline-save')
        if (button) button.onclick = saveAll
    }

    function mount() {
        draw()
        check()
    }

    return { opened, card, mount, saveAll, missing }
})()
