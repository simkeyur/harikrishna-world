function gameList() {
    return [
        ['shangar', null, t('Nitya Seva', 'નિત્ય સેવા'), t('Bathe Maharaj, apply chandan and choose His shangaar.', 'મહારાજનો અભિષેક કરી ચંદન લગાવીએ અને શણગાર કરીએ.')],
        ['puja', null, t('Nitya Puja', 'નિત્ય પૂજા'), t('Open your puja and follow each morning step.', 'પૂજા ખોલીએ અને રોજની પૂજા શીખીએ.')],
        ['loks', null, t('Akshar Udaan', 'અક્ષર ઉડાન'), t('Fly from Earth to Akshardham.', 'પૃથ્વીથી અક્ષરધામ જઈએ.')],
        ['gems', 0, t('Harikrishna Gems', 'હરિકૃષ્ણ જેમ્સ'), t('Match little gems. Discover joyful moments.', 'રત્નો જોડીએ અને આનંદ માણીએ.')],
        ['words', 4, t('Word Hunt', 'શબ્દ શોધીએ'), t('Find hidden satsang words.', 'સત્સંગના છુપાયેલા શબ્દો શોધીએ.')],
        ['memory', 2, t('Smruti Jodi', 'સ્મૃતિ જોડી'), t('Flip the cards and find matching pairs.', 'કાર્ડ ફેરવીને સરખી જોડી શોધીએ.')],
        ['puzzle', 3, t('Picture Puzzle', 'ચિત્ર જોડીએ'), t('Put the pieces together to reveal a scene.', 'ટુકડા જોડીને ચિત્ર બનાવીએ.')]
    ]
}

function activitySection(id) {
    return ['shangar', 'puja'].includes(id) ? 'nitya-kram' : 'play'
}

function gameCards(carousel = false, section = 'play') {
    const play = svg('<path fill="currentColor" d="M7 4l12 8-12 8z"/>')
    const cards = gameList().filter(([id]) => activitySection(id) === section).map(([id, icon, title, desc]) => {
        const featured = section === 'nitya-kram'
        const picture = id === 'puja' ? '<div class="np-portrait" aria-hidden="true"></div>' :
            id === 'shangar' ? '<img loading="lazy" src="games/shangar/preview.webp" width="360" height="440" alt="">' :
            id === 'loks' ? `<img loading="lazy" class="art lok-art" src="games/lok-yatra/logo-${t('en', 'gu')}.webp" width="748" height="475" alt="">` : art(icon)
        const action = featured ? `<span class="play-now">${play}${id === 'puja' ? t('Start puja','પૂજા કરીએ') : t('Start seva','સેવા કરીએ')}</span>` : ''
        return `<a class="game-${id}${featured ? ' kram-card' : ''}" href="#${id==='shangar'?'shangar/abhishek':id}">${picture}
            <div><h3>${title}</h3>${featured || !carousel ? '<p>'+desc+'</p>' : ''}${action}</div>
            ${featured ? '' : carousel ? play : nextIcon}</a>`
    }).join('')
    if (section !== 'nitya-kram') return cards
    return cards + `<a class="game-kirtans kram-card kram-kirtan" href="#kirtans"><img class="kram-sticker" loading="lazy" src="study/kirtans.webp" width="320" height="320" alt="">
        <div><h3>${t('Kirtans', 'કીર્તન')}</h3><p>${t('Sing daily aarti, chesta, shayan & nitya padas.', 'રોજની આરતી, ચેષ્ટા, શયન અને નિત્ય પદ ગાઈએ.')}</p><span class="play-now">${play}${t('Sing kirtan', 'કીર્તન ગાઈએ')}</span></div></a>`
}

function gameMenu(game) {
    const title = gameList().find(([id]) => id === game)[2]
    if (typeof setSubnav === 'function') setSubnav({ back: '#' + activitySection(game), title })
    return ''
}
