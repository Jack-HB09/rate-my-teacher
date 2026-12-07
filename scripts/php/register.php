<?php

declare(strict_types=1);

error_reporting(E_ALL);
ini_set('display_errors', '1');
ini_set('display_startup_errors', '1');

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

$username = $request->username ?? null;
$email = $request->email ?? null;
$password = $request->password ?? null;

$errors = [];

$emailPattern = '/^[A-Za-z0-9_%+\-]+(?:\.[A-Za-z0-9_%+\-]+)*@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/D';

if (!is_string($username) || trim($username) === '') {
    $errors['username']['required'] = true;
} elseif (preg_match('/^[A-Za-z0-9._\-]{3,32}$/D', trim($username)) !== 1) {
    $errors['username']['invalid'] = true;
}

if (!is_string($email) || trim($email) === '') {
    $errors['email']['required'] = true;
} elseif (preg_match($emailPattern, trim($email)) !== 1) {
    $errors['email']['invalid'] = true;
}

if (!is_string($password) || $password === '') {
    $errors['password']['required'] = true;
} else {
    $hasMinimumLength = preg_match('/.{8}/us', $password) === 1;
    $hasUppercase = preg_match('/[A-Z]/', $password) === 1;
    $hasLowercase = preg_match('/[a-z]/', $password) === 1;
    $hasDigit = preg_match('/\d/', $password) === 1;
    $hasSpecialCharacter = preg_match('/[!@#$%^&*(),.?":{}|<>]/', $password) === 1;

    if (!$hasMinimumLength) {
        $errors['password']['min_length'] = true;
    }

    if (!$hasUppercase) {
        $errors['password']['uppercase'] = true;
    }

    if (!$hasLowercase) {
        $errors['password']['lowercase'] = true;
    }

    if (!$hasDigit) {
        $errors['password']['digit'] = true;
    }

    if (!$hasSpecialCharacter) {
        $errors['password']['special_character'] = true;
    }
}

$username = is_string($username) ? trim($username) : $username;
$email = is_string($email) ? trim($email) : $email;

if ($errors !== []) {
    sendJsonResponse(
        400,
        false,
        'Please correct the highlighted fields.',
        ['errors' => $errors]
    );
}

try {
    $pdo = getDatabaseConnection();
    
    $password_hash = password_hash($password, PASSWORD_ARGON2ID);

    $stmt = $pdo->prepare(
        "INSERT INTO users (username, email, password_hash)
         VALUES (?, ?, ?)"
    );

    $stmt->execute([
        $username,
        $email,
        $password_hash
    ]);

    require_once __DIR__ . '/helper/event-tracking.php';

    try {
        logEvent(
            $pdo,
            (int) $pdo->lastInsertId(),
            2,
            1
        );
    } catch (Throwable $eventError) {
        error_log(
            'Unable to record account-created event: ' .
            $eventError->getMessage()
        );
    }

    sendJsonResponse(
        200,
        true,
        'Registration successful. You can now log in.'
    );

} catch (PDOException $e) {

    // Show database error while debugging
    error_log($e->getMessage());

    if ((int)$e->getCode() === 23000) {
        sendJsonResponse(
            409,
            false,
            'That username or email address is already registered.',
            ['debug' => $e->getMessage()]
        );
    }

    sendJsonResponse(
        500,
        false,
        'Unable to register your account right now. (pdo)',
        ['debug' => $e->getMessage()]
    );

} catch (RuntimeException $error) {

    error_log($error->getMessage());

    sendJsonResponse(
        500,
        false,
        'Unable to register your account right now.',
        ['debug' => $error->getMessage()]
    );

} catch (Throwable $error) {

    error_log($error->getMessage());

    sendJsonResponse(
        500,
        false,
        'An unexpected error occurred.',
        ['debug' => $error->getMessage()]
    );
}