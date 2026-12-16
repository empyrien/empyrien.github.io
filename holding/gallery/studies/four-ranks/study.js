    (()=>{
      const root=document.getElementById('four-ranks-five')
      const chart=root.querySelector('#fr-chart'),toggle=root.querySelector('#fr-arabic')
      const buttons=Array.from(root.querySelectorAll('[data-reading]'))
      const info={
        short:['AC--D',15,'Three titles · gaps aligned to the forecast','Printed p. 361','https://www.datocms-assets.com/74307/1659043717-inba_v029.pdf#page=182','Two titles absent · 15 words apart'],
        middle:['ACB-D',15,'Gaps aligned by title · mixed intervals in rank 2','Bayanic C, image 67','https://bayanic.com/lib/scan/sacred/Point/Asma/two/ASMAC-067.jpg','First rank · four titles, including “described”'],
        long:['ACBED',15,'Five titles · normalized bases','H-Bahai p. 260','https://www.h-net.org/~bahai/areprint/bab/G-L/K/asma/KA260.jpg','First rank · order matches, spacing of 15 instead of 4'],
        guess:['ACBED',4,'First rank inferred from ranks 2–4','Recorded forecast','https://github.com/empyrien/wordofgod/blob/c78b93f22577a3aa812a5f120c1762d0de4eefe3/research/order-clues/four-voices-plan.md','Proposed first rank · 4 words apart']
      }
      const names={A:['Known','معروف',3],B:['Described','موصوف',1],C:['Beloved','محبوب',2],D:['Sought','مقصود',4],E:['Worshipped','معبود',5]}
      let mode='long',arabic=false
      const color=k=>'var(--viz-series-'+names[k][2]+')'
      function cell(k){
        if(k==='-')return '<div class="fr-cell fr-none" aria-label="Absent">–</div>'
        const label=arabic?names[k][1]:'<span class="fr-long">'+names[k][0]+'</span><span class="fr-gloss">'+k+'</span>'
        return '<div class="fr-cell" style="--ink:'+color(k)+'" lang="'+(arabic?'ar':'en')+'" dir="'+(arabic?'rtl':'ltr')+'">'+label+'</div>'
      }
      function weave(a,b){
        let lines=''
        Array.from(a).forEach((k,i)=>{
          if(k==='-'||!b.includes(k))return
          const x=10+20*i,y=10+20*b.indexOf(k)
          lines+='<path d="M'+x+' 2 C'+x+' 17 '+y+' 13 '+y+' 28" stroke="'+color(k)+'"/>'
        })
        return '<div class="fr-wires" aria-hidden="true"><svg viewBox="0 0 100 30" preserveAspectRatio="none">'+lines+'</svg></div>'
      }
      function draw(){
        const [first,step,caption,link,href,result]=info[mode]
        const text=[first,'ACBDE','ABCED',mode==='middle'?'AB--E':'ABCDE']
        const steps=[step,mode==='middle'?'mix':8,2,6],display=text.map(s=>arabic?Array.from(s).reverse().join(''):s)
        const desc=text.map((s,i)=>'Rank '+(i+1)+'. '+Array.from(s).map(x=>x==='-'?'gap':names[x][arabic?1:0]).join(', ')+'. '+(steps[i]==='mix'?'Mixed gaps.':steps[i]+' words apart.')).join(' ')
        buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.reading===mode)))
        toggle.checked=arabic
        let visual='<div class="fr-axis text-small text-muted"><span>Rank</span><span>'+(arabic?'← Reading order':'Reading order →')+'</span><span title="Word positions from one title to the next, with conjunctions joined">Gap</span></div>'
        display.forEach((line,i)=>{
          visual+='<div class="fr-track"><div class="fr-edge">'+(i+1)+'</div>'+Array.from(line).map(cell).join('')+'<div class="fr-edge">'+steps[i]+'</div></div>'
          if(i<3)visual+=weave(line,display[i+1])
        })
        chart.innerHTML=visual
        chart.setAttribute('aria-label',caption+'. '+desc)
        root.querySelector('#fr-key-small').textContent=arabic?'':Object.keys(names).map(k=>k+' '+names[k][0]).join(' · ')
        root.querySelector('#fr-scope').textContent=caption
        const source=root.querySelector('#fr-source')
        source.textContent=link
        source.href=href
        root.querySelector('#fr-result').textContent=result
      }
      buttons.forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.reading;draw()}))
      toggle.addEventListener('change',()=>{arabic=toggle.checked;draw()})
      draw()
    })()
