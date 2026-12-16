    (()=>{
      const root=document.getElementById("wog-nine-prayers");
      const el=id=>root.querySelector("#np-"+id);
      const board=el("rows"), toggle=el("toggle");
      const letters=Array.from("ابجدهوزحطيكلمنسعفصقرشتثخذضظغ");
      const weight=g=>{const i=letters.indexOf(g);return (i%9+1)*Math.pow(10,Math.floor(i/9))};
      const textValue=s=>Array.from(s).reduce((a,g)=>a+weight(g),0);
      const begin=["اياك نعبد","Worship"], end=["واياك نستعين","Seek help"];
      const shared=["واياك نسجد","Bow down"], hope=["واياك نرجو","Hope"];
      const cases={
        long:["The Báb · BB00299 ¶59",[shared,["واياك نقنت","Pray"],["واياك نخشع","Revere"],["واياك نخضع","Submit"],hope,["واياك نسبح","Glorify"],["واياك نقدس","Hallow"],["واياك نوحد","Affirm unity"],["واياك نكبر","Magnify"]]],
        short:["The Báb · BB00413 ¶6",[shared,hope,["واياك نسئل","Ask"]]],
        verse:["Qurʾān · 1.5",[]]
      };
      let selected="long";
      function make(kind,style,txt){
        const n=document.createElement(kind);
        n.className=style;
        if(txt!==undefined)n.textContent=txt;
        return n;
      }
      function ar(t){
        const word=make("bdi","np-arabic",t);
        word.lang="ar";
        word.dir="rtl";
        return word;
      }
      function render(){
        const [credit,insert]=cases[selected];
        const rows=[begin,...insert,end];
        const full=rows.map(r=>r[0].replaceAll(" ","")).join("");
        const n=full.length,m=n/2,active=insert.length>0;
        el("source").textContent=credit;
        el("count").textContent=n+" written letters";
        el("added").textContent=active?(n-19)+" inserted letters":"";
        el("seam").textContent=active?"Midpoint after "+m:"";
        root.querySelectorAll("[data-case]").forEach(btn=>btn.setAttribute("aria-pressed",String(selected===btn.dataset.case)));
        board.replaceChildren();
        board.classList.toggle("np-counts",toggle.checked);
        let offset=0;
        rows.forEach(([phrase,action],j)=>{
          const body=phrase.replaceAll(" ","");
          const type=j===0?" np-first np-outer":j===rows.length-1?" np-last np-outer":j===insert.length/2+.5?" np-centre":"";
          const line=make("div","np-line"+type);
          const name=make("div","np-caption");
          name.append(make("span","",action),ar(phrase));
          const strip=make("div","np-strip");
          const start=offset+1;
          for(const [i,g] of Array.from(body).entries()){
            offset++;
            const marked=active&&offset>m&&offset<=m+3;
            const glyph=make("span","np-letter"+(marked?" np-mark":"")+(marked&&offset===m+1?" np-join":""),toggle.checked?String(offset):g);
            glyph.lang=toggle.checked?"en":"ar";
            glyph.setAttribute("title",g+"  ·  "+offset+"  ·  abjad "+weight(g));
            glyph.setAttribute("aria-label","Letter "+offset+", "+g+", value "+weight(g));
            if(i===0&&body.length===9)glyph.style.gridColumnStart="2";
            if(i===0&&body.length===8)glyph.style.gridColumnStart="2";
            strip.append(glyph);
          }
          line.append(name,strip,make("div","np-range",start+"–"+offset));
          board.append(line);
        });
        const focus=active?full.slice(m,m+3):full;
        el("sub").textContent=active?"First three after halfway":"Original verse";
        el("selected").textContent=active?"Letters "+(m+1)+"–"+(m+3):"Four words";
        el("parts").replaceChildren();
        const elements=active?Array.from(focus):[...begin[0].split(" "),...end[0].split(" ")];
        for(const e of elements){
          const part=make("span","np-unit");
          if(!active)part.style.color="var(--np-a)";
          part.append(ar(e),make("span","",textValue(e)));
          el("parts").append(part);
        }
        el("sum").textContent=textValue(focus);
      }
      root.querySelectorAll("[data-case]").forEach(btn=>btn.addEventListener("click",()=>{selected=btn.dataset.case;render()}));
      toggle.addEventListener("change",render);
      render();
    })();
