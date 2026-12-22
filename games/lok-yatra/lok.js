/* Lok Yatra: a ride on Garud, a rath or a viman from Earth to Akshardham that lets children feel how time changes on the way.
   Sources and open questions are in context/brahma-time.md. */
const LokYatra = (() => {
    let root,
        cv,
        card,
        hint,
        veilBox,
        sign,
        world,
        calm,
        raf = 0,
        listeners = null
    const $ = s => root.querySelector(s)
    const num = v => Math.round(v).toLocaleString(lang ? 'gu-IN-u-nu-gujr' : 'en-US')
    const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
        mix = (a, b, k) => a + (b - a) * k,
        ease = k => k * k * (3 - 2 * k)

    // Bottom to top. Names, order and residents follow the Khagol-Bhugol letter.
    const LOKS = [
        ['Mrutyulok', 'મૃત્યુલોક'],
        ['Bhuvarlok', 'ભુવર્લોક', 'The sky above Earth', 'પૃથ્વી ઉપરનું આકાશ'],
        ['Swarglok', 'સ્વર્ગલોક'],
        ['Maharlok', 'મહર્લોક', 'Home of Aryama and the ancestors', 'અર્યમા અને પિતૃદેવોનું ધામ'],
        ['Janlok', 'જનલોક', 'Home of Bhrugu and other rishis', 'ભૃગુ આદિ ઋષિઓનું ધામ'],
        ['Taplok', 'તપલોક', 'Home of great rishis', 'મહાન ઋષિઓનું ધામ'],
        ['Satyalok', 'સત્યલોક'],
        ['Viraja river', 'વિરજા નદી', 'The river of gems around Golok', 'ગોલોક ફરતી મણિઓની નદી'],
        ['Golok', 'ગોલોક'],
    ]
    const name = i => t(LOKS[i][0], LOKS[i][1])
    let W,
        H,
        S,
        alt = 0,
        lx = 0,
        tx = 0,
        vel = 0,
        T = 0,
        last = 0,
        mode = 'stop',
        target = 0,
        hold = false,
        keyX = 0,
        slow = 0
    let day = 0.3,
        blinkK = 0,
        got = 0,
        items = [],
        done = new Set(),
        step = null,
        tick = null,
        seasons = 0,
        fall = null,
        screen = null

    function size() {
        W = root.clientWidth
        H = root.clientHeight
        S = clamp(Math.min(W / 390, H / 740), 0.55, 1.45)
        world?.resize(W, H)
    }
    const side = () => H <= 560
    const cx = () => (side() ? W * 0.72 : W / 2)
    const isleY = () => (side() ? H * 0.52 : H * 0.36)
    const MURTI = 'games/nitya-puja/japa-murti.webp'
    let zk = 0,
        zt = 0,
        gather = 0,
        wide = 0,
        inside = 'path',
        pz = 0,
        veil = 0,
        seva = null,
        sevaT = 0
    /* The way in follows Bhaktachintamani 159: mountain, Vrindavan, city with four gates, sixteen walls, jewel courtyard, the light. */
    const STAGE = [0, 3, 8, 11.8, 21.5, 24.2, 26],
        GATE0 = 12.6,
        GEMS = ['#f0527a', '#ffd34d', '#45c08f', '#5a8cf0', '#fff4dc']
    const stageOf = z => {
        let i = 0
        while (i < 5 && z >= STAGE[i + 1]) i++
        return i
    }
    const gatesDone = z => clamp(Math.floor((z + 0.64 - GATE0) / 0.56) + 1, 1, 16)
    /* ---------- climbing ---------- */
    function plan(from, to) {
        items = []
        const n = Math.round((to - from) * 3.6) + 2
        let x = 0
        for (let i = 0; i < n; i++) {
            const l = mix(from + 0.42, to - 0.38, i / (n - 1))
            x = clamp(x + (Math.random() - 0.5) * 1.1, -0.75, 0.75)
            items.push({ l, x, k: 'd' })
            if (i % 3 === 1) items.push({ l: l + 0.13, x: clamp(-x + (Math.random() - 0.5) * 0.4, -0.8, 0.8), k: 'c' })
        }
    }
    const climbHint = () => t('Hold to rise. Slide to steer.', 'ઉપર જવા દબાવી રાખો. વળવા આંગળી ખસેડો.')
    // How far the ride can slide on screen, matching the lane in world.js.
    const span = () => Math.min(W * 0.36, H * (side() ? 0.37 : 0.255))
    function climb(to) {
        mode = 'climb'
        target = to
        vel = 0
        slow = 0
        hold = false
        tx = lx = -0.7
        screen = null
        tick = null
        card.hidden = true
        hint.hidden = false
        hint.textContent = climbHint()
        reference()
        plan(alt, to)
        cv.focus()
    }
    function move(dt) {
        slow = Math.max(0, slow - dt)
        const gap = target - alt
        vel = mix(vel, (hold ? 0.42 : 0.06) * (slow > 0 ? 0.3 : 1), 1 - Math.exp(-dt * 4))
        if (gap < 0.5) vel = Math.max(vel, 0.16)
        alt = Math.min(target, alt + vel * dt)
        if (keyX) tx = clamp(tx + keyX * dt * 1.9, -1, 1)
        lx = mix(lx, tx, 1 - Math.exp(-dt * 7))
        for (const o of items) {
            if (o.hit || Math.hypot((o.x - lx) * 5, (o.l - riderL()) * 34) > 1.75) continue
            o.hit = 1
            if (o.k === 'd') {
                got++
                burst(9)
                head()
            } else slow = 1.1
        }
        hint.style.opacity = clamp(1 - (alt - start - 0.6) * 3)
        if (alt >= target - 0.0005) {
            alt = target
            hint.hidden = true
            hint.style.opacity = 1
            arrive(target)
        }
    }
    // The child rides a little below the middle, so what comes next can be seen.
    const riderL = () => alt - 0.17 * clamp(Math.min((alt - start) * 3, (target - alt) * 3)) - 0.02
    let start = 0
    const burst = n => world?.sparkle(n, state())
    function head() {
        $('.lok-diyas span').textContent = num(got)
    }
    function rail() {
        $('.lok-rail').innerHTML = LOKS.map((_, i) =>
            i === 7
                ? ''
                : `<i class="${i === 8 ? 'dham' : ''} ${done.has(i) ? 'done' : ''} ${Math.round(alt) === i ? 'now' : ''}"></i>`,
        )
            .reverse()
            .join('')
    }

    /* ---------- where each part comes from ----------
       Two short lines each, so they fit between the diyas and the language button.
       Verses and open questions are in context/brahma-time.md. */
    const BHUGOL = () => [t('Khagol-Bhugol', 'ભૂગોળ-ખગોળનું'), t('Vachanamrut', 'વચનામૃત')]
    const CHINTAMANI = () => t('Bhaktachintamani 159', 'ભક્તચિંતામણિ ૧૫૯')
    const REFS = {
        ride: () => [t('Vachanamrut', 'વચનામૃત'), t('Gadhada Pratham 1', 'ગઢડા પ્રથમ ૧')],
        swarg: () => [t('Khagol-Bhugol', 'ભૂગોળ-ખગોળ'), t('Bhagavatam 3.11', 'ભાગવત ૩.૧૧')],
        story: () => [t('Bhagavatam', 'શ્રીમદ્ ભાગવત'), t('9.3', '૯.૩')],
        coverings: () => [t('Vasudev Mahatmya', 'વાસુદેવ માહાત્મ્ય'), t('Chapter 16', 'અધ્યાય ૧૬')],
        golok: () => [CHINTAMANI(), t('Vartal 18 · Gita 15.6', 'વરતાલ ૧૮ · ગીતા ૧૫.૬')],
        path: () => [CHINTAMANI()],
        sabha: () => [t('Vachanamrut Loya 14', 'વચનામૃત લોયા ૧૪'), t('Gadhada Madhya 13', 'ગઢડા મધ્ય ૧૩')],
        dham: () => [t('Gadhada Madhya 13', 'ગઢડા મધ્ય ૧૩'), CHINTAMANI()],
        clock: () => [t('Gadhada Pratham 12', 'ગઢડા પ્રથમ ૧૨'), t('Bhagavatam 3.11', 'ભાગવત ૩.૧૧')],
        door: () => [CHINTAMANI()],
    }
    function source() {
        if (mode === 'climb' && target === 8) return alt < 6.85 ? REFS.coverings() : REFS.path()
        if (mode !== 'stop') return BHUGOL()
        return (REFS[screen] || (alt === 8 && !screen ? REFS.golok : BHUGOL))()
    }
    let shownRef = ''
    function reference() {
        const lines = source(),
            all = lines.join(', ')
        if (all === shownRef) return
        shownRef = all
        $('.lok-ref').innerHTML =
            `<div><span class="lok-sr">${t('Source: ', 'સંદર્ભ: ')}</span>${lines.map(s => `<b>${s}</b>`).join(' ')}</div>`
    }

    /* ---------- main loop ---------- */
    let railAt = -1
    // Everything the 3D world needs to know to draw one frame.
    function state() {
        const r = (side() ? 40 : 50) * S
        return {
            ride,
            choosing: screen === 'ride',
            T,
            W,
            H,
            alt,
            lx,
            mode,
            items,
            day,
            seasons,
            blinkK,
            zk,
            inside,
            pz,
            gather,
            wide,
            seva,
            sevaT,
            riderL: riderL(),
            lean: tx - lx,
            side: side(),
            cx: cx(),
            cy: isleY(),
            move: calm ? 0 : 1,
            window: ['swarg', 'blink', 'yug'].includes(screen) ? { x: r + 22, y: r + 74, r } : null,
        }
    }
    function frame(ms) {
        const dt = Math.min(0.05, (ms - last) / 1000 || 0)
        last = ms
        raf = requestAnimationFrame(frame)
        if (!world) return
        T += dt
        if (mode === 'climb') move(dt)
        if (fall && !zk) {
            fall.k = Math.min(1, fall.k + dt / (calm ? 1 : 5.5))
            alt = mix(fall.from, 0, ease(fall.k))
            if (fall.k >= 1) {
                fall = null
                home()
            }
        }
        if (tick) tick(dt)
        // The muktas gather once the child reaches Akshardham; the view then moves closer for darshan.
        if (zk >= 0.5 && inside === 'dham') gather = calm ? 1 : clamp(gather + dt / 7)
        else gather = 0
        wide = clamp(wide + ((screen === 'sabha' ? 1 : -1) * dt) / (calm ? 0.01 : 2.6))
        zk = clamp(zk + ((zt ? 1 : -1) * dt) / (calm ? 0.8 : 2))
        veil = Math.max(0, veil - dt / 1.6)
        reference()
        const s = state(),
            whole = Math.round(alt)
        // White light covers the change from Golok to the way in, and to the throne.
        const bright = inside === 'path' && zk >= 0.5 ? ease(clamp((pz - 24.3) / 1.6)) : 0
        veilBox.style.opacity = Math.max(zk > 0 && zk < 1 ? 1 - ease(clamp(Math.abs(zk - 0.5) * 2.4)) : 0, veil, bright)
        const passing = mode !== 'stop' && !zk && Math.abs(alt - whole) < 0.3 && Math.abs(alt - start) > 0.3
        sign.style.opacity = passing ? 1 : 0
        if (passing && signAt !== whole) {
            signAt = whole
            sign.innerHTML = `<b>${name(whole)}</b>${LOKS[whole][2] ? `<span>${t(LOKS[whole][2], LOKS[whole][3])}</span>` : ''}`
        }
        $('.lok-earth').hidden = !s.window
        if (s.window)
            Object.assign($('.lok-earth').style, { left: s.window.x + 'px', top: s.window.y + s.window.r * 1.12 + 'px' })
        world.draw(s, dt)
        if (railAt !== whole) {
            railAt = whole
            rail()
        }
    }
    let signAt = -1

    /* ---------- cards ---------- */
    function show(html, quiet) {
        const from = document.activeElement,
            i = from === cv ? 0 : [...card.querySelectorAll('button')].indexOf(from)
        card.hidden = false
        card.innerHTML = html
        reference()
        card.scrollTop = 0
        if (!quiet) {
            card.classList.remove('in')
            void card.offsetWidth
            card.classList.add('in')
        }
        if (i >= 0) {
            const all = card.querySelectorAll('button')
            ;(all[quiet ? i : 0] || all[0])?.focus({ preventScroll: true })
        }
    }
    const go = (sel, fn) => card.querySelectorAll(sel).forEach((b, i) => (b.onclick = () => fn(i, b)))
    function scene(fn) {
        step = fn
        fn()
    }
    const where = i => `<div class="lok-where">${t('Lok', 'લોક')} ${num(i + 1)} / ${num(7)}</div><h2>${name(i)}</h2>`
    function arrive(i) {
        mode = 'stop'
        items = []
        done.add(i)
        rail()
        burst(16)
        day = 0.25
        if (i) keep(i)
        ;({ 0: earthCard, 2: swargCard, 6: satyaCard, 8: golokCard })[i]()
    }
    function off(i) {
        start = alt
        climb(i)
    }
    function reset(l) {
        zk = zt = pz = veil = 0
        inside = 'path'
        seva = null
        mode = 'stop'
        fall = null
        tick = null
        items = []
        alt = l
        vel = 0
        hint.hidden = true
        screen = null
        blinkK = 0
        day = 0.25
    }

    const keep = at => save('loks', { at, got, ride })
    // The three ways to Bhagwan's dham named in Vachanamrut Gadhada Pratham 1.
    const RIDES = ['garud', 'rath', 'viman']
    let ride = 'viman'
    const STOPS = [2, 6, 8, 9]
    function intro() {
        reset(0)
        got = 0
        done.clear()
        head()
        rail()
        const saved = get('loks', {}) || {},
            from = STOPS.includes(saved.at) ? saved.at : 0
        scene(() => {
            show(
                `<h1>${t('Lok Yatra', 'લોક યાત્રા')}</h1><p>${t('Our scriptures describe six more worlds above ours, called loks. Choose your ride and fly all the way to the top!', 'આપણાં શાસ્ત્રોમાં આપણી ઉપર બીજા છ લોકનું વર્ણન છે. ચાલો, વાહન પસંદ કરીને સૌથી ઉપર જઈએ!')}</p><div class="lok-row"><button class="lok-cta">${from ? t('Start again', 'શરૂઆતથી જઈએ') : t('Start the yatra', 'યાત્રા શરૂ કરીએ')}</button>${from ? `<button class="lok-alt">${t('Go on from ', 'આગળ વધીએ: ')}${from === 9 ? t('Akshardham', 'અક્ષરધામ') : name(from)}</button>` : ''}</div>`,
            )
            go('.lok-cta', () => rideCard(false, () => arrive(0)))
            // A journey saved before rides existed gets to choose one now.
            go('.lok-alt', () => {
                const on = () => resume(from, saved.got, ride)
                if (!RIDES.includes(saved.ride)) return rideCard(false, on)
                ride = saved.ride
                on()
            })
        })
    }
    function resume(at, n, chosen) {
        ride = RIDES.includes(chosen) ? chosen : 'viman'
        const stop = Math.min(at, 8)
        reset(stop)
        got = Number.isInteger(n) && n > 0 ? n : 0
        for (const i of [0, ...STOPS]) if (i <= stop) done.add(i)
        head()
        rail()
        if (at < 9) return arrive(stop)
        zk = zt = 1
        inside = 'dham'
        sabhaCard()
    }

    function press(b, fn) {
        const set = v => {
            fn(v)
            b.classList.toggle('on', v)
        }
        b.onpointerdown = e => {
            b.setPointerCapture(e.pointerId)
            set(true)
        }
        b.onpointerup = b.onpointercancel = () => set(false)
        b.onkeydown = e => {
            if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault()
                set(true)
            }
        }
        b.onkeyup = b.onblur = () => set(false)
        b.oncontextmenu = e => e.preventDefault()
    }
    /* Hold to turn one full day */
    function holdDay(secs, opt) {
        let on = false,
            k = 0,
            fin = false
        const b = card.querySelector('.lok-hold'),
            bar = card.querySelector('.lok-bar b')
        press(b, v => (on = v))
        tick = dt => {
            if (!on || fin) return
            k = Math.min(1, k + dt / secs)
            day = 0.0 + k
            bar.style.width = k * 100 + '%'
            opt.step?.(k)
            if (k >= 1) {
                fin = true
                tick = null
                day = 0.25
                burst(16)
                opt.end()
            }
        }
    }
    const holdUI = s => `<div class="lok-bar"><b></b></div><button class="lok-cta lok-hold">${s}</button>`
    function earthCard() {
        screen = null
        scene(() => {
            day = 0
            show(
                where(0) +
                    `<p>${t('This is where we live. Hold the button to turn one day.', 'આપણે અહીં રહીએ છીએ. એક દિવસ ફેરવવા બટન દબાવી રાખો.')}</p>` +
                    holdUI(t('Hold to turn the Earth', 'પૃથ્વી ફેરવવા દબાવી રાખો')),
            )
            holdDay(4, {
                end: () =>
                    scene(() => {
                        show(
                            where(0) +
                                `<div class="lok-big">${t('1 day', '૧ દિવસ')}</div><p>${t('One sunrise and one sunset. Remember this. Time will feel different higher up!', 'એક સૂર્યોદય અને એક સૂર્યાસ્ત. આ યાદ રાખજો. ઉપર સમય જુદો લાગશે!')}</p><div class="lok-row"><button class="lok-cta">${t('Fly up to Swarglok', 'સ્વર્ગલોક તરફ ઊડીએ')}</button></div>`,
                        )
                        go('.lok-cta', () => off(2))
                    }),
            })
        })
    }
    function rideCard(chosen, next) {
        screen = 'ride'
        scene(() => {
            const O = [t('Garud', 'ગરુડ'), t('Rath', 'રથ'), t('Viman', 'વિમાન')]
            show(
                `<div class="lok-where">${name(0)}</div><h2>${t('Choose your ride', 'તમારું વાહન પસંદ કરો')}</h2><p>${t('In Vachanamrut Gadhada Pratham 1, Maharaj says some devotees go to Bhagwan’s dham on Garud, some on a rath and some on a viman.', 'વચનામૃત ગઢડા પ્રથમ ૧માં મહારાજ કહે છે કે ભગવાનના ધામમાં કોઈક ભક્ત ગરુડ ઉપર, કોઈક રથ ઉપર અને કોઈક વિમાન ઉપર બેસીને જાય છે.')}</p><div class="lok-row lok-three">${RIDES.map((r, i) => `<button class="lok-alt" aria-pressed="${chosen && r === ride}">${chosen && r === ride ? '✓ ' : ''}${O[i]}</button>`).join('')}</div>${chosen ? `<div class="lok-row"><button class="lok-cta">${t('Let’s go!', 'ચાલો જઈએ!')}</button></div>` : ''}`,
                chosen,
            )
            go('.lok-alt', i => {
                ride = RIDES[i]
                rideCard(true, next)
            })
            if (chosen) card.querySelector('.lok-cta').onclick = next
        })
    }
    function swargCard() {
        screen = 'swarg'
        seasons = 0
        scene(() => {
            day = 0
            seasons = 0
            show(
                where(2) +
                    `<p>${t('Indra and the devas live here. Turn one day, and watch Earth in the round window.', 'અહીં ઇન્દ્ર અને દેવો રહે છે. એક દિવસ ફેરવો અને ગોળ બારીમાં પૃથ્વી જુઓ.')}</p><div class="lok-big" id="lok-m" aria-live="off">${t('0 months on Earth', 'પૃથ્વી પર ૦ મહિના')}</div>` +
                    holdUI(t('Hold to move the sun', 'સૂર્યને ફેરવવા દબાવી રાખો')),
            )
            const m = $('#lok-m')
            holdDay(7, {
                step: k => {
                    seasons = k * 0.999
                    const v = num(Math.floor(k * 12))
                    m.textContent = t(v + (v === '1' ? ' month' : ' months') + ' on Earth', 'પૃથ્વી પર ' + v + ' મહિના')
                },
                end: () =>
                    scene(() => {
                        show(
                            where(2) +
                                `<div class="lok-big">${t('1 day here = 1 year for us', 'અહીં ૧ દિવસ = આપણું ૧ વર્ષ')}</div><p>${t('One day and night for the devas is a whole year on Earth. Summer, monsoon and winter all went by!', 'દેવોના એક દિવસ-રાતમાં પૃથ્વી પર આખું વર્ષ થાય. ઉનાળો, ચોમાસું અને શિયાળો વીતી ગયા!')}</p><div class="lok-row"><button class="lok-cta">${t('Fly to the highest lok', 'સૌથી ઊંચા લોક તરફ ઊડીએ')}</button></div>`,
                        )
                        go('.lok-cta', () => {
                            screen = null
                            off(6)
                        })
                    }),
            })
        })
    }
    function satyaCard() {
        screen = 'blink'
        scene(() => {
            blinkK = 0
            show(
                where(6) +
                    `<p>${t('The highest lok. Brahma lives here. What happens on Earth when he blinks just once?', 'સૌથી ઊંચો લોક. અહીં બ્રહ્મા રહે છે. તેઓ એક વાર આંખ પલકારે ત્યારે પૃથ્વી પર શું થાય?')}</p><div class="lok-row"><button class="lok-cta">${t('Watch one blink', 'એક પલકારો જોઈએ')}</button></div>`,
            )
            go('.lok-cta', () => {
                let k = 0
                show(
                    where(6) +
                        `<div class="lok-big" id="lok-m" aria-live="off"></div><p>${t('years are passing on Earth…', 'વર્ષ પૃથ્વી પર વીતી રહ્યાં છે…')}</p>`,
                    1,
                )
                const m = $('#lok-m')
                tick = dt => {
                    k = Math.min(1, k + dt / 3.2)
                    blinkK = clamp(Math.sin(k * Math.PI) * 1.5)
                    seasons += dt * (calm ? 0.4 : 2.5)
                    m.textContent = num(k * 40000)
                    if (k >= 1) {
                        tick = null
                        blinkK = 0
                        burst(16)
                        scene(() => {
                            show(
                                where(6) +
                                    `<div class="lok-big">${t('1 blink = 40,000 years', '૧ પલકારો = ૪૦,૦૦૦ વર્ષ')}</div><p>${t('We slowed the blink down so you could see it. For Brahma it takes less than half a second!', 'તમે જોઈ શકો એટલે અમે પલકારો ધીમો બતાવ્યો. બ્રહ્મા માટે તો અડધી સેકન્ડ પણ નહિ!')}</p><div class="lok-row"><button class="lok-cta">${t('Now watch the four yugs', 'હવે ચાર યુગ જોઈએ')}</button></div>`,
                            )
                            go('.lok-cta', yugCard)
                        })
                    }
                }
            })
        })
    }
    const YUGS = [
        ['Satya', 'સત્ય', 1728000, '#ffd76a'],
        ['Treta', 'ત્રેતા', 1296000, '#ffb27a'],
        ['Dwapar', 'દ્વાપર', 864000, '#9fd8c0'],
        ['Kali', 'કળિ', 432000, '#b9b4ea'],
    ]
    function yugCard() {
        screen = 'yug'
        scene(() => {
            let y = 0,
                fast = 1
            show(
                where(6) +
                    `<p>${t('43 seconds for Brahma. All four yugs for us.', 'બ્રહ્માની ૪૩ સેકન્ડ. આપણા ચારેય યુગ.')}</p><div class="lok-big" id="lok-m" aria-live="off">0</div><div>${t('years on Earth', 'પૃથ્વી પર વર્ષ')}</div><div class="lok-yug">${YUGS.map(v => `<span style="width:${v[2] / 43200}%;background:${v[3]}">${t(v[0], v[1])}</span>`).join('')}</div><div class="lok-bar"><b></b></div><div class="lok-row"><button class="lok-alt">${t('Go faster', 'ઝડપથી જઈએ')}</button></div>`,
            )
            const m = $('#lok-m'),
                bar = card.querySelector('.lok-bar b'),
                sp = [...card.querySelectorAll('.lok-yug span')]
            go('.lok-alt', (i, b) => {
                fast = 6
                b.disabled = true
                b.textContent = t('6 times faster', '૬ ગણી ઝડપ')
            })
            tick = dt => {
                y = Math.min(4320000, y + dt * 1e5 * fast)
                m.textContent = num(y)
                bar.style.width = y / 43200 + '%'
                seasons += dt * (calm ? 0.4 : 3)
                let a = 0
                YUGS.forEach((v, i) => {
                    sp[i].classList.toggle('on', y >= a)
                    a += v[2]
                })
                if (y >= 4320000) {
                    tick = null
                    burst(18)
                    scene(() => {
                        show(
                            where(6) +
                                `<div class="lok-big">${t('4,320,000 years', '૪૩,૨૦,૦૦૦ વર્ષ')}</div><p>${t('That was one turn of the four yugs. In one day of Brahma they turn 1,000 times!', 'આ ચાર યુગનો એક ફેરો થયો. બ્રહ્માના એક દિવસમાં આવા ૧,૦૦૦ ફેરા થાય!')}</p><div class="lok-row"><button class="lok-cta">${t('Hear a story', 'એક વાર્તા સાંભળીએ')}</button></div>`,
                        )
                        go('.lok-cta', () => story(0))
                    })
                }
            }
        })
    }
    function story(n) {
        screen = 'story'
        scene(() => {
            const P = [
                t(
                    'King Kakudmi brought his daughter Revati here. He wanted to ask Brahma who she should marry.',
                    'રાજા કકુદ્મી પોતાની દીકરી રેવતીને લઈને અહીં આવ્યા. તેમને બ્રહ્માને પૂછવું હતું કે રેવતીનાં લગ્ન કોની સાથે કરવાં.',
                ),
                t(
                    'Beautiful music was playing, so they waited politely for it to finish.',
                    'સુંદર સંગીત ચાલતું હતું, એટલે તેમણે તે પૂરું થાય ત્યાં સુધી શાંતિથી રાહ જોઈ.',
                ),
                t(
                    'Brahma laughed. “While you waited, the four yugs turned 27 times on Earth!” Revati went home and married Balaramji.',
                    'બ્રહ્મા હસ્યા. “તમે રાહ જોતા હતા ત્યાં પૃથ્વી પર ચાર યુગ ૨૭ વાર ફરી ગયા!” રેવતી પાછાં ગયાં અને બલરામજી સાથે લગ્ન થયાં.',
                ),
            ]
            show(
                `<div class="lok-where">${t('Story', 'વાર્તા')} ${num(n + 1)} / ${num(3)}</div><h2>${t('Kakudmi and Revati', 'કકુદ્મી અને રેવતી')}</h2><p>${P[n]}</p><div class="lok-row"><button class="lok-cta">${n < 2 ? t('Next', 'આગળ') : t('Is there anything higher?', 'આનાથી ઉપર કંઈ છે?')}</button></div>`,
            )
            go('.lok-cta', () => (n < 2 ? story(n + 1) : off(8)))
        })
    }
    const beyond = (a, b) => `<div class="lok-where">${a}</div><h2>${b}</h2>`
    function golokCard() {
        screen = null
        scene(() => {
            show(
                beyond(t('Beyond all the loks', 'બધા લોકથી પર'), t('Golok', 'ગોલોક')) +
                    `<p>${t('No sun or moon is needed here. Everything shines by itself! And Bhagwan’s own home is at the very centre.', 'અહીં સૂર્ય કે ચંદ્રની જરૂર નથી. બધું પોતાના જ પ્રકાશથી ઝળહળે છે! અને બરાબર મધ્યમાં ભગવાનનું ધામ છે.')}</p><div class="lok-row"><button class="lok-cta">${t('Go inside', 'અંદર જઈએ')}</button></div>`,
            )
            go('.lok-cta', () => {
                card.hidden = true
                step = null
                inside = 'path'
                pz = 0
                zt = 1
                burst(20)
                tick = () => {
                    if (zk >= 0.9) {
                        tick = null
                        pathCard()
                    }
                }
            })
        })
    }
    const WAY = () => [
        [
            t('Shatashrung, the golden mountain', 'શતશૃંગ, સોનાનો પર્વત'),
            t(
                'It stands around Golok like a fort. Ras is danced on top!',
                'તે ગોલોકની ફરતે કોટની જેમ ઊભો છે. તેની ઉપર રાસ રમાય છે!',
            ),
        ],
        [
            t('Vrindavan', 'વૃંદાવન'),
            t(
                'Krishna loves this forest. Birds speak sweetly, deer play, and nobody hurts anybody.',
                'શ્રીકૃષ્ણને આ વન વહાલું છે. પંખી મીઠું બોલે છે, હરણ રમે છે, અને કોઈ કોઈને દુઃખ દેતું નથી.',
            ),
        ],
        [
            t('The city of Golok', 'ગોલોક નગર'),
            t(
                'Four great gates and golden homes. Everyone sings of Krishna, even while churning butter!',
                'ચાર મોટા દરવાજા અને સોનાનાં ઘર. મહી મથતાં મથતાં પણ સૌ શ્રીકૃષ્ણના ગુણ ગાય છે!',
            ),
        ],
        [t('Sixteen golden walls', 'સોનાના સોળ કોટ'), ''],
        [
            t('The jewel courtyard', 'મણિજડિત ચોક'),
            t(
                'The floor is made of gems in five colours. Look at the light ahead!',
                'અહીં પાંચ રંગના મણિ જડ્યા છે. સામે પ્રકાશ જુઓ!',
            ),
        ],
        [
            t('A great light', 'તેજનો અંબાર'),
            t(
                'Brighter than millions of suns and moons. Its name is Aksharbrahma.',
                'કોટિ સૂર્ય અને ચંદ્રથી પણ વધુ તેજ. તેનું નામ અક્ષરબ્રહ્મ છે.',
            ),
        ],
    ]
    function pathCard() {
        screen = 'path'
        scene(() => {
            let on = false,
                cur = -1,
                fresh = 0,
                cnt = -1
            show(
                `<div class="lok-where">${t('The way to Akshardham', 'અક્ષરધામનો માર્ગ')}</div><h2 id="lok-wn"></h2><p id="lok-wp"></p>` +
                    holdUI(t('Hold to go in', 'અંદર જવા દબાવી રાખો')),
            )
            const bar = card.querySelector('.lok-bar b'),
                draw = () => {
                    const s = stageOf(pz),
                        c = gatesDone(pz)
                    if (s !== cur) {
                        cur = s
                        fresh = 1.3
                        $('#lok-wn').textContent = WAY()[s][0]
                        $('#lok-wp').textContent = WAY()[s][1]
                    }
                    if (s === 3 && c !== cnt) {
                        cnt = c
                        $('#lok-wp').textContent = t(`Gate ${num(c)} of ${num(16)}`, `દરવાજો ${num(c)} / ${num(16)}`)
                    }
                    bar.style.width = (pz / 26) * 100 + '%'
                }
            press(card.querySelector('.lok-hold'), v => (on = v))
            draw()
            tick = dt => {
                fresh -= dt
                if (!on) return
                pz = Math.min(26, pz + dt * (fresh > 0 ? 0.55 : 1.05))
                draw()
                if (pz >= 26) {
                    tick = null
                    inside = 'dham'
                    veil = 1
                    sabhaCard()
                }
            }
        })
    }
    function sabhaCard() {
        screen = 'sabha'
        wide = 1
        keep(9)
        scene(() => {
            show(
                beyond(t('Endless light, all around', 'ચારે કોરે અનંત તેજ'), t('Countless muktas', 'અનંત કોટિ મુક્ત')) +
                    `<p>${t('They sit on all four sides of the throne and gaze at Maharaj. Nobody wants to look away!', 'સિંહાસનની ચારે કોરે મુક્તો બેઠા છે. સૌ એકનજરે મહારાજની મૂર્તિ સામું જોઈ રહ્યા છે!')}</p><div class="lok-row"><button class="lok-cta">${t('Go closer for darshan', 'નજીકથી દર્શન કરીએ')}</button></div>`,
            )
            go('.lok-cta', throneCard)
        })
    }
    function throneCard() {
        screen = 'dham'
        scene(() => {
            show(
                beyond(t('In the heart of the light', 'એ પ્રકાશની મધ્યમાં'), t('Akshardham', 'અક્ષરધામ')) +
                    `<p>${t('Harikrishna Maharaj sits on a jewelled throne. Everyone here does His darshan and serves Him with love.', 'રત્નજડિત સિંહાસન પર હરિકૃષ્ણ મહારાજ બિરાજે છે. અહીં સૌ પ્રેમથી તેમનાં દર્શન અને સેવા કરે છે.')}</p><div class="lok-row"><button class="lok-cta">${t('Do seva', 'સેવા કરીએ')}</button></div>`,
            )
            go('.lok-cta', () => sevaCard(new Set()))
        })
    }
    function sevaCard(did) {
        scene(() => {
            const O = [
                ['phool', t('Flowers', 'ફૂલ')],
                ['thal', t('Thal', 'થાળ')],
                ['aarti', t('Aarti', 'આરતી')],
            ]
            show(
                `<h2>${t('What will you offer?', 'તમે શું અર્પણ કરશો?')}</h2><div class="lok-row lok-three">${O.map(o => `<button class="lok-alt" aria-pressed="${did.has(o[0])}">${did.has(o[0]) ? '✓ ' : ''}${o[1]}</button>`).join('')}</div>${did.size ? `<div class="lok-row"><button class="lok-cta">${t('What time is it here?', 'અહીં કેટલા વાગ્યા છે?')}</button></div>` : ''}`,
                did.size,
            )
            go('.lok-alt', i => {
                seva = O[i][0]
                sevaT = 0
                did.add(seva)
                const D = seva === 'aarti' ? 5 : 3.2
                tick = dt => {
                    sevaT = Math.min(1, sevaT + dt / D)
                    if (sevaT >= 1) {
                        tick = null
                        if (seva !== 'thal') seva = null
                    }
                }
                step()
            })
            if (did.size) card.querySelector('.lok-cta').onclick = clockCard
        })
    }
    function clockCard() {
        tick = null
        seva = null
        screen = 'clock'
        scene(() => {
            show(
                beyond(t('Akshardham', 'અક્ષરધામ'), t('There is no clock here!', 'અહીં ઘડિયાળ જ નથી!')) +
                    `<p>${t('Akshardham has no beginning and no end. Brahma’s whole life is like one blink for Bhagwan.', 'અક્ષરધામનો આદિ કે અંત નથી. બ્રહ્માનું આખું આયુષ્ય ભગવાન માટે એક પલકારા જેવું છે.')}</p><div class="lok-row"><button class="lok-cta">${t('How can we come here?', 'આપણે અહીં કેવી રીતે આવી શકીએ?')}</button></div>`,
            )
            go('.lok-cta', question)
        })
    }
    function question() {
        screen = 'q'
        scene(() => {
            show(
                `<h2>${t('Where should we be born to reach Akshardham?', 'અક્ષરધામ પામવા ક્યાં જન્મ લેવો જોઈએ?')}</h2><div class="lok-stack"><button class="lok-alt">${t('Swarglok, with golden palaces', 'સ્વર્ગલોક, જ્યાં સોનાના મહેલ છે')}</button><button class="lok-alt">${t('Satyalok, the highest', 'સત્યલોક, જે સૌથી ઊંચો છે')}</button><button class="lok-alt">${t('Mrutyulok, our own home', 'મૃત્યુલોક, આપણું ઘર')}</button></div>`,
            )
            go('.lok-alt', i => {
                scene(() => {
                    show(
                        `<h2>${i === 2 ? t('You found it!', 'તમે શોધી કાઢ્યું!') : t('Good guess! Here is a surprise.', 'સરસ વિચાર! પણ એક નવાઈની વાત છે.')}</h2><p>${t('The devas live far longer, yet they wish for something you already have. Let’s fly and see.', 'દેવો ઘણું લાંબું જીવે છે, છતાં તેમને એવી વસ્તુ જોઈએ છે જે તમારી પાસે છે. ચાલો, જઈને જોઈએ.')}</p><div class="lok-row"><button class="lok-cta">${t('Fly down', 'નીચે ઊડીએ')}</button></div>`,
                    )
                    go('.lok-cta', () => {
                        card.hidden = true
                        screen = null
                        day = 0.25
                        zt = 0
                        mode = 'fall'
                        step = null
                        fall = { k: 0, from: alt }
                    })
                })
            })
        })
    }
    function home() {
        mode = 'stop'
        alt = 0
        day = 0.25
        screen = 'home'
        scene(() => {
            show(
                `<div class="lok-where">${t('Bharat-khand, Mrutyulok', 'ભરતખંડ, મૃત્યુલોક')}</div><h2>${t('Home is the best place of all!', 'આપણું ઘર સૌથી ઉત્તમ છે!')}</h2><p>${t('Maharaj says even the devas long to be born here, because here we can worship Bhagwan and reach His Akshardham. Every day of yours is precious.', 'મહારાજ કહે છે કે દેવો પણ અહીં જન્મ લેવા ઇચ્છે છે, કારણ કે અહીં આપણે ભગવાનને ભજીને તેમના અક્ષરધામને પામી શકીએ છીએ. તમારો દરેક દિવસ અમૂલ્ય છે.')}</p><div class="lok-row"><button class="lok-cta">${t('Who showed us the way?', 'આપણને માર્ગ કોણે બતાવ્યો?')}</button></div>`,
            )
            go('.lok-cta', door)
        })
    }
    function door() {
        screen = 'door'
        scene(() => {
            show(
                `<div class="lok-door"><img class="lok-murti" src="${MURTI}" alt="${t('Harikrishna Maharaj', 'હરિકૃષ્ણ મહારાજ')}"><div><h2>${t('Maharaj opened the door', 'મહારાજે બારણું ઉઘાડ્યું')}</h2><p>${t('Maharaj came to Earth and opened the door of this dham for His devotees.', 'મહારાજે પૃથ્વી પર પધારીને પોતાના ભક્તો માટે આ ધામનું બારણું ઉઘાડ્યું.')}</p></div></div><div class="lok-row"><button class="lok-cta">${t('Make today’s promise', 'આજનો નિયમ લઈએ')}</button></div>`,
            )
            go('.lok-cta', promise)
        })
    }
    function promise() {
        screen = 'home'
        scene(() => {
            const O = [
                t('Do my puja', 'હું પૂજા કરીશ'),
                t('Turn one mala', 'હું એક માળા કરીશ'),
                t('Help someone at home', 'હું ઘરમાં મદદ કરીશ'),
            ]
            show(
                `<h2>${t('What will you do today?', 'આજે તમે શું કરશો?')}</h2><div class="lok-stack">${O.map(o => `<button class="lok-alt">${o}</button>`).join('')}</div>`,
            )
            go('.lok-alt', i => {
                save('loks', {})
                burst(26)
                const o = i
                scene(() => {
                    const a = [
                        t('Do my puja', 'હું પૂજા કરીશ'),
                        t('Turn one mala', 'હું એક માળા કરીશ'),
                        t('Help someone at home', 'હું ઘરમાં મદદ કરીશ'),
                    ][o]
                    show(
                        `<div class="lok-where">${t('My promise for today', 'આજનો મારો નિયમ')}</div><div class="lok-big">${a}</div><p>${t('Jay Swaminarayan! You collected', 'જય સ્વામિનારાયણ! તમે ભેગા કર્યા')} ${num(got)} ${t('diyas.', 'દીવા.')}</p><div class="lok-row"><button class="lok-alt">${t('Play again', 'ફરી રમીએ')}</button></div>`,
                    )
                    go('.lok-alt', intro)
                })
            })
        })
    }

    /* ---------- controls ---------- */
    const steer = e => {
        tx = clamp((e.clientX - W / 2) / span(), -1, 1)
    }
    const RISE = [' ', 'ArrowUp', 'Enter']
    function controls() {
        listeners = new AbortController()
        const o = { signal: listeners.signal }
        cv.onpointerdown = e => {
            if (mode !== 'climb') return
            cv.setPointerCapture(e.pointerId)
            hold = true
            steer(e)
        }
        cv.onpointermove = e => {
            if (hold) steer(e)
        }
        cv.onpointerup = cv.onpointercancel = () => {
            hold = false
        }
        cv.oncontextmenu = e => e.preventDefault()
        // A key still held from the climb must not press the next card's button.
        card.addEventListener('keydown', e => {
            if (e.repeat && RISE.includes(e.key)) e.preventDefault()
        })
        addEventListener('resize', size, o)
        addEventListener(
            'keydown',
            e => {
                if (mode !== 'climb' || e.target.closest?.('.lok-top')) return
                if (RISE.includes(e.key)) {
                    hold = true
                    e.preventDefault()
                }
                if (e.key === 'ArrowLeft') keyX = -1
                if (e.key === 'ArrowRight') keyX = 1
            },
            o,
        )
        addEventListener(
            'keyup',
            e => {
                if (RISE.includes(e.key)) hold = false
                if (e.key.startsWith('Arrow')) keyX = 0
            },
            o,
        )
        addEventListener(
            'blur',
            () => {
                hold = false
                keyX = 0
            },
            o,
        )
    }
    function words() {
        document.documentElement.lang = lang ? 'gu' : 'en'
        $('.lok-close').setAttribute('aria-label', t('Leave Lok Yatra', 'લોક યાત્રામાંથી બહાર જાઓ'))
        $('.lok-diyas').setAttribute('aria-label', t('Diyas', 'દીવા'))
        $('.lok-earth').textContent = t('Earth', 'પૃથ્વી')
        signAt = -1
        shownRef = ''
        reference()
        head()
        $('.lok-lang').textContent = lang ? 'English' : 'ગુજરાતી'
    }
    function switchWords() {
        lang = lang ? 0 : 1
        save('lang', lang)
        words()
        if (mode === 'climb') hint.textContent = climbHint()
        else if (step) {
            tick = null
            blinkK = 0
            step()
        }
    }

    function mount(main) {
        gameMenu('loks')
        main.innerHTML = `<section class="lok"><canvas tabindex="-1" aria-hidden="true"></canvas><div class="lok-veil"></div><div class="lok-sign" aria-hidden="true"></div><div class="lok-earth" aria-hidden="true" hidden></div>
    <div class="lok-top"><a class="lok-pill lok-close" href="#play">${svg('<path d="M6 6l12 12M18 6 6 18"/>')}</a><div class="lok-pill lok-diyas" role="img"><i aria-hidden="true"></i><span></span></div><div class="lok-ref"></div><button class="lok-pill lok-lang"></button></div>
    <div class="lok-rail" aria-hidden="true"></div><div class="lok-hint" hidden></div><div class="lok-card" aria-live="polite"></div></section>`
        root = main.firstElementChild
        cv = $('canvas')
        veilBox = $('.lok-veil')
        sign = $('.lok-sign')
        card = $('.lok-card')
        hint = $('.lok-hint')
        calm = matchMedia('(prefers-reduced-motion:reduce)').matches
        hold = false
        keyX = 0
        railAt = -1
        size()
        controls()
        words()
        $('.lok-lang').onclick = switchWords
        intro()
        raf = requestAnimationFrame(frame)
        start3D(root)
    }
    // The 3D library is large, so it loads only when a child opens this game.
    async function start3D(here) {
        try {
            const { createWorld } = await import('./world.js?v=161')
            const made = await createWorld(cv, MURTI)
            if (root !== here) return made.dispose()
            world = made
            size()
            root.classList.add('ready')
            // Phones can take the graphics away from a page in the background. Start again from the saved place.
            cv.addEventListener('webglcontextlost', () => {
                if (root !== here) return
                const main = root.parentElement
                unmount()
                mount(main)
            })
        } catch (error) {
            console.error('Lok Yatra could not start its 3D scene:', error)
            if (root !== here) return
            step = tick = null
            show(
                `<h2>${t('The yatra could not start', 'યાત્રા શરૂ થઈ શકી નહિ')}</h2><p>${t('Please close the game and try again, or try another device.', 'રમત બંધ કરીને ફરી ખોલો, અથવા બીજા ઉપકરણ પર પ્રયત્ન કરો.')}</p>`,
            )
        }
    }
    function unmount() {
        if (!root) return
        cancelAnimationFrame(raf)
        listeners.abort()
        world?.dispose()
        tick = step = fall = root = world = null
    }

    return { mount, unmount }
})()
