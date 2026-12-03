# Arhitectura

## Sistemul actual

- Aplicație Next.js App Router 16.4.6, React și TypeScript; conținut public română/rusă prin `next-intl`.
- Paginile publice folosesc layout-urile și componentele din `src/app`, `src/components`, `src/messages`, `src/config` și `src/catalog`.
- Programările folosesc endpointul Next.js `/api/appointments/`, integrarea Google Calendar și notificarea Telegram opțională. Fluxul public de rezervare nu trebuie înlocuit de VolmerAdmin.
- Voucherele și portalul actual folosesc MariaDB prin acces server-only `mysql2`, autentificare staff semnată HMAC și endpointuri Next.js `/api/vouchers/*` și `/api/admin/*`.
- VolmerAdmin se află sub `src/app/(root)/volmeradmin/`; interfața și stilurile sunt în `src/components/admin` și `src/app/volmeradmin.css`. Rutele nu sunt indexate.

## Integrarea viitoare

`docs/contracts/volmeradmin-api.openapi.yaml` definește propunerea comună v1 pentru Django REST Framework/PostgreSQL. Tipurile generate se află în `src/lib/admin/generated/openapi.ts`; `src/lib/admin/django-api.ts` centralizează operațiile tipate; `src/lib/admin/django-proxy.ts` și `src/app/api/v1/[...path]/route.ts` implementează un BFF same-origin cu allowlist.

Proxy-ul este dezactivat dacă `VOLMER_DJANGO_API_URL` lipsește. Nu înlocuiește încă serviciile MariaDB și nu mută automat date. Backendul fizic trebuie să implementeze și să aprobe contractul înainte de integrarea UI.

## Principii de date

- Browserul nu comunică direct cu Django și nu păstrează tokenuri, credențiale sau date clinice în Web Storage/cache.
- Sesiunea și CSRF circulă prin cookie-uri HttpOnly controlate de BFF. Scrierile verifică Origin; BFF injectează headerul CSRF în upstream.
- Răspunsurile personale au `Cache-Control: private, no-store`; interfața afișează datele numai în memoria curentă a paginii.
- Până la migrare, MariaDB rămâne sistemul operațional existent. Noile formulare clinice funcționează doar pe fixture-ul demo fictiv.
- Integrările de rezervare externe nu pot fi apelate prin proxy-ul browserului.

## Responsabilități pe module

| Zonă | Implementare frontend | Proprietar persistent viitor |
|---|---|---|
| Public/SEO/catalog | Next.js și date localizate | Next.js |
| Rezervare publică | route handler Next.js și integrații configurate | Next.js, până la migrare aprobată |
| Voucher și portal legacy | API Next.js/MariaDB | Next.js, până la migrare aprobată |
| Fișe clinice, anamneze, aparate | tipuri și preview frontend | Django/PostgreSQL, după contract/aprobare |
| Calendar administrativ, roluri | UI și client API | contract Django; validare obligatorie server-side |
