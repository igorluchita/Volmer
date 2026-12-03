# Integrare frontend ↔ backend

## Sursa de adevăr

Contractul unic este `docs/contracts/volmeradmin-api.openapi.yaml`, OpenAPI 3.1, contract version `1.0.0`. Statusul este `frontend-proposed; backend review pending`; nu este acord implicit din partea backendului. După review, modificările incompatibile cer coordonare și versiune majoră; extinderile additive pot crește versiunea minoră potrivit convenției de release.

```bash
npm run openapi:generate
npm run openapi:check
```

Cod generat: `src/lib/admin/generated/openapi.ts`. API client tipat: `src/lib/admin/django-api.ts`. Nu crea alt OpenAPI în Django/frontend; backendul poate publica specul său numai dacă este reconciliat cu sursa canonică.

## Transport

Browser → same-origin Next.js `/api/v1/*` → server-side Django REST Framework `/api/v1/*`.

Variabila `VOLMER_DJANGO_API_URL` configurată server-side trebuie să se termine în `/api/v1`. Proxy-ul permite doar rutele/methods contractate, query-urile aprobate, JSON de până la 64 KiB, răspuns până la 2 MiB și timeout de 8 secunde. Interzice redirect-uri și răspunsuri non-JSON, păstrează `no-store`, transmite doar cookie-urile recunoscute și nu forwardează integrarea de rezervări către browser.

## Sesiune și CSRF

- `GET /auth/csrf/` obține secretul de la Django; BFF-ul îl convertește în cookie `volmer_django_csrf` HttpOnly și returnează browserului numai `{ready:true}`.
- La scriere, BFF verifică Origin exact same-origin, citește cookie-ul HttpOnly și adaugă `X-CSRFToken` la cererea upstream. Browserul nu poate citi/trimite tokenul.
- `POST /auth/login/` stabilește sesiune prin Django; BFF păstrează sesiunea în cookie HttpOnly `volmer_django_session`.
- `GET /auth/session/` întoarce identitatea și permisiunile server-side. `POST /auth/logout/` invalidează sesiunea și expiră cookie-urile.
- Django trebuie să întoarcă rol/permisiuni autorizate pentru utilizator. Ascunderea elementelor în UI nu înlocuiește verificarea server.

## Formate și validări

OpenAPI definește schemele field-by-field. Validările principale: ID-uri pozitive, nume/contact cu limite de lungime, E.164 pentru telefon, email, locale `ro|ru`, date ISO, status enumerat, bani MDL/EUR/USD și lungimi limitate pentru notițe. Backendul validează din nou fiecare input și nu are încredere în tipurile TS.

Scrierile ce creează date sau conversii folosesc `Idempotency-Key`. Django trebuie să păstreze rezultatul cheii în domeniul utilizatorului, să respingă reutilizarea cheii cu payload diferit și să facă conversia trial→hearing aid atomică/unică. Anamneza este append-only; nu se suprascrie istoric.

## Erori și UI

Coduri contractuale: 400/422 validare, 401 sesiune, 403 permisiuni/CSRF, 404 resursă, 409 conflict/idempotency, 413 payload prea mare, 415 media type, 429 limitare, 502 răspuns upstream invalid, 503 indisponibilitate, 504/timeout mapped la indisponibilitate. BFF-ul nu trimite stack trace sau corp sensibil. UI-ul trebuie să aibă loading, error, empty și unavailable stări și să nu raporteze succes dacă răspunsul lipsește.

## Migrare de pe legacy

Rutele MariaDB active nu se schimbă prin existența `/api/v1`. Mai întâi se implementează contractul și se testează în staging. Migrarea datelor, comutarea ecranelor și dezactivarea legacy sunt task separat, cu backup și rollback aprobate. Nu scrie simultan aceleași date în MariaDB și PostgreSQL.
