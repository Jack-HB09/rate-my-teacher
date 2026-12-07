<?php

declare(strict_types=1);

error_reporting(E_ALL);
ini_set('display_errors', '0');
ini_set('log_errors', '1');

require_once __DIR__ . '/helper/response.php';
require_once __DIR__ . '/helper/auth_session.php';
require_once __DIR__ . '/helper/connection.php';

header('Content-Type: application/json');

set_exception_handler(function (Throwable $error): void {
    error_log(sprintf(
        '[Account Status] %s in %s:%d',
        $error->getMessage(),
        $error->getFile(),
        $error->getLine()
    ));

    sendJsonResponse(500, false, 'An internal server error occurred.');
});

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    header('Allow: GET');
    sendJsonResponse(405, false, 'Only GET requests are supported.');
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
            $connection = getDatabaseConnection();

            $statement = $connection->prepare(
                'SELECT id,username, email, account_status
                 FROM users
                 WHERE id = :id
                 LIMIT 1'
            );

            $statement->execute(['id' => $userId]);

            $user = $statement->fetch(PDO::FETCH_ASSOC);

        } catch (PDOException | RuntimeException $error) {
            error_log(
                '[Account Status] Database error: ' . $error->getMessage()
            );

            sendJsonResponse(500, false, 'Unable to load account status.');
        }

        // Validate the authenticated session.
        if (
            !is_array($user)
            || $user['account_status'] != 1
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

    if (
        !is_string($csrfToken)
        || preg_match('/^[a-f0-9]{64}$/D', $csrfToken) !== 1
    ) {
        try {
            $csrfToken = bin2hex(random_bytes(32));
            $_SESSION['csrf_token'] = $csrfToken;

        } catch (Throwable $error) {
            error_log(
                '[Account Status] CSRF generation error: '
                . $error->getMessage()
            );

            sendJsonResponse(500, false, 'Unable to load account status.');
        }
    }
}

sendJsonResponse(200, true, 'Account status loaded.', [
    'authenticated' => is_array($user),
    'username' => $user['username'] ?? '',
    'email' => $user['email'] ?? null,
    'csrf_token' => $csrfToken,
]);
