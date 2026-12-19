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
      if (entry.open) {
        choose(group, entry);
        // Closing a long description above can move the new title out of view.
        if (entry.getBoundingClientRect().top < header.offsetHeight &&
            entry.contains(document.activeElement)) {
          entry.scrollIntoView({block:'start'});
        }
      } else reflectSelection(group);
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

// The hillside and the cosmology can be entered directly from one another.
// Collapse the previous entry first so that its height cannot move the target.
function followEntry() {
  const entry = document.getElementById(location.hash.slice(1));
  const group = [landscape, realms].find(items => items.includes(entry));
  if (!group || printing) return;
  choose(group, entry);
  const illustration = document.querySelector('.landscape');
  if (group === landscape && illustration.offsetHeight < innerHeight - header.offsetHeight) {
    illustration.scrollIntoView({block:'center', behavior:'instant'});
  } else {
    entry.scrollIntoView({block:group === landscape ? 'center' : 'start', behavior:'instant'});
  }
}
window.addEventListener('hashchange', followEntry);
document.addEventListener('click', event => {
  const anchor = event.target.closest('a[href^="#"]');
  if (anchor?.hash && anchor.hash === location.hash) requestAnimationFrame(followEntry);
});
followEntry();
