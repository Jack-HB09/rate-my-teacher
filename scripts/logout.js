const logoutControl = document.getElementById("account-logout");

if (!(logoutControl instanceof HTMLElement)) {
    throw new Error("The logout control was not found.");
}

function showLogoutNotification(type, title, content, duration = 4000) {
    new window.MessageNotification({
        type,
        title,
        content,
        duration
    }).show();
}

async function readLogoutResponse(response) {
    const result = await response.json();
    const message = result && result.message;

    if (
        !message
        || typeof message.success !== "boolean"
        || typeof message.body !== "string"
    ) {
        throw new TypeError("The logout response was invalid.");
    }

    return { result, message };
}

let logoutInProgress = false;

logoutControl.addEventListener("click", async event => {
    event.preventDefault();
    if (logoutInProgress) {
        return;
    }

    logoutInProgress = true;
    try {
        const sessionResponse = await fetch("scripts/php/session.php", {
            method: "GET",
            headers: {
                "Accept": "application/json"
            },
            cache: "no-store",
            credentials: "same-origin"
        });

        const sessionResult = await readLogoutResponse(sessionResponse);
        if (!sessionResponse.ok || !sessionResult.message.success) {
            throw new Error(sessionResult.message.body);
        }

        const sessionData = sessionResult.result.data;
        if (
            !sessionData
            || sessionData.authenticated !== true
            || typeof sessionData.csrf_token !== "string"
        ) {
            throw new Error("Your sign-in session has expired. Please sign in again.");
        }

        const response = await fetch("scripts/php/logout.php", {
            method: "POST",
            headers: {
                "Accept": "application/json",
                "X-CSRF-Token": sessionData.csrf_token
            },
            cache: "no-store",
            credentials: "same-origin"
        });
        const { message } = await readLogoutResponse(response);

        if (!response.ok || !message.success) {
            throw new Error(message.body);
        }

        showLogoutNotification("success", "Signed out", "You have been signed out successfully.", 500);
        setTimeout(() => {
            window.location.href = "index.html";
        }, 500);
    } catch (error) {
        console.error("Unable to sign out.", error);
        showLogoutNotification(
            "error",
            "Unable to sign out",
            error instanceof Error ? error.message : "Please try again."
        );
    } finally {
        logoutInProgress = false;
    }
});