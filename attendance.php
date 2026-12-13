<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function attendance_error(int $status, string $message): void
{
    http_response_code($status);
    echo json_encode(['ok' => false, 'error' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    attendance_error(405, 'Metode permintaan tidak didukung.');
}

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$host = $_SERVER['HTTP_HOST'] ?? '';
$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$remoteAddress = $_SERVER['REMOTE_ADDR'] ?? '';
$isLoopback = in_array($remoteAddress, ['127.0.0.1', '::1'], true)
    && in_array(strtolower($host), ['localhost', 'localhost:80', 'localhost:443', '127.0.0.1', '127.0.0.1:80', '127.0.0.1:443', '[::1]', '[::1]:80', '[::1]:443'], true);
if ($scheme !== 'https' && !$isLoopback) {
    attendance_error(403, 'Gunakan HTTPS untuk mengirim identitas peserta.');
}
if ($origin === '' || $host === '' || $origin !== $scheme . '://' . $host) {
    attendance_error(403, 'Asal permintaan tidak diizinkan.');
}

if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) {
    attendance_error(415, 'Format permintaan tidak didukung.');
}

$length = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
$body = file_get_contents('php://input', false, null, 0, 8193);
if ($body === false) {
    attendance_error(400, 'Data permintaan tidak dapat dibaca.');
}
if ($length > 8192 || strlen($body) > 8192) {
    attendance_error(413, 'Data permintaan terlalu besar.');
}

$identity = json_decode($body, true);
if (!is_array($identity)) {
    attendance_error(400, 'Data identitas tidak valid.');
}

$fields = ['nama' => 150, 'nim' => 64, 'prodi' => 150, 'fakultas' => 150, 'universitas' => 100, 'jenisUjian' => 8];
foreach ($fields as $field => $maxLength) {
    if (!isset($identity[$field]) || !is_string($identity[$field])) {
        attendance_error(400, 'Semua data identitas wajib diisi.');
    }
    $identity[$field] = trim($identity[$field]);
    if ($identity[$field] === '' || strlen($identity[$field]) > $maxLength ||
        preg_match('//u', $identity[$field]) !== 1 ||
        preg_match('/[\x00-\x1F\x7F]/u', $identity[$field]) === 1) {
        attendance_error(400, 'Data identitas tidak valid.');
    }
}

if (!in_array($identity['universitas'], [
    'Universitas Islam Indonesia',
    'Universitas Muhammadiyah Yogyakarta',
], true)) {
    attendance_error(400, 'Universitas tidak valid.');
}

if (!in_array($identity['jenisUjian'], ['kesmas', 'pai'], true)) {
    attendance_error(400, 'Jenis ujian tidak valid.');
}
$identity['jenis_ujian'] = $identity['jenisUjian'];
unset($identity['jenisUjian']);

require_once __DIR__ . '/attendance-storage.php';

try {
    attendance_record($identity);
    echo json_encode(['ok' => true], JSON_UNESCAPED_UNICODE);
} catch (Throwable $error) {
    error_log('Etika Riset attendance save failed: ' . $error->getMessage());
    attendance_error(500, 'Data keikutsertaan gagal disimpan. Silakan coba kembali.');
}
