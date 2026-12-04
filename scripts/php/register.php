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

$username = $request->username ?? null;
$email = $request->email ?? null;
$password = $request->password ?? null;
$errors = [];

if (!is_string($username) || trim($username) === '') {
    $errors['username']['required'] = true;
}

if (!is_string($email) || trim($email) === '') {
    $errors['email']['required'] = true;
} elseif (filter_var(trim($email), FILTER_VALIDATE_EMAIL) === false) {
    $errors['email']['invalid'] = true;
}

if (!is_string($password) || $password === '') {
    $errors['password']['required'] = true;
} elseif (strlen($password) < 8) {
    $errors['password']['len'] = true;
}

$hasMinimumLength = preg_match('/.{8}/us', $password) === 1;
$hasUppercase = preg_match('/[A-Z]/', $password) === 1;
$hasLowercase = preg_match('/[a-z]/', $password) === 1;
$hasDigit = preg_match('/\d/', $password) === 1;
$hasSpecialCharacter = preg_match('/[!@#$%^&*(),.?":{}|<>]/', $password) === 1;

if(!$hasMinimumLength) {
    $errors['password']['min_length'] = true;
}
if(!$hasUppercase){
    $errors['password']['uppercase'] = true;
}
if(!$hasLowercase){
    $errors['password']['lowercase'] = true;
}
if(!$hasDigit){
    $errors['password']['digit'] = true;
}
if(!$hasSpecialCharacter){
    $errors['password']['special_character'] = true;
}
if ($errors !== []) {
    sendJsonResponse(
        400,
        false,
        'Please correct the highlighted fields.',
        ['errors' => $errors]
    );
}

// passed all validation checks, now we can register the user
try {
    require_once __DIR__ . '/connection.php';
    $pdo = getDatabaseConnection();
    $password_hash = password_hash($password, PASSWORD_ARGON2ID);

    $stmt = $pdo->prepare("INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)");
    $stmt->execute([$username, $email, $password_hash]);
    require_once __DIR__ . '/helpers/event-tracking.php';
    try {
        logEvent($pdo, (int) $pdo->lastInsertId(), 2, 1);
    } catch (Throwable $eventError) {
        error_log('Unable to record account-created event: ' . $eventError->getMessage());
    }

    sendJsonResponse(
        200,
        true,
        'Registration successful. You can now log in.'
    );
} catch (PDOException $e) {
    if ($e->getCode() === 23000) {
        sendJsonResponse(409, false,'That username or email address is already registered.');

    } else {
        error_log('Database error during registration: ' . $e->getMessage());
        sendJsonResponse(500, false, 'Unable to register your account right now.');
    }
}