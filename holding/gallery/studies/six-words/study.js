(()=>{
  const root=document.getElementById('oc-six-reading');
  const find=s=>root.querySelector('#oc-'+s);
  const list=[
    'براق الاحدية استرفف','سماء الصمدية استرفع','ارض النور استطحح',
    'طود الطور استبذخ','طير السنا استنجح','نقطة الكتاب استلوح',
    'كلمة الاياب استغيب','ورقاء السرور استنعر','حمامة المحبور استغرد',
    'ديك السنا استزين','وجهة الضياء استكشف','هدهد العماء استبلغ',
    'طلعة الحمراء استطرز','نقطة الخفي استجهر','حورية الجمال استكفف',
    'نوريه الجلال استدفف','شجرة القضاء استحدق','طاووس العزية استشهق',
    'قاموس الهوية استنطق','شمس العماء استشرق','قمر اللقاء استشقق'
  ].map(s=>{const [x,y,v]=s.split(' ');return ['الا','ان',x,y,'قد',v]});
  const gloss={
    3:['Earth of light','Land of the Mount'],
    4:['Mountain of Sinai','Mountain of radiance'],
    10:['Rooster of radiance','Rooster of light'],
    11:['Face of light','Face of the cloud'],
    17:['Tree of decree','Tree of glory'],
    18:['Peacock of glory','Peacock of identity']
  };
  let number=3,step=7;
  function draw(){
    const diag=step===7;
    const cells=[],selected=[],positions=[];
    const start=number-3;
    for(let j=0;j<6;j++){
      const index=document.createElement('span');
      index.className='oc-row tabular-nums';
      index.textContent=String(start+j+1);
      index.dir='ltr';
      cells.push(index);
      for(let c=0;c<6;c++){
        const mark=diag?j===c:j===2;
        const word=list[start+j][c];
        const cell=document.createElement('span');
        cell.className='oc-item'+(mark?' oc-hl':'');
        cell.textContent=word;
        cell.lang="ar";
        cell.setAttribute('aria-label',word+(mark?'، مختارة':''));
        cells.push(cell);
        if(mark){
          selected.push(word);
          positions.push(1399+(start+j)*6+c);
        }
      }
    }
    root.style.setProperty('--oc-ink',diag?'var(--viz-series-2)':'var(--viz-series-1)');
    find('words').replaceChildren(...cells);
    find('row').setAttribute('aria-pressed',String(!diag));
    find('diag').setAttribute('aria-pressed',String(diag));
    find('which').value=String(number);
    find('name').textContent=diag?'Constructed diagonal':'Source clause '+number;
    find('text').textContent=selected.join(' ');
    find('sense').textContent='Tentative image · '+gloss[number][Number(diag)];
    find('pos').textContent='Source positions · '+positions.join(' · ');
  }
  find('which').addEventListener('change',()=>{number=Number(find('which').value);draw()});
  find('diag').addEventListener('click',()=>{step=7;draw()});
  find('row').addEventListener('click',()=>{step=1;draw()});
  draw();
})();
