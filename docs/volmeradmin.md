# VolmerAdmin

VolmerAdmin este centrul operațional al clinicii, disponibil la `/volmeradmin/`. Paginile sunt private și `noindex`; dashboard-ul, lista de clienți, programările, probele și validarea voucherelor folosesc în continuare API-urile Next.js existente până la migrarea aprobată spre Django.

## Module

- **Prezentare** — programări din ultimele 30 de zile, activitatea următoarelor 7 zile, clienți noi, vouchere și probe ce se încheie în 7 zile. Probele cu termen depășit nu generează alertă și nu sunt șterse din istoric.
- **Programări** — calendar operațional și marcarea rezultatului consultației. Integrarea Google Calendar rămâne în fluxul existent de rezervare.
- **Clienți** — categorii calculate: consultați, protezați și neconsultați. Un client rămâne o singură fișă; achiziția mută categoria în „protezați”. Clienții neconsultați pot fi găsiți prin căutare sau fila dedicată.
- **Profil client** — General, Anamneză, Aparate cumpărate, Consultații, Probe și Istoric. Reception vede contactele și programările, fără notițe sau secțiuni clinice.
- **Aparate în probă** — client, brand, model, serie, partea, datele probei, stare și notițe administrative. Istoricul nu se șterge; dashboard-ul semnalează doar termenele de azi până la șase zile de acum.
- **Vouchere** — căutare/scanare și validare de către personalul autorizat; registrul afișează toate voucherele reținute, inclusiv cele folosite, cu filtre pe stare și paginare.
- **Sistem** — diagnostic tehnic numai în citire, disponibil SYSAdmin.

## Roluri

| Rol | Acces |
|---|---|
| SYSAdmin | Tot businessul, inclusiv validarea voucherelor; diagnostic tehnic doar în citire. |
| Admin | Toate operațiile de business, fără diagnostice tehnice. |
| Acustic | Programări, fișe, anamneză, aparate cumpărate, probe și istoric clinic; fără validare de voucher și fără setări tehnice. |
| Reception | Dashboard operațional, contactele și programările clienților, validare voucher; fără anamneză, notițe clinice, probe sau diagnostic tehnic. |

UI-ul filtrează navigarea și secțiunile, dar ruta API și backendul trebuie să verifice rolul la fiecare operație. Contractul propune permisiuni explicite în `docs/contracts/volmeradmin-api.openapi.yaml`.

Registrul de vouchere este disponibil la `/volmeradmin/validare/` pentru rolurile care au `vouchers.validate` (SYSAdmin, Admin și Reception). Afișează codul, clientul, valoarea, data programării, data generării, expirarea, starea, momentul folosirii și persoana care a validat voucherul. Sunt afișate 25 de înregistrări pe pagină; filtrul include toate stările. API-ul verifică sesiunea și rolul pe server și nu include identificatorul public bearer al voucherului în răspunsul listei. Istoricul este disponibil cât timp datele sunt păstrate; regula existentă de purjare după 31 ianuarie 2027 rămâne activă.

Tipul local din portal include `createdAt`, câmpul trimis deja de lista voucherelor pentru coloana „Generat”.

## Date reale și preview clinic

Registrul MariaDB curent nu are câmp de naștere și nici tabele pentru anamneze sau aparate cumpărate. În lista existentă, categoria este aproximată din consultațiile finalizate și probele marcate `purchased`. Categoria corectă după achiziții trebuie calculată de Django din tabelele de achiziții.

Pentru a evita salvarea datelor clinice pe hostingul Next.js, fișele reale afișează numai istoricul operațional disponibil. Butonul „Deschide fișa demo” oferă un profil complet, marcat clar cu date fictive. Anamnezele, cumpărările și conversia probei din demo există numai în memoria tabului și se pierd la reîncărcare. Nu introduce date reale în demo.

## Contract și proxy Django

Specificația canonică este `docs/contracts/volmeradmin-api.openapi.yaml`, versiunea contractului `1.0.0`. Este o propunere frontend și necesită revizuire din partea proprietarului Django înainte de activare. Tipurile TypeScript sunt generate în `src/lib/admin/generated/openapi.ts`; serviciile sunt centralizate în `src/lib/admin/django-api.ts`.

`src/app/api/v1/[...path]/route.ts` este BFF same-origin. Permite doar rutele și metodele contractului, validează query/body size, verifică Origin la scrieri, aplică no-store și transmite cookie-urile către Django server-side. Cookie-ul de sesiune și cel CSRF sunt HttpOnly. Browserul nu primește valoarea CSRF în JSON; BFF-ul adaugă headerul Django din cookie după verificarea originii. Nu se persistă tokenuri, date clinice sau credențiale în browser storage.

Proxy-ul rămâne dezactivat fără `VOLMER_DJANGO_API_URL`, care trebuie să fie o adresă server-only ce se termină în `/api/v1`. Nu schimba endpointurile actuale și nu activa noul backend în producție fără revizuire și aprobare.

## Baza operațională existentă

`docs/vouchers-schema.sql` creează tabela voucherelor și tabelele legacy `volmer_clients`, `volmer_appointments` și `volmer_trials`; `docs/vouchers-expiry-migration.sql` actualizează expirarea schemei voucherului. Programările online rămân integrate cu Google Calendar/Telegram prin endpointurile Next.js existente.

În development folosește MariaDB locală cu înregistrări fictive. Nu reutiliza acreditările cPanel. Pentru pașii operaționali și limita dintre preview și sistemul live vezi `docs/DEVELOPMENT.md`, `docs/SECURITY.md` și handoff-ul din `docs/handoffs/`.
