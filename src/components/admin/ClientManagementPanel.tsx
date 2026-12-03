"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { adminServices } from "@/lib/admin/services";
import { createDemoClientProfile, type DemoClientProfile } from "@/lib/admin/demo-client";
import { sortTimelineNewestFirst, type ClientCategory, type TimelineEvent } from "@/lib/admin/client-domain";
import type { AdminClient, AdminClientDetailsResponse, AdminClientListResponse } from "@/lib/admin/contracts";
import { canViewClientNotes, type StaffRole } from "@/lib/admin/permissions";

type ProfileTab = "general" | "anamnesis" | "aids" | "consultations" | "trials" | "timeline";
type CategoryFilter = ClientCategory | "all";

const categoryLabels: Record<CategoryFilter, string> = {
  all: "Toți clienții",
  consulted: "Clienți consultați",
  fitted: "Clienți protezați",
  unconsulted: "Neconsultați",
};

const tabs: Array<{ id: ProfileTab; label: string; clinical?: boolean }> = [
  { id: "general", label: "General" },
  { id: "anamnesis", label: "Anamneză", clinical: true },
  { id: "aids", label: "Aparate cumpărate", clinical: true },
  { id: "consultations", label: "Consultații" },
  { id: "trials", label: "Probe", clinical: true },
  { id: "timeline", label: "Istoric", clinical: true },
];

export function ClientManagementPanel({ role }: { role: StaffRole }) {
  const clinicalAccess = canViewClientNotes(role);
  const [list, setList] = useState<AdminClientListResponse>({ clients: [], counts: { consulted: 0, fitted: 0, unconsulted: 0 } });
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [details, setDetails] = useState<AdminClientDetailsResponse | null>(null);
  const [activeTab, setActiveTab] = useState<ProfileTab>("general");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetailsFor, setLoadingDetailsFor] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [showClientForm, setShowClientForm] = useState(false);
  const [demo, setDemo] = useState<DemoClientProfile | null>(null);

  const refresh = useCallback(async () => {
    setLoadingList(true);
    setError("");
    try {
      const result = await adminServices.clients.list(search, category);
      setList(result);
      setSelectedId((current) => current && result.clients.some((client) => client.id === current) ? current : result.clients[0]?.id ?? null);
    } catch {
      setError("Lista clienților nu este disponibilă momentan. Încearcă din nou.");
    } finally {
      setLoadingList(false);
    }
  }, [category, search]);

  useEffect(() => { void Promise.resolve().then(refresh); }, [refresh]);

  useEffect(() => {
    if (demo || selectedId === null) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) setLoadingDetailsFor(selectedId);
      return adminServices.clients.get(selectedId);
    })
      .then((result) => { if (active) setDetails(result); })
      .catch(() => { if (active) { setDetails(null); setError("Fișa clientului nu este disponibilă momentan."); } })
      .finally(() => { if (active) setLoadingDetailsFor((current) => current === selectedId ? null : current); });
    return () => { active = false; };
  }, [demo, selectedId]);

  const selectedDetails = details?.client.id === selectedId ? details : null;
  const loadingDetails = !demo && selectedId !== null && (loadingDetailsFor === selectedId || (!selectedDetails && !error));
  const activeClient = demo?.client ?? selectedDetails?.client ?? list.clients.find((client) => client.id === selectedId) ?? null;
  const visibleTabs = tabs.filter((tab) => !tab.clinical || clinicalAccess);
  const counts = list.counts;

  function openDemo() {
    setDemo(createDemoClientProfile());
    setSelectedId(null);
    setActiveTab("general");
    setError("");
  }

  function closeDemo() {
    setDemo(null);
    setSelectedId(list.clients[0]?.id ?? null);
    setActiveTab("general");
  }

  async function createClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const firstName = String(form.get("firstName") ?? "").trim();
    const lastName = String(form.get("lastName") ?? "").trim();
    const phone = String(form.get("phone") ?? "").trim();
    const email = String(form.get("email") ?? "").trim() || null;
    const preferredLocale = form.get("preferredLocale") === "ru" ? "ru" : "ro";
    const notes = clinicalAccess ? String(form.get("notes") ?? "").trim() || null : null;
    try {
      const result = await adminServices.clients.create({ firstName, lastName, phone, email, preferredLocale, notes });
      setShowClientForm(false);
      setCategory("all");
      setSearch("");
      setSelectedId(result.id);
    } catch {
      setError("Nu am putut crea fișa. Verifică numărul de telefon și încearcă din nou.");
    }
  }

  return <>
    <header className="admin-page-heading">
      <div><span className="admin-eyebrow">FIȘE · RELAȚIA CU CLIENȚII</span><h1>Clienți</h1><p>O singură fișă per persoană, cu categorii calculate automat din consultații și achiziții.</p></div>
      <div className="admin-heading-actions">
        {clinicalAccess && <button className="admin-button is-secondary" type="button" onClick={openDemo}>Deschide fișa demo</button>}
        {!demo && <button className="admin-button is-primary" type="button" onClick={() => setShowClientForm((current) => !current)}>{showClientForm ? "Închide" : "+ Client nou"}</button>}
      </div>
    </header>

    {error && <div className="admin-callout is-error" role="alert">{error}<button type="button" onClick={() => void refresh()}>Reîncearcă</button></div>}
    {demo && <div className="admin-callout is-demo" role="status"><strong>Mod demonstrativ · date fictive</strong><span>Modificările din această fișă există doar în memoria paginii. Nu se salvează în baza de date și se șterg la reîncărcare.</span><button type="button" onClick={closeDemo}>Închide demo</button></div>}

    {showClientForm && !demo && <form className="admin-panel admin-edit-form" onSubmit={(event) => void createClient(event)}>
      <div className="admin-panel-heading"><div><span className="admin-eyebrow">FIȘĂ NOUĂ</span><h2>Date de contact</h2></div></div>
      <div className="admin-form-grid"><label>Prenume<input name="firstName" autoComplete="given-name" required maxLength={80} /></label><label>Nume<input name="lastName" autoComplete="family-name" required maxLength={120} /></label><label>Telefon<input name="phone" type="tel" autoComplete="tel" required maxLength={20} placeholder="+373…" /></label><label>Email <span>(opțional)</span><input name="email" type="email" autoComplete="email" maxLength={254} /></label><label>Limba preferată<select name="preferredLocale" defaultValue="ro"><option value="ro">Română</option><option value="ru">Русский</option></select></label>{clinicalAccess && <label className="is-wide">Notă administrativă<textarea name="notes" rows={2} maxLength={2000} /></label>}</div>
      <div className="admin-form-actions"><button className="admin-button is-primary">Creează fișa</button></div>
    </form>}

    {!demo && <div className="admin-client-category-tabs" role="tablist" aria-label="Categorii clienți">
      {(["consulted", "fitted", "unconsulted", "all"] as CategoryFilter[]).map((item) => <button key={item} type="button" role="tab" aria-selected={category === item} className={category === item ? "is-active" : ""} onClick={() => setCategory(item)}><span>{categoryLabels[item]}</span><strong>{item === "all" ? Object.values(counts).reduce((sum, value) => sum + value, 0) : counts[item]}</strong></button>)}
    </div>}

    <div className={`admin-client-layout ${demo ? "is-demo" : ""}`}>
      {!demo && <section className="admin-panel admin-client-list" aria-label="Lista clienților">
        <form className="admin-search-form" onSubmit={(event) => { event.preventDefault(); setSearch(searchText.trim()); }}><input aria-label="Caută după nume, telefon sau email" placeholder="Nume, telefon sau email" value={searchText} onChange={(event) => setSearchText(event.target.value)} /><button className="admin-button is-secondary">Caută</button></form>
        <div className="admin-client-list-header">{loadingList ? "Se încarcă…" : `${list.clients.length} fișe afișate`}</div>
        {loadingList ? <div className="admin-loading"><span className="admin-spinner" />Se încarcă lista…</div> : list.clients.length ? list.clients.map((client) => <button key={client.id} type="button" className={`admin-client-row ${client.id === selectedId ? "is-selected" : ""}`} onClick={() => { setSelectedId(client.id); setActiveTab("general"); }}>
          <span className="admin-client-avatar">{client.firstName.slice(0, 1)}{client.lastName.slice(0, 1)}</span><span><strong>{client.firstName} {client.lastName}</strong><small>{client.phone} · {categoryLabels[client.category]}</small></span><span className="admin-client-chevron" aria-hidden="true">›</span>
        </button>) : <div className="admin-empty-state"><strong>Nu am găsit fișe în această categorie.</strong><span>Clienții fără consultații rămân accesibili în fila „Neconsultați” și pot fi găsiți prin căutare.</span></div>}
      </section>}

      <section className="admin-panel admin-client-detail" aria-label="Profil client">
        {loadingDetails && !demo ? <div className="admin-loading"><span className="admin-spinner" />Se încarcă fișa…</div> : activeClient ? <>
          <div className="admin-client-profile"><span className="admin-client-avatar is-large">{activeClient.firstName.slice(0, 1)}{activeClient.lastName.slice(0, 1)}</span><div><span className="admin-eyebrow">{demo ? "CLIENT FICTIV · DEMO" : "PROFIL CLIENT"}</span><h2>{activeClient.firstName} {activeClient.lastName}</h2><small>{categoryLabels[activeClient.category]} · Fișă creată {formatDate(activeClient.createdAt)}</small></div></div>
          <div className="admin-profile-tabs" role="tablist" aria-label="Secțiuni profil client">{visibleTabs.map((tab) => <button key={tab.id} role="tab" type="button" aria-selected={activeTab === tab.id} className={activeTab === tab.id ? "is-active" : ""} onClick={() => setActiveTab(tab.id)}>{tab.label}</button>)}</div>
          {demo ? <DemoProfileTab profile={demo} tab={activeTab} onChange={setDemo} /> : <RealProfileTab role={role} details={details} client={activeClient} tab={activeTab} />}
        </> : <div className="admin-empty-state"><strong>{demo ? "Fișa demonstrativă nu este disponibilă." : "Selectează un client"}</strong><span>{demo ? "Închide demo-ul și deschide-l din nou." : "Alege o fișă din listă pentru a vedea informațiile de contact și istoricul disponibil."}</span></div>}
      </section>
    </div>
  </>;
}

function RealProfileTab({ role, details, client, tab }: { role: StaffRole; details: AdminClientDetailsResponse | null; client: AdminClient; tab: ProfileTab }) {
  const canSeeClinical = canViewClientNotes(role);
  if (tab === "general") return <dl className="admin-client-fields">
    <Field label="Prenume și nume" value={`${client.firstName} ${client.lastName}`} /><Field label="Data nașterii" value="Nu este disponibilă în registrul actual" />
    <Field label="Telefon" value={client.phone} href={`tel:${client.phone}`} /><Field label="Email" value={client.email ?? "Neînregistrat"} href={client.email ? `mailto:${client.email}` : undefined} />
    <Field label="Limba preferată" value={client.preferredLocale === "ru" ? "Русский" : "Română"} /><Field label="Sursa fișei" value={client.source === "website" ? "Programare online" : "Adăugată de personal"} />
    <Field label="Consultații finalizate" value={String(client.consultationCount)} /><Field label="Aparate achiziționate" value={String(client.purchaseCount)} />
    {canSeeClinical && <Field wide label="Notă administrativă existentă" value={client.notes ?? "Fără notițe."} />}
    <div className="admin-profile-data-note">Data nașterii, anamneza și istoricul aparatelor cumpărate vor fi disponibile după conectarea la API-ul Django. Datele clinice nu se salvează în MariaDB-ul actual.</div>
  </dl>;
  if (tab === "anamnesis") return <div className="admin-profile-section"><h3>Anamneză</h3><div className="admin-callout is-warn">Introducerea datelor clinice este dezactivată pentru fișele reale până la activarea și verificarea backendului Django. Folosește fișa demo cu date fictive pentru a previzualiza formularul.</div></div>;
  if (tab === "aids") return <div className="admin-profile-section"><h3>Aparate cumpărate</h3><p>Registrul curent nu conține entitatea de achiziție. După conectarea Django vor apărea modelul, partea, seria, data achiziției, prețul și garanția.</p><span className="admin-muted">Număr derivat momentan din probele marcate „Achiziționată”: {client.purchaseCount}</span></div>;
  if (tab === "consultations") return <div className="admin-profile-section"><h3>Consultații și programări</h3>{details?.appointments.length ? <HistoryList items={details.appointments.map((item) => ({ date: item.appointmentDate, title: item.status === "completed" ? "Consultație finalizată" : `Programare · ${appointmentStatus(item.status)}`, detail: `${item.appointmentTime} · ${item.appointmentFor === "parent" ? "Pentru părinte" : "Pentru client"}`, note: canSeeClinical ? item.internalNote : null }))} /> : <p>Nu există consultații sau programări asociate acestei fișe.</p>}</div>;
  if (tab === "trials") return <div className="admin-profile-section"><h3>Istoricul aparatelor în probă</h3>{details?.trials.length ? <HistoryList items={details.trials.map((item) => ({ date: item.trialStartDate, title: `${item.deviceBrand} ${item.deviceModel}`, detail: `${dateLabel(item.trialStartDate)} – ${dateLabel(item.trialEndDate)} · ${trialStatus(item.status)}`, note: item.serialNumber ? `Serie: ${item.serialNumber}` : item.notes }))} /> : <p>Nu există perioade de probă asociate acestei fișe.</p>}</div>;
  return <RealTimeline details={details} client={client} canSeeClinical={canSeeClinical} />;
}

function DemoProfileTab({ profile, tab, onChange }: { profile: DemoClientProfile; tab: ProfileTab; onChange: (next: DemoClientProfile) => void }) {
  if (tab === "general") return <dl className="admin-client-fields">
    <Field label="Prenume și nume" value={`${profile.client.firstName} ${profile.client.lastName}`} /><Field label="Data nașterii" value={dateLabel(profile.client.birthDate ?? "")} />
    <Field label="Telefon fictiv" value={profile.client.phone} /><Field label="Email fictiv" value={profile.client.email ?? "—"} />
    <Field label="Limba preferată" value={profile.client.preferredLocale === "ru" ? "Русский" : "Română"} /><Field label="Creată la" value={formatDate(profile.client.createdAt)} />
    <Field label="Categorie calculată" value={categoryLabels[profile.client.category]} /><Field label="Consultații finalizate" value={String(profile.client.consultationCount)} />
    <Field label="Aparate cumpărate" value={String(profile.client.purchaseCount)} /><Field wide label="Notițe administrative demo" value={profile.administrativeNotes} />
    <div className="admin-profile-data-note">Aceste date sunt exemple fictive, create pentru previzualizarea interfeței.</div>
  </dl>;
  if (tab === "anamnesis") return <DemoAnamnesisTab profile={profile} onChange={onChange} />;
  if (tab === "aids") return <DemoAidsTab profile={profile} onChange={onChange} />;
  if (tab === "consultations") return <div className="admin-profile-section"><h3>Consultații demonstrative</h3><HistoryList items={profile.appointments.map((item) => ({ date: item.date, title: item.status === "completed" ? "Consultație finalizată" : `Programare · ${appointmentStatus(item.status)}`, detail: `${item.time} · ${item.appointmentFor === "parent" ? "Pentru părinte" : "Pentru client"}`, note: item.internalNote }))} /></div>;
  if (tab === "trials") return <DemoTrialsTab profile={profile} onChange={onChange} />;
  return <div className="admin-profile-section"><h3>Istoric complet</h3><HistoryList items={sortTimelineNewestFirst(profile.timeline).map((item) => ({ date: item.occurredAt, title: timelineLabel(item.category), detail: item.description, note: item.actor ? `Înregistrat de ${item.actor}` : null }))} /></div>;
}

function DemoAnamnesisTab({ profile, onChange }: { profile: DemoClientProfile; onChange: (next: DemoClientProfile) => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const nextId = nextDemoId(profile);
    const record = {
      id: nextId, clientId: profile.client.id, createdAt: new Date().toISOString(), createdBy: "Demo Acustic",
      reason: stringField(values.reason), onsetAndCourse: stringField(values.onsetAndCourse), affectedEar: stringField(values.affectedEar) as "left" | "right" | "both" | "unknown",
      tinnitus: stringField(values.tinnitus), vertigo: stringField(values.vertigo), otalgia: stringField(values.otalgia), entHistory: stringField(values.entHistory), surgeries: stringField(values.surgeries), noiseExposure: stringField(values.noiseExposure), associatedConditionsAndMedication: stringField(values.associatedConditionsAndMedication), priorHearingAidExperience: stringField(values.priorHearingAidExperience), communicationDifficulties: stringField(values.communicationDifficulties), patientExpectations: stringField(values.patientExpectations), audiologistObservations: stringField(values.audiologistObservations),
    } satisfies DemoClientProfile["anamneses"][number];
    onChange({ ...profile, anamneses: [record, ...profile.anamneses], timeline: prependEvent(profile, "anamnesis", "A fost adăugată o anamneză demonstrativă", nextId) });
    event.currentTarget.reset();
  }
  const latest = profile.anamneses[0];
  return <div className="admin-profile-section"><div className="admin-panel-heading"><div><span className="admin-eyebrow">DOAR DATE FICTIVE</span><h3>Anamneză structurată</h3></div><span className="admin-badge is-blue">{profile.anamneses.length} înregistrări</span></div>
    <form className="admin-demo-form" onSubmit={submit}>
      <label className="is-wide">Motivul prezentării<textarea name="reason" required maxLength={4000} defaultValue={latest?.reason} /></label>
      <label>Evoluția și debutul<textarea name="onsetAndCourse" maxLength={4000} defaultValue={latest?.onsetAndCourse} /></label>
      <label>Ureche afectată<select name="affectedEar" defaultValue={latest?.affectedEar ?? "unknown"}><option value="left">Stânga</option><option value="right">Dreapta</option><option value="both">Ambele</option><option value="unknown">Necunoscut</option></select></label>
      <label>Tinitus<textarea name="tinnitus" maxLength={2000} defaultValue={latest?.tinnitus} /></label><label>Vertij<textarea name="vertigo" maxLength={2000} defaultValue={latest?.vertigo} /></label><label>Otalgie<textarea name="otalgia" maxLength={2000} defaultValue={latest?.otalgia} /></label>
      <label>Antecedente ORL<textarea name="entHistory" maxLength={4000} defaultValue={latest?.entHistory} /></label><label>Intervenții chirurgicale<textarea name="surgeries" maxLength={4000} defaultValue={latest?.surgeries} /></label><label>Expunere la zgomot<textarea name="noiseExposure" maxLength={4000} defaultValue={latest?.noiseExposure} /></label>
      <label className="is-wide">Afecțiuni asociate și medicație<textarea name="associatedConditionsAndMedication" maxLength={4000} defaultValue={latest?.associatedConditionsAndMedication} /></label><label>Experiență cu aparate auditive<textarea name="priorHearingAidExperience" maxLength={4000} defaultValue={latest?.priorHearingAidExperience} /></label><label>Dificultăți de comunicare<textarea name="communicationDifficulties" maxLength={4000} defaultValue={latest?.communicationDifficulties} /></label><label>Așteptările clientului<textarea name="patientExpectations" maxLength={4000} defaultValue={latest?.patientExpectations} /></label><label>Observațiile audiologului<textarea name="audiologistObservations" maxLength={4000} defaultValue={latest?.audiologistObservations} /></label>
      <div className="admin-form-actions is-wide"><button className="admin-button is-primary">Adaugă înregistrare demo</button></div>
    </form>
    <HistoryList items={profile.anamneses.map((item) => ({ date: item.createdAt, title: `Anamneză · ${item.affectedEar === "both" ? "ambele urechi" : item.affectedEar === "left" ? "urechea stângă" : item.affectedEar === "right" ? "urechea dreaptă" : "ureche nespecificată"}`, detail: item.reason, note: `Înregistrată de ${item.createdBy}` }))} />
  </div>;
}

function DemoAidsTab({ profile, onChange }: { profile: DemoClientProfile; onChange: (next: DemoClientProfile) => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    addDemoPurchase(profile, onChange, {
      brand: stringField(values.brand), model: stringField(values.model), serialNumber: stringField(values.serialNumber) || null,
      ear: stringField(values.ear) as "left" | "right", purchaseDate: stringField(values.purchaseDate),
      price: { amount: Number(values.price), currency: "MDL" }, warrantyUntil: stringField(values.warrantyUntil) || null,
      status: "active", notes: stringField(values.notes) || null,
    });
    event.currentTarget.reset();
  }
  return <div className="admin-profile-section"><div className="admin-panel-heading"><div><span className="admin-eyebrow">DEMO LOCAL</span><h3>Aparate cumpărate</h3></div><span className="admin-badge is-green">{profile.hearingAids.length} înregistrări</span></div>
    <form className="admin-demo-form" onSubmit={submit}><label>Brand<input name="brand" required maxLength={100} /></label><label>Model<input name="model" required maxLength={120} /></label><label>Număr de serie<input name="serialNumber" maxLength={120} /></label><label>Ureche<select name="ear" defaultValue="left"><option value="left">Stânga</option><option value="right">Dreapta</option></select></label><label>Data achiziției<input name="purchaseDate" type="date" required defaultValue={todayIso()} /></label><label>Preț (MDL)<input name="price" type="number" min="0" step="0.01" required /></label><label>Garanție până la<input name="warrantyUntil" type="date" /></label><label>Notițe administrative<input name="notes" maxLength={2000} /></label><div className="admin-form-actions is-wide"><button className="admin-button is-primary">Adaugă achiziție fictivă</button></div></form>
    {profile.hearingAids.length ? <HistoryList items={profile.hearingAids.map((item) => ({ date: item.purchaseDate, title: `${item.brand} ${item.model}`, detail: `${item.ear === "left" ? "Stânga" : "Dreapta"} · ${item.price.amount.toLocaleString("ro-MD")} ${item.price.currency}${item.serialNumber ? ` · Serie: ${item.serialNumber}` : ""}`, note: item.warrantyUntil ? `Garanție până la ${dateLabel(item.warrantyUntil)}` : item.notes }))} /> : <p>Nu există achiziții în această fișă demo.</p>}
  </div>;
}

function DemoTrialsTab({ profile, onChange }: { profile: DemoClientProfile; onChange: (next: DemoClientProfile) => void }) {
  function createTrial(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const id = nextDemoId(profile);
    const trial = { id, clientId: profile.client.id, brand: stringField(values.brand), model: stringField(values.model), serialNumber: stringField(values.serialNumber) || null, ear: stringField(values.ear) as "left" | "right" | "both" | "unknown", startDate: stringField(values.startDate), endDate: stringField(values.endDate), notes: stringField(values.notes) || null, status: "active" as const, createdAt: new Date().toISOString(), createdBy: "Demo Acustic", convertedHearingAidId: null };
    onChange({ ...profile, trials: [trial, ...profile.trials], timeline: prependEvent(profile, "trial", `A început proba pentru ${trial.brand} · ${trial.model}`, id) });
    event.currentTarget.reset();
  }
  function convert(trialId: number) {
    const trial = profile.trials.find((item) => item.id === trialId);
    if (!trial || trial.status !== "active") return;
    const id = nextDemoId(profile);
    const purchase = { id, clientId: profile.client.id, sourceTrialId: trialId, brand: trial.brand, model: trial.model, serialNumber: trial.serialNumber, ear: trial.ear === "right" ? "right" as const : "left" as const, purchaseDate: todayIso(), price: { amount: 1000, currency: "MDL" as const }, warrantyUntil: null, status: "active" as const, notes: "Achiziție demonstrativă prin conversia probei.", createdAt: new Date().toISOString(), createdBy: "Demo Acustic" };
    const next = { ...profile, trials: profile.trials.map((item) => item.id === trialId ? { ...item, status: "purchased" as const, convertedHearingAidId: id } : item), hearingAids: [...profile.hearingAids, purchase] };
    next.client = { ...next.client, category: "fitted", purchaseCount: next.hearingAids.length };
    next.timeline = sortTimelineNewestFirst([...profile.timeline, { id: id + 10000, occurredAt: purchase.createdAt, category: "hearing_aid", description: `${trial.brand} ${trial.model} · probă convertită în achiziție`, actor: "Demo Acustic", relatedId: id }]);
    onChange(next);
  }
  return <div className="admin-profile-section"><div className="admin-panel-heading"><div><span className="admin-eyebrow">DEMO LOCAL</span><h3>Perioade de probă</h3></div><span className="admin-badge is-blue">{profile.trials.length} înregistrări</span></div>
    <form className="admin-demo-form" onSubmit={createTrial}><label>Brand<input name="brand" required maxLength={100} /></label><label>Model<input name="model" required maxLength={120} /></label><label>Serie<input name="serialNumber" maxLength={120} /></label><label>Ureche<select name="ear" defaultValue="unknown"><option value="left">Stânga</option><option value="right">Dreapta</option><option value="both">Ambele</option><option value="unknown">Nespecificată</option></select></label><label>Început<input name="startDate" type="date" required defaultValue={todayIso()} /></label><label>Termen<input name="endDate" type="date" required /></label><label className="is-wide">Notițe<textarea name="notes" maxLength={2000} /></label><div className="admin-form-actions is-wide"><button className="admin-button is-primary">Adaugă probă fictivă</button></div></form>
    {profile.trials.map((trial) => <div className="admin-demo-record" key={trial.id}><div><strong>{trial.brand} {trial.model}</strong><small>{dateLabel(trial.startDate)} – {dateLabel(trial.endDate)} · {trialStatus(trial.status)}{trial.serialNumber ? ` · Serie ${trial.serialNumber}` : ""}</small>{trial.notes && <small>{trial.notes}</small>}</div>{trial.status === "active" && <button className="admin-button is-secondary" type="button" onClick={() => convert(trial.id)}>Marchează achiziția</button>}</div>)}
  </div>;
}

function RealTimeline({ details, client, canSeeClinical }: { details: AdminClientDetailsResponse | null; client: AdminClient; canSeeClinical: boolean }) {
  const events = useMemo(() => {
    const result: TimelineEvent[] = [];
    for (const appointment of details?.appointments ?? []) result.push({ id: appointment.id * 10 + 1, occurredAt: `${appointment.appointmentDate}T${appointment.appointmentTime}:00Z`, category: appointment.status === "completed" ? "consultation" : "appointment", description: appointment.status === "completed" ? "Consultație finalizată" : `Programare · ${appointmentStatus(appointment.status)}`, actor: null, relatedId: appointment.id });
    if (canSeeClinical) for (const trial of details?.trials ?? []) result.push({ id: trial.id * 10 + 2, occurredAt: `${trial.trialStartDate}T09:00:00Z`, category: "trial", description: `Proba ${trial.deviceBrand} ${trial.deviceModel} · ${trialStatus(trial.status)}`, actor: trial.createdBy, relatedId: trial.id });
    result.push({ id: -client.id, occurredAt: client.createdAt, category: "client", description: "Fișa clientului a fost creată", actor: null, relatedId: client.id });
    return sortTimelineNewestFirst(result);
  }, [canSeeClinical, client.createdAt, client.id, details]);
  return <div className="admin-profile-section"><h3>Istoric disponibil</h3><p>Istoricul este construit din programări și probele deja înregistrate în sistemul actual. Anamneze și aparate cumpărate vor apărea după activarea Django.</p><HistoryList items={events.map((item) => ({ date: item.occurredAt, title: timelineLabel(item.category), detail: item.description, note: item.actor ? `Înregistrat de ${item.actor}` : null }))} /></div>;
}

function addDemoPurchase(profile: DemoClientProfile, onChange: (next: DemoClientProfile) => void, fields: Omit<DemoClientProfile["hearingAids"][number], "id" | "clientId" | "sourceTrialId" | "createdAt" | "createdBy">) {
  const id = nextDemoId(profile);
  const purchase = { ...fields, id, clientId: profile.client.id, sourceTrialId: null, createdAt: new Date().toISOString(), createdBy: "Demo Acustic" };
  const next = { ...profile, hearingAids: [...profile.hearingAids, purchase] };
  next.client = { ...next.client, category: "fitted", purchaseCount: next.hearingAids.length };
  next.timeline = sortTimelineNewestFirst([...profile.timeline, { id: id + 10000, occurredAt: purchase.createdAt, category: "hearing_aid", description: `A fost înregistrată achiziția demo ${purchase.brand} · ${purchase.model}`, actor: purchase.createdBy, relatedId: id }]);
  onChange(next);
}

function prependEvent(profile: DemoClientProfile, category: TimelineEvent["category"], description: string, relatedId: number): TimelineEvent[] {
  return sortTimelineNewestFirst([...profile.timeline, { id: relatedId + 10000, occurredAt: new Date().toISOString(), category, description, actor: "Demo Acustic", relatedId }]);
}

function nextDemoId(profile: DemoClientProfile): number {
  const ids = [0, ...profile.timeline.map((item) => item.id), ...profile.anamneses.map((item) => item.id), ...profile.hearingAids.map((item) => item.id), ...profile.trials.map((item) => item.id)];
  return Math.max(...ids) + 1;
}

function Field({ label, value, href, wide = false }: { label: string; value: string; href?: string; wide?: boolean }) {
  return <div className={wide ? "is-notes" : undefined}><dt>{label}</dt><dd>{href ? <a href={href}>{value}</a> : value}</dd></div>;
}

function HistoryList({ items }: { items: Array<{ date: string; title: string; detail: string; note?: string | null }> }) {
  if (!items.length) return <div className="admin-empty-inline">Nu există înregistrări.</div>;
  return <div className="admin-profile-history">{items.map((item, index) => <article key={`${item.date}-${index}`}><time>{formatDate(item.date)}</time><div><strong>{item.title}</strong><p>{item.detail}</p>{item.note && <small>{item.note}</small>}</div></article>)}</div>;
}

function dateLabel(value: string): string {
  if (!value) return "Neînregistrată";
  const date = new Date(`${value.slice(0, 10)}T12:00:00Z`);
  return Number.isNaN(date.getTime()) ? "Neînregistrată" : new Intl.DateTimeFormat("ro-MD", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Chisinau" }).format(date);
}

function formatDate(value: string): string {
  const date = new Date(value.length === 10 ? `${value}T12:00:00Z` : value);
  return Number.isNaN(date.getTime()) ? "Neînregistrată" : new Intl.DateTimeFormat("ro-MD", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Chisinau" }).format(date);
}

function todayIso(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Chisinau", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function stringField(value: FormDataEntryValue | undefined): string { return typeof value === "string" ? value.trim() : ""; }
function appointmentStatus(status: string): string { return ({ scheduled: "programată", completed: "finalizată", cancelled: "anulată", no_show: "absent" } as Record<string, string>)[status] ?? status; }
function trialStatus(status: string): string { return ({ active: "activă", returned: "returnată", purchased: "achiziționată", cancelled: "anulată" } as Record<string, string>)[status] ?? status; }
function timelineLabel(category: TimelineEvent["category"]): string { return ({ client: "Fișă client", appointment: "Programare", consultation: "Consultație", anamnesis: "Anamneză", trial: "Probă aparat", hearing_aid: "Aparat cumpărat", voucher: "Voucher", administrative: "Administrativ" })[category]; }
