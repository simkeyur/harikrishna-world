const MemoryMatch = (() => {
    const names = [
        ['Krishna','કૃષ્ણ'], ['Hanumanji','હનુમાનજી'], ['Calf','વાછરડું'], ['Lotus','કમળ'],
        ['Butter pot','માખણની મટકી'], ['Peacock feather','મોરપીંછ'], ['Bell','ઘંટડી'], ['Diya','દીવો']
    ]
    const sizes = [4, 6, 8]
    let root, size, round, first, timer

    function newRound() {
        const faces = shuffle(names.map((_, i) => i)).slice(0, size)
        return { deck: shuffle([...faces, ...faces]), found: [], turns: 0 }
    }

    function valid(r) {
        return Array.isArray(r?.deck) && r.deck.length === size * 2 &&
            r.deck.every(id => Number.isInteger(id) && names[id] && r.deck.filter(v => v === id).length === 2) &&
            Array.isArray(r.found) && new Set(r.found).size === r.found.length &&
            r.found.every(id => r.deck.includes(id)) && Number.isInteger(r.turns) && r.turns >= r.found.length
    }

    function mount(el) {
        root = el
        const saved = get('memory-size', 4)
        load(sizes.includes(saved) ? saved : 4)
    }

    function unmount() {
        clearTimeout(timer)
        timer = null
        first = null
        root = null
    }

    function load(count, restart = false) {
        clearTimeout(timer)
        timer = null
        first = null
        size = count
        const saved = get('memory-' + size, null)
        round = !restart && valid(saved) ? saved : newRound()
        save('memory-size', size)
        save('memory-' + size, round)
        root.innerHTML = gameMenu('memory') + `<section class="memory-panel">
            <div class="memory-sizes" role="group" aria-label="${t('Number of pairs','જોડીની સંખ્યા')}">
            ${sizes.map(s => `<button data-size="${s}" aria-pressed="${size === s}">${n(s)} ${t('pairs','જોડી')}</button>`).join('')}
            </div>
            <div class="memory-stats"></div>
            <div class="memory-grid" role="group" aria-label="${t('Memory cards','રમતનાં કાર્ડ')}">
            ${round.deck.map((id, i) => `<button class="memory-card" data-card="${i}">
                <span class="memory-inner" aria-hidden="true">
                    <span class="memory-back">★</span>
                    <span class="memory-face"><span class="gem-picture picture-${1 + id % 4} ${id >= 4 ? 'memory-art' : ''}"></span></span>
                </span></button>`).join('')}
            </div>
            <p class="memory-status" role="status"></p>
            <button class="minor memory-reset"></button>
        </section>`
        root.querySelectorAll('[data-size]').forEach(b => b.onclick = () => {
            if (+b.dataset.size !== size) load(+b.dataset.size)
        })
        root.querySelectorAll('[data-card]').forEach(b => b.onclick = () => flip(+b.dataset.card))
        root.querySelector('.memory-reset').onclick = () => load(size, true)
        update()
    }

    function update(message) {
        const done = round.found.length === size
        const best = get('memory-best-' + size, null)
        root.querySelector('.memory-stats').innerHTML = [
            [t('Pairs','જોડી'), n(round.found.length) + ' / ' + n(size)],
            [t('Turns','ચાલ'), n(round.turns)],
            [t('Best','શ્રેષ્ઠ'), best ? n(best) : '–']
        ].map(([label, value]) => `<div>${label}<b>${value}</b></div>`).join('')
        root.querySelectorAll('[data-card]').forEach((button, i) => {
            const id = round.deck[i], matched = round.found.includes(id)
            const open = matched || first === i
            button.classList.toggle('open', open)
            button.classList.toggle('found', matched)
            button.setAttribute('aria-disabled', String(open))
            button.setAttribute('aria-label', t('Card ', 'કાર્ડ ') + n(i+1) +
                (open ? ', ' + t(...names[id]) : '') + (matched ? t(', matched',', જોડી મળી') : ''))
        })
        root.querySelector('.memory-status').textContent = done
            ? t('You found every pair! ★★★','બધી જોડી મળી ગઈ! ★★★')
            : message || t('Turn over two cards to find a pair.','જોડી શોધવા બે કાર્ડ ફેરવો.')
        root.querySelector('.memory-reset').textContent = done ? t('Play again','ફરી રમો') : t('Shuffle & restart','ફરી ગોઠવીને રમો')
    }

    function flip(i) {
        const id = round.deck[i]
        if (timer || i === first || round.found.includes(id)) return
        if (first === null) {
            first = i
            update(t('Find the other ', 'બીજું ચિત્ર શોધો, ') + t(...names[id]))
            return
        }
        round.turns++
        const match = round.deck[first] === id
        if (match) {
            first = null
            round.found.push(id)
            if (round.found.length === size) {
                const key = 'memory-best-' + size
                save(key, Math.min(get(key, Infinity), round.turns))
            }
            update(t('You found a pair!','જોડી મળી ગઈ!'))
        } else {
            update(t('Remember these two!','આ બંને યાદ રાખજો!'))
            const other = root.querySelector('[data-card="' + i + '"]')
            other.classList.add('open')
            other.setAttribute('aria-label', t(...names[id]))
            timer = setTimeout(() => {
                timer = null
                first = null
                update()
            }, 1050)
        }
        save('memory-' + size, round)
    }
    return { mount, unmount }
})()
