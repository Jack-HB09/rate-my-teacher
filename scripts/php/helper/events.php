<?php
declare(strict_types=1);

function getDatabaseConnection(): PDO
{
    static $connection = null;

    if ($connection instanceof PDO) {
        return $connection;
    }

    $host = "127.0.0.1";
    $port = "3306";
    $name = "382409";
    $user = "382409";

    $credentials = parse_ini_file('/var/config.ini', false, INI_SCANNER_RAW);
    $password = $credentials[$user] ?? null;
    if ($credentials === false || !is_string($password) || $password === '') {
        throw new RuntimeException('Database credentials are not configured.');
    }

    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
        $host,
        $port,
        $name
    );

    try {
        $connection = new PDO($dsn, $user, $password, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    } catch (PDOException $e) {
        error_log('Database connection failed: ' . $e->getMessage());
        echo json_encode([
            'success' => false,
            'error' => $e->getMessage(),
            'messages' => [
                [
                    'type' => 'error',
                    'title' => 'Database Connection Error',
                    'description' => 'Failed to connect to the database. Please try again later.',
                    'duration' => 5000
                ]
            ],
        ]);

        exit();
    }

    return $connection;
}

?>