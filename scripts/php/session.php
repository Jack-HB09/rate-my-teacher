<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    header('Allow: GET');
    http_response_code(405);
    echo json_encode(['authenticated' => false]);
    exit;
}

require_once __DIR__ . '/helper/auth_session.php';

if (!startAuthSession()) {
    http_response_code(500);
    echo json_encode(['authenticated' => false]);
    exit;
}

$email = $_SESSION['email'] ?? null;
echo json_encode([
    'authenticated' => isset($_SESSION['user_id']) && is_string($email),
    'email' => is_string($email) ? $email : null,
], JSON_INVALID_UTF8_SUBSTITUTE);
