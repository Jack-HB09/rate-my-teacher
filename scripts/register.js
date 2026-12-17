const registerform = document.getElementById("register-form");
const username = document.getElementById("register-name");
const email = document.getElementById("register-email");
const password = document.getElementById("register-password");
const confirmPassword = document.getElementById("register-confirm-password");
const submitButton = document.getElementById("register-submit");
const messageContainer = document.getElementById("message");
const isTeacherCheckbox = document.getElementById("isteacher");
const subjectSelect = document.getElementById("register-subject");
const authMessage = document.getElementById("register-errors");
let csrfToken = null;
let authStateUpdated = false;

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

function showLoginNotification(type, title, content, duration = 4000) {
    new MessageNotification({
        type,
        title,
        content,
        duration
    }, messageContainer).show();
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

loadCsrfToken().catch(error => {
    console.error("Unable to load CSRF token.", error);
    authMessage.textContent = "Unable to start secure registration.";
});

submitButton.addEventListener("click", async event => {
    event.preventDefault();

    // check if all fields are filled
    if(!username.value.trim() || !email.value.trim() || !password.value || !confirmPassword.value) {
        if(isTeacherCheckbox.checked && !subjectSelect.value){
            authMessage.textContent = "Please fill in all fields.";
            showLoginNotification("error", "Registration Failed", "Please fill in all fields.", 3000);
        }

        if(confirmPassword.value !== password.value){
            authMessage.textContent = "Passwords do not match.";
            showLoginNotification("error", "Registration Failed", "Passwords do not match.", 3000);
        }else{
            authMessage.textContent = "Please fill in all fields.";
            showLoginNotification("error", "Registration Failed", "Please fill in all fields.", 3000);
        }
        return;
    }
    submitButton.disabled = true;
    
try {
        if (!csrfToken) {
            await loadCsrfToken();
        }

        const response = await fetch("scripts/php/register.php", {
            method: "POST",
            headers: {
                "Accept": "application/json",
                "Content-Type": "application/json",
                "X-CSRF-Token": csrfToken
            },
            body: JSON.stringify({
                username: username.value.trim(),
                email: email.value.trim(),
                is_teacher: isTeacherCheckbox.checked,
                subject: isTeacherCheckbox.checked
                    ? Number(subjectSelect.value)
                    : null,
                password: password.value
            }),
            cache: "no-store",
            credentials: "same-origin"
        });
        const result = await readJsonResponse(response)
        if (result.authmessage) {
            showLoginNotification("error", "Registration Failed", result.authmessage, 3000);
            authMessage.textContent = result.authmessage;
            return;
        }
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
        setTimeout(() => {
            window.location = "login.html"
        }, 3000);
    }catch (error){
        showLoginNotification("error", "Registration Failed", "An error occurred during registration. Please try again.", 3000);
        if(error )
        console.error("Unable to register.", error);
        authMessage.textContent = "Unable to register. Please try again.";
    }
    finally {
        submitButton.disabled = false;
        //window.location.href = "login.html"; // Redirect to login page after registration
    }
});

const isteacher = document.getElementById("isteacher");
isteacher.addEventListener("change", () => {
    if (isteacher.checked) {
        document.getElementById("for-teacher").style.display = "block";
        document.getElementById("register-subject").required = true;
        document.getElementById("register-subject").style.display = "block";
        document.getElementById("register-subject").required = true;
        
    }else{
        document.getElementById("for-teacher").style.display = "none";
        document.getElementById("register-subject").required = false;
        document.getElementById("register-subject").style.display = "none";
        document.getElementById("register-subject").required = false;
        
    }
})