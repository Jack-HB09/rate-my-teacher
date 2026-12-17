<?php
declare(strict_types=1);

require_once __DIR__ . '/authorization.php';
require_once __DIR__ . '/../helper/event-tracking.php';

function getLogPositiveInteger(array $source, string $key): ?int
{
    if (!isset($source[$key])) {
        return null;
    }

    $value = filter_var($source[$key], FILTER_VALIDATE_INT, [
        'options' => ['min_range' => 1],
    ]);

    return is_int($value) ? $value : null;
}

function getLogFilter(array $source, string $key): string
{
    if (!isset($source[$key]) || !is_string($source[$key])) {
        return '';
    }

    return trim($source[$key]);
}

function isValidDateFilter(string $date): bool
{
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/D', $date)) {
        return false;
    }

    [$year, $month, $day] = array_map('intval', explode('-', $date));
    return checkdate($month, $day, $year);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    header('Allow: GET');
    sendJsonResponse(405, false, 'Only GET requests are supported.');
}

requireAdminPermission('view_all_users');

$username = getLogFilter($_GET, 'username');
if (strlen($username) > 100) {
    $username = substr($username, 0, 100);
}

$eventId = getLogPositiveInteger($_GET, 'event');
$page = getLogPositiveInteger($_GET, 'page') ?? 1;
$pageSize = getLogPositiveInteger($_GET, 'page_size') ?? 50;
if (!in_array($pageSize, [25, 50, 100, 250], true)) {
    $pageSize = 50;
}

$from = getLogFilter($_GET, 'from');
$to = getLogFilter($_GET, 'to');
if ($from !== '' && !isValidDateFilter($from)) {
    $from = '';
}
if ($to !== '' && !isValidDateFilter($to)) {
    $to = '';
}

$conditions = [];
$parameters = [];

if ($username !== '') {
    $conditions[] = 'u.username LIKE ?';
    $parameters[] = '%' . $username . '%';
}
if ($eventId !== null) {
    $conditions[] = 'a.event = ?';
    $parameters[] = $eventId;
}
if ($from !== '') {
    $conditions[] = 'a.event_timestamp >= ?';
    $parameters[] = $from . ' 00:00:00';
}
if ($to !== '') {
    $conditions[] = 'a.event_timestamp <= ?';
    $parameters[] = $to . ' 23:59:59';
}

$where = $conditions === [] ? '' : ' WHERE ' . implode(' AND ', $conditions);

try {
    $connection = getDatabaseConnection();
    $countStatement = $connection->prepare(
        'SELECT COUNT(*)
         FROM user_activity_events a
         LEFT JOIN users u ON u.id = a.user_id'
        . $where
    );
    $countStatement->execute($parameters);
    $totalRecords = (int) $countStatement->fetchColumn();
    $totalPages = max(1, (int) ceil($totalRecords / $pageSize));
    $page = min($page, $totalPages);
    $offset = ($page - 1) * $pageSize;

    $queryParameters = $parameters;
    $queryParameters[] = $pageSize;
    $queryParameters[] = $offset;

    $statement = $connection->prepare(
        'SELECT a.event_id, a.user_id, a.event, a.specific_event,
                a.event_timestamp, u.username, l.event_name
         FROM user_activity_events a
         LEFT JOIN users u ON u.id = a.user_id
         JOIN event_lookup l ON l.event_id = a.event
         ' . $where
        . ' ORDER BY a.event_timestamp DESC, a.event_id DESC
          LIMIT ? OFFSET ?'
    );

    foreach ($queryParameters as $index => $value) {
        $statement->bindValue(
            $index + 1,
            $value,
            is_int($value) ? PDO::PARAM_INT : PDO::PARAM_STR
        );
    }
    $statement->execute();

    $records = [];
    foreach ($statement->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $event = (int) $row['event'];
        $specificEvent = (int) $row['specific_event'];
        $timestamp = (string) $row['event_timestamp'];
        $parts = preg_split('/\s+/', trim($timestamp));

        $records[] = [
            'id' => (int) $row['event_id'],
            'username' => is_string($row['username']) && $row['username'] !== ''
                ? (string) $row['username']
                : 'Deleted User',
            'event' => (string) $row['event_name'],
            'specific_event' => getSpecificEventName($event, $specificEvent)
                ?? 'Unknown Specific Event',
            'date' => $parts[0] ?? '',
            'time' => $parts[1] ?? '',
        ];
    }

    sendJsonResponse(200, true, 'Activity logs loaded.', [
        'records' => $records,
        'pagination' => [
            'page' => $page,
            'page_size' => $pageSize,
            'total_records' => $totalRecords,
            'total_pages' => $totalPages,
        ],
    ]);
} catch (Throwable $error) {
    error_log('Unable to load administrator activity logs: ' . $error->getMessage());
    sendJsonResponse(500, false, 'Activity logs could not be loaded.');
}
