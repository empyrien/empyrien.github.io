import {createTopicMap} from './topic-map.js';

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
const exitGraph = document.querySelector('#graph-exit');
const connectionDetails = relatedList.closest('details');
let topicMap;
let displayedUrl;
let lastTopic;
let graphActive = false;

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
  if (!topicMap) {
    topicMap = createTopicMap({entries, groups, connections, relationships: graph.relationships,
      start: graph.start, select: id => navigate('graph', id),
      overview: () => { navigate('graph'); topicMap.focus(); }});
  }
  preview.hidden = !topic;
  picker.value = topic || '';
  lastTopic = topic;
  if (!topic) {
    topicMap.show(null);
    return;
  }
  const entry = entries.get(topic);
  preview.style.setProperty('--node-color', topicMap.color(topic));
  preview.scrollTop = 0;
  focusTitle.textContent = entry.title;
  focusTheme.textContent = entry.theme;
  focusSummary.textContent = entry.summary;
  fullEntry.href = modeUrl('table', topic).href;
  const neighbors = connections.get(topic);
  relatedCount.textContent = neighbors.length + (neighbors.length === 1 ? ' direct connection' : ' direct connections');
  relatedList.replaceChildren(...neighbors.map(relatedItem));
  topicMap.show(topic);
}

function modeUrl(mode, topic) {
  const url = new URL(location.href);
  url.searchParams.delete('view');
  url.searchParams.delete('topic');
  url.hash = '';
  if (mode === 'graph') {
    url.searchParams.set('view', 'graph');
    if (topic) url.searchParams.set('topic', topic);
  } else if (topic) {
    url.hash = topic;
  }
  return url;
}

function updateView() {
  displayedUrl = location.href;
  const params = new URLSearchParams(location.search);
  const wasGraph = graphActive;
  graphActive = params.get('view') === 'graph';
  document.body.classList.toggle('graph-active', graphActive);
  document.querySelector('meta[name=theme-color]').content = graphActive ? '#102426' : '#f9f8f4';
  const topic = params.get('topic');
  tableView.hidden = graphActive;
  graphView.hidden = !graphActive;
  skip.href = graphActive ? '#graph-view' : '#directory';
  skip.textContent = graphActive ? 'Skip to graph' : 'Skip to entries';
  for (const button of toggle.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String((button.dataset.view === 'graph') === graphActive));
  }
  if (graphActive) {
    if (!wasGraph) connectionDetails.open = !matchMedia('(max-width: 850px) and (orientation: portrait)').matches;
    renderGraph(entries.has(topic) ? topic : null);
    if (!wasGraph) graphView.focus({preventScroll: true});
  } else {
    if (wasGraph) topicMap.suspend();
    const target = tableTarget(location.hash);
    if (target?.hidden || target?.closest('tbody')?.hidden) clearFilters();
    if (target) target.scrollIntoView();
    else if (wasGraph) toggle.querySelector('[data-view=graph]').focus();
  }
}

function syncView() {
  if (location.href !== displayedUrl) updateView();
}

function navigate(mode, topic) {
  const url = modeUrl(mode, topic);
  if (url.href === location.href) return;
  history.pushState(null, '', url);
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
graphView.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || event.target === picker) return;
  event.preventDefault();
  if (lastTopic) {
    navigate('graph');
    topicMap.focus();
  } else {
    navigate('table');
  }
});
document.addEventListener('click', event => {
  const anchor = event.target.closest('a');
  if (!anchor || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (anchor === exitGraph) {
    event.preventDefault();
    navigate('table');
  } else if (anchor === fullEntry) {
    event.preventDefault();
    navigate('table', anchor.hash.slice(1));
    entries.get(anchor.hash.slice(1)).row.querySelector('.topic a').focus({preventScroll: true});
  } else if (anchor.dataset.topic && relatedList.contains(anchor)) {
    event.preventDefault();
    navigate('graph', anchor.dataset.topic);
    focusTitle.focus({preventScroll: true});
  } else if (anchor.getAttribute('href')?.startsWith('#') && anchor !== skip && tableTarget(anchor.hash)) {
    event.preventDefault();
    navigate('table', anchor.hash.slice(1));
  }
});
window.addEventListener('popstate', syncView);
window.addEventListener('hashchange', syncView);
filter();
updateView();
