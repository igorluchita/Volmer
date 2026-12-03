# Volmer

Website Next.js bilingv în română și rusă pentru Volmer, cu programări online, catalogul de aparate auditive și centrul operațional VolmerAdmin.

## Rulare locală

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Pentru funcționalități de programare, voucher și portal, configurează variabile locale cu valori fictive și o bază MariaDB locală; detaliile sunt în [ghidul de dezvoltare](docs/DEVELOPMENT.md) și [configurație](docs/CONFIGURATION.md). Nu pune secrete în fișiere urmărite de Git.

## VolmerAdmin și backend

Portalul intern este la `/volmeradmin/`, este neindexabil și are rolurile SYSAdmin, Admin, Acustic și Reception. Datele operaționale active folosesc în continuare rutele Next.js/MariaDB existente. Integrarea pregătită spre Django REST Framework este un BFF server-side, dezactivat implicit; nu activează și nu migrează date de producție.

Contractul comun canonic, încă propus pentru revizuirea backendului, se află în [docs/contracts/volmeradmin-api.openapi.yaml](docs/contracts/volmeradmin-api.openapi.yaml). Tipurile se regenerează cu `npm run openapi:generate`; documentația completă este indexată în [docs/ONBOARDING.md](docs/ONBOARDING.md).

## Testare și publicare

```bash
npm run openapi:check
npm run typecheck
npm test
npm run lint
npm run i18n:check
npm run build
```

Nu se publică automat. Urmează [procedura de deployment](docs/DEPLOYMENT.md) și obține aprobarea explicită înainte de orice publicare în producție.

## Paginile publice

Rutele bilingve, politica de catalog și procedurile SEO sunt documentate în `docs/catalog.md` și în `docs/SEO Local Volmer.md` (dacă fișierul este prezent). Nu modifica afirmațiile comerciale sau medicale fără verificarea sursei.
