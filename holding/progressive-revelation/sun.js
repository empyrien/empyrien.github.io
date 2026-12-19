// One landscape seen on successive days. The land is drawn only on resize.
// Changing the sun's altitude changes the sky, shadows, windows and reflection.
window.createDaylight = function createDaylight(canvas) {
  const ctx = canvas.getContext('2d', {alpha:false});
  if (!ctx) return null;
  const tau = Math.PI * 2;
  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = x => (1 - Math.cos(Math.PI * clamp(x))) / 2;
  const mix = (a,b,f) => a + (b - a) * f;
  const tone = (a,b,f) => 'rgb(' + a.map((v,i) => Math.round(mix(v,b[i],f))).join(',') + ')';
  const layers = {};
  let width = 0, height = 0, scale, seed, day = 0, phase = 0, running = 0;
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  const horizons = [.51,.45,.55,.49,.43,.52,.46,.55,.5];

  function layer() {
    const image = document.createElement('canvas');
    image.width = canvas.width;
    image.height = canvas.height;
    const g = image.getContext('2d');
    g.scale(scale, scale);
    return g;
  }
  function disc(g,x,y,r,colour) {
    g.fillStyle = colour;
    g.beginPath();
    g.arc(x,y,r,0,tau);
    g.fill();
  }
  function wash(g,x,y,r,stops) {
    const gradient = g.createRadialGradient(x,y,0,x,y,r);
    stops.forEach(([n,c]) => gradient.addColorStop(n,c));
    g.fillStyle = gradient;
    g.fillRect(x-r,y-r,r*2,r*2);
  }
  function shape(g,points,fill) {
    g.beginPath();
    for (const [x,y] of points) g.lineTo(x,y);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  }
  function scenery(night) {
    const g = layer();
    const h = height, w = width, water = h*.707;
    const inlets = night ? ['#413451','#30294b','#262342','#1b1d37','#11172d','#0b1222']
      : ['#e9a17f','#c07b79','#8d5e75','#5b435e','#362f50','#201d37'];
    const lit = night ? ['#65516f','#474060','#393155','#302946'] : ['#ffd096','#f8ab81','#d78a78','#98627a'];
    seed = 655;
    // A succession of ridges, increasingly steep at the edges of the valley.
    function ridge(n) {
      const path = [];
      const peaks = [.17,.32,.43,.54,.7,.79];
      const low = [.58,.64,.72,.79,.92,1.22][n];
      const sample = x => {
        const s = Math.abs(x / w * 2 - 1);
        return h * (low - Math.pow(s, 1.55) * peaks[n]
          + (.016 + .055*s) * (Math.sin(x/h*4+n*3.1) + .45*Math.sin(x/h*10+1.72*n)));
      };
      function branch(x0,y0,x1,y1,rough) {
        if (x1-x0 < 2) { path.push([x0,y0]); return; }
        const middle = (x0+x1)/2;
        const y = (y0+y1)*.5 + rough*(random()-.5);
        branch(x0,y0,middle,y,rough*.63);
        branch(middle,y,x1,y1,rough*.63);
      }
      const blocks = Math.max(10,Math.ceil(w/h*7));
      for (let j=0; j<blocks; j++) {
        const x0 = j*w/blocks, x1 = (j+1)*w/blocks;
        branch(x0,sample(x0),x1,sample(x1),h*(n>=4 ? .014 : .038));
      }
      path.push([w,sample(w)]);
      return path;
    }
    function fillRidge(path,n) {
      const colour = inlets[n];
      shape(g, [...path,[w,h],[0,h]], colour);
      if (n>3) return;
      // Facets pick up light from the valley.
      g.save();
      g.clip();
      for (let j=3; j<path.length-4; j+=2) {
        const [x,y] = path[j];
        const side = x < w/2 ? 1 : -1;
        const [x2,y2] = path[j+side*3];
        if (y2 <= y) continue;
        const size=(.06+random()*.17)*h;
        g.globalAlpha = .12+random()*.58;
        shape(g,[[x,y],[x2,y2],[x+size*.72*side,y+size],[x+size*.2*side,y+size*.41]],lit[n]);
      }
      g.restore();
    }
    function trees(path,n) {
      const c = inlets[n], size = Math.min(h, w*.47);
      for (const [x,y] of path) {
        if (y>=h || random() < .43) continue;
        const ht = size*(n===5 ? .22 : .1)*(.1+Math.pow(random(),5));
        const a = ht*(.045+.052*random());
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(x-a, y+1);
        g.quadraticCurveTo(x-1.35*a,y-ht*.44,x,y-ht);
        g.quadraticCurveTo(x+a*1.6,y-.4*ht,x+a,y+1);
        g.fill();
        disc(g,x,y,a*1.7,c);
      }
    }
    function village(path) {
      const unit = Math.min(h,w*.46)/46;
      for (let i=0; i<path.length; i++) {
        const [x,y] = path[i];
        const band = Math.abs((x/w)-.5);
        if (band < .175 || band > .456 || random()>.28) continue;
        const b = unit*(.65+random()*1.25);
        const top = y - b*(.56+random()*1.35);
        const face = x<w*.5 ? 1:-1;
        g.fillStyle = night ? '#302c42' : '#a36964';
        g.fillRect(x-b*.72,top,b*1.44,y-top+unit);
        g.fillStyle = night ? '#3c344c':'#e6a97b';
        g.fillRect(x,top,b*.72*face,y-top+.35*unit);
        shape(g,[[x-b*.88,top],[x,top-b*.55],[x+b*.88,top]], night ? '#181c35':'#6e394b');
        const luminous = random()>.27;
        g.fillStyle = night && luminous ? '#ffe799':'#4d3850';
        g.fillRect(x+b*.22*face,top+b*.21,Math.max(.8,b*.16),b*.32);
        if (night && luminous) wash(g,x+b*.25*face,top+b*.25,b*1.22,[[0,'#ffb741ac'],[1,'#f9953000']]);
      }
    }
    for (let n=0;n<4;n++) fillRidge(ridge(n), n);
    const sea = g.createLinearGradient(0,water,0,h);
    sea.addColorStop(0,night ? '#433961':'#edac8b');
    sea.addColorStop(.29,night ? '#282946':'#986f87');
    sea.addColorStop(1,night ? '#13162e':'#312a4a');
    g.fillStyle=sea;
    g.fillRect(0,water,w,h-water);
    for (let j=0;j<w*1.5;j++) {
      g.fillStyle = j%2 ? '#fff3d62b' : '#1c10322b';
      g.fillRect(random()*w,water+random()*h*.3,random()*h*.1,.45+random()*.75);
    }
    const bank=ridge(4);
    village(bank);
    trees(bank,4);
    fillRidge(bank,4);
    const near=ridge(5);
    trees(near,5);
    fillRidge(near,5);
    return g.canvas;
  }

  function prepare() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || (w===width && h===height)) return;
    width=w; height=h;
    scale = Math.min(devicePixelRatio || 1, 2, 2900 / w);
    canvas.width = Math.round(w*scale);
    canvas.height = Math.round(h*scale);
    ctx.scale(scale,scale);
    layers.day = scenery(false);
    layers.night = scenery(true);
    const sky = layer();
    seed=432;
    for (let i=0; i<w*.47; i++) {
      const x=random()*w,y=random()*h*.61;
      sky.globalAlpha=.3+.7*random();
      disc(sky,x,y,.29+random()*.75,'#fff7da');
      if (i%23===0) wash(sky,x,y,7,[[0,'#fffcd1aa'],[1,'#fffcd100']]);
    }
    layers.stars=sky.canvas;
    const grain=layer();
    for (let i=0;i<w*h*.11;i++) {
      grain.fillStyle = i%2 ? '#fff7ce17':'#240d3612';
      grain.fillRect(random()*w, random()*h, .85,.85);
    }
    layers.grain=grain.canvas;
    paint();
  }

  function paint() {
    if (!width || !height) return;
    const w=width,h=height;
    const p=phase;
    const night= Math.sin(p*Math.PI)**6;
    const fade=1-night;
    const t=(p+.5)%1;
    const x=w*(horizons[day]+(t-.5)*.83);
    const y=h*(.34 + 1.66*(t-.5)**2);
    const radius=Math.min(.104*h,.061*w);
    const sky = ctx.createLinearGradient(0,0,0,h*.7);
    sky.addColorStop(0,tone([65,50,104],[10,12,38],night));
    sky.addColorStop(.52,tone([227,123,115],[37,30,70],night));
    sky.addColorStop(.94,tone([255,205,137],[109,65,96],night));
    ctx.fillStyle=sky;
    ctx.fillRect(0,0,w,h);
    function stamp(image, opacity=1) {
      if (!opacity) return;
      ctx.globalAlpha=opacity;
      ctx.drawImage(image,0,0,w,h);
      ctx.globalAlpha=1;
    }
    stamp(layers.stars, .28 + night*.72);
    ctx.save();
    ctx.globalAlpha = fade;
    wash(ctx,x,y,h*1.08,[[0,'#fff4b9'],[.16,'#ffca63d9'],[.42,'#fe994d7f'],[1,'#ff974000']]);
    ctx.translate(x,y);
    seed=12;
    for(let i=0;i<112;i++){
      const r = h*(.2+random()*.54);
      shape(ctx,[[0,0],[r,0],[r,r*(.009+random()*.038)]],'#ffeb9d18');
      ctx.rotate(tau/112);
    }
    ctx.restore();
    ctx.globalAlpha=clamp(fade*2.3);
    wash(ctx,x,y,radius*2.8,[[0,'#ffffd2'],[.36,'#fff8af'],[.56,'#fff58d50'],[1,'#ffde7500']]);
    disc(ctx,x,y,radius,'#fffbd3');
    ctx.globalAlpha=1;
    stamp(layers.day);
    stamp(layers.night,night);
    // Reflection breaks into longer strokes towards the viewer.
    seed=344;
    const shine=fade*clamp(1-Math.abs(x/w-.5)*6);
    ctx.save();
    for(let i=0;i<350;i++){
      const d=random();
      const spread=radius*(.55+2.4*d);
      const waterX=x+(random()+random()+random()-1.5)*spread;
      const length=1+random()*spread*.42;
      const bankDistance= Math.abs(waterX/w-.5);
      if (bankDistance > .12 && d>.4) continue;
      ctx.globalAlpha=shine*(1-d*.8)*(.25+.75*random());
      ctx.fillStyle = i%3 ? '#ffe688' : '#ffffdf';
      ctx.fillRect(waterX-length/2,h*(.707+.286*d),length,.6+d*1.6);
    }
    ctx.restore();
    stamp(layers.grain);
    const edge=ctx.createLinearGradient(0,h*.84,0,h);
    edge.addColorStop(0,'#19132900'); edge.addColorStop(1,'#191329');
    ctx.fillStyle=edge;
    ctx.fillRect(0,h*.84,w,h*.16+1);
  }

  // In a browser that loses its drawing context, rebuild the static layers too.
  canvas.addEventListener('contextrestored', () => { width = 0; prepare(); });
  const observer = new ResizeObserver(prepare);
  observer.observe(canvas);
  prepare();
  return {
    select(target, animate, first = false) {
      cancelAnimationFrame(running);
      if (!animate || !height) {
        phase = 0;
        day = target;
        paint();
        return 0;
      }
      // Repeated swipes share the current sunset, so fast scrolling never flashes.
      const from = first ? .5 : phase;
      const start = performance.now();
      const duration = Math.max(420,1460*(1-from));
      function dawn(now) {
        const t=clamp((now-start)/duration);
        phase=from+(1-from)*(from>0 ? t : t*t*(3-2*t));
        if (phase>=.5) day=target;
        if (t===1) phase=0;
        paint();
        if(t<1) running=requestAnimationFrame(dawn);
      }
      running=requestAnimationFrame(dawn);
      return from ? Math.max(0, (.5-from) * 1460) : 665;
    }
  };
};
