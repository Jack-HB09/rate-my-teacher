const accountButton = document.getElementById("account-button");
const accountMenu = document.getElementById("account-menu");
const accountIcon = document.querySelector(".account-icon");
const loginForm = document.getElementById("login-form");
const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");
const accountStatus = document.getElementById("account-status");
const authMessage = document.getElementById("auth-message");
const logoutButton = document.getElementById("account-logout");
let authStateUpdated = false;
let csrfToken = null;

if (
    !(accountButton instanceof HTMLButtonElement)
    || !(accountMenu instanceof HTMLElement)
    || !(accountIcon instanceof SVGElement)
    || !(loginForm instanceof HTMLFormElement)
    || !(loginEmail instanceof HTMLInputElement)
    || !(loginPassword instanceof HTMLInputElement)
    || !(accountStatus instanceof HTMLElement)
    || !(authMessage instanceof HTMLElement)
    || !(logoutButton instanceof HTMLButtonElement)
) {
    throw new Error("The account controls were not found.");
}

function setAccountState(authenticated, email = "") {
    accountButton.dataset.authenticated = String(authenticated);
    accountIcon.setAttribute("fill", authenticated ? "#008000" : "#990000");
    loginForm.hidden = authenticated;
    accountStatus.hidden = !authenticated;
    accountStatus.textContent = authenticated
        ? `Signed in as ${email}`
        : "";
    logoutButton.hidden = !authenticated;
}

function setAccountMenuOpen(open) {
    accountButton.setAttribute("aria-expanded", String(open));
    accountMenu.hidden = !open;
}

async function readJsonResponse(response) {
    const result = await response.json();
    if (!result || typeof result !== "object" || Array.isArray(result)) {
        throw new TypeError("The server returned an invalid response.");
    }
    return result;
}

accountButton.addEventListener("click", () => {
    setAccountMenuOpen(accountButton.getAttribute("aria-expanded") !== "true");
});

document.addEventListener("click", event => {
    if (event.target instanceof Node && !accountButton.parentElement.contains(event.target)) {
        setAccountMenuOpen(false);
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && accountButton.getAttribute("aria-expanded") === "true") {
        setAccountMenuOpen(false);
        accountButton.focus();
    }
});

loginForm.addEventListener("submit", async event => {
    event.preventDefault();
    const submitButton = loginForm.querySelector('button[type="submit"]');
    if (!(submitButton instanceof HTMLButtonElement)) {
        throw new Error("The sign-in button was not found.");
    }

    submitButton.disabled = true;
    authMessage.textContent = "";

    try {
        const response = await fetch("scripts/php/login.php", {
            method: "POST",
            headers: {
                "Accept": "application/json",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: loginEmail.value.trim(),
                password: loginPassword.value
            }),
            cache: "no-store"
        });
        const result = await readJsonResponse(response);
        const message = result.message;
        if (
            !message
            || typeof message.success !== "boolean"
            || typeof message.body !== "string"
        ) {
            throw new TypeError("The login response was invalid.");
        }

        authMessage.textContent = message.body;
        if (!response.ok || !message.success) {
            return;
        }
        const data = result.data;
        if (!data || typeof data.csrf_token !== "string") {
            throw new TypeError("The login response did not include a CSRF token.");
        }

        csrfToken = data.csrf_token;
        authStateUpdated = true;
        setAccountState(true, loginEmail.value.trim());
        loginPassword.value = "";
    } catch (error) {
        console.error("Unable to sign in.", error);
        authMessage.textContent = "Unable to sign in. Please try again.";
    } finally {
        submitButton.disabled = false;
    }
});

logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    authMessage.textContent = "";

    try {
        if (typeof csrfToken !== "string") {
            throw new Error("Unable to validate the sign-out request. Reload the page and try again.");
        }
        const response = await fetch("scripts/php/logout.php", {
            method: "POST",
            headers: {
                "Accept": "application/json",
                "X-CSRF-Token": csrfToken
            },
            cache: "no-store"
        });
        const result = await readJsonResponse(response);
        const message = result.message;
        if (
            !response.ok
            || !message
            || message.success !== true
            || typeof message.body !== "string"
        ) {
            throw new Error(
                message && typeof message.body === "string"
                    ? message.body
                    : `Sign-out request failed: ${response.status}`
            );
        }

        csrfToken = null;
        authStateUpdated = true;
        setAccountState(false);
        authMessage.textContent = message.body;
        loginEmail.value = "";
    } catch (error) {
        console.error("Unable to sign out.", error);
        authMessage.textContent = "Unable to sign out. Please try again.";
    } finally {
        logoutButton.disabled = false;
    }
});

fetch("scripts/php/session.php", {
    headers: { "Accept": "application/json" },
    cache: "no-store"
})
    .then(async response => {
        if (!response.ok) {
            throw new Error(`Account status request failed: ${response.status}`);
        }
        return readJsonResponse(response);
    })
    .then(result => {
        const message = result.message;
        const data = result.data;
        if (
            !message
            || message.success !== true
            || !data
            || typeof data.authenticated !== "boolean"
        ) {
            throw new TypeError("The account status response was invalid.");
        }
        if (!authStateUpdated) {
            csrfToken = typeof data.csrf_token === "string" ? data.csrf_token : null;
            setAccountState(data.authenticated, typeof data.email === "string" ? data.email : "");
        }
    })
    .catch(error => {
        console.error("Unable to load account status.", error);
        if (!authStateUpdated) {
            setAccountState(false);
        }
    });
