(() => {
  const search = document.querySelector('.feature-search');
  const field = search.querySelector('input');
  const status = document.querySelector('.feature-count');
  const groups = document.querySelectorAll('#feature-directory section');
  const words = text => text.toLowerCase().match(/[a-z0-9]+/g)?.filter(word => word !== 'and') || [];
  function filter() {
    const terms = words(field.value);
    let count = 0;
    for (const group of groups) {
      const category = group.querySelector('h2').textContent;
      const before = count;
      for (const link of group.querySelectorAll('a')) {
        const keys = words([category, link.textContent, link.dataset.search].join(' '));
        link.hidden = !terms.every(term => keys.some(key => key.startsWith(term)));
        if (!link.hidden) count++;
      }
      group.hidden = count === before;
    }
    status.textContent = !terms.length ? '' : count
      ? count + (count === 1 ? ' feature found' : ' features found')
      : 'No features found. Try another term or clear your search.';
  }
  search.hidden = false;
  field.addEventListener('input', filter);
  field.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      field.value = '';
      filter();
    }
  });
  window.addEventListener('pageshow', filter);
  filter();
})();
