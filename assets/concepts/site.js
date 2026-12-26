(() => {
const menu = document.querySelector('#menu');
const links = document.querySelector('#links');
const dropdowns = links.querySelectorAll('.nav-dropdown');
function closeDropdownsExcept(target) {
  for (const dropdown of dropdowns) {
    if (!dropdown.contains(target)) dropdown.open = false;
  }
}
function setMenu(open) {
  if (!open) closeDropdownsExcept(null);
  links.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => setMenu(!links.classList.contains('open')));
links.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
function closeOutside(event) {
  if (!links.contains(event.target) && event.target !== menu) setMenu(false);
  else if (event.type === 'click' || !menu.offsetWidth) closeDropdownsExcept(event.target);
}
document.addEventListener('click', closeOutside);
document.addEventListener('focusin', closeOutside);
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const dropdown = links.querySelector('.nav-dropdown[open]');
  if (dropdown) {
    dropdown.open = false;
    dropdown.querySelector('summary').focus();
  } else if (links.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

const move = document.querySelector('#move');
async function finishScheduleMove(job) {
  move.disabled = true;
  await Promise.allSettled(job.getAnimations().map(animation => animation.finished));
  await new Promise(resolve => setTimeout(resolve, 300));
  move.disabled = false;
}

function showScheduleAlert(status, heading, message) {
  const title = document.createElement('strong');
  title.textContent = heading;
  status.replaceChildren(title, message);
}

move?.addEventListener('click', async () => {
  const board = move.closest('.board');
  const status = board.querySelector('[role=status]');
  if (board.dataset.state === 'conflict') {
    board.dataset.state = 'resolving';
    status.textContent = 'Moving inspection to 14:00…';
    await finishScheduleMove(board.querySelector('.inspection'));
    board.dataset.state = 'overtime';
    showScheduleAlert(status, 'Overtime required', 'The inspectors’ shift ends at 16:00. Baseplate inspection finishes at 16:30, so they’ll need 30 minutes of overtime.');
    move.textContent = 'Overtime agreed';
  } else if (board.dataset.state === 'overtime') {
    board.dataset.state = 'approved';
    showScheduleAlert(status, 'Rush order scheduled', 'The inspectors have agreed to 30 minutes of overtime. Baseplate inspection finishes at 16:30.');
    move.textContent = 'Reset schedule';
  } else if (board.dataset.state === 'approved') {
    delete board.dataset.state;
    board.querySelector('.rush').hidden = true;
    status.textContent = 'Baseplate on the lathe at 10:00 · Inspection at 12:00';
    move.textContent = 'Fit in rush order';
  } else {
    board.dataset.state = 'moving';
    board.querySelector('.rush').hidden = false;
    status.textContent = 'Moving baseplate machining to 12:00–14:00…';
    await finishScheduleMove(board.querySelector('.baseplate:not(.inspection)'));
    board.dataset.state = 'conflict';
    showScheduleAlert(status, 'Conflict detected', 'Inspection starts at 12:00. The baseplate won’t be ready until 14:00.');
    move.textContent = 'Move operation';
  }
});

// Keep direct links as a fallback and load the external player only on request.
function videoSource(link) {
  if (link.dataset.embed) return link.dataset.embed;
  const url = new URL(link.href);
  if (url.hostname === 'vimeo.com' && /^\/\d+$/.test(url.pathname)) {
    return 'https://player.vimeo.com/video' + url.pathname + '?autoplay=1&dnt=1';
  }
  let id;
  if (url.hostname === 'youtu.be') id = url.pathname.slice(1);
  if (['www.youtube.com', 'youtube.com'].includes(url.hostname)) {
    id = url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.split('/embed/')[1];
  }
  if (id && /^[\w-]{11}$/.test(id)) return 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1';
}
let closeVideo;
for (const link of document.querySelectorAll('.phone-preview, .blog-content a[href]')) {
  const src = videoSource(link);
  if (!src) continue;
  link.setAttribute('aria-expanded', 'false');
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const expanded = link.getAttribute('aria-expanded') === 'true';
    if (closeVideo) closeVideo(false);
    if (expanded) return;
    const player = document.createElement('div');
    player.className = 'inline-video';
    const frame = document.createElement('iframe');
    frame.title = link.textContent.trim() || 'Video';
    frame.allow = 'autoplay; fullscreen; picture-in-picture';
    frame.allowFullscreen = true;
    frame.src = src;
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'Close video ×';
    player.append(frame, close);
    const phone = link.classList.contains('phone-preview');
    const anchor = phone ? link : link.closest('p, li') || link;
    if (anchor.matches('li')) anchor.append(player);
    else anchor.after(player);
    if (phone) link.hidden = true;
    link.setAttribute('aria-expanded', 'true');
    closeVideo = (restoreFocus = true) => {
      player.remove();
      link.hidden = false;
      link.setAttribute('aria-expanded', 'false');
      if (restoreFocus) link.focus();
      closeVideo = null;
    };
    close.addEventListener('click', () => closeVideo());
    player.scrollIntoView({block: 'nearest'});
    close.focus({preventScroll: true});
  });
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && closeVideo) closeVideo();
});

const stages = document.querySelectorAll('.stages button');
function showStage(stage) {
  if (closeVideo) closeVideo(false);
  for (const button of stages) {
    button.setAttribute('aria-pressed', String(button === stage));
    document.getElementById(button.getAttribute('aria-controls')).hidden = button !== stage;
  }
}
const advance = document.querySelector('#advance');
const jobSteps = [...document.querySelectorAll('#order .progress button')];
if (jobSteps.length) {
  const detail = document.querySelector('#job-detail');
  function selectStep(index) {
    const step = jobSteps[index];
    showStage(stages[index]);
    document.querySelector('#order [aria-current]').removeAttribute('aria-current');
    step.parentElement.setAttribute('aria-current', 'step');
    detail.querySelector('[role=status]').textContent = step.dataset.example;
    detail.querySelector('a').textContent = 'Explore ' + step.textContent + ' ↓';
    advance.textContent = step.dataset.action + ' →';
  }
  const currentStep = () => jobSteps.findIndex(step => step.parentElement.hasAttribute('aria-current'));
  stages.forEach((stage, index) => stage.addEventListener('click', () => selectStep(index)));
  jobSteps.forEach((step, index) => step.addEventListener('click', () => selectStep(index)));
  advance.addEventListener('click', () => selectStep((currentStep() + 1) % jobSteps.length));
} else {
  stages.forEach(stage => stage.addEventListener('click', () => showStage(stage)));
}
if (advance && !jobSteps.length) {
  const steps = [
    ['The customer has a quote for 24 drive flanges.', 'Plan job'],
    ['The CNC lathe is booked for 10:00.', 'Start machining'],
    ['Machining has started on the CNC lathe.', 'Dispatch order'],
    ['All 24 flanges have shipped. The order is ready to invoice.', 'Replay from quote']
  ];
  const milestones = [...document.querySelectorAll('.progress li')];
  advance.addEventListener('click', () => {
    const current = milestones.findIndex(item => item.hasAttribute('aria-current'));
    const next = (current + 1) % steps.length;
    milestones[current].removeAttribute('aria-current');
    milestones[next].setAttribute('aria-current', 'step');
    advance.closest('.board').querySelector('[role=status]').textContent = steps[next][0];
    advance.textContent = steps[next][1] + ' →';
  });
}

const questions = document.querySelectorAll('.questions button');
const stackedQuestions = window.matchMedia('(max-width: 820px)');
if (questions.length) {
  stackedQuestions.addEventListener('change', () => {
    if (!stackedQuestions.matches && !document.querySelector('.questions [aria-expanded=true]')) {
      questions[0].click();
    }
  });
}
for (const question of questions) {
  question.addEventListener('click', () => {
    const stacked = stackedQuestions.matches;
    const collapse = stacked && question.getAttribute('aria-expanded') === 'true';
    for (const button of questions) {
      const open = button === question && !collapse;
      button.setAttribute('aria-expanded', String(open));
      document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
    }
    if (stacked && question.getBoundingClientRect().top < 0) {
      question.scrollIntoView({block: 'start'});
    }
  });
}

const preferences = document.querySelector('#preferences');
if (preferences) {
  document.querySelector('#cookie-settings').addEventListener('click', () => {
    const choice = document.cookie.match(/(?:^|; )cookie_consent=(accepted|rejected)/)?.[1];
    document.querySelector('#cookie-choice').textContent = choice === 'accepted'
      ? 'Analytics are currently allowed.' : 'Analytics are currently off.';
    preferences.returnValue = '';
    preferences.showModal();
  });
  preferences.addEventListener('close', () => {
    const choice = preferences.returnValue;
    if (choice === 'accepted' || choice === 'rejected') {
      document.cookie = 'cookie_consent=' + choice + '; Max-Age=31536000; Path=/; SameSite=Lax';
      if (document.getElementById('cookie-consent')) window.location.reload();
    }
  });
}
})();

for (const modes of document.querySelectorAll('.screen-modes')) {
  const link = modes.parentElement.querySelector('a');
  const image = link.querySelector('img');
  const options = modes.querySelectorAll('button');
  for (const option of options) {
    option.addEventListener('click', () => {
      for (const button of options) {
        button.setAttribute('aria-pressed', String(button === option));
      }
      link.href = image.src = option.dataset.src;
      modes.querySelector('small').textContent = option.dataset.scale;
    });
  }
  modes.hidden = false;
}
