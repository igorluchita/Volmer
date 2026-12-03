# Deployment frontend

## Domenii

Frontendul Next.js se găzduiește în infrastructura actuală Volmer. Django/PostgreSQL rulează separat, pe serverul fizic administrat de echipa backend. Acest document nu publică și nu schimbă serverul backend.

## Preflight

1. Primește aprobarea explicită pentru publicare.
2. Verifică branch, commit și tagul SemVer; nu publica `main` cu lucru netestat.
3. Rulează comenzile complete din `docs/TESTING.md`, inclusiv build și auditul SEO când schimbarea poate influența paginile publice.
4. Confirmă variabilele de mediu în runtime-ul Node. Nu copia `.env.local` și nu include secrete în artifact.
5. Menține `VOLMER_DJANGO_API_URL` gol până când backend review, staging, securitate și plan de rollback sunt aprobate.
6. Dacă Django este aprobat ulterior, URL-ul trebuie HTTPS și să se termine în `/api/v1`; browserul nu primește URL sau chei.
7. Păstrează backupul/configurația anterioară pentru rollback și notează commitul deployat.

## Publicare

Urmează pașii cPanel/Node din `deployment/README-UPLOAD.md`, adaptând doar după aprobarea responsabilului. Nu se face deployment automat din CI. Nu se rulează migrații de DB din build sau din browser.

## Post-deploy

- Verifică homepage/RO/RU, programare fără confirmare falsă, voucher și endpointurile publice relevante.
- Verifică `/volmeradmin/` cu fiecare rol, fără indexare și cu răspunsuri private/no-store.
- Dacă există integrare staging Django aprobată, verifică login/logout, sesiune, CSRF, refuzul rolurilor și operațiile idempotente cu date fictive.
- Înregistrează commitul, data, autorul aprobării, testele și rezultatul; nu include date personale în raport.
