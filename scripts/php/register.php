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

if (!startAuthSession()) {
    sendJsonResponse(500, false, 'Unable to start a secure session.');
}

if (!validateCsrfToken()) {
    sendJsonResponse(403, false, 'A valid CSRF token is required.');
}

$username = $request->username ?? null;
$email = $request->email ?? null;
$password = $request->password ?? null;
$isTeacher = $request->is_teacher ?? false;
$subject = $request->subject ?? null;

$errors = [];

$emailPattern = '/^[A-Za-z0-9_%+\-]+(?:\.[A-Za-z0-9_%+\-]+)*@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/D';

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

if (!is_bool($isTeacher)) {
    $errors['is_teacher']['invalid'] = true;
}

if ($isTeacher) {
    if (!is_int($subject) || $subject < 1 || $subject > 9) {
        $errors['subject']['invalid'] = true;
    }
} else {
    $subject = null;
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
    $pdo->beginTransaction();

    $lowerUsername = strtolower(trim($username));
    $lowerEmail = strtolower(trim($email));

    $checkuserStmt = $pdo->prepare("
    SELECT id FROM users 
    WHERE LOWER(username) = :username 
       OR LOWER(email) = :email
");

    $checkuserStmt->execute([
        ':username' => $lowerUsername,
        ':email' => $lowerEmail
    ]);
    if ($checkuserStmt->rowCount()) {
        sendJsonResponse(
            409,
            false,
            'That username or email address is already registered.'
        );
        return;
    }

    $checkuserStmt->execute();
    if ($checkuserStmt->fetch()) {
        sendJsonResponse(
            409,
            false,
            'That username or email address is already registered.'
        );
        return;
    }
    $password_hash = password_hash($password, PASSWORD_ARGON2ID);

    $stmt = $pdo->prepare(
        "INSERT INTO users (username, email, password_hash, role)
         VALUES (?, ?, ?, ?)"
    );

    $stmt->execute([
        $username,
        $email,
        $password_hash,
        $isTeacher ? 2 : 1
    ]);

    $userId = (int) $pdo->lastInsertId();

    if ($isTeacher) {
        $teacherStmt = $pdo->prepare(
            "INSERT INTO teachers (user_id, subject)
             VALUES (?, ?)"
        );
        $teacherStmt->execute([$userId, $subject]);
    }

    $pdo->commit();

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

    $csrfToken = getCsrfToken();
    if ($csrfToken === null) {
        sendJsonResponse(500, false, 'Unable to create a secure form token.');
    }

    sendJsonResponse(
        200,
        true,
        'Registration successful. You can now log in.',
        ['csrf_token' => $csrfToken]
    );

} catch (PDOException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    // Show database error while debugging
    error_log($e->getMessage());

    if ((int) $e->getCode() === 23000) {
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
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log($error->getMessage());

    sendJsonResponse(
        500,
        false,
        'Unable to register your account right now.',
        ['debug' => $error->getMessage()]
    );

} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log($error->getMessage());

    sendJsonResponse(
        500,
        false,
        'An unexpected error occurred.',
        ['debug' => $error->getMessage()]
    );
}