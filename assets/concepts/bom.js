const demo = document.querySelector('#bom-demo');
const next = demo.querySelector('#bom-next');
const message = demo.querySelector('#bom-status');
const margin = demo.querySelector('#margin');
const selling = demo.querySelector('#selling');
const money = new Intl.NumberFormat('en-GB', {style: 'currency', currency: 'GBP'});
const format = value => money.format(value);
const batchSize = 24;
const parts = [12, 0.5];
const hourlyRate = 60;
const operations = [
  {setupHours: 0.6, runHours: 0.1},
  {setupHours: 0.4, runHours: 0.05}
];
const sum = numbers => numbers.reduce((a, b) => a + b, 0);
const setup = sum(operations.map(op => op.setupHours * hourlyRate));
const runCost = sum(operations.map(op => op.runHours * hourlyRate));
const costs = [...parts, ...operations.map(op => (op.setupHours + op.runHours) * hourlyRate)];
const unitCost = qty => sum(parts) + runCost + setup / qty;
demo.querySelector('#machine-rate').textContent = 'Setup and run time at ' + format(hourlyRate) + ' per hour';
demo.querySelectorAll('[data-group="operations"] small').forEach((label, index) => {
  const op = operations[index];
  label.textContent = 'Setup ' + op.setupHours.toFixed(2) + ' h · Run ' + op.runHours.toFixed(2) + ' h';
});
const steps = [
  ['Add parts', 'One steel blank and one key.'],
  ['Add operations', 'Add setup and run hours for each operation.'],
  ['See quantity prices', 'You only set up the machines once per batch.'],
  ['Update price list', 'At 24 units, setup falls from ' + format(setup) + ' to ' + format(setup / batchSize) + ' per flange.'],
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
    const unit = unitCost(qty);
    const suggested = unit / (1 - rate);
    [setup / qty, runCost, sum(parts), unit * qty, unit, suggested].forEach((value, index) => {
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
  const pricing = step >= 3;
  const unit = pricing ? unitCost(batchSize) : sum(costs.slice(0, count));
  demo.querySelector('#bom-title').textContent = pricing ? 'Drive flange · Quantity pricing' : 'Drive flange · 1 unit';
  demo.querySelector('#batch-total').hidden = !pricing;
  demo.querySelector('#single-price').hidden = step !== 2;
  demo.querySelector('#single-price strong').textContent = format(unit / (1 - margin.valueAsNumber / 100));
  demo.querySelector('#batch').textContent = format(unit * batchSize);
  demo.querySelector('#unit').textContent = format(unit);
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
