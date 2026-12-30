
from src.database import db
from src.models.user import User
from src.services.logger import app_logger
from flask_jwt_extended import get_jwt_identity

def get_all_users_service():
    """Obtiene todos los usuarios de la base de datos."""
    try:
        app_logger.info("Servicio de obtención de todos los usuarios invocado.")
        users = User.query.all()
        users_data = [
            {
                'id': user.id,
                'name': user.name,
                'email': user.email,
                'role': user.role,
                'is_verified': user.is_verified,
                'is_suspended': user.is_suspended,
                'role_status': user.role_status,  # Añadir el nuevo campo
                'institution': user.institution,
                'employee_id': user.employee_id,
                'institutional_email': user.institutional_email,
                'license_number': user.license_number,
                'workplace': user.workplace,
                'linkedin_profile': user.linkedin_profile,
                'organization': user.organization,
                'github_profile': user.github_profile,
                'interest_description': user.interest_description
            } for user in users
        ]
        app_logger.info(f"{len(users_data)} usuarios recuperados exitosamente.")
        return {"success": True, "users": users_data}
    except Exception as e:
        app_logger.error(f"Error en get_all_users_service: {str(e)}")
        return {"success": False, "error": str(e)}

def approve_user_service(user_id):
    """Aprueba el rol profesional de un usuario estableciendo role_status a 'approved'."""
    try:
        current_admin_email = get_jwt_identity()
        admin_user = User.query.filter_by(email=current_admin_email).first()
        if admin_user and admin_user.id == user_id:
            return {"success": False, "error": "Un administrador no puede aprobarse a sí mismo."}

        user_to_approve = User.query.get(user_id)
        if not user_to_approve:
            app_logger.warning(f"Intento de aprobar rol a usuario no encontrado con id: {user_id}")
            return {"success": False, "error": "Usuario no encontrado"}

        if user_to_approve.role in ['admin', 'superadmin'] and admin_user.role != 'superadmin':
            app_logger.warning(f"El admin '{admin_user.email}' intentó aprobar al admin '{user_to_approve.email}' sin ser superadmin.")
            return {"success": False, "error": "Los administradores no pueden modificar a otros administradores."}

        app_logger.info(f"Servicio de aprobación de rol invocado para user_id: {user_id}")
        user_to_approve.role_status = 'approved'
        db.session.commit()
        
        app_logger.info(f"El rol profesional del usuario {user_to_approve.email} (ID: {user_id}) ha sido aprobado.")
        return {"success": True, "msg": f"El rol de {user_to_approve.email} ha sido aprobado."}
    except Exception as e:
        app_logger.error(f"Error en approve_user_service para user_id {user_id}: {str(e)}")
        db.session.rollback()
        return {"success": False, "error": str(e)}

def reject_user_service(user_id):
    """Rechaza la solicitud de un rol profesional, degradando al usuario a rol 'user' y marcando el estado como 'rejected'."""
    try:
        current_admin_email = get_jwt_identity()
        admin_user = User.query.filter_by(email=current_admin_email).first()
        if admin_user and admin_user.id == user_id:
            return {"success": False, "error": "Un administrador no puede rechazarse a sí mismo."}

        user_to_reject = User.query.get(user_id)
        if not user_to_reject:
            app_logger.warning(f"Intento de rechazar rol a usuario no encontrado con id: {user_id}")
            return {"success": False, "error": "Usuario no encontrado"}

        if user_to_reject.role in ['admin', 'superadmin'] and admin_user.role != 'superadmin':
            app_logger.warning(f"El admin '{admin_user.email}' intentó rechazar al admin '{user_to_reject.email}' sin ser superadmin.")
            return {"success": False, "error": "Los administradores no pueden modificar a otros administradores."}

        app_logger.info(f"Servicio de rechazo de rol invocado para user_id: {user_id}")
        email = user_to_reject.email
        user_to_reject.role = 'user'
        user_to_reject.role_status = 'rejected'
        db.session.commit()
        
        app_logger.info(f"Usuario {email} (ID: {user_id}) ha sido degradado a rol 'user' y su solicitud rechazada.")
        return {"success": True, "msg": f"La solicitud del usuario {email} ha sido rechazada y su rol ha sido establecido como 'user'."}
    except Exception as e:
        app_logger.error(f"Error en reject_user_service para user_id {user_id}: {str(e)}")
        db.session.rollback()
        return {"success": False, "error": str(e)}

def change_user_role_service(user_id, new_role):
    """Cambia el rol de un usuario."""
    try:
        current_admin_email = get_jwt_identity()
        admin_user = User.query.filter_by(email=current_admin_email).first()
        if admin_user and admin_user.id == user_id:
            return {"success": False, "error": "Un administrador no puede cambiar su propio rol."}

        app_logger.info(f"Servicio de cambio de rol invocado para user_id: {user_id} a nuevo rol: {new_role}")
        user_to_modify = User.query.get(user_id)
        if not user_to_modify:
            app_logger.warning(f"Intento de cambiar rol a usuario no encontrado con id: {user_id}")
            return {"success": False, "error": "Usuario no encontrado"}

        if user_to_modify.role in ['admin', 'superadmin'] and admin_user.role != 'superadmin':
            app_logger.warning(f"El admin '{admin_user.email}' intentó modificar al admin '{user_to_modify.email}' sin ser superadmin.")
            return {"success": False, "error": "Los administradores no pueden modificar a otros administradores."}

        allowed_roles = ['user', 'admin', 'defensa_civil', 'meteorologo', 'cientifico_datos']
        if new_role not in allowed_roles:
            app_logger.warning(f"Intento de asignar un rol no válido '{new_role}' al usuario {user_to_modify.email}")
            return {"success": False, "error": "Rol no válido"}

        if new_role == 'admin' and admin_user.role != 'superadmin':
            app_logger.warning(f"El admin '{admin_user.email}' intentó nombrar a otro administrador sin ser superadmin.")
            return {"success": False, "error": "Solo un superadministrador puede nombrar administradores."}

        user_to_modify.role = new_role
        # El rol lo asigna un administrador: no necesita otra aprobación
        user_to_modify.role_status = 'approved'
        db.session.commit()
        
        app_logger.info(f"El rol del usuario {user_to_modify.email} (ID: {user_id}) ha sido cambiado a '{new_role}'.")
        return {"success": True, "msg": f"Cambió el tipo de cuenta de {user_to_modify.email}."}
    except Exception as e:
        app_logger.error(f"Error en change_user_role_service para user_id {user_id}: {str(e)}")
        db.session.rollback()
        return {"success": False, "error": str(e)}

def suspend_user_service(user_id):
    """Suspende a un usuario estableciendo is_suspended a True."""
    try:
        current_admin_email = get_jwt_identity()
        admin_user = User.query.filter_by(email=current_admin_email).first()
        if admin_user and admin_user.id == user_id:
            return {"success": False, "error": "Un administrador no puede suspenderse a sí mismo."}

        user_to_suspend = User.query.get(user_id)
        if not user_to_suspend:
            app_logger.warning(f"Intento de suspender usuario no encontrado con id: {user_id}")
            return {"success": False, "error": "Usuario no encontrado"}

        if user_to_suspend.role in ['admin', 'superadmin'] and admin_user.role != 'superadmin':
            app_logger.warning(f"El admin '{admin_user.email}' intentó suspender al admin '{user_to_suspend.email}' sin ser superadmin.")
            return {"success": False, "error": "Los administradores no pueden suspender a otros administradores."}

        app_logger.info(f"Servicio de suspensión de usuario invocado para user_id: {user_id}")
        user_to_suspend.is_suspended = True
        db.session.commit()
        
        app_logger.info(f"Usuario {user_to_suspend.email} (ID: {user_id}) ha sido suspendido exitosamente.")
        return {"success": True, "msg": f"Usuario {user_to_suspend.email} ha sido suspendido."}
    except Exception as e:
        app_logger.error(f"Error en suspend_user_service para user_id {user_id}: {str(e)}")
        db.session.rollback()
        return {"success": False, "error": str(e)}

def unban_user_service(user_id):
    """Levanta la suspensión de un usuario estableciendo is_suspended a False."""
    try:
        current_admin_email = get_jwt_identity()
        admin_user = User.query.filter_by(email=current_admin_email).first()
        if admin_user and admin_user.id == user_id:
            return {"success": False, "error": "Un administrador no puede quitarse la suspensión a sí mismo."}

        user_to_unban = User.query.get(user_id)
        if not user_to_unban:
            app_logger.warning(f"Intento de anular suspensión a usuario no encontrado con id: {user_id}")
            return {"success": False, "error": "Usuario no encontrado"}

        if user_to_unban.role in ['admin', 'superadmin'] and admin_user.role != 'superadmin':
            app_logger.warning(f"El admin '{admin_user.email}' intentó quitar la suspensión al admin '{user_to_unban.email}' sin ser superadmin.")
            return {"success": False, "error": "Los administradores no pueden modificar a otros administradores."}

        app_logger.info(f"Servicio de anulación de suspensión invocado para user_id: {user_id}")
        user_to_unban.is_suspended = False
        db.session.commit()
        
        app_logger.info(f"La suspensión del usuario {user_to_unban.email} (ID: {user_id}) ha sido levantada.")
        return {"success": True, "msg": f"La suspensión de {user_to_unban.email} ha sido levantada."}
    except Exception as e:
        app_logger.error(f"Error en unban_user_service para user_id {user_id}: {str(e)}")
        db.session.rollback()
        return {"success": False, "error": str(e)}
