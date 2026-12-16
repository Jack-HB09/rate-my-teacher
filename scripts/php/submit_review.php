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

if (!isset($_SESSION['user_id']) || !validateCsrfToken()) {
    sendJsonResponse(403, false, 'Sign in and provide a valid CSRF token to submit a review.');
}

$title = is_string($request->title ?? null) ? trim($request->title) : '';
$text = is_string($request->text ?? null) ? trim($request->text) : '';
$ratings = $request->ratings ?? null;
$teacherId = filter_var($request->teacherid ?? null, FILTER_VALIDATE_INT, [
    'options' => ['min_range' => 1],
]);

$errors = [];

if ($title === '') {
    $errors['title'] = 'A review title is required.';
} elseif (strlen($title) > 50) {
    $errors['title'] = 'The review title must be 50 characters or fewer.';
}

if ($text === '') {
    $errors['text'] = 'Review text is required.';
} elseif (strlen($text) > 2000) {
    $errors['text'] = 'The review text must be 2000 characters or fewer.';
}

if (!is_int($teacherId)) {
    $errors['teacherid'] = 'A valid teacher ID is required.';
}

$ratingAreas = [
    'subjectknowledge' => 1,
    'communication' => 2,
    'organisation' => 3,
    'supportiveness' => 4,
    'engagement' => 5,
];
$validatedRatings = [];

if (!is_object($ratings)) {
    $errors['ratings'] = 'Ratings are required.';
} else {
    foreach ($ratingAreas as $key => $area) {
        $value = $ratings->{$key} ?? null;
        if (
            !is_int($value)
            || $value < 0
            || $value > 5
        ) {
            $errors['ratings'][$key] = 'The rating must be a whole number from 0 to 5.';
        } else {
            $validatedRatings[$area] = $value;
        }
    }
}

if ($errors !== []) {
    sendJsonResponse(422, false, 'Review details are invalid.', ['errors' => $errors]);
}

try {
    $pdo = getDatabaseConnection();
    $teacherStatement = $pdo->prepare(
        'SELECT teacher_id FROM teachers WHERE teacher_id = :teacher_id LIMIT 1'
    );
    $teacherStatement->execute(['teacher_id' => $teacherId]);
    if (!$teacherStatement->fetchColumn()) {
        sendJsonResponse(404, false, 'Teacher not found.');
    }

    $pdo->beginTransaction();

    $reviewStatement = $pdo->prepare(
        'INSERT INTO reviews (user_id, teacher_id, title, review)
         VALUES (:user_id, :teacher_id, :title, :review)'
    );
    $reviewStatement->execute([
        'user_id' => (int) $_SESSION['user_id'],
        'teacher_id' => $teacherId,
        'title' => $title,
        'review' => $text,
    ]);
    $reviewId = (int) $pdo->lastInsertId();

    $ratingStatement = $pdo->prepare(
        'INSERT INTO ratings (review_id, rating_area, value)
         VALUES (:review_id, :rating_area, :value)'
    );
    foreach ($validatedRatings as $area => $value) {
        $ratingStatement->execute([
            'review_id' => $reviewId,
            'rating_area' => $area,
            'value' => $value,
        ]);
    }

    $averageStatement = $pdo->prepare(
        'UPDATE teachers
         SET average_rating = (
             SELECT AVG(ratings.value)
             FROM ratings
             INNER JOIN reviews ON reviews.review_id = ratings.review_id
             WHERE reviews.teacher_id = :subquery_teacher_id
         )
         WHERE teacher_id = :update_teacher_id'
    );
    $averageStatement->execute([
        'subquery_teacher_id' => $teacherId,
        'update_teacher_id' => $teacherId,
    ]);

    $pdo->commit();
    sendJsonResponse(201, true, 'Review submitted successfully.', [
        'review_id' => $reviewId,]);
}catch (PDOException $error) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Unable to submit review: ' . $error->getMessage());
    sendJsonResponse(500, false, $error->getMessage());
}