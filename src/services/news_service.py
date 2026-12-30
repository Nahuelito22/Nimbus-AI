import re

import requests
from src.config import Config
import time
import unicodedata

# Cache simple para evitar requests repetidas
news_cache = {}
cache_timeout = 300  # 5 minutos en segundos

# NewsAPI devuelve notas que no nombran el lugar ni el tema: se vuelve a comprobar acá, sin tildes.
LUGARES = re.compile(r'\b(mendoza|mendocin[oa]s?|malargue|san rafael|valle de uco)\b')
TIEMPO = re.compile(r'\b(granizo|granizadas?|tormentas?|lluvias?|nevadas?|frente frio|viento zonda|zonda|meteorologic[oa]s?|meteorologia|pronostico del tiempo)\b')


def es_del_tiempo_en_mendoza(article):
    texto = f"{article.get('title') or ''} {article.get('description') or ''}".lower()
    texto = ''.join(c for c in unicodedata.normalize('NFKD', texto) if not unicodedata.combining(c))
    return bool(LUGARES.search(texto) and TIEMPO.search(texto))


def get_news(category='general', limit=5):
    """
    Obtiene noticias de NewsAPI.org de forma eficiente.
    """
    cache_key = f"{category}_{limit}"
    current_time = time.time()
    
    if cache_key in news_cache:
        cached_data, timestamp = news_cache[cache_key]
        if current_time - timestamp < cache_timeout:
            print(f"INFO: Usando cache para noticias de {category}")
            return cached_data

    # Mapeo de categorías a queries de búsqueda para NewsAPI
    search_queries = {
        'clima': '(granizo OR tormenta OR tormentas OR lluvias OR nevadas OR "frente frío" OR "viento zonda" OR "alerta meteorológica" OR "pronóstico del tiempo" OR meteorología) AND (Mendoza OR Malargüe OR "San Rafael" OR "Valle de Uco")',
        'general': 'Argentina',
        # Agrega otras categorías si es necesario
    }

    params = {
        'q': search_queries.get(category, 'Argentina'),
        'language': 'es',
        'pageSize': min(limit, 100), # NewsAPI usa pageSize, max 100
        'sortBy': 'publishedAt', # Ordenar por más recientes
    }
    if category == 'clima':
        # Sin "Cuyo": coincide con la palabra común "cuyo".
        # En el cuerpo de la nota, "tormenta" y "Mendoza" aparecen juntas en noticias de cualquier tema
        params['searchIn'] = 'title,description'
        params['pageSize'] = 50
    
    try:
        print(f"INFO: Solicitando {params['pageSize']} noticias de '{params['q']}' a NewsAPI.org...")
        response = requests.get(Config.NEWSAPI_URL, params=params,
                                headers={'X-Api-Key': Config.NEWSAPI_KEY}, timeout=10)
        response.raise_for_status()  # Lanza un error para respuestas 4xx/5xx
        
        data = response.json()
        articles = data.get('articles', [])
        if category == 'clima':
            articles = [a for a in articles if es_del_tiempo_en_mendoza(a)][:limit]
        
        # Guardar en cache
        news_cache[cache_key] = (articles, current_time)
        
        return articles
            
    except requests.exceptions.RequestException as e:
        print(f"ERROR: Error de conexión o API: {str(e)}")
        # En caso de error, podrías devolver un conjunto de noticias de ejemplo
        return []

def format_news(news_data):
    if not news_data:
        return []

    formatted_news = []
    for article in news_data:
        # Aplicamos la normalización para convertir caracteres combinantes a su forma simple
        titulo = normalize_unicode(article.get('title', 'Sin título'))
        descripcion = normalize_unicode(article.get('description', 'Sin descripción'))
        fuente = article.get('source', {}).get('name', 'Fuente desconocida')

        formatted_news.append({
            'titulo': titulo,
            'descripcion': (descripcion[:150] + '...') if descripcion and descripcion != 'Sin descripción' else 'Sin descripción',
            'fuente': fuente,
            'fecha': article.get('publishedAt', '').split('T')[0] if article.get('publishedAt') else 'Fecha desconocida',
            'url': article.get('url', '#'),
        })

    return formatted_news

def normalize_unicode(text):
    """
    Normaliza el texto para convertir caracteres combinantes a su forma canónica.
    """
    if not isinstance(text, str):
        return text
    return unicodedata.normalize('NFKC', text)

def get_news_safe(category='general', limit=5):
    """
    Versión segura que obtiene noticias y las formatea.
    """
    news_data = get_news(category, limit)
    return format_news(news_data)
