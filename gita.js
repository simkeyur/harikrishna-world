/* Bhagavad Gita reader. Data comes from gitagyan.in (gita/chapters.json and gita/N.json). */
const GitaReader = (() => {
    const colors = ['#fff1d6', '#e8f4ea', '#e9f0fc', '#f4ebfc', '#ffe8ee', '#e3f5f1']
    const files = {}
    let chapters = null

    const load = path => files[path] ??= fetch(path).then(r => {
        if (!r.ok) throw new Error(path + ' ' + r.status)
        return r.json()
    }).catch(e => { delete files[path]; throw e })

    const chapterName = c => lang ? c.gu : c.en
    const chLabel = c => t('Chapter ', 'અધ્યાય ') + n(c)
    const verseLabel = (c, v) => t('Shloka ', 'શ્લોક ') + n(c) + '.' + n(v)
    const color = c => colors[(c - 1) % colors.length]
    const lastRead = () => { const l = get('gita-last', null); return Array.isArray(l) && l.length === 2 ? l : null }

    function valid(c, v) {
        const ch = chapters?.[c - 1]
        return !!ch && (v === undefined || (Number.isInteger(v) && v >= 1 && v <= ch.count))
    }

    // c: chapter (or NaN), v: verse (or undefined). Re-renders itself once the data arrives.
    function mount(main, c, v) {
        const hash = location.hash
        const still = () => location.hash === hash
        main.innerHTML = '<p class="gita-loading">' + t('Opening the Gita…', 'ગીતા ખૂલે છે…') + '</p>'
        load('gita/chapters.json').then(list => {
            chapters = list
            if (!still()) return
            if (!c) return main.innerHTML = landing()
            if (!valid(c, v)) { location.replace('#gita'); return }
            if (v === undefined) return load('gita/' + c + '.json').then(rows => { if (still()) chapterPage(main, c, rows) })
            return load('gita/' + c + '.json').then(rows => { if (still()) versePage(main, c, v, rows[v - 1]) })
        }).catch(() => {
            if (still()) main.innerHTML = '<p class="gita-loading">' + t('Could not open the Gita. Please check your connection and try again.', 'ગીતા ખૂલી શકી નથી. કનેક્શન તપાસીને ફરી પ્રયાસ કરો.') + '</p>'
        })
    }

    function landing() {
        const l = lastRead()
        const cta = l ? t('Continue at ', 'આગળ વાંચો ') + verseLabel(...l) : t('Start Reading', 'વાંચવાનું શરૂ કરીએ')
        return '<a class="back-world" href="#read">' + prevIcon + '<span>' + t('Read', 'વાંચીએ') + '</span></a>' +
            '<section class="hero gita-hero"><div class="intro"><h1>' + t('Shrimad <span>Bhagavad Gita</span>', 'શ્રીમદ્ <span>ભગવદ્ ગીતા</span>') + '</h1><p>' +
            t('All 18 chapters and 700 shlokas, with meaning and explanation.', 'બધા ૧૮ અધ્યાય અને ૭૦૦ શ્લોક, અર્થ અને સમજૂતી સાથે.') +
            '</p><a class="cta" href="#gita/' + (l ? l.join('/') : '1/1') + '">' + book + cta + '</a></div></section>' +
            '<div class="title"><h2>' + t('Chapters', 'અધ્યાય') + '</h2></div><div class="grid gita-grid">' +
            chapters.map(ch => '<a class="card" style="background:' + color(ch.n) + '" href="#gita/' + ch.n + '"><span class="gita-badge">' + n(ch.n) + '</span><div><h3>' + esc(chapterName(ch)) + '</h3><small>' +
                (lang ? '' : esc(ch.mean) + ' · ') + n(ch.count) + t(' shlokas', ' શ્લોક') + '</small></div></a>').join('') + '</div>'
    }

    function chapterPage(main, c, rows) {
        const ch = chapters[c - 1], l = lastRead()
        const resume = l && l[0] === c && l[1] > 1
        main.innerHTML = '<a class="back-world" href="#gita">' + prevIcon + '<span>' + t('All chapters', 'બધા અધ્યાય') + '</span></a>' +
            '<section class="gita-chapter" style="background:' + color(c) + '"><small>' + chLabel(c) + '</small><h2>' + esc(chapterName(ch)) + '</h2>' +
            '<p class="gita-sa" lang="sa">' + esc(ch.sa) + '</p>' +
            '<p class="gita-summary" lang="' + (lang ? 'hi' : 'en') + '">' + esc(lang ? ch.sum_hi : ch.sum_en).replace(/\n+/g, '<br><br>') + '</p>' +
            '<a class="cta" href="#gita/' + c + '/' + (resume ? l[1] : 1) + '">' + book + (resume ? t('Continue at ', 'આગળ વાંચો ') + verseLabel(c, l[1]) : t('Start Reading', 'વાંચવાનું શરૂ કરીએ')) + '</a></section>' +
            '<div class="rows gita-rows">' + rows.map(r => '<a class="row" href="#gita/' + c + '/' + r.v + '"><span class="gita-badge">' + n(r.v) + '</span><div><b>' + verseLabel(c, r.v) + '</b><span class="gita-line">' + esc(lang ? r.gu : r.en) + '</span></div></a>').join('') + '</div>'
    }

    function versePage(main, c, v, r) {
        save('gita-last', [c, v])
        document.body.style.setProperty('--topic-bg', color(c))
        $('meta[name="theme-color"]')?.setAttribute('content', color(c))
        const ch = chapters[c - 1]
        main.innerHTML = '<div class="reader"><div class="actions reader-top"><a class="nav-pill" href="#gita/' + c + '">' + prevIcon + '<span>' + chLabel(c) + '</span></a><a class="nav-pill" href="#gita">' + book + '<span>' + t('All chapters', 'બધા અધ્યાય') + '</span></a></div>' +
            '<article class="page gita-page"><small class="gita-kicker">' + esc(chapterName(ch)) + '</small><h2>' + verseLabel(c, v) + '</h2>' +
            '<div class="shloka-sa"><pre lang="sa"></pre></div>' +
            (lang ? '' : '<p class="gita-translit" lang="sa-Latn"></p>') +
            '<p class="gita-trans"></p>' +
            '<div class="orig-trans"><small>' + t('Explanation', 'સમજૂતી') + '</small><p class="gita-meaning"></p></div>' +
            (lang || !r.w ? '' : '<details class="gita-words"><summary>' + t('Word meanings', 'શબ્દાર્થ') + '</summary><p></p></details>') +
            '</article></div>'
        $('pre').textContent = r.sa
        $('.gita-trans').textContent = lang ? r.gu : r.en
        $('.gita-meaning').textContent = lang ? r.gu_m : r.en_m
        if (!lang) $('.gita-translit').textContent = r.tr
        if ($('.gita-words p')) $('.gita-words p').textContent = r.w
        bindSwipe(dir => go(c, v, dir))
        dock($('#slider-dock'), c, v)
    }

    // Next/previous verse, crossing into the neighboring chapter at either end.
    function target(c, v, dir) {
        if (!chapters) return null
        if (dir > 0) return v < chapters[c - 1].count ? [c, v + 1] : c < 18 ? [c + 1, 1] : null
        return v > 1 ? [c, v - 1] : c > 1 ? [c - 1, chapters[c - 2].count] : null
    }
    function go(c, v, dir) {
        const to = target(c, v, dir)
        if (to) location.hash = '#gita/' + to.join('/')
    }

    function dock(el, c, v) {
        const ch = chapters?.[c - 1]
        if (!ch) { el.hidden = true; return }
        el.hidden = false
        el.setAttribute('aria-label', t('Shloka navigation', 'શ્લોક નેવિગેશન'))
        const total = ch.count, pct = v2 => (total > 1 ? (v2 - 1) / (total - 1) * 100 : 0).toFixed(2) + '%'
        const lbl = v2 => verseLabel(c, v2) + ' / ' + n(total)
        el.innerHTML = '<button type="button" class="dock-btn" id="dock-prev" aria-label="' + t('Previous shloka', 'પાછળનો શ્લોક') + '"' + (target(c, v, -1) ? '' : ' disabled') + '>' + prevIcon + '</button>' +
            '<div class="dock-mid"><span class="dock-label" id="dock-label">' + lbl(v) + '</span><input type="range" id="shloka-slider" min="1" max="' + total + '" step="1" value="' + v + '" style="--pct:' + pct(v) + '" aria-label="' + t('Choose shloka number', 'શ્લોક નંબર પસંદ કરો') + '"></div>' +
            '<button type="button" class="dock-btn dock-next" id="dock-next" aria-label="' + t('Next shloka', 'આગળનો શ્લોક') + '"' + (target(c, v, 1) ? '' : ' disabled') + '>' + nextIcon + '</button>'
        const slider = $('#shloka-slider'), label = $('#dock-label')
        $('#dock-prev').onclick = () => go(c, v, -1)
        $('#dock-next').onclick = () => go(c, v, 1)
        slider.oninput = () => { label.textContent = lbl(+slider.value); slider.style.setProperty('--pct', pct(+slider.value)) }
        slider.onchange = () => { if (+slider.value !== v) location.hash = '#gita/' + c + '/' + slider.value }
    }

    return { mount, dock, go, ready: () => !!chapters, load: () => load('gita/chapters.json').then(l => chapters = l) }
})()
