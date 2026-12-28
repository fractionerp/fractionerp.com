const selector = document.querySelector('.accounts-switch');
const options = [...selector.querySelectorAll('a')];
function showAccounts() {
  const match = options.find(link => link.hash === location.hash);
  for (const link of options) {
    const active = link === (match || options[0]);
    link.setAttribute('aria-current', String(active));
    document.querySelector(link.hash).hidden = !active;
  }
  if (match) selector.scrollIntoView({block: 'nearest'});
}
selector.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  history.pushState(null, '', link.hash);
  showAccounts();
});
window.addEventListener('hashchange', showAccounts);
showAccounts();
