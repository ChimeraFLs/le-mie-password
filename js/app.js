/* Le mie password - applicazione (prototipo fase 3) */
(function () {
  'use strict';
  const VERSION = '0.4.6';
  const DEFAULT_CATS = ['Banche e pagamenti', 'E-mail', 'Social network', 'Acquisti online', 'Servizi pubblici',
    'Telefonia e utenze', 'Account personali', 'Codici e PIN', 'Altro'];
  const PIN_CAT = 'Codici e PIN';
  const PIN_EXAMPLES = ['Bancomat', 'SIM del telefono', 'PC di casa – Windows', 'Allarme di casa', 'Cassaforte'];
  const $app = document.getElementById('app');

  // ------------------------------------------------------------------ stato
  const S = {
    screen: 'loading', bytes: null, db: null, kdf: null, key: null,
    search: '', cat: null, entryId: null, revealed: false, revealPin: false, copied: null,
    draft: null, showEditPw: true, err: '', mf: null, pr: null, restoreFile: null, fromCreate: false, newCat: false
  };

  // ------------------------------------------------------------------ icone
  const svg = (d, size, extra) => '<svg width="' + (size || 22) + '" height="' + (size || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + d + '</svg>';
  const I = {
    book: (s) => svg('<path d="M5 3h11a3 3 0 0 1 3 3v15H8a3 3 0 0 1-3-3z"/><path d="M5 18a3 3 0 0 1 3-3h11"/><path d="M9 7h6"/>', s),
    gear: (s) => svg('<path d="M19.04 9.14 L21.98 9.87 L21.98 14.13 L19.04 14.86 L19.00 14.95 L20.56 17.55 L17.55 20.56 L14.95 19.00 L14.86 19.04 L14.13 21.98 L9.87 21.98 L9.14 19.04 L9.05 19.00 L6.45 20.56 L3.44 17.55 L5.00 14.95 L4.96 14.86 L2.02 14.13 L2.02 9.87 L4.96 9.14 L5.00 9.05 L3.44 6.45 L6.45 3.44 L9.05 5.00 L9.14 4.96 L9.87 2.02 L14.13 2.02 L14.86 4.96 L14.95 5.00 L17.55 3.44 L20.56 6.45 L19.00 9.05Z"/><circle cx="12" cy="12" r="3.2"/>', s || 22, ' stroke-width="1.8"'),
    lock: () => svg('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', 20),
    search: () => svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 26),
    plus: () => svg('<path d="M12 5v14M5 12h14"/>', 24, ' stroke-width="2.6"'),
    chev: () => svg('<path d="m9 6 6 6-6 6"/>', 22, ' style="color:var(--edge)"'),
    back: () => svg('<path d="m15 18-6-6 6-6"/>', 22, ' stroke-width="2.6"'),
    close: () => svg('<path d="M6 6l12 12M18 6 6 18"/>', 22, ' stroke-width="2.6"'),
    print: (s) => svg('<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>', s || 22),
    down: (s) => svg('<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 17v3h16v-3"/>', s || 24),
    up: () => svg('<path d="M12 21V9"/><path d="m7 14 5-5 5 5"/><path d="M4 7V4h16v3"/>', 22),
    copy: () => svg('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>', 22),
    eye: () => svg('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', 22),
    eyeoff: () => svg('<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.8M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/>', 22),
    ext: () => svg('<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 14v6H4V6h6"/>', 20),
    edit: () => svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>', 22),
    check: (s) => svg('<path d="m5 12 5 5 9-10"/>', s || 22, ' stroke-width="2.8"'),
    warn: () => svg('<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5"/>', 24),
    globe: () => svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>', 30),
    keypad: () => svg('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 12h.01M10.5 12h.01M14 12h.01M17.5 12h.01"/>', 30),
    refresh: () => svg('<path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/>', 20),
    clock: () => svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 24)
  };

  // ------------------------------------------------------------------ utilità
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const fmtDate = (d) => d ? d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const daysSince = (d) => Math.floor((Date.now() - d.getTime()) / 86400000);
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const isoDay = () => new Date().toISOString().slice(0, 10);
  function osa(a, b) {
    const d = []; for (let i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (let j = 0; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  function setting(name) {
    const def = { reprintFlag: '1', autolock: '5', printPins: 'no', backupDays: '30', owner: '', lastBackup: '', lastPrint: '' };
    const v = S.db && S.db.meta.settings[name];
    return v == null || v === '' ? def[name] : v;
  }
  function setSetting(name, value) { S.db.meta.settings[name] = String(value); }
  function entry(id) { return S.db.entries.find((e) => e.uuid === id); }
  function needsPrint(e) {
    if (setting('reprintFlag') !== '1') return false;
    if (e.kind === 'pin' && setting('printPins') !== 'yes') return false;
    return !e.printed || (e.modified && e.modified.getTime() > e.printed.getTime() + 1000);
  }
  const reprintList = () => S.db.entries.filter(needsPrint);

  // ------------------------------------------------------------------ archivio sul dispositivo (IndexedDB)
  const Store = {
    db: null,
    open() {
      if (this.db) return Promise.resolve(this.db);
      return new Promise((res, rej) => {
        const r = indexedDB.open('le-mie-password', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('vault');
        r.onsuccess = () => { this.db = r.result; res(this.db); };
        r.onerror = () => rej(r.error);
      });
    },
    async op(mode, fn) {
      const db = await this.open();
      return new Promise((res, rej) => {
        const tx = db.transaction('vault', mode); const st = tx.objectStore('vault');
        const req = fn(st);
        tx.oncomplete = () => res(req && req.result); tx.onerror = () => rej(tx.error);
      });
    },
    get() { return this.op('readonly', (st) => st.get('main')); },
    put(bytes) { return this.op('readwrite', (st) => st.put({ bytes: bytes, savedAt: new Date().toISOString() }, 'main')); },
    clear() { return this.op('readwrite', (st) => st.delete('main')); }
  };

  // ------------------------------------------------------------------ Argon2 in un thread separato (se possibile)
  let progressCb = null;
  function runArgon2(opts) {
    const job = Object.assign({}, opts); delete job.onProgress;
    return new Promise((resolve, reject) => {
      let w = null;
      try { if (location.protocol !== 'file:') w = new Worker('js/argon2-worker.js'); } catch (e) { w = null; }
      const mainThread = () => setTimeout(async () => {
        try {
          if (window.hashwasm && typeof WebAssembly !== 'undefined') {
            try {
              resolve(await window.hashwasm[job.type === 'd' ? 'argon2d' : 'argon2id']({ password: job.password, salt: job.salt, parallelism: job.parallelism,
                iterations: job.iterations, memorySize: job.memoryKiB, hashLength: job.hashLength, outputType: 'binary' }));
              return;
            } catch (e) { /* si passa all'implementazione JavaScript */ }
          }
          resolve(LMPCrypto.argon2(Object.assign({}, job, { onProgress: progressCb || undefined })));
        } catch (e) { reject(e); }
      }, 60);
      if (!w) { mainThread(); return; }
      w.onmessage = (ev) => {
        if (ev.data.progress != null) { if (progressCb) progressCb(ev.data.progress); return; }
        w.terminate();
        if (ev.data.error) reject(new Error(ev.data.error)); else resolve(new Uint8Array(ev.data.result));
      };
      w.onerror = (e) => { e.preventDefault(); w.terminate(); mainThread(); };
      w.postMessage(job);
    });
  }
  KDBX.setArgon2Runner(runArgon2);

  // ------------------------------------------------------------------ salvataggio
  async function persist() {
    const bytes = await KDBX.save(S.db, S.kdf, S.key);
    await Store.put(bytes);
    S.bytes = bytes;
  }
  async function persistSafe(okMsg) {
    try { await persist(); if (okMsg) toast(okMsg); return true; } catch (e) { console.error(e); toast('Non sono riuscito a salvare. Riprova.'); return false; }
  }

  // ------------------------------------------------------------------ messaggi brevi
  let toastTimer = null;
  function toast(msg) {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), 4500);
  }

  // ------------------------------------------------------------------ caselle della password
  const LABELS = { '0': 'zero', 'O': 'lettera', '1': 'uno', 'l': 'elle', 'I': 'i', '|': 'barra', ' ': 'spazio' };
  function kind(ch) {
    if (ch === ' ') return 'SP';
    if (/[0-9]/.test(ch)) return 'D';
    if (ch.toLowerCase() !== ch.toUpperCase()) return ch === ch.toUpperCase() ? 'U' : 'L';
    return 'S';
  }
  function boxesHtml(pw, forPrint) {
    const chars = Array.from(pw || '');
    if (!chars.length) return forPrint ? '<span class="no">—</span>' : '<span class="muted">(vuota)</span>';
    const tagged = chars.some((c) => LABELS[c]);
    const nGroups = Math.ceil(chars.length / 4);
    const numbered = nGroups > 2;   // con più di 2 gruppi le righe vanno a capo: i numeri indicano l'ordine
    let out = '<div class="' + (forPrint ? 'pc-boxes' : 'boxes') + (tagged ? (forPrint ? ' tags' : ' has-tags') : '') + (numbered ? ' numbered' : '') + '">';
    for (let i = 0, g = 1; i < chars.length; i += 4, g++) {
      out += '<span class="' + (forPrint ? 'pc-gw' : 'grpw') + '">' + (numbered ? '<span class="' + (forPrint ? 'pc-gn' : 'gn') + '">' + g + '</span>' : '');
      out += '<span class="' + (forPrint ? 'pc-g' : 'grp') + '">';
      chars.slice(i, i + 4).forEach((c) => {
        const k = kind(c);
        out += '<span class="' + (forPrint ? 'pc ' : 'bx ') + k + '">' + (c === ' ' ? '&nbsp;' : esc(c)) + (LABELS[c] ? '<span class="lab">' + LABELS[c] + '</span>' : '') + '</span>';
      });
      out += '</span></span>';
    }
    out += '</div>';
    if (numbered && !forPrint) out += '<p class="small muted" style="margin-top:0.2rem">' + chars.length + ' caratteri in ' + nGroups + ' gruppi: leggili in ordine, 1, 2, 3…</p>';
    return out;
  }
  const DESC = { '0': '0 (zero)', 'O': 'O (lettera maiuscola)', 'o': 'o (lettera minuscola)', '1': '1 (uno)', 'l': 'l (elle minuscola)', 'I': 'I (i maiuscola)', '|': '| (barra)' };
  function ambiguity(pw) {
    const found = [];
    [['0', 'O', 'o'], ['1', 'l', 'I', '|']].forEach((set) => {
      const present = set.filter((c) => (pw || '').indexOf(c) >= 0);
      if (present.length > 1) present.forEach((c) => found.push(DESC[c]));
    });
    if (!found.length) return '';
    return '<p class="warn small">' + '<strong>Attenzione:</strong> contiene caratteri simili: ' + found.join(', ') + '.</p>';
  }
  const legendHtml = '<div class="legend"><span><i style="background:var(--upper)"></i>maiuscola</span><span><i style="border:2px solid var(--box-edge)"></i>minuscola</span><span><i style="background:var(--digit)"></i>numero</span><span><i style="background:var(--symbol)"></i>simbolo</span></div>';

  // ------------------------------------------------------------------ navigazione
  function go(screen, extra) {
    Object.assign(S, { err: '' }, extra || {});
    S.screen = screen;
    if ((screen === 'print' || screen === 'emergency' || screen === 'printDone') && isFirefoxAndroid()) loadPdfLib().catch(() => {});
    render(true);
    window.scrollTo(0, 0);
  }
  /* newScreen = true solo quando si cambia schermata: solo allora il cursore va nel primo campo.
     Negli aggiornamenti sulla stessa schermata (es. + e − del generatore) la pagina resta dov'è. */
  function render(newScreen) {
    const v = VIEWS[S.screen] || VIEWS.loading;
    const y = window.scrollY;
    $app.innerHTML = v();
    document.body.classList.toggle('adv', S.screen === 'advanced');
    if (newScreen === true) {
      const f = $app.querySelector('[data-autofocus]');
      if (f) setTimeout(() => f.focus({ preventScroll: true }), 30);
    } else {
      window.scrollTo(0, y);
    }
  }
  function busy(text) {
    go('busy', { busyText: text });
    progressCb = (p) => { const b = document.getElementById('bar'); if (b) { b.parentNode.classList.remove('indet'); b.style.width = Math.round(p * 100) + '%'; } };
  }

  const pwField = (id, label, value, opts) => {
    opts = opts || {};
    return '<div class="stack" style="gap:0.4rem"><label class="lbl" for="' + id + '">' + label + '</label>' +
      '<div class="pwfield"><input id="' + id + '" type="' + (opts.show ? 'text' : 'password') + '" autocomplete="' + (opts.ac || 'off') + '" autocapitalize="off" autocorrect="off" spellcheck="false" value="' + esc(value || '') + '"' + (opts.autofocus ? ' data-autofocus' : '') + (opts.f ? ' data-f="' + opts.f + '"' : '') + '>' +
      '<button type="button" data-act="togglePw" data-for="' + id + '">' + (opts.show ? 'Nascondi' : 'Mostra') + '</button></div>' +
      '<p class="small muted hidden" data-caps="' + id + '">Attenzione: il tasto delle MAIUSCOLE è acceso.</p></div>';
  };
  const backLink = (act, text) => '<button class="link" data-act="' + act + '">' + I.back() + (text || 'Torna al quaderno') + '</button>';
  const errBox = () => S.err ? '<p class="err" role="alert">' + esc(S.err) + '</p>' : '';

  // ------------------------------------------------------------------ schermate
  const VIEWS = {
    loading: () => '<div class="busy"><p>Un momento…</p></div>',

    busy: () => '<div class="busy"><div class="logo">' + I.book(48).replace('currentColor', '#fff') + '</div><p style="font-size:1.25rem;font-weight:700">' + esc(S.busyText || 'Un momento…') + '</p><div class="bar"><i id="bar"></i></div><p class="muted small">Può volerci qualche secondo.</p></div>',

    welcome: () => '<div class="wrap" style="padding-top:2.5rem">' +
      '<div class="logo">' + I.book(48).replace('currentColor', '#fff') + '</div>' +
      '<h1 class="center" style="font-size:2rem">Le mie password</h1>' +
      '<p class="center muted" style="font-size:1.1rem">Il quaderno delle tue password: semplice come la carta, ma chiuso a chiave.</p>' +
      '<button class="btn primary block" data-act="goCreate">CREA IL MIO QUADERNO</button>' +
      '<button class="btn block" data-act="goRestore">' + I.up() + 'Ho già una copia: RIPRISTINA</button>' +
      '<p class="note small">Le password restano solo su questo dispositivo, chiuse a chiave. L\'app funziona anche senza Internet.</p></div>',

    create: () => '<div class="wrap">' + backLink('goWelcome', 'Indietro') +
      '<h1>Scegli la password principale</h1>' +
      '<p>È l\'unica password da ricordare: serve ad aprire il quaderno. <strong>Se la perdi, nessuno può recuperarla</strong>: per questo dopo ti aiuto a scriverla su un foglio di emergenza.</p>' +
      '<form class="stack" data-submit="doCreate" autocomplete="off">' +
      pwField('pw1', 'Password principale', S.mf.a, { show: S.mf.show, autofocus: !S.mf.a, ac: 'new-password' }) +
      pwField('pw2', 'Scrivila di nuovo', S.mf.b, { show: S.mf.show, ac: 'new-password' }) +
      masterGenHtml() +
      '<p class="note small">Consiglio: almeno 10 caratteri. Vanno bene 4 o 5 parole separate da trattini, per esempio cose che vedi in casa (<span class="mono">gatto-pianoforte-mare-tazza</span>).</p>' +
      errBox() + '<button class="btn primary block" type="submit">CREA IL QUADERNO</button></form></div>',

    emergency: () => '<div class="wrap">' + (S.fromCreate ? '' : backLink('goAdvanced2', 'Torna alle impostazioni')) +
      (S.fromCreate ? '<p class="okmsg">' + I.check() + 'Il quaderno è pronto.</p>' : '') +
      '<h1>Foglio di emergenza</h1>' +
      '<p>Scarica il PDF, stampalo e <strong>scrivi a mano</strong> la password principale nelle caselle. Poi conservalo con i documenti importanti, oppure in una busta chiusa presso una persona di fiducia.</p>' +
      '<p class="muted">La password non viene stampata: così non resta nella memoria della stampante.</p>' +
      '<button class="btn primary block" data-act="printEmergency">' + I.print() + 'SCARICA IL FOGLIO DI EMERGENZA (PDF)</button>' +
      '<button class="btn dark block" data-act="goHome">' + (S.fromCreate ? 'Lo farò dopo: apri il quaderno' : 'Fatto') + '</button></div>',

    locked: () => '<div class="wrap" style="padding-top:2.2rem">' +
      '<div class="logo">' + I.book(48).replace('currentColor', '#fff') + '</div>' +
      '<h1 class="center" style="font-size:1.9rem">Le mie password</h1>' +
      '<p class="center muted" style="font-size:1.1rem">Il quaderno è chiuso a chiave. Scrivi la tua password principale per aprirlo.</p>' +
      '<form class="stack" data-submit="doUnlock">' + pwField('unlock', 'Password principale', '', { autofocus: true, ac: 'current-password' }) + errBox() +
      '<button class="btn primary block" type="submit">' + I.lock() + 'APRI IL QUADERNO</button></form>' +
      '<div class="card stack" style="gap:0.4rem"><p style="font-weight:700">Non ricordi la password principale?</p><p class="muted">Guarda il <strong>foglio di emergenza</strong> conservato con i tuoi documenti, oppure chiedi alla persona che ti ha preparato il quaderno.</p></div>' +
      '<p class="center small muted">Per sicurezza il quaderno si chiude da solo dopo ' + esc(S.lockMinutes || 5) + ' minuti senza usarlo.</p>' +
      '<p class="center"><button class="link small" data-act="goRestore">Usa una copia di sicurezza</button></p></div>',

    home: () => {
      const rl = reprintList();
      const lb = setting('lastBackup') ? new Date(setting('lastBackup')) : null;
      const bd = parseInt(setting('backupDays'), 10);
      const needBackup = S.db.entries.length > 0 && bd > 0 && (!lb || daysSince(lb) >= bd);
      const counts = {}; S.db.entries.forEach((e) => { counts[e.category] = (counts[e.category] || 0) + 1; });
      const chips = ['<button class="chip' + (!S.cat ? ' on' : '') + '" data-act="setCatFilter" data-cat="">Tutte (' + S.db.entries.length + ')</button>']
        .concat(S.db.categories.filter((c) => counts[c] || c === S.cat).map((c) => '<button class="chip' + (S.cat === c ? ' on' : '') + '" data-act="setCatFilter" data-cat="' + esc(c) + '">' + esc(c) + ' (' + (counts[c] || 0) + ')</button>'));
      return '<div class="wrap">' +
        '<div class="top"><div class="brand"><span style="color:var(--blue)">' + I.book(30) + '</span><h1>Le mie password</h1></div>' +
        '<div class="row" style="gap:0.35rem"><button class="iconbtn" data-act="goAdvanced" aria-label="Impostazioni" title="Impostazioni">' + I.gear(26) + '</button>' +
        '<button class="lockbtn" data-act="lock">' + I.lock() + 'Chiudi</button></div></div>' +
        '<div class="search">' + I.search() + '<input id="q" type="search" placeholder="Cerca: Poste, banca, email…" aria-label="Cerca una password" value="' + esc(S.search) + '" autocomplete="off">' +
        '<button class="iconbtn' + (S.search ? '' : ' hidden') + '" id="qclear" data-act="clearSearch" aria-label="Cancella la ricerca">' + I.close() + '</button></div>' +
        '<button class="btn primary block" data-act="goChoose">' + I.plus() + 'AGGIUNGI PASSWORD</button>' +
        (rl.length ? '<button class="warn row" style="width:100%;text-align:left;border-style:solid" data-act="printReprint"><span style="color:var(--amber-ink)">' + I.print(26) + '</span><span class="grow" style="font-weight:700;color:var(--amber-ink)">' + rl.length + (rl.length === 1 ? ' password da ristampare' : ' password da ristampare') + ' sul quaderno di carta</span><span class="btn amber">STAMPA</span></button>' : '') +
        (needBackup ? '<button class="note row" style="width:100%;text-align:left;border:2px solid var(--line)" data-act="goBackup">' + I.clock() + '<span class="grow">' + (lb ? 'Ultima copia di sicurezza ' + daysSince(lb) + ' giorni fa.' : 'Non hai ancora fatto una copia di sicurezza.') + ' <strong>Fai una copia</strong></span></button>' : '') +
        (S.db.entries.length ? '<div class="row between"><span class="muted" style="font-weight:700">Sezioni</span><button class="link" data-act="goCategories">Vedi tutte</button></div><div class="chips">' + chips.join('') + '</div>' : '') +
        '<div id="list">' + listHtml() + '</div>' +
        '<div class="bottombar"><button class="btn" data-act="goPrint">' + I.print(26) + 'STAMPA IL MIO QUADERNO</button><button class="btn" data-act="goBackup">' + I.down() + 'COPIA DI SICUREZZA</button></div>' +
        '</div>';
    },

    entry: () => {
      const e = entry(S.entryId); if (!e) return VIEWS.home();
      const np = needsPrint(e);
      let reason = '';
      if (np) reason = !e.printed ? 'Non è ancora sul quaderno di carta.' : 'Cambiata il ' + fmtDate(e.modified) + ', dopo l\'ultima stampa del ' + fmtDate(e.printed) + ': sul foglio c\'è ancora la vecchia versione.';
      const secret = e.password;
      const isPin = e.kind === 'pin';
      let h = '<div class="wrap">' + backLink('goHome') +
        '<div class="stack" style="gap:0.2rem"><span class="cat-label">' + esc(e.category) + '</span><h1 style="font-size:1.9rem">' + esc(e.title) + '</h1></div>';
      if (np) h += '<div class="warn stack" style="gap:0.5rem"><span class="row t" style="font-weight:700">' + I.print() + 'Da stampare</span><span>' + esc(reason) + '</span><button class="btn amber" style="align-self:flex-start" data-act="printOne">STAMPA SOLO QUESTA</button></div>';
      if (!isPin && e.url) h += '<div class="card row between"><div class="grow"><div class="k">Sito Internet</div><div class="v">' + esc(e.url.replace(/^https?:\/\//i, '').replace(/\/$/, '')) + '</div></div><button class="btn" style="min-height:3rem" data-act="openSite">' + I.ext() + 'APRI SITO</button></div>';
      if (!isPin && e.username) h += '<div class="card stack"><div class="k">Nome utente</div><div class="v mono">' + esc(e.username) + '</div><button class="btn" data-act="copyUser">' + I.copy() + 'COPIA NOME UTENTE</button>' + (S.copied === 'user' ? '<p class="okmsg">' + I.check(20) + 'Nome utente copiato.</p>' : '') + '</div>';
      h += '<div class="card strong stack"><div class="k">' + (isPin ? 'Codice' : 'Password') + '</div>' +
        (S.revealed ? boxesHtml(secret) + legendHtml + ambiguity(secret) : '<div class="dots" aria-label="nascosta">' + '•'.repeat(Math.min(Math.max(secret.length, 4), 12)) + '</div>') +
        '<div class="grid2"><button class="btn" data-act="toggleReveal">' + (S.revealed ? I.eyeoff() + 'NASCONDI' : I.eye() + 'VISUALIZZA') + '</button>' +
        '<button class="btn primary" style="min-height:3.4rem;font-size:1rem" data-act="copyPw">' + I.copy() + 'COPIA</button></div>' +
        (S.copied === 'pw' ? '<p class="okmsg">' + I.check(20) + (isPin ? 'Codice copiato.' : 'Password copiata. Ora vai sul sito, tieni premuto nel campo e scegli «Incolla».') + '</p>' : '') + '</div>';
      const det = [];
      if (e.email) det.push('<div class="stack" style="gap:0.1rem"><span class="k">E-mail collegata</span><span style="font-size:1.1rem;word-break:break-word">' + esc(e.email) + '</span></div>');
      if (e.pin) det.push('<div class="row between"><div class="stack" style="gap:0.3rem"><span class="k">PIN</span>' + (S.revealPin ? boxesHtml(e.pin) : '<span class="dots">••••</span>') + '</div><button class="btn dark" style="min-height:2.8rem;font-size:0.95rem" data-act="togglePin">' + (S.revealPin ? 'Nascondi' : 'Visualizza') + '</button></div>');
      if (e.notes) det.push('<div class="stack" style="gap:0.1rem"><span class="k">Note</span><span style="white-space:pre-line;line-height:1.45">' + esc(e.notes) + '</span></div>');
      (e.extra || []).forEach((x) => det.push('<div class="stack" style="gap:0.1rem"><span class="k">' + esc(x.key) + '</span><span class="mono">' + (x.protected ? '••••' : esc(x.value)) + '</span></div>'));
      if (det.length) h += '<div class="card stack">' + det.join('<hr style="border:0;border-top:1px solid var(--line2);margin:0.2rem 0">') + '</div>';
      h += '<button class="btn dark block" data-act="goEdit">' + I.edit() + 'MODIFICA</button>' +
        '<p class="small muted">Modificata il ' + fmtDate(e.modified) + (e.printed ? ' · Ultima stampa: ' + fmtDate(e.printed) : ' · Mai stampata') + '</p>' +
        '<button class="btn danger" data-act="askDelete" style="align-self:flex-start;min-height:2.8rem;font-size:0.95rem">Elimina</button></div>';
      return h;
    },

    confirmDelete: () => {
      const e = entry(S.entryId);
      return '<div class="wrap"><h1>Eliminare «' + esc(e.title) + '»?</h1><p>Non si potrà più recuperare, a meno di ripristinare una copia di sicurezza fatta prima.</p>' +
        '<button class="btn primary block" data-act="openEntryAgain">No, tienila</button><button class="btn danger block" data-act="doDelete">Sì, elimina</button></div>';
    },

    choose: () => '<div class="wrap">' + backLink('goHome', 'Annulla') + '<h1>Cosa vuoi salvare?</h1>' +
      '<button class="bigchoice" data-act="newSite"><span class="row"><span class="logo" style="width:3.2rem;height:3.2rem;margin:0;background:var(--blue-soft);color:var(--blue)">' + I.globe() + '</span><span class="t">Accesso a un sito o a un\'app</span></span><span class="muted">Nome utente e password. Per esempio Poste, Gmail, Amazon, la banca.</span></button>' +
      '<button class="bigchoice" data-act="newPin"><span class="row"><span class="logo" style="width:3.2rem;height:3.2rem;margin:0;background:var(--blue-soft);color:var(--blue)">' + I.keypad() + '</span><span class="t">Solo un codice o un PIN</span></span><span class="muted">Un numero da ricordare. Per esempio il bancomat, il PC con Windows, la SIM, l\'allarme di casa.</span></button>' +
      '<p class="center small muted">Se non sei sicuro, scegli il primo: puoi aggiungere un PIN anche lì.</p></div>',

    edit: () => {
      const d = S.draft; const isPin = d.kind === 'pin'; const isNew = !d.uuid;
      let h = '<div class="wrap">' + backLink('cancelEdit', 'Annulla') +
        '<h1>' + (isPin ? (isNew ? 'Nuovo codice o PIN' : 'Modifica codice') : (isNew ? 'Nuova password' : 'Modifica')) + '</h1>' +
        (isNew && !isPin ? '<p class="muted">Scrivi solo quello che sai. L\'unica cosa necessaria è il nome del servizio.</p>' : '') +
        '<form class="stack" data-submit="saveDraft" autocomplete="off">';
      h += '<div class="stack" style="gap:0.4rem"><label class="lbl" for="f-title">' + (isPin ? 'A cosa serve?' : 'Nome del servizio') + '</label><input class="field" id="f-title" data-f="title" value="' + esc(d.title) + '"' + (isNew ? ' data-autofocus' : '') + ' placeholder="' + (isPin ? 'es. Bancomat' : 'es. Poste Italiane') + '"></div>';
      if (isPin) {
        h += '<div class="stack" style="gap:0.4rem"><span class="small muted">Oppure tocca un esempio:</span><div class="row" style="flex-wrap:wrap;gap:0.45rem">' + PIN_EXAMPLES.map((x) => '<button type="button" class="chip" data-act="pinExample" data-v="' + esc(x) + '">' + esc(x) + '</button>').join('') + '</div></div>';
        h += '<div class="card stack">' + pwField('f-pw', 'Il codice', d.password, { show: S.showEditPw, f: 'password' }) + '<div id="pwPreview">' + (S.showEditPw && d.password ? boxesHtml(d.password) : '') + '</div><p class="small muted">Si salva nella sezione «Codici e PIN». Può contenere anche lettere.</p></div>';
        h += '<div class="stack" style="gap:0.4rem"><label class="lbl" for="f-notes">Note <span class="opt">(se servono)</span></label><textarea class="field" id="f-notes" data-f="notes" rows="2">' + esc(d.notes) + '</textarea></div>';
        h += '<p class="note small">I PIN <strong>non</strong> vengono stampati sul quaderno, a meno che tu non lo scelga al momento della stampa.</p>';
      } else {
        const cats = S.db.categories.filter((c) => c !== PIN_CAT);
        h += '<div class="stack" style="gap:0.4rem"><span class="lbl">Sezione</span><div class="grid2">' + cats.map((c) => '<button type="button" class="catbtn' + (d.category === c ? ' on' : '') + '" data-act="setCat" data-cat="' + esc(c) + '" aria-pressed="' + (d.category === c) + '">' + (d.category === c ? I.check(16) + ' ' : '') + esc(c) + '</button>').join('') + '</div></div>';
        h += '<div class="stack" style="gap:0.4rem"><label class="lbl" for="f-url">Sito Internet <span class="opt">(se lo sai)</span></label><input class="field" id="f-url" data-f="url" inputmode="url" autocapitalize="off" value="' + esc(d.url) + '" placeholder="es. poste.it"></div>';
        h += '<div class="stack" style="gap:0.4rem"><label class="lbl" for="f-user">Nome utente</label><input class="field mono" id="f-user" data-f="username" autocapitalize="off" autocorrect="off" spellcheck="false" value="' + esc(d.username) + '"><span class="small muted">Per molti servizi pubblici è il codice fiscale.</span></div>';
        h += '<div class="stack" style="gap:0.4rem"><label class="lbl" for="f-email">E-mail collegata <span class="opt">(se c\'è)</span></label><input class="field" id="f-email" data-f="email" inputmode="email" autocapitalize="off" value="' + esc(d.email) + '"></div>';
        h += '<div class="card stack">' + pwField('f-pw', 'Password', d.password, { show: S.showEditPw, f: 'password' }) +
          '<div id="pwPreview">' + (S.showEditPw && d.password ? '<p class="small muted">Controlla qui, carattere per carattere:</p>' + boxesHtml(d.password) : '') + '</div>' +
          '<span class="small muted">Scrivila esattamente come ti è stata data, maiuscole comprese.</span>' +
          genHtml() + '</div>';
        h += '<div class="stack" style="gap:0.4rem"><label class="lbl" for="f-pin">PIN <span class="opt">(se c\'è)</span></label><input class="field mono" id="f-pin" data-f="pin" autocomplete="off" value="' + esc(d.pin) + '"></div>';
        h += '<div class="stack" style="gap:0.4rem"><label class="lbl" for="f-notes">Note <span class="opt">(quello che vuoi ricordare)</span></label><textarea class="field" id="f-notes" data-f="notes" rows="3">' + esc(d.notes) + '</textarea></div>';
      }
      h += errBox() + '<button class="btn primary block" type="submit">' + I.check(24) + 'SALVA NEL QUADERNO</button></form></div>';
      return h;
    },

    categories: () => {
      const counts = {}; S.db.entries.forEach((e) => { counts[e.category] = (counts[e.category] || 0) + 1; });
      return '<div class="wrap">' + backLink('goHome') + '<h1>Le sezioni del quaderno</h1><p class="muted">Tocca una sezione per vedere solo quelle password.</p>' +
        '<div class="list">' + S.db.categories.map((c) => '<button class="item" data-act="pickCat" data-cat="' + esc(c) + '"><span class="t">' + esc(c) + '</span><span class="muted">' + (counts[c] || 0) + '</span></button>').join('') + '</div>' +
        (S.newCat ? '<form class="stack" data-submit="addCat"><label class="lbl" for="newcat">Nome della nuova sezione</label><input class="field" id="newcat" data-autofocus maxlength="40">' + errBox() + '<button class="btn primary" type="submit">Aggiungi la sezione</button></form>'
          : '<button class="btn" data-act="showNewCat">' + I.plus() + 'Nuova sezione</button>') + '</div>';
    },

    print: () => {
      const pr = S.pr; const rl = reprintList();
      const opt = (mode, label, sub) => '<label class="choice' + (pr.mode === mode ? ' on' : '') + '"><input type="radio" name="pmode" value="' + mode + '"' + (pr.mode === mode ? ' checked' : '') + '><span class="stack" style="gap:0.2rem"><span>' + label + '</span>' + (sub ? '<span class="small muted" style="font-weight:400">' + sub + '</span>' : '') + '</span></label>';
      let h = '<div class="wrap">' + backLink(pr.backTo === 'entry' ? 'openEntryAgain' : 'goHome', pr.backTo === 'entry' ? 'Indietro' : 'Torna al quaderno') + '<h1>Stampa il mio quaderno</h1>' +
        '<div class="warn row" style="align-items:flex-start"><span style="color:var(--amber-ink)">' + I.warn() + '</span><span><strong>Attenzione: fogli riservati.</strong> Sulla carta le password si leggono senza chiave. Conserva i fogli come i contanti, in un posto sicuro e lontano dal computer.</span></div>' +
        '<fieldset class="stack" style="border:0;padding:0;margin:0"><legend class="lbl" style="margin-bottom:0.5rem">Cosa vuoi stampare?</legend>';
      if (pr.one) h += opt('one', 'Solo «' + esc(entry(pr.one) ? entry(pr.one).title : '') + '»');
      if (rl.length) h += opt('reprint', 'Solo quelle da ristampare (' + rl.length + ')', 'Poi cancella a penna le vecchie password sul quaderno di carta.');
      h += opt('all', 'Tutto il quaderno (' + S.db.entries.length + ' voci)');
      h += opt('cat', 'Una sola sezione');
      if (pr.mode === 'cat') h += '<select class="field" id="pcat" aria-label="Sezione da stampare">' + S.db.categories.map((c) => '<option' + (pr.cat === c ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select>';
      h += opt('pick', 'Solo quelle che scelgo io');
      if (pr.mode === 'pick') h += '<div class="list">' + S.db.entries.slice().sort((a, b) => a.title.localeCompare(b.title, 'it')).map((e) => '<label class="item" style="justify-content:flex-start;gap:0.8rem"><input type="checkbox" data-pick="' + e.uuid + '"' + (pr.picked[e.uuid] ? ' checked' : '') + ' style="width:1.4rem;height:1.4rem;accent-color:var(--blue)"><span><span class="t">' + esc(e.title) + '</span><span class="s">' + esc(e.category) + '</span></span></label>').join('') + '</div>';
      h += '</fieldset>';
      h += '<fieldset class="card stack" style="margin:0"><legend class="lbl" style="padding:0 0.3rem">Stampo anche i PIN?</legend><div class="grid2">' +
        '<label class="choice' + (!pr.pins ? ' on' : '') + '"><input type="radio" name="ppins" value="no"' + (!pr.pins ? ' checked' : '') + '>No</label>' +
        '<label class="choice' + (pr.pins ? ' on' : '') + '"><input type="radio" name="ppins" value="yes"' + (pr.pins ? ' checked' : '') + '>Sì</label></div>' +
        '<p class="small muted">Consigliato «No»: se il foglio finisce vicino al bancomat, chi lo trova può prelevare.</p></fieldset>';
      h += errBox() + '<button class="btn primary block" data-act="doPrint">' + I.down(26) + 'SCARICA IL PDF</button>' +
        '<p class="small muted">L\'app prepara il PDF con i fogli già pronti (formato A4): aprilo e stampalo. Il PDF non ha una chiave: dopo averlo stampato, cancellalo.</p>';
      const lp = setting('lastPrint');
      if (lp) h += '<p class="note small">Ultima stampa: ' + fmtDate(new Date(lp)) + '.' + (rl.length ? ' Da allora sono cambiate o nuove <strong>' + rl.length + '</strong> voci.' : '') + '</p>';
      return h + '</div>';
    },

    printDone: () => {
      const pr = S.pr, n = pr.printedIds.length;
      const opened = pr.how === 'opened';
      const where = pr.resumed ? 'Il PDF preparato' : opened ? 'Il PDF si è aperto in una nuova scheda' : pr.how === 'shared' ? 'Hai scelto dove mandare il PDF' : 'Il PDF è nella cartella <strong>Download</strong>';
      const steps = opened
        ? '<li>Nella scheda del PDF tocca il pulsante di <strong>download</strong> per salvarlo, oppure stampalo dal menu di Firefox.</li><li>Controlla che i fogli si leggano bene.</li><li><strong>Cancella il PDF</strong> dai Download: non ha una chiave, chiunque lo trovi può leggerlo.</li>'
        : '<li>Apri il PDF e stampalo.</li><li>Controlla che i fogli si leggano bene.</li><li><strong>Cancella il PDF</strong>: non ha una chiave, chiunque lo trovi può leggerlo.</li>';
      return '<div class="wrap" style="padding-top:2rem"><div class="logo" style="background:var(--blue-soft);color:var(--blue)">' + I.print(48) + '</div>' +
        '<h1 class="center">' + (pr.resumed ? 'Hai stampato il PDF?' : 'Ora stampa il PDF') + '</h1>' +
        (pr.resumed ? '<p class="note">Il quaderno si era chiuso per sicurezza mentre il PDF era aperto. Ecco di nuovo la domanda sui fogli stampati.</p>' : '') +
        '<div class="card stack" style="gap:0.4rem"><span>' + where + ':</span><strong style="word-break:break-word">' + esc(pr.fileName || '') + '</strong>' +
        '<span class="muted">' + pr.pages + (pr.pages === 1 ? ' foglio' : ' fogli') + ' A4 · ' + n + (n === 1 ? ' voce' : ' voci') + '</span></div>' +
        '<ol style="margin:0;padding-left:1.4rem;line-height:1.5">' + steps + '</ol>' +
        '<h2 class="center" style="margin-top:0.5rem">Hai stampato il PDF? I fogli sono usciti bene?</h2>' +
        '<button class="btn primary block" data-act="printOk">' + I.check(26) + 'SÌ, LI HO IN MANO</button>' +
        '<button class="btn dark block" data-act="printRetry">No, rifai il PDF</button>' +
        '<div class="card stack" style="gap:0.5rem"><strong>' + (opened ? 'Il PDF non si è aperto o hai chiuso la scheda?' : 'Il PDF non è arrivato?') + '</strong><span class="muted">Aprilo qui: si vede nel browser e da lì puoi salvarlo o stamparlo.</span>' +
        '<button class="btn" data-act="printOpen">' + I.print() + 'APRI IL PDF</button></div>' +
        '<div class="card stack" style="gap:0.4rem"><strong>Dopo il «Sì»</strong><span class="muted">Le voci stampate non saranno più segnate «Da stampare».</span><span class="muted">Metti i fogli nuovi nel quaderno e cancella a penna le vecchie password.</span></div></div>';
    },

    backup: () => {
      const lb = setting('lastBackup') ? new Date(setting('lastBackup')) : null;
      return '<div class="wrap">' + backLink('goHome') + '<h1>Copia di sicurezza</h1><p class="muted">Se il telefono si rompe o si perde, con la copia ritrovi tutte le password.</p>' +
        (lb ? '<div class="' + (daysSince(lb) >= 30 ? 'warn' : 'note') + ' row">' + I.clock() + '<span><strong>Ultima copia: ' + (daysSince(lb) === 0 ? 'oggi' : daysSince(lb) + ' giorni fa') + '</strong> (' + fmtDate(lb) + ').</span></div>'
          : '<div class="warn row">' + I.clock() + '<span><strong>Non hai ancora fatto una copia di sicurezza.</strong></span></div>') +
        '<div class="card stack"><button class="btn primary block" data-act="doBackup">' + I.down() + 'SALVA UNA COPIA ADESSO</button>' +
        '<ol style="margin:0;padding-left:1.4rem;line-height:1.5"><li>Se usi una chiavetta USB, inseriscila (sul telefono serve un adattatore).</li><li>Tocca il pulsante e scegli dove salvarla.</li><li>Il file <strong>quaderno-' + isoDay() + '.kdbx</strong> è chiuso a chiave come il quaderno.</li></ol>' +
        '<p class="small muted">Va bene anche salvarla su Google Drive o mandarla a te stesso per e-mail: senza la password principale nessuno può aprirla.</p></div>' +
        '<div class="card stack"><strong style="font-size:1.1rem">Hai un telefono o un computer nuovo?</strong><span class="muted">Recupera tutte le password da una copia salvata.</span><button class="btn" data-act="goRestore">' + I.up() + 'RIPRISTINA DA UNA COPIA</button></div></div>';
    },

    restore: () => '<div class="wrap">' + backLink(S.db ? 'goBackup' : (S.bytes ? 'goLocked' : 'goWelcome'), 'Indietro') +
      '<h1>Ripristina da una copia</h1><p>Scegli il file della copia (si chiama per esempio <strong>quaderno-' + isoDay() + '.kdbx</strong>) e scrivi la password principale di quella copia.</p>' +
      '<form class="stack" data-submit="doRestore">' +
      '<label class="btn block" for="rfile">' + I.up() + (S.restoreFile ? 'File scelto: ' + esc(S.restoreFile.name) : 'SCEGLI IL FILE DELLA COPIA') + '</label><input id="rfile" type="file" accept=".kdbx,application/octet-stream" class="hidden">' +
      pwField('rpw', 'Password principale della copia', '', { ac: 'current-password' }) +
      (S.bytes ? '<p class="warn small">Il quaderno che c\'è ora su questo dispositivo verrà <strong>sostituito</strong> dalla copia.</p>' : '') +
      '<p class="small muted">Puoi usare anche un file creato con KeePassXC, KeePassDX o KeePassium.</p>' +
      errBox() + '<button class="btn primary block" type="submit">RIPRISTINA</button></form></div>',

    advancedLock: () => '<div class="wrap">' + backLink('goHome', 'Torna alla modalità semplice') +
      '<span class="badge-adv">MODALITÀ AVANZATA</span><h1>Per chi prepara il quaderno</h1><p class="muted">Per entrare scrivi di nuovo la password principale.</p>' +
      '<form class="stack" data-submit="doAdvanced">' + pwField('apw', 'Password principale', '', { autofocus: true, ac: 'current-password' }) + errBox() +
      '<button class="btn primary block" type="submit">ENTRA</button></form></div>',

    advanced: () => {
      const sel = (key, options) => '<select data-setting="' + key + '">' + options.map(([v, l]) => '<option value="' + v + '"' + (setting(key) === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>';
      const sec = (title, rows) => '<section class="stack" style="gap:0.35rem"><h2 class="small" style="letter-spacing:0.05em;color:var(--muted2)">' + title + '</h2><div class="settings">' + rows.join('') + '</div></section>';
      const row = (label, right) => '<div class="srow"><span>' + label + '</span>' + right + '</div>';
      const size = localStorage.getItem('lmp.size') || 'l';
      const theme = localStorage.getItem('lmp.theme') || 'auto';
      return '<div class="wrap">' + backLink('goHome', 'Torna alla modalità semplice') + '<span class="badge-adv">MODALITÀ AVANZATA</span><h1>Impostazioni</h1>' +
        sec('SICUREZZA', [
          row('Chiusura automatica dopo', sel('autolock', [['1', '1 minuto'], ['2', '2 minuti'], ['5', '5 minuti'], ['10', '10 minuti'], ['15', '15 minuti']])),
          row('Cambia la password principale', '<button class="link" data-act="goChangePw">Cambia</button>'),
          row('Foglio di emergenza', '<button class="link" data-act="goEmergency">Stampa</button>')]) +
        sec('QUADERNO DI CARTA', [
          row('Segnala le password da ristampare', '<button class="switch" role="switch" aria-label="Segnala le password da ristampare" aria-checked="' + (setting('reprintFlag') === '1') + '" data-act="toggleReprint"></button>'),
          row('Stampa i PIN', sel('printPins', [['no', 'no, di solito'], ['yes', 'sì, di solito']])),
          row('Nome sul quaderno stampato', '<input class="field" style="max-width:12rem;min-height:2.6rem;font-size:1rem" data-setting="owner" value="' + esc(setting('owner')) + '" placeholder="es. Maria">')]) +
        sec('COPIE DI SICUREZZA', [
          row('Promemoria copia', sel('backupDays', [['15', 'ogni 15 giorni'], ['30', 'ogni 30 giorni'], ['60', 'ogni 60 giorni'], ['0', 'mai']])),
          row('Salva archivio (.kdbx)', '<button class="link" data-act="doBackup">Salva</button>'),
          row('Ripristina o importa archivio', '<button class="link" data-act="goRestore">Apri</button>')]) +
        sec('ASPETTO', [row('Dimensione del testo', '<select data-size="1"><option value="normal"' + (size === 'normal' ? ' selected' : '') + '>Normale</option><option value="l"' + (size !== 'normal' ? ' selected' : '') + '>Grande</option></select>'),
          row('Giorno e notte', '<select data-theme-select="1">' + [['auto', 'automatico'], ['light', 'sempre chiaro'], ['dark', 'sempre scuro']].map(([v, l]) => '<option value="' + v + '"' + (theme === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>'),
          '<div class="srow"><span class="small muted">«Automatico» segue il telefono o il computer: di giorno chiaro, di notte scuro, quando il dispositivo è impostato così.</span></div>']) +
        sec('INFORMAZIONI', [row('Versione', '<span>' + VERSION + '</span>'), row('Formato archivio', '<span>KeePass KDBX 4</span>'), row('Componenti esterni', '<span class="small">hash-wasm (MIT) · Atkinson Hyperlegible (OFL)</span>'),
          '<div class="srow"><span class="small muted">Il file si apre anche con KeePassXC (PC), KeePassDX (Android) e KeePassium (iPhone).</span></div>',
          '<div class="srow"><span class="small muted">Indirizzo dell\'app: ' + esc(location.href.split('#')[0]) + '</span></div>']) +
        sec('ZONA PERICOLOSA', [row('Cancella il quaderno da questo dispositivo', '<button class="link" style="color:var(--red)" data-act="goWipe">Cancella</button>')]) +
        '</div>';
    },

    changePw: () => '<div class="wrap">' + backLink('goAdvanced2', 'Torna alle impostazioni') + '<h1>Nuova password principale</h1>' +
      '<p class="muted">Le copie di sicurezza già fatte continueranno ad aprirsi con la password vecchia. Dopo il cambio, fai una nuova copia e aggiorna il foglio di emergenza.</p>' +
      '<form class="stack" data-submit="doChangePw">' + pwField('npw1', 'Nuova password principale', S.mf.a, { show: S.mf.show, autofocus: !S.mf.a, ac: 'new-password' }) + pwField('npw2', 'Scrivila di nuovo', S.mf.b, { show: S.mf.show, ac: 'new-password' }) +
      masterGenHtml() +
      errBox() + '<button class="btn primary block" type="submit">CAMBIA PASSWORD</button></form></div>',

    wipe: () => '<div class="wrap">' + backLink('goAdvanced2', 'Torna alle impostazioni') + '<h1>Cancellare il quaderno da questo dispositivo?</h1>' +
      '<p>Tutte le password su questo dispositivo verranno cancellate. Potrai recuperarle solo da una copia di sicurezza.</p>' +
      '<form class="stack" data-submit="doWipe"><label class="lbl" for="wipeword">Per confermare scrivi CANCELLA</label><input class="field" id="wipeword" autocomplete="off">' + errBox() +
      '<button class="btn danger block" type="submit">Cancella il quaderno</button></form></div>'
  };

  // ------------------------------------------------------------------ generatore della password principale
  function newMasterForm() { return { a: '', b: '', show: false, open: false, type: 'words', words: 4, length: 16 }; }
  function masterGenHtml() {
    const g = S.mf;
    if (!g.open) return '<button type="button" class="btn" data-act="mgOpen">' + I.refresh() + 'Suggeriscimi una password</button>';
    const choice = (t, label, ex, sub) => '<label class="choice' + (g.type === t ? ' on' : '') + '"><input type="radio" name="mgtype" value="' + t + '"' + (g.type === t ? ' checked' : '') + '>' +
      '<span class="stack" style="gap:0.15rem"><span>' + label + '</span><span class="mono small" style="font-weight:400">' + ex + '</span><span class="small muted" style="font-weight:400">' + sub + '</span></span></label>';
    const stepper = (label, value, act, min, max) => '<div class="row between" style="flex-wrap:wrap"><span class="lbl">' + label + '</span><div class="stepper">' +
      '<button type="button" data-act="' + act + '" data-d="-1" aria-label="Meno"' + (value <= min ? ' disabled' : '') + '>−</button><output>' + value + '</output>' +
      '<button type="button" data-act="' + act + '" data-d="1" aria-label="Più"' + (value >= max ? ' disabled' : '') + '>+</button></div></div>';
    let h = '<div class="gen"><div class="row between"><strong style="font-size:1.1rem">Suggeriscimi una password</strong><button type="button" class="link" data-act="mgClose">Chiudi</button></div>' +
      choice('words', 'Con parole facili', 'gatto-pianoforte-mare-tazza-27', 'La più facile da ricordare a memoria.') +
      choice('random', 'Casuale: solo lettere e numeri', 'k7RmxQp9TzW4hNa3', 'Maiuscole, minuscole e numeri, senza simboli e senza caratteri che si confondono. Va scritta sul foglio di emergenza.');
    h += g.type === 'words' ? stepper('Quante parole?', g.words, 'mgWords', 4, 6) + '<span class="small muted">Minimo 4 parole.</span>'
      : stepper('Quanti caratteri?', g.length, 'mgLen', 12, 24) + '<span class="small muted">Minimo 12. Consigliati 16.</span>';
    h += '<button type="button" class="btn primary" data-act="mgMake">' + I.refresh() + (g.made ? 'CREANE UN\'ALTRA' : 'CREA LA PASSWORD') + '</button>';
    if (g.made && g.a) h += '<p class="small muted">Eccola, carattere per carattere. È già scritta nei due campi qui sopra.</p>' + boxesHtml(g.a);
    return h + '</div>';
  }

  // ------------------------------------------------------------------ generatore di password
  function genDefaults() {
    const st = (k, d) => { const v = S.db && S.db.meta.settings[k]; return v == null || v === '' ? d : v; };
    return { open: false, type: st('genType', 'words'), words: parseInt(st('genWords', '3'), 10), length: parseInt(st('genLength', '16'), 10),
      symbols: st('genSymbols', '1') === '1', avoid: st('genAvoid', '1') === '1' };
  }
  function genHtml() {
    const g = S.gen || (S.gen = genDefaults());
    if (!g.open) {
      return '<button type="button" class="btn" style="border-style:dashed" data-act="genOpen">' + I.refresh() + 'Inventala tu per me</button>' +
        '<span class="small muted">Facoltativo: l\'app crea una password nuova al posto tuo.</span>';
    }
    const choice = (t, label, ex, sub) => '<label class="choice' + (g.type === t ? ' on' : '') + '"><input type="radio" name="gtype" value="' + t + '"' + (g.type === t ? ' checked' : '') + '>' +
      '<span class="stack" style="gap:0.15rem"><span>' + label + '</span><span class="mono small" style="font-weight:400">' + ex + '</span><span class="small muted" style="font-weight:400">' + sub + '</span></span></label>';
    const stepper = (label, value, act, min, max) => '<div class="row between" style="flex-wrap:wrap"><span class="lbl">' + label + '</span><div class="stepper">' +
      '<button type="button" data-act="' + act + '" data-d="-1" aria-label="Meno"' + (value <= min ? ' disabled' : '') + '>−</button><output>' + value + '</output>' +
      '<button type="button" data-act="' + act + '" data-d="1" aria-label="Più"' + (value >= max ? ' disabled' : '') + '>+</button></div></div>';
    const sw = (label, on, act) => '<div class="row between"><span>' + label + '</span><button type="button" class="switch" role="switch" aria-label="' + esc(label) + '" aria-checked="' + on + '" data-act="' + act + '"></button></div>';
    let h = '<div class="gen"><div class="row between"><strong style="font-size:1.1rem">Crea una password nuova</strong><button type="button" class="link" data-act="genClose">Chiudi</button></div>' +
      choice('words', 'Con parole facili', 'Fiume-Pane-Sole-42', 'Più facile da leggere e da ricopiare a mano.') +
      choice('random', 'Casuale: lettere, numeri e simboli', 'q7#Lm2!xR9vTk4Pz', 'La più sicura. Per usarla, meglio COPIA e INCOLLA.');
    if (g.type === 'words') h += stepper('Quante parole?', g.words, 'genWords', 3, 5) + '<span class="small muted">Più parole = più sicura. Minimo 3.</span>';
    else {
      h += stepper('Quanti caratteri?', g.length, 'genLen', 12, 32) + '<span class="small muted">Minimo 12. Consigliati 16.</span>' +
        sw('Con simboli (! # $ …)', g.symbols, 'genSym') + '<span class="small muted">Spegnilo solo se il sito non accetta simboli.</span>' +
        sw('Evita caratteri che si confondono (0 O 1 l I)', g.avoid, 'genAvoid');
    }
    h += '<button type="button" class="btn primary" data-act="genPw">' + I.refresh() + (S.draft && S.draft.generated ? 'CREANE UN\'ALTRA' : 'CREA LA PASSWORD') + '</button>' +
      '<span class="small muted">La password nuova va nel campo qui sopra. Ricordati di metterla anche sul sito, quando la cambi lì.</span></div>';
    return h;
  }

  // ------------------------------------------------------------------ elenco
  function matches(e, q) {
    if (!q) return true;
    const hay = norm([e.title, e.url, e.username, e.email, e.category].join(' '));
    if (hay.indexOf(q) >= 0) return true;
    if (q.length >= 4) {
      const words = norm(e.title + ' ' + e.url).split(/[^a-z0-9]+/);
      const tol = q.length >= 7 ? 2 : 1;
      return words.some((w) => w && osa(q, w.slice(0, q.length)) <= tol);
    }
    return false;
  }
  function listHtml() {
    const q = norm(S.search.trim());
    const items = S.db.entries.filter((e) => (!S.cat || e.category === S.cat) && matches(e, q))
      .sort((a, b) => a.title.localeCompare(b.title, 'it', { sensitivity: 'base' }));
    if (!S.db.entries.length) return '<div class="list"><p class="empty">Il quaderno è vuoto.<br>Tocca <strong>AGGIUNGI PASSWORD</strong> per scrivere la prima.</p></div>';
    if (!items.length) {
      return '<div class="card stack"><p>Nessuna password trovata' + (q ? ' per «' + esc(S.search.trim()) + '»' : '') + '.</p>' +
        (q ? '<button class="btn" data-act="addFromSearch">' + I.plus() + 'Aggiungi «' + esc(S.search.trim()) + '» al quaderno</button>' : '') + '</div>';
    }
    let h = q ? '<p style="font-weight:700;margin-bottom:0.5rem">' + items.length + (items.length === 1 ? ' risultato' : ' risultati') + '</p>' : '';
    h += '<div class="list">';
    let letter = null;
    items.forEach((e) => {
      const L = (norm(e.title).charAt(0) || '#').toUpperCase();
      const LL = /[A-Z]/.test(L) ? L : '#';
      if (LL !== letter) { letter = LL; h += '<div class="letter">' + LL + '</div>'; }
      h += '<button class="item" data-act="openEntry" data-id="' + e.uuid + '"><span class="grow"><span class="t">' + esc(e.title) + '</span><span class="s">' +
        esc(q && e.username ? 'Utente: ' + e.username : e.category) + '</span></span><span class="row" style="gap:0.35rem">' +
        (needsPrint(e) ? '<span class="tag">' + I.print(15) + 'Da stampare</span>' : '') + I.chev() + '</span></button>';
    });
    return h + '</div>';
  }
  function updateList() {
    const l = document.getElementById('list'); if (l) l.innerHTML = listHtml();
    const c = document.getElementById('qclear'); if (c) c.classList.toggle('hidden', !S.search);
  }

  // ------------------------------------------------------------------ PDF da stampare
  /* L'app crea da sola il PDF dei fogli A4 (js/pdf.js, con la libreria jsPDF) e lo scarica con il
     nome giusto: così non dipende dalla finestra di stampa del browser. Le librerie si caricano
     solo la prima volta che servono. */
  function printStamp() {
    const d = new Date();
    return fmtDate(d) + ' alle ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  }
  let pdfReady = null;
  function loadPdfLib() {
    if (window.LMPPdf && window.jspdf && window.LMPPdfFonts) return Promise.resolve();
    if (pdfReady) return pdfReady;
    const one = (src) => new Promise((res, rej) => {
      const sc = document.createElement('script'); sc.src = src; sc.onload = res;
      sc.onerror = () => rej(new Error('Non riesco a caricare ' + src)); document.head.appendChild(sc);
    });
    pdfReady = one('js/vendor/jspdf.umd.min.js').then(() => one('js/pdf-fonts.js')).then(() => one('js/pdf.js'))
      .catch((e) => { pdfReady = null; throw e; });
    return pdfReady;
  }
  const fileSafe = (t) => String(t).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);

  const isFirefoxAndroid = () => /Android/i.test(navigator.userAgent) && /(Firefox|FxiOS|Focus)\//i.test(navigator.userAgent);
  /* Firefox per Android non sa scaricare i file creati dalla pagina (apre una scheda vuota
     «about:blank» e non salva nulla). Lì il PDF si apre nel lettore di Firefox, che lo salva
     con il suo pulsante di download e lo stampa. Il nome del file va in fondo all'indirizzo
     (#filename=…): il lettore di Firefox lo usa al posto di «document.pdf». */
  function openPdf(blob, name) {
    const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
    const full = url + '#filename=' + encodeURIComponent(name || 'documento.pdf');
    const w = window.open(full, '_blank');
    if (!w) location.href = full;
    setTimeout(() => URL.revokeObjectURL(url), 30 * 60000);
    return 'opened';
  }
  /* Stampa in sospeso: se il quaderno si chiude mentre il PDF è aperto in un'altra scheda (o il
     browser ricarica la pagina), dopo la password l'app ripropone la domanda «I fogli sono usciti
     bene?». Si salvano solo i codici interni delle voci e la data: nessun nome né password. */
  const PENDING = 'lmp.pendingPrint';
  function savePending(pr) {
    try { localStorage.setItem(PENDING, JSON.stringify({ ids: pr.printedIds, pages: pr.pages, how: pr.how, pins: !!pr.pins, mode: pr.mode, at: new Date().toISOString() })); } catch (e) { /* niente */ }
  }
  function clearPending() { try { localStorage.removeItem(PENDING); } catch (e) { /* niente */ } }
  function takePending() {
    let p = null;
    try { p = JSON.parse(localStorage.getItem(PENDING) || 'null'); } catch (e) { p = null; }
    if (!p || !Array.isArray(p.ids) || Date.now() - new Date(p.at).getTime() > 24 * 3600 * 1000) { clearPending(); return null; }
    const list = p.ids.map((id) => entry(id)).filter(Boolean);
    if (!list.length) { clearPending(); return null; }
    const day = String(p.at).slice(0, 10);
    return {
      mode: 'all', cat: S.db.categories[0], picked: {}, pins: p.pins, one: null, backTo: 'home', resumed: true,
      printedIds: list.map((e) => e.uuid), pages: p.pages, how: p.how,
      fileName: fileSafe('Il mio quaderno delle password - ' + (p.mode === 'one' ? list[0].title + ' - ' : '') + day) + '.pdf'
    };
  }
  function buildNotebook(list, pins, name) {
    return window.LMPPdf.notebook({ title: name.replace(/\.pdf$/, ''), list: list, pins: pins, categories: S.db.categories, owner: setting('owner'), stamp: printStamp() });
  }

  /** Consegna un file: sul telefono apre «Condividi» (salva, stampa, ecc.), sul computer lo scarica. */
  async function deliverFile(blob, name, shareTitle) {
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    try {
      const file = new File([blob], name, { type: blob.type });
      if (coarse && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: shareTitle });
        return 'shared';
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return 'aborted';
    }
    /* Il file viene passato come «dati da salvare» e non come PDF: così Firefox sul computer lo
       salva nei Download invece di aprirlo nel suo lettore di PDF. */
    const data = new Blob([blob], { type: 'application/octet-stream' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(data); a.download = name; a.rel = 'noopener'; a.style.display = 'none';
    document.body.appendChild(a); a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(a.href); }, 60000);
    return 'downloaded';
  }

  // ------------------------------------------------------------------ appunti
  let clipTimer = null;
  async function copyText(text, what) {
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (x) { /* niente */ } ta.remove();
    }
    S.copied = what; render();
    clearTimeout(clipTimer);
    clipTimer = setTimeout(() => { if (document.hasFocus() && navigator.clipboard) navigator.clipboard.writeText('').catch(() => {}); }, 60000);
  }

  // ------------------------------------------------------------------ blocco automatico
  let idleTimer = null; let hiddenAt = 0;
  function armIdle() {
    clearTimeout(idleTimer);
    if (!S.db) return;
    idleTimer = setTimeout(lock, parseInt(setting('autolock'), 10) * 60000);
  }
  ['pointerdown', 'keydown', 'input', 'scroll', 'touchstart'].forEach((ev) => document.addEventListener(ev, armIdle, { passive: true }));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (S.db && hiddenAt && Date.now() - hiddenAt > 2 * 60000) lock();
  });
  function lock() {
    if (S.db) S.lockMinutes = setting('autolock');
    if (S.key) S.key.fill(0);
    Object.assign(S, { db: null, key: null, kdf: null, advanced: false, draft: null, mf: null, revealed: false, revealPin: false, copied: null, search: '', cat: null, entryId: null, pr: null });
    clearTimeout(idleTimer);
    go(S.bytes ? 'locked' : 'welcome');
  }

  // ------------------------------------------------------------------ apertura e salvataggio dell'archivio
  function ensureCategories(db) {
    const cats = DEFAULT_CATS.slice();
    (db.categories || []).forEach((c) => { if (cats.indexOf(c) < 0) cats.splice(cats.length - 1, 0, c); });
    db.categories = cats;
  }
  function friendlyError(e) {
    if (e && e.code) return e.message;
    console.error(e);
    return 'Si è verificato un errore: ' + (e && e.message ? e.message : e);
  }

  // ------------------------------------------------------------------ azioni
  const val = (id) => { const el = document.getElementById(id); return el ? el.value : ''; };
  const A = {
    goWelcome: () => go('welcome'),
    goLocked: () => go('locked'),
    goCreate: () => go('create', { mf: newMasterForm() }),
    goRestore: () => go('restore', { restoreFile: null }),
    goHome: () => go(S.db ? 'home' : (S.bytes ? 'locked' : 'welcome'), { revealed: false, revealPin: false, copied: null }),
    goChoose: () => go('choose'),
    goCategories: () => go('categories', { newCat: false }),
    goBackup: () => go('backup'),
    goAdvanced: () => go('advancedLock'),
    goAdvanced2: () => go(S.advanced ? 'advanced' : 'home'),
    goChangePw: () => go('changePw', { mf: newMasterForm() }),
    goEmergency: () => go('emergency', { fromCreate: false }),
    goWipe: () => go('wipe'),
    goPrint: () => { S.pr = { mode: reprintList().length ? 'reprint' : 'all', cat: S.db.categories[0], picked: {}, pins: setting('printPins') === 'yes', one: null, backTo: 'home' }; go('print'); },
    printReprint: () => { A.goPrint(); S.pr.mode = 'reprint'; render(); },
    printOne: () => { S.pr = { mode: 'one', one: S.entryId, cat: S.db.categories[0], picked: {}, pins: setting('printPins') === 'yes', backTo: 'entry' }; go('print'); },
    mgOpen: () => { S.mf.open = true; render(); },
    mgClose: () => { S.mf.open = false; render(); },
    mgWords: (el) => { S.mf.words = Math.min(6, Math.max(4, S.mf.words + parseInt(el.dataset.d, 10))); render(); },
    mgLen: (el) => { S.mf.length = Math.min(24, Math.max(12, S.mf.length + 2 * parseInt(el.dataset.d, 10))); render(); },
    mgMake: () => {
      const g = S.mf;
      const pw = g.type === 'words' ? LMPWords.masterPassword(g.words) : LMPWords.randomPassword({ length: g.length, symbols: false, avoidSimilar: true });
      g.a = pw; g.b = pw; g.show = true; g.made = true; render();
    },
    togglePw: (el) => {
      const inp = document.getElementById(el.dataset.for);
      const show = inp.type === 'password'; inp.type = show ? 'text' : 'password'; el.textContent = show ? 'Nascondi' : 'Mostra';
      if (inp.dataset.f === 'password') { S.showEditPw = show; updatePreview(); }
      if (S.mf && /^n?pw[12]$/.test(inp.id)) S.mf.show = show;
    },
    async doCreate() {
      const p1 = val('pw1'), p2 = val('pw2');
      if (p1.length < 10) return go('create', { err: 'La password è troppo corta: usa almeno 10 caratteri (meglio 4 parole con i trattini).' });
      if (p1 !== p2) return go('create', { err: 'Le due password non sono uguali. Riscrivile con calma.' });
      busy('Sto preparando il quaderno…');
      try {
        const k = await KDBX.createKey(p1);
        S.kdf = k.kdf; S.key = k.transformed;
        S.db = KDBX.emptyDb(DEFAULT_CATS);
        await persist();
        armIdle();
        go('emergency', { fromCreate: true, mf: newMasterForm() });
      } catch (e) { go('create', { err: friendlyError(e) }); }
    },
    async doUnlock() {
      const pw = val('unlock');
      if (!pw) return go('locked', { err: 'Scrivi la password principale.' });
      busy('Apro il quaderno…');
      try {
        const r = await KDBX.open(S.bytes, pw);
        S.db = r.db; S.kdf = r.kdf; S.key = r.transformed; ensureCategories(S.db);
        armIdle();
        const pend = takePending();
        if (pend) { S.pr = pend; return go('printDone'); }
        go('home');
      } catch (e) {
        go('locked', { err: e.code === 'password' ? 'Password principale sbagliata. Controlla maiuscole e minuscole e riprova.' : friendlyError(e) });
      }
    },
    lock: () => lock(),
    clearSearch: () => { S.search = ''; const q = document.getElementById('q'); if (q) { q.value = ''; q.focus(); } updateList(); },
    setCatFilter: (el) => { S.cat = el.dataset.cat || null; render(); },
    pickCat: (el) => go('home', { cat: el.dataset.cat }),
    showNewCat: () => go('categories', { newCat: true }),
    async addCat() {
      const name = val('newcat').trim();
      if (!name) return go('categories', { newCat: true, err: 'Scrivi il nome della sezione.' });
      if (S.db.categories.indexOf(name) >= 0) return go('categories', { newCat: true, err: 'Questa sezione esiste già.' });
      S.db.categories.splice(S.db.categories.length - 1, 0, name);
      await persistSafe('Sezione aggiunta.');
      go('categories', { newCat: false });
    },
    openEntry: (el) => go('entry', { entryId: el.dataset.id, revealed: false, revealPin: false, copied: null }),
    openEntryAgain: () => go('entry', { copied: null }),
    toggleReveal: () => { S.revealed = !S.revealed; S.copied = null; render(); },
    togglePin: () => { S.revealPin = !S.revealPin; render(); },
    copyPw: () => copyText(entry(S.entryId).password, 'pw'),
    copyUser: () => copyText(entry(S.entryId).username, 'user'),
    openSite: () => {
      let u = entry(S.entryId).url.trim();
      if (!/^https?:\/\//i.test(u)) u = 'https://' + u.replace(/^[a-z]+:\/*/i, '');
      window.open(u, '_blank', 'noopener,noreferrer');
    },
    newSite: () => go('edit', { draft: { uuid: null, kind: 'site', title: S.prefill || '', category: S.cat && S.cat !== PIN_CAT ? S.cat : 'Altro', url: '', username: '', email: '', password: '', pin: '', notes: '' }, showEditPw: true, prefill: '', gen: null }),
    newPin: () => go('edit', { draft: { uuid: null, kind: 'pin', title: S.prefill || '', category: PIN_CAT, url: '', username: '', email: '', password: '', pin: '', notes: '' }, showEditPw: true, prefill: '' }),
    addFromSearch: () => { S.prefill = S.search.trim(); A.newSite(); },
    goEdit: () => { const e = entry(S.entryId); go('edit', { draft: Object.assign({}, e, { extra: (e.extra || []).slice() }), showEditPw: false, gen: null }); },
    cancelEdit: () => (S.draft && S.draft.uuid ? go('entry', { entryId: S.draft.uuid, draft: null }) : go('home', { draft: null })),
    setCat: (el) => { S.draft.category = el.dataset.cat; render(); },
    pinExample: (el) => { S.draft.title = el.dataset.v; const t = document.getElementById('f-title'); if (t) t.value = el.dataset.v; },
    genOpen: () => { S.gen = S.gen || genDefaults(); S.gen.open = true; render(); },
    genClose: () => { S.gen.open = false; render(); },
    genWords: (el) => { S.gen.words = Math.min(5, Math.max(3, S.gen.words + parseInt(el.dataset.d, 10))); render(); },
    genLen: (el) => { S.gen.length = Math.min(32, Math.max(12, S.gen.length + 2 * parseInt(el.dataset.d, 10))); render(); },
    genSym: () => { S.gen.symbols = !S.gen.symbols; render(); },
    genAvoid: () => { S.gen.avoid = !S.gen.avoid; render(); },
    genPw: () => {
      const g = S.gen;
      S.draft.password = g.type === 'words' ? LMPWords.sitePassword(g.words) : LMPWords.randomPassword({ length: g.length, symbols: g.symbols, avoidSimilar: g.avoid });
      S.draft.generated = true; S.showEditPw = true;
      Object.assign(S.db.meta.settings, { genType: g.type, genWords: String(g.words), genLength: String(g.length), genSymbols: g.symbols ? '1' : '0', genAvoid: g.avoid ? '1' : '0' });
      render();
      const f = document.getElementById('f-pw'); if (f) f.scrollIntoView({ block: 'center' });
    },
    async saveDraft() {
      const d = S.draft;
      d.title = d.title.trim();
      if (!d.title) return go('edit', { err: d.kind === 'pin' ? 'Scrivi a cosa serve il codice (per esempio: Bancomat).' : 'Scrivi il nome del servizio (per esempio: Poste Italiane).' });
      if (d.kind === 'pin' && !d.password) return go('edit', { err: 'Scrivi il codice.' });
      const now = new Date();
      let e = d.uuid ? entry(d.uuid) : null;
      if (!e) {
        e = { uuid: KDBX.newUuid(), extra: [], created: now, modified: now, printed: null };
        S.db.entries.push(e);
      } else {
        const changed = ['title', 'category', 'url', 'username', 'email', 'password', 'pin', 'notes'].some((k) => (e[k] || '') !== (d[k] || ''));
        if (changed) e.modified = now;
      }
      ['kind', 'title', 'category', 'url', 'username', 'email', 'password', 'pin', 'notes'].forEach((k) => { e[k] = (d[k] || '').toString(); });
      if (e.kind === 'pin') e.category = PIN_CAT;
      if (await persistSafe('Salvato nel quaderno.')) go('entry', { entryId: e.uuid, draft: null, revealed: false });
    },
    askDelete: () => go('confirmDelete'),
    async doDelete() {
      S.db.entries = S.db.entries.filter((e) => e.uuid !== S.entryId);
      await persistSafe('Eliminata.');
      go('home', { entryId: null });
    },
    async doPrint() {
      const pr = S.pr; let list = [];
      if (pr.mode === 'one') list = [entry(pr.one)].filter(Boolean);
      else if (pr.mode === 'reprint') list = reprintList();
      else if (pr.mode === 'all') list = S.db.entries.slice();
      else if (pr.mode === 'cat') list = S.db.entries.filter((e) => e.category === pr.cat);
      else if (pr.mode === 'pick') list = S.db.entries.filter((e) => pr.picked[e.uuid]);
      if (!list.length) { S.err = 'Non c\'è niente da stampare con questa scelta.'; return render(); }
      const name = fileSafe('Il mio quaderno delle password - ' + (pr.mode === 'one' && list[0] ? list[0].title + ' - ' : '') + isoDay()) + '.pdf';
      let out;
      try {
        await loadPdfLib();
        out = buildNotebook(list, pr.pins, name);
      } catch (e) {
        S.err = 'Non sono riuscito a preparare il PDF. Riprova; se non va, ricarica la pagina.'; return render();
      }
      pr.printedIds = list.map((e) => e.uuid); pr.fileName = name; pr.pages = out.pages; pr.blob = out.blob; pr.resumed = false;
      if (isFirefoxAndroid()) { pr.how = 'opened'; savePending(pr); openPdf(out.blob, name); return go('printDone'); }
      const how = await deliverFile(out.blob, name, 'Il mio quaderno delle password');
      if (how === 'aborted') { toast('PDF non salvato.'); return; }
      pr.how = how; savePending(pr);
      go('printDone');
    },
    async printOk() {
      const now = new Date();
      S.pr.printedIds.forEach((id) => { const e = entry(id); if (e) e.printed = now; });
      setSetting('lastPrint', now.toISOString());
      S.pr.blob = null; clearPending();
      await persistSafe('Fatto: il quaderno di carta è aggiornato.');
      go('home');
    },
    printRetry: () => { S.pr.blob = null; clearPending(); go('print'); },
    async printOpen() {
      const pr = S.pr;
      if (!pr.blob) {           // il quaderno si era chiuso: il PDF si rifà con le stesse voci
        try {
          await loadPdfLib();
          const list = pr.printedIds.map((id) => entry(id)).filter(Boolean);
          pr.blob = buildNotebook(list, pr.pins, pr.fileName).blob;
        } catch (e) { return toast('Non sono riuscito a preparare il PDF. Riprova.'); }
      }
      openPdf(pr.blob, pr.fileName);
    },
    async printEmergency() {
      const name = fileSafe('Foglio di emergenza - Le mie password - ' + isoDay()) + '.pdf';
      try {
        await loadPdfLib();
        const out = window.LMPPdf.emergency({ title: name.replace(/\.pdf$/, ''), stamp: printStamp(), address: location.href.split('#')[0] });
        const how = isFirefoxAndroid() ? openPdf(out.blob, name) : await deliverFile(out.blob, name, 'Foglio di emergenza');
        if (how === 'downloaded') toast('PDF salvato nei Download: ' + name);
        else if (how === 'opened') toast('Il PDF si è aperto in una nuova scheda: da lì puoi salvarlo o stamparlo.');
        else if (how === 'aborted') toast('PDF non salvato.');
      } catch (e) {
        toast('Non sono riuscito a preparare il PDF. Riprova.');
      }
    },
    async doBackup() {
      setSetting('lastBackup', new Date().toISOString());
      if (!(await persistSafe())) return;
      const name = 'quaderno-' + isoDay() + '.kdbx';
      const blob = new Blob([S.bytes], { type: 'application/octet-stream' });
      const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      try {
        const file = new File([blob], name, { type: 'application/octet-stream' });
        if (coarse && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: 'Copia di sicurezza – Le mie password' });
          toast('Copia salvata: ' + name);
          return render();
        }
      } catch (e) {
        if (e && e.name === 'AbortError') { toast('Copia non salvata.'); return; }
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      toast('Copia salvata nei Download: ' + name);
      render();
    },
    async doRestore() {
      const pw = val('rpw');
      if (!S.restoreFile) return go('restore', { err: 'Scegli prima il file della copia.' });
      if (!pw) return go('restore', { err: 'Scrivi la password principale della copia.' });
      const file = S.restoreFile;
      busy('Apro la copia…');
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const r = await KDBX.open(bytes, pw);
        ensureCategories(r.db);
        let kdf = r.kdf, key = r.transformed;
        const def = KDBX.DEFAULT_KDF;
        if (r.foreign || r.kdf.memoryKiB !== def.memoryKiB || r.kdf.iterations !== def.iterations) {
          S.busyText = 'Preparo il quaderno su questo dispositivo…'; render();
          const k = await KDBX.createKey(pw); kdf = k.kdf; key = k.transformed;
        }
        if (S.key) S.key.fill(0);
        S.db = r.db; S.kdf = kdf; S.key = key;
        await persist();
        armIdle();
        go('home', { restoreFile: null, search: '', cat: null });
        toast('Ripristino completato: ' + S.db.entries.length + ' voci.' + (r.foreign ? ' Cronologia e allegati di KeePass non vengono conservati.' : ''));
      } catch (e) {
        go('restore', { err: e.code === 'password' ? 'Password sbagliata per questa copia. Controlla maiuscole e minuscole.' : friendlyError(e), restoreFile: file });
      }
    },
    async doAdvanced() {
      const pw = val('apw');
      busy('Controllo la password…');
      try { await KDBX.open(S.bytes, pw); S.advanced = true; go('advanced'); }
      catch (e) { go('advancedLock', { err: e.code === 'password' ? 'Password principale sbagliata.' : friendlyError(e) }); }
    },
    async toggleReprint() { setSetting('reprintFlag', setting('reprintFlag') === '1' ? '0' : '1'); await persistSafe(); render(); },
    async doChangePw() {
      const p1 = val('npw1'), p2 = val('npw2');
      if (p1.length < 10) return go('changePw', { err: 'La password è troppo corta: usa almeno 10 caratteri.' });
      if (p1 !== p2) return go('changePw', { err: 'Le due password non sono uguali.' });
      busy('Cambio la password principale…');
      try {
        const k = await KDBX.createKey(p1);
        if (S.key) S.key.fill(0);
        S.kdf = k.kdf; S.key = k.transformed;
        await persist();
        S.mf = newMasterForm();
        go('advanced'); toast('Password principale cambiata. Fai una nuova copia di sicurezza e aggiorna il foglio di emergenza.');
      } catch (e) { go('changePw', { err: friendlyError(e) }); }
    },
    async doWipe() {
      if (val('wipeword').trim().toUpperCase() !== 'CANCELLA') return go('wipe', { err: 'Scrivi CANCELLA per confermare.' });
      await Store.clear(); clearPending();
      S.bytes = null; S.advanced = false;
      lock();
      toast('Quaderno cancellato da questo dispositivo.');
    }
  };

  function updatePreview() {
    const p = document.getElementById('pwPreview'); if (!p || !S.draft) return;
    const pw = S.draft.password || '';
    p.innerHTML = S.showEditPw && pw ? (S.draft.kind === 'pin' ? '' : '<p class="small muted">Controlla qui, carattere per carattere:</p>') + boxesHtml(pw) : '';
  }

  // ------------------------------------------------------------------ eventi
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el || !$app.contains(el)) return;
    const fn = A[el.dataset.act];
    if (fn) { ev.preventDefault(); fn(el, ev); }
  });
  document.addEventListener('submit', (ev) => {
    const f = ev.target.closest('[data-submit]');
    if (!f) return;
    ev.preventDefault();
    const fn = A[f.dataset.submit]; if (fn) fn(f, ev);
  });
  document.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.id === 'q') { S.search = t.value; updateList(); return; }
    if (S.mf && (t.id === 'pw1' || t.id === 'npw1')) { S.mf.a = t.value; return; }
    if (S.mf && (t.id === 'pw2' || t.id === 'npw2')) { S.mf.b = t.value; return; }
    if (t.dataset.f && S.draft) { S.draft[t.dataset.f] = t.value; if (t.dataset.f === 'password') updatePreview(); }
  });
  document.addEventListener('change', async (ev) => {
    const t = ev.target;
    if (t.id === 'rfile') { S.restoreFile = t.files && t.files[0] || null; const pw = val('rpw'); render(); const r = document.getElementById('rpw'); if (r) r.value = pw; return; }
    if (t.name === 'pmode') { S.pr.mode = t.value; S.err = ''; return render(); }
    if (t.name === 'ppins') { S.pr.pins = t.value === 'yes'; return render(); }
    if (t.name === 'gtype') { S.gen.type = t.value; return render(); }
    if (t.name === 'mgtype') { S.mf.type = t.value; return render(); }
    if (t.id === 'pcat') { S.pr.cat = t.value; return; }
    if (t.dataset.pick) { S.pr.picked[t.dataset.pick] = t.checked; return; }
    if (t.dataset.themeSelect) { localStorage.setItem('lmp.theme', t.value); applyTheme(); return; }
    if (t.dataset.size) { localStorage.setItem('lmp.size', t.value); document.documentElement.classList.toggle('normal', t.value === 'normal'); return; }
    if (t.dataset.setting) { setSetting(t.dataset.setting, t.value.trim()); await persistSafe('Impostazione salvata.'); armIdle(); }
  });
  document.addEventListener('keyup', (ev) => {
    if (ev.target.tagName === 'INPUT' && ev.getModifierState) {
      const hint = document.querySelector('[data-caps="' + ev.target.id + '"]');
      if (hint) hint.classList.toggle('hidden', !ev.getModifierState('CapsLock'));
    }
  });

  // ------------------------------------------------------------------ aggiornamenti (service worker)
  let updateRequested = false;
  function setupServiceWorker() {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    navigator.serviceWorker.register('sw.js').then((reg) => {
      const offer = (w) => {
        if (!w || document.getElementById('update')) return;
        const bar = document.createElement('div'); bar.id = 'update';
        bar.innerHTML = '<span>È disponibile un aggiornamento dell\'app.</span><button type="button">AGGIORNA</button>';
        bar.querySelector('button').onclick = () => { updateRequested = true; w.postMessage('skipWaiting'); };
        document.body.appendChild(bar);
      };
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) offer(nw); });
      });
    }).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (updateRequested) { updateRequested = false; location.reload(); } });
  }

  // ------------------------------------------------------------------ avvio
  function applyTheme() {
    const t = localStorage.getItem('lmp.theme') || 'auto';
    document.documentElement.setAttribute('data-theme', t);
    const dark = t === 'dark' || (t === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', dark ? '#16191E' : '#1D4E89'));
  }
  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', applyTheme);
  }
  async function start() {
    applyTheme();
    if (localStorage.getItem('lmp.size') === 'xl') localStorage.setItem('lmp.size', 'l');   // «Molto grande» non c'è più
    document.documentElement.classList.toggle('normal', localStorage.getItem('lmp.size') === 'normal');
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    try {
      const rec = await Store.get();
      S.bytes = rec && rec.bytes ? new Uint8Array(rec.bytes) : null;
      go(S.bytes ? 'locked' : 'welcome');
    } catch (e) {
      $app.innerHTML = '<div class="wrap"><p class="err">Questo browser non permette di salvare dati (forse sei in modalità privata o anonima). Apri l\'app in una finestra normale.</p></div>';
    }
    setupServiceWorker();
  }
  start();
})();
