# TSP Skolan

En webbapp för att lära sig svenskt teckenspråk. Tecken, meningar och berättelser kommer från
[Teckenspråkslexikon](https://teckensprakslexikon.su.se) och [STS-korpus](https://teckensprakskorpus.su.se)
vid Stockholms universitet och används under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.sv).

Version 2 är en omskrivning från grunden av den första versionen. Alla funktioner finns kvar – se
[docs/FUNKTIONER.md](docs/FUNKTIONER.md).

## Kom igång

Kräver [Node.js](https://nodejs.org) 20 eller senare.

```bash
npm install
npm run dev        # startar appen på http://localhost:5173
```

För att testa på mobilen i samma wifi: `npm run dev -- --host` och öppna adressen som visas under *Network*.

| Kommando            | Gör                                                       |
| ------------------- | --------------------------------------------------------- |
| `npm run dev`       | Utvecklingsserver som laddar om vid ändringar             |
| `npm test`          | Kör testerna för inlärningslogiken                        |
| `npm run build`     | Typkontroll och färdig app i `dist/`                      |
| `npm run preview`   | Visar den byggda appen                                    |
| `npm run data -- <sökväg>` | Bygger om datafilerna från första versionens repo  |

## Publicering

Varje push till `main` bygger appen och publicerar den på GitHub Pages
(`.github/workflows/deploy.yml`). Första gången: gå till repots **Settings → Pages** och välj
**Source: GitHub Actions**.

## Så är koden uppbyggd

```
src/
  data/          Datafilernas format, laddning och uppslagstabeller
  lib/           Regler utan gränssnitt: poängsystem, val av ord, bokstavering, meningar, sök (med tester)
  state/         All sparad data i en enda store (localStorage-nyckeln "tsp-skolan")
  components/    Återanvända delar: video, knappar, dialoger, reglage
  features/      En mapp per del av appen: home, practice, spelling, sentences, stories,
                 playroom, lists, lexicon, word, settings, grammar
  styles/        tokens.css (färger, typsnitt), base.css, components.css, pages.css
scripts/
  build-data.ts  Gör om originaldatan till kompakta filer i public/data/
```

Några principer:

- **En källa till sanningen.** Allt som sparas – framsteg, inställningar, egna listor – finns i
  `src/state/store.ts`. Alla vyer läser därifrån, så de är alltid överens och sidan behöver aldrig laddas om.
- **Reglerna är rena funktioner.** Poängsystemet (`lib/learning.ts`) och valet av ord till en omgång
  (`lib/session.ts`) går att läsa och testa utan att starta appen.
- **Liten data.** Orddatabasen är 1 MB (317 kB komprimerad) i stället för 19 MB. Detaljer om ett ord,
  meningar och berättelser laddas först när de behövs.
- **Riktiga adresser.** Varje vy har en egen adress (`#/lexikon?q=hund`, `#/ova/teckna`), så
  bakåtknappen fungerar och delade länkar går att öppna.

## Data

`public/data/` byggs av `scripts/build-data.ts` från första versionens filer
(`ord_database.json`, `fras_database.json`, `phrase_index.json`, `korpus_index.json`, `korpus/*.json`
och `src/types/wordLists.ts`). Formatet beskrivs i `src/data/format.ts`.

Ordlistorna (namn, nivå, prioritet och ord) hämtas från `wordLists.ts` i första versionen. Egna listor som
lagts till sedan dess, som *Första orden (1)* och *(2)*, finns i `scripts/egna-ordlistor.json`. Lägre
`priority` betyder tidigare i inlärningsordningen, och ord-id:n är samma som i Teckenspråkslexikon
(`teckensprakslexikon.su.se/ord/<id>`).

### Berättelsernas videor

STS-korpus har bytt adresser till sina videor sedan originaldatan skapades, och kan göra det igen.
De aktuella adresserna ligger i `scripts/korpus-videos.json`. Slutar berättelserna att spela:

1. Öppna en berättelse på [teckensprakskorpus.su.se](https://teckensprakskorpus.su.se), till exempel
   `https://teckensprakskorpus.su.se/video/sslc01_345.eaf`.
2. Öppna webbläsarens konsol och kör:

   ```js
   const ids = (await (await fetch('https://stohl.github.io/tsp2/data/korpus/index.json')).json()).map((s) => s.id);
   const out = {};
   for (const id of ids) {
     const html = await (await fetch(`/video/${id}.eaf`)).text();
     out[id] = [...new Set([...html.matchAll(/\/storage\/custom\/([A-Za-z0-9]+\.mp4)/g)].map((m) => m[1]))];
   }
   copy(JSON.stringify(out));
   ```

3. Klistra in resultatet i `scripts/korpus-videos.json` och kör `npm run data -- <sökväg till första versionen>`.
