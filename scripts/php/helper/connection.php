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
    $name = "391848";
    $user = "391848";
    $configFile = __DIR__ . '/../../../../config.ini';
    if (!is_file($configFile)) {
        throw new RuntimeException('Database configuration file was not found.');
    }

    $config = parse_ini_file($configFile);
    if (!is_array($config) || !isset($config[$user]) || !is_string($config[$user])) {
        throw new RuntimeException('Database configuration is invalid.');
    }
    $password = $config[$user];


    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
        $host,
        $port,
        $name
    );

    $connection = new PDO($dsn, $user, $password, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    return $connection;
}