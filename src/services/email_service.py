import time

import requests
import sib_api_v3_sdk
from sib_api_v3_sdk.rest import ApiException
from flask import current_app
from src.services.logger import app_logger

URL_ESTADO = "https://api.brevo.com/v3/smtp/templates"
SEGUNDOS_CACHE_ESTADO = 600
_estado = {"valor": None, "vence": 0.0}


def olvidar_estado_del_correo():
    _estado.update(valor=None, vence=0.0)


def estado_del_correo():
    """True si Brevo acepta la clave, False si la rechaza o falta configurarla, None si no se pudo saber."""
    api_key = current_app.config.get('BREVO_API_KEY')
    if not api_key or not current_app.config.get('BREVO_DEFAULT_SENDER'):
        return False
    if time.monotonic() < _estado["vence"]:
        return _estado["valor"]
    try:
        codigo = requests.get(URL_ESTADO, params={"limit": 1}, headers={"api-key": api_key}, timeout=10).status_code
        valor = {200: True, 401: False}.get(codigo)
    except requests.RequestException:
        valor = None
    _estado.update(valor=valor, vence=time.monotonic() + SEGUNDOS_CACHE_ESTADO)
    return valor


def _enviar_correo(user_email, subject, titulo, cuerpo, aviso):
    """Envía un correo con el formato de Nimbus usando Brevo. Devuelve si Brevo lo aceptó."""
    api_key = current_app.config.get('BREVO_API_KEY')
    sender_email = current_app.config.get('BREVO_DEFAULT_SENDER')

    if not api_key or not sender_email:
        app_logger.error("BREVO_API_KEY o BREVO_DEFAULT_SENDER no están configurados.")
        return False

    configuration = sib_api_v3_sdk.Configuration()
    configuration.api_key['api-key'] = api_key
    api_instance = sib_api_v3_sdk.TransactionalEmailsApi(sib_api_v3_sdk.ApiClient(configuration))

    html_content = f"""
    <div style="font-family: Arial, sans-serif; line-height: 1.6; text-align: center; color: #333;">
        <div style="max-width: 600px; margin: 20px auto; border: 1px solid #ddd; border-radius: 10px; padding: 20px;">
            <h2 style="color: #0056b3;">{titulo}</h2>
            {cuerpo}
            <p>{aviso}</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
            <p style="font-size: 12px; color: #888;">Nimbus AI, prototipo de investigación</p>
        </div>
    </div>
    """

    send_smtp_email = sib_api_v3_sdk.SendSmtpEmail(
        to=[sib_api_v3_sdk.SendSmtpEmailTo(email=user_email)],
        html_content=html_content,
        sender=sib_api_v3_sdk.SendSmtpEmailSender(email=sender_email, name="Nimbus AI"),
        subject=subject
    )

    try:
        api_instance.send_transac_email(send_smtp_email)
        app_logger.info(f"Correo enviado a {user_email} a través de Brevo: {subject}")
        return True
    except ApiException as e:
        # El cuerpo del error de Brevo suele tener más detalles
        app_logger.error(f"Excepción de la API de Brevo al enviar correo a {user_email}: {e.body}")
        return False
    except Exception as e:
        app_logger.error(f"Excepción general al enviar correo con Brevo: {str(e)}")
        return False


def send_verification_email(user_email, verification_code):
    """Envía el código de 6 dígitos que activa la cuenta."""
    return _enviar_correo(
        user_email,
        "Tu código de verificación para Nimbus AI",
        "Verificación de Cuenta en Nimbus AI",
        f"""<p>¡Gracias por registrarte! Usá el siguiente código para activar tu cuenta:</p>
            <div style="background-color: #f2f2f2; border-radius: 5px; padding: 15px; margin: 20px 0;">
                <p style="font-size: 28px; font-weight: bold; letter-spacing: 5px; color: #0056b3; margin: 0;">
                    {verification_code}
                </p>
            </div>""",
        "Si no solicitaste este registro, podés ignorar este correo de forma segura.",
    )


def send_password_reset_email(user_email, enlace, minutos):
    """Envía el enlace para elegir otra contraseña."""
    return _enviar_correo(
        user_email,
        "Elegí otra contraseña para Nimbus AI",
        "Restablecer tu contraseña",
        f"""<p>Recibimos un pedido para cambiar la contraseña de tu cuenta. El enlace vence en {minutos} minutos y sirve una sola vez.</p>
            <p style="margin: 24px 0;">
                <a href="{enlace}" style="background-color: #0056b3; color: #fff; padding: 12px 24px; border-radius: 5px; text-decoration: none; font-weight: bold;">Elegir otra contraseña</a>
            </p>""",
        "Si no lo pediste, ignorá este correo: tu contraseña no cambia.",
    )
