(() => {
  const search = document.querySelector('#blog-search');
  const topic = document.querySelector('#blog-topic');
  const more = document.querySelector('#show-more');
  const articles = [...document.querySelectorAll('#blog-grid article')];
  const clear = document.querySelector('#blog-clear');
  const normalise = text => text.toLowerCase()
    .replace(/non[ -]?conformances?|\bncrs?\b/g, 'non conformance')
    .replace(/[^a-z0-9]+/g, ' ').trim();
  const index = articles.map(article => normalise(article.textContent + ' ' + article.dataset.terms));
  const params = new URLSearchParams(location.search);
  search.value = params.get('q') || '';
  topic.value = params.get('topic') || '';
  if (!topic.value) topic.value = '';
  let limit = history.state?.blogLimit || 12;
  function filter() {
    const terms = normalise(search.value).split(' ');
    clear.hidden = !search.value && !topic.value;
    const url = new URL(location.href);
    for (const [key, value] of [['q', search.value], ['topic', topic.value]]) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState({ ...history.state, blogLimit: limit }, '', url);
    let count = 0;
    for (const [i, article] of articles.entries()) {
      const match = (!topic.value || topic.value === article.dataset.topic)
        && terms.every(term => index[i].includes(term));
      article.hidden = !match || ++count > limit;
    }
    document.querySelector('#matches').textContent = count
      ? 'Showing ' + Math.min(limit, count) + ' of ' + count
      : 'No matches. Try another topic or search term.';
    more.hidden = limit >= count;
  }
  clear.addEventListener('click', () => {
    search.value = topic.value = '';
    limit = 12;
    filter();
    search.focus();
  });
  for (const control of [search, topic]) {
    control.addEventListener('input', () => { limit = 12; filter(); });
  }
  more.addEventListener('click', () => {
    const start = limit;
    limit += 12;
    filter();
    articles.filter(article => !article.hidden)[start]?.querySelector('a').focus();
  });
  filter();
})();
