// A standalone mala. Opening it leaves the current page and puja progress intact.
const Japa = (() => {
    const size = 108
    const key = 'japa-count'
    let active
    const title = () => t('Japa counter', 'જપ ગણતરી')
    // The mala is a loop of 108 beads and one meru, so each round is 109 slots long.
    const loop = size + 1
    const slotOf = chants => chants + Math.floor(Math.max(0, chants - 1) / size)
    const pool = 15 // bead elements, reused as the mala turns
    const pull = 40 // px of swipe that moves one bead
    let count = 0, day, midnight, refreshDialog
    const completed = () => n(Math.floor(count / size))
    const badgeLabel = () => title() + ' · ' + t('Malas today', 'આજની માળા') + ' ' + completed()

    function updateBadges() {
        for (const button of document.querySelectorAll('.japa-open')) {
            button.querySelector('.japa-badge').textContent = completed()
            button.setAttribute('aria-label', badgeLabel())
            button.title = badgeLabel()
        }
    }
    function syncDay() {
        const now = new Date()
        const today = now.toDateString()
        const stored = get(key, null)
        // The old counter had no date. Keep it through the first local midnight.
        const legacy = Number.isSafeInteger(stored) && stored >= 0
        const value = legacy ? stored : stored?.day === today ? stored.count : 0
        const next = Number.isSafeInteger(value) && value >= 0 ? value : 0
        const changed = day !== today || count !== next
        day = today
        count = next
        if (legacy) save(key, {day, count})
        clearTimeout(midnight)
        const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate()+1)
        midnight = setTimeout(syncDay, tomorrow - now + 20)
        if (changed) {
            updateBadges()
            refreshDialog?.()
        }
    }
    window.addEventListener('pageshow', syncDay)
    window.addEventListener('storage', e => {
        if (e.key === 'sp-' + key || e.key === null) syncDay()
    })
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) syncDay()
    })

    function shortcut() {
        if (day !== new Date().toDateString()) syncDay()
        return `<button type="button" class="japa-open" aria-haspopup="dialog" aria-label="${badgeLabel()}" title="${badgeLabel()}">
            <img src="games/nitya-puja/mala.webp" width="40" height="40" alt="">
            <span class="japa-badge" aria-hidden="true">${completed()}</span></button>`
    }
    function open() {
        if (active) return
        syncDay()
        const name = t('Swaminarayan','સ્વામિનારાયણ')
        const dialog = document.createElement('dialog')
        active = dialog
        dialog.className = 'np japa'
        dialog.setAttribute('aria-label',title())
        dialog.innerHTML = `<div class="japa-screen">
            <div class="japa-murti" aria-hidden="true"><img src="games/nitya-puja/japa-murti.webp" alt=""><i></i></div>
            <div class="np-bar">
                <button class="np-round" data-japa="close" aria-label="${t('Close','બંધ કરો')}">${svg('<path d="M6 6l12 12M18 6 6 18"/>')}</button>
                <button class="np-round" data-japa="reset" aria-label="${t('Reset count','ગણતરી ફરી શરૂ કરો')}" title="${t('Reset','ફરી શરૂ કરો')}">${svg('<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>')}</button>
            </div>
            <button class="japa-mala" autofocus data-japa="add" aria-label="${name}">
                <span class="japa-thread"></span>
                ${'<span class="japa-bead"></span>'.repeat(pool)}
                <span class="japa-value"><b></b><small>/ ${n(size)}</small></span>
            </button>
            <div class="japa-echoes" aria-hidden="true"></div>
            <div class="japa-controls">
                <div><strong data-malas></strong>${t('Malas today','આજની માળા')}</div>
                <div class="japa-hint">
                    <p><i aria-hidden="true">←</i> ${t('Swipe for each chant','દરેક જપે મણકો ખેંચો')}</p>
                    <button class="np-chip" data-japa="undo">${t('Undo','પાછું લો')}</button>
                </div>
                <div><strong data-total></strong>${t('Japa today','આજના જપ')}</div>
            </div>
            <div class="japa-confirm" hidden>
                <p>${t('Start again from zero?', 'શૂન્યથી ફરી શરૂ કરશો?')}</p>
                <button class="np-chip" data-japa="cancel">${t('Cancel','રદ કરો')}</button>
                <button class="np-chip" data-japa="clear">${t('Reset','ફરી શરૂ કરો')}</button>
            </div>
        </div>`
        const find = selector => dialog.querySelector(selector)
        const control = action => find(`[data-japa="${action}"]`)
        const screen = find('.japa-screen')
        const mala = find('.japa-mala')
        const beads = [...dialog.querySelectorAll('.japa-bead')]
        const still = matchMedia('(prefers-reduced-motion: reduce)')
        let view = slotOf(count), drag = 0, frame = 0, last = 0, shape
        const echoes = find('.japa-echoes')
        function update() {
            const filled = count && (count % size || size)
            find('.japa-value b').textContent = n(filled)
            find('[data-total]').textContent = n(count)
            find('[data-malas]').textContent = completed()
            control('undo').disabled = control('reset').disabled = !count
            turn()
        }
        // The mala hangs in a curve; its lowest bead is the one being chanted.
        function measure() {
            const width = mala.clientWidth, height = mala.clientHeight
            const bead = Math.min(72, Math.max(44, width * .135))
            const rise = Math.min(height - bead * 1.5, width * .36)
            const radius = (width * width / 4 + rise * rise) / (2 * rise)
            shape = {x: width / 2, y: height - bead * .95, radius, step: bead * 1.03 / radius}
            mala.style.setProperty('--bead', bead + 'px')
            mala.style.setProperty('--radius', radius + 'px')
            paint()
        }
        function paint() {
            if (!shape) return
            const middle = Math.round(view), chanted = slotOf(count)
            for (let slot = middle - 7; slot <= middle + 7; slot++) {
                const el = beads[(slot % pool + pool) % pool]
                const away = slot - view, angle = away * shape.step
                const x = shape.x + shape.radius * Math.sin(angle)
                const y = shape.y - shape.radius * (1 - Math.cos(angle))
                const near = Math.max(0, 1 - Math.abs(away))
                el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) rotate(${(-angle).toFixed(3)}rad) scale(${(1 + near * .32).toFixed(3)})`
                el.style.opacity = Math.abs(angle) > 1.5 ? 0 : 1
                el.style.zIndex = near > .5 ? 2 : 1
                el.className = 'japa-bead' + (slot % loop === 0 ? ' meru' : slot > 0 && slot <= chanted ? ' done' : '')
            }
        }
        // Glide towards the current bead; while a finger is down, follow the finger.
        function turn() {
            if (frame) return
            last = 0
            const glide = time => {
                const goal = slotOf(count) + drag
                const dt = last ? Math.min(50, time - last) : 16
                last = time
                view = still.matches || Math.abs(goal - view) > 12 ? goal : view + (goal - view) * (1 - Math.exp(-dt / 65))
                if (Math.abs(goal - view) < .004) view = goal
                paint()
                frame = view === goal ? 0 : requestAnimationFrame(glide)
            }
            frame = requestAnimationFrame(glide)
        }
        function echo() {
            const word = document.createElement('span')
            word.lang = 'sa'
            word.textContent = 'स्वामिनारायण'
            echoes.append(word)
            word.onanimationend = () => word.remove()
            // Bound the number of labels even when animation is disabled.
            if (echoes.childElementCount > 6) echoes.firstChild.remove()
        }
        // One swipe is one chant, however long it is. Left, up or down pulls the next bead; right goes back.
        let touch = null, swiped = false
        dialog.onkeydown = () => screen.classList.remove('by-hand')
        screen.onpointerdown = event => {
            swiped = false
            screen.classList.add('by-hand') // no keyboard focus ring while swiping
            const button = event.target.closest('button')
            if (touch || event.button || button && button !== mala || !find('.japa-confirm').hidden) return
            touch = {id: event.pointerId, x: event.clientX, y: event.clientY, spent: false}
            screen.setPointerCapture(event.pointerId)
        }
        screen.onpointermove = event => {
            if (touch?.id !== event.pointerId || touch.spent) return
            const dx = event.clientX - touch.x, dy = event.clientY - touch.y
            const moved = Math.abs(dx) >= Math.abs(dy) ? -dx : Math.abs(dy)
            if (Math.abs(moved) > 8) swiped = true
            if (Math.abs(moved) < pull) { drag = moved / pull * .7; return turn() }
            touch.spent = true
            drag = 0
            change(moved > 0 ? 'add' : 'undo')
        }
        screen.onpointerup = screen.onpointercancel = event => {
            if (touch?.id !== event.pointerId) return
            // Capture sends the click to the screen, so a tap on the mala is counted here.
            const tapped = event.type === 'pointerup' && !swiped && mala.contains(document.elementFromPoint(event.clientX, event.clientY))
            touch = null
            drag = 0
            swiped = true
            tapped ? change('add') : turn()
        }

        function change(action) {
            if (day !== new Date().toDateString()) syncDay()
            const before = count
            if (action === 'add') count++
            else if (action === 'undo') count = Math.max(0, count - 1)
            else if (action === 'clear') count = 0
            if (count === before) return turn()
            const finished = action === 'add' && count % size === 0
            if (action !== 'clear') {
                // One pulse per committed bead, never during the glide.
                const pulse = action === 'undo' ? 16 : 25
                try { navigator.vibrate?.(finished ? [40, 60, 40, 60, 120] : pulse) }
                catch { /* A device may block vibration. Keep counting. */ }
            }
            if (action === 'add') {
                echo()
                if (finished) {
                    find('.japa-murti').classList.remove('glow')
                    void find('.japa-murti').offsetWidth
                    find('.japa-murti').classList.add('glow')
                }
            }
            save(key,{day, count})
            updateBadges()
            update()
        }
        function confirmReset(show) {
            find('.japa-confirm').hidden = !show
            find('.japa-controls').hidden = show
            control('add').disabled = control('reset').disabled = show
            control(show ? 'cancel' : 'add').focus({preventScroll:true})
        }
        refreshDialog = () => {
            if (!find('.japa-confirm').hidden) confirmReset(false)
            update()
        }
        dialog.onclick = event => {
            event.stopPropagation()
            const action = event.target.closest('button')?.dataset.japa
            switch (action) {
                case 'close': return dialog.close()
                case 'reset': return confirmReset(true)
                case 'cancel': return confirmReset(false)
                case 'clear': confirmReset(false); return change('clear')
                case 'undo': return change('undo')
                // Fingers are counted on pointerup; this is the keyboard and screen readers.
                case 'add': if (event.detail === 0 || !swiped) change('add')
            }
        }
        const resize = new ResizeObserver(measure)
        dialog.onclose = () => {
            if (document.fullscreenElement === screen) document.exitFullscreen().catch(() => {})
            cancelAnimationFrame(frame)
            resize.disconnect()
            dialog.remove()
            if (active === dialog) { active = null; refreshDialog = null }
        }
        update()
        document.body.append(dialog)
        dialog.showModal()
        measure()
        resize.observe(mala)
        // The dialog already fills the viewport on browsers without native fullscreen.
        if (document.fullscreenEnabled && !document.fullscreenElement) screen.requestFullscreen?.().catch(() => {})
    }
    return {shortcut, open, close: () => active?.close()}
})()
