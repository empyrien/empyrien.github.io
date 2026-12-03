const plane = {width: 1000, height: 690};
const colors = ['#7bd6b1', '#91bafc', '#e4bd78', '#eaa5cc', '#6ed5ce', '#ef9f81', '#a9b6db', '#bca4f3'];
const bound = (n, low, high) => Math.max(low, Math.min(high, n));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function settlePositions(positions, relationships) {
  const points = [...positions.values()];
  for (let pass = 0; pass < 72; pass++) {
    for (const point of points) {
      point.x += (point.anchorX - point.x) * .035;
      point.y += (point.anchorY - point.y) * .035;
    }
    for (const {topics: [first, second]} of relationships) {
      const a = positions.get(first);
      const b = positions.get(second);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.max(1, Math.hypot(dx, dy));
      const sameTheme = a.themeIndex === b.themeIndex;
      const spring = (distance - (sameTheme ? 57 : 185)) / distance * (sameTheme ? .028 : .005);
      a.x += dx * spring;
      a.y += dy * spring;
      b.x -= dx * spring;
      b.y -= dy * spring;
    }
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const a = points[i];
        const b = points[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.max(.01, Math.hypot(dx, dy));
        if (distance >= 37) continue;
        const separation = (37 - distance) / distance * .25;
        a.x -= dx * separation;
        a.y -= dy * separation;
        b.x += dx * separation;
        b.y += dy * separation;
      }
    }
    for (const point of points) {
      point.x = Math.min(plane.width - 28, Math.max(28, point.x));
      point.y = Math.min(plane.height - 28, Math.max(28, point.y));
    }
  }
}

function glow(color) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 128;
  const ctx = tile.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, color + '32');
    gradient.addColorStop(1, color + '00');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
  }
  return tile;
}

export function createTopicMap({entries, groups, connections, relationships, start, select, overview}) {
  const map = document.querySelector('#graph-map');
  const nodes = document.querySelector('#graph-nodes');
  const themeLayer = document.querySelector('#graph-themes');
  const tooltip = document.querySelector('#graph-tooltip');
  const canvas = document.querySelector('#graph-lines');
  const ctx = canvas.getContext('2d');
  const zoomIn = document.querySelector('#graph-zoom-in');
  const zoomOut = document.querySelector('#graph-zoom-out');
  const scaleText = document.querySelector('#graph-scale');
  const fit = document.querySelector('#graph-fit');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const positions = new Map();
  const themes = [];
  const camera = {zoom: 1, x: 0, y: 0};
  const size = {w: 0, h: 0};
  const pointers = new Map();
  let selected, hovered, keyboard = start, gesture, transition, frame = 0;
  let nativeGesture;

  for (const [themeIndex, group] of groups.entries()) {
    const color = colors[themeIndex % colors.length];
    const label = document.createElement('button');
    label.type = 'button';
    label.dataset.theme = themeIndex;
    label.textContent = group.querySelector('h3').textContent;
    label.setAttribute('aria-label', 'Zoom to ' + label.textContent);
    label.style.setProperty('--node-color', color);
    themeLayer.append(label);
    const members = [];
    const angle = -Math.PI / 2 + (themeIndex - 1) * 2 * Math.PI / Math.max(1, groups.length - 1);
    const cx = plane.width / 2 + (themeIndex ? 342 * Math.cos(angle) : 0);
    const cy = plane.height / 2 + (themeIndex ? 222 * Math.sin(angle) : 0);
    for (const [i, row] of [...group.querySelectorAll('tr[data-domain]')].entries()) {
      const id = row.id;
      const x = cx + 20 * Math.sqrt(i) * Math.cos(i * 2.399963);
      const y = cy + 20 * Math.sqrt(i) * Math.sin(i * 2.399963);
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'graph-dot';
      dot.dataset.topic = id;
      dot.tabIndex = id === start ? 0 : -1;
      dot.setAttribute('aria-label', entries.get(id).title);
      dot.style.setProperty('--node-color', color);
      dot.style.setProperty('--size', Math.min(13, 6 + connections.get(id).length) + 'px');
      const title = document.createElement('span');
      title.className = 'node-title';
      title.textContent = entries.get(id).title;
      dot.append(title);
      nodes.append(dot);
      const point = {x, y, anchorX: x, anchorY: y, themeIndex, dot, color, id};
      positions.set(id, point);
      members.push(point);
    }
    themes.push({label, members, color, glow: glow(color)});
  }
  settlePositions(positions, relationships);
  const labelOrder = [...positions.values()].sort((a, b) => connections.get(b.id).length - connections.get(a.id).length);
  const edges = relationships.map(({topics: [a, b]}) => [positions.get(a), positions.get(b)]);

  // Choose a clear patch near each cluster for its title, including on narrow screens.
  function placeThemeNames() {
    const used = [];
    for (const theme of themes) {
      const width = theme.label.offsetWidth, height = theme.label.offsetHeight;
      const cx = theme.center.x, cy = theme.center.y;
      let bestScore = Infinity, best;
      for (let r = 0; r <= 150; r += 15) {
        for (let i = 0; i < 16; i++) {
          const a = i * Math.PI / 8;
          const x = bound(cx + r * Math.cos(a), width / 2 + 4, size.w - width / 2 - 4);
          const y = bound(cy + r * Math.sin(a), height / 2 + 4, size.h - height / 2 - 4);
          let score = Math.hypot(x - cx, y - cy);
          for (const p of positions.values()) {
            const dx = Math.abs(p.base.x - x) - width / 2;
            const dy = Math.abs(p.base.y - y) - height / 2;
            if (dx < 7 && dy < 7) score += 180 + 4 * (7 - Math.max(dx, dy));
          }
          for (const box of used) {
            if (Math.abs(box.x - x) < (box.width + width) / 2 + 4 &&
                Math.abs(box.y - y) < (box.height + height) / 2 + 4) score += 4000;
          }
          if (score < bestScore) { bestScore = score; best = {x, y, width, height}; }
          if (!r) break;
        }
      }
      theme.labelPoint = best;
      used.push(best);
    }
  }

  function layout() {
    const {w, h} = size;
    const portrait = h > w;
    const worldW = portrait ? plane.height : plane.width;
    const worldH = portrait ? plane.width : plane.height;
    const scale = Math.min((w - 22) / worldW, (h - 24) / worldH);
    const xScale = Math.min((w - 22) / worldW, scale * 1.3);
    const yScale = Math.min((h - 24) / worldH, scale * 1.3);
    for (const p of positions.values()) {
      const dx = p.x - plane.width / 2, dy = p.y - plane.height / 2;
      p.base = {x: w / 2 + (portrait ? dy : dx) * xScale, y: h / 2 + (portrait ? -dx : dy) * yScale};
    }
    for (const theme of themes) {
      const members = theme.members;
      theme.center = {
        x: members.reduce((sum, p) => sum + p.base.x, 0) / members.length,
        y: members.reduce((sum, p) => sum + p.base.y, 0) / members.length,
      };
      theme.label.style.maxWidth = Math.min(w * .43, 240) + 'px';
    }
    if (!selected) {
      placeThemeNames();
      map.style.setProperty('--label-width', Math.min(185, w * .43) + 'px');
      map.classList.add('measure-titles');
      for (const p of labelOrder) {
        const title = p.dot.firstElementChild;
        p.labelSize = {width: title.offsetWidth, height: title.offsetHeight};
      }
      map.classList.remove('measure-titles');
      return;
    }

    // Reserve labeled positions for every neighbor. Background topics keep their geography.
    const root = positions.get(selected);
    const neighbors = connections.get(selected).map(({id}) => positions.get(id));
    const center = {x: w / 2, y: h / 2 - 12};
    const compact = h < 310 && w > h;
    const narrow = !compact && w < 560 && h > w * .82;
    map.classList.toggle('compact-neighbors', compact);
    const slots = [];
    const half = Math.ceil(neighbors.length / 2);
    for (let i = 0; i < neighbors.length; i++) {
      const second = i >= half, index = second ? i - half : i;
      const count = second ? neighbors.length - half : half;
      if (narrow) {
        const row = Math.floor(index / 2), rows = Math.ceil(count / 2);
        const paired = index % 2 || index + 1 < count;
        const y = .06 + (row + .38) / rows * .33 + (second ? .54 : 0);
        slots.push({x: w * (paired ? (index % 2 ? .75 : .25) : .5), y: h * y - 8});
      } else if (compact) {
        slots.push({x: w * (second ? .62 : .38), y: h * (index + .5) / count});
      } else {
        slots.push({x: w * (second ? .8 : .2), y: h * (.09 + (index + .5) / count * .78) - 10});
      }
    }
    const angle = (p, origin) => Math.atan2(p.y - origin.y, p.x - origin.x);
    slots.sort((a, b) => angle(a, center) - angle(b, center));
    neighbors.sort((a, b) => angle(a.base, root.base) - angle(b.base, root.base));
    root.base = center;
    neighbors.forEach((p, i) => {
      p.base = slots[i];
      p.dot.classList.toggle('label-left', p.base.x < center.x);
      p.dot.classList.toggle('label-right', p.base.x >= center.x);
    });
    map.style.setProperty('--side-label-width', (w * .38 - 14) + 'px');
    map.style.setProperty('--label-width', Math.min(w * (narrow ? .46 : .26), 235) + 'px');
  }

  function screen(p) {
    return {x: (p.x - size.w / 2) * camera.zoom + size.w / 2 + camera.x,
      y: (p.y - size.h / 2) * camera.zoom + size.h / 2 + camera.y};
  }

  function showZoomLabels() {
    const occupied = themes.map(t => ({...t.labelPoint, ...screen(t.labelPoint)}));
    for (const p of positions.values()) occupied.push({...p.pixel, width: 13, height: 13});
    for (const p of labelOrder) {
      const {width, height} = p.labelSize;
      const {x, y} = p.pixel;
      let placement = '';
      if (camera.zoom >= 1.65 && x > width / 2 && x < size.w - width / 2) {
        for (const side of ['below', 'above']) {
          const cy = y + (side === 'below' ? 1 : -1) * (12 + height / 2);
          if (cy - height / 2 < 2 || cy + height / 2 > size.h - 2) continue;
          if (occupied.some(box => Math.abs(box.x - x) < (box.width + width) / 2 + 2 &&
              Math.abs(box.y - cy) < (box.height + height) / 2 + 2)) continue;
          occupied.push({x, y: cy, width, height});
          placement = side;
          break;
        }
      }
      if (p.dot.dataset.caption !== placement) p.dot.dataset.caption = placement;
    }
  }

  function draw(time) {
    frame = 0;
    if (!size.w || !size.h || !map.clientWidth) return;
    const {w, h} = size;
    const amount = transition ? 1 - (1 - bound((time - transition.time) / 320, 0, 1)) ** 3 : 1;
    for (const p of positions.values()) {
      const dest = screen(p.base);
      if (transition && amount < 1) {
        const from = transition.from.get(p.id);
        dest.x = from.x + (dest.x - from.x) * amount;
        dest.y = from.y + (dest.y - from.y) * amount;
      }
      p.pixel = dest;
      p.dot.style.left = dest.x + 'px';
      p.dot.style.top = dest.y + 'px';
    }
    if (amount === 1) transition = null;
    const density = Math.min(devicePixelRatio || 1, 2);
    if (ctx) {
      const width = Math.round(w * density), height = Math.round(h * density);
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      ctx.setTransform(density, 0, 0, density, 0, 0);
      ctx.clearRect(0, 0, w, h);
    }
    for (const theme of themes) {
      if (!selected) {
        const point = screen(theme.labelPoint);
        theme.label.style.left = point.x + 'px';
        theme.label.style.top = point.y + 'px';
      }
      if (ctx) {
        const point = screen(theme.center);
        const r = Math.min(w, h) * .23 * Math.sqrt(camera.zoom);
        ctx.globalAlpha = selected ? .38 : 1;
        ctx.drawImage(theme.glow, point.x - r, point.y - r, r * 2, r * 2);
      }
    }
    if (ctx) {
      for (const active of [false, true]) {
        for (const [a, b] of edges) {
          const connected = selected === a.id || selected === b.id;
          if (connected !== active) continue;
          const local = a.themeIndex === b.themeIndex;
          ctx.strokeStyle = connected ? '#f0d6a3' : local ? a.color : '#99b7b8';
          ctx.globalAlpha = connected ? .92 : selected ? .21 : local ? .65 : .39;
          ctx.lineWidth = connected ? 1.8 : local ? 1.05 : .85;
          ctx.beginPath();
          ctx.moveTo(a.pixel.x, a.pixel.y);
          ctx.lineTo(b.pixel.x, b.pixel.y);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }
    if (!selected) showZoomLabels();
    updateTooltip();
    if (transition) queueDraw();
  }

  function queueDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function resize() {
    const w = map.clientWidth, h = map.clientHeight;
    if (!w || !h || (size.w === w && size.h === h)) return;
    size.w = w;
    size.h = h;
    transition = null;
    layout();
    clampCamera();
    queueDraw();
  }

  function setKeyboard(id) {
    positions.get(keyboard).dot.tabIndex = -1;
    keyboard = id;
    positions.get(id).dot.tabIndex = 0;
  }

  function show(id) {
    const old = size.w && !reducedMotion.matches && !map.closest('[hidden]') &&
      positions.get(start).pixel && new Map([...positions].map(([key, p]) => [key, {...p.pixel}]));
    selected = id || null;
    setHover(null);
    map.classList.toggle('has-topic', Boolean(selected));
    themeLayer.hidden = Boolean(selected);
    const neighbors = connections.get(selected) || [];
    const related = new Set(neighbors.map(n => n.id));
    for (const [key, p] of positions) {
      p.dot.setAttribute('aria-pressed', String(key === selected));
      p.dot.classList.toggle('is-related', related.has(key));
    }
    setKeyboard(selected || start);
    Object.assign(camera, {zoom: 1, x: 0, y: 0});
    size.w = map.clientWidth;
    size.h = map.clientHeight;
    layout();
    transition = old ? {time: performance.now(), from: old} : null;
    controlsChanged();
    queueDraw();
  }

  function updateTooltip() {
    if (!hovered) { tooltip.hidden = true; return; }
    const p = positions.get(hovered);
    if (!p.pixel) return;
    const {x, y} = p.pixel;
    if (x < 0 || x > size.w || y < 0 || y > size.h) { tooltip.hidden = true; return; }
    tooltip.hidden = false;
    const w = tooltip.offsetWidth, h = tooltip.offsetHeight;
    tooltip.style.left = bound(x - w / 2, 4, size.w - w - 4) + 'px';
    tooltip.style.top = (y >= h + 18 ? y - h - 14 : Math.min(size.h - h - 3, y + 16)) + 'px';
  }

  function setHover(id) {
    if (hovered === id) return;
    positions.get(hovered)?.dot.classList.remove('is-hovered');
    hovered = id;
    if (id) {
      const p = positions.get(id);
      p.dot.classList.add('is-hovered');
      tooltip.style.setProperty('--node-color', p.color);
      tooltip.querySelector('strong').textContent = entries.get(id).title;
      tooltip.querySelector('small').textContent = entries.get(id).theme;
    }
    map.classList.toggle('over-dot', Boolean(id));
    updateTooltip();
  }

  function clampCamera() {
    const limitX = size.w * (camera.zoom - 1) / 2;
    const limitY = size.h * (camera.zoom - 1) / 2;
    camera.x = bound(camera.x, -limitX, limitX);
    camera.y = bound(camera.y, -limitY, limitY);
  }

  function controlsChanged() {
    map.classList.toggle('is-zoomed', camera.zoom > 1);
    zoomIn.disabled = camera.zoom >= 8;
    zoomOut.disabled = camera.zoom <= 1;
    fit.disabled = !selected && camera.zoom <= 1;
    scaleText.value = Math.round(camera.zoom * 100) + '%';
  }

  // Keep the same world point under the moving gesture midpoint.
  function transform(initial, zoom, from, to) {
    transition = null;
    const next = bound(zoom, 1, 8), ratio = next / initial.zoom;
    camera.x = to.x - size.w / 2 - (from.x - size.w / 2 - initial.x) * ratio;
    camera.y = to.y - size.h / 2 - (from.y - size.h / 2 - initial.y) * ratio;
    camera.zoom = next;
    clampCamera();
    controlsChanged();
    queueDraw();
  }

  function zoomAt(value, anchor = {x: size.w / 2, y: size.h / 2}) {
    transform({...camera}, value, anchor, anchor);
  }

  function zoomToTheme(index) {
    const {members, center} = themes[index];
    const spanX = Math.max(...members.map(p => Math.abs(p.base.x - center.x))) * 2;
    const spanY = Math.max(...members.map(p => Math.abs(p.base.y - center.y))) * 2;
    const zoom = bound(Math.min(size.w / (spanX + 90), size.h / (spanY + 80)), 2, 5);
    transform({x: 0, y: 0, zoom: 1}, zoom, center, {x: size.w / 2, y: size.h / 2});
  }

  function local(e) {
    const rect = map.getBoundingClientRect();
    if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return {x: size.w / 2, y: size.h / 2};
    return {x: e.clientX - rect.left, y: e.clientY - rect.top};
  }

  function hit(e) {
    const point = local(e);
    const target = e.target.closest?.('.node-title');
    if (target) return target.parentElement.dataset.topic;
    let closest, best = e.pointerType === 'touch' ? 22 : 14;
    for (const p of positions.values()) {
      if (!p.pixel) continue;
      const d = distance(p.pixel, point);
      if (d < best) { closest = p.id; best = d; }
    }
    return closest;
  }

  const midpoint = (a, b) => ({x: (a.x + b.x) / 2, y: (a.y + b.y) / 2});
  function beginGesture(tap = null) {
    const [a, b] = pointers.values();
    gesture = a ? {initial: {...camera}, anchor: b ? midpoint(a, b) : a,
      distance: b ? Math.max(1, distance(a, b)) : 0, tap, moved: !tap} : null;
  }

  map.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    pointers.set(e.pointerId, local(e));
    map.setPointerCapture(e.pointerId);
    setHover(null);
    const theme = e.target.closest('[data-theme]')?.dataset.theme;
    beginGesture(pointers.size === 1 ? {id: hit(e), theme} : null);
  });
  map.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) {
      if (!pointers.size && e.pointerType !== 'touch') setHover(e.target.closest('[data-theme]') ? null : hit(e));
      return;
    }
    pointers.set(e.pointerId, local(e));
    const [a, b] = pointers.values();
    const point = b ? midpoint(a, b) : a;
    if (!gesture.moved && distance(point, gesture.anchor) < 5) return;
    gesture.moved = true;
    const next = b ? gesture.initial.zoom * distance(a, b) / gesture.distance : gesture.initial.zoom;
    map.classList.add('is-panning');
    transform(gesture.initial, next, gesture.anchor, point);
  });

  function finishPointer(e) {
    if (!pointers.has(e.pointerId)) return;
    const tap = e.type === 'pointerup' && !gesture.moved &&
      distance(local(e), gesture.anchor) < 8 && gesture.tap;
    pointers.delete(e.pointerId);
    beginGesture();
    if (!pointers.size) map.classList.remove('is-panning');
    if (tap && tap.theme !== undefined) zoomToTheme(Number(tap.theme));
    else if (tap?.id) select(tap.id);
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) map.addEventListener(name, finishPointer);
  map.addEventListener('pointerleave', () => setHover(null));
  map.addEventListener('wheel', e => {
    e.preventDefault();
    if (nativeGesture || pointers.size > 1) return;
    setHover(null);
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? size.h : 1);
    zoomAt(camera.zoom * Math.exp(-bound(delta, -250, 250) * (e.ctrlKey ? .011 : .0025)), local(e));
  }, {passive: false});

  // Safari also exposes trackpad magnification via GestureEvent.
  map.addEventListener('gesturestart', e => {
    e.preventDefault();
    if (pointers.size > 1) return;
    nativeGesture = {camera: {...camera}, anchor: local(e)};
  }, {passive: false});
  map.addEventListener('gesturechange', e => {
    e.preventDefault();
    if (nativeGesture && pointers.size < 2) {
      transform(nativeGesture.camera, nativeGesture.camera.zoom * e.scale, nativeGesture.anchor, local(e));
    }
  }, {passive: false});
  map.addEventListener('gestureend', e => { e.preventDefault(); nativeGesture = null; }, {passive: false});

  themeLayer.addEventListener('click', e => {
    if (e.detail === 0 && e.target.dataset.theme !== undefined) zoomToTheme(Number(e.target.dataset.theme));
  });
  nodes.addEventListener('click', e => {
    if (e.detail === 0 && e.target.closest('.graph-dot')) select(e.target.closest('.graph-dot').dataset.topic);
  });
  nodes.addEventListener('focusin', e => {
    const id = e.target.dataset.topic;
    if (!id) return;
    setKeyboard(id);
    if (!e.target.matches(':focus-visible')) return;
    const p = positions.get(id);
    if (p.pixel && camera.zoom > 1 && (p.pixel.x < 15 || p.pixel.x > size.w - 15 ||
        p.pixel.y < 15 || p.pixel.y > size.h - 15)) {
      camera.x += size.w / 2 - p.pixel.x;
      camera.y += size.h / 2 - p.pixel.y;
      clampCamera();
      queueDraw();
    }
    setHover(id);
  });
  nodes.addEventListener('focusout', () => setHover(null));
  nodes.addEventListener('keydown', e => {
    const dir = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key];
    if (!dir) return;
    e.preventDefault();
    const origin = positions.get(keyboard).base;
    let best = Infinity, nearest;
    for (const p of positions.values()) {
      const dx = p.base.x - origin.x, dy = p.base.y - origin.y;
      if (dx * dir[0] + dy * dir[1] <= 0) continue;
      const score = Math.hypot(dx, dy) + 1.8 * Math.abs(dx * dir[1] - dy * dir[0]);
      if (score < best) { best = score; nearest = p; }
    }
    nearest?.dot.focus({preventScroll: true});
  });
  zoomIn.addEventListener('click', () => zoomAt(camera.zoom * 1.4));
  zoomOut.addEventListener('click', () => zoomAt(camera.zoom / 1.4));
  fit.addEventListener('click', () => selected ? overview() : zoomAt(1));
  function suspend() {
    pointers.clear();
    gesture = nativeGesture = transition = null;
    map.classList.remove('is-panning');
    setHover(null);
  }
  window.addEventListener('blur', suspend);
  new ResizeObserver(resize).observe(map);
  return {show, suspend, focus: () => positions.get(keyboard).dot.focus({preventScroll: true}),
    color: id => positions.get(id).color};
}
