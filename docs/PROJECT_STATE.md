# Starea proiectului

Ultima actualizare: 2026-12-01.

## Stare confirmată în repository

- Frontendul Next.js și paginile publice bilingve există; rezervarea online rămâne pe endpointurile existente.
- VolmerAdmin rulează în modelul legacy Next.js/MariaDB cu rolurile SYSAdmin, Admin, Acustic și Reception.
- Dashboard-ul păstrează doar alerta pentru probele ce ajung la termen în următoarele șapte zile. Rândurile expirate rămân în registru și istoric.
- Lista de clienți are categorii calculate și profile cu taburi. Înregistrarea clinică, achiziția și conversia sunt demonstrative, cu date fictive volatile.
- Contractul OpenAPI canonic este în `docs/contracts/volmeradmin-api.openapi.yaml`, versiunea 1.0.0, status **propunere frontend / backend review pending**.
- Clientul API TypeScript, generarea de tipuri și BFF-ul Next.js sunt pregătite; BFF-ul este oprit implicit fără URL Django server-only.
- Nu s-au modificat implementări Django/PostgreSQL și nu s-a activat noul backend în producție.

## Limite actuale

- Lista MariaDB nu conține data nașterii, anamneze sau entitatea de achiziție a aparatului. Categoria `fitted` din datele legacy folosește probe cu starea `purchased`, ca aproximație temporară.
- Login-ul portalului încă folosește variabile HMAC vechi; login-ul Django nu este conectat la ecranul actual.
- Istoricul real legacy se compune din programări și probe; evenimentele voucherelor, anamnezelor și achizițiilor vor proveni din Django.
- Agentul backend nu este disponibil în sesiunea curentă; handoff-ul de revizuire este pregătit separat.
- Testarea de producție, migrarea datelor, activarea Django și deploy-ul nu sunt realizate.

## Următoarele decizii

1. Agentul Django confirmă rutele, permisiunile, payload-urile, datele și comportamentul CSRF/session.
2. Se rezolvă întrebările din `docs/handoffs/VOL-ADMIN-CLINICAL-API-001-backend.md` și se actualizează contractul fără surse duplicate.
3. Se conectează un mediu staging fictiv prin BFF și se verifică sesiunea, rolurile, fluxurile clinice și rezervarea existentă.
4. Migrarea persistentă și producția cer plan separat, backup/rollback și aprobare explicită.
