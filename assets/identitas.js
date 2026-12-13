const identityForm = document.querySelector('#exam-identity');
const identityKey = etikaRiset.identityKey;
const fields = [...etikaRiset.identityFields, 'jenisUjian'];

const saveButton = identityForm.querySelector('[type="submit"]');
const resetButton = document.querySelector('#reset-identity');
const feedback = identityForm.querySelector('[role="status"]');
const notice = document.createElement('p');
notice.textContent = 'Identitas ini akan dicatat untuk rekap keikutsertaan modul. Data disimpan berdasarkan NIM dan hanya dapat diakses melalui halaman admin.';
identityForm.before(notice);
saveButton.textContent = 'Simpan identitas & catat keikutsertaan';

let identityLocked = false;
let saving = false;

function setLocked(locked) {
  identityLocked = locked;
  for (const key of fields) {
    const field = identityForm.elements[key];
    if (field.tagName === 'SELECT') field.disabled = locked;
    else field.readOnly = locked;
  }
  saveButton.disabled = locked || saving;
  resetButton.hidden = !locked;
}

try {
  const previous = etikaRiset.readIdentity();
  if (previous && etikaRiset.identityFields.every(key => previous[key])) {
    for (const key of etikaRiset.identityFields) identityForm.elements[key].value = previous[key];
    if (previous.jenisUjian) identityForm.elements.jenisUjian.value = previous.jenisUjian;
    if (etikaRiset.trackFor(previous) && identityForm.checkValidity()) {
      void recordAttendance(previous);
    } else {
      feedback.textContent = 'Pilih jenis ujian lalu simpan identitas untuk mencatat keikutsertaan.';
    }
  }
} catch {
  feedback.textContent = 'Identitas tersimpan sebelumnya tidak dapat dibaca. Silakan isi kembali.';
}

async function recordAttendance(identity) {
  if (saving || identityLocked) return;
  saving = true;
  saveButton.disabled = true;
  feedback.textContent = 'Mencatat keikutsertaan…';
  try {
    const response = await fetch('attendance.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(identity)
    });
    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error('Respons server tidak valid. Silakan coba kembali.');
    }
    if (!response.ok || !result.ok) {
      throw new Error(result.error || 'Data keikutsertaan gagal disimpan.');
    }
    try {
      sessionStorage.setItem(identityKey, JSON.stringify(identity));
    } catch {
      feedback.textContent = 'Keikutsertaan tercatat, tetapi identitas tidak dapat disimpan di browser. Izinkan penyimpanan sesi untuk melanjutkan.';
      return;
    }
    setLocked(true);
    document.dispatchEvent(new Event('exam-identity-saved'));
    feedback.textContent = 'Identitas tersimpan dan keikutsertaan tercatat: ' + identity.nama + ' · NIM ' + identity.nim + '.';
  } catch (error) {
    feedback.textContent = error instanceof TypeError
      ? 'Keikutsertaan gagal dicatat karena koneksi tidak tersedia. Periksa koneksi, lalu coba kembali.'
      : error instanceof Error ? error.message : 'Keikutsertaan gagal dicatat. Silakan coba kembali.';
  } finally {
    saving = false;
    saveButton.disabled = identityLocked;
  }
}

identityForm.addEventListener('submit', event => {
  event.preventDefault();
  if (saving || identityLocked) return;
  const identity = {};
  for (const key of fields) {
    const input = identityForm.elements[key];
    input.value = input.value.trim();
    if (!input.reportValidity()) return;
    identity[key] = input.value;
  }
  if (!etikaRiset.trackFor(identity)) {
    feedback.textContent = 'Pilih jenis ujian yang valid untuk melanjutkan.';
    return;
  }
  void recordAttendance(identity);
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
