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
const focusCard = document.querySelector('#graph-focus');
const focusTitle = document.querySelector('#graph-focus-title');
const focusTheme = document.querySelector('#graph-theme');
const focusSummary = document.querySelector('#graph-summary');
const fullEntry = document.querySelector('#graph-read');
const graphMap = document.querySelector('#graph-map');
const left = document.querySelector('#graph-left');
const right = document.querySelector('#graph-right');
const canvas = document.querySelector('#graph-lines');
let lastTopic = graph.start;
let displayedUrl;

function drawConnections() {
  const bounds = graphMap.getBoundingClientRect();
  if (bounds.width === 0 || canvas.clientWidth === 0) return;
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(bounds.width * scale);
  canvas.height = Math.round(bounds.height * scale);
  const context = canvas.getContext('2d');
  if (!context) return;
  context.scale(scale, scale);
  context.strokeStyle = '#8ea396';
  context.lineWidth = 1.5;
  context.beginPath();
  const focus = focusCard.getBoundingClientRect();
  for (const node of graphMap.querySelectorAll('.graph-node')) {
    const rect = node.getBoundingClientRect();
    const onLeft = rect.left < focus.left;
    const startX = (onLeft ? focus.left : focus.right) - bounds.left;
    const endX = (onLeft ? rect.right : rect.left) - bounds.left;
    const startY = (focus.top + focus.bottom) / 2 - bounds.top;
    const endY = (rect.top + rect.bottom) / 2 - bounds.top;
    const middle = (startX + endX) / 2;
    context.moveTo(startX, startY);
    context.bezierCurveTo(middle, startY, middle, endY, endX, endY);
  }
  context.stroke();
}

function graphNode({id, description}) {
  const item = document.createElement('li');
  const button = document.createElement('button');
  const title = document.createElement('strong');
  const detail = document.createElement('span');
  title.textContent = entries.get(id).title;
  detail.textContent = description;
  button.className = 'graph-node';
  button.type = 'button';
  button.dataset.topic = id;
  button.append(title, detail);
  item.append(button);
  return item;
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

function renderGraph(topic) {
  const entry = entries.get(topic);
  lastTopic = topic;
  picker.value = topic;
  focusTitle.textContent = entry.title;
  focusTheme.textContent = entry.theme;
  focusSummary.textContent = entry.summary;
  fullEntry.href = modeUrl('table', topic).href;
  const neighbors = connections.get(topic);
  const split = Math.ceil(neighbors.length / 2);
  left.replaceChildren(...neighbors.slice(0, split).map(graphNode));
  right.replaceChildren(...neighbors.slice(split).map(graphNode));
  right.hidden = neighbors.length === split;
  drawConnections();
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
graphMap.addEventListener('click', event => {
  const topic = event.target.closest('button[data-topic]')?.dataset.topic;
  if (!topic) return;
  navigate('graph', topic);
  focusTitle.focus({preventScroll: true});
  focusTitle.scrollIntoView({block: 'nearest'});
});
document.addEventListener('click', event => {
  const anchor = event.target.closest('a');
  if (!anchor || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (anchor === fullEntry) {
    event.preventDefault();
    navigate('table', anchor.hash.slice(1));
    entries.get(anchor.hash.slice(1)).row.querySelector('.topic a').focus({preventScroll: true});
  } else if (anchor.getAttribute('href')?.startsWith('#') && anchor !== skip && tableTarget(anchor.hash)) {
    event.preventDefault();
    navigate('table', anchor.hash.slice(1));
  }
});
window.addEventListener('popstate', syncView);
window.addEventListener('hashchange', syncView);
new ResizeObserver(drawConnections).observe(graphMap);
filter();
updateView();
