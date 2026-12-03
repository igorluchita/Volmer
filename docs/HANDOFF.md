# Handoff activ

## Task ID

`VOL-ADMIN-CLINICAL-API-001`

## Branch și commit

- Branch: `feature/volmeradmin-clinical-api`
- Commit: încă necreat; fișierul va fi actualizat după verificările frontend.
- Contract: `docs/contracts/volmeradmin-api.openapi.yaml`, v1.0.0, propunere frontend, review backend pending.

## Implementare

- Categorii client calculate și taburi de profil; datele actuale rămân separate de preview-ul clinic fictiv.
- Preview în memorie pentru anamneză, aparate cumpărate, probe, conversie și timeline.
- Eliminarea indicatorilor/alertelor pentru probe cu termen trecut; istoricul rămâne.
- Tipuri OpenAPI generate, client API centralizat și BFF same-origin cu allowlist, cookie-uri HttpOnly, verificare Origin, CSRF upstream și no-store.
- Documentația obligatorie și workflow CI sunt în curs de completare/verificare.

## Teste

Rulare inițială: `npm test` — 18 fișiere și 88 teste au trecut. `npm run openapi:check` a trecut. `npm run typecheck` a raportat inițial două probleme de import/tip care au fost corectate; rerulare în curs. Lint, i18n și build urmează după închiderea modificărilor.

Remediere punctuală 2026-12-01: tipul UI pentru lista voucherelor include acum `createdAt`, conform răspunsului existent al endpointului. `npm run build` a trecut, inclusiv verificarea TypeScript și generarea paginilor. Contractul OpenAPI nu a fost modificat; nu există decizii backend noi pentru această remediere.

## Probleme rămase

- Nicio implementare Django verificată aici; contractul nu este aprobat.
- API-ul Django nu este folosit de ecranele active și URL-ul proxy rămâne gol implicit.
- Trebuie confirmată maparea dintre achizițiile reale și categoria `fitted`.
- Rutele backend trebuie să confirme cookie/session domain, roluri, formele de eroare, validări și idempotency.

## Acțiuni pentru agentul backend

Urmează handoff-ul dedicat `docs/handoffs/VOL-ADMIN-CLINICAL-API-001-backend.md`. Nu face schimbări incompatibile până nu convergem asupra contractului. Nu presupune acces la istoricul conversației.
