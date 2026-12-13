const quiz = document.querySelector('article form');
const questions = [...quiz.querySelectorAll('fieldset[data-key]')];
const checkAnswers = quiz.querySelector('button[type="submit"], button:not([type])');

quiz.addEventListener('submit', () => {
  for (const question of questions) question.disabled = true;
  checkAnswers.disabled = true;
});

function shuffleQuizItems(items) {
  const order = [...items];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

quiz.addEventListener('reset', () => {
  for (const question of questions) question.disabled = false;
  checkAnswers.disabled = false;
  const anchor = document.createComment('questions');
  questions.at(-1).after(anchor);
  shuffleQuizItems(questions).forEach((question, index) => {
    const legend = question.querySelector('legend');
    legend.textContent = (index + 1) + '. ' + legend.textContent.replace(/^\d+\.\s*/, '');
    const labels = [...question.querySelectorAll('label')];
    const marker = document.createComment('answers');
    labels.at(-1).after(marker);
    for (const label of shuffleQuizItems(labels)) marker.before(label);
    marker.remove();
    anchor.before(question);
  });
  anchor.remove();
});
