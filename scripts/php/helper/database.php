<?php
require_once __DIR__ . '/connection.php';

function isAuthenticated(): bool
{
    session_start();
    return isset($_SESSION['user_id']) && isset($_SESSION['username']);
}

function lookupCurrentUser(): mixed
{
    if(!isAuthenticated()) return null;
    $db = getDatabaseConnection();

    $user = $db->prepare('SELECT id, username, created_at, full_name, date_of_birth, isAdmin FROM users WHERE id = :id');
    $userId = (int) $_SESSION['user_id'];
    $user->bindParam(':id', $userId, PDO::PARAM_INT);
    $user->execute();

    return $user->fetch(PDO::FETCH_ASSOC);
}

function isAdmin(): bool
{
    $user = lookupCurrentUser();
    return is_array($user) && (int) ($user['isAdmin'] ?? 0) === 1;
}

?>