<?php
declare(strict_types=1);

require_once __DIR__ . '/authorization.php';

function loadAccountStatusConfiguration(): array
{
    static $statuses = null;

    if (is_array($statuses)) {
        return $statuses;
    }

    $path = dirname(__DIR__, 3) . '/scripts/accountstatus.json';
    $contents = file_get_contents($path);
    if ($contents === false) {
        throw new RuntimeException('Unable to read the account status configuration.');
    }

    $decoded = json_decode($contents, true);
    if (!is_array($decoded)) {
        throw new RuntimeException('The account status configuration is invalid.');
    }

    $statuses = $decoded;
    return $statuses;
}

function getPositiveInteger(array $source, string $key): ?int
{
    if (!isset($source[$key])) {
        return null;
    }

    $value = filter_var($source[$key], FILTER_VALIDATE_INT, [
        'options' => ['min_range' => 1],
    ]);

    return is_int($value) ? $value : null;
}

function getOptionalFilter(array $source, string $key): ?string
{
    if (!isset($source[$key]) || !is_string($source[$key])) {
        return null;
    }

    $value = trim($source[$key]);
    return $value === '' ? null : $value;
}

function getUsersPage(array $roles, array $statuses): never
{
    $admin = requireAdminPermission('view_all_users');

    $username = getOptionalFilter($_GET, 'username');
    if ($username !== null && strlen($username) > 100) {
        $username = substr($username, 0, 100);
    }

    $roleFilter = getPositiveInteger($_GET, 'role');
    $statusFilter = getPositiveInteger($_GET, 'status');
    $page = getPositiveInteger($_GET, 'page') ?? 1;
    $pageSize = getPositiveInteger($_GET, 'page_size') ?? 25;

    if (!in_array($pageSize, [25, 50, 100], true)) {
        $pageSize = 25;
    }

    $conditions = [];
    $parameters = [];

    if ($username !== null) {
        $conditions[] = 'username LIKE ?';
        $parameters[] = '%' . $username . '%';
    }
    if ($roleFilter !== null && isset($roles[(string) $roleFilter])) {
        $conditions[] = 'role = ?';
        $parameters[] = $roleFilter;
    }
    if ($statusFilter !== null && isset($statuses[(string) $statusFilter])) {
        $conditions[] = 'account_status = ?';
        $parameters[] = $statusFilter;
    }

    $where = $conditions === [] ? '' : ' WHERE ' . implode(' AND ', $conditions);

    try {
        $connection = getDatabaseConnection();
        $countStatement = $connection->prepare(
            'SELECT COUNT(*) FROM users' . $where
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
            'SELECT id, username, email, role, account_status
             FROM users'
            . $where
            . ' ORDER BY username ASC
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

        $users = [];
        foreach ($statement->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $role = (int) $row['role'];
            $status = (int) $row['account_status'];
            $users[] = [
                'id' => (int) $row['id'],
                'username' => (string) $row['username'],
                'email' => (string) $row['email'],
                'role' => $role,
                'role_name' => $roles[(string) $role]['name'] ?? 'Unknown',
                'account_status' => $status,
                'status_name' => $statuses[(string) $status] ?? 'Unknown',
            ];
        }

        sendJsonResponse(200, true, 'Users loaded.', [
            'users' => $users,
            'roles' => $roles,
            'statuses' => $statuses,
            'pagination' => [
                'page' => $page,
                'page_size' => $pageSize,
                'total_records' => $totalRecords,
                'total_pages' => $totalPages,
            ],
        ]);
    } catch (Throwable $error) {
        error_log('Unable to load administrator users: ' . $error->getMessage());
        sendJsonResponse(500, false, 'Users could not be loaded.');
    }
}

function updateUser(array $roles, array $statuses): never
{
    if (!startAuthSession()) {
        sendJsonResponse(500, false, 'Unable to start a secure session.');
    }

    $request = json_decode(file_get_contents('php://input') ?: '');
    if (!is_object($request)) {
        sendJsonResponse(400, false, 'The request body must be a JSON object.');
    }

    $action = $request->action ?? null;
    $targetId = $request->target_id ?? null;
    $requestedRole = $request->role ?? null;
    $reason = $request->reason ?? '';

    if (!is_string($action) || !is_int($targetId) || $targetId < 1) {
        sendJsonResponse(400, false, 'A valid action and target user are required.');
    }

    if (!is_string($reason)) {
        sendJsonResponse(400, false, 'The reason must be text.');
    }

    $permissionByAction = [
        'change_role' => 'edit_user_roles',
        'suspend' => 'manage_users',
        'ban' => 'ban_user',
        'reactivate' => 'unban_user',
    ];

    $permission = $permissionByAction[$action] ?? null;
    if ($permission === null) {
        sendJsonResponse(400, false, 'That user action is not supported.');
    }

    $admin = requireAdminPermission($permission);

    if (!validateCsrfToken()) {
        sendJsonResponse(403, false, 'A valid CSRF token is required.');
    }

    if ($targetId === $admin['id']) {
        sendJsonResponse(400, false, 'You cannot change your own role or status.');
    }

    if ($action === 'change_role') {
        if (!is_int($requestedRole) || !isset($roles[(string) $requestedRole])) {
            sendJsonResponse(400, false, 'A valid role is required.');
        }
    }

    $reason = substr(trim($reason), 0, 500);

    try {
        $connection = getDatabaseConnection();
        $statement = $connection->prepare(
            'SELECT id, username, role, account_status
             FROM users
             WHERE id = ?
             LIMIT 1'
        );
        $statement->execute([$targetId]);
        $target = $statement->fetch(PDO::FETCH_ASSOC);

        if (!is_array($target)) {
            sendJsonResponse(404, false, 'The target user was not found.');
        }

        $previousRole = (int) $target['role'];
        $previousStatus = (int) $target['account_status'];
        $newRole = $previousRole;
        $newStatus = $previousStatus;

        if ($action === 'change_role') {
            $newRole = $requestedRole;
        } elseif ($action === 'suspend') {
            $newStatus = 2;
        } elseif ($action === 'ban') {
            $newStatus = 3;
        } else {
            $newStatus = 1;
        }

        if (!isset($statuses[(string) $newStatus])) {
            sendJsonResponse(400, false, 'A valid account status is required.');
        }

        if ($previousRole === $newRole && $previousStatus === $newStatus) {
            sendJsonResponse(409, false, 'The user already has that role or status.');
        }

        if (
            $previousRole === 3
            && $newRole !== 3
        ) {
            $countStatement = $connection->prepare(
                'SELECT COUNT(*) FROM users WHERE role = 3'
            );
            $countStatement->execute();
            if ((int) $countStatement->fetchColumn() <= 1) {
                sendJsonResponse(400, false, 'The final administrator account cannot be changed.');
            }
        }

        if (
            $previousRole === 3
            && $newStatus !== 1
        ) {
            $countStatement = $connection->prepare(
                'SELECT COUNT(*) FROM users WHERE role = 3 AND account_status = 1'
            );
            $countStatement->execute();
            if ((int) $countStatement->fetchColumn() <= 1) {
                sendJsonResponse(400, false, 'The final active administrator account cannot be suspended or banned.');
            }
        }

        $connection->beginTransaction();

        if ($action === 'change_role') {
            $updateStatement = $connection->prepare(
                'UPDATE users SET role = ? WHERE id = ?'
            );
            $updateStatement->execute([$newRole, $targetId]);
        } else {
            $updateStatement = $connection->prepare(
                'UPDATE users SET account_status = ? WHERE id = ?'
            );
            $updateStatement->execute([$newStatus, $targetId]);
        }

        $auditStatement = $connection->prepare(
            'INSERT INTO admin_user_actions (
                target_user_id,
                admin_user_id,
                action_type,
                previous_role,
                new_role,
                previous_status,
                new_status,
                reason
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $auditStatement->execute([
            $targetId,
            $admin['id'],
            $action,
            $previousRole,
            $newRole,
            $previousStatus,
            $newStatus,
            $reason,
        ]);

        $connection->commit();

        sendJsonResponse(200, true, 'User updated.', [
            'user' => [
                'id' => $targetId,
                'username' => (string) $target['username'],
                'role' => $newRole,
                'role_name' => $roles[(string) $newRole]['name'] ?? 'Unknown',
                'account_status' => $newStatus,
                'status_name' => $statuses[(string) $newStatus] ?? 'Unknown',
            ],
        ]);
    } catch (Throwable $error) {
        if (isset($connection) && $connection->inTransaction()) {
            $connection->rollBack();
        }
        error_log('Unable to update administrator user: ' . $error->getMessage());
        sendJsonResponse(500, false, 'The user could not be updated.');
    }
}

$method = $_SERVER['REQUEST_METHOD'] ?? '';

if ($method !== 'GET' && $method !== 'POST') {
    header('Allow: GET, POST');
    sendJsonResponse(405, false, 'Only GET and POST requests are supported.');
}

try {
    $roles = loadRoleConfiguration();
    $statuses = loadAccountStatusConfiguration();

    if ($method === 'GET') {
        getUsersPage($roles, $statuses);
    }

    updateUser($roles, $statuses);
} catch (Throwable $error) {
    error_log('Administrator users endpoint error: ' . $error->getMessage());
    sendJsonResponse(500, false, 'The users endpoint could not be loaded.');
}
