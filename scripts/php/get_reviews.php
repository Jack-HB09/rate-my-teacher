<?php
declare(strict_types=1);

require_once __DIR__ . '/helper/response.php';
require_once __DIR__ . '/helper/teachers.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    header('Allow: GET');
    sendJsonResponse(405, false, 'Only GET requests are supported.');
}

$areaidtoname = array(
  1 => "subjectknowledge",
  2 => "communication",
  3 => "organisation",
  4 => "supportiveness",
  5 => "engagement"
);

$teacherId = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT, [
    'options' => ['min_range' => 1],
]);

if (!is_int($teacherId)) {
    sendJsonResponse(400, false, 'A valid teacher ID is required.');
}

try {
    $connection = getDatabaseConnection();

    $teacherStmt = $connection->prepare(
        'SELECT users.username
         FROM teachers
         INNER JOIN users ON users.id = teachers.user_id
         WHERE teachers.teacher_id = :teacher_id
         LIMIT 1'
    );
    $teacherStmt->execute(['teacher_id' => $teacherId]);
    $teacherName = $teacherStmt->fetchColumn();

    if (!is_string($teacherName) || $teacherName === '') {
        sendJsonResponse(404, false, 'Teacher not found.');
    }

    $stmt = $connection->prepare(
        'SELECT * FROM reviews WHERE teacher_id = :teacher_id'
    );
    $stmt->execute(['teacher_id' => $teacherId]);

    $reviewMap = [];

    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $review) {
        $reviewId = (int) $review['review_id'];
        $ratingsArray = [];

        $ratingsStmt = $connection->prepare(
            'SELECT rating_area, value
             FROM ratings
             WHERE review_id = :review_id'
        );
        $ratingsStmt->execute(['review_id' => $reviewId]);

        foreach ($ratingsStmt->fetchAll(PDO::FETCH_ASSOC) as $rating) {
            $area = (int) $rating['rating_area'];
            if (isset($areaidtoname[$area])) {
                $ratingsArray[$areaidtoname[$area]] = (int) $rating['value'];
            }
        }

        $reviewMap[] = [
            'review_id' => $reviewId,
            'teacher_id' => $teacherId,
            'teachername' => $teacherName,
            'updated_on' => $review['updated_on'],
            'title' => $review['title'],
            'text' => $review['review'],
            'ratings' => $ratingsArray,
        ];
    }

    sendJsonResponse(200, true, 'Got all reviews for the teacher.', [
        'reviews' => $reviewMap,
    ]);
} catch (PDOException $error) {
    error_log('Unable to load reviews: ' . $error->getMessage());
    sendJsonResponse(500, false, 'Unable to load reviews.');
}

// send responce in form:@ (teacher name: any, updated_date: any, reviewtitle: any, reviewtext: any, ratings: map, teacherId?: number)