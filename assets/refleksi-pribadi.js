const personalReflection = document.querySelector('#refleksi-pribadi');
const reflectionSummary = personalReflection.querySelector('.personal-reflection-summary');
const summaryText = reflectionSummary.querySelector('p');
const reflectionGroups = [...personalReflection.querySelectorAll('[data-reflection-group]')];
const topicList = new Intl.ListFormat('id', { type: 'conjunction' });

function showReflectionSummary() {
  const answers = { pandangan: { ya: [], tidak: [] }, perilaku: { ya: [], tidak: [] } };

  const suggestions = [];

  for (const question of reflectionGroups) {
    const choice = question.querySelector('input:checked');
    answers[question.dataset.reflectionGroup][choice.value].push(question.dataset.topic);
    if (choice.value === 'ya' && question.dataset.advice) {
      suggestions.push(question.dataset.advice);
    }
  }

  const { pandangan, perilaku } = answers;
  const sentences = [];

  if (pandangan.ya.length) {
    sentences.push('Anda setuju dengan ' + topicList.format(pandangan.ya) + '.');
  }
  if (pandangan.tidak.length) {
    sentences.push('Anda tidak setuju dengan ' + topicList.format(pandangan.tidak) + '.');
  }
  if (perilaku.ya.length) {
    sentences.push('Dalam 12 bulan terakhir, Anda menyatakan pernah ' + topicList.format(perilaku.ya) + '.');
  }
  if (perilaku.tidak.length) {
    const opening = perilaku.ya.length ? 'Pada periode yang sama, ' : 'Dalam 12 bulan terakhir, ';
    sentences.push(opening + 'Anda menyatakan tidak pernah ' + topicList.format(perilaku.tidak) + '.');
  }

  if (suggestions.length) {
    sentences.push('Untuk langkah berikutnya, ' + topicList.format(suggestions) + '.');
  } else {
    sentences.push('Pertahankan kebiasaan jujur dengan menyiapkan ujian sejak awal, mencatat sumber saat mengerjakan tugas, dan meminta bantuan lebih awal jika menemui kesulitan.');
  }
  if (pandangan.tidak.length) {
    sentences.push('Saat menghadapi pilihan yang sulit, pertimbangkan dampaknya terhadap kepercayaan orang lain dan keadilan bagi teman sekelas.');
  }
  reflectionSummary.hidden = false;
  summaryText.textContent = sentences.join(' ');
}

personalReflection.addEventListener('submit', event => {
  event.preventDefault();
  showReflectionSummary();
});

personalReflection.addEventListener('change', () => {
  if (!reflectionSummary.hidden) showReflectionSummary();
});

personalReflection.addEventListener('reset', () => {
  reflectionSummary.hidden = true;
  summaryText.textContent = '';
});
