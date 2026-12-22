const NityaPuja = (() => {
    let root, state, clock, closing, music

    const MALA = 108, DHYAN_MS = 120000, SHLOKAS = 5
    // Beads each counting step asks for. Pradakshina has no fixed number.
    const TARGET = { 7: 5 * MALA, 8: MALA, 9: 1, 10: 6 }

    const day = () => {
        const d = new Date()
        return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000
    }
    const fresh = () => ({ day: day(), step: 1, part: 0, line: 0, counts: {}, checks: {}, verse: 0 })
    const persist = () => save('puja', state)
    const rows = text => text.split('\n').map(x => x.trim())
    const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

    // One entry per puja step; steps 5 and 11 hold several moments. Text is [English, Gujarati].
    const steps = [
        [{ kind: 'ticks', pose: 0, title: ['Good morning', 'સુપ્રભાત'],
            say: ['Wake up before sunrise. Think of Bhagwan for two minutes, then brush and bathe.', 'સૂર્યોદય પહેલાં ઊઠો. બે મિનિટ ભગવાનનું ધ્યાન કરો, પછી દાતણ અને સ્નાન કરો.'],
            items: [['I woke up and remembered Bhagwan', 'ઊઠીને ભગવાનનું ધ્યાન કર્યું'], ['I brushed and bathed', 'દાતણ અને સ્નાન કર્યાં']] }],
        [{ kind: 'ticks', pose: 0, title: ['Puja clothes', 'પૂજાનાં વસ્ત્રો'],
            say: ['Put on the clean clothes you keep just for puja.', 'માત્ર પૂજા માટે રાખેલાં સ્વચ્છ વસ્ત્રો પહેરો.'],
            items: [['My puja clothes are ready', 'પૂજાનાં વસ્ત્રો તૈયાર છે']] }],
        [{ kind: 'ticks', pose: 2, title: ['Sit on your asan', 'આસન પર બેસો'],
            say: ['Put your wrapped puja on a second mat in front of you.', 'સામે બીજા આસન પર બંધ પૂજા મૂકો.'],
            items: [['I am facing north or east', 'ઉત્તર કે પૂર્વ તરફ મોં રાખ્યું'], ['My puja is still wrapped', 'પૂજા હજી બંધ છે']] }],
        [{ kind: 'ticks', pose: 1, title: ['Tilak-Chandlo', 'તિલક-ચાંદલો'],
            say: ['Boys: tilak and chandlo on the forehead, chest and both arms. Girls: a chandlo on the forehead.', 'બાળકો: કપાળે, છાતી પર અને બંને ભુજા પર તિલક-ચાંદલો. બાલિકાઓ: માત્ર કપાળે ચાંદલો.'],
            items: [['I applied my chandlo', 'ચાંદલો કર્યો']] }],
        [
            { kind: 'dhyan', pose: 2, title: ['Dhyan', 'ધ્યાન'],
                say: ['Sit cross-legged. Close your eyes. “I am the atma. Bhagwan is always with me.”', 'પલાંઠી વાળો. આંખો બંધ કરો. “હું આત્મા છું. ભગવાન સદા મારી સાથે છે.”'] },
            { kind: 'mansi', pose: 2, title: ['Mansi Puja', 'માનસી પૂજા'],
                say: ['Close your eyes and serve Maharaj in your mind, with love.', 'આંખો બંધ કરી મનમાં મહારાજની પ્રેમથી સેવા કરો.'] },
            { kind: 'open', pose: 0, title: ['Open your puja', 'પૂજા ખોલીએ'], next: ['Fold hands and begin', 'હાથ જોડીને શરૂ કરીએ'],
                say: ['Arrange the murtis. Fold your hands and get ready to invite Bhagwan.', 'મૂર્તિઓ ગોઠવો. હાથ જોડી ભગવાનને પધારવા વિનંતી કરવા તૈયાર થાઓ.'] }
        ],
        [{ kind: 'mantra', pose: 0, title: ['Ahvan Mantra', 'આહ્વાન મંત્ર'], from: 0,
            say: ['Invite Bhagwan to come into your puja.', 'ભગવાનને પૂજામાં પધારવા પ્રાર્થના કરો.'] }],
        [{ kind: 'count', pose: 3, title: ['Mala Jap', 'માળાજાપ'],
            say: ['Say “Swaminarayan” for each bead. Do five, seven or more malas.', 'દરેક મણકે “સ્વામિનારાયણ” બોલો. પાંચ, સાત કે વધુ માળા ફેરવો.'] }],
        [{ kind: 'count', pose: 4, title: ['Tap-ni Mala', 'તપની માળા'],
            say: ['Remember Nilkanth Varni. Stand on one leg with both hands up for one mala.', 'નીલકંઠ વર્ણીનું તપ યાદ કરો. એક પગે, બંને હાથ ઊંચા રાખી એક માળા ફેરવો.'] }],
        [{ kind: 'count', pose: 5, title: ['Pradakshina', 'પ્રદક્ષિણા'],
            say: ['Walk around your puja while turning your mala. Bhagwan is the center of my life.', 'માળા ફેરવતાં પૂજાની પ્રદક્ષિણા કરો. ભગવાન મારા જીવનના કેન્દ્ર છે.'] }],
        [{ kind: 'count', pose: 6, title: ['Dandvat Pranam', 'દંડવત્ પ્રણામ'],
            say: ['Five dandvats with the prayer, then a sixth for forgiveness. Girls: panchang pranam.', 'શ્લોક બોલતાં પાંચ દંડવત્, પછી ક્ષમા માટે છઠ્ઠો. બાલિકાઓ: પંચાંગ પ્રણામ.'] }],
        [
            { kind: 'prayer', pose: 0, title: ['Prayer', 'પ્રાર્થના'],
                say: ['Sit down again, fold your hands and pray with love.', 'આસન પર ફરી બેસો. હાથ જોડીને ભાવથી પ્રાર્થના કરો.'] },
            { kind: 'mantra', pose: 0, title: ['Kshama-Yachana', 'ક્ષમાયાચના'], from: 3,
                say: ['Ask forgiveness. Then touch each murti’s feet and touch your eyes.', 'ક્ષમા માગો. પછી દરેક મૂર્તિનો ચરણસ્પર્શ કરી આંખે સ્પર્શ કરો.'] }
        ],
        [{ kind: 'mantra', pose: 0, title: ['Visarjan Mantra', 'વિસર્જન મંત્ર'], from: 1, next: ['Close puja', 'પૂજા બંધ કરીએ'],
            say: ['Say the mantra, then gather the murtis in order.', 'મંત્ર બોલો, પછી મૂર્તિઓ ક્રમમાં ભેગી કરો.'] }],
        [{ kind: 'shloka', pose: 7, title: ['Shikshapatri', 'શિક્ષાપત્રી વાંચન'],
            say: ['Read at least five shlokas.', 'ઓછામાં ઓછાં પાંચ આજ્ઞાવચનો વાંચો.'] }],
        [{ kind: 'ticks', pose: 8, title: ['After puja', 'પૂજા પછી'], next: ['Finish', 'પૂર્ણ કરીએ'],
            say: ['Now go and bow to everyone at home.', 'હવે ઘરમાં સૌને પ્રણામ કરો.'],
            items: [['Darshan, dandvat and prayer at home mandir', 'ઘરમંદિરમાં દર્શન, દંડવત્ અને પ્રાર્થના'], ['Panchang pranam to my parents', 'માતા-પિતાને પંચાંગ પ્રણામ'], ['Greet my family with Jay Swaminarayan', 'પરિવારને પ્રણામ અને જય સ્વામિનારાયણ']] }],
        [{ kind: 'end', pose: 0, title: ['Jay Swaminarayan!', 'જય સ્વામિનારાયણ!'] }]
    ]
    const END = steps.length

    const mansi = [
        [['Wake', 'જગાડો'], 'M12 3v3M5 7l2 2M19 7l-2 2M3 18h18M7 18a5 5 0 0 1 10 0'],
        [['Bathe', 'સ્નાન'], 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11Z'],
        [['Dress', 'શણગાર'], 'M8 4 3 8l3 3 1-1v10h10V10l1 1 3-3-5-4c-1 3-7 3-8 0Z'],
        [['Thal', 'થાળ'], 'M3 12h18a9 8 0 0 1-18 0ZM8 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4'],
        [['Aarti', 'આરતી'], 'M12 3c3 4 3 7 0 8-3-1-3-4 0-8ZM5 14h14l-3 5H8Z']
    ]

    const say = pair => pair[lang]
    const now = () => steps[state.step - 1][state.part]
    const tickItems = m => m.kind === 'mansi' ? mansi : m.items
    const tickKey = i => state.step + '-' + i
    const icon = path => svg(`<path d="${path}"/>`)
    const kid = i => `<img class="np-kid" src="games/nitya-puja/pose-${i}.webp" alt="">`
    const boardImg = () => `<img src="games/nitya-puja/board.webp" alt="${t('Harikrishna Maharaj with tulsi and dry fruit prasad', 'તુલસી અને સૂકા મેવાના પ્રસાદ સાથે હરિકૃષ્ણ મહારાજ')}">`
    // The puja is unwrapped at the end of step 5 and wrapped again after Visarjan.
    const isOpen = () => state.step === 5 && state.part === 2 || state.step > 5 && state.step < 13

    function mantra(m) {
        const [gu, en, meanGu, meanEn] = pujaGuide[state.step - 1].slice(1 + m.from)
        const roman = rows(en)
        return { lines: rows(gu).map((line, i) => [line, roman[i]]), meaning: t(meanEn, meanGu) }
    }

    // The prayer follows the first blank line of the guide text; show it one sentence at a time.
    const prayer = () => t(pujaGuide[10][2], pujaGuide[10][1]).split(/\n\s*\n/)[1].trim().replace(/^"|"$/g, '').split(/(?<=\.)\s+/)

    // Reading runs through the Shikshapatri in order and wraps to the start.
    // 'puja-shloka' keeps the next one to read across days; state.first is where today began.
    function ensureFirstShloka() {
        if (Number.isInteger(state.first) && state.first >= 0 && state.first < data.length) return state.first
        const nextId = Number(get('puja-shloka', 1)) || 1
        const idx = data.findIndex(v => v.id >= nextId)
        state.first = idx >= 0 ? idx : 0
        persist()
        return state.first
    }
    function shloka(offset = state.verse) {
        const first = ensureFirstShloka()
        return data[(first + offset) % data.length]
    }
    function markShlokaRead(offset) {
        const first = ensureFirstShloka()
        const readCount = Number(get('puja-shloka', 1)) || 1
        const nextId = data[(first + offset + 1) % data.length].id
        // Never move the saved pointer backwards when revisiting an earlier shloka in the same day.
        const wrapped = (first + offset + 1) >= data.length
        if (wrapped || nextId > readCount) save('puja-shloka', nextId)
    }

    const secondsLeft = () => state.end ? Math.max(0, Math.ceil((state.end - Date.now()) / 1000)) : DHYAN_MS / 1000
    const musicOn = () => !!get('puja-music', 1)

    // The track is as long as Dhyan, so it always plays from the timer's position.
    function syncMusic() {
        const dhyan = now().kind === 'dhyan'
        if (dhyan && !music) {
            music = new Audio('games/nitya-puja/dhyan.m4a')
            music.preload = 'auto'
        }
        const left = dhyan && state.end ? secondsLeft() : 0
        if (!left || !musicOn()) return music?.pause()
        if (!music.paused) return
        music.currentTime = DHYAN_MS / 1000 - left
        music.play().catch(() => {}) // blocked until the child taps, e.g. after a reload
    }

    const clockText = left => n(Math.floor(left / 60)) + ':' + n(String(left % 60).padStart(2, '0'))
    const lastPage = m => m.kind === 'mantra' ? mantra(m).lines.length - 1 : m.kind === 'prayer' ? prayer().length - 1 : 0

    function isDone(m) {
        switch (m.kind) {
            case 'ticks': case 'mansi': return tickItems(m).every((_, i) => state.checks[tickKey(i)])
            case 'count': return (state.counts[state.step] || 0) >= TARGET[state.step]
            case 'dhyan': return !!state.end && !secondsLeft()
            default: return true
        }
    }

    function nextLabel(m) {
        if (state.line < lastPage(m)) return t('Next line', 'આગળની પંક્તિ')
        if (m.kind === 'shloka' && state.verse < SHLOKAS - 1) return t('Next shloka', 'આગળનો શ્લોક')
        return m.next ? say(m.next) : t('Next', 'આગળ')
    }

    const dots = (count, at) => `<span class="np-dots" role="img" aria-label="${n(at + 1)} / ${n(count)}">${Array.from({ length: count }, (_, i) => `<i class="${i === at ? 'on' : i < at ? 'done' : ''}"></i>`).join('')}</span>`

    function counter() {
        const s = state.step, c = state.counts[s] || 0
        const mala = s <= 8, full = s !== 7 && s !== 9 && c >= TARGET[s]
        const beads = mala ? MALA : s === 10 ? 6 : 12
        const filled = full ? beads : mala ? c % MALA : Math.min(c, beads)
        const ring = Array.from({ length: beads }, (_, i) => {
            const a = i / beads * Math.PI * 2 - Math.PI / 2
            return `<circle class="${i < filled ? 'on' : ''}" cx="${(60 + 54 * Math.cos(a)).toFixed(1)}" cy="${(60 + 54 * Math.sin(a)).toFixed(1)}" r="${mala ? 1.9 : 4.6}"/>`
        }).join('')
        const word = mala ? t('Swami&shy;narayan', 'સ્વામિ&shy;નારાયણ')
            : s === 9 ? t('One round', 'એક પ્રદક્ષિણા')
                : c === 5 ? t('For forgive&shy;ness', 'ક્ષમા માટે') : t('One pranam', 'એક પ્રણામ')
        const total = mala ? ` / ${n(MALA)}` : s === 10 ? ` / ${n(6)}` : ''
        const malas = Math.floor(c / MALA)
        return `<div class="np-count">
            <div class="np-ring">
                <svg viewBox="0 0 120 120" aria-hidden="true">${ring}</svg>
                <button type="button" data-do="add" ${full ? 'disabled' : ''}>${full ? '✓' : word}<small>${n(mala || s === 10 ? filled : c)}${total}</small></button>
            </div>
            <div class="np-side">
                ${s === 7 ? `<p><b>${n(malas)}</b>${malas === 1 ? t('mala done', 'માળા પૂરી') : t('malas done', 'માળા પૂરી')}</p>` : ''}
                ${mala && !full ? chip('round', t('I finished one mala', 'એક માળા પૂરી કરી')) : ''}
                ${c ? chip('undo', t('Undo', 'પાછું લો')) : ''}
            </div>
        </div>`
    }

    const chip = (key, title) => `<button type="button" class="np-chip" data-do="${key}">${title}</button>`

    function activity(m) {
        switch (m.kind) {
            case 'ticks': return m.items.map((item, i) => {
                const on = !!state.checks[tickKey(i)]
                return `<button type="button" class="np-tick" role="checkbox" aria-checked="${on}" data-tick="${i}"><i aria-hidden="true"></i>${say(item)}</button>`
            }).join('')
            case 'mansi': return `<div class="np-mansi">${mansi.map(([name, path], i) =>
                `<button type="button" role="checkbox" aria-checked="${!!state.checks[tickKey(i)]}" data-tick="${i}">${icon(path)}${say(name)}</button>`).join('')}</div>`
            case 'dhyan': {
                const left = secondsLeft()
                const hint = !left ? t('Dhyan complete', 'ધ્યાન પૂર્ણ') : state.end ? t('Breathe slowly', 'ધીમે શ્વાસ લો') : t('Tap to begin', 'શરૂ કરવા અડો')
                return `<button type="button" class="np-breath${state.end && left ? ' run' : ''}" data-do="timer"><span>${left ? clockText(left) : '✓'}</span><small>${hint}</small></button>
                    <button type="button" class="np-round np-music" data-do="music" aria-pressed="${musicOn()}" aria-label="${t('Music', 'સંગીત')}">${icon('M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z' + (musicOn() ? '' : 'M3 3l18 18'))}</button>`
            }
            case 'mantra': return `<div class="np-paper np-mantra">${mantra(m).lines.map(([gu, en], i) =>
                `<button type="button" data-line="${i}" ${i === state.line ? 'aria-current="true"' : ''}><span lang="gu">${gu}</span><small lang="en">${en}</small></button>`).join('')}</div>`
            case 'prayer': {
                const pages = prayer()
                return `<div class="np-paper"><p>${pages[state.line]}</p>${dots(pages.length, state.line)}</div>`
            }
            case 'shloka': {
                const v = shloka()
                const orig = lang ? v.orig_gu : v.orig_en
                const alt = esc((lang ? v.alt_gu : v.alt_en) || '')
                return `<div class="np-shloka-card">
                    <div class="np-shloka-headbar">
                        <h2>${say(m.title)}</h2>
                        <div class="np-shloka-meta">
                            <span class="np-shloka-badge">${label(v.id)}</span>
                            <span class="np-shloka-dots">${dots(SHLOKAS, state.verse)}</span>
                        </div>
                    </div>
                    <div class="np-shloka-hero">
                        <img src="${esc(v.image_path)}" width="500" height="329" alt="${alt}" decoding="async">
                        <div class="np-shloka-fade"></div>
                    </div>
                    <div class="np-shloka-body">
                        <p class="np-shloka-sa" lang="sa">${esc(v.sanskrit)}</p>
                        <p class="np-shloka-kids">${esc(shlokaKids(v))}</p>
                        ${orig ? `<details class="np-orig" open><summary>${t('Original translation', 'મૂળ ભાષાંતર')}</summary><p lang="${lang ? 'gu' : 'en'}">${esc(orig)}</p></details>` : ''}
                    </div>
                </div>`
            }
            case 'count': return counter()
            case 'end': return `<div class="np-count">${chip('board', t('Darshan', 'દર્શન'))}${chip('restart', t('Start again', 'ફરી શરૂ કરીએ'))}</div>`
        }
        return ''
    }

    function beads() {
        const s = Math.min(state.step, END)
        return `<div class="np-beads" role="progressbar" aria-label="${t('Puja steps', 'પૂજાનાં પગલાં')}" aria-valuemin="1" aria-valuemax="14" aria-valuenow="${Math.min(s, 14)}">
            ${Array.from({ length: 14 }, (_, i) => `<i class="${i + 1 < s ? 'done' : i + 1 === s ? 'on' : ''}${i === 4 || i === 12 ? ' gap' : ''}"></i>`).join('')}</div>`
    }

    function draw() {
        clearInterval(clock)
        clearTimeout(closing)
        closing = 0
        const m = now(), s = state.step, open = isOpen(), end = s === END
        const phase = s < 5 ? 'dawn' : s < 13 ? 'puja' : 'day'
        const v = m.kind === 'shloka' ? shloka() : null
        const stage = open
            ? `<button type="button" class="np-altar${m.kind === 'open' && !calm() ? '' : ' open'}" data-do="board" aria-label="${t('View larger darshan', 'મોટું દર્શન જુઓ')}">${boardImg()}<i class="flap"></i><i class="flap right"></i></button>`
            : v ? ''
                : `<div class="np-scene${m.pose === 8 ? ' wide' : ''}">${kid(m.pose)}${m.pose === 8 ? '' : wrapped}</div>`
        const streak = get('puja-star', {}).days || 1
        const text = end
            ? `${t('Puja complete', 'પૂજા પૂર્ણ')} · ★ ${n(streak)} ${streak === 1 ? t('day', 'દિવસ') : t('days in a row', 'સળંગ દિવસ')}`
            : say(m.say)

        root.innerHTML = `<div class="np-ui ${phase} is-${m.kind}">
            <div class="np-bar">
                <a class="np-round" href="#nitya-kram" aria-label="${t('Leave puja', 'પૂજામાંથી બહાર જાઓ')}">${icon('M6 6l12 12M18 6 6 18')}</a>
                ${beads()}
                ${Japa.shortcut()}
                <button type="button" class="np-round" data-do="help" aria-label="${t('Guide and options', 'માર્ગદર્શન અને વિકલ્પો')}">${icon('M9 9a3 3 0 1 1 4 3q-1 .5-1 2M12 18h.01')}</button>
            </div>
            <div class="np-stage">${stage}</div>
            <div class="np-talk">${open ? kid(m.pose) : ''}<div><h2 tabindex="-1">${say(m.title)}</h2><p>${text}</p></div></div>
            <div class="np-do">${activity(m)}</div>
            <div class="np-go">
                ${s > 1 && !end ? `<button type="button" class="np-round" data-do="prev" aria-label="${t('Back', 'પાછળ')}">${icon('M15 5l-7 7 7 7')}</button>` : ''}
                ${end ? `<a class="np-main ready" href="#home">${t('Home', 'હોમ')}</a>`
                    : `<button type="button" class="np-main${isDone(m) ? ' ready' : ''}" data-do="next">${nextLabel(m)}</button>`}
            </div>
        </div>`

        if (m.kind === 'open') setTimeout(() => root?.querySelector('.np-altar')?.classList.add('open'), 450)
        syncMusic()
        if (m.kind === 'dhyan' && state.end && secondsLeft()) clock = setInterval(() => {
            const left = secondsLeft()
            if (left) root.querySelector('.np-breath span').textContent = clockText(left)
            else redraw('[data-do="next"]')
        }, 500)
    }

    // Redraw in place after a tap, keeping keyboard focus on the same control.
    function redraw(selector) {
        const had = root.contains(document.activeElement)
        persist()
        draw()
        if (!had) return
        const el = root.querySelector(selector)
        ;(el && !el.disabled ? el : root.querySelector('.np-main')).focus({ preventScroll: true })
    }

    function goTo(step, part = 0, line = 0) {
        Object.assign(state, { step, part, line })
        persist()
        draw()
        root.querySelector('h2').focus({ preventScroll: true })
    }

    function next() {
        const m = now(), s = state.step
        if (state.line < lastPage(m)) { state.line++; return redraw('[data-do="next"]') }
        if (m.kind === 'shloka') {
            markShlokaRead(state.verse)
            if (state.verse < SHLOKAS - 1) { state.verse++; return redraw('[data-do="next"]') }
        }
        if (state.part < steps[s - 1].length - 1) return goTo(s, state.part + 1)
        if (s === 12 && !calm()) {
            root.querySelector('.np-altar').classList.remove('open')
            closing = setTimeout(() => goTo(13), 1200)
            return
        }
        if (s === 14) {
            const prev = get('puja-star', {})
            if (prev.day !== day()) save('puja-star', { day: day(), days: prev.day === day() - 1 ? prev.days + 1 : 1 })
        }
        goTo(s + 1)
    }

    function prev() {
        const m = now(), s = state.step
        if (state.line > 0) { state.line--; return redraw('[data-do="prev"]') }
        if (m.kind === 'shloka' && state.verse > 0) { state.verse--; return redraw('[data-do="prev"]') }
        if (state.part > 0) return goTo(s, state.part - 1)
        if (s > 1) goTo(s - 1, steps[s - 2].length - 1)
    }

    function count(key) {
        const s = state.step, c = state.counts[s] || 0
        state.undo ??= {}
        state.counts[s] = key === 'undo' ? (state.undo[s] ?? Math.max(c - 1, 0))
            : key === 'add' ? c + 1 : (Math.floor(c / MALA) + 1) * MALA
        state.undo[s] = key === 'undo' ? null : c
        redraw(`[data-do="${key}"]`)
    }

    function openDialog(cls, html) {
        const dialog = document.createElement('dialog')
        dialog.className = cls
        dialog.innerHTML = html
        dialog.onclose = () => dialog.remove()
        dialog.addEventListener('click', e => {
            if (e.target === dialog || e.target.closest('[data-do="close"]')) dialog.close()
        })
        root.append(dialog)
        dialog.showModal()
        return dialog
    }

    const closeButton = () => `<button type="button" class="np-round" data-do="close" aria-label="${t('Close', 'બંધ કરો')}">${icon('M6 6l12 12M18 6 6 18')}</button>`

    function showHelp() {
        const m = now(), s = state.step
        const [titles, gu, en] = pujaGuide[s - 1] || []
        // For steps 6 and 12 the guide holds the mantra itself, so the meaning stands in for it.
        const guide = !titles || s === 6 || s === 12 ? '' : `<p>${t(en, gu)}</p>`
        const full = document.fullscreenElement === root
        const dialog = openDialog('np-help', `<div class="np-help-head"><h2>${titles ? titles[lang] : say(m.title)}</h2>${closeButton()}</div>
            ${m.kind === 'mantra' ? `<h3>${t('Meaning', 'અર્થ')}</h3><p>${mantra(m).meaning}</p>` : ''}${guide}
            <div class="np-options">
                ${chip('lang', lang ? 'English' : 'ગુજરાતી')}
                ${chip('board', t('Darshan', 'દર્શન'))}
                ${root.requestFullscreen ? chip('screen', full ? t('Exit full screen', 'પૂર્ણ સ્ક્રીન બંધ કરો') : t('Full screen', 'પૂર્ણ સ્ક્રીન')) : ''}
                ${chip('restart', t('Start again', 'ફરી શરૂ કરીએ'))}
            </div>
            <h3>${t('Go to a step', 'પગલું પસંદ કરો')}</h3>
            <div class="np-steps">${pujaGuide.map(([title], i) => `<button type="button" data-step="${i + 1}" ${i + 1 === s ? 'aria-current="step"' : ''}><b>${n(i + 1)}</b>${title[lang]}</button>`).join('')}</div>`)
        dialog.scrollTop = 0
    }

    function act(key) {
        switch (key) {
            case 'next': return next()
            case 'prev': return prev()
            case 'add': case 'round': case 'undo': return count(key)
            case 'help': return showHelp()
            case 'board': return openDialog('np-view', boardImg() + closeButton())
            case 'lang': return switchLang(lang ? 0 : 1)
            case 'restart': state = fresh(); return goTo(1)
            case 'screen': return (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()).catch(() => {})
            case 'music':
                save('puja-music', musicOn() ? 0 : 1)
                return redraw('[data-do="music"]')
            case 'timer':
                if (state.end && secondsLeft()) return
                state.end = Date.now() + DHYAN_MS
                return redraw('[data-do="timer"]')
        }
    }

    function onTap(e) {
        const el = e.target.closest('button')
        if (!el || closing) return
        if (el.classList.contains('japa-open')) return Japa.open()
        const { tick, line, step, do: key } = el.dataset
        if (key === 'close') return
        el.closest('dialog')?.close()
        if (tick) {
            state.checks[tickKey(tick)] = !state.checks[tickKey(tick)]
            redraw(`[data-tick="${tick}"]`)
        } else if (line) {
            state.line = +line
            redraw(`[data-line="${line}"]`)
        } else if (step) goTo(+step)
        else act(key)
    }

    const wrapped = `<img class="np-wrapped" src="games/nitya-puja/wrapped.webp" width="720" height="366" alt="">`

    function mount(main) {
        gameMenu('puja')
        state = get('puja', {})
        if (state.day !== day()) state = fresh()
        state.part ??= 0
        state.line ??= 0
        main.innerHTML = '<section class="np"></section>'
        root = main.firstElementChild
        root.onclick = onTap
        draw()
    }

    return {
        mount,
        unmount() {
            if (!root) return
            music?.pause()
            clearInterval(clock)
            clearTimeout(closing)
            closing = 0
            if (document.fullscreenElement === root) document.exitFullscreen().catch(() => {})
            root = null
        }
    }
})()
