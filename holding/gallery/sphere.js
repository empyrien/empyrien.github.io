(() => {
  "use strict"
  const $ = s => document.querySelector(s)
  const all = s => [...document.querySelectorAll(s)]
  const views = all("[data-view]"), steps = all(".trail a"), lights = all("[data-light]")
  const canvas = $("#orb"), ctx = canvas.getContext("2d"), sky = $("#sky")
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  const TAU = 2 * Math.PI, {sin,cos} = Math
  const clamp = (v,a,b) => Math.min(Math.max(v,a),b)
  const sequence = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647
  let active = 0, yaw = 0, pitch = 0, width = 0, radius = 0, frame = 0, drag, motion
  const point = (x,y,z) => ({x,y,z})

  // Each reading has its own view. These differences are purely illustrative.
  const arcIndex = Number($(".night").dataset.arc)
  const [incline, bend, bias] = [
    [0,.83,0], [.16,.09,.83], [-.17,.89,-.09], [.08,-.83,0],
    [-.18,.11,-.88], [.18,.98,-.08], [-.07,-.94,-.12]
  ][arcIndex]
  const [lit, middle, shade, haze] = {
    jade:["#197268","#0b4446","#0a2932","#2abda826"],
    blue:["#326d9a","#143e68","#122640","#50a9fd35"],
    amber:["#a6602c","#633825","#2f212c","#f4af6033"],
    plum:["#8a5677","#502e54","#24263d","#e49cd334"]
  }[$(".night").dataset.colour]

  // Two antipodal endpoints. The curve in between stays on the unit sphere.
  function trail(t) {
    const a = Math.PI*t, twist = bend*sin(2*a)+bias
    const along = cos(a), across = sin(a)*sin(twist)
    const u = Math.cos(2.265295 + incline), v = Math.sin(2.265295 + incline)
    return point(u*along - v*across, v*along + u*across, sin(a)*cos(twist))
  }
  const anchors = lights.map((_,i) => trail(i/4))
  const curve = (n,fn) => Array.from({length:n+1},(_,i) => fn(i/n))
  const path = curve(256,trail)
  const grid = [], stars = [], embers = [], random = sequence(1391)
  function tilt(x,y,z) {
    const u = y*.93-z*.36756, v = z*.93+y*.36756
    return point(.93*x-.36756*u, .36756*x+.93*u, v)
  }
  for (let j=-10; j<=10; ++j) {
    const b = j*Math.PI/22
    grid.push({major:j===0, pts:curve(142,t => tilt(cos(b)*cos(TAU*t),sin(b),cos(b)*sin(TAU*t)))})
  }
  for(let j=0;j<18;++j) {
    const b = j*Math.PI/18
    grid.push({major:j===0, pts:curve(142,t => tilt(cos(b)*cos(TAU*t),sin(TAU*t),sin(b)*cos(TAU*t)))})
  }
  for(let i=0;i<4500;++i) {
    const b = random()*TAU, y = random()*2-1, r = Math.sqrt(1-y*y)
    stars.push({p:point(r*cos(b),y,r*sin(b)),size:.24+random()**4*.95})
  }
  for(let i=0;i<2300;++i) {
    const p = trail(random()), fuzz = .13*random()**2
    const drift = () => fuzz*(random()+random()-1)
    embers.push({p:point(p.x+drift(),p.y+drift(),p.z+drift()),size:.32+random()**3*1.18})
  }

  function resizeCanvas(c) {
    const dpr = Math.min(window.devicePixelRatio || 1,2.5)
    const {width:w,height:h} = c.getBoundingClientRect()
    c.width = Math.round(w*dpr)
    c.height = Math.round(h*dpr)
    c.getContext("2d").setTransform(dpr,0,0,dpr,0,0)
    return [w,h]
  }
  function skyArt() {
    const s = sky.getContext("2d"), [w,h] = resizeCanvas(sky)
    const rnd = sequence(341)
    for (let i=0;i<w*h/630;i++) {
      const x=rnd()*w, y=rnd()*h
      s.fillStyle = i%3 ? "#eafbe4" : "#ffe0a8"
      s.globalAlpha = (.12+.6*rnd()**3) * (x<.46*w?.5:1)
      const a=.35+rnd()**5*1.28
      s.fillRect(x,y,a,a)
      if (i%83===7) {
        s.fillRect(x-3,y,7,.7)
        s.fillRect(x,y-3,.7,7)
      }
    }
  }
  function draw() {
    if (!width) return
    const half=width/2, r=radius, unit=width/630
    const cy=cos(yaw), sy=sin(yaw), cp=cos(pitch), sp=sin(pitch)
    function project({x,y,z}) {
      const u=x*cy+z*sy, v=z*cy-x*sy
      return point(u*r,(y*cp-v*sp)*r,y*sp+v*cp)
    }
    ctx.clearRect(0,0,width,width)
    ctx.save()
    ctx.translate(half,half)
    function circle(x,y,rad) {
      ctx.beginPath()
      ctx.arc(x,y,rad,0,TAU)
    }
    function mist(x,y,rad,color) {
      const g=ctx.createRadialGradient(x,y,0,x,y,rad)
      g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+"00")
      ctx.fillStyle=g
      ctx.fillRect(x-rad,y-rad,2*rad,2*rad)
    }
    function ring(rad,style,line=1) {
      ctx.strokeStyle=style;ctx.lineWidth=line
      circle(0,0,rad);ctx.stroke()
    }
    function stroke(pts,front,color,line) {
      ctx.beginPath()
      let pen=false
      for (let i=0;i<pts.length;i++) {
        const p=pts[i]
        if ((p.z>=0)===front) {
          if (pen) ctx.lineTo(p.x,p.y)
          else ctx.moveTo(p.x,p.y)
          pen=true
        } else pen=false
      }
      ctx.lineWidth=line;ctx.strokeStyle=color;ctx.stroke()
    }
    // Backlighting, engraved outer scales and two tilted orbital rings.
    const halo=ctx.createRadialGradient(0,0,.76*r,0,0,1.29*r)
    halo.addColorStop(0,"#0c403900");halo.addColorStop(.44,haze);halo.addColorStop(1,"#0c403900")
    ctx.fillStyle=halo;ctx.fillRect(-half,-half,width,width)
    ring(r*1.12,"#e5d6a948",.62)
    ring(r*1.062,"#cce8cc53",.55)
    for(let i=0;i<180;i++) {
      const t=i*TAU/180, a=r*1.085, b=a+(i%5===0?.028:.009)*r
      ctx.beginPath();ctx.moveTo(a*cos(t),a*sin(t));ctx.lineTo(b*cos(t),b*sin(t))
      ctx.strokeStyle=i%5===0?"#f0e5c190":"#b6e9cd62";ctx.lineWidth=.7;ctx.stroke()
    }
    function orbit(start,opacity) {
      ctx.strokeStyle=opacity;ctx.lineWidth=.72
      ctx.beginPath();ctx.ellipse(0,0,1.31*r,.55*r,-.36,start,start+Math.PI);ctx.stroke()
      ctx.beginPath();ctx.ellipse(0,0,1.25*r,.77*r,1.03,start,start+Math.PI);ctx.stroke()
    }
    orbit(Math.PI,"#f7da9c76")
    const fill=ctx.createRadialGradient(-r*.48,r*.6,.02*r,-r*.19,r*.18,r*1.27)
    fill.addColorStop(0,lit);fill.addColorStop(.43,middle);fill.addColorStop(.76,shade);fill.addColorStop(1,"#041924")
    ctx.fillStyle=fill;circle(0,0,r);ctx.fill()
    ctx.save();ctx.clip()
    mist(r*.56,-r*.88,.97*r,"#ecbb644c")
    mist(-r*.28,-r*.42,.93*r,"#02142598")
    const glass=ctx.createRadialGradient(0,0,.54*r,0,0,r)
    glass.addColorStop(0,"#6dffde00");glass.addColorStop(.85,"#71e5cd13");glass.addColorStop(.98,"#7debd348");glass.addColorStop(1,"#dcfbe896")
    ctx.fillStyle=glass;ctx.fillRect(-r,-r,2*r,2*r)
    for (const meridian of grid) {
      const pts=meridian.pts.map(project)
      stroke(pts,false,"#8ce5d51f",.55)
      stroke(pts,true,meridian.major?"#e6e1b795":"#aee9d657",meridian.major?1:.62)
    }
    for(const star of stars) {
      const p=project(star.p)
      ctx.fillStyle=p.z>0?"#dcffe7a9":"#a2f4dc43"
      const size=star.size*Math.max(.8,unit)
      ctx.fillRect(p.x,p.y,size,size)
    }
    ctx.restore()
    ring(r,"#c9fff5ba",1.15);ring(1.014*r,"#f8e9b75c",.7)
    orbit(0,"#f8db946e")
    const track=path.map(project)
    ctx.setLineDash([3,4]);stroke(track,false,"#ffdaa477",1.4);ctx.setLineDash([])
    stroke(track,true,"#eebf483e",6*unit)
    stroke(track,true,"#fde4a1",Math.max(1.2,1.7*unit))
    for(const spark of embers) {
      const p=project(spark.p)
      if(p.z<-.02) continue
      ctx.fillStyle=spark.size>.86?"#fff2b2d6":"#fae1a380"
      const size=spark.size*Math.max(.84,unit)
      ctx.fillRect(p.x,p.y,size,size)
    }
    anchors.forEach((pt,i) => {
      const {x,y,z}=project(pt), pole=i===0||i===4
      const selected=i+1===active || (active===6 && pole)
      const scale=Math.max(.72,unit)*(selected?1.34:pole?1.05:.84)
      const light=lights[i]
      light.style.transform="translate("+(half+x-22)+"px,"+(half+y-22)+"px)"
      light.style.zIndex=String(25+Math.round(z*20))
      light.classList.toggle("label", (pole && (active===0||active===6) && Math.abs(y)>.49*r && z>-.15) || (selected && active!==6))
      ctx.save();ctx.translate(x,y);ctx.scale(scale,scale)
      ctx.globalAlpha=z<-.08?.48:1
      mist(0,0,47,"#ffb03798");mist(0,0,20,"#ffd674ed")
      ring(13.5,"#ffe8abb8",.94)
      if(selected)ring(20,"#fff5caa2",1)
      ctx.fillStyle="#fff6cf"
      circle(0,0,5.5);ctx.fill()
      for (let k=0;k<4;k++) {
        ctx.rotate(TAU/4);ctx.beginPath();ctx.moveTo(-1.7,0);ctx.lineTo(0,pole?24:17);ctx.lineTo(1.7,0);ctx.fill()
      }
      ctx.restore()
    })
    ctx.restore()
  }
  function resize() {
    width=resizeCanvas(canvas)[0]
    radius=width*.375
    draw()
  }
  function stop() {
    motion=null
    cancelAnimationFrame(frame)
  }
  function turn(a,b) {
    stop()
    if (reduced.matches) {yaw=a;pitch=b;draw();return}
    const dx=Math.atan2(sin(a-yaw),cos(a-yaw)), dy=b-pitch
    motion={x:yaw,y:pitch,start:performance.now()}
    function tick(time) {
      if(!motion) return
      const t=clamp((time-motion.start)/780,0,1), ease=t*t*(3-2*t)
      yaw=motion.x+dx*ease;pitch=motion.y+dy*ease;draw()
      if(t<1) frame=requestAnimationFrame(tick)
      else motion=null
    }
    frame=requestAnimationFrame(tick)
  }
  function focusPoint() {
    if(active===0||active===6) return turn(0,0)
    const {x,y,z}=anchors[active-1]
    const offset = active===1 || active===5 ? .71 : .9
    turn(-Math.atan2(x,z)*offset,Math.asin(y)*offset)
  }
  canvas.addEventListener("pointerdown",e=>{
    if(!e.isPrimary || e.button!==0) return
    stop()
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:yaw,b:pitch}
  })
  canvas.addEventListener("pointermove",e=>{
    if(!drag || e.pointerId!==drag.id) return
    yaw=drag.a+(e.clientX-drag.x)/radius*1.45
    pitch=drag.b-(e.clientY-drag.y)/radius*1.45
    cancelAnimationFrame(frame)
    frame=requestAnimationFrame(draw)
  })
  canvas.addEventListener("lostpointercapture",()=>{drag=null})
  canvas.addEventListener("keydown",e=>{
    const directions={ArrowLeft:[-.22,0],ArrowRight:[.22,0],ArrowUp:[0,.22],ArrowDown:[0,-.22]}
    if(e.key==="Home") {e.preventDefault();turn(0,0);return}
    if(!Object.hasOwn(directions,e.key)) return
    e.preventDefault();stop()
    const [x,y]=directions[e.key]
    yaw+=x;pitch+=y;draw()
  })
  $("#reset").onclick=()=>turn(0,0)

  const captions=["Follow the path", ...lights.slice(1).map(l=>l.textContent), "Both poles", "Start again"]
  function show(index,move=false) {
    active=index
    views.forEach((v,i)=>{v.hidden=i!==index})
    steps.forEach((a,i)=>{
      if(i+1===index) a.setAttribute("aria-current","step")
      else a.removeAttribute("aria-current")
    })
    lights.forEach((l,i)=>l.setAttribute("aria-pressed",String(i+1===index)))
    $(".previous").hidden=$(".overview").hidden=index===0
    $(".next span").textContent=captions[index]
    $(".night").classList.toggle("inside",index!==0)
    focusPoint()
    if(move && window.scrollY>0) window.scrollTo(0,0)
  }
  function visit(index) {
    const hash="#"+views[index].dataset.view
    if(location.hash!==hash) history.pushState(null,"",hash)
    show(index,true)
  }
  function fromHash(move) {
    const index=views.findIndex(v=>v.dataset.view===location.hash.slice(1))
    if(index>=0||!location.hash) show(Math.max(0,index),move)
  }
  lights.forEach((l,i)=>l.onclick=()=>visit(i+1))
  steps.forEach((a,i)=>a.addEventListener("click",e=>{
    if(e.metaKey||e.altKey||e.ctrlKey||e.shiftKey) return
    e.preventDefault();visit(i+1)
  }))
  $(".next").onclick=()=>visit((active+1)%views.length)
  $(".previous").onclick=()=>visit(Math.max(0,active-1))
  for(const link of all('a[href="#sphere"]')) link.onclick=e=>{e.preventDefault();visit(0)}
  window.addEventListener("hashchange",()=>fromHash(true))
  let messageTimer
  $(".copy").onclick=async()=>{
    const url=new URL("#"+views[active].dataset.view,location.href).href
    const note=$(".notice")
    clearTimeout(messageTimer)
    try { await navigator.clipboard.writeText(url);note.textContent="Link copied" }
    catch { note.textContent=url }
    messageTimer=setTimeout(()=>{note.textContent=""},3900)
  }
  // With JavaScript off the same directory is a regular list of links.
  function readingMenu() {
    const drawer = document.createElement("dialog")
    if(!drawer.showModal) return
    const open=$(".open-readings"), items=all(".catalogue a"), search=$(".filter input")
    const normalize=s=>s.normalize("NFKD").replace(/[\u0300-\u036f’‘'‑-]/g,"").toLowerCase()
    const keys=items.map(a=>normalize(a.textContent+" "+a.dataset.books))
    drawer.setAttribute("aria-labelledby","catalogue-title")
    drawer.id="reader-menu"
    document.body.append(drawer)
    drawer.append($("#readings"))
    open.setAttribute("aria-haspopup","dialog")
    open.setAttribute("aria-controls",drawer.id)
    const filter=()=>{
      const words=normalize(search.value).trim().split(/\s+/)
      items.forEach((a,i)=>a.hidden=!words.every(w=>keys[i].includes(w)))
      $(".empty").hidden=items.some(a=>!a.hidden)
      drawer.scrollTop=0
    }
    search.addEventListener("input",filter)
    search.addEventListener("keydown",event=>{
      if(event.key==="Escape"){event.preventDefault();drawer.close();return}
      if(event.key==="Enter"){
        const visible=items.filter(a=>!a.hidden)
        if(visible.length===1) visible[0].click()
      }
    })
    function launch() {
      if(drawer.open) return
      search.value="";filter()
      drawer.showModal()
      if(matchMedia("(pointer:fine)").matches) search.focus({preventScroll:true})
      drawer.scrollTop=0
    }
    open.addEventListener("click",event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey) return
      event.preventDefault();launch()
    })
    $(".close").onclick=()=>drawer.close()
    drawer.addEventListener("click",e=>{if(e.target===drawer)drawer.close()})
    drawer.addEventListener("close",()=>{
      if(location.hash==="#readings")history.replaceState(null,"",location.pathname+location.search)
      open.focus({preventScroll:true})
    })
    window.addEventListener("hashchange",()=>{
      if(location.hash==="#readings") launch()
      else if(drawer.open)drawer.close()
    })
    if(location.hash==="#readings") launch()
  }
  if(!ctx || !window.ResizeObserver) return
  all(".js").forEach(el=>el.classList.remove("js"))
  document.documentElement.classList.add("ready")
  show(0);fromHash(false);readingMenu()
  new ResizeObserver(resize).observe($(".stage"))
  new ResizeObserver(skyArt).observe($(".night"))
})()
