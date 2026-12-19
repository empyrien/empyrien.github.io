// One landscape seen on successive days. The land is drawn only on resize.
// Changing the sun's altitude changes the sky, sunlight and reflection.
window.createDaylight = function createDaylight(canvas) {
  const ctx = canvas.getContext('2d', {alpha:false});
  if (!ctx) return null;
  const tau = Math.PI * 2;
  const clamp = x => Math.max(0, Math.min(1, x));
  const mix = (a,b,f) => a + (b - a) * f;
  const tone = (a,b,f) => 'rgb(' + a.map((v,i) => Math.round(mix(v,b[i],f))).join(',') + ')';
  const layers = {};
  let width = 0, height = 0, scale, day = 0, phase = 0, running = 0;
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
  // The distant ridge meets the same winding river as the cover. The sky and
  // the reflection move independently, so the valley stays still between days.
  const river = new Path2D('M607 202 C644 206 669 213 640 219 C614 224 537 231 565 237 C605 246 768 254 695 271 C653 280 494 296 488 310 C482 323 586 337 725 350 H543 C273 298 555 285 662 266 C722 255 562 249 542 238 C524 228 610 223 634 218 C661 213 629 206 607 202 Z');
  function scenery(night) {
    const g = layer();
    const hills = night
      ? ['#543c65','#412f5d','#322650','#281f45','#1a1736','#12112b']
      : ['#f37967','#d55e6f','#a2446d','#773360','#46214c','#271735'];
    const fill = (path, colour) => {
      g.fillStyle = colour;
      g.fill(new Path2D(path));
    };
    g.save();
    g.scale(width / 1200, height / 350);
    const cloud = night ? '#64496655' : '#ffb07570';
    fill('M0 66 C140 68 158 148 395 151 C205 163 150 93 0 110Z',cloud);
    fill('M1200 47 C1010 72 962 138 821 133 C987 151 1058 77 1200 84Z',cloud);
    fill('M1200 108 C1100 114 1026 161 802 168 C991 168 1083 150 1200 128Z',cloud);
    fill('M0 112 C183 125 168 164 364 166 S518 203 608 201 C723 201 763 147 881 156 S1114 117 1200 102 V350 H0Z',hills[0]);
    fill('M0 98 Q117 166 288 170 C456 174 458 204 630 202 C800 200 868 154 973 159 C1084 162 1162 130 1200 125 V350 H0Z',hills[1]);
    fill('M0 111 Q107 131 204 179 C330 240 407 176 642 218 C802 240 846 182 1036 167 Q1100 163 1200 123 V350 H0Z',hills[2]);
    fill('M1200 133 C1109 164 1076 210 946 214 C833 215 796 235 631 238 C469 239 416 215 246 223 Q104 224 0 165 V350 H1200Z',hills[3]);
    fill('M0 195 C156 182 146 243 325 248 S456 283 610 286 C765 286 823 234 948 228 C1057 222 1122 173 1200 190 V350 H0Z',hills[4]);
    fill('M0 213 C162 269 253 237 458 315 L650 350 H0Z M1200 194 C1135 207 1069 255 990 266 Q884 280 684 350 H1200Z',hills[5]);
    const gleam = g.createLinearGradient(0,203,0,350);
    gleam.addColorStop(0,night ? '#af88a0' : '#fff7a6');
    gleam.addColorStop(.48,night ? '#765e95' : '#ffb45e');
    gleam.addColorStop(1,night ? '#2e2353' : '#da6564');
    g.fillStyle = gleam;
    g.fill(river);
    g.restore();
    // Cypress silhouettes retain their proportions in a very wide or tall sky.
    for (const [x,y,size] of [[.081,.721,.22],[.112,.739,.154],[.851,.814,.11],[.88,.773,.176],[.911,.754,.32]]) {
      const unit = Math.min(height,width*.56)*size;
      g.save();
      g.translate(x*width,y*height);
      g.scale(unit,unit);
      fill('M0 -1 C.048 -.84 .096 -.15 .018 -.126 L.02 0 H-.02 L-.015 -.126 C-.104 -.179 -.04 -.826 0 -1Z',hills[5]);
      g.restore();
    }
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
    for (const [x,y,r] of [
      [.06,.103,1.1],[.113,.087,.7],[.16,.24,.8],[.205,.281,1.1],[.25,.14,1.3],
      [.316,.21,.8],[.363,.075,1.2],[.421,.15,.66],[.494,.087,1],[.535,.21,.8],
      [.627,.155,1.1],[.679,.25,.8],[.723,.084,.95],[.77,.158,.66],[.832,.239,1.3],
      [.853,.189,.75],[.925,.072,1],[.96,.148,.85]
    ]) {
      if (r > 1) wash(sky,x*w,y*h,7,[[0,'#fffcd1aa'],[1,'#fffcd100']]);
      disc(sky,x*w,y*h,r,'#fff7da');
    }
    layers.stars=sky.canvas;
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
    sky.addColorStop(0,tone([58,21,78],[10,12,38],night));
    sky.addColorStop(.52,tone([201,72,106],[37,30,70],night));
    sky.addColorStop(.94,tone([255,166,92],[109,65,96],night));
    ctx.fillStyle=sky;
    ctx.fillRect(0,0,w,h);
    function stamp(image, opacity=1) {
      if (!opacity) return;
      ctx.globalAlpha=opacity;
      ctx.drawImage(image,0,0,w,h);
      ctx.globalAlpha=1;
    }
    stamp(layers.stars, .12 + night*.88);
    ctx.save();
    ctx.globalAlpha = fade;
    wash(ctx,x,y,h*1.08,[[0,'#fff4b9'],[.16,'#ffca63d9'],[.42,'#fe994d7f'],[1,'#ff974000']]);
    ctx.restore();
    ctx.globalAlpha=clamp(fade*2.3);
    wash(ctx,x,y,radius*2.8,[[0,'#ffffd2'],[.36,'#fff8af'],[.56,'#fff58d50'],[1,'#ffde7500']]);
    disc(ctx,x,y,radius,'#fffbd3');
    ctx.globalAlpha=1;
    stamp(layers.day);
    stamp(layers.night,night);
    ctx.save();
    ctx.scale(w/1200,h/350);
    ctx.clip(river);
    ctx.globalAlpha = fade;
    wash(ctx,x/w*1200,242,174,[[0,'#fffcd6e0'],[.5,'#ffcd5a72'],[1,'#ffcd5a00']]);
    ctx.restore();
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
