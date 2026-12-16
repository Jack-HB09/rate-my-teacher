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

$teacher_id= (int)($_GET['id'] ??0);

// get all reviews



try{
    $responce = array();
    $connection = getDatabaseConnection();

    $stmt = $connection->prepare(
        'SELECT * FROM reviews WHERE teacher_id = :teacher_id'
    );
    $stmt->execute(['teacher_id' => $teacher_id]);
    $reviewmap = array();
    foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $review) {
        $singuarreview = array();
        $updatedDate = $review['updated_on'];
        $singuarreview['updated on'] = $updatedDate;
        $title = $review['title'];
        $singuarreview['title'] = $reviewId;
        $text = $review['review'];
        $singuarreview['text'] = $reviewId;

        // get ratings for review
        $ratingsarray = array();
        $ratingsstmt = $connection->prepare("select rating_area, value from ratings where review_id = :reviewId");
        $ratingsstmt->execute(["reviewId" => $reviewId]);
        foreach ($ratingsstmt->fetchAll(PDO::FETCH_ASSOC) as $rating) {
            $ratingsarray[$areaidtoname[$rating["rating_area"]]] = (int)$rating["value"];
        }
        $reviewMap[""] = $singuarreview;

        $teacherStmt = $connection->prepare(
    'SELECT users.username
     FROM teachers
     INNER JOIN users ON users.id = teachers.user_id
     WHERE teachers.teacher_id = :teacher_id
     LIMIT 1'
);

$teacherStmt->execute(['teacher_id' => $teacher_id]);

$teacherName = $teacherStmt->fetchColumn();
$teacherName = is_string($teacherName) ? $teacherName : null;

        $singuarreview['teachername'] = $teacherName;

        $reviewId = (int) $review['review_id'];
        $reviewMap[$reviewid] = $singuarreview;
    }

    sendJsonResponse(200, true ,"got all reviews for teacher", $reviewMap);

}catch (PDOException $error) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    sendJsonResponse(500, false, $error->getMessage());
}

// send responce in form:@ (teacher name: any, updated_date: any, reviewtitle: any, reviewtext: any, ratings: map, teacherId?: number)