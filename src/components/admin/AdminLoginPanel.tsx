"use client";

import { useState, type FormEvent } from "react";

export function AdminLoginPanel({ configured }: { configured: boolean }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/vouchers/staff/login/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) {
        setError(data.error === "rate_limited" ? "Prea multe încercări. Așteptați 15 minute." : "Utilizator sau parolă incorectă.");
        return;
      }
      setPassword("");
      window.location.reload();
    } catch {
      setError("Nu ne-am putut conecta la serviciul de autentificare.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="admin-login-page">
    <div className="admin-login-card">
      <span className="admin-kicker">VOLMER · CHIȘINĂU</span>
      <div className="admin-login-mark" aria-hidden="true">V</div>
      <h1>Command Center</h1>
      <p>Acces pentru SYSAdmin, Admin, Acustic și Reception</p>
      {!configured ? <div className="admin-callout is-error">Configurează contul Admin, conturile pe rol cu nume distincte și secretul de sesiune în mediul local sau în cPanel.</div> : <form className="admin-login-form" onSubmit={signIn}>
        <label htmlFor="admin-username">Utilizator</label>
        <input id="admin-username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required />
        <label htmlFor="admin-password">Parolă</label>
        <input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        {error && <div className="admin-callout is-error" role="alert">{error}</div>}
        <button className="admin-button is-primary" type="submit" disabled={busy}>{busy ? "Se autentifică…" : "Intră în centrul de control"}</button>
      </form>}
      <span className="admin-login-foot">Acces securizat · sesiune de 8 ore</span>
    </div>
  </main>;
}
