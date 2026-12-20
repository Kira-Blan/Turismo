const authForm = document.getElementById("authForm");
const signUp = document.getElementById("signUp");
const signIn = document.getElementById("signIn");
const savePassword = document.getElementById("savePassword");
const changePasswordLink = document.getElementById("changePasswordLink");
const cancelChangePassword = document.getElementById("cancelChangePassword");
const forgotPassword = document.getElementById("forgotPassword");
const nameInput = document.getElementById("nameInput");
const lastnameInput = document.getElementById("lastnameInput");
const emailInput = document.getElementById("emailInput");
const currentPasswordInput = document.getElementById("currentPasswordInput");
const nameField = document.getElementById("name");
const lastnameField = document.getElementById("lastname");
const emailField = document.getElementById("email");
const currentPasswordField = document.getElementById("currentPassword");
const passwordField = document.getElementById("password");
const title = document.getElementById("title");
const authMessage = document.getElementById("authMessage");
const apiUrl = "http://127.0.0.1:5000/api";
let activeMode = "register";

function setMode(mode) {
    activeMode = mode;
    const registering = mode === "register";
    const changingPassword = mode === "change-password";
    authForm.classList.toggle("login-mode", mode === "login");

    nameInput.style.display = registering ? "flex" : "none";
    lastnameInput.style.display = registering ? "flex" : "none";
    emailInput.style.display = changingPassword ? "none" : "flex";
    currentPasswordInput.style.display = changingPassword ? "flex" : "none";
    nameField.required = registering;
    lastnameField.required = registering;
    emailField.required = !changingPassword;
    currentPasswordField.required = changingPassword;
    passwordField.minLength = registering || changingPassword ? 8 : 0;
    passwordField.maxLength = 128;
    passwordField.placeholder = changingPassword ? "Nueva contraseña" : "Contraseña";
    passwordField.autocomplete = registering || changingPassword ? "new-password" : "current-password";
    title.textContent = changingPassword ? "Cambiar contraseña" : registering ? "Registro" : "Login";
    signUp.classList.toggle("disable", !registering);
    signIn.classList.toggle("disable", registering);
    signUp.hidden = changingPassword;
    signIn.hidden = changingPassword;
    savePassword.hidden = !changingPassword;
    if (changePasswordLink) {
        changePasswordLink.hidden = changingPassword;
    }
    cancelChangePassword.hidden = !changingPassword;
    forgotPassword.hidden = mode !== "login";
    authMessage.textContent = "";
    authMessage.classList.remove("error");
}

function errorDeContrasena(password) {
    if (
        password.length < 8
        || password.length > 128
        || !/\p{Ll}/u.test(password)
        || !/\p{Lu}/u.test(password)
        || !/[^\p{L}\p{N}\s]/u.test(password)
    ) {
        return "La contraseña debe tener mínimo 8 caracteres, una minúscula, una mayúscula y un símbolo.";
    }
    return "";
}

document.querySelector(".btn-field").addEventListener("click", (event) => {
    const button = event.target.closest("button[type='submit']");
    if (button) {
        setMode(button.value);
    }
});

if (changePasswordLink) {
    changePasswordLink.addEventListener("click", () => setMode("change-password"));
}
cancelChangePassword.addEventListener("click", () => setMode("login"));

const requestedMode = new URLSearchParams(window.location.search).get("mode");
setMode(
    requestedMode === "login" || requestedMode === "change-password"
        ? requestedMode
        : "register",
);

authForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const mode = event.submitter ? event.submitter.value : activeMode;
    setMode(mode);

    if (!authForm.checkValidity()) {
        authForm.reportValidity();
        return;
    }

    if (mode === "register" || mode === "change-password") {
        const passwordError = errorDeContrasena(passwordField.value);
        if (passwordError) {
            authMessage.textContent = passwordError;
            authMessage.classList.add("error");
            return;
        }
    }

    let payload = {
        email: emailField.value.trim(),
        password: passwordField.value,
    };
    if (mode === "register") {
        payload.name = nameField.value.trim();
        payload.lastname = lastnameField.value.trim();
    } else if (mode === "change-password") {
        payload = {
            current_password: currentPasswordField.value,
            new_password: passwordField.value,
        };
    }

    const submitButtons = [signUp, signIn, savePassword];
    submitButtons.forEach((button) => {
        button.disabled = true;
    });
    authMessage.textContent = "Procesando...";

    try {
        const endpoint = mode === "change-password" ? "change-password" : mode;
        const response = await fetch(`${apiUrl}/${endpoint}`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        let result;
        try {
            result = await response.json();
        } catch {
            throw new Error("El servidor devolvió una respuesta inválida.");
        }

        if (!response.ok) {
            throw new Error(result.error || "No se pudo completar la operación.");
        }

       authMessage.textContent = result.mensaje;

        if (mode === "change-password") {
            currentPasswordField.value = "";
            passwordField.value = "";
        } else {
            const destino = mode === "login"
                && result.usuario
                && result.usuario.rol === "admin"
                ? "http://127.0.0.1:5000/admin"
                : "./index.html";

            window.setTimeout(() => {
                window.location.assign(destino);
            }, 700);
        }   
    } catch (error) {
        authMessage.textContent = error instanceof Error
            ? error.message
            : "No se pudo conectar con el servidor.";
        authMessage.classList.add("error");
    } finally {
        submitButtons.forEach((button) => {
            button.disabled = false;
        });
    }
});
