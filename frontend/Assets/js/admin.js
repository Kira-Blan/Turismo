const adminApiUrl = "http://127.0.0.1:5000/api";
const usuarioAdmin = document.getElementById("admin-usuario");
const botonCerrarSesion = document.querySelector(".cerrar-sesion");

if (usuarioAdmin) {
  fetch(`${adminApiUrl}/me`, { credentials: "include" })
    .then(response => {
      if (!response.ok) {
        throw new Error("No se pudo consultar la sesión.");
      }
      return response.json();
    })
    .then(({ usuario }) => {
      if (!usuario) {
        window.location.assign("/login?mode=login");
        return;
      }
      usuarioAdmin.textContent = `Hola, ${usuario.nombre}!`;
    })
    .catch(error => {
      usuarioAdmin.textContent = "No se pudo cargar el usuario.";
      console.error(error);
    });
}

if (botonCerrarSesion) {
  botonCerrarSesion.addEventListener("click", async () => {
    botonCerrarSesion.disabled = true;

    try {
      const response = await fetch(`${adminApiUrl}/logout`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("No se pudo cerrar la sesión.");
      }
      window.location.assign("/login?mode=login");
    } catch (error) {
      console.error(error);
      botonCerrarSesion.disabled = false;
    }
  });
}

document.getElementById('btnTraerMensajes').addEventListener('click', () => {
    fetch("http://127.0.0.1:5000/api/admin/mensajes", {
      credentials: "include",
    })
      .then(response => response.json())
      .then(datos => {
        console.log("datos", datos)
        const tablaBody = document.querySelector('#tablaMensajes tbody');
        tablaBody.innerHTML = ''; // Limpiar tabla antes de agregar nuevos datos

        // Iterar sobre los datos y agregar filas a la tabla
        datos.forEach(dato => {
          const fila = document.createElement('tr');
          fila.innerHTML = `
            <td>${dato.id}</td>
            <td>${dato.nombre}</td>
            <td>${dato.email}</td>
            <td>${dato.asunto}</td>
            <td>${dato.fecha_envio}</td>
            <td>${dato.consulta}</td>
            <td>${dato.leido}</td>
          `;
          tablaBody.appendChild(fila);
        });
      })
      .catch(error => {
        console.error('Error al obtener los datos:', error);
    });
});

document.getElementById('formularioContacto').addEventListener('submit', function(event) {
    event.preventDefault(); // Evitar el envío del formulario por defecto
    
    // Obtener los valores de los campos
    const id = document.getElementById('idInput').value;
    const gestion = document.getElementById('detalleInput').value;

    const formData = new FormData();
    formData.append('gestion', gestion); // Agregar el detalle a los datos del formulario

    fetch(`http://127.0.0.1:5000/api/admin/mensajes/${id}`, {
      method: 'PUT',
      body: formData,
      credentials: "include"
    })
    .then(response => response.json())
    .then(data => {
      console.log('Respuesta del servidor:', data);
      // Aquí podrías mostrar una confirmación al usuario o hacer algo con la respuesta del servidor
    })
    .catch(error => {
      console.error('Error al enviar los datos:', error);
    });
});
