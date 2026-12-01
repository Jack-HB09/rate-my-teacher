# Login Feature Specification

**Status:** Implemented; production hardening remains

**Scope:** Sign-in, session identity, sign-out, and the account indicator

## 1. Purpose

This document describes the small authentication foundation retained for Rate My Teacher. It is the reference for the current implementation and its known limitations.

Self-service registration, password recovery, account administration, and role-based feature permissions are not implemented. Accounts must be provisioned outside the web interface. Supported account roles are `student`, `teacher`, `admin`, and `root_admin`; the login form cannot choose or change a role.

## 2. Functional requirements

| ID | Requirement | Acceptance condition |
|---|---|---|
| FR-01 | A visitor can submit an email and password. | The browser sends JSON to the login endpoint over `POST`. |
| FR-02 | The server authenticates against MySQL. | A prepared query locates the account and `password_verify()` checks its password hash. |
| FR-03 | Authentication is session-based. | Successful login rotates the session ID and stores the account ID, email, authentication version, and CSRF token server-side. |
| FR-04 | The browser can restore authentication state. | The session endpoint returns the current authentication state and, when signed in, the email and CSRF token. |
| FR-05 | The account icon indicates authentication state. | It uses its default colour when signed out and green when signed in. |
| FR-06 | A signed-in user can sign out. | Logout validates the CSRF token, clears session data, expires the cookie, and returns JSON. |
| FR-07 | Suspended or disabled accounts cannot authenticate. | Login and session checks accept only active accounts. |

## 3. Data and account rules

The `users` table stores:

- A unique email address and a PHP password hash.
- One role: `student`, `teacher`, `admin`, or `root_admin` (restricted to account ID 1).
- Account status, optional email-verification time, and an authentication version.
- Creation and update timestamps.

Passwords must be created with PHP's password-hashing API. Never store plaintext passwords. Roles and account status are trusted database values, not login inputs. Increasing `auth_version` invalidates existing sessions on their next status check.

## 4. API contract

All endpoints return JSON with this envelope:

```json
{
  "message": {
    "success": true,
    "body": "Request completed."
  },
  "data": {}
}
```

`data` is omitted when an endpoint has no additional response fields. Responses are not cached. Public errors do not include database details.

### `POST scripts/php/login.php`

Request body:

```json
{
  "email": "person@example.com",
  "password": "user-supplied password"
}
```

Successful login returns HTTP `200`, `Login successful.`, and `data.csrf_token`. Invalid credentials return HTTP `401`:

```json
{
  "message": {
    "success": false,
    "body": "Invalid email or password."
  }
}
```

Malformed JSON or missing fields return HTTP `400`.

### `GET scripts/php/session.php`

Returns `data.authenticated`, `data.email`, and `data.csrf_token`. When signed out, email and token are `null`. The endpoint also checks the account's current status and authentication version.

### `POST scripts/php/logout.php`

Send the session token in `X-CSRF-Token`. A missing or invalid token for an authenticated session returns HTTP `403`. Successful sign-out returns HTTP `200`.

## 5. Security and implementation constraints

- Database access uses PDO, native prepared statements, and environment-provided connection settings.
- Session cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` when the request uses HTTPS.
- Login rotates the session ID. Passwords are never stored in session data.
- The browser uses `textContent` for response text and does not inject server-provided HTML.
- Authentication responses use the shared JSON response helper.
- Keep styles in `/style`; the account-menu styles are in `style/auth.css`.

## 6. Setup

Requirements: PHP 8.2 or newer with PDO MySQL enabled, and MySQL 8.0.16 or newer.

1. Create an empty MySQL database.
2. Apply `scripts/php/migrations/001_create_users_table.sql` using MySQL Workbench or the MySQL command-line client. The paired `001_drop_users_table.sql` permanently deletes all accounts and is only for disposable databases.
3. Configure `DB_HOST`, `DB_PORT` (optional; defaults to `3306`), `DB_NAME`, `DB_USER`, and `DB_PASSWORD` in the PHP server's process environment. Do not commit credentials.
4. Serve the project through PHP with the configured environment. Open the account menu to sign in.
5. Add accounts through a trusted process that stores a `password_hash()` result and assigns an approved role. There is no signup page or endpoint.

## 7. Implementation map

- [Account page](../index.html)
- [Browser authentication behavior](../scripts/login.js)
- [Login endpoint](../scripts/php/login.php)
- [Session status endpoint](../scripts/php/session.php)
- [Logout endpoint](../scripts/php/logout.php)
- [Session lifecycle](../scripts/php/helper/auth_session.php)
- [Database connection](../scripts/php/helper/connection.php)
- [JSON response helper](../scripts/php/helper/response.php)
- [Account schema](../scripts/php/migrations/001_create_users_table.sql)
- [Account teardown SQL](../scripts/php/migrations/001_drop_users_table.sql)
- [Account-menu styles](../style/auth.css)

## 8. Implementation plan and review

| Stage | Planned outcome | Result |
|---|---|---|
| Define account identity | Keep login identity separate from account role and status. | Implemented in the users schema. |
| Build authentication | Verify hashes with PDO, rotate session IDs, and return a stable JSON contract. | Implemented. |
| Integrate the browser | Restore sessions, show the signed-in state, and support sign-out. | Implemented; icon fill becomes green when authenticated. |
| Validate behavior | Exercise endpoints, cookies, database failures, and status invalidation with automated tests. | Not completed; test tooling was removed to keep the project minimal. |
| Harden for production | Add rate limiting, security monitoring, and deployment checks. | Not completed. |

### Review findings

Implemented: prepared database queries, password verification, generic invalid-credential responses, session ID rotation, status/version checks, CSRF validation for logout, cookie expiry, and JSON responses.

Remaining work before production:

- Add login throttling and security-event monitoring.
- Add automated integration tests against a disposable MySQL database.
- Define account creation, email verification, and password recovery before implementing registration.
- Enforce HTTPS at deployment and review reverse-proxy configuration for secure cookies.
- Consider upgrading old password hashes after successful login with `password_needs_rehash()`.

## 9. Verification status

The PHP language server reports no problems in the login, session, or logout endpoints. PHP runtime, MySQL connectivity, browser behavior, and live migration execution were not verified in this workspace. The implementation therefore still needs an end-to-end run in a configured PHP/MySQL environment.
