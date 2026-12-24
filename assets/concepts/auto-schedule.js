// Each example order has one remaining operation. Durations are in half-day shifts.
const queues = [
  [['Shafts', 2, 'Mon'], ['Bushes', 3, 'Wed'], ['Pins', 2, 'Thu'], ['Rollers', 3, 'Thu']],
  [['Plates', 3, 'Tue'], ['Blocks', 2, 'Wed'], ['Jaws', 2, 'Thu'], ['Housings', 2, 'Fri']],
  [['Panels', 2, 'Mon'], ['Guards', 2, 'Tue'], ['Covers', 2, 'Wed'], ['Brackets', 2, 'Wed']],
  [['Trays', 3, 'Tue'], ['Channels', 3, 'Wed'], ['Frames', 2, 'Fri']]
];
const tracks = document.querySelectorAll('.week-track');
const days = Array.from(document.querySelectorAll('.week-days span'), el => el.textContent).slice(1);
const run = document.getElementById('auto-run');
const outcome = document.getElementById('outcome');
const initialStatus = outcome.textContent;
const initialAction = run.textContent;

run.addEventListener('click', async () => {
  if (tracks[0].childElementCount) {
    tracks.forEach(track => track.replaceChildren());
    outcome.textContent = initialStatus;
    run.textContent = initialAction;
    return;
  }

  run.disabled = true;
  run.textContent = 'Scheduling…';
  outcome.textContent = 'Finding available capacity…';
  const jobs = [];
  queues.forEach((orders, row) => {
    let nextSlot = 0;
    for (const [part, duration, due] of orders) {
      const start = nextSlot;
      nextSlot += duration;
      const finish = days[Math.ceil(nextSlot / 2) - 1];
      const id = 101 + jobs.length;
      const block = document.createElement('span');
      block.style.gridColumn = (start + 1) + ' / span ' + duration;
      block.style.setProperty('--delay', (start * 150 + row * 50) + 'ms');
      block.textContent = id;
      const label = document.createElement('span');
      label.textContent = ' · ' + part;
      block.append(label);
      block.title = 'WO ' + id + ' · ' + part + ' · Due ' + due + ' · Finishes ' + finish;
      block.setAttribute('aria-label', block.title);
      tracks[row].append(block);
      jobs.push({block, overdue: nextSlot > (days.indexOf(due) + 1) * 2});
    }
  });

  await Promise.allSettled(document.getElementById('week').getAnimations({subtree: true})
    .map(animation => animation.finished));
  const late = jobs.filter(job => job.overdue);
  const summary = document.createElement('strong');
  summary.textContent = jobs.length + ' scheduled · No conflicts';
  const warning = document.createElement('div');
  warning.className = 'late-orders';
  const heading = document.createElement('strong');
  heading.textContent = late.length + ' of ' + jobs.length + ' orders will ship late. Optimisation required.';
  warning.append(heading);
  for (const {block} of late) {
    block.classList.add('late');
    const detail = document.createElement('div');
    detail.textContent = block.title;
    warning.append(detail);
  }
  outcome.replaceChildren(summary, warning);
  run.textContent = 'Reset schedule';
  run.disabled = false;
});
