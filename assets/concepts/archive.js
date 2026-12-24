(() => {
  const search = document.querySelector('#blog-search');
  const topic = document.querySelector('#blog-topic');
  const more = document.querySelector('#show-more');
  const articles = [...document.querySelectorAll('#blog-grid article')];
  let limit = 12;
  function filter() {
    const term = search.value.trim().toLowerCase();
    let count = 0;
    for (const article of articles) {
      const match = (!topic.value || topic.value === article.dataset.topic)
        && (article.textContent + ' ' + article.dataset.terms).toLowerCase().includes(term);
      article.hidden = !match || ++count > limit;
    }
    document.querySelector('#matches').textContent = count
      ? 'Showing ' + Math.min(limit, count) + ' of ' + count
      : 'No matches. Try another topic or search term.';
    more.hidden = limit >= count;
  }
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
