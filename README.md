# Turismo

![Logo de Turismo](/frontend/Assets/imagenes/Turismo_logo.png)

Aplicación web full-stack para una agencia de viajes enfocada en destinos turísticos de Argentina. Permite explorar destinos y circuitos, consultar paquetes turísticos, enviar consultas mediante un formulario de contacto, gestionar usuarios con autenticación y roles, administrar mensajes desde un panel protegido y chatear con un asistente virtual impulsado por **Google Gemini**.

## Objetivo del proyecto

Brindar a los viajeros una plataforma web integral para descubrir experiencias turísticas nacionales (norte argentino, sur/, litoral y costa atlántica), consultar información oficial sobre paquetes, medios de pago y horarios de atención, y comunicarse con la agencia. A su vez, ofrece a los administradores un panel para visualizar y gestionar las consultas recibidas.

## Funcionalidades principales

- **Sitio web informativo y de destinos (`index.html`, `quienes-somos.html`)**: video banner, tarjetas de destinos por región, información institucional y acceso a redes sociales.
- **Paquetes turísticos dinámicos (`paquetes.js`)**: carga los paquetes desde [`frontend/Assets/data/informacion_turistica.json`](./frontend/Assets/data/informacion_turistica.json) (destino, estadía, traslado, pensión, precio y moneda).
- **Circuitos turísticos (`circuitos.html`)**: itinerarios destacados (Valles y Quebradas, Patagonia Austral, Costa Atlántica) con videos embebidos de YouTube.
- **Formulario de contacto (`contactanos.html`, `formulario.js`)**: envía consultas al backend Flask (`POST /mensajes`) para almacenarlas en MariaDB.
- **Autenticación y gestión de cuenta (`login.html`, `login.js`, `sesion.js`)**:
  - Registro e inicio de sesión con contraseñas hasheadas (`Werkzeug`).
  - Sesiones mediante cookies (`HttpOnly`, `SameSite=Lax`).
  - Roles `cliente` y `admin`.
  - Cambio de contraseña validando requisitos de seguridad y evitando reutilizar contraseñas anteriores (tabla `historial_contrasenas`).
- **Panel de administración (`admin.html`, `admin.js`)**: protegido por sesión y rol `admin` mediante un `Blueprint` (`/api/admin`), permite listar las consultas recibidas y registrar el detalle de gestión/respuesta.
- **Asistente virtual con IA (`asistente.js`, `POST /chat`)**: widget de chat integrado en las páginas principales que consulta a **Google Gemini** (`google-genai`) utilizando exclusivamente la información oficial cargada desde `informacion_turistica.json`, con derivación a WhatsApp cuando falta algún dato o se solicita un asesor.

## Tecnologías, lenguajes, frameworks y librerías

### Frontend
- **Lenguajes**: HTML5, CSS3, JavaScript (ES6+, Fetch API).
- **Frameworks y librerías CSS/UI**:
  - [Bootstrap 5.3.2](https://getbootstrap.com/) (CDN en `index.html`).
  - [Bootstrap 4.5.2](https://getbootstrap.com/) (CDN en `admin.html`).
- **Iconografía y tipografías**:
  - [Font Awesome](https://fontawesome.com/) (kit y CDN 6.4.0 en `login.html`).
  - [Google Fonts](https://fonts.google.com/) (`Montserrat`, `Freeman`).
- **Integraciones en cliente**:
  - Videos embebidos de YouTube (`circuitos.html`).

### Backend
- **Lenguaje**: Python.
- **Framework principal**: [Flask 3.1.3](https://flask.palletsprojects.com/) (`backend/api_app.py`).
- **Base de datos**: MariaDB (compatible con MySQL).
- **Librerías principales** (ver [`backend/requirements.txt`](./backend/requirements.txt)):
  - `flask-cors==6.0.5`: configuración de CORS con credenciales entre frontend y backend.
  - `mysql-connector-python==26.10.0`: conexión y operaciones sobre MariaDB/MySQL en `api_app.py`.
  - `Werkzeug==3.1.9`: hashing y verificación segura de contraseñas (`generate_password_hash`, `check_password_hash`).
  - `python-dotenv==1.2.4`: carga de variables de entorno desde `backend/.env`.
  - `google-genai==3.12.0`: cliente oficial de la API de Google Gemini para el asistente virtual.
  - `Jinja2==3.1.6`: renderizado de plantillas HTML (`login.html`, `admin.html`).

## Estructura del proyecto

```text
Turismo/
├── .gitignore
├── Turismo_logo-Photoroom.png
├── backend/
│   ├── .env                  # Variables de entorno (no versionado)
│   ├── api_app.py            # Servidor Flask principal (API, sesiones, admin, chat Gemini)
│   └── requirements.txt      # Dependencias de Python
└── frontend/
    ├── index.html            # Página principal
    ├── quienes-somos.html    # Información de la agencia
    ├── circuitos.html        # Circuitos turísticos con videos
    ├── contactanos.html      # Formulario de contacto
    ├── login.html            # Registro, login y cambio de contraseña
    ├── admin.html            # Panel de administración de mensajes
    └── Assets/
        ├── css/              # style.css, circuitos.css, contacto.css, login.css, admin.css
        ├── data/
        │   └── informacion_turistica.json  # Fuente de datos de paquetes y contexto del asistente
        ├── imagenes/         # Recursos gráficos del sitio
        ├── js/               # admin.js, asistente.js, formulario.js, login.js, paquetes.js, sesion.js
        └── videos/           # Video principal del banner
```

## Requisitos previos

- **Python 3.10+** (con `pip` y entorno virtual `venv`).
- **MariaDB** en ejecución (por ejemplo, MariaDB Server o XAMPP; también compatible con MySQL).
- **API Key de Google Gemini** (para habilitar el asistente virtual en `/chat`).

## Configuración de variables de entorno

Crea un archivo `.env` dentro de `backend/` (ignorado por Git según `.gitignore`) con las siguientes variables:

```env
# Flask y sesiones
FLASK_SECRET_KEY=una_clave_secreta_segura
SESSION_COOKIE_SECURE=false
FRONTEND_ORIGINS=http://127.0.0.1:8765,http://localhost:8765,http://127.0.0.1:5500,http://localhost:5500

# Base de datos MariaDB
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=turismo

# Google Gemini (Asistente virtual)
GEMINI_API_KEY=tu_api_key_de_gemini
GEMINI_MODEL=gemini-3.8-flash
```

> **Nota**: Si `DB_NAME` no existe, `backend/api_app.py` la crea automáticamente junto con las tablas necesarias al iniciar el servidor.

## Instalación y ejecución local

1. **Clonar el repositorio** (si aún no lo tienes localmente) y ubicarse en la raíz del proyecto.

2. **Crear y activar el entorno virtual**:

   En Windows (PowerShell):
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```

3. **Instalar las dependencias del backend**:
   ```powershell
   pip install -r backend/requirements.txt
   ```

4. **Asegurar que MariaDB esté iniciado** y que `backend/.env` esté configurado.

5. **Ejecutar el servidor backend**:
   ```powershell
   python backend/api_app.py
   ```
   Por defecto el backend escucha en `http://127.0.0.1:5000`.

6. **Abrir el frontend**:
   - Sirve la carpeta `frontend/` con un servidor local (por ejemplo, **Live Server** de VS Code en `http://127.0.0.1:5500/frontend/index.html` o `python -m http.server 8765` dentro de `frontend/`).
   - Las rutas `/login` y `/admin` también son renderizadas directamente por Flask en `http://127.0.0.1:5000/login` y `http://127.0.0.1:5000/admin`.

## Base de datos

Al iniciarse `backend/api_app.py`, se crean automáticamente las siguientes tablas en MariaDB si no existen:

| Tabla | Descripción |
| --- | --- |
| `contacto` | Almacena las consultas enviadas desde el formulario (`nombre`, `email`, `telefono`, `asunto`, `consulta`, `fecha_envio`, `leido`, `gestion`, `fecha_gestion`). |
| `usuarios` | Almacena los usuarios registrados (`nombre`, `apellido`, `email` único, `password_hash`, `rol`: `cliente` / `admin`, `creado_en`). |
| `historial_contrasenas` | Guarda hashes de contraseñas anteriores por usuario (`usuario_id` FK a `usuarios.id`, `password_hash`, `usada_en`) para evitar reutilizarlas. |

## Endpoints principales de la API

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| `GET` | `/login` | Público | Renderiza la vista `login.html`. |
| `GET` | `/admin` | Admin | Renderiza el panel `admin.html` (redirige a `/login?mode=login` si no hay sesión). |
| `POST` | `/mensajes` | Público | Registra una nueva consulta desde el formulario de contacto (`form-data`). |
| `POST` | `/api/register` | Público | Registra un nuevo usuario (`cliente`) e inicia sesión. |
| `POST` | `/api/login` | Público | Inicia sesión con correo y contraseña. |
| `POST` | `/api/logout` | Autenticado | Cierra la sesión actual. |
| `GET` | `/api/me` | Público | Devuelve el nombre del usuario en sesión o `null`. |
| `POST` | `/api/change-password` | Autenticado | Cambia la contraseña validando la actual y el historial. |
| `GET` | `/api/admin/mensajes` | Admin | Lista todos los mensajes de la tabla `contacto`. |
| `PUT` | `/api/admin/mensajes/<id>` | Admin | Actualiza el campo `gestion`, `fecha_gestion` y marca el mensaje como leído (`form-data`). |
| `POST` | `/chat` | Público | Envía una consulta al asistente virtual (Gemini) con el contexto de `informacion_turistica.json`. |

## Origen

Proyecto originalmente iniciado por el **Grupo 13 de Codo a Codo**.
