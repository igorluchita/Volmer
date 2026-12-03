# Configurație

Valorile reale se păstrează în variabilele runtime ale hostului. Fișierele `.env.local` nu se comit. `.env.example` descrie numele variabilelor fără credențiale.

## Variabile

| Variabilă | Unde este folosită | Reguli |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | URL public/canonical | Valoare publică, fără secrete. |
| `GOOGLE_CALENDAR_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY` | Rezervare server-side | Păstrează cheia privată doar în runtime. |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Notificare booking opțională | Token server-only. |
| `VOUCHER_DB_HOST`, `VOUCHER_DB_PORT`, `VOUCHER_DB_NAME`, `VOUCHER_DB_USER`, `VOUCHER_DB_PASSWORD` | MariaDB legacy | Folosește numai MariaDB locală în dezvoltare; schema este în `docs/vouchers-schema.sql`. |
| `VOUCHER_*_USERNAME`, `VOUCHER_*_PASSWORD` | Rolurile portalului legacy | Conturi distincte pentru SYSAdmin, Admin, Acustic și Reception. |
| `VOUCHER_STAFF_SESSION_SECRET` | Semnarea cookie-ului legacy | Minimum 32 caractere random; secret server-only. |
| `VOUCHER_RETENTION_PURGE_SECRET` | Cron de retenție legacy | Secret separat, minim 32 caractere. |
| `VOLMER_DJANGO_API_URL` | BFF Next.js `/api/v1` | Opțional și gol implicit; adresă server-only ce se termină în `/api/v1`; HTTPS în remote. Nu folosi prefix `NEXT_PUBLIC_`. |
| `VOLMER_LEAD_WEBHOOK_URL`, `VOLMER_LEAD_WEBHOOK_TOKEN` | Webhook lead opțional | Păstrează URL/token server-only și configurează împreună. |
| `NEXT_PUBLIC_TELEGRAM_USERNAME`, `NEXT_PUBLIC_GOOGLE_MAPS_*` | Link/embed public | Fără credențiale private. |

## Django

Nu completa `VOLMER_DJANGO_API_URL` până la review contract, verificarea de staging și aprobarea integrării. Dezactivat, BFF-ul nu inițiază conexiuni. `http://127.0.0.1:8000/api/v1` este permis numai pentru dezvoltare locală. Nu copia URL sau chei din serverul fizic în browser.

## CI

CI nu primește secrete de producție. Buildul și verificările statice trebuie să ruleze cu env absent sau cu dummy valori non-secrete, fără apel către integrare externă.
