<?php
require_once __DIR__ . '/connection.php';

function recordAttempt(int $user_id, string $type, DateTimeInterface $expires): void
{
    $conn = getDatabaseConnection();

    $stmt = $conn->prepare("INSERT INTO attempts (user_id, type, expires_at) VALUES (:user_id, :type, :expires_at)");
    $expiresAt = $expires->format('Y-m-d H:i:s');

    $stmt->bindValue(":user_id", $user_id, PDO::PARAM_INT);
    $stmt->bindValue(":type", $type, PDO::PARAM_STR);
    $stmt->bindValue(":expires_at", $expiresAt, PDO::PARAM_STR);
    $stmt->execute();
}

function countAttempts(int $user_id, string $type): int
{
    $conn = getDatabaseConnection();

    $stmt = $conn->prepare("SELECT COUNT(*) FROM attempts WHERE user_id = :user_id AND type = :type AND expires_at > NOW()");
    $stmt->bindValue(":user_id", $user_id, PDO::PARAM_INT);
    $stmt->bindValue(":type", $type, PDO::PARAM_STR);
    $stmt->execute();

    return (int) $stmt->fetchColumn();
}

function isOverLimit(int $user_id, string $type, int $limit): bool
{
    return countAttempts($user_id, $type) >= $limit;
}