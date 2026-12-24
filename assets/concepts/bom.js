const demo = document.querySelector('#bom-demo');
const next = demo.querySelector('#bom-next');
const message = demo.querySelector('#bom-status');
const margin = demo.querySelector('#margin');
const selling = demo.querySelector('#selling');
const money = new Intl.NumberFormat('en-GB', {style: 'currency', currency: 'GBP'});
const format = value => money.format(value);
const batchSize = 24;
const parts = [12, 0.5];
const setup = 60;
const cycle = [6, 3];
const sum = numbers => numbers.reduce((a, b) => a + b, 0);
const costs = [...parts.map(cost => cost * batchSize), setup, ...cycle.map(cost => cost * batchSize)];
const steps = [
  ['Add parts', 'A steel blank and a key for each flange.'],
  ['Add operations', 'Add setup and machining time for the batch.'],
  ['Adjust margin', 'Setup is shared across all 24 flanges.'],
  ['Update price list', 'Change the margin to compare suggested prices.'],
  ['Save price', 'Enter your selling price per flange for 24 units.'],
  ['Reset demo', '']
];
let step = 0;

function updatePrices() {
  const rate = margin.valueAsNumber / 100;
  demo.querySelector('#percentage').value = margin.value + '%';
  margin.setAttribute('aria-valuetext', margin.value + '%');
  for (const row of demo.querySelectorAll('[data-qty]')) {
    const qty = Number(row.dataset.qty);
    const running = sum(cycle) * qty;
    const material = sum(parts) * qty;
    const total = setup + running + material;
    const unit = total / qty;
    const suggested = unit / (1 - rate);
    [setup, running, material, total, unit, suggested].forEach((value, index) => {
      row.cells[index + 1].textContent = format(value);
    });
  }
}

function renderCosting() {
  demo.dataset.step = step;
  next.textContent = steps[step][0];
  message.textContent = steps[step][1];
  demo.querySelector('#build').hidden = step >= 3;
  demo.querySelector('#prices').hidden = step < 3;
  const count = step === 0 ? 0 : step === 1 ? parts.length : costs.length;
  demo.querySelectorAll('.bom-items b').forEach((item, index) => {
    item.textContent = index < count ? format(costs[index]) : '—';
    item.parentElement.classList.toggle('added', index < count);
  });
  const batch = sum(costs.slice(0, count));
  demo.querySelector('#batch').textContent = format(batch);
  demo.querySelector('#unit').textContent = format(batch / batchSize);
  margin.disabled = step !== 3;
  selling.disabled = step !== 4;
  selling.required = step === 4;
  if (step === 3) {
    updatePrices();
    margin.focus({preventScroll: true});
  }
  if (step === 4) selling.focus();
  if (step === 5) {
    const price = selling.valueAsNumber;
    selling.value = price.toFixed(2);
    message.textContent = 'Ready to quote · 24 × ' + format(price) + ' = ' + format(price * batchSize);
    next.focus({preventScroll: true});
  }
}

margin.addEventListener('input', updatePrices);
demo.addEventListener('submit', event => {
  event.preventDefault();
  step = (step + 1) % steps.length;
  if (step === 0) demo.reset();
  renderCosting();
});
renderCosting();
