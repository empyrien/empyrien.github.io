(()=>{
  const root=document.getElementById("tha-533-reading")
  const el=id=>root.querySelector("#ls-"+id)
  const pairs=[
    ["BH00181 · ¶22","بآيات الحزن"],
    ["BB00038 · ¶8","بآيات الثناء"],
    ["BH01218 · ¶7","بآيات الأحزان"],
    ["BH01542 · ¶7","بيت الحزن"]
  ]
  const weight={"ا":1,"آ":1,"أ":1,"ء":1,"ب":2,"ي":10,"ت":400,"ل":30,"ح":8,"ز":7,"ن":50,"ث":500}
  const counts=[24,24,21,21,21,23,23,24,25,21,23,23,24,22,24,24,23,24,24,22,22,26,25]
  const original=counts.reduce((a,b)=>a+b,0)
  const write=(key,v)=>{el(key).textContent=String(v)}
  function draw(){
    const omit=el("omit").checked
    const letters=s=>Array.from(s).filter(c=>!(omit&&c==="ء"))
    const name=letters("الثاء")
    const title=name.reduce((n,g)=>n+weight[g],0)
    const body=original-(omit?8:0)
    const close=33-(omit?1:0)
    write("name",name.join(""))
    write("count",body)
    write("nameval",title)
    write("close",close)
    write("rest",title-weight["ث"])
    write("diff",body-close)
    write("fit",body===title&&body-close===500?"Both counts agree in this transcription":"Body and difference each fall short by "+(title-body))
    const [source,phrase]=pairs[Number(el("pick").value)]
    write("cite",source)
    write("pair",phrase)
    let total=0,count=0
    const pieces=phrase.split(" ").map(word=>{
      const group=document.createElement("div")
      group.className="ls-word"
      for(const c of letters(word)){
        const cell=document.createElement("div")
        cell.className="ls-glyph"
        const g=document.createElement("b")
        g.lang="ar"
        g.textContent=c
        const n=document.createElement("span")
        n.className="text-small"
        n.dir="ltr"
        n.textContent=String(weight[c])
        cell.append(g,n)
        group.append(cell)
        total+=weight[c]
        count++
      }
      return group
    })
    el("glyphs").replaceChildren(...pieces)
    write("total",total)
    write("length",count)
    write("left",total-count)
  }
  el("pick").addEventListener("change",draw)
  el("omit").addEventListener("change",draw)
  draw()
})()
