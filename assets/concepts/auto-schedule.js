// Each row lists [order, part, due day, hours, gap before operation].
// A repeated order number continues on the next machine.
const queues = [
  [[101,'Shafts','Tue',8,0], [102,'Bushes','Wed',8,2], [103,'Pins','Thu',8,2], [104,'Rollers','Thu',12,0]],
  [[105,'Plates','Tue',7,1], [101,'Shafts','Tue',6,2], [106,'Blocks','Wed',6,1], [107,'Jaws','Thu',7,2], [108,'Housings','Fri',7,1]],
  [[109,'Panels','Tue',6,0], [110,'Guards','Wed',7,1], [111,'Covers','Wed',8,2], [112,'Brackets','Wed',8,0]],
  [[113,'Trays','Mon',6,0], [109,'Panels','Tue',6,2], [110,'Guards','Wed',6,2], [114,'Channels','Thu',7,1], [115,'Frames','Fri',6,3]]
];
const tracks = document.querySelectorAll('.week-track');
const days = Array.from(document.querySelectorAll('.week-days span'), el => el.textContent).slice(1);
const run = document.getElementById('auto-run');
const outcome = document.getElementById('outcome');
const initialStatus = outcome.textContent;
const week = document.getElementById('week');
const operations = [];
const orders = new Map();

// Map hours of work onto equal-width days, allowing longer shifts.
function position(hours, shifts) {
  for (const [day, capacity] of shifts.entries()) {
    if (hours <= capacity) return day + hours / capacity;
    hours -= capacity;
  }
}

function schedule(extend) {
  const shifts = queues.map(() => days.map(() => 8));
  if (extend) {
    for (const {row, due, late} of orders.values()) {
      if (!late) continue;
      const deadline = days.indexOf(due);
      shifts[row][deadline - 1] += 4;
      shifts[row][deadline] += 4;
    }
  }
  orders.clear();
  let index = 0;
  queues.forEach((queue, row) => {
    let cursor = 0;
    for (const [id, part, due, hours, gap] of queue) {
      const previous = orders.get(id);
      // The linked operations in this example start on standard shifts.
      cursor = Math.max(cursor + gap, previous ? previous.finish * 8 : 0);
      const start = position(cursor, shifts[row]);
      cursor += hours;
      const finish = position(cursor, shifts[row]);
      let block = operations[index]?.block;
      if (!block) {
        block = document.createElement('span');
        block.style.setProperty('--delay', (start * 300 + row * 50) + 'ms');
        block.textContent = id;
        const label = document.createElement('span');
        label.textContent = ' · ' + part;
        block.append(label);
        tracks[row].append(block);
      }
      block.style.left = (100 * start / days.length) + '%';
      block.style.width = 'calc(' + (100 * (finish - start) / days.length) + '% - 3px)';
      block.title = 'WO ' + id + ' · ' + part + ' · Due ' + due + ' · Finishes ' + days[Math.ceil(finish) - 1];
      block.setAttribute('aria-label', block.title);
      const operation = {id, block, row, part, due, previous, finish, late: finish > days.indexOf(due) + 1};
      operations[index++] = operation;
      orders.set(id, operation);
    }
  });
}

const connectors = document.querySelector('#dependencies');
function drawLinks() {
  const bounds = week.getBoundingClientRect();
  const lines = [];
  for (const {block, previous} of operations) {
    if (!previous) continue;
    const from = previous.block.getBoundingClientRect();
    const to = block.getBoundingClientRect();
    const x = from.right - bounds.left - 6;
    const y = from.bottom - bounds.top;
    const end = to.left - bounds.left + 6;
    const bottom = to.top - bounds.top;
    lines.push('M' + x + ' ' + y + ' V' + (y + bottom)/2 + ' H' + end + ' V' + bottom + ' m-3 -4 3 4 3 -4');
  }
  connectors.setAttribute('d', lines.join(' '));
}
new ResizeObserver(drawLinks).observe(week);

async function play(extend) {
  run.disabled = true;
  run.removeAttribute('aria-describedby');
  run.textContent = extend ? 'Updating…' : 'Scheduling…';
  outcome.textContent = extend ? 'Adding overtime…' : 'Finding available capacity…';
  const affected = [...orders.values()].filter(job => job.late);
  affected.forEach(job => job.block.classList.remove('late'));
  schedule(extend);
  await Promise.allSettled(week.getAnimations({subtree: true}).map(animation => animation.finished));
  drawLinks();
  const late = [...orders.values()].filter(job => job.late);
  const summary = document.createElement('strong');
  summary.textContent = (late.length ? orders.size + ' scheduled' : 'All ' + orders.size + ' orders on time') + ' · No conflicts';
  outcome.replaceChildren(summary);
  if (late.length) {
    const warning = document.createElement('div');
    warning.className = 'late-orders';
    const heading = document.createElement('strong');
    heading.textContent = late.length + ' of ' + orders.size + ' orders will ship late.';
    warning.append(heading);
    for (const {block} of late) {
      block.classList.add('late');
      const detail = document.createElement('div');
      detail.textContent = block.title;
      warning.append(detail);
    }
    outcome.append(warning);
    run.dataset.action = 'overtime';
    run.setAttribute('aria-describedby', 'overtime-plan');
    run.textContent = 'Great News! Overtime agreed.';
  } else {
    affected.forEach(job => job.block.classList.add('recovered'));
    // The two recovered orders belong to the same customer in this demo.
    const dates = affected.map(({id}) => orders.get(id))
      .sort((a, b) => a.finish - b.finish)
      .map(({part, finish}) => part + ' · ' + days[Math.ceil(finish) - 1]);
    const result = document.createElement('div');
    result.textContent = dates.join('  /  ');
    outcome.append(result);
    run.dataset.action = 'report';
    run.textContent = 'View delivery report';
  }
  run.disabled = false;
}

function showDeliveryReport() {
  const title = document.createElement('strong');
  title.textContent = 'Works Orders · Delivery schedule';
  const customer = document.createElement('div');
  customer.className = 'delivery-source';
  customer.textContent = 'To Northfield Engineering · Demo customer';
  const report = document.createElement('div');
  report.className = 'delivery-report';
  for (const id of [112, 104]) {
    const {part, finish} = orders.get(id);
    const line = document.createElement('div');
    const date = document.createElement('strong');
    date.textContent = days[Math.ceil(finish) - 1];
    line.append('WO ' + id + ' · ' + part, date);
    report.append(line);
  }
  outcome.replaceChildren(title, customer, report);
  run.dataset.action = 'email';
  run.replaceChildren(document.getElementById('delivery-email').content.cloneNode(true));
}

// Local animation only. No customer data or email service is involved.
async function simulateDeliveryEmail() {
  run.disabled = true;
  run.dataset.action = 'sending';
  const swipe = document.createElement('div');
  swipe.className = 'delivery-swipe';
  swipe.setAttribute('aria-hidden', 'true');
  swipe.append(run.querySelector('svg'));
  run.textContent = 'Sending…';
  run.parentElement.append(swipe);
  await Promise.allSettled(swipe.getAnimations().map(animation => animation.finished));
  swipe.remove();
  outcome.textContent = 'Demo email sent to Northfield Engineering.';
  run.dataset.action = 'reset';
  run.textContent = 'Reset schedule';
  run.disabled = false;
}

run.addEventListener('click', () => {
  if (run.dataset.action === 'report') return showDeliveryReport();
  if (run.dataset.action === 'email') return simulateDeliveryEmail();
  if (run.dataset.action !== 'reset') return play(run.dataset.action === 'overtime');
  delete run.dataset.action;
  tracks.forEach(track => track.replaceChildren());
  operations.length = 0;
  orders.clear();
  drawLinks();
  outcome.textContent = initialStatus;
  run.textContent = 'Auto-schedule';
});
