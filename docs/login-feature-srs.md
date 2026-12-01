# Software Requirements Specification: Login Feature

**Status:** Implemented with outstanding validation and security work  
**Date:** 2026-12-01

## 1. Purpose and scope

This document defines the browser-based login feature for Rate My Teacher. It covers sign-in, session status, sign-out, the account indicator, and the database structure required by the PHP endpoints.

Registration, password recovery, account roles, and authorization for other application features are outside this scope.

## 2. Users and assumptions

- An unauthenticated visitor can submit an email address and password.
- An authenticated visitor has a server-side PHP session.
- The database is MySQL, accessed through the existing PDO connection.
- Account records use `users(id, email, password_hash)`. Password values are PHP `password_hash()` outputs.
- The database configuration file is expected at the repository root and must contain the configured database user's password.

## 3. Requirements

### Functional requirements

| ID | Requirement | Acceptance condition |
|---|---|---|
| FR-01 | The account menu provides email and password inputs and submits credentials to the PHP login endpoint. | Valid form input is sent as JSON using `POST`. |
| FR-02 | The server finds the account using a parameterized database query and verifies the password hash. | Correct credentials authenticate; incorrect credentials do not. |
| FR-03 | The login endpoint returns JSON with a nested `message.success` boolean and `message.body` string. | Success returns `Login successful.`; invalid credentials return `Invalid email or password.` |
| FR-04 | Successful authentication creates a session and rotates its identifier. | The session stores the user's ID and email; the password is not stored in it. |
| FR-05 | The account status endpoint reports whether a session is authenticated. | The browser can restore the account state after a page load. |
| FR-06 | The account icon reflects authentication state. | It uses the default fill when signed out and green fill when signed in. |
| FR-07 | Sign-out removes server-side session data and expires the session cookie. | The account status endpoint reports signed out after logout. |
| FR-08 | The database migration creates the account table required by login. | The table has a unique email, password hash, and primary key. |

### Non-functional requirements

- Credentials and session identifiers must not be included in client-side storage.
- Database access must use prepared statements.
- Passwords must be verified with a password-hashing API, not compared as plaintext.
- Session cookies must be `HttpOnly`, use `SameSite=Lax`, and be `Secure` when HTTPS is detected.
- Authentication responses must be JSON and must not be cached.
- Database failures must not disclose database details in the response.

## 4. API overview

### `POST scripts/php/login.php`

Request body:

```json
{
  "email": "person@example.com",
  "password": "user-supplied password"
}
```

Successful response:

```json
{
  "message": {
    "success": true,
    "body": "Login successful."
  }
}
```

Invalid-credentials response:

```json
{
  "message": {
    "success": false,
    "body": "Invalid email or password."
  }
}
```

### `GET scripts/php/session.php`

Returns an `authenticated` boolean and an email when a session is active. The email is used only to display the signed-in state in the account menu.

### `POST scripts/php/logout.php`

Clears the session and expires its cookie. The response uses the same nested `message` structure as the login endpoint.

## 5. Implementation plan and status

| Phase | Planned work | Status |
|---|---|---|
| 1. Define the data contract | Establish the account table fields and add a forward migration and rollback. | Implemented using the `users` table described above. |
| 2. Implement authentication | Validate input, query with PDO prepared statements, verify hashes, rotate session ID, and return the specified JSON. | Implemented. |
| 3. Integrate the account UI | Add login controls, retrieve session status, update the SVG fill, and support sign-out. | Implemented in the index page and its login script. |
| 4. Verify behavior | Add automated endpoint tests for success, incorrect credentials, malformed input, database errors, session persistence, and logout. Run them against a disposable MySQL database. | Not implemented. |
| 5. Harden production behavior | Add login throttling, explicit CSRF/origin protection, security event monitoring, and deployment checks for HTTPS and secret configuration. | Not implemented. |
| 6. Review password lifecycle | Rehash older password hashes after successful verification and define operational handling for compromised credentials. | Not implemented. |

## 6. Implementation map

- [Account page and form](../index.html)
- [Browser authentication behavior](../scripts/login.js)
- [Login endpoint](../scripts/php/login.php)
- [Session status endpoint](../scripts/php/session.php)
- [Logout endpoint](../scripts/php/logout.php)
- [Shared session configuration](../scripts/php/helper/auth_session.php)
- [PDO connection](../scripts/php/helper/connection.php)
- [Create-users migration](../scripts/php/migrations/001_create_users_table.sql)
- [Rollback migration](../scripts/php/migrations/001_drop_users_table.sql)
- [Account menu styles](../style/auth.css)

The migration files are plain SQL and are not connected to an automated migration runner. Apply the create-table file to the configured database before using login. The rollback permanently deletes account records.

## 7. Review

### Completed

- Login uses a prepared query and `password_verify()`.
- Successful login rotates the session ID and stores only account identifiers in the session.
- Session cookies use `HttpOnly` and `SameSite=Lax`, with `Secure` enabled when HTTPS is detected.
- Logout clears session data and expires the session cookie.
- Login responses distinguish successful authentication from invalid credentials using the specified JSON shape.
- The account icon uses the default fill when signed out and green when authenticated.
- The SQL migration matches the columns queried by the login endpoint.

### Gaps and improvements

- Automated tests were not added. The planned integration suite should verify the complete request/session lifecycle against a disposable database before release.
- Login throttling and security-event monitoring are absent. Add a server-side rate limit that does not reveal whether an email address exists.
- There is no explicit CSRF token or origin validation. Review the deployment threat model and add appropriate request validation, particularly for state-changing endpoints.
- HTTPS is not enforced by the application; production hosting must provide HTTPS and secure cookie configuration.
- Password hashes are verified but not upgraded with `password_needs_rehash()`.
- A live database test was not possible during implementation because the expected configuration file and MySQL CLI were unavailable. The table shape is based on the stated schema assumption.

### Verification performed

- PHP language-server diagnostics reported no problems in the authentication PHP files.
- `git diff --check` passed for the implementation and migration changes.
- PHP, Node.js, and MySQL command-line runtimes were unavailable, so endpoint execution, browser behavior, and migration execution were not verified locally.

## 8. Recommended next steps

1. Confirm the production database configuration and apply the create-users migration.
2. Add and run automated PHP endpoint tests against a temporary MySQL database.
3. Complete the security-hardening items in Phase 5 before production deployment.
