import threading
from datetime import timedelta

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import create_access_token, get_jwt_identity, jwt_required
from itsdangerous import BadSignature, URLSafeTimedSerializer

from src.database import db
from src.models.user import User
from src.services.email_service import send_password_reset_email
from src.services.intentos import olvidar_intentos, registrar_intento
from src.services.logger import app_logger

cuentas_api = Blueprint("cuentas_api", __name__)

MINUTOS_ENLACE = 30
LARGO_MINIMO = 8
MSG_DEMASIADOS = "Hubo demasiados intentos. Esperá 15 minutos y probá de nuevo."
MSG_CORTA = f"La contraseña tiene que tener al menos {LARGO_MINIMO} caracteres."


def contrasena_valida(password):
    return isinstance(password, str) and len(password) >= LARGO_MINIMO


def crear_sesion(user):
    """Token de acceso. El nombre y el rol van adentro para que la web los muestre sin otra consulta."""
    datos = {"role": user.rol_efectivo, "id": user.id, "name": user.name, "huella": user.huella_contrasena}
    if user.solicitud_pendiente:
        datos["requested_role"] = user.role
    duracion = "JWT_ACCESS_TOKEN_EXPIRES" if user.role in ("admin", "superadmin") else "SESION_CUENTA_COMUN_SEGUNDOS"
    return create_access_token(identity=user.email, additional_claims=datos,
                               expires_delta=timedelta(seconds=current_app.config[duracion]))


def _firmador():
    return URLSafeTimedSerializer(current_app.config["SECRET_KEY"], salt="restablecer-contrasena")


def crear_enlace(user):
    # El token va después de "#": el navegador no lo manda a ningún servidor
    token = _firmador().dumps([user.id, user.huella_contrasena])
    return f"{current_app.config['FRONTEND_URL']}/restablecer#{token}"


def _enviar(app, email, enlace):
    with app.app_context():
        send_password_reset_email(email, enlace, MINUTOS_ENLACE)


@cuentas_api.route("/api/auth/forgot-password", methods=["POST"])
def forgot_password():
    email = (request.get_json(silent=True) or {}).get("email")
    if not email or not isinstance(email, str):
        return jsonify({"msg": "Escribí tu email."}), 400
    if not registrar_intento("correo", email):
        return jsonify({"msg": MSG_DEMASIADOS}), 429
    user = User.query.filter_by(email=email.strip()).first()
    if user and not user.is_suspended:
        # En segundo plano: si se esperara el envío, la demora delataría qué correos tienen cuenta
        threading.Thread(
            target=_enviar, args=(current_app._get_current_object(), user.email, crear_enlace(user)), daemon=True
        ).start()
    return jsonify({"msg": "Si hay una cuenta con ese email, te enviamos un enlace para elegir otra contraseña."}), 200


@cuentas_api.route("/api/auth/reset-password", methods=["POST"])
def reset_password():
    datos = request.get_json(silent=True) or {}
    if not contrasena_valida(datos.get("password")):
        return jsonify({"msg": MSG_CORTA}), 400
    try:
        user_id, huella = _firmador().loads(str(datos.get("token") or ""), max_age=MINUTOS_ENLACE * 60)
        user = db.session.get(User, user_id)
    except (BadSignature, TypeError, ValueError):
        user, huella = None, None
    # La huella cambia con la contraseña, así que cada enlace sirve una sola vez
    if user is None or user.is_suspended or user.huella_contrasena != huella:
        return jsonify({"msg": "El enlace no es válido o venció. Pedí uno nuevo."}), 400
    user.set_password(datos["password"])
    user.is_verified = True  # Abrir el enlace demuestra que el correo es suyo
    user.verification_code = None
    db.session.commit()
    olvidar_intentos("login", user.email)
    app_logger.info(f"Contraseña restablecida para la cuenta {user.id}.")
    return jsonify({"msg": "Listo, ya podés entrar con tu contraseña nueva."}), 200


# --- Mi cuenta ---

def _cuenta_actual():
    return User.query.filter_by(email=get_jwt_identity()).first()


def _error_de_contrasena(user, password):
    """None si la contraseña es correcta; si no, la respuesta de error. No usa 401: la sesión sigue siendo válida."""
    if not registrar_intento("login", user.email):
        return jsonify({"msg": MSG_DEMASIADOS}), 429
    if not isinstance(password, str) or not user.check_password(password):
        return jsonify({"msg": "La contraseña actual no es correcta."}), 400
    olvidar_intentos("login", user.email)
    return None


@cuentas_api.route("/api/cuenta", methods=["GET"])
@jwt_required()
def ver_cuenta():
    user = _cuenta_actual()
    profesionales = ("institution", "employee_id", "institutional_email", "license_number", "workplace",
                     "linkedin_profile", "organization", "github_profile", "interest_description")
    return jsonify({
        "name": user.name, "email": user.email, "role": user.role,
        "role_pending": user.solicitud_pendiente,
        "created_at": user.created_at.date().isoformat() if user.created_at else None,
        "professional": {c: getattr(user, c) for c in profesionales if getattr(user, c)},
    })


@cuentas_api.route("/api/cuenta", methods=["PUT"])
@jwt_required()
def editar_cuenta():
    nombre = (request.get_json(silent=True) or {}).get("name")
    nombre = nombre.strip() if isinstance(nombre, str) else ""
    if not 1 <= len(nombre) <= 100:
        return jsonify({"msg": "Escribí un nombre de hasta 100 caracteres."}), 400
    user = _cuenta_actual()
    user.name = nombre
    db.session.commit()
    return jsonify({"msg": "Guardamos tu nombre.", "access_token": crear_sesion(user)})


@cuentas_api.route("/api/cuenta/contrasena", methods=["POST"])
@jwt_required()
def cambiar_contrasena():
    datos = request.get_json(silent=True) or {}
    if not contrasena_valida(datos.get("new_password")):
        return jsonify({"msg": MSG_CORTA}), 400
    user = _cuenta_actual()
    error = _error_de_contrasena(user, datos.get("password"))
    if error:
        return error
    user.set_password(datos["new_password"])
    db.session.commit()
    app_logger.info(f"Contraseña cambiada en la cuenta {user.id}.")
    # Las demás sesiones se cortan; esta sigue con un token nuevo
    return jsonify({"msg": "Tu contraseña cambió. Cerramos las sesiones de los otros dispositivos.",
                    "access_token": crear_sesion(user)})


@cuentas_api.route("/api/cuenta", methods=["DELETE"])
@jwt_required()
def borrar_cuenta():
    user = _cuenta_actual()
    if user.role == "superadmin":
        return jsonify({"msg": "La cuenta de superadministrador no se puede borrar desde acá."}), 403
    error = _error_de_contrasena(user, (request.get_json(silent=True) or {}).get("password"))
    if error:
        return error
    numero = user.id
    db.session.delete(user)
    db.session.commit()
    app_logger.info(f"La cuenta {numero} se borró a pedido de su titular.")
    return jsonify({"msg": "Borramos tu cuenta y sus datos."})
