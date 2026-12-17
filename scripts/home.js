const accountLinks = document.getElementById("account-links");
const accountInfo = document.getElementById("account-info");
const usernameElement = document.getElementById("username");
const accountStatus = document.getElementById("account-status");

if (
    !(accountLinks instanceof HTMLElement)
    || !(accountInfo instanceof HTMLElement)
    || !(usernameElement instanceof HTMLElement)
    || !(accountStatus instanceof HTMLElement)
) {
    throw new Error("The account status controls were not found.");
}

let loginStatusPromise = false;
let loginStatusRequest = null;

function checkLoginStatus() {
    if (loginStatusPromise) {
        return loginStatusRequest;
    }

    loginStatusPromise = true;
    loginStatusRequest = (async () => {
        try {
            const response = await fetch("scripts/php/session.php", {
                method: "GET",
                headers: {
                    "Accept": "application/json",
                    "Content-Type": "application/json"
                },
                cache: "no-store",
                credentials: "same-origin"
            });
            const result = await response.json();
            const message = result && result.message;
            const data = result && result.data;

            if (
                !response.ok
                || !message
                || message.success !== true
                || !data
                || typeof data.authenticated !== "boolean"
            ) {
                throw new Error(
                    message && typeof message.body === "string"
                        ? message.body
                        : `Account status request failed: ${response.status}`
                );
            }

            if (data.authenticated && typeof data.email !== "string") {
                throw new TypeError("The account status response did not include the signed-in email.");
            }

            accountLinks.hidden = data.authenticated;
            accountInfo.hidden = !data.authenticated;
            usernameElement.textContent = data.authenticated ? data.username : "";
            accountStatus.hidden = true;
            document.documentElement.dataset.loggedIn = String(data.authenticated);

            if (data.authenticated && data.role === 3) {
                const accountFunctions = accountInfo.querySelector(".account-functions");
                if (
                    accountFunctions instanceof HTMLElement
                    && !accountFunctions.querySelector('a[href="admin/users.html"]')
                ) {
                    const adminItem = document.createElement("li");
                    const adminLink = document.createElement("a");
                    adminLink.href = "admin/users.html";
                    adminLink.textContent = "Admin dashboard";
                    adminItem.append(adminLink);
                    accountFunctions.prepend(adminItem);
                }
            }
            return data;
        } catch (error) {
            console.error("Unable to check login status.", error);
            accountStatus.textContent = "Unable to check sign-in status. Please try again later.";
            accountStatus.hidden = false;
            document.documentElement.dataset.loggedIn = "false";
            return null;
        } finally {
            loginStatusPromise = false;
            loginStatusRequest = null;
        }
    })();

    return loginStatusRequest;
}

window.checkLoginStatus = checkLoginStatus;
checkLoginStatus();
