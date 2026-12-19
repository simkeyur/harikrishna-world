const PicturePuzzle = (() => {
    const scenes = [
        [108, 'Maharaj in the garden', 'બગીચામાં મહારાજ'],
        [57, 'Singing together', 'સાથે કીર્તન કરીએ'],
        [111, 'Krishna’s flute', 'કૃષ્ણની વાંસળી'],
        [2, 'Writing the Shikshapatri', 'શિક્ષાપત્રીનું લેખન'],
        [103, 'A lotus for Krishna', 'કૃષ્ણ માટે કમળ'],
        [6, 'Maharaj’s blessings', 'મહારાજના આશીર્વાદ']
    ]
    const sizes = [6, 12, 20]
    const source = i => 'scenes/' + scenes[i][0] + '.webp'
    const title = i => t(scenes[i][1], scenes[i][2])
    const key = () => 'puzzle-' + scenes[scene][0] + '-' + count
    let root, scene, count, round, selected, preview, drag, busy, revision = 0
    const correct = () => round.tiles.filter((piece, i) => piece === i).length
    const solved = () => correct() === count

    function mount(el) {
        root = el
        const saved = get('puzzle-choice', {})
        load(Number.isInteger(saved?.scene) && scenes[saved.scene] ? saved.scene : 0,
            sizes.includes(saved?.count) ? saved.count : 6)
    }

    function unmount() {
        revision++
        root = null
        drag = null
    }

    function load(index, size, restart = false) {
        revision++
        scene = index
        count = size
        selected = -1
        drag = null
        preview = busy = false
        round = restart ? null : get(key(), null)
        if (!Array.isArray(round?.tiles) || round.tiles.length !== count ||
            new Set(round.tiles).size !== count ||
            !round.tiles.every(i => Number.isInteger(i) && i >= 0 && i < count) ||
            !Number.isSafeInteger(round.moves) || round.moves < 0) {
            const tiles = shuffle(Array.from({length:count}, (_,i) => i))
            // Start with every piece out of place, even on the smallest board.
            tiles.forEach((piece, i) => {
                if (piece === i) {
                    const j = (i + 1) % count
                    ;[tiles[i], tiles[j]] = [tiles[j], tiles[i]]
                }
            })
            round = { tiles, moves: 0 }
        }
        save('puzzle-choice', {scene, count})
        save(key(), round)
        const cols = sizes.indexOf(count) + 3
        const rows = count / cols
        root.innerHTML = gameMenu('puzzle') + `<section class="puzzle-panel">
            <div class="memory-sizes" role="group" aria-label="${t('Puzzle size','ટુકડાની સંખ્યા')}">
                ${sizes.map(s => `<button data-size="${s}" aria-pressed="${s === count}">${n(s)} ${t('pieces','ટુકડા')}</button>`).join('')}
            </div>
            <h2>${title(scene)}</h2>
            <div class="puzzle-meta"><b class="puzzle-progress"></b><span class="puzzle-moves"></span></div>
            <div class="puzzle-board" role="group" aria-label="${title(scene)}"
                 style="--cols:${cols};--rows:${rows};--scene:url('${new URL(source(scene), document.baseURI).href}')">
                <img class="puzzle-full" src="${source(scene)}" alt="${title(scene)}" draggable="false" hidden>
                ${round.tiles.map((_,i) => `<button data-piece="${i}"></button>`).join('')}
            </div>
            <p class="puzzle-status" role="status"></p>
            <div class="puzzle-actions">
                <button class="minor puzzle-preview"></button>
                <button class="minor puzzle-restart">↻ ${t('Shuffle','ફરી ગોઠવો')}</button>
            </div>
            <div class="puzzle-scenes" role="group" aria-label="${t('Choose a picture','ચિત્ર પસંદ કરો')}">
                ${scenes.map((_,i) => `<button data-scene="${i}" aria-pressed="${scene === i}" title="${title(i)}"><img draggable="false" src="${source(i)}" alt="${title(i)}"></button>`).join('')}
            </div>
        </section>`
        root.querySelectorAll('[data-size]').forEach(b => b.onclick = () => {
            if (+b.dataset.size !== count) load(scene, +b.dataset.size)
        })
        root.querySelectorAll('[data-scene]').forEach(b => b.onclick = () => {
            if (+b.dataset.scene !== scene) load(+b.dataset.scene, count)
        })
        root.querySelector('.puzzle-restart').onclick = () => load(scene, count, true)
        root.querySelector('.puzzle-preview').onclick = () => {
            if (busy) return
            if (solved()) {
                for (let step = 1; step <= scenes.length; step++) {
                    const next = (scene + step) % scenes.length
                    const saved = get('puzzle-' + scenes[next][0] + '-' + count, null)
                    if (!saved?.tiles?.every?.((id,i) => id === i)) return load(next, count)
                }
                return load((scene + 1) % scenes.length, count, true)
            }
            preview = !preview
            selected = -1
            paint()
        }
        const board = root.querySelector('.puzzle-board')
        let dragged = false
        board.querySelectorAll('[data-piece]').forEach((button, i) => {
            button.onclick = e => {
                if ((dragged && e.detail) || !movable(i)) return
                if (selected >= 0 && selected !== i) return swap(selected, i)
                selected = selected === i ? -1 : i
                paint()
            }
            button.onpointerdown = e => {
                dragged = false
                if (!e.isPrimary || e.button !== 0 || !movable(i)) return
                drag = {id:e.pointerId, x:e.clientX, y:e.clientY}
                button.setPointerCapture(e.pointerId)
            }
            button.onpointermove = e => {
                if (drag?.id !== e.pointerId) return
                const dx = e.clientX - drag.x, dy = e.clientY - drag.y
                if (!dragged && Math.hypot(dx,dy) < 8) return
                dragged = true
                button.classList.add('dragging')
                button.style.transform = `translate(${dx}px,${dy}px)`
            }
            button.onpointercancel = button.onpointerup = e => {
                if (drag?.id !== e.pointerId) return
                drag = null
                if (!dragged) return
                button.classList.remove('dragging')
                button.style.transform = ''
                if (e.type === 'pointercancel') return
                const target = document.elementFromPoint(e.clientX,e.clientY)
                if (target?.parentElement === board) swap(i, +target.dataset.piece)
            }
        })
        paint()
    }

    const movable = i => !preview && !busy && round.tiles[i] !== i
    async function swap(a,b) {
        if (a === b || !movable(a) || !movable(b)) return
        const token = revision
        busy = true
        selected = -1
        const before = correct()
        ;[round.tiles[a],round.tiles[b]] = [round.tiles[b],round.tiles[a]]
        round.moves++
        save(key(), round)
        const cells = root.querySelectorAll('[data-piece]')
        if (cells[a].animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
            const x = cells[b].offsetLeft - cells[a].offsetLeft
            const y = cells[b].offsetTop - cells[a].offsetTop
            await Promise.all([a,b].map((i,j) => {
                const dir = j ? -1 : 1
                return cells[i].animate([{transform:'none',zIndex:3},
                    {transform:`translate(${dir*x}px,${dir*y}px)`,zIndex:3}],
                    {duration:205,easing:'ease-in-out'}).finished.catch(()=>{})
            }))
        }
        if (token !== revision) return
        busy = false
        paint(correct() > before)
    }

    function paint(progress = false) {
        const done = solved()
        const cols = sizes.indexOf(count) + 3
        const rows = count / cols
        const board = root.querySelector('.puzzle-board')
        root.querySelector('.puzzle-full').hidden = !(preview || done)
        board.querySelectorAll('[data-piece]').forEach((b,i) => {
            const id = round.tiles[i]
            b.style.backgroundPosition = (id % cols) * 100 / (cols-1) + '% ' + Math.floor(id / cols) * 100 / (rows-1) + '%'
            b.classList.toggle('placed', id === i)
            b.setAttribute('aria-pressed', String(selected === i))
            b.setAttribute('aria-label', t('Piece ','ટુકડો ') + n(id+1) + t(' in position ',' સ્થાન ') + n(i+1))
            b.disabled = preview || id === i
        })
        root.querySelector('.puzzle-progress').textContent = n(correct()) + ' / ' + n(count) + t(' in place',' યોગ્ય સ્થાને')
        root.querySelector('.puzzle-moves').textContent = t('Moves ','ચાલ ') + n(round.moves)
        const action = root.querySelector('.puzzle-preview')
        action.textContent = done ? t('Next picture →','આગળનું ચિત્ર →') : preview ? t('Keep playing','આગળ રમીએ') : t('Peek at picture','ચિત્ર જુઓ')
        root.querySelector('.puzzle-status').textContent = done ? t('Beautiful work! You finished the picture.','વાહ! તમે ચિત્ર પૂરું કર્યું.')
            : preview ? t('Look closely at the details.','ચિત્ર ધ્યાનથી જુઓ.')
            : selected >= 0 ? t('Choose another piece to swap.','બદલવા માટે બીજો ટુકડો પસંદ કરો.')
            : progress ? t('Perfect fit! That piece stays in place.','સરસ! સાચો ટુકડો હવે ત્યાં જ રહેશે.')
            : t('Tap two pieces or drag one onto another.','બે ટુકડા પર ટૅપ કરો અથવા એકને બીજા પર ખેંચો.')
    }
    return {mount, unmount}
})()
