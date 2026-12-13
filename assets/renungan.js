for (const question of document.querySelectorAll('[data-answer]')) {
  const feedback = question.querySelector('.reflection-feedback');
  for (const button of question.querySelectorAll('button[data-choice]')) {
    button.addEventListener('click', () => {
      for (const choice of question.querySelectorAll('button[data-choice]')) {
        choice.setAttribute('aria-pressed', String(choice === button));
      }
      feedback.querySelector('strong').textContent =
        button.dataset.choice === question.dataset.answer ? 'Benar.' : 'Kurang tepat.';
      feedback.hidden = false;
    });
  }
}
