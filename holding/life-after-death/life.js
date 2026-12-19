// The essay, the source links and every disclosure work without this file.
const header = document.querySelector('.mast');
const contents = document.querySelector('#contents');
const progress = document.querySelector('.progress');
const pins = document.querySelector('.pins');
const markers = [...pins.querySelectorAll('button')];
const dial = document.querySelector('.cosmograph');
const inscription = dial.querySelector('.inscription');
const landscape = [...document.querySelectorAll('.field details')];
const realms = [...document.querySelectorAll('.realms details')];

function updateHeader() {
  const available = document.documentElement.scrollHeight - innerHeight;
  header.classList.toggle('floating', scrollY > 40);
  progress.style.transform = 'scaleX(' + Math.min(1, Math.max(0, scrollY / Math.max(1, available))) + ')';
}
updateHeader();
window.addEventListener('scroll', updateHeader, { passive: true });
window.addEventListener('resize', updateHeader);
window.addEventListener('load', updateHeader);

document.addEventListener('click', event => {
  if (!contents.contains(event.target) || event.target.closest('a')) contents.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && contents.open) {
    contents.open = false;
    contents.querySelector('summary').focus();
  }
});
contents.addEventListener('focusout', event => {
  if (event.relatedTarget && !contents.contains(event.relatedTarget)) contents.open = false;
});

let printing = false;
function reflectSelection(group) {
  if (group === landscape) {
    markers.forEach((b, i) => b.setAttribute('aria-pressed', String(group[i].open)));
  } else {
    const i = group.findIndex(el => el.open);
    dial.dataset.realm = i;
    inscription.textContent = i < 0 ? '' : group[i].querySelector('small').textContent;
  }
  updateHeader();
}

function choose(group, selection) {
  for (const el of group) el.open = el === selection;
  reflectSelection(group);
}
for (const group of [landscape, realms]) {
  for (const entry of group) {
    entry.addEventListener('toggle', () => {
      if (printing) return;
      if (entry.open) choose(group, entry);
      else reflectSelection(group);
    });
  }
  reflectSelection(group);
}

markers.forEach((pin, i) => {
  pin.addEventListener('click', () => {
    const entry = landscape[i];
    choose(landscape, entry);
    const rect = entry.getBoundingClientRect();
    if (rect.bottom > innerHeight || rect.top < header.offsetHeight) {
      entry.scrollIntoView({ block: 'center' });
    }
    entry.querySelector('summary').focus({ preventScroll: true });
  });
});
pins.hidden = false;

// A source backlink can point inside a closed disclosure.
function revealReference() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target) return;
  const parent = target.closest('details');
  if (parent && !parent.open) {
    parent.open = true;
    target.scrollIntoView({ block: 'center' });
  }
}
window.addEventListener('hashchange', revealReference);
revealReference();

let previouslyClosed;
window.addEventListener('beforeprint', () => {
  printing = true;
  previouslyClosed = [...document.querySelectorAll('main details:not([open])')];
  for (const el of previouslyClosed) el.open = true;
});
window.addEventListener('afterprint', () => {
  for (const el of previouslyClosed || []) el.open = false;
  printing = false;
});
