const assistantToggle = document.querySelector("#assistant-toggle");
const assistantPanel = document.querySelector("#assistant-panel");
const assistantClose = document.querySelector("#assistant-close");
const assistantInput = document.querySelector("#assistant-input");
const assistantForm = document.querySelector("#assistant-form");
const assistantMessages = document.querySelector("#assistant-messages");

if (assistantToggle && assistantPanel) {
    const setAssistantOpen = (isOpen) => {
        assistantPanel.hidden = !isOpen;
        assistantToggle.setAttribute("aria-expanded", String(isOpen));

        if (isOpen && assistantInput) {
            assistantInput.focus();
        }

        if (!isOpen) {
            assistantToggle.focus();
        }
    };

    assistantToggle.addEventListener("click", () => {
        setAssistantOpen(assistantPanel.hidden);
    });

    if (assistantClose) {
        assistantClose.addEventListener("click", () => setAssistantOpen(false));
    }

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !assistantPanel.hidden) {
            setAssistantOpen(false);
        }
    });
}

if (assistantForm && assistantInput && assistantMessages) {
    const sendButton = assistantForm.querySelector('button[type="submit"]');

    const addMessage = (text, sender) => {
        const message = document.createElement("p");
        message.className = sender === "user"
            ? "assistant-message assistant-message--user"
            : "assistant-message";
        message.textContent = text;
        assistantMessages.append(message);
        assistantMessages.scrollTop = assistantMessages.scrollHeight;
        return message;
    };

    assistantForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const question = assistantInput.value.trim();

        if (!question) {
            assistantInput.focus();
            return;
        }

        addMessage(question, "user");
        assistantInput.value = "";

        if (sendButton) {
            sendButton.disabled = true;
        }

        const loadingMessage = addMessage("Buscando información...", "assistant");
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 35000);

        try {
            const response = await fetch("http://127.0.0.1:5000/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message: question }),
                signal: controller.signal
            });
            const result = await response.json();

            loadingMessage.remove();

            if (!response.ok) {
                addMessage(
                    typeof result.error === "string"
                        ? result.error
                        : "No se pudo obtener una respuesta.",
                    "assistant"
                );
                return;
            }

            if (typeof result.reply !== "string" || !result.reply.trim()) {
                throw new Error("La respuesta del asistente llegó vacía.");
            }

            addMessage(result.reply, "assistant");
        } catch (error) {
            console.error("No se pudo completar la consulta al asistente.", error);
            loadingMessage.remove();
            addMessage(error && error.name === "AbortError"
                ? "La consulta está tardando más de lo esperado. Inténtalo nuevamente en unos momentos."
                : "No pude conectarme con el asistente. Verifica que el servidor esté activo e inténtalo nuevamente.",
                "assistant");
        } finally {
            window.clearTimeout(timeoutId);
            if (sendButton) {
                sendButton.disabled = false;
            }
            assistantInput.focus();
        }
    });
}
