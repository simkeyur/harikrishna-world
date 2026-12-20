const $ = s => document.querySelector(s), get = (k, d) => { try { return JSON.parse(localStorage.getItem('sp-' + k)) ?? d } catch { return d } }, save = (k, v) => { try { localStorage.setItem('sp-' + k, JSON.stringify(v)) } catch { } }
let lang = get('lang', 0), last = get('last', 1), topics = [], data = [], quizzes = [], vachQuizzes = [], backRoute = '', activeQuiz = null
const t = (a, b) => lang ? b : a, n = i => lang ? String(i).replace(/\d/g, x => '૦૧૨૩૪૫૬૭૮૯'[x]) : i
const art = i => '<div aria-hidden="true" class="art" style="--x:' + i % 3 * 50 + '%;--y:' + Math.floor(i / 3) * 50 + '%"></div>'
const svg = p => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' + p + '</svg>'
const book = svg('<path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15"/>'), home = svg('<path d="M3 10l9-8 9 8v11h-6v-7H9v7H3z"/>'), star = svg('<path fill="#ffcd43" stroke="#da8a10" d="M12 2l3.1 6.2 7 1-5 5 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5-5 7-1z"/>'), prevIcon = svg('<path d="M15 18l-6-6 6-6"/>'), nextIcon = svg('<path d="M9 18l6-6-6-6"/>'), quizIcon = svg('<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'), sparkIcon = svg('<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>')
const all = () => t('All Shlokas', 'બધા શ્લોક'), label = k => t('Shloka ', 'શ્લોક ') + n(k)
const topicTitle = x => lang ? x.title_gu : x.title_en
const shlokaKids = v => lang ? v.kids_gu : v.kids_en
const quizTitle = q => lang ? q.title_gu : q.title_en
const allQuizzes = () => quizzes.concat(vachQuizzes)
const quizRef = q => q.ref_en ? (lang ? q.ref_gu : q.ref_en) : label(q.shloka_id)
const quizHref = q => q.ref_href || '#read/' + q.shloka_id
const quizDesc = q => lang ? q.desc_gu : q.desc_en
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
// Thin sticky bar under the header: a back button and the current page's title.
function setSubnav(opts) {
    let bar = $('#subnav')
    if (!bar) {
        bar = document.createElement('div')
        bar.id = 'subnav'
        $('header').after(bar)
    }
    if (!opts) { bar.hidden = true; bar.innerHTML = ''; document.body.classList.remove('has-subnav'); return }
    bar.hidden = false
    document.body.classList.add('has-subnav')
    bar.innerHTML = '<div class="subnav-inner" role="navigation" aria-label="' + t('Page navigation', 'પાનાનું મેનુ') + '"><a class="subnav-back" href="' + opts.back + '">' + prevIcon + '<span>' + esc(opts.label) + '</span></a>' +
        '<strong class="subnav-title" aria-current="page"></strong></div>'
    bar.querySelector('.subnav-title').textContent = opts.title || ''
}
const darkQuery = matchMedia('(prefers-color-scheme: dark)')
function themeChoice() { const v = get('theme', 'system'); return ['system', 'light', 'dark'].includes(v) ? v : 'system' }
function applyTheme() {
    const dark = themeChoice() === 'dark' || (themeChoice() === 'system' && darkQuery.matches)
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    fixThemeColor()
}
function fixThemeColor() {
    const meta = $('meta[name="theme-color"]')
    if (meta && document.documentElement.dataset.theme === 'dark' && meta.content !== '#101815') meta.content = '#101815'
}
darkQuery.addEventListener?.('change', applyTheme)
new MutationObserver(fixThemeColor).observe(document.querySelector('meta[name="theme-color"]'), { attributes: true })
applyTheme()
function showInstall() {
    if (installEvent) { const e = installEvent; installEvent = null; e.prompt(); return }
    const dialog = document.createElement('dialog')
    dialog.innerHTML = '<h3>' + t('Add to Home Screen', 'હોમ સ્ક્રીન પર ઉમેરો') + '</h3><p><b>iPhone / iPad</b><br>' + t('Open this page in Safari. Tap Share, then Add to Home Screen. Turn on Open as Web App if shown and tap Add.', 'Safariમાં આ પાનું ખોલો. Share દબાવી Add to Home Screen પસંદ કરો. Open as Web App દેખાય તો ચાલુ કરો અને Add દબાવો.') + '</p><p><b>Android</b><br>' + t('Open the Chrome menu and choose Add to Home screen or Install app.', 'Chromeના મેનુમાં Add to Home screen કે Install app પસંદ કરો.') + '</p><button class="minor">' + t('Close', 'બંધ કરો') + '</button>'
    document.body.append(dialog); dialog.querySelector('button').onclick = () => dialog.close(); dialog.onclose = () => dialog.remove(); dialog.showModal()
}
function settingsPage() {
    const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone
    const choice = (name, value, current, label) => '<button type="button" class="seg' + (value === current ? ' on' : '') + '" aria-pressed="' + (value === current) + '" data-' + name + '="' + value + '">' + label + '</button>'
    return '<section class="settings"><h2>' + t('Settings', 'સેટિંગ્સ') + '</h2>' +
        '<div class="set-card"><h3>' + t('Language', 'ભાષા') + '</h3><div class="segs">' + choice('lang', '0', String(lang), 'English') + choice('lang', '1', String(lang), 'ગુજરાતી') + '</div></div>' +
        '<div class="set-card"><h3>' + t('Appearance', 'દેખાવ') + '</h3><p>' + t('Dark mode is easier on the eyes at night.', 'રાત્રે ડાર્ક મોડ આંખોને આરામ આપે છે.') + '</p><div class="segs">' +
        choice('theme', 'system', themeChoice(), t('Automatic', 'આપમેળે')) + choice('theme', 'light', themeChoice(), t('Light', 'લાઇટ')) + choice('theme', 'dark', themeChoice(), t('Dark', 'ડાર્ક')) + '</div></div>' +
        (installed ? '' : '<div class="set-card"><h3>' + t('Install the app', 'એપ ઇન્સ્ટોલ કરો') + '</h3><p>' + t('Add Harikrishna World to your home screen to use it like an app, even offline.', 'હરિકૃષ્ણ વર્લ્ડને હોમ સ્ક્રીન પર ઉમેરો, જેથી એપની જેમ ઑફલાઇન પણ વાપરી શકાય.') + '</p><button type="button" class="minor" id="install">' + svg('<path d="M12 3v12m-5-5 5 5 5-5M3 15v6h18v-6"/>') + ' ' + t('Add to Home Screen', 'હોમ સ્ક્રીન પર ઉમેરો') + '</button></div>') +
        '<div class="set-card"><h3>' + t('About', 'વિશે') + '</h3><p>' + t('A joyful Satsang app for kids. Gita and Bhagvatam from gitagyan.in; Vachanamrut from vachanamrutapp.', 'બાળકો માટે આનંદભરી સત્સંગ એપ. ગીતા અને ભાગવત gitagyan.in પરથી; વચનામૃત vachanamrutapp પરથી.') + '</p></div></section>'
}
function shuffle(arr) {
    const a = arr.slice()
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] }
    return a
}
function renderStars(count, max = 3) {
    return '<span class="quiz-stars" aria-label="' + count + ' / ' + max + ' stars">' + Array.from({ length: max }, (_, i) => '<span class="' + (i < count ? 'on' : 'off') + '">' + star + '</span>').join('') + '</span>'
}
function worldPage() {
    const gamepad = svg('<path d="M8 6h8q4 0 5 6l1 6q-1 4-6-2H8q-5 6-6 2l1-6q1-6 5-6Z"/><path d="M6 11h4m-2-2v4m7-1h.1M18 10h.1"/>')
    const tv = svg('<rect x="2" y="4" width="20" height="16" rx="4"/><path d="M10 9l5 3-5 3z"/>')
    const actions = [
        ['#play', 'play', gamepad, t('Play', 'રમીએ')],
        ['#read', 'read', book, t('Read', 'વાંચીએ')],
        ['#watch', 'watch', tv, t('Watch', 'નિહાળીએ')]
    ]
    return `
 <section class="world-hero">
  <img src="story.webp" fetchpriority="high" alt="${t('Bhagwan Swaminarayan teaching two children under a tree', 'વૃક્ષ નીચે બે બાળકોને સમજાવતા ભગવાન સ્વામિનારાયણ')}">
  <div class="world-intro">
   <h1>${t('Jay <span>Swaminarayan!</span>', 'જય <span>સ્વામિનારાયણ!</span>')}</h1>
   <p>${t('Hello, little bhakta! What shall we do today?', 'નાના ભક્તો, આજે શું કરીશું?')}</p>
   <div class="world-actions">${actions.map(([href, kind, icon, name]) =>
        `<a class="kid-btn kid-${kind}" href="${href}">${icon}<span>${name}</span></a>`).join('')}</div>
  </div>
 </section>
 <section class="world-section games" aria-labelledby="home-games">
  <div class="video-heading">
   <div><h2 id="home-games">${t('Let’s Play!','ચાલો રમીએ!')}${sparkIcon}</h2>
   <a href="#play">${t('All games','બધી રમતો')} →</a></div>
   ${stripControls()}
  </div>
  <div class="world-apps game-cards game-strip">${gameCards(true)}</div>
 </section>
 ${videoRow(playlists[0], true)}`
}

function activityPage(reading) {
    if (!reading) return `<section class="world-section"><h2>${t('Play', 'રમીએ')}${sparkIcon}</h2>
        <div class="world-apps game-cards">${gameCards()}</div></section>`
    const cards = [
        ['#shikshapatri', 0, t('Shikshapatri', 'શિક્ષાપત્રી'), t('Read 212 illustrated shlokas.', 'ચિત્રો સાથે ૨૧૨ શ્લોકો વાંચીએ.')],
        ['#gita', 4, t('Bhagavad Gita', 'ભગવદ્ ગીતા'), t('Read all 18 chapters and 700 shlokas.', 'બધા ૧૮ અધ્યાય અને ૭૦૦ શ્લોક વાંચીએ.')],
        ['#vach', 5, t('Vachanamrut', 'વચનામૃત'), t('Maharaj’s teachings in simple words.', 'મહારાજનો ઉપદેશ સરળ શબ્દોમાં.')],
        ['#bhag', 7, t('Bhagvatam', 'ભાગવતમ્'), t('Stories of Shri Krishna for kids.', 'બાળકો માટે શ્રીકૃષ્ણની લીલાઓ.')]
    ]
    return `<section class="world-section"><h2>${t('Read', 'વાંચીએ')}${sparkIcon}</h2>
 <div class="world-apps">${cards.map(([href, i, title, desc]) => {
        const tag = href ? 'a' : 'article'
        return `<${tag} ${href ? 'href="' + href + '"' : ''}>${art(i)}<div><h3>${title}</h3><p>${desc}</p>
   ${href ? '' : '<small>' + t('Coming soon', 'ટૂંક સમયમાં') + '</small>'}</div>${href ? nextIcon : ''}</${tag}>`
    }).join('')}</div></section>`
}

function stripControls() {
    return `<div class="video-controls">
    <button aria-label="${t('Scroll left', 'ડાબે ખસેડો')}">${prevIcon}</button>
    <button aria-label="${t('Scroll right', 'જમણે ખસેડો')}">${nextIcon}</button>
   </div>`
}

function videoRow(list, featured = false) {
    return `<section class="world-section videos" data-playlist="${list.id}">
  <div class="video-heading"><div><h2>${esc(t(...list.title))}</h2>
   ${featured ? '<a href="#watch">Bal Ghanshyam Toons · ' + t('All playlists', 'બધી પ્લેલિસ્ટ') + ' →</a>' : ''}</div>
   ${stripControls()}
  </div>
  <div class="video-strip${list.shorts ? ' shorts' : ''}">${list.videos.map(([id, en, gu]) =>
        `<button data-video="${id}" title="${esc(t(en, gu))}"><span><img loading="lazy" alt="" src="https://i.ytimg.com/vi/${id}/${list.shorts ? 'oar2.jpg' : 'hqdefault.jpg'}"${list.shorts ? ` onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='https://i.ytimg.com/vi/${id}/hqdefault.jpg'}"` : ''}></span><b class="video-title">${esc(t(en, gu))}</b></button>`
    ).join('')}</div>
 </section>`
}

function openVideo(button) {
    const id = button.dataset.video
    const isShort = !!button.closest('.shorts')
    const title = button.getAttribute('title') || button.textContent.trim()
    const dialog = document.createElement('dialog')
    dialog.className = 'movie' + (button.closest('.shorts') ? ' portrait' : '')
    dialog.className = 'movie' + (isShort ? ' portrait' : '')
    dialog.setAttribute('aria-label', title)
    dialog.innerHTML = `<div class="movie-head"><b>${esc(title)}</b><button type="button" class="minor">${t('Close', 'બંધ કરો')} ×</button></div>
  <div class="movie-frame"><iframe title="${esc(title)}" src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&hl=${lang ? 'gu' : 'en'}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>
  <div class="movie-frame"></div>
  <div class="movie-foot"><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">${t('Open on YouTube', 'YouTube પર જુઓ')} ↗</a></div>`
    document.body.append(dialog)
    dialog.querySelector('button').onclick = () => dialog.close()
    dialog.onclick = e => { if (e.target === dialog) dialog.close() }
    dialog.onclose = () => dialog.remove()
    dialog.showModal()
    requestAnimationFrame(() => {
        const frame = dialog.querySelector('.movie-frame')
        if (!frame) return
        const rect = frame.getBoundingClientRect()
        const iframe = document.createElement('iframe')
        iframe.title = title
        if (rect.width > 0 && rect.height > 0) {
            iframe.width = Math.round(rect.width)
            iframe.height = Math.round(rect.height)
        }
        iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'
        iframe.referrerPolicy = 'strict-origin-when-cross-origin'
        iframe.allowFullscreen = true
        iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&hl=${lang ? 'gu' : 'en'}`
        frame.append(iframe)
    })
}

function mountCarousels() {
    document.querySelectorAll('.games, .videos').forEach(row => {
        const strip = row.querySelector('.game-strip, .video-strip')
        const [left, right] = row.querySelectorAll('.video-controls button')
        const update = () => {
            left.disabled = strip.scrollLeft <= 1
            right.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1
            left.parentElement.hidden = strip.clientWidth >= strip.scrollWidth - 1
        }
        const step = direction => {
            if (!row.classList.contains('games')) return strip.scrollBy({left: direction * strip.clientWidth * .85})
            const cards = [...strip.children]
            const offsets = cards.map(card => card.offsetLeft - cards[0].offsetLeft)
            const target = direction > 0
                ? offsets.find(x => x > strip.scrollLeft + 1)
                : offsets.reverse().find(x => x < strip.scrollLeft - 1)
            if (target !== undefined) strip.scrollTo({left: target})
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
        update()
    })
}
function fadeTitle(title) {
    title.classList.toggle('overflowing', title.scrollWidth > title.clientWidth)
}
const stripObserver = new ResizeObserver(entries => {
    for (const { target } of entries) {
        if (target.matches('.video-title')) fadeTitle(target)
        else target.refreshControls()
    }
})
document.fonts?.addEventListener('loadingdone', () => {
    document.querySelectorAll('.video-title').forEach(fadeTitle)
})

function render() {
    HarikrishaGems.unmount()
    MemoryMatch.unmount()
    PicturePuzzle.unmount()
    ShriHariShangar.unmount()
    stripObserver.disconnect()
    $('dialog.movie')?.close()
    let [view, id, sub] = location.hash.slice(1).split('/'), k = +id
    if (view === 'read' && !id) view = 'library'
    if (view === 'stars') { view = 'quiz'; id = undefined; k = 0 }
    if (![...gameList().map(([id]) => id), 'library', 'home', 'play', 'watch', 'shikshapatri', 'all', 'topic', 'read', 'gita', 'vach', 'bhag', 'settings'].includes(view) || view === 'topic' && !topics[k] || view === 'read' && !data[k - 1] || (view === 'quiz' && id && !allQuizzes().find(q => q.id === k))) view = 'home'
    const isQuizPlay = view === 'quiz' && !!id && k > 0
    const gitaVerse = (view === 'gita' || view === 'vach' || view === 'bhag') && k > 0 && sub !== undefined ? +sub : undefined
    document.documentElement.lang = lang ? 'gu' : 'en'
    document.body.dataset.view = isQuizPlay ? 'quiz-play' : gitaVerse !== undefined ? 'read' : view
    $('header').innerHTML = '<a class="brand" href="#home"><img src="harikrishna-world.webp" width="660" height="220" alt="Harikrishna World" lang="en"></a><nav></nav><div class="lang">' + ['English', 'ગુજરાતી'].map((v, i) => '<button class="' + (lang === i ? 'on' : '') + '" aria-pressed="' + (lang === i) + '" onclick="switchLang(' + i + ')">' + v + '</button>').join('') + '</div>'
    $('footer').innerHTML = ''
    if (view !== 'read' && gitaVerse === undefined) {
        backRoute = view === 'topic' ? '#topic/' + k : isQuizPlay ? '#quiz' : view === 'library' ? '#read' : '#' + view
        document.body.style.removeProperty('--topic-bg')
        $('meta[name="theme-color"]')?.setAttribute('content', '#fffdf7')
    }
    setSubnav(null)
    setupNav(view); renderSliderDock(view, k, gitaVerse); syncStickyOffset(); const main = $('main')
    if (view === 'home' || view === 'watch') {
        activeQuiz = null
        main.innerHTML = view === 'home' ? worldPage() : '<div class="title"><h2>' + t('Watch', 'નિહાળીએ') + '</h2><small>Bal Ghanshyam Toons</small></div>' + playlists.map(list => videoRow(list)).join('')
        mountCarousels()
    } else if (view === 'settings') {
        activeQuiz = null
        main.innerHTML = settingsPage()
        main.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => switchLang(+b.dataset.lang))
        main.querySelectorAll('[data-theme]').forEach(b => b.onclick = () => { save('theme', b.dataset.theme); applyTheme(); render() })
        if ($('#install')) $('#install').onclick = showInstall
    } else if (view === 'library' || view === 'play') {
        activeQuiz = null
        main.innerHTML = activityPage(view === 'library')
    } else if (view === 'words') {
        activeQuiz = null
        WordHunt.mount(main)
    } else if (view === 'shangar') {
        activeQuiz = null
        ShriHariShangar.mount(main)
    } else if (view === 'puzzle') {
        activeQuiz = null
        PicturePuzzle.mount(main)
    } else if (view === 'memory') {
        activeQuiz = null
        MemoryMatch.mount(main)
    } else if (view === 'gems') {
        activeQuiz = null
        HarikrishaGems.mount(main)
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
        setSubnav({ back: '#read', label: t('Read', 'વાંચીએ'), title: t('Shikshapatri', 'શિક્ષાપત્રી') })
        main.innerHTML = '<section class="hero"><div class="intro"><h1>' + t('Shikshapatri <span>for Kids</span>', 'બાળકો માટે <span>શિક્ષાપત્રી</span>') + '</h1><p>' + t('Discover all 212 shlokas of Bhagwan Swaminarayan in simple words.', 'ભગવાન સ્વામિનારાયણના બધા ૨૧૨ શ્લોકો સરળ ભાષામાં સમજીએ.') + '</p><a class="cta" href="#read/' + last + '">' + book + (last > 1 ? t('Continue at ', 'આગળ વાંચો ') + label(last) : t('Start Reading', 'વાંચવાનું શરૂ કરીએ')) + '</a></div></section><div class="title"><h2>' + t('Explore by Topic', 'વિષય પ્રમાણે વાંચીએ') + '</h2><a href="#all">' + t('View all 212', 'બધા ૨૧૨ જુઓ') + '</a></div><div class="grid">' + topics.map((x, i) => '<a class="card" style="background:' + x.color + '" href="#topic/' + i + '">' + art(i) + '<div><h3>' + topicTitle(x) + '</h3><small>' + t('Shlokas ', 'શ્લોક ') + n(x.start_shloka) + ' - ' + n(x.end_shloka) + '</small></div></a>').join('') + '</div>'
    } else if (view === 'read') {
        activeQuiz = null
        last = k; save('last', k)
        let v = data[k - 1], i = v.topic_id, x = topics[i]
        document.body.style.setProperty('--topic-bg', x.color)
        $('meta[name="theme-color"]')?.setAttribute('content', x.color)
        let backHref = backRoute || ('#topic/' + i), orig = lang ? v.orig_gu : v.orig_en
        const backLabel = backHref.startsWith('#topic/') ? topicTitle(topics[+backHref.split('/')[1]] || x) : backHref === '#all' ? all() : backHref.startsWith('#quiz') ? t('Quiz Time', 'ક્વિઝ રમીએ') : t('Shikshapatri', 'શિક્ષાપત્રી')
        setSubnav({ back: backHref, label: backLabel, title: label(k) })
        main.innerHTML = '<div class="reader"><article class="page"><h2>' + label(k) + '</h2>' + (v.is_adult_rule ? '<small>' + t('Read together · A rule for adults', 'સાથે વાંચીએ · વડીલો માટેનો નિયમ') + '</small>' : '') + '<div class="shloka-sa"><pre lang="sa"></pre></div>' + scene(v) + '<p>' + shlokaKids(v) + '</p>' + (orig ? '<div class="orig-trans"><small>' + t('Original English translation', 'મૂળ ગુજરાતી ભાષાંતર') + '</small><p lang="' + (lang ? 'gu' : 'en') + '"></p></div>' : '') + '<div class="prompt"><b>' + t('Let’s talk', 'ચાલો વાત કરીએ') + '</b>' + question(v, x) + '</div></article></div>'
        $('pre').textContent = v.sanskrit
        if (orig) $('.orig-trans p').textContent = orig
        bindSwipe(dir => { const to = k + dir; if (to >= 1 && to <= data.length) location.hash = '#read/' + to })
    } else if (view === 'quiz' && !isQuizPlay) {
        activeQuiz = null
        renderQuizHub(main)
    } else if (isQuizPlay) {
        if (!activeQuiz || activeQuiz.quiz.id !== k) {
            startQuiz(k)
        } else {
            renderQuizPlay(main)
        }
    } else {
        activeQuiz = null
        let title = view === 'topic' ? topicTitle(topics[k]) : all()
        setSubnav({ back: view === 'topic' ? '#shikshapatri' : '#shikshapatri', label: t('Shikshapatri', 'શિક્ષાપત્રી'), title })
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
function renderQuizHub(main) {
    const prog = ShikshapatriDB.getQuizProgress()
    const quizCard = qz => {
        const p = prog.byQuiz[qz.id]
        const bestText = p ? t('Best ', 'શ્રેષ્ઠ ') + n(p.bestCorrect) + '/' + n(p.bestTotal) + ' (' + n(p.bestPct) + '%)' : t('Not played yet', 'હજી રમ્યા નથી')
        return '<a class="quiz-card" style="background:' + qz.color + '" href="#quiz/' + qz.id + '"><div class="quiz-card-top"><span class="quiz-num">' + t('Quiz ', 'ક્વિઝ ') + n(qz.sort_order) + '</span>' + renderStars(p ? p.bestStars : 0) + '</div><div class="quiz-card-main"><div class="quiz-card-text"><h3>' + esc(quizTitle(qz)) + '</h3><p>' + esc(quizDesc(qz)) + '</p><div class="quiz-card-foot"><span>' + n(qz.question_count) + ' ' + t('Questions', 'પ્રશ્નો') + ' · ' + (qz.range || n(qz.start_shloka) + '-' + n(qz.end_shloka)) + '</span><span class="' + (p ? 'quiz-best' : '') + '">' + bestText + '</span></div></div><div aria-hidden="true" class="quiz-card-art" style="--x:' + (qz.vach ? 5 : qz.topic_id) % 3 * 50 + '%;--y:' + Math.floor((qz.vach ? 5 : qz.topic_id) / 3) * 50 + '%"></div></div></a>'
    }
    const maxStars = allQuizzes().length * 3
    const recentHtml = prog.recentSessions.length ? '<div class="quiz-recent"><h3>' + t('Recent Quiz Scores', 'તાજેતરના સ્કોર') + '</h3><div class="quiz-recent-list">' + prog.recentSessions.map(s => {
        const qz = allQuizzes().find(q => q.id === s.quiz_id)
        if (!qz) return ''
        const pct = Math.round(s.correct_count / Math.max(1, s.total_questions) * 100)
        return '<div class="quiz-recent-row"><span>' + esc(quizTitle(qz)) + '</span><span>' + n(s.correct_count) + ' / ' + n(s.total_questions) + ' (' + n(pct) + '%) ' + renderStars(s.stars_earned) + '</span></div>'
    }).join('') + '</div></div>' : ''
    main.innerHTML = gameMenu('quiz') + '<p style="margin:0 0 8px;color:#466057;font-weight:600">' + t('Choose a quiz and earn stars. More quizzes are coming soon!', 'ક્વિઝ પસંદ કરો અને તારા મેળવો. ટૂંક સમયમાં નવી ક્વિઝ આવશે!') + '</p><div class="quiz-stats"><div class="stat-card"><b>' + n(prog.totalStars) + ' / ' + n(maxStars) + '</b><small>' + t('Stars Earned', 'મેળવેલા તારા') + '</small></div><div class="stat-card"><b>' + n(prog.completedCount) + ' / ' + n(allQuizzes().length) + '</b><small>' + t('Quizzes Played', 'રમેલી ક્વિઝ') + '</small></div><div class="stat-card"><b>' + n(prog.accuracy) + '%</b><small>' + t('Accuracy', 'ચોકસાઈ') + '</small></div><div class="stat-card"><b>' + n(prog.totalAnswered) + '</b><small>' + t('Answered', 'આપેલા જવાબ') + '</small></div></div><h3 class="collection-title">' + t('Shikshapatri', 'શિક્ષાપત્રી') + '</h3><div class="quiz-grid">' + quizzes.map(quizCard).join('') + '</div>' + (vachQuizzes.length ? '<h3 class="collection-title">' + t('Vachanamrut', 'વચનામૃત') + '</h3><div class="quiz-grid">' + vachQuizzes.map(quizCard).join('') + '</div>' : '') + recentHtml
}
async function startQuiz(quizId) {
    const qz = allQuizzes().find(q => q.id === quizId)
    if (!qz) return
    let rawQuestions
    try { rawQuestions = qz.vach ? await VachReader.quizQuestions(qz.vach) : ShikshapatriDB.getQuizQuestions(quizId) }
    catch { $('main').innerHTML = gameMenu('quiz', quizTitle(qz)) + '<p class="gita-loading">' + t('Could not load this quiz. Please check your connection and try again.', 'ક્વિઝ લોડ થઈ શકી નથી. કનેક્શન તપાસીને ફરી પ્રયાસ કરો.') + '</p>'; return }
    if (location.hash !== '#quiz/' + quizId) return
    const shuffledQuestions = shuffle(rawQuestions).map(q => ({ ...q, options: shuffle(q.options) }))
    activeQuiz = {
        quiz: qz,
        questions: shuffledQuestions,
        index: 0,
        selectedOptionId: null,
        answers: [],
        correctCount: 0,
        sessionId: null,
        done: false
    }
    renderQuizPlay($('main'))
    const sid = await ShikshapatriDB.startQuizSession(quizId, shuffledQuestions.length)
    if (activeQuiz && activeQuiz.quiz.id === quizId) activeQuiz.sessionId = sid
}
function renderQuizPlay(main) {
    const st = activeQuiz, qz = st.quiz
    if (!st.questions.length) {
        main.innerHTML = gameMenu('quiz', quizTitle(qz)) + '<div class="quiz-play"><div class="quiz-result" style="background:' + qz.color + '"><h3>' + t('No questions yet', 'હજી પ્રશ્નો નથી') + '</h3></div></div>'
        return
    }
    if (st.done) {
        const total = st.questions.length
        const pct = Math.round(st.correctCount / Math.max(1, total) * 100)
        const stars = ShikshapatriDB.starsForScore(st.correctCount, total)
        const msg = qz.vach
            ? (pct >= 80 ? t('Wonderful! You really know these Vachanamruts well.', 'શાબાશ! તમને આ વચનામૃત ખૂબ સરસ આવડે છે.') : pct >= 50 ? t('Great job! Play again for a new set of questions.', 'ખૂબ સરસ! નવા પ્રશ્નો માટે ફરી રમો.') : t('Nice try! Read the Vachanamruts and try once more.', 'સરસ પ્રયાસ! વચનામૃત વાંચીને ફરી રમો.'))
            : pct >= 80 ? t('Wonderful! You really know these shlokas well.', 'શાબાશ! તમને આ શ્લોકો ખૂબ સરસ આવડે છે.') : pct >= 50 ? t('Great job! Play again to earn all 3 stars.', 'ખૂબ સરસ! ૩ તારા મેળવવા ફરી પ્રયાસ કરો.') : t('Nice try! Read the shlokas and try once more.', 'સરસ પ્રયાસ! શ્લોકો વાંચીને ફરી રમો.')
        const nextQz = (qz.vach ? vachQuizzes : quizzes).find(q => q.sort_order === qz.sort_order + 1)
        const reviewHtml = st.answers.map(a => '<div class="quiz-review-item"><span class="quiz-mark ' + (a.isCorrect ? 'ok' : 'no') + '">' + (a.isCorrect ? '✓' : '✕') + '</span><span><b>' + esc(a.ref) + ':</b> ' + esc(lang ? a.questionGu : a.questionEn) + '</span></div>').join('')
        main.innerHTML = gameMenu('quiz', quizTitle(qz)) + '<div class="quiz-play"><div class="quiz-result" style="background:' + qz.color + '">' + renderStars(stars) + '<div class="quiz-score-big">' + n(st.correctCount) + ' / ' + n(total) + '</div><div class="quiz-chip">' + n(pct) + '% · ' + esc(quizTitle(qz)) + '</div><p>' + msg + '</p><div class="quiz-result-actions"><button type="button" class="cta" id="quiz-retry">' + t('Play Again (Shuffled)', 'ફરી રમો (નવો ક્રમ)') + '</button>' + (nextQz ? '<a class="nav-pill" href="#quiz/' + nextQz.id + '"><span>' + t('Next Quiz', 'આગળની ક્વિઝ') + '</span>' + nextIcon + '</a>' : '') + '<a class="nav-pill" href="#quiz"><span>' + t('All Quizzes', 'બધી ક્વિઝ') + '</span></a></div><div class="quiz-review">' + reviewHtml + '</div></div></div>'
        $('#quiz-retry').onclick = () => startQuiz(qz.id)
        return
    }
    const q = st.questions[st.index], total = st.questions.length, answered = st.selectedOptionId !== null
    const pct = Math.round(((st.index + (answered ? 1 : 0)) / total) * 100)
    const diffLabel = q.difficulty === 3 ? t('Challenge', 'પડકાર') : q.difficulty === 2 ? t('Medium', 'મધ્યમ') : t('Easy', 'સરળ')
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
    const explainHtml = answered ? '<div class="quiz-explain ' + (wasRight ? '' : 'is-wrong') + '"><div class="quiz-explain-head"><b>' + (wasRight ? t('Great job! Correct answer!', 'શાબાશ! સાચો જવાબ!') : t('Good try! Here is why:', 'સરસ પ્રયાસ! સાચી સમજ:')) + '</b><a class="link" href="' + quizHref(q) + '">' + t('Read ', 'વાંચો ') + esc(quizRef(q)) + '</a></div><p>' + esc(lang ? q.explanation_gu : q.explanation_en) + '</p></div><div class="quiz-next-row"><button type="button" class="cta" id="quiz-next">' + (st.index < total - 1 ? t('Next Question', 'આગળનો પ્રશ્ન') + nextIcon : t('See My Score', 'મારો સ્કોર જુઓ') + nextIcon) + '</button></div>' : ''
    main.innerHTML = gameMenu('quiz', quizTitle(qz)) + '<div class="quiz-play"><div class="quiz-prog-wrap"><div class="quiz-prog-meta"><span>' + t('Question ', 'પ્રશ્ન ') + n(st.index + 1) + ' / ' + n(total) + '</span><span>' + t('Score: ', 'સ્કોર: ') + n(st.correctCount) + '</span></div><div class="quiz-prog-bar"><div class="quiz-prog-fill" style="width:' + pct + '%"></div></div></div><div class="quiz-panel" style="background:' + qz.color + '"><div class="quiz-meta-row"><span class="quiz-chip">' + esc(quizRef(q)) + '</span><span class="quiz-chip">' + diffLabel + '</span></div><div class="quiz-q">' + esc(lang ? q.question_gu : q.question_en) + '</div><div class="quiz-opts">' + optsHtml + '</div>' + explainHtml + '</div></div>'
    if (!answered) {
        main.querySelectorAll('.quiz-opt').forEach(btn => {
            btn.onclick = async () => {
                const optId = +btn.dataset.opt
                const chosen = q.options.find(o => o.id === optId)
                if (!chosen || st.selectedOptionId !== null) return
                st.selectedOptionId = optId
                const isCorrect = !!chosen.is_correct
                if (isCorrect) st.correctCount += 1
                st.answers.push({ shlokaId: q.shloka_id, ref: quizRef(q), questionEn: q.question_en, questionGu: q.question_gu, isCorrect })
                renderQuizPlay(main)
                await ShikshapatriDB.recordQuizResponse({ sessionId: st.sessionId, quizId: qz.id, shlokaId: q.shloka_id, questionId: q.id, selectedOptionId: optId, isCorrect })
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
                if (st.sessionId != null) await ShikshapatriDB.completeQuizSession(st.sessionId, st.correctCount, total)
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
function switchLang(i) { let q = $('input')?.value; lang = i; save('lang', i); render(); if (q) { $('input').value = q; $('input').oninput() } }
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
ShikshapatriDB.ready().then(db => {
    topics = db.getTopics()
    data = db.getShlokas()
    quizzes = db.getQuizzes()
    // Vachanamrut quizzes come from a JSON file; wait briefly so a #quiz/ link to one still opens.
    const vachReady = VachReader.ready().then(() => { vachQuizzes = VachReader.quizzes() }).catch(() => {})
    let started = false
    const start = () => { if (started) return; started = true; render(); window.onhashchange = () => { render(); scrollTo(0, 0) } }
    vachReady.then(() => { if (started && location.hash === '#quiz') render() })
    Promise.race([vachReady, new Promise(r => setTimeout(r, 1500))]).then(start)
}).catch(err => {
    console.error('Failed to open Shikshapatri database:', err)
    $('main').innerHTML = '<p style="text-align:center;padding:40px 20px">' + t('Could not load the Shikshapatri database. Please refresh and try again.', 'શિક્ષાપત્રી ડેટાબેઝ લોડ થઈ શક્યો નથી. કૃપા કરીને ફરીથી પ્રયાસ કરો.') + '</p>'
})

let installEvent
window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault()
    installEvent = e
})
window.addEventListener('appinstalled', () => { $('#install')?.remove(); installEvent = null })
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(e => console.warn('Offline reading unavailable', e))

function setupNav(view) {
    const nav = $('nav')
    const watch = svg('<rect x="2" y="4" width="20" height="16" rx="4"/><path d="M10 9l5 3-5 3z"/>')
    const play = svg('<path d="M8 6h8q4 0 5 6l1 6q-1 4-6-2H8q-5 6-6 2l1-6q1-6 5-6Z"/><path d="M6 11h4m-2-2v4m7-1h.1M18 10h.1"/>')
    const tabs = [
        ['home', home, t('Home', 'હોમ')],
        ['play', play, t('Play', 'રમીએ')],
        ['read', book, t('Read', 'વાંચીએ')],
        ['watch', watch, t('Watch', 'નિહાળીએ')],
        ['settings', svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v2.6M12 18.9v2.6M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M2.5 12h2.6M18.9 12h2.6M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8"/>'), t('Settings', 'સેટિંગ્સ')]
    ]
    const section = gameList().some(([id]) => id === view) ? 'play' : ['library', 'shikshapatri', 'topic', 'all', 'gita', 'vach', 'bhag'].includes(view) ? 'read' : view
    nav.innerHTML = tabs.map(([route, icon, name]) => {
        const active = section === route
        return '<a href="#' + route + '" ' + (active ? 'class="active" aria-current="page"' : '') + '>' + icon + '<span>' + name + '</span></a>'
    }).join('')
}
