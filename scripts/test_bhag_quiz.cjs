const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const read = file => fs.readFileSync(__dirname + '/../' + file, 'utf8')

const index = JSON.parse(read('bhag/index.json'))
const cache = {}
const load = path => {
    if (!cache[path]) cache[path] = Promise.resolve(JSON.parse(read(path)))
    return cache[path]
}

const context = {
    console,
    bhagQuizzes: undefined,
    BhagReader: undefined,
    lang: 0,
    t: (en, gu) => context.lang ? gu : en,
    n: v => String(v),
    esc: s => String(s ?? ''),
    quizIcon: '',
    quizBook: () => 'Bhagvatam',
    book: '',
    setSubnav: () => {},
    lastRead: () => null,
    localStorage: { getItem: () => null, setItem: () => {} },
    document: { querySelector: () => null, createElement: () => ({}) },
    location: { hash: '' },
    fetch: path => Promise.resolve({ ok: true, json: () => load(path) }),
}
vm.createContext(context)
vm.runInContext(read('bhag-quiz.js') + '\nglobalThis.bhagQuizzes = bhagQuizzes;', context)
vm.runInContext(read('bhag.js') + '\nglobalThis.BhagReader = BhagReader;', context)

const { bhagQuizzes, BhagReader } = context

async function test() {
    assert.equal(bhagQuizzes.length, 15, 'Expected 15 Bhagvatam quiz sections')
    assert.equal(index.length, 15, 'Expected 15 sections in bhag/index.json')
    const ids = new Set()
    let total = 0
    for (const [i, quiz] of bhagQuizzes.entries()) {
        const sec = index[i]
        assert.equal(quiz.id, 3001 + i)
        assert.equal(quiz.bhag, true)
        assert.equal(quiz.sort_order, i + 1)
        assert.equal(quiz.start, sec.chapters[0].n)
        assert.equal(quiz.end, sec.chapters[sec.chapters.length - 1].n)
        assert.equal(quiz.title_en, sec.en)
        assert.equal(quiz.title_gu, sec.gu)
        assert.equal(quiz.question_count, 10)
        assert.equal(quiz.questions.length, 10)

        // Check raw tuples for dashes and chapter bounds
        const seenRef = new Set()
        for (const [c, v, en, gu] of quiz.questions) {
            assert(c >= quiz.start && c <= quiz.end, `Chapter ${c} out of range ${quiz.start}-${quiz.end}`)
            const refKey = `${c}:${v}`
            assert(!seenRef.has(refKey), `Duplicate verse ref ${refKey} in section ${i + 1}`)
            seenRef.add(refKey)
            for (const s of [...en, ...gu]) {
                assert(typeof s === 'string' && s.trim().length > 0, `Empty string at ${refKey}`)
                assert(!/[—–]/.test(s), `Dash found in "${s}" at ${refKey}`)
            }
        }

        // Check BhagReader.quizQuestions resolution
        const questions = await BhagReader.quizQuestions(quiz)
        assert.equal(questions.length, 10)
        for (const q of questions) {
            assert(!ids.has(q.id), `Duplicate question id ${q.id}`)
            ids.add(q.id)
            assert(q.ref_href.startsWith('#bhag/'))
            assert.equal(q.options.filter(o => o.is_correct).length, 1)
            for (const l of ['en', 'gu']) {
                assert(q['question_' + l].trim(), `Missing question_${l} for ${q.id}`)
                assert(q['explanation_' + l].trim(), `Missing explanation_${l} for ${q.id}`)
                const choices = q.options.map(o => o['text_' + l].trim())
                assert(choices.every(Boolean), `Empty choice in ${q.id}`)
                assert.equal(new Set(choices).size, 3, `Duplicate choice in ${q.id} (${l}): ${choices.join(' | ')}`)
            }
            total++
        }
    }
    console.log(`${total} bilingual Bhagvatam (10th Canto) questions across ${bhagQuizzes.length} sections passed`)
}
test().catch(error => { console.error(error); process.exitCode = 1 })
