/* Parole italiane semplici per creare password facili da leggere e ricopiare. */
(function (root) {
  'use strict';
  const W = ('acqua aereo agosto albero alba alce amico ancora anello anguria anno arancia arco argento armadio arpa ' +
    'asino astro autunno avena bacio bagno balena banana banco barca basilico baule becco bello bianco biglia bimbo ' +
    'biscotto bosco botte bottone braccio bruco buono burro cacao caffe calcio caldo calza camino campo cane canto ' +
    'capanna capra carota carro carta casa castello cavallo cena cervo cesto chiave cielo ciliegia cinema cipolla ' +
    'citta collina colore coniglio coppa corda corona cortile cotone cuore cuscino delfino dente diario dito dolce ' +
    'domani donna drago duna erba estate faro farfalla fata festa fiaba fico filo finestra fiocco fiore fiume foglia ' +
    'fontana forchetta forno fragola frutta fumo fungo gallo gamba gatto gelato gelso gemma ghianda giardino gigante ' +
    'giglio giorno giraffa gita gomitolo gonna grano grillo grotta guanto gufo isola lago lampada lana lepre letto ' +
    'leone libro limone lino luna lupo madre mago maglia mandorla mano mare marmo matita mattino mela melone menta ' +
    'mercato miele minestra mirtillo monte mulino muro musica nave neve nido noce nonna nonno notte nuvola oca occhio ' +
    'oliva ombra onda orso orto ostrica padre paese pagina palazzo palla pane panino papavero parco passero pasta ' +
    'patata pecora penna pepe pera pesca pesce piano piatto pigna pino pioggia pittore pizza ponte porta prato ' +
    'pulcino quadro quercia radio ramo rana rete riccio riso roccia rosa ruota sabbia sale salvia sapone scala scarpa ' +
    'scuola sedia segnale sella sentiero serpente sole sorriso spiaggia stella strada succo sughero tamburo tappeto ' +
    'tavolo tazza teatro tenda terra tetto tigre timo topo torre torta treno trota tulipa uccello uovo uva vaso vela ' +
    'vento verde vetro viaggio vigna vino viola volpe zaino zucca zucchero tartaruga cammello pinguino cicogna ' +
    'airone bambola bicicletta binario borsa bottega bussola candela cappello cartolina cascata catena cavolo ' +
    'ciotola conchiglia coperta cornice cucina dado divano duomo elmo fagiolo falco fanale fieno focaccia formica ' +
    'gabbiano gallina girasole gnomo gondola granchio lanterna lavagna lettera lucciola lumaca maestro mantello ' +
    'mappa margherita martello medaglia merlo moneta montagna nocciola orologio ortica pagliaio palma panchina ' +
    'pantofola pavone pennello pettine piuma polenta pomodoro postino quaderno ravanello regalo rondine rubino ' +
    'salice sasso scoiattolo semaforo sorgente spugna stagno stufa tacchino tegame timone tovaglia trenino ' +
    'trombone valigia ventaglio violino vulcano zattera zebra').split(/\s+/);
  const words = Array.from(new Set(W.filter((w) => w.length >= 3)));
  function pick(n) { const limit = Math.floor(4294967296 / n) * n; const a = new Uint32Array(1); do { root.crypto.getRandomValues(a); } while (a[0] >= limit); return a[0] % n; }
  const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
  /** Password per un sito: n parole (3-5) con iniziale maiuscola e un numero, separate da trattini. */
  function sitePassword(n) {
    n = Math.min(5, Math.max(3, n || 3));
    const parts = []; for (let i = 0; i < n; i++) parts.push(cap(words[pick(words.length)]));
    parts.push(String(10 + pick(90)));
    return parts.join('-');
  }
  /** Password casuale classica. opts: { length (min 12), symbols, avoidSimilar } */
  const SETS = {
    upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', lower: 'abcdefghijklmnopqrstuvwxyz', digits: '0123456789', symbols: '!#$%&*+-=?@_'
  };
  const SIMILAR = /[0O1lI]/g;
  function uniform(n) {
    const limit = Math.floor(4294967296 / n) * n; const a = new Uint32Array(1);
    do { root.crypto.getRandomValues(a); } while (a[0] >= limit);
    return a[0] % n;
  }
  function randomPassword(opts) {
    opts = opts || {};
    const length = Math.max(12, Math.min(64, opts.length || 16));
    const classes = ['upper', 'lower', 'digits'].concat(opts.symbols === false ? [] : ['symbols'])
      .map((k) => (opts.avoidSimilar === false ? SETS[k] : SETS[k].replace(SIMILAR, '')));
    const all = classes.join('');
    for (;;) {
      let pw = '';
      for (let i = 0; i < length; i++) pw += all.charAt(uniform(all.length));
      if (classes.every((set) => Array.from(pw).some((c) => set.indexOf(c) >= 0))) return pw;
    }
  }
  /** Proposta di password principale: quattro parole minuscole e un numero. */
  function masterPassword(n) {
    n = Math.min(6, Math.max(4, n || 4));
    const parts = []; for (let i = 0; i < n; i++) parts.push(words[pick(words.length)]);
    parts.push(String(10 + pick(90)));
    return parts.join('-');
  }
  root.LMPWords = { sitePassword, randomPassword, masterPassword, count: words.length };
})(typeof self !== 'undefined' ? self : this);
