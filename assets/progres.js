const etikaRiset = {
  identityKey: 'etika-riset-identitas-ujian',
  identityFields: ['nama', 'nim', 'prodi', 'fakultas', 'universitas'],
  tracks: {
    kesmas: { label: 'Kesehatan Masyarakat', units: ['1101', '1102', '1103', '1104'], exam: 'soal.html' },
    pai: { label: 'Pendidikan Agama Islam', units: ['0117', '0118'], exam: 'soal-pai.html' }
  },
  readIdentity() {
    try {
      return JSON.parse(sessionStorage.getItem(this.identityKey));
    } catch {
      return null;
    }
  },
  trackFor(identity) {
    if (!identity || !this.identityFields.every(field => identity[field])) return null;
    return Object.hasOwn(this.tracks, identity.jenisUjian) ? this.tracks[identity.jenisUjian] : null;
  }
};

(() => {
  const progressKey = 'etika-riset-progres-sesi';
  const sidebarKey = 'etika-riset-sidebar-sesi';
  const nav = document.querySelector('main > nav');
  const menus = [...nav.querySelectorAll(':scope > details')];
  const article = document.querySelector('main > article');
  const requestedUnit = location.pathname.match(/\/unit-(\d+)\//)?.[1];
  const examRules = article.querySelector('#exam-rules');
  const finalPage = article.dataset.finalPage;
  const finalLink = nav.querySelector('a[href$="ujian/tata-tertib.html"]');
  const questionNav = nav.querySelector('.exam-navigation');

  const panel = document.createElement('section');
  panel.className = 'unit-progress';
  panel.innerHTML = '<h2>Progres kuis unit</h2><progress aria-label="Progres kuis unit"></progress><p aria-live="polite"></p>';
  const progress = panel.querySelector('progress');
  const progressText = panel.querySelector('p');
  const participant = document.createElement('p');
  participant.className = 'participant-name';
  const trackName = document.createElement('p');
  trackName.className = 'participant-track';
  const identityNote = document.createElement('p');
  identityNote.className = 'unit-identity-note';
  identityNote.textContent = 'Simpan identitas dan pilih jenis ujian di halaman utama.';
  nav.prepend(participant, trackName, panel, identityNote);

  const restriction = document.createElement('article');
  restriction.hidden = true;
  const restrictionTitle = document.createElement('h1');
  const restrictionText = document.createElement('p');
  const restrictionLink = document.createElement('a');
  restriction.append(restrictionTitle, restrictionText, restrictionLink);
  article.before(restriction);

  const home = document.querySelector('header a').href;
  const menuUnit = menu => menu.querySelector('summary').dataset.unit;
  let done = new Set();
  let sidebarState;
  try {
    done = new Set((sessionStorage.getItem(progressKey) || '').split(',').filter(Boolean));
    sidebarState = JSON.parse(sessionStorage.getItem(sidebarKey));
  } catch {}

  function lockMessage(track) {
    return 'Selesaikan ' + track.units.length + ' kuis unit ' + track.label + ' dengan nilai 100% untuk membuka ujian akhir.';
  }

  function render(initial = false) {
    const identity = etikaRiset.readIdentity();
    const track = etikaRiset.trackFor(identity);
    const completed = track ? track.units.filter(unit => done.has(unit)).length : 0;
    const unlocked = Boolean(track && completed === track.units.length);

    participant.hidden = !track;
    trackName.hidden = !track;
    panel.hidden = !track;
    identityNote.hidden = Boolean(track);
    if (track) {
      const number = document.createElement('span');
      number.className = 'participant-nim';
      number.textContent = ' · NIM ' + identity.nim;
      participant.replaceChildren(identity.nama, number);
      trackName.textContent = track.label;
      progress.max = track.units.length;
      progress.value = completed;
      progressText.textContent = completed + ' dari ' + track.units.length + ' kuis selesai';
    }

    for (const menu of menus) {
      const unit = menuUnit(menu);
      const visible = Boolean(track?.units.includes(unit));
      menu.hidden = !visible;
      menu.inert = !visible;
      if (!visible) menu.open = false;
      else if (initial && Array.isArray(sidebarState?.openMenus)) menu.open = sidebarState.openMenus.includes(unit);
      if (visible && initial && unit === requestedUnit) menu.open = true;

      const summary = menu.querySelector('summary');
      let mark = summary.querySelector('.completion-mark');
      if (!mark) {
        mark = document.createElement('span');
        mark.className = 'completion-mark';
        summary.append(mark);
      }
      mark.textContent = done.has(unit) ? ' ✓ Selesai' : '';
    }

    finalLink.textContent = unlocked ? 'Ujian akhir' : 'Ujian akhir · Terkunci';
    finalLink.setAttribute('aria-disabled', String(!unlocked));
    if (examRules) {
      examRules.action = track?.exam || 'soal.html';
      examRules.querySelector('button').disabled = !unlocked;
      const note = examRules.querySelector('[data-exam-note]');
      note.hidden = unlocked;
      note.textContent = track ? lockMessage(track) : identityNote.textContent;
      article.querySelector('[data-track-label]').textContent = track ? track.label : '';
      article.querySelector('[data-required-quizzes]').textContent = track ? track.units.length + ' kuis unit jalurnya' : 'seluruh kuis unit pada jenis ujian yang dipilih';
    }

    const wrongUnit = requestedUnit && !track?.units.includes(requestedUnit);
    const wrongExam = finalPage && (!unlocked || finalPage !== identity?.jenisUjian);
    article.hidden = Boolean(wrongUnit || wrongExam);
    restriction.hidden = !article.hidden;
    if (questionNav) questionNav.hidden = article.hidden;
    if (!restriction.hidden) {
      restrictionTitle.textContent = finalPage ? 'Ujian akhir terkunci' : 'Unit belum tersedia';
      restrictionText.textContent = !track ? identityNote.textContent : wrongUnit
        ? 'Unit ini berada di luar jenis ujian yang Anda pilih.'
        : !unlocked ? lockMessage(track) : 'Buka tata tertib untuk mulai ujian akhir ' + track.label + '.';
      restrictionLink.href = wrongExam && track ? finalLink.href : home;
      restrictionLink.textContent = wrongExam && track ? 'Buka tata tertib ujian akhir' : 'Kembali ke halaman utama';
    }
  }

  document.addEventListener('exam-identity-saved', () => {
    if (!etikaRiset.trackFor(etikaRiset.readIdentity())) {
      done.clear();
      sidebarState = null;
      nav.scrollTop = 0;
      try {
        sessionStorage.removeItem(progressKey);
        sessionStorage.removeItem(sidebarKey);
      } catch {}
    }
    render();
  });

  finalLink.addEventListener('click', event => {
    if (finalLink.getAttribute('aria-disabled') !== 'true') return;
    event.preventDefault();
    const track = etikaRiset.trackFor(etikaRiset.readIdentity());
    if (track) progressText.textContent = lockMessage(track);
  });

  document.addEventListener('unit-quiz-complete', event => {
    const track = etikaRiset.trackFor(etikaRiset.readIdentity());
    const unit = event.detail;
    if (unit !== requestedUnit || !track?.units.includes(unit)) return;
    done.add(unit);
    const menu = menus.find(item => menuUnit(item) === unit);
    if (menu) menu.open = false;
    try { sessionStorage.setItem(progressKey, [...done].join(',')); } catch {}
    render();
  });

  window.addEventListener('pagehide', () => {
    if (menus.every(menu => menu.inert)) return;
    try {
      sessionStorage.setItem(sidebarKey, JSON.stringify({
        scrollTop: nav.scrollTop,
        openMenus: menus.filter(menu => menu.open).map(menuUnit)
      }));
    } catch {}
  });

  window.addEventListener('pageshow', event => {
    if (event.persisted) location.reload();
  });

  render(true);
  if (Number.isFinite(sidebarState?.scrollTop)) nav.scrollTop = sidebarState.scrollTop;
})();
