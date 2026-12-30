import threading

from flask import Blueprint, current_app, jsonify, request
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
