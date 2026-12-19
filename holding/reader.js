// The essay, the source links and every disclosure work without this file.
const header = document.querySelector('.mast');
const contents = document.querySelector('#contents');
const progress = document.querySelector('.progress');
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
// A source backlink can point inside a closed disclosure.
function revealReference() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target) return;
  const parent = target.id === 'sources' ? target.querySelector('details') : target.closest('details');
  if (parent && !parent.open) {
    parent.open = true;
    target.scrollIntoView({ block: target.id === 'sources' ? 'start' : 'center' });
  }
}
window.addEventListener('hashchange', revealReference);
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (link?.hash && link.hash === location.hash) requestAnimationFrame(revealReference);
});
document.querySelector('.bibliography').addEventListener('toggle', updateHeader);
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
