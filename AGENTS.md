<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Volmer frontend rules

- This repository owns the Next.js public website, VolmerAdmin frontend, same-origin API proxy, SEO, frontend tests, and frontend documentation. Do not implement Django or PostgreSQL server behavior here.
- Before editing Next.js code, read the matching guide from the installed `node_modules/next/dist/docs/`; this installation is Next.js 16.4.6 and may differ from familiar conventions.
- Keep public RO/RU pages, booking, Google Calendar, Telegram, Artificial OS/SMS, vouchers, and their existing routes stable unless a task explicitly changes them. Never deploy to production without explicit approval.
- The canonical shared API specification is `docs/contracts/volmeradmin-api.openapi.yaml`. It is frontend-proposed until the Django owner reviews it. Generate types with `npm run openapi:generate`; verify them with `npm run openapi:check`. Do not add a competing API specification.
- Call Django only through the Next.js server-side `/api/v1` BFF. Keep backend URLs and credentials server-only. Session and CSRF cookies are HttpOnly; browser code must not read or persist tokens, credentials, or clinical data. API responses use no-store.
- Current MariaDB routes are a compatibility layer. Until an approved migration, use only fictitious in-memory data to preview new clinical records. Do not persist anamneses or hearing-aid purchase records to MariaDB.
- Authorization must be enforced by server endpoints and the backend, not only by hiding navigation. Use `src/lib/admin/permissions.ts` as the current frontend role matrix and coordinate changes in the OpenAPI contract/handoff.
- Do not log patient data, appointment payloads, passwords, cookies, CSRF values, or backend response bodies. Use fictitious data for development and staging.
- Keep the active `feature/*` or `fix/*` branch and existing working-tree changes intact. Stage only the files belonging to the task. Update the matching docs and handoff with implementation, tests, contract status, and unresolved backend decisions.
