# Backend handoff — VOL-ADMIN-CLINICAL-API-001

Destinatar: agentul Django/PostgreSQL Volmer. Acest document este autonom; nu presupune acces la conversația Codex frontend.

## Cerință

Revizuiește/implementează API-ul Django REST Framework pentru portalul VolmerAdmin. Sursa frontend propusă: `docs/contracts/volmeradmin-api.openapi.yaml` (OpenAPI 3.1, version 1.0.0). Backendul este pe server fizic; frontend Next.js rămâne pe hostul actual. Nu activa producția și nu migra date fără plan aprobat.

## Contractul propus

Auth: `GET /auth/csrf/`, `POST /auth/login/`, `GET /auth/session/`, `POST /auth/logout/`.
Business: dashboard; CRUD limitat clienți; anamneză append-only; aparate cumpărate; timeline; programări; probe și conversie; listă/redeem voucher. Rezervarea `POST /integrations/bookings/` este exclusiv server-to-server, cu credential separat și event ID idempotent; Next.js BFF browser allowlist o interzice.

Detaliile de câmp, enums, validări, exemple, status codes și permission extensions sunt în YAML. Nu construi endpointuri client-side alternative ca a doua sursă.

## Acțiuni necesare

1. Confirmă dacă `/api/v1` este prefix upstream sau root mount; BFF-ul așteaptă URL ending `/api/v1` și appendează path-ul după acesta.
2. Confirmă cookie names/lifespan/rotation pentru `sessionid` și `csrftoken`, SameSite, domain, Secure și modul în care BFF-ul va forwarda Origin. Confirmă că headerul `X-CSRFToken` poate folosi secretul cookie. Django 6.1 documentațional compară secretul cookie și tokenul mascat; configurează middleware-ul corect pentru topologia proxy.
3. Confirmă permisiunile exacte per rol: `sysadmin`, `admin`, `acustic`, `reception`. Reception nu primește anamneză, aparate, probe sau notițe clinice; Acustic/Admin/SYSAdmin pot vedea clinic; validarea voucherelor exclude Acustic; tehnic doar SYSAdmin.
4. Confirmă schema/payloadul `Client`, inclusiv `birthDate`, unicitatea profilului, normalizarea numărului și asocierea bookingului/voucherului cu o fișă fără duplicare.
5. Confirmă tabelele anamnezei append-only, actor/timestamp/audit și permisiunile de citire.
6. Confirmă `HearingAid` și `Trial` fields, mai ales side, serial, warranty, sourceTrialId; conversia trebuie atomică, păstrând trial și garantând o achiziție per trial.
7. Confirmă idempotency behavior/header scope, storage/expiry și răspuns la replay sau payload diferit; validează voucher redeem atomic.
8. Confirmă dashboard date range de 30 zile și 7 zile, timezone Europe/Chisinau, omisiunea alertelor overdue, păstrând trial history.
9. Confirmă error JSON (`error` code safe), rate limits, pagination defaults, payload validation și response examples.
10. Furnizează un staging HTTPS cu utilizatori fictivi pentru fiecare rol, fără date clinice reale.

## Dependențe și coordonare

- Frontendul nu implementează Django.
- Nu face schimbări incompatibile fără acord; propune patch de contract în acest fișier/review și actualizează YAML-ul canonic împreună.
- Frontendul nu activează `VOLMER_DJANGO_API_URL` pentru producție și nu face deploy.
- Înainte de persistență: plan separat de migrare MariaDB→PostgreSQL, backup, mapare, audit și rollback.

## Rezultat solicitat

Răspunde cu schema/endpointurile acceptate, deviațiile propuse, testele contractuale, mediul staging și întrebările rămase. Marchează contractul aprobat numai după revizuirea ambelor părți.
