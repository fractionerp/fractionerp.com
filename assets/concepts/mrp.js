const mrp = document.querySelector('.mrp-example');
const mrpButton = mrp.querySelector('button');
const mrpSteps = [
  ['Works order ready', 'Check what’s available for this job.', 'Check stock'],
  ['Both parts are short', 'Reserve the 18 blanks and 12 keys in stock for this job.', 'Allocate stock'],
  ['12 keys are already on order', 'PO-580 is due Thursday. Link it to this job to avoid ordering twice.', 'Link PO-580'],
  ['Only 6 steel blanks left to buy', 'The keys are covered. Order the remaining blanks for Friday.', 'Raise PO for 6 blanks'],
  ['All materials accounted for', 'PO-581 is due Friday. Both deliveries are expected before Monday’s start.', 'Reset demo']
];
let mrpStep = 0;
mrpButton.addEventListener('click', () => {
  mrpStep = (mrpStep + 1) % mrpSteps.length;
  const [title, note, action] = mrpSteps[mrpStep];
  const complete = mrpStep === mrpSteps.length - 1;
  const stockLabel = mrpStep < 2 ? 'Available' : 'Allocated';
  mrp.querySelectorAll('tbody tr').forEach(row => {
    const [, demand, stock, ordered, shortage] = row.cells;
    const available = Number(row.dataset.stock);
    const linked = mrpStep >= 3 ? Number(row.dataset.incoming) : 0;
    const incoming = complete ? Number(demand.textContent) - available : linked;
    const missing = Number(demand.textContent) - available - incoming;
    stock.textContent = mrpStep ? available : '—';
    stock.dataset.label = stockLabel;
    ordered.textContent = mrpStep >= 2 ? incoming : '—';
    if (incoming) {
      const delivery = document.createElement('small');
      delivery.textContent = linked ? 'PO-580 · Thu' : 'PO-581 · Fri';
      ordered.append(delivery);
    }
    shortage.textContent = mrpStep ? missing : '—';
    row.classList.toggle('short', mrpStep > 0 && missing > 0);
    row.classList.toggle('covered', mrpStep > 0 && missing === 0);
  });
  mrp.querySelector('thead tr').cells[2].textContent = stockLabel;
  mrp.querySelector('[role=status] strong').textContent = title;
  mrp.querySelector('[role=status] p').textContent = note;
  mrp.querySelector('.mrp-result a').hidden = !complete;
  mrp.classList.toggle('complete', complete);
  mrpButton.textContent = action;
});
