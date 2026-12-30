import os
import secrets
from dotenv import load_dotenv

# Construir la ruta explícita al archivo .env en la raíz del proyecto
basedir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
dotenv_path = os.path.join(basedir, '.env')

# Cargar el archivo .env
load_dotenv(dotenv_path=dotenv_path)

CLAVES_PUBLICAS = ('una-clave-secreta-muy-dificil-de-adivinar', 'otra-clave-secreta-para-jwt')


def clave_secreta(nombre):
    """Lee la clave del entorno. Si falta, o es una de las que estuvieron publicadas en el código, usa una al azar.

    Con una clave al azar las sesiones se cortan en cada reinicio, pero nadie puede falsificarlas.
    """
    valor = os.getenv(nombre)
    if valor and valor not in CLAVES_PUBLICAS:
        return valor
    print(f"WARNING: falta configurar {nombre}; las sesiones se van a cortar en cada reinicio.")
    return secrets.token_hex(32)


class Config:
    # Configuración de APIs
    OPENWEATHER_API_KEY = os.getenv('OPENWEATHER_API_KEY')
    NEWSAPI_KEY = os.getenv('NEWSAPI_KEY')
    HUGGINGFACE_HEALTH_URL = os.getenv('HUGGINGFACE_HEALTH_URL', 'https://nahuelito22-nimbus-ai.hf.space/api/health')
    
    # Ciudades de Mendoza que vamos a monitorear
    CITIES = {
        "mendoza": {"id": 3844421, "name": "Mendoza"},
        "san_rafael": {"id": 3836669, "name": "San Rafael"},
        "tunuyan": {"id": 3833520, "name": "Tunuyán"},
        "malargue": {"id": 3845181, "name": "Malargüe"},
        "las_heras": {"id": 3848354, "name": "Las Heras"},  
        "rivadavia": {"id": 3838759, "name": "Rivadavia"} 
    }
    
    NEWSAPI_URL = "https://newsapi.org/v2/everything"

    # Claves secretas para firmar la sesión y los tokens JWT
    SECRET_KEY = clave_secreta('SECRET_KEY')
    JWT_SECRET_KEY = clave_secreta('JWT_SECRET_KEY')

    # Dirección de la web, para los enlaces que van por correo
    FRONTEND_URL = os.getenv('FRONTEND_URL', 'https://nimbusai.com.ar').rstrip('/')
    
    # Configuración de JWT
    # Duración de la sesión en segundos: 1 hora para administración, 12 horas para el resto
    JWT_ACCESS_TOKEN_EXPIRES = int(os.getenv('JWT_ACCESS_TOKEN_EXPIRES', 3600))
    SESION_CUENTA_COMUN_SEGUNDOS = int(os.getenv('SESION_CUENTA_COMUN_SEGUNDOS', 12 * 3600))
    JWT_ALGORITHM = os.getenv('JWT_ALGORITHM', 'HS256')
    
    # Configuración de Bcrypt
    BCRYPT_LOG_ROUNDS = int(os.getenv('BCRYPT_LOG_ROUNDS', 12))  # Número de rondas de hashing
    
    # Configuración de CORS (para producción, restringe los orígenes)
    CORS_ORIGINS = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        r"https://nimbus-.*-nahuelito22s-projects.vercel.app", # Regex para previews de Vercel
        "https://nimbusai.com.ar",  # Dominio propio
        "https://www.nimbusai.com.ar",
        "https://nimbus-ai-mdz.vercel.app"  # URL de Vercel
    ]
    
    # Permitir añadir más orígenes desde variables de entorno
    cors_origins_env = os.getenv('CORS_ORIGINS')
    if cors_origins_env:
        CORS_ORIGINS.extend(cors_origins_env.split(','))

    # Configuración de la base de datos
    db_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'instance', 'nimbus_v2.db'))
    
    # Lógica para la URL de la base de datos
    database_url = os.getenv('DATABASE_URL')
    if database_url and database_url.startswith("postgres://"):
        database_url = database_url.replace("postgres://", "postgresql://", 1)

    SQLALCHEMY_DATABASE_URI = database_url or f'sqlite:///{db_path}'
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # --- FIX CONEXIÓN: Mantener viva la conexión con Neon ---
    # Esto evita el error "SSL connection has been closed unexpectedly"
    SQLALCHEMY_ENGINE_OPTIONS = {
        "pool_pre_ping": True,  # Verifica "¿Estás ahí?" antes de hacer una consulta
        "pool_recycle": 300,    # Recicla la conexión cada 300 segundos (5 min)
    }

    # Configuración de Brevo
    BREVO_API_KEY = os.getenv('BREVO_API_KEY')
    BREVO_DEFAULT_SENDER = os.getenv('BREVO_DEFAULT_SENDER', 'noreply@nimbus-ai.com')