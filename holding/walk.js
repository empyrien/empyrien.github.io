// With no script every illustration and caption follows the previous one.
// Enhanced reading changes scenes only on request. Scrolling always moves the page.
(() => {
  const walk = document.querySelector('.walk');
  const panels = [...walk.querySelectorAll('.scene')];
  const last = panels.length - 1;
  const steps = walk.querySelector('.steps');
  const controls = walk.querySelector('.walk-bottom');
  const prev = controls.querySelector('.previous');
  const next = controls.querySelector('.forward');
  const onward = controls.querySelector('.onward');
  const current = controls.querySelector('.current-number');
  const toggle = walk.querySelector('.all-scenes');
  const status = walk.querySelector('.scene-status');
  const sky = walk.querySelector('.day-sky');
  const valley = walk.querySelector('.valley');
  const layers = walk.querySelectorAll('[data-from],[data-through]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const number = n => String(n + 1).padStart(2, '0');
  let index = 0;
  let expanded = false;
  let daylight;

  controls.querySelector('.count').textContent = number(last);
  const buttons = panels.map((panel, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-controls', panel.id);
    button.setAttribute('aria-label', (i + 1) + '. ' + panel.dataset.name);
    const label = document.createElement('span');
    label.textContent = panel.dataset.name;
    button.append(label);
    button.addEventListener('click', () => {
      // A click in WebKit need not focus a button. Keep arrow keys on this row.
      button.focus({preventScroll:true});
      navigate(i);
    });
    steps.append(button);
    return button;
  });

  function select(i, animate = false) {
    index = i;
    panels.forEach((panel, n) => {
      panel.classList.toggle('selected', n === i);
      panel.inert = !expanded && n !== i;
      buttons[n].classList.toggle('passed', n <= i);
      if (i === n) buttons[n].setAttribute('aria-current', 'step');
      else buttons[n].removeAttribute('aria-current');
    });
    const movedBack = document.activeElement === prev;
    const movedForward = document.activeElement === next;
    prev.disabled = i === 0;
    next.hidden = i === last;
    onward.hidden = i !== last;
    current.textContent = number(i);
    if (i < last) next.setAttribute('aria-label', 'Next · ' + panels[i+1].dataset.name);
    if (i > 0) prev.setAttribute('aria-label', 'Previous · ' + panels[i-1].dataset.name);
    if (movedBack && i === 0) buttons[i].focus({preventScroll:true});
    if (movedForward && i === last) onward.focus({preventScroll:true});
    if (valley) {
      valley.classList.toggle('changing', animate && !motion.matches);
      for (const layer of layers) {
        const from = Number(layer.dataset.from || 1);
        const through = Number(layer.dataset.through || panels.length);
        layer.classList.toggle('present', from <= i + 1 && i + 1 <= through);
      }
    }
    daylight?.select(i, animate && !motion.matches);
    if (animate) {
      const text = [...panels[i].querySelectorAll('h3,h4,p')].map(el => el.textContent.trim());
      status.textContent = (i + 1) + ' of ' + panels.length + '. ' + text.join(' ');
    }
  }

  function frameScene() {
    // Keep both controls and the picture in view whenever they fit together.
    const rect = walk.getBoundingClientRect();
    const space = innerHeight - header.offsetHeight;
    if (rect.height <= space && (rect.top < header.offsetHeight - 1 || rect.bottom > innerHeight + 1)) {
      walk.scrollIntoView({block:'center',behavior:'instant'});
    } else if (rect.height > space) {
      const scene = panels[index].getBoundingClientRect();
      if (scene.top < header.offsetHeight || scene.bottom > innerHeight) {
        panels[index].scrollIntoView({block:'center',behavior:'instant'});
      }
    }
  }

  function navigate(i) {
    if (i < 0 || i > last || expanded) return;
    select(i, i !== index);
    history.replaceState(null, '', '#' + panels[i].id);
    frameScene();
  }

  function setExpanded(value) {
    expanded = value;
    walk.classList.toggle('playing', !value);
    toggle.textContent = value ? 'One at a time' : 'Show all';
    toggle.setAttribute('aria-pressed', String(value));
    controls.hidden = value;
    if (valley) valley.hidden = value;
    if (sky) sky.hidden = value;
    select(index);
  }

  prev.addEventListener('click', () => navigate(index-1));
  next.addEventListener('click', () => navigate(index+1));
  controls.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const destination = {ArrowLeft:index-1, ArrowRight:index+1, Home:0, End:last}[event.key];
    if (destination === undefined || !buttons[destination]) return;
    event.preventDefault();
    navigate(destination);
    buttons[destination].focus({preventScroll:true});
  });
  toggle.addEventListener('click', () => {
    setExpanded(!expanded);
    if (!expanded) frameScene();
  });

  // Shareable links and note backlinks must restore both scene and position.
  function followScene() {
    const target = document.getElementById(location.hash.slice(1));
    const i = panels.indexOf(target?.closest('.scene'));
    if (i < 0 || printing) return;
    select(i);
    if (expanded) target.scrollIntoView({block:'center', behavior:'instant'});
    else {
      walk.scrollIntoView({block:'start', behavior:'instant'});
      if (target.matches('.note') && target.getBoundingClientRect().bottom > innerHeight) {
        target.scrollIntoView({block:'center',behavior:'instant'});
      }
    }
    if (target.matches('.note')) target.focus({preventScroll:true});
  }
  window.addEventListener('hashchange', followScene);
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link?.hash && link.hash === location.hash) requestAnimationFrame(followScene);
  });

  toggle.hidden = false;
  setExpanded(false);
  if (sky) daylight = window.createDaylight?.(sky.querySelector('canvas'));
  followScene();
})();
