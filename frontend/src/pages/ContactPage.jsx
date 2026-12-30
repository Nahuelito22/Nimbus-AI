import React from 'react';

function ContactPage() {
  return (
    <div className="container mx-auto px-6 py-12 max-w-4xl">
      <h1 className="text-4xl font-bold text-gray-800 dark:text-gray-100 mb-6">Contacto</h1>
      <div className="space-y-6 text-gray-700 dark:text-gray-300">
        <p>Nimbus AI es un proyecto de desarrollo de software y ciencia de datos. Si tiene preguntas técnicas, sugerencias para el modelo, o desea reportar un error en la plataforma, no dude en contactarme.</p>
        
        <div className="mt-6 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 p-6 rounded-lg border dark:border-gray-600">
          <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-100">Desarrollador</h3>
          <ul className="mt-4 space-y-3">
            <li>
              <span className="font-semibold block">Nahuel Ghilardi</span>
              <span className="text-sm text-gray-600 dark:text-gray-300">Líder de Ciencia de Datos (ML/IA), Desarrollo Back-end y Front-end</span>
              <br />
              <a href="mailto:matiasghilardisalinas@gmail.com" className="text-blue-600 dark:text-blue-400 hover:underline">matiasghilardisalinas@gmail.com</a>
            </li>
          </ul>
        </div>
        
        <div className="mt-6 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 p-6 rounded-lg border dark:border-gray-600">
          <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-100">Repositorio del Proyecto</h3>
          <p className="mt-2">
            Para ver el código fuente completo, seguir nuestro progreso, o contribuir al proyecto, podés visitar nuestro repositorio oficial en GitHub.
          </p>
          <a 
            href="https://github.com/Nahuelito22/Nimbus-AI" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
          >
            Ver Proyecto en GitHub
          </a>
        </div>

      </div>
    </div>
  );
}

export default ContactPage;