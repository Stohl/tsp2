/**
 * Grammatikens lektioner.
 *
 * Upplägget följer Isofs webbutbildning "Det svenska teckenspråkets grammatik", men texterna är skrivna för appen:
 * korta, med ett exempel till varje poäng. Alla videor kommer från Teckenspråkslexikon och STS-korpus. Varje lektion
 * länkar till motsvarande sidor hos Isof för den som vill läsa mer.
 *
 * Glosmeningarna (type: 'sequence') byggs av lexikonets videor, ett tecken i taget. De visar tecknens ordning men
 * inte övergångarna mellan tecknen eller ansiktets grammatik. Det står i lektionerna där det spelar roll.
 */
import type { Chapter, Lesson, SignRef } from './types';

export const ISOF_URL =
  'https://www.isof.se/svenskt-teckensprak/laromedel-och-utbildningsmaterial/det-svenska-teckensprakets-grammatik';

// ------------------------------------------------------------------ Tecken som används i flera lektioner

const s = (id: string, gloss: string): SignRef => ({ id, gloss });

const JAG = s('02798', 'JAG');
const PEK = s('00479', 'PEK');
const PAPPA = s('02557', 'PAPPA');
const MAMMA = s('00188', 'MAMMA');
const KATT = s('00344', 'KATT');
const HUND = s('00222', 'HUND');
const BIL = s('02158', 'BIL');
const LÄRARE = s('01353', 'LÄRARE');
const KÖPA = s('06832', 'KÖPA');
const ÄTA = s('01267', 'ÄTA');
const BADA = s('00529', 'BADA');
const SIMMA = s('00666', 'SIMMA');
const SOVA = s('03253', 'SOVA');
const HA = s('16234', 'HA');
const SNÄLL = s('01090', 'SNÄLL');
const GLAD = s('00165', 'GLAD');
const STOR = s('00607', 'STOR');
const DYR = s('03856', 'DYR');
const MER = s('05218', 'MER');
const MÅNGA = s('01061', 'MÅNGA');
const TRE = s('11880', 'TRE');
const MIN = s('00187', 'MIN');
const POSS = s('15856', 'POSS');
const INTE = s('00646', 'INTE');
const HAR_GJORT = s('00699', 'HAR-GJORT');
const HAR_INTE_GJORT = s('00064', 'HAR-INTE-GJORT');
const SKA = s('02238', 'SKA');
const TÄNKER_INTE = s('05135', 'TÄNKER-INTE');
const I_GÅR = s('02688', 'I-GÅR');
const I_MORGON = s('02690', 'I-MORGON');
const STOCKHOLM = s('06495', 'STOCKHOLM');

export const CHAPTERS: Chapter[] = [
  { id: 'grund', title: 'Grunderna', description: 'Om språket och hur tecken skrivs' },
  { id: 'tecken', title: 'Hur tecken byggs', description: 'Handform, läge, rörelse, munnen och hur nya tecken bildas' },
  { id: 'former', title: 'Ord och former', description: 'Ordklasser, flertal, pronomen, verb och tid' },
  { id: 'meningar', title: 'Meningar', description: 'Ordföljd, frågor, bisatser och negation' },
  { id: 'rummet', title: 'Rummet, kroppen och samtalet', description: 'Platser i rummet, perspektiv och hur ett samtal börjar' },
];

export const LESSONS: Lesson[] = [
  // ================================================================ Grunderna
  {
    id: 'om-teckensprak',
    chapter: 'grund',
    title: 'Om svenskt teckenspråk',
    summary: 'Ett eget språk med egen grammatik, som syns i hela överkroppen.',
    isof: [['om-svenskt-teckensprak', 'Om svenskt teckenspråk']],
    sections: [
      {
        text: [
          'Svenskt teckenspråk är ett eget språk, inte svenska med händerna. Det har ett eget ordförråd och en egen grammatik, och sedan 2009 har det en särskild ställning i språklagen.',
          'Teckenspråk är inte internationellt. Det finns många olika teckenspråk i världen, och de har vuxit fram på olika platser. Språket förs oftast inte vidare i familjen utan där teckenspråkiga möts: i förskolor, skolor och föreningar.',
        ],
      },
      {
        heading: 'Mer än händerna',
        text: [
          'Teckenspråk uppfattas med synen. Händernas form, läge och rörelse bär mycket, men munnen, ansiktet, blicken, huvudet och överkroppen hör också till grammatiken. Det gör även rummet framför den som tecknar.',
          'Det finns ingen skriftform. I läromedel och forskning skrivs tecken därför som glosor, se nästa lektion.',
        ],
      },
      {
        heading: 'Variation',
        text: [
          'Som alla språk förändras teckenspråket och varierar mellan människor. Ålder, var man kommer ifrån och hur formellt sammanhanget är påverkar vilka tecken man väljer. Lexikonet har till exempel flera tecken för SVERIGE.',
        ],
        examples: [
          { type: 'sign', id: '01241', gloss: 'SVERIGE', meaning: 'Sverige', note: 'Det vanligaste tecknet' },
          { type: 'sign', id: '26234', gloss: 'SVERIGE', meaning: 'Sverige', note: 'Används i Växjötrakten' },
          { type: 'sign', id: '26235', gloss: 'SVERIGE', meaning: 'Sverige', note: 'Används i Härnösandstrakten' },
        ],
      },
      {
        heading: 'Taktilt teckenspråk',
        text: [
          'Personer med dövblindhet kan använda taktilt teckenspråk. Då följer mottagaren tecknen med händerna i stället för att se dem.',
        ],
      },
    ],
  },
  {
    id: 'glosor',
    chapter: 'grund',
    title: 'Så läser du glosor',
    summary: 'Tecken skrivs med versaler. Här är förkortningarna du stöter på.',
    isof: [['webbutbildningens-innehall/om-transkriptioner', 'Om transkriptioner']],
    sections: [
      {
        text: [
          'En glosa är en etikett för ett tecken: ett svenskt ord i versaler, till exempel BIL. Den talar om vilket tecken det är, men den är ingen översättning. Översättningen skrivs med vanliga bokstäver, ofta inom enkla citattecken: ’jag har en bil’.',
          'Ett tecken som behöver flera svenska ord får bindestreck. VET-INTE är ett enda tecken.',
        ],
        examples: [
          { type: 'sign', id: '01695', gloss: 'VET-INTE', meaning: 'vet inte' },
          {
            type: 'sequence',
            signs: [JAG, HA, BIL],
            meaning: 'jag har en bil',
            note: 'Glosmeningar som den här spelas upp ett tecken i taget.',
          },
        ],
      },
      {
        heading: 'Glosmeningarna i appen',
        text: [
          'Många exempel här är glosmeningar som spelas upp tecken för tecken med lexikonets videor. De visar i vilken ordning tecknen kommer. Men varje tecken visas i sin grundform: övergångarna mellan tecknen, och det ansiktet gör för grammatiken, syns inte. Därför finns också riktiga meningar ur lexikonet och klipp ur STS-korpus.',
        ],
      },
      {
        heading: 'Förkortningar i forskning och korpus',
        text: [
          'I STS-korpus och i grammatikböcker används några förkortningar. I appen skrivs de oftast ut, men det är bra att känna igen dem.',
        ],
        list: [
          ['PRO-1', 'jag (första person)'],
          ['PRO', 'du, han, hon, hen, den eller det – beroende på vart man pekar'],
          ['POSS-1, POSS', 'min – och din, hans, hennes beroende på riktningen'],
          ['PEK', 'en pekning, ofta efter ett substantiv: ’den där’'],
          ['PERF', 'har gjort, har varit (här: HAR-GJORT)'],
          ['PERF-NEG', 'har inte gjort (här: HAR-INTE-GJORT)'],
          ['FUT-NEG', 'tänker inte, ska inte (här: TÄNKER-INTE)'],
          ['A^B', 'sammansättning av två tecken'],
          ['A*B', 'två tecken som smält ihop i en fras'],
          ['…@b', 'bokstaverat tecken'],
          ['…@rd', 'tecken med upprepad rörelse (reduplikation)'],
          ['…@p', 'avbildande tecken'],
        ],
      },
    ],
  },

  // ================================================================ Hur tecken byggs
  {
    id: 'tecknets-delar',
    chapter: 'tecken',
    title: 'Tecknets delar',
    summary: 'Handform, läge och rörelse – samtidigt.',
    isof: [
      ['teckenbildning/lexikala-tecken/teckenuppbyggnad', 'Teckenuppbyggnad'],
      ['teckenbildning/lexikala-tecken/teckenuppbyggnad/handerna', 'Händerna'],
    ],
    sections: [
      {
        text: [
          'Ett tecken kan delas upp i mindre delar, ungefär som ett ord består av ljud. Byter man ett ljud blir det ett annat ord: pil blir bil. På samma sätt kan två tecken skilja sig åt i bara en enda del.',
          'Händernas del av tecknet beskrivs med tre aspekter som görs samtidigt:',
        ],
        list: [
          ['Artikulator', 'Hur handen är formad (handform) och hur den är riktad och vänd (attityd).'],
          [
            'Artikulationsställe',
            'Var tecknet görs: vid huvudet, i ansiktet, på bröstet, på den andra handen eller i rummet framför kroppen.',
          ],
          [
            'Artikulation',
            'Rörelsen: åt vilket håll, på vilket sätt (båge, cirkel, vridning, spelande fingrar) och hur händerna rör sig mot varandra eller mot kroppen.',
          ],
        ],
      },
      {
        heading: 'Läs lexikonets beskrivning',
        text: [
          'Teckenspråkslexikon beskriver varje tecken med just de här delarna: först handformen, sedan hur handen är riktad och vänd, sist rörelsen och var den görs. Titta på tecknet och jämför med beskrivningen.',
        ],
        examples: [
          { type: 'sign', id: '02158', gloss: 'BIL', meaning: 'bil', note: 'Görs i rummet framför kroppen.', form: true },
          { type: 'sign', id: '01090', gloss: 'SNÄLL', meaning: 'snäll', note: 'Görs vid kinden.', form: true },
          { type: 'sign', id: '00165', gloss: 'GLAD', meaning: 'glad', note: 'Görs på bröstet.', form: true },
        ],
      },
      {
        heading: 'En hand eller två',
        text: [
          'Många tecken görs med en hand. När båda händerna rör sig har de samma handform och rör sig likadant, samtidigt eller växelvis, som i BIL. Har händerna olika form är den ena stilla och blir ett ställe där den aktiva handen gör tecknet, som i SKRIVA.',
          'Den aktiva handen är oftast höger hand hos högerhänta och vänster hos vänsterhänta. Ett tecken har högst två olika handformer och två olika lägen.',
        ],
        examples: [
          {
            type: 'sign',
            id: '03410',
            gloss: 'SKRIVA',
            meaning: 'skriva',
            note: 'Den passiva handen är underlaget.',
            form: true,
          },
        ],
      },
    ],
    exercise: {
      title: 'Vilken beskrivning passar?',
      intro: 'Titta på tecknet och välj lexikonets beskrivning. Titta på handformen, var tecknet görs och hur det rör sig.',
      tasks: [
        {
          type: 'form',
          count: 8,
          // Tecken där handformen syns tydligt och beskrivningarna skiljer sig åt
          pool: [
            '02158', // bil
            '01090', // snäll
            '00165', // glad
            '00222', // hund
            '03410', // skriva
            '02584', // tänka
            '02659', // näsa
            '00696', // hus
            '03253', // sova
            '02246', // cykla
            '00666', // simma
            '00610', // bok
            '00344', // katt
            '01267', // äta
            '01353', // lärare
            '15383', // ledsen
            '03043', // tallrik
            '06832', // köpa
            '02667', // öra
            '00607', // stor
            '00625', // hjälpa
            '00721', // ge
            '12313', // fundera
            '01655', // orolig
          ],
        },
      ],
    },
  },
  {
    id: 'munnen',
    chapter: 'tecken',
    title: 'Munnen',
    summary: 'Munrörelser hör till tecknet – lånade från svenskan eller egna.',
    isof: [
      ['teckenbildning/lexikala-tecken/teckenuppbyggnad/munnen', 'Munnen'],
      [
        'teckenbildning/lexikala-tecken/bildningssatt-for-lexikala-tecken/inlan-fran-andra-sprak/svenskinlanade-munrorelser',
        'Svenskinlånade munrörelser',
      ],
    ],
    sections: [
      {
        text: ['Munnen är tecknets andra del. De flesta tecken görs med en bestämd munrörelse. Den finns i två sorter:'],
        list: [
          [
            'Lånad från svenskan',
            'Munnen visar en förkortad bild av det svenska ordet – inte hela ordet, bara en eller några få munrörelser.',
          ],
          ['Teckenspråklig', 'En munrörelse som har vuxit fram i teckenspråket och inte motsvarar något svenskt ord.'],
        ],
        examples: [
          { type: 'sign', id: '00222', gloss: 'HUND', meaning: 'hund', note: 'Munnen visar det svenska ordet.' },
          { type: 'sign', id: '01695', gloss: 'VET-INTE', meaning: 'vet inte', note: 'Teckenspråklig munrörelse.' },
          { type: 'sign', id: '00699', gloss: 'HAR-GJORT', meaning: 'har gjort, har varit', note: 'Teckenspråklig munrörelse.' },
        ],
      },
      {
        heading: 'Munnen skiljer tecken åt',
        text: [
          'Ibland ser händerna likadana ut i två tecken, och det är munnen som visar vilket som menas. Nya tecken kan också bildas genom att ett tecken som redan finns får en ny svensk munrörelse.',
        ],
      },
      {
        heading: 'Munnen som adverb',
        text: [
          'Det finns också munrörelser som inte hör till ett visst tecken utan lägger till betydelse, ungefär som ett adverb: att något görs mödosamt, lätt eller bestämt, eller att något är litet eller stort. De används mest med verb och avbildande tecken. JÄTTESTOR har en fast munrörelse som förstärker storleken.',
        ],
        examples: [{ type: 'sign', id: '01702', gloss: 'JÄTTESTOR', meaning: 'jättestor' }],
      },
    ],
    exercise: {
      title: 'Vilken sorts munrörelse?',
      intro: 'Titta på munnen. Visar den det svenska ordet, eller är det en teckenspråklig munrörelse?',
      tasks: [
        {
          type: 'classify',
          question: 'Vilken sorts munrörelse har tecknet?',
          options: ['Lånad från svenskan', 'Teckenspråklig'],
          count: 8,
          items: [
            { id: '00699', gloss: 'HAR-GJORT', answer: 'Teckenspråklig' },
            { id: '01695', gloss: 'VET-INTE', answer: 'Teckenspråklig' },
            { id: '20533', gloss: 'INTE-ÄNNU', answer: 'Teckenspråklig' },
            { id: '00064', gloss: 'HAR-INTE-GJORT', answer: 'Teckenspråklig' },
            { id: '01702', gloss: 'JÄTTESTOR', answer: 'Teckenspråklig' },
            { id: '00459', gloss: 'TÄNKER-INTE', answer: 'Teckenspråklig' },
            { id: '02158', gloss: 'BIL', answer: 'Lånad från svenskan' },
            { id: '00222', gloss: 'HUND', answer: 'Lånad från svenskan' },
            { id: '00188', gloss: 'MAMMA', answer: 'Lånad från svenskan' },
            { id: '00344', gloss: 'KATT', answer: 'Lånad från svenskan' },
            { id: '01353', gloss: 'LÄRARE', answer: 'Lånad från svenskan' },
            { id: '02557', gloss: 'PAPPA', answer: 'Lånad från svenskan' },
          ],
        },
      ],
    },
  },
  {
    id: 'motiverade-tecken',
    chapter: 'tecken',
    title: 'Tecken som visar och pekar',
    summary: 'Många tecken avbildar något – men man måste ändå lära sig dem.',
    isof: [
      ['teckenbildning/lexikala-tecken/bildningssatt-for-lexikala-tecken/motiverade-tecken', 'Motiverade tecken'],
      ['teckenbildning/lexikala-tecken/bildningssatt-for-lexikala-tecken/arbitrara-tecken', 'Arbiträra tecken'],
    ],
    sections: [
      {
        text: [
          'I talade språk har ordets form oftast inget med betydelsen att göra: ljudet ”stol” liknar inte en stol. I teckenspråk går det ofta att se varför ett tecken ser ut som det gör. Sådana tecken kallas motiverade.',
          'Motiverade tecken är ändå fasta tecken som måste läras in. BOLL visar en rund form men betyder ’boll’, inte ’något runt’. Ofta ser man kopplingen först när man vet vad tecknet betyder.',
        ],
      },
      {
        heading: 'Fyra sätt',
        text: [],
        list: [
          ['Pekar', 'Tecknet pekar på det som menas, ofta en kroppsdel.'],
          ['Visar formen', 'Händerna formar hela föremålet eller en del av det.'],
          ['Visar rörelsen', 'Tecknet härmar en rörelse: hur något rör sig eller hur man hanterar det.'],
          [
            'Bild för något abstrakt',
            'Något som inte syns visas med en bild eller en association. Tecken för känslor görs ofta på bröstet, tecken för tankar vid huvudet.',
          ],
        ],
        examples: [
          { type: 'sign', id: '02659', gloss: 'NÄSA', meaning: 'näsa', note: 'Pekar.' },
          { type: 'sign', id: '00696', gloss: 'HUS', meaning: 'hus', note: 'Visar formen: tak och väggar.' },
          { type: 'sign', id: '01374', gloss: 'ELEFANT', meaning: 'elefant', note: 'Visar en del av formen: snabeln.' },
          { type: 'sign', id: '02246', gloss: 'CYKLA', meaning: 'cykla', note: 'Visar rörelsen: att trampa.' },
          { type: 'sign', id: '00610', gloss: 'BOK', meaning: 'bok', note: 'Visar hur man öppnar en bok.' },
          { type: 'sign', id: '02584', gloss: 'TÄNKA', meaning: 'tänka', note: 'Vid pannan – där tankarna finns.' },
          { type: 'sign', id: '15383', gloss: 'LEDSEN', meaning: 'ledsen', note: 'På bröstet – där känslorna känns.' },
        ],
      },
      {
        heading: 'Arbiträra tecken',
        text: [
          'När det inte längre går att se någon koppling mellan form och betydelse kallas tecknet arbiträrt, godtyckligt. Många sådana tecken var nog motiverade en gång, men formen har ändrats med tiden. Det finns lite dokumenterat om hur teckenspråket såg ut förr.',
        ],
      },
    ],
    exercise: {
      title: 'Hur är tecknet motiverat?',
      intro: 'Titta på tecknet och fundera på vad det visar.',
      tasks: [
        {
          type: 'classify',
          question: 'Hur är tecknet motiverat?',
          options: ['Pekar', 'Visar formen', 'Visar rörelsen', 'Bild för något abstrakt'],
          count: 10,
          items: [
            { id: '02659', gloss: 'NÄSA', answer: 'Pekar' },
            { id: '02636', gloss: 'ÖGA', answer: 'Pekar' },
            { id: '02667', gloss: 'ÖRA', answer: 'Pekar' },
            { id: '13536', gloss: 'MAGE', answer: 'Pekar' },
            { id: '01205', gloss: 'BOLL', answer: 'Visar formen' },
            { id: '00696', gloss: 'HUS', answer: 'Visar formen' },
            { id: '03043', gloss: 'TALLRIK', answer: 'Visar formen' },
            { id: '01374', gloss: 'ELEFANT', answer: 'Visar formen' },
            { id: '02246', gloss: 'CYKLA', answer: 'Visar rörelsen' },
            { id: '00666', gloss: 'SIMMA', answer: 'Visar rörelsen' },
            { id: '00610', gloss: 'BOK', answer: 'Visar rörelsen' },
            { id: '04238', gloss: 'GÅ', answer: 'Visar rörelsen' },
            { id: '02584', gloss: 'TÄNKA', answer: 'Bild för något abstrakt' },
            { id: '00165', gloss: 'GLAD', answer: 'Bild för något abstrakt' },
            { id: '15383', gloss: 'LEDSEN', answer: 'Bild för något abstrakt' },
            { id: '01655', gloss: 'OROLIG', answer: 'Bild för något abstrakt' },
            { id: '12313', gloss: 'FUNDERA', answer: 'Bild för något abstrakt' },
          ],
        },
      ],
    },
  },
  {
    id: 'siffror',
    chapter: 'tecken',
    title: 'Siffror i tecken',
    summary: 'Ett tal kan byggas in i ett annat tecken: klockan fem, tre kronor, vi tre.',
    isof: [['teckenbildning/lexikala-tecken/bildningssatt-for-lexikala-tecken/siffertecken', 'Siffertecken']],
    sections: [
      {
        text: [
          'Räkneorden har var sin handform. Ofta syns talet direkt: handen visar lika många fingrar.',
          'Handformen för ett tal kan sedan sättas ihop med rörelsen från ett annat tecken. Då blir det ett nytt tecken, där talet är inbyggt. Det kallas siffertecken.',
        ],
        examples: [
          { type: 'sign', id: '11879', gloss: 'TVÅ', meaning: 'två' },
          { type: 'sign', id: '11882', gloss: 'FEM', meaning: 'fem' },
        ],
      },
      {
        heading: 'Så byggs de ihop',
        text: ['Titta på handen i det första tecknet och sedan i det andra. Handformen är densamma – det är rörelsen som är ny.'],
        examples: [
          { type: 'sequence', signs: [s('11882', 'FEM'), s('01088', 'KLOCKAN-FEM')], meaning: 'fem → klockan fem' },
          { type: 'sequence', signs: [s('11879', 'TVÅ'), s('01580', 'FÖR-TVÅ-ÅR-SEDAN')], meaning: 'två → för två år sedan' },
          { type: 'sequence', signs: [s('11880', 'TRE'), s('01206', 'TREDJE-PLATS')], meaning: 'tre → tredje plats' },
        ],
      },
      {
        heading: 'Var syns talen?',
        text: [
          'Talet byggs in i tecken för klockslag, kronor, gånger, placeringar och våningar, och i tidsuttryck: år, månader, veckor, dagar och timmar, bakåt och framåt i tiden. Det kan till och med byggas in i pronomen: VI-TRE, DE-FYRA.',
        ],
        examples: [
          { type: 'sign', id: '01182', gloss: 'FEM-KRONOR', meaning: 'fem kronor' },
          { type: 'sign', id: '01337', gloss: 'OM-TVÅ-VECKOR', meaning: 'om två veckor' },
          { type: 'sign', id: '17819', gloss: 'VI-TRE', meaning: 'vi tre' },
        ],
      },
      {
        heading: 'Samma handform, olika betydelse',
        text: [
          'Med samma handform kan man alltså säga många saker. Handformen för ett finns i ett, första plats, klockan ett och en krona – rörelsen avgör vilket. Siffertecken kan också riktas mot en plats i rummet, precis som pronomen.',
        ],
      },
    ],
    exercise: {
      title: 'Hur många?',
      intro:
        'Du behöver inte kunna tecknen. Titta på handen och räkna – talet syns i handformen. Vad tecknet handlar om står ovanför videon.',
      tasks: [
        {
          type: 'count',
          plain: 3,
          count: 7,
          subjects: [
            ['Siffror / Klocka', 'Klockslag'],
            ['Siffror / Kronor', 'Kronor'],
            ['Siffror / Veckor', 'Veckor'],
            ['Siffror / År', 'År'],
            ['Siffror / Placering', 'Placering'],
            ['Siffror / Gånger', 'Antal gånger'],
            ['Siffror / Våning', 'Våning'],
            ['Siffror / Timmar', 'Timmar'],
          ],
        },
      ],
    },
  },
  {
    id: 'sammansattningar-och-lan',
    chapter: 'tecken',
    title: 'Sammansättningar och lån',
    summary: 'Nya tecken av två gamla – och lån från svenskan och andra teckenspråk.',
    isof: [
      ['teckenbildning/lexikala-tecken/bildningssatt-for-lexikala-tecken/sammansatta-tecken', 'Sammansatta tecken'],
      ['teckenbildning/lexikala-tecken/bildningssatt-for-lexikala-tecken/inlan-fran-andra-sprak', 'Inlån från andra språk'],
    ],
    sections: [
      {
        heading: 'Sammansatta tecken',
        text: [
          'Två tecken kan sättas ihop till ett nytt med en egen betydelse. Ofta lånar man en svensk sammansättning och tecknar delarna var för sig: SJUK och HUS blir SJUKHUS, HÖG och SKOLA blir HÖGSKOLA.',
          'Delarna slipas ofta ihop. Den första delen kan tappa en upprepning eller ta över handformen från den andra, så att rörelserna flyter ihop. Lexikonets beskrivning skiljer delarna åt med //.',
        ],
        examples: [
          { type: 'sign', id: '04608', gloss: 'SJUK^HUS', meaning: 'sjukhus', form: true },
          { type: 'sign', id: '10529', gloss: 'HÖG^SKOLA', meaning: 'högskola', form: true },
          { type: 'sign', id: '00630', gloss: 'DÖV^FÖRENING', meaning: 'dövförening' },
        ],
      },
      {
        heading: 'Bokstaverade tecken',
        text: [
          'Vissa tecken började som ett bokstaverat svenskt ord. Med tiden har bokstaveringen slipats till ett vanligt tecken, ofta med bara två handformer kvar. Några av de vanligaste är JA, NU och TYP. En del bokstaverade tecken används för att betona, andra bygger på förkortningar.',
        ],
        examples: [
          { type: 'sign', id: '09027', gloss: 'JA@b', meaning: 'ja' },
          { type: 'sign', id: '03965', gloss: 'NU@b', meaning: 'nu' },
          { type: 'sign', id: '05434', gloss: 'TYP@b', meaning: 'typ' },
        ],
      },
      {
        heading: 'Initialtecken',
        text: [
          'I ett initialtecken är handformen en bokstav ur handalfabetet: första bokstaven i det svenska ordet. I övrigt byggs tecknet som vanligt. Flera veckodagar är initialtecken.',
        ],
        examples: [
          { type: 'sign', id: '04457', gloss: 'MÅNDAG', meaning: 'måndag', note: 'M-handen.' },
          { type: 'sign', id: '07357', gloss: 'ONSDAG', meaning: 'onsdag', note: 'O-handen.' },
          { type: 'sign', id: '03442', gloss: 'TACK', meaning: 'tack', note: 'T-handen.' },
        ],
      },
      {
        heading: 'Lån från andra teckenspråk',
        text: [
          'Ett fåtal tecken kommer från andra länders teckenspråk. De anpassas ofta till svenskt teckenspråk: en handform som inte finns i svenskan byts mot en som liknar. Lexikonets tecken för USA:s delstater är lånade från amerikanskt teckenspråk, ASL.',
        ],
        examples: [{ type: 'sign', id: '16206', gloss: 'TEXAS', meaning: 'Texas' }],
      },
    ],
    exercise: {
      title: 'Hur har tecknet bildats?',
      intro: 'Två tecken i rad, en bokstavering, en bokstav som handform eller ett lån från ASL?',
      tasks: [
        {
          type: 'classify',
          question: 'Hur har tecknet bildats?',
          options: ['Sammansättning', 'Bokstaverat tecken', 'Initialtecken', 'Lån från ASL'],
          count: 10,
          items: [
            { id: '04608', gloss: 'SJUKHUS', answer: 'Sammansättning' },
            { id: '10529', gloss: 'HÖGSKOLA', answer: 'Sammansättning' },
            { id: '00630', gloss: 'DÖVFÖRENING', answer: 'Sammansättning' },
            { id: '09027', gloss: 'JA', answer: 'Bokstaverat tecken' },
            { id: '03965', gloss: 'NU', answer: 'Bokstaverat tecken' },
            { id: '05434', gloss: 'TYP', answer: 'Bokstaverat tecken' },
            { id: '08984', gloss: 'IN', answer: 'Bokstaverat tecken' },
            { id: '08479', gloss: 'NY', answer: 'Bokstaverat tecken' },
            { id: '04457', gloss: 'MÅNDAG', answer: 'Initialtecken' },
            { id: '07357', gloss: 'ONSDAG', answer: 'Initialtecken' },
            { id: '01416', gloss: 'SÖNDAG', answer: 'Initialtecken' },
            { id: '03442', gloss: 'TACK', answer: 'Initialtecken' },
            { id: '16206', gloss: 'TEXAS', answer: 'Lån från ASL' },
            { id: '16185', gloss: 'MONTANA', answer: 'Lån från ASL' },
            { id: '16214', gloss: 'ARIZONA', answer: 'Lån från ASL' },
          ],
        },
      ],
    },
  },
  {
    id: 'avbildande-verb',
    chapter: 'tecken',
    title: 'Avbildande verb',
    summary: 'Tecken som visar var något finns, hur det rör sig eller hur man håller det.',
    isof: [['teckenbildning/avbildande-verb', 'Avbildande verb']],
    sections: [
      {
        text: [
          'Tecknen i lexikonet har en fast form och en fast betydelse. Avbildande verb fungerar annorlunda: de har ingen grundform utan formas efter situationen man beskriver. Ett enda avbildande verb kan behöva många svenska ord för att översättas.',
          'Handen står för något – en person, ett djur, ett föremål – och placeringen och rörelsen i rummet visar var det är och vad det gör. Utan sammanhang är de svåra att förstå, ungefär som orden här, nu och han.',
        ],
      },
      {
        heading: 'Tre sorter',
        text: ['Klippen är ur fabler i STS-korpus. Titta efter handen som föreställer något.'],
        list: [
          [
            'Befintlighet och förflyttning',
            'Handen är föremålet. Handformen väljs efter formen: flata handen för något platt, pekfingret för något långsmalt. En kort rörelse nedåt visar att något finns där, en längre rörelse att det förflyttar sig.',
          ],
          ['Hantering', 'Handen visar greppet – hur man håller ett glas eller ett papper – och rörelsen vad man gör med det.'],
          [
            'Form och storlek',
            'Händerna ritar upp formen eller visar hur stort något är. Munnen lägger ofta till liten, stor eller jättestor.',
          ],
        ],
        examples: [
          { type: 'clip', clip: 'lejon-lag', note: 'Befintlighet: lejonet ligger där.' },
          { type: 'clip', clip: 'mus-nosen', note: 'Förflyttning: musen springer.' },
          { type: 'clip', clip: 'lejon-fangade', note: 'Hantering: tassen fångar musen.' },
          { type: 'clip', clip: 'kottben', note: 'Form och storlek: köttbenet.' },
        ],
      },
      {
        heading: 'Från avbildande till lexikalt',
        text: [
          'Många vanliga tecken började som avbildande verb. Formen har stelnat, tecknet har fått en munrörelse, och nu finns det i lexikonet. Avbildande verb har också kallats klassifikatorer och polysyntetiska tecken.',
        ],
      },
    ],
    exercise: {
      title: 'Vad visar handen?',
      intro: 'Klipp ur fablerna i STS-korpus. Översättningen står ovanför klippet – titta på handen som föreställer något.',
      tasks: [
        {
          type: 'classify',
          question: 'Vad visar det avbildande verbet?',
          options: ['Var något finns', 'Hur något förflyttar sig', 'Hur man håller något', 'Form och storlek'],
          count: 6,
          items: [
            { clip: 'lejon-lag', answer: 'Var något finns' },
            { clip: 'hare-buske', answer: 'Var något finns' },
            { clip: 'mus-nosen', answer: 'Hur något förflyttar sig' },
            { clip: 'bybor-ner', answer: 'Hur något förflyttar sig' },
            { clip: 'bybor-ut', answer: 'Hur något förflyttar sig' },
            { clip: 'lejon-fangade', answer: 'Hur man håller något' },
            { clip: 'lejon-tassen', answer: 'Hur man håller något' },
            { clip: 'samla-faren', answer: 'Hur man håller något' },
            { clip: 'kottben', answer: 'Form och storlek' },
          ],
        },
      ],
    },
  },
  {
    id: 'handalfabetet',
    chapter: 'tecken',
    title: 'Handalfabetet',
    summary: 'En handform för varje bokstav – för namn och ord utan tecken.',
    isof: [['teckenbildning/handalfabetet', 'Handalfabetet']],
    sections: [
      {
        text: [
          'Handalfabetet har en handform för varje bokstav i svenskan. Det infördes av Pär Aron Borg, som startade den första undervisningen för döva i Sverige 1809.',
          'I dag används det mest för att bokstavera namn på personer, platser, föreningar och företag, och för ord som saknar tecken, som facktermer. Varje bokstav tecknas tillsammans med munrörelsen för bokstaven.',
          'Handalfabetet är också grunden för bokstaverade tecken och initialtecken.',
        ],
        links: [
          { to: '/bokstavering/alfabetet', label: 'Titta på hela alfabetet' },
          { to: '/bokstavering', label: 'Öva bokstavering' },
        ],
      },
    ],
  },

  // ================================================================ Ord och former
  {
    id: 'ordklasser',
    chapter: 'former',
    title: 'Ordklasser',
    summary: 'Inga ändelser – ordklassen syns på betydelsen och platsen i meningen.',
    isof: [['grammatik/ordklasser', 'Ordklasser']],
    sections: [
      {
        text: [
          'Svenskt teckenspråk har nio ordklasser: substantiv, verb, hjälpverb, adjektiv, adverb, räkneord, pronomen, konjunktioner och prepositioner.',
          'I svenska syns ordklassen ofta på ändelsen: bil, bilar, bilen. Tecken har inga sådana ändelser. I stället avgör betydelsen och platsen i meningen vilken ordklass ett tecken har.',
        ],
      },
      {
        heading: 'Hjälpverb',
        text: [
          'Hjälpverb står tillsammans med ett annat verb och visar till exempel vilja, vana eller tid: VILL, BRUKA, SKA och HAR-GJORT.',
        ],
        examples: [
          { type: 'sign', id: '02712', gloss: 'BRUKA', meaning: 'brukar' },
          { type: 'sign', id: '02238', gloss: 'SKA', meaning: 'ska' },
          { type: 'sign', id: '00699', gloss: 'HAR-GJORT', meaning: 'har gjort, har varit' },
        ],
      },
      {
        heading: 'Formen kan ge en ledtråd',
        text: [
          'Substantiv har ofta en kort, upprepad rörelse och verb en längre, utdragen. Verb har dessutom ofta en munrörelse som fungerar som adverb. Men det gäller inte alltid. En del tecken kan vara både substantiv och verb, och då är det bara platsen i meningen som visar vilket.',
        ],
      },
    ],
    exercise: {
      title: 'Vilken ordklass?',
      intro: 'Titta på tecknet och välj ordklass. Svaret följer lexikonet.',
      tasks: [{ type: 'wordClass', count: 10 }],
    },
  },
  {
    id: 'substantiv-adjektiv',
    chapter: 'former',
    title: 'Substantiv, adjektiv och adverb',
    summary: 'Flertal, förstärkning och jämförelse – utan ändelser.',
    isof: [
      ['grammatik/formforandringar-for-lexikala-tecken/substantiv', 'Substantiv'],
      ['grammatik/formforandringar-for-lexikala-tecken/adjektiv', 'Adjektiv'],
      ['grammatik/formforandringar-for-lexikala-tecken/adverb', 'Adverb'],
    ],
    sections: [
      {
        text: [
          'Tecken böjs inte med ändelser. I stället talar man om formförändringar: rörelsen kan få en ny riktning, ett nytt sätt eller en extra upprepning, och det ändrar betydelsen.',
        ],
      },
      {
        heading: 'Flertal',
        text: [
          'Några substantiv kan visa flertal med en extra rörelse: tecknet upprepas, eller förs åt sidan. KOMPIS blir KOMPISAR när rörelsen upprepas.',
          'De flesta substantiv kan inte ändras så. Då visar man flertal med ett tecken före, som MÅNGA eller ett räkneord, eller så framgår det av sammanhanget.',
        ],
        examples: [
          { type: 'sign', id: '02531', gloss: 'KOMPIS', meaning: 'kompis', form: true },
          { type: 'sign', id: '17327', gloss: 'KOMPISAR', meaning: 'kompisar', note: 'Samma tecken, upprepat.', form: true },
          { type: 'sequence', signs: [MÅNGA, HUND], meaning: 'många hundar' },
          { type: 'clip', clip: 'tva-vanner', note: 'TVÅ före VÄN – räkneordet kommer före, och VÄN ändras inte.' },
        ],
      },
      {
        heading: 'Adjektiv',
        text: [
          'Ett adjektiv kan stå före substantivet, SNÄLL KATT – ’en snäll katt’ – eller vara det man säger om något, KATT SNÄLL – ’katten är snäll’. Ordet ”är” behövs inte.',
          'Men ordningen avgör inte alltid. I STS-korpus betyder substantiv + adjektiv oftast ’X är Y’, men ungefär vart åttonde gång beskriver adjektivet ändå substantivet – BY LITEN kan betyda ’en liten by’. Då är det sammanhanget och ansiktet som avgör.',
          'För att förstärka ett adjektiv ändrar man rörelsen. Den blir långsammare och mer utdragen, ofta efter en kort paus. Så blir röd ’illröd’ och stor ’jättestor’.',
          'Jämförelse görs nästan alltid med MER före adjektivet: MER DYR betyder ’dyrare’. Bara några få tecken har en egen jämförelseform.',
        ],
        examples: [
          { type: 'sequence', signs: [SNÄLL, KATT], meaning: 'en snäll katt' },
          { type: 'sequence', signs: [KATT, SNÄLL], meaning: 'katten är snäll' },
          { type: 'clip', clip: 'liten-van', note: 'LITEN före VÄN: ’min lilla vän’.' },
          { type: 'sign', id: '00607', gloss: 'STOR', meaning: 'stor' },
          { type: 'sign', id: '01702', gloss: 'JÄTTESTOR', meaning: 'jättestor' },
          { type: 'sequence', signs: [MER, DYR], meaning: 'dyrare' },
        ],
      },
      {
        heading: 'Adverb',
        text: [
          'Adverb berättar om omständigheter: när, hur, hur ofta. En del är egna tecken, som NU, OFTA och ALLTID. Andra görs med munnen samtidigt som verbet, till exempel för att visa att något görs med möda eller helt lätt. Adverb kan förstärkas på samma sätt som adjektiv.',
        ],
        examples: [
          { type: 'sign', id: '02711', gloss: 'ALLTID', meaning: 'alltid' },
          { type: 'sign', id: '02966', gloss: 'OFTA', meaning: 'ofta' },
          { type: 'sentence', word: '02711', phrase: '027111', note: 'ALLTID i en mening.' },
        ],
      },
    ],
    exercise: {
      title: 'Vad betyder det?',
      intro: 'Tecknen spelas upp i ordning. Titta på ordningen – den avgör betydelsen.',
      tasks: [
        {
          type: 'sequence',
          count: 6,
          items: [
            {
              signs: [SNÄLL, PAPPA],
              answer: 'en snäll pappa',
              wrong: ['en snäll mamma', 'pappa är inte snäll', 'en glad pappa'],
            },
            {
              signs: [PAPPA, SNÄLL],
              answer: 'pappa är snäll',
              wrong: ['mamma är snäll', 'pappa är inte snäll', 'pappa är glad'],
            },
            { signs: [STOR, KATT], answer: 'en stor katt', wrong: ['en stor hund', 'många katter', 'katten är inte stor'] },
            {
              signs: [KATT, STOR],
              answer: 'katten är stor',
              wrong: ['hunden är stor', 'katten är inte stor', 'katten är snäll'],
            },
            { signs: [MÅNGA, HUND], answer: 'många hundar', wrong: ['en stor hund', 'hunden är snäll'] },
            { signs: [MER, DYR], answer: 'dyrare', wrong: ['jättedyr', 'inte dyr'] },
            { signs: [TRE, KATT], answer: 'tre katter', wrong: ['tredje katten', 'katten är tre år'] },
          ],
        },
      ],
    },
  },
  {
    id: 'pronomen',
    chapter: 'former',
    title: 'Pronomen',
    summary: 'Jag – och alla andra. Riktningen avgör vem det gäller.',
    isof: [
      ['grammatik/formforandringar-for-lexikala-tecken/pronomen', 'Pronomen'],
      ['grammatik/formforandringar-for-lexikala-tecken/pronomen/personliga-pronomen', 'Personliga pronomen'],
      ['grammatik/formforandringar-for-lexikala-tecken/pronomen/possessiva-pronomen', 'Possessiva pronomen'],
    ],
    sections: [
      {
        text: [
          'Svenskan skiljer på jag, du och han eller hon. Teckenspråket har två grupper: första person – JAG, den som tecknar – och alla andra. ”Alla andra” är en pekning, och vart man pekar avgör vem det är: mot den man pratar med blir det ’du’, åt ett annat håll ’han’, ’hon’, ’hen’, ’den’ eller ’det’.',
          'Pekningen säger inget om kön. Den motsvarar ’hen’, precis som pronomen i till exempel finska och kinesiska.',
        ],
        examples: [
          { type: 'sign', id: '02798', gloss: 'JAG', meaning: 'jag' },
          { type: 'sign', id: '02817', gloss: 'DU', meaning: 'du' },
          {
            type: 'sign',
            id: '00479',
            gloss: 'PEK',
            meaning: 'han, hon, hen',
            note: 'Pekar åt sidan, bort från den man pratar med.',
          },
        ],
      },
      {
        heading: 'Flertal och antal',
        text: [
          'I flertal sveper pekningen åt sidan: VI, NI, DE. För två personer används handformen för två, och för tre till åtta personer handformen för antalet, med små cirklar. Görs tecknet nära kroppen räknar man in sig själv.',
        ],
        examples: [
          { type: 'sign', id: '08535', gloss: 'VI', meaning: 'vi' },
          { type: 'sign', id: '15606', gloss: 'DE', meaning: 'de' },
          { type: 'sign', id: '05490', gloss: 'VI-TVÅ', meaning: 'vi två' },
          { type: 'sign', id: '18566', gloss: 'DE-FYRA', meaning: 'de fyra' },
        ],
      },
      {
        heading: 'Mig och dig',
        text: [
          'Några pronomen har en egen objektsform i singular. MIG och DIG görs med en annan handform som förs nedåt. I flertal används VI, NI och DE. Reflexiva pronomen som svenskans ”sig” finns inte.',
        ],
        examples: [
          { type: 'sign', id: '03622', gloss: 'MIG', meaning: 'mig' },
          { type: 'sign', id: '03639', gloss: 'DIG', meaning: 'dig' },
          { type: 'sentence', word: '03622', phrase: '036221' },
        ],
      },
      {
        heading: 'Min, din, hans',
        text: [
          'Possessiva pronomen visar vem något tillhör. MIN görs mot det egna bröstet. DIN, HANS och HENNES är samma tecken, riktat mot den det gäller. I flertal sveper tecknet: VÅR, ER, DERAS.',
          'Kommer tecknet efter ett substantiv fungerar det som svenskans genitiv-s: PAPPA POSS BIL betyder ’pappas bil’. I STS-korpus är just ordningen ägare – POSS – sak vanlig, som i LEJON POSS RÖST, ’lejonets röst’.',
        ],
        examples: [
          { type: 'sign', id: '00187', gloss: 'MIN', meaning: 'min' },
          { type: 'sign', id: '15856', gloss: 'POSS', meaning: 'din, hans, hennes' },
          { type: 'sign', id: '00186', gloss: 'VÅR', meaning: 'vår' },
          { type: 'clip', clip: 'lejonets-rost', note: 'LEJON POSS RÖST: ’lejonets röst’.' },
          { type: 'clip', clip: 'mina-far', note: 'POSS-1 FÅR: ’mina får’.' },
          { type: 'clip', clip: 'bybornas-far', note: 'POSS efter BY FOLK: ’bybornas’.' },
        ],
      },
    ],
    exercise: {
      title: 'Vem?',
      intro: 'Titta på handformen, riktningen och om tecknet sveper eller cirklar.',
      tasks: [
        {
          type: 'signMeaning',
          question: 'Vilket pronomen är det?',
          count: 7,
          pool: [
            { id: '02798', label: 'jag' },
            { id: '02817', label: 'du' },
            { id: '00479', label: 'han, hon, hen' },
            { id: '08535', label: 'vi' },
            { id: '15855', label: 'ni' },
            { id: '15606', label: 'de' },
            { id: '03622', label: 'mig' },
            { id: '03639', label: 'dig' },
            { id: '00187', label: 'min' },
            { id: '15856', label: 'hans, hennes' },
            { id: '00186', label: 'vår' },
            { id: '05490', label: 'vi två' },
            { id: '11454', label: 'ni två' },
            { id: '15873', label: 'de två' },
            { id: '17819', label: 'vi tre' },
            { id: '18566', label: 'de fyra' },
            { id: '18569', label: 'de fem' },
          ],
        },
        {
          type: 'sequence',
          count: 3,
          items: [
            { signs: [MIN, HUND], answer: 'min hund', wrong: ['din hund', 'jag och hunden'] },
            { signs: [PAPPA, POSS, BIL], answer: 'pappas bil', wrong: ['pappa köper en bil', 'pappa och hans bil'] },
            { signs: [JAG, HA, HUND], answer: 'jag har en hund', wrong: ['min hund', 'jag har haft en hund'] },
          ],
        },
      ],
    },
  },
  {
    id: 'verb',
    chapter: 'former',
    title: 'Verb: riktning och upprepning',
    summary: 'Riktade verb visar vem som gör vad mot vem. Upprepning visar hur länge och hur ofta.',
    isof: [
      ['grammatik/formforandringar-for-lexikala-tecken/verb', 'Verb'],
      ['grammatik/formforandringar-for-lexikala-tecken/verb/reduplikation', 'Reduplikation'],
    ],
    sections: [
      {
        heading: 'Riktade verb',
        text: [
          'Vissa verb har en fast form som inte kan riktas, som SOVA och ÄTA. Andra är riktade verb. De kan riktas mot en person som är där, mot ett föremål eller mot en plats i rummet där man har placerat någon. Riktningen visar vem som gör något mot vem – på samma sätt som pronomen pekar.',
        ],
        examples: [
          { type: 'sign', id: '03253', gloss: 'SOVA', meaning: 'sova', note: 'Kan inte riktas.' },
          {
            type: 'sign',
            id: '00625',
            gloss: 'HJÄLPA',
            meaning: 'hjälpa',
            note: 'Kan riktas: hjälpa dig, hjälpa mig, hjälpa henne.',
          },
          { type: 'sign', id: '00721', gloss: 'GE', meaning: 'ge', note: 'Kan riktas mot den som får.' },
          { type: 'sentence', word: '00625', phrase: '006254' },
        ],
      },
      {
        heading: 'Upprepning – reduplikation',
        text: [
          'Ett verb kan upprepas: rörelsen görs en eller två extra gånger, eller långsammare eller snabbare än vanligt. Munrörelsen följer ofta med. Vad det betyder beror på verbet.',
          'Med vanlig upprepning blir SKRIVA ’sitta och skriva’ – något som pågår – medan TRÄFFA blir ’träffas flera gånger’. Långsam upprepning ger något utdraget, som att skriva länge. Snabb upprepning ger något som går fort eller sker ofta. Med ett riktat verb kan upprepningen också visa att många gör något mot en och samma person.',
        ],
        examples: [
          { type: 'clip', clip: 'skratta-rd', note: 'SKRATTA@rd: skrattet pågår.' },
          { type: 'clip', clip: 'mus-sa', note: 'GNAGA@rd: gnaga och gnaga.' },
        ],
      },
    ],
  },
  {
    id: 'tid',
    chapter: 'former',
    title: 'Tid: HAR-GJORT, SKA och tidsord',
    summary: 'Verbet ändras inte. Tiden visas med tidsord och hjälpverb.',
    isof: [['grammatik/tidsuttryck', 'Tidsuttryck']],
    sections: [
      {
        text: [
          'Svenska verb böjs efter tid: simmar, simmade, har simmat. Tecken gör inte det. JAG SIMMA I-GÅR betyder ’jag simmade i går’ och JAG SIMMA I-MORGON ’jag simmar i morgon’ – SIMMA ser likadant ut. Tiden visas i stället med tidsord och hjälpverb.',
        ],
        examples: [
          { type: 'sequence', signs: [JAG, SIMMA, I_GÅR], meaning: 'jag simmade i går' },
          { type: 'sequence', signs: [JAG, SIMMA, I_MORGON], meaning: 'jag simmar i morgon' },
        ],
      },
      {
        heading: 'Tidsord',
        text: [
          'I-GÅR, I-DAG, I-MORGON, FÖRRA-VECKAN och NÄSTA-VECKA placerar det som händer i tiden. Många tidsord har ett tal inbyggt: FÖR-TVÅ-ÅR-SEDAN, OM-TVÅ-VECKOR. När man berättar kommer händelserna oftast i den ordning de hände.',
        ],
        examples: [
          { type: 'sign', id: '02688', gloss: 'I-GÅR', meaning: 'i går' },
          { type: 'sign', id: '02690', gloss: 'I-MORGON', meaning: 'i morgon' },
          { type: 'sign', id: '08027', gloss: 'FÖRRA-VECKAN', meaning: 'förra veckan' },
          { type: 'sign', id: '08028', gloss: 'NÄSTA-VECKA', meaning: 'nästa vecka' },
        ],
      },
      {
        heading: 'HAR-GJORT och HAR-INTE-GJORT',
        text: [
          'HAR-GJORT (PERF) är ett hjälpverb som visar att något är gjort eller har varit. Det motsvarar svenskans ”har” i har ätit, har badat, har varit. Det står före verbet.',
          'HAR-INTE-GJORT (PERF-NEG) visar att något inte har hänt. Det står också före verbet.',
        ],
        examples: [
          { type: 'sign', id: '00699', gloss: 'HAR-GJORT', meaning: 'har gjort, har varit' },
          { type: 'sequence', signs: [JAG, HAR_GJORT, ÄTA], meaning: 'jag har ätit' },
          {
            type: 'sequence',
            signs: [JAG, HAR_GJORT, STOCKHOLM],
            meaning: 'jag har varit i Stockholm',
            note: 'Inget verb behövs för ’varit’.',
          },
          { type: 'sentence', word: '00699', phrase: '006991' },
          { type: 'sign', id: '00064', gloss: 'HAR-INTE-GJORT', meaning: 'har inte gjort, har inte varit' },
          { type: 'sequence', signs: [JAG, HAR_INTE_GJORT, ÄTA], meaning: 'jag har inte ätit' },
          { type: 'sentence', word: '00064', phrase: '020812' },
          { type: 'clip', clip: 'lejon-perf-neg', note: 'PERF-NEG i en berättelse.' },
        ],
      },
      {
        heading: 'HA är inte HAR-GJORT',
        text: [
          'Svenskans ”har” betyder två saker: att äga något (jag har en bil) och att något är gjort (jag har ätit). I teckenspråk är det två olika tecken. JAG HA BIL betyder ’jag har en bil’.',
        ],
        examples: [
          { type: 'sign', id: '16234', gloss: 'HA', meaning: 'ha, äga' },
          { type: 'sequence', signs: [JAG, HA, BIL], meaning: 'jag har en bil' },
          { type: 'sentence', word: '16234', phrase: '162343' },
        ],
      },
      {
        heading: 'SKA och TÄNKER-INTE',
        text: [
          'SKA visar att man tänker göra något och står före verbet: JAG SKA ÄTA. Den nekande motsvarigheten TÄNKER-INTE (FUT-NEG) står oftast efter verbet: JAG ÄTA TÄNKER-INTE, ’jag tänker inte äta’. I STS-korpus förekommer den också före verbet, så båda ordningarna går.',
          'INTE-ÄNNU betyder att något inte har hänt än, men att det väntas.',
        ],
        examples: [
          { type: 'sign', id: '02238', gloss: 'SKA', meaning: 'ska' },
          { type: 'sequence', signs: [JAG, SKA, ÄTA], meaning: 'jag ska äta' },
          { type: 'sentence', word: '02238', phrase: '022381' },
          { type: 'sign', id: '05135', gloss: 'TÄNKER-INTE', meaning: 'tänker inte, ska inte' },
          { type: 'sequence', signs: [JAG, ÄTA, TÄNKER_INTE], meaning: 'jag tänker inte äta' },
          { type: 'sentence', word: '02690', phrase: '004591' },
          { type: 'sign', id: '20533', gloss: 'INTE-ÄNNU', meaning: 'inte ännu' },
          { type: 'sentence', word: '20533', phrase: '205332' },
        ],
      },
    ],
    exercise: {
      title: 'När händer det?',
      intro: 'Tidsord, HAR-GJORT, SKA och TÄNKER-INTE. Titta noga på var hjälpverbet står.',
      tasks: [
        {
          type: 'signMeaning',
          question: 'Vad betyder tecknet?',
          count: 4,
          pool: [
            { id: '02688', label: 'i går' },
            { id: '02690', label: 'i morgon' },
            { id: '04485', label: 'i dag' },
            { id: '08027', label: 'förra veckan' },
            { id: '08028', label: 'nästa vecka' },
            { id: '01580', label: 'för två år sedan' },
            { id: '01439', label: 'om två år' },
            { id: '00699', label: 'har gjort' },
            { id: '00064', label: 'har inte gjort' },
            { id: '02238', label: 'ska' },
            { id: '05135', label: 'tänker inte' },
            { id: '20533', label: 'inte ännu' },
          ],
        },
        {
          type: 'sequence',
          count: 4,
          items: [
            {
              signs: [JAG, HAR_GJORT, ÄTA],
              answer: 'jag har ätit',
              wrong: ['jag ska äta', 'jag har inte ätit', 'jag tänker inte äta'],
            },
            {
              signs: [JAG, HAR_INTE_GJORT, ÄTA],
              answer: 'jag har inte ätit',
              wrong: ['jag har ätit', 'jag tänker inte äta', 'jag ska äta'],
            },
            { signs: [JAG, SKA, ÄTA], answer: 'jag ska äta', wrong: ['jag har ätit', 'jag tänker inte äta', 'jag åt i går'] },
            {
              signs: [JAG, ÄTA, TÄNKER_INTE],
              answer: 'jag tänker inte äta',
              wrong: ['jag har inte ätit', 'jag ska äta', 'jag har ätit'],
            },
            {
              signs: [JAG, HA, BIL],
              answer: 'jag har en bil',
              wrong: ['jag har kört bil', 'jag ska köpa en bil', 'jag har inte en bil'],
            },
            {
              signs: [JAG, HAR_GJORT, STOCKHOLM],
              answer: 'jag har varit i Stockholm',
              wrong: ['jag ska åka till Stockholm', 'jag har inte varit i Stockholm', 'jag bor i Stockholm'],
            },
            {
              signs: [JAG, SIMMA, I_GÅR],
              answer: 'jag simmade i går',
              wrong: ['jag simmar i morgon', 'jag ska simma', 'jag har inte simmat'],
            },
            {
              signs: [JAG, SIMMA, I_MORGON],
              answer: 'jag simmar i morgon',
              wrong: ['jag simmade i går', 'jag har simmat', 'jag tänker inte simma'],
            },
          ],
        },
        {
          type: 'order',
          count: 2,
          items: [
            { meaning: 'pappa har ätit', signs: [PAPPA, HAR_GJORT, ÄTA] },
            { meaning: 'mamma ska bada', signs: [MAMMA, SKA, BADA] },
            {
              meaning: 'pappa tänker inte bada',
              signs: [PAPPA, BADA, TÄNKER_INTE],
              also: [[PAPPA, TÄNKER_INTE, BADA]],
              note: 'TÄNKER-INTE kan stå både efter och före verbet – båda finns i STS-korpus.',
            },
            { meaning: 'mamma har inte ätit', signs: [MAMMA, HAR_INTE_GJORT, ÄTA] },
          ],
        },
      ],
    },
  },

  // ================================================================ Meningar
  {
    id: 'teckenfoljd',
    chapter: 'meningar',
    title: 'Teckenföljd',
    summary: 'Vem gör vad: subjekt, verb, objekt – och inget ”är”.',
    isof: [['grammatik/satsbildning/teckenfoljd', 'Teckenföljd']],
    sections: [
      {
        text: [
          'I enkla påståenden är grundordningen subjekt – verb – objekt, som i svenska: MAMMA KÖPA HUND, ’mamma köpte en hund’.',
          'Är subjektet ett pronomen som görs med en pekning kan det flyttas sist: KÖPA HUND PEK, ’hon köpte en hund’. Det är vanligt i korta meningar och i samtal. Ett substantiv kan däremot inte stå sist som subjekt – KÖPA HUND MAMMA fungerar inte.',
        ],
        examples: [
          { type: 'sequence', signs: [MAMMA, KÖPA, HUND], meaning: 'mamma köpte en hund' },
          { type: 'sequence', signs: [KÖPA, HUND, PEK], meaning: 'hon köpte en hund' },
        ],
      },
      {
        heading: 'Inget ”är”',
        text: [
          'Teckenspråket behöver inget ”är”. Ett substantiv eller adjektiv kan självt vara det man säger om subjektet: MAMMA LÄRARE, ’mamma är lärare’. Står adjektivet före substantivet blir det i stället en fras, SNÄLL KATT, ’en snäll katt’, som kan vara subjekt eller objekt i meningen. Ordningen är en stark ledtråd men inte en regel utan undantag: ibland står adjektivet efter och beskriver ändå substantivet.',
        ],
        examples: [
          { type: 'sequence', signs: [MAMMA, LÄRARE], meaning: 'mamma är lärare' },
          { type: 'sequence', signs: [JAG, HA, SNÄLL, KATT], meaning: 'jag har en snäll katt' },
        ],
      },
      {
        heading: 'Samma ordning hela tiden',
        text: [
          'Svenskan byter ordföljd efter ett tidsord (”i dag åker jag”) och i frågor (”åker du?”). Det gör inte teckenspråket – där visas frågan med ansiktet. Bisatser har samma ordföljd som huvudsatser, och det finns ingen passiv form.',
        ],
      },
      {
        heading: 'Avbildande verb sist',
        text: [
          'När man tar en persons perspektiv och använder avbildande verb kommer verbet ofta sist. Vem som gör något syns redan på att man har ”blivit” personen.',
        ],
      },
    ],
    exercise: {
      title: 'Lägg tecknen i rätt ordning',
      intro: 'Tryck på tecknen i den ordning de ska tecknas. Kom ihåg: den som gör något först, och inget ”är”.',
      tasks: [
        {
          type: 'order',
          count: 4,
          items: [
            { meaning: 'mamma köpte en hund', signs: [MAMMA, KÖPA, HUND] },
            { meaning: 'pappa köpte en bil', signs: [PAPPA, KÖPA, BIL] },
            { meaning: 'pappa är lärare', signs: [PAPPA, LÄRARE] },
            { meaning: 'katten är snäll', signs: [KATT, SNÄLL] },
            { meaning: 'mamma har ätit', signs: [MAMMA, HAR_GJORT, ÄTA] },
          ],
        },
        {
          type: 'sequence',
          count: 4,
          items: [
            { signs: [MAMMA, LÄRARE], answer: 'mamma är lärare', wrong: ['mammas lärare', 'mamma har en lärare'] },
            { signs: [SNÄLL, KATT], answer: 'en snäll katt', wrong: ['en snäll hund', 'katten är inte snäll', 'en glad katt'] },
            {
              signs: [KATT, SNÄLL],
              answer: 'katten är snäll',
              wrong: ['hunden är snäll', 'katten är inte snäll', 'katten är glad'],
            },
            { signs: [MAMMA, KÖPA, HUND], answer: 'mamma köpte en hund', wrong: ['mamma har en hund', 'mamma ska köpa en hund'] },
            { signs: [KÖPA, HUND, PEK], answer: 'hon köpte en hund', wrong: ['jag köpte en hund', 'köp en hund!'] },
          ],
        },
      ],
    },
  },
  {
    id: 'satstyper',
    chapter: 'meningar',
    title: 'Frågor, påståenden och uppmaningar',
    summary: 'Ansiktet visar om det är en fråga. Ordföljden är densamma.',
    isof: [['grammatik/satsbildning/satstyp', 'Satstyp']],
    sections: [
      {
        text: [
          'Om en mening är ett påstående, en fråga eller en uppmaning visas med ansiktet och huvudet, samtidigt som händerna tecknar. De här icke-manuella signalerna är en del av grammatiken. Ordföljden ändras inte.',
          'Här behövs riktiga meningar – i glosmeningarna syns inte ansiktets grammatik.',
        ],
      },
      {
        heading: 'Påstående',
        text: [
          'Ett påstående har ingen särskild markering. PAPPA SNÄLL utan något särskilt i ansiktet betyder ’pappa är snäll’.',
        ],
      },
      {
        heading: 'Ja/nej-fråga',
        text: ['Ögonbrynen höjs och huvudet lutas lite framåt. Samma tecken, PAPPA SNÄLL, blir då ’är pappa snäll?’.'],
        examples: [
          { type: 'sentence', word: '02238', phrase: '022384' },
          { type: 'sentence', word: '17327', phrase: '173271' },
        ],
      },
      {
        heading: 'Frågeordsfråga',
        text: [
          'Frågor med VAD, VAR, VEM, VARFÖR, HUR eller NÄR görs oftast med sänkta ögonbryn, och huvudet lutas gärna lite bakåt med hakan fram. När man vill vara artig – som när man frågar vad någon heter första gången man ses – kan ögonbrynen höjas i stället.',
        ],
        examples: [
          { type: 'sign', id: '11831', gloss: 'VAD HETA DU', meaning: 'Vad heter du?' },
          { type: 'sign', id: '11781', gloss: 'HUR MÅ DU', meaning: 'Hur mår du?' },
          { type: 'sentence', word: '00561', phrase: '005612' },
          { type: 'clip', clip: 'vad-hande' },
        ],
      },
      {
        heading: 'Uppmaning',
        text: ['En uppmaning görs med kortare och snabbare rörelser, och huvudet böjs bestämt framåt.'],
        examples: [{ type: 'sentence', word: '03622', phrase: '036222' }],
      },
    ],
    exercise: {
      title: 'Fråga eller påstående?',
      intro:
        'Korta, enkla meningar ur lexikonet. Är det en fråga eller ett påstående? Titta på ögonbrynen och huvudet. Efter svaret ser du meningen och vad ansiktet visar.',
      tasks: [
        { type: 'phrase', kind: 'question', count: 8, easy: true },
        {
          type: 'signMeaning',
          question: 'Vilket frågeord är det?',
          count: 3,
          pool: [
            { id: '00644', label: 'vad' },
            { id: '00561', label: 'varför' },
            { id: '04569', label: 'hur' },
            { id: '00123', label: 'vem' },
            { id: '03954', label: 'när' },
            { id: '00124', label: 'vilken' },
          ],
        },
      ],
    },
  },
  {
    id: 'bisatser',
    chapter: 'meningar',
    title: 'Bisatser',
    summary: 'OM, ORSAK, FÖR-ATT – och ansiktet som binder ihop.',
    isof: [['grammatik/satsbildning/bisats', 'Bisats']],
    sections: [
      {
        text: [
          'En bisats är en sats som ingår i en annan. ”Pappa lagar mat” är en egen mening, men i ”jag tror att pappa lagar mat” är den en del av en större.',
          'I teckenspråket markeras bisatser på två sätt: med ett tecken som binder ihop satserna, eller utan tecken – bara med ansiktet och huvudet, som visar var bisatsen börjar och slutar.',
        ],
      },
      {
        heading: 'Med ett bindetecken',
        text: [],
        list: [
          ['Orsak', 'ORSAK binder ihop, som ’eftersom’ eller ’för att’.'],
          ['Avsikt', 'FÖR-ATT visar syftet med något.'],
          [
            'Villkor',
            'OM tecknas ofta bokstaverat. Under villkoret är ögonbrynen höjda och huvudet lutat framåt. Det slutar med en nick, och sedan kommer följden.',
          ],
        ],
        examples: [
          { type: 'sign', id: '05133', gloss: 'OM@b', meaning: 'om' },
          { type: 'sentence', word: '05133', phrase: '051331' },
          { type: 'sign', id: '01816', gloss: 'ORSAK', meaning: 'eftersom, för att' },
          { type: 'sentence', word: '01816', phrase: '018164' },
          { type: 'sign', id: '08042', gloss: 'FÖR-ATT', meaning: 'för att' },
          { type: 'sentence', word: '08042', phrase: '021341' },
        ],
      },
      {
        heading: 'Med ansiktet',
        text: [],
        list: [
          ['Att-sats', 'En liten nick i början av bisatsen.'],
          [
            'Relativsats',
            'Höjda ögonbryn, uppblåsta kinder och indragen haka, och en nick på slutet. Den talar om vem eller vad man menar: ’kvinnan som bor bredvid’.',
          ],
          [
            'Tidsbisats',
            'Huvudet lutas bakåt och nickar på bisatsens sista tecken. Sedan kommer det som händer därefter: ’när filmen är slut går vi hem’.',
          ],
        ],
      },
    ],
    exercise: {
      title: 'Bindetecken',
      intro: 'Vilket tecken binder ihop satserna?',
      tasks: [
        {
          type: 'signMeaning',
          question: 'Vad betyder tecknet?',
          count: 5,
          pool: [
            { id: '05133', label: 'om' },
            { id: '01816', label: 'eftersom' },
            { id: '08042', label: 'för att' },
            { id: '03954', label: 'när' },
            { id: '02173', label: 'men' },
          ],
        },
      ],
    },
  },
  {
    id: 'topik',
    chapter: 'meningar',
    title: 'Topik',
    summary: 'Lyft fram vad det handlar om – och kolla att mottagaren hänger med.',
    isof: [['grammatik/satsbildning/topik-och-huvudsatser', 'Topik och huvudsatser']],
    sections: [
      {
        text: [
          'En topik är det som resten av meningen handlar om. Den läggs först och markeras med ansiktet: höjda ögonbryn, huvudet lite framåt och hakan indragen, ofta med en liten nick på slutet. Det ger det man pratar om extra tyngd – ungefär som svenskans ”Hunden, den har mamma köpt”.',
          'Topiken kan vara subjektet eller objektet, men också ett allmänt ämne som man tar upp och sedan säger något om.',
        ],
      },
      {
        heading: 'Vet du vem jag menar?',
        text: [
          'En variant av topik fungerar som en fråga. Kinderna höjs och ögonen kisar, och tecknaren håller kvar tecknet en kort stund och väntar. Mottagaren nickar eller skakar på huvudet, och först då fortsätter berättelsen.',
          'Det liknar en relativsats, men en relativsats beskriver det man pratar om närmare och väntar inte på något svar.',
        ],
      },
    ],
  },
  {
    id: 'negation',
    chapter: 'meningar',
    title: 'Negation',
    summary: 'INTE, ALDRIG, VET-INTE – och huvudskakningen.',
    isof: [['grammatik/satsbildning/negation', 'Negation']],
    sections: [
      {
        text: [
          'Man kan neka med ett tecken, med huvudskakning eller med båda. Huvudskakningen görs samtidigt som det som nekas. Ensam räcker den för att neka hela meningen, men oftast hör den ihop med ett nekande tecken.',
        ],
      },
      {
        heading: 'Nekande tecken',
        text: [
          'De vanligaste är INTE, ALDRIG och NEJ. Dessutom finns tecken där negationen är inbyggd. I flera av dem har ett hjälpverb och INTE smält ihop till ett enda tecken.',
        ],
        examples: [
          { type: 'sign', id: '00646', gloss: 'INTE', meaning: 'inte' },
          { type: 'sign', id: '00452', gloss: 'ALDRIG', meaning: 'aldrig' },
          { type: 'sign', id: '01695', gloss: 'VET-INTE', meaning: 'vet inte' },
          { type: 'sign', id: '00857', gloss: 'VILL-INTE', meaning: 'vill inte' },
          { type: 'sign', id: '02391', gloss: 'KAN-INTE', meaning: 'kan inte' },
          { type: 'sign', id: '00118', gloss: 'BEHÖVER-INTE', meaning: 'behöver inte' },
        ],
      },
      {
        heading: 'Var hamnar INTE?',
        text: [
          'Nekar man ett verb kommer INTE efter verbet: HUND SOVA INTE, ’hunden sover inte’. Nekar man ett adjektiv eller substantiv kommer INTE före: KATT INTE STOR, ’katten är inte stor’.',
        ],
        examples: [
          { type: 'sequence', signs: [HUND, SOVA, INTE], meaning: 'hunden sover inte' },
          { type: 'sequence', signs: [KATT, INTE, STOR], meaning: 'katten är inte stor' },
          { type: 'clip', clip: 'inte-sa-snabb', note: 'INTE före SNABB.' },
          { type: 'sentence', word: '00646', phrase: '006463' },
        ],
      },
      {
        heading: 'I riktiga meningar',
        text: ['Titta efter huvudskakningen tillsammans med de nekande tecknen.'],
        examples: [
          { type: 'sentence', word: '00452', phrase: '004521' },
          { type: 'sentence', word: '00857', phrase: '008571' },
          { type: 'sentence', word: '01695', phrase: '016951' },
          { type: 'clip', clip: 'aldrig' },
          { type: 'clip', clip: 'nej-inte' },
        ],
      },
    ],
    exercise: {
      title: 'Nekat eller inte?',
      intro: 'Riktiga meningar ur lexikonet, nekande tecken och glosmeningar. Titta efter huvudskakningen.',
      tasks: [
        { type: 'phrase', kind: 'negation', count: 5 },
        {
          type: 'signMeaning',
          question: 'Vad betyder tecknet?',
          count: 3,
          pool: [
            { id: '00646', label: 'inte' },
            { id: '00452', label: 'aldrig' },
            { id: '00274', label: 'nej' },
            { id: '01695', label: 'vet inte' },
            { id: '00857', label: 'vill inte' },
            { id: '02391', label: 'kan inte' },
            { id: '00118', label: 'behöver inte' },
            { id: '00064', label: 'har inte gjort' },
            { id: '05135', label: 'tänker inte' },
            { id: '20533', label: 'inte ännu' },
          ],
        },
        {
          type: 'order',
          count: 2,
          items: [
            { meaning: 'hunden sover inte', signs: [HUND, SOVA, INTE] },
            { meaning: 'katten är inte stor', signs: [KATT, INTE, STOR] },
            { meaning: 'pappa äter inte', signs: [PAPPA, ÄTA, INTE] },
            { meaning: 'mamma är inte glad', signs: [MAMMA, INTE, GLAD] },
          ],
        },
      ],
    },
  },

  // ================================================================ Rummet, kroppen och samtalet
  {
    id: 'teckenrummet',
    chapter: 'rummet',
    title: 'Platser i teckenrummet',
    summary: 'Placera personer och saker i rummet – och peka tillbaka på dem.',
    isof: [
      ['grammatik/teckenrummet-och-den-tecknandes-kropp', 'Teckenrummet och den tecknandes kropp'],
      ['grammatik/teckenrummet-och-den-tecknandes-kropp/omraden-i-teckenrummet', 'Områden i teckenrummet'],
    ],
    sections: [
      {
        text: [
          'Rummet framför den som tecknar används för att hålla reda på vem och vad man talar om. Man skapar en plats för något och kan sedan peka eller rikta tecken dit. Mottagaren vet vad platsen står för – det blir en sorts inre bild. I talad svenska finns inget riktigt motsvarande; närmast är att gestikulera eller flytta saker på bordet för att visa hur något hänger ihop.',
          'Pronomen, riktade verb och avbildande verb är de tecken som oftast används i rummet. Huvudet och blicken följer med.',
        ],
      },
      {
        heading: 'Skapa en plats',
        text: [
          'Först nämner man det man pratar om, till exempel med ett substantiv. Sedan placeras det med en pekning åt ett håll: PAPPA PEK (åt höger). Därefter kan tecken riktas dit. JAG FRÅGA (mot höger) betyder då ’jag frågar pappa’.',
          'Platserna är osynliga punkter. De kan stå för personer, saker, grupper, ämnen eller tidpunkter.',
        ],
        examples: [
          {
            type: 'sign',
            id: '00479',
            gloss: 'PEK',
            meaning: 'han, hon, den där',
            note: 'Pekningen skapar eller använder en plats.',
          },
        ],
      },
      {
        heading: 'Två saker, två sidor',
        text: [
          'När man jämför två saker – två städer, två bilar, två förslag – placeras de på var sin sida. Varje gång man pratar om den ena riktar man tecknen dit, och överkroppen, huvudet och blicken följer med. Det gör det lätt att hänga med i vad som hör till vad.',
        ],
      },
    ],
  },
  {
    id: 'perspektiv',
    chapter: 'rummet',
    title: 'Kroppen och perspektivet',
    summary: 'Bli personen i berättelsen – med blick, ansikte och avbildande verb.',
    isof: [
      ['grammatik/teckenrummet-och-den-tecknandes-kropp/avbildande-verb-i-teckenrummet', 'Avbildande verb i teckenrummet'],
      ['grammatik/teckenrummet-och-den-tecknandes-kropp/den-tecknandes-kropp', 'Den tecknandes kropp'],
      [
        'grammatik/teckenrummet-och-den-tecknandes-kropp/avbildande-verb-och-perspektivtagande-i-samverkan',
        'Avbildande verb och perspektivtagande',
      ],
    ],
    sections: [
      {
        heading: 'En scen i rummet',
        text: [
          'Avbildande verb bygger upp en scen i rummet. Platsen där handen är följer var saken finns i det man beskriver, och handformen kan stå för något stort som en planet eller något litet som en cell. För mottagaren blir det som att saken faktiskt är där.',
          'Skillnaden mot en plats i rummet: i ett avbildande verb är handen en synlig bild av föremålet. En plats i rummet är bara en osynlig punkt att peka på.',
        ],
      },
      {
        heading: 'Perspektivtagande',
        text: [
          'Den som tecknar kan låta sin egen kropp föreställa någon annan – en person, ett djur, ett föremål, till och med ett land. Man ”blir” personen i berättelsen, här och nu, och visar vad hen ser, gör och känner. Det kallas perspektivtagande eller rollbyte.',
          'Bytet syns på blicken: man slutar titta på mottagaren och tittar dit personen tittar. Ansiktsuttrycket, och ibland kroppshållningen, visar personens reaktioner. Innan man byter brukar man säga vem det gäller.',
        ],
      },
      {
        heading: 'Dialog',
        text: [
          'I en dialog växlar man mellan personerna och tillbaka till berättaren. Blicken och huvudets riktning visar vem som talar.',
        ],
        examples: [
          { type: 'clip', clip: 'mus-sa', note: 'Berättaren tecknar SÄGA-TILL – sedan talar musen.' },
          { type: 'clip', clip: 'mina-far', note: 'Pojken ropar.' },
        ],
      },
      {
        heading: 'Avbildande verb och perspektiv tillsammans',
        text: [
          'Kombinerar man perspektivtagande med avbildande verb ser man situationen med personens ögon. Står man i någons roll och en bil kör fram och stannar, visar händerna bilen när den kommer. Man behöver inte heller nämna allt: sitter man i förarsätet vet alla var ratten och backspegeln finns.',
        ],
        examples: [{ type: 'clip', clip: 'mus-nosen' }],
      },
    ],
  },
  {
    id: 'samtal',
    chapter: 'rummet',
    title: 'Samtal',
    summary: 'Ögonkontakt först. Sedan kan man prata – även genom ett fönster.',
    isof: [['samtal', 'Samtal']],
    sections: [
      {
        text: [
          'Ett samtal på teckenspråk bygger på att man ser varandra. Därför går det att prata genom en glasruta, i bullriga miljöer, på långt håll – och att föra flera samtal samtidigt runt ett middagsbord.',
          'Man kan inte bara börja prata: först behövs ögonkontakt. För att få den använder man en uppmärksamhetssignal.',
        ],
        list: [
          ['Vinka', 'En lätt vinkning mot den man vill prata med.'],
          ['Lyfta händerna', 'Händerna lyfts till bröstet, redo att teckna.'],
          ['Peka', 'En pekning mot personen.'],
          ['Röra vid', 'En lätt beröring på axeln eller armen.'],
        ],
      },
      {
        heading: 'Vanliga fraser',
        text: ['När ögonkontakten finns kan samtalet börja.'],
        examples: [
          { type: 'sign', id: '20494', gloss: 'TREVLIG TRÄFFAS', meaning: 'Trevligt att träffas' },
          { type: 'sign', id: '11781', gloss: 'HUR MÅ DU', meaning: 'Hur mår du?' },
          { type: 'sign', id: '24456', gloss: 'VAD SA DU', meaning: 'Vad sa du?' },
        ],
      },
    ],
  },
];

export const lessonById = new Map(LESSONS.map((l) => [l.id, l]));

export function isofUrl(path: string): string {
  return `${ISOF_URL}/${path}`;
}

/** Lektionerna i ett kapitel, i ordning. */
export function lessonsIn(chapter: string): Lesson[] {
  return LESSONS.filter((l) => l.chapter === chapter);
}

/** Föregående och nästa lektion, för att bläddra. */
export function neighbours(id: string): { prev?: Lesson; next?: Lesson } {
  const i = LESSONS.findIndex((l) => l.id === id);
  return { prev: i > 0 ? LESSONS[i - 1] : undefined, next: i >= 0 && i < LESSONS.length - 1 ? LESSONS[i + 1] : undefined };
}
