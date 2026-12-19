// Reading tools and print state are shared in /reader.js.
const pins = document.querySelector('.pins');
const markers = [...pins.querySelectorAll('button')];
const dial = document.querySelector('.cosmograph');
const inscription = dial.querySelector('.inscription');
const landscape = [...document.querySelectorAll('.field details')];
const realms = [...document.querySelectorAll('.realms details')];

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

revealReference();
