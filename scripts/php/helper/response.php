<?php
declare(strict_types=1);

function sendJsonResponse(
    int $status,
    bool $success,
    string $body,
    ?array $data = null
): never {
    $response = ['message' => ['success' => $success, 'body' => $body]];
    if ($data !== null) {
        $response['data'] = $data;
    }

    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode(
        $response,
        JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR
    );
    exit;
}
