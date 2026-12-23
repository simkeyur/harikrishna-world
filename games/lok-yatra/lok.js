/* Lok Yatra: a ride on Garud, a rath or a viman from Earth to Akshardham that lets children feel how time changes on the way.
   Sources and open questions are in context/brahma-time.md. */
const LokYatra = (() => {
    let root,
        cv,
        card,
        veilBox,
        world,
        calm,
        raf = 0,
        disposeAarti = null,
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
        dragging = false,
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
        look = 0,
        pathControl = null,
        visiting = null,
        arrival = 1,
        seva = null,
        sevaT = 0
    /* The way in follows Bhaktachintamani 159: mountain, Vrindavan, city with four gates, sixteen walls, jewel courtyard, the light. */
    const STAGE = [0, 3, 8, 11.8, 21.5, 24.2, 26],
        GATE0 = 12.6
    const stageOf = z => {
        let i = 0
        while (i < 5 && z >= STAGE[i + 1]) i++
        return i
    }
    const gatesDone = z => clamp(Math.floor((z + 0.64 - GATE0) / 0.56) + 1, 1, 16)
    /* ---------- climbing ---------- */
    // How far the ride can slide on screen, matching the lane in world.js.
    const span = () => Math.min(W * 0.36, H * (side() ? 0.37 : 0.255))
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
    // auto: 1 flies up, -1 flies down and 0 waits. heading: the way to go on after a wait.
    let auto = 0,
        heading = 1
    function climb(from, to, way = 1) {
        mode = 'climb'
        start = from
        target = to
        vel = slow = blinkK = 0
        auto = heading = way
        travel = 1
        tx = lx = way > 0 ? -0.7 : 0
        day = 0.25
        screen = boxStep = null
        plan(from, to)
        drawBox()
        reference()
    }
    function move(dt) {
        slow = Math.max(0, slow - dt)
        if (auto) heading = auto
        const gap = heading > 0 ? target - alt : alt - start
        vel = mix(vel, (auto ? 0.3 : 0) * (slow > 0 ? 0.3 : 1), 1 - Math.exp(-dt * 4))
        if (auto && gap < 0.5) vel = Math.max(vel, 0.16)
        alt = clamp(alt + heading * vel * dt, start, target)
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
        if (heading > 0 && alt >= target) arrive(target)
        else if (heading < 0 && alt <= start) arrive(start, true)
    }
    // The child rides a little below the middle, so what comes next can be seen.
    const riderL = () => alt - (side() ? 0.09 : 0.17) * clamp(Math.min((alt - start) * 3, (target - alt) * 3)) - 0.02
    let start = 0
    const burst = n => world?.sparkle(n, state())
    function head() {
        $('.lok-diyas span').textContent = num(got)
    }
    const destinations = [8, 6, 5, 4, 3, 2, 1, 0]
    function rail() {
        const nav = $('.lok-rail')
        nav.setAttribute('aria-label', t('Go to a lok', 'લોક પસંદ કરો'))
        // Update in place so a moving highlight never interrupts a tap or keyboard focus.
        if (!nav.querySelectorAll('button').length)
            nav.innerHTML = destinations.map(i =>
                `<button type="button" class="lok-jump${i === 8 ? ' dham' : ''}"><i aria-hidden="true"></i></button>`
            ).join('')
        nav.querySelectorAll('button').forEach((button, index) => {
            const i = destinations[index], current = Math.round(alt) === i
            button.title = name(i)
            button.setAttribute('aria-label', name(i))
            button.setAttribute('aria-current', current ? 'location' : 'false')
            button.classList.toggle('now', current)
            button.classList.toggle('done', done.has(i))
            button.onclick = () => {
                if (!world) return
                if (!done.size) {
                    const saved = get('loks', {}) || {}
                    if (RIDES.includes(saved.ride)) ride = saved.ride
                    if (Number.isInteger(saved.got) && saved.got > 0) got = saved.got
                    head()
                }
                const paused = i === 8 && pathControl && !travel
                reset(i)
                if (paused) travel = 0
                arrive(i)
            }
        })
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
            visiting,
            welcoming: screen === 'sabha',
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
            look,
            gather,
            arrival,
            wide,
            seva,
            sevaT,
            riderL: riderL(),
            lean: tx - lx,
            side: side(),
            cx: seva === 'aarti' ? W / 2 : cx(),
            cy: seva === 'aarti' ? H * 0.44 : inside === 'dham' && zk >= 0.5 ? mix(H * 0.5, isleY(), ease(arrival)) : isleY(),
            move: calm ? 0 : 1,
            window: ['swarg', 'blink', 'yug'].includes(screen) ? { x: r + (side() ? W * 0.5 + 12 : 22), y: r + 74, r } : null,
        }
    }
    function frame(ms) {
        const dt = Math.min(0.05, (ms - last) / 1000 || 0)
        last = ms
        raf = requestAnimationFrame(frame)
        if (!world) return
        T += dt
        const running = !pathControl || travel !== 0
        if (running && fall && !zk) {
            fall.k = Math.min(1, fall.k + dt / (calm ? 1 : 5.5))
            alt = mix(fall.from, 0, ease(fall.k))
            if (fall.k >= 1) {
                fall = null
                home()
            }
        }
        if (tick) tick(dt)
        // The muktas gather once the child reaches Akshardham; the view then moves closer for darshan.
        if (zk >= 0.5 && inside === 'dham') gather = calm ? 1 : clamp(gather + dt / 5.6)
        else gather = 0
        wide = clamp(wide + ((screen === 'sabha' ? 1 : -1) * dt) / (calm ? 0.01 : 2.6))
        if (running) zk = clamp(zk + ((zt ? 1 : -1) * dt) / (calm ? 0.8 : 2))

        reference()
        const s = state(),
            whole = Math.round(alt)
        // White light covers the change from Golok to the way in, and to the throne.
        const bright = inside === 'path' && zk >= 0.5 ? ease(clamp((pz - 24.75) / 1.25)) : 0
        const veil = 1 - ease(clamp(arrival / 0.53))
        veilBox.style.opacity = Math.max(zk > 0 && zk < 1 ? 1 - ease(clamp(Math.abs(zk - 0.5) * 2.4)) : 0, veil, bright)
        $('.lok-earth').hidden = !s.window
        if (s.window)
            Object.assign($('.lok-earth').style, { left: s.window.x + 'px', top: s.window.y + s.window.r * 1.12 + 'px' })
        world.draw(s, dt)
        if (railAt !== whole) {
            railAt = whole
            rail()
        }
    }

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
    // The clock for Golok, where the ride moves by itself.
    let travel = 1, elapsed = 0
    const REST = 6
    function arrive(i, backwards = false) {
        screen = null
        alt = visiting = i
        mode = 'stop'
        items = []
        tx = lx = vel = auto = 0
        done.add(i)
        rail()
        burst(16)
        day = 0.25
        seasons = blinkK = 0
        elapsed = backwards ? REST : 0
        if (i) keep(i)
        boxStep = i < 8 ? { 0: earthBox, 2: swargBox, 6: satyaBox }[i] || lokBox : null
        if (pathControl) drawBox()
        else tourWheel()
        reference()
    }
    function advance(dt) {
        elapsed += dt * travel
        if (elapsed < 0) {
            climb(6, 8, -1)
        } else if (elapsed >= REST && travel > 0) {
            screen = 'path'
            pz = 0
            zt = 1
            burst(20)
        }
    }

    /* ---------- the box at each lok, from Earth to Satyalok ---------- */
    let boxStep = null,
        boxTick = null
    const LANDINGS = [0, 2, 6, 8]
    const above = i => LANDINGS.find(l => l > i),
        below = i => LANDINGS.findLast(l => l < i)
    const off = to => climb(alt, to)
    function drawBox() {
        const route = $('.lok-route'),
            box = $('.lok-box')
        boxTick = null
        route.classList.toggle('boxed', !!boxStep)
        route.classList.toggle('loks', mode === 'climb' || (mode === 'stop' && alt < 8))
        if (boxStep) boxStep()
        else box.innerHTML = ''
    }
    function boxScene(fn) {
        boxStep = fn
        drawBox()
    }
    function boxShow(html) {
        const box = $('.lok-box'),
            focused = [...box.querySelectorAll('button')].includes(document.activeElement)
        box.innerHTML = html
        box.scrollTop = 0
        reference()
        if (focused) box.querySelectorAll('button')[0]?.focus({ preventScroll: true })
    }
    const boxGo = (sel, fn) => $('.lok-box').querySelectorAll(sel).forEach(b => (b.onclick = () => fn(b)))
    const where = i => `<div class="lok-where">${t('Lok', 'લોક')} ${num(i + 1)} / ${num(7)}</div><h2>${name(i)}</h2>`
    const turnUI = s => `<div class="lok-bar"><b></b></div><button class="lok-cta lok-turn">${s}</button>`
    /* One tap turns one full day */
    function turnDay(secs, opt) {
        let k = 0
        const bar = $('.lok-box').querySelector('.lok-bar b')
        boxGo('.lok-cta', b => {
            b.disabled = true
            b.textContent = t('Watch…', 'જુઓ…')
            boxTick = dt => {
                k = Math.min(1, k + dt / secs)
                day = k
                bar.style.width = k * 100 + '%'
                opt.step?.(k)
                if (k >= 1) {
                    day = 0.25
                    burst(16)
                    opt.end()
                }
            }
        })
    }
    // The loks between the landings, reached from the dots.
    function lokBox() {
        const next = above(alt)
        boxShow(
            where(alt) +
                `<p>${LOKS[alt][lang ? 3 : 2]}</p><div class="lok-row"><button class="lok-cta">${t('Fly up to ' + name(next), name(next) + ' તરફ ઊડીએ')}</button></div>`,
        )
        boxGo('.lok-cta', () => off(next))
    }
    function earthBox() {
        screen = null
        boxScene(() => {
            day = 0
            boxShow(
                where(0) +
                    `<p>${t('This is where we live. Tap the button to turn one day.', 'આપણે અહીં રહીએ છીએ. એક દિવસ ફેરવવા બટન દબાવો.')}</p>` +
                    turnUI(t('Turn the Earth', 'પૃથ્વી ફેરવીએ')),
            )
            turnDay(4, {
                end: () =>
                    boxScene(() => {
                        boxShow(
                            where(0) +
                                `<div class="lok-big">${t('1 day', '૧ દિવસ')}</div><p>${t('One sunrise and one sunset. Remember this. Time will feel different higher up!', 'એક સૂર્યોદય અને એક સૂર્યાસ્ત. આ યાદ રાખજો. ઉપર સમય જુદો લાગશે!')}</p><div class="lok-row"><button class="lok-cta">${t('Fly up to Swarglok', 'સ્વર્ગલોક તરફ ઊડીએ')}</button></div>`,
                        )
                        boxGo('.lok-cta', () => off(2))
                    }),
            })
        })
    }
    function swargBox() {
        screen = 'swarg'
        seasons = 0
        boxScene(() => {
            day = 0
            seasons = 0
            boxShow(
                where(2) +
                    `<p>${t('Indra and the devas live here. Turn one day, and watch Earth in the round window.', 'અહીં ઇન્દ્ર અને દેવો રહે છે. એક દિવસ ફેરવો અને ગોળ બારીમાં પૃથ્વી જુઓ.')}</p><div class="lok-big" id="lok-m" aria-live="off">${t('0 months on Earth', 'પૃથ્વી પર ૦ મહિના')}</div>` +
                    turnUI(t('Move the sun', 'સૂર્યને ફેરવીએ')),
            )
            const m = $('#lok-m')
            turnDay(7, {
                step: k => {
                    seasons = k * 0.999
                    const v = num(Math.floor(k * 12))
                    m.textContent = t(v + (v === '1' ? ' month' : ' months') + ' on Earth', 'પૃથ્વી પર ' + v + ' મહિના')
                },
                end: () =>
                    boxScene(() => {
                        boxShow(
                            where(2) +
                                `<div class="lok-big">${t('1 day here = 1 year for us', 'અહીં ૧ દિવસ = આપણું ૧ વર્ષ')}</div><p>${t('One day and night for the devas is a whole year on Earth. Summer, monsoon and winter all went by!', 'દેવોના એક દિવસ-રાતમાં પૃથ્વી પર આખું વર્ષ થાય. ઉનાળો, ચોમાસું અને શિયાળો વીતી ગયા!')}</p><div class="lok-row"><button class="lok-cta">${t('Fly to the highest lok', 'સૌથી ઊંચા લોક તરફ ઊડીએ')}</button></div>`,
                        )
                        boxGo('.lok-cta', () => {
                            screen = null
                            off(6)
                        })
                    }),
            })
        })
    }
    function satyaBox() {
        screen = 'blink'
        boxScene(() => {
            blinkK = 0
            boxShow(
                where(6) +
                    `<p>${t('The highest lok. Brahma lives here. What happens on Earth when he blinks just once?', 'સૌથી ઊંચો લોક. અહીં બ્રહ્મા રહે છે. તેઓ એક વાર આંખ પલકારે ત્યારે પૃથ્વી પર શું થાય?')}</p><div class="lok-row"><button class="lok-cta">${t('Watch one blink', 'એક પલકારો જોઈએ')}</button></div>`,
            )
            boxGo('.lok-cta', () => {
                let k = 0
                boxShow(
                    where(6) +
                        `<div class="lok-big" id="lok-m" aria-live="off"></div><p>${t('years are passing on Earth…', 'વર્ષ પૃથ્વી પર વીતી રહ્યાં છે…')}</p>`,
                )
                const m = $('#lok-m')
                boxTick = dt => {
                    k = Math.min(1, k + dt / 3.2)
                    blinkK = clamp(Math.sin(k * Math.PI) * 1.5)
                    seasons += dt * (calm ? 0.4 : 2.5)
                    m.textContent = num(k * 40000)
                    if (k >= 1) {
                        boxTick = null
                        blinkK = 0
                        burst(16)
                        boxScene(() => {
                            boxShow(
                                where(6) +
                                    `<div class="lok-big">${t('1 blink = 40,000 years', '૧ પલકારો = ૪૦,૦૦૦ વર્ષ')}</div><p>${t('We slowed the blink down so you could see it. For Brahma it takes less than half a second!', 'તમે જોઈ શકો એટલે અમે પલકારો ધીમો બતાવ્યો. બ્રહ્મા માટે તો અડધી સેકન્ડ પણ નહિ!')}</p><div class="lok-row"><button class="lok-cta">${t('Now watch the four yugs', 'હવે ચાર યુગ જોઈએ')}</button></div>`,
                            )
                            boxGo('.lok-cta', yugBox)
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
    function yugBox() {
        screen = 'yug'
        boxScene(() => {
            let y = 0,
                fast = 1
            boxShow(
                where(6) +
                    `<p>${t('43 seconds for Brahma. All four yugs for us.', 'બ્રહ્માની ૪૩ સેકન્ડ. આપણા ચારેય યુગ.')}</p><div class="lok-big" id="lok-m" aria-live="off">0</div><div>${t('years on Earth', 'પૃથ્વી પર વર્ષ')}</div><div class="lok-yug">${YUGS.map(v => `<span style="width:${v[2] / 43200}%;background:${v[3]}">${t(v[0], v[1])}</span>`).join('')}</div><div class="lok-bar"><b></b></div><div class="lok-row"><button class="lok-alt">${t('Go faster', 'ઝડપથી જઈએ')}</button></div>`,
            )
            const m = $('#lok-m'),
                bar = $('.lok-box').querySelector('.lok-bar b'),
                sp = [...$('.lok-box').querySelectorAll('.lok-yug span')]
            boxGo('.lok-alt', b => {
                fast = 6
                b.disabled = true
                b.textContent = t('6 times faster', '૬ ગણી ઝડપ')
            })
            boxTick = dt => {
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
                    boxTick = null
                    burst(18)
                    boxScene(() => {
                        boxShow(
                            where(6) +
                                `<div class="lok-big">${t('4,320,000 years', '૪૩,૨૦,૦૦૦ વર્ષ')}</div><p>${t('That was one turn of the four yugs. In one day of Brahma they turn 1,000 times!', 'આ ચાર યુગનો એક ફેરો થયો. બ્રહ્માના એક દિવસમાં આવા ૧,૦૦૦ ફેરા થાય!')}</p><div class="lok-row"><button class="lok-cta">${t('Hear a story', 'એક વાર્તા સાંભળીએ')}</button></div>`,
                        )
                        boxGo('.lok-cta', () => storyBox(0))
                    })
                }
            }
        })
    }
    function storyBox(n) {
        screen = 'story'
        boxScene(() => {
            boxShow(
                `<div class="lok-where">${t('Story', 'વાર્તા')} ${num(n + 1)} / ${num(3)}</div><h2>${t('Kakudmi and Revati', 'કકુદ્મી અને રેવતી')}</h2><p>${story()[n]}</p><div class="lok-row"><button class="lok-cta">${n < 2 ? t('Next', 'આગળ') : t('Is there anything higher?', 'આનાથી ઉપર કંઈ છે?')}</button></div>`,
            )
            boxGo('.lok-cta', () => (n < 2 ? storyBox(n + 1) : off(8)))
        })
    }
    function reset(l) {
        tx = lx = elapsed = 0
        travel = 1
        pathControl = boxStep = boxTick = null
        auto = 0
        visiting = null
        zk = zt = pz = look = gather = wide = 0
        arrival = 1
        inside = 'path'
        seva = null
        mode = 'stop'
        fall = null
        tick = null
        items = []
        alt = l
        vel = 0
        screen = null
        blinkK = 0
        day = 0.25
    }

    const keep = at => save('loks', { at, got, ride })
    // The three ways to Bhagwan's dham named in Vachanamrut Gadhada Pratham 1.
    const RIDES = ['garud', 'rath', 'viman']
    let ride = 'viman'
    const STOPS = [...destinations, 9]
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
        for (const i of destinations) if (i <= stop) done.add(i)
        head()
        rail()
        if (at < 9) return arrive(stop)
        zk = zt = 1
        inside = 'dham'
        sabhaCard()
    }

    function rideCard(chosen, next) {
        screen = 'ride'
        scene(() => {
            const O = [t('Garud', 'ગરુડ'), t('Rath', 'રથ'), t('Viman', 'વિમાન')]
            show(
                `<div class="lok-where">${name(0)}</div><h2>${t('Choose your ride', 'તમારું વાહન પસંદ કરો')}</h2><p>${t('In Vachanamrut Gadhada Pratham 1, Maharaj says some devotees go to Bhagwan’s dham on Garud, some on a rath and some on a viman.', 'વચનામૃત ગઢડા પ્રથમ ૧માં મહારાજ કહે છે કે ભગવાનના ધામમાં કોઈક ભક્ત ગરુડ ઉપર, કોઈક રથ ઉપર અને કોઈક વિમાન ઉપર બેસીને જાય છે.')}</p><div class="lok-row lok-three">${RIDES.map((r, i) => `<button class="lok-alt" aria-pressed="${chosen && r === ride}"><img class="lok-mount" alt="" src="games/lok-yatra/art/${r}.webp">${chosen && r === ride ? '✓ ' : ''}${O[i]}</button>`).join('')}</div>${chosen ? `<div class="lok-row"><button class="lok-cta">${t('Let’s go!', 'ચાલો જઈએ!')}</button></div>` : ''}`,
                chosen,
            )
            go('.lok-alt', i => {
                ride = RIDES[i]
                rideCard(true, next)
            })
            if (chosen) card.querySelector('.lok-cta').onclick = next
        })
    }
    const story = () => [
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
    const beyond = (a, b) => `<div class="lok-where">${a}</div><h2>${b}</h2>`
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
                'Bhagwaan loves this forest. Birds speak sweetly, deer play, and nobody hurts anybody.',
                'ભગવાનને આ વન વહાલું છે. પંખી મીઠું બોલે છે, હરણ રમે છે, અને કોઈ કોઈને દુઃખ દેતું નથી.',
            ),
        ],
        [
            t('The city of Golok', 'ગોલોક નગર'),
            t(
                'Four great gates and golden homes. Everyone sings of Bhagwaan, even while churning butter!',
                'ચાર મોટા દરવાજા અને સોનાનાં ઘર. મહી મથતાં મથતાં પણ સૌ ભગવાનના ગુણ ગાય છે!',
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
    const pathKeys = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', ' ': 'toggle' }
    function tourWheel() {
        // Language switches redraw the labels without resetting the ride or the view.
        let resumeDirection = 1, fresh = 1.3
        scene(() => {
            let facing = 0, source = null
            const labels = {
                up: t('Go forward', 'આગળ જાઓ'),
                left: t('Look left', 'ડાબી બાજુ જુઓ'),
                right: t('Look right', 'જમણી બાજુ જુઓ'),
                down: t('Go back', 'પાછા જાઓ'),
            }
            const arrow = svg('<path d="M12 20V4M5 11l7-7 7 7"/>')
            const pad = Object.entries(labels).map(([dir, label]) =>
                `<button class="lok-${dir}" title="${label}" aria-label="${label}">${arrow}</button>`).join('')
            show(`<div class="lok-route">
                <div class="lok-route-info">
                    <h2 id="lok-wn"></h2><p id="lok-wp"></p>
                </div>
                <div class="lok-box"></div>
                <div class="lok-pad" role="group" aria-label="${t('Travel controls', 'યાત્રાનાં નિયંત્રણો')}">
                    ${pad}<button class="lok-toggle"></button>
                </div>
            </div>`)
            const controls = {}
            for (const dir of [...Object.keys(labels), 'toggle']) {
                const button = controls[dir] = card.querySelector('.lok-' + dir)
                if (dir !== 'left' && dir !== 'right') {
                    button.onclick = () => navigate(dir)
                    continue
                }
                button.onpointerdown = e => {
                    if (e.button !== 0) return
                    button.setPointerCapture(e.pointerId)
                    navigate(dir, e.pointerId)
                }
                button.onpointerup = button.onpointercancel = button.onlostpointercapture =
                    e => navigate('release', e.pointerId)
                button.oncontextmenu = e => e.preventDefault()
                button.onkeydown = e => {
                    if (e.key !== ' ' && e.key !== 'Enter') return
                    e.preventDefault()
                    if (!e.repeat) navigate(dir, e.key)
                }
                button.onkeyup = e => navigate('release', e.key)
                button.onblur = () => {
                    if (source === ' ' || source === 'Enter') navigate('release', source)
                }
                // An assistive click has no paired press and release.
                button.onclick = e => {
                    if (e.detail !== 0 || source !== null) return
                    look = dir === 'left' ? -1 : 1
                }
            }
            const way = WAY()
            const details = [
                t('Look for the flowers above each arch.', 'દરેક દરવાજા ઉપર ફૂલોના હાર જુઓ.'),
                t('Look to either side to see the water between the walls.', 'બંને બાજુ કોટની વચ્ચે પાણી જુઓ.'),
                t('Can you spot the lotuses on the water?', 'પાણીમાં કમળ દેખાય છે?'),
                t('The jewel courtyard is just ahead.', 'આગળ મણિજડિત ચોક છે.'),
            ]
            const title = $('#lok-wn'), description = $('#lok-wp')
            function caption(heading, body) {
                if (title.textContent !== heading) title.textContent = heading
                if (description.textContent !== body) description.textContent = body
            }
            let current = -1, gate = -1, padAt = ''
            // From Earth to Golok there is no wheel. A tap starts each flight and steers it.
            const flying = () => mode === 'climb'
            const inLoks = () => flying() || (mode === 'stop' && alt < 8)
            const nudge = way => (tx = clamp(tx + way * 0.24, -0.85, 0.85))
            function draw() {
                if (mode === 'fall') return caption(t('Flying home', 'ઘરે પાછા જઈએ'), name(Math.round(alt)))
                if (inLoks()) {
                    current = -1
                    if (!flying()) return
                    if (target === 8 && alt >= 6.85) return caption(name(7), LOKS[7][lang ? 3 : 2])
                    if (target === 8) return caption(t('Beyond Satyalok', 'સત્યલોકથી આગળ'), t('We pass through the eight coverings of the universe.', 'આપણે બ્રહ્માંડનાં આઠ આવરણો પાર કરીએ છીએ.'))
                    const near = Math.round(alt)
                    if (near > start && near < target && Math.abs(alt - near) < 0.3) return caption(name(near), LOKS[near][lang ? 3 : 2])
                    const next = heading > 0 ? target : start
                    return caption(t('Flying to ' + name(next), name(next) + ' તરફ ઉડાન'), auto ? t('Tap where you want to fly. Collect the diyas!', 'જ્યાં જવું હોય ત્યાં અડો. દીવા ભેગા કરો!') : t('Tap to fly on.', 'આગળ ઊડવા અડો.'))
                }
                if (screen !== 'path') {
                    current = -1
                    return caption(name(8), t('No sun or moon is needed here. Everything shines by itself! Bhagwaan’s own home is at the very centre.', 'અહીં સૂર્ય કે ચંદ્રની જરૂર નથી. બધું જાતે જ પ્રકાશે છે! બરાબર મધ્યમાં ભગવાનનું પોતાનું ધામ છે.'))
                }
                if (zk < 0.5) return caption(name(8), way[0][0])

                const stage = stageOf(pz), count = gatesDone(pz)
                if (stage !== current) {
                    current = stage
                    gate = -1
                    fresh = 1.3
                    caption(...way[stage])
                }
                if (stage === 3 && count !== gate) {
                    gate = count
                    const number = t(`Gate ${num(count)} of ${num(16)}`, `દરવાજો ${num(count)} / ${num(16)}`)
                    $('#lok-wp').textContent = number + ' · ' + details[Math.floor((count - 1) / 4)]
                }
            }
            function updatePad() {
                const label = travel ? t('Pause', 'રોકો') : t('Go', 'ચાલો')
                controls.toggle.innerHTML = svg(travel ? '<path d="M8 5v14M16 5v14"/>' : '<path d="M7 4l12 8-12 8z" fill="currentColor"/>')
                controls.toggle.setAttribute('aria-label', label)
                controls.toggle.title = label
                controls.down.disabled = mode === 'fall' || (mode === 'stop' && !alt)
                for (const [dir, active] of Object.entries({ up: travel > 0, down: travel < 0, left: facing < 0, right: facing > 0 }))
                    controls[dir].setAttribute('aria-pressed', String(active))
                padAt = padState()
            }
            const padState = () => [mode, !alt, travel, facing].join()
            function navigate(dir, input) {
                if (dir === 'left' || dir === 'right') {
                    source = input
                    facing = dir === 'left' ? -1 : 1
                    // Move at once, so a quick tap changes lanes too.
                    if (flying()) nudge(facing)
                } else if (dir === 'release') {
                    if (source !== input) return
                    // A quick tap can start and end between animation frames.
                    if (!calm && !flying() && facing && Math.abs(look) < 0.15) look = facing * 0.25
                    facing = 0
                    source = null
                } else if (dir === 'up' || dir === 'down') {
                    if (dir === 'down' && controls.down.disabled) return
                    if (inLoks()) {
                        if (flying()) auto = dir === 'up' ? 1 : -1
                        return
                    }
                    travel = resumeDirection = dir === 'up' ? 1 : -1
                } else if (dir === 'pause') {
                    facing = auto = 0
                    source = null
                    if (!inLoks()) travel = 0
                } else if (inLoks()) {
                    if (flying()) auto = dir === 'start' || !auto ? auto || heading : 0
                    return
                } else if (dir === 'start') travel = travel || resumeDirection
                else travel = travel ? 0 : resumeDirection
                updatePad()
            }
            pathControl = navigate
            drawBox()
            draw()
            updatePad()
            tick = dt => {
                // Ease back to the center of the light for the final approach.
                if (padState() !== padAt) updatePad()
                if (flying()) tx = clamp(tx + facing * dt * 1.6, -0.85, 0.85)
                const target = (flying() ? 0 : facing) * (1 - ease(clamp((pz - 24.2) / 1.35)))
                look = calm ? target : mix(look, target, 1 - Math.exp(-dt * 9))
                if (!target && Math.abs(look) < 0.005) look = 0
                if (inLoks()) {
                    resumeDirection = 1
                    if (flying()) move(dt)
                    else boxTick?.(dt)
                    return draw()
                }
                if (!travel) return
                if (mode === 'fall') return draw()
                if (screen !== 'path') {
                    advance(dt)
                    return draw()
                }
                if (zk < 1) {
                    draw()
                    return
                }
                fresh -= dt
                pz = clamp(pz + travel * dt * (fresh > 0 ? 0.55 : 1.05), 0, 26)
                draw()
                if (pz === 0) {
                    zt = 0
                    arrive(8, true)
                } else if (pz === 26) {
                    pathControl = null
                    look = 0
                    revealThrone()
                }
            }
        })
    }
    // Once the rider reaches the light, finish the approach hands-free.
    // Keep the reference and navigation available during the quiet reveal.
    function revealThrone() {
        inside = 'dham'
        screen = 'sabha'
        keep(9)
        wide = 1
        step = tick = null
        if (calm) return sabhaCard()
        card.hidden = true
        arrival = 0
        tick = dt => {
            arrival = clamp(arrival + dt / 4.8)
            if (arrival === 1) {
                tick = null
                sabhaCard()
            }
        }
    }
    function sabhaCard() {
        screen = 'sabha'
        wide = 1
        keep(9)
        scene(() => {
            show(
                beyond(t('Endless light, all around', 'ચારે કોરે અનંત તેજ'), t('Countless muktas', 'અનંત કોટિ મુક્ત')) +
                    `<p>${t('Harikrishna Maharaj welcomes you with open arms. The muktas sit all around Him, gazing at Him with love.', 'હરિકૃષ્ણ મહારાજ બંને હાથ ફેલાવીને તમારું સ્વાગત કરે છે. ચારે બાજુ બેઠેલા મુક્તો પ્રેમથી મહારાજનાં દર્શન કરે છે.')}</p><div class="lok-row"><button class="lok-cta">${t('Go closer for darshan', 'નજીકથી દર્શન કરીએ')}</button></div>`,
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
                if (seva === 'aarti') {
                    tick = null
                    step()
                    const host = $('.lok-aarti')
                    host.innerHTML = SevaAarti.markup(true)
                    disposeAarti = SevaAarti.bind(host, null, () => {
                        seva = disposeAarti = null
                        host.innerHTML = ''
                        card.querySelectorAll('.lok-alt')[i]?.focus()
                    })
                    return
                }
                tick = dt => {
                    sevaT = Math.min(1, sevaT + dt / 3.2)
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
                        screen = null
                        day = 0.25
                        zt = 0
                        mode = 'fall'
                        step = null
                        fall = { k: 0, from: alt }
                        travel = 1
                        tourWheel()
                    })
                })
            })
        })
    }
    function home() {
        tick = pathControl = null
        look = 0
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
            dragging = true
            steer(e)
        }
        cv.onpointermove = e => {
            if (dragging) steer(e)
        }
        cv.onpointerup = cv.onpointercancel = () => {
            dragging = false
        }
        cv.onclick = () => pathControl?.('start')
        cv.oncontextmenu = e => e.preventDefault()
        // A key still held from the climb must not press the next card's button.
        card.addEventListener('keydown', e => {
            if (e.repeat && RISE.includes(e.key)) e.preventDefault()
        })
        addEventListener('resize', size, o)
        addEventListener(
            'keydown',
            e => {
                if (pathControl && Object.hasOwn(pathKeys, e.key) && !e.altKey && !e.ctrlKey && !e.metaKey) {
                    if (e.key === ' ' && e.target.closest?.('button, a')) return
                    if (e.defaultPrevented) return
                    e.preventDefault()
                    if (!e.repeat) pathControl(pathKeys[e.key], e.key)
                    return
                }
            },
            o,
        )
        addEventListener(
            'keyup',
            e => {
                if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') pathControl?.('release', e.key)
            },
            o,
        )
        addEventListener(
            'blur',
            () => {
                pathControl?.('pause')
                dragging = false
            },
            o,
        )
    }
    function words() {
        document.documentElement.lang = lang ? 'gu' : 'en'
        $('.lok-close').setAttribute('aria-label', t('Leave Lok Yatra', 'લોક યાત્રામાંથી બહાર જાઓ'))
        $('.lok-diyas').setAttribute('aria-label', t('Diyas', 'દીવા'))
        $('.lok-earth').textContent = t('Earth', 'પૃથ્વી')
        shownRef = ''
        reference()
        head()
        $('.lok-lang').textContent = lang ? 'English' : 'ગુજરાતી'
    }
    function switchWords() {
        lang = lang ? 0 : 1
        save('lang', lang)
        words()
        rail()
        if (step) {
            tick = null
            blinkK = 0
            step()
        }
    }

    function mount(main) {
        gameMenu('loks')
        main.innerHTML = `<section class="lok"><canvas tabindex="-1" aria-hidden="true"></canvas><div class="lok-veil"></div><div class="lok-earth" aria-hidden="true" hidden></div>
    <div class="lok-top"><a class="lok-pill lok-close" href="#play">${svg('<path d="M6 6l12 12M18 6 6 18"/>')}</a><div class="lok-pill lok-diyas" role="img"><i aria-hidden="true"></i><span></span></div><div class="lok-ref"></div><button class="lok-pill lok-lang"></button></div>
    <div class="lok-rail" role="navigation"></div><div class="lok-card" aria-live="polite"></div><div class="lok-aarti"></div></section>`
        root = main.firstElementChild
        cv = $('canvas')
        veilBox = $('.lok-veil')
        card = $('.lok-card')
        calm = matchMedia('(prefers-reduced-motion:reduce)').matches
        dragging = false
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
            const { createWorld } = await import('./world.js?v=179')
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
        disposeAarti?.()
        disposeAarti = null
        listeners.abort()
        world?.dispose()
        pathControl = tick = step = fall = root = world = null
    }

    return { mount, unmount }
})()
