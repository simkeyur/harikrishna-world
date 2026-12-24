/* Satsang Buddy — Full-screen floating chat assistant (like Japa Mala).
 * 100% private & on-device. Faithful to Mul Swaminarayan Sampraday. */
const SatsangBuddy = (() => {
    const TRANSFORMERS_CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1'
    const MODEL_ID = 'Xenova/all-MiniLM-L6-v2'
    const VEC_IDB = 'hw-buddy-vec-v1'

    let dialog = null
    let fab = null
    let messages = []
    let docs = []
    let docsReady = false
    let extractor = null
    let docVectors = null
    let aiState = 'off' // off | loading | ready | error
    let nanoSession = null
    let busy = false

    const CURATED = [
        {
            id: 'qa_tilak',
            type: 'qa',
            title_en: 'Why do we wear Tilak-Chandlo?',
            title_gu: 'આપણે તિલક-ચાંદલો કેમ કરીએ છીએ?',
            text_en: 'Every morning after bath and during Nitya Puja, we apply a U-shaped sandalwood Tilak and a round kumkum Chandlo on our forehead. It reminds us that our body is a temple of Shreeji Maharaj, keeps our mind calm and pure, and shows our loving devotion to Bhagwan Swaminarayan (Shikshapatri Shloka 45).',
            text_gu: 'રોજ સવારે સ્નાન કરીને નિત્ય પૂજા વખતે આપણે કપાળ પર ચંદનનું તિલક અને કુમકુમનો ચાંદલો કરીએ છીએ. તે આપણને યાદ અપાવે છે કે આપણું શરીર શ્રીજી મહારાજનું મંદિર છે, મનને શાંત અને પવિત્ર રાખે છે અને ભગવાન સ્વામિનારાયણ પ્રત્યેનો પ્રેમ દર્શાવે છે (શિક્ષાપત્રી શ્લોક ૪૫).',
            tags: 'tilak chandlo forehead puja chandan kumkum morning mark identity temple',
            href: '#puja',
            link_en: 'Open Nitya Puja',
            link_gu: 'નિત્ય પૂજા ખોલો'
        },
        {
            id: 'qa_krishna',
            type: 'qa',
            title_en: 'Are Shreeji Maharaj and Shree Krishna the same?',
            title_gu: 'શ્રીજી મહારાજ અને શ્રીકૃષ્ણ એક જ છે?',
            text_en: 'Yes! In our Mul Swaminarayan Sampraday, Shreeji Maharaj (Bhagwan Shree Swaminarayan) is the Supreme God (Purna Purushottam Narayan), and Shreeji Maharaj and Shree Krishna are completely one and the same. When we sing about Ghanshyam, Krishna, Shyam, or Hari in our kirtans and aarti, we are lovingly praising Shreeji Maharaj Himself.',
            text_gu: 'હા! આપણા મૂળ સ્વામિનારાયણ સંપ્રદાયમાં શ્રીજી મહારાજ (ભગવાન શ્રી સ્વામિનારાયણ) સર્વોપરી પૂર્ણ પુરુષોત્તમ નારાયણ છે, અને શ્રીજી મહારાજ તથા શ્રીકૃષ્ણ એક જ છે. કીર્તન અને આરતીમાં ઘનશ્યામ, કૃષ્ણ, શ્યામ કે હરિ ગવાય ત્યારે આપણે શ્રીજી મહારાજને જ પ્રેમથી યાદ કરીએ છીએ.',
            tags: 'shreeji maharaj krishna same god supreme swaminarayan ghanshyam narayan',
            href: '#kirtans/aarti/pk_1_154',
            link_en: 'Read Jay Sadguru Swami Aarti',
            link_gu: 'જય સદ્‌ગુરુ સ્વામી આરતી'
        },
        {
            id: 'qa_ekadashi',
            type: 'qa',
            title_en: 'What is Ekadashi?',
            title_gu: 'એકાદશી એટલે શું?',
            text_en: 'Ekadashi is the sacred eleventh day of each lunar fortnight (twice a month). On Ekadashi, devotees remember Shreeji Maharaj more deeply with extra mala, kirtans, and scripture reading. Shreeji Maharaj lovingly instructs us in Shikshapatri (Shloka 79) to observe Ekadashi fast with devotion, and kids can do it gently with guidance from parents.',
            text_gu: 'એકાદશી એટલે દર પખવાડિયે આવતી અગિયારસ (મહિનામાં બે વાર). આ પવિત્ર દિવસે ભક્તો વધુ માળા, કીર્તન અને સત્સંગ કરીને શ્રીજી મહારાજનું વિશેષ સ્મરણ કરે છે. શિક્ષાપત્રી (શ્લોક ૭૯)માં શ્રીજી મહારાજે ભક્તિથી એકાદશીનું વ્રત કરવાની આજ્ઞા આપી છે.',
            tags: 'ekadashi fast vrat agiyaras eleventh day food farali devotion',
            href: '#read/79',
            link_en: 'Shikshapatri Shloka 79',
            link_gu: 'શિક્ષાપત્રી શ્લોક ૭૯'
        },
        {
            id: 'qa_puja',
            type: 'qa',
            title_en: 'How do I do my morning Nitya Puja?',
            title_gu: 'સવારે નિત્ય પૂજા કેવી રીતે કરવી?',
            text_en: 'After waking up early and bathing, spread your clean asan, apply Tilak-Chandlo, open your puja murti of Shreeji Maharaj, do Dhyan & Manasi Puja, turn your tulsi Mala chanting the Swaminarayan Mahamantra, do Pradakshina and Dandvat Pranam, and read a few shlokas of Shikshapatri. Doing this daily brings peace and joy all day long!',
            text_gu: 'સવારે વહેલા ઊઠી સ્નાન કર્યા પછી સ્વચ્છ આસન પર બેસી તિલક-ચાંદલો કરો, શ્રીજી મહારાજની મૂર્તિ સમક્ષ ધ્યાન અને માનસી પૂજા કરો, તુલસીની માળા પર સ્વામિનારાયણ મહામંત્રનો જપ કરો, પ્રદક્ષિણા અને દંડવત પ્રણામ કરી શિક્ષાપત્રીના થોડા શ્લોક વાંચો.',
            tags: 'nitya puja morning routine how to mala dhyan manasi asan prayer daily',
            href: '#puja',
            link_en: 'Start guided Nitya Puja',
            link_gu: 'નિત્ય પૂજા શરૂ કરો'
        },
        {
            id: 'qa_anger',
            type: 'qa',
            title_en: 'What should I do when I feel angry or upset?',
            title_gu: 'ગુસ્સો આવે કે મન દુઃખી થાય ત્યારે શું કરવું?',
            text_en: 'Take three slow deep breaths and silently chant "Swaminarayan, Swaminarayan". Shreeji Maharaj teaches us in the Shikshapatri to speak gently, forgive others, and never say harsh words even when annoyed. Thinking of Maharaj’s peaceful smiling face cools our mind right away.',
            text_gu: 'ત્રણ ઊંડા શ્વાસ લો અને મનમાં શાંતિથી "સ્વામિનારાયણ, સ્વામિનારાયણ" બોલો. શ્રીજી મહારાજ શિક્ષાપત્રીમાં શીખવે છે કે હંમેશા મીઠું બોલવું, માફ કરવું અને ગુસ્સામાં ક્યારેય કઠોર શબ્દો ન બોલવા.',
            tags: 'angry anger upset mad calm fight forgive patience stressed sad nervous',
            href: '#kirtans/shayan/pk_1_183',
            link_en: 'Calm kirtan: Podhe Prabhu',
            link_gu: 'શાંત કીર્તન: પોઢે પ્રભુ'
        },
        {
            id: 'qa_sleep',
            type: 'qa',
            title_en: 'What should I do before going to sleep?',
            title_gu: 'રાત્રે સૂતા પહેલાં શું કરવું જોઈએ?',
            text_en: 'Before bedtime, sing or read the calm Shayan kirtans and Chesta, thank Shreeji Maharaj for everything good today, ask forgiveness for any small mistakes, and fall asleep peacefully remembering His divine murti.',
            text_gu: 'રાત્રે સૂતા પહેલાં શાંત શયન કીર્તન અને ચેષ્ટા ગાવા, આજના દિવસ માટે શ્રીજી મહારાજનો આભાર માનવો, કોઈ ભૂલ થઈ હોય તો માફી માંગવી અને મહારાજની દિવ્ય મૂર્તિને યાદ કરતાં શાંતિથી સૂઈ જવું.',
            tags: 'sleep bedtime night scared fear dream dark chesta shayan calm rest',
            href: '#kirtans/shayan',
            link_en: 'Open Bedtime (Shayan) Kirtans',
            link_gu: 'શયન કીર્તનો ખોલો'
        },
        {
            id: 'qa_honest',
            type: 'qa',
            title_en: 'Why is telling the truth so important?',
            title_gu: 'સાચું બોલવું કેમ જરૂરી છે?',
            text_en: 'Shreeji Maharaj loves honesty and pure hearts. Telling the truth — even when it feels scary — makes us brave, trustworthy, and close to Maharaj. A lie might hide a mistake for a minute, but honesty builds real strength and peace inside.',
            text_gu: 'શ્રીજી મહારાજને સાચું બોલતા અને શુદ્ધ હૃદયવાળા બાળકો ખૂબ ગમે છે. ડર લાગે ત્યારે પણ સાચું બોલવાથી આપણામાં હિંમત, વિશ્વાસ અને મનની શાંતિ આવે છે.',
            tags: 'truth honest honesty lie lying brave trust parents mistake good habits',
            href: '#read/20',
            link_en: 'Read Shikshapatri Shloka 20',
            link_gu: 'શિક્ષાપત્રી શ્લોક ૨૦'
        },
        {
            id: 'qa_aarti',
            type: 'qa',
            title_en: 'Who wrote Jay Sadguru Swami Aarti?',
            title_gu: 'જય સદ્‌ગુરુ સ્વામી આરતી કોણે રચી છે?',
            text_en: 'Our beloved daily aarti "Jay Sadguru Swami" was composed by Sadguru Muktanand Swami with pure love and devotion. Whenever we sing it with folded hands, we praise Shreeji Maharaj as the Supreme God whose lotus feet remove all worries and bring true joy.',
            text_gu: 'આપણી પ્રિય દૈનિક આરતી "જય સદ્‌ગુરુ સ્વામી" સદ્‌ગુરુ મુક્તાનંદ સ્વામીએ અપાર ભક્તિભાવથી રચી છે. હાથ જોડીને આ આરતી ગાવાથી આપણને શ્રીજી મહારાજની કૃપા અને શાંતિ મળે છે.',
            tags: 'aarti jay sadguru swami muktanand who wrote meaning prayer evening morning',
            href: '#kirtans/aarti/pk_1_154',
            link_en: 'Open Aarti & Simple Meaning',
            link_gu: 'આરતી અને સરળ સમજૂતી'
        }
    ]

    const STARTERS = [
        ['Why do we wear Tilak-Chandlo?', 'તિલક-ચાંદલો કેમ?'],
        ['Shikshapatri 108', 'શિક્ષાપત્રી ૧૦૮'],
        ['When I feel angry?', 'ગુસ્સો આવે ત્યારે?'],
        ['Before sleep?', 'સૂતા પહેલાં?'],
        ['How to do Nitya Puja?', 'નિત્ય પૂજા કેવી રીતે?'],
        ['What is Ekadashi?', 'એકાદશી એટલે શું?']
    ]

    const STOP_WORDS = new Set([
        'what', 'does', 'do', 'did', 'is', 'are', 'am', 'was', 'were', 'the', 'a', 'an',
        'to', 'of', 'in', 'on', 'for', 'and', 'or', 'at', 'by', 'with', 'from', 'as',
        'it', 'this', 'that', 'these', 'those', 'say', 'says', 'tell', 'me', 'my', 'we',
        'us', 'our', 'you', 'your', 'about', 'how', 'why', 'who', 'when', 'where', 'can',
        'should', 'would', 'could', 'mean', 'means', 'meaning', 'explain', 'please', 'hi',
        'hello', 'hey', 'shikshapatri', 'shloka', 'sloka', 'verse', 'vachanamrut',
        'maharaj', 'shreeji', 'swaminarayan', 'bhagwan'
    ])

    const chatIcon = () => '<img src="buddy-icon.webp" width="68" height="68" alt="" aria-hidden="true">'
    const closeIcon = () => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M6 18L18 6"/></svg>'
    const sendIcon = () => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>'

    // Distinct Lucide-style icons paired with each thinking step (100% offline, crisp strokes).
    const THINK_STEPS = [
        [
            'Thinking this through…', 'વિચારી રહ્યું છે…',
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>'
        ],
        [
            'Looking up scriptures…', 'શાસ્ત્રોમાં જોઈ રહ્યું છે…',
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/><path d="M6 8h2"/><path d="M6 12h2"/><path d="M16 8h2"/><path d="M16 12h2"/></svg>'
        ],
        [
            'Putting it simply…', 'સરળ શબ્દોમાં ગોઠવી રહ્યું છે…',
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.67 19a2 2 0 0 0 1.416-.588l6.154-6.172a6 6 0 0 0-8.49-8.49L5.586 9.914A2 2 0 0 0 5 11.328V18a1 1 0 0 0 1 1z"/><path d="M16 8 2 22"/><path d="M17.5 15H9"/></svg>'
        ]
    ]
    let thinkTimer = null

    const wait = ms => new Promise(r => setTimeout(r, ms))

    // Safe, lightweight markdown renderer (escapes HTML first).
    function renderMd(raw) {
        const safe = esc(String(raw || ''))
        const lines = safe.replace(/\r\n/g, '\n').split('\n')
        const out = []
        let listType = null
        const closeList = () => {
            if (listType) { out.push('</' + listType + '>'); listType = null }
        }
        const inline = s => s
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
        for (const rawLine of lines) {
            const line = rawLine.trim()
            if (!line) { closeList(); continue }
        const ul = /^[-•*]\s+(.+)/.exec(line)
        const ol = /^\d+[.)]\s+(.+)/.exec(line)
        const h = /^#{1,3}\s+(.+)/.exec(line)
        const hr = /^(?:\*{3,}|-{3,}|_{3,})$/.test(line)
        if (hr) { closeList(); out.push('<hr>') }
        else if (h) { closeList(); out.push('<h4>' + inline(h[1]) + '</h4>') }
            else if (ul) {
                if (listType !== 'ul') { closeList(); out.push('<ul>'); listType = 'ul' }
                out.push('<li>' + inline(ul[1]) + '</li>')
            } else if (ol) {
                if (listType !== 'ol') { closeList(); out.push('<ol>'); listType = 'ol' }
                out.push('<li>' + inline(ol[1]) + '</li>')
            } else {
                closeList()
                out.push('<p>' + inline(line) + '</p>')
            }
        }
        closeList()
        return out.join('')
    }

    function cleanTitle(txt, fallback) {
        if (!txt) return fallback
        const first = txt.split(/[.!?]/)[0].trim()
        if (first.length <= 44) return first
        const cut = first.slice(0, 44)
        const sp = cut.lastIndexOf(' ')
        return (sp > 20 ? cut.slice(0, sp) : cut) + '…'
    }

    async function ensureDocs() {
        if (docsReady) return docs
        const list = CURATED.map(c => ({
            ...c,
            searchText: (c.title_en + ' ' + c.text_en + ' ' + c.tags).toLowerCase()
        }))

        if (typeof ShikshapatriDB !== 'undefined') {
            try {
                await ShikshapatriDB.ready()
                const shlokas = ShikshapatriDB.getShlokas() || []
                for (const s of shlokas) {
                    const en = (s.kids_en || s.orig_en || '').trim()
                    const gu = (s.kids_gu || s.orig_gu || '').trim()
                    if (!en && !gu) continue
                    list.push({
                        id: 'shloka_' + s.id,
                        type: 'shloka',
                        title_en: 'Shikshapatri Shloka ' + s.id,
                        title_gu: 'શિક્ષાપત્રી શ્લોક ' + s.id,
                        text_en: en,
                        text_gu: gu,
                        searchText: ('shikshapatri shloka ' + s.id + ' ' + en + ' ' + (s.prompt_en || '') + ' ' + gu).toLowerCase(),
                        href: '#read/' + s.id,
                        link_en: 'Read Shloka ' + s.id,
                        link_gu: 'શ્લોક ' + s.id + ' વાંચો'
                    })
                }
            } catch { }
        }

        try {
            const res = await fetch('kirtans/explain/daily.json')
            if (res.ok) {
                const map = await res.json()
                for (const [kid, ex] of Object.entries(map)) {
                    const en = (ex.m_en || '').trim()
                    const gu = (ex.m_gu || '').trim()
                    if (!en && !gu) continue
                    const col = kid.startsWith('pk_1_17') || kid === 'pk_1_180' || kid === 'pk_1_181' ? 'chesta'
                        : kid === 'pk_1_183' || kid === 'pk_1_184' ? 'shayan'
                        : kid === 'pk_1_185' ? 'dhyan'
                        : 'aarti'
                    list.push({
                        id: 'kirtan_' + kid,
                        type: 'kirtan',
                        title_en: cleanTitle(ex.l_en, 'Daily Kirtan'),
                        title_gu: cleanTitle(ex.l_gu, 'નિત્ય કીર્તન'),
                        text_en: en + (ex.l_en ? ' ' + ex.l_en : ''),
                        text_gu: gu + (ex.l_gu ? ' ' + ex.l_gu : ''),
                        searchText: ('kirtan ' + en + ' ' + (ex.l_en || '') + ' ' + gu).toLowerCase(),
                        href: '#kirtans/' + col + '/' + kid,
                        link_en: 'Open Kirtan',
                        link_gu: 'કીર્તન ખોલો'
                    })
                }
            }
        } catch { }

        // Index all Vachanamruts (titles + exact prakaran/number lookup)
        try {
            const res = await fetch('vach/sections.json')
            if (res.ok) {
                const secs = await res.json()
                for (const s of secs) {
                    for (const it of (s.items || [])) {
                        const nameEn = (it.name_en || '').trim()
                        const nameGu = (it.name_gu || '').trim()
                        const titleEn = (it.title_en || '').trim()
                        const titleGu = (it.title_gu || '').trim()
                        const normKey = nameEn.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
                        list.push({
                            id: 'vach_' + it.id,
                            type: 'vach',
                            vachId: it.id,
                            vachSec: s.n,
                            normKey,
                            title_en: nameEn + (titleEn ? ' — ' + titleEn : ''),
                            title_gu: nameGu + (titleGu ? ' — ' + titleGu : ''),
                            text_en: titleEn + '. Delivered in ' + s.en + '.',
                            text_gu: titleGu + '. (' + s.gu + ')',
                            searchText: ('vachanamrut ' + nameEn + ' ' + normKey + ' ' + titleEn + ' ' + s.en + ' ' + nameGu + ' ' + titleGu).toLowerCase(),
                            href: '#vach/' + s.n + '/' + it.id,
                            link_en: 'Read ' + nameEn,
                            link_gu: nameGu + ' વાંચો'
                        })
                    }
                }
            }
        } catch { }

        docs = list
        docsReady = true
        return docs
    }

    function openVecIdb() {
        return new Promise((resolve, reject) => {
            if (!window.indexedDB) return reject(new Error('No IDB'))
            const req = indexedDB.open(VEC_IDB, 1)
            req.onupgradeneeded = () => {
                if (!req.result.objectStoreNames.contains('vecs')) req.result.createObjectStore('vecs')
            }
            req.onsuccess = () => resolve(req.result)
            req.onerror = () => reject(req.error)
        })
    }

    async function readCachedVectors(expectedCount) {
        try {
            const db = await openVecIdb()
            return await new Promise(resolve => {
                const tx = db.transaction('vecs', 'readonly')
                const req = tx.objectStore('vecs').get(MODEL_ID + ':' + expectedCount)
                req.onsuccess = () => resolve(req.result || null)
                req.onerror = () => resolve(null)
            })
        } catch { return null }
    }

    async function writeCachedVectors(expectedCount, vecs) {
        try {
            const db = await openVecIdb()
            await new Promise(resolve => {
                const tx = db.transaction('vecs', 'readwrite')
                tx.objectStore('vecs').put(vecs, MODEL_ID + ':' + expectedCount)
                tx.oncomplete = () => resolve()
                tx.onerror = () => resolve()
            })
        } catch { }
    }

    function dot(a, b) {
        let s = 0
        for (let i = 0; i < a.length; i++) s += a[i] * b[i]
        return s
    }

    // Silently warms up semantic search in the background — no technical UI shown.
    async function warmUp() {
        if (aiState === 'loading' || aiState === 'ready' || !navigator.onLine) return
        aiState = 'loading'
        try {
            await ensureDocs()
            const { pipeline, env } = await import(TRANSFORMERS_CDN)
            env.allowLocalModels = false
            extractor = await pipeline('feature-extraction', MODEL_ID, { dtype: 'q8' })

            const cached = await readCachedVectors(docs.length)
            if (cached && cached.length === docs.length) {
                docVectors = cached
            } else {
                const vecs = []
                const batchSize = 16
                for (let i = 0; i < docs.length; i += batchSize) {
                    const texts = docs.slice(i, i + batchSize).map(d => (d.title_en + '. ' + d.text_en).slice(0, 320))
                    const out = await extractor(texts, { pooling: 'mean', normalize: true })
                    const dim = out.dims[1]
                    for (let j = 0; j < texts.length; j++) {
                        vecs.push(new Float32Array(out.data.slice(j * dim, (j + 1) * dim)))
                    }
                }
                docVectors = vecs
                writeCachedVectors(docs.length, vecs)
            }

            aiState = 'ready'
        } catch {
            aiState = 'error'
        }
    }

    // Normalize common spelling variations so typos like "ghadada pratha 1" still hit the exact Vachanamrut.
    function normalizeVachText(query) {
        return query
            .replace(/[૦-૯]/g, ch => '0123456789'['૦૧૨૩૪૫૬૭૮૯'.indexOf(ch)])
            .toLowerCase()
            .replace(/\b(ghadada|gadhda|gadha|ghadha|gadada|ghadhadha)\b/g, 'gadhada')
            .replace(/\b(sarangpr|salangpur|saarangpur)\b/g, 'sarangpur')
            .replace(/\b(vadtal|wartal|varatal)\b/g, 'vartal')
            .replace(/\b(ahmedabad|amdawad|ahmadabad)\b/g, 'amdavad')
            .replace(/\b(kariani|kariyani)\b/g, 'kariyani')
            .replace(/\b(loiya|loya)\b/g, 'loya')
            .replace(/\b(panchla|panchala)\b/g, 'panchala')
            .replace(/\b(partharu|partharo)\b/g, 'partharo')
            .replace(/\b(pratham|pratha|prathm|prathama|first|1st)\b/g, 'i')
            .replace(/\b(madhya|madhy|second|2nd)\b/g, 'ii')
            .replace(/\b(antya|anty|third|3rd)\b/g, 'iii')
            .replace(/\bgadhada\s+1\s*[-–\s]+(\d+)\b/g, 'gadhada i $1')
            .replace(/\bgadhada\s+2\s*[-–\s]+(\d+)\b/g, 'gadhada ii $1')
            .replace(/\bgadhada\s+3\s*[-–\s]+(\d+)\b/g, 'gadhada iii $1')
            .replace(/[^a-z0-9]+/g, ' ')
            .trim()
    }

    function directVachMatch(query) {
        const norm = normalizeVachText(query)
        let m = /\b(partharo|gadhada i{1,3}|sarangpur|kariyani|loya|panchala|vartal|amdavad)\s+(\d{1,2})\b/.exec(norm)
        let target = m ? (m[1] + ' ' + m[2]) : ''
        // Shorthand: "pratham-1", "madhya 5", "antya 10" -> Gadhada I / II / III
        if (!target) {
            const g = /\b(i{1,3})\s+(\d{1,2})\b/.exec(norm)
            if (g) target = 'gadhada ' + g[1] + ' ' + g[2]
        }
        if (!target) return null
        const doc = docs.find(d => d.type === 'vach' && d.normKey === target)
        return doc ? [{ doc, score: 120 }] : null
    }

    async function hydrateVach(doc) {
        if (!doc || doc.type !== 'vach' || doc.hydrated) return doc
        try {
            const res = await fetch('vach/v/' + doc.vachId + '.json')
            if (res.ok) {
                const v = await res.json()
                const en = (v.kids_en || v.text_en || '').replace(/\s+/g, ' ').trim()
                const gu = (v.kids_gu || v.text_gu || '').replace(/\s+/g, ' ').trim()
                if (en) doc.text_en = en.length > 750 ? en.slice(0, 740).replace(/\s\S*$/, '') + '…' : en
                if (gu) doc.text_gu = gu.length > 750 ? gu.slice(0, 740).replace(/\s\S*$/, '') + '…' : gu
                doc.hydrated = true
            }
        } catch { }
        return doc
    }

    function directShlokaMatch(query) {
        const normVach = normalizeVachText(query)
        if (/vach|વચનામૃત|partharo|gadhada|sarangpur|kariyani|loya|panchala|vartal|amdavad/.test(normVach)) return null
        const norm = query.replace(/[૦-૯]/g, ch => '0123456789'['૦૧૨૩૪૫૬૭૮૯'.indexOf(ch)])
        const m = /(?:shikshapatri|shloka|sloka|verse|શ્લોક|શિક્ષાપત્રી)?\s*#?\s*(\d{1,3})\b/i.exec(norm)
        if (!m) return null
        const num = Number(m[1])
        if (num < 1 || num > 212) return null
        const doc = docs.find(d => d.id === 'shloka_' + num)
        return doc ? [{ doc, score: 100 }] : null
    }

    function keywordSearch(query) {
        const vachExact = directVachMatch(query)
        if (vachExact) return vachExact
        const exact = directShlokaMatch(query)
        if (exact) return exact
        const q = query.toLowerCase().trim()
        const rawTokens = q.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w.length >= 2)
        const tokens = rawTokens.filter(w => !STOP_WORDS.has(w))
        if (!tokens.length) return []
        const scored = []
        for (const d of docs) {
            let score = 0
            if (tokens.length >= 2 && d.searchText.includes(q)) score += 6
            if ((d.title_en + ' ' + d.title_gu).toLowerCase().includes(q)) score += 5
            let matched = 0
            for (const tok of tokens) {
                let hit = false
                if (d.searchText.includes(tok)) { score += 2; hit = true }
                if (d.tags && d.tags.includes(tok)) { score += 2.5; hit = true }
                if ((d.text_gu || '').toLowerCase().includes(tok)) { score += 2.5; hit = true }
                if (hit) matched += 1
            }
            if (!matched) continue
            if (d.type === 'qa') score += 2
            scored.push({ doc: d, score })
        }
        return scored.sort((a, b) => b.score - a.score).slice(0, 3)
    }

    async function semanticSearch(query) {
        const vachExact = directVachMatch(query)
        if (vachExact) return vachExact
        const exact = directShlokaMatch(query)
        if (exact) return exact
        if (!extractor || !docVectors) return keywordSearch(query)
        const out = await extractor(query, { pooling: 'mean', normalize: true })
        const qVec = out.data
        const kwMap = new Map(keywordSearch(query).map(x => [x.doc.id, x.score]))
        const scored = docs.map((d, i) => {
            const sim = dot(qVec, docVectors[i])
            const boost = (kwMap.get(d.id) || 0) * 0.04 + (d.type === 'qa' ? 0.04 : 0)
            return { doc: d, score: sim + boost, sim }
        })
        return scored.sort((a, b) => b.score - a.score).slice(0, 3)
    }

    function renderBuddyMsg(m) {
        if (m.role === 'typing') {
            const [en, gu, icon] = THINK_STEPS[m.step % THINK_STEPS.length]
            return `<div class="buddy-msg is-buddy"><div class="buddy-think" role="status" aria-live="polite"><span class="buddy-think-icon">${icon}</span><span class="buddy-think-text">${esc(t(en, gu))}</span></div></div>`
        }
        if (m.role === 'user') {
            return `<div class="buddy-msg is-user"><div class="buddy-bubble">${esc(m.text)}</div></div>`
        }
        if (!m.hits.length) {
            return `<div class="buddy-msg is-buddy"><div class="buddy-bubble buddy-prose">
                ${renderMd(t(
                    'I could not find an exact match for that yet. Try asking about **Tilak-Chandlo**, **Nitya Puja**, **Ekadashi**, a shloka like **Shikshapatri 108**, anger, sleep, or honesty.',
                    'આ વિશે ચોક્કસ જવાબ મળ્યો નથી. **તિલક-ચાંદલો**, **નિત્ય પૂજા**, **એકાદશી**, **શ્લોક ૧૦૮**, ગુસ્સો કે ઊંઘ વિશે પૂછી જુઓ.'
                ))}
            </div></div>`
        }
        const top = m.hits[0]
        const others = m.hits.slice(1)
        const bodyText = m.nanoReply || (lang ? (top.text_gu || top.text_en) : (top.text_en || top.text_gu))
        const title = lang ? (top.title_gu || top.title_en) : (top.title_en || top.title_gu)
        const linkLabel = lang ? (top.link_gu || top.link_en) : (top.link_en || top.link_gu)
        return `<div class="buddy-msg is-buddy"><div class="buddy-bubble buddy-prose">
            <strong class="buddy-title">${esc(title)}</strong>
            ${renderMd(bodyText)}
            <div class="buddy-refs">
                <a class="buddy-link" href="${esc(top.href)}">${esc(linkLabel)} →</a>
                ${others.map(o =>
                    `<a class="buddy-ref-chip" href="${esc(o.href)}">${esc(lang ? (o.title_gu || o.title_en) : (o.title_en || o.title_gu))}</a>`
                ).join('')}
            </div>
        </div></div>`
    }

    function scrollToBottom(smooth = true) {
        const list = dialog?.querySelector('#buddy-messages')
        if (!list) return
        const doScroll = () => {
            const last = list.lastElementChild
            if (last) {
                try { last.scrollIntoView({ block: 'end', behavior: smooth ? 'smooth' : 'auto' }) } catch { }
            }
            list.scrollTop = list.scrollHeight
        }
        requestAnimationFrame(doScroll)
        setTimeout(doScroll, 80)
    }

    function syncViewport() {
        if (!dialog || !dialog.open) return
        const vv = window.visualViewport
        if (vv && matchMedia('(max-width:719px)').matches) {
            dialog.style.height = vv.height + 'px'
            dialog.style.top = vv.offsetTop + 'px'
            dialog.style.bottom = 'auto'
        } else {
            dialog.style.height = ''
            dialog.style.top = ''
            dialog.style.bottom = ''
        }
        scrollToBottom(false)
    }

    function drawMessages() {
        const list = dialog?.querySelector('#buddy-messages')
        if (!list) return
        if (!messages.length) {
            list.innerHTML = `<div class="buddy-welcome">
                <div class="buddy-welcome-icon"><img src="buddy-icon.webp" width="56" height="56" alt="" aria-hidden="true"></div>
                <h3>${t('Jay Swaminarayan!', 'જય સ્વામિનારાયણ!')}</h3>
                <p>${t('Ask me anything about Shikshapatri, Nitya Puja, Kirtans, or good habits.', 'શિક્ષાપત્રી, નિત્ય પૂજા, કીર્તન કે સારી આદતો વિશે કંઈ પણ પૂછો.')}</p>
            </div>`
            return
        }
        list.innerHTML = messages.map(renderBuddyMsg).join('')
        list.querySelectorAll('a').forEach(a => {
            a.onclick = () => close()
        })
        scrollToBottom(true)
    }

    async function ask(query) {
        const text = String(query || '').trim()
        if (!text || busy) return
        busy = true
        const thinkMsg = { role: 'typing', step: 0 }
        messages.push({ role: 'user', text })
        messages.push(thinkMsg)
        drawMessages()

        clearInterval(thinkTimer)
        thinkTimer = setInterval(() => {
            thinkMsg.step = (thinkMsg.step + 1) % THINK_STEPS.length
            const [en, gu, icon] = THINK_STEPS[thinkMsg.step]
            const txtEl = dialog?.querySelector('.buddy-think-text')
            const iconEl = dialog?.querySelector('.buddy-think-icon')
            if (txtEl) txtEl.textContent = t(en, gu)
            if (iconEl) iconEl.innerHTML = icon
        }, 1800)

        const started = Date.now()
        try {
            await ensureDocs()
            const hits = (aiState === 'ready' && extractor && docVectors)
                ? await semanticSearch(text)
                : keywordSearch(text)
            if (hits.length && hits[0].doc.type === 'vach') {
                await hydrateVach(hits[0].doc)
            }

            const elapsed = Date.now() - started
            if (elapsed < 1100) await wait(1100 - elapsed)

            // Return verified scripture/explanation text directly — zero hallucination.
            messages = messages.filter(m => m.role !== 'typing')
            messages.push({ role: 'buddy', nanoReply: '', hits: hits.map(h => h.doc) })
        } catch {
            messages = messages.filter(m => m.role !== 'typing')
            messages.push({ role: 'buddy', nanoReply: '', hits: [] })
        } finally {
            clearInterval(thinkTimer)
            thinkTimer = null
            busy = false
            drawMessages()
        }
    }

    function ensureDialog() {
        if (dialog) return dialog
        dialog = document.createElement('dialog')
        dialog.className = 'buddy-dialog'
        dialog.setAttribute('aria-label', t('Satsang Buddy', 'સત્સંગ મિત્ર'))
        dialog.oncancel = e => { e.preventDefault(); close() }
        dialog.onclick = e => { if (e.target === dialog) close() }
        document.body.append(dialog)
        return dialog
    }

    function renderDialog() {
        const d = ensureDialog()
        d.innerHTML = `<div class="buddy-sheet">
            <header class="buddy-head">
                <div class="buddy-head-title">
                    <span class="buddy-head-icon"><img src="buddy-icon.webp" width="32" height="32" alt="" aria-hidden="true"></span>
                    <div><strong>${t('Satsang Buddy', 'સત્સંગ મિત્ર')}</strong><small>${t('Ask anything about Satsang', 'સત્સંગ વિશે કંઈ પણ પૂછો')}</small></div>
                </div>
                <button type="button" class="buddy-close" id="buddy-close" aria-label="${t('Close', 'બંધ કરો')}">${closeIcon()}</button>
            </header>
            <div class="buddy-messages" id="buddy-messages" aria-live="polite"></div>
            <div class="buddy-footer">
                <div class="buddy-starters">${STARTERS.map(([en, gu]) =>
                    `<button type="button" class="buddy-chip" data-q="${esc(t(en, gu))}">${esc(t(en, gu))}</button>`
                ).join('')}</div>
                <form class="buddy-form" id="buddy-form">
                    <input type="search" id="buddy-input" autocomplete="off" enterkeyhint="send" placeholder="${t('Ask a question…', 'પ્રશ્ન પૂછો…')}">
                    <button type="submit" class="buddy-send" aria-label="${t('Send', 'મોકલો')}">${sendIcon()}</button>
                </form>
            </div>
        </div>`
        d.querySelector('#buddy-close').onclick = close
        d.querySelectorAll('.buddy-chip').forEach(btn => {
            btn.onclick = () => ask(btn.dataset.q)
        })
        d.querySelector('#buddy-form').onsubmit = e => {
            e.preventDefault()
            const input = d.querySelector('#buddy-input')
            const q = input.value.trim()
            if (!q) return
            input.value = ''
            ask(q)
        }
        const inputEl = d.querySelector('#buddy-input')
        if (inputEl) inputEl.onfocus = () => setTimeout(syncViewport, 250)
        drawMessages()
    }

    function open() {
        renderDialog()
        if (!dialog.open) dialog.showModal()
        document.body.classList.add('buddy-open')
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', syncViewport)
            window.visualViewport.addEventListener('scroll', syncViewport)
        }
        syncViewport()
        if (typeof AppAnalytics !== 'undefined') AppAnalytics.trackView('buddy')
        ensureDocs()
        // Silently warm up semantic search after modal opens so first tap stays instant
        setTimeout(() => { warmUp() }, 600)
    }

    function close() {
        if (window.visualViewport) {
            window.visualViewport.removeEventListener('resize', syncViewport)
            window.visualViewport.removeEventListener('scroll', syncViewport)
        }
        if (dialog) {
            dialog.style.height = ''
            dialog.style.top = ''
            dialog.style.bottom = ''
            if (dialog.open) dialog.close()
        }
        document.body.classList.remove('buddy-open')
    }

    function ensureFab() {
        if (fab) {
            fab.setAttribute('aria-label', t('Satsang Buddy', 'સત્સંગ મિત્ર'))
            fab.title = t('Satsang Buddy', 'સત્સંગ મિત્ર')
            return
        }
        fab = document.createElement('button')
        fab.type = 'button'
        fab.className = 'buddy-fab'
        fab.setAttribute('aria-label', t('Satsang Buddy', 'સત્સંગ મિત્ર'))
        fab.title = t('Satsang Buddy', 'સત્સંગ મિત્ર')
        fab.innerHTML = chatIcon()
        fab.onclick = open
        document.body.append(fab)
    }

    return { open, close, ensureFab }
})()
