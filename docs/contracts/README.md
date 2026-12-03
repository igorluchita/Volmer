# Contracte API

`volmeradmin-api.openapi.yaml` este sursa unică pentru API-ul VolmerAdmin către Django și BFF-ul same-origin, OpenAPI 3.1, contract version 1.0.0. Review-ul backendului este pending.

- Editează YAML-ul canonic, nu fișierul generat.
- Regenerează tipurile: `npm run openapi:generate`.
- Verifică reproducibilitatea: `npm run openapi:check`.
- Contractul se versionază prin commitul Git ce include YAML și tipurile generate.
- Nu păstra o a doua copie OpenAPI. Django și frontendul trebuie să discute prin handoff/task ID înaintea schimbărilor incompatibile.
- Endpointurile booking integration sunt server-to-server. Nu sunt permise în proxy-ul browserului.
