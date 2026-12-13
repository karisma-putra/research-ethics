(() => {
  const form = document.querySelector('#cocokkan-integritas');
  const items = [...form.querySelectorAll('fieldset')];
  const check = form.querySelector('[type="submit"]');
  const summary = form.querySelector('.personal-reflection-summary');
  const summaryText = summary.querySelector('p');

  form.addEventListener('submit', event => {
    event.preventDefault();
    const advice = [];
    for (const item of items) {
      const correct = item.querySelector('select').value === item.dataset.value;
      const feedback = item.querySelector('.reflection-feedback');
      feedback.querySelector('strong').textContent = correct ? 'Benar.' : 'Kurang tepat.';
      feedback.querySelector('p').textContent = item.dataset.advice;
      feedback.hidden = false;
      item.disabled = true;
      if (!correct) advice.push(item.dataset.advice);
    }
    check.disabled = true;
    const score = items.length - advice.length;
    const suggestion = advice.length
      ? advice.join(' ')
      : 'Terapkan keenam nilai itu saat mengerjakan tugas atau penelitian. Mulailah dengan mencatat sumber, menyepakati kontribusi kelompok, dan menyajikan hasil sesuai data.';
    summary.hidden = false;
    summaryText.textContent = 'Anda mencocokkan ' + score + ' dari ' + items.length + ' perilaku dengan tepat. ' + suggestion;
  });

  form.addEventListener('reset', () => {
    for (const item of items) {
      item.disabled = false;
      item.querySelector('.reflection-feedback').hidden = true;
    }
    check.disabled = false;
    summary.hidden = true;
    summaryText.textContent = '';
  });
})();
