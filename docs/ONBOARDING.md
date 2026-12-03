# Onboarding dezvoltator

## Începe aici

1. Citește `AGENTS.md`, acest document, `docs/PROJECT_STATE.md`, `docs/ARCHITECTURE.md` și `docs/TASKS.md`.
2. Pentru VolmerAdmin: citește `docs/volmeradmin.md`, `docs/FRONTEND_BACKEND_INTEGRATION.md` și handoff-ul taskului activ.
3. Verifică `git status`, branchul și modificările deja existente înainte de editare.
4. Instalează Node.js 22 sau mai nou și rulează `npm ci`.
5. Copiază `.env.example` în `.env.local`, completează doar setări locale necesare cu secrete fictive și pornește `npm run dev`.
6. Folosește fixture-ul demo pentru preview clinic. Nu introduce date reale în fixture sau demo.

## Unde se află codul

- `src/app/[locale]` și `src/components`: website-ul public bilingv.
- `src/app/api/appointments`: API-ul curent pentru rezervări.
- `src/app/(root)/volmeradmin`: paginile portalului intern.
- `src/components/admin`: componentele portalului.
- `src/app/api/admin`, `src/app/api/vouchers`, `src/lib/admin/store.ts`: compatibilitatea operațională MariaDB existentă.
- `src/app/api/v1/[...path]`, `src/lib/admin/django-proxy.ts`: proxy pentru contractul Django, dezactivat fără configurație server-only.
- `docs/contracts/volmeradmin-api.openapi.yaml`: sursa canonică OpenAPI.
- `src/lib/admin/generated/openapi.ts`: fișier automat generat; nu îl edita manual.

## Flux normal

Deschide `feature/*` sau `fix/*`; citește documentația Next.js 16 instalată pentru API-ul pe care îl schimbi; actualizează testele și documentele; rulează comenzile din `docs/TESTING.md`; verifică diff-ul; creează handoff/commit; cere aprobarea înaintea oricărui deploy.

## Principii de colaborare

Frontendul nu implementează Django. Agentul backend nu trebuie să deducă cerințe din conversații; folosește handoff-ul versionat. Până la acordul backendului, OpenAPI este propunere frontend. Nu schimba contractul incompatibil fără coordonare.
