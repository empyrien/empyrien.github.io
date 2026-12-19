// Both biblical passages are in the HTML for print and non-scripted readers.
const explorer = document.querySelector('.explorer');
const choices = explorer.querySelector('.choices');
const canvas = explorer.querySelector('.skyline');
const readings = Array.from(explorer.querySelectorAll('.reading'));

function draw(parent, type, attributes = {}) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', type);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
  parent.append(el);
  return el;
}

function constellation() {
  const svg = draw(canvas, 'svg', {viewBox:'-205 -205 410 410',fill:'none'});
  const rings = draw(svg,'g',{stroke:'currentColor','stroke-width':'.7'});
  for (const r of [67, 76, 186, 192]) draw(rings,'circle',{r, opacity:'.6'});
  draw(rings,'circle',{r:180,'stroke-dasharray':'1 6.34','stroke-width':'6',opacity:'.38'});
  const threads = draw(svg,'g',{class:'threads',stroke:'currentColor',opacity:'.38'});
  const points = Array.from({length:77}, () => draw(svg,'path',{
    d:'M0 -7 Q.7 -.7 5 0 Q.7 .7 0 7 Q-.7 .7 -5 0 Q-.7 -.7 0 -7',
    fill:'currentColor',class:'spark'
  }));
  draw(svg,'text',{'text-anchor':'middle',y:15,fill:'currentColor'}).textContent = '77';
  return i => {
    canvas.classList.toggle('gentle-light',i===1);
    threads.replaceChildren();
    for (let j=0; j<11; j++) {
      draw(threads,'path',{d:i ? 'M0 -76 C-70 -190 70 -190 0 -76' : 'M0 -76 L0 -172 L58 -53',
        transform:'rotate('+ (j*360/11) +')'});
    }
    points.forEach((point,n) => {
      const j = Math.floor(n/7), k = n%7;
      const r = i ? 116 + 42 * Math.cos((k-3)*.76) : 85+k*14;
      const degrees = j*360/11 + (i ? 11*Math.sin((k-3)*.76) : 0);
      point.style.transform = 'rotate('+degrees+'deg) translateY(-'+r+'px) scale('+(i ? 1.26 : .65+.17*k)+')';
    });
  };
}

const render = constellation();
const buttons = readings.map((panel, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = panel.dataset.label;
  button.setAttribute('aria-controls', panel.id);
  button.addEventListener('click', () => {
    chooseReading(i);
    history.replaceState(null, '', '#'+panel.id);
  });
  choices.append(button);
  return button;
});

function chooseReading(i) {
  render(i);
  readings.forEach((el,n) => {
    el.hidden = n !== i;
    buttons[n].setAttribute('aria-pressed',String(n === i));
  });
  updateHeader();
}
function followFragment() {
  const panel = document.getElementById(location.hash.slice(1))?.closest('.reading');
  if (!panel) return;
  chooseReading(readings.indexOf(panel));
  explorer.scrollIntoView({block:'center',behavior:'instant'});
}

choices.hidden = canvas.hidden = false;
chooseReading(0);
followFragment();
window.addEventListener('hashchange', followFragment);
