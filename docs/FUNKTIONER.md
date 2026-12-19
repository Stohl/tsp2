# Funktioner

Allt som fanns i första versionen av TSP Skolan och som finns kvar i den här versionen. Listan användes som checklista vid omskrivningen.

## Öva (startsidan)
- **Teckna själv** – ordet visas, nedräkning (0–5 s, inställning), sedan videon. Svar: *Det kunde jag*, *Behöver öva mer*, *Jag kan det redan*. Nedräkningen kan hoppas över första gången man ser ett ord (inställning, avstängd från början).
- **Se tecknet** – videon visas, välj rätt ord av fyra. Paus efter svar (kortare vid rätt), *Jag kan det redan*. Videon spelas en gång (alla varianter efter varandra, den övade först) och visar sedan *Spela igen*; inställningen *Upprepa videon i Se tecknet* gör att den upprepas (notis i inställningen: kan hjälpa om svarsknapparna ibland inte reagerar på iPhone, där Safari kan missa ett tryck precis när videon tar slut). Rätt svar: videon stannar (slöjan med *Spela igen* ligger kvar om videon redan var slut, så den inte blinkar). Fel svar: den spelas om från första varianten och upprepas medan rätt svar visas (5 s i stället för 1,5 s).
- Alla varianter av ett ord spelas efter varandra (samma ordtext = varianter).
- Varianter räknas som samma ord: när ett ord blir *Kan* – genom svar (alla system), *Jag kan det redan*, ordkortet eller *Kan dessa* i en ordlista – följer varianterna med. *Ta bort från övningen* i ordkortet tar även bort varianter som ligger i *Lär mig*.
- En omgång = 10 ord: ord från *Lär mig* (senast övade först, sedan ordlistans prioritet) plus ett antal ord i Kan för repetition (0–5, inställning). Fylls på från den andra gruppen om det saknas ord. Ord med samma betydelse visas bara en gång per omgång.
- Resultat efter omgången: andel rätt, ord för ord, vilka ord som flyttades till *Kan*.
- **Bokstavering** – 15 rutor: hastighet 0,5× / 0,75× / 1× gånger ordlängd 2–3, 3–4, 4–5, 5–6, 6+. Tio slumpade bokstaverade ord, åtta svarsalternativ med liknande ord. Alla rätt = rutan klarmarkeras.
  - **Titta på hela alfabetet** (`/bokstavering/alfabetet`): A–Ö spelas upp en i taget automatiskt, med bokstaven stor och halvgenomskinlig till höger över videon (där händerna inte är). *Autospela på/av* (på: nästa bokstav när videon är slut, efter Ö börjar den om på A; av: samma bokstav upprepas), föregående/nästa, hastighet (1×/0,75×/0,5×) och alla bokstäver som knappar, A–Ö över hela bredden (8 kolumner på mobil, 10 på bredare skärm), att hoppa till. Tangentbord: mellanslag (autospela) och pilarna.
  - **Handalfabetet** överst på sidan: *Teckna själv* och *Se tecknet* med alla bokstäver i slumpad ordning (`/ova/teckna?handalfabet`, `/ova/se?handalfabet`). Bokstäverna är orden med ämnet *Handalfabetet* i lexikonet (29 st). Bara bokstavens egen video, snabbare tempo: nedräkning högst 2 s, i Se tecknet upprepas videon alltid och nästa bokstav kommer direkt efter rätt svar (0,3 s). Vid fel visas rätt bokstav stort över videon (*Rätt svar* + bokstaven, syns även med mobilens tangentbord) och som grön knapp, medan videon bara fortsätter (börjar inte om), tills man svarar rätt; bara första svaret räknas i resultatet. **Tid och topplista:** tiden per bokstav räknas från att videon börjar spela till rätt svar, plus tre sekunder per fel (`ALPHABET_PENALTY_MS`; sparade tider från när det var en sekund räknades om vid uppdateringen). Efter en hel omgång visas tiden och en topplista i arkadstil (topp 10, snabbast först, den nya placeringen blinkar). *Bästa tid* visas under Se tecknet på Bokstavering och öppnar topplistan. Videorutan är 16:9 som bokstävernas videor. I Se tecknet kan man välja *Svara med tangentbordet*: en textruta för mobilens tangentbord (sista bokstaven man skriver är svaret, rutan blir grön/röd). Valet sparas. Steget byts inte ut mellan bokstäverna, så textrutan behåller fokus och tangentbordet är öppet hela omgången. När tangentbordet öppnas skrollar sidan bara så lite som behövs för att textrutan ska synas (iPhone skrollar annars rutan till mitten och halva videon försvinner). Ingen rubrik *Vilket ord är det?* med handalfabetet. Annars är svarsalternativen hela alfabetet, A–Ö över hela bredden (samma knappar som i uppspelningen; på datorn går det att trycka bokstavens tangent), och *Dölj munnen* gäller. Ingen *Jag kan det redan*. Senaste hela omgången sparas per övning och visas under knapparna (*Senast 26 av 29*). Avslut går tillbaka till Bokstavering.
  - **Bokstäverna hör inte till Lär mig/Kan:** de tas bort ur alla ordlistor (listan *Handalfabetet* försvinner, I, T, U och G försvinner ur blandade listor), räknas inte som varianter av andra ord (lexikonet grupperar t.ex. I med *i*, Å med *å*, Ö med *ö*, X med *X (f.d. Twitter)*), kommer inte med i omgångar eller stora övningar och kan inte läggas till från lexikonet eller i egna listor. Sparade framsteg för bokstäverna tas bort när appen startar. Ordkortet för en bokstav länkar till handalfabetet.
- **Meningar** – nivå 1–4 och *Utan nivå*. En mening blir tillgänglig när alla tecken som lexikonet kopplat till meningen finns i *Kan*. Tio meningar per omgång, i första hand sådana man svarat fel på tidigare (75 %), sedan rätt (25 %), sedan nya. Tips: de tre ord som skulle låsa upp flest meningar, klicka för att lägga till.
  - **Fyll i luckor** (standard): meningen är dold som grå streck. 2–4 av de taggade tecknen blir luckor (huvudordet och innehållsord först, småord bara för att nå två). Ordbrickor: rätt ord i meningens böjning plus tre felaktiga från ord man kan, i samma ordklass och gärna med samma ändelse. *Visa fler ord* fyller i en tredjedel av de dolda orden per tryck, småord först; påverkar inte resultatet. Allt rätt = förstod. Facit med tecknen understrukna, tryck för ordkortet. Tangentbord: 1–9, Backsteg, Enter.
  - **Utan luckor**: video → *Visa meningen* → *Det förstod jag* / *Behöver öva mer*, facit med tecknen understrukna.
  - Hastighet 1×, 0,75× eller 0,5× (knapp uppe till höger, sparas).
  - Platshållare i lexikonets data ("Översättning1 kommer…") rensas bort i databygget.
- **Berättelser** – se nedan.
- **Lekrummet** – se nedan.
- **Lär nytt / Repetera** (startsidan, visas när man kan minst 10 ord och har ord kvar i *Lär mig*): *Repetera* gör att *Teckna själv* och *Se tecknet* bara tar ord i *Kan*, tio per omgång, de man inte övat på längst först (med intervallsystemet: de som är på tur) med lite slump. Fel svar räknas som vanligt. Startsidan börjar på *Lär nytt*, utom när veckomålet är nått (se nedan). *Jag kan det redan* döljs för ord som redan är i *Kan*.
- **Veckomål för nya tecken** (inställningen *Veckomål för nya tecken*, på från början): appen för en dagbok (`activity`, de senaste 60 dagarna, i lokal tid). Ett tecken är *nytt* den dag man svarar på det första gången; en *repetition* är ett svar på ett tecken som redan stod i *Kan* (en per tecken och dag, så samma tecken olika dagar ger flera repetitioner). Målet är 40 nya tecken, 20 med *Tecken med barn*. Startsidan visar *Veckomål: X av 40 nya tecken. Y repetitioner senaste 7 dagarna.* med en mätare (när målet är nått: *Veckomålet nått: X nya tecken.*). Ordet *riktvärde* används inte i appen, bara *mål*. Vid 40 nya tecken på sju dagar är *Repetera* förvalt, det står *Du har nått veckomålet med X nya tecken. Dags att repetera.* ovanför knapparna och inga nya ordlistor föreslås (finns inte Repetera än: *Fortsätt med tecknen du redan har börjat på*). Bakgrund: forskning om successiv återinlärning rekommenderar att man tar fram varje ord några gånger till, med mellanrum, i stället för många gånger samma dag. Dagboken räknas från när funktionen infördes och följer med i export/import.
- **Mitt lärande** – lärda ord, avklarade ordlistor, bokstavering x/15, meningar x/y.
- **Förslag på nya ordlistor** när man har färre än 20 ord att lära sig (kan stängas av).
- **Startguide** för nya användare.

## Inlärningssystem (inställning)
- **Poäng** (standard): rätt +1, fel −1. Vid 5 poäng blir ordet lärt, och ordets varianter följer med. Ett lärt ord som faller till 3 poäng går tillbaka till *Lär mig*.
- **Kör så det ryker**: rätt = lärt direkt, fel = tillbaka till *Lär mig*.
- **Repetition med intervall** (nytt, att testa): som Poäng, men lärda ord får ett datum för nästa repetition (1, 3, 7, 14, 30 … dagar) och repetitionen tar de ord som är mest försenade.

## Ordlistor
- Flikarna *Ordlistor*, *Lär mig*, *Kan*.
- **Ordets status** (ordkortet): inte tillagt → *Lär mig* → *Kan*. Ordkortet visar läget som en mening och nästa steg som knapp (*Lär mig det här tecknet*, *Jag kan det redan*, *Jag kan det nu*, *Ta bort från övningen*, *Öva på det igen*). I *Lär mig* visas en mätare utan siffror för hur nära ordet är *Kan*. I listor har tillagda ord en gul *Lär mig*- eller grön *Kan*-etikett; ord som inte är tillagda har ingen markering.
- **Två delar** (nytt i version 2), växlas överst i fliken *Ordlistor*: *Teckenspråk* (Nivå 1–4 och Fortsättning) och *Tecken med barn* (tecken som stöd, TAKK, för föräldrar och små barn). Barndelen har nio listor i ordning: *Vardag och behov*, *Mat*, *Prata med varandra*, *Familj och hemma*, *Kroppen*, *Bondgården*, *Djur i skogen och på zoo*, *Lek och leksaker*, *Ute och kläder* (`difficulty: 'barn'`, i `scripts/egna-ordlistor.json`). De ersätter *Första orden (1)* och *(2)*, vars ord finns i barnlistorna. Inställningen *Ordlistor* (`track`, väljs också i startguiden: *Lära mig teckenspråk* / *Använda tecken med mitt barn*) styr vilka listor startsidan och startguiden föreslår, *avklarade ordlistor* under Mitt lärande och veckomålet (40 för Teckenspråk, 20 för Tecken med barn). Att växla del i fliken *Ordlistor* är bara bläddring och ändrar inte inställningen. När alla barnlistor är tillagda föreslår startsidan *Fortsätt med teckenspråk*, som byter inställningen. Framstegen är per tecken och gäller i båda delarna.
- Varje lista visar beskrivning, status (inte tillagda / Lär mig / Kan) och orden färgkodade.
- Markera hela listan: *Kan dessa*, *Behöver repetera*, *Vill lära mig*, *Vänta*. *Vänta* sparas för listan (`waitingLists`): listan visar *väntar* och föreslås inte på startsidan (eller vid första starten) förrän man väljer något annat för den. En lista man inte rört har inget val markerat.
- *Lär mig* sorteras på poäng eller namn och visar poäng, rätt/fel och senast övat.

## Lexikon
- Sök (minst 2 bokstäver; exakta träffar först, sedan ord som börjar med söktexten, sedan kortare ord).
- Bläddra per kategori (ämne).
- *Lägg alla i Lär mig*.
- Ordkort: video, beskrivning, hur man tecknar, kategorier, förekomster, exempelmeningar, status (klicka för att byta), länk till lexikonet.

## Berättelser (STS-korpus)
- Filter: *En tecknare* (standard, sparas), *Två* eller *Alla*. Varje rad har en ikon med en eller två figurer.
- Lista med titel, antal tecknare, senast sedd, andel ord du kan. Sorteras som standard på andel ord du kan (högst först) och vid lika andel på längd (kortast först). Sortering även på längd, titel, senast sedd och tecknare.
- Lägg till berättelsens ord i *Lär mig*.
- Spelare: uppspelning och hastighet ovanför videon, texten direkt under den. Glosor och översättningar rullar i takt med videon och den aktuella raden står precis under videon. Scrolla i texten för att spola. Välj vilka nivåer som visas i vänster och höger kolumn (standard: översättning för tecknare 1 till vänster och tecknare 2 till höger), "häng kvar"-läge, och **Gissa** (knapp bredvid play): översättningen döljs och videon pausar efter varje replik. Under videon visas ett kort med *Se igen* (spelar om repliken och stannar igen), *Visa texten* och sedan *Fortsätt*; tryck på texten visar den respektive fortsätter. Korta repliker (under en sekund eller högst två ord, som "Ja.") döljs inte och pausar inte.

## Lekrummet
- Skapa, redigera och ta bort egna ordlistor (namn, beskrivning, ord). Lägg till enskilda ord eller hela ordlistor via sök.
- Dela en ordlista som länk. Den som öppnar länken kan spara listan.
- Välj egna listor och appens listor och kör en stor övning (*Teckna själv* eller *Se tecknet*) med alla ord. Nedräkningen hoppas aldrig över i stora övningar.
- Statistik per lista: senast tränad, senaste resultat. Sortering: skapad, A–Ö, tränat. Visar tio listor, resten bakom *Visa alla*.

## Inställningar
- Ordlistor: *Teckenspråk* eller *Tecken med barn* (se Ordlistor).
- Mörkt tema (eller följ systemet).
- Fråga om nya ordlistor.
- Antal lärda ord att repetera (0–5).
- Tid innan videon visas (0–5 s) och hoppa över nedräkningen första gången (avstängd från början).
- Inlärningssystem.
- Hjälp, exportera och importera framsteg, nollställ allt.

## Tecken för tecken

- Egen övning under *Fler sätt att öva* (`/tecken`). Samma lista med berättelser som Berättelser, med filter och sortering.
- Berättelsen delas i block, ett per översättning (korta repliker som "Ja." hoppas över). Blockets tecken hämtas från tecknarens Glosa_DH och visas i ordning.
- Glosorna tolkas: ord (handform i parentes bort, bindestreck blir mellanslag, `^`/`|` blir "+"), `(pekar)` för PEK/POSS/PRO, bokstavering för `…@b`, `(beskriver)` för `@p`/FORM/`+`, `(gest)`. Hjälpglosor som `mtyp:` visas inte.
- Ord kopplas till lexikonet på texten; vid flera varianter väljs den som korpusens lista för berättelsen anger.
- Grammatiska glosor översätts med en liten tabell kontrollerad mot lexikonets "Glosa i STS-korpus": FUT-NEG → SKA INTE (00164), PERF-NEG → HAR INTE (05071/00064), PERF → HAR GJORT (00699), VETA-INTE → VET INTE (01695/18405). Korpusglosan visas i liten text under.
- Luckor: 1–4 per block efter antal ord (pekningar, gester och bokstaveringar räknas inte), bara innehållsord som finns i lexikonet och förekommer en gång i blocket; ord i *Lär mig*/*Kan* först; helst inte två luckor bredvid varandra. Brickor: rätta plus tre från andra block i samma berättelse.
- Rutan för tecknet som tecknas just nu lyser. Tryck på ett tecken spelar det igen i 0,5× (1 s före till strax efter). Bokstaveringar visas som rutor med ett öga som visar bokstäverna.
- Kontrollera → rätt/fel per lucka och översättningen → Nästa block. Har man bytt plats på två ord, eller satt ett ord från en annan lucka, markeras de gula med en förklaring ("Du blandade ihop VIDEO och FILM"); de räknas fortfarande som fel. Block utan luckor: *Visa översättningen*. Hastighet 1×/0,75×/0,5× (sparas). Resultat när man avslutar eller når slutet; ord kan öppnas i ordkortet.

## Grammatik (nytt)
Egen del med egen menypost (`#/grammatik`). Rör inget av det övriga: koden ligger i `src/features/grammar/` och det sparade (lästa lektioner, resultat) i en egen localStorage-nyckel, `tsp-skolan-grammatik`.
- **22 lektioner i fem kapitel**, med samma upplägg som Isofs webbutbildning *Det svenska teckenspråkets grammatik*: grunderna och glosor; tecknets delar, munnen, motiverade tecken, siffror i tecken, sammansättningar och lån, avbildande verb, handalfabetet; ordklasser, substantiv/adjektiv/adverb, pronomen, verb, tid (HAR-GJORT, SKA, TÄNKER-INTE); teckenföljd, satstyper, bisatser, topik, negation; teckenrummet, perspektiv och samtal. Texterna är skrivna för appen, korta, och varje lektion länkar till Isofs sidor.
- **Exempel** laddas först när man trycker på dem: enskilda tecken (med lexikonets formbeskrivning där det hjälper), meningar ur lexikonet, korta klipp ur fablerna i STS-korpus, och **glosmeningar** som spelas upp tecken för tecken med lexikonets videor (t.ex. JAG HAR-GJORT ÄTA), med glosorna under och det tecken som spelas markerat.
- **Övningar** (14 lektioner): välj betydelse för ett tecken, en glosmening eller ett klipp; lägg tecknen i rätt ordning; klassa tecken (hur de är bildade, vilken munrörelse); välj lexikonets formbeskrivning eller ordklass; avgör om en mening ur lexikonet är nekad eller vilken satstyp den är. Frågorna slumpas varje gång. Resultat och bästa resultat visas på lektionen och i listan.
- Innehållet ligger i `content.ts` och `clips.ts`. Testerna kontrollerar att varje tecken, mening och klipp finns i datan och att klippens tider stämmer med korpusens översättningar.

