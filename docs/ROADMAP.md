# Roadmap

## Faza 1 — Contract și fundație frontend

- [x] Stabilește locația OpenAPI canonică și generează tipurile TS.
- [x] Adaugă client API, mock clinic fictiv și proxy same-origin cu allowlist/no-store.
- [x] Pregătește profilele și stările loading/error/unavailable.
- [x] Păstrează datele clinice demo în memoria paginii și blochează proxy-ul implicit.
- [ ] Obține revizuirea și acordul agentului Django.

## Faza 2 — API Django și staging

- [ ] Implementează autentificare Django session, CSRF și permisiuni după matrice.
- [ ] Implementează clienți, anamneze append-only, consultații, aparate, probe, vouchere și timeline.
- [ ] Confirmă atomicitatea și idempotency pentru conversia probei în achiziție și redeem voucher.
- [ ] Publică endpointul de rezervare server-to-server; nu îl expune prin browser.
- [ ] Rulează teste contractuale și smoke tests într-un staging cu date fictive.

## Faza 3 — Migrare și lansare controlată

- [ ] Definește proprietarul fiecărei date și maparea MariaDB → PostgreSQL; nu copia notițe neclasificate automat.
- [ ] Pregătește export, migrare de probă, verificare totaluri, backup și rollback.
- [ ] Aprobă comutarea UI-ului către Django și dezactivează scrierile duplicate doar după verificare.
- [ ] Testează toate rolurile, noindex, sesiunea, CSRF, logout și rate limiting.
- [ ] Publică doar după aprobarea explicită a utilizatorului.

## Faza 4 — Îmbunătățiri administrative

- [ ] Notificări interne pentru probele ce se încheie în șapte zile, cu proprietar și audit.
- [ ] Atașarea documentelor clientului prin stocare aprobată și control de acces, după definirea retenției.
- [ ] Administrarea utilizatorilor/rolurilor, numai după proiectarea auditului și recuperării contului.
