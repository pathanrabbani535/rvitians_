<?php
declare(strict_types=1);

/**
 * RVITians Command Center — Secure Server-Side File Upload & Download Manager
 */

require_once __DIR__ . '/db.php';

const RVIT_ALLOWED_UPLOAD_MIMES = [
    'application/pdf' => 'pdf',
    'application/msword' => 'doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx',
    'text/plain' => 'txt',
    'text/markdown' => 'md',
    'text/csv' => 'csv',
    'application/zip' => 'zip',
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp',
    'image/gif' => 'gif',
];

const RVIT_ALLOWED_IMAGE_MIMES = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp',
    'image/gif' => 'gif',
];

function rvit_handle_file_upload(array $file, array $options = []): array
{
    $imagesOnly = !empty($options['imagesOnly']);
    $maxMb = max(1, min(25, (int)($options['maxMb'] ?? 10)));
    $maxBytes = $maxMb * 1024 * 1024;
    $subDir = preg_replace('/[^a-z0-9_-]/i', '', (string)($options['subDir'] ?? 'attachments')) ?: 'attachments';

    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        return ['ok' => false, 'error' => 'File upload failed or no file provided.'];
    }

    $tmpName = (string)($file['tmp_name'] ?? '');
    if ($tmpName === '' || !is_file($tmpName)) {
        return ['ok' => false, 'error' => 'Uploaded temporary file is missing.'];
    }

    $size = (int)($file['size'] ?? 0);
    if ($size <= 0 || $size > $maxBytes) {
        return ['ok' => false, 'error' => "File size must be between 1 byte and {$maxMb} MB."];
    }

    $origName = basename((string)($file['name'] ?? 'upload'));
    $origName = preg_replace('/[^\w.\- ()]/u', '_', $origName) ?: 'attachment';
    $origName = mb_substr($origName, 0, 200);
    $ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));

    // Reject dangerous executable extensions regardless of MIME
    $blocked = ['php', 'phtml', 'phar', 'php3', 'php4', 'php5', 'exe', 'sh', 'bat', 'js', 'html', 'htm', 'svg', 'htaccess'];
    if (in_array($ext, $blocked, true)) {
        return ['ok' => false, 'error' => 'This file type is not permitted for security reasons.'];
    }

    $detectedMime = 'application/octet-stream';
    if (function_exists('finfo_open')) {
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        if ($finfo !== false) {
            $mime = finfo_file($finfo, $tmpName);
            finfo_close($finfo);
            if (is_string($mime) && $mime !== '') {
                $detectedMime = $mime;
            }
        }
    }

    $allowedMap = $imagesOnly ? RVIT_ALLOWED_IMAGE_MIMES : RVIT_ALLOWED_UPLOAD_MIMES;
    if (!isset($allowedMap[$detectedMime])) {
        // Fallback for markdown/plain text misidentified as octet-stream
        if (!$imagesOnly && in_array($ext, ['md', 'txt', 'csv'], true) && str_starts_with($detectedMime, 'text/')) {
            $safeExt = $ext;
        } else {
            return ['ok' => false, 'error' => "Unsupported file format ({$detectedMime})."];
        }
    } else {
        $safeExt = $allowedMap[$detectedMime];
    }

    ensure_storage();
    $targetDir = UPLOADS_DIR . '/' . $subDir;
    if (!is_dir($targetDir)) {
        @mkdir($targetDir, 0755, true);
    }

    $storedName = $subDir . '/' . gmdate('Ymd') . '_' . bin2hex(random_bytes(12)) . '.' . $safeExt;
    $destPath = UPLOADS_DIR . '/' . $storedName;

    $moved = is_uploaded_file($tmpName)
        ? move_uploaded_file($tmpName, $destPath)
        : rename($tmpName, $destPath);

    if (!$moved) {
        return ['ok' => false, 'error' => 'Failed to persist uploaded file on server.'];
    }
    @chmod($destPath, 0644);

    return [
        'ok' => true,
        'original_name' => $origName,
        'stored_name' => $storedName,
        'mime_type' => $detectedMime,
        'file_size' => $size,
    ];
}

function rvit_save_attachment_record(array $upload, array $links = []): int
{
    $pdo = rvit_db();
    $stmt = $pdo->prepare(
        'INSERT INTO project_attachments
        (project_request_id, active_project_id, career_application_id, original_name, stored_name, mime_type, file_size, uploaded_by_role, uploaded_by_name, is_confidential)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        !empty($links['project_request_id']) ? (int)$links['project_request_id'] : null,
        !empty($links['active_project_id']) ? (int)$links['active_project_id'] : null,
        !empty($links['career_application_id']) ? (int)$links['career_application_id'] : null,
        (string)$upload['original_name'],
        (string)$upload['stored_name'],
        (string)$upload['mime_type'],
        (int)$upload['file_size'],
        (string)($links['uploaded_by_role'] ?? 'client'),
        (string)($links['uploaded_by_name'] ?? ''),
        array_key_exists('is_confidential', $links) ? (!empty($links['is_confidential']) ? 1 : 0) : 1,
    ]);
    return (int)$pdo->lastInsertId();
}
