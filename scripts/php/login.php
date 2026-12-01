<?php
declare(strict_types=1);

require_once __DIR__ . '/helper/response.php';
require_once __DIR__ . '/helper/auth_session.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    sendJsonResponse(405, false, 'Only POST requests are supported.');
}

$request = json_decode(file_get_contents('php://input') ?: '');
if (!is_object($request)) {
    sendJsonResponse(400, false, 'The request body must be a JSON object.');
}

$email = $request->email ?? null;
$password = $request->password ?? null;
if (!is_string($email) || trim($email) === '' || !is_string($password) || $password === '') {
    sendJsonResponse(400, false, 'Email and password are required.');
}

$email = trim($email);
if (filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
    sendJsonResponse(401, false, 'Invalid email or password.');
}

try {
    $connection = require __DIR__ . '/helper/connection.php';
    $statement = $connection->prepare(
        'SELECT id, email, password_hash, account_status, auth_version '
        . 'FROM users WHERE email = :email LIMIT 1'
    );
    $statement->execute(['email' => $email]);
    $user = $statement->fetch();
} catch (PDOException | RuntimeException $error) {
    error_log('Login database error: ' . $error->getMessage());
    sendJsonResponse(500, false, 'Unable to verify your account right now.');
}

if (
    !is_array($user)
    || $user['account_status'] !== 'active'
    || !password_verify($password, $user['password_hash'])
) {
    sendJsonResponse(401, false, 'Invalid email or password.');
}

if (!startAuthSession() || !session_regenerate_id(true)) {
    sendJsonResponse(500, false, 'Unable to start a secure session.');
}

$_SESSION['user_id'] = (int) $user['id'];
$_SESSION['email'] = $user['email'];
$_SESSION['auth_version'] = (int) $user['auth_version'];

try {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
} catch (Throwable $error) {
    error_log('Unable to create login CSRF token: ' . $error->getMessage());
    destroyAuthSession();
    sendJsonResponse(500, false, 'Unable to start a secure session.');
}

sendJsonResponse(200, true, 'Login successful.', [
    'csrf_token' => $_SESSION['csrf_token'],
]);
