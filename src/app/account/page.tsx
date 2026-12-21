"use client";

import { useState } from "react";
import Link from "next/link";

export default function AccountPage() {
  const [language, setLanguage] = useState<"en" | "es">("en");
  const [mode, setMode] = useState<"login" | "register">("login");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const t = language === "en" ? {
    title: "My Account",
    login: "Login",
    register: "Create Account",
    name: "Full Name",
    email: "Email Address",
    password: "Password",
    submit: "CONTINUE",
    welcome: "Welcome to Beulahairs",
    message: "Your beauty journey starts here."
  } : {
    title: "Mi Cuenta",
    login: "Iniciar Sesión",
    register: "Crear Cuenta",
    name: "Nombre Completo",
    email: "Correo Electrónico",
    password: "Contraseña",
    submit: "CONTINUAR",
    welcome: "Bienvenida a Beulahairs",
    message: "Tu viaje de belleza comienza aquí."
  };

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    alert(
      language === "en"
        ? "Account authentication will be activated when the secure backend is connected."
        : "La autenticación se activará cuando se conecte el sistema seguro."
    );
  }

  return (
    <main className="min-h-screen bg-[#FAF7F2]">

      <header className="bg-[#542536] text-white p-6 flex justify-between">
        <Link href="/" className="text-2xl tracking-widest">
          BEULAHAIRS
        </Link>

        <button onClick={() =>
          setLanguage(language === "en" ? "es" : "en")
        }>
          {language === "en" ? "ESPAÑOL" : "ENGLISH"}
        </button>
      </header>

      <section className="max-w-lg mx-auto px-6 py-20">

        <div className="bg-white p-8 md:p-12 shadow-sm">

          <div className="text-center mb-10">

            <h1 className="text-4xl font-serif text-[#542536]">
              {t.title}
            </h1>

            <p className="mt-4 text-gray-500">
              {t.welcome}
            </p>

            <p className="text-sm text-gray-400 mt-2">
              {t.message}
            </p>

          </div>

          <div className="grid grid-cols-2 mb-8 border-b">

            <button
              onClick={() => setMode("login")}
              className={`py-4 ${
                mode === "login"
                  ? "border-b-2 border-[#542536] text-[#542536]"
                  : "text-gray-400"
              }`}
            >
              {t.login}
            </button>

            <button
              onClick={() => setMode("register")}
              className={`py-4 ${
                mode === "register"
                  ? "border-b-2 border-[#542536] text-[#542536]"
                  : "text-gray-400"
              }`}
            >
              {t.register}
            </button>

          </div>

          <form onSubmit={handleSubmit} className="space-y-6">

            {mode === "register" && (

              <div>
                <label className="block text-sm mb-2">
                  {t.name}
                </label>

                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={e =>
                    setForm({...form, name: e.target.value})
                  }
                  className="w-full border p-4"
                />
              </div>

            )}

            <div>
              <label className="block text-sm mb-2">
                {t.email}
              </label>

              <input
                required
                type="email"
                value={form.email}
                onChange={e =>
                  setForm({...form, email: e.target.value})
                }
                className="w-full border p-4"
              />
            </div>

            <div>
              <label className="block text-sm mb-2">
                {t.password}
              </label>

              <input
                required
                type="password"
                minLength={8}
                value={form.password}
                onChange={e =>
                  setForm({...form, password: e.target.value})
                }
                className="w-full border p-4"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#542536] text-white py-5 tracking-widest"
            >
              {t.submit}
            </button>

          </form>

          <div className="text-center mt-8">
            <Link href="/shop" className="text-sm text-[#542536]">
              Continue shopping
            </Link>
          </div>

        </div>

      </section>

      <footer className="bg-[#542536] text-white text-center p-8">
        BEULAHAIRS © 2026
      </footer>

    </main>
  );
}
