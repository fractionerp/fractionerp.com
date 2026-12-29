(() => {
  const key = 'fractionerp_currency';
  const defaultCurrency = document.currentScript?.dataset.defaultCurrency;
  const picker = document.querySelector('.currency-picker');
  const choices = [...document.querySelectorAll('.currency-picker [data-currency], .currency-btn[data-currency]')];

  const users = document.getElementById('standard-users');
  const totals = document.querySelectorAll('.team-total');

  function updateEstimates() {
    if (!users) return;
    const count = users.valueAsNumber;
    const valid = users.validity.valid && Number.isSafeInteger(count);
    users.setAttribute('aria-invalid', String(!valid));
    document.getElementById('estimate-error').hidden = valid;
    for (const total of totals) {
      const plan = total.closest('article');
      const symbol = plan.querySelector('.plan-currency').textContent;
      const unit = Number(plan.querySelector('.plan-price').textContent);
      total.textContent = valid
        ? symbol + (count * unit).toLocaleString('en-GB') + ' a month for ' + count.toLocaleString('en-GB') + ' users'
        : '';
    }
  }

  if (users) {
    users.closest('label').hidden = false;
    users.addEventListener('input', updateEstimates);
  }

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
    updateEstimates();
  }

  function restore() {
    if (defaultCurrency) {
      display(defaultCurrency);
      return;
    }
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
    if (!defaultCurrency && event.key === key) restore();
  });
  restore();
})();
