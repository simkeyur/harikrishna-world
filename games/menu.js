function gameList() {
    return [
        ['shangar', null, t('Shree Hari Shangar', 'શ્રી હરિ શણગાર'), t('Dress Maharaj and save your favorite darshan.', 'મહારાજને શણગારીએ અને મનપસંદ દર્શન સાચવીએ.')],
        ['gems', 0, t('Ghanshyam Ratna', 'ઘનશ્યામ રત્ન'), t('Match little gems in Chhapaiya garden.', 'છપૈયાના બગીચામાં રત્નો જોડીએ.')],
        ['words', 4, t('Satsang Shabda', 'સત્સંગ શબ્દ'), t('Find hidden satsang words.', 'સત્સંગના છુપાયેલા શબ્દો શોધીએ.')],
        ['quiz', 1, t('Gnan Goshthi', 'જ્ઞાન ગોષ્ઠિ'), t('Answer Shikshapatri questions and collect stars.', 'શિક્ષાપત્રીના પ્રશ્નોના જવાબ આપીએ અને તારા મેળવીએ.')],
        ['memory', 2, t('Pooja Jodi', 'પૂજા જોડી'), t('Flip the cards and find matching pairs.', 'કાર્ડ ફેરવીને સરખી જોડી શોધીએ.')],
        ['puzzle', 3, t('Shloka Chitra', 'શ્લોક ચિત્ર'), t('Put the pieces together to reveal a Shikshapatri scene.', 'ટુકડા જોડીને શિક્ષાપત્રીનું ચિત્ર બનાવીએ.')]
    ]
}

function gameCards(carousel = false) {
    const play = svg('<path fill="currentColor" d="M7 4l12 8-12 8z"/>')
    return gameList().map(([id, icon, title, desc]) => {
        const featured = id === 'shangar'
        const picture = featured ? '<img src="games/shangar/preview.webp" width="360" height="440" alt="">' : art(icon)
        const action = featured ? `<span class="play-now">${play}${t('Play now','હવે રમીએ')}</span>` : ''
        return `<a class="game-${id}" href="#${id}">${picture}
            <div><h3>${title}</h3>${featured || !carousel ? '<p>'+desc+'</p>' : ''}${action}</div>
            ${featured ? '' : carousel ? play : nextIcon}</a>`
    }).join('')
}

function gameMenu(game, topic = '') {
    const title = gameList().find(([id]) => id === game)[2]
    const label = topic
        ? `<a href="#quiz">${title}</a>${nextIcon}<strong aria-current="page">${esc(topic)}</strong>`
        : `<strong aria-current="page">${title}</strong>`
    return `<div class="game-menu" role="navigation" aria-label="${t('Game navigation','રમતનું મેનુ')}">
        <a href="#play">${prevIcon}${t('Play','રમીએ')}</a>${nextIcon}${label}
    </div>`
}
