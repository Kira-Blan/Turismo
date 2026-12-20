const contactoForm = document.getElementById("contactForm");
const mensajeEstado = document.getElementById("mensajeEnviado");
const contactApiUrl = "http://127.0.0.1:5000/mensajes";

if (contactoForm && mensajeEstado) {
    contactoForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        mensajeEstado.hidden = true;
        mensajeEstado.classList.remove("error");

        const botonEnviar = contactoForm.querySelector('button[type="submit"]');
        const datos = new FormData(contactoForm);
        const nombre = [datos.get("nombre"), datos.get("apellido")]
            .filter((parte) => typeof parte === "string")
            .map((parte) => parte.trim())
            .filter(Boolean)
            .join(" ");
        datos.set("nombre", nombre);
        datos.delete("apellido");

        if (botonEnviar) {
            botonEnviar.disabled = true;
        }

        try {
            const response = await fetch(contactApiUrl, {
                method: "POST",
                body: datos,
            });

            let resultado;
            try {
                resultado = await response.json();
            } catch {
                throw new Error("El servidor devolvió una respuesta inválida.");
            }

            if (!response.ok) {
                throw new Error(
                    resultado.error
                    || resultado.mensaje
                    || "No se pudo enviar el mensaje.",
                );
            }

            contactoForm.reset();
            mensajeEstado.textContent = "Tu mensaje se envió correctamente.";
        } catch (error) {
            mensajeEstado.textContent = error instanceof Error
                ? error.message
                : "No se pudo conectar con el servidor.";
            mensajeEstado.classList.add("error");
        } finally {
            mensajeEstado.hidden = false;
            if (botonEnviar) {
                botonEnviar.disabled = false;
            }
        }
    });
}
