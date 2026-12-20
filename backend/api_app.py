#--------------------------------------------------------------------
# Instalar con pip install Flask
from flask import Flask, jsonify, request, session

# Instalar con pip install flask-cors
from flask_cors import CORS


# Instalar con pip install mysql-connector-python
import mysql.connector
from werkzeug.security import check_password_hash, generate_password_hash

# No es necesario instalar, es parte del sistema standard de Python
import json
import os
import re
import secrets
import time, datetime
#--------------------------------------------------------------------
from pathlib import Path
from dotenv import load_dotenv
from google import genai
from google.genai import errors

load_dotenv(Path(__file__).with_name(".env"))
gemini = genai.Client()
modelo = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")
informacion_turistica_path = (
    Path(__file__).resolve().parent.parent
    / "frontend"
    / "Assets"
    / "data"
    / "informacion_turistica.json"
)

INSTRUCCIONES_ASISTENTE = """Eres el asistente virtual de Turismo.
Responde siempre en español, con un tono amable y claro.
Responde sobre las promociones, paquetes, los medios de pago y los horarios de atención
usando solamente los datos oficiales incluidos en el contexto de esta consulta.
No inventes precios, disponibilidad, vigencia, condiciones ni servicios.
Si falta un dato, dilo claramente y ofrece el enlace de WhatsApp para consultar
con un asesor. Si el usuario pide hablar con un asesor, indícale que use el enlace
de WhatsApp disponible en el chat; no afirmes que ya lo contactaste.
No solicites datos de tarjetas, claves ni información bancaria.
Para temas ajenos a Turismo, responde brevemente que solo puedes ayudar con
información turística y de atención de la agencia."""


app = Flask(__name__)

app.config.update(
    SECRET_KEY=os.getenv("FLASK_SECRET_KEY") or secrets.token_urlsafe(32),
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=os.getenv("SESSION_COOKIE_SECURE", "false").lower() == "true",
)
if not os.getenv("FLASK_SECRET_KEY"):
    app.logger.warning("FLASK_SECRET_KEY no está definida; las sesiones se invalidarán al reiniciar.")

frontend_origins = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        "http://127.0.0.1:8765,http://localhost:8765,"
        "http://127.0.0.1:5500,http://localhost:5500",
    ).split(",")
    if origin.strip()
]
cors = CORS(
    app,
    resources={r"/*": {"origins": frontend_origins}},
    supports_credentials=True,
)

DB_HOST = os.getenv("DB_HOST", "localhost")
DB_USER = os.getenv("DB_USER", "root")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")
DB_NAME = os.getenv("DB_NAME", "turismo")


def conectar_base_datos():
    return mysql.connector.connect(
        host=DB_HOST,
        user=DB_USER,
        password=DB_PASSWORD,
        database=DB_NAME,
    )


class Mensaje:
    #----------------------------------------------------------------
    # Constructor de la clase
    def __init__(self, host, user, password, database):
        # Primero, establecemos una conexión sin especificar la base de datos
        self.conn = mysql.connector.connect(
            host=host,
            user=user,
            password=password
        )
        self.cursor = self.conn.cursor()

        # Intentamos seleccionar la base de datos
        try:
            self.cursor.execute(f"USE {database}")
        except mysql.connector.Error as err:
            # Si la base de datos no existe, la creamos
            if err.errno == mysql.connector.errorcode.ER_BAD_DB_ERROR:
                self.cursor.execute(f"CREATE DATABASE {database}")
                self.conn.database = database
            else:
                raise err

        # Una vez que la base de datos está establecida, creamos la tabla si no existe
        self.cursor.execute('''CREATE TABLE IF NOT EXISTS contacto (
            id int(11) NOT NULL AUTO_INCREMENT,
            nombre varchar(30) NOT NULL,
            email varchar(60) NOT NULL,
            telefono varchar(15) NOT NULL,
            asunto varchar(60) NOT NULL,
            consulta varchar(500) NOT NULL,
            fecha_envio datetime NOT NULL,
            leido tinyint(1) NOT NULL,
            gestion varchar(500) DEFAULT NULL,
            fecha_gestion datetime DEFAULT NULL,
            PRIMARY KEY(`id`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_spanish_ci;
            ''')
        self.cursor.execute('''CREATE TABLE IF NOT EXISTS usuarios (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            nombre VARCHAR(100) NOT NULL,
            apellido VARCHAR(100) NOT NULL,
            email VARCHAR(254) NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY uq_usuarios_email (email)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
            ''')
        self.cursor.execute("SHOW COLUMNS FROM usuarios LIKE 'apellido'")
        if self.cursor.fetchone() is None:
            self.cursor.execute(
                "ALTER TABLE usuarios ADD COLUMN apellido VARCHAR(100) NOT NULL DEFAULT '' AFTER nombre"
            )
        self.cursor.execute('''CREATE TABLE IF NOT EXISTS historial_contrasenas (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            usuario_id BIGINT UNSIGNED NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            usada_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            KEY idx_historial_contrasenas_usuario (usuario_id),
            CONSTRAINT fk_historial_contrasenas_usuario
                FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
                ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
            ''')
        self.conn.commit()

        # Cerrar el cursor inicial y abrir uno nuevo con el parámetro dictionary=True
        self.cursor.close()
        self.cursor = self.conn.cursor(dictionary=True)
        
    #----------------------------------------------------------------
    def enviar_mensaje(self, nombre, email, telefono, asunto, consulta):
        sql = "INSERT INTO contacto(nombre, email, telefono, asunto, consulta, fecha_envio) VALUES (%s, %s, %s, %s, %s, %s)"
        fecha_envio = datetime.datetime.now()
        valores = (nombre, email, telefono, asunto, consulta, fecha_envio)
        self.cursor.execute(sql, valores)        
        self.conn.commit()
        return True

    #----------------------------------------------------------------
    def listar_mensajes(self):
        self.cursor.execute("SELECT * FROM contacto")
        mensajes = self.cursor.fetchall()
        return mensajes

    #----------------------------------------------------------------
    def responder_mensaje(self, id, gestion):
        fecha_gestion = datetime.datetime.now()
        sql = "UPDATE contacto SET leido = 1, gestion = %s, fecha_gestion = %s WHERE id = %s"
        valores = (gestion, fecha_gestion, id)
        self.cursor.execute(sql, valores)
        self.conn.commit()
        return self.cursor.rowcount > 0

    #----------------------------------------------------------------
    def eliminar_mensaje(self, id):
        # Eliminamos un producto de la tabla a partir de su código
        self.cursor.execute(f"DELETE FROM contacto WHERE id = {id}")
        self.conn.commit()
        return self.cursor.rowcount > 0

    #----------------------------------------------------------------
    def mostrar_mensaje(self, id):
         sql = f"SELECT id, nombre, email, telefono, asunto, consulta, fecha_envio, leido, gestion, fecha_gestion FROM contacto WHERE id = {id}"
         self.cursor.execute(sql)
         return self.cursor.fetchone()


# Creamos el objeto
mensaje = Mensaje(
    host=DB_HOST,
    user=DB_USER,
    password=DB_PASSWORD,
    database=DB_NAME,
)



#--------------------------------------------------------------------
@app.route("/mensajes", methods=["GET"])
def listar_mensajes():
    respuesta = mensaje.listar_mensajes()
    return jsonify(respuesta)


#--------------------------------------------------------------------
@app.route("/mensajes", methods=["POST"])
def agregar_mensaje():
    #Recojo los datos del form
    nombre = request.form['nombre']
    email = request.form['email']
    telefono = request.form['telefono']
    asunto = request.form['asunto']
    consulta = request.form['consulta']  

    if mensaje.enviar_mensaje(nombre, email, telefono, asunto, consulta):
        return jsonify({"mensaje": "Mensaje agregado"}), 201
    else:
        return jsonify({"mensaje": "No fue posible registrar el mensaje"}), 400

#--------------------------------------------------------------------
@app.route("/mensajes/<int:id>", methods=["PUT"])
def responder_mensaje(id):
    #Recojo los datos del form
    gestion = request.form.get("gestion")
    
    if mensaje.responder_mensaje(id, gestion):
        return jsonify({"mensaje": "Mensaje modificado"}), 200
    else:
        return jsonify({"mensaje": "Mensaje no encontrado"}), 403


def validar_contrasena(password):
    if not isinstance(password, str) or not 8 <= len(password) <= 128:
        return "La contraseña debe tener entre 8 y 128 caracteres."
    if not any(caracter.islower() for caracter in password):
        return "La contraseña debe incluir al menos una letra minúscula."
    if not any(caracter.isupper() for caracter in password):
        return "La contraseña debe incluir al menos una letra mayúscula."
    if not any(not caracter.isalnum() and not caracter.isspace() for caracter in password):
        return "La contraseña debe incluir al menos un carácter especial."
    return None


@app.post("/api/register")
def registrar_usuario():
    datos = request.get_json(silent=True)
    if not isinstance(datos, dict):
        return jsonify({"error": "Envía los datos del registro en formato JSON."}), 400

    nombre = datos.get("name")
    apellido = datos.get("lastname")
    email = datos.get("email")
    password = datos.get("password")

    if not isinstance(nombre, str) or not nombre.strip() or len(nombre.strip()) > 100:
        return jsonify({"error": "Ingresa un nombre de hasta 100 caracteres."}), 400
    if not isinstance(apellido, str) or not apellido.strip() or len(apellido.strip()) > 100:
        return jsonify({"error": "Ingresa un apellido de hasta 100 caracteres."}), 400
    if (
        not isinstance(email, str)
        or len(email.strip()) > 254
        or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email.strip())
    ):
        return jsonify({"error": "Ingresa un correo electrónico válido."}), 400
    error_contrasena = validar_contrasena(password)
    if error_contrasena:
        return jsonify({"error": error_contrasena}), 400

    nombre = nombre.strip()
    apellido = apellido.strip()
    email = email.strip().lower()
    password_hash = generate_password_hash(password)
    connection = None
    cursor = None

    try:
        connection = conectar_base_datos()
        cursor = connection.cursor()
        cursor.execute(
            "INSERT INTO usuarios (nombre, apellido, email, password_hash) VALUES (%s, %s, %s, %s)",
            (nombre, apellido, email, password_hash),
        )
        connection.commit()
        usuario_id = cursor.lastrowid
    except mysql.connector.IntegrityError as error:
        if error.errno == mysql.connector.errorcode.ER_DUP_ENTRY:
            return jsonify({"error": "Ya existe una cuenta con ese correo."}), 409
        app.logger.exception("No se pudo registrar el usuario")
        return jsonify({"error": "No se pudo completar el registro."}), 500
    except mysql.connector.Error:
        app.logger.exception("No se pudo registrar el usuario")
        return jsonify({"error": "No se pudo completar el registro."}), 500
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()

    session.clear()
    session["user_id"] = usuario_id
    session["user_name"] = f"{nombre} {apellido}"
    return jsonify({
        "mensaje": "Cuenta creada correctamente.",
        "usuario": {
            "id": usuario_id,
            "nombre": nombre,
            "apellido": apellido,
            "email": email,
        },
    }), 201


@app.post("/api/login")
def iniciar_sesion():
    datos = request.get_json(silent=True)
    if not isinstance(datos, dict):
        return jsonify({"error": "Envía el correo y la contraseña en formato JSON."}), 400

    email = datos.get("email")
    password = datos.get("password")
    if (
        not isinstance(email, str)
        or not email.strip()
        or not isinstance(password, str)
        or not password
    ):
        return jsonify({"error": "Ingresa el correo y la contraseña."}), 400

    connection = None
    cursor = None
    try:
        connection = conectar_base_datos()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "SELECT id, nombre, apellido, email, password_hash FROM usuarios WHERE email = %s",
            (email.strip().lower(),),
        )
        usuario = cursor.fetchone()
    except mysql.connector.Error:
        app.logger.exception("No se pudo iniciar sesión")
        return jsonify({"error": "No se pudo iniciar sesión en este momento."}), 500
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()

    if usuario is None or not check_password_hash(usuario["password_hash"], password):
        return jsonify({"error": "Correo o contraseña incorrectos."}), 401

    session.clear()
    session["user_id"] = usuario["id"]
    session["user_name"] = f"{usuario['nombre']} {usuario['apellido']}".strip()
    return jsonify({
        "mensaje": "Inicio de sesión correcto.",
        "usuario": {
            "id": usuario["id"],
            "nombre": usuario["nombre"],
            "apellido": usuario["apellido"],
            "email": usuario["email"],
        },
    }), 200


@app.post("/api/change-password")
def cambiar_contrasena():
    usuario_id = session.get("user_id")
    if not isinstance(usuario_id, int):
        return jsonify({"error": "Inicia sesión para cambiar la contraseña."}), 401

    datos = request.get_json(silent=True)
    if not isinstance(datos, dict):
        return jsonify({"error": "Envía la contraseña actual y la nueva en formato JSON."}), 400

    contrasena_actual = datos.get("current_password")
    contrasena_nueva = datos.get("new_password")
    if not isinstance(contrasena_actual, str) or not contrasena_actual:
        return jsonify({"error": "Ingresa tu contraseña actual."}), 400

    error_contrasena = validar_contrasena(contrasena_nueva)
    if error_contrasena:
        return jsonify({"error": error_contrasena}), 400

    connection = None
    cursor = None
    try:
        connection = conectar_base_datos()
        connection.start_transaction()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "SELECT password_hash FROM usuarios WHERE id = %s FOR UPDATE",
            (usuario_id,),
        )
        usuario = cursor.fetchone()
        if usuario is None:
            connection.rollback()
            session.clear()
            return jsonify({"error": "La sesión ya no es válida. Inicia sesión nuevamente."}), 401

        hash_actual = usuario["password_hash"]
        if not check_password_hash(hash_actual, contrasena_actual):
            connection.rollback()
            return jsonify({"error": "La contraseña actual es incorrecta."}), 401

        cursor.execute(
            "SELECT password_hash FROM historial_contrasenas WHERE usuario_id = %s",
            (usuario_id,),
        )
        hashes_anteriores = cursor.fetchall()
        hashes_contrasena = [hash_actual] + [
            fila["password_hash"] for fila in hashes_anteriores
        ]
        if any(
            check_password_hash(hash, contrasena_nueva)
            for hash in hashes_contrasena
        ):
            connection.rollback()
            return jsonify({"error": "No puedes reutilizar una contraseña anterior."}), 409

        nuevo_hash = generate_password_hash(contrasena_nueva)
        cursor.execute(
            "INSERT INTO historial_contrasenas (usuario_id, password_hash) VALUES (%s, %s)",
            (usuario_id, hash_actual),
        )
        cursor.execute(
            "UPDATE usuarios SET password_hash = %s WHERE id = %s",
            (nuevo_hash, usuario_id),
        )
        connection.commit()
    except mysql.connector.Error:
        app.logger.exception("No se pudo cambiar la contraseña")
        return jsonify({"error": "No se pudo cambiar la contraseña en este momento."}), 500
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()

    return jsonify({"mensaje": "La contraseña se cambió correctamente."}), 200


@app.post("/chat")
def chat():
    data = request.get_json(silent=True) or {}
    pregunta = data.get("message")

    if not isinstance(pregunta, str) or not pregunta.strip():
        return jsonify({"error": "Escribe una pregunta."}), 400

    if len(pregunta) > 2000:
        return jsonify({"error": "La pregunta es demasiado larga."}), 400

    try:
        with informacion_turistica_path.open(encoding="utf-8") as archivo:
            informacion_turistica = json.load(archivo)
    except (OSError, json.JSONDecodeError):
        app.logger.exception("No se pudo cargar la información turística")
        return jsonify({"error": "No se pudo cargar la información turística."}), 500

    contexto = json.dumps(informacion_turistica, ensure_ascii=False)

    try:
        respuesta = gemini.interactions.create(
            model=modelo,
            system_instruction=INSTRUCCIONES_ASISTENTE,
            input=(
                f"Información oficial de Turismo:\n{contexto}\n\n"
                f"Consulta del visitante:\n{pregunta.strip()}"
            )
        )
    except errors.APIError:
        app.logger.exception("Falló la consulta a Gemini")
        return jsonify({"error": "El asistente no pudo responder ahora."}), 502

    return jsonify({"reply": respuesta.output_text}), 200


# mensaje.enviar_mensaje("Tucho", "tucho@gmail.com", "123456789", "Ahora si", "Esta consulta es para ver la conexion a la base de datos")
# respuesta = mensaje.listar_mensajes()
# print(mensaje.responder_mensaje(1, "Ya le contesté"))
# print(mensaje.eliminar_mensaje(3))
# print(mensaje.mostrar_mensaje(2))


#--------------------------------------------------------------------
if __name__ == "__main__":
    app.run(debug=True)



