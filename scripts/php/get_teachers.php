<?php
declare(strict_types=1);

require_once __DIR__ . '/helper/response.php';
require_once __DIR__ . '/helper/teachers.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    header('Allow: GET');
    sendJsonResponse(405, false, 'Only GET requests are supported.');
}

$limit = isset($_GET['limit']) ? filter_var($_GET['limit'], FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 100]]) : 10;
$offset = isset($_GET['offset']) ? filter_var($_GET['offset'], FILTER_VALIDATE_INT, ['options' => ['min_range' => 0]]) : 0;

$teacherId = isset($_GET['teacher_id']) && $_GET['teacher_id'] !== ''
    ? filter_var($_GET['teacher_id'], FILTER_VALIDATE_INT, [
        'options' => ['min_range' => 1],
    ])
    : null;

if (!is_int($limit) || !is_int($offset) || (isset($_GET['teacher_id']) && !is_int($teacherId))) {
    sendJsonResponse(
        422,
        false,
        'Limit, offset, and teacher_id must be valid positive integers.',
        ['errors' => ['limit' => $limit, 'offset' => $offset, 'teacher_id' => $teacherId]]
    );
}

try {
    $teachers = getTeachers($limit, $offset, $teacherId);
    sendJsonResponse(200, true, 'Teachers loaded.', [
        'teachers' => $teachers,
        'count' => count($teachers),
    ]);
} catch (InvalidArgumentException | PDOException | RuntimeException $error) {
    if ($error instanceof InvalidArgumentException) {
        sendJsonResponse(422, false, $error->getMessage());
    }

    error_log('Unable to load teachers: ' . $error->getMessage());
    sendJsonResponse(500, false, 'Unable to load teachers right now.');
}
