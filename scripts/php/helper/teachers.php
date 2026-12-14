<?php
declare(strict_types=1);

require_once __DIR__ . '/connection.php';

function getTeachers(int $limit = 10, int $offset = 0, ?int $teacherId = null): array
{
    if ($limit < 1 || $limit > 100) {
        throw new InvalidArgumentException('Limit must be between 1 and 100.');
    }
    if ($offset < 0) {
        throw new InvalidArgumentException('Offset cannot be negative.');
    }
    if ($teacherId !== null && $teacherId < 1) {
        throw new InvalidArgumentException('Teacher ID must be a positive integer.');
    }

    $sql = '
        SELECT
            teachers.teacher_id,
            teachers.user_id,
            teachers.subject,
            teachers.average_rating,
            users.username
        FROM teachers
        INNER JOIN users ON users.id = teachers.user_id
        WHERE users.account_status = 1
    ';

    if ($teacherId !== null) {
        $sql .= ' AND teachers.teacher_id = :teacher_id';
    }

    $sql .= '
        ORDER BY teachers.average_rating DESC, teachers.teacher_id ASC
        LIMIT :limit OFFSET :offset
    ';

    $statement = getDatabaseConnection()->prepare($sql);
    $statement->bindValue(':limit', $limit, PDO::PARAM_INT);
    $statement->bindValue(':offset', $offset, PDO::PARAM_INT);

    if ($teacherId !== null) {
        $statement->bindValue(':teacher_id', $teacherId, PDO::PARAM_INT);
    }

    $statement->execute();
    $teachers = $statement->fetchAll();

    foreach ($teachers as &$teacher) {
        $teacher['teacher_id'] = (int) $teacher['teacher_id'];
        $teacher['user_id'] = (int) $teacher['user_id'];
        $teacher['subject'] = (int) $teacher['subject'];
        $teacher['average_rating'] = (float) $teacher['average_rating'];
    }
    unset($teacher);

    return $teachers;
}
