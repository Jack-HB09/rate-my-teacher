<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond(int $status, bool $success, string $body): never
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
    respond(405, false, 'Only POST requests are supported.');
}

$requestBody = file_get_contents('php://input');
$request = is_string($requestBody) ? json_decode($requestBody, true) : null;
if (!is_array($request)) {
    respond(400, false, 'A valid JSON request is required.');
}

$email = $request['email'] ?? null;
$password = $request['password'] ?? null;
if (!is_string($email) || trim($email) === '' || !is_string($password) || $password === '') {
    respond(400, false, 'Email and password are required.');
}

$email = trim($email);
if (filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
    respond(401, false, 'Invalid email or password.');
}

require_once __DIR__ . '/helper/connection.php';
require_once __DIR__ . '/helper/auth_session.php';

try {
    $connection = getDatabaseConnection();
    $statement = $connection->prepare(
        'SELECT id, email, password_hash FROM users WHERE email = :email LIMIT 1'
    );
    $statement->execute(['email' => $email]);
    $user = $statement->fetch();
} catch (PDOException | RuntimeException $error) {
    error_log('Login database error: ' . $error->getMessage());
    respond(500, false, 'Unable to verify your account right now.');
}

if (
    !is_array($user)
    || !isset($user['id'], $user['email'], $user['password_hash'])
    || !is_string($user['password_hash'])
    || !password_verify($password, $user['password_hash'])
) {
    respond(401, false, 'Invalid email or password.');
}

if (!startAuthSession() || !session_regenerate_id(true)) {
    respond(500, false, 'Unable to start a secure session.');
}

$_SESSION['user_id'] = $user['id'];
$_SESSION['email'] = $user['email'];

respond(200, true, 'Login successful.');
