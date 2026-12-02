const controls = document.querySelector('#filters');
const query = document.querySelector('#query');
const domain = document.querySelector('#domain');
const count = document.querySelector('#count');
const empty = document.querySelector('#no-results');

function fold(value) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[’‘ʻʼ']/g, '').toLowerCase();
}

const rows = [...document.querySelectorAll('#directory tbody tr')].map(row => ({
  row,
  text: fold(row.textContent),
}));

function filter() {
  const words = fold(query.value.trim()).split(/\s+/);
  let total = 0;
  for (const {row, text} of rows) {
    const matches = (!domain.value || row.dataset.domain === domain.value)
      && words.every(word => text.includes(word));
    row.hidden = !matches;
    if (matches) total++;
  }
  count.textContent = total === rows.length ? total + ' entries' : total + ' of ' + rows.length + ' entries';
  empty.hidden = total !== 0;
}

function clearFilters() {
  query.value = '';
  domain.value = '';
  filter();
}

function revealTarget(hash) {
  const target = document.getElementById(hash.slice(1));
  if (target?.matches('tbody tr[hidden]')) {
    clearFilters();
    target.scrollIntoView();
  }
}

controls.hidden = false;
query.addEventListener('input', filter);
domain.addEventListener('change', filter);
document.querySelector('#clear').addEventListener('click', () => {
  clearFilters();
  query.focus();
});
window.addEventListener('hashchange', () => revealTarget(location.hash));
document.addEventListener('click', event => {
  const anchor = event.target.closest('a[href^="#"]');
  if (anchor) revealTarget(anchor.hash);
});
filter();
revealTarget(location.hash);
