/* Vachanamrut for kids. Data comes from vachanamrutapp.github.io (vach/sections.json, vach/v/<id>.json). */
const VachReader = (() => {
    const colors = ['#fff1d6', '#e8f4ea', '#e9f0fc', '#f4ebfc', '#ffe8ee', '#e3f5f1', '#fff4c9', '#e6f1f7', '#f6ece2', '#eef0dc', '#f3e8f3']
    const files = {}
    let sections = null

    const load = path => files[path] ??= fetch(path).then(r => {
        if (!r.ok) throw new Error(path + ' ' + r.status)
        return r.json()
    }).catch(e => { delete files[path]; throw e })
    const ready = () => load('vach/sections.json').then(s => {
        sections = s
        if (!vachQuizzes.length) vachQuizzes = quizzes()
        return s
    })

    const secName = s => lang ? s.gu : s.en
    const itemName = it => lang ? it.name_gu : it.name_en
    const itemTitle = it => lang ? it.title_gu : it.title_en
    const color = n => colors[(n - 1) % colors.length]
    const lastRead = () => { const l = get('vach-last', null); return Array.isArray(l) && l.length === 2 ? l : null }
    const sec = n => sections?.[n - 1]
    const indexOf = (n, id) => sec(n)?.items.findIndex(it => it.id === id) ?? -1

    function mount(main, sn, id) {
        const hash = location.hash, still = () => location.hash === hash
        main.innerHTML = '<p class="gita-loading">' + t('Opening the Vachanamrut…', 'વચનામૃત ખૂલે છે…') + '</p>'
        ready().then(() => {
            if (!still()) return
            if (!sn) return main.innerHTML = landing()
            const s = sec(sn)
            if (!s?.live || (id !== undefined && indexOf(sn, id) < 0)) { location.replace('#vach'); return }
            if (id === undefined) return sectionPage(main, s)
            return load('vach/v/' + id + '.json').then(v => { if (still()) readerPage(main, s, v) })
        }).catch(() => {
            if (still()) main.innerHTML = '<p class="gita-loading">' + t('Could not open the Vachanamrut. Please check your connection and try again.', 'વચનામૃત ખૂલી શક્યું નથી. કનેક્શન તપાસીને ફરી પ્રયાસ કરો.') + '</p>'
        })
    }

    function landing() {
        const l = lastRead(), first = sections.find(s => s.live)
        const lastItem = l && sec(l[0])?.items.find(it => it.id === l[1])
        const href = lastItem ? '#vach/' + l.join('/') : '#vach/' + first.n + '/' + first.items[0].id
        setSubnav({ back: '#read', title: t('Vachanamrut', 'વચનામૃત') })
        return '<section class="hero vach-hero"><div class="intro"><h1>' + t('Vachanamrut <span>for Kids</span>', 'બાળકો માટે <span>વચનામૃત</span>') + '</h1><p>' +
            t('Shriji Maharaj’s own teachings, told in simple words.', 'શ્રીજીમહારાજનો ઉપદેશ, સરળ શબ્દોમાં.') +
            '</p><a class="cta" href="' + href + '">' + book + (lastItem ? t('Continue at ', 'આગળ વાંચો ') + esc(itemName(lastItem)) : t('Start Reading', 'વાંચવાનું શરૂ કરીએ')) + '</a></div></section>' +
            '<div class="title"><h2>' + t('Places of the Vachanamrut', 'વચનામૃતનાં સ્થાનો') + '</h2></div><div class="grid vach-grid">' +
            sections.map(s => {
                const tag = s.live ? 'a' : 'article'
                return '<' + tag + ' class="card vach-card' + (s.live ? '' : ' soon') + '" style="background:' + color(s.n) + '"' + (s.live ? ' href="#vach/' + s.n + '"' : '') + '>' +
                    '<img src="' + s.img + '" alt="" loading="lazy" width="96" height="96"><div><h3>' + esc(secName(s)) + '</h3><small>' + n(s.items.length) + ' ' + t('Vachanamrut', 'વચનામૃત') +
                    (s.live ? '' : ' · ' + t('Coming soon', 'ટૂંક સમયમાં')) + '</small></div></' + tag + '>'
            }).join('') + '</div>'
    }

    function sectionPage(main, s) {
        const l = lastRead(), resume = l && l[0] === s.n && s.items.find(it => it.id === l[1])
        setSubnav({ back: '#vach', title: secName(s), reading: t('Vachanamrut', 'વચનામૃત') })
        main.innerHTML = '<section class="vach-section" style="background:' + color(s.n) + '"><img src="' + s.img + '" alt=""><div><h2>' + esc(secName(s)) + '</h2>' +
            '<p>' + esc(lang ? s.desc_gu : s.desc_en) + '</p>' +
            '<a class="cta" href="#vach/' + s.n + '/' + (resume ? resume.id : s.items[0].id) + '">' + book + (resume ? t('Continue at ', 'આગળ વાંચો ') + esc(itemName(resume)) : t('Start Reading', 'વાંચવાનું શરૂ કરીએ')) + '</a></div></section>' +
            '<div class="rows gita-rows">' + s.items.map((it, i) => '<a class="row" href="#vach/' + s.n + '/' + it.id + '"><span class="gita-badge">' + n(i + 1) + '</span><div><b>' + esc(itemName(it)) + '</b><span class="gita-line">' + esc(itemTitle(it)) + '</span></div></a>').join('') + '</div>'
    }

    function readerPage(main, s, v) {
        save('vach-last', [s.n, v.id])
        document.body.style.setProperty('--topic-bg', color(s.n))
        setSubnav({ back: '#vach/' + s.n, title: itemName(v).trim(), reading: t('Vachanamrut', 'વચનામૃત') + ' · ' + secName(s) })
        main.innerHTML = '<div class="reader">' +
            '<article class="page vach-page">' +
            '<img class="reader-backdrop" src="' + esc(s.img) + '" alt="">' +
            '<h2 class="vach-title"></h2>' +
            '<p class="vach-kids"></p>' +
            '<div class="prompt"><b>' + t('Let’s talk', 'ચાલો વાત કરીએ') + '</b><span class="vach-talk"></span></div>' +
            '<details class="vach-full"><summary>' + book + '<span>' + t('Read full Vachanamrut', 'આખું વચનામૃત વાંચો') + '</span></summary>' +
            '<p class="vach-setting"></p><div class="vach-text"></div></details>' +
            readingQuizButton(vachQuizzes.find(q => q.vach === s.n), v.id) + '</article></div>'
        $('.vach-title').textContent = lang ? v.title_gu : v.title_en
        $('.vach-kids').textContent = lang ? v.kids_gu : v.kids_en
        $('.vach-talk').textContent = lang ? v.talk_gu : v.talk_en
        $('.vach-setting').textContent = lang ? v.setting_gu : v.setting_en
        $('.vach-text').textContent = lang ? v.text_gu : v.text_en
        bindSwipe(dir => go(s.n, v.id, dir))
        dock($('#slider-dock'), s.n, v.id)
    }

    // Neighbouring Vachanamrut, continuing into the next or previous live section.
    function target(sn, id, dir) {
        const s = sec(sn), i = indexOf(sn, id)
        if (!s || i < 0) return null
        if (s.items[i + dir]) return [sn, s.items[i + dir].id]
        for (let m = sn + dir; sec(m); m += dir) {
            const o = sec(m)
            if (o.live) return [m, (dir > 0 ? o.items[0] : o.items[o.items.length - 1]).id]
        }
        return null
    }
    function go(sn, id, dir) {
        const to = target(sn, id, dir)
        if (to) location.hash = '#vach/' + to.join('/')
    }

    function dock(el, sn, id) {
        const s = sec(sn), i = indexOf(sn, id)
        if (!s || i < 0) { el.hidden = true; return }
        el.hidden = false
        el.setAttribute('aria-label', t('Vachanamrut navigation', 'વચનામૃત નેવિગેશન'))
        const total = s.items.length, pct = k => (total > 1 ? (k - 1) / (total - 1) * 100 : 0).toFixed(2) + '%'
        const lbl = k => esc(itemName(s.items[k - 1])) + ' / ' + n(total)
        el.innerHTML = '<button type="button" class="dock-btn" id="dock-prev" aria-label="' + t('Previous Vachanamrut', 'પાછળનું વચનામૃત') + '"' + (target(sn, id, -1) ? '' : ' disabled') + '>' + prevIcon + '</button>' +
            '<div class="dock-mid"><span class="dock-label" id="dock-label">' + lbl(i + 1) + '</span><input type="range" id="shloka-slider" min="1" max="' + total + '" step="1" value="' + (i + 1) + '" style="--pct:' + pct(i + 1) + '" aria-label="' + t('Choose Vachanamrut', 'વચનામૃત પસંદ કરો') + '"></div>' +
            '<button type="button" class="dock-btn dock-next" id="dock-next" aria-label="' + t('Next Vachanamrut', 'આગળનું વચનામૃત') + '"' + (target(sn, id, 1) ? '' : ' disabled') + '>' + nextIcon + '</button>'
        const slider = $('#shloka-slider'), label = $('#dock-label')
        $('#dock-prev').onclick = () => go(sn, id, -1)
        $('#dock-next').onclick = () => go(sn, id, 1)
        slider.oninput = () => { label.innerHTML = lbl(+slider.value); slider.style.setProperty('--pct', pct(+slider.value)) }
        slider.onchange = () => { const to = s.items[+slider.value - 1]; if (to.id !== id) location.hash = '#vach/' + sn + '/' + to.id }
    }

    // Full quizzes draw up to ten questions. Reader quizzes stay on the current item.
    function quizzes() {
        return (sections || []).filter(s => s.live).map((s, i) => ({
            id: 1000 + s.n, sort_order: i + 1, vach: s.n, color: color(s.n), items: s.items,
            question_count: Math.min(10, s.items.reduce((sum, it) => sum + (readingChecks[it.id]?.length || 10), 0)),
            title_en: s.en, title_gu: s.gu
        }))
    }
    async function quizQuestions(sn, reading) {
        const s = sec(sn)
        const items = s.items.filter(it => !reading || it.id === reading)
        const extra = items.filter(it => readingChecks[it.id])
        const checks = await Promise.all(extra.map(async it => readingQuestions(await load('vach/v/' + it.id + '.json'))))
        const pool = items.length === extra.length ? [] : await load('vach/quiz-' + sn + '.json')
        const questions = pool.filter(q => !reading || q.v === reading).map(q => {
            const it = s.items.find(x => x.id === q.v), qid = 1000000 + q.v * 100 + q.n
            return {
                id: qid, shloka_id: 0, difficulty: 2,
                ref_en: it.name_en, ref_gu: it.name_gu, ref_href: '#vach/' + sn + '/' + q.v,
                question_en: q.q_en, question_gu: q.q_gu, explanation_en: q.why_en, explanation_gu: q.why_gu,
                options: q.o_en.map((o, i) => ({ id: qid * 10 + i, sort_order: i, text_en: o, text_gu: q.o_gu[i], is_correct: i === q.a ? 1 : 0 }))
            }
        })
        return shuffle(questions.concat(checks.flat())).slice(0, 10)
    }

    return { mount, dock, go, ready, quizzes, quizQuestions }
})()
