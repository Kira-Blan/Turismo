const apiUrl = "http://127.0.0.1:5000/api";
const botonRegistro = document.querySelector(".registro");
const botonCerrarSesion = document.querySelector(".cerrar-sesion");

if (botonRegistro && botonCerrarSesion) {
    fetch(`${apiUrl}/me`, { credentials: "include" })
        .then((response) => {
            if (!response.ok) {
                throw new Error("No se pudo consultar la sesión.");
            }
            return response.json();
        })
        .then(({ usuario }) => {
            if (usuario && usuario.nombre) {
                botonRegistro.textContent = `Hola ${usuario.nombre}!`;
                botonRegistro.classList.add("autenticado");
                botonCerrarSesion.hidden = false;
            }
        })
        .catch((error) => console.error(error));

    botonCerrarSesion.addEventListener("click", async () => {
        botonCerrarSesion.disabled = true;

        try {
            const response = await fetch(`${apiUrl}/logout`, {
                method: "POST",
                credentials: "include",
            });
            if (!response.ok) {
                throw new Error("No se pudo cerrar la sesión.");
            }
            window.location.reload();
        } catch (error) {
            console.error(error);
            botonCerrarSesion.disabled = false;
        }
    });
}