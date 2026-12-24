/* Admin Analytics Dashboard — access controlled via Firebase Firestore admins collection */
const AdminDashboard = (() => {
    const GAME_LABELS = {
        shangar: 'Nitya Seva (Shangar)',
        puja: 'Nitya Puja',
        loks: 'Akshar Udaan',
        gems: 'Harikrishna Gems',
        words: 'Word Hunt',
        memory: 'Smruti Jodi',
        puzzle: 'Picture Puzzle',
        japa: 'Japa Mala'
    }
    const SECTION_LABELS = {
        home: 'Home',
        nitya_kram: 'Niyam (Nitya Kram)',
        study: 'Study Hub',
        kirtans: 'Kirtans',
        play: 'Play Hub',
        watch: 'Watch (Toons)',
        quiz: 'Quizzes',
        shikshapatri: 'Shikshapatri',
        gita: 'Bhagavad Gita',
        vachanamrut: 'Vachanamrut',
        bhagavatam: 'Bhagavatam',
        settings: 'Settings',
        buddy: 'Saarthi AI'
    }

    let places = null // where each country is on the map
    const countryNames = new Intl.DisplayNames(['en'], { type: 'region' })
    const countryName = code => { try { return countryNames.of(code) } catch { return code } }
    const FIRST_DAY = '2026-12-23' // counting began
    let range = 7 // 1 | 7 | 30
    let day = '' // one chosen day, instead of the range
    const older = {} // chosen days from before the 30 that are always loaded
    let cache = null
    let loading = false
    let error = ''
    let host = null

    function sumMaps(rows, field) {
        const out = {}
        for (const r of rows) {
            const m = r[field] || {}
            for (const [k, v] of Object.entries(m)) {
                const num = Number(v) || 0
                if (num > 0) out[k] = (out[k] || 0) + num
            }
        }
        return out
    }

    function rankedList(map, labels) {
        return Object.entries(map)
            .map(([k, count]) => ({ key: k, label: labels[k] || k, count }))
            .sort((a, b) => b.count - a.count)
    }

    function shortDay(iso) {
        const [, m, d] = iso.split('-')
        return Number(m) + '/' + Number(d)
    }

    function renderBars(items, emptyMsg) {
        if (!items.length) return '<p class="adm-empty">' + esc(emptyMsg) + '</p>'
        const total = items.reduce((s, x) => s + x.count, 0) || 1
        const max = items[0].count || 1
        return '<ul class="adm-rank">' + items.map(item => {
            const pct = Math.round((item.count / total) * 100)
            const w = Math.max(4, Math.round((item.count / max) * 100))
            return '<li>' +
                '<div class="adm-rank-head"><span>' + esc(item.label) + '</span><b>' + item.count.toLocaleString() + ' <small>(' + pct + '%)</small></b></div>' +
                '<div class="adm-bar"><div class="adm-bar-fill" style="width:' + w + '%"></div></div>' +
                '</li>'
        }).join('') + '</ul>'
    }

    function renderTrend(rows) {
        const ordered = rows.slice().reverse()
        const max = Math.max(1, ...ordered.map(r => r.visitors))
        const dense = ordered.length > 10
        return '<div class="adm-chart' + (dense ? ' is-dense' : '') + '">' +
            ordered.map(r => {
                const h = r.visitors ? Math.max(6, Math.round((r.visitors / max) * 100)) : 2
                return '<div class="adm-col" title="' + esc(r.day + ': ' + r.visitors + ' visitors, ' + r.views + ' views') + '">' +
                    '<span class="adm-col-val">' + (r.visitors || '') + '</span>' +
                    '<div class="adm-col-track"><div class="adm-col-bar' + (r.visitors ? '' : ' is-zero') + '" style="height:' + h + '%"></div></div>' +
                    '<span class="adm-col-day">' + esc(shortDay(r.day)) + '</span>' +
                    '</div>'
            }).join('') +
            '</div>'
    }

    // A flat picture of the Earth: left and top follow longitude and latitude directly.
    const NORTH = 80, SOUTH = -58
    function renderMap(items) {
        const max = Math.max(1, ...items.map(x => x.count))
        const dots = items.filter(x => places?.[x.key]).map(x => {
            const [lat, lon] = places[x.key], size = Math.round(16 + 24 * Math.sqrt(x.count / max))
            return '<span class="adm-dot" style="left:' + ((lon + 180) / 3.6).toFixed(2) + '%;top:' + ((NORTH - lat) / (NORTH - SOUTH) * 100).toFixed(2) + '%;width:' + size + 'px" title="' + esc(x.label + ': ' + x.count) + '"></span>'
        }).join('')
        return '<div class="adm-map" role="img" aria-label="' + esc(items.length ? 'World map. ' + items.slice(0, 5).map(x => x.label + ' ' + x.count).join(', ') : 'World map with no visits yet') + '">' +
            '<img src="games/lok-yatra/earth.webp" alt="">' + dots + '</div>'
    }

    const todayKey = () => {
        const d = new Date()
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
    }
    const dayName = key => new Date(key + 'T12:00').toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    const dayRow = key => cache?.find(r => r.day === key) || older[key]

    function draw() {
        if (!host) return
        if (typeof CloudSync === 'undefined' || !CloudSync.isAdmin()) {
            host.innerHTML = '<section class="adm"><div class="set-card"><h3>Admin Dashboard</h3>' +
                '<p>This page is restricted to site administrators. Sign in with an admin account from <a class="link" href="#settings">Settings</a>.</p></div></section>'
            return
        }

        const seg = (val, label) => '<button type="button" class="seg' + (!day && range === val ? ' on' : '') + '" aria-pressed="' + (!day && range === val) + '" data-range="' + val + '">' + label + '</button>'
        const refreshSvg = svg('<path d="M21 12a9 9 0 0 1-15.4 6.4L3 16m0 5v-5h5M3 12a9 9 0 0 1 15.4-6.4L21 8m0-5v5h-5"/>')

        host.innerHTML = '<section class="adm">' +
            '<div class="adm-head">' +
            '<div><h2>Admin Dashboard</h2><p class="adm-sub">Aggregated usage from all visitors (signed-in &amp; guest)</p></div>' +
            '<div class="adm-controls">' +
            '<div class="segs adm-segs">' + seg(1, 'Today') + seg(7, '7d') + seg(30, '30d') + '</div>' +
            '<input type="date" id="adm-day" class="adm-day' + (day ? ' on' : '') + '" aria-label="Show one day" title="Show one day" min="' + FIRST_DAY + '" max="' + todayKey() + '" value="' + day + '">' +
            '<button type="button" class="minor" id="adm-refresh"' + (loading ? ' disabled' : '') + '>' + refreshSvg + '<span>Refresh</span></button>' +
            '</div></div>' +
            '<div id="adm-body" class="adm-body">' + bodyHtml() + '</div>' +
            '</section>'

        host.querySelectorAll('[data-range]').forEach(btn => {
            btn.onclick = () => { range = Number(btn.dataset.range); day = ''; draw() }
        })
        // Only the numbers are redrawn here, so a date can be typed without losing the cursor.
        const picker = host.querySelector('#adm-day')
        picker.onchange = () => {
            if (!picker.validity.valid || picker.value === day) return
            day = picker.value
            error = ''
            picker.classList.toggle('on', !!day)
            host.querySelectorAll('[data-range]').forEach(btn => {
                const on = !day && range === Number(btn.dataset.range)
                btn.classList.toggle('on', on)
                btn.setAttribute('aria-pressed', on)
            })
            drawBody()
            if (day && cache && !dayRow(day)) loadDay(day)
        }
        const refBtn = host.querySelector('#adm-refresh')
        if (refBtn) refBtn.onclick = () => load(true)
    }

    function drawBody() {
        const box = host?.querySelector('#adm-body')
        if (box) box.innerHTML = bodyHtml()
    }

    function bodyHtml() {
        let body = ''
        if (!error && (loading && !cache || day && cache && !dayRow(day))) {
            body = '<div class="set-card"><p class="adm-empty">Loading analytics…</p></div>'
        } else if (error) {
            body = '<div class="set-card"><p class="sync-error">' + esc(error) + '</p></div>'
        } else if (cache) {
            const rows = day ? [dayRow(day)] : cache.slice(0, range)
            const visitors = rows.reduce((s, r) => s + r.visitors, 0)
            const views = rows.reduce((s, r) => s + r.views, 0)
            const games = rankedList(sumMaps(rows, 'games'), GAME_LABELS)
            const sections = rankedList(sumMaps(rows, 'sections'), SECTION_LABELS)
            const countryMap = sumMaps(rows, 'countries')
            const countries = rankedList(countryMap, Object.fromEntries(Object.keys(countryMap).map(k => [k, countryName(k)])))
            const langMap = sumMaps(rows, 'lang')
            const themeMap = sumMaps(rows, 'theme')
            const langTotal = (langMap.en || 0) + (langMap.gu || 0)
            const themeTotal = (themeMap.light || 0) + (themeMap.dark || 0)
            const enPct = langTotal ? Math.round(((langMap.en || 0) / langTotal) * 100) : 0
            const guPct = langTotal ? 100 - enPct : 0
            const darkPct = themeTotal ? Math.round(((themeMap.dark || 0) / themeTotal) * 100) : 0
            const topGame = games[0]
            const devices = rankedList(sumMaps(rows, 'device'), { phone: 'Phone', tablet: 'Tablet', computer: 'Computer' })
            const deviceTotal = devices.reduce((s, x) => s + x.count, 0)
            const share = x => x.label + ' ' + Math.round(x.count / deviceTotal * 100) + '%'

            body =
                '<div class="adm-kpis">' +
                '<div class="adm-kpi"><small>Daily Visitors</small><strong>' + visitors.toLocaleString() + '</strong><span>' + (day ? esc(dayName(day)) : range === 1 ? 'Today' : 'Last ' + range + ' days') + '</span></div>' +
                '<div class="adm-kpi"><small>Section &amp; Game Views</small><strong>' + views.toLocaleString() + '</strong><span>' + (visitors ? (views / visitors).toFixed(1) + ' / visitor' : 'Batched unique hits') + '</span></div>' +
                '<div class="adm-kpi"><small>Most Played</small><strong>' + esc(topGame ? topGame.label : '—') + '</strong><span>' + (topGame ? topGame.count.toLocaleString() + ' plays' : 'No plays yet') + '</span></div>' +
                '<div class="adm-kpi"><small>Language &amp; Theme</small><strong>' + (langTotal ? enPct + '% EN · ' + guPct + '% GU' : '—') + '</strong><span>' + (themeTotal ? darkPct + '% Dark mode' : 'No data yet') + '</span></div>' +
                '<div class="adm-kpi"><small>Devices</small><strong>' + (devices[0] ? share(devices[0]) : '—') + '</strong><span>' + (devices.length > 1 ? devices.slice(1).map(share).join(' · ') : devices[0] ? 'Only device type so far' : 'No data yet') + '</span></div>' +
                '</div>' +
                '<div class="adm-grid' + (!day && range > 1 ? ' has-trend' : '') + '">' +
                (!day && range > 1 ? '<div class="set-card adm-trend"><h3>Daily Visitors Trend</h3>' + renderTrend(rows) + '</div>' : '') +
                '<div class="set-card adm-world"><h3>Where Visitors Are</h3>' + renderMap(countries) + '</div>' +
                '<div class="set-card adm-countries"><h3>Visitors by Country</h3>' + renderBars(countries.slice(0, 12), 'No countries counted in this period yet.') + '<p class="adm-note">Estimated from each device’s time zone.</p></div>' +
                '<div class="set-card"><h3>Most Played Games &amp; Activities</h3>' + renderBars(games, 'No game plays logged in this period yet.') + '</div>' +
                '<div class="set-card"><h3>Most Visited Sections</h3>' + renderBars(sections, 'No section visits logged in this period yet.') + '</div>' +
                '</div>'
        }

        return body
    }

    async function load(force = false) {
        if (loading || (cache && !force)) { draw(); return }
        if (typeof CloudSync === 'undefined' || !CloudSync.isAdmin()) { draw(); return }
        loading = true
        error = ''
        draw()
        try {
            places ??= await fetch('countries.json').then(r => r.json()).then(d => d.places).catch(() => null)
            cache = await CloudSync.fetchAnalytics(30)
            for (const key of Object.keys(older)) delete older[key]
            if (day && !dayRow(day)) older[day] = (await CloudSync.fetchAnalytics([day]))[0]
        } catch (err) {
            error = err?.message || 'Could not load analytics.'
        } finally {
            loading = false
            draw()
        }
    }

    async function loadDay(key) {
        error = ''
        try {
            older[key] = (await CloudSync.fetchAnalytics([key]))[0]
        } catch (err) {
            if (day === key) error = err?.message || 'Could not load that day.'
        }
        if (day === key) drawBody()
    }

    function mount(el) {
        host = el
        load(false)
    }

    if (typeof CloudSync !== 'undefined') {
        CloudSync.subscribe(() => {
            if (host && location.hash === '#admin') load(false)
        })
    }

    return { mount }
})()
