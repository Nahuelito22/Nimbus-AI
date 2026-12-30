import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { resendVerificationEmail } from "../api/auth";

function VerifyEmailPage() {
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const [emailFailed, setEmailFailed] = useState(Boolean(location.state?.emailFailed));
  const [resending, setResending] = useState(false);

  useEffect(() => {
    // 1) Email enviado desde RegisterPage → location.state.email
    if (location.state?.email) {
      setEmail(location.state.email);
      return;
    }

    // 2) Si llega desde un link → ?email=
    const params = new URLSearchParams(location.search);
    const emailParam = params.get("email");
    if (emailParam) setEmail(emailParam);
  }, [location]);

  const handleResend = async () => {
    setError("");
    setSuccess("");
    if (!email) {
      setError("Escribe tu email para recibir otro código.");
      return;
    }
    setResending(true);
    try {
      const data = await resendVerificationEmail(email);
      setEmailFailed(false);
      setSuccess(data.msg);
    } catch (err) {
      setError(err.message);
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email || !code) {
      setError("Por favor, introduce tu email y el código de verificación.");
      return;
    }

    try {
      const apiUrl = import.meta.env.VITE_API_URL || "";
      const response = await fetch(`${apiUrl}/api/verify-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, code }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess("¡Verificación exitosa! Redirigiendo al inicio de sesión...");
        setTimeout(() => navigate("/login"), 2000);
      } else {
        setError(data.msg || "Error en la verificación. Inténtalo de nuevo.");
      }
    } catch (err) {
      setError("No se pudo conectar al servidor. Inténtalo más tarde.");
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 text-gray-800">
      <div className="w-full max-w-md p-8 space-y-6 bg-white text-gray-800 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-center text-gray-800">
          Verificar tu cuenta
        </h2>
        {emailFailed ? (
          <p role="alert" className="p-3 rounded-md border border-amber-300 bg-amber-50 text-amber-900 text-sm">
            Tu cuenta se creó, pero no pudimos enviarte el código. Pide otro con el botón de abajo; si vuelve a fallar, intenta más tarde.
          </p>
        ) : (
          <p className="text-center text-gray-600">
            Escribe el código de 6 dígitos que enviamos a tu correo electrónico. Si no lo ves, revisa el correo no deseado.
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="email" className="text-sm font-medium text-gray-700">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3 py-2 mt-1 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="tu@email.com"
            />
          </div>

          <div>
            <label htmlFor="code" className="text-sm font-medium text-gray-700">
              Código de Verificación
            </label>
            <input
              id="code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              maxLength="6"
              className="w-full px-3 py-2 mt-1 text-center tracking-[1em] border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="______"
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}
          {success && <p className="text-sm text-green-600">{success}</p>}

          <div>
            <button
              type="submit"
              className="w-full px-4 py-2 font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Verificar
            </button>
          </div>
        </form>

        <button
          type="button"
          onClick={handleResend}
          disabled={resending}
          className="w-full text-sm font-medium text-indigo-600 hover:underline disabled:text-gray-500"
        >
          {resending ? "Enviando..." : "Enviar otro código"}
        </button>
      </div>
    </div>
  );
}

export default VerifyEmailPage;
