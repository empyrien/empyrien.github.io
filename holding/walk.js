// The document itself scrolls. A sticky stage turns the distance into scenes.
// The HTML stays in reading order, including in list view and on paper.
(() => {
  const walk = document.querySelector('.walk');
  const stage = walk.querySelector('.stage');
  const scenes = walk.querySelector('.scenes');
  const panels = [...scenes.querySelectorAll('.scene')];
  const last = panels.length - 1;
  const steps = walk.querySelector('.steps');
  const nav = walk.querySelector('.walk-nav');
  const prev = nav.querySelector('.previous');
  const next = nav.querySelector('.forward');
  const current = nav.querySelector('.current-number');
  const toggle = walk.querySelector('.all-scenes');
  const help = walk.querySelector('.walk-help');
  const sky = walk.querySelector('.day-sky');
  const valley = walk.querySelector('.valley');
  const layers = walk.querySelectorAll('[data-from],[data-through]');
  const announcement = document.createElement('span');
  announcement.className = 'scene-status';
  announcement.setAttribute('role', 'status');
  announcement.setAttribute('aria-atomic', 'true');
  nav.append(announcement);
  const number = n => String(n + 1).padStart(2, '0');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const sunIcon = '<svg class="light" viewBox="-14 -14 28 28" aria-hidden="true"><circle r="6.5"/><path d="M0 -14v5M7 -12l-2.5 4.3M12 -7l-4.3 2.5M14 0H9M12 7 7.7 4.5M7 12 4.5 7.7M0 14V9M-7 12l2.5-4.3M-12 7l4.3-2.5M-14 0h5M-12-7l4.3 2.5M-7-12l2.5 4.3"/></svg>';
  let index = -1, playing = false, travel = 0, inset = 0, frame = 0;
  let light = null, pinned = null, measuredWidth = 0;
  let settling = false;
  const printMedia = matchMedia('print');
  nav.querySelector('.count').textContent = number(last);
  const buttons = panels.map((panel, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-controls', panel.id);
    b.setAttribute('aria-label', (i + 1) + '. ' + panel.dataset.name);
    if (sky) {
      b.innerHTML = sunIcon;
      b.append(panel.dataset.name + ' ');
      const detail = document.createElement('small');
      detail.textContent = panel.dataset.principle;
      b.append(detail);
      b.setAttribute('aria-label', (i + 1) + '. ' + panel.dataset.name + ' ' + panel.dataset.principle);
    } else if (valley) {
      b.textContent = panel.dataset.name;
    } else {
      b.title = panel.dataset.name;
      if (panel.dataset.milestone) {
        const label = document.createElement('span');
        label.textContent = panel.dataset.milestone;
        b.append(label);
        b.setAttribute('aria-label', (i + 1) + '. ' + label.textContent + '. ' + b.title);
      }
    }
    b.addEventListener('click', () => go(i));
    steps.append(b);
    return b;
  });

  function show(i, animate = true) {
    if (!playing || i === index) return;
    const prior = index;
    index = i;
    panels.forEach((panel, n) => {
      panel.classList.toggle('selected', n === i);
      panel.inert = n !== i;
      const button = buttons[n];
      button.classList.toggle('passed', n <= i);
      if (n === i) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    current.textContent = number(i);
    if (valley) {
      valley.classList.toggle('changing', animate && prior >= 0 && !motion.matches);
      for (const layer of layers) {
        const from = Number(layer.dataset.from || 1);
        const through = Number(layer.dataset.through || panels.length);
        layer.classList.toggle('present', from <= i + 1 && i + 1 <= through);
      }
    }
    if (prior >= 0 && animate) {
      const scene = panels[i];
      announcement.textContent = (i + 1) + ' of ' + panels.length + '. ' + scene.dataset.name +
        (sky || valley ? '. ' + scene.querySelector('h3').textContent : '');
    }
    steps.style.setProperty('--complete', (100 * i / last) + '%');
    prev.setAttribute('aria-disabled', String(!i));
    next.setAttribute('aria-disabled', String(i === last));
    if (light) {
      const delay = light.select(i, animate && prior >= 0 && !motion.matches);
      stage.style.setProperty('--sunrise', delay + 'ms');
    }
  }

  function measure() {
    if (!playing || printMedia.matches) return;
    const oldTravel = travel;
    const oldInset = inset;
    inset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const available = innerHeight - inset;
    // Keep the complete content available at high zoom and on short displays.
    const excess = Math.max(0, stage.offsetHeight - available);
    if (excess > 0) inset -= excess;
    stage.style.setProperty('--adjust', excess + 'px');
    // A second visit to the same fragment triggers native scrolling without
    // hashchange. Align the whole stage, including the picture above the text.
    const offset = scenes.getBoundingClientRect().top - stage.getBoundingClientRect().top;
    stage.style.setProperty('--scene-offset', (offset - excess) + 'px');
    travel = Math.round(Math.max(300, Math.min(620, stage.offsetHeight * .61))) * last;
    walk.style.setProperty('--travel', travel + 'px');
    // Resizing moves the top of the story and changes the length of each step.
    // Preserve the reader’s position only while the stage is pinned.
    if (pinned !== null && (travel !== oldTravel || measuredWidth !== innerWidth || oldInset !== inset)) {
      place(pinned);
    }
    measuredWidth = innerWidth;
  }
  function place(fraction) {
    const distance = walk.getBoundingClientRect().top - inset + travel * fraction;
    window.scrollBy({top:distance, behavior:'instant'});
  }
  function remember(i) {
    const fragment = '#' + panels[i].id;
    if (location.hash !== fragment) history.replaceState(history.state, '', fragment);
  }
  function readScroll() {
    frame = 0;
    if (!playing || !travel || settling || printMedia.matches) return;
    const start = walk.getBoundingClientRect().top;
    const position = (inset - start) / travel;
    const target = Math.min(last, Math.max(0, Math.round(last * position)));
    const active = position >= -.001 && position <= 1.001;
    const moving = index >= 0 && index !== target;
    const passingEdge = pinned !== null && location.hash === '#' + panels[index]?.id;
    pinned = active ? Math.max(0, Math.min(position, 1)) : null;
    // Keep a link to the current scene without adding a history entry per step.
    if (moving && (active || passingEdge) && (target !== 0 || location.hash !== '#' + walk.id)) {
      remember(target);
    }
    show(target, position > 0 && position < 1.1);
  }
  function requestUpdate() {
    if (playing && !frame) frame = requestAnimationFrame(readScroll);
  }
  function go(i, save = true, animate = true) {
    if (i < 0 || i > last || !playing) return;
    // Jump directly so a selection never plays all the intervening dawns.
    pinned = i / last;
    place(pinned);
    show(i, animate);
    if (save) remember(i);
  }
  function followFragment(animate = true) {
    if (!playing) return;
    const target = document.getElementById(location.hash.slice(1));
    const i = panels.indexOf(target?.closest('.scene'));
    if (i >= 0) go(i, false, animate);
  }
  function setMode(on) {
    playing = on;
    pinned = null;
    walk.classList.toggle('playing', on);
    steps.hidden = nav.hidden = help.hidden = !on;
    toggle.textContent = on ? 'Show all' : 'Play on scroll';
    toggle.setAttribute('aria-pressed', String(!on));
    if (sky) sky.hidden = !on;
    if (valley) valley.hidden = !on;
    if (on) {
      measure();
      if (sky && !light) {
        light = window.createDaylight?.(sky.querySelector('canvas'));
        if (!light) sky.classList.add('sun-still');
      }
      index = -1;
      readScroll();
    } else {
      panels.forEach(p => { p.inert = false; });
    }
  }

  prev.addEventListener('click', () => go(index - 1));
  next.addEventListener('click', () => go(index + 1));
  steps.addEventListener('keydown', event => {
    const active = buttons.indexOf(event.target);
    const i = { ArrowLeft:active - 1, ArrowRight:active + 1, Home:0, End:last }[event.key];
    if (i === undefined || !buttons[i]) return;
    event.preventDefault();
    buttons[i].focus({preventScroll:true});
    go(i);
  });
  toggle.addEventListener('click', () => {
    const previous = index;
    setMode(!playing);
    if (playing) go(previous, false, false);
    else panels[previous].scrollIntoView({block:'center',behavior:'instant'});
    window.updateHeader?.();
  });
  window.addEventListener('scroll', requestUpdate, {passive:true});
  window.addEventListener('hashchange', () => followFragment());
  // Clicking an already active hash does not fire hashchange.
  document.addEventListener('click', event => {
    const anchor = event.target.closest('a[href^="#"]');
    if (playing && anchor?.hash && anchor.hash === location.hash) requestAnimationFrame(() => followFragment());
  });
  window.addEventListener('beforeprint', () => panels.forEach(p => { p.inert = false; }));
  window.addEventListener('afterprint', () => {
    if (playing) panels.forEach((p,n) => { p.inert = n !== index; });
  });
  toggle.hidden = false;
  setMode(true);
  const initialHash = location.hash;
  if (document.getElementById(initialHash.slice(1))?.closest('.scene')) {
    settling = true;
    // The browser can scroll to the fragment again after deferred scripts.
    // Restore the actual scroll distance for that scene, unless the reader moved.
    const stop = () => { settling = false; };
    const inputs = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
    inputs.forEach(type => window.addEventListener(type, stop, {passive:true}));
    followFragment(false);
    window.addEventListener('load', () => requestAnimationFrame(() => {
      inputs.forEach(type => window.removeEventListener(type, stop));
      if (settling && location.hash === initialHash) {
        measure();
        followFragment(false);
      }
      settling = false;
    }), {once:true});
  }
  if (light) {
    const entrance = new IntersectionObserver(events => {
      if (!events.some(e => e.isIntersecting)) return;
      if (playing && index === 0 && !motion.matches) light.select(0, true, true);
      entrance.disconnect();
    }, {threshold:.18});
    entrance.observe(sky);
    motion.addEventListener('change', () => {
      if (!motion.matches) return;
      light.select(index, false);
      stage.style.setProperty('--sunrise', '0ms');
    });
  }
  const observer = new ResizeObserver(() => {
    if (playing && !printMedia.matches) { measure(); requestUpdate(); }
  });
  observer.observe(stage);
  window.addEventListener('resize', () => { measure(); requestUpdate(); });
  window.updateHeader?.();
})();
