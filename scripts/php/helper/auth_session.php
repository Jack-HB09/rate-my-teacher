<?php
declare(strict_types=1);

function startAuthSession(): bool
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return true;
    }

    if (headers_sent()) {
        return false;
    }

    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.use_trans_sid', '0');

    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);

    return session_start();
}

function destroyAuthSession(): bool
{
    if (session_status() !== PHP_SESSION_ACTIVE) {
        return true;
    }

    $_SESSION = [];
    $cookieParameters = session_get_cookie_params();
    $cookieCleared = true;
    if (ini_get('session.use_cookies')) {
        $cookieCleared = setcookie(session_name(), '', [
            'expires' => time() - 42000,
            'path' => $cookieParameters['path'],
            'domain' => $cookieParameters['domain'],
            'secure' => $cookieParameters['secure'],
            'httponly' => $cookieParameters['httponly'],
            'samesite' => $cookieParameters['samesite'],
        ]);
    }

    return session_destroy() && $cookieCleared;
}

function getCsrfToken(): ?string
{
    if (session_status() !== PHP_SESSION_ACTIVE) {
        return null;
    }

    $token = $_SESSION['csrf_token'] ?? null;
    if (
        is_string($token)
        && preg_match('/^[a-f0-9]{64}$/D', $token) === 1
    ) {
        return $token;
    }

    try {
        $token = bin2hex(random_bytes(32));
    } catch (Throwable $error) {
        error_log('Unable to create CSRF token: ' . $error->getMessage());
        return null;
    }

    $_SESSION['csrf_token'] = $token;
    return $token;
}

function validateCsrfToken(): bool
{
    $expectedToken = $_SESSION['csrf_token'] ?? null;
    $providedToken = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? null;

    return is_string($expectedToken)
        && preg_match('/^[a-f0-9]{64}$/D', $expectedToken) === 1
        && is_string($providedToken)
        && hash_equals($expectedToken, $providedToken);
}
