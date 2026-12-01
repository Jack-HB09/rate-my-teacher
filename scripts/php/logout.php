<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respondLogout(int $status, bool $success, string $body): never
{
    http_response_code($status);
    echo json_encode(
        ['message' => ['success' => $success, 'body' => $body]],
        JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE
    );
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    respondLogout(405, false, 'Only POST requests are supported.');
}

require_once __DIR__ . '/helper/auth_session.php';

if (!startAuthSession()) {
    respondLogout(500, false, 'Unable to end the account session.');
}

$_SESSION = [];
$cookieParameters = session_get_cookie_params();
if (ini_get('session.use_cookies')) {
    setcookie(session_name(), '', [
        'expires' => time() - 42000,
        'path' => $cookieParameters['path'],
        'domain' => $cookieParameters['domain'],
        'secure' => $cookieParameters['secure'],
        'httponly' => $cookieParameters['httponly'],
        'samesite' => $cookieParameters['samesite'],
    ]);
}

if (!session_destroy()) {
    respondLogout(500, false, 'Unable to end the account session.');
}

respondLogout(200, true, 'Signed out.');
