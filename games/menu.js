function gameList() {
    return [
        ['shangar', null, t('Nitya Seva', 'નિત્ય સેવા'), t('Bathe Maharaj, apply chandan and choose His shangaar.', 'મહારાજનો અભિષેક કરી ચંદન લગાવીએ અને શણગાર કરીએ.')],
        ['gems', 0, t('Harikrishna Gems', 'હરિકૃષ્ણ જેમ્સ'), t('Match little gems. Discover joyful moments.', 'રત્નો જોડીએ અને આનંદ માણીએ.')],
        ['words', 4, t('Word Hunt', 'શબ્દ શોધીએ'), t('Find hidden satsang words.', 'સત્સંગના છુપાયેલા શબ્દો શોધીએ.')],
        ['memory', 2, t('Smruti Jodi', 'સ્મૃતિ જોડી'), t('Flip the cards and find matching pairs.', 'કાર્ડ ફેરવીને સરખી જોડી શોધીએ.')],
        ['puzzle', 3, t('Picture Puzzle', 'ચિત્ર જોડીએ'), t('Put the pieces together to reveal a scene.', 'ટુકડા જોડીને ચિત્ર બનાવીએ.')]
    ]
}

function gameCards(carousel = false) {
    const play = svg('<path fill="currentColor" d="M7 4l12 8-12 8z"/>')
    return gameList().map(([id, icon, title, desc]) => {
        const featured = id === 'shangar'
        const picture = featured ? '<img src="games/shangar/preview.webp" width="360" height="440" alt="">' : art(icon)
        const action = featured ? `<span class="play-now">${play}${t('Start seva','સેવા કરીએ')}</span>` : ''
        return `<a class="game-${id}" href="#${featured?'shangar/abhishek':id}">${picture}
            <div><h3>${title}</h3>${featured || !carousel ? '<p>'+desc+'</p>' : ''}${action}</div>
            ${featured ? '' : carousel ? play : nextIcon}</a>`
    }).join('')
}

function gameMenu(game) {
    const title = gameList().find(([id]) => id === game)[2]
    if (typeof setSubnav === 'function') setSubnav({ back: '#play', title })
    return ''
}
