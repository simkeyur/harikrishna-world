function gameMenu(game, topic = '') {
    const titles = {
        shangar: t('Shri Hari Shangar', 'શ્રી હરિ શણગાર'),
        gems: t('Harikrisha Gems', 'હરિકૃશા જેમ્સ'),
        puzzle: t('Picture Puzzle', 'ચિત્ર જોડીએ'),
        memory: t('Memory Match', 'જોડી શોધીએ'),
        quiz: t('Quiz Time', 'ક્વિઝ રમીએ')
    }
    const title = titles[game]
    const label = topic
        ? `<a href="#quiz">${title}</a>${nextIcon}<strong aria-current="page">${esc(topic)}</strong>`
        : `<strong aria-current="page">${title}</strong>`
    return `<div class="game-menu" role="navigation" aria-label="${t('Game navigation','રમતનું મેનુ')}">
        <a href="#play">${prevIcon}${t('Play','રમીએ')}</a>${nextIcon}${label}
    </div>`
}
