# Testare frontend

## Comenzi

```bash
npm run openapi:check
npm run typecheck
npm test
npm run lint
npm run i18n:check
npm run build
```

Rulare relevantă înainte de review; pipeline-ul CI rulează aceste verificări pe pull request. Build-ul trebuie rulat într-un checkout separat dacă există un `next dev` care folosește același director `.next`.

## Teste automatizate

- `src/lib/admin/client-domain.test.ts`: derivarea categoriei, ferestrele de șapte zile, conversia fără ștergerea probei, prevenirea conversiei duplicate și ordonarea timeline-ului.
- `src/lib/admin/django-proxy-policy.test.ts`: allowlist metode/rute/query și validarea idempotency key.
- `src/lib/admin/api-client.test.ts`: same-origin, no-store, lipsa tokenului CSRF din client și erori fără corpuri upstream.
- restul suitei Vitest acoperă rezervările, traducerile și modulele existente.

## Verificare manuală

În preview local cu date fictive: verifică stările de încărcare/eroare, categoria clientului, filtrul de neconsultați, taburile, restricțiile Reception, formularele demo și faptul că reîncărcarea le șterge. În paginile de probe confirmă că rândurile expirate rămân în istoric, fără alertă roșie; doar următoarele șapte zile sunt evidențiate.

Verifică viewport desktop și mobil. Pentru public: RO și RU, navigare, rezervare și paginile/canonical/sitemap afectate. Nu trimite formulare reale către Google Calendar sau Telegram în testele locale.

## Staging backend

Doar cu acordul ambelor echipe, folosește date fictive și verifică fiecare permisiune pe server. Testează Origin greșit, CSRF lipsă, URL invalid, sesiune expirată, 401/403/404/409/422/429/503, timeout, payload peste limită și răspuns non-JSON. Confirmă idempotency pe repetarea exactă a aceleiași chei.
