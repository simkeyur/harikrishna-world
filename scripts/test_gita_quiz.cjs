const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const read = file => fs.readFileSync(__dirname + '/../' + file, 'utf8')
const verses = chapter => JSON.parse(read('gita/' + chapter + '.json'))
const {gitaQuizzes, gitaQuestions} = vm.runInNewContext(
    read('gita-quiz.js') + '\n;({gitaQuizzes, gitaQuestions})', {GitaReader: {verses}}
)

async function test() {
    assert.equal(gitaQuizzes.length, 18)
    const ids = new Set()
    for (const [index, quiz] of gitaQuizzes.entries()) {
        const chapter = index + 1
        const questions = await gitaQuestions(quiz)
        assert.equal(quiz.id, 2000 + chapter)
        assert.equal(questions.length, quiz.question_count)
        assert(questions.length >= 15)
        const refs = new Set(verses(chapter).map(row => '#gita/' + chapter + '/' + row.v))
        for (const q of questions) {
            assert(refs.has(q.ref_href), q.ref_href)
            assert(!ids.has(q.id))
            ids.add(q.id)
            assert.equal(q.options.filter(o => o.is_correct).length, 1)
            for (const lang of ['en', 'gu']) {
                assert(q['question_' + lang].trim() && q['explanation_' + lang].trim())
                const choices = q.options.map(o => o['text_' + lang].trim())
                assert(choices.every(Boolean))
                assert.equal(new Set(choices).size, 3)
            }
        }
    }
    console.log(ids.size + ' bilingual Bhagvad Geeta questions passed')
}
test().catch(error => { console.error(error); process.exitCode = 1 })
