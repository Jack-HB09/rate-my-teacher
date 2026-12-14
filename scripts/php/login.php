<?php
declare(strict_types=1);

require_once __DIR__ . '/helper/response.php';
require_once __DIR__ . '/helper/auth_session.php';
require_once __DIR__ . '/helper/connection.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    sendJsonResponse(405, false, 'Only POST requests are supported.');
}

$request = json_decode(file_get_contents('php://input') ?: '');
if (!is_object($request)) {
    sendJsonResponse(400, false, 'The request body must be a JSON object.');
}

if (!startAuthSession()) {
    sendJsonResponse(500, false, 'Unable to start a secure session.');
}

if (!validateCsrfToken()) {
    sendJsonResponse(403, false, 'A valid CSRF token is required.');
}

$user = $request->user ?? null;
$password = $request->password ?? null;
if (!is_string($user) || trim($user) === '' || !is_string($password) || $password === '') {
    sendJsonResponse(400, false, 'Username or email and password are required.');
}

$user = trim($user);
$identifierPattern = '/^(?:[A-Za-z0-9._\x2D]{3,32}|[A-Za-z0-9_%+\x2D]+(?:\.[A-Za-z0-9_%+\x2D]+)*@[A-Za-z0-9](?:[A-Za-z0-9\x2D]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9\x2D]{0,61}[A-Za-z0-9])?)+)$/D';
if (preg_match($identifierPattern, $user) !== 1) {
    sendJsonResponse(400, false, 'Enter a valid username or email address.');
}

$isUserEmail = str_contains($user, '@');

try {
    $connection = getDatabaseConnection();
    if ($isUserEmail) {

    $statement = $connection->prepare(
        'SELECT id, email, password_hash, account_status
         FROM users
         WHERE email = :user
         LIMIT 1'
    );

    $statement->execute(['user' => $user]);

} else {

    $statement = $connection->prepare(
        'SELECT id, email, password_hash, account_status
         FROM users
         WHERE username = :user
         LIMIT 1'
    );

    $statement->execute(['user' => $user]);

}
$user = $statement->fetch();
} catch (PDOException | RuntimeException $error) {
    error_log('Login database error: ' . $error->getMessage());
    sendJsonResponse(500, false, 'Unable to verify your account right now.');
}

if (
    !is_array($user)
    || $user['account_status'] != 1
    || !password_verify($password, $user['password_hash'])
) {
    sendJsonResponse(401, false, 'Invalid email or password.');
}
destroyAuthSession();
if (!startAuthSession() || !session_regenerate_id(true)) {
    sendJsonResponse(500, false, 'Unable to start a secure session.');
}

$_SESSION['user_id'] = (int) $user['id'];
$_SESSION['email'] = $user['email'];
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
