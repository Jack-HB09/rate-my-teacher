
const loginForm = document.getElementById("login-form");
const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");
const submitButton = document.getElementById("login-submit");
const messageContainer = document.getElementById("message");
const authMessage = document.getElementById("login-errors");
let authStateUpdated = false;
let csrfToken = null;

if (
    !(loginForm instanceof HTMLFormElement)
    || !(loginEmail instanceof HTMLInputElement)
    || !(loginPassword instanceof HTMLInputElement)
    || !(submitButton instanceof HTMLButtonElement)
    || !(messageContainer instanceof HTMLElement)
) {
    throw new Error("The login controls were not found.");
}

function showLoginNotification(type, title, content, duration = 4000) {
    new MessageNotification({
        type,
        title,
        content,
        duration
    }, messageContainer).show();
}

async function readJsonResponse(response) {
    if(response.status === 409) {
        return {"authmessage": "Name or email already exists."};
    }

    const result = await response.json()
    if (!result || typeof result !== "object" || Array.isArray(result)) {
        throw new TypeError("The server returned an invalid response.");
    }

    return result;
}

async function loadCsrfToken() {
    const response = await fetch("scripts/php/session.php", {
        method: "GET",
        headers: { "Accept": "application/json" },
        cache: "no-store",
        credentials: "same-origin"
    });
    const result = await readJsonResponse(response);
    if (!response.ok || !result.data || typeof result.data.csrf_token !== "string") {
        throw new Error("Unable to load a CSRF token.");
    }
    csrfToken = result.data.csrf_token;
}

submitButton.addEventListener("click", async event => {
    event.preventDefault();

    if(!loginEmail.value.trim() || !loginPassword.value) {
        authMessage.textContent = "Please fill in all fields.";
        return;
    }

    if (!(submitButton instanceof HTMLButtonElement)) {
        throw new Error("The sign-in button was not found.");
    }

    submitButton.disabled = true;

    try {
        if (!csrfToken) {
            await loadCsrfToken();
        }

        const response = await fetch("scripts/php/login.php", {
            method: "POST",
            headers: {
                "Accept": "application/json",
                "Content-Type": "application/json",
                "X-CSRF-Token": csrfToken
            },
            body: JSON.stringify({
                user: loginEmail.value.trim(),
                password: loginPassword.value
            }),
            cache: "no-store",
            credentials: "same-origin"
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

        if (!response.ok || !message.success) {
            showLoginNotification("error", "Sign-in failed", message.body, 2000);
            return;
        }
        const data = result.data;
        if (!data || typeof data.csrf_token !== "string") {
            throw new TypeError("The login response did not include a CSRF token.");
        }

        csrfToken = data.csrf_token;
        authStateUpdated = true;
        loginPassword.value = "";
        showLoginNotification("success", "Signed in", "You have been signed in successfully.", 500);
        setTimeout(() => {
            window.location.href = "index.html"; // Redirect to home page after login
        }, 500);
        
    } catch (error) {
        console.error("Unable to sign in.", error);
    } finally {
        submitButton.disabled = false;
        
    }
});


fetch("scripts/php/session.php", {
    method: "GET",
    headers: {
        "Accept": "application/json",
        "Content-Type": "application/json"
    },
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
        }
    })
    .catch(error => {
        console.error("Unable to load account status.", error);
    });
