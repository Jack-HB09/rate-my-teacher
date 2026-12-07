
const loginForm = document.getElementById("login-form");
const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");
const submitButton = document.getElementById("login-submit");
let authStateUpdated = false;
let csrfToken = null;

if (
    !(accountButton instanceof HTMLButtonElement)
    || !(accountMenu instanceof HTMLElement)
    || !(loginForm instanceof HTMLFormElement)
    || !(loginEmail instanceof HTMLInputElement)
    || !(loginPassword instanceof HTMLInputElement)
    || !(accountStatus instanceof HTMLElement)
    || !(authMessage instanceof HTMLElement)
    || !(logoutButton instanceof HTMLButtonElement)
) {
    throw new Error("The account controls were not found.");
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
    const result = await response.json();
    if (!result || typeof result !== "object" || Array.isArray(result)) {
        throw new TypeError("The server returned an invalid response.");
    }
    return result;
}

submitButton.addEventListener("click", async event => {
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
                user: loginEmail.value.trim(),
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
        loginPassword.value = "";
        setAccountState(true, loginEmail.value.trim());
        showLoginNotification("success", "Signed in", "You have been signed in successfully.", 3000);
    } catch (error) {
        console.error("Unable to sign in.", error);
        authMessage.textContent = "Unable to sign in. Please try again.";
    } finally {
        submitButton.disabled = false;
        window.location.href = "index.html"; // Redirect to home page after login
    }
});


fetch("scripts/php/session.php", {
    method: "POST",
    headers: {
        "Accept": "application/json",
        "Content-Type": "application/json"
    },
    body: JSON.stringify({}),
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
