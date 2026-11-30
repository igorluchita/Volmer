# Volmer Festive Experience

Modul sezonier RO/RU, activ indiferent de dată. Integrarea este o singură instanță `<SeasonalOverlay />` în `src/app/[locale]/layout.tsx`. Nu schimbă paginile, CSS-ul sau conținutul original.

## Fișiere și tehnologie

- `src/seasonal/SeasonalConfig.ts`: unicul flag `enabled`.
- `src/seasonal/SeasonalOverlay.tsx`: încarcă dinamic scena, fără randare pe server.
- `src/seasonal/FestiveScene.tsx`: ancore măsurate la schimbarea rutei și resize, canvas pentru ninsoare, localizare, controlul animațiilor.
- `src/seasonal/seasonal.module.css`: grafică și animații izolate.
- `public/seasonal/garland-natural-horizontal.png`: ghirlandă originală cu transparență, generată pentru Volmer din referința vizuală furnizată de utilizator. Nu provine dintr-o bibliotecă terță și nu se încarcă de la un serviciu extern la runtime.
- `public/seasonal/frost-edge.svg`, `gift.svg`, `gift-emerald.svg`, `gift-ruby.svg`: ilustrații vectoriale originale, create pentru acest proiect.

Nu s-au instalat biblioteci. Modulul folosește Next.js dynamic import, `next/image` pentru livrarea imaginilor optimizate, SVG, CSS Modules și Canvas 2D. Fișierele PNG sursă rămân în repository; browserul primește versiuni dimensionate și comprimate de Next.js.

## Efecte

Ghirlandă naturală continuă cu ramuri de brad, conuri, bobițe și lumini calde deasupra hero-ului. Nu se afișează decorațiuni sezoniere pe laturile hero-ului. Cristale de ger și viscol pe marginile viewport-ului; ninsoare mai densă pe trei niveluri; până la patru cadouri vectoriale albastre, verzi și roșii, plasate în marginile disponibile și animate independent prin levitație. Moș Crăciun, cu costum roșu, barbă albă și sanie, traversează viewport-ul; fiecare zbor este urmat de o pauză de zece secunde, iar direcția, înălțimea și balansul traseului se schimbă aleatoriu. Elementele decorative nu primesc evenimente pointer. Dialogurile și meniurile au prioritate vizuală. Pe mobil, compoziția este compactă.

`prefers-reduced-motion` oprește automat animațiile și canvas-ul, inclusiv zborul lui Moș Crăciun. Canvas-ul și zborul se suspendă când tab-ul este ascuns. Densitatea particulelor scade pe ecrane mici și dispozitive cu puține nuclee sau `prefers-reduced-data`.

## Dezactivare și eliminare

Setați `enabled: false` în `src/seasonal/SeasonalConfig.ts`, apoi rulați build și redeploy. Flag-ul este evaluat în build-ul Next.js. Cu flag-ul oprit, componenta nu este montată și resursele `/seasonal/` nu sunt cerute de browser.

Pentru eliminare definitivă, ștergeți importurile `SeasonalConfig` și `SeasonalOverlay` și expresia `{seasonalConfig.enabled && ...}` din `src/app/[locale]/layout.tsx`, apoi eliminați `src/seasonal/`, `public/seasonal/` și acest fișier. Nu există dependențe exclusive de dezinstalat.

## Limite

Efectele sunt intenționat concentrate în marginile paginii și în jurul hero-ului pentru a proteja informațiile medicale și formularele. Ninsoarea centrală este translucidă. Cadourile sunt ascunse dacă marginile disponibile sunt prea înguste. Nu există sunet, artificii sau confetti care să distragă. Nu s-au schimbat metadata, sitemap, rute sau date comerciale.
