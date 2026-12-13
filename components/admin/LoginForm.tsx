"use client";
import { useState } from "react";

export default function LoginForm() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) return window.location.reload();
      setError(
        res.status === 429
          ? "Demasiados intentos. Espera 15 minutos e inténtalo de nuevo."
          : "Contraseña incorrecta.",
      );
    } catch {
      setError("No se pudo conectar. Revisa tu conexión.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <h1 className="text-center font-display text-xl font-extrabold text-ink">Panel de solicitudes</h1>
      <p className="mt-1 text-center text-sm text-ink-soft">Acceso exclusivo para el equipo de CHECK</p>
      <label htmlFor="pw" className="field-label mt-6">Contraseña</label>
      <input
        id="pw"
        type="password"
        autoComplete="current-password"
        className="field"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        aria-invalid={error ? true : undefined}
        required
        autoFocus
      />
      {error && <p className="field-error" role="alert">{error}</p>}
      <button type="submit" className="btn-brand mt-5 w-full" disabled={busy || !password}>
        {busy ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
