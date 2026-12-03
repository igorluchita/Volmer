# ADR-001: Contract API canonic și BFF Next.js

- Stare: propus frontend; revizuire backend pending.
- Data: 2026-12-01.
- Task: `VOL-ADMIN-CLINICAL-API-001`.

## Context

VolmerAdmin trebuie să folosească în viitor Django REST Framework/PostgreSQL pe serverul fizic, în timp ce website-ul public rămâne pe hostul Next.js. Browserul nu trebuie să primească secrete, URL intern, token de sesiune sau token CSRF. Backendul se dezvoltă independent.

## Decizie propusă

Se folosește un singur OpenAPI 3.1 în `docs/contracts/volmeradmin-api.openapi.yaml`, cu tipuri TypeScript generate. Browserul apelează Next.js `/api/v1` same-origin; route handler BFF aplică allowlist, size/time limits, same-origin Origin check la scrieri, cookie HttpOnly, CSRF upstream, no-store și erori sanitizate. Integrarea booking rămâne server-to-server. API-urile MariaDB rămân active până la migrare aprobată.

## Consecințe

- Frontendul poate construi UI tipat cu fixture-uri fără disponibilitatea Django.
- BFF-ul adaugă o componentă de întreținut, dar limitează expunerea backendului.
- Contractul este numai propunere până la acceptarea backendului; deploymentul este dezactivat implicit.
- Migrarea de date/istoric și oprirea legacy au nevoie de decizie separată.

## Revizuire cerută

Agentul backend confirmă URL/path versioning, session cookie, CSRF, permisiuni, validări, idempotency, audit și wire error format. Actualizează starea ADR după decizie comună.
