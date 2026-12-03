# Dezvoltare locală

## Cerințe

- Node.js 22+; `package.json` definește compatibilitatea.
- npm disponibil pentru lockfile-ul repository-ului.
- MariaDB locală numai dacă testezi fluxurile legacy de voucher, programare și portal.
- Google Calendar/Telegram pot rămâne neconfigurate dacă nu testezi acele integrări.

## Pornire

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Deschide `http://localhost:3000`. VolmerAdmin se află la `/volmeradmin/`; în autentificarea legacy folosește conturi de test configurate numai local. Schema pentru MariaDB legacy este `docs/vouchers-schema.sql`, cu migrarea existentă `docs/vouchers-expiry-migration.sql` dacă baza a fost creată cu schema anterioară.

## Preview Django fără server

Lasă `VOLMER_DJANGO_API_URL` gol. UI-ul legacy continuă să funcționeze; proxy-ul `/api/v1` răspunde cu serviciu indisponibil fără să încerce conexiuni. Pentru funcțiile clinice noi folosește „Deschide fișa demo”; toate datele sunt fictive și nu sunt persistate. Nu configura URL către serverul fizic pentru test local fără instrucțiunea echipei backend.

## Reguli de lucru

- Păstrează și verifică modificările preexistente; nu folosi reset/clean global.
- Nu folosi DB-ul de producție și nu copia date reale în fixtures.
- Server Actions/Route Handlers se implementează după documentația instalată Next 16.
- Datele personale nu se loghează; operațiile API personale nu se cache-uiesc.
- UI-ul ascunde acțiuni după rol, dar API-ul/backendul trebuie să refuze independent operațiile nepermise.

## Probleme uzuale

- 503 MariaDB: verifică variabilele locale și importul schemei înainte de a schimba codul.
- 503 Django: așteptat dacă proxy-ul nu este configurat sau backendul nu este disponibil.
- 403 CSRF: verifică same-origin, cookie-ul HttpOnly și configurația CSRF a backendului; nu expune tokenul în browser pentru debug.
- Eroare de tip generat: actualizează OpenAPI, rulează `npm run openapi:generate`, apoi `npm run openapi:check`.
