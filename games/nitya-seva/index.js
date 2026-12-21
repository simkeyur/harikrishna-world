const NityaSeva = (() => {
    const {groups, keys, royalLooks, utsavLooks, vastraLooks, bandhaniLooks, craftLooks} = SevaCatalog
    const {original, same} = SevaWardrobe
    const {drawPart, compose} = SevaStage
    function drawIcon(canvas,part){
        const crop=part.icon || part.crop
        const [,,w,h]=crop, size=canvas.width
        const scale=size*.93/Math.max(w,h)
        drawPart(canvas.getContext('2d'),{...part,crop},[(size-w*scale)/2,(size-h*scale)/2,w*scale,h*scale])
    }
    let look, favorites, main, category='head', revision=0
    const featured=part=>['poshak','abhushan','zevar','raj','velvet'].includes(part.sheet)
    function withChandan(outfit){
        return look.paste ? {...outfit,paste:look.paste} : outfit
    }
    const history = []
    const removed = []
    let dispose
    function unmount(){
        dispose?.()
        dispose=null
        revision++
        main?.querySelector('dialog')?.close()
        main=null
    }
    async function mount(el,mode){
        const chandan=mode==='chandan'
        const water=mode==='jal'
        const bathing=mode==='abhishek'||water
        const steps=[
            ['abhishek',t('Dudh Abhishek','દુગ્ધ અભિષેક'),t('Dudh','દૂધ'),
                '<path d="M7 3h10l-2 5c4 2 6 6 4 10l-3 3H8l-3-3c-2-4 0-8 4-10L7 3Z M9 8h6 M5 13q4-2 7 0t7 0"/>'],
            ['jal',t('Jal Abhishek','જળ અભિષેક'),t('Jal','જળ'),
                '<path d="M12 2C10 6 5 10 5 14a7 7 0 0 0 14 0c0-4-5-8-7-12Z M8.5 14a4 4 0 0 0 3 3.5"/>'],
            ['chandan',t('Kesar Chandan','કેસર ચંદન'),t('Chandan','ચંદન'),
                '<path d="M2 12h20q-1 6-7 8H9q-6-2-7-8Z M5 12q1-5 7-5l3 1 5-5 M13 8l5-6 M8 20h8"/>'],
            ['',t('Shangaar','શણગાર'),t('Shangaar','શણગાર'),
                '<path d="m2 6 6 5 4-8 4 8 6-5-3 14H5L2 6Z M5 16h14"/>']
        ]
        const active=bathing||chandan?mode:''
        const tabs=`<div role="navigation" class="seva-tabs" aria-label="${t('Nitya Seva','નિત્ય સેવા')}">
            ${steps.map(([id,label,short,icon])=>`<a href="#shangar${id?'/'+id:''}" aria-label="${label}" ${active===id?'aria-current="page"':''}>
                <span class="seva-full">${label}</span>
                <span class="seva-compact" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${icon}</svg>${short}</span>
            </a>`).join('')}
        </div>`
        const token=++revision
        main=el
        if (!look) ({look, favorites} = SevaWardrobe.load())
        main.innerHTML=gameMenu('shangar')+'<p role="status">'+t('Preparing seva…','સેવા તૈયાર થઈ રહી છે…')+'</p>'
        try{
            if(bathing||chandan){
                const [murti,scene]=await Promise.all(['murti','scenes'].map(SevaStage.load))
                if(token!==revision)return
                if(chandan){
                    // Start a new dressing session from the offering shown here.
                    look=withChandan(original)
                    history.length=0
                    category='head'
                    main.innerHTML=tabs+`<section class="chandan">
                        <canvas width="630" height="1120" aria-describedby="paste-help" aria-label="${t('Apply Kesar Chandan to Harikrishna Maharaj','હરિકૃષ્ણ મહારાજને કેસર ચંદન લગાવો')}"></canvas>
                        <p id="paste-help">${t('Swipe to spread chandan. Tap Archa for the forehead or Kesar for saffron strands.','લેપ કરવા આંગળી ફેરવો. કપાળ પર અર્ચા કરવા અર્ચા અથવા કેસરના તાંતણા માટે કેસર પસંદ કરો.')}</p>
                        <div class="chandan-tools" role="group" aria-label="${t('Apply chandan','ચંદન લગાવો')}">
                            <button data-brush="lep"><svg viewBox="0 0 44 34" aria-hidden="true">
                                <defs><linearGradient id="bowl"><stop stop-color="#746252"/><stop offset=".32" stop-color="#fff"/><stop offset=".7" stop-color="#b7a998"/><stop offset="1" stop-color="#f5ead2"/></linearGradient></defs>
                                <path fill="url(#bowl)" stroke="#845329" d="M2 13Q6 29 16 29L13 32H31L28 29Q39 28 42 13Z"/>
                                <ellipse cx="22" cy="13" rx="20" ry="6" fill="#b55c12" stroke="#af802c" stroke-width="2"/>
                                <path d="M5 14Q13 5 24 3Q22 7 31 8L39 14Q22 20 5 14" fill="#f3a82f"/>
                                <path d="M14 12l6-4m4 6 6-3" stroke="#a84715" stroke-width="1.5"/>
                            </svg>${t('Spread','લેપ')}</button>
                            <button data-brush="dots"><svg viewBox="0 0 36 28" fill="#e6911b" aria-hidden="true"><circle cx="8" cy="18" r="5"/><circle cx="18" cy="9" r="5"/><circle cx="28" cy="18" r="5"/></svg>${t('Dots','ટપકાં')}</button>
                            <button data-kesar><svg viewBox="0 0 36 28" fill="none" stroke="#b53912" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 23Q6 14 14 11T23 4M15 24Q17 16 23 15T31 9"/></svg>${t('Kesar','કેસર')}</button>
                            <button data-archa aria-pressed="false"><svg viewBox="0 0 36 28" aria-hidden="true">
                                <path fill="#e7740b" d="M2 22Q2 5 14 6V17Q8 16 2 22M34 22Q34 5 22 6V17Q28 16 34 22"/>
                                <path stroke="#fff3bf" stroke-width="1.6" d="M6 11v7m4-11v10m16-10v10m4-6v7"/>
                                <circle cx="18" cy="13" r="2.6" fill="#bd281d"/>
                            </svg>${t('Archa','અર્ચા')}</button>
                            <button data-full>${t('Full lep','પૂર્ણ લેપ')}</button>
                        </div>
                        <div class="chandan-actions">
                            <button data-undo>↶ ${t('Undo','પાછું')}</button>
                            <button data-clear>${t('Clear','સાફ કરો')}</button>
                            <a href="#shangar">${t('Shangaar','શણગાર')} →</a>
                        </div>
                    </section>`
                    dispose=SevaChandan.start(main,murti,scene,look.paste || null,paste=>{
                        look={...look}
                        if(paste)look.paste=paste
                        else delete look.paste
                        SevaWardrobe.saveLook(look)
                    })
                    return
                }
                main.innerHTML=tabs+`<section class="milk-seva">
                    <canvas width="720" height="1240" tabindex="0" aria-describedby="milk-help" aria-label="${water?t('Water abhishek of Harikrishna Maharaj','હરિકૃષ્ણ મહારાજનો જળ અભિષેક'):t('Milk abhishek of Harikrishna Maharaj','હરિકૃષ્ણ મહારાજનો દુગ્ધ અભિષેક')}"></canvas>
                    ${water?'':`<div class="milk-colors" role="group" aria-label="${t('Milk color','દૂધનો રંગ')}">
                        ${SevaMilk.colors.map(({name,body})=>`<button data-milk style="--milk:${body}">${t(...name)}</button>`).join('')}
                    </div>`}
                    <p id="milk-help">${water?t('Hold in the center to rinse both sides. Slide to guide the water.','બંને બાજુ ધોવા વચ્ચે દબાવી રાખો. જળની ધારને ફેરવવા આંગળી સરકાવો.'):t('Hold to pour. Slide left or right to guide the milk.','દૂધ રેડવા દબાવી રાખો. આંગળી ડાબે કે જમણે ફેરવો.')}</p>
                    <div class="seva-flow"><button data-pour aria-pressed="false">${water?t('Hold to rinse','જળ રેડો'):t('Hold to pour','દબાવી રાખો')}</button>
                    <button data-clean aria-label="${t('Start over','ફરીથી')}">↺</button>
                    <a href="${water?'#shangar/chandan':'#shangar/jal'}">${water?t('Chandan','ચંદન'):t('Jal Abhishek','જળ અભિષેક')} →</a></div>
                </section>`
                dispose=Abhishek.start(main,murti,scene,water)
                return
            }
            await SevaStage.loadWardrobe()
        }catch{
            if(token!==revision)return
            main.innerHTML=gameMenu('shangar')+'<button class="minor">'+t('Could not load pictures. Try again','ચિત્રો લોડ ન થયાં. ફરી પ્રયાસ કરો')+'</button>'
            main.querySelector('button').onclick=()=>mount(el,mode)
            return
        }
        if(token!==revision)return
        main.innerHTML=tabs+`
        <section class="shangar">
          <div class="sh-stage">
            <div class="shrine">
              <canvas width="1080" height="1920" aria-label="${t('Shri Hari in your chosen shangar','તમારા શણગારમાં શ્રી હરિ')}"></canvas>
            </div>
            <div class="sh-devotion">
              <button class="darshan-open" aria-label="${t('Darshan','દર્શન')}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><span>${t('Darshan','દર્શન')}</span></button>
              <button class="aarti-open">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 2c-1 3-3 4-3 6a3 3 0 0 0 6 0c0-2-2-4-3-6Z" fill="#ffbf47"/>
                  <path d="M2 13q10 3 20 0-2 7-10 7T2 13Zm6 9h8"/>
                </svg>
                <span>${t('Aarti','આરતી')}</span>
              </button>
            </div>
            <div class="sh-tools">
              <button data-act="undo"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg><span>${t('Undo','પાછું')}</span></button>
              <button data-act="reset"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg><span>${t('Original','મૂળ')}</span></button>
              <button data-act="favorite"></button>
              <a class="sh-download" download="Nitya-Seva.png"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg><span>${t('Download','ડાઉનલોડ')}</span></a>
            </div>
          </div>
          <div class="wardrobe">
            <div class="sh-royal" role="group" aria-label="${t('Complete looks','સંપૂર્ણ શણગાર')}"></div>
            <div class="sh-categories">${keys.map(k=>`<button data-group="${k}"><canvas width="96" height="96" aria-hidden="true"></canvas><span>${t(...groups[k])}</span></button>`).join('')}</div>
            <div class="sh-options"></div>
            <div class="sh-deleted" hidden>
              <span role="status"></span>
              <button data-act="restore">↶ ${t('Undo delete','પાછું લાવો')}</button>
            </div>
            <div class="sh-looks"></div>
          </div>
        </section>
        <dialog class="sh-darshan" aria-label="${t('Darshan','દર્શન')}">
          <canvas width="1080" height="1920" aria-label="${t('Darshan · Tap to show or hide controls','દર્શન · બટન બતાવવા કે છુપાવવા ટૅપ કરો')}"></canvas>
          <div>
            <button aria-label="${t('Close','બંધ કરો')}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M6 18 18 6"/></svg></button>
            <a class="sh-download" download="Nitya-Seva.png">${t('Download','ડાઉનલોડ')} ↓</a>
          </div>
        </dialog>
        <dialog class="sh-aarti" aria-label="${t('Aarti','આરતી')}">
          <div class="aarti-stage">
            <canvas width="1080" height="1920" aria-label="${t('Aarti of Harikrishna Maharaj','હરિકૃષ્ણ મહારાજની આરતી')}"></canvas>
            <div class="aarti-plate" aria-hidden="true"><img src="games/shangar/aarti.webp" alt="" draggable="false"><i></i><i></i><i></i><i></i><i></i></div>
          </div>
          <button class="aarti-close" aria-label="${t('Close','બંધ કરો')}">×</button>
          <div class="aarti-actions">
            <span role="status"></span>
            <button class="aarti-hold" aria-pressed="false">${t('Hold to perform Aarti','આરતી કરવા દબાવી રાખો')}</button>
          </div>
          <audio preload="none" src="games/nitya-seva/aarti.mp3"></audio>
        </dialog>`
        dispose=SevaAarti.bind(main,canvas=>compose(canvas,look))
        const dialog=main.querySelector('dialog')
        const portrait=dialog.querySelector('canvas')
        const controls=dialog.querySelector('div')
        const openDarshan=()=>{
            compose(portrait,look)
            controls.hidden=false
            dialog.showModal()
        }
        main.querySelector('.darshan-open').onclick=openDarshan
        main.querySelector('.shrine canvas').onclick=openDarshan
        portrait.onclick=()=>{ controls.hidden=!controls.hidden }
        dialog.onkeydown=e=>{ if(e.key==='Tab')controls.hidden=false }
        dialog.querySelector('button').onclick=()=>dialog.close()
        main.querySelectorAll('.sh-download').forEach(link=>{
            link.href='#shangar'
            link.onclick=()=>{
                // Export just the artwork, independent of viewport size and viewer controls.
                const canvas=dialog.open ? portrait : main.querySelector('.shrine canvas')
                link.href=canvas.toDataURL('image/png')
            }
        })
        main.querySelectorAll('[data-group]').forEach(b=>{
            const parts=groups[b.dataset.group][2]
            const part=parts.find(featured)||parts.find(p=>p.sheet)
            const canvas=b.querySelector('canvas')
            if(part && canvas)drawIcon(canvas,part)
            b.onclick=()=>{
                category=b.dataset.group
                options()
                centerItem(b)
            }
        })
        main.querySelector('[data-act=undo]').onclick=()=>{if(history.length){look=history.pop();refresh()}}
        main.querySelector('[data-act=reset]').onclick=()=>change(withChandan(original))
        main.querySelector('[data-act=favorite]').onclick=()=>{
            const index=favorites.findIndex(f=>same(f,look))
            if(index>=0)return deleteFavorite(index)
            favorites.unshift(look)
            removed.length=0
            saveFavorites()
        }
        main.querySelector('[data-act=restore]').onclick=()=>{
            const {index,outfit}=removed.pop()
            favorites.splice(index,0,outfit)
            saveFavorites()
            if(!removed.length)main.querySelector('[data-act=favorite]').focus({preventScroll:true})
        }
        const presets=main.querySelector('.sh-royal')
        presets.innerHTML=""
        royalLooks.forEach(preset=>{
            const b=document.createElement('button')
            const top=groups.top[2][preset.top]
            b.innerHTML='<canvas width="108" height="192" aria-hidden="true"></canvas>'+t(top.en,top.gu)
            compose(b.firstChild,preset)
            b.onclick=()=>change(withChandan(preset))
            presets.append(b)
        })
        refresh()
    }
    function saveFavorites(){
        SevaWardrobe.saveFavorites(favorites)
        looks()
    }
    function deleteFavorite(index){
        const [outfit]=favorites.splice(index,1)
        removed.push({index,outfit})
        saveFavorites()
        main.querySelector('[data-act=restore]').focus({preventScroll:true})
    }
    function change(next){
        if(same(look,next))return
        history.push(look)
        if(history.length>50)history.shift()
        look=next
        refresh()
    }
    function centerItem(button){
        const strip=button.parentElement
        if(strip && strip.scrollWidth>strip.clientWidth){
            strip.scrollLeft=button.offsetLeft-(strip.clientWidth-button.offsetWidth)/2
        }
    }
    function options(){
        main.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.group===category))
        const row=main.querySelector('.sh-options')
        const choices=Array.from(groups[category][2].entries()).filter(([,part])=>!part.retired)
        row.innerHTML=choices.map(([i,part])=>`<button class="${featured(part)?'sh-new':''}" aria-pressed="${look[category]===i}">
            ${part.sheet?'<canvas width="160" height="160"></canvas>':'<span aria-hidden="true">∅</span>'}
            ${t(part.en,part.gu)}</button>`).join('')
        row.querySelectorAll('button').forEach((b,index)=>{
            const [i,part]=choices[index]
            if(part.sheet)drawIcon(b.querySelector('canvas'),part)
            if(look[category]===i)centerItem(b)
            b.onclick=()=>{
                const next={...look,[category]:i}
                if(category==='head'&&!i)next.kalgi=0
                if(category==='kalgi'&&i&&!next.head)next.head=royalLooks[0].head
                change(next)
                row.children[index].focus({preventScroll:true})
            }
        })
    }
    function looks(){
        const favorite=main.querySelector('[data-act=favorite]')
        const saved=favorites.some(f=>same(f,look))
        favorite.textContent=saved?t('♥ Saved','♥ સાચવ્યું'):t('♡ Save','♡ સાચવો')
        favorite.setAttribute('aria-pressed',saved)
        const notice=main.querySelector('.sh-deleted')
        notice.hidden=!removed.length
        notice.querySelector('span').textContent=removed.length?t('Removed from favorites','મનપસંદમાંથી કાઢ્યું'):''
        const row=main.querySelector('.sh-looks')
        const scroll=removed.length ? row.querySelector('.sh-saved')?.scrollLeft || 0 : 0
        row.innerHTML=''
        for(const [list,label] of [
            [utsavLooks,t('Utsav','ઉત્સવ')],
            [vastraLooks,t('Vastra','વસ્ત્ર')],
            [bandhaniLooks,t('Bandhani','બાંધણી')],
            [craftLooks,t('Gujarati crafts','ગુજરાતી કળા')],
            [favorites,t('My favorites','મારા મનપસંદ')]
        ]){
            if(!list.length)continue
            const group=document.createElement('div')
            group.innerHTML='<b>'+label+'</b><div></div>'
            list.forEach((preset,i)=>{
                const outfit=list===favorites?preset:{...preset,hand:look.hand,paste:look.paste}
                const b=document.createElement('button')
                const part=groups.top[2][outfit.top]
                b.setAttribute('aria-label',label+' '+(list===favorites?n(i+1):t(part.en,part.gu)))
                b.setAttribute('aria-pressed',same(outfit,look))
                b.innerHTML='<canvas width="108" height="192"></canvas>'
                compose(b.firstChild,outfit)
                b.onclick=()=>change(outfit)
                if(list===favorites){
                    const card=document.createElement('div')
                    card.className='sh-favorite'
                    const del=document.createElement('button')
                    del.className='sh-delete'
                    del.setAttribute('aria-label',t('Delete saved shangar ','મનપસંદ શણગાર કાઢો ')+n(i+1))
                    del.innerHTML='<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg>'
                    del.onclick=()=>deleteFavorite(i)
                    card.append(b)
                    card.append(del)
                    group.lastChild.append(card)
                }else group.lastChild.append(b)
            })
            row.append(group)
            if(list===favorites){
                group.lastChild.className='sh-saved'
                group.lastChild.scrollLeft=scroll
            }
        }
    }
    function refresh(){
        SevaWardrobe.saveLook(look)
        compose(main.querySelector('.shrine canvas'),look)
        main.querySelector('[data-act=undo]').disabled=!history.length
        main.querySelector('.sh-royal').querySelectorAll('button').forEach((button,i)=>{
            button.setAttribute('aria-pressed',keys.every(k=>look[k]===royalLooks[i][k]))
        })
        options()
        looks()
    }
    return {mount,unmount}
})()
