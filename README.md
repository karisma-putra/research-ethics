# Pencatatan keikutsertaan

Peserta dicatat ketika menyimpan identitas di halaman awal modul. Rekapan menyimpan nama, NIM, program studi, fakultas, universitas, jenis ujian, waktu pertama tercatat, dan waktu akses terakhir. NIM menjadi kunci agar kunjungan peserta yang sama memperbarui satu baris, bukan menambahkan duplikat. Jenis ujian yang disimpan adalah `kesmas` (Kesehatan Masyarakat) atau `pai` (Pendidikan Agama Islam).

Berkas CSV lama yang belum memiliki kolom jenis ujian tetap dapat dibaca. Kolom tersebut akan ditambahkan otomatis saat data peserta berikutnya disimpan; rekaman lama dipertahankan dan ditampilkan sebagai **Belum tercatat** untuk jenis ujian.

Data disimpan dalam `attendance.csv` di `/var/lib/etika-riset`, di luar direktori publik web. Untuk instalasi baru, siapkan izin direktori agar proses PHP Apache dapat menulis:

```sh
sudo install -d -o apache -g apache -m 0700 /var/lib/etika-riset
```

## Mengaktifkan halaman admin

Halaman `/etika-riset/admin/` meminta autentikasi HTTP Basic. Kata sandi tidak disimpan dalam kode aplikasi. Buat hash kata sandi kuat menggunakan `password_hash()` pada mesin tepercaya, lalu simpan berkas konfigurasi berikut di `/etc/etika-riset/admin.php`:

```php
<?php
return [
    'username' => 'admin',
    'password_hash' => 'GANTI_DENGAN_HASH_PASSWORD_DEFAULT',
];
```

Batasi akses berkas tersebut ke root dan grup PHP Apache:

```sh
sudo install -d -o root -g apache -m 0750 /etc/etika-riset
sudo chown root:apache /etc/etika-riset/admin.php
sudo chmod 0640 /etc/etika-riset/admin.php
```

Alternatifnya, sediakan hash melalui variabel lingkungan `ETIKA_RISET_ADMIN_PASSWORD_HASH` dan nama pengguna melalui `ETIKA_RISET_ADMIN_USERNAME`. Bila konfigurasi admin belum tersedia, halaman admin gagal tertutup dan tidak menampilkan data.

Setelah autentikasi, halaman admin menampilkan rekap dan menyediakan unduhan CSV melalui tombol **Unduh rekapan CSV**. Setiap baris juga memiliki tombol **Hapus** dengan konfirmasi; penghapusan memakai permintaan POST dan token CSRF, lalu memperbarui CSV secara atomik.
