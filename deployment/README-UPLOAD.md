# Deployment Volmer pe IPHost cPanel / Passenger

Aplicația rulează ca Next.js server-side (nu static export). API-urile de programări și lead-uri necesită runtime Node.js. Nu folosi directorul `out/`, arhiva veche `volmer-static-site.zip`, `npm start` pe hosting sau un server custom.

## 1. Pregătește pachetul local

Din rădăcina proiectului, cu Node.js 22+ și dependențele instalate:

```bash
npm ci
npm run build
npm run deployment:prepare
```

Scriptul copiază output-ul Next standalone generat în `.next/standalone/`, apoi adaugă `public/` și `.next/static/` în locurile în care serverul standalone Next le servește automat. Verifică fișierele necesare și refuză pachetul dacă detectează fișiere `.env`, credențiale sau chei private. Nu suprascrie automat un director `deployment/volmer-app/` existent; mută-l într-o locație sigură înainte de o nouă pregătire.

Directorul rezultat pentru upload este:

```text
deployment/volmer-app/
├── server.js             # generat de Next.js standalone; nu îl edita
├── package.json          # generat de Next.js
├── node_modules/         # dependențele runtime urmărite de Next.js
├── public/               # asset-urile publice ale site-ului (fără public/.htaccess static vechi)
└── .next/                # serverul Next, static/, build manifest și output runtime
```

Încarcă **conținutul** lui `deployment/volmer-app/` în:
`/home/volmermd/volmer-app/`. Păstrează inclusiv directorul ascuns `.next/`. Nu încărca proiectul-sursă, `out/`, `.env*`, `.git/`, arhiva statică veche sau fișierele Google de service account.

În **cPanel → File Manager**, verifică și document root-ul domeniului `volmer.md` (directorul public servit de nginx). Dacă acolo au rămas fișierele `sitemap.xml` sau `robots.txt` de la vechiul site static, mută-le într-un backup **în afara document root-ului**. Fișierele respective sunt servite direct de nginx înainte ca cererea să ajungă la generatorul Next din `src/app/sitemap.ts` și `src/app/robots.ts`. Nu încărca `out/sitemap.xml` în document root. Păstrează aplicația Next și pachetul standalone ca sursa pentru ambele URL-uri.

## 2. Configurează cPanel

În **cPanel → Setup Node.js App** creează/editează aplicația cu:

- Node.js version: `22.23.2`
- Application mode: `Production`
- Application root: `volmer-app`
- Application URL: domeniul `volmer.md`, path gol (`/`)
- Application startup file: `server.js`

Acesta trebuie să fie `server.js` generat în `.next/standalone/` și plasat în rădăcina aplicației. Nu crea un Passenger/custom server. Next standalone citește variabilele `PORT` și `HOSTNAME` din mediul procesului; nu seta port sau host hardcodat. Dacă Passenger nu pornește acest entry point ori nu furnizează interfața/portul așteptat, oprește configurarea și confirmă mecanismul suportat cu IPHost; nu înlocui entry point-ul Next cu un workaround.

**Compatibilitate Passenger de confirmat la IPHost:** documentația cPanel descrie `app.js` ca fișier implicit și menționează configurarea `PassengerStartupFile` pentru alt nume de entry point. Interfața IPHost trebuie deci să accepte `server.js` sau furnizorul să confirme că îl înregistrează pentru Passenger. Pachetul a fost testat ca proces Node autonom; asta nu validează integrarea Passenger specifică hostingului.

Înregistrează logul Passenger unde este disponibil:
`/home/volmermd/logs/passenger.log`.

## 3. Environment variables

Introdu valorile în interfața **Setup Node.js App → Environment variables**. Nu pune secrete în repository, în pachet sau în variabile `NEXT_PUBLIC_*`.

### Required pentru funcțiile corespunzătoare

- `NODE_ENV=production` — selectează și Application mode `Production` în cPanel.
- `NEXT_PUBLIC_SITE_URL=https://volmer.md` — URL-ul public folosit pentru canonical, hreflang, sitemap și structured data.
- `GOOGLE_CALENDAR_ID` — ID-ul calendarului folosit de programări.
- `GOOGLE_SERVICE_ACCOUNT_EMAIL` — emailul contului de serviciu partajat cu calendarul.
- `GOOGLE_PRIVATE_KEY` — cheia privată a service account-ului.
- `TELEGRAM_BOT_TOKEN` — tokenul secret primit de la BotFather.
- `TELEGRAM_CHAT_ID` — ID-ul grupului Telegram în care intră notificările; pentru grupuri și supergrupuri este de regulă negativ.

Fără cele trei variabile Google, aplicația poate porni, dar disponibilitatea și crearea programărilor vor răspunde cu eroare de configurare. `GOOGLE_PRIVATE_KEY` poate fi introdusă ca un singur string cu newline-urile reprezentate literal prin `\n`; aplicația le transformă la runtime în newline-uri reale. Nu adăuga ghilimele suplimentare în jurul valorii decât dacă UI-ul cPanel le cere explicit.

Botul Telegram trebuie adăugat în grup și trebuie să poată trimite mesaje. Dacă variabilele Telegram lipsesc sau Telegram nu răspunde, programarea rămâne salvată în Google Calendar; eroarea notificării apare numai în logul serverului. După modificarea variabilelor, repornește aplicația.

### Optional / viitor

- `VOLMER_LEAD_WEBHOOK_URL` și `VOLMER_LEAD_WEBHOOK_TOKEN` — se configurează împreună numai când destinația de lead este pregătită; tokenul este secret și trebuie să rămână server-side.
- `NEXT_PUBLIC_TELEGRAM_USERNAME` — username Telegram public, fără `@`; în lipsă se folosește linkul Telegram bazat pe numărul public al companiei, sub rezerva setărilor de confidențialitate Telegram.
- `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL` — URL embed opțional pentru hartă.
- `NEXT_PUBLIC_GOOGLE_MAPS_DIRECTIONS_URL` — link opțional pentru indicații; există fallback în cod.

Durata programării este în prezent configurată în cod la 60 de minute; `APPOINTMENT_DURATION_MINUTES` nu este citită de aplicație și nu trebuie setată cu presupunerea că schimbă durata.

## 4. Restart

După upload sau schimbarea variabilelor, folosește acțiunea **Restart** din interfața **Setup Node.js App**, dacă este disponibilă pentru aplicație. Nu presupune existența unei comenzi shell cPanel care nu este documentată de IPHost. Verifică statusul aplicației și Passenger log după restart.

## Vouchere Volmer — configurare inițială

Codul voucherelor este inclus în aplicație, dar emiterea lor la programări este pregătită să funcționeze numai după ce baza de date și secretele administratorului sunt configurate. Nu importa schema în baza de date a altui site și nu activa Remote MySQL pentru conexiunea locală a aplicației.

1. În cPanel, deschide **MySQL Database Wizard** și creează o bază de date dedicată voucherelor și un utilizator separat. Acordă utilizatorului drepturi numai asupra acestei baze. Notează numele complet cu prefixul cPanel, username-ul și hostul bazei indicat de hosting.
2. Deschide **phpMyAdmin**, selectează baza nouă și importă `docs/vouchers-schema.sql` din proiect. Schema folosește InnoDB și este compatibilă cu MariaDB 10.11.
3. În **Setup Node.js App → Environment variables**, adaugă `VOUCHER_DB_HOST`, `VOUCHER_DB_PORT=3306`, `VOUCHER_DB_NAME`, `VOUCHER_DB_USER` și `VOUCHER_DB_PASSWORD`. Pentru `VOUCHER_DB_HOST` folosește valoarea oferită de hosting (de obicei `localhost` pentru baza din același cont); nu ghici hostul dacă interfața sau suportul IPHOST indică altceva.
4. Configurează conturile separate SYSAdmin (`VOUCHER_SYSADMIN_USERNAME` / `VOUCHER_SYSADMIN_PASSWORD`), Admin (`VOUCHER_STAFF_USERNAME` / `VOUCHER_STAFF_PASSWORD`), Acustic (`VOUCHER_ACUSTIC_USERNAME` / `VOUCHER_ACUSTIC_PASSWORD`) și Reception (`VOUCHER_RECEPTION_USERNAME` / `VOUCHER_RECEPTION_PASSWORD`). Fiecare rol trebuie să aibă username distinct. Toate sesiunile folosesc `VOUCHER_STAFF_SESSION_SECRET`, un secret aleatoriu de cel puțin 32 de caractere. Vechea pereche `VOUCHER_AUDIOLOGIST_*` rămâne alias pentru Acustic dacă perechea nouă nu este setată. Parolele și secretele rămân exclusiv în mediul Node.js de pe server.
5. Generează un secret aleatoriu de cel puțin 32 de caractere pentru `VOUCHER_RETENTION_PURGE_SECRET` și păstrează-l numai în mediul Node.js și configurația cron cPanel. Endpointul de curățare este `POST https://volmer.md/api/vouchers/maintenance/purge/`; cronul trebuie să trimită secretul ca `Authorization: Bearer <secret>`. Programează apelul zilnic în **cPanel → Cron Jobs** (de exemplu, `curl -fsS -X POST -H 'Authorization: Bearer SECRETUL_TAU' https://volmer.md/api/vouchers/maintenance/purge/ >/dev/null`). Înlocuiește `SECRETUL_TAU` în interfața cPanel, nu în documente sau repository. Endpointul nu șterge date înainte de 31 ianuarie 2027 și răspunde fără divulgarea datelor voucherelor.
6. Repornește aplicația Node din cPanel. Verifică `https://volmer.md/cupoane/` și `https://volmer.md/volmeradmin/`. Validarea internă este la `https://volmer.md/volmeradmin/validare/`; vechea adresă `/cupoane/validare/` redirecționează acolo. Importă schema extinsă pentru tabelele de clienți, programări și probe. Dacă baza sau schema operațională lipsește, programările online noi nu se confirmă și nu apar în centrul de control.

Voucherul de campanie este de 1.000 MDL, unic și utilizabil o singură dată până la 30 ianuarie 2027 inclusiv. Datele voucherelor se păstrează până la sfârșitul zilei de 30 ianuarie 2027, ora Chișinăului, apoi se șterg începând cu 31 ianuarie. Curățarea se execută prin cronul zilnic cPanel și, ca măsură de rezervă, la verificarea publică a unui voucher. Se emit vouchere cât timp campania este activă; după 30 ianuarie programările continuă normal, fără emiterea unor vouchere deja expirate. Dacă tabela a fost creată cu schema anterioară, actualizează valoarea implicită din `expires_on` rulând `docs/vouchers-expiry-migration.sql` în phpMyAdmin; aplicația scrie explicit termenul de expirare pentru fiecare voucher nou. Pagina de confirmare afișează codul și linkul voucherului; pagina voucherului conține codul QR, numele titularului și datele emiterii/expirării, iar portalul personal poate scana codul și îl poate marca drept folosit. Codul se verifică și se marchează server-side, iar schimbarea de statut este atomică. Rutele voucherelor sunt `noindex` și nu sunt incluse în sitemap.

### Centrul de control și funcții operaționale

`/volmeradmin/` este zona internă, cu `noindex`, autentificare și sesiune HttpOnly semnată. SYSAdmin are acces la toate paginile de business și la diagnosticul tehnic în citire; Admin are toate funcțiile de business fără pagina tehnică; Acustic gestionează programări, fișe/notițe și probe, fără validarea voucherelor ori pagina tehnică; Reception are agenda, datele de contact și validarea voucherelor, fără acces la notițe și probe. API-urile verifică rolul pe server, nu doar meniul afișat. Parolele nu sunt păstrate în baza de date și se schimbă în mediul aplicației.

Panoul sumarizează programările înregistrate în sistem în ultimele 30 de zile și pe cele următoarelor 7 zile, fișele de clienți, voucherele active și probele. Programările online confirmate sunt salvate local împreună cu fișa de client; mesajul liber din formular nu este copiat în sistem. Istoricul din calendarul Google existent înaintea activării nu se importă automat. Secțiunea Clienți permite căutare, adăugare, editare și vizualizarea istoricului de programări și probe. Secțiunea Probe urmărește clientul, brandul/modelul, seria opțională, datele de început și termen; tabloul principal alertează pentru probe ajunse la termen și cele care expiră în următoarele 7 zile. Alertele sunt vizibile la autentificare; portalul nu trimite mesaje automate clienților.

Pentru a activa tabelele operaționale pe o bază care a primit schema veche, reimportă `docs/vouchers-schema.sql` după încărcarea codului nou. Instrucțiunile `CREATE TABLE IF NOT EXISTS` adaugă tabelele clienți, programări și probe fără să șteargă tabela de vouchere; pentru valoarea implicită a expirării aplică separat migrarea menționată mai sus.

**Înainte de activarea pe site:** confirmă din contul IPHOST că planul curent permite aplicația Node.js și baza MariaDB, importă schema, configurează secretele și testează întâi în fereastră de test. Documentația curentă a hostingului indică faptul că Node.js depinde de pachet; compatibilitatea Passenger și pornirea `server.js` trebuie confirmate pentru contul concret.

## 5. Checklist după deployment

Deschide și verifică:

- <https://volmer.md/>
- <https://volmer.md/ro/>
- <https://volmer.md/ru/>
- <https://volmer.md/ro/contact/>
- <https://volmer.md/ru/contact/>
- <https://volmer.md/ro/aparate-auditive/>
- <https://volmer.md/sitemap.xml>
- <https://volmer.md/robots.txt>

După upload și restart, rulează local `npm run sitemap:verify-live` folosind același build din care ai pregătit pachetul. Comanda compară toate URL-urile din sitemapul public cu cele generate de Next și eșuează dacă există pagini lipsă, pagini suplimentare sau duplicate. Dacă răspunsul public încă are `Last-Modified` de la vechiul fișier static ori lista diferă, verifică document root-ul și regulile nginx înainte să trimiți sitemapul în Search Console.

Verifică în browser/network și în cPanel:

- CSS, JS din `/_next/static/...`, logo și imagini din `/images/...` se încarcă fără 404;
- schimbarea RO/RU păstrează pagina echivalentă;
- redirecturile vechi folosesc destinația corectă;
- pagina 404 răspunde corect;
- bannerul de consent apare și Google Maps rămâne blocată până la consimțământ;
- GTM se încarcă după Consent Mode;
- endpointul de disponibilitate (`GET /api/appointments/availability?month=YYYY-MM`) răspunde cu intervale când credentialele Google sunt configurate;
- contactul și formularul lead se comportă potrivit configurației destinației.

Nu trimite o programare reală în calendarul de producție în timpul testelor locale. Pentru testarea post-deploy a creării evenimentului, coordonează un interval dedicat și verifică apoi evenimentul în calendar.

## 6. Ce nu se încarcă

Nu încărca `.env`, `.env.local`, `.env.development.local`, `.env.production.local`, chei JSON Google, chei private, tokens, `.git/`, teste locale sau output-ul static vechi. Secretele se introduc doar prin Environment variables din cPanel.
