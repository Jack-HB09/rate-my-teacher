const usernamePattern = /^[A-Za-z0-9._\x2D]{3,32}$/;
const emailPattern = /^[A-Za-z0-9_%+\x2D]+(?:\.[A-Za-z0-9_%+\x2D]+)*@[A-Za-z0-9](?:[A-Za-z0-9\x2D]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9\x2D]{0,61}[A-Za-z0-9])?)+$/;
const loginIdentifierPattern = /^(?:[A-Za-z0-9._\x2D]{3,32}|[A-Za-z0-9_%+\x2D]+(?:\.[A-Za-z0-9_%+\x2D]+)*@[A-Za-z0-9](?:[A-Za-z0-9\x2D]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9\x2D]{0,61}[A-Za-z0-9])?)+)$/;

function attachValidation(input, getErrors) {
    const form = input.form;
    if (!form) {
        throw new Error(`Input "${input.id}" is not inside a form.`);
    }

    function updateValidity() {
        const errors = input.value === "" && input.required
            ? []
            : getErrors(input.value);
        input.setCustomValidity(errors.join(" "));
    }

    input.addEventListener("input", updateValidity);
    input.addEventListener("change", updateValidity);
    form.addEventListener("submit", updateValidity);
}

function validatePattern(value, pattern, message) {
    return pattern.test(value.trim()) ? [] : [message];
}

const loginIdentifier = document.getElementById("login-email");
if (loginIdentifier instanceof HTMLInputElement) {
    attachValidation(loginIdentifier, value => validatePattern(
        value,
        loginIdentifierPattern,
        "Enter a 3-32 character username or a valid email address."
    ));
}

const registerUsername = document.getElementById("register-username");
if (registerUsername instanceof HTMLInputElement) {
    attachValidation(registerUsername, value => validatePattern(
        value,
        usernamePattern,
        "Use 3-32 letters, numbers, dots, underscores or hyphens."
    ));
}

const registerEmail = document.getElementById("register-email");
if (registerEmail instanceof HTMLInputElement) {
    attachValidation(registerEmail, value => validatePattern(
        value,
        emailPattern,
        "Enter a valid email address."
    ));
}

const registerPassword = document.getElementById("register-password");
if (registerPassword instanceof HTMLInputElement) {
    attachValidation(registerPassword, value => {
        const errors = [];
        if (Array.from(value).length < 8) {
            errors.push("Use at least 8 characters.");
        }
        if (!/[A-Z]/.test(value)) {
            errors.push("Add an uppercase letter.");
        }
        if (!/[a-z]/.test(value)) {
            errors.push("Add a lowercase letter.");
        }
        if (!/\d/.test(value)) {
            errors.push("Add a number.");
        }
        if (!/[!@#$%^&*(),.?":{}|<>]/.test(value)) {
            errors.push("Add a special character.");
        }
        return errors;
    });
}
