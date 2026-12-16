  (()=>{
    const root=document.getElementById("word-four");
    const field=id=>root.querySelector("#wf-"+id);
    const buttons=Array.from(root.querySelectorAll("[data-case]"));
    const form=field("form"), detail=field("detail");
    const cases={
      book:["Final word",["شيء · with hamza","شي · without hamza"]],
      tablets:["Tablet",["To ‘Abdu’r-Razzáq","Súriy-i-Ḥusayn"]],
      prayer:["Source",["INBA 6007C · p. 38","Digital inventory · ¶21"]],
      bayan:["Reading",["Page image · INBA 62","Digital inventory · ¶575"]]
    };
    const values={};
    Array.from("ابجدهوزحطيكلمنسعفصقرشتثخذضظغ").forEach((c,i)=>values[c]=(i%9+1)*10**Math.floor(i/9));
    Object.assign(values,{"ء":1,"أ":1,"إ":1,"ى":10,"ّ":0," ":0});
    const sum=word=>Array.from(word).reduce((v,c)=>v+values[c],0);
    const elem=(tag,cls,v)=>{
      const node=document.createElement(tag);
      if(cls)node.className=cls;
      if(v!==undefined)node.textContent=String(v);
      return node;
    };
    let view="book",choice=0,extra=false;
    function data(){
      const last="ولم يكن له كفوا أحد";
      const short=["لم يلد","ولم","يولد",last];
      const target=["باقيا","بعد","كل","شيء"];
      if(view==="book"){
        if(choice)target[3]="شي";
        return {a:"Qur’án 112 · verses 3–4",b:"The Báb · IV.1",x:short,y:target,
          note:"Last six Qur’án words · 19 letters · 361",label:"Book of Names · ¶1064",text:target.join(" ")};
      }
      if(view==="tablets"){
        const y=[choice?"قدسناك":"المقدس","عن","كل","شيء"];
        return {a:"Qur’án 112 · from الصمد",b:"Bahá’u’lláh · "+(choice?"BH00367":"BH00060"),
          x:["الصمد لم","يلد ولم","يولد",last],y,
          note:choice?"Same root · قدس · 164":"Forecast for at least one tablet",
          label:choice?"Súriy-i-Ḥusayn · ¶10":"Tablet to ‘Abdu’r-Razzáq · ¶29",text:y.join(" ")};
      }
      if(view==="prayer"){
        return {a:"Qur’án 112 · verses 1–4",b:"The Báb · BB00083",x:["قل هو الله أحد الله الصمد",...short],
          y:[choice?"أنت":"كنت",...target],
          note:choice?"Inventory · joined كلشيء split":"Manuscript · كنت precedes باقيا",
          label:choice?"Digital text · ¶21":"Page 38 · line 3",text:(choice?"أنت ":"أنت كنت ")+target.join(" ")};
      }
      const text=choice?"الله":"للّه";
      return {a:"Al-Bayán as a whole",b:choice?"Digital inventory":"INBA 62 · p. 102",
        x:["البيان"],y:[text],note:choice?"Written letters · 66":extra?"Two written lāms · 65":"With doubled lām · 95",
        label:"Váḥid III · chapter 17",text:"عدد البيان با واحد صورت جامعه عدد "+text};
    }
    function group(s,cls,sub){
      const box=elem("div","wf-datum "+cls);
      const ar=elem("div","wf-ar");
      ar.lang="ar";ar.dir="rtl";
      if(extra&&view!=="bayan"){
        for(const w of s.split(" ")){
          const unit=elem("span","wf-word");
          unit.append(elem("span","",w),elem("small","",sum(w)));
          ar.append(unit);
        }
      }else ar.textContent=s;
      box.append(ar);
      if(sub)box.append(elem("span","wf-caption",sub));
      return box;
    }
    function render(reset){
      buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.case===view)));
      if(reset){
        field("control").textContent=cases[view][0];
        const options=cases[view][1].map((t,i)=>{const o=elem("option","",t);o.value=String(i);return o});
        form.replaceChildren(...options);
      }
      form.value=String(choice);
      detail.checked=extra;
      detail.disabled=view==="bayan"&&choice===1;
      field("check").textContent=view==="bayan"?"Count written lāms only":"Word values";
      const d=data();
      field("source").textContent=d.a;
      field("target").textContent=d.b;
      const rows=field("rows");rows.replaceChildren();
      let equal=0;
      d.x.forEach((s,i)=>{
        const one=view==="bayan",right=d.y[i];
        const u=sum(s)+(one?1:0),v=sum(right)+(one&&!choice&&!extra?30:0);
        const diff=v-u;
        equal+=Number(diff===0);
        const row=elem("div","wf-eq"+(diff?" wf-diff":""));
        const num=elem("div","wf-num");
        const pair=elem("div","wf-pair");
        pair.append(elem("b","wf-a",u),elem("span","",diff?"≠":"="),elem("b","wf-b",v));
        num.append(pair);
        if(diff)num.append(elem("small","",(diff>0?"+":"−")+Math.abs(diff)));
        row.append(group(s,"wf-a",one?"Letters 94 · whole 1":""),num,group(right,"wf-b",one?(choice?"Allāh":"Li’llāh"):""));
        rows.append(row);
      });
      field("score").textContent=equal+" of "+d.x.length+" equal";
      field("note").textContent=d.note;
      field("reading-title").textContent=d.label;
      field("reading-text").textContent=d.text;
      field("reading-text").lang=view==="bayan"?"fa":"ar";
    }
    for(const b of buttons)b.addEventListener("click",()=>{
      if(view===b.dataset.case)return;
      view=b.dataset.case;choice=0;extra=false;render(true);
    });
    form.addEventListener("change",()=>{
      choice=form.value==="1"?1:0;
      if(view==="bayan"&&choice===1)extra=false;
      render(false);
    });
    detail.addEventListener("change",()=>{extra=detail.checked;render(false)});
    render(true);
  })()
