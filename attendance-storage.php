<?php
declare(strict_types=1);

function attendance_headers(): array
{
    return ['nama', 'nim', 'prodi', 'fakultas', 'universitas', 'jenis_ujian', 'pertama_kali_tercatat', 'terakhir_mengakses'];
}

function attendance_legacy_headers(): array
{
    return ['nama', 'nim', 'prodi', 'fakultas', 'universitas', 'pertama_kali_tercatat', 'terakhir_mengakses'];
}

function attendance_track_label(string $track): string
{
    return [
        'kesmas' => 'Kesehatan Masyarakat',
        'pai' => 'Pendidikan Agama Islam',
    ][$track] ?? 'Belum tercatat';
}

function attendance_normalize_row(array $headers, array $values): array
{
    if (count($values) !== count($headers)) {
        throw new RuntimeException('Baris data keikutsertaan tidak valid.');
    }

    $row = array_combine($headers, $values);
    if ($headers === attendance_legacy_headers()) {
        return array_replace(array_fill_keys(attendance_headers(), ''), $row);
    }

    return $row;
}

function attendance_directory(): string
{
    $directory = getenv('ETIKA_RISET_DATA_DIRECTORY');
    if ($directory === false || $directory === '') {
        $directory = '/var/lib/etika-riset';
    }

    if (is_link($directory)) {
        throw new RuntimeException('Direktori penyimpanan tidak aman.');
    }
    if (!is_dir($directory) && !mkdir($directory, 0700, true) && !is_dir($directory)) {
        throw new RuntimeException('Direktori penyimpanan tidak dapat dibuat.');
    }

    $realDirectory = realpath($directory);
    $webRoot = realpath(__DIR__);
    if ($realDirectory === false || $webRoot === false ||
        ($realDirectory === $webRoot) ||
        str_starts_with($realDirectory . DIRECTORY_SEPARATOR, $webRoot . DIRECTORY_SEPARATOR)) {
        throw new RuntimeException('Direktori penyimpanan harus berada di luar folder web.');
    }

    return $realDirectory;
}

function attendance_read(): array
{
    $path = attendance_directory() . '/attendance.csv';
    if (!is_file($path)) {
        return [];
    }

    $lock = fopen($path . '.lock', 'c');
    if ($lock === false || !flock($lock, LOCK_SH)) {
        throw new RuntimeException('Data keikutsertaan tidak dapat dibaca.');
    }

    try {
        $file = fopen($path, 'r');
        if ($file === false) {
            throw new RuntimeException('Data keikutsertaan tidak dapat dibaca.');
        }

        try {
            $headers = fgetcsv($file);
            if ($headers === false) {
                return [];
            }
            if ($headers !== attendance_headers() && $headers !== attendance_legacy_headers()) {
                throw new RuntimeException('Format data keikutsertaan tidak valid.');
            }

            $rows = [];
            while (($row = fgetcsv($file)) !== false) {
                $rows[] = attendance_normalize_row($headers, $row);
            }
            return $rows;
        } finally {
            fclose($file);
        }
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function attendance_record(array $identity): void
{
    if (!in_array($identity['jenis_ujian'] ?? '', ['kesmas', 'pai'], true)) {
        throw new RuntimeException('Jenis ujian tidak valid.');
    }

    $directory = attendance_directory();
    $path = $directory . '/attendance.csv';
    $lock = fopen($path . '.lock', 'c');
    if ($lock === false || !flock($lock, LOCK_EX)) {
        throw new RuntimeException('Data keikutsertaan tidak dapat disimpan.');
    }

    try {
        $rows = attendance_read_unlocked($path);
        $now = date('c');
        $found = false;

        foreach ($rows as &$row) {
            if ($row['nim'] === $identity['nim']) {
                $row['nama'] = $identity['nama'];
                $row['prodi'] = $identity['prodi'];
                $row['fakultas'] = $identity['fakultas'];
                $row['universitas'] = $identity['universitas'];
                $row['jenis_ujian'] = $identity['jenis_ujian'];
                $row['terakhir_mengakses'] = $now;
                $found = true;
                break;
            }
        }
        unset($row);

        if (!$found) {
            $rows[] = [
                'nama' => $identity['nama'],
                'nim' => $identity['nim'],
                'prodi' => $identity['prodi'],
                'fakultas' => $identity['fakultas'],
                'universitas' => $identity['universitas'],
                'jenis_ujian' => $identity['jenis_ujian'],
                'pertama_kali_tercatat' => $now,
                'terakhir_mengakses' => $now,
            ];
        }

        attendance_write_unlocked($directory, $path, $rows);
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function attendance_delete(string $nim): bool
{
    $directory = attendance_directory();
    $path = $directory . '/attendance.csv';
    $lock = fopen($path . '.lock', 'c');
    if ($lock === false || !flock($lock, LOCK_EX)) {
        throw new RuntimeException('Data keikutsertaan tidak dapat diperbarui.');
    }

    try {
        $rows = attendance_read_unlocked($path);
        $remaining = array_values(array_filter(
            $rows,
            static fn (array $row): bool => $row['nim'] !== $nim
        ));
        if (count($remaining) === count($rows)) {
            return false;
        }

        attendance_write_unlocked($directory, $path, $remaining);
        return true;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function attendance_write_unlocked(string $directory, string $path, array $rows): void
{
    $temporaryPath = tempnam($directory, '.attendance-');
    if ($temporaryPath === false) {
        throw new RuntimeException('Data keikutsertaan tidak dapat disimpan.');
    }

    try {
        chmod($temporaryPath, 0600);
        $file = fopen($temporaryPath, 'w');
        if ($file === false) {
            throw new RuntimeException('Data keikutsertaan tidak dapat disimpan.');
        }

        try {
            if (fputcsv($file, attendance_headers()) === false) {
                throw new RuntimeException('Data keikutsertaan tidak dapat disimpan.');
            }
            foreach ($rows as $row) {
                if (fputcsv($file, array_values($row)) === false) {
                    throw new RuntimeException('Data keikutsertaan tidak dapat disimpan.');
                }
            }
            if (!fflush($file)) {
                throw new RuntimeException('Data keikutsertaan tidak dapat disimpan.');
            }
        } finally {
            fclose($file);
        }

        if (!rename($temporaryPath, $path)) {
            throw new RuntimeException('Data keikutsertaan tidak dapat disimpan.');
        }
    } finally {
        if (is_file($temporaryPath)) {
            unlink($temporaryPath);
        }
    }
}

function attendance_read_unlocked(string $path): array
{
    if (!is_file($path)) {
        return [];
    }

    $file = fopen($path, 'r');
    if ($file === false) {
        throw new RuntimeException('Data keikutsertaan tidak dapat dibaca.');
    }

    try {
        $headers = fgetcsv($file);
        if ($headers === false) {
            return [];
        }
        if ($headers !== attendance_headers() && $headers !== attendance_legacy_headers()) {
            throw new RuntimeException('Format data keikutsertaan tidak valid.');
        }

        $rows = [];
        while (($row = fgetcsv($file)) !== false) {
            $rows[] = attendance_normalize_row($headers, $row);
        }
        return $rows;
    } finally {
        fclose($file);
    }
}
