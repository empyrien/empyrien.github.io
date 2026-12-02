const controls = document.querySelector('#filter');
const query = document.querySelector('#q');
const count = document.querySelector('#count');
const domains = [...document.querySelectorAll('.domain')];

function fold(value) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[’‘ʻʼ']/g, '').toLowerCase();
}

const subjects = new Map([...document.querySelectorAll('.item')].map(item => [item, fold(item.innerText + ' ' + item.textContent)]));
function filter() {
  const words = fold(query.value.trim()).split(/\s+/);
  let total = 0;
  for (const [item, content] of subjects) {
    item.hidden = !words.every(word => content.includes(word));
    if (!item.hidden) total++;
  }
  for (const domain of domains) domain.hidden = !domain.querySelector('.item:not([hidden])');
  count.textContent = total === 0 ? 'No matching topics. Try a shorter search.' : total + (total === 1 ? ' topic' : ' topics');
}
function showTarget(hash) {
  const target = document.getElementById(hash.slice(1));
  if (target && (target.hidden || target.closest('[hidden]'))) {
    query.value = '';
    filter();
    target.scrollIntoView();
  }
}
controls.hidden = false;
query.addEventListener('input', filter);
window.addEventListener('hashchange', () => showTarget(location.hash));
document.addEventListener('click', event => {
  const anchor = event.target.closest('a[href^="#"]');
  if (anchor) showTarget(anchor.hash);
});
filter();
