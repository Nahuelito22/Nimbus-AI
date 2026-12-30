import React from 'react';

function PrivacyPage() {
  return (
    <div className="container mx-auto px-6 py-12 max-w-4xl">
      <h1 className="text-4xl font-bold text-gray-800 dark:text-gray-100 mb-6">Política de Privacidad de Nimbus AI</h1>
      <div className="space-y-6 text-gray-700 dark:text-gray-300">
        
        <p><strong>Última actualización:</strong> 30 de diciembre de 2026</p>

        <p>Nimbus AI es un proyecto académico y experimental. Esta política explica qué datos guardamos, para qué los usamos y qué servicios externos intervienen.</p>

        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 pt-4">1. Datos que guardamos</h2>
        <p>Puede ver la página de inicio y el índice de riesgo sin crear una cuenta. Si se registra, guardamos:</p>
        <ul className="list-disc list-inside space-y-2 pl-4">
          <li><strong>Datos de la cuenta:</strong> nombre, correo electrónico, tipo de cuenta, fecha de registro y estado de la cuenta.</li>
          <li><strong>Contraseña:</strong> no guardamos la contraseña, sino un resultado cifrado de forma irreversible (hash) que permite verificarla.</li>
          <li><strong>Código de verificación:</strong> el que enviamos por correo para activar la cuenta. Se borra cuando la cuenta se verifica.</li>
          <li><strong>Datos profesionales:</strong> solo si solicita un rol profesional. Según el rol, pueden ser institución o empresa, legajo, correo institucional, matrícula, perfil de LinkedIn o GitHub y una descripción de su interés. Los usamos para verificar el rol y se conservan junto con la cuenta.</li>
        </ul>
        <p>El servidor también lleva registros técnicos para detectar errores y dejar constancia de acciones de administración. Pueden incluir su correo electrónico.</p>

        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 pt-4">2. Ubicación</h2>
        <ul className="list-disc list-inside space-y-2 pl-4">
          <li>En el visor satelital puede marcar su ubicación. El navegador le pide permiso antes, y es opcional.</li>
          <li>Si lo acepta, enviamos las coordenadas a nuestro servidor para dibujar el punto en la imagen. No las guardamos en su cuenta, y la imagen con el punto se borra del servidor después de enviársela.</li>
          <li>En las vistas profesionales, las coordenadas del punto elegido en el mapa se envían a Open-Meteo para obtener el pronóstico y al servicio del modelo anterior (V3.1). Van sin su nombre ni su correo.</li>
        </ul>

        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 pt-4">3. Datos en su navegador</h2>
        <p>Guardamos en su navegador la sesión iniciada, el tema claro u oscuro y si ya cerró el aviso de cambios. No usamos cookies de publicidad ni herramientas de análisis de visitas.</p>

        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 pt-4">4. Servicios externos</h2>
        <ul className="list-disc list-inside space-y-2 pl-4">
          <li><strong>Brevo</strong> recibe su correo electrónico para enviarle el código de verificación o el enlace para cambiar su contraseña. También registra si ese correo se entregó y se abrió.</li>
          <li><strong>Vercel</strong> aloja la web y <strong>Hugging Face</strong> aloja el servidor y el modelo. Los datos de las cuentas están en una base de datos alojada por un proveedor externo.</li>
          <li>Su navegador descarga las tipografías de <strong>Google Fonts</strong>, los mapas de <strong>OpenStreetMap</strong> y, en algunas vistas profesionales, íconos de cdnjs, unpkg y GitHub.</li>
        </ul>
        <p>Como en cualquier sitio web, los servicios a los que se conecta su navegador reciben su dirección IP y pueden registrarla según sus propias políticas. Algunos pueden procesar datos fuera de la Argentina.</p>
        <p><strong>No vendemos ni alquilamos</strong> sus datos personales, ni los compartimos con fines de publicidad.</p>

        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 pt-4">5. Seguridad</h2>
        <p>La comunicación entre su navegador y nuestros servidores usa conexiones seguras (HTTPS). Tomamos medidas razonables para proteger sus datos, pero ningún sistema es completamente seguro.</p>

        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 pt-4">6. Sus derechos y contacto</h2>
        <p>En “Mi cuenta” puede ver sus datos, cambiar su nombre y su contraseña, y borrar la cuenta. El borrado es inmediato y no se puede deshacer. Los registros técnicos y Brevo pueden conservar su correo electrónico un tiempo más. Para corregir otro dato o hacer una consulta, escríbanos.</p>
        <p>Email de contacto: <strong>matiasghilardisalinas@gmail.com</strong></p>
      </div>
    </div>
  );
}

export default PrivacyPage;