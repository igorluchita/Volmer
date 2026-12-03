"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { BrowserQRCodeReader, type IScannerControls } from "@zxing/browser";

type VoucherView = {
  id: number;
  publicId: string;
  code: string;
  customerName: string;
  amountMdl: number;
  expiresOn: string;
  state: "pending" | "valid" | "redeemed" | "expired" | "cancelled";
  appointmentDate: string;
  appointmentTime: string;
  createdAt: string;
  redeemedAt: string | null;
  redeemedBy: string | null;
};
type VoucherListItem = Omit<VoucherView, "publicId">;
type VoucherListResponse = { items: VoucherListItem[]; total: number; page: number; pageSize: number; pageCount: number };
type VoucherFilter = "all" | VoucherView["state"];

const states: Record<VoucherView["state"], string> = {
  pending: "În procesare",
  valid: "Valid",
  redeemed: "Folosit",
  expired: "Expirat",
  cancelled: "Anulat",
};
const listStates: Record<VoucherFilter, string> = {
  all: "Toate stările",
  pending: "În procesare",
  valid: "Valide",
  redeemed: "Folosite",
  expired: "Expirate",
  cancelled: "Anulate",
};

function formatStaffDate(value: string | null) {
  if (!value) return "—";
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);
  const normalized = hasZone ? value : `${value.replace(" ", "T")}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ro-MD", {
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
    timeZone: "Europe/Chisinau",
  }).format(date);
}

function QrScanner({ onScan, onError }: { onScan: (text: string) => void; onError: (text: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let disposed = false;
    let controls: IScannerControls | undefined;
    const reader = new BrowserQRCodeReader();
    if (!videoRef.current) return;
    reader.decodeFromVideoDevice(undefined, videoRef.current, (result, _error, activeControls) => {
      controls = activeControls;
      if (result && !disposed) {
        disposed = true;
        controls.stop();
        onScan(result.getText());
      }
    }).catch(() => {
      if (!disposed) onError("Camera nu este disponibilă. Verificați permisiunea browserului sau introduceți codul manual.");
    });
    return () => {
      disposed = true;
      controls?.stop();
    };
  }, [onError, onScan]);

  return <video ref={videoRef} className="voucher-camera" muted playsInline aria-label="Scanare cod QR" />;
}

export function VoucherStaffPortal() {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [voucher, setVoucher] = useState<VoucherView | null>(null);
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [voucherList, setVoucherList] = useState<VoucherListResponse>({ items: [], total: 0, page: 1, pageSize: 25, pageCount: 0 });
  const [voucherFilter, setVoucherFilter] = useState<VoucherFilter>("all");
  const [listBusy, setListBusy] = useState(false);
  const [listError, setListError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/vouchers/staff/session/", { cache: "no-store" })
      .then(async (response) => await response.json() as { configured?: boolean; authenticated?: boolean; username?: string | null })
      .then((data) => {
        if (!active) return;
        setConfigured(Boolean(data.configured));
        setAuthenticated(Boolean(data.authenticated));
        if (data.username) setUsername(data.username);
      })
      .catch(() => { if (active) setConfigured(false); });
    return () => { active = false; };
  }, []);

  const loadVoucherList = useCallback(async (page = 1, state = voucherFilter) => {
    setListBusy(true);
    setListError("");
    try {
      const response = await fetch("/api/vouchers/staff/list/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page, state }),
        cache: "no-store",
      });
      const data = await response.json() as VoucherListResponse & { error?: string };
      if (response.status === 401) {
        setAuthenticated(false);
        setListError("Sesiunea a expirat. Autentificați-vă din nou.");
      } else if (!response.ok) {
        setListError(data.error === "rate_limited" ? "Prea multe solicitări. Așteptați câteva minute." : "Lista voucherelor nu este disponibilă momentan.");
      } else {
        setVoucherList(data);
      }
    } catch {
      setListError("Nu ne-am putut conecta la lista voucherelor.");
    } finally {
      setListBusy(false);
    }
  }, [voucherFilter]);

  useEffect(() => {
    if (authenticated) void loadVoucherList(1, voucherFilter);
    else setVoucherList({ items: [], total: 0, page: 1, pageSize: 25, pageCount: 0 });
  }, [authenticated, loadVoucherList, voucherFilter]);

  async function login(event: FormEvent<HTMLFormElement>) {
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
        setError(data.error === "staff_auth_unconfigured" ? "Autentificarea administratorului nu este configurată în hosting." : data.error === "rate_limited" ? "Prea multe încercări. Așteptați 15 minute." : "Date de autentificare incorecte.");
        return;
      }
      setPassword("");
      setAuthenticated(true);
      setMessage("");
    } catch {
      setError("Nu ne-am putut conecta la serviciul de autentificare.");
    } finally {
      setBusy(false);
    }
  }

  const lookup = useCallback(async (value: string) => {
    setBusy(true);
    setError("");
    setMessage("");
    setVoucher(null);
    try {
      const response = await fetch("/api/vouchers/staff/lookup/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: value }),
      });
      const data = await response.json() as { error?: string; voucher?: VoucherView };
      if (response.status === 401) {
        setAuthenticated(false);
        setError("Sesiunea a expirat. Autentificați-vă din nou.");
      } else if (!response.ok) {
        setError(data.error === "not_found" ? "Voucherul nu a fost găsit." : data.error === "rate_limited" ? "Prea multe căutări. Așteptați câteva minute." : "Verificarea nu este disponibilă. Încercați din nou.");
      } else if (data.voucher) {
        setVoucher(data.voucher);
        setCode(data.voucher.code);
      }
    } catch {
      setError("Nu ne-am putut conecta la baza de date. Încercați din nou.");
    } finally {
      setBusy(false);
    }
  }, []);

  const onScan = useCallback((text: string) => {
    setScanning(false);
    const scanned = text.trim();
    setCode(scanned);
    void lookup(scanned);
  }, [lookup]);
  const onScanError = useCallback((text: string) => {
    setScanning(false);
    setError(text);
  }, []);

  async function redeem() {
    if (!voucher || voucher.state !== "valid") return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/vouchers/staff/redeem/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: voucher.code }),
      });
      const data = await response.json() as { error?: string; voucher?: VoucherView };
      if (response.status === 401) {
        setAuthenticated(false);
        setError("Sesiunea a expirat. Autentificați-vă din nou.");
      } else if (data.voucher) {
        setVoucher(data.voucher);
        if (response.ok) setMessage("Voucherul a fost marcat ca folosit. Reducerea nu mai poate fi utilizată din nou.");
        else setError(data.error === "expired" ? "Voucherul a expirat și nu poate fi folosit." : "Voucherul nu mai este valid.");
        void loadVoucherList(1);
      } else {
        setError("Voucherul nu a putut fi procesat. Încercați din nou.");
      }
    } catch {
      setError("Nu ne-am putut conecta la baza de date. Încercați din nou.");
    } finally {
      setBusy(false);
    }
  }

  if (configured === null) return <section className="voucher-card"><p>Se verifică sesiunea…</p></section>;
  if (!authenticated) return (
    <section className="voucher-card" aria-labelledby="voucher-staff-title">
      <h1 id="voucher-staff-title">Portal personal Volmer</h1>
      <p>Autentificați-vă pentru a verifica și valida voucherele.</p>
      {configured === false && <p className="voucher-message is-error" role="status">Portalul este pregătit, dar autentificarea trebuie configurată în variabilele de mediu din cPanel.</p>}
      <form className="voucher-form" onSubmit={login}>
        <label htmlFor="staff-username">Utilizator</label>
        <input id="staff-username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required />
        <label htmlFor="staff-password">Parolă</label>
        <input id="staff-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        <button className="voucher-primary" type="submit" disabled={busy || configured === false}>{busy ? "Se verifică…" : "Autentificare"}</button>
      </form>
      {error && <p className="voucher-message is-error" role="alert">{error}</p>}
    </section>
  );

  return (
    <section className="voucher-card voucher-staff-card" aria-labelledby="voucher-staff-title">
      <header className="voucher-staff-header">
        <div><span className="voucher-eyebrow">ADMINISTRARE VOUCHERE</span><h1 id="voucher-staff-title">Validarea voucherului</h1><p>Sesiune: {username}</p></div>
      </header>
      <div className="voucher-staff-tools">
        <button type="button" className="voucher-secondary" onClick={() => { setError(""); setScanning((current) => !current); }}>{scanning ? "Opriți scanarea" : "Scanați codul QR"}</button>
        <form className="voucher-form voucher-code-search" onSubmit={(event) => { event.preventDefault(); void lookup(code); }}>
          <label htmlFor="staff-voucher-code">Codul voucherului</label>
          <input id="staff-voucher-code" autoComplete="off" autoCapitalize="characters" maxLength={40} placeholder="VOL-XXXXX-XXXXX" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} required />
          <button className="voucher-primary" type="submit" disabled={busy}>{busy ? "Se caută…" : "Căutați"}</button>
        </form>
        {scanning && <QrScanner onScan={onScan} onError={onScanError} />}
      </div>
      {error && <p className="voucher-message is-error" role="alert">{error}</p>}
      {message && <p className="voucher-message is-success" role="status">{message}</p>}
      {voucher && <div className={`voucher-staff-result is-${voucher.state}`}>
        <div className="voucher-staff-result-heading"><span>Rezultatul verificării</span><strong>{states[voucher.state]}</strong></div>
        <dl>
          <div><dt>Client</dt><dd>{voucher.customerName}</dd></div>
          <div><dt>Cod</dt><dd>{voucher.code}</dd></div>
          <div><dt>Reducere</dt><dd>{voucher.amountMdl.toLocaleString("ro-MD")} MDL</dd></div>
          <div><dt>Valabil până la</dt><dd>{new Intl.DateTimeFormat("ro-MD", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Chisinau" }).format(new Date(`${voucher.expiresOn}T12:00:00Z`))} inclusiv</dd></div>
          <div><dt>Programare</dt><dd>{voucher.appointmentDate}, {voucher.appointmentTime}</dd></div>
          {voucher.redeemedAt && <div><dt>Validat de</dt><dd>{voucher.redeemedBy || "Administrator"}</dd></div>}
        </dl>
        {voucher.state === "valid" && <button type="button" className="voucher-primary voucher-redeem" disabled={busy} onClick={() => void redeem()}>{busy ? "Se procesează…" : "Marchează ca folosit"}</button>}
      </div>}
      <section className="voucher-history" aria-labelledby="voucher-history-title">
        <div className="voucher-history-heading">
          <div><h2 id="voucher-history-title">Vouchere generate</h2><p>Include vouchere valide, folosite, expirate, anulate și în procesare.</p></div>
          <button type="button" className="voucher-secondary" onClick={() => void loadVoucherList(voucherList.page)} disabled={listBusy}>{listBusy ? "Se actualizează…" : "Actualizează"}</button>
        </div>
        <div className="voucher-history-controls">
          <label htmlFor="voucher-history-filter">Filtrează starea</label>
          <select id="voucher-history-filter" value={voucherFilter} onChange={(event) => setVoucherFilter(event.target.value as VoucherFilter)}>
            {Object.entries(listStates).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <span>{voucherList.total} voucher(e)</span>
        </div>
        {listError && <p className="voucher-message is-error" role="alert">{listError}</p>}
        <div className="voucher-history-scroll" aria-busy={listBusy}>
          <table className="voucher-history-table">
            <thead><tr><th>Client</th><th>Cod</th><th>Reducere</th><th>Programare</th><th>Generat</th><th>Valabil până la</th><th>Stare</th><th>Folosit la</th><th>Validat de</th></tr></thead>
            <tbody>
              {voucherList.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.customerName}</td><td><strong>{item.code}</strong></td><td>{item.amountMdl.toLocaleString("ro-MD")} MDL</td>
                  <td>{item.appointmentDate}, {item.appointmentTime}</td><td>{formatStaffDate(item.createdAt)}</td>
                  <td>{item.expiresOn}</td><td><span className={`voucher-history-state is-${item.state}`}>{states[item.state]}</span></td>
                  <td>{formatStaffDate(item.redeemedAt)}</td><td>{item.redeemedBy || "—"}</td>
                </tr>
              ))}
              {!listBusy && voucherList.items.length === 0 && <tr><td className="voucher-history-empty" colSpan={9}>{voucherList.total === 0 ? "Nu există vouchere pentru filtrul selectat." : "Nu sunt rezultate pe această pagină."}</td></tr>}
              {listBusy && voucherList.items.length === 0 && <tr><td className="voucher-history-empty" colSpan={9}>Se încarcă voucherele…</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="voucher-history-pagination">
          <button type="button" className="voucher-secondary" onClick={() => void loadVoucherList(voucherList.page - 1)} disabled={listBusy || voucherList.page <= 1}>Anterior</button>
          <span>Pagina {voucherList.page} din {Math.max(voucherList.pageCount, 1)}</span>
          <button type="button" className="voucher-secondary" onClick={() => void loadVoucherList(voucherList.page + 1)} disabled={listBusy || voucherList.page >= voucherList.pageCount}>Următoarea</button>
        </div>
      </section>
    </section>
  );
}
