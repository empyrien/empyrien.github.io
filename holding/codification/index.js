const controls = document.querySelector('#filters');
const query = document.querySelector('#query');
const domain = document.querySelector('#domain');
const count = document.querySelector('#count');
const empty = document.querySelector('#no-results');
const tableView = document.querySelector('#table-view');
const graphView = document.querySelector('#graph-view');
const toggle = document.querySelector('#view-toggle');
const skip = document.querySelector('.skip');
const groups = [...document.querySelectorAll('#directory tbody')];
const rows = [...document.querySelectorAll('#directory tr[data-domain]')];
const entries = new Map(rows.map(row => [row.id, {
  row,
  text: fold(row.textContent),
  title: row.querySelector('.topic').textContent,
  summary: row.querySelector('.statement').textContent,
  theme: row.closest('tbody').querySelector('h3').textContent,
}]));

function fold(value) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[’‘ʻʼ']/g, '').toLowerCase();
}

function filter() {
  const words = fold(query.value.trim()).split(/\s+/);
  let total = 0;
  for (const {row, text} of entries.values()) {
    const matches = (!domain.value || row.dataset.domain === domain.value)
      && words.every(word => text.includes(word));
    row.hidden = !matches;
    if (matches) total++;
  }
  for (const group of groups) {
    group.hidden = !group.querySelector('tr[data-domain]:not([hidden])');
  }
  count.textContent = total === rows.length ? total + ' entries' : total + ' of ' + rows.length + ' entries';
  empty.hidden = total !== 0;
}

function clearFilters() {
  query.value = '';
  domain.value = '';
  filter();
}

function tableTarget(hash) {
  const target = document.getElementById(hash.slice(1));
  return target?.closest('#directory') ? target : null;
}

const graph = JSON.parse(document.querySelector('#graph-data').textContent);
const connections = new Map(rows.map(row => [row.id, []]));
for (const {topics: [first, second], description} of graph.relationships) {
  connections.get(first).push({id: second, description});
  connections.get(second).push({id: first, description});
}

const picker = document.querySelector('#graph-topic');
const preview = document.querySelector('#graph-focus');
const focusTitle = document.querySelector('#graph-focus-title');
const focusTheme = document.querySelector('#graph-theme');
const focusSummary = document.querySelector('#graph-summary');
const fullEntry = document.querySelector('#graph-read');
const relatedList = document.querySelector('#graph-connections');
const relatedCount = document.querySelector('#graph-connection-count');
const graphMap = document.querySelector('#graph-map');
const graphNodes = document.querySelector('#graph-nodes');
const canvas = document.querySelector('#graph-lines');
const zoomIn = document.querySelector('#graph-zoom-in');
const zoomOut = document.querySelector('#graph-zoom-out');
const fitAll = document.querySelector('#graph-fit');
const plane = {width: 1000, height: 690};
const camera = {zoom: 1, x: 0, y: 0};
const colors = ['#245743', '#355986', '#825413', '#86366a', '#18696a', '#983f32', '#565e71', '#63519c'];
const positions = new Map();
const dots = new Map();
let lastTopic = graph.start;
let keyboardTopic = graph.start;
let hoveredDot;
let drag;
let suppressClick = false;
let displayedUrl;

function createNetwork() {
  const palette = document.querySelector('#graph-legend');
  for (const [themeIndex, group] of groups.entries()) {
    const color = colors[themeIndex % colors.length];
    const groupLabel = document.createElement('li');
    groupLabel.textContent = group.querySelector('h3').textContent;
    groupLabel.style.setProperty('--node-color', color);
    palette.append(groupLabel);

    const angle = -Math.PI / 2 + (themeIndex - 1) * 2 * Math.PI / Math.max(1, groups.length - 1);
    const centerX = plane.width / 2 + (themeIndex ? 342 * Math.cos(angle) : 0);
    const centerY = plane.height / 2 + (themeIndex ? 222 * Math.sin(angle) : 0);
    for (const [index, row] of [...group.querySelectorAll('tr[data-domain]')].entries()) {
      const radius = 20 * Math.sqrt(index);
      const theta = index * 2.399963;
      const x = centerX + radius * Math.cos(theta);
      const y = centerY + radius * Math.sin(theta);
      positions.set(row.id, {x, y, anchorX: x, anchorY: y, themeIndex});
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'graph-dot';
      dot.dataset.topic = row.id;
      dot.setAttribute('aria-label', entries.get(row.id).title);
      dot.tabIndex = -1;
      dot.style.setProperty('--node-color', color);
      dots.set(row.id, dot);
      graphNodes.append(dot);
    }
  }
  settlePositions();
}

function settlePositions() {
  const points = [...positions.values()];
  for (let pass = 0; pass < 72; pass++) {
    for (const point of points) {
      point.x += (point.anchorX - point.x) * .035;
      point.y += (point.anchorY - point.y) * .035;
    }
    for (const {topics: [first, second]} of graph.relationships) {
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

function projection() {
  const width = graphMap.clientWidth;
  const height = graphMap.clientHeight;
  const scale = Math.min((width - 24) / plane.width, (height - 36) / plane.height) * camera.zoom;
  return {
    width, height, scale,
    x: (width - plane.width * scale) / 2 + camera.x,
    y: (height - plane.height * scale) / 2 + camera.y + 10,
  };
}

function drawNetwork() {
  const {width, height, scale, x, y} = projection();
  if (!width || !height || !positions.size) return;
  for (const [id, point] of positions) {
    const dot = dots.get(id);
    dot.style.left = (x + point.x * scale) + 'px';
    dot.style.top = (y + point.y * scale) + 'px';
  }

  const density = window.devicePixelRatio || 1;
  const pixelsWide = Math.round(width * density);
  const pixelsHigh = Math.round(height * density);
  if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
    canvas.width = pixelsWide;
    canvas.height = pixelsHigh;
  }
  const context = canvas.getContext('2d');
  if (!context) return;
  context.setTransform(density, 0, 0, density, 0, 0);
  context.clearRect(0, 0, width, height);
  for (const selected of [false, true]) {
    context.beginPath();
    for (const {topics: [first, second]} of graph.relationships) {
      if ((first === lastTopic || second === lastTopic) !== selected) continue;
      const a = positions.get(first);
      const b = positions.get(second);
      context.moveTo(x + a.x * scale, y + a.y * scale);
      context.lineTo(x + b.x * scale, y + b.y * scale);
    }
    context.strokeStyle = selected ? '#315949' : '#667d70';
    context.globalAlpha = selected ? .86 : .36;
    context.lineWidth = selected ? 1.65 : .8;
    context.stroke();
  }
}

function clampPan() {
  const {width, height, scale} = projection();
  const limitX = Math.max(0, (plane.width * scale - width) / 2 + 20);
  const limitY = Math.max(0, (plane.height * scale - height) / 2 + 30);
  camera.x = Math.min(limitX, Math.max(-limitX, camera.x));
  camera.y = Math.min(limitY, Math.max(-limitY, camera.y));
}

function revealDot(id) {
  const point = positions.get(id);
  const {width, height, scale, x, y} = projection();
  const px = x + point.x * scale;
  const py = y + point.y * scale;
  if (camera.zoom > 1 && (px < 22 || px > width - 22 || py < 50 || py > height - 22)) {
    camera.x += width / 2 - px;
    camera.y += height / 2 - py;
    clampPan();
  }
}

function setZoom(value) {
  const next = Math.min(5, Math.max(1, value));
  camera.x = next === 1 ? 0 : camera.x * next / camera.zoom;
  camera.y = next === 1 ? 0 : camera.y * next / camera.zoom;
  camera.zoom = next;
  graphMap.classList.toggle('is-zoomed', next > 1);
  zoomOut.disabled = fitAll.disabled = next === 1;
  zoomIn.disabled = next === 5;
  if (next > 1) {
    clampPan();
    revealDot(lastTopic);
  }
  drawNetwork();
}

function hitDot(event) {
  const bounds = graphMap.getBoundingClientRect();
  const {scale, x, y} = projection();
  const px = event.clientX - bounds.left - graphMap.clientLeft;
  const py = event.clientY - bounds.top - graphMap.clientTop;
  let best = 15;
  let result;
  for (const [id, point] of positions) {
    const distance = Math.hypot(x + point.x * scale - px, y + point.y * scale - py);
    if (distance < best) {
      best = distance;
      result = id;
    }
  }
  return result;
}

function setHover(id) {
  const next = dots.get(id);
  if (next === hoveredDot) return;
  hoveredDot?.classList.remove('is-hovered');
  hoveredDot = next;
  hoveredDot?.classList.add('is-hovered');
  graphMap.classList.toggle('over-dot', Boolean(hoveredDot));
}

function setKeyboardTopic(id) {
  dots.get(keyboardTopic).tabIndex = -1;
  keyboardTopic = id;
  dots.get(id).tabIndex = 0;
}

function moveFocus(event) {
  const arrows = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
  const direction = arrows[event.key];
  const point = positions.get(event.target.dataset.topic);
  if (!direction || !point) return;
  event.preventDefault();
  const [axisX, axisY] = direction;
  let best = Infinity;
  let nearest;
  for (const [id, other] of positions) {
    const dx = other.x - point.x;
    const dy = other.y - point.y;
    const forward = dx * axisX + dy * axisY;
    if (forward <= 0) continue;
    const score = Math.hypot(dx, dy) + 1.8 * Math.abs(dx * axisY - dy * axisX);
    if (score < best) {
      best = score;
      nearest = id;
    }
  }
  dots.get(nearest)?.focus({preventScroll: true});
}

function relatedItem({id, description}) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  const text = document.createElement('p');
  link.href = modeUrl('graph', id);
  link.dataset.topic = id;
  link.textContent = entries.get(id).title;
  text.textContent = description;
  item.append(link, text);
  return item;
}

function renderGraph(topic) {
  if (!dots.size) createNetwork();
  const entry = entries.get(topic);
  lastTopic = topic;
  picker.value = topic;
  focusTitle.textContent = entry.title;
  focusTheme.textContent = entry.theme;
  focusSummary.textContent = entry.summary;
  fullEntry.href = modeUrl('table', topic).href;
  const neighbors = connections.get(topic);
  const related = new Set(neighbors.map(connection => connection.id));
  for (const [id, dot] of dots) {
    dot.setAttribute('aria-pressed', String(id === topic));
    dot.classList.toggle('is-related', related.has(id));
  }
  relatedCount.textContent = neighbors.length + (neighbors.length === 1 ? ' direct connection' : ' direct connections');
  relatedList.replaceChildren(...neighbors.map(relatedItem));
  setKeyboardTopic(topic);
  setZoom(camera.zoom);
}

function modeUrl(mode, topic) {
  const url = new URL(location.href);
  url.searchParams.delete('view');
  url.searchParams.delete('topic');
  url.hash = '';
  if (mode === 'graph') {
    url.searchParams.set('view', 'graph');
    url.searchParams.set('topic', topic);
  } else if (topic) {
    url.hash = topic;
  }
  return url;
}

function updateView() {
  displayedUrl = location.href;
  const params = new URLSearchParams(location.search);
  const graphActive = params.get('view') === 'graph';
  const topic = params.get('topic');
  tableView.hidden = graphActive;
  graphView.hidden = !graphActive;
  skip.href = graphActive ? '#graph-view' : '#directory';
  skip.textContent = graphActive ? 'Skip to graph' : 'Skip to entries';
  for (const button of toggle.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String((button.dataset.view === 'graph') === graphActive));
  }
  if (graphActive) {
    renderGraph(entries.has(topic) ? topic : graph.start);
  } else {
    const target = tableTarget(location.hash);
    if (target?.hidden || target?.closest('tbody')?.hidden) clearFilters();
    target?.scrollIntoView();
  }
}

function syncView() {
  if (location.href !== displayedUrl) updateView();
}

function navigate(mode, topic) {
  const url = modeUrl(mode, topic);
  if (url.href !== location.href) history.pushState(null, '', url);
  updateView();
}

controls.hidden = false;
toggle.hidden = false;
query.addEventListener('input', filter);
domain.addEventListener('change', filter);
document.querySelector('#clear').addEventListener('click', () => {
  clearFilters();
  query.focus();
});
toggle.addEventListener('click', event => {
  const mode = event.target.closest('button')?.dataset.view;
  if (!mode || event.target.getAttribute('aria-pressed') === 'true') return;
  const anchor = location.hash.slice(1);
  navigate(mode, mode === 'graph' ? (entries.has(anchor) ? anchor : lastTopic) : '');
});
picker.addEventListener('change', () => navigate('graph', picker.value));
zoomIn.addEventListener('click', () => setZoom(camera.zoom * 1.55));
zoomOut.addEventListener('click', () => setZoom(camera.zoom / 1.55));
fitAll.addEventListener('click', () => setZoom(1));
graphMap.addEventListener('click', event => {
  if (event.detail && suppressClick) return;
  const topic = event.detail ? hitDot(event) : event.target.dataset.topic;
  if (!topic) return;
  navigate('graph', topic);
  if (event.detail && preview.getBoundingClientRect().top > innerHeight - 90) {
    preview.scrollIntoView({block: 'nearest'});
  }
});
graphNodes.addEventListener('keydown', moveFocus);
graphNodes.addEventListener('focusin', event => {
  const topic = event.target.dataset.topic;
  if (!topic) return;
  setKeyboardTopic(topic);
  revealDot(topic);
  drawNetwork();
});
graphMap.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  suppressClick = false;
  if (camera.zoom > 1) {
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY, panX: camera.x, panY: camera.y};
  }
});
graphMap.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) {
    if (event.pointerType === 'mouse') setHover(hitDot(event));
    return;
  }
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!suppressClick && Math.hypot(dx, dy) < 5) return;
  if (!suppressClick) {
    suppressClick = true;
    graphMap.setPointerCapture(event.pointerId);
    graphMap.classList.add('is-panning');
    setHover();
  }
  camera.x = drag.panX + dx;
  camera.y = drag.panY + dy;
  clampPan();
  drawNetwork();
});
for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  graphMap.addEventListener(eventName, event => {
    if (drag?.id !== event.pointerId) return;
    drag = undefined;
    graphMap.classList.remove('is-panning');
  });
}
graphMap.addEventListener('pointerleave', () => {
  if (!suppressClick) drag = undefined;
  setHover();
});
document.addEventListener('click', event => {
  const anchor = event.target.closest('a');
  if (!anchor || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (anchor === fullEntry) {
    event.preventDefault();
    navigate('table', anchor.hash.slice(1));
    entries.get(anchor.hash.slice(1)).row.querySelector('.topic a').focus({preventScroll: true});
  } else if (anchor.dataset.topic && relatedList.contains(anchor)) {
    event.preventDefault();
    navigate('graph', anchor.dataset.topic);
    relatedCount.focus({preventScroll: true});
  } else if (anchor.getAttribute('href')?.startsWith('#') && anchor !== skip && tableTarget(anchor.hash)) {
    event.preventDefault();
    navigate('table', anchor.hash.slice(1));
  }
});
window.addEventListener('popstate', syncView);
window.addEventListener('hashchange', syncView);
new ResizeObserver(() => {
  if (!graphMap.clientWidth) return;
  clampPan();
  drawNetwork();
}).observe(graphMap);
filter();
updateView();
