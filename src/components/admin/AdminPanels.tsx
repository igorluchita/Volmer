"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { adminServices } from "@/lib/admin/services";
import type { AdminAppointment as Appointment, AdminClient as Client, AdminDashboard as Dashboard, AdminTrial as Trial } from "@/lib/admin/contracts";
import { canViewClientNotes, type StaffRole } from "@/lib/admin/permissions";


function dateLabel(value: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  return new Intl.DateTimeFormat("ro-MD", { ...options, timeZone: "Europe/Chisinau" }).format(new Date(`${value.slice(0, 10)}T12:00:00Z`));
}

function formatClientName(client: Pick<Client | Appointment | Trial, "firstName" | "lastName">) {
  return [client.firstName, client.lastName].filter(Boolean).join(" ") || "Client fără fișă";
}

function StateBadge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "green" | "amber" | "red" | "blue" }) {
  return <span className={`admin-badge is-${tone}`}>{children}</span>;
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <header className="admin-page-heading"><div><span className="admin-eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action}</header>;
}

function ErrorNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <div className="admin-callout is-error" role="alert"><span>{message}</span>{onRetry && <button type="button" onClick={onRetry}>Reîncearcă</button>}</div>;
}

function LoadingBlock() {
  return <div className="admin-loading"><span className="admin-spinner" />Se încarcă datele…</div>;
}

export function AdminAccessNotice({ title, description }: { title: string; description: string }) {
  return <section className="admin-panel admin-access-note"><span className="admin-eyebrow">ACCES RESTRICȚIONAT</span><h1>{title}</h1><p>{description}</p></section>;
}

export function AdminDashboardPanel({ role }: { role: StaffRole }) {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try { setData(await adminServices.dashboard.get()); }
    catch (cause) { setError(cause instanceof Error && cause.message === "admin_store_unavailable" ? "Baza operațională nu este conectată sau schema nouă nu a fost importată." : "Nu am putut încărca tabloul de bord."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => adminServices.dashboard.get()).then((value) => { if (active) setData(value); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error && cause.message === "admin_store_unavailable" ? "Baza operațională nu este conectată sau schema nouă nu a fost importată." : "Nu am putut încărca tabloul de bord."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <>
    <PageHeading eyebrow="VOLMER · PRIVIRE DE ANSAMBLU" title="Bună ziua" description={role === "reception" ? "Programările, fișele de contact și voucherele aflate în lucru." : role === "acustic" ? "Programările, fișele clienților și aparatele aflate în probă." : "Activitatea clinicii, programările și probele aflate în desfășurare."} action={<button className="admin-button is-secondary" onClick={() => void refresh()}>Actualizează</button>} />
    {error && <ErrorNotice message={error} onRetry={() => void refresh()} />}
    {loading && !data ? <LoadingBlock /> : data && <>
      <div className="admin-period-note">Ultimele 30 de zile · {dateLabel(data.periodStart)} – {dateLabel(data.today)}</div>
      <section className={`admin-metric-grid ${role === "admin" || role === "sysadmin" ? "is-five" : ""}`} aria-label="Indicatorii clinicii">
        <MetricCard label="Programări" value={data.appointments30d} note="înregistrate în ultimele 30 de zile" icon="▦" tone="blue" />
        <MetricCard label="Următoarele 7 zile" value={data.upcomingAppointments7d} note="programări confirmate" icon="◷" tone="amber" />
        <MetricCard label="Clienți" value={data.clientsTotal} note={`+${data.clientsNew30d} noi în ultimele 30 de zile`} icon="◎" tone="violet" />
        {role !== "acustic" && <MetricCard label="Vouchere" value={data.vouchersTotal ?? 0} note={`${data.vouchersValid ?? 0} încă valide`} icon="◇" tone="gold" />}
        {role !== "reception" && <MetricCard label="Aparate în probă" value={data.trialsActive ?? 0} note={`${data.trialsDueSoon ?? 0} se încheie în 7 zile`} icon="◉" tone="green" />}
      </section>
      {role !== "reception" && (data.trialsDueSoon ?? 0) > 0 && <section className="admin-trial-alert-strip">
        <span className="admin-alert-mark" aria-hidden="true">!</span>
        <div><strong>{data.trialsDueSoon} {data.trialsDueSoon === 1 ? "probă expiră" : "probe expiră"} în următoarele 7 zile</strong><span>Verifică fișele și stabilește următorul pas cu fiecare client.</span></div>
        <Link href="/volmeradmin/probe/">Vezi probele <span aria-hidden="true">→</span></Link>
      </section>}
      <section className={`admin-dashboard-columns ${role === "reception" ? "is-reception" : ""}`}>
        <div className="admin-panel">
          <div className="admin-panel-heading"><div><span className="admin-eyebrow">CALENDAR</span><h2>Programări apropiate</h2></div><Link href="/volmeradmin/programari/">Toate programările <span aria-hidden="true">→</span></Link></div>
          <div className="admin-agenda-list">{data.upcomingAppointments.length ? data.upcomingAppointments.map((item) => <div className="admin-agenda-row" key={item.id}>
            <div className="admin-agenda-date"><strong>{dateLabel(item.appointmentDate, { day: "2-digit" })}</strong><span>{dateLabel(item.appointmentDate, { month: "short" })}</span></div>
            <div className="admin-agenda-person"><strong>{formatClientName(item)}</strong><span>{item.phone || "Telefon neînregistrat"} · {item.appointmentTime}</span></div>
            <StateBadge tone="blue">Programată</StateBadge>
          </div>) : <div className="admin-empty-inline">Nu sunt programări confirmate în următoarele 7 zile.</div>}</div>
        </div>
        {role !== "reception" && <div className="admin-panel">
          <div className="admin-panel-heading"><div><span className="admin-eyebrow">URMĂRIRE PROBE</span><h2>Termene apropiate</h2></div><Link href="/volmeradmin/probe/">Deschide <span aria-hidden="true">→</span></Link></div>
          <div className="admin-trial-alert-list">{data.trialAlerts?.length ? data.trialAlerts.map((trial) => {
            return <div className="admin-trial-alert-row" key={trial.id}>
              <span className="admin-trial-alert-icon" aria-hidden="true">◉</span>
              <div><strong>{trial.deviceBrand} {trial.deviceModel}</strong><span>{formatClientName(trial)} · {trial.phone || "fără telefon"}</span></div>
              <StateBadge tone="amber">{dateLabel(trial.trialEndDate, { day: "2-digit", month: "short" })}</StateBadge>
            </div>;
          }) : <div className="admin-empty-inline">Nu există probe active cu termen în următoarele 7 zile.</div>}</div>
        </div>}
      </section>
      <div className="admin-dashboard-footnote">Statistici calculate din înregistrările locale ale centrului de control. Programările adăugate înaintea activării bazei operaționale nu sunt importate automat.</div>
    </>}
  </>;
}

function MetricCard({ label, value, note, icon, tone }: { label: string; value: number; note: string; icon: string; tone: string }) {
  return <article className="admin-metric-card"><div className="admin-metric-top"><span>{label}</span><span className={`admin-metric-icon is-${tone}`} aria-hidden="true">{icon}</span></div><strong>{value.toLocaleString("ro-MD")}</strong><small>{note}</small></article>;
}

export function AdminQuickStats({ role }: { role: StaffRole }) {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => adminServices.dashboard.get())
      .then((value) => { if (active) setData(value); })
      .catch(() => { if (active) setError("Indicatorii operaționali nu sunt disponibili momentan."); });
    return () => { active = false; };
  }, []);
  if (error) return <div className="admin-quick-stats"><ErrorNotice message={error} /></div>;
  if (!data) return <div className="admin-quick-stats"><LoadingBlock /></div>;
  return <section className="admin-quick-stats" aria-label="Indicatori operaționali">
    <div className="admin-quick-stats-heading"><div><span className="admin-eyebrow">SITUAȚIE CURENTĂ</span><strong>Activitatea clinicii</strong></div><Link href="/volmeradmin/">Panou complet →</Link></div>
    <div className={`admin-metric-grid ${role === "admin" || role === "sysadmin" ? "is-five" : ""}`}>
      <MetricCard label="Programări" value={data.appointments30d} note="ultimele 30 de zile" icon="▦" tone="blue" />
      <MetricCard label="Următoarele 7 zile" value={data.upcomingAppointments7d} note="programări confirmate" icon="◷" tone="amber" />
      {role !== "acustic" && <MetricCard label="Vouchere emise" value={data.vouchersTotal ?? 0} note={`${data.vouchersValid ?? 0} valide`} icon="◇" tone="gold" />}
      <MetricCard label="Clienți" value={data.clientsTotal} note={`${data.clientsNew30d} noi în 30 zile`} icon="◎" tone="violet" />
      {role !== "reception" && <MetricCard label="Probe ce expiră" value={data.trialsDueSoon ?? 0} note="în următoarele 7 zile" icon="◉" tone="green" />}
    </div>
  </section>;
}

export function AdminAppointmentsPanel() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try { setAppointments((await adminServices.appointments.list()).appointments); }
    catch { setError("Programările nu sunt disponibile. Verifică dacă baza de date și schema Admin au fost configurate."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => adminServices.appointments.list())
      .then((value) => { if (active) setAppointments(value.appointments); })
      .catch(() => { if (active) setError("Programările nu sunt disponibile. Verifică dacă baza de date și schema Admin au fost configurate."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  async function setStatus(id: number, status: "completed" | "no_show") {
    try { await adminServices.appointments.updateStatus(id, status); await refresh(); }
    catch { setError("Nu am putut actualiza statutul programării."); }
  }
  return <>
    <PageHeading eyebrow="ACTIVITATE · CALENDAR" title="Programări" description="Programări online înregistrate și urmărirea rezultatului consultației." action={<button className="admin-button is-secondary" onClick={() => void refresh()}>Actualizează</button>} />
    {error && <ErrorNotice message={error} onRetry={() => void refresh()} />}
    <div className="admin-panel admin-table-panel"><div className="admin-panel-heading"><div><span className="admin-eyebrow">AGENDA LOCALĂ</span><h2>Programări recente și viitoare</h2></div><StateBadge tone="blue">{appointments.length} înregistrări</StateBadge></div>
      {loading ? <LoadingBlock /> : appointments.length ? <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Client</th><th>Data și ora</th><th>Programarea este pentru</th><th>Stare</th><th>Acțiune</th></tr></thead><tbody>{appointments.map((item) => <tr key={item.id}>
        <td><strong>{formatClientName(item)}</strong><small>{item.phone || "Fără telefon"}</small></td>
        <td>{dateLabel(item.appointmentDate)}<small>{item.appointmentTime}</small></td>
        <td>{item.appointmentFor === "parent" ? "Părinte" : "Client"}</td>
        <td><AppointmentBadge status={item.status} /></td>
        <td>{item.status === "scheduled" ? <div className="admin-row-actions"><button className="admin-text-action" onClick={() => void setStatus(item.id, "completed")}>Finalizată</button><button className="admin-text-action is-muted" onClick={() => void setStatus(item.id, "no_show")}>Nu s-a prezentat</button></div> : <span className="admin-muted">—</span>}</td>
      </tr>)}</tbody></table></div> : <div className="admin-empty-state"><strong>Încă nu sunt programări în acest interval.</strong><span>Programările noi de pe website vor apărea aici după importarea schemei operaționale.</span></div>}
    </div>
  </>;
}

function AppointmentBadge({ status }: { status: Appointment["status"] }) {
  const labels = { scheduled: "Programată", completed: "Finalizată", cancelled: "Anulată", no_show: "Absent" };
  const tones = { scheduled: "blue", completed: "green", cancelled: "red", no_show: "amber" } as const;
  return <StateBadge tone={tones[status]}>{labels[status]}</StateBadge>;
}

export { ClientManagementPanel as AdminClientsPanel } from "@/components/admin/ClientManagementPanel";

export function AdminTrialsPanel() {
  const [trials, setTrials] = useState<Trial[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [filter, setFilter] = useState<"all" | Trial["status"]>("all");
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async (status = filter) => {
    setLoading(true); setError("");
    try { setTrials((await adminServices.trials.list(status)).trials); }
    catch { setError("Datele probelor nu sunt disponibile. Verifică schema bazei operaționale."); }
    finally { setLoading(false); }
  }, [filter]);
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => adminServices.trials.list("all"))
      .then((value) => { if (active) setTrials(value.trials); })
      .catch(() => { if (active) setError("Datele probelor nu sunt disponibile. Verifică schema bazei operaționale."); })
      .finally(() => { if (active) setLoading(false); });
    adminServices.clients.list("", "all").then((value) => { if (active) setClients(value.clients); }).catch(() => {});
    return () => { active = false; };
  }, []);
  async function saveStatus(id: number, status: Trial["status"]) {
    try { await adminServices.trials.update(id, { status }); await refresh(); }
    catch { setError("Nu am putut actualiza perioada de probă."); }
  }
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Chisinau", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const activeCount = trials.filter((trial) => trial.status === "active").length;
  const dueCount = trials.filter((trial) => trial.status === "active" && trial.trialEndDate >= today && trial.trialEndDate <= addDays(today, 6)).length;
  return <>
    <PageHeading eyebrow="ECHIPAMENTE · ÎNCERCĂRI" title="Aparate în probă" description="Urmărește aparatul, clientul și data de returnare; termenele apropiate apar în tabloul principal." action={<button className="admin-button is-primary" onClick={() => setShowForm((value) => !value)}>{showForm ? "Închide" : "+ Înregistrează probă"}</button>} />
    {error && <ErrorNotice message={error} onRetry={() => void refresh()} />}
    <div className="admin-mini-metrics"><MetricCard label="Active" value={activeCount} note="în lista afișată" icon="◉" tone="blue" /><MetricCard label="Termen în 7 zile" value={dueCount} note="necesită urmărire" icon="◷" tone="amber" /><MetricCard label="Istoric păstrat" value={trials.filter((trial) => trial.status !== "active").length} note="returnate sau achiziționate" icon="✓" tone="green" /></div>
    {showForm && <TrialForm clients={clients} onSaved={async () => { setShowForm(false); await refresh(); }} onCancel={() => setShowForm(false)} />}
    <section className="admin-panel admin-table-panel"><div className="admin-panel-heading"><div><span className="admin-eyebrow">ÎNREGISTRĂRI</span><h2>Perioade de probă</h2></div><select className="admin-filter-select" value={filter} onChange={(event) => { const nextFilter = event.target.value as "all" | Trial["status"]; setFilter(nextFilter); void refresh(nextFilter); }} aria-label="Filtrează după stare"><option value="all">Toate stările</option><option value="active">Active</option><option value="returned">Returnate</option><option value="purchased">Achiziționate</option><option value="cancelled">Anulate</option></select></div>
      {loading ? <LoadingBlock /> : trials.length ? <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Client</th><th>Aparat</th><th>Perioada de probă</th><th>Stare / termen</th><th>Actualizare</th></tr></thead><tbody>{trials.map((trial) => {
        const dueSoon = trial.status === "active" && trial.trialEndDate >= today && trial.trialEndDate <= addDays(today, 6);
        return <tr key={trial.id}><td><strong>{formatClientName(trial)}</strong><small>{trial.phone || "Fără telefon"}</small></td><td><strong>{trial.deviceBrand} {trial.deviceModel}</strong><small>{trial.serialNumber ? `Serie: ${trial.serialNumber}` : "Serie nespecificată"}</small></td><td>{dateLabel(trial.trialStartDate)}<small>până la {dateLabel(trial.trialEndDate)}</small></td><td><StateBadge tone={dueSoon ? "amber" : trial.status === "active" ? "blue" : "green"}>{dueSoon ? "Se apropie termenul" : trialStatusLabel(trial.status)}</StateBadge></td><td>{trial.status === "active" ? <select className="admin-row-select" defaultValue="active" onChange={(event) => void saveStatus(trial.id, event.target.value as Trial["status"])} aria-label={`Actualizează proba ${trial.deviceModel}`}><option value="active">Activă</option><option value="returned">Returnată</option><option value="purchased">Achiziționată</option><option value="cancelled">Anulată</option></select> : <span className="admin-muted">{trialStatusLabel(trial.status)}</span>}</td></tr>;
      })}</tbody></table></div> : <div className="admin-empty-state"><strong>Nu există perioade de probă.</strong><span>Înregistrează prima probă ca să urmărești aparatul și termenul de returnare.</span></div>}
    </section>
  </>;
}

function TrialForm({ clients, onSaved, onCancel }: { clients: Client[]; onSaved: () => void; onCancel: () => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    try { await adminServices.trials.create(payload); onSaved(); }
    catch (cause) { setError(cause instanceof Error && cause.message === "client_not_found" ? "Selectează un client valid." : "Verifică datele probei și încearcă din nou."); }
    finally { setBusy(false); }
  }
  return <form className="admin-panel admin-edit-form" onSubmit={(event) => void submit(event)}><div className="admin-panel-heading"><div><span className="admin-eyebrow">PROBĂ NOUĂ</span><h2>Aparat și perioadă</h2></div></div>
    {!clients.length && <div className="admin-callout is-warn">Adaugă mai întâi clientul în secțiunea Clienți.</div>}
    <div className="admin-form-grid"><label className="is-wide">Client<select name="clientId" required defaultValue=""><option value="" disabled>Alege clientul</option>{clients.map((client) => <option value={client.id} key={client.id}>{client.firstName} {client.lastName} · {client.phone}</option>)}</select></label><label>Brand<input name="deviceBrand" required maxLength={100} placeholder="ex. Unitron" /></label><label>Model<input name="deviceModel" required maxLength={120} placeholder="Modelul aparatului" /></label><label>Număr de serie <span>(opțional)</span><input name="serialNumber" maxLength={120} /></label><label>Începutul probei<input name="startDate" type="date" required defaultValue={currentDate()} /></label><label>Termenul de returnare<input name="endDate" type="date" required /></label><label className="is-wide">Notițe administrative<textarea name="notes" rows={3} maxLength={2000} placeholder="De exemplu: accesorii date împreună cu aparatul. Evitați detaliile medicale sensibile." /></label></div>
    {error && <ErrorNotice message={error} />}
    <div className="admin-form-actions"><button type="button" className="admin-button is-secondary" onClick={onCancel}>Anulează</button><button className="admin-button is-primary" disabled={busy || !clients.length}>{busy ? "Se înregistrează…" : "Salvează proba"}</button></div>
  </form>;
}

function trialStatusLabel(status: Trial["status"]) {
  return { active: "Activă", returned: "Returnată", purchased: "Achiziționată", cancelled: "Anulată" }[status];
}

function currentDate() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Chisinau", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function addDays(isoDate: string, days: number) {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}
