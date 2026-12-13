# Modul Etika Riset

## Tentang aplikasi

Modul Etika Riset adalah website pembelajaran mandiri yang membantu peserta
memahami prinsip, dilema, dan praktik etika dalam kegiatan akademik dan
penelitian. Peserta dapat mempelajari materi secara bertahap, membaca contoh
kasus dan bahan refleksi, mengerjakan kuis, lalu mengikuti ujian akhir sesuai
jalur pembelajaran yang dipilih.

Website ini menyediakan dua jalur:

### Kesehatan Masyarakat

- Basis data besar.
- Analisis dan konsultasi statistik.
- Survei dan studi tindak lanjut.
- Intervensi berbasis komunitas.

### Pendidikan Agama Islam

- Dasar integritas akademik.
- Kecurangan akademik dan upaya mitigasinya.

Setiap jalur memiliki materi dan kuisnya sendiri. Peserta memilih jalur ketika
menyimpan identitas di halaman utama; pilihan tersebut mengatur unit yang
ditampilkan dan ujian akhir yang dapat dibuka.

## Alur belajar peserta

1. Peserta mengisi nama lengkap, NIM, program studi, fakultas, universitas,
   dan jenis ujian pada halaman utama.
2. Peserta mempelajari unit yang tersedia untuk jalur pilihannya. Materi dapat
   memuat uraian, ilustrasi, contoh kasus, renungan, referensi, dan aktivitas
   pembelajaran.
3. Peserta mengerjakan kuis pada setiap unit. Ujian akhir baru terbuka setelah
   seluruh kuis pada jalur tersebut diselesaikan dengan nilai 100%.
4. Peserta mengikuti ujian akhir yang terdiri atas 20 soal dengan batas waktu
   20 menit. Nilai minimal 80% diperlukan untuk mencetak sertifikat.

Modul menampilkan progres kuis selama sesi belajar. Identitas dan progres sesi
disimpan di penyimpanan sesi browser agar dapat digunakan ketika peserta
berpindah halaman.

## Halaman admin dan rekapan peserta

Halaman admin di `/etika-riset/admin/` ditujukan untuk pengelola modul, bukan
untuk peserta umum. Setelah autentikasi, pengelola dapat:

- melihat rekapan peserta dan jenis ujian yang dipilih;
- mengunduh rekapan dalam format CSV; dan
- menghapus satu rekaman peserta setelah konfirmasi.

Setiap NIM menjadi kunci rekaman: kunjungan dengan NIM yang sama memperbarui
identitas, jenis ujian, dan waktu akses terakhir, bukan membuat baris duplikat.
Data yang dicatat meliputi nama, NIM, program studi, fakultas, universitas,
jenis ujian, waktu pertama tercatat, dan waktu akses terakhir.

Penghapusan rekaman hanya tersedia setelah autentikasi admin dan menggunakan
permintaan POST dengan token CSRF. Data peserta disimpan di luar direktori
publik web, secara default di `/var/lib/etika-riset/attendance.csv`. Jangan
menaruh CSV peserta, kata sandi, atau berkas konfigurasi rahasia di repositori
Git.

## Teknologi

- HTML dan CSS untuk halaman serta tampilan responsif.
- JavaScript untuk navigasi unit, progres belajar, kuis, ujian, dan pencatatan
  identitas.
- PHP untuk pencatatan dan pembacaan rekapan, autentikasi admin, dan ekspor
  CSV.
- CSV sebagai penyimpanan rekapan peserta; aplikasi tidak memerlukan server
  basis data.

## Menjalankan dan memasang

Website membutuhkan server web yang dapat menjalankan PHP 8.0 atau lebih baru.
GitHub Pages hanya menyajikan berkas statis dan tidak menjalankan PHP; untuk
mengaktifkan pencatatan peserta dan halaman admin, deploy aplikasi pada server
seperti Apache dengan PHP. Gunakan HTTPS untuk akses publik.

Untuk menyiapkan direktori data pada instalasi Apache yang menjalankan PHP
sebagai pengguna `apache`:

```sh
sudo install -d -o apache -g apache -m 0700 /var/lib/etika-riset
```

Endpoint `attendance.php` menerima identitas melalui permintaan JSON `POST`
dari halaman modul. Endpoint memvalidasi asal permintaan, identitas, universitas,
dan jenis ujian sebelum menyimpan data. Jenis ujian yang diterima adalah
`kesmas` (Kesehatan Masyarakat) dan `pai` (Pendidikan Agama Islam).

## Mengaktifkan halaman admin

Admin menggunakan autentikasi HTTP Basic. Kata sandi admin tidak disimpan dalam
kode sumber. Buat hash kata sandi pada server:

```sh
php -r 'echo password_hash("GANTI_DENGAN_KATA_SANDI_KUAT", PASSWORD_DEFAULT), PHP_EOL;'
```

Simpan hash dan nama pengguna dalam `/etc/etika-riset/admin.php`:

```php
<?php
return [
    'username' => 'admin',
    'password_hash' => 'GANTI_DENGAN_HASH_HASIL_GENERASI',
];
```

Batasi akses berkas konfigurasi kepada root dan grup PHP Apache:

```sh
sudo install -d -o root -g apache -m 0750 /etc/etika-riset
sudo chown root:apache /etc/etika-riset/admin.php
sudo chmod 0640 /etc/etika-riset/admin.php
```

Sebagai alternatif, atur variabel lingkungan `ETIKA_RISET_ADMIN_USERNAME` dan
`ETIKA_RISET_ADMIN_PASSWORD_HASH` pada konfigurasi layanan PHP. Jika konfigurasi
admin tidak tersedia, halaman admin gagal tertutup dan tidak menampilkan data.

## Kompatibilitas data lama

CSV lama yang belum mempunyai kolom `jenis_ujian` tetap dapat dibaca. Rekaman
lama dipertahankan dan ditampilkan sebagai **Belum tercatat** untuk jenis ujian.
Saat rekaman berikutnya disimpan atau dihapus, CSV ditulis kembali dengan skema
terbaru.
