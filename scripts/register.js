const registerform = document.getElementById("register-form");
const username = document.getElementById("register-username");
const email = document.getElementById("register-email");
const password = document.getElementById("register-password");
const submitButton = document.getElementById("register-submit");
const messageContainer = document.getElementById("messages");


function showLoginNotification(type, title, content, duration = 4000) {
    new MessageNotification({
        type,
        title,
        content,
        duration
    }, messageContainer).show();
}

submitButton.addEventListener("click", async event => {
    event.preventDefault();

    submitButton.disabled = true;
    
try {
        const response = await fetch("scripts/php/register.php", {
            method: "POST",
            headers: {
                "Accept": "application/json",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username: username.value.trim(),
                email: email.value.trim(),
                password: password.value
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
            throw new TypeError("The register response was invalid.");
        }

        authMessage.textContent = message.body;
        if (!response.ok || !message.success) {
            return;
        }
        const data = result.data;
        if (!data || typeof data.csrf_token !== "string") {
            throw new TypeError("The register response did not include a CSRF token.");
        }

        csrfToken = data.csrf_token;
        authStateUpdated = true;
        password.value = "";
        showLoginNotification("success", "Registered", "You have been registered successfully.", 3000);
    }catch (error){
        showLoginNotification("error", "Registration Failed", "An error occurred during registration. Please try again.", 3000);
        console.error("Unable to register.", error);
        authMessage.textContent = "Unable to register. Please try again.";
    }
    finally {
        submitButton.disabled = false;
        //window.location.href = "login.html"; // Redirect to login page after registration
    }
});