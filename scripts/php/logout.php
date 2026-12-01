<?php
declare(strict_types=1);

require_once __DIR__ . '/helper/response.php';
require_once __DIR__ . '/helper/auth_session.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    sendJsonResponse(405, false, 'Only POST requests are supported.');
}

if (!startAuthSession()) {
    sendJsonResponse(500, false, 'Unable to end the account session.');
}

if (isset($_SESSION['user_id'])) {
    $expectedToken = $_SESSION['csrf_token'] ?? null;
    $providedToken = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? null;
    if (
        !is_string($expectedToken)
        || preg_match('/^[a-f0-9]{64}$/D', $expectedToken) !== 1
        || !is_string($providedToken)
        || !hash_equals($expectedToken, $providedToken)
    ) {
        sendJsonResponse(403, false, 'A valid CSRF token is required.');
    }
}

if (!destroyAuthSession()) {
    sendJsonResponse(500, false, 'Unable to end the account session.');
}

sendJsonResponse(200, true, 'Signed out.');
