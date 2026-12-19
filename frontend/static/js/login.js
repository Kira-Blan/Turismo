const authForm = document.getElementById("authForm");
const signUp = document.getElementById("signUp");
const signIn = document.getElementById("signIn");
const nameInput = document.getElementById("nameInput");
const nameField = document.getElementById("name");
const emailField = document.getElementById("email");
const passwordField = document.getElementById("password");
const title = document.getElementById("title");
const authMessage = document.getElementById("authMessage");
const apiUrl = "http://127.0.0.1:5000/api";
let activeMode = "register";

function setMode(mode) {
    activeMode = mode;
    const registering = mode === "register";

    nameInput.style.display = registering ? "flex" : "none";
    nameField.required = registering;
    passwordField.minLength = registering ? 8 : 0;
    passwordField.autocomplete = registering ? "new-password" : "current-password";
    title.textContent = registering ? "Registro" : "Login";
    signUp.classList.toggle("disable", !registering);
    signIn.classList.toggle("disable", registering);
    authMessage.textContent = "";
    authMessage.classList.remove("error");
}

document.querySelector(".btn-field").addEventListener("click", (event) => {
    const button = event.target.closest("button[type='submit']");
    if (button) {
        setMode(button.value);
    }
});

const requestedMode = new URLSearchParams(window.location.search).get("mode");
setMode(requestedMode === "login" ? "login" : "register");

authForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const mode = event.submitter ? event.submitter.value : activeMode;
    setMode(mode);

    if (!authForm.checkValidity()) {
        authForm.reportValidity();
        return;
    }

    const payload = {
        email: emailField.value.trim(),
        password: passwordField.value,
    };
    if (mode === "register") {
        payload.name = nameField.value.trim();
    }

    const submitButtons = [signUp, signIn];
    submitButtons.forEach((button) => {
        button.disabled = true;
    });
    authMessage.textContent = "Procesando...";

    try {
        const response = await fetch(`${apiUrl}/${mode}`, {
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
        window.setTimeout(() => {
            window.location.assign("../index.html");
        }, 700);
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
