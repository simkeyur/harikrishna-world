/* Shrimad Bhagvatam, Dasham Skandh, for kids. Data comes from gitagyan.in (bhag/index.json, bhag/<N>.json). */
const BhagReader = (() => {
    const files = {}
    let phases = null, chapters = []

    const load = path => files[path] ??= fetch(path).then(r => {
        if (!r.ok) throw new Error(path + ' ' + r.status)
        return r.json()
    }).catch(e => { delete files[path]; throw e })
    const ready = () => load('bhag/index.json').then(p => {
        phases = p
        chapters = p.flatMap(ph => ph.chapters.map(c => ({ ...c, phase: ph })))
    })

    const colors = ['#fff1d6', '#e8f4ea', '#e9f0fc', '#f4ebfc', '#ffe8ee', '#e3f5f1']
    const color = c => colors[(c - 1) % colors.length]
    const chap = c => chapters.find(x => x.n === c)
    const chName = c => lang ? c.gu : c.en
    const chLabel = c => t('Chapter ', 'અધ્યાય ') + n(c)
    const verseLabel = (c, v) => t('Shloka ', 'શ્લોક ') + n(10) + '.' + n(c) + '.' + n(v.v) + (v.to > v.v ? '–' + n(v.to) : '')
    const lastRead = () => { const l = get('bhag-last', null); return Array.isArray(l) && l.length === 2 ? l : null }

    function mount(main, c, v) {
        const hash = location.hash, still = () => location.hash === hash
        main.innerHTML = '<p class="gita-loading">' + t('Opening the Bhagvatam…', 'ભાગવત ખૂલે છે…') + '</p>'
        ready().then(() => {
            if (!still()) return
            if (!c) return main.innerHTML = landing()
            const ch = chap(c)
            if (!ch?.live) { location.replace('#bhag'); return }
            return load('bhag/' + c + '.json').then(d => {
                if (!still()) return
                if (v === undefined) return chapterPage(main, ch, d)
                const i = d.verses.findIndex(x => x.v === v)
                if (i < 0) { location.replace('#bhag/' + c); return }
                versePage(main, ch, d, i)
            })
        }).catch(() => {
            if (still()) main.innerHTML = '<p class="gita-loading">' + t('Could not open the Bhagvatam. Please check your connection and try again.', 'ભાગવત ખૂલી શક્યું નથી. કનેક્શન તપાસીને ફરી પ્રયાસ કરો.') + '</p>'
        })
    }

    function sectionQuiz(chapter) {
        const quiz = bhagQuizzes.find(q => chapter >= q.start && chapter <= q.end)
        if (!quiz) return ''
        return '<a class="bhag-quiz" href="#quiz/' + quiz.id + '">' + quizIcon +
            t('Quiz · Chapters ', 'ક્વિઝ · અધ્યાય ') + n(quiz.start) + '–' + n(quiz.end) + '</a>'
    }

    async function quizQuestions(quiz) {
        return Promise.all(quiz.questions.map(async ([c, v, en, gu]) => {
            const chapter = await load('bhag/' + c + '.json')
            const verse = chapter.verses.find(row => row.v === v)
            const id = quiz.id * 100000 + c * 1000 + v
            const ref = '10.' + c + '.' + v + (verse.to > v ? '–' + verse.to : '')
            return {
                id, shloka_id: 0, ref_href: '#bhag/' + c + '/' + v,
                ref_en: 'Shloka ' + ref, ref_gu: 'શ્લોક ' + ref.replace(/\d/g, digit => '૦૧૨૩૪૫૬૭૮૯'[digit]),
                question_en: en[0], question_gu: gu[0],
                explanation_en: verse.kids_en, explanation_gu: verse.kids_gu,
                options: [1, 2, 3].map(i => ({
                    id: id * 4 + i, text_en: en[i], text_gu: gu[i], is_correct: i === 1
                }))
            }
        }))
    }

    function landing() {
        const l = lastRead(), first = chapters.find(c => c.live)
        const resume = l && chap(l[0])?.live
        setSubnav({ back: '#read', title: quizBook('bhag') })
        return '<section class="hero bhag-hero"><div class="intro"><h1>' + t('Srimad <span>Bhagvatam (10th Canto)</span>', 'શ્રીમદ્ <span>ભાગવતમ્ (દશમ સ્કંધ)</span>') + '</h1><p>' +
            t('Leela of Lord Krishna from the Dasham Skandh, told for kids.', 'દશમ સ્કંધમાંથી શ્રીકૃષ્ણની લીલાઓ, બાળકો માટે.') +
            '</p><a class="cta" href="#bhag/' + (resume ? l.join('/') : first.n + '/1') + '">' + book + (resume ? t('Continue at Chapter ', 'આગળ વાંચો અધ્યાય ') + n(l[0]) : t('Start Reading', 'વાંચવાનું શરૂ કરીએ')) + '</a></div></section>' +
            phases.map(ph => {
                const anyLive = ph.chapters.some(c => c.live)
                return '<section class="bhag-phase' + (anyLive ? '' : ' soon') + '"><div class="bhag-phase-head"><img src="' + ph.img + '" alt="" loading="lazy"><div><h2>' + esc(lang ? ph.gu : ph.en) + '</h2><small>' +
                    t('Chapters ', 'અધ્યાય ') + n(ph.chapters[0].n) + '–' + n(ph.chapters[ph.chapters.length - 1].n) + (anyLive ? '' : ' · ' + t('Coming soon', 'ટૂંક સમયમાં')) + '</small>' + sectionQuiz(ph.chapters[0].n) + '</div></div>' +
                    (anyLive ? '<div class="rows gita-rows">' + ph.chapters.map(c => {
                        const tag = c.live ? 'a' : 'div'
                        return '<' + tag + ' class="row' + (c.live ? '' : ' soon') + '"' + (c.live ? ' href="#bhag/' + c.n + '"' : '') + '><div class="geeta-thumb">' + chapterArt(c, 'bhag-thumb', ph) + '<span class="gita-badge">' + n(c.n) + '</span></div><div><b>' + esc(chName(c)) + '</b><span class="gita-line">' + (c.live ? esc(c.sa) : t('Coming soon', 'ટૂંક સમયમાં')) + '</span></div></' + tag + '>'
                    }).join('') + '</div>' : '') + '</section>'
            }).join('')
    }

    function chapterArt(ch, cssClass, phase = ch.phase) {
        return `<img class="${cssClass}" src="bhag/img/chapters/${ch.n}.webp" alt="" width="502" height="331" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${esc(phase.img)}'">`
    }

    const bansuriIcon = '<span class="art bansuri-icon" aria-hidden="true"></span>'

    function chapterPage(main, ch, d) {
        const l = lastRead(), resume = l && l[0] === ch.n && d.verses.find(x => x.v === l[1])
        const lesson = lang ? d.lesson_gu : d.lesson_en
        setSubnav({ back: '#bhag', title: chLabel(ch.n), reading: t('Srimad Bhagvatam (10th Canto)', 'શ્રીમદ્ ભાગવતમ્ (દશમ સ્કંધ)') })
        main.innerHTML = '<section class="gita-chapter" style="background:' + color(ch.n) + '"><div class="bhag-heading">' + chapterArt(ch, 'bhag-chapter-img') + '<div><small>' + t('Dasham Skandh · ', 'દશમ સ્કંધ · ') + chLabel(ch.n) + '</small><h2>' + esc(chName(ch)) + '</h2>' +
            '<p class="gita-sa" lang="sa">' + esc(ch.sa) + '</p></div></div>' +
            '<p class="gita-summary">' + esc(lang ? d.sum_gu : d.sum_en).replace(/\n+/g, '<br><br>') + '</p>' +
            (lesson ? '<div class="bhag-lesson">' + bansuriIcon + '<p>' + esc(lesson) + '</p></div>' : '') +
            '<div class="prompt bhag-talk"><b>' + t('Let’s talk', 'ચાલો વાત કરીએ') + '</b><ul>' + d.talk.map(q => '<li>' + esc(lang ? q[1] : q[0]) + '</li>').join('') + '</ul></div>' +
            '<div class="gita-actions"><a class="cta" href="#bhag/' + ch.n + '/' + (resume ? resume.v : d.verses[0].v) + '">' + book + (resume ? t('Continue at ', 'આગળ વાંચો ') + verseLabel(ch.n, resume) : t('Start Reading', 'વાંચવાનું શરૂ કરીએ')) + '</a>' + sectionQuiz(ch.n) + '</div></section>' +
            '<div class="rows gita-rows">' + d.verses.map(v => '<a class="row" href="#bhag/' + ch.n + '/' + v.v + '"><span class="gita-badge">' + n(v.v) + '</span><div><b>' + verseLabel(ch.n, v) + '</b><span class="gita-line">' + esc(lang ? v.kids_gu : v.kids_en) + '</span></div></a>').join('') + '</div>'
    }

    function versePage(main, ch, d, i) {
        const v = d.verses[i]
        save('bhag-last', [ch.n, v.v])
        document.body.style.setProperty('--topic-bg', color(ch.n))
        setSubnav({ back: '#bhag/' + ch.n, title: verseLabel(ch.n, v), reading: t('Srimad Bhagvatam (10th Canto)', 'શ્રીમદ્ ભાગવતમ્ (દશમ સ્કંધ)') + ' · ' + chName(ch) })
        main.innerHTML = '<div class="reader compact-reader">' +
            '<article class="page bhag-page">' +
            '<div class="shloka-sa"><pre lang="sa"></pre></div>' +
            chapterArt(ch, 'reader-backdrop') +
            '<p class="bhag-kids"></p>' +
            '<div class="orig-trans"><small>' + t('Original translation', 'મૂળ ભાષાંતર') + '</small><p class="bhag-orig"></p></div>' +
            '<div class="reader-foot">' + sectionQuiz(ch.n) + '</div></article></div>'
        $('pre').textContent = v.sa
        $('.bhag-kids').textContent = lang ? v.kids_gu : v.kids_en
        $('.bhag-orig').textContent = lang ? v.gu : v.en
        bindSwipe(dir => go(ch.n, v.v, dir))
        dock($('#slider-dock'), ch.n, d, i)
    }

    // Next/previous verse, continuing into the neighbouring live chapter.
    async function target(c, v, dir) {
        const d = await load('bhag/' + c + '.json'), i = d.verses.findIndex(x => x.v === v)
        if (d.verses[i + dir]) return [c, d.verses[i + dir].v]
        const next = chap(c + dir)
        if (!next?.live) return null
        const nd = await load('bhag/' + next.n + '.json')
        return [next.n, (dir > 0 ? nd.verses[0] : nd.verses[nd.verses.length - 1]).v]
    }
    function go(c, v, dir) {
        target(c, v, dir).then(to => { if (to) location.hash = '#bhag/' + to.join('/') }).catch(() => {})
    }

    function dock(el, c, d, i) {
        if (!el) return
        if (!d) { el.hidden = true; return }
        el.hidden = false
        el.setAttribute('aria-label', t('Shloka navigation', 'શ્લોક નેવિગેશન'))
        const total = d.verses.length, pct = k => (total > 1 ? (k - 1) / (total - 1) * 100 : 0).toFixed(2) + '%'
        const lbl = k => verseLabel(c, d.verses[k - 1])
        const hasPrev = i > 0 || chap(c - 1)?.live, hasNext = i < total - 1 || chap(c + 1)?.live
        el.innerHTML = '<button type="button" class="dock-btn" id="dock-prev" aria-label="' + t('Previous shloka', 'પાછળનો શ્લોક') + '"' + (hasPrev ? '' : ' disabled') + '>' + prevIcon + '</button>' +
            '<div class="dock-mid"><span class="dock-label" id="dock-label">' + lbl(i + 1) + '</span><input type="range" id="shloka-slider" min="1" max="' + total + '" step="1" value="' + (i + 1) + '" style="--pct:' + pct(i + 1) + '" aria-label="' + t('Choose shloka', 'શ્લોક પસંદ કરો') + '"></div>' +
            '<button type="button" class="dock-btn dock-next" id="dock-next" aria-label="' + t('Next shloka', 'આગળનો શ્લોક') + '"' + (hasNext ? '' : ' disabled') + '>' + nextIcon + '</button>'
        const slider = $('#shloka-slider'), label = $('#dock-label'), v = d.verses[i].v
        $('#dock-prev').onclick = () => go(c, v, -1)
        $('#dock-next').onclick = () => go(c, v, 1)
        slider.oninput = () => { label.textContent = lbl(+slider.value); slider.style.setProperty('--pct', pct(+slider.value)) }
        slider.onchange = () => { const to = d.verses[+slider.value - 1]; if (to.v !== v) location.hash = '#bhag/' + c + '/' + to.v }
    }

    return { mount, go, dock, quizQuestions }
})()
