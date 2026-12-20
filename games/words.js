const WordHunt = (() => {
    const size = 7
    // Spaces mark Gujarati tile boundaries, including conjuncts and vowel signs.
    const themes = [
        ['Mandir', 'મંદિર', ['PUJA','MALA','AARTI','MURTI','DIYA'], ['પૂ જા','મા ળા','આ ર તી','મૂ ર્તિ','દી વો']],
        ['Shangar', 'શણગાર', ['PAGH','MUKUT','HAAR','DHOTI','KUNDAL'], ['પા ઘ','મુ ગ ટ','હા ર','ધો તી','કું ડ ળ']],
        ['Bhakti', 'ભક્તિ', ['SEVA','BHAJAN','KIRTAN','DARSHAN','SATSANG'], ['સે વા','ભ જ ન','કી ર્ત ન','દ ર્શ ન','સ ત્સં ગ']]
    ]
    const tiles = (level, gu) => themes[level][gu ? 3 : 2].map(w => w.split(gu ? ' ' : ''))
    const row = i => Math.floor(i / size)
    const col = i => i % size
    const indices = Array.from({length:size*size}, (_,i) => i)

    function line(start, end) {
        const dx = col(end) - col(start), dy = row(end) - row(start)
        if (dx && dy && Math.abs(dx) !== Math.abs(dy)) return []
        const step = Math.sign(dx) + Math.sign(dy) * size
        return Array.from({length:Math.max(Math.abs(dx),Math.abs(dy))+1}, (_,i) => start + i*step)
    }

    function create(words, level, gu) {
        const directions = [[1,0],[0,1]]
        if (level > 0) directions.push([1,1])
        if (level > 1) directions.push([-1,1])
        const fillers = gu ? 'ક ગ જ ત દ ન પ બ મ ય ર લ વ સ હ કા દી શુ રા મો ની'.split(' ') : [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
        const cells = Array(size*size).fill(null)
        const paths = []
        // Try longer words first. Only share a square when the letters agree.
        const order = words.map((_,i) => i).sort((a,b) => words[b].length - words[a].length)
        function place(k) {
            if (k === order.length) return true
            const id = order[k], word = words[id], last = word.length - 1
            for (const [dx,dy] of shuffle(directions)) {
                for (const start of shuffle(indices)) {
                    const x = col(start)+dx*last, y = row(start)+dy*last
                    if (x < 0 || x >= size || y >= size) continue
                    const path = line(start, y*size+x)
                    if (path.some((i,j) => cells[i] !== null && cells[i] !== word[j])) continue
                    const before = path.map(i => cells[i])
                    path.forEach((i,j) => cells[i] = word[j])
                    paths[id] = path
                    if (place(k+1)) return true
                    path.forEach((i,j) => cells[i] = before[j])
                }
            }
            return false
        }
        if (!place(0)) throw new Error('Words do not fit the board')
        return {cells:cells.map(c => c ?? fillers[Math.floor(Math.random()*fillers.length)]),paths,found:[]}
    }

    function matches(cells, path, word) {
        return path.length === word.length && path.every((i,j) => cells[i] === word[j])
    }
    function valid(round, words) {
        const validPath = (path, word) => Array.isArray(path) && path.every(i => indices.includes(i)) &&
            matches(round.cells,path,word) && line(path[0],path.at(-1)).join() === path.join()
        return Array.isArray(round?.cells) && round.cells.length === size*size &&
            round.cells.every(c => typeof c === 'string' && c.length > 0 && c.length < 8) &&
            Array.isArray(round.paths) && round.paths.length === words.length &&
            words.every((word,id) => validPath(round.paths[id],word)) &&
            Array.isArray(round.found) && new Set(round.found).size === round.found.length &&
            round.found.every(id => Number.isInteger(id) && id >= 0 && id < words.length)
    }

    function mount(root) {
        const gu = t(false,true)
        const choice = get('words-theme',0)
        load(Number.isInteger(choice) && themes[choice] ? choice : 0)

        function load(level, restart = false) {
            const key = 'words-' + (gu ? 'gu-' : 'en-') + level
            const words = tiles(level,gu)
            const names = words.map(w => w.join(''))
            const saved = restart ? null : get(key,null)
            const round = valid(saved,words) ? saved : create(words,level,gu)
            const {cells,paths,found} = round
            save('words-theme',level)
            save(key,round)
            root.innerHTML = gameMenu('words') + `<section class="hunt">
                <div class="memory-sizes" role="group" aria-label="${t('Choose a theme','વિષય પસંદ કરો')}">
                    ${themes.map(([en,gu],i) => `<button aria-pressed="${level===i}">${t(en,gu)}</button>`).join('')}
                </div>
                <div class="hunt-head"><h2>${t('Find the words','શબ્દો શોધો')}</h2><b></b></div>
                <div class="hunt-list">${names.map(w => '<span>'+w+'</span>').join('')}</div>
                <div class="hunt-board" role="group" aria-label="${t('Word grid','શબ્દોની જાળી')}" style="--size:${size}">
                    ${cells.map((c,i) => `<button data-cell="${i}" tabindex="${i ? -1 : 0}">${esc(c)}</button>`).join('')}
                </div>
                <p role="status"></p>
                <div class="hunt-actions">
                    <button class="minor hunt-hint"><span class="gem-bulb" aria-hidden="true"></span> ${t('Hint','સંકેત')}</button>
                    <button class="minor hunt-restart">↻ ${t('Shuffle','ફેરબદલ')}</button>
                    <button class="minor hunt-next" hidden>${t('Next theme','આગળનો વિષય')} →</button>
                </div>
            </section>`
            const find = s => root.querySelector(s)
            const board = find('.hunt-board'), buttons = [...board.children]
            const list = find('.hunt-list'), status = find('.hunt p')
            const hint = find('.hunt-hint'), next = find('.hunt-next')
            const complete = () => found.length === words.length
            const directions = ['→ ↓','→ ↓ ↘','→ ↓ ↘ ↙'][level]
            const instructions = t('Drag or tap the first and last letters.','પહેલો અને છેલ્લો અક્ષર દબાવો અથવા આંગળી ફેરવો.') + ' ' + directions
            let start = null, drag = null, clue = [], focus = 0
            function paint(selected = []) {
                buttons.forEach((b,i) => {
                    b.classList.toggle('selected',selected.includes(i))
                    b.classList.toggle('clue',clue.includes(i))
                    b.setAttribute('aria-pressed',selected.includes(i))
                })
            }
            function progress(message) {
                find('.hunt-head b').textContent = n(found.length)+' / '+n(words.length)
                found.forEach(id => {
                    list.children[id].setAttribute('aria-label',names[id]+t(' found',' મળી ગયું'))
                    list.children[id].classList.add('found')
                    paths[id].forEach(i => buttons[i].classList.add('found'))
                })
                if (complete()) {
                    hint.hidden = true
                    next.hidden = false
                    message = t('Wonderful! You found every word!','શાબાશ! બધા શબ્દો મળી ગયા!')
                }
                status.textContent = message
                paint()
            }
            function select(a,b) {
                start = null
                clue = []
                if (a === b) return progress(instructions)
                const path = line(a,b)
                let id = words.findIndex(word => matches(cells,path,word))
                if (id < 0) {
                    path.reverse()
                    id = words.findIndex(word => matches(cells,path,word))
                }
                if (id < 0) return progress(t('Try another word in a straight line.','સીધી લીટીમાં બીજો શબ્દ શોધો.')+' '+directions)
                if (found.includes(id)) return progress(t('Already found!','આ શબ્દ મળી ગયો છે!'))
                // Accept duplicate spellings in the filler too. Highlight the actual selection.
                paths[id] = path
                found.push(id)
                save(key,round)
                progress(t('You found '+names[id]+'!', 'શાબાશ! '+names[id]+' શબ્દ મળી ગયો!'))
            }
            function tap(i) {
                if (complete()) return
                if (start !== null) return select(start,i)
                start = i
                paint([i])
                status.textContent = t('Now tap the last letter.','હવે છેલ્લો અક્ષર દબાવો.')
            }
            function moveFocus(i) {
                buttons[focus].tabIndex = -1
                buttons[i].tabIndex = 0
                buttons[i].focus({preventScroll:true})
                focus = i
            }
            function hit(event) {
                const target = document.elementFromPoint(event.clientX,event.clientY)
                return target?.parentElement === board ? Number(target.dataset.cell) : null
            }
            board.onpointerdown = e => {
                if (complete() || e.button !== 0 || !e.isPrimary || e.target.parentElement !== board) return
                const i = Number(e.target.dataset.cell)
                board.setPointerCapture(e.pointerId)
                drag = {id:e.pointerId, from:i}
                moveFocus(i)
                paint(start === null ? [i] : line(start,i))
            }
            board.onpointermove = e => {
                if (drag?.id !== e.pointerId) return
                const i = hit(e)
                if (i !== null) paint(line(start ?? drag.from,i))
            }
            board.onpointerup = e => {
                if (drag?.id !== e.pointerId) return
                const {from} = drag, end = hit(e)
                drag = null
                if (end === null) paint(start === null ? [] : [start])
                else if (end === from) tap(end)
                else select(start ?? from,end)
            }
            board.onlostpointercapture = () => {
                drag = null
                paint(start === null ? [] : [start])
            }
            board.onclick = e => {
                if (e.detail === 0 && e.target.parentElement === board) tap(Number(e.target.dataset.cell))
            }
            board.onkeydown = e => {
                if (e.key === 'Escape') {
                    start = null
                    clue = []
                    return progress(instructions)
                }
                const moves = {ArrowLeft:col(focus) ? -1 : 0, ArrowRight:col(focus) < size-1 ? 1 : 0, ArrowUp:-size, ArrowDown:size}
                if (!Object.hasOwn(moves,e.key)) return
                e.preventDefault()
                const i = focus + moves[e.key]
                if (buttons[i]) moveFocus(i)
                if (start !== null) paint(line(start,focus))
            }
            hint.onclick = () => {
                const id = words.findIndex((_,i) => !found.includes(i))
                start = null
                clue = clue.length ? paths[id] : [paths[id][0]]
                status.textContent = names[id] + (clue.length === 1 ? t(' starts here.',' અહીંથી શરૂ થાય છે.') : t(' is highlighted.',' પીળા રંગમાં છે.'))
                paint()
            }
            root.querySelectorAll('.hunt .memory-sizes button').forEach((b,i) => b.onclick = () => load(i))
            find('.hunt-restart').onclick = () => load(level,true)
            next.onclick = () => load((level+1)%themes.length)
            progress(instructions)
        }
    }
    return {mount}
})()
