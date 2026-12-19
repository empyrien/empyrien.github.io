// One table with a second set of examples. Both sets print and work without JS.
(() => {
  const controls = document.querySelector('.table-switch');
  const buttons = [...controls.querySelectorAll('button')];
  const title = document.querySelector('.comparison-table caption');
  const guide = document.querySelector('.table-guide');
  const names = [title.textContent, 'Care for others across nine traditions'];
  const printGuide = guide?.textContent || '';
  const guides = guide ? [guide.dataset.differences, guide.dataset.kindness] : [];
  let active = 0;
  const choose = index => {
    active = index;
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === index));
      document.getElementById(button.getAttribute('aria-controls')).hidden = i !== index;
    });
    title.textContent = names[index];
    if (guide && guides[index]) guide.textContent = guides[index];
    window.updateHeader?.();
  };
  if (guide) {
    window.addEventListener('beforeprint', () => { guide.textContent = printGuide; });
    window.addEventListener('afterprint', () => { if (guides[active]) guide.textContent = guides[active]; });
  }
  buttons.forEach((button, index) => button.addEventListener('click', () => {
    choose(index);
    history.replaceState(null, '', index ? '#kindness' : '#teachings');
  }));
  const follow = () => {
    if (location.hash === '#kindness' || location.hash === '#differences') {
      choose(Number(location.hash === '#kindness'));
      controls.scrollIntoView({behavior:'instant',block:'start'});
    }
    if (location.hash === '#teachings') choose(0);
  };
  controls.hidden = false;
  choose(0);
  follow();
  window.addEventListener('hashchange', follow);
})();
