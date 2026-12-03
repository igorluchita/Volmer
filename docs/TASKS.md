# Registru de taskuri

| ID | Task | Stare | Proprietar |
|---|---|---|---|
| VOL-ADMIN-CLINICAL-API-001 | Contract OpenAPI, profiluri clinice fictive și fundament BFF Next.js | Frontend implementat; verificări finale în curs | Frontend |
| VOL-ADMIN-BACKEND-REVIEW-001 | Revizuirea contractului, permisiunilor și sesiunii Django | Așteaptă agentul backend | Backend |
| VOL-ADMIN-DATA-MIGRATION-001 | Plan de migrare MariaDB → PostgreSQL și rollback | Neînceput; necesită aprobarea ambelor părți | Comun |

## VOL-ADMIN-CLINICAL-API-001

- Cerință: pregătește frontendul pentru Django/PostgreSQL, fără schimbarea implementării Django și fără activarea backendului în producție.
- Contract: `docs/contracts/volmeradmin-api.openapi.yaml`, propus v1.0.0.
- Dependențe: backend review; confirmarea sesiunii, CSRF, permisiunilor și formatelor reale.
- Riscuri/limite: MariaDB legacy nu are data nașterii și achiziții dedicate; profilul real nu scrie date clinice.
- Detalii și rezultate de verificare: `docs/HANDOFF.md`.
