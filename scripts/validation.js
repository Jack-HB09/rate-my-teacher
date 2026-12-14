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

function setupPasswordVisibility(input) {
    if (!(input instanceof HTMLInputElement) || input.dataset.visibilityReady === "true") {
        return;
    }

    input.dataset.visibilityReady = "true";
    const wrapper = document.createElement("div");
    wrapper.className = "password-field";

    input.before(wrapper);
    wrapper.append(input);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "password-toggle";
    button.setAttribute("aria-label", "Show password");
    button.setAttribute("aria-pressed", "false");
    button.innerHTML = `
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M12 5c5.5 0 9.5 4.3 10 7-0.5 2.7-4.5 7-10 7S2.5 14.7 2 12c0.5-2.7 4.5-7 10-7Zm0 2.2A4.8 4.8 0 1 0 12 16.8 4.8 4.8 0 0 0 12 7.2Zm0 2.3A2.5 2.5 0 1 1 12 14.5 2.5 2.5 0 0 1 12 9.5Z"></path>
        </svg>
    `;

    button.addEventListener("click", () => {
        const isHidden = input.type === "password";
        input.type = isHidden ? "text" : "password";
        button.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
        button.setAttribute("aria-pressed", String(isHidden));
        button.classList.toggle("is-visible", isHidden);
        input.focus();
    });

    wrapper.append(button);
}

document.querySelectorAll('input[type="password"]').forEach(setupPasswordVisibility);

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
    const requirementsContainer = document.getElementById("register-password-requirements");
    const passwordRequirements = [
        { test: value => Array.from(value).length >= 8, text: "At least 8 characters" },
        { test: value => /[A-Z]/.test(value), text: "One uppercase letter" },
        { test: value => /[a-z]/.test(value), text: "One lowercase letter" },
        { test: value => /\d/.test(value), text: "One number" },
        { test: value => /[!@#$%^&*(),.?":{}|<>]/.test(value), text: "One special character" }
    ];

    function updatePasswordRequirements() {
        if (!(requirementsContainer instanceof HTMLElement)) {
            return;
        }

        requirementsContainer.replaceChildren();
        passwordRequirements.forEach(requirement => {
            const passed = requirement.test(registerPassword.value);
            const item = document.createElement("span");
            item.className = passed ? "password-requirement valid" : "password-requirement invalid";
            item.textContent = `${passed ? "✓" : "✕"} ${requirement.text}`;
            requirementsContainer.append(item);
        });
    }

    updatePasswordRequirements();
    registerPassword.addEventListener("input", updatePasswordRequirements);
    attachValidation(registerPassword, value => {
        const errors = [];
        passwordRequirements.forEach(requirement => {
            if (!requirement.test(value)) {
                errors.push(requirement.text);
            }
        });
        return errors;
    });
}
