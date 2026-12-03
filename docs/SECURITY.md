# Securitate și date

## Date protejate

Fișele VolmerAdmin pot conține date de identificare, contact și informații clinice. Până la migrarea aprobată, MariaDB legacy nu primește anamneze sau înregistrări noi de aparate cumpărate; pentru aceste funcții există numai demo cu date fictive. Nu introduce informații medicale reale în raportare, commituri, screenshoturi publice, fixtures sau loguri.

## Browser și cache

- Nu păstra tokenuri, sesiuni, credențiale, anamneze sau fișe în `localStorage`, `sessionStorage`, IndexedDB, service worker cache ori URL query.
- Nu folosi `NEXT_PUBLIC_` pentru adresa Django, parole, signing keys sau integrare secrets.
- Cererile API admin folosesc `cache: no-store`, `credentials: same-origin`; serverul răspunde `private, no-store`.
- Starea React necesară afișării active nu devine persistență; demo-ul se resetează la reîncărcare.

## Proxy și autentificare

- Browserul apelează numai `/api/v1`; Django este apelat exclusiv server-side.
- Allowlist-ul de rută/metodă/query, limitele 64 KiB request / 2 MiB response și timeout-ul opt secunde reduc suprafața proxy-ului.
- Scrierile cer Origin same-origin. BFF-ul citește CSRF din cookie HttpOnly și îl transmite Django ca header; valoarea nu apare în răspuns JSON sau JavaScript.
- Cookie-urile BFF sunt HttpOnly, SameSite Strict, limitate la `/api/v1`, Secure pe HTTPS și expiră după opt ore. Backendul trebuie să valideze sesiunea și rolul la fiecare endpoint.
- Erorile sunt reduse la coduri safe; proxy-ul nu loghează payloaduri sau răspunsuri private.
- Registrul de vouchere din `/api/vouchers/staff/list/` este same-origin POST, no-store, rate-limited și verifică server-side sesiunea plus permisiunea `vouchers.validate`. Lista omite `publicId`, care funcționează ca link bearer către voucher; accesul la client/cod/istoric rămâne numai pentru SYSAdmin, Admin și Reception.
- Proxy-ul refuză HTTP pentru destinații remote; localhost poate folosi HTTP numai în development.

## Permisiuni

UI-ul folosește `src/lib/admin/permissions.ts`. API-urile legacy verifică rolul în server handlers. Backendul Django trebuie să aplice aceeași matrice independent de client. Harta propusă este în OpenAPI. Reception nu trebuie să primească date clinice; Acustic/Admin/SYSAdmin au drepturile clinice conform matricei.

## Operații și audit

Anamneza este append-only. Conversia probei în achiziție trebuie tranzacțională și idempotentă, cu păstrarea probei originale și relație unică `sourceTrialId`. Voucher redeem este o operație atomică. Backendul trebuie să confirme auditul actorului, timestampul și motivul modificării; contractul nu autorizează ștergerea istoricului.

## Incident / release

Nu publica din CI. Pentru expunerea accidentală a unei parole sau a unui token, rotește secretul în sistemul proprietar și elimină valoarea din runtime; nu o copia în ticket. Răspunsurile de incident și backup/retention sunt responsabilități operaționale ce trebuie convenite cu backend/hosting.
