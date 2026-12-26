// Navigation, disclosures and print are shared by all three essays.
const header = document.querySelector('.mast');
const contents = document.getElementById('contents');
const progress = header.querySelector('.progress');
const cover = document.querySelector('.cover');
let printing = false;

function updateHeader() {
  if (printing) return;
  const available = document.documentElement.scrollHeight - innerHeight;
  header.classList.toggle('floating', scrollY > 40);
  header.classList.toggle('past-cover', scrollY >= cover.offsetHeight - header.offsetHeight - 1);
  progress.style.transform = 'scaleX(' + Math.min(1, Math.max(0, scrollY / Math.max(1, available))) + ')';
}
updateHeader();
window.addEventListener('scroll', updateHeader, {passive:true});
new ResizeObserver(updateHeader).observe(document.body);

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

// Each answer is a native disclosure. Remember the choice only in this document.
const replies = [...cover.querySelectorAll('.reply')];
const reprise = document.querySelector('.reprise');
const originalEnding = reprise.textContent;
const copy = cover.querySelector('.cover-copy');
function reflectReply() {
  if (printing) return;
  const reply = replies.find(el => el.open);
  copy.classList.toggle('answering', Boolean(reply));
  reprise.textContent = reply?.dataset.return || originalEnding;
}
for (const reply of replies) {
  const summary = reply.querySelector('summary');
  summary.addEventListener('click', event => {
    // Update both halves of a choice together, before scroll anchoring can move it.
    event.preventDefault();
    reply.open = !reply.open;
    reflectReply();
    // On a short phone the reader may have scrolled the question off screen.
    const rect = copy.getBoundingClientRect();
    if (rect.top < header.offsetHeight || rect.bottom > innerHeight) {
      copy.scrollIntoView({block:'start',behavior:'instant'});
    }
    summary.focus({preventScroll:true});
  });
}
reflectReply();
document.querySelector('.revisit').addEventListener('click', () => {
  for (const reply of replies) reply.open = false;
  reflectReply();
  replies[0].querySelector('summary').focus({preventScroll:true});
});

// A link may lead into several closed disclosures, including a collapsed study.
function revealReference() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target || printing) return;
  let parent = target.id === 'sources' ? target.querySelector('details') : target.closest('details');
  let changed = false;
  while (parent) {
    if (!parent.open) {
      parent.open = true;
      changed = true;
    }
    parent = parent.parentElement?.closest('details');
  }
  if (changed || target.matches('.note, .bibliography li')) {
    target.scrollIntoView({block:target.matches('.note, .bibliography li') ? 'center' : 'start',behavior:'instant'});
  }
}
window.addEventListener('hashchange', revealReference);
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (link?.hash && link.hash === location.hash) requestAnimationFrame(revealReference);
});
revealReference();

let previouslyClosed;
window.addEventListener('beforeprint', () => {
  if (printing) return;
  printing = true;
  copy.classList.remove('answering');
  previouslyClosed = [...document.querySelectorAll('main details:not([open])')];
  for (const el of previouslyClosed) el.open = true;
});
window.addEventListener('afterprint', () => {
  for (const el of previouslyClosed || []) el.open = false;
  printing = false;
  reflectReply();
});
