const $ = s => document.querySelector(s), get = (k, d) => { try { return JSON.parse(localStorage.getItem('sp-' + k)) ?? d } catch { return d } }, save = (k, v) => { try { localStorage.setItem('sp-' + k, JSON.stringify(v)) } catch { } if (typeof CloudSync !== 'undefined') CloudSync.noteLocalSave(k) }
let lang = get('lang', 0), last = get('last', 1), topics = [], data = [], quizzes = [], vachQuizzes = [], backRoute = '', activeQuiz = null
let bookOpening = false, bookReady = false, bookFailed = false
const t = (a, b) => lang ? b : a, n = i => lang ? String(i).replace(/\d/g, x => '૦૧૨૩૪૫૬૭૮૯'[x]) : i
const art = i => '<div aria-hidden="true" class="art" style="--x:' + i % 3 * 50 + '%;--y:' + Math.floor(i / 3) * 50 + '%"></div>'
const svg = p => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' + p + '</svg>'
const book = svg('<path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15"/>'), home = svg('<path d="M3 10l9-8 9 8v11h-6v-7H9v7H3z"/>'), star = svg('<path fill="#ffcd43" stroke="#da8a10" d="M12 2l3.1 6.2 7 1-5 5 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5-5 7-1z"/>'), prevIcon = svg('<path d="M15 18l-6-6 6-6"/>'), nextIcon = svg('<path d="M9 18l6-6-6-6"/>'), quizIcon = svg('<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'), sparkIcon = svg('<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>')
const all = () => t('All Shlokas', 'બધા શ્લોક'), label = k => t('Shloka ', 'શ્લોક ') + n(k)
const topicTitle = x => lang ? x.title_gu : x.title_en
const shlokaKids = v => lang ? v.kids_gu : v.kids_en
const quizTitle = q => lang ? q.title_gu : q.title_en
const allQuizzes = () => quizzes.concat(vachQuizzes, gitaQuizzes, bhagQuizzes)
const quizList = key => key === 'bhag' ? bhagQuizzes : key === 'gita' ? gitaQuizzes : key === 'vach' ? vachQuizzes : quizzes
const quizKey = q => q.bhag ? 'bhag' : q.gita ? 'gita' : q.vach ? 'vach' : 'shikshapatri'
const quizRef = q => q.ref_en ? (lang ? q.ref_gu : q.ref_en) : label(q.shloka_id)
const quizHref = q => q.ref_href || '#read/' + q.shloka_id
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
// Thin sticky bar under the header: Back, centered page title and Home.
function setSubnav(opts) {
    let bar = $('#subnav')
    if (!bar) {
        bar = document.createElement('div')
        bar.id = 'subnav'
        $('header').after(bar)
    }
    if (!opts) { bar.hidden = true; bar.innerHTML = ''; document.body.classList.remove('has-subnav', 'has-reading-bar'); return }
    bar.hidden = false
    document.body.classList.add('has-subnav')
    document.body.classList.toggle('has-reading-bar', !!opts.reading)
    const homeLink = '<a class="subnav-home" href="#home">' + home + '<span>' + t('Home', 'હોમ') + '</span></a>'
    bar.innerHTML = '<div class="subnav-inner" role="navigation" aria-label="' + t('Page navigation', 'પાનાનું મેનુ') + '"><a class="subnav-back" href="' + opts.back + '">' + prevIcon + '<span>' + t('Back', 'પાછળ') + '</span></a>' +
        '<strong class="subnav-title" aria-current="page"></strong>' + homeLink + '</div>' +
        (opts.reading ? '<div class="subnav-reading" aria-label="' + t('Currently reading', 'હાલ વાંચી રહ્યા છો') + '"><span></span></div>' : '')
    bar.querySelector('.subnav-title').textContent = opts.title || ''
    if (opts.reading) bar.querySelector('.subnav-reading span').textContent = opts.reading
}
function themeChoice() { return get('theme', 'light') === 'dark' ? 'dark' : 'light' }
function applyTheme() {
    document.documentElement.dataset.theme = themeChoice()
    matchTopColor()
}
// The phone paints the strip behind its clock with theme-color. Match whatever is at the top of the screen now:
// each full-screen page sets its own --top in CSS, and everything else uses the header's colour.
const topStrip = document.createElement('i')
topStrip.className = 'top-strip'
topStrip.ariaHidden = 'true'
function matchTopColor() {
    const el = document.elementFromPoint(innerWidth / 2, 1) || document.documentElement
    const color = getComputedStyle(el).getPropertyValue('--top').trim(), meta = $('meta[name="theme-color"]')
    if (color && meta.content !== color) meta.content = color
    const page = el.closest('dialog.japa,.buddy-dialog,dialog.np-view,dialog.sh-darshan,dialog.sh-aarti,.np,.lok')
    if (page) { topStrip.style.background = color; if (topStrip.parentNode !== page) page.append(topStrip) }
    else topStrip.remove()
}
let topColorTimer = 0
new MutationObserver(() => { topColorTimer ||= setTimeout(() => { topColorTimer = 0; matchTopColor() }, 60) })
    .observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'data-view'] })
applyTheme()
function showInstall() {
    if (installEvent) { const e = installEvent; installEvent = null; e.prompt(); return }
    const dialog = document.createElement('dialog')
    dialog.innerHTML = '<h3>' + t('Add to Home Screen', 'હોમ સ્ક્રીન પર ઉમેરો') + '</h3><p><b>iPhone / iPad</b><br>' + t('Open this page in Safari. Tap Share, then Add to Home Screen. Turn on Open as Web App if shown and tap Add.', 'Safariમાં આ પાનું ખોલો. Share દબાવી Add to Home Screen પસંદ કરો. Open as Web App દેખાય તો ચાલુ કરો અને Add દબાવો.') + '</p><p><b>Android</b><br>' + t('Open the Chrome menu and choose Add to Home screen or Install app.', 'Chromeના મેનુમાં Add to Home screen કે Install app પસંદ કરો.') + '</p><button class="minor">' + t('Close', 'બંધ કરો') + '</button>'
    document.body.append(dialog); dialog.querySelector('button').onclick = () => dialog.close(); dialog.onclose = () => dialog.remove(); dialog.showModal()
}
function formatSyncTime(ts) {
    if (!ts) return ''
    const diff = Date.now() - ts
    if (diff < 60000) return t('just now', 'હમણાં જ')
    if (diff < 3600000) {
        const mins = Math.max(1, Math.round(diff / 60000))
        return t(mins + ' min ago', n(mins) + ' મિનિટ પહેલાં')
    }
    try {
        return new Date(ts).toLocaleString(lang ? 'gu-IN' : undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    } catch { return '' }
}
function syncStageLabel(stage) {
    if (stage === 'connect') return t('Connecting to cloud…', 'ક્લાઉડ સાથે જોડાઈ રહ્યું છે…')
    if (stage === 'prefs') return t('Syncing favorites & progress…', 'ફેવરિટ અને પ્રગતિ સિંક થઈ રહી છે…')
    if (stage === 'quizzes') return t('Syncing quiz scores…', 'ક્વિઝ સ્કોર સિંક થઈ રહ્યા છે…')
    if (stage === 'done') return t('All synced!', 'બધું સિંક થઈ ગયું!')
    return ''
}
function syncStatusText(s) {
    return s.status === 'syncing'
        ? t('Syncing…', 'સિંક થઈ રહ્યું છે…')
        : s.status === 'offline'
            ? t('Offline · Changes will sync when online', 'ઑફલાઇન · ઇન્ટરનેટ આવ્યે સિંક થશે')
            : s.lastSyncedAt
                ? t('Synced · ', 'સિંક થયું · ') + formatSyncTime(s.lastSyncedAt)
                : t('Signed in', 'સાઇન ઇન થયેલ')
}
function syncSavedListHtml(s) {
    const vastra = (get('shangar-favorites', []) || []).length
    const kirtans = (get('kirtan-favs', []) || []).length
    const gems = (get('gems-progress', { stars: [] })?.stars || []).reduce((a, b) => a + (Number(b) || 0), 0)
    const streak = get('puja-star', {})?.days || 0
    const prefsOk = !!s?.synced?.prefs
    const quizOk = !!s?.synced?.quizzes
    const tickIcon = '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 10.5l3.5 3.5 7.5-8"/></svg>'
    const crossIcon = '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5.5 5.5l9 9M14.5 5.5l-9 9"/></svg>'
    const rows = [
        ['quiz', t('Quiz scores', 'ક્વિઝ સ્કોર'), '', quizOk],
        ['vastra', t('Vastra favorites', 'વસ્ત્ર પસંદગી'), vastra ? n(vastra) : '', prefsOk],
        ['kirtan', t('Kirtan favorites', 'કીર્તન ફેવરિટ'), kirtans ? n(kirtans) : '', prefsOk],
        ['puja', t('Nitya Puja & Japa', 'નિત્ય પૂજા અને જપ'), streak ? n(streak) + ' ' + t('day streak', 'દિવસ') : '', prefsOk],
        ['games', t('Game stars & progress', 'રમત સ્ટાર અને પ્રગતિ'), gems ? n(gems) + ' ★' : '', prefsOk]
    ]
    const syncedLabel = t('Synced', 'સિંક થયેલ')
    const notSyncedLabel = t('Not synced', 'સિંક નથી')
    return '<ul class="sync-list" aria-label="' + t('Synced items', 'સિંક થયેલ વિગતો') + '">' +
        rows.map(([key, label, detail, ok]) =>
            '<li class="sync-item" data-sync-row="' + key + '">' +
            '<span class="sync-item-name">' + esc(label) + (detail ? ' <small>' + esc(detail) + '</small>' : '') + '</span>' +
            '<span class="sync-mark ' + (ok ? 'ok' : 'no') + '" aria-label="' + (ok ? syncedLabel : notSyncedLabel) + '" title="' + (ok ? syncedLabel : notSyncedLabel) + '">' + (ok ? tickIcon : crossIcon) + '</span>' +
            '</li>'
        ).join('') + '</ul>'
}
function syncCardHtml() {
    if (typeof CloudSync === 'undefined') return ''
    const s = CloudSync.getState()
    const googleSvg = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.5c-.2 1.3-1 2.4-2.1 3.1v2.6h3.4c2-1.8 3-4.5 3-7.6z"/><path fill="#34A853" d="M12 22c2.8 0 5.1-.9 6.8-2.5l-3.4-2.6c-.9.6-2.1 1-3.4 1-2.6 0-4.9-1.8-5.7-4.2H2.8v2.7C4.5 19.8 8 22 12 22z"/><path fill="#FBBC05" d="M6.3 13.7c-.2-.6-.3-1.1-.3-1.7s.1-1.1.3-1.7V7.6H2.8C2.1 9 1.7 10.4 1.7 12s.4 3 1.1 4.4l3.5-2.7z"/><path fill="#EA4335" d="M12 6.1c1.5 0 2.9.5 3.9 1.5l2.9-2.9C17.1 3.1 14.8 2 12 2 8 2 4.5 4.2 2.8 7.6l3.5 2.7C7.1 7.9 9.4 6.1 12 6.1z"/></svg>'
    const syncSvg = svg('<path d="M21 12a9 9 0 0 1-15.4 6.4L3 16m0 5v-5h5M3 12a9 9 0 0 1 15.4-6.4L21 8m0-5v5h-5"/>')
    const errHtml = s.error ? '<p class="sync-error" role="alert">' + esc(s.error) + '</p>' : ''
    const savedHtml = syncSavedListHtml(s)
    if (!s.user) {
        const busy = s.status === 'loading'
        return '<div class="set-card sync-card" id="sync-card" data-uid=""><h3>' + t('Sign in & Sync', 'સાઇન ઇન અને સિંક') + '</h3>' +
            '<p>' + t('Sign in with Google to back up your progress and switch devices without losing anything.', 'તમારી પ્રગતિ સાચવવા અને બીજા ઉપકરણ પર ચાલુ રાખવા Googleથી સાઇન ઇન કરો.') + '</p>' +
            savedHtml +
            errHtml +
            '<button type="button" class="sync-google-btn" id="sync-signin"' + (busy ? ' disabled' : '') + '>' + googleSvg + '<span>' +
            (busy ? t('Signing in…', 'સાઇન ઇન થઈ રહ્યું છે…') : t('Sign in with Google', 'Googleથી સાઇન ઇન કરો')) + '</span></button></div>'
    }
    const initial = esc((s.user.name || s.user.email || 'U').charAt(0).toUpperCase())
    const avatar = s.user.photo
        ? '<img class="sync-avatar" src="' + esc(s.user.photo) + '" alt="" referrerpolicy="no-referrer">'
        : '<span class="sync-avatar sync-avatar-fallback" aria-hidden="true">' + initial + '</span>'
    const showBar = s.status === 'syncing' || s.stage === 'done'
    const pct = Math.max(0, Math.min(100, s.progress || 0))
    const barHtml = '<div class="sync-progress' + (showBar ? ' show' : '') + (s.stage === 'done' ? ' done' : '') + '">' +
        '<div class="sync-progress-head"><span class="sync-stage">' + esc(syncStageLabel(s.stage)) + '</span><span class="sync-pct">' + n(pct) + '%</span></div>' +
        '<div class="sync-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '">' +
        '<div class="sync-bar-fill" style="width:' + pct + '%"></div></div></div>'
    return '<div class="set-card sync-card" id="sync-card" data-uid="' + esc(s.user.uid) + '">' +
        '<div class="sync-head"><h3>' + t('Sign in & Sync', 'સાઇન ઇન અને સિંક') + '</h3>' +
        '<div class="sync-actions">' +
        '<button type="button" class="minor" id="sync-now"' + (s.status === 'syncing' ? ' disabled' : '') + '>' + syncSvg + '<span>' + t('Sync', 'સિંક') + '</span></button>' +
        '<button type="button" class="minor" id="sync-signout"' + (s.status === 'syncing' ? ' disabled' : '') + '>' + t('Sign out', 'સાઇન આઉટ') + '</button>' +
        '</div></div>' +
        '<div class="sync-user">' + avatar + '<div class="sync-meta"><strong>' + esc(s.user.name || t('Signed-in account', 'સાઇન ઇન એકાઉન્ટ')) + '</strong><span>' + esc(s.user.email) + '</span></div></div>' +
        '<p class="sync-status">' + esc(syncStatusText(s)) + '</p>' +
        barHtml +
        savedHtml +
        errHtml +
        '</div>'
}
function updateSyncCardInPlace(card, s) {
    const uid = s.user ? s.user.uid : ''
    if (!uid || card.dataset.uid !== uid || s.error || card.querySelector('.sync-error')) {
        card.outerHTML = syncCardHtml()
        bindSyncCard()
        return
    }
    const statusEl = card.querySelector('.sync-status')
    if (statusEl) statusEl.textContent = syncStatusText(s)
    const prog = card.querySelector('.sync-progress')
    if (prog) {
        const showBar = s.status === 'syncing' || s.stage === 'done'
        const pct = Math.max(0, Math.min(100, s.progress || 0))
        prog.classList.toggle('show', showBar)
        prog.classList.toggle('done', s.stage === 'done')
        const stageEl = prog.querySelector('.sync-stage')
        const pctEl = prog.querySelector('.sync-pct')
        const barEl = prog.querySelector('.sync-bar')
        const fillEl = prog.querySelector('.sync-bar-fill')
        if (stageEl) stageEl.textContent = syncStageLabel(s.stage)
        if (pctEl) pctEl.textContent = n(pct) + '%'
        if (barEl) barEl.setAttribute('aria-valuenow', String(pct))
        if (fillEl) fillEl.style.width = pct + '%'
    }
    const listEl = card.querySelector('.sync-list')
    if (listEl) listEl.outerHTML = syncSavedListHtml(s)
    const busy = s.status === 'syncing'
    const nowBtn = card.querySelector('#sync-now')
    const outBtn = card.querySelector('#sync-signout')
    if (nowBtn) nowBtn.disabled = busy
    if (outBtn) outBtn.disabled = busy
}
function showSignOutDialog() {
    const dialog = document.createElement('dialog')
    dialog.className = 'sync-dialog'
    dialog.innerHTML = '<h3>' + t('Sign out?', 'સાઇન આઉટ કરવું છે?') + '</h3>' +
        '<p>' + t('Your latest progress will be saved to your Google account first. What would you like to do with the progress stored on this device?', 'તમારી તાજેતરની પ્રગતિ પહેલા તમારા Google એકાઉન્ટમાં સાચવવામાં આવશે. આ ઉપકરણ પરની પ્રગતિનું શું કરવું?') + '</p>' +
        '<div class="sync-dialog-actions">' +
        '<button type="button" class="minor" id="so-keep">' + t('Save & keep on this device', 'સાચવો અને આ ઉપકરણ પર રાખો') + '</button>' +
        '<button type="button" class="minor sync-danger" id="so-clear">' + t('Save & clear this device', 'સાચવો અને આ ઉપકરણ પરથી ભૂંસો') + '</button>' +
        '<button type="button" class="minor" id="so-cancel">' + t('Cancel', 'રદ કરો') + '</button>' +
        '</div>'
    document.body.append(dialog)
    const close = () => dialog.close()
    dialog.querySelector('#so-keep').onclick = () => { close(); CloudSync.signOut({ clearLocal: false }) }
    dialog.querySelector('#so-clear').onclick = () => { close(); CloudSync.signOut({ clearLocal: true }) }
    dialog.querySelector('#so-cancel').onclick = close
    dialog.onclose = () => dialog.remove()
    dialog.showModal()
}
// The app's own "are you sure?" box. It opens above any other dialog, such as the chat.
function confirmDialog({ title, text, action, onConfirm }) {
    const dialog = document.createElement('dialog')
    dialog.className = 'sync-dialog confirm-dialog'
    dialog.setAttribute('aria-labelledby', 'confirm-title')
    dialog.innerHTML = '<h3 id="confirm-title">' + esc(title) + '</h3><p>' + esc(text) + '</p>' +
        '<div class="sync-dialog-actions">' +
        '<button type="button" class="minor" id="confirm-cancel" autofocus>' + t('Cancel', 'રદ કરો') + '</button>' +
        '<button type="button" class="minor sync-danger" id="confirm-ok">' + esc(action) + '</button></div>'
    document.body.append(dialog)
    const close = () => { dialog.close(); dialog.remove() }
    dialog.querySelector('#confirm-cancel').onclick = close
    dialog.querySelector('#confirm-ok').onclick = () => { close(); onConfirm() }
    dialog.onclick = e => { if (e.target === dialog) close() }
    dialog.onclose = () => dialog.remove()
    dialog.showModal()
}
function bindSyncCard() {
    if ($('#sync-signin')) $('#sync-signin').onclick = () => CloudSync.signIn()
    if ($('#sync-now')) $('#sync-now').onclick = () => CloudSync.syncNow()
    if ($('#sync-signout')) $('#sync-signout').onclick = showSignOutDialog
    bindChatCard()
}
// Explains the chat before anything can leave the device. Cloud memory is off until someone turns it on here.
function chatCardHtml() {
    const s = typeof CloudSync === 'undefined' ? {} : CloudSync.getState()
    const cloud = !s.user
        ? '<p class="chat-cloud-note">' + t('Want your chat on another device too? Sign in above first, then you can choose to turn on cloud memory here.', 'બીજા ઉપકરણ પર પણ ચેટ જોઈએ છે? પહેલા ઉપર સાઇન ઇન કરો, પછી અહીં ક્લાઉડ મેમરી ચાલુ કરવાનું પસંદ કરી શકશો.') + '</p>'
        : s.chatSync
            ? '<p class="chat-cloud-note"><b>' + t('Cloud memory is on for this device.', 'આ ઉપકરણ માટે ક્લાઉડ મેમરી ચાલુ છે.') + '</b> ' + t('Your last 30 questions are saved in the cloud with your sign-in account, and anyone using that account can read them.', 'તમારા છેલ્લા ૩૦ પ્રશ્નો તમારા સાઇન-ઇન એકાઉન્ટ સાથે ક્લાઉડમાં સચવાય છે, અને એ એકાઉન્ટ વાપરનાર કોઈ પણ તે વાંચી શકે છે.') + '</p>' +
              '<button type="button" class="minor" id="chat-sync-off">' + t('Turn off & delete cloud copy', 'બંધ કરો અને ક્લાઉડ નકલ ભૂંસો') + '</button>'
            : '<p class="chat-cloud-note"><b>' + t('Cloud memory is off.', 'ક્લાઉડ મેમરી બંધ છે.') + '</b> ' + t('If you turn it on, your last 30 questions are saved in the cloud with your sign-in account, so your other devices can show them. Anyone using that account can read them. Children, please ask a parent first.', 'ચાલુ કરશો તો તમારા છેલ્લા ૩૦ પ્રશ્નો તમારા સાઇન-ઇન એકાઉન્ટ સાથે ક્લાઉડમાં સચવાશે, જેથી બીજા ઉપકરણો પર દેખાય. એ એકાઉન્ટ વાપરનાર કોઈ પણ તે વાંચી શકે છે. બાળકો, પહેલા માતા-પિતાને પૂછો.') + '</p>' +
              '<button type="button" class="minor" id="chat-sync-on">' + t('Sync chat memory to cloud', 'ચેટ મેમરી ક્લાઉડમાં સિંક કરો') + '</button>'
    return '<div class="set-card" id="chat-card" data-state="' + esc((s.user?.uid || '') + (s.chatSync ? ':on' : '')) + '"><h3>' + t('About the AI chat', 'AI ચેટ વિશે') + '</h3>' +
        '<p>' + t('Saarthi AI is an offline chat that runs completely on your device. It does not make up answers: it finds them in the Bhagavad Gita, the Shikshapatri and the Vachanamrut in this app. Your questions are not collected, and your chat stays on this device unless you choose cloud memory below. When online, it may download a search helper, but your questions are not sent with it.', 'સારથિ AI એક ઑફલાઇન ચેટ છે, જે સંપૂર્ણપણે તમારા ઉપકરણ પર ચાલે છે. તે જાતે જવાબ બનાવતી નથી: આ એપની ભગવદ્ ગીતા, શિક્ષાપત્રી અને વચનામૃતમાંથી શોધે છે. તમારા પ્રશ્નો એકત્ર કરાતા નથી, અને તમે નીચે ક્લાઉડ મેમરી પસંદ ન કરો ત્યાં સુધી ચેટ આ ઉપકરણ પર જ રહે છે. ઑનલાઇન હો ત્યારે તે શોધ માટેનું સાધન ડાઉનલોડ કરી શકે છે, પણ તમારા પ્રશ્નો તેની સાથે મોકલાતા નથી.') + '</p>' +
        cloud + '</div>'
}
function bindChatCard() {
    if ($('#chat-sync-on')) $('#chat-sync-on').onclick = () => CloudSync.setChatSync(true)
    if ($('#chat-sync-off')) $('#chat-sync-off').onclick = () => confirmDialog({
        title: t('Turn off cloud memory?', 'ક્લાઉડ મેમરી બંધ કરવી છે?'),
        text: t('The cloud copy will be deleted. The chat on this device stays. If another device still has cloud memory on, it will keep saving its own chat.', 'ક્લાઉડ નકલ ભૂંસાઈ જશે. આ ઉપકરણ પરની ચેટ રહેશે. બીજા ઉપકરણ પર ક્લાઉડ મેમરી ચાલુ હશે તો તે પોતાની ચેટ સાચવતું રહેશે.'),
        action: t('Turn off & delete', 'બંધ કરો અને ભૂંસો'),
        onConfirm: () => CloudSync.setChatSync(false)
    })
}
function updateChatCard() {
    const card = $('#chat-card')
    if (!card) return
    const fresh = chatCardHtml()
    if (fresh.includes('data-state="' + esc(card.dataset.state) + '"')) return
    card.outerHTML = fresh
    bindChatCard()
}
function adminCardHtml() {
    if (typeof CloudSync === 'undefined' || !CloudSync.isAdmin()) return ''
    const chartIcon = svg('<path d="M4 19V5M4 19h16M8 15v-4M13 15V8M18 15v-6"/>')
    return '<div class="set-card adm-entry" id="admin-card"><h3>Admin Dashboard</h3>' +
        '<p>View daily visitors, most played games, popular sections, and language/theme trends across all users.</p>' +
        '<a class="minor" href="#admin">' + chartIcon + '<span>Open Dashboard</span></a></div>'
}
function settingsPage() {
    const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone
    const choice = (name, value, current, label) => '<button type="button" class="seg' + (value === current ? ' on' : '') + '" aria-pressed="' + (value === current) + '" data-' + name + '="' + value + '">' + label + '</button>'
    return '<section class="settings"><h2>' + t('Settings', 'સેટિંગ્સ') + '</h2>' +
        '<div class="set-row">' +
        '<div class="set-card set-compact"><h3>' + t('Language', 'ભાષા') + '</h3><div class="segs">' + choice('lang', '0', String(lang), 'English') + choice('lang', '1', String(lang), 'ગુજરાતી') + '</div></div>' +
        '<div class="set-card set-compact"><h3>' + t('Appearance', 'દેખાવ') + '</h3><div class="segs">' + choice('theme', 'light', themeChoice(), t('Light', 'લાઇટ')) + choice('theme', 'dark', themeChoice(), t('Dark', 'ડાર્ક')) + '</div></div>' +
        '</div>' +
        syncCardHtml() +
        adminCardHtml() +
        chatCardHtml() +
        (installed ? '' : '<div class="set-card"><h3>' + t('Install the app', 'એપ ઇન્સ્ટોલ કરો') + '</h3><p>' + t('Add Harikrishna World to your home screen to use it like an app, even offline.', 'હરિકૃષ્ણ વર્લ્ડને હોમ સ્ક્રીન પર ઉમેરો, જેથી એપની જેમ ઑફલાઇન પણ વાપરી શકાય.') + '</p><button type="button" class="minor" id="install">' + svg('<path d="M12 3v12m-5-5 5 5 5-5M3 15v6h18v-6"/>') + ' ' + t('Add to Home Screen', 'હોમ સ્ક્રીન પર ઉમેરો') + '</button></div>') +
        '<div class="set-card set-about"><h3>' + t('About', 'વિશે') + '</h3>' +
        '<p class="about-makers">' + t('From the makers of ', '') +
        '<a href="https://vachanamrut.in" target="_blank" rel="noopener">vachanamrut.in</a>' +
        t(' &amp; ', ' અને ') +
        '<a href="https://gitagyan.in" target="_blank" rel="noopener">gitagyan.in</a>' +
        t('', ' ના સર્જકો તરફથી') + '</p>' +
        '<div class="about-feedback"><p>' + t('Have suggestions or feedback? Write to us anytime:', 'કોઈ સૂચન કે પ્રતિભાવ છે? અમને અહીં લખો:') + '</p>' +
        '<a class="minor about-mail" href="mailto:vachanamrutquotes@gmail.com?subject=Harikrishna%20World%20Feedback">' +
        svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>') +
        '<span>vachanamrutquotes@gmail.com</span></a></div></div></section>'
}
function shuffle(arr) {
    const a = arr.slice()
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] }
    return a
}
function renderStars(count, max = 3) {
    return '<span class="quiz-stars" aria-label="' + count + ' / ' + max + ' stars">' + Array.from({ length: max }, (_, i) => '<span class="' + (i < count ? 'on' : 'off') + '">' + star + '</span>').join('') + '</span>'
}
let visitTracked = false
function trackHomeVisit() {
    if (visitTracked || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return
    try {
        if (sessionStorage.getItem('sp-visited')) { visitTracked = true; return }
        sessionStorage.setItem('sp-visited', '1')
    } catch { }
    visitTracked = true
    fetch('https://simkeyurapp.web.app/collect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            siteId: 'harikrishna-world',
            path: location.pathname,
            referrer: document.referrer
        }),
        keepalive: true
    }).catch(() => { })
}

const sunrise = svg('<path d="M2 17h20M6 21h12M6 17a6 6 0 0 1 12 0M12 3v3M4.2 6.2l2.1 2.1m13.5-2.1-2.1 2.1M2 12l1.6.5M22 12l-1.6.5"/>')
const mediaIcon = svg('<rect x="2" y="4" width="20" height="16" rx="4"/><path d="M10 9l5 3-5 3z"/>')
const kramTitle = () => t('Niyam', 'નિયમ')
const gearIcon = svg('<path d="M10 2h4l.5 2.6 1.5.6 2.2-1.5 2.1 2.1L18.8 8l.6 1.5L22 10v4l-2.6.5-.6 1.5 1.5 2.2-2.1 2.1-2.2-1.5-1.5.6L14 22h-4l-.5-2.6-1.5-.6-2.2 1.5-2.1-2.1L5.2 16l-.6-1.5L2 14v-4l2.6-.5.6-1.5-1.5-2.2 2.1-2.1L8 5.2l1.5-.6Z"/><circle cx="12" cy="12" r="3.3"/>')
const gamepadIcon = svg('<path d="M7 6h10c2 0 3 2 4 6l1 5c0 3-3 3-6-1H8c-3 4-6 4-6 1l1-5c1-4 2-6 4-6Z"/><path d="M6 11h4m-2-2v4m7-1h.1M18 10h.1"/>')
const playTitle = () => t('Play', 'રમીએ')

function worldPage() {
    const actions = [
        ['#nitya-kram', 'play', sunrise, kramTitle()],
        ['#read', 'read', book, t('Study', 'અભ્યાસ')],
        ['#play', 'watch', gamepadIcon, playTitle()]
    ]
    return `
 <section class="world-hero">
  <img src="story.webp" srcset="story-small.webp 828w, story.webp 1536w" sizes="(max-width:765px) 66vw, 62vw" width="1536" height="1024" fetchpriority="high" alt="${t('Bhagwan Swaminarayan teaching two children under a tree', 'વૃક્ષ નીચે બે બાળકોને સમજાવતા ભગવાન સ્વામિનારાયણ')}">
  <div class="world-intro">
   <h1>${t('Jay <span>Swaminarayan!</span>', 'જય <span>સ્વામિનારાયણ!</span>')}</h1>
   <p>${t('Hello, little bhakta! What shall we do today?', 'નાના ભક્તો, આજે શું કરીશું?')}</p>
   <div class="world-actions">${actions.map(([href, kind, icon, name]) =>
        `<a class="kid-btn kid-${kind}" href="${href}">${icon}<span>${name}</span></a>`).join('')}</div>
  </div>
 </section>
 ${homeRow('nitya-kram', kramTitle(), sunrise, t('All niyam', 'બધા નિયમ'), gameCards(true, 'nitya-kram'))}
 ${homeRow('play', t('Let’s Play!', 'ચાલો રમીએ!'), sparkIcon, t('All games', 'બધી રમતો'), gameCards(true))}
 ${homeRow('read', t('Study', 'અભ્યાસ'), sparkIcon, t('Books & Kirtans', 'પુસ્તકો અને કીર્તન'), studyBooks().map(([key, icon]) =>
        `<a href="#${key}"><img class="art study-icon" loading="lazy" src="${icon}" width="320" height="320" alt=""><div><h3>${quizBook(key)}</h3></div></a>`).join('') +
        `<a href="#kirtans" class="home-kirtan-card"><img class="art study-icon" loading="lazy" src="study/kirtans.webp" width="320" height="320" alt=""><div><h3>${t('Kirtans', 'કીર્તન')}</h3></div></a>`)}
 ${videoRow(playlists[0], true)}`
}

// One swipeable row of cards on the home page.
function homeRow(route, title, icon, more, cards) {
    return `<section class="world-section games" aria-labelledby="home-${route}">
  <div class="video-heading">
   <div><h2 id="home-${route}" ${route === 'nitya-kram' ? 'class="kram-title"' : ''}>${title}${icon}</h2>
   <a href="#${route}">${more} →</a></div>
   ${stripControls()}
  </div>
  <div class="world-apps game-cards game-strip">${cards}</div>
 </section>`
}

const studyBooks = () => [
    ['shikshapatri', 'study/shikshapatri.webp', t('212 illustrated shlokas', 'ચિત્રો સાથે ૨૧૨ શ્લોકો')],
    ['gita', 'study/geeta.webp', t('18 chapters · 700 shlokas', '૧૮ અધ્યાય · ૭૦૦ શ્લોકો')],
    ['vach', 'study/vachanamrut.webp', t('Maharaj’s teachings in simple words', 'મહારાજનો ઉપદેશ સરળ શબ્દોમાં')],
    ['bhag', 'bhag/img/bal-krishna.webp', t('Leela of Lord Krishna', 'શ્રીકૃષ્ણની લીલાઓ')]
]

function activityPage(reading) {
    if (!reading) return `<section class="world-section"><h2>${t('Play', 'રમીએ')}${sparkIcon}</h2>
        <div class="world-apps game-cards">${gameCards()}</div></section>`
    return `<section class="world-section"><h2>${t('Study', 'અભ્યાસ')}${sparkIcon}</h2>
 <div class="world-apps study-books">${studyBooks().map(([key, icon, desc]) => {
        const title = quizBook(key)
        const practice =
            `<a href="${quizPath(key)}" aria-label="${title} · ${t('Quiz', 'ક્વિઝ')}">${quizIcon}${t('Quiz', 'ક્વિઝ')}</a>`
        return `<article><img class="art study-icon" src="${icon}" width="320" height="320" alt=""><div><h3><a href="#${key}">${title}</a></h3><p>${desc}</p>
            <div class="study-actions"><a href="#${key}" aria-label="${title} · ${t('Read', 'વાંચીએ')}">${book}${t('Read', 'વાંચીએ')}</a>${practice}</div>
        </div></article>`
    }).join('')}</div></section>`
}

function stripControls() {
    return `<div class="video-controls">
    <button aria-label="${t('Scroll left', 'ડાબે ખસેડો')}">${prevIcon}</button>
    <button aria-label="${t('Scroll right', 'જમણે ખસેડો')}">${nextIcon}</button>
   </div>`
}

function latestRow(items) {
    if (!Array.isArray(items) || !items.length || items.some(item =>
        !item || typeof item.id !== 'string' || !/^[A-Za-z0-9_-]{11}$/.test(item.id) ||
        typeof item.title !== 'string' || !item.title.trim())) return ''
    const known = new Map(playlists.flatMap(list => list.videos.map(video => [video[0],video])))
    const videos = items.map(({id,title,short}) => {
        const [,en,gu] = known.get(id) || []
        const parts = title.split('|').map(part => part.trim()).filter(Boolean)
        return [id, en || parts.find(part => /[a-z]/i.test(part)) || title,
            gu || parts.find(part => /[\u0a80-\u0aff]/.test(part)) || title, short]
    })
    return videoRow({id:'latest', title:['Latest videos','નવા વિડિયો'], videos})
}

function watchPage() {
    const refresh = svg('<path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/>')
    return `<div class="title watch-title"><div><h2>${t('Watch','નિહાળીએ')}</h2><small>Bal Ghanshyam Toons</small></div>
        <button class="minor" id="watch-refresh">${refresh} ${t('Refresh','ફરી તપાસો')}</button></div>
        <div id="watch-status" role="status"></div>
        <div id="watch-latest">${latestRow(get('watch-feed',[]))}</div>` +
        playlists.map(list => videoRow(list)).join('')
}

function mountWatch() {
    const button = $('#watch-refresh'), status = $('#watch-status'), latest = $('#watch-latest')
    async function refresh(manual) {
        if (button.disabled) return
        button.disabled = true
        if (manual) status.textContent = t('Checking for new videos…','નવા વિડિયો તપાસીએ છીએ…')
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 12000)
        try {
            const response = await fetch('watch-feed.json', {cache:'no-store',signal:controller.signal})
            if (!response.ok) throw Error('Feed unavailable')
            const items = await response.json()
            const html = latestRow(items)
            if (!html) throw Error('Invalid channel feed')
            if (!latest.isConnected) return
            const changed = JSON.stringify(items) !== JSON.stringify(get('watch-feed',[]))
            if (changed || !latest.firstElementChild) {
                latest.querySelectorAll('.video-strip,.video-title').forEach(el => stripObserver.unobserve(el))
                latest.innerHTML = html
                mountCarousels(latest)
                save('watch-feed',items)
            }
            status.textContent = !manual ? '' : changed ? t('Videos updated','વિડિયો અપડેટ થયા') : t('No new videos','હજુ કોઈ નવા વિડિયો નથી')
        } catch {
            status.textContent = t('Couldn’t check for new videos. Try again later.', 'નવા વિડિયો તપાસી શકાયા નથી. થોડી વાર પછી ફરી પ્રયત્ન કરો.')
        } finally {
            clearTimeout(timeout)
            button.disabled = false
        }
    }
    button.onclick = () => refresh(true)
    refresh(false)
}

function videoRow(list, featured = false) {
    return `<section class="world-section videos" data-playlist="${list.id}">
  <div class="video-heading"><div><h2>${esc(t(...list.title))}</h2>
   ${featured ? '<a href="#watch">Bal Ghanshyam Toons · ' + t('All playlists', 'બધી પ્લેલિસ્ટ') + ' →</a>' : ''}</div>
   ${stripControls()}
  </div>
  <div class="video-strip${list.shorts ? ' shorts' : ''}">${list.videos.map(([id, en, gu, short]) =>
        `<button data-video="${id}" ${short ? 'data-short' : ''} title="${esc(t(en, gu))}"><span><img alt="" data-src="https://i.ytimg.com/vi/${id}/${list.shorts ? 'oar2.jpg' : 'hqdefault.jpg'}"${list.shorts ? ` onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='https://i.ytimg.com/vi/${id}/hqdefault.jpg'}"` : ''}></span><b class="video-title">${esc(t(en, gu))}</b></button>`
    ).join('')}</div>
 </section>`
}

function closeVideo() {
    const player = $('dialog.movie')
    if (!player) return
    // Tear down playback synchronously, before another video can start.
    player.querySelector('iframe')?.remove()
    player.close()
    player.remove()
}
window.addEventListener('pagehide', closeVideo)

function openVideo(button) {
    closeVideo()
    const id = button.dataset.video
    const title = button.title || button.textContent.trim()
    const external = t('Open on YouTube', 'YouTube પર જુઓ')
    const close = t('Close', 'બંધ કરો')
    const player = document.createElement('dialog')
    player.className = button.closest('.shorts, [data-short]') ? 'movie portrait' : 'movie'
    player.setAttribute('aria-labelledby', 'movie-title')
    player.innerHTML = `<div class="movie-bar">
        <b id="movie-title">${esc(title)}</b>
        <a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener" title="${external}" aria-label="${external}">${svg('<path d="M14 4h6v6M20 4 10 14M10 5H5v14h14v-5"/>')}</a>
        <button type="button" autofocus title="${close}" aria-label="${close}">${svg('<path d="M6 6l12 12M6 18 18 6"/>')}</button>
    </div><div class="movie-screen"></div>`
    player.querySelector('button').onclick = closeVideo
    player.querySelector('a').onclick = () => setTimeout(() => { if (player.open) closeVideo() }, 0)
    player.onclick = e => { if (e.target === player) closeVideo() }
    player.oncancel = e => { e.preventDefault(); closeVideo() }
    document.body.append(player)
    player.showModal()

    // Measure the final screen before YouTube initializes its internal player.
    const screen = player.querySelector('.movie-screen')
    const frame = document.createElement('iframe')
    const fitFrame = () => {
        frame.width = screen.clientWidth
        frame.height = screen.clientHeight
    }
    fitFrame()
    const observer = new ResizeObserver(fitFrame)
    observer.observe(screen)
    player.onclose = () => observer.disconnect()
    frame.title = title
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'
    frame.referrerPolicy = 'strict-origin-when-cross-origin'
    frame.allowFullscreen = true
    frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&hl=${lang ? 'gu' : 'en'}`
    screen.append(frame)
}

function mountCarousels(container = document) {
    container.querySelectorAll('.games, .videos').forEach(row => {
        const strip = row.querySelector('.game-strip, .video-strip')
        const [left, right] = row.querySelectorAll('.video-controls button')
        const update = () => {
            left.disabled = strip.scrollLeft <= 1
            right.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1
            left.parentElement.hidden = strip.clientWidth >= strip.scrollWidth - 1
        }
        const step = direction => {
            if (!row.classList.contains('games')) return strip.scrollBy({ left: direction * strip.clientWidth * .85 })
            const cards = [...strip.children]
            const offsets = cards.map(card => card.offsetLeft - cards[0].offsetLeft)
            const target = direction > 0
                ? offsets.find(x => x > strip.scrollLeft + 1)
                : offsets.reverse().find(x => x < strip.scrollLeft - 1)
            if (target !== undefined) strip.scrollTo({ left: target })
        }
        left.onclick = () => step(-1)
        right.onclick = () => step(1)
        strip.onscroll = update
        if (row.classList.contains('videos')) {
            strip.onclick = e => {
                const button = e.target.closest('[data-video]')
                if (button) openVideo(button)
            }
            strip.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.style.visibility = 'hidden' }, true)
        }
        strip.refreshControls = update
        stripObserver.observe(strip)
        strip.querySelectorAll('.video-title').forEach(title => stripObserver.observe(title))
        strip.querySelectorAll('img[data-src]').forEach(img => thumbObserver.observe(img))
        update()
    })
}
function fadeTitle(title) {
    title.classList.toggle('overflowing', title.scrollWidth > title.clientWidth)
}
// YouTube's upright pictures are large, so fetch each one only as it comes near.
const thumbObserver = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        thumbObserver.unobserve(target)
        target.src = target.dataset.src
    }
}, { rootMargin: '300px' })
const stripObserver = new ResizeObserver(entries => {
    for (const { target } of entries) {
        if (target.matches('.video-title')) fadeTitle(target)
        else target.refreshControls()
    }
})
document.fonts?.addEventListener('loadingdone', () => {
    document.querySelectorAll('.video-title').forEach(fadeTitle)
})

function renderHeader(view) {
    const settings = t('Settings', 'સેટિંગ્સ')
    const languages = [['en','English','En'], ['gu','ગુજરાતી','ગુજ']]
    $('header').innerHTML = `<a class="brand" href="#home"><img src="harikrishna-world.webp" width="660" height="220" alt="Harikrishna World" lang="en"></a>
        <nav></nav>
        <div class="header-tools">
            ${Japa.shortcut()}
            <div class="header-options">
                <button class="header-toggle" aria-label="${t('Menu','મેનુ')}" aria-controls="header-panel" aria-expanded="false">
                    ${svg('<path d="M4 6h16M4 12h16M4 18h16"/>')}
                </button>
                <div id="header-panel">
                    <a class="header-settings" href="#settings" title="${settings}" aria-label="${settings}" ${view==='settings'?'aria-current="page"':''}>${gearIcon}<span>${settings}</span></a>
                    <div class="lang">${languages.map(([code,name,short],i) =>
                        `<button lang="${code}" aria-label="${name}" title="${name}" aria-pressed="${lang===i}" class="${lang===i?'on':''}" onclick="switchLang(${i})">${short}</button>`).join('')}</div>
                </div>
            </div>
        </div>`
    $('header .japa-open').onclick = () => { if (typeof AppAnalytics !== 'undefined') AppAnalytics.trackGame('japa'); Japa.open() }
    const toggle = $('.header-toggle')
    toggle.onclick = () => toggle.setAttribute('aria-expanded', toggle.getAttribute('aria-expanded') !== 'true')
    $('.header-settings').onclick = closeHeaderMenu
}

function closeHeaderMenu() {
    $('.header-toggle')?.setAttribute('aria-expanded', 'false')
}
function dismissHeaderMenu(event) {
    if (!event.target.closest('.header-options')) closeHeaderMenu()
}
document.addEventListener('pointerdown', dismissHeaderMenu)
document.addEventListener('focusin', dismissHeaderMenu)
document.addEventListener('keydown', event => {
    const toggle = $('.header-toggle[aria-expanded="true"]')
    if (event.key === 'Escape' && toggle) {
        closeHeaderMenu()
        toggle.focus()
    }
})

function render() {
    Japa.close()
    HarikrishaGems.unmount()
    MemoryMatch.unmount()
    PicturePuzzle.unmount()
    NityaSeva.unmount()
    NityaPuja.unmount()
    LokYatra.unmount()
    KirtanReader.unmount()
    stripObserver.disconnect()
    thumbObserver.disconnect()
    closeVideo()
    let [view, id, sub] = location.hash.slice(1).split('/'), k = +id
    if (view === 'read' && !id) view = 'library'
    if (view === 'stars') { view = 'quiz'; id = undefined; k = 0 }
    const waiting = !bookReady && needsBook(view)
    if (view === 'quiz' && k > 1000 && k < 2000 && !vachQuizzes.length) id = 'vach'
    const quiz = view === 'quiz' && allQuizzes().find(q => q.id === k)
    const reading = quiz && sub !== undefined ? +sub : null
    if (quiz && sub !== undefined && !(quiz.gita || quiz.bhag ? false : quiz.vach ? quiz.items.some(it => it.id === reading) :
        Number.isInteger(reading) && reading >= quiz.start_shloka && reading <= quiz.end_shloka)) {
        location.replace(quizHubLink(quiz))
        return
    }
    if (view === 'buddy') {
        location.replace('#home')
        setTimeout(() => SaarthiAI.open(), 0)
        return
    }
    if (!waiting && (![...gameList().map(([id]) => id), 'library', 'quiz', 'home', 'nitya-kram', 'play', 'watch', 'shikshapatri', 'all', 'topic', 'read', 'gita', 'vach', 'bhag', 'kirtans', 'settings', 'admin'].includes(view) || view === 'topic' && !topics[k] || view === 'read' && !data[k - 1] || (view === 'quiz' && id && id !== 'vach' && id !== 'gita' && id !== 'bhag' && !quiz))) view = 'home'
    const isQuizPlay = view === 'quiz' && !!quiz
    const kirtanRead = view === 'kirtans' && id && sub && id !== 'favorites'
    const gitaVerse = (view === 'gita' || view === 'vach' || view === 'bhag') && k > 0 && sub !== undefined ? +sub : undefined
    document.documentElement.lang = lang ? 'gu' : 'en'
    if (view === 'home' && document.body.dataset.view !== 'home') trackHomeVisit()
    if (typeof AppAnalytics !== 'undefined') {
        AppAnalytics.trackVisitor(lang, themeChoice())
        AppAnalytics.trackView(view)
    }
    document.body.dataset.view = isQuizPlay ? 'quiz-play' : (gitaVerse !== undefined || kirtanRead) ? 'read' : view
    renderHeader(view)
    $('footer').innerHTML = ''
    if (view !== 'read' && gitaVerse === undefined && !kirtanRead) {
        if (!reading) backRoute = view === 'topic' ? '#topic/' + k : isQuizPlay ? '#quiz' : view === 'library' ? '#read' : '#' + view
        document.body.style.removeProperty('--topic-bg')
    }
    setSubnav(null)
    setupNav(view); if (typeof SaarthiAI !== 'undefined') SaarthiAI.ensureFab(); renderSliderDock(waiting ? '' : view, k, gitaVerse); syncStickyOffset(); const main = $('main')
    if (waiting) {
        activeQuiz = null
        main.innerHTML = `<p class="book-wait" role="status">${bookFailed ?
            t('Could not load the Shikshapatri database. Please refresh and try again.', 'શિક્ષાપત્રી ડેટાબેઝ લોડ થઈ શક્યો નથી. કૃપા કરીને ફરીથી પ્રયાસ કરો.') :
            t('Opening Shikshapatri…', 'શિક્ષાપત્રી ખોલીએ છીએ…')}</p>`
        openBook()
        return
    }
    if (view === 'home' || view === 'play' || view === 'watch') {
        activeQuiz = null
        main.innerHTML = view === 'home' ? worldPage() : view === 'play' ? activityPage(false) : watchPage()
        mountCarousels()
        if (view === 'watch') mountWatch()
    } else if (view === 'settings') {
        activeQuiz = null
        main.innerHTML = settingsPage()
        bindSyncCard()
        main.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => switchLang(+b.dataset.lang))
        main.querySelectorAll('[data-theme]').forEach(b => b.onclick = () => { save('theme', b.dataset.theme); applyTheme(); render() })
        if ($('#install')) $('#install').onclick = showInstall
    } else if (view === 'admin') {
        activeQuiz = null
        setSubnav({ back: '#settings', title: 'Admin Dashboard' })
        AdminDashboard.mount(main)
    } else if (view === 'nitya-kram') {
        activeQuiz = null
        main.innerHTML = `<section class="world-section"><h2 class="kram-title">${sunrise} ${kramTitle()}</h2><div class="world-apps game-cards">${gameCards(false,'nitya-kram')}</div></section>`
    } else if (view === 'library') {
        activeQuiz = null
        main.innerHTML = activityPage(true)
    } else if (view === 'words') {
        activeQuiz = null
        WordHunt.mount(main)
    } else if (view === 'puja') {
        activeQuiz = null
        NityaPuja.mount(main)
    } else if (view === 'loks') {
        activeQuiz = null
        LokYatra.mount(main)
    } else if (view === 'shangar') {
        activeQuiz = null
        NityaSeva.mount(main,id)
    } else if (view === 'puzzle') {
        activeQuiz = null
        PicturePuzzle.mount(main)
    } else if (view === 'memory') {
        activeQuiz = null
        MemoryMatch.mount(main)
    } else if (view === 'gems') {
        activeQuiz = null
        HarikrishaGems.mount(main)
    } else if (view === 'kirtans') {
        activeQuiz = null
        KirtanReader.mount(main, id, sub)
    } else if (view === 'bhag') {
        activeQuiz = null
        BhagReader.mount(main, k, gitaVerse)
    } else if (view === 'vach') {
        activeQuiz = null
        VachReader.mount(main, k, gitaVerse)
    } else if (view === 'gita') {
        activeQuiz = null
        GitaReader.mount(main, k, gitaVerse)
    } else if (view === 'shikshapatri') {
        activeQuiz = null
        setSubnav({ back: '#read', title: t('Shikshapatri', 'શિક્ષાપત્રી') })
        main.innerHTML = '<section class="hero"><div class="intro"><h1>' + t('Shikshapatri <span>for Kids</span>', 'બાળકો માટે <span>શિક્ષાપત્રી</span>') + '</h1><p>' + t('Discover all 212 shlokas of Bhagwan Swaminarayan in simple words.', 'ભગવાન સ્વામિનારાયણના બધા ૨૧૨ શ્લોકો સરળ ભાષામાં સમજીએ.') + '</p><a class="cta" href="#read/' + last + '">' + book + (last > 1 ? t('Continue at ', 'આગળ વાંચો ') + label(last) : t('Start Reading', 'વાંચવાનું શરૂ કરીએ')) + '</a></div></section><div class="title"><h2>' + t('Explore by Topic', 'વિષય પ્રમાણે વાંચીએ') + '</h2><a href="#all">' + t('View all 212', 'બધા ૨૧૨ જુઓ') + '</a></div><div class="grid">' + topics.map((x, i) => '<a class="card" style="background:' + x.color + '" href="#topic/' + i + '">' + art(i) + '<div><h3>' + topicTitle(x) + '</h3><small>' + t('Shlokas ', 'શ્લોક ') + n(x.start_shloka) + ' - ' + n(x.end_shloka) + '</small></div></a>').join('') + '</div>'
    } else if (view === 'read') {
        activeQuiz = null
        last = k; save('last', k)
        let v = data[k - 1], i = v.topic_id, x = topics[i]
        document.body.style.setProperty('--topic-bg', x.color)
        let backHref = backRoute || ('#topic/' + i), orig = lang ? v.orig_gu : v.orig_en
        setSubnav({ back: backHref, title: label(k), reading: t('Shikshapatri', 'શિક્ષાપત્રી') + ' · ' + topicTitle(x) })
        main.innerHTML = '<div class="reader"><article class="page"><h2>' + label(k) + '</h2>' + (v.is_adult_rule ? '<small>' + t('Read together · A rule for adults', 'સાથે વાંચીએ · વડીલો માટેનો નિયમ') + '</small>' : '') + '<div class="shloka-sa"><pre lang="sa"></pre></div>' + scene(v) + '<p>' + shlokaKids(v) + '</p>' + (orig ? '<div class="orig-trans"><small>' + t('Original English translation', 'મૂળ ગુજરાતી ભાષાંતર') + '</small><p lang="' + (lang ? 'gu' : 'en') + '"></p></div>' : '') + '<div class="prompt"><b>' + t('Let’s talk', 'ચાલો વાત કરીએ') + '</b>' + question(v, x) + '</div>' + readingQuizButton(quizzes.find(q => k >= q.start_shloka && k <= q.end_shloka), k) + '</article></div>'
        $('pre').textContent = v.sanskrit
        if (orig) $('.orig-trans p').textContent = orig
        bindSwipe(dir => { const to = k + dir; if (to >= 1 && to <= data.length) location.hash = '#read/' + to })
    } else if (view === 'quiz' && !isQuizPlay) {
        activeQuiz = null
        renderQuizHub(main, id || 'shikshapatri')
    } else if (isQuizPlay) {
        if (!activeQuiz || activeQuiz.quiz.id !== k || activeQuiz.reading !== reading) {
            startQuiz(k, reading)
        } else {
            renderQuizPlay(main)
        }
    } else {
        activeQuiz = null
        let title = view === 'topic' ? topicTitle(topics[k]) : all()
        setSubnav({ back: '#shikshapatri', title, reading: t('Shikshapatri', 'શિક્ષાપત્રી') })
        main.innerHTML = '<div class="title"><h2>' + title + '</h2><a href="#' + (view === 'topic' ? 'all' : 'shikshapatri') + '">' + (view === 'topic' ? all() : t('Shikshapatri', 'શિક્ષાપત્રી')) + '</a></div><input type="search" aria-label="' + all() + '" placeholder="' + t('Find a shloka by number or word', 'નંબર કે શબ્દથી શ્લોક શોધો') + '"><div class="rows"></div>'
        function list() {
            let q = ($('input')?.value || '').trim().toLowerCase().replace(/[૦-૯]/g, c => '૦૧૨૩૪૫૬૭૮૯'.indexOf(c))
            $('.rows').innerHTML = data.map(v => {
                let m = v.id
                if (view === 'topic' && k !== v.topic_id) return ''
                if (q && (/^\d+$/.test(q) ? +q !== m : ![v.kids_en, v.kids_gu, v.sanskrit, v.orig_en, v.orig_gu].join(' ').toLowerCase().includes(q))) return ''
                return '<a class="row" href="#read/' + m + '">' + scene(v, true) + '<div><b>' + label(m) + '</b>' + shlokaKids(v) + '</div></a>'
            }).join('') || '<p>' + t('No match. Try another word or number.', 'બીજો શબ્દ કે નંબર શોધો.') + '</p>'
        }
        if ($('input')) $('input').oninput = list; list()
    }
}
function quizBook(key) {
    if (key === 'bhag') return t('Srimad Bhagvatam (10th Canto)', 'શ્રીમદ્ ભાગવતમ્ (દશમ સ્કંધ)')
    if (key === 'gita') return t('Bhagvad Geeta', 'ભગવદ્ ગીતા')
    return key === 'vach' ? t('Vachanamrut', 'વચનામૃત') : t('Shikshapatri', 'શિક્ષાપત્રી')
}
function quizName(qz) {
    if (qz.bhag) return quizBook('bhag') + ' · ' + t('Chapters ', 'અધ્યાય ') + n(qz.start) + '–' + n(qz.end)
    return quizBook(quizKey(qz)) + ' · ' + (qz.gita ? t('Chapter ', 'અધ્યાય ') : t('Quiz ', 'ક્વિઝ ')) + n(qz.sort_order)
}
const quizPath = key => key === 'shikshapatri' ? '#quiz' : '#quiz/' + key
function quizHubLink(qz) { return quizPath(quizKey(qz)) }
function readingQuizButton(qz, id) {
    if (!qz) return ''
    return '<a class="cta reading-quiz" href="#quiz/' + qz.id + '/' + id + '">' +
        t('Quick quiz', 'નાની ક્વિઝ') + nextIcon + '</a>'
}
function quizNav(qz, reading, question) {
    const shortTitle = reading
        ? (question ? quizRef(question) : t('Quick quiz', 'નાની ક્વિઝ'))
        : qz.bhag
            ? t('Chapters ', 'અધ્યાય ') + n(qz.start) + '–' + n(qz.end)
            : (qz.gita ? t('Chapter ', 'અધ્યાય ') : t('Quiz ', 'ક્વિઝ ')) + n(qz.sort_order)
    const context = quizBook(quizKey(qz)) + (quizTitle(qz) ? ' · ' + quizTitle(qz) : '')
    setSubnav({
        back: reading ? (qz.vach ? '#vach/' + qz.vach + '/' : '#read/') + reading : quizHubLink(qz),
        title: shortTitle,
        reading: context
    })
    return ''
}
function renderQuizHub(main, key) {
    const prog = ShikshapatriDB.getQuizProgress()
    const list = quizList(key)
    const count = list.filter(q => prog.byQuiz[q.id]).length
    const tabs = ['shikshapatri', 'vach', 'gita', 'bhag'].map(id =>
        '<a href="' + quizPath(id) + '"' + (key === id ? ' aria-current="page"' : '') + '>' +
        quizBook(id) + '</a>').join('')
    const progress = '<div class="quiz-summary"><strong>' + quizBook(key) + '</strong><span>' +
        n(count) + '/' + n(list.length) + t(' completed', ' પૂર્ણ') + '</span></div>'
    const card = qz => {
        const p = prog.byQuiz[qz.id]
        const range = key !== 'shikshapatri' ? '' : t('Shlokas ', 'શ્લોક ') + n(qz.start_shloka) + '–' + n(qz.end_shloka) + ' · '
        const best = p ? t('Practice again', 'ફરી અભ્યાસ કરીએ') : t('Start quiz', 'ક્વિઝ શરૂ કરો')
        return '<a class="quiz-card" style="background:' + qz.color + '" href="#quiz/' + qz.id + '">' +
            '<div class="quiz-card-top"><span class="quiz-num">' + quizName(qz) + '</span>' + (p ? quizIcon : '') + '</div>' +
            '<h3>' + esc(quizTitle(qz)) + '</h3><p>' + range + n(qz.question_count) + t(' questions', ' પ્રશ્નો') + '</p>' +
            '<div class="quiz-card-foot">' + best + nextIcon + '</div></a>'
    }
    const recent = prog.recentSessions.map(s => {
        const qz = allQuizzes().find(q => q.id === s.quiz_id)
        return qz ? '<a class="quiz-recent-row" href="#quiz/' + qz.id + '"><span>' + quizName(qz) + '</span><span>' +
            n(s.correct_count) + '/' + n(s.total_questions) + ' ' + renderStars(s.stars_earned) + '</span></a>' : ''
    }).join('')
    setSubnav({ back: '#read', title: t('Study quiz', 'અભ્યાસ ક્વિઝ') })
    main.innerHTML = '<div class="quiz-picker" role="navigation" aria-label="' + t('Choose a scripture', 'ગ્રંથ પસંદ કરો') + '">' + tabs + '</div>' + progress +
        (list.length ? '<div class="quiz-grid">' + list.map(card).join('') + '</div>' :
            '<p class="gita-loading">' + t('Quizzes unavailable. Check your connection and reload.', 'ક્વિઝ ઉપલબ્ધ નથી. કનેક્શન તપાસીને ફરી ખોલો.') + '</p>') +
        '<details class="quiz-history"><summary>' + t('Overall progress', 'કુલ પ્રગતિ') + '</summary><div class="quiz-stats">' +
        [[n(prog.totalStars) + '/' + n(allQuizzes().length * 3), t('Stars earned', 'મેળવેલા તારા')],
        [n(prog.completedCount) + '/' + n(allQuizzes().length), t('Quizzes completed', 'પૂર્ણ કરેલી ક્વિઝ')],
        [n(prog.accuracy) + '%', t('Accuracy', 'ચોકસાઈ')], [n(prog.totalAnswered), t('Answered', 'આપેલા જવાબ')]]
            .map(([value, title]) => '<div class="stat-card"><b>' + value + '</b><small>' + title + '</small></div>').join('') +
        '</div>' + (recent ? '<div class="quiz-recent"><h3>' + t('Recent scores', 'તાજેતરના સ્કોર') + '</h3><div class="quiz-recent-list">' + recent + '</div></div>' : '') + '</details>'
}
async function startQuiz(quizId, reading) {
    const qz = allQuizzes().find(q => q.id === quizId)
    if (!qz) return
    const hash = location.hash
    activeQuiz = null
    quizNav(qz, reading)
    $('main').innerHTML = '<p class="gita-loading">' + t('Opening quiz…', 'ક્વિઝ ખૂલે છે…') + '</p>'
    let rawQuestions
    try {
        if (qz.bhag) rawQuestions = await BhagReader.quizQuestions(qz)
        else if (qz.gita) rawQuestions = await gitaQuestions(qz)
        else if (qz.vach) rawQuestions = await VachReader.quizQuestions(qz.vach, reading)
        else if (reading) {
            rawQuestions = ShikshapatriDB.getQuizForShloka(reading)
            if (!rawQuestions.length) rawQuestions = readingQuestions(data[reading - 1])
        } else rawQuestions = ShikshapatriDB.getQuizQuestions(quizId)
    } catch {
        if (location.hash === hash) $('main').innerHTML = '<p class="gita-loading">' + t('Could not load this quiz. Please check your connection and try again.', 'ક્વિઝ લોડ થઈ શકી નથી. કનેક્શન તપાસીને ફરી પ્રયાસ કરો.') + '</p>'
        return
    }
    if (location.hash !== hash) return
    const shuffledQuestions = shuffle(rawQuestions).map(q => ({ ...q, options: shuffle(q.options) }))
    activeQuiz = {
        quiz: qz, reading,
        questions: shuffledQuestions,
        index: 0,
        selectedOptionId: null,
        answers: [],
        correctCount: 0,
        pending: null,
        done: false
    }
    renderQuizPlay($('main'))
    if (reading || !shuffledQuestions.length) return
    const session = activeQuiz
    session.pending = ShikshapatriDB.startQuizSession(quizId, shuffledQuestions.length)
    await session.pending
}
function renderQuizPlay(main) {
    const st = activeQuiz, qz = st.quiz
    if (!st.questions.length) {
        main.innerHTML = quizNav(qz, st.reading, st.questions[0]) + '<div class="quiz-play"><div class="quiz-result" style="background:' + qz.color + '"><h3>' + t('No questions yet', 'હજી પ્રશ્નો નથી') + '</h3></div></div>'
        return
    }
    if (st.done) {
        const total = st.questions.length
        const msg = st.correctCount === total
            ? t('Great work! You can revisit any passage below.', 'શાબાશ! નીચેની કડીથી ફરી વાંચી શકો છો.')
            : t('Tap a question to read the passage and explore the answer.', 'જવાબ સમજવા માટે પ્રશ્ન પર ટૅપ કરીને મૂળ પાઠ વાંચો.')
        const nextQz = !st.reading && quizList(quizKey(qz)).find(q => q.sort_order === qz.sort_order + 1)
        const reviewHtml = st.answers.map(a => '<a class="quiz-review-item" href="' + quizHref(a.ref) + '"><span class="quiz-mark ' + (a.isCorrect ? 'ok' : 'no') + '">' + (a.isCorrect ? '✓' : '✕') + '</span><span><b>' + esc(quizRef(a.ref)) + ':</b> ' + esc(lang ? a.questionGu : a.questionEn) + '</span>' + nextIcon + '</a>').join('')
        main.innerHTML = quizNav(qz, st.reading, st.questions[0]) + '<div class="quiz-play"><div class="quiz-result" style="background:' + qz.color + '">' + '<h3>' + t('Study review', 'પુનરાવર્તન') + '</h3><div class="quiz-chip">' + esc(st.reading ? quizRef(st.questions[0]) : quizName(qz)) + '</div><p>' + msg + '</p><div class="quiz-result-actions"><button type="button" class="cta" id="quiz-retry">' + t('Practice again', 'ફરી અભ્યાસ કરીએ') + '</button>' + (nextQz ? '<a class="nav-pill" href="#quiz/' + nextQz.id + '"><span>' + t('Next Quiz', 'આગળની ક્વિઝ') + '</span>' + nextIcon + '</a>' : '') + (qz.bhag ? '<a class="nav-pill" href="#bhag/' + qz.start + '">' + book + t('Read section', 'વિભાગ વાંચો') + '</a>' : qz.gita ? '<a class="nav-pill" href="#gita/' + qz.gita + '">' + book + t('Read chapter', 'અધ્યાય વાંચો') + '</a>' : '') + (st.reading ? '<a class="nav-pill" href="' + quizHref(st.questions[0]) + '">' + book + t('Back to reading', 'વાંચવા પાછા જાઓ') + '</a>' : '') + '<a class="nav-pill" href="' + quizHubLink(qz) + '"><span>' + t('All Quizzes', 'બધી ક્વિઝ') + '</span></a></div><div class="quiz-review">' + reviewHtml + '</div></div></div>'
        $('#quiz-retry').onclick = () => startQuiz(qz.id, st.reading)
        return
    }
    const q = st.questions[st.index], total = st.questions.length, answered = st.selectedOptionId !== null
    const pct = Math.round(((st.index + (answered ? 1 : 0)) / total) * 100)
    const keys = ['A', 'B', 'C', 'D']
    const optsHtml = q.options.map((o, idx) => {
        let cls = 'quiz-opt'
        if (answered) {
            if (o.is_correct) cls += ' correct'
            else if (o.id === st.selectedOptionId) cls += ' wrong'
            else cls += ' dim'
        }
        return '<button type="button" class="' + cls + '" data-opt="' + o.id + '"' + (answered ? ' disabled' : '') + '><span class="opt-key">' + keys[idx] + '</span><span>' + esc(lang ? o.text_gu : o.text_en) + '</span></button>'
    }).join('')
    const selectedObj = answered ? q.options.find(o => o.id === st.selectedOptionId) : null
    const wasRight = selectedObj ? !!selectedObj.is_correct : false
    const explainHtml = answered ? '<div class="quiz-explain ' + (wasRight ? '' : 'is-wrong') + '"><div class="quiz-explain-head"><b>' + (wasRight ? t('Great job! Correct answer!', 'શાબાશ! સાચો જવાબ!') : t('Good try! Here is why:', 'સરસ પ્રયાસ! સાચી સમજ:')) + '</b><a class="link" href="' + quizHref(q) + '">' + t('Read ', 'વાંચો ') + esc(quizRef(q)) + '</a></div><p>' + esc(lang ? q.explanation_gu : q.explanation_en) + '</p></div><div class="quiz-next-row"><button type="button" class="cta" id="quiz-next">' + (st.index < total - 1 ? t('Next Question', 'આગળનો પ્રશ્ન') + nextIcon : t('Review answers', 'જવાબો જોઈએ') + nextIcon) + '</button></div>' : ''
    main.innerHTML = quizNav(qz, st.reading, st.questions[0]) + '<div class="quiz-play"><h3 class="quiz-heading">' + (st.reading ? t('Quick quiz', 'નાની ક્વિઝ') : esc(quizTitle(qz))) + '</h3><div class="quiz-prog-wrap"><div class="quiz-prog-meta"><span>' + t('Question ', 'પ્રશ્ન ') + n(st.index + 1) + ' / ' + n(total) + '</span></div><div class="quiz-prog-bar"><div class="quiz-prog-fill" style="width:' + pct + '%"></div></div></div><div class="quiz-panel" style="background:' + qz.color + '"><div class="quiz-meta-row"><span class="quiz-chip">' + esc(quizRef(q)) + '</span></div><div class="quiz-q">' + esc(lang ? q.question_gu : q.question_en) + '</div><div class="quiz-opts">' + optsHtml + '</div>' + explainHtml + '</div></div>'
    if (!answered) {
        main.querySelectorAll('.quiz-opt').forEach(btn => {
            btn.onclick = async () => {
                const optId = +btn.dataset.opt
                const chosen = q.options.find(o => o.id === optId)
                if (!chosen || st.selectedOptionId !== null) return
                st.selectedOptionId = optId
                const isCorrect = !!chosen.is_correct
                if (isCorrect) st.correctCount += 1
                st.answers.push({ shlokaId: q.shloka_id, ref: q, questionEn: q.question_en, questionGu: q.question_gu, isCorrect })
                renderQuizPlay(main)
                if (!st.reading) await ShikshapatriDB.recordQuizResponse({ sessionId: await st.pending, quizId: qz.id, shlokaId: q.shloka_id, questionId: q.id, selectedOptionId: optId, isCorrect })
            }
        })
    } else {
        $('#quiz-next').onclick = async () => {
            if (st.index < total - 1) {
                st.index += 1
                st.selectedOptionId = null
                renderQuizPlay(main)
                scrollTo(0, 0)
            } else {
                st.done = true
                if (!st.reading) await ShikshapatriDB.completeQuizSession(await st.pending, st.correctCount, total)
                if (activeQuiz !== st) return
                renderQuizPlay(main)
                scrollTo(0, 0)
            }
        }
    }
}
function question(v, x) {
    let custom = lang ? v.prompt_gu : v.prompt_en
    if (custom) return custom
    return v.id % 3 === 0 ? t('How would you explain this shloka to a friend?', 'આ શ્લોક મિત્રને કેવી રીતે સમજાવશો?') : v.id % 3 === 1 ? t('What would you like to ask an elder about this?', 'આ વાત વિશે વડીલને શું પૂછવું ગમશે?') : (lang ? x.default_prompt_gu : x.default_prompt_en)
}
function renderSliderDock(view, k, gitaVerse) {
    let dock = $('#slider-dock')
    if (!dock) {
        dock = document.createElement('div')
        dock.id = 'slider-dock'
        dock.setAttribute('role', 'navigation')
        document.body.append(dock)
    }
    if (view === 'gita' && gitaVerse !== undefined) return GitaReader.dock(dock, k, gitaVerse)
    if ((view === 'vach' || view === 'bhag') && gitaVerse !== undefined) { dock.hidden = true; return }
    if (view !== 'read') { dock.hidden = true; return }
    dock.hidden = false
    dock.setAttribute('aria-label', t('Shloka navigation', 'શ્લોક નેવિગેશન'))
    const total = data.length || 212
    const pct = ((k - 1) / (total - 1) * 100).toFixed(2) + '%'
    dock.innerHTML = '<button type="button" class="dock-btn" id="dock-prev" aria-label="' + t('Previous shloka', 'પાછળનો શ્લોક') + '"' + (k <= 1 ? ' disabled' : '') + '>' + prevIcon + '</button><div class="dock-mid"><span class="dock-label" id="dock-label">' + label(k) + ' / ' + n(total) + '</span><input type="range" id="shloka-slider" min="1" max="' + total + '" step="1" value="' + k + '" style="--pct:' + pct + '" aria-label="' + t('Choose shloka number', 'શ્લોક નંબર પસંદ કરો') + '"></div><button type="button" class="dock-btn dock-next" id="dock-next" aria-label="' + t('Next shloka', 'આગળનો શ્લોક') + '"' + (k >= total ? ' disabled' : '') + '>' + nextIcon + '</button>'
    const slider = $('#shloka-slider'), lbl = $('#dock-label')
    $('#dock-prev').onclick = () => { if (k > 1) location.hash = '#read/' + (k - 1) }
    $('#dock-next').onclick = () => { if (k < total) location.hash = '#read/' + (k + 1) }
    slider.oninput = () => {
        const val = +slider.value
        lbl.textContent = label(val) + ' / ' + n(total)
        slider.style.setProperty('--pct', ((val - 1) / (total - 1) * 100).toFixed(2) + '%')
    }
    slider.onchange = () => {
        const val = +slider.value
        if (val !== k) location.hash = '#read/' + val
    }
}
function syncStickyOffset() {
    const h = $('header')
    const top = h && getComputedStyle(h).position === 'sticky' ? h.getBoundingClientRect().height : 0
    document.documentElement.style.setProperty('--header-h', Math.ceil(top) + 'px')
}
function bindSwipe(onSwipe) {
    const page = $('.page')
    if (!page) return
    let x0 = 0, y0 = 0, swiping = false
    page.addEventListener('touchstart', e => {
        if (e.touches.length !== 1) { swiping = false; return }
        swiping = true; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY
    }, { passive: true })
    page.addEventListener('touchend', e => {
        if (!swiping) return
        swiping = false
        const t0 = e.changedTouches[0]
        const dx = t0.clientX - x0, dy = t0.clientY - y0
        if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return
        onSwipe(dx < 0 ? 1 : -1)
    }, { passive: true })
}
function scene(v, thumbnail = false) {
    const alt = thumbnail ? '' : (lang ? v.alt_gu : v.alt_en) || ''
    return '<img class="' + (thumbnail ? 'sceneThumb' : 'scene') + '" src="' + v.image_path + '" width="500" height="329" decoding="async" loading="' + (thumbnail ? 'lazy' : 'eager') + '" alt="' + alt + '">'
}
function switchLang(i) { let q = $('input:not([type=checkbox])')?.value; lang = i; save('lang', i); render(); if (q) { $('input').value = q; $('input').oninput() } }
window.addEventListener('resize', syncStickyOffset)
if (document.fonts?.ready) document.fonts.ready.then(syncStickyOffset)
window.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || /input|textarea|select/i.test(e.target?.tagName || '')) return
    const [view, id, sub] = location.hash.slice(1).split('/'), k = +id
    if (view === 'gita' && sub && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) return GitaReader.go(k, +sub, e.key === 'ArrowRight' ? 1 : -1)
    if (view === 'vach' && sub && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) return VachReader.go(k, +sub, e.key === 'ArrowRight' ? 1 : -1)
    if (view === 'bhag' && sub && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) return BhagReader.go(k, +sub, e.key === 'ArrowRight' ? 1 : -1)
    if (view !== 'read' || !data?.[k - 1]) return
    if (e.key === 'ArrowRight' && k < data.length) location.hash = '#read/' + (k + 1)
    else if (e.key === 'ArrowLeft' && k > 1) location.hash = '#read/' + (k - 1)
})
// Only Shikshapatri and the quizzes need the database. Every other page opens without it.
function needsBook(view) {
    return ['shikshapatri', 'all', 'topic', 'read', 'quiz'].includes(view)
}
function openBook() {
    if (bookOpening) return
    bookOpening = true
    ShikshapatriDB.ready().then(async db => {
        topics = db.getTopics()
        data = db.getShlokas()
        quizzes = db.getQuizzes()
        // Vachanamrut quizzes come from a JSON file; wait briefly so a #quiz/ link to one still opens.
        const vachReady = VachReader.ready().catch(() => { })
        await Promise.race([vachReady, new Promise(r => setTimeout(r, 1500))])
        bookReady = true
        if ($('.book-wait')) render()
        await vachReady
        if (location.hash.startsWith('#quiz') && !activeQuiz) render()
    }).catch(err => {
        console.error('Failed to open Shikshapatri database:', err)
        bookFailed = true
        if ($('.book-wait')) render()
    })
}
let installEvent
window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault()
    installEvent = e
})
window.addEventListener('appinstalled', () => { $('#install')?.remove(); installEvent = null })
function closeNavPopover() {
    $('#nav-popover')?.remove()
    document.querySelectorAll('.nav-more-btn').forEach(b => b.setAttribute('aria-expanded', 'false'))
}
function toggleNavPopover(trigger, kind) {
    const existing = $('#nav-popover')
    if (existing) {
        const same = existing.dataset.kind === kind
        closeNavPopover()
        if (same) return
    }
    const musicIcon = svg('<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>')
    const items = kind === 'niyam'
        ? [
            ['#shangar/abhishek', sparkIcon, t('Shangar', 'શણગાર')],
            ['#puja', sunrise, t('Puja', 'પૂજા')],
            ['#kirtans', musicIcon, t('Kirtans', 'કીર્તન')]
        ]
        : [
            ['#play', gamepadIcon, t('Games', 'રમતો')],
            ['#watch', mediaIcon, t('Watch', 'નિહાળીએ')]
        ]
    const pop = document.createElement('div')
    pop.id = 'nav-popover'
    pop.dataset.kind = kind
    pop.className = 'nav-popover'
    pop.innerHTML = `<div class="nav-pop-backdrop"></div><div class="nav-pop-menu pop-count-${items.length}" role="menu">${items.map(([href, icon, label], idx) =>
        `<a role="menuitem" class="nav-pop-item nav-pop-${idx}" href="${href}"><span class="nav-pop-circle">${icon}</span><b>${label}</b></a>`
    ).join('')}</div>`
    pop.querySelector('.nav-pop-backdrop').onclick = closeNavPopover
    pop.querySelectorAll('a').forEach(a => a.onclick = closeNavPopover)
    document.body.append(pop)
    trigger.setAttribute('aria-expanded', 'true')
    const r = trigger.getBoundingClientRect()
    const menu = pop.querySelector('.nav-pop-menu')
    if (matchMedia('(min-width:1061px)').matches) {
        menu.style.left = Math.max(12, Math.min(window.innerWidth - 220, r.left)) + 'px'
        menu.style.top = (r.bottom + 8) + 'px'
    } else if (kind === 'play') {
        const cx = r.left + r.width / 2
        const clamped = Math.max(96, Math.min(window.innerWidth - 96, cx))
        menu.style.left = clamped + 'px'
    }
}
document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('#nav-popover')) closeNavPopover()
})
function setupNav(view) {
    closeNavPopover()
    const nav = $('nav')
    const section = gameList().some(([id]) => id === view) ? activitySection(view) : ['library', 'quiz', 'shikshapatri', 'topic', 'all', 'gita', 'vach', 'bhag'].includes(view) ? 'read' : view
    const niyamActive = ['nitya-kram', 'shangar', 'puja', 'kirtans'].includes(view)
    const playActive = ['play', 'watch'].includes(section)
    const link = (route, icon, name) => {
        const active = section === route
        return '<a href="#' + route + '" ' + (active ? 'class="active" aria-current="page"' : '') + '>' + icon + '<span>' + name + '</span></a>'
    }
    nav.innerHTML =
        link('home', home, t('Home', 'હોમ')) +
        '<button type="button" class="nav-more-btn' + (playActive ? ' active' : '') + '" data-pop="play" aria-haspopup="menu" aria-expanded="false" aria-controls="nav-popover">' +
        gamepadIcon + '<span>' + playTitle() + '</span></button>' +
        '<button type="button" class="nav-more-btn' + (niyamActive ? ' active' : '') + '" data-pop="niyam" aria-haspopup="menu" aria-expanded="false" aria-controls="nav-popover">' +
        sunrise + '<span>' + kramTitle() + '</span></button>' +
        link('read', book, t('Study', 'અભ્યાસ'))
    nav.querySelectorAll('.nav-more-btn').forEach(btn => {
        btn.onclick = e => {
            e.stopPropagation()
            toggleNavPopover(e.currentTarget, btn.dataset.pop)
        }
    })
}

if (typeof CloudSync !== 'undefined') {
    CloudSync.subscribe(s => {
        const card = $('#sync-card')
        if (card) {
            updateSyncCardInPlace(card, s)
            updateChatCard()
            const adminCard = $('#admin-card')
            if (s.isAdmin && !adminCard) {
                $('#sync-card')?.insertAdjacentHTML('afterend', adminCardHtml())
            } else if (!s.isAdmin && adminCard) {
                adminCard.remove()
            }
        }
    })
    window.addEventListener('sp-sync-applied', () => {
        lang = get('lang', 0)
        last = get('last', 1)
        applyTheme()
        try { window.dispatchEvent(new StorageEvent('storage', { key: 'sp-japa-count' })) } catch { }
        if (!activeQuiz) render()
    })
}

render()
window.onhashchange = () => { render(); scrollTo(0, 0) }
// The page and its pictures come first. The database and offline copy follow.
function afterLoad() {
    openBook()
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(e => console.warn('Offline reading unavailable', e))
}
if (document.readyState === 'complete') afterLoad()
else window.addEventListener('load', afterLoad, { once: true })
