import type { Clip } from './types';

/**
 * Korta klipp ur STS-korpus som exempel på grammatik i riktigt teckenspråk. Alla kommer från berättelser med en
 * tecknare och en kameravinkel (fablerna), så det finns bara en video att visa. Tiderna är korpusens översättningsrad
 * för meningen; glosorna är korpusens, något förenklade (handformer i parentes och tekniska markeringar borttagna).
 */
export const CLIPS: Record<string, Clip> = {
  // ---------------------------------------------------------------- Avbildande verb
  'mus-nosen': {
    story: 'ssl_lm_fab3',
    start: 8.87,
    end: 11.55,
    gloss: 'MUS … VARELSE+FÖRFLYTTA (över nosen)',
    meaning: 'En mus kom och sprang över nosen på honom.',
  },
  'bybor-ner': {
    story: 'ssl_ji_fab1',
    start: 51.95,
    end: 54.7,
    gloss: 'BY@b … DEPPA PEK ENTITET+FÖRFLYTTA',
    meaning: 'Byborna var snopna och gick tillbaka ner.',
  },
  'bybor-ut': {
    story: 'ssl_lm_fab1',
    start: 49.49,
    end: 53.78,
    gloss: 'BY@b FOLK … SPRINGA UT FRÅN HUS ENTITET+FÖRFLYTTA',
    meaning: 'Byborna sprang ut ur sina hus för att hjälpa honom.',
  },
  'lejon-lag': {
    story: 'ssl_lm_fab3',
    start: 4.63,
    end: 8.54,
    gloss: 'LEJON PEK SOMNA … ENTITET+STILLASTÅENDE',
    meaning: 'Ett lejon låg och sov.',
  },
  'hare-buske': {
    story: 'ssl_lm_fab2',
    start: 68.61,
    end: 71.3,
    gloss: 'FÅ-SYN-PÅ PEK BUSKE KAN VARELSE+BEFINNA UNDER PEK',
    meaning: 'Han fick syn på en buske där han kunde vila sig.',
  },
  'lejon-fangade': {
    story: 'ssl_lm_fab3',
    start: 15.38,
    end: 17.93,
    gloss: '… TASS+HANTERA MUS',
    meaning: 'Han fångade musen med tassen.',
  },
  'lejon-tassen': {
    story: 'ssl_ji_fab3',
    start: 32.71,
    end: 35.71,
    gloss: 'LEJON … TASS+HANTERA BEGE-SIG-IVÄG',
    meaning: 'Lejonet lyfte på tassen och musen sprang iväg.',
  },
  'samla-faren': {
    story: 'ssl_ji_fab1',
    start: 68.36,
    end: 72.71,
    gloss: 'PEK STARTA … FÅR … GREPP+HANTERA PRECIS FÅR',
    meaning: 'Han hade precis börjat samla ihop fåren, när de började bräka.',
  },
  kottben: {
    story: 'ssl_lm_fab5',
    start: 35.67,
    end: 38.41,
    gloss: 'PEK HA FORM+UTSTRÄCKNING TITTA-PÅ',
    meaning: 'Hunden därnere hade ett stort köttben.',
  },

  // ---------------------------------------------------------------- Substantiv och adjektiv
  'tva-vanner': {
    story: 'ssl_lm_fab4',
    start: 1.79,
    end: 3.94,
    gloss: 'TVÅ VÄN OCH BJÖRN',
    meaning: 'De två vännerna och björnen',
  },
  'liten-van': {
    story: 'ssl_lm_fab2',
    start: 100.41,
    end: 105.87,
    gloss: 'VAR SKÖLDPADDA FINNAS|INTE LITEN VÄN …',
    meaning: '”Min lilla vän sköldpaddan syns inte till.”',
  },

  // ---------------------------------------------------------------- Tid
  'lejon-perf-neg': {
    story: 'ssl_lm_fab3',
    start: 24.04,
    end: 26.77,
    gloss: 'PRO-1 … PERF-NEG GÖRA NÅGON MOT OBJ-PRO …',
    meaning: 'Jag har inte gjort dig något ont, eller hur?',
  },
  'mus-perf': {
    story: 'ssl_ji_fab3',
    start: 95.05,
    end: 99.73,
    gloss: 'MUS PERF SA FÖRE KANSKE EN DAG PEK SKA HJÄLPA OBJ-PRO …',
    meaning: 'Musen hade tidigare sagt att en dag skulle han kanske kunna hjälpa honom. Nu hade han räddat lejonets liv.',
  },

  // ---------------------------------------------------------------- Negation
  'inte-sa-snabb': {
    story: 'ssl_lm_fab2',
    start: 27.31,
    end: 31.02,
    gloss: 'JA PRO-1 INTE SÅ SNABB@b PRO-1',
    meaning: '”Ja, jag är inte så snabb”, sa han.',
  },
  'nej-inte': {
    story: 'ssl_lm_fab4',
    start: 74.7,
    end: 76.37,
    gloss: 'NEJ INTE SPECIELL',
    meaning: '”Nej, det var inte något speciellt.”',
  },
  aldrig: {
    story: 'ssl_lm_fab4',
    start: 22.21,
    end: 26.76,
    gloss: 'KOMMA-PÅ … BJÖRN ALDRIG-NÅGONSIN ANFALLA NÅGON DÖD',
    meaning: 'Men så kom han ihåg att björnar aldrig angriper en död kropp.',
  },

  // ---------------------------------------------------------------- Frågor
  'vad-hande': {
    story: 'ssl_ji_fab1',
    start: 90.57,
    end: 93.46,
    gloss: 'VAD HÄNDA VARG ÄTA-UPP ALLA FÅR',
    meaning: 'Vad hände? Jo, vargen åt upp alla fåren.',
  },
  'varfor-inte': {
    story: 'ssl_ji_fab1',
    start: 31.65,
    end: 36.54,
    gloss: 'EN DAG POJKE PEK VARFÖR INTE …',
    meaning: 'En dag fick pojken en idé: ”Varför inte skoja lite med byborna?”',
  },

  // ---------------------------------------------------------------- Pronomen
  'mina-far': {
    story: 'ssl_ji_fab1',
    start: 36.77,
    end: 41.43,
    gloss: 'PEK SKRIKA VARG VARG … ÄTA-UPP POSS-1 FÅR',
    meaning: 'Han ropade: ”Vargen! Vargen! Skynda er! Vargen äter upp mina får!”',
  },
  'bybornas-far': {
    story: 'ssl_lm_fab1',
    start: 4.93,
    end: 9.93,
    gloss: 'POJKE VAKTA FÅR … BY@b FOLK POSS',
    meaning: 'En herdepojke vaktade bybornas får.',
  },

  'lejonets-rost': {
    story: 'ssl_ji_fab3',
    start: 72.85,
    end: 81.47,
    gloss: 'EN MUS … HÖRA PEK KÄNNA IGEN VARA LEJON POSS RÖST …',
    meaning:
      'Musen hörde ropet och kände igen lejonets röst och sprang raka vägen till honom och såg att lejonet trasslat in sig i nätet.',
  },

  // ---------------------------------------------------------------- Verb och perspektiv
  'skratta-rd': {
    story: 'ssl_lm_fab3',
    start: 52.78,
    end: 56.29,
    gloss: '… SOMNA SKRATTA@rd …',
    meaning: 'Lejonet skrattade fortfarande när han somnade.',
  },
  'mus-sa': {
    story: 'ssl_ji_fab3',
    start: 81.61,
    end: 85.18,
    gloss: '… SÄGA-TILL STOPP LIGGA STILLA PRO-1 GNAGA@rd HJÄLPA OBJ-PRO',
    meaning: 'Musen sa: ”Stopp, ligg stilla, jag ska gnaga av det och hjälpa dig.”',
  },
};
