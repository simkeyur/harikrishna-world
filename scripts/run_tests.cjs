// Runs every scripts/test_*.cjs, a few at a time, and fails if any of them fails.
const fs = require('fs'), os = require('os'), path = require('path'), { execFile } = require('child_process')
const root = path.join(__dirname, '..')
const tests = fs.readdirSync(__dirname).filter(f => /^test_.*\.cjs$/.test(f)).sort()
if (!tests.length) throw new Error('No tests found')

const rest = tests.slice(), failed = []
const run = file => new Promise(done => {
    execFile(process.execPath, [path.join(__dirname, file)], { cwd: root, timeout: 120000, maxBuffer: 1 << 26 }, (error, out, err) => {
        console.log((error ? 'FAIL ' : 'PASS ') + file)
        if (error) {
            failed.push(file)
            console.log(out + err + (error.killed ? '\nStopped: took too long' : ''))
        }
        done()
    })
})
const lane = async () => { while (rest.length) await run(rest.shift()) }
Promise.all(Array.from({ length: Math.min(4, os.availableParallelism()) }, lane)).then(() => {
    console.log(failed.length ? failed.length + ' of ' + tests.length + ' failed: ' + failed.join(', ') : 'All ' + tests.length + ' test files passed')
    process.exitCode = failed.length ? 1 : 0
})
