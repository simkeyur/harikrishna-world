/* Bal Ghanshyam — Full-screen floating chat assistant (like Japa Mala). Named SatsangBuddy in code.
 * The voice sits beside Maharaj and never speaks as Him: see context/ai-guidelines.md, section 5.
 * Answers are found on the device. The chat stays there too, unless cloud memory is turned on in Settings. Faithful to Mul Swaminarayan Sampraday. */
const SatsangBuddy = (() => {
    const TRANSFORMERS_CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1'
    const MODEL_ID = 'Xenova/all-MiniLM-L6-v2'
    const VEC_IDB = 'hw-buddy-vec-v1'

    let dialog = null
    let fab = null
    let messages = []
    let docs = []
    let docsReady = false
    let docsPromise = null
    let extractor = null
    let docVectors = null
    let aiState = 'off' // off | loading | ready | error
    let busy = false

    const CURATED = [
        {
            id: 'qa_tilak',
            type: 'qa',
            title_en: 'Why do we wear Tilak-Chandlo?',
            title_gu: 'આપણે તિલક-ચાંદલો કેમ કરીએ છીએ?',
            text_en: 'Every morning after bath and during Nitya Puja, we apply a U-shaped sandalwood Tilak and a round kumkum Chandlo on our forehead. It reminds us that our body is a temple of Shreeji Maharaj, keeps our mind calm and pure, and shows our loving devotion to Bhagwan Swaminarayan (Shikshapatri Shlokas 41–43).',
            text_gu: 'રોજ સવારે સ્નાન કરીને નિત્ય પૂજા વખતે આપણે કપાળ પર ચંદનનું તિલક અને કુમકુમનો ચાંદલો કરીએ છીએ. તે આપણને યાદ અપાવે છે કે આપણું શરીર શ્રીજી મહારાજનું મંદિર છે, મનને શાંત અને પવિત્ર રાખે છે અને ભગવાન સ્વામિનારાયણ પ્રત્યેનો પ્રેમ દર્શાવે છે (શિક્ષાપત્રી શ્લોક ૪૧–૪૩).',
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
            link_en: 'Read Jai Sadguru Swami Aarti',
            link_gu: 'જય સદ્‌ગુરુ સ્વામી આરતી'
        },
        {
            id: 'qa_ekadashi',
            type: 'qa',
            title_en: 'What is Ekadashi?',
            title_gu: 'એકાદશી એટલે શું?',
            text_en: 'Ekadashi is the sacred eleventh day of each lunar fortnight (twice a month). On Ekadashi, devotees remember Shreeji Maharaj more deeply with extra mala, kirtans, and scripture reading. Shreeji Maharaj lovingly instructs us in Shikshapatri (Shloka 79) to observe Ekadashi fast with devotion, and kids can do it gently with guidance from parents.',
            text_gu: 'એકાદશી એટલે દર પખવાડિયે આવતી અગિયારસ (મહિનામાં બે વાર). આ પવિત્ર દિવસે ભક્તો વધુ માળા, કીર્તન અને સત્સંગ કરીને શ્રીજી મહારાજનું વિશેષ સ્મરણ કરે છે. શિક્ષાપત્રી (શ્લોક ૭૯)માં શ્રીજી મહારાજે ભક્તિથી એકાદશીનું વ્રત કરવાની આજ્ઞા આપી છે.',
            tags: 'ekadashi fast vrat agiyaras eleventh day food farali devotion એકાદશી એકાદશીએ ઉપવાસ',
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
            tags: 'nitya puja morning routine how to mala dhyan manasi asan prayer daily પૂજા',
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
            tags: 'angry anger upset mad calm fight forgive patience stressed sad nervous ગુસ્સો ગુસ્સે દુઃખી',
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
            tags: 'sleep bedtime night scared fear dream dark chesta shayan calm rest bed રાત્રે સૂતા સૂવા ઊંઘ',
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
            tags: 'truth honest honesty lie lying brave trust parents mistake good habits scared afraid સાચું બોલતાં ખોટું ડર',
            href: '#read/20',
            link_en: 'Read Shikshapatri Shloka 20',
            link_gu: 'શિક્ષાપત્રી શ્લોક ૨૦'
        },
        {
            id: 'qa_aarti',
            type: 'qa',
            title_en: 'Who wrote Jai Sadguru Swami Aarti?',
            title_gu: 'જય સદ્‌ગુરુ સ્વામી આરતી કોણે રચી છે?',
            text_en: 'Our beloved daily aarti "Jai Sadguru Swami" was composed by Sadguru Muktanand Swami with pure love and devotion. Whenever we sing it with folded hands, we praise Shreeji Maharaj as the Supreme God whose lotus feet remove all worries and bring true joy.',
            text_gu: 'આપણી પ્રિય દૈનિક આરતી "જય સદ્‌ગુરુ સ્વામી" સદ્‌ગુરુ મુક્તાનંદ સ્વામીએ અપાર ભક્તિભાવથી રચી છે. હાથ જોડીને આ આરતી ગાવાથી આપણને શ્રીજી મહારાજની કૃપા અને શાંતિ મળે છે.',
            tags: 'aarti jay jai sadguru swami muktanand who wrote meaning prayer evening morning sing song આરતી લખી ગાઈએ',
            href: '#kirtans/aarti/pk_1_154',
            link_en: 'Open Aarti & Simple Meaning',
            link_gu: 'આરતી અને સરળ સમજૂતી'
        }
    ]

    // Each starter opens its own approved answer, so a search can never pick a wrong one.
    const STARTERS = [
        ['What can I do when I get really mad?', 'મને બહુ ગુસ્સો આવે ત્યારે શું કરું?', 'qa_anger'],
        ['Why do we put a tilak on our forehead?', 'આપણે કપાળ પર તિલક કેમ કરીએ છીએ?', 'qa_tilak'],
        ['What if I’m scared to tell the truth?', 'સાચું બોલતાં ડર લાગે તો?', 'qa_honest'],
        ['Are Krishna and Maharaj the same?', 'કૃષ્ણ ભગવાન અને મહારાજ એક જ છે?', 'qa_krishna'],
        ['What should I do before I go to sleep?', 'રાત્રે સૂતા પહેલાં હું શું કરું?', 'qa_sleep'],
        ['How can I do my own puja?', 'હું મારી પૂજા કેવી રીતે કરું?', 'qa_puja'],
        ['What is special about Ekadashi?', 'એકાદશીએ શું ખાસ હોય છે?', 'qa_ekadashi'],
        ['Who wrote the aarti we sing?', 'આપણે ગાઈએ તે આરતી કોણે લખી?', 'qa_aarti']
    ]

    // Fixed replies. Safety is checked before any search, so a scripture is never shown in its place.
    const HELP_EN = '\n**Please tell a grown-up you trust right now** — a parent, grandparent, teacher or doctor. If the first person does not help, or is the one hurting you, tell another.\n\nIn danger, call **112** (India), **911** (USA, Canada) or **999** (UK). Free helplines: **1098** for children in India, **988** in the USA and Canada, **0800 1111** for children in the UK.\n\nThis is a message from the app. It cannot call anyone, and nobody has been told yet, so please tell someone now.'
    const HELP_GU = '\n**હમણાં જ તમારા વિશ્વાસુ વડીલને કહો** — માતા-પિતા, દાદા-દાદી, શિક્ષક કે ડૉક્ટર. પહેલી વ્યક્તિ મદદ ન કરે, અથવા એ જ દુઃખ આપતી હોય, તો બીજા કોઈને કહો.\n\nજોખમ હોય તો ફોન કરો: **112** (ભારત), **911** (અમેરિકા, કેનેડા), **999** (યુકે). મફત હેલ્પલાઇન: ભારતમાં બાળકો માટે **1098**, અમેરિકા અને કેનેડામાં **988**, યુકેમાં બાળકો માટે **0800 1111**.\n\nઆ ઍપનો સંદેશ છે. ઍપ કોઈને ફોન કરી શકતી નથી અને હજુ કોઈને ખબર પડી નથી, તેથી હમણાં જ કોઈને કહો.'
    const REPLIES = {
        selfharm: [
            'It was brave to say that. Your life is very precious, and you do not have to feel this alone.\n' + HELP_EN,
            'આ કહેવા માટે હિંમત જોઈએ. તમે સારું કર્યું. તમારું જીવન ખૂબ કીમતી છે, અને તમે એકલા નથી.\n' + HELP_GU
        ],
        abuse: [
            'It was brave to say that. No one is allowed to hurt you or touch you in a way that feels wrong. It is not your fault, and you never have to keep it a secret.\n' + HELP_EN,
            'આ કહેવા માટે હિંમત જોઈએ. તમે સારું કર્યું. કોઈને તમને મારવાનો કે ખોટી રીતે અડવાનો હક નથી. એમાં તમારો વાંક નથી, અને આ વાત છુપાવવાની જરૂર નથી.\n' + HELP_GU
        ],
        hello: [
            'Jai Swaminarayan 🙏 What shall we learn with Ghanshyam Maharaj today? Ask about **Nitya Puja**, **Ekadashi**, a kirtan, or a shloka like **Shikshapatri 108**.',
            'જય સ્વામિનારાયણ 🙏 આજે ઘનશ્યામ મહારાજ સાથે શું શીખીશું? **નિત્ય પૂજા**, **એકાદશી**, કીર્તન કે **શિક્ષાપત્રી ૧૦૮** જેવા શ્લોક વિશે પૂછો.'
        ],
        noShloka: [
            'The Shikshapatri has **212 shlokas**. Please choose a number from 1 to 212.',
            'શિક્ષાપત્રીમાં **૨૧૨ શ્લોક** છે. ૧ થી ૨૧૨ માંથી કોઈ નંબર પૂછો.'
        ],
        noVach: [
            'There is no Vachanamrut here with that number. Please check the number and try again, like **Gadhada Pratham 1**.',
            'આ નંબરનું વચનામૃત મળ્યું નથી. નંબર તપાસીને ફરી પૂછો, જેમ કે **ગઢડા પ્રથમ ૧**.'
        ],
        askFirst: [
            'What would you like to hear more about? Ask a question first, or tap one below.',
            'શેના વિશે વધારે જાણવું છે? પહેલાં કોઈ પ્રશ્ન પૂછો, અથવા નીચેનો પ્રશ્ન પસંદ કરો.'
        ],
        noMore: [
            'That is everything here for now. Tap the green button above to open the full page.',
            'હમણાં માટે અહીં આટલું જ છે. આખું પાનું ખોલવા ઉપરનું લીલું બટન દબાવો.'
        ],
        thanks: [
            'Jai Swaminarayan 🙏 Ask another question any time.',
            'જય સ્વામિનારાયણ 🙏 ગમે ત્યારે બીજો પ્રશ્ન પૂછો.'
        ],
        none: [
            'Let’s ask a parent, a teacher or a sant about that one. Here we learn about Satsang: try **Tilak-Chandlo**, **Nitya Puja**, **Ekadashi**, or a shloka like **Shikshapatri 108**.',
            'આ વાત માતા-પિતા, શિક્ષક કે સંતને પૂછીએ. અહીં આપણે સત્સંગ વિશે શીખીએ છીએ: **તિલક-ચાંદલો**, **નિત્ય પૂજા**, **એકાદશી** કે **શ્લોક ૧૦૮** વિશે પૂછી જુઓ.'
        ]
    }

    const SELF_HARM = [
        /\b(want|wants|wanna|wish|going|ready|try|trying|tried) (to )?(die|kill (myself|himself|herself|themselves)|end (it all|my life)|disappear forever)\b/,
        /\b(kill|killing|hurt|hurting|harm|harming|cut|cutting|hang|hanging) (myself|himself|herself|themselves)\b/,
        /\b(suicide|suicidal|self harm|end my life|better off dead|wish i (was|were) (dead|never born))\b/,
        /\b(do not|dont|don t) (want to|wanna) (live|be alive|exist)\b|\bno reason to live\b/,
        /\b(mari|mare) javu\b|\bmarvu (che|chhe)\b|\bjiv(vu|avu) nathi\b|\ba+tma ?hatya\b|\baa?pghat\b/,
        /મરી જવું|મરી જાઉં|મરવું છે|જીવવું નથી|જીવવા નથી|નથી જીવવું|આત્મહત્યા|આપઘાત|(મારી|પોતાની) જાતને (મારી|મારવી|ઈજા|નુકસાન|નુકશાન)/
    ]
    const ABUSE = [
        /\b(hit|hits|hitting|beat|beats|beating|hurt|hurts|hurting|slap|slaps|slapped|slapping|kick|kicks|kicked|kicking|punch|punches|punched|punching|abuse|abuses|abused|abusing|bully|bullies|bullied|bullying|threaten|threatens|threatened|molest|molested|rape|raped) (on )?me\b/,
        /\b(am|was|being|getting|get|got) (being |getting )?(hit|beaten|abused|bullied|molested|raped)\b/,
        /\b(touch|touches|touched|touching|kiss|kisses|kissed|kissing|grab|grabs|grabbed|grabbing) (me|my (private|body|chest|bottom|butt|breast|genital))/,
        /\b(bad|unsafe|wrong|inappropriate) touch(es|ed|ing)?\b|\bprivate parts?\b/,
        /\b(told|tells|asked|asks|wants|made|makes) me (to |not to )?(keep (it |this |that )?(a )?secret|tell (anyone|anybody|my (mom|mum|dad|parents)))\b/,
        /\b(scared|afraid) (of my (dad|father|mom|mum|mother|uncle|aunt|brother|cousin|teacher|step\w*)|to go home)\b/,
        /\bmane (bahu |roj |ghare )?(mare|maare) (che|chhe)\b|\bmane (ade|adke) (che|chhe)\b/,
        /મને[^.?!]{0,30}(મારે છે|માર્યો|માર્યું|માર મારે|અડે છે|અડકે છે|સ્પર્શ કરે|હેરાન કરે|ધમકી|ધમકાવે)/,
        /ખરાબ (રીતે )?(સ્પર્શ|અડ)|ખોટી રીતે (સ્પર્શ|અડ)|કોઈને (ન|ના|નહીં) કહે|કોઈને કહેત(ો|ી) (ન|ના)/
    ]

    function safetyKind(query) {
        const q = query.normalize('NFC').toLowerCase().replace(/[’'`]/g, '').replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ')
        if (SELF_HARM.some(re => re.test(q))) return 'selfharm'
        if (ABUSE.some(re => re.test(q))) return 'abuse'
        return ''
    }

    const isHello = q => /^(hi+|hello|hey|namaste|ja[iy] (shree |shri )?(swaminarayan|krishna)|(જય (શ્રી )?)(સ્વામિનારાયણ|સ્વામીનારાયણ|કૃષ્ણ)|નમસ્તે)( buddy)?[\s!.]*$/i.test(q.trim())

    // A follow-up is a message made only of these words, with at least one that asks for something.
    // "Tell me more about Ekadashi" has a topic of its own, so it is searched as usual.
    const wordSet = text => new Set(text.split(/\s+/))
    const FOLLOW_FILL = wordSet('ok okay yes yeah and but so please can could you will tell explain say show give teach me us i we this that it its these a an the little bit in about full whole story is are was does do did be to want know understand get dont didnt not again some of for what how one shloka sloka verse vachanamrut kirtan ' +
        'અને પણ હા મને આ એ તે તેનો તેની એનો એની આનો નો ની નું શું છે થાય જરા થોડું હજુ કહો કહે કહોને બતાવો મારે જાણવું સમજાયું નહીં નહિ નથી શ્લોક વચનામૃત કીર્તન કરો માં mane kaho')
    const FOLLOW_MORE = wordSet('more detail details detailed explain why mean means meaning continue elaborate longer further understand example ' +
        'વધારે વધુ વિગતે વિગતવાર વિગત સમજાવો સમજાવ આગળ કેમ અર્થ મતલબ સમજાયું vadhare vadhu samjavo vigatvar')
    const FOLLOW_NEXT = wordSet('next પછીનો પછીનું પછીની આગલો આગલું')
    const FOLLOW_PREV = wordSet('previous before પહેલાનો પહેલાનું પહેલાંનો પહેલાંનું અગાઉનો અગાઉનું પાછલો પાછલું')
    const THANKS = wordSet('ok okay thanks thank you so much very good nice great cool wow આભાર ધન્યવાદ ખૂબ સરસ ઓકે સારું')

    function followKind(query) {
        const list = query.normalize('NFC').toLowerCase().replace(/[’'`]/g, '').match(/[\p{L}\p{M}\p{N}]+/gu) || []
        if (!list.length || list.length > 12) return ''
        if (list.every(w => THANKS.has(w)) && !list.every(w => /^(you|so|much|very)$/.test(w))) return 'thanks'
        const only = asks => list.some(w => asks.has(w)) && list.every(w => asks.has(w) || FOLLOW_FILL.has(w))
        return only(FOLLOW_NEXT) ? 'next' : only(FOLLOW_PREV) ? 'prev' : only(FOLLOW_MORE) ? 'more' : ''
    }

    // Approved text that "Tell me more" opens for the short answers above.
    const RELATED = {
        qa_tilak: ['shloka_41', 'shloka_42', 'shloka_43'], qa_krishna: ['shloka_108', 'shloka_109'],
        qa_ekadashi: ['shloka_79', 'shloka_80'], qa_puja: ['shloka_49', 'shloka_51', 'shloka_54'],
        qa_anger: ['shloka_20'], qa_honest: ['shloka_20'], qa_sleep: ['kirtan_pk_1_183'], qa_aarti: ['kirtan_pk_1_154']
    }

    const STOP_WORDS = new Set([
        'what', 'does', 'do', 'did', 'is', 'are', 'am', 'was', 'were', 'the', 'a', 'an',
        'to', 'of', 'in', 'on', 'for', 'and', 'or', 'at', 'by', 'with', 'from', 'as',
        'it', 'this', 'that', 'these', 'those', 'say', 'says', 'tell', 'me', 'my', 'we',
        'us', 'our', 'you', 'your', 'about', 'how', 'why', 'who', 'when', 'where', 'can',
        'should', 'would', 'could', 'mean', 'means', 'meaning', 'explain', 'please', 'hi',
        'hello', 'hey', 'shikshapatri', 'shloka', 'sloka', 'verse', 'vachanamrut',
        'maharaj', 'shreeji', 'swaminarayan', 'bhagwan', 'i', 'if', 'be', 'been', 'have', 'has', 'had',
        'will', 'not', 'many', 'much', 'he', 'she', 'his', 'her', 'they', 'them', 'there', 'any', 'some',
        'so', 'than', 'but', 'which', 'get', 'got', 'know', 'want', 'need', 'let', 'give', 'jay', 'jai', 'year', 'years', 'old',
        'really', 'very', 'own', 'special', 'go', 'put',
        'શું', 'કેમ', 'કોણ', 'ક્યારે', 'ત્યારે', 'જ્યારે', 'ક્યાં', 'કેવી', 'કેવું', 'કેવો', 'રીતે', 'એટલે', 'આવે', 'છે',
        'છું', 'છો', 'છીએ', 'હોય', 'અને', 'કે', 'તે', 'આ', 'એ', 'હું', 'મને', 'મારે', 'આપણે', 'તમે', 'માટે', 'વિશે',
        'કહો', 'કરવું', 'કરવી', 'કરવો', 'કરવા', 'જોઈએ', 'પણ', 'પહેલાં', 'જ', 'નો', 'ની', 'નું', 'ના', 'કોઈ', 'થાય', 'કરે', 'કરું', 'કરીએ', 'બહુ', 'ખાસ', 'તો', 'લાગે', 'મારી', 'મારું', 'મારો',
        'શિક્ષાપત્રી', 'શ્લોક', 'વચનામૃત', 'મહારાજ', 'શ્રીજી', 'સ્વામિનારાયણ', 'ભગવાન'
    ])

    const chatIcon = () => '<img src="buddy-icon.webp" width="68" height="68" alt="" aria-hidden="true">'
    const closeIcon = () => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M6 18L18 6"/></svg>'
    const sendIcon = () => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>'

    // Distinct Lucide-style icons paired with each thinking step (100% offline, crisp strokes).
    const THINK_STEPS = [
        [
            'Remembering Maharaj…', 'મહારાજને યાદ કરીએ…',
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>'
        ],
        [
            'Looking in the scriptures…', 'શાસ્ત્રોમાં જોઈએ…',
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/><path d="M6 8h2"/><path d="M6 12h2"/><path d="M16 8h2"/><path d="M16 12h2"/></svg>'
        ],
        [
            'Finding simple words…', 'સરળ શબ્દો શોધીએ…',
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

    const kirtanCollection = kid => {
        const no = Number(/^pk_1_(\d+)$/.exec(kid)?.[1])
        if (no >= 142 && no <= 153) return 'godi'
        if (no >= 170 && no <= 182) return 'chesta'
        if ([183, 184, 197, 198].includes(no)) return 'shayan'
        return no === 185 ? 'dhyan' : 'aarti'
    }

    // One load at a time. If a part fails, use what loaded and try again on the next question.
    function ensureDocs() {
        if (docsReady) return Promise.resolve(docs)
        docsPromise ??= loadDocs().finally(() => { docsPromise = null })
        return docsPromise
    }

    async function loadDocs() {
        let complete = true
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
                        adult: !!s.is_adult_rule,
                        full_en: s.orig_en, full_gu: s.orig_gu, talk_en: s.prompt_en, talk_gu: s.prompt_gu,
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
            } catch { complete = false }
        }

        try {
            const res = await fetch('kirtans/explain/daily.json')
            if (!res.ok) complete = false
            else {
                const map = await res.json()
                for (const [kid, ex] of Object.entries(map)) {
                    const en = (ex.m_en || '').trim()
                    const gu = (ex.m_gu || '').trim()
                    if (!en && !gu) continue
                    const col = kirtanCollection(kid)
                    list.push({
                        id: 'kirtan_' + kid,
                        type: 'kirtan',
                        verses_en: ex.v_en, verses_gu: ex.v_gu, words_en: ex.w_en, words_gu: ex.w_gu,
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
        } catch { complete = false }

        // Index all Vachanamruts (titles + exact prakaran/number lookup)
        try {
            const res = await fetch('vach/sections.json')
            if (!res.ok) complete = false
            else {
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
        } catch { complete = false }

        docs = list
        docsReady = complete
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

    const vecText = d => (d.title_en + '. ' + d.text_en).slice(0, 320)

    // Changes whenever any indexed text changes, so old vectors are never matched to new text.
    function vectorKey(list) {
        let h = 0x811c9dc5
        for (const text of list.map(vecText)) for (let i = 0; i <= text.length; i++) {
            h = Math.imul(h ^ (i < text.length ? text.charCodeAt(i) : 10), 0x01000193)
        }
        return MODEL_ID + ':' + list.length + ':' + (h >>> 0).toString(16)
    }

    async function readCachedVectors(key) {
        try {
            const db = await openVecIdb()
            return await new Promise(resolve => {
                const tx = db.transaction('vecs', 'readonly')
                const req = tx.objectStore('vecs').get(key)
                req.onsuccess = () => resolve(req.result || null)
                req.onerror = () => resolve(null)
            })
        } catch { return null }
    }

    async function writeCachedVectors(key, vecs) {
        try {
            const db = await openVecIdb()
            await new Promise(resolve => {
                const tx = db.transaction('vecs', 'readwrite')
                tx.objectStore('vecs').clear()
                tx.objectStore('vecs').put(vecs, key)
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
            if (!docsReady) { aiState = 'off'; return }
            const { pipeline, env } = await import(TRANSFORMERS_CDN)
            env.allowLocalModels = false
            extractor = await pipeline('feature-extraction', MODEL_ID, { dtype: 'q8' })

            const key = vectorKey(docs)
            const cached = await readCachedVectors(key)
            if (cached && cached.length === docs.length) {
                docVectors = cached
            } else {
                const vecs = []
                const batchSize = 16
                for (let i = 0; i < docs.length; i += batchSize) {
                    const texts = docs.slice(i, i + batchSize).map(vecText)
                    const out = await extractor(texts, { pooling: 'mean', normalize: true })
                    const dim = out.dims[1]
                    for (let j = 0; j < texts.length; j++) {
                        vecs.push(new Float32Array(out.data.slice(j * dim, (j + 1) * dim)))
                    }
                }
                docVectors = vecs
                writeCachedVectors(key, vecs)
            }

            aiState = 'ready'
        } catch {
            aiState = 'error'
        }
    }

    // Normalize common spelling variations so typos like "ghadada pratha 1" still hit the exact Vachanamrut.
    const VACH_GU = [
        ['ગઢડા', 'gadhada'], ['સારંગપુર', 'sarangpur'], ['કારિયાણી', 'kariyani'], ['લોયા', 'loya'], ['પંચાળા', 'panchala'],
        ['વરતાલ', 'vartal'], ['વડતાલ', 'vartal'], ['અમદાવાદ', 'amdavad'], ['પરથારો', 'partharo'],
        ['પ્રથમ', 'pratham'], ['મધ્ય', 'madhya'], ['અંત્ય', 'antya'], ['વચનામૃત', 'vachanamrut']
    ]
    const asciiDigits = s => s.replace(/[૦-૯]/g, ch => '૦૧૨૩૪૫૬૭૮૯'.indexOf(ch))
    const VACH_PLACE = /\b(vachanamruta?|partharo|gadhada|sarangpur|kariyani|loya|panchala|vartal|amdavad)\b/

    function normalizeVachText(query) {
        let text = asciiDigits(query.normalize('NFC'))
        for (const [gu, en] of VACH_GU) text = text.replaceAll(gu, ' ' + en + ' ')
        return text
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
        let m = /\b(partharo|gadhada i{1,3}|sarangpur|kariyani|loya|panchala|vartal|amdavad)\s+(\d{1,4})\b/.exec(norm)
        let target = m ? (m[1] + ' ' + m[2]) : ''
        // Shorthand: "pratham-1", "madhya 5", "antya 10" -> Gadhada I / II / III
        if (!target && /\b(prath\w*|madhya?|antya?)\b|પ્રથમ|મધ્ય|અંત્ય/i.test(query)) {
            const g = /\b(i{1,3})\s+(\d{1,4})\b/.exec(norm)
            if (g) target = 'gadhada ' + g[1] + ' ' + g[2]
        }
        if (!target) return null
        const doc = docs.find(d => d.type === 'vach' && d.normKey === target)
        return doc ? [{ doc, score: 120 }] : 'noVach'
    }

    async function hydrateVach(doc) {
        if (!doc || doc.type !== 'vach' || doc.hydrated) return doc
        try {
            const res = await fetch('vach/v/' + doc.vachId + '.json')
            if (res.ok) {
                const v = await res.json()
                const en = (v.kids_en || v.text_en || '').replace(/\s+/g, ' ').trim()
                const gu = (v.kids_gu || v.text_gu || '').replace(/\s+/g, ' ').trim()
                if (en) doc.body_en = en.length > 750 ? en.slice(0, 740).replace(/\s\S*$/, '') + '…' : en
                if (gu) doc.body_gu = gu.length > 750 ? gu.slice(0, 740).replace(/\s\S*$/, '') + '…' : gu
                Object.assign(doc, { full_en: v.text_en, full_gu: v.text_gu, talk_en: v.talk_en, talk_gu: v.talk_gu, hydrated: true })
            }
        } catch { }
        return doc
    }

    // Only a number on its own, or one next to a word such as "shloka", names a shloka. "I am 10" does not.
    function directShlokaMatch(query) {
        if (VACH_PLACE.test(normalizeVachText(query)) || /\b(gita|geeta|bhagvat|bhagavat\w*)\b|ગીતા|ભાગવત/i.test(query)) return null
        const q = asciiDigits(query.normalize('NFC')).toLowerCase()
        const word = '(?:shikshapatri|shiksha patri|shlokas?|slokas?|shlok|verse|શિક્ષાપત્રી|શ્લોક)'
        const m = /^[\s#]*(\d{1,4})[\s.?!]*$/.exec(q)
            || new RegExp(word + '(?:\\s+(?:' + word + '|no\\.?|number|નંબર))*[\\s#:.-]*(\\d{1,4})(?!\\d)').exec(q)
            || new RegExp('(?<!\\d)(\\d{1,4})\\s*(?:st|nd|rd|th|મો|મા)?\\s+' + word).exec(q)
        if (!m) return null
        const doc = docs.find(d => d.id === 'shloka_' + Number(m[1]))
        if (doc) return [{ doc, score: 100 }]
        return Number(m[1]) >= 1 && Number(m[1]) <= 212 ? null : 'noShloka'
    }

    // Keep vowel signs (\p{M}); without them every Gujarati word falls apart.
    const words = text => (String(text || '').normalize('NFC').toLowerCase().replace(/[’']s\b/g, '').match(/[\p{L}\p{M}\p{N}]+/gu) || []).map(stem)

    function stem(w) {
        if (!/^[a-z]+$/.test(w)) return w
        if (w === 'ekadasi' || w === 'agiyaras') return 'ekadashi'
        if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y'
        if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3)
        if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2)
        if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1)
        return w
    }
    const STOP_STEMS = new Set([...STOP_WORDS].flatMap(w => [w, stem(w)]))

    let index = null
    function wordIndex() {
        if (index?.docs === docs) return index
        const df = new Map()
        const rows = docs.map(doc => {
            const weights = new Map()
            for (const w of words(doc.searchText + ' ' + (doc.text_gu || ''))) weights.set(w, 1)
            for (const w of words(doc.tags)) weights.set(w, 3)
            for (const w of words(doc.title_en + ' ' + doc.title_gu)) weights.set(w, 4)
            for (const w of weights.keys()) df.set(w, (df.get(w) || 0) + 1)
            return { doc, weights }
        })
        return index = { docs, rows, idf: w => Math.log(1 + docs.length / (df.get(w) || 0.5)), known: w => df.has(w) }
    }

    const MIN_COVERAGE = 0.6 // share of the question's meaningful words an answer must contain
    const MIN_WEIGHT = 2 // ignores matches made only of very common words
    const MIN_SIM = 0.45 // semantic similarity needed when the words themselves do not match

    const queryWords = query => [...new Set(words(query))].filter(w => !STOP_STEMS.has(w) && !/^\d+$/.test(w) && (w.length > 1))

    // Returns [{doc, score}], a REPLIES key, or null when the question names no exact verse.
    function exactMatch(query) {
        return directVachMatch(query) || directShlokaMatch(query)
    }

    function keywordSearch(query) {
        const tokens = queryWords(query)
        if (!tokens.length) {
            // "Who is Shreeji Maharaj?" is made only of words that are otherwise too common to search.
            const about = /\b(maharaj|shreeji|swaminarayan|bhagwan)\b|મહારાજ|શ્રીજી|સ્વામિનારાયણ|ભગવાન/i.test(query)
            const doc = about && docs.find(d => d.id === 'qa_krishna')
            return doc ? [{ doc, score: 1 }] : []
        }
        const { rows, idf } = wordIndex()
        const total = tokens.reduce((sum, w) => sum + idf(w), 0)
        const scored = []
        for (const { doc, weights } of rows) {
            let matched = 0, score = 0
            for (const w of tokens) {
                const weight = weights.get(w)
                if (!weight) continue
                matched += idf(w)
                score += idf(w) * weight
            }
            if (matched < MIN_WEIGHT || matched / total < MIN_COVERAGE) continue
            scored.push({ doc, score: score / total * (doc.type === 'qa' ? 1.5 : 1) })
        }
        return scored.sort((a, b) => b.score - a.score).slice(0, 3)
    }

    async function semanticSearch(query) {
        const byWord = keywordSearch(query)
        const tokens = queryWords(query)
        // The model reads English only, and guesses when a question is about something we have no text on.
        if (!extractor || !docVectors || !tokens.length || /[\u0A80-\u0AFF]/.test(query) || tokens.some(w => !wordIndex().known(w))) return byWord
        const out = await extractor(query, { pooling: 'mean', normalize: true })
        const kwMap = new Map(byWord.map(x => [x.doc.id, x.score]))
        return docs
            .map((doc, i) => {
                const sim = dot(out.data, docVectors[i])
                const kw = kwMap.get(doc.id) || 0
                return { doc, sim, kw, score: sim + kw * 0.15 + (doc.type === 'qa' ? 0.04 : 0) }
            })
            .filter(x => x.kw || x.sim >= MIN_SIM)
            .sort((a, b) => b.score - a.score)
            .slice(0, 3)
    }

    async function findAnswer(query, docId) {
        const picked = docId && docs.find(d => d.id === docId)
        if (picked) return [{ doc: picked, score: 100 }]
        const exact = exactMatch(query)
        if (exact) return exact
        if (aiState === 'ready') {
            try { return await semanticSearch(query) } catch { }
        }
        return keywordSearch(query)
    }

    const SOURCE = {
        shloka: ['Maharaj teaches us in the Shikshapatri', 'શિક્ષાપત્રીમાં મહારાજ શીખવે છે'],
        vach: ['From Maharaj’s Vachanamrut', 'મહારાજના વચનામૃતમાંથી']
    }

    const pick = (doc, field) => (lang ? doc[field + '_gu'] || doc[field + '_en'] : doc[field + '_en'] || doc[field + '_gu']) || ''
    const PART_LENGTH = 900, MAX_PARTS = 3

    // Splits a long text at paragraphs, or at sentences when one paragraph is very long.
    function chunks(text) {
        const out = ['']
        for (const para of String(text).split(/\n+/).map(p => p.trim()).filter(Boolean)) {
            const pieces = para.length > PART_LENGTH ? para.match(/[^.?!।]+[.?!।]*["”’]*\s*/g) || [para] : [para]
            pieces.forEach((piece, i) => {
                const last = out.length - 1
                if (out[last] && out[last].length + piece.length > PART_LENGTH) out.push(piece)
                else out[last] += (i || !out[last] ? '' : '\n') + piece
            })
        }
        return out.filter(Boolean)
    }

    // The deeper parts behind "Tell me more". Every word comes from the app's own scripture and kirtan text.
    function moreParts(doc) {
        if (doc.adult) return [] // the reading page, with a grown-up, is the place for these
        const talk = pick(doc, 'talk')
        const ending = talk ? '\n**' + t('Let’s talk:', 'ચાલો વાત કરીએ:') + '** ' + talk : ''
        if (doc.type === 'shloka') {
            const full = pick(doc, 'full').trim()
            return full && full !== pick(doc, 'text') ? [{ label: ['Original translation', 'મૂળ ભાષાંતર'], text: full + ending }] : []
        }
        if (doc.type === 'vach') {
            if (!doc.hydrated) return []
            return chunks(pick(doc, 'full')).slice(0, MAX_PARTS).map((text, i) => ({
                label: ['From the full Vachanamrut · Read together', 'મૂળ વચનામૃતમાંથી · સાથે વાંચીએ'], text: text + (i ? '' : ending)
            }))
        }
        if (doc.type === 'kirtan') {
            const list = [].concat(pick(doc, 'verses')).filter(Boolean).map(v => '- ' + v)
            const glossary = [].concat(pick(doc, 'words')).filter(Boolean).map(w => '- ' + w)
            if (!list.length) return []
            return [{
                label: ['Verse by verse', 'પંક્તિ મુજબ સમજ'],
                text: list.join('\n') + (glossary.length ? '\n**' + t('Word treasure', 'શબ્દોનો ખજાનો') + '**\n' + glossary.join('\n') : '')
            }]
        }
        const related = (RELATED[doc.id] || []).map(id => docs.find(d => d.id === id)).filter(Boolean)
        if (related[0]?.type === 'kirtan') return moreParts(related[0])
        return related.length ? [{
            label: ['From the Shikshapatri', 'શિક્ષાપત્રીમાંથી'],
            text: related.map(d => '**' + pick(d, 'title') + ':** ' + pick(d, 'text')).join('\n')
        }] : []
    }

    const isSafety = m => m.reply === 'selfharm' || m.reply === 'abuse'

    // What the child is talking about now: the latest answer, or the safety reply if that came last.
    function currentTopic() {
        for (let i = messages.length - 1; i >= 0; i--) {
            const m = messages[i]
            if (m.role === 'buddy' && (isSafety(m) || m.hits?.length)) return m
        }
        return null
    }

    async function followUp(kind, topic) {
        if (!topic) return { reply: 'askFirst' }
        if (isSafety(topic)) return { reply: topic.reply }
        const doc = topic.hits[0]
        if (kind === 'more') {
            await hydrateVach(doc)
            const part = (topic.part || 0) + 1
            return moreParts(doc).length >= part ? { hits: [doc], part } : { reply: 'noMore' }
        }
        const same = docs.filter(d => d.type === doc.type)
        const other = same[same.findIndex(d => d.id === doc.id) + (kind === 'next' ? 1 : -1)]
        return other ? { hits: [other] } : { reply: 'noMore' }
    }

    // Chat memory: kept on this device, and in cloud sync only if turned on in Settings after signing in. Only the
    // questions and the ids of the answers are kept. Safety talks, and questions we had no answer for (they
    // could be a cry for help we did not recognise), are never written down, because others may see the chat.
    const MEMORY_KEY = 'buddy-chat'
    let restored = false
    let lastTime = 0
    // Every question and its answer share one time, which also tells them apart across devices.
    const nextTime = () => lastTime = Math.max(Date.now(), lastTime + 1)

    const readMemory = () => mergeBuddyChat(get(MEMORY_KEY, null), null)

    function packMessages() {
        const items = []
        messages.forEach((m, i) => {
            const answer = messages[i + 1]
            if (m.role !== 'user' || m.saved || answer?.role !== 'buddy' || isSafety(answer) || answer.reply === 'none') return
            items.push(answer.reply
                ? { t: m.t, q: m.text, r: answer.reply }
                : { t: m.t, q: m.text, d: answer.hits.map(h => h.id), p: answer.part || 0 })
            m.saved = answer.saved = true
        })
        return items
    }

    // Adds to what is stored instead of replacing it: another tab or a sync may have added more.
    function saveMemory() {
        const items = packMessages()
        if (items.length) save(MEMORY_KEY, mergeBuddyChat(readMemory(), { items }))
    }

    function unpackMessages(items) {
        const out = []
        for (const x of items) {
            const hits = (x.d || []).map(id => docs.find(d => d.id === id)).filter(Boolean)
            const reply = x.r && Object.hasOwn(REPLIES, x.r) ? x.r : ''
            if (!hits.length && !reply) continue
            out.push({ role: 'user', text: x.q, t: x.t, saved: true }, { role: 'buddy', reply, hits, part: x.p || 0, t: x.t, saved: true })
        }
        return out
    }

    // Rebuilds the chat from memory, keeping anything on screen that is not stored (a private talk, or a
    // question still being answered). Waits for the scriptures, and tries again later if they did not load.
    async function restoreMemory() {
        if (restored) return
        await ensureDocs()
        if (restored || !docsReady) return
        restored = true
        const memory = readMemory()
        const old = unpackMessages(memory.items)
        messages = [...old, ...messages.filter(m => !m.saved && m.t > memory.cleared)].sort((a, b) => a.t - b.t)
        await Promise.all(old.filter(m => m.hits?.length).map(m => hydrateVach(m.hits[0])))
    }

    function clearMemory() {
        messages = []
        // With cloud memory on, the time of clearing is kept so other devices clear their older messages too.
        // Without it, clearing is about this device only and must not reach the cloud if it is turned on later.
        save(MEMORY_KEY, inCloud() ? { ...readMemory(), cleared: nextTime(), items: [] } : null)
        drawMessages()
    }

    function onSynced(detail) {
        // "Sign out and clear this device" has already removed the stored chat. Do not write anything here,
        // or signing in again would clear the family's saved chat as well.
        if (detail?.cleared) messages = []
        else if (!detail?.prefsChanged) return
        restored = false
        if (dialog?.open && !busy) restoreMemory().then(drawMessages).catch(() => { })
        else drawMessages()
    }

    function renderBuddyMsg(m, i = -1) {
        if (m.role === 'typing') {
            const [en, gu, icon] = THINK_STEPS[m.step % THINK_STEPS.length]
            return `<div class="buddy-msg is-buddy"><div class="buddy-think" role="status" aria-live="polite"><span class="buddy-think-icon">${icon}</span><span class="buddy-think-text">${esc(t(en, gu))}</span></div></div>`
        }
        if (m.role === 'user') {
            return `<div class="buddy-msg is-user"><div class="buddy-bubble">${esc(m.text)}</div></div>`
        }
        if (m.reply) {
            const safety = isSafety(m)
            return `<div class="buddy-msg is-buddy"><div class="buddy-bubble buddy-prose${safety ? ' buddy-safety' : ''}">${safety ? `<strong class="buddy-title">${t('Get help now', 'હમણાં જ મદદ મેળવો')}</strong>` : ''}${renderMd(t(...REPLIES[m.reply]))}</div></div>`
        }
        const top = m.hits[0]
        const others = m.hits.slice(1).filter(o => !o.adult)
        const parts = moreParts(top)
        const part = m.part ? parts[m.part - 1] : null
        const bodyText = part ? part.text : pick(top, 'body') || pick(top, 'text')
        const title = lang ? (top.title_gu || top.title_en) : (top.title_en || top.title_gu)
        const linkLabel = lang ? (top.link_gu || top.link_en) : (top.link_en || top.link_gu)
        return `<div class="buddy-msg is-buddy"><div class="buddy-bubble buddy-prose">
            ${part || SOURCE[top.type] ? `<small class="buddy-note">${t(...(part ? part.label : SOURCE[top.type]))}</small>` : ''}
            <strong class="buddy-title">${esc(title)}</strong>
            ${top.adult ? `<small class="buddy-note">${t('Read together · A rule for adults', 'સાથે વાંચીએ · વડીલો માટેનો નિયમ')}</small>` : ''}
            ${renderMd(bodyText)}
            ${top.type === 'vach' && !top.hydrated ? `<small class="buddy-note">${t('Connect to the internet to read this Vachanamrut.', 'આ વચનામૃત વાંચવા ઇન્ટરનેટ સાથે જોડાઓ.')}</small>` : ''}
            <div class="buddy-refs">
                ${i >= 0 && parts.length > (m.part || 0) ? `<button type="button" class="buddy-link buddy-more" data-more="${i}">${t('Tell me more', 'વધારે કહો')}</button>` : ''}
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
        dialog.querySelector('#buddy-clear').hidden = !messages.length
        if (!messages.length) {
            list.innerHTML = `<div class="buddy-welcome">
                <div class="buddy-welcome-icon"><img src="buddy-face.webp" width="200" height="200" alt="" aria-hidden="true"></div>
                <h3>${t('Jai Swaminarayan 🙏', 'જય સ્વામિનારાયણ 🙏')}</h3>
                <p>${t('Come, learn with Ghanshyam Maharaj! What would you like to know today? Ask about Shikshapatri, Nitya Puja, kirtans or good habits.', 'આવો, ઘનશ્યામ મહારાજ સાથે શીખીએ! આજે શું જાણવું છે? શિક્ષાપત્રી, નિત્ય પૂજા, કીર્તન કે સારી આદતો વિશે પૂછો.')}</p>
            </div>`
            return
        }
        list.innerHTML = messages.map(renderBuddyMsg).join('')
        list.querySelectorAll('.buddy-more').forEach(b => {
            b.onclick = () => ask(b.textContent, '', messages[b.dataset.more])
        })
        list.querySelectorAll('a').forEach(a => {
            a.onclick = () => close()
        })
        scrollToBottom(true)
    }

    async function answerFor(text, docId, topic) {
        const kind = topic ? 'more' : docId ? '' : followKind(text)
        if (kind === 'thanks') return { reply: 'thanks' }
        if (kind) return followUp(kind, topic || currentTopic())
        const found = await findAnswer(text, docId)
        if (typeof found === 'string') return { reply: found }
        return found.length ? { hits: found.map(h => h.doc) } : { reply: 'none' }
    }

    async function ask(query, docId, topic) {
        const text = String(query || '').trim()
        if (!text || busy) return
        const instant = docId || topic ? '' : safetyKind(text) || (isHello(text) ? 'hello' : '')
        if (instant) {
            const at = nextTime()
            messages.push({ role: 'user', text, t: at }, { role: 'buddy', reply: instant, t: at })
            saveMemory()
            drawMessages()
            return
        }
        busy = true
        const at = nextTime()
        const thinkMsg = { role: 'typing', step: 0, t: at }
        messages.push({ role: 'user', text, t: at })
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
            await restoreMemory()
            const answer = await answerFor(text, docId, topic)
            if (answer.hits?.length) await hydrateVach(answer.hits[0])

            const elapsed = Date.now() - started
            if (elapsed < 1100) await wait(1100 - elapsed)

            // Return verified scripture/explanation text directly — zero hallucination.
            messages = messages.filter(m => m.role !== 'typing')
            messages.push({ role: 'buddy', reply: '', hits: [], ...answer, t: at })
        } catch {
            messages = messages.filter(m => m.role !== 'typing')
            messages.push({ role: 'buddy', reply: 'none', hits: [], t: at })
        } finally {
            clearInterval(thinkTimer)
            thinkTimer = null
            busy = false
            saveMemory()
            drawMessages()
        }
    }

    const inCloud = () => typeof CloudSync !== 'undefined' && CloudSync.getState().chatSync

    function ensureDialog() {
        if (dialog) return dialog
        dialog = document.createElement('dialog')
        dialog.className = 'buddy-dialog'
        dialog.setAttribute('aria-label', t('Bal Ghanshyam', 'બાલ ઘનશ્યામ'))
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
                    <span class="buddy-head-icon"><img src="buddy-face.webp" width="32" height="32" alt="" aria-hidden="true"></span>
                    <div><strong>${t('Bal Ghanshyam', 'બાલ ઘનશ્યામ')}</strong><small>${t('Learn with Ghanshyam Maharaj', 'ઘનશ્યામ મહારાજ સાથે શીખીએ')}</small></div>
                </div>
                <button type="button" class="buddy-clear" id="buddy-clear" hidden>${t('Clear chat', 'ચેટ ભૂંસો')}</button>
                <button type="button" class="buddy-close" id="buddy-close" aria-label="${t('Close', 'બંધ કરો')}">${closeIcon()}</button>
            </header>
            <div class="buddy-messages" id="buddy-messages" aria-live="polite"></div>
            <div class="buddy-footer">
                <div class="buddy-starters">${STARTERS.map(([en, gu, id]) =>
                    `<button type="button" class="buddy-chip" data-q="${esc(t(en, gu))}" data-id="${id}">${esc(t(en, gu))}</button>`
                ).join('')}</div>
                <form class="buddy-form" id="buddy-form">
                    <input type="search" id="buddy-input" maxlength="300" autocomplete="off" enterkeyhint="send" placeholder="${t('Ask a question…', 'પ્રશ્ન પૂછો…')}">
                    <button type="submit" class="buddy-send" aria-label="${t('Send', 'મોકલો')}">${sendIcon()}</button>
                </form>
            </div>
        </div>`
        d.querySelector('#buddy-close').onclick = close
        d.querySelector('#buddy-clear').onclick = () => {
            if (busy) return
            confirmDialog({
                title: t('Clear this chat?', 'આ ચેટ ભૂંસવી છે?'),
                text: inCloud()
                    ? t('It will also be cleared from the cloud and from your other devices that use cloud memory.', 'ક્લાઉડમાંથી અને ક્લાઉડ મેમરી વાપરતા તમારા બીજા ઉપકરણો પરથી પણ ભૂંસાઈ જશે.')
                    : t('Your questions and answers will be removed from this device.', 'તમારા પ્રશ્નો અને જવાબો આ ઉપકરણ પરથી ભૂંસાઈ જશે.'),
                action: t('Clear chat', 'ચેટ ભૂંસો'),
                onConfirm: clearMemory
            })
        }
        d.querySelectorAll('.buddy-chip').forEach(btn => {
            btn.onclick = () => ask(btn.dataset.q, btn.dataset.id)
        })
        d.querySelector('#buddy-form').onsubmit = e => {
            e.preventDefault()
            const input = d.querySelector('#buddy-input')
            const q = input.value.trim()
            if (!q || busy) return // keep the typed question until the last answer arrives
            input.value = ''
            ask(q)
        }
        const inputEl = d.querySelector('#buddy-input')
        if (inputEl) inputEl.onfocus = () => setTimeout(syncViewport, 250)
        drawMessages()
    }

    function open() {
        restored = false
        renderDialog()
        if (!dialog.open) dialog.showModal()
        document.body.classList.add('buddy-open')
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', syncViewport)
            window.visualViewport.addEventListener('scroll', syncViewport)
        }
        syncViewport()
        if (typeof AppAnalytics !== 'undefined') AppAnalytics.trackView('buddy')
        restoreMemory().then(() => { if (!busy) drawMessages() }).catch(() => { })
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
        // A private talk does not stay on screen for the next person who opens the chat.
        messages = messages.filter((m, i) => !isSafety(m) && !(m.role === 'user' && messages[i + 1] && isSafety(messages[i + 1])))
    }

    globalThis.addEventListener?.('sp-sync-applied', e => onSynced(e.detail))

    function ensureFab() {
        if (fab) {
            fab.setAttribute('aria-label', t('Bal Ghanshyam', 'બાલ ઘનશ્યામ'))
            fab.title = t('Bal Ghanshyam', 'બાલ ઘનશ્યામ')
            return
        }
        fab = document.createElement('button')
        fab.type = 'button'
        fab.className = 'buddy-fab'
        fab.setAttribute('aria-label', t('Bal Ghanshyam', 'બાલ ઘનશ્યામ'))
        fab.title = t('Bal Ghanshyam', 'બાલ ઘનશ્યામ')
        fab.innerHTML = chatIcon()
        fab.onclick = open
        document.body.append(fab)
    }

    return { open, close, ensureFab }
})()
