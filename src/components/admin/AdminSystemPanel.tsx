"use client";

import { useCallback, useEffect, useState } from "react";

type Health = {
  checkedAt: string;
  database: { status: "connected" | "unavailable"; version: string | null };
  tables: Array<{ key: string; label: string; status: "ready" | "missing" | "unknown" }>;
};

export function AdminSystemPanel() {
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/system/health/", { cache: "no-store" });
      const body = await response.json() as Health & { error?: string };
      if (!response.ok) throw new Error(body.error || "request_failed");
      setHealth(body);
    } catch {
      setError("Nu am putut citi starea sistemului.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(async () => {
      const response = await fetch("/api/admin/system/health/", { cache: "no-store" });
      const body = await response.json() as Health & { error?: string };
      if (!response.ok) throw new Error(body.error || "request_failed");
      return body;
    }).then((body) => { if (active) setHealth(body); })
      .catch(() => { if (active) setError("Nu am putut citi starea sistemului."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <>
    <header className="admin-page-heading"><div><span className="admin-eyebrow">SYSADMIN · DIAGNOSTIC</span><h1>Starea sistemului</h1><p>Verificare numai în citire pentru conexiunea MariaDB și tabelele centrului de control.</p></div><button className="admin-button is-secondary" onClick={() => void refresh()} disabled={loading}>Verifică din nou</button></header>
    {error && <div className="admin-callout is-error" role="alert">{error}<button type="button" onClick={() => void refresh()}>Reîncearcă</button></div>}
    {loading && !health ? <div className="admin-loading"><span className="admin-spinner" />Se verifică serviciile…</div> : health && <>
      <section className="admin-system-summary">
        <article className="admin-panel admin-system-card"><span className="admin-eyebrow">BAZĂ DE DATE</span><strong>{health.database.status === "connected" ? "Conectată" : "Indisponibilă"}</strong><small>{health.database.version ?? "Verifică variabilele de mediu și serviciul MariaDB."}</small><span className={`admin-badge is-${health.database.status === "connected" ? "green" : "red"}`}>{health.database.status === "connected" ? "Conexiune activă" : "Fără conexiune"}</span></article>
        <article className="admin-panel admin-system-card"><span className="admin-eyebrow">ULTIMA VERIFICARE</span><strong>{new Intl.DateTimeFormat("ro-MD", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Chisinau" }).format(new Date(health.checkedAt))}</strong><small>Verificarea nu modifică datele din baza de date.</small></article>
      </section>
      <section className="admin-panel admin-system-tables"><div className="admin-panel-heading"><div><span className="admin-eyebrow">SCHEMA OPERAȚIONALĂ</span><h2>Tabele necesare</h2></div></div><div className="admin-system-table-list">{health.tables.map((table) => <div className="admin-system-table-row" key={table.key}><strong>{table.label}</strong><span className={`admin-badge is-${table.status === "ready" ? "green" : table.status === "missing" ? "red" : "neutral"}`}>{table.status === "ready" ? "Pregătit" : table.status === "missing" ? "Lipsește" : "Verificare indisponibilă"}</span></div>)}</div></section>
      <p className="admin-dashboard-footnote">Secretele și conturile se configurează în mediul serverului. Această pagină nu afișează parole, hosturi sau chei și nu permite modificarea lor.</p>
    </>}
  </>;
}
