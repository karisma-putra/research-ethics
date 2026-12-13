for (const gallery of document.querySelectorAll('[data-gallery]')) {
  const slides = [...gallery.querySelectorAll('figure')];
  if (slides.length < 2) continue;

  const viewport = document.createElement('div');
  viewport.className = 'gallery-viewport';
  const track = document.createElement('div');
  track.className = 'gallery-track';
  viewport.append(track);
  gallery.prepend(viewport);
  for (const slide of slides) {
    slide.hidden = false;
    track.append(slide);
  }

  let index = 0;
  const position = gallery.querySelector('output');
  function show() {
    track.style.transform = 'translateX(' + (-index * 100) + '%)';
    slides.forEach((slide, i) => {
      slide.inert = i !== index;
      slide.setAttribute('aria-hidden', String(i !== index));
    });
    position.textContent = (index + 1) + ' / ' + slides.length;
  }

  for (const button of gallery.querySelectorAll('button[data-step]')) {
    const step = Number(button.dataset.step);
    button.setAttribute('aria-label', button.textContent.trim());
    const arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = step < 0 ? '‹' : '›';
    button.replaceChildren(arrow);
    viewport.append(button);
    button.addEventListener('click', () => {
      index = (index + step + slides.length) % slides.length;
      show();
    });
  }
  show();
}
