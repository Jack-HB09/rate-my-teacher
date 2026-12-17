<?php
declare(strict_types=1);

require_once __DIR__ . '/../helper/auth_session.php';
require_once __DIR__ . '/../helper/connection.php';
require_once __DIR__ . '/../helper/response.php';

function loadRoleConfiguration(): array
{
    static $roles = null;

    if (is_array($roles)) {
        return $roles;
    }

    $path = dirname(__DIR__, 3) . '/scripts/role.json';
    $contents = file_get_contents($path);
    if ($contents === false) {
        throw new RuntimeException('Unable to read the role configuration.');
    }

    $decoded = json_decode($contents, true);
    if (!is_array($decoded)) {
        throw new RuntimeException('The role configuration is invalid.');
    }

    $roles = $decoded;
    return $roles;
}

function requireAdminPermission(string $permission): array
{
    if (!startAuthSession()) {
        sendJsonResponse(500, false, 'Unable to start a secure session.');
    }

    $userId = filter_var($_SESSION['user_id'] ?? null, FILTER_VALIDATE_INT, [
        'options' => ['min_range' => 1],
    ]);

    if (!is_int($userId)) {
        sendJsonResponse(401, false, 'You must be signed in to access this page.');
    }

    try {
        $connection = getDatabaseConnection();
        $statement = $connection->prepare(
            'SELECT id, username, role, account_status
             FROM users
             WHERE id = ?
             LIMIT 1'
        );
        $statement->execute([$userId]);
        $user = $statement->fetch(PDO::FETCH_ASSOC);

        if (!is_array($user)) {
            sendJsonResponse(401, false, 'Your account is no longer available.');
        }

        if ((int) $user['account_status'] !== 1) {
            sendJsonResponse(401, false, 'Your account is not active.');
        }

        $roles = loadRoleConfiguration();
        $roleKey = (string) $user['role'];
        $role = $roles[$roleKey] ?? null;

        if (
            !is_array($role)
            || !is_array($role['perms'] ?? null)
            || ($role['perms'][$permission] ?? false) !== true
        ) {
            sendJsonResponse(403, false, 'Access denied.');
        }

        return [
            'id' => (int) $user['id'],
            'username' => (string) $user['username'],
            'role' => (int) $user['role'],
            'account_status' => (int) $user['account_status'],
        ];
    } catch (Throwable $error) {
        error_log('Administrator authorization error: ' . $error->getMessage());
        sendJsonResponse(500, false, 'Unable to verify administrator access.');
    }
}
