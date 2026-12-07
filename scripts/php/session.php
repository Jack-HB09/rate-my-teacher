<?php
declare(strict_types=1);

require_once __DIR__ . '/helper/response.php';
require_once __DIR__ . '/helper/auth_session.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    sendJsonResponse(405, false, 'Only POST requests are supported.');
}

if (!startAuthSession()) {
    sendJsonResponse(500, false, 'Unable to load account status.');
}

$user = null;
if (isset($_SESSION['user_id'])) {
    $userId = filter_var($_SESSION['user_id'], FILTER_VALIDATE_INT, [
        'options' => ['min_range' => 1],
    ]);
    if (!is_int($userId)) {
        if (!destroyAuthSession()) {
            sendJsonResponse(500, false, 'Unable to load account status.');
        }
    } else {
        try {
            $connection = require __DIR__ . '/helper/connection.php';
            $statement = $connection->prepare(
                'SELECT id, email, account_status, auth_version '
                . 'FROM users WHERE id = :id LIMIT 1'
            );
            $statement->execute(['id' => $userId]);
            $user = $statement->fetch();
        } catch (PDOException | RuntimeException $error) {
            error_log('Session status database error: ' . $error->getMessage());
            sendJsonResponse(500, false, 'Unable to load account status.');
        }

        if (
            !is_array($user)
            || $user['account_status'] !== 'active'
            || !isset($_SESSION['auth_version'])
            || (int) $_SESSION['auth_version'] !== (int) $user['auth_version']
        ) {
            if (!destroyAuthSession()) {
                sendJsonResponse(500, false, 'Unable to load account status.');
            }
            $user = null;
        }
    }
}

$csrfToken = null;
if (is_array($user)) {
    $csrfToken = $_SESSION['csrf_token'] ?? null;
    if (!is_string($csrfToken) || preg_match('/^[a-f0-9]{64}$/D', $csrfToken) !== 1) {
        try {
            $csrfToken = bin2hex(random_bytes(32));
            $_SESSION['csrf_token'] = $csrfToken;
        } catch (Throwable $error) {
            error_log('Unable to create session CSRF token: ' . $error->getMessage());
            sendJsonResponse(500, false, 'Unable to load account status.');
        }
    }
}

sendJsonResponse(200, true, 'Account status loaded.', [
    'authenticated' => is_array($user),
    'email' => is_array($user) ? $user['email'] : null,
    'csrf_token' => $csrfToken,
]);
