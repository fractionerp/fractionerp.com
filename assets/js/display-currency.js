(() => {
  const key = 'fractionerp_currency';
  const picker = document.querySelector('.currency-picker');
  const choices = [...document.querySelectorAll('.currency-picker [data-currency], .currency-btn[data-currency]')];

  const seats = document.getElementById('seats');
  function updateTotals() {
    if (!seats) return;
    for (const plan of document.querySelectorAll('.plan-grid output')) {
      const rate = Number(plan.parentElement.querySelector('.plan-price').textContent);
      const symbol = plan.parentElement.querySelector('.plan-currency').textContent;
      plan.textContent = seats.value && seats.validity.valid
        ? symbol + (rate * seats.valueAsNumber).toLocaleString('en-GB') + ' / month'
        : 'Enter at least 2 users';
    }
  }
  seats?.addEventListener('input', updateTotals);

  function display(code) {
    const selected = choices.find(button => button.dataset.currency === code) || choices[0];
    const { currency, rate, symbol } = selected.dataset;
    for (const button of choices) {
      const current = button.dataset.currency === currency;
      button.classList.toggle('active', current);
      button.setAttribute('aria-pressed', String(current));
      if (current && picker?.contains(button)) {
        picker.querySelector('summary span').textContent = button.textContent;
      }
    }
    for (const price of document.querySelectorAll('.plan-price[data-base-price]')) {
      price.textContent = Math.ceil(Number(price.dataset.basePrice) * Number(rate));
    }
    for (const label of document.querySelectorAll('.plan-currency')) {
      label.textContent = symbol;
    }
    updateTotals();
  }

  function restore() {
    let code;
    try { code = localStorage.getItem(key); } catch { /* Storage may be disabled. */ }
    display(code);
  }

  function closePicker() {
    picker.open = false;
    picker.querySelector('summary').focus();
  }

  for (const button of choices) {
    button.addEventListener('click', () => {
      const code = button.dataset.currency;
      try { localStorage.setItem(key, code); } catch { /* Still update this page. */ }
      display(code);
      if (picker?.contains(button)) closePicker();
    });
  }
  if (picker) {
    picker.addEventListener('keydown', event => {
      if (event.key === 'Escape' && picker.open) closePicker();
    });
    document.addEventListener('click', event => {
      if (!picker.contains(event.target)) picker.open = false;
    });
  }
  window.addEventListener('pageshow', event => {
    if (event.persisted) restore();
  });
  window.addEventListener('storage', event => {
    if (event.key === key) restore();
  });
  restore();
})();
