// Supplemental questions by reading ID. Each language has a prompt, answer and alternative.
const readingChecks = {
    14: [
        ["What can help when feelings get too big?", "A trusted adult", "Keeping it all inside", "મન ખૂબ મૂંઝાય ત્યારે શું કરવું?", "વિશ્વાસુ વડીલને કહેવું", "બધું મનમાં રાખવું"]
    ],
    16: [
        ["What can we do after a mistake?", "Make things right", "Punish ourselves", "ભૂલ થાય ત્યારે શું કરવું?", "ભૂલ સુધારવી", "પોતાને સજા કરવી"]
    ],
    24: [
        ["How can a student follow their duties?", "Study honestly", "Copy a friend’s work", "વિદ્યાર્થી પોતાનો ધર્મ કેવી રીતે પાળે?", "પ્રામાણિકપણે ભણે", "મિત્રની નકલ કરે"]
    ],
    25: [
        ["Whose katha should we hear?", "Someone who strengthens devotion", "Someone who mocks devotion", "કોની કથા સાંભળવી?", "ભક્તિ વધારે તેની", "ભક્તિની મજાક કરે તેની"]
    ],
    27: [
        ["Which friend would you choose?", "One who tells the truth", "One who asks you to cheat", "કેવા મિત્રને પસંદ કરવો?", "સાચું બોલે એવો", "છેતરવાનું કહે એવો"]
    ],
    29: [
        ["What kind of book does Maharaj ask us to avoid?", "One that mocks Shri Krishna", "One that celebrates His leelas", "કેવું પુસ્તક વાંચવાનું ટાળવું?", "શ્રીકૃષ્ણની નિંદા કરતું", "એમની લીલાઓ ગાતું"]
    ],
    34: [
        ["What should we avoid when speaking with others?", "Pointless arguments", "Respectful questions", "વાતચીતમાં શું ટાળવું?", "નકામી દલીલો", "નમ્રતાથી પૂછેલા પ્રશ્નો"]
    ],
    38: [
        ["What should clothes allow us to do?", "Stay covered even while playing", "Look fancy only when standing still", "કેવાં કપડાં પહેરવાં?", "રમતી વખતે પણ શરીર ઢંકાય એવાં", "માત્ર ઊભા હોઈએ ત્યારે જ સારાં લાગે એવાં"]
    ],
    40: [
        ["How can we help others pray in a crowded mandir?", "Give them space", "Push to the front", "ભીડવાળા મંદિરમાં શું કરવું?", "બીજાને જગ્યા આપવી", "ધક્કા મારી આગળ જવું"]
    ],
    43: [
        ["Where does the round chandlo go?", "In the middle of the tilak", "Above one eyebrow", "ગોળ ચાંદલો ક્યાં કરાય?", "તિલકની વચ્ચે", "એક ભમર ઉપર"]
    ],
    44: [
        ["Which plant is named for the kanthi?", "Tulsi", "Neem", "કંઠી માટે કયા છોડની વાત છે?", "તુલસી", "લીમડો"]
    ],
    45: [
        ["How many strands does the wooden kanthi have?", "Two", "Four", "લાકડાની કંઠી કેટલા સેરની છે?", "બે", "ચાર"]
    ],
    60: [
        ["What do devoted bhaktas do before eating fruit?", "Offer it to Krishna", "Taste it first", "ભક્તો ફળ ખાતાં પહેલાં શું કરે?", "કૃષ્ણને અર્પણ કરે", "પહેલાં ચાખે"]
    ],
    61: [
        ["What if illness makes daily murti seva impossible?", "Ask another devotee to care for the murti", "Leave the murti without care", "બીમારીને લીધે મૂર્તિસેવા ન થાય તો શું કરવું?", "બીજા ભક્તને સેવા સોંપવી", "મૂર્તિને સેવા વગર રાખવી"]
    ],
    65: [
        ["Can we study scriptures in our own language?", "Yes, every day", "Only on festival days", "પોતાની ભાષામાં શાસ્ત્રો વાંચી શકાય?", "હા, દરરોજ", "માત્ર તહેવારે"]
    ],
    71: [
        ["How can we show gratitude to our Acharya?", "Offer food respectfully", "Start an argument", "આચાર્ય પ્રત્યે આભાર કેવી રીતે બતાવાય?", "આદરથી ભોજન અર્પણ કરીને", "દલીલ કરીને"]
    ],
    77: [
        ["Which Chaturmas vow could you take?", "Sing kirtans", "Collect toys", "ચાતુર્માસમાં કયો નિયમ લઈ શકાય?", "કીર્તન ગાવાં", "રમકડાં ભેગાં કરવાં"]
    ],
    78: [
        ["How many of the eight practices should we choose at a minimum?", "One", "All eight", "આઠ નિયમોમાંથી ઓછામાં ઓછા કેટલા લેવા?", "એક", "આઠેય"]
    ],
    88: [
        ["When do families observe sutak?", "After a birth or death", "At every full moon", "સૂતક ક્યારે પાળવામાં આવે છે?", "જન્મ કે મૃત્યુ પછી", "દરેક પૂનમે"]
    ],
    90: [
        ["Which two occupations are mentioned for Vaishyas?", "Farming and trade", "Music and painting", "વૈશ્યો માટે કયા બે વ્યવસાય જણાવ્યા છે?", "ખેતી અને વેપાર", "સંગીત અને ચિત્રકામ"]
    ],
    113: [
        ["Who can practise loving devotion to Shri Krishna?", "Everyone", "Only scholars", "શ્રીકૃષ્ણની પ્રેમભક્તિ કોણ કરી શકે?", "દરેક વ્યક્તિ", "માત્ર વિદ્વાનો"]
    ],
    118: [
        ["Which Skandh is mentioned for recitation at a holy place?", "The tenth", "The second", "તીર્થમાં પાઠ માટે કયા સ્કંધની વાત છે?", "દશમ", "બીજા"]
    ],
    119: [
        ["What comes first in a dangerous situation?", "Getting everyone to safety", "Saving our toys", "જોખમમાં પહેલાં શું કરવું?", "સૌને સુરક્ષિત જગ્યાએ પહોંચાડવા", "રમકડાં સાચવવાં"]
    ],
    120: [
        ["What helps us decide how to act?", "Consider the circumstances", "Do whatever is quickest", "યોગ્ય નિર્ણય કેવી રીતે લેવાય?", "પરિસ્થિતિ વિચારીને", "જે જલદી થાય તે કરીને"]
    ],
    122: [
        ["Who are the shared teachings for?", "Everyone", "Only householders", "સામાન્ય ધર્મ કોના માટે છે?", "સૌ માટે", "માત્ર ગૃહસ્થો માટે"]
    ],
    135: [
        ["Who receives special guidance here?", "Householders", "Kings", "અહીં કોને ખાસ માર્ગદર્શન મળે છે?", "ગૃહસ્થોને", "રાજાઓને"]
    ],
    136: [
        ["What do these family boundaries help protect?", "Family dignity", "Family wealth", "આ મર્યાદાઓ શાનું રક્ષણ કરે છે?", "કુટુંબની આબરૂનું", "કુટુંબના ધનનું"]
    ],
    137: [
        ["What setting is this advice about?", "Royal courts", "Village schools", "આ સૂચના કયા સ્થળ સાથે જોડાયેલી છે?", "રાજદરબાર", "ગામની શાળા"]
    ],
    141: [
        ["How can families prepare for the coming seasons?", "Store grain and save money", "Use up all their supplies", "આવતી ઋતુ માટે શું કરવું?", "અનાજ અને ધન બચાવવાં", "બધો સામાન વાપરી નાખવો"]
    ],
    144: [
        ["How can families avoid confusion over agreements?", "Write them down clearly", "Rely on memory alone", "કરારમાં ગેરસમજ કેવી રીતે ટાળવી?", "સ્પષ્ટ લખાણ કરીને", "ફક્ત યાદશક્તિ પર આધાર રાખીને"]
    ],
    151: [
        ["Who should pay for your meals on a pilgrimage?", "You should plan for them", "Other travellers", "યાત્રામાં પોતાના ભોજનનો ખર્ચ કોણ કરે?", "પોતે", "બીજા યાત્રાળુઓ"]
    ],
    153: [
        ["Which event can put a family’s livelihood at risk?", "A severe famine", "A village fair", "કઈ ઘટના કુટુંબની આજીવિકા જોખમમાં મૂકે?", "ભારે દુકાળ", "ગામનો મેળો"]
    ],
    154: [
        ["What if it becomes unsafe to live at home?", "Move somewhere safe", "Stay only out of attachment", "ઘરે રહેવું અસુરક્ષિત બને તો શું કરવું?", "સુરક્ષિત સ્થળે જવું", "મોહને લીધે ત્યાં જ રહેવું"]
    ],
    155: [
        ["What kind of yagna is encouraged?", "A peaceful, nonviolent one", "One that harms animals", "કેવા યજ્ઞનું સૂચન છે?", "અહિંસક યજ્ઞ", "પ્રાણીઓને દુઃખ આપે એવો"]
    ],
    156: [
        ["How can wealthy devotees help the mandir?", "Sponsor festivals", "Keep all their gifts at home", "ધનવાન ભક્તો મંદિરમાં કેવી સેવા કરી શકે?", "ઉત્સવ કરાવીને", "બધી ભેટ ઘરે રાખીને"]
    ],
    158: [
        ["What should a king study carefully?", "How the government works", "Only palace decorations", "રાજાએ શું સમજવું જોઈએ?", "રાજ્યનો વહીવટ", "માત્ર મહેલનો શણગાર"]
    ],
    170: [
        ["What helps keep the mind peaceful here?", "Avoiding gossip", "Spreading rumours", "મન શાંત રાખવા શું કરવું?", "ગપસપ ટાળવી", "અફવા ફેલાવવી"]
    ],
    171: [
        ["When does this traditional rule allow an exception?", "In an emergency", "On a holiday", "આ પરંપરાગત નિયમમાં ક્યારે છૂટ છે?", "આપત્તિમાં", "રજાના દિવસે"]
    ],
    172: [
        ["What do these traditional vows emphasize?", "Simplicity", "Showing off jewels", "આ પરંપરાગત નિયમો શાને મહત્ત્વ આપે છે?", "સાદગીને", "ઘરેણાંના દેખાડાને"]
    ],
    174: [
        ["How many days of rest does this custom describe?", "Three", "Seven", "આ પરંપરામાં કેટલા દિવસના આરામની વાત છે?", "ત્રણ", "સાત"]
    ],
    176: [
        ["What are brahmacharis trying to focus on?", "Prayer and study", "Gossip", "બ્રહ્મચારીઓ શેમાં ધ્યાન રાખે છે?", "પ્રાર્થના અને અભ્યાસમાં", "ગપસપમાં"]
    ],
    177: [
        ["What is an exception to the rule about images?", "Sacred images of goddesses", "Any colourful painting", "ચિત્રો અંગેના નિયમમાં શાની છૂટ છે?", "દેવીઓનાં પવિત્ર ચિત્રોની", "કોઈ પણ રંગીન ચિત્રની"]
    ],
    178: [
        ["Which vow is this guidance about?", "Brahmacharya", "Fasting", "આ સૂચના કયા વ્રત વિશે છે?", "બ્રહ્મચર્ય", "ઉપવાસ"]
    ],
    179: [
        ["Where do brahmacharis also observe their vows?", "Even during a play", "Only in a mandir", "બ્રહ્મચારીઓ ક્યાં પણ નિયમ પાળે છે?", "નાટક વખતે પણ", "માત્ર મંદિરમાં"]
    ],
    181: [
        ["What should you do if someone ignores your personal boundaries?", "Speak up firmly", "Stay silent to please them", "કોઈ તમારી મર્યાદા ન માને તો શું કરવું?", "મક્કમતાથી ના કહેવી", "તેમને ખુશ રાખવા ચૂપ રહેવું"]
    ],
    184: [
        ["What does bhiksha mean here?", "Food received as alms", "A gift of jewellery", "અહીં ભિક્ષા એટલે શું?", "માગીને મેળવેલું ભોજન", "ઘરેણાંની ભેટ"]
    ],
    185: [
        ["Whom do brahmacharis serve with gratitude?", "Their guru", "Only themselves", "બ્રહ્મચારીઓ કોની સેવા કરે છે?", "ગુરુની", "માત્ર પોતાની"]
    ],
    186: [
        ["What does this traditional rule concern?", "Food and water", "Clothes and shoes", "આ પરંપરાગત નિયમ શેના વિશે છે?", "ખોરાક અને પાણી", "કપડાં અને પગરખાં"]
    ],
    187: [
        ["What comes before the meal in this routine?", "Bathing and prayers", "An afternoon nap", "આ દિનચર્યામાં ભોજન પહેલાં શું આવે?", "સ્નાન અને પ્રાર્થના", "બપોરની ઊંઘ"]
    ],
    190: [
        ["What should a sadhu avoid holding for others?", "Money and valuables", "An empty cup", "સાધુએ બીજાની કઈ વસ્તુ થાપણ તરીકે ન રાખવી?", "ધન અને કિંમતી વસ્તુઓ", "પાણીનો ખાલી પ્યાલો"]
    ],
    193: [
        ["Why might a sadhu visit a home?", "To attend satsang", "To hear gossip", "સાધુ ગૃહસ્થના ઘરે શા માટે જાય?", "સત્સંગ માટે", "ગપસપ સાંભળવા"]
    ],
    194: [
        ["According to this custom, who serves the sadhus?", "A man", "A woman", "આ પરંપરા મુજબ સાધુઓને કોણ પીરસે?", "પુરુષ", "સ્ત્રી"]
    ],
    197: [
        ["What do both sadhus and brahmacharis avoid?", "Tobacco", "Fresh fruit", "સાધુ અને બ્રહ્મચારી બંને શું ટાળે છે?", "તમાકુ", "તાજાં ફળ"]
    ],
    198: [
        ["Which meal do these vows ask them to skip?", "A birth ceremony feast", "Every morning meal", "આ નિયમ મુજબ કયું ભોજન ટાળવાનું છે?", "જન્મસંસ્કારનું જમણ", "દરરોજનું સવારનું ભોજન"]
    ],
    199: [
        ["What wastes time according to this shloka?", "Idle gossip", "Studying scriptures", "આ શ્લોક મુજબ સમય શેમાં વેડફાય છે?", "નકામી ગપસપમાં", "શાસ્ત્રના અભ્યાસમાં"]
    ],
    200: [
        ["Where do sadhus usually sleep?", "On a simple mat", "On a fancy bed", "સાધુઓ સામાન્ય રીતે ક્યાં સૂએ?", "સાદી સાદડી પર", "શણગારેલા પલંગ પર"]
    ],
    202: [
        ["What do sadhus let go of?", "Pride in the body", "Kindness", "સાધુઓ શું છોડે છે?", "દેહનું અભિમાન", "દયા"]
    ],
    203: [
        ["Which two kinds of duties has Maharaj described?", "Shared and special duties", "Only royal duties", "મહારાજે કયા બે પ્રકારના ધર્મ કહ્યા?", "સામાન્ય અને વિશેષ ધર્મ", "માત્ર રાજધર્મ"]
    ],
    204: [
        ["Where did Maharaj gather this wisdom from?", "Sacred scriptures", "Market stories", "મહારાજે આ જ્ઞાન ક્યાંથી લીધું?", "સત્શાસ્ત્રોમાંથી", "બજારની વાતોમાંથી"]
    ],
    205: [
        ["How often should we try to follow the teachings?", "Every day", "Only on holidays", "ઉપદેશ ક્યારે પાળવો?", "દરરોજ", "માત્ર રજાના દિવસે"]
    ],
    207: [
        ["How do we show we belong to satsang?", "Live by the teachings", "Only say we belong", "સત્સંગી હોવાનો પરિચય કેવી રીતે આપીએ?", "ઉપદેશ પ્રમાણે જીવીને", "ફક્ત બોલીને"]
    ],
    208: [
        ["What if you are still learning to read?", "Listen to someone read", "Skip the teaching", "હજી વાંચતાં શીખતાં હોઈએ તો શું કરવું?", "કોઈ વાંચે ત્યારે સાંભળવું", "વાત છોડી દેવી"]
    ],
    210: [
        ["Who should receive the Shikshapatri?", "Someone who will treasure it", "Someone who will mock it", "શિક્ષાપત્રી કોને આપવી?", "જે તેનો આદર કરે તેને", "જે મજાક કરે તેને"]
    ],
    212: [
        ["To whom does Maharaj offer the closing prayer?", "Shri Krishna", "Indra", "અંતમાં મહારાજ કોને પ્રાર્થના કરે છે?", "શ્રીકૃષ્ણને", "ઇન્દ્રને"]
    ],
    10001: [
        ["What is Bhagwan’s shining home called?", "Akshardham", "Lojpur", "ભગવાનના તેજોમય ધામનું નામ શું છે?", "અક્ષરધામ", "લોજપુર"],
        ["How bright is Akshardham described as being?", "Brighter than millions of suns and moons", "Like a single candle", "અક્ષરધામનો પ્રકાશ કેવો છે?", "કરોડો સૂર્ય અને ચંદ્રથી પણ વધારે", "એક મીણબત્તી જેવો"]
    ],
    10002: [
        ["Which sage came to name Shrihari?", "Markandeya", "Vasishtha", "શ્રીહરિનું નામ પાડવા કયા ઋષિ આવ્યા?", "માર્કંડેય", "વસિષ્ઠ"],
        ["Where did the sage see special signs?", "On His hands and feet", "On His cradle", "ઋષિએ વિશેષ ચિહ્નો ક્યાં જોયાં?", "હાથ અને પગ પર", "પારણા પર"]
    ],
    10003: [
        ["Whom did Neelkanth meet at Lojpur?", "Muktanand Swami", "Shuk Muni", "નીલકંઠ લોજપુરમાં કોને મળ્યા?", "મુક્તાનંદ સ્વામીને", "શુકમુનિને"],
        ["Who gave Neelkanth diksha?", "Ramanand Swami", "Markandeya Rishi", "નીલકંઠને દીક્ષા કોણે આપી?", "રામાનંદ સ્વામીએ", "માર્કંડેય ઋષિએ"]
    ],
    10004: [
        ["How many sacred signs are described on Maharaj’s soles?", "Sixteen", "Eight", "મહારાજનાં ચરણતળમાં કેટલાં ચિહ્નોનું વર્ણન છે?", "સોળ", "આઠ"],
        ["Which flower appears among the sacred signs?", "Lotus", "Rose", "ચિહ્નોમાં કયું ફૂલ છે?", "કમળ", "ગુલાબ"]
    ],
    10005: [
        ["When does Maharaj wake up?", "Before sunrise", "At noon", "મહારાજ ક્યારે જાગે છે?", "સૂર્યોદય પહેલાં", "બપોરે"],
        ["Which river does Maharaj visit in Gadhada?", "Ghela", "Narmada", "ગઢડામાં મહારાજ કઈ નદીએ જાય છે?", "ઘેલા", "નર્મદા"]
    ],
    10006: [
        ["Who wrote down Maharaj’s letter?", "Shuk Muni", "Markandeya Rishi", "મહારાજે કોની પાસે પત્ર લખાવ્યો?", "શુકમુનિ પાસે", "માર્કંડેય ઋષિ પાસે"],
        ["Where did Maharaj dictate this letter?", "Gadhada", "Lojpur", "મહારાજે આ પત્ર ક્યાં લખાવ્યો?", "ગઢડામાં", "લોજપુરમાં"],
        ["What is a rare human birth compared to?", "A chintamani jewel", "A grain of sand", "દુર્લભ મનુષ્યજન્મની સરખામણી શેની સાથે કરી છે?", "ચિંતામણિ રત્ન", "રેતીનો કણ"],
        ["How many realms are described?", "Fourteen", "Four", "કેટલા લોકનું વર્ણન છે?", "ચૌદ", "ચાર"],
        ["How many circular islands are described?", "Seven", "Two", "કેટલા ગોળ દ્વીપનું વર્ણન છે?", "સાત", "બે"],
        ["How can we make good use of our human life?", "Love and worship Bhagwan", "Collect more possessions", "મનુષ્યજીવનનો સદુપયોગ કેવી રીતે થાય?", "ભગવાનની પ્રેમથી ભક્તિ કરીને", "વધુ વસ્તુઓ ભેગી કરીને"]
    ],
}

function readingQuestions(reading) {
    return (readingChecks[reading.id] || []).map(([question_en, yes, no, question_gu, yesGu, noGu], i) => {
        const id = 3000000 + reading.id * 100 + i
        return {
            id, shloka_id: reading.sec ? 0 : reading.id, difficulty: 1,
            question_en, question_gu, explanation_en: reading.kids_en, explanation_gu: reading.kids_gu,
            ...(reading.sec ? { ref_en: reading.name_en, ref_gu: reading.name_gu, ref_href: '#vach/' + reading.sec + '/' + reading.id } : {}),
            options: [
                { id: id * 10, text_en: yes, text_gu: yesGu, is_correct: 1 },
                { id: id * 10 + 1, text_en: no, text_gu: noGu, is_correct: 0 }
            ]
        }
    })
}
