const identityForm = document.querySelector('#exam-identity');
const identityKey = etikaRiset.identityKey;
const fields = [...etikaRiset.identityFields, 'jenisUjian'];

const saveButton = identityForm.querySelector('[type="submit"]');
const resetButton = document.querySelector('#reset-identity');
const feedback = identityForm.querySelector('[role="status"]');

function setLocked(locked) {
  for (const key of fields) {
    const field = identityForm.elements[key];
    if (field.tagName === 'SELECT') field.disabled = locked;
    else field.readOnly = locked;
  }
  saveButton.disabled = locked;
  resetButton.hidden = !locked;
}

const previous = etikaRiset.readIdentity();
if (previous) {
  for (const key of fields) identityForm.elements[key].value = previous[key] || '';
  if (etikaRiset.trackFor(previous) && identityForm.checkValidity()) setLocked(true);
}

identityForm.addEventListener('submit', event => {
  event.preventDefault();
  if (saveButton.disabled) return;
  const identity = {};
  for (const key of fields) {
    const input = identityForm.elements[key];
    input.value = input.value.trim();
    if (!input.reportValidity()) return;
    identity[key] = input.value;
  }
  try {
    sessionStorage.setItem(identityKey, JSON.stringify(identity));
  } catch {
    identityForm.querySelector('[role="status"]').textContent =
      'Browser tidak dapat menyimpan identitas. Izinkan penyimpanan sesi untuk melanjutkan.';
    return;
  }
  setLocked(true);
  document.dispatchEvent(new Event('exam-identity-saved'));
  feedback.textContent = 'Identitas tersimpan: ' + identity.nama + ' · NIM ' + identity.nim +
    ' · ' + etikaRiset.trackFor(identity).label + '.';
});
resetButton.addEventListener('click', () => {
  try {
    sessionStorage.removeItem(identityKey);
  } catch {
    feedback.textContent = 'Identitas tidak dapat direset.';
    return;
  }
  identityForm.reset();
  setLocked(false);
  document.dispatchEvent(new Event('exam-identity-saved'));
  feedback.textContent = 'Identitas direset. Silakan isi kembali.';
  identityForm.elements.nama.focus();
});
