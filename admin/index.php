<?php
declare(strict_types=1);

header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');

$host = strtolower($_SERVER['HTTP_HOST'] ?? '');
$remoteAddress = $_SERVER['REMOTE_ADDR'] ?? '';
$isLoopback = in_array($remoteAddress, ['127.0.0.1', '::1'], true)
    && in_array($host, ['localhost', 'localhost:80', 'localhost:443', '127.0.0.1', '127.0.0.1:80', '127.0.0.1:443', '[::1]', '[::1]:80', '[::1]:443'], true);
if ((empty($_SERVER['HTTPS']) || $_SERVER['HTTPS'] === 'off') && !$isLoopback) {
    http_response_code(403);
    exit('Gunakan HTTPS untuk mengakses halaman admin.');
}

$configPath = '/etc/etika-riset/admin.php';
$config = is_file($configPath) ? require $configPath : [];
if (!is_array($config)) {
    $config = [];
}
$passwordHash = getenv('ETIKA_RISET_ADMIN_PASSWORD_HASH') ?: ($config['password_hash'] ?? '');
$username = getenv('ETIKA_RISET_ADMIN_USERNAME') ?: ($config['username'] ?? 'admin');

if (!is_string($passwordHash) || $passwordHash === '') {
    http_response_code(503);
    header('Content-Type: text/html; charset=utf-8');
    ?><!doctype html>
    <html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Admin belum dikonfigurasi · Etika Riset</title>
    <main><h1>Admin belum dikonfigurasi</h1>
    <p>Untuk melindungi data peserta, atur hash kata sandi admin melalui <code>ETIKA_RISET_ADMIN_PASSWORD_HASH</code> atau berkas <code>/etc/etika-riset/admin.php</code>. Petunjuk tersedia di README modul.</p></main>
    </html><?php
    exit;
}

$providedUsername = $_SERVER['PHP_AUTH_USER'] ?? '';
$providedPassword = $_SERVER['PHP_AUTH_PW'] ?? '';
if (!is_string($username) || !is_string($passwordHash) ||
    !hash_equals($username, $providedUsername) || !password_verify($providedPassword, $passwordHash)) {
    header('WWW-Authenticate: Basic realm="Admin Modul Etika Riset", charset="UTF-8"');
    http_response_code(401);
    exit('Autentikasi admin diperlukan.');
}

require_once dirname(__DIR__) . '/attendance-storage.php';

session_set_cookie_params([
    'lifetime' => 0,
    'path' => rtrim(dirname($_SERVER['SCRIPT_NAME'] ?? '/'), '/') . '/',
    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'httponly' => true,
    'samesite' => 'Strict',
]);
if (!session_start()) {
    http_response_code(500);
    exit('Sesi admin gagal dimulai.');
}

try {
    if (!isset($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
} catch (Throwable $error) {
    error_log('Etika Riset admin CSRF token generation failed: ' . $error->getMessage());
    http_response_code(500);
    exit('Halaman admin gagal disiapkan.');
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $submittedToken = $_POST['csrf_token'] ?? null;
    if (!is_string($submittedToken) || !hash_equals($_SESSION['csrf_token'], $submittedToken)) {
        http_response_code(403);
        exit('Permintaan admin tidak valid. Muat ulang halaman lalu coba kembali.');
    }

    $nim = $_POST['nim'] ?? null;
    if (!is_string($nim) || $nim === '' || strlen($nim) > 64 ||
        preg_match('/[\x00-\x1F\x7F]/', $nim) === 1) {
        http_response_code(400);
        exit('Identitas rekaman tidak valid.');
    }

    try {
        $_SESSION['admin_notice'] = attendance_delete($nim)
            ? 'Rekaman peserta berhasil dihapus.'
            : 'Rekaman peserta tidak ditemukan.';
        header('Location: ./', true, 303);
        exit;
    } catch (Throwable $error) {
        error_log('Etika Riset attendance admin delete failed: ' . $error->getMessage());
        http_response_code(500);
        exit('Rekaman peserta gagal dihapus.');
    }
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    header('Allow: GET, POST');
    http_response_code(405);
    exit('Metode permintaan tidak didukung.');
}

try {
    $rows = attendance_read();
} catch (Throwable $error) {
    error_log('Etika Riset attendance admin read failed: ' . $error->getMessage());
    http_response_code(500);
    exit('Rekapan peserta gagal dibaca.');
}

if (($_GET['format'] ?? '') === 'csv') {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="rekapan-peserta-etika-riset.csv"');
    $output = fopen('php://output', 'w');
    if ($output === false) {
        http_response_code(500);
        exit('CSV gagal dibuat.');
    }

    fwrite($output, "\xEF\xBB\xBF");
    fputcsv($output, attendance_headers());
    foreach ($rows as $row) {
        $row['jenis_ujian'] = attendance_track_label($row['jenis_ujian']);
        $values = array_values($row);
        foreach ($values as &$value) {
            if ($value !== '' && preg_match('/^[\x00-\x20]*[=+\-@]/', $value) === 1) {
                $value = "'" . $value;
            }
        }
        unset($value);
        fputcsv($output, $values);
    }
    fclose($output);
    exit;
}

$notice = $_SESSION['admin_notice'] ?? '';
unset($_SESSION['admin_notice']);

function escape_html(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
?>
<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Rekapan Peserta · Admin Etika Riset</title>
  <link rel="stylesheet" href="../assets/styles.css">
  <style>
    main{display:block;max-width:1250px;padding:1rem}
    article{overflow:hidden}
    .actions{display:flex;flex-wrap:wrap;gap:1rem;align-items:center;margin:1rem 0}
    .download{display:inline-block;padding:.6rem 1rem;border:1px solid #b77d25;border-radius:5px;color:#222629;background:#efb957;text-decoration:none;font-weight:750}
    .table-wrap{overflow-x:auto}
    table{width:100%;border-collapse:collapse;white-space:nowrap}
    th,td{padding:.6rem;text-align:left;border:1px solid #d5e0dc}
    th{background:#272c30;color:white}
    tbody tr:nth-child(even){background:#f4f8f6}
    tbody tr:hover{background:#edf4f2}
    .empty{text-align:center;color:#536863}
    .delete-form{margin:0}
    .delete-button{padding:.35rem .65rem;border:1px solid #a83030;border-radius:5px;color:white;background:#a83030;font:inherit;cursor:pointer}
    .delete-button:hover{background:#842525}
    .notice{padding:.75rem 1rem;border-left:4px solid #075b51;background:#edf4f2}
  </style>
</head>
<body>
<header>
  <a href="../index.html" class="module-brand"><span class="module-mark" aria-hidden="true">ER</span><span>Modul Etika Riset · Admin</span></a>
</header>
<main><article>
  <h1>Rekapan Peserta Modul Etika Riset</h1>
  <p><?= count($rows) ?> peserta tercatat. Satu baris mewakili satu NIM; kunjungan berikutnya memperbarui waktu akses terakhir.</p>
  <div class="actions">
    <a class="download" href="?format=csv">Unduh rekapan CSV</a>
    <a href="../index.html">Kembali ke modul</a>
  </div>
  <?php if ($notice !== ''): ?>
    <p class="notice" role="status"><?= escape_html($notice) ?></p>
  <?php endif; ?>
  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th scope="col">No.</th>
          <th scope="col">Nama lengkap</th>
          <th scope="col">NIM</th>
          <th scope="col">Program studi</th>
          <th scope="col">Fakultas</th>
          <th scope="col">Universitas</th>
          <th scope="col">Jenis ujian</th>
          <th scope="col">Pertama tercatat</th>
          <th scope="col">Terakhir mengakses</th>
          <th scope="col">Tindakan</th>
        </tr>
      </thead>
      <tbody>
      <?php if ($rows === []): ?>
        <tr><td class="empty" colspan="10">Belum ada peserta yang tercatat.</td></tr>
      <?php else: ?>
        <?php foreach ($rows as $index => $row): ?>
          <tr>
            <td><?= $index + 1 ?></td>
            <td><?= escape_html($row['nama']) ?></td>
            <td><?= escape_html($row['nim']) ?></td>
            <td><?= escape_html($row['prodi']) ?></td>
            <td><?= escape_html($row['fakultas']) ?></td>
            <td><?= escape_html($row['universitas']) ?></td>
            <td><?= escape_html(attendance_track_label($row['jenis_ujian'])) ?></td>
            <td><?= escape_html($row['pertama_kali_tercatat']) ?></td>
            <td><?= escape_html($row['terakhir_mengakses']) ?></td>
            <td>
              <form class="delete-form" method="post" onsubmit="return confirm('Hapus rekaman peserta ini? Tindakan ini tidak dapat dibatalkan.')">
                <input type="hidden" name="csrf_token" value="<?= escape_html($_SESSION['csrf_token']) ?>">
                <input type="hidden" name="nim" value="<?= escape_html($row['nim']) ?>">
                <button class="delete-button" type="submit">Hapus</button>
              </form>
            </td>
          </tr>
        <?php endforeach; ?>
      <?php endif; ?>
      </tbody>
    </table>
  </div>
</article></main>
</body>
</html>
