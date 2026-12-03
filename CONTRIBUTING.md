# Contribuire

## Înainte de lucru

1. Citește `AGENTS.md`, `docs/PROJECT_STATE.md`, `docs/TASKS.md` și handoff-ul relevant.
2. Pentru modificări Next.js, citește documentația instalată relevantă din `node_modules/next/dist/docs/`.
3. Confirmă branchul și working tree-ul; păstrează modificările preexistente ale altor contribuabili.
4. Pentru schimbări API, actualizează contractul canonic și coordonează handoff-ul înainte de incompatibilități.

## Branchuri și commits

- Folosește `feature/<scop>` sau `fix/<scop>`; `main` trebuie să rămână stabil.
- Scrie commits mici, descriși prin verb și scop. Actualizează contractul/documentația în același set de schimbări.
- Nu crea sau muta taguri pe branchuri partajate fără convenție convenită. Versiunea release trebuie să respecte Semantic Versioning și să fie legată de commitul aprobat.
- Nu publica automat și nu face deploy în producție fără aprobare explicită.

## Calitate și date

- Rulează `npm run openapi:check`, `npm run typecheck`, `npm test`, `npm run lint`, `npm run i18n:check` și `npm run build` pentru schimbări relevante.
- Nu adăuga date medicale sau secrete în fixture-uri; folosește adrese `.invalid` și exemple clar fictive.
- Nu salva anamneze, achiziții clinice sau tokenuri în hostingul frontend/MariaDB actual. Nu persista date personale în `localStorage`, `sessionStorage`, cache-uri sau jurnale.
- Aplică autorizarea pe server și backend, nu doar prin ascunderea controalelor.
