/* Kirtans for Kids reader. Data comes from Katha-Mantavya (kirtans/*.json). */
const KirtanReader = (() => {
    const files = {}
    const explains = {}
    let searchTimer = null
    const FAV_KEY = 'kirtan-favs'
    const LAST_KEY = 'kirtan-last'
    const SCRIPT_KEY = 'kirtan-script'
    const SIZE_KEY = 'kirtan-size'
    const SIZES = [0.76, 0.88, 1, 1.14, 1.3, 1.48]

    // Kids-friendly daily collections first, then Nand Santos.
    const DAILY = [
        { id: 'aarti', file: 'all_aarti_ashtak_collection.json', img: 'kirtans/img/aarti.webp', sticker: true, emoji: '🪔', bg: '#fff1d6', fg: '#813c16', en: 'Aarti & Ashtak', gu: 'આરતી અને અષ્ટક', desc_en: 'Daily prayers & morning-evening aartis', desc_gu: 'રોજની પ્રાર્થના અને આરતીઓ', count: 26 },
        { id: 'chesta', file: 'nitya_kriya.json', section: 'full_chesta', img: 'kirtans/img/chesta.webp', sticker: true, emoji: '🌙', bg: '#e6f0fb', fg: '#24508a', en: 'Chesta', gu: 'ચેષ્ટા', desc_en: '13 padas of Maharaj’s daily life', desc_gu: 'મહારાજની નિત્યલીલાના ૧૩ પદ', count: 13 },
        { id: 'shayan', file: 'nitya_kriya.json', section: 'shayan_kirtans', img: 'kirtans/img/shayan.webp', sticker: true, emoji: '✨', bg: '#f2e9fc', fg: '#5a3a7a', en: 'Bedtime (Shayan)', gu: 'શયન કીર્તન', desc_en: 'Calm night kirtans before sleep', desc_gu: 'સૂતા પહેલાનાં શાંત કીર્તનો', count: 4 },
        { id: 'dhyan', file: 'nitya_kriya.json', section: 'dhyan_chintamani', img: 'kirtans/img/dhyan.webp', sticker: true, emoji: '🪷', bg: '#e0f3e8', fg: '#115a43', en: 'Murti Dhyan', gu: 'મૂર્તિ ધ્યાન', desc_en: 'Vandu Sahajanand rasrup (8 padas)', desc_gu: 'વંદું સહજાનંદ રસરૂપ (૮ પદ)', count: 1 },
        { id: 'godi', file: 'nitya_kriya.json', section: 'godi_padas', img: 'kirtans/img/godi.webp', sticker: true, emoji: '🎶', bg: '#ffe8ee', fg: '#8a2b4d', en: 'Godi Padas', gu: 'ગોદી પદ', desc_en: 'Evening sabha singing padas', desc_gu: 'સાંજની સભાના ગોદી પદ', count: 12 },
    ]

    const SAINTS = [
        { id: 'muktanand', file: 'muktanand_swami_kirtans.json', img: 'kirtans/img/muktanand.jpg', bg: '#fff1d6', fg: '#813c16', en: 'Muktanand Swami', gu: 'મુક્તાનંદ સ્વામી', desc_en: 'Aarti, thals & wise bhakti', desc_gu: 'આરતી, થાળ અને જ્ઞાનભક્તિ', count: 173 },
        { id: 'premanand', file: 'premanand_swami_kirtans.json', img: 'kirtans/img/premanand.jpg', bg: '#e0f3e8', fg: '#115a43', en: 'Premanand Swami', gu: 'પ્રેમાનંદ સ્વામી', desc_en: 'Leela padas & loving bhakti', desc_gu: 'લીલા પદ અને પ્રેમભક્તિ', count: 689 },
        { id: 'brahmanand', file: 'brahmanand_swami_kirtans.json', img: 'kirtans/img/brahmanand.jpg', bg: '#e6f0fb', fg: '#24508a', en: 'Brahmanand Swami', gu: 'બ્રહ્માનંદ સ્વામી', desc_en: 'Utsav songs & joyful stutis', desc_gu: 'ઉત્સવ પદ અને સ્તુતિઓ', count: 269 },
        { id: 'nishkulanand', file: 'nishkulanand_swami_kirtans.json', img: 'kirtans/img/nishkulanand.jpg', bg: '#f2e9fc', fg: '#5a3a7a', en: 'Nishkulanand Swami', gu: 'નિષ્કુળાનંદ સ્વામી', desc_en: 'Good advice & Chosath Padi', desc_gu: 'ઉપદેશ અને ચોસઠ પદી', count: 172 },
        { id: 'devanand', file: 'devanand_swami_kirtans.json', img: 'kirtans/img/devanand.jpg', bg: '#ffe8ee', fg: '#8a2b4d', en: 'Devanand Swami', gu: 'દેવાનંદ સ્વામી', desc_en: 'Awakening songs & guidance', desc_gu: 'ચેતવણી અને સદ્‌ઉપદેશ', count: 64 },
        { id: 'other', file: 'other_paramhansas_kirtans.json', img: 'kirtans/img/other_paramhansas.jpg', bg: '#e3f5f1', fg: '#145a50', en: 'Other Nand Santos', gu: 'અન્ય નંદ સંતો', desc_en: 'Krushnanand, Shatanand & more', desc_gu: 'કૃષ્ણાનંદ, શતાનંદ અને અન્ય', count: 87 },
        { id: 'acharya', file: 'acharya_parampara_kirtans.json', img: 'kirtans/img/acharya_parampara.jpg', bg: '#fff4e0', fg: '#7c4a12', en: 'Acharya Parampara', gu: 'આચાર્ય પરંપરા', desc_en: 'Viharilalji & Ayodhyaprasadji', desc_gu: 'વિહારીલાલજી અને અયોધ્યાપ્રસાદજી', count: 20 },
    ]

    const FILE_TO_COL = Object.fromEntries(SAINTS.map(s => [s.file, s.id]))
    FILE_TO_COL['all_aarti_ashtak_collection.json'] = 'aarti'

    const ALL_COLS = [...DAILY, ...SAINTS]
    const colById = id => ALL_COLS.find(c => c.id === id)
    const colName = c => lang ? c.gu : c.en
    const colDesc = c => lang ? c.desc_gu : c.desc_en
    const itemTitle = it => (lang ? (it.title_gu || it.title_en) : (it.title_en || it.title_gu)) || ''
    const itemWriter = it => (lang ? (it.writer_gu || it.writer_en) : (it.writer_en || it.writer_gu)) || ''
    const itemRaag = it => (lang ? (it.raag_gu || it.raag_en) : (it.raag_en || it.raag_gu)) || ''
    const itemCat = it => (lang ? (it.category_gu || it.category_en) : (it.category_en || it.category_gu)) || ''

    const DAILY_IDS = new Set(DAILY.map(d => d.id))
    function loadExplain(colId) {
        const key = DAILY_IDS.has(colId) ? 'daily' : colId
        return explains[key] ??= fetch('kirtans/explain/' + key + '.json').then(r => {
            if (!r.ok) return {}
            return r.json()
        }).catch(() => ({}))
    }
    const saarthiIcon = '<img class="kn-saarthi-ico" src="saarthiAI-icon.webp" width="22" height="22" alt="" aria-hidden="true">'
    function renderExplainCard(ex, exLang) {
        const isGu = exLang === 'gu'
        const meaning = isGu ? (ex.m_gu || ex.m_en) : (ex.m_en || ex.m_gu)
        const verses = isGu ? (ex.v_gu || ex.v_en || []) : (ex.v_en || ex.v_gu || [])
        const lesson = isGu ? (ex.l_gu || ex.l_en) : (ex.l_en || ex.l_gu)
        const words = isGu ? (ex.w_gu || ex.w_en || []) : (ex.w_en || ex.w_gu || [])
        return `<div class="kn-explain-box">
            <div class="kn-explain-head">
                <div class="kn-explain-title">${saarthiIcon}<strong>${isGu ? 'સારથિ AI · સરળ સમજૂતી' : 'Saarthi AI · Simple Meaning'}</strong></div>
                <div class="kn-explain-actions">
                    <div class="kn-explain-lang" role="group" aria-label="${t('Explanation language', 'સમજૂતીની ભાષા')}">
                        <button type="button" data-ex-lang="en" class="${!isGu ? 'on' : ''}">En</button>
                        <button type="button" data-ex-lang="gu" class="${isGu ? 'on' : ''}">ગુજ</button>
                    </div>
                    <button type="button" class="kn-explain-close" data-ex-close aria-label="${t('Close explanation', 'સમજૂતી બંધ કરો')}">&times;</button>
                </div>
            </div>
            <p class="kn-explain-text">${esc(meaning)}</p>
            ${verses.length ? `<div class="kn-explain-verses"><small>${isGu ? 'પંક્તિ મુજબ સમજ' : 'Verse by verse'}</small><ul>${verses.map(v => `<li>${esc(v)}</li>`).join('')}</ul></div>` : ''}
            ${lesson ? `<div class="kn-explain-lesson"><small>${isGu ? 'આજની શીખ' : 'For me today'}</small><p>${esc(lesson)}</p></div>` : ''}
            ${words.length ? `<div class="kn-explain-words">${words.map(w => `<span>${esc(w)}</span>`).join('')}</div>` : ''}
        </div>`
    }

    const loadJson = file => files[file] ??= fetch('kirtans/' + file).then(r => {
        if (!r.ok) throw new Error(file + ' ' + r.status)
        return r.json()
    }).catch(e => { delete files[file]; throw e })

    async function loadCollection(col) {
        const data = await loadJson(col.file)
        if (col.section) {
            const sec = data.sections?.[col.section]
            return (sec?.padas || sec?.kirtans || [])
        }
        return Array.isArray(data) ? data : []
    }

    function getFavs() {
        const f = get(FAV_KEY, [])
        return Array.isArray(f) ? f : []
    }
    function isFav(colId, itemId) {
        return getFavs().some(x => x.id === itemId)
    }
    function toggleFav(colId, it) {
        let favs = getFavs()
        const idx = favs.findIndex(x => x.id === it.id)
        if (idx >= 0) {
            favs.splice(idx, 1)
        } else {
            favs.unshift({
                id: it.id,
                col: colId,
                title_gu: it.title_gu || '',
                title_en: it.title_en || '',
                writer_gu: it.writer_gu || '',
                writer_en: it.writer_en || '',
            })
        }
        save(FAV_KEY, favs.slice(0, 100))
        return idx < 0
    }

    const getLast = () => {
        const l = get(LAST_KEY, null)
        return l && l.col && l.id ? l : null
    }

    const getScript = () => {
        const s = get(SCRIPT_KEY, null)
        if (s === 'gu' || s === 'en' || s === 'both') return s
        return 'both'
    }
    const getSizeIdx = () => {
        const s = get(SIZE_KEY, 2)
        return Number.isInteger(s) && s >= 0 && s < SIZES.length ? s : 2
    }

    const starSvg = filled => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${filled ? 'is-fav' : ''}"><path d="M12 3.5l2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.9-5.4 2.9 1-6-4.3-4.2 6-.9z"/></svg>`
    const playSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg>'
    const searchSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>'

    function unmount() {
        if (searchTimer) { clearTimeout(searchTimer); searchTimer = null }
    }

    function mount(main, colId, itemId) {
        const hash = location.hash
        const still = () => location.hash === hash
        if (!colId) {
            renderLanding(main)
            return
        }
        if (colId === 'favorites') {
            renderFavorites(main)
            return
        }
        const col = colById(colId)
        if (!col) { location.replace('#kirtans'); return }
        main.innerHTML = `<p class="gita-loading">${t('Opening kirtans…', 'કીર્તન ખૂલે છે…')}</p>`
        loadCollection(col).then(items => {
            if (!still()) return
            if (!itemId) {
                if (items.length === 1) {
                    renderReader(main, col, items, 0)
                    return
                }
                renderCollection(main, col, items)
                return
            }
            const idx = items.findIndex(x => x.id === itemId)
            if (idx < 0) { location.replace('#kirtans/' + col.id); return }
            renderReader(main, col, items, idx)
        }).catch(() => {
            if (still()) main.innerHTML = `<p class="gita-loading">${t('Could not load kirtans. Please check your connection and try again.', 'કીર્તન લોડ થઈ શક્યા નથી. કનેક્શન તપાસીને ફરી પ્રયાસ કરો.')}</p>`
        })
    }

    function cardHtml(c) {
        const visual = c.img
            ? `<img class="kn-portrait${c.sticker ? ' kn-sticker' : ''}" src="${c.img}" width="96" height="96" loading="lazy" alt="">`
            : `<span class="kn-emoji" aria-hidden="true">${c.emoji}</span>`
        return `<a class="kn-card" style="background:${c.bg};color:${c.fg}" href="#kirtans/${c.id}">
            ${visual}
            <div class="kn-card-body">
                <h3>${esc(colName(c))}</h3>
                <p>${esc(colDesc(c))}</p>
                <small>${n(c.count)} ${t('kirtans', 'કીર્તન')}</small>
            </div>
        </a>`
    }

    function renderLanding(main) {
        const last = getLast()
        const favs = getFavs()
        main.innerHTML = `<section class="world-section">
            <h2>${t('Kirtans', 'કીર્તન')}${sparkIcon}</h2>
            <div class="kn-top-bar">
                <label class="kn-search">
                    ${searchSvg}
                    <input type="search" id="kn-search-input" placeholder="${t('Search 1,480+ kirtans…', '૧,૪૮૦+ કીર્તન શોધો…')}" autocomplete="off">
                </label>
                <div class="kn-quick-pills">
                    ${last ? `<a class="kn-pill is-primary" href="#kirtans/${esc(last.col)}/${esc(last.id)}">${playSvg}<span>${t('Continue:', 'આગળ:')} ${esc(lang ? (last.title_gu || last.title_en) : (last.title_en || last.title_gu))}</span></a>` : ''}
                    <a class="kn-pill" href="#kirtans/favorites">${starSvg(favs.length > 0)}<span>${t('Favorites', 'મનપસંદ')}${favs.length ? ' (' + n(favs.length) + ')' : ''}</span></a>
                </div>
            </div>
            <div id="kn-search-results" class="kn-results" hidden></div>
            <div id="kn-browse">
                <div class="title kn-subhead"><h2>${t('Daily Nitya Niyam', 'રોજના નિત્યનિયમ')}</h2></div>
                <div class="kn-grid">${DAILY.map(cardHtml).join('')}</div>
                <div class="title kn-subhead"><h2>${t('Nand Santos & Composers', 'નંદ સંતો અને કવિઓ')}</h2></div>
                <div class="kn-grid">${SAINTS.map(cardHtml).join('')}</div>
            </div>
        </section>`

        const input = $('#kn-search-input')
        const results = $('#kn-search-results')
        const browse = $('#kn-browse')
        input.addEventListener('input', () => {
            clearTimeout(searchTimer)
            const q = input.value.trim().toLowerCase()
            if (!q) {
                results.hidden = true
                results.innerHTML = ''
                browse.hidden = false
                return
            }
            searchTimer = setTimeout(async () => {
                results.hidden = false
                browse.hidden = true
                results.innerHTML = `<p class="gita-loading">${t('Searching…', 'શોધીએ છીએ…')}</p>`
                try {
                    const idx = await loadJson('kirtan_index.json')
                    const matches = idx.filter(it =>
                        (it.title_gu || '').toLowerCase().includes(q) ||
                        (it.title_en || '').toLowerCase().includes(q) ||
                        (it.writer_gu || '').toLowerCase().includes(q) ||
                        (it.writer_en || '').toLowerCase().includes(q) ||
                        (it.category_en || '').toLowerCase().includes(q) ||
                        (it.category_gu || '').toLowerCase().includes(q)
                    ).slice(0, 60)
                    if (!matches.length) {
                        results.innerHTML = `<p class="gita-loading">${t('No kirtans found. Try another word!', 'કોઈ કીર્તન મળ્યું નથી. બીજો શબ્દ અજમાવો!')}</p>`
                        return
                    }
                    results.innerHTML = `<div class="rows kn-rows">${matches.map(it => {
                        const file = (it.dataset_file || '').replace(/^data\//, '')
                        const col = FILE_TO_COL[file] || 'premanand'
                        return rowHtml(col, it)
                    }).join('')}</div>`
                    bindFavButtons(results)
                } catch {
                    results.innerHTML = `<p class="gita-loading">${t('Could not search right now.', 'હમણાં શોધી શકાયું નથી.')}</p>`
                }
            }, 180)
        })
    }

    function rowHtml(colId, it, numLabel) {
        const fav = isFav(colId, it.id)
        const meta = [itemWriter(it), itemRaag(it), itemCat(it)].filter(Boolean).slice(0, 2).join(' · ')
        return `<div class="row kn-row">
            <a class="kn-row-link" href="#kirtans/${esc(colId)}/${esc(it.id)}">
                <span class="gita-badge">${numLabel !== undefined ? n(numLabel) : '♪'}</span>
                <div class="kn-row-text">
                    <b>${esc(itemTitle(it))}</b>
                    ${meta ? `<span class="gita-line">${esc(meta)}</span>` : ''}
                </div>
            </a>
            <button type="button" class="kn-fav-btn" data-col="${esc(colId)}" data-id="${esc(it.id)}" aria-label="${fav ? t('Remove favorite', 'મનપસંદમાંથી કાઢો') : t('Save favorite', 'મનપસંદમાં ઉમેરો')}" aria-pressed="${fav}">${starSvg(fav)}</button>
        </div>`
    }

    function bindFavButtons(root, itemMap) {
        root.querySelectorAll('.kn-fav-btn').forEach(btn => {
            btn.onclick = e => {
                e.preventDefault()
                e.stopPropagation()
                const colId = btn.dataset.col, id = btn.dataset.id
                const it = itemMap?.get(id) || {
                    id,
                    title_gu: btn.closest('.kn-row')?.querySelector('b')?.textContent || '',
                    title_en: btn.closest('.kn-row')?.querySelector('b')?.textContent || '',
                }
                const now = toggleFav(colId, it)
                btn.setAttribute('aria-pressed', now)
                btn.innerHTML = starSvg(now)
            }
        })
    }

    function renderFavorites(main) {
        setSubnav({ back: '#kirtans', title: t('My Favorites', 'મારા મનપસંદ'), reading: t('Kirtans', 'કીર્તન') })
        const favs = getFavs()
        if (!favs.length) {
            main.innerHTML = `<section class="kn-empty" style="background:#fff1d6;color:#813c16">
                <span class="kn-emoji" aria-hidden="true">⭐</span>
                <h2>${t('No favorite kirtans yet!', 'હજી કોઈ મનપસંદ કીર્તન નથી!')}</h2>
                <p>${t('Tap the star on any kirtan to keep it here for quick singing.', 'કોઈપણ કીર્તન પર સ્ટાર દબાવો એટલે તે અહીં ઝડપથી મળી જશે.')}</p>
                <a class="cta" href="#kirtans">${t('Explore Kirtans', 'કીર્તન જુઓ')}</a>
            </section>`
            return
        }
        const map = new Map(favs.map(x => [x.id, x]))
        main.innerHTML = `<div class="rows kn-rows">${favs.map(it => rowHtml(it.col, it)).join('')}</div>`
        bindFavButtons(main, map)
    }

    function renderCollection(main, col, items) {
        setSubnav({ back: '#kirtans', title: colName(col), reading: t('Kirtans', 'કીર્તન') })
        const visual = col.img
            ? `<img class="kn-portrait${col.sticker ? ' kn-sticker' : ''}" src="${col.img}" width="96" height="96" alt="">`
            : `<span class="kn-emoji" aria-hidden="true">${col.emoji}</span>`
        main.innerHTML = `<section class="kn-banner" style="background:${col.bg};color:${col.fg}">
            ${visual}
            <div><h2>${esc(colName(col))}</h2><p>${esc(colDesc(col))} · ${n(items.length)} ${t('kirtans', 'કીર્તન')}</p></div>
        </section>
        <div class="kn-filter-bar">
            <label class="kn-search">
                ${searchSvg}
                <input type="search" id="kn-col-filter" placeholder="${t('Filter this list…', 'આ યાદીમાં શોધો…')}" autocomplete="off">
            </label>
        </div>
        <div class="rows kn-rows" id="kn-col-rows"></div>`

        const map = new Map(items.map(x => [x.id, x]))
        const rowsEl = $('#kn-col-rows')
        const filterEl = $('#kn-col-filter')

        const AARTI_GROUPS = [
            { en: 'Daily Nitya Vidhi', gu: 'રોજની નિત્યવિધિ', ids: ['pk_1_154', 'pk_dhun_ramkrushnagovind', 'pk_ashtak_radhikakrishna', 'pk_1_155', 'pk_jaynad_mukhya_mandir', 'pk_dandvat_shlok', 'pk_prarthana_nijashritanam'] },
            { en: 'Mandir Aartis', gu: 'મંદિરની આરતીઓ', ids: ['pk_1_193', 'pk_1_194', 'pk_1_195', 'pk_1_196', 'pk_2_1003'] },
            { en: 'More Ashtaks', gu: 'વધારાના અષ્ટકો', ids: ['pk_1_4010', 'pk_1_4011', 'pk_1_4012'] },
            { en: 'Sanskrit Stotras & Ashtaks', gu: 'સંસ્કૃત સ્તોત્રો અને અષ્ટક', ids: ['pk_2_19005', 'pk_1_4002', 'pk_1_4003', 'pk_2_19001', 'pk_2_19002', 'pk_2_19003', 'pk_2_19004', 'pk_2_19006', 'pk_2_19007', 'pk_2_19008', 'pk_2_19009'] },
        ]

        function draw() {
            const q = filterEl.value.trim().toLowerCase()
            const shown = items.filter(it => {
                if (!q) return true
                return (it.title_gu || '').toLowerCase().includes(q) ||
                    (it.title_en || '').toLowerCase().includes(q) ||
                    (it.category_en || '').toLowerCase().includes(q) ||
                    (it.category_gu || '').toLowerCase().includes(q)
            })
            if (!shown.length) {
                rowsEl.innerHTML = `<p class="gita-loading">${t('No matches found.', 'કોઈ કીર્તન મળ્યું નથી.')}</p>`
                return
            }
            if (col.id === 'aarti' && !q) {
                let num = 1
                rowsEl.innerHTML = AARTI_GROUPS.map(g => {
                    const list = g.ids.map(id => map.get(id)).filter(Boolean)
                    if (!list.length) return ''
                    return `<h3 class="kn-group-title">${esc(lang ? g.gu : g.en)}</h3>` +
                        `<div class="rows kn-rows">${list.map(it => rowHtml(col.id, it, num++)).join('')}</div>`
                }).join('')
                rowsEl.classList.remove('rows')
            } else {
                rowsEl.classList.add('rows')
                rowsEl.innerHTML = shown.map((it, i) => rowHtml(col.id, it, i + 1)).join('')
            }
            bindFavButtons(rowsEl, map)
        }
        draw()
        filterEl.addEventListener('input', draw)
    }

    function splitStanzas(text) {
        if (!text) return []
        const parts = text.split(/\n\s*\n+/).map(s => s.trim()).filter(Boolean)
        return parts.length ? parts : [text.trim()]
    }

    // Parse a pad/stanza into optional heading ("પદ - 3" / "Pad 3") and numbered verses
    // so trailing markers like "૦૪", "꠶૧", "°ટેક", or "॥ ૧ ॥" become clean mobile badges
    // instead of wrapping alone onto the next line.
    const PAD_HEAD_RE = /^\s*((?:પદ|Pad)\s*[-–]?\s*[૦-૯0-9]+)\s*$/i
    const VERSE_END_RE = /(?:[.…]*\s*[꠶°º·•॥|]*\s*(ટેક|[૦-૯0-9]{1,2})\s*[॥|]*)\s*$/
    const LEAD_REPEAT_RE = /(?:\s*[.…]{2,}\s*[\u0A80-\u0AFFa-zA-ZĀāĪīŪūṚṛṬṭḌḍṆṇŚśṢṣ']*[꠶°º·•]?\s*)$/

    function parsePad(text) {
        const lines = (text || '').split('\n').map(l => l.trim()).filter(Boolean)
        let heading = ''
        if (lines.length && PAD_HEAD_RE.test(lines[0])) {
            heading = lines.shift().replace(/\s+/g, ' ')
        }
        const verses = []
        let buf = []
        for (const raw of lines) {
            const m = VERSE_END_RE.exec(raw)
            if (m) {
                let body = raw.slice(0, m.index).trim()
                // Clean trailing refrain cue like "... આરતી" or "... ho" before the marker
                body = body.replace(/\s*[꠶°º·•]+$/, '').replace(/\s*[.…]{2,}\s*[^\s.…]+$/, m[1] === 'ટેક' ? '' : '$&').trim()
                if (body) buf.push(body)
                verses.push({ badge: m[1].replace(/^૦(?=[૧-૯])/, '').replace(/^0(?=[1-9])/, ''), text: buf.join('\n') })
                buf = []
            } else {
                buf.push(raw)
            }
        }
        if (buf.length) {
            verses.push({ badge: '', text: buf.join('\n') })
        }
        return { heading, verses }
    }

    function renderPadBlock(text, cls, langAttr) {
        const { heading, verses } = parsePad(text)
        const hasBadges = verses.some(v => v.badge)
        if (!heading && !hasBadges) {
            return `<p class="${cls}"${langAttr ? ` lang="${langAttr}"` : ''}>${esc(text)}</p>`
        }
        const headHtml = heading ? `<div class="kn-pad-badge">${esc(heading)}</div>` : ''
        const bodyHtml = verses.map(v => {
            const isTek = v.badge === 'ટેક'
            const badgeHtml = v.badge
                ? `<span class="kn-vnum${isTek ? ' is-tek' : ''}">${esc(v.badge)}</span>`
                : ''
            return `<div class="kn-verse${badgeHtml ? ' has-num' : ''}">${badgeHtml}<p class="${cls}"${langAttr ? ` lang="${langAttr}"` : ''}>${esc(v.text)}</p></div>`
        }).join('')
        return headHtml + bodyHtml
    }

    function renderLyrics(it, script) {
        const guList = (it.stanzas_gu && it.stanzas_gu.length > 1) ? it.stanzas_gu : splitStanzas(it.lyrics_gu)
        const enList = (it.stanzas_en && it.stanzas_en.length > 1) ? it.stanzas_en : splitStanzas(it.lyrics_en)
        if (script === 'gu') {
            const list = guList.length ? guList : enList
            return list.map(st => `<div class="kn-stanza">${renderPadBlock(st, 'kn-gu', 'gu')}</div>`).join('')
        }
        if (script === 'en') {
            const list = enList.length ? enList : guList
            return list.map(st => `<div class="kn-stanza">${renderPadBlock(st, 'kn-en', '')}</div>`).join('')
        }
        // Both scripts
        const max = Math.max(guList.length, enList.length)
        if (!max) return ''
        if (guList.length === enList.length) {
            return guList.map((g, i) => `<div class="kn-stanza">
                <div class="kn-script-block">${renderPadBlock(g, 'kn-gu', 'gu')}</div>
                <div class="kn-script-block is-en">${renderPadBlock(enList[i], 'kn-en', '')}</div>
            </div>`).join('')
        }
        return (guList.length ? `<div class="kn-stanza">${guList.map(g => renderPadBlock(g, 'kn-gu', 'gu')).join('')}</div>` : '') +
            (enList.length ? `<div class="kn-stanza">${enList.map(e => renderPadBlock(e, 'kn-en', '')).join('')}</div>` : '')
    }

    // Pick the best sant portrait for any kirtan based on its author (or collection fallback).
    function authorImg(it, col) {
        const w = ((it.writer_en || '') + ' ' + (it.writer_gu || '')).toLowerCase()
        if (/muktanand|મુક્તાનંદ/.test(w)) return 'kirtans/img/muktanand.jpg'
        if (/premanand|premsakhi|પ્રેમાનંદ|પ્રેમસખી/.test(w)) return 'kirtans/img/premanand.jpg'
        if (/brahmanand|brahmamuni|બ્રહ્માનંદ|બ્રહ્મમુનિ/.test(w)) return 'kirtans/img/brahmanand.jpg'
        if (/nishkulanand|નિષ્કુળાનંદ/.test(w)) return 'kirtans/img/nishkulanand.jpg'
        if (/devanand|દેવાનંદ/.test(w)) return 'kirtans/img/devanand.jpg'
        if (/acharya|viharilal|ayodhyaprasad|આચાર્ય|વિહારીલાલ|અયોધ્યાપ્રસાદ/.test(w)) return 'kirtans/img/acharya_parampara.jpg'
        if (/swami|muni|brahmachari|paramhansa|સ્વામી|મુનિ|બ્રહ્મચારી|પરમહંસ/.test(w)) return 'kirtans/img/other_paramhansas.jpg'
        return col?.img || null
    }

    function renderReader(main, col, items, idx) {
        const it = items[idx]
        save(LAST_KEY, { col: col.id, id: it.id, title_gu: it.title_gu || '', title_en: it.title_en || '' })
        document.body.style.setProperty('--topic-bg', col.bg)
        setSubnav({
            back: items.length === 1 ? '#kirtans' : '#kirtans/' + col.id,
            title: items.length === 1 ? colName(col) : n(idx + 1) + ' / ' + n(items.length),
            reading: t('Kirtans', 'કીર્તન') + (items.length === 1 ? '' : ' · ' + colName(col))
        })

        let script = getScript()
        let sizeIdx = getSizeIdx()
        const fav = isFav(col.id, it.id)
        const writer = itemWriter(it)
        const raag = itemRaag(it)
        const prev = idx > 0 ? items[idx - 1] : null
        const next = idx < items.length - 1 ? items[idx + 1] : null
        const authImg = authorImg(it, col)
        const headVisual = authImg
            ? `<img class="kn-head-img" src="${authImg}" width="64" height="64" alt="${esc(writer)}">`
            : `<span class="kn-head-emoji" aria-hidden="true">${col.emoji || '♪'}</span>`

        main.innerHTML = `<div class="reader kn-reader">
            <article class="page kn-page" style="--kn-scale:${SIZES[sizeIdx]}">
                <div class="kn-page-head">
                    ${headVisual}
                    <div class="kn-head-text">
                        <h2>${esc(itemTitle(it))}</h2>
                        ${(writer || raag) ? `<div class="kn-meta">${writer ? `<span class="kn-chip">${esc(writer)}</span>` : ''}${raag ? `<span class="kn-chip">${t('Raag:', 'રાગ:')} ${esc(raag)}</span>` : ''}</div>` : ''}
                    </div>
                </div>
                <div class="kn-toolbar">
                    <div class="kn-script-segs" role="group" aria-label="${t('Script', 'લિપિ')}">
                        <button type="button" data-script="gu" class="${script === 'gu' ? 'on' : ''}">ગુજ</button>
                        <button type="button" data-script="en" class="${script === 'en' ? 'on' : ''}">ABC</button>
                        <button type="button" data-script="both" class="${script === 'both' ? 'on' : ''}">${t('Both', 'બંને')}</button>
                    </div>
                    <div class="kn-tool-right">
                        <button type="button" class="kn-tool-btn" id="kn-size-down" aria-label="${t('Smaller text', 'નાના અક્ષરો')}">A-</button>
                        <button type="button" class="kn-tool-btn" id="kn-size-up" aria-label="${t('Larger text', 'મોટા અક્ષરો')}">A+</button>
                        <button type="button" class="kn-tool-btn kn-fav-read" id="kn-fav-read" aria-label="${fav ? t('Remove favorite', 'મનપસંદમાંથી કાઢો') : t('Save favorite', 'મનપસંદમાં ઉમેરો')}" aria-pressed="${fav}">${starSvg(fav)}</button>
                    </div>
                </div>
                <div class="kn-explain-wrap" id="kn-explain-wrap" hidden>
                    <button type="button" class="kn-explain-btn" id="kn-explain-btn" aria-expanded="false">
                        ${saarthiIcon}<span>${t('Saarthi AI · Explain simply', 'સારથિ AI · સરળ સમજૂતી')}</span><span class="kn-explain-plus" aria-hidden="true">+</span>
                    </button>
                    <div id="kn-explain-panel" hidden></div>
                </div>
                <div class="kn-lyrics" id="kn-lyrics">${renderLyrics(it, script)}</div>
                <div class="kn-pager">
                    ${prev ? `<a class="nav-pill" href="#kirtans/${esc(col.id)}/${esc(prev.id)}">${prevIcon}<span>${t('Previous', 'પાછળ')}</span></a>` : '<span></span>'}
                    ${next ? `<a class="nav-pill" href="#kirtans/${esc(col.id)}/${esc(next.id)}"><span>${t('Next', 'આગળ')}</span>${nextIcon}</a>` : '<span></span>'}
                </div>
            </article>
        </div>`

        const pageEl = $('.kn-page')
        const lyricsEl = $('#kn-lyrics')
        main.querySelectorAll('[data-script]').forEach(btn => {
            btn.onclick = () => {
                script = btn.dataset.script
                save(SCRIPT_KEY, script)
                main.querySelectorAll('[data-script]').forEach(b => b.classList.toggle('on', b === btn))
                lyricsEl.innerHTML = renderLyrics(it, script)
            }
        })
        $('#kn-size-down').onclick = () => {
            if (sizeIdx > 0) { sizeIdx--; save(SIZE_KEY, sizeIdx); pageEl.style.setProperty('--kn-scale', SIZES[sizeIdx]) }
        }
        $('#kn-size-up').onclick = () => {
            if (sizeIdx < SIZES.length - 1) { sizeIdx++; save(SIZE_KEY, sizeIdx); pageEl.style.setProperty('--kn-scale', SIZES[sizeIdx]) }
        }
        const favBtn = $('#kn-fav-read')
        favBtn.onclick = () => {
            const now = toggleFav(col.id, it)
            favBtn.setAttribute('aria-pressed', now)
            favBtn.innerHTML = starSvg(now)
        }
        const explainWrap = $('#kn-explain-wrap')
        const explainBtn = $('#kn-explain-btn')
        const explainPanel = $('#kn-explain-panel')
        let exLang = script === 'gu' ? 'gu' : script === 'en' ? 'en' : (lang ? 'gu' : 'en')
        let currentEx = null
        function setExplainOpen(open) {
            explainPanel.hidden = !open
            explainBtn.hidden = open
            explainBtn.setAttribute('aria-expanded', String(open))
        }
        function drawExplain() {
            if (!currentEx) return
            explainPanel.innerHTML = renderExplainCard(currentEx, exLang)
            explainPanel.querySelectorAll('[data-ex-lang]').forEach(b => {
                b.onclick = () => { exLang = b.dataset.exLang; drawExplain() }
            })
            const closeBtn = explainPanel.querySelector('[data-ex-close]')
            if (closeBtn) closeBtn.onclick = () => { setExplainOpen(false); explainBtn.focus() }
        }
        main.querySelectorAll('[data-script]').forEach(btn => {
            const orig = btn.onclick
            btn.onclick = () => {
                orig()
                if (script === 'gu' || script === 'en') { exLang = script; drawExplain() }
            }
        })
        loadExplain(col.id).then(map => {
            const ex = map && map[it.id]
            if (!ex || !document.body.contains(explainWrap)) return
            currentEx = ex
            explainWrap.hidden = false
            drawExplain()
            explainBtn.onclick = () => setExplainOpen(true)
        })

        bindSwipe(dir => {
            const target = dir > 0 ? next : prev
            if (target) location.hash = `#kirtans/${col.id}/${target.id}`
        })
    }

    return { mount, unmount }
})()
