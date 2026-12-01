<?php
declare(strict_types=1);

$host = getenv('DB_HOST');
$port = getenv('DB_PORT') ?: '3306';
$database = getenv('DB_NAME');
$username = getenv('DB_USER');
$password = getenv('DB_PASSWORD');

if (
    !is_string($host)
    || preg_match('/^[A-Za-z0-9.-]+$/D', $host) !== 1
    || !is_string($port)
    || preg_match('/^[0-9]{1,5}$/D', $port) !== 1
    || !is_string($database)
    || preg_match('/^[A-Za-z0-9_]+$/D', $database) !== 1
    || !is_string($username)
    || $username === ''
) {
    throw new RuntimeException('Set valid DB_HOST, DB_PORT, DB_NAME, and DB_USER environment variables.');
}

$password = is_string($password) ? $password : '';
$dsn = "mysql:host={$host};port={$port};dbname={$database};charset=utf8mb4";

return new PDO($dsn, $username, $password, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
]);
