if (document.querySelector('article[data-final-page]:not([hidden]) form')) {

const durationMinutes = 20;
const form = document.querySelector('article form');
const status = form.querySelector('[role="status"]');
const clock = document.querySelector('#exam-time');
const certificate = document.querySelector('#exam-certificate');
const nameInput = document.querySelector('#certificate-name');
const sheet = document.querySelector('#certificate-sheet');
const questions = [...form.querySelectorAll('fieldset')];
const submit = form.querySelector('button[type="submit"], button:not([type])');
const actions = submit.parentElement === form ? submit : submit.parentElement;
let deadline, interval, finished, percent;
const questionLinks = document.querySelector('#exam-question-links');
const progress = document.querySelector('#exam-progress');

function updateProgress() {
  const ordered = [...form.querySelectorAll('fieldset')];
  let answered = 0;
  ordered.forEach((question, index) => {
    const checked = Boolean(question.querySelector(':checked'));
    answered += Number(checked);
    const link = questionLinks.children[index];
    link.classList.toggle('answered', checked);
    link.textContent = (index + 1) + (checked ? ' ✓' : '');
    link.setAttribute('aria-label', 'Soal ' + (index + 1) +
      (checked ? ', terjawab' : ', belum dijawab'));
  });
  progress.textContent = answered + ' dari ' + ordered.length + ' terjawab';
}

function shuffle(items) {
  const order = [...items];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

function finish(expired) {
  if (finished) return;
  finished = true;
  clearInterval(interval);
  let correct = 0;
  for (const question of questions) {
    const answer = question.querySelector(':checked');
    const right = answer?.value === question.dataset.key;
    correct += Number(right);
    question.querySelector('.feedback').textContent =
      !answer ? 'Belum dijawab.' : right ? 'Benar.' : 'Kurang tepat.';
    question.disabled = true;
  }
  percent = Math.round(correct * 100 / questions.length);
  status.textContent = (expired ? 'Waktu habis. ' : '') +
    'Skor ' + correct + ' dari ' + questions.length + ' (' + percent + '%).';
  if (percent >= 80) {
    document.querySelector('#certificate-date').textContent = new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'long', timeZone: 'Asia/Jakarta'
    }).format(Date.now());
  }
  certificate.hidden = percent < 80;
  submit.disabled = true;
}

function updateTimer() {
  const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  clock.textContent = String(Math.floor(seconds / 60)).padStart(2, '0') +
    ':' + String(seconds % 60).padStart(2, '0');
  if (!seconds) finish(true);
}

function start() {
  clearInterval(interval);
  finished = false;
  submit.disabled = false;
  certificate.hidden = true;
  sheet.hidden = true;
  document.body.classList.remove('printing-certificate');
  status.textContent = '';
  questionLinks.replaceChildren();
  shuffle(questions).forEach((question, index) => {
    question.disabled = false;
    const legend = question.querySelector('legend');
    legend.textContent = (index + 1) + '. ' + legend.textContent.replace(/^\d+\.\s*/, '');
    const feedback = question.querySelector('.feedback');
    feedback.textContent = '';
    for (const option of shuffle(question.querySelectorAll('label'))) {
      option.querySelector('input').checked = false;
      feedback.before(option);
    }
    actions.before(question);
    question.id = 'soal-' + (index + 1);
    question.tabIndex = -1;
    const link = document.createElement('a');
    link.href = '#' + question.id;
    link.addEventListener('click', event => {
      event.preventDefault();
      question.focus({ preventScroll: true });
      question.scrollIntoView({ block: 'start' });
    });
    questionLinks.append(link);
  });
  updateProgress();
  deadline = Date.now() + durationMinutes * 60 * 1000;
  updateTimer();
  interval = setInterval(updateTimer, 250);
}

for (const type of ['copy', 'cut', 'paste']) {
  form.addEventListener(type, event => event.preventDefault());
}
document.addEventListener('keydown', event => {
  if (finished !== false || !(event.ctrlKey || event.metaKey)) return;
  if (['c', 'x', 'v'].includes(event.key.toLowerCase())) event.preventDefault();
});

let resetOnReturn = false;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (finished === false) {
      resetOnReturn = true;
      finished = true;
      clearInterval(interval);
    }
    return;
  }
  if (!resetOnReturn) return;
  resetOnReturn = false;
  restartForViolation('Tab ujian ditinggalkan.');
});

function restartForViolation(reason) {
  start();
  const warning = document.querySelector('#exam-violation');
  warning.textContent = 'Pelanggaran: ' + reason +
    ' Jawaban dihapus, soal diacak ulang, dan waktu kembali ke ' + durationMinutes + ' menit.';
  warning.hidden = false;
  warning.scrollIntoView({ block: 'start' });
}

document.addEventListener('keyup', event => {
  if (finished !== false || (event.key !== 'PrintScreen' && event.code !== 'PrintScreen')) return;
  event.preventDefault();
  restartForViolation('Tombol tangkapan layar terdeteksi.');
});

form.addEventListener('change', updateProgress);
form.addEventListener('submit', event => {
  event.preventDefault();
  updateTimer();
  if (!finished && form.reportValidity()) finish(false);
});
form.addEventListener('reset', event => {
  event.preventDefault();
  const rules = new URL('tata-tertib.html', location.href);
  rules.search = location.search;
  location.assign(rules.href);
});

document.querySelector('#certificate-print').addEventListener('click', () => {
  if (!finished || percent < 80) return;
  const name = nameInput.value.trim();
  nameInput.setCustomValidity(name ? '' : 'Masukkan nama peserta.');
  if (!nameInput.reportValidity()) return;
  document.querySelector('#certificate-recipient').textContent = name;
  sheet.hidden = false;
  document.body.classList.add('printing-certificate');
  window.print();
});
window.addEventListener('afterprint', () => {
  sheet.hidden = true;
  document.body.classList.remove('printing-certificate');
});
const identity = etikaRiset.readIdentity();
if (etikaRiset.trackFor(identity)) {
  nameInput.value = identity.nama;
  nameInput.readOnly = true;
  start();
} else {
  const rules = new URL('../index.html', location.href);
  rules.search = location.search;
  location.replace(rules.href);
}
}
