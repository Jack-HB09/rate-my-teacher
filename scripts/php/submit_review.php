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
